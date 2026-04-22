const express = require('express');
const { queryAll, queryOne, runSql } = require('../db/init');

const router = express.Router();

function requireAuth(req, res, next) {
    if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
    next();
}

router.get('/access-requests', requireAuth, (req, res) => {
    const requests = queryAll("SELECT * FROM access_requests WHERE user_id = ? AND status = 'pending' ORDER BY created_at DESC", [req.session.user.id]);
    res.json(requests);
});

router.post('/access-requests/:id/approve', requireAuth, (req, res) => {
    const request = queryOne('SELECT * FROM access_requests WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
    if (!request) return res.status(404).json({ error: 'Not found' });

    runSql("UPDATE access_requests SET status = 'approved', resolved_at = datetime('now') WHERE id = ?", [request.id]);
    runSql('INSERT INTO access_logs (user_id, access_request_id, requester_ip, requester_device, action, status, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.session.user.id, request.id, request.requester_ip, request.requester_device, 'owner_decision', 'approved', 'Owner approved']);

    res.json({ success: true, otp: request.otp });
});

router.post('/access-requests/:id/deny', requireAuth, (req, res) => {
    const request = queryOne('SELECT * FROM access_requests WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
    if (!request) return res.status(404).json({ error: 'Not found' });

    runSql("UPDATE access_requests SET status = 'denied', resolved_at = datetime('now') WHERE id = ?", [request.id]);
    runSql('INSERT INTO access_logs (user_id, access_request_id, requester_ip, requester_device, action, status, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.session.user.id, request.id, request.requester_ip, request.requester_device, 'owner_decision', 'denied', 'Owner denied']);

    res.json({ success: true });
});

router.get('/access-logs', requireAuth, (req, res) => {
    const logs = queryAll('SELECT * FROM access_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [req.session.user.id]);
    res.json(logs);
});

router.get('/check-request-status/:id', (req, res) => {
    const request = queryOne('SELECT status FROM access_requests WHERE id = ?', [req.params.id]);
    if (!request) return res.status(404).json({ error: 'Not found' });
    res.json({ status: request.status });
});

module.exports = router;
