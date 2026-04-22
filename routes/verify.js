const express = require('express');
const { queryOne, queryAll, runSql } = require('../db/init');
const { generateOTP, getOTPExpiry, isOTPExpired } = require('../utils/otp');
const { generateToken, getTokenExpiry, isTokenExpired } = require('../utils/token');
const { decryptBuffer } = require('../utils/crypto');
const path = require('path');
const fs = require('fs');

const router = express.Router();

router.get('/', (req, res) => {
    const { uid } = req.query;
    if (!uid) {
        return res.render('verify', { stage: 'error', message: 'No identity card UID provided.', uid: null, requestId: null, ownerName: null });
    }

    const user = queryOne('SELECT * FROM users WHERE uid = ?', [uid]);
    if (!user) {
        return res.render('verify', { stage: 'error', message: 'Invalid identity card.', uid, requestId: null, ownerName: null });
    }

    const otp = generateOTP();
    const otpExpiry = getOTPExpiry(5);
    const ip = req.ip || req.connection.remoteAddress;
    const device = req.headers['user-agent'] || 'Unknown';

    const { lastId } = runSql(
        'INSERT INTO access_requests (user_id, otp, otp_expires_at, requester_ip, requester_device) VALUES (?, ?, ?, ?, ?)',
        [user.id, otp, otpExpiry, ip, device]
    );

    runSql(
        'INSERT INTO access_logs (user_id, access_request_id, requester_ip, requester_device, action, status, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [user.id, lastId, ip, device, 'access_request', 'pending', `Access requested from ${ip}`]
    );

    console.log(`\n📱 OTP for ${user.name} (${user.email}): ${otp}\n`);

    res.render('verify', {
        stage: 'otp',
        message: `Access request sent to ${user.name}. An OTP has been sent to the card owner. Please enter it once the owner approves.`,
        uid, requestId: lastId, ownerName: user.name
    });
});

router.post('/otp', (req, res) => {
    const { uid, requestId, otp } = req.body;
    const user = queryOne('SELECT * FROM users WHERE uid = ?', [uid]);
    if (!user) return res.render('verify', { stage: 'error', message: 'Invalid identity card.', uid, requestId: null, ownerName: null });

    const request = queryOne('SELECT * FROM access_requests WHERE id = ? AND user_id = ?', [requestId, user.id]);
    if (!request) return res.render('verify', { stage: 'error', message: 'Access request not found.', uid, requestId, ownerName: null });

    if (request.status === 'denied') {
        return res.render('verify', { stage: 'denied', message: 'The card owner has denied your access request.', uid, requestId, ownerName: user.name });
    }

    if (request.status !== 'approved') {
        return res.render('verify', {
            stage: 'otp', message: 'Owner has not yet approved. Please wait.', uid, requestId, ownerName: user.name
        });
    }

    if (isOTPExpired(request.otp_expires_at)) {
        runSql("UPDATE access_requests SET status = 'expired' WHERE id = ?", [requestId]);
        runSql('INSERT INTO access_logs (user_id, access_request_id, requester_ip, action, status, details) VALUES (?, ?, ?, ?, ?, ?)',
            [user.id, requestId, req.ip, 'otp_verify', 'expired', 'OTP expired']);
        return res.render('verify', { stage: 'error', message: 'OTP expired. Scan QR again.', uid, requestId, ownerName: null });
    }

    if (request.otp !== otp) {
        runSql('INSERT INTO access_logs (user_id, access_request_id, requester_ip, action, status, details) VALUES (?, ?, ?, ?, ?, ?)',
            [user.id, requestId, req.ip, 'otp_verify', 'failed', 'Incorrect OTP']);
        return res.render('verify', { stage: 'otp', message: 'Incorrect OTP. Try again.', uid, requestId, ownerName: user.name });
    }

    const token = generateToken();
    const tokenExpiry = getTokenExpiry(2);
    runSql('INSERT INTO session_tokens (token, access_request_id, user_id, expires_at) VALUES (?, ?, ?, ?)',
        [token, requestId, user.id, tokenExpiry]);
    runSql("UPDATE access_requests SET status = 'completed' WHERE id = ?", [requestId]);
    runSql('INSERT INTO access_logs (user_id, access_request_id, requester_ip, action, status, details) VALUES (?, ?, ?, ?, ?, ?)',
        [user.id, requestId, req.ip, 'otp_verify', 'success', 'Access granted for 2 minutes']);

    res.redirect(`/verify/view/${token}`);
});

router.get('/view/:token', (req, res) => {
    const tokenRow = queryOne('SELECT * FROM session_tokens WHERE token = ?', [req.params.token]);
    if (!tokenRow) return res.render('verify', { stage: 'error', message: 'Invalid access token.', uid: null, requestId: null, ownerName: null });
    if (isTokenExpired(tokenRow.expires_at)) return res.render('verify', { stage: 'expired', message: 'Session expired.', uid: null, requestId: null, ownerName: null });

    const user = queryOne('SELECT * FROM users WHERE id = ?', [tokenRow.user_id]);
    const documents = queryAll('SELECT * FROM documents WHERE user_id = ?', [tokenRow.user_id]);
    const expiresAt = new Date(tokenRow.expires_at).getTime();

    res.render('viewer', { user: { name: user.name, uid: user.uid }, documents, token: req.params.token, expiresAt });
});

router.get('/doc/:token/:docId', (req, res) => {
    const tokenRow = queryOne('SELECT * FROM session_tokens WHERE token = ?', [req.params.token]);
    if (!tokenRow || isTokenExpired(tokenRow.expires_at)) return res.status(403).json({ error: 'Access expired' });

    const doc = queryOne('SELECT * FROM documents WHERE id = ? AND user_id = ?', [req.params.docId, tokenRow.user_id]);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    try {
        const encryptedData = fs.readFileSync(doc.encrypted_path);
        const decrypted = decryptBuffer(encryptedData, doc.iv, tokenRow.user_id);
        const ext = path.extname(doc.original_filename).toLowerCase();
        const mimeTypes = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif' };
        res.set({ 'Content-Type': mimeTypes[ext] || 'application/octet-stream', 'Content-Disposition': 'inline', 'Cache-Control': 'no-store' });
        res.send(decrypted);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Decryption failed' });
    }
});

module.exports = router;
