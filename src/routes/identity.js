const express = require('express');
const router = express.Router();
const identityController = require('../controllers/identityController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Check identity credentials status
router.get('/status', identityController.checkIdentityStatus);

// Update identity credentials (with file upload)
router.post('/update', identityController.updateIdentityCredentials);

module.exports = router;
