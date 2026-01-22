const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// All routes require authentication and admin privileges
router.use(authMiddleware);
router.use(adminMiddleware);

// Get all orders (with filters)
router.get('/', orderController.getAllOrders);

// Get order statistics
router.get('/stats', orderController.getOrderStats);

// Get order by ID
router.get('/:id', orderController.getOrderById);

// Update order status
router.patch('/:id/status', orderController.updateOrderStatus);

// Reject order
router.patch('/:id/reject', orderController.rejectOrder);

module.exports = router;

