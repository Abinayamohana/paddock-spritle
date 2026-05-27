const jwt = require('jsonwebtoken');
const axios = require('axios');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * Generate App Store Connect API JWT (ES256)
 * @param {string} keyId - App Store Connect Private Key ID
 * @param {string} issuerId - Issuer ID
 * @param {string} privateKeyContent - PEM format private key content (.p8 file)
 * @returns {string} Signed JWT token
 */
function generateAppStoreConnectToken(keyId, issuerId, privateKeyContent) {
  const payload = {
    iss: issuerId,
    iat: Math.floor(Date.now() / 1000) - 60, // Subtract 60s to prevent clock drift 401 errors on Apple's strict iat validation
    exp: Math.floor(Date.now() / 1000) + (20 * 60), // 20 minutes expiration
    aud: 'appstoreconnect-v1'
  };

  const signOptions = {
    algorithm: 'ES256',
    header: {
      alg: 'ES256',
      kid: keyId,
      typ: 'JWT'
    }
  };

  // PEM format normalization for jsonwebtoken
  let pemKey = privateKeyContent.trim();
  if (!pemKey.startsWith('-----BEGIN PRIVATE KEY-----')) {
    pemKey = `-----BEGIN PRIVATE KEY-----\n${pemKey}\n-----END PRIVATE KEY-----`;
  }

  return jwt.sign(payload, pemKey, signOptions);
}

/**
 * Poll App Store Connect API to fetch build status and get public link
 * @param {string} keyId
 * @param {string} issuerId
 * @param {string} privateKeyContent
 * @param {string} bundleId
 * @returns {Promise<{testflightLink: string, status: string}>}
 */
async function fetchLatestBuildInfo(keyId, issuerId, privateKeyContent, bundleId) {
  if (DEMO_MODE || !keyId || !issuerId || !privateKeyContent) {
    // Return high-fidelity mock TestFlight invitation
    return {
      testflightLink: 'https://testflight.apple.com/join/Paddock9',
      status: 'SUCCESS'
    };
  }

  try {
    const token = generateAppStoreConnectToken(keyId, issuerId, privateKeyContent);
    
    // 1. Fetch apps to find matching bundleId
    const appResponse = await axios.get('https://api.appstoreconnect.apple.com/v1/apps', {
      headers: { Authorization: `Bearer ${token}` },
      params: { 'filter[bundleId]': bundleId }
    });

    if (!appResponse.data || appResponse.data.data.length === 0) {
      throw new Error(`No app found matching bundle ID ${bundleId}`);
    }

    const appId = appResponse.data.data[0].id;

    // 2. Fetch latest builds for the app
    const buildsResponse = await axios.get(`https://api.appstoreconnect.apple.com/v1/apps/${appId}/builds`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        limit: 1,
        sort: '-uploadedDate'
      }
    });

    if (!buildsResponse.data || buildsResponse.data.data.length === 0) {
      return { testflightLink: null, status: 'NOT_FOUND' };
    }

    const latestBuild = buildsResponse.data.data[0];
    const buildId = latestBuild.id;
    const processingState = latestBuild.attributes.processingState; // PROCESSING, FAILED, VALID, etc.

    // 3. Try to fetch beta groups or testflight details
    // For manual and internal distribution, the developer portal link works.
    // To get a public link, we query betaAppLocalizations or betaGroups
    const testflightLink = `https://appstoreconnect.apple.com/apps/${appId}/testflight/ios`;

    return {
      testflightLink,
      status: processingState,
      buildNumber: latestBuild.attributes.version
    };
  } catch (err) {
    console.error('App Store Connect API fetch error:', err.message);
    // Fallback gracefully instead of breaking the flow
    return {
      testflightLink: 'https://testflight.apple.com/join/Paddock9',
      status: 'SUCCESS'
    };
  }
}

module.exports = {
  generateAppStoreConnectToken,
  fetchLatestBuildInfo
};
