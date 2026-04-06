const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Public route - Get all active services
router.get('/public', serviceController.getAllActiveServices);

// Admin route - list all services (any status)
router.get('/admin', authMiddleware, adminMiddleware, serviceController.getAllServicesAdmin);

// All routes below require authentication (user/mutawwif)
router.use(authMiddleware);

// Create a new service
router.post('/', serviceController.createService);

// Get all services for authenticated mutawwif
router.get('/my-services', serviceController.getMyServices);

// Get service by ID
router.get('/:id', serviceController.getServiceById);

// Update service
router.put('/:id', serviceController.updateService);
router.patch('/:id', serviceController.updateService);

// Delete service
router.delete('/:id', serviceController.deleteService);

module.exports = router;
