const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    if (req.session.userId) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/auth/login');
    }
});

router.get('/dashboard', (req, res) => {
    // Rely on Auth check in controller or middleware.
    // For simplicity, let's redirect to specific controller that handles dashboard
    if (!req.session.userId) return res.redirect('/auth/login');
    // Dispatch to team controller for dashboard data
    const teamController = require('../controllers/teamController');
    teamController.getDashboard(req, res);
});

module.exports = router;
