const { Transaction, User } = require('../models');

const transactionController = {
    // Create transaction/order from React Native app (mutawwif menu)
    createTransaction: async (req, res) => {
        try {
            const userId = req.user.id;
            const {
                mutawwif_id,
                service_type,
                service_name,
                service_date,
                people_count,
                total_amount,
                payment_method,
                payment_type, // 'full' or 'deposit'
                promo_code,
                special_requests,
                customer_notes
            } = req.body;

            console.log('📥 Transaction Request:', {
                userId,
                mutawwif_id,
                service_type,
                service_name,
                service_date,
                people_count,
                total_amount
            });

            // Validate required fields (mutawwif_id is optional/nullable)
            if (!service_type || !service_name || !service_date || !people_count || !total_amount) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: service_type, service_name, service_date, people_count, total_amount'
                });
            }

            // Check if user exists in database
            const userExists = await User.findById(userId);
            if (!userExists) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found. Please login again.',
                    code: 'USER_NOT_FOUND'
                });
            }

            // Create transaction using Transaction model
            const transaction = await Transaction.create({
                user_id: userId,
                mutawwif_id: mutawwif_id || null,
                service_type,
                service_name,
                service_date,
                people_count,
                total_amount,
                payment_method,
                payment_type,
                promo_code,
                special_requests,
                customer_notes
            });

            console.log('✅ Transaction created:', transaction);

            res.status(201).json({
                success: true,
                message: 'Transaction created successfully',
                data: transaction
            });
        } catch (error) {
            console.error('❌ Create transaction error:', error);
            console.error('Error stack:', error.stack);
            
            // Provide more specific error messages
            let errorMessage = 'Internal server error';
            if (error.message.includes('Mutawwif not found')) {
                errorMessage = 'Mutawwif guide not found. Please select a valid guide.';
            } else if (error.message.includes('Foreign key constraint')) {
                errorMessage = 'Invalid user or mutawwif ID';
            } else if (error.message) {
                errorMessage = error.message;
            }

            res.status(500).json({
                success: false,
                message: errorMessage,
                error: error.message,
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    },

    // Get user's transactions/orders (for React Native app)
    getUserTransactions: async (req, res) => {
        try {
            const userId = req.user.id;
            const { status } = req.query;

            const transactions = await Transaction.findByUserId(userId, { status });

            res.json({
                success: true,
                data: transactions
            });
        } catch (error) {
            console.error('Get user transactions error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get transaction by ID (for React Native app)
    getTransactionById: async (req, res) => {
        try {
            const userId = req.user.id;
            const { id } = req.params;

            const transaction = await Transaction.findById(id, userId);

            if (!transaction) {
                return res.status(404).json({
                    success: false,
                    message: 'Transaction not found'
                });
            }

            res.json({
                success: true,
                data: transaction
            });
        } catch (error) {
            console.error('Get transaction error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Update payment status (when payment is completed)
    updatePaymentStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const { payment_status, payment_proof } = req.body;

            // Validate payment status
            const validStatuses = ['pending', 'paid', 'expired', 'failed'];
            if (!payment_status || !validStatuses.includes(payment_status)) {
                return res.status(400).json({
                    success: false,
                    message: `Payment status must be one of: ${validStatuses.join(', ')}`
                });
            }

            // Check if id is order_id (string like "ORD-...") or database ID (number)
            let transactionId = id;
            if (id.startsWith('ORD-')) {
                // Find transaction by order_id
                const { Order } = require('../models');
                const order = await Order.findByOrderId(id);
                if (!order) {
                    return res.status(404).json({
                        success: false,
                        message: 'Transaction not found'
                    });
                }
                transactionId = order.id;
            }

            // Update payment status using Transaction model
            const updatedTransaction = await Transaction.updatePaymentStatus(
                transactionId,
                payment_status,
                payment_proof
            );

            console.log('✅ Payment status updated:', {
                transaction_id: transactionId,
                payment_status,
                order_id: updatedTransaction.order_id
            });

            res.json({
                success: true,
                message: 'Payment status updated successfully',
                data: updatedTransaction
            });
        } catch (error) {
            console.error('Update payment status error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = transactionController;

