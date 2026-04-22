const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { queryOne, runSql } = require('../db/init');

const router = express.Router();

router.get('/register', (req, res) => {
    if (req.session.user) return res.redirect('/dashboard');
    res.render('register', { error: null });
});

router.post('/register', async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword } = req.body;
        if (!name || !email || !phone || !password) {
            return res.render('register', { error: 'All fields are required.' });
        }
        if (password !== confirmPassword) {
            return res.render('register', { error: 'Passwords do not match.' });
        }
        if (password.length < 6) {
            return res.render('register', { error: 'Password must be at least 6 characters.' });
        }

        const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
        if (existing) {
            return res.render('register', { error: 'Email already registered.' });
        }

        const uid = uuidv4().split('-')[0].toUpperCase();
        const passwordHash = await bcrypt.hash(password, 12);

        runSql('INSERT INTO users (uid, name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)',
            [uid, name, email, phone, passwordHash]);

        const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
        req.session.user = { id: user.id, uid: user.uid, name: user.name, email: user.email, phone: user.phone };
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.render('register', { error: 'Registration failed. Please try again.' });
    }
});

router.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/dashboard');
    res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.render('login', { error: 'All fields are required.' });
        }

        const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) {
            return res.render('login', { error: 'Invalid email or password.' });
        }

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
            return res.render('login', { error: 'Invalid email or password.' });
        }

        req.session.user = { id: user.id, uid: user.uid, name: user.name, email: user.email, phone: user.phone };
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.render('login', { error: 'Login failed. Please try again.' });
    }
});

router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

module.exports = router;
