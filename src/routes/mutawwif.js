const express = require('express');
const router = express.Router();
const mutawwifController = require('../controllers/mutawwifController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// All mutawwif admin routes require authenticated admin
router.use(authMiddleware);
router.use(adminMiddleware);

// GET /api/v1/mutawwif - list all mutawwif
router.get('/', mutawwifController.list);

module.exports = router;

