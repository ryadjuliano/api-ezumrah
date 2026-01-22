const express = require('express');
const router = express.Router();
const callbackController = require('../controllers/callbackController');

// Payment callback routes (no auth required - public endpoints)
router.get('/payment/finish', callbackController.handleFinish);
router.get('/payment/error', callbackController.handleError);
router.get('/payment/pending', callbackController.handlePending);

module.exports = router;
