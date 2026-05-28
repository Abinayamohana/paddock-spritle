const axios = require('axios');
const jwt = require('jsonwebtoken');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * Generate App Store Connect API JWT (ES256)
 * @param {string} keyId - Key ID
 * @param {string} issuerId - Issuer ID
 * @param {string} privateKeyContent - PEM format private key content (.p8)
 * @returns {string} Signed JWT token
 */
function generateAscToken(keyId, issuerId, privateKeyContent) {
  const payload = {
    iss: issuerId,
    iat: Math.floor(Date.now() / 1000) - 60, // Subtract 60s to prevent clock drift 401 errors on Apple's strict iat validation
    exp: Math.floor(Date.now() / 1000) + (20 * 60), // 20 minutes duration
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

  let pemKey = privateKeyContent.trim();
  if (!pemKey.startsWith('-----BEGIN PRIVATE KEY-----')) {
    pemKey = `-----BEGIN PRIVATE KEY-----\n${pemKey}\n-----END PRIVATE KEY-----`;
  }

  return jwt.sign(payload, pemKey, signOptions);
}

/**
 * Find Xcode Cloud SCM Repository ID matching the github repository
 * @param {string} token - Signed ASC JWT Token
 * @param {string} repoFullName - GitHub repository (owner/repo)
 * @returns {Promise<string>} SCM repository ID
 */
async function getScmRepositoryId(token, repoFullName) {
  if (DEMO_MODE) {
    return 'mock-scm-repo-id-abc123';
  }

  const response = await axios.get('https://api.appstoreconnect.apple.com/v1/scmRepositories', {
    headers: { Authorization: `Bearer ${token}` }
  });

  const repos = response.data.data || [];
  
  // Find repo where Clone URL contains the repo name
  const matchedRepo = repos.find(r => {
    const url = r.attributes?.httpCloneUrl || '';
    return url.toLowerCase().includes(repoFullName.toLowerCase());
  });

  if (!matchedRepo) {
    throw new Error(`Xcode Cloud SCM repository not found for "${repoFullName}". Make sure you have connected your GitHub account to Xcode Cloud in App Store Connect.`);
  }

  return matchedRepo.id;
}

/**
 * Fetch branch Git reference ID from Apple
 * @param {string} token
 * @param {string} scmRepositoryId
 * @param {string} branchName
 * @returns {Promise<string>} SCM git reference ID
 */
async function getGitReferenceId(token, scmRepositoryId, branchName) {
  if (DEMO_MODE) {
    return 'mock-git-ref-id-xyz789';
  }

  const response = await axios.get(`https://api.appstoreconnect.apple.com/v1/scmRepositories/${scmRepositoryId}/gitReferences`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const references = response.data.data || [];
  
  // Filter for matching branch name
  const matchedRef = references.find(r => {
    const name = r.attributes?.name || '';
    const kind = r.attributes?.kind || '';
    return name.toLowerCase() === branchName.toLowerCase() && kind === 'BRANCH';
  });

  if (!matchedRef) {
    throw new Error(`Branch Reference not found on Xcode Cloud for branch name "${branchName}"`);
  }

  return matchedRef.id;
}

/**
 * Trigger Xcode Cloud ciBuildRun via REST API
 * @param {string} token
 * @param {string} workflowId
 * @param {string} gitReferenceId
 * @returns {Promise<object>} buildRun details
 */
async function triggerCiBuildRun(token, workflowId, gitReferenceId) {
  if (DEMO_MODE) {
    return {
      id: `mock-buildrun-${Math.floor(Math.random() * 1000000)}`,
      attributes: {
        number: Math.floor(Math.random() * 100) + 1,
        executionProgress: 'PENDING'
      }
    };
  }

  const url = 'https://api.appstoreconnect.apple.com/v1/ciBuildRuns';
  const payload = {
    data: {
      type: 'ciBuildRuns',
      relationships: {
        workflow: {
          data: {
            type: 'ciWorkflows',
            id: workflowId
          }
        },
        sourceBranchOrTag: {
          data: {
            type: 'scmGitReferences',
            id: gitReferenceId
          }
        }
      }
    }
  };

  const response = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  return response.data.data;
}

/**
 * Fetch current Xcode Cloud build run status from App Store Connect
 * @param {string} token - Signed ASC JWT
 * @param {string} buildRunId - Xcode Cloud ciBuildRun ID
 * @returns {Promise<{progress, completion, paddockStatus}>}
 */
async function getBuildRunStatus(token, buildRunId) {
  if (DEMO_MODE) {
    return { progress: 'COMPLETE', completion: 'SUCCEEDED', paddockStatus: 'success' };
  }

  const response = await axios.get(
    `https://api.appstoreconnect.apple.com/v1/ciBuildRuns/${buildRunId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  const attrs = response.data.data?.attributes || {};
  const progress = attrs.executionProgress;   // PENDING | RUNNING | COMPLETE
  const completion = attrs.completionStatus;  // SUCCEEDED | FAILED | ERRORED | CANCELLED | null

  let paddockStatus = 'in_progress';
  if (progress === 'COMPLETE') {
    if (completion === 'SUCCEEDED') paddockStatus = 'success';
    else if (completion === 'CANCELLED') paddockStatus = 'cancelled';
    else paddockStatus = 'failure';
  } else if (progress === 'RUNNING') {
    paddockStatus = 'in_progress';
  } else if (progress === 'PENDING') {
    paddockStatus = 'queued';
  }

  return { progress, completion, paddockStatus };
}

module.exports = {
  generateAscToken,
  getScmRepositoryId,
  getGitReferenceId,
  triggerCiBuildRun,
  getBuildRunStatus
};
