const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware } = require('../middleware/auth');

// All routes require user authentication (no admin required)
router.use(authMiddleware);

// Get user's own orders
router.get('/', orderController.getUserOrders);

// Get user's order statistics
router.get('/stats', orderController.getUserOrderStats);

// Get user's mutawwif orders specifically
router.get('/mutawwif', orderController.getMutawwifOrders);

// Get specific order by ID (user's own order)
router.get('/:id', orderController.getOrderById);

module.exports = router;
