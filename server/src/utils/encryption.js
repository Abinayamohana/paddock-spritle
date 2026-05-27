const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

function getKey() {
  if (!ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY is not defined in .env file!');
  }
  // Hex key is 64 characters = 32 bytes
  return Buffer.from(ENCRYPTION_KEY, 'hex');
}

/**
 * Encrypt a string or buffer
 * @param {string|Buffer} data - Content to encrypt
 * @returns {object} { iv: string, encryptedValue: string }
 */
function encrypt(data) {
  const iv = crypto.randomBytes(16);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  const bufferInput = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
  const encrypted = Buffer.concat([
    cipher.update(bufferInput),
    cipher.final()
  ]);
  
  return {
    iv: iv.toString('hex'),
    encryptedValue: encrypted.toString('hex')
  };
}

/**
 * Decrypt encrypted data to a raw Buffer
 * @param {string} encryptedValueHex - Encrypted data in hex format
 * @param {string} ivHex - Initialization vector in hex format
 * @returns {Buffer} decrypted buffer
 */
function decrypt(encryptedValueHex, ivHex) {
  const iv = Buffer.from(ivHex, 'hex');
  const key = getKey();
  const encrypted = Buffer.from(encryptedValueHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final()
  ]);
  
  return decrypted;
}

module.exports = {
  encrypt,
  decrypt
};
