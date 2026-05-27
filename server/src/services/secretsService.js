const axios = require('axios');
const sodium = require('libsodium-wrappers');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * Encrypt a secret value using the repository public key
 * @param {string} secretValue - The raw secret value
 * @param {string} publicKeyBase64 - The base64-encoded public key from GitHub
 * @returns {Promise<string>} Base64-encoded encrypted secret value
 */
async function encryptWithPublicKey(secretValue, publicKeyBase64) {
  await sodium.ready;
  const binKey = sodium.from_base64(publicKeyBase64, sodium.base64_variants.ORIGINAL);
  const binSec = sodium.from_string(secretValue);
  const encBytes = sodium.crypto_box_seal(binSec, binKey);
  return sodium.to_base64(encBytes, sodium.base64_variants.ORIGINAL);
}

/**
 * Fetch the public key of a GitHub repository
 * @param {string} accessToken
 * @param {string} repoFullName
 * @returns {Promise<{keyId: string, key: string}>}
 */
async function getRepoPublicKey(accessToken, repoFullName) {
  if (DEMO_MODE) {
    return { keyId: 'mock_key_id', key: 'mock_public_key_base64' };
  }

  const response = await axios.get(`https://api.github.com/repos/${repoFullName}/actions/secrets/public-key`, {
    headers: { Authorization: `token ${accessToken}` }
  });
  
  return {
    keyId: response.data.key_id,
    key: response.data.key
  };
}

/**
 * Set a repository secret
 * @param {string} accessToken
 * @param {string} repoFullName
 * @param {string} secretName
 * @param {string} secretValue
 */
async function setRepoSecret(accessToken, repoFullName, secretName, secretValue) {
  if (DEMO_MODE) {
    console.log(`[Demo] Injected secret ${secretName} into repository ${repoFullName}`);
    return true;
  }

  const { keyId, key } = await getRepoPublicKey(accessToken, repoFullName);
  const encryptedValue = await encryptWithPublicKey(secretValue, key);

  const url = `https://api.github.com/repos/${repoFullName}/actions/secrets/${secretName}`;
  await axios.put(url, {
    encrypted_value: encryptedValue,
    key_id: keyId
  }, {
    headers: { Authorization: `token ${accessToken}` }
  });

  return true;
}

/**
 * Delete a repository secret
 * @param {string} accessToken
 * @param {string} repoFullName
 * @param {string} secretName
 */
async function deleteRepoSecret(accessToken, repoFullName, secretName) {
  if (DEMO_MODE) {
    console.log(`[Demo] Cleaned up/deleted secret ${secretName} from repository ${repoFullName}`);
    return true;
  }

  try {
    const url = `https://api.github.com/repos/${repoFullName}/actions/secrets/${secretName}`;
    await axios.delete(url, {
      headers: { Authorization: `token ${accessToken}` }
    });
    return true;
  } catch (err) {
    // If secret already deleted or not found, ignore error
    console.warn(`Could not delete secret ${secretName} from ${repoFullName}: ${err.message}`);
    return false;
  }
}

/**
 * Bulk inject all required build secrets
 */
async function injectBuildSecrets(accessToken, repoFullName, secretsMap) {
  for (const [name, value] of Object.entries(secretsMap)) {
    if (value !== undefined && value !== null) {
      await setRepoSecret(accessToken, repoFullName, name, value.toString());
    }
  }
}

/**
 * Bulk cleanup all injected build secrets
 */
async function cleanupBuildSecrets(accessToken, repoFullName, secretNamesList) {
  for (const name of secretNamesList) {
    await deleteRepoSecret(accessToken, repoFullName, name);
  }
}

module.exports = {
  getRepoPublicKey,
  setRepoSecret,
  deleteRepoSecret,
  injectBuildSecrets,
  cleanupBuildSecrets
};
