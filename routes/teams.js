const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');

// Middleware to check auth
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    next();
};

const requirePageAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/');
    }
    next();
};

// Pages
router.get('/register', requirePageAuth, teamController.getRegisterPage);

// API Data
router.get('/api/register-data', requireAuth, teamController.getRegisterData);

// API Transaccional
router.post('/register-unified', requireAuth, teamController.registerUnified);

// Cities
router.get('/cities', requireAuth, teamController.getCities);

// API CRUD APIs - JSON responses
// Owners
router.get('/owners', requireAuth, teamController.getOwners);
router.post('/owners', requireAuth, teamController.createOwner);
router.put('/owners/:id', requireAuth, teamController.updateOwner);
router.delete('/owners/:id', requireAuth, teamController.deleteOwner);

// Teams
router.get('/data', requireAuth, teamController.getTeams); // General list
router.get('/details/:id', requireAuth, teamController.getTeamDetails);
router.post('/', requireAuth, teamController.createTeam);
router.put('/:id', requireAuth, teamController.updateTeam);
router.delete('/:id', requireAuth, teamController.deleteTeam);

// Fighters
router.get('/fighters', requireAuth, teamController.getFighters);
router.post('/fighters', requireAuth, teamController.createFighter);
router.put('/fighters/:id', requireAuth, teamController.updateFighter);
router.delete('/fighters/:id', requireAuth, teamController.deleteFighter);

module.exports = router;
