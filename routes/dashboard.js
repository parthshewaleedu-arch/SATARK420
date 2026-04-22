const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');
const { queryAll, queryOne, runSql } = require('../db/init');
const { encryptBuffer } = require('../utils/crypto');

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.gif'];
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, allowed.includes(ext));
    }
});

function requireAuth(req, res, next) {
    if (!req.session.user) return res.redirect('/auth/login');
    next();
}

router.get('/', requireAuth, (req, res) => {
    const userId = req.session.user.id;
    const documents = queryAll('SELECT * FROM documents WHERE user_id = ? ORDER BY uploaded_at DESC', [userId]);
    const accessRequests = queryAll("SELECT * FROM access_requests WHERE user_id = ? AND status = 'pending' ORDER BY created_at DESC", [userId]);
    const accessLogs = queryAll('SELECT * FROM access_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [userId]);

    res.render('dashboard', { documents, accessRequests, accessLogs, uid: req.session.user.uid });
});

router.post('/upload', requireAuth, upload.single('document'), (req, res) => {
    try {
        if (!req.file) return res.redirect('/dashboard?error=No file uploaded');
        const { docName, docType } = req.body;
        if (!docName || !docType) return res.redirect('/dashboard?error=Document name and type are required');

        const userId = req.session.user.id;
        const { encrypted, iv } = encryptBuffer(req.file.buffer, userId);

        const uploadDir = path.join(__dirname, '..', 'data', 'uploads', String(userId));
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

        const filename = `${Date.now()}_${req.file.originalname}.enc`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, encrypted);

        runSql('INSERT INTO documents (user_id, doc_name, doc_type, original_filename, encrypted_path, iv) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, docName, docType, req.file.originalname, filepath, iv]);

        res.redirect('/dashboard?success=Document uploaded successfully');
    } catch (err) {
        console.error(err);
        res.redirect('/dashboard?error=Upload failed');
    }
});

router.post('/delete-doc/:id', requireAuth, (req, res) => {
    const doc = queryOne('SELECT * FROM documents WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
    if (doc) {
        if (fs.existsSync(doc.encrypted_path)) fs.unlinkSync(doc.encrypted_path);
        runSql('DELETE FROM documents WHERE id = ?', [doc.id]);
    }
    res.redirect('/dashboard?success=Document deleted');
});

router.post('/update-disclosure/:id', requireAuth, (req, res) => {
    const { allow_name, allow_photo, allow_id_last4, allow_dob, allow_full } = req.body;
    runSql('UPDATE documents SET allow_name=?, allow_photo=?, allow_id_last4=?, allow_dob=?, allow_full=? WHERE id=? AND user_id=?',
        [allow_name ? 1 : 0, allow_photo ? 1 : 0, allow_id_last4 ? 1 : 0, allow_dob ? 1 : 0, allow_full ? 1 : 0, req.params.id, req.session.user.id]);
    res.redirect('/dashboard?success=Disclosure settings updated');
});

router.get('/qr', requireAuth, async (req, res) => {
    try {
        const uid = req.session.user.uid;
        const host = req.protocol + '://' + req.get('host');
        const url = `${host}/verify?uid=${uid}`;
        const qrDataUrl = await QRCode.toDataURL(url, { width: 400, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } });
        res.json({ qr: qrDataUrl, url });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'QR generation failed' });
    }
});

module.exports = router;
