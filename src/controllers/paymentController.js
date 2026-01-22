const ToyyibPayService = require('../services/toyyibPayService');
const { Order, User } = require('../models');

const paymentController = {
    // Create ToyyibPay payment transaction
    createPayment: async (req, res) => {
        try {
            const userId = req.user.id;
            const { order_id } = req.body;

            // Validate input
            if (!order_id) {
                return res.status(400).json({
                    success: false,
                    message: 'Order ID is required'
                });
            }

            // Get order from database
            const order = await Order.findByOrderId(order_id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Verify order belongs to user
            if (order.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized to access this order'
                });
            }

            // Check if order is already paid
            if (order.payment_status === 'paid') {
                return res.status(400).json({
                    success: false,
                    message: 'Order is already paid'
                });
            }

            // Get user details to ensure we have phone number
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            // Ensure we have a phone number (ToyyibPay requires it)
            let customerPhone = order.customer_phone || user.phone;
            
            // Use default phone number for testing if user doesn't have one
            if (!customerPhone || customerPhone.trim() === '') {
                // Default Malaysian phone number for testing (ToyyibPay requires valid format)
                customerPhone = '60123456789'; // Format: 60 (Malaysia country code) + 123456789
                console.warn(`⚠️  No phone number for user ${userId} (${user.email}), using default test number: ${customerPhone}`);
            }
            
            // Clean phone number (remove spaces, dashes, etc.)
            customerPhone = customerPhone.trim().replace(/[\s\-\(\)]/g, '');

            // Create ToyyibPay bill
            const billData = {
                order_id: order.order_id,
                bill_name: order.service_name || `Order ${order.order_id}`,
                bill_description: `Payment for ${order.service_type} - ${order.service_name}`,
                amount: order.total_amount, // Amount in RM
                customer_name: order.customer_name || user.name || 'Customer',
                customer_email: order.customer_email || user.email,
                customer_phone: customerPhone,
                external_reference_no: order.order_id
            };

            const bill = await ToyyibPayService.createBill(billData);

            // Store bill code in order for reference
            await Order.update(order.id, {
                payment_reference: bill.bill_code
            });

            res.status(201).json({
                success: true,
                message: 'Payment bill created successfully',
                data: {
                    order_id: order.order_id,
                    bill_code: bill.bill_code,
                    payment_url: bill.payment_url,
                    amount: bill.amount,
                    redirect_url: bill.payment_url // For compatibility
                }
            });
        } catch (error) {
            console.error('Create payment error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Check payment status
    checkPaymentStatus: async (req, res) => {
        try {
            const { order_id } = req.params;
            const userId = req.user.id;

            // Get order from database
            const order = await Order.findByOrderId(order_id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Verify order belongs to user
            if (order.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized to access this order'
                });
            }

            // Check status from ToyyibPay using bill code
            let toyyibPayStatus = null;
            if (order.payment_reference) {
                toyyibPayStatus = await ToyyibPayService.checkTransactionStatus(order.payment_reference);
            }

            res.json({
                success: true,
                data: {
                    order_id: order.order_id,
                    payment_status: order.payment_status,
                    order_status: order.status,
                    toyyibpay_status: toyyibPayStatus
                }
            });
        } catch (error) {
            console.error('Check payment status error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Handle ToyyibPay callback webhook
    handleCallback: async (req, res) => {
        try {
            const callbackData = req.body;

            console.log('📥 Received ToyyibPay callback:', callbackData);

            // Process callback
            const processedData = await ToyyibPayService.handleCallback(callbackData);
            
            // Get order
            const order = await Order.findByOrderId(processedData.order_id);
            
            if (!order) {
                console.error('Order not found:', processedData.order_id);
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Update order based on payment status
            const updateData = {
                payment_status: processedData.payment_status,
                payment_method: 'toyyibpay',
                payment_date: processedData.transaction_time
            };

            // If paid, update order status
            if (processedData.payment_status === 'paid') {
                updateData.status = 'confirmed';
                updateData.confirmed_at = new Date();
            } else if (processedData.payment_status === 'failed') {
                updateData.status = 'cancelled';
            }

            await Order.update(order.id, updateData);

            console.log('✅ Order updated:', {
                order_id: processedData.order_id,
                payment_status: processedData.payment_status
            });

            res.json({
                success: true,
                message: 'Callback processed successfully'
            });
        } catch (error) {
            console.error('❌ Handle callback error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Cancel payment
    cancelPayment: async (req, res) => {
        try {
            const { order_id } = req.params;
            const userId = req.user.id;

            // Get order from database
            const order = await Order.findByOrderId(order_id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Verify order belongs to user
            if (order.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized to access this order'
                });
            }

            // Inactive bill in ToyyibPay
            if (order.payment_reference) {
                await ToyyibPayService.inactiveBill(order.payment_reference);
            }

            // Update order status
            await Order.update(order.id, {
                payment_status: 'failed',
                status: 'cancelled'
            });

            res.json({
                success: true,
                message: 'Payment cancelled successfully'
            });
        } catch (error) {
            console.error('Cancel payment error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get Bill Transactions from ToyyibPay
    getBillTransactions: async (req, res) => {
        try {
            const { billCode, billpaymentStatus } = req.body;

            // Validate required fields
            if (!billCode) {
                return res.status(400).json({
                    success: false,
                    message: 'Bill Code is required'
                });
            }

            // Validate billpaymentStatus if provided
            if (billpaymentStatus && !['1', '2', '3', '4'].includes(billpaymentStatus)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid billpaymentStatus. Must be 1 (Success), 2 (Pending), 3 (Unsuccessful), or 4 (Pending)'
                });
            }

            console.log('📥 Getting bill transactions:', {
                billCode,
                billpaymentStatus: billpaymentStatus || 'all'
            });

            // Call ToyyibPay service to get bill transactions
            const transactions = await ToyyibPayService.getBillTransactions(
                billCode,
                billpaymentStatus || null
            );

            // Map status codes to readable format
            const mappedTransactions = Array.isArray(transactions) 
                ? transactions.map(transaction => ({
                    ...transaction,
                    payment_status_code: transaction.billpaymentStatus,
                    payment_status: ToyyibPayService.mapPaymentStatus(transaction.billpaymentStatus),
                    payment_date: transaction.billPaymentDate,
                    payment_channel: transaction.billpaymentChannel,
                    payment_amount: transaction.billpaymentAmount,
                    invoice_no: transaction.billpaymentInvoiceNo,
                    settlement_status: transaction.billpaymentSettlement,
                    settlement_date: transaction.billpaymentSettlementDate,
                    reference_no: transaction.billExternalReferenceNo
                }))
                : [];

            console.log('✅ Bill transactions retrieved:', {
                billCode,
                count: mappedTransactions.length
            });

            res.json({
                success: true,
                message: 'Bill transactions retrieved successfully',
                data: {
                    billCode,
                    transactions: mappedTransactions,
                    count: mappedTransactions.length
                }
            });
        } catch (error) {
            console.error('❌ Get bill transactions error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = paymentController;
