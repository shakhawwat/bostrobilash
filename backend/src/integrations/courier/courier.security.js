/**
 * Bostrobilash (বস্ত্রবিলাস) — Courier Credential Security & Encryption Module
 * Authenticated AES-256-GCM encryption for courier API credentials and tokens.
 */

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96-bit IV for AES-GCM

/**
 * Derives a 32-byte Buffer from COURIER_ENCRYPTION_KEY environment variable.
 * @returns {Buffer}
 */
function getEncryptionKeyBuffer() {
  const envKey = process.env.COURIER_ENCRYPTION_KEY;
  if (!envKey) {
    throw new Error('COURIER_ENCRYPTION_KEY is not defined in environment variables. Credential encryption disabled.');
  }

  // If 64 hex characters (32 bytes hex)
  if (/^[0-9a-fA-F]{64}$/.test(envKey)) {
    return Buffer.from(envKey, 'hex');
  }

  // Fallback: derive 32-byte key using sha256
  return crypto.createHash('sha256').update(envKey).digest();
}

/**
 * Encrypts a plaintext string or object using AES-256-GCM.
 * @param {string|object} data - Data to encrypt
 * @returns {{ iv: string, tag: string, ciphertext: string }}
 */
function encrypt(data) {
  if (data === null || data === undefined) return null;
  const text = typeof data === 'object' ? JSON.stringify(data) : String(data);
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let ciphertext = cipher.update(text, 'utf8', 'hex');
  ciphertext += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    ciphertext
  };
}

/**
 * Decrypts an encrypted payload using AES-256-GCM.
 * @param {{ iv: string, tag: string, ciphertext: string }} encrypted
 * @param {boolean} parseJson - Whether to parse the result as JSON
 * @returns {string|object}
 */
function decrypt(encrypted, parseJson = false) {
  if (!encrypted || !encrypted.iv || !encrypted.tag || !encrypted.ciphertext) {
    return null;
  }
  const key = getEncryptionKeyBuffer();
  const iv = Buffer.from(encrypted.iv, 'hex');
  const tag = Buffer.from(encrypted.tag, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(encrypted.ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  if (parseJson) {
    try {
      return JSON.parse(decrypted);
    } catch {
      return decrypted;
    }
  }
  return decrypted;
}

/**
 * Masks a sensitive string for frontend display or logging.
 * @param {string} str - Raw secret string
 * @returns {string}
 */
function maskSecret(str) {
  if (!str || typeof str !== 'string') return '••••••••';
  if (str.length <= 4) return '••••';
  const visible = str.slice(-4);
  return '••••••••' + visible;
}

/**
 * Recursively masks sensitive fields in an object so credentials are never sent to frontend.
 * @param {object} obj - Object containing credentials
 * @returns {object}
 */
function maskCredentials(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const masked = { ...obj };
  const sensitiveKeys = [
    'clientSecret',
    'client_secret',
    'secretKey',
    'secret_key',
    'apiKey',
    'api_key',
    'password',
    'apiSecret',
    'api_secret',
    'accessToken',
    'access_token',
    'refreshToken',
    'refresh_token',
    'token'
  ];

  for (const [k, v] of Object.entries(masked)) {
    if (sensitiveKeys.includes(k) && typeof v === 'string') {
      masked[k] = maskSecret(v);
    } else if (typeof v === 'object' && v !== null) {
      masked[k] = maskCredentials(v);
    }
  }
  return masked;
}

/**
 * Validates whether a valid 256-bit encryption key is configured in the environment.
 * @returns {boolean}
 */
function isEncryptionConfigured() {
  const envKey = process.env.COURIER_ENCRYPTION_KEY;
  if (!envKey) return false;
  if (/^[0-9a-fA-F]{64}$/.test(envKey)) return true;
  return Buffer.byteLength(envKey, 'utf8') >= 32;
}

module.exports = {
  encrypt,
  decrypt,
  maskSecret,
  maskCredentials,
  getEncryptionKeyBuffer,
  isEncryptionConfigured
};
