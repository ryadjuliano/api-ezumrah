const express = require('express');
const router = express.Router();
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const serviceUploadController = require('../controllers/serviceUploadController');

// Admin-only upload endpoint for service photos
router.use(authMiddleware);
router.use(adminMiddleware);

// POST /api/v1/service-uploads/photos
router.post('/photos', serviceUploadController.uploadPhotos);

module.exports = router;

