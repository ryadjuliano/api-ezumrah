const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authMiddleware } = require('../middleware/auth');

// Create payment (protected route)
router.post('/create', authMiddleware, paymentController.createPayment);

// Check payment status (protected route)
router.get('/status/:order_id', authMiddleware, paymentController.checkPaymentStatus);

// Cancel payment (protected route)
router.post('/cancel/:order_id', authMiddleware, paymentController.cancelPayment);

// Get Bank List from ToyyibPay (protected route)
router.get('/get-bank', authMiddleware, paymentController.getBank);

// Get Bill Transactions from ToyyibPay (protected route)
router.post('/get-bill-transactions', authMiddleware, paymentController.getBillTransactions);

// ToyyibPay callback webhook (public route - no auth required)
router.post('/callback', paymentController.handleCallback);

// Legacy Midtrans notification (keep for backward compatibility if needed)
// router.post('/notification', paymentController.handleNotification);

module.exports = router;
