const { v4: uuidv4 } = require('uuid');

function generateToken() {
    return uuidv4();
}

function getTokenExpiry(minutes = 2) {
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + minutes);
    return expiry.toISOString();
}

function isTokenExpired(expiresAt) {
    return new Date() > new Date(expiresAt);
}

module.exports = { generateToken, getTokenExpiry, isTokenExpired };
