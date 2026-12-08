const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getHubs, toggleHubOperational } = require('../controllers/hubController');

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), toggleHubOperational);

module.exports = router;
