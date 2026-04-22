const crypto = require('crypto');

function generateOTP() {
    return crypto.randomInt(100000, 999999).toString();
}

function isOTPExpired(expiresAt) {
    return new Date() > new Date(expiresAt);
}

function getOTPExpiry(minutes = 5) {
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + minutes);
    return expiry.toISOString();
}

module.exports = { generateOTP, isOTPExpired, getOTPExpiry };
