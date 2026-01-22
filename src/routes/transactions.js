const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Create transaction/order (from React Native mutawwif menu)
router.post('/', transactionController.createTransaction);

// Get user's transactions
router.get('/', transactionController.getUserTransactions);

// Get transaction by ID
router.get('/:id', transactionController.getTransactionById);

// Update payment status
router.patch('/:id/payment', transactionController.updatePaymentStatus);

module.exports = router;

