const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const MASTER_KEY = 'smart-id-card-master-encryption-key!'; // In production, use env var

function deriveKey(userId) {
    return crypto.scryptSync(MASTER_KEY + String(userId), 'salt', 32);
}

function encryptBuffer(buffer, userId) {
    const key = deriveKey(userId);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    return {
        encrypted,
        iv: iv.toString('hex')
    };
}

function decryptBuffer(encryptedBuffer, ivHex, userId) {
    const key = deriveKey(userId);
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    const decrypted = Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
    return decrypted;
}

module.exports = { encryptBuffer, decryptBuffer };
