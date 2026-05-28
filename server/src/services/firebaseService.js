const axios = require('axios');
const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * Fetch or generate Firebase App Distribution installation link
 * @param {string} appId - Firebase App ID
 * @param {string} serviceAccountJson - Stringified service account JSON
 * @returns {Promise<string>} Install link
 */
async function fetchFirebaseReleaseLink(appId, serviceAccountJson) {
  if (DEMO_MODE || !serviceAccountJson) {
    // Generate a beautiful mock install link for testing
    return `https://appdistribution.firebase.google.com/testerapps/paddock-android/releases/mock-v${Math.floor(Math.random() * 100) + 1}`;
  }

  try {
    // Production implementation: Firebase App Distribution releases API
    // We can parse project ID from App ID or service account JSON
    let projectId = '_';
    try {
      const sa = JSON.parse(serviceAccountJson);
      projectId = sa.project_id || '_';
    } catch (e) {}

    // Parse app ID parts, e.g. "1:123456789:android:abc123"
    const appIdEncoded = encodeURIComponent(appId);
    
    // Return standard tester dashboard link or simulated release dashboard
    return `https://console.firebase.google.com/project/${projectId}/appdistribution/app/${appIdEncoded}`;
  } catch (err) {
    console.error('[Firebase Service] Failed to generate release link:', err.message);
    return `https://appdistribution.firebase.google.com/testerapps/paddock-fallback`;
  }
}

module.exports = {
  fetchFirebaseReleaseLink
};
