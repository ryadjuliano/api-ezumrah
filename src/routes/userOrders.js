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

// Get tracking status and mutawif location for an order (for Track Mutawif screen)
router.get('/tracking/:orderId', orderController.getOrderTrackingStatus);

// Cancel an order (for Track Mutawif bottom sheet)
router.post('/cancel/:orderId', orderController.cancelUserOrder);

// Get specific order by ID (user's own order)
router.get('/:id', orderController.getOrderById);

module.exports = router;
