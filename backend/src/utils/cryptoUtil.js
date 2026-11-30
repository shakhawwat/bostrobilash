const crypto = require('crypto');

// Use META_CAPI_ENCRYPTION_KEY or derive from SESSION_SECRET
function getEncryptionKey() {
  const secret = process.env.META_CAPI_ENCRYPTION_KEY || process.env.SESSION_SECRET || 'bostrobilash_capi_secret_key_2026';
  return crypto.createHash('sha256').update(String(secret)).digest();
}

/**
 * Encrypts a plain text string using AES-256-GCM.
 */
function encryptSecret(plainText) {
  if (!plainText || typeof plainText !== 'string') return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a ciphertext string using AES-256-GCM.
 */
function decryptSecret(cipherText) {
  if (!cipherText || typeof cipherText !== 'string') return null;
  const parts = cipherText.split(':');
  if (parts.length !== 3) return null;
  const [ivHex, authTagHex, encryptedHex] = parts;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption failed for secret:', err.message);
    return null;
  }
}

/**
 * Normalizes and hashes user data (email, phone, etc.) for Meta SHA-256 compliance
 */
function hashUserData(value) {
  if (!value) return undefined;
  const normalized = String(value).trim().toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

module.exports = {
  encryptSecret,
  decryptSecret,
  hashUserData
};
