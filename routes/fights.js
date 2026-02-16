const express = require('express');
const router = express.Router();
const fightController = require('../controllers/fightController');

const requireAuth = (req, res, next) => {
    if (!req.session.userId) return res.redirect('/');
    next();
};

const requireApiAuth = (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    next();
};

router.get('/generate', requireAuth, fightController.getGeneratePage);
router.get('/api/generate-data', requireApiAuth, fightController.getGenerateData);
router.post('/generate', requireApiAuth, fightController.generateFights);

module.exports = router;
