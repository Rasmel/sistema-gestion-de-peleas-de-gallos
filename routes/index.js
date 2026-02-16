const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/', (req, res) => {
    if (req.session.userId) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/auth/login');
    }
});

router.get('/dashboard', (req, res) => {
    if (!req.session.userId) return res.redirect('/auth/login');
    res.sendFile(path.join(__dirname, '../views/dashboard.html'));
});

// API endpoint for dashboard data
router.get('/api/dashboard', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    const teamController = require('../controllers/teamController');
    teamController.getDashboardData(req, res);
});

module.exports = router;
