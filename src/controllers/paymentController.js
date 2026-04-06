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
            let billTransactions = null;
            let paymentVerified = false;
            
            if (order.payment_reference) {
                try {
                    // Get bill transactions to check payment status
                    billTransactions = await ToyyibPayService.getBillTransactions(
                        order.payment_reference,
                        '1' // Only get successful transactions
                    );
                    
                    // Check if payment is settled
                    if (billTransactions && Array.isArray(billTransactions) && billTransactions.length > 0) {
                        const latestTransaction = billTransactions[0];
                        const isPaid = latestTransaction.billpaymentStatus === '1';
                        const isSettled = latestTransaction.billpaymentSettlement === 'Settlement Done';
                        
                        console.log('📊 Payment verification:', {
                            bill_code: order.payment_reference,
                            isPaid,
                            isSettled,
                            current_payment_status: order.payment_status,
                            settlement: latestTransaction.billpaymentSettlement
                        });
                        
                        // If payment is paid and settled but order status is not updated, update it
                        if (isPaid && isSettled && order.payment_status !== 'paid') {
                            await Order.update(order.id, {
                                payment_status: 'paid',
                                status: 'confirmed',
                                payment_date: latestTransaction.billPaymentDate 
                                    ? new Date(latestTransaction.billPaymentDate.replace(/(\d{2})-(\d{2})-(\d{4})/, '$3-$2-$1'))
                                    : new Date(),
                                confirmed_at: new Date()
                            });
                            
                            // Refresh order data
                            const updatedOrder = await Order.findByOrderId(order_id);
                            order.payment_status = updatedOrder.payment_status;
                            order.status = updatedOrder.status;
                            paymentVerified = true;
                            
                            console.log('✅ Order updated from bill transactions:', {
                                order_id,
                                payment_status: order.payment_status,
                                status: order.status
                            });
                        } else if (isPaid && !isSettled) {
                            // Payment is paid but not settled yet
                            if (order.payment_status !== 'pending') {
                                await Order.update(order.id, {
                                    payment_status: 'pending',
                                    status: 'pending'
                                });
                                const updatedOrder = await Order.findByOrderId(order_id);
                                order.payment_status = updatedOrder.payment_status;
                                order.status = updatedOrder.status;
                            }
                        }
                    }
                    
                    // Also get general transaction status
                    toyyibPayStatus = await ToyyibPayService.checkTransactionStatus(order.payment_reference);
                } catch (toyyibPayError) {
                    console.warn('⚠️ Error checking ToyyibPay status:', toyyibPayError);
                }
            }

            res.json({
                success: true,
                data: {
                    order_id: order.order_id,
                    payment_status: order.payment_status,
                    order_status: order.status,
                    toyyibpay_status: toyyibPayStatus,
                    bill_transactions: billTransactions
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
            // Log raw request data for debugging
            console.log('📥 Received ToyyibPay callback request:', {
                body: req.body,
                query: req.query,
                headers: req.headers
            });

            // ToyyibPay sends data as form data or JSON
            const callbackData = req.body || req.query;

            if (!callbackData || Object.keys(callbackData).length === 0) {
                console.error('❌ Empty callback data received');
                return res.status(400).json({
                    success: false,
                    message: 'No callback data received'
                });
            }

            console.log('📥 Processing ToyyibPay callback:', callbackData);

            // Process callback
            const processedData = await ToyyibPayService.handleCallback(callbackData);
            
            console.log('✅ Processed callback data:', processedData);

            // Get order by order_id (external reference)
            const order = await Order.findByOrderId(processedData.order_id);
            
            if (!order) {
                console.error('❌ Order not found:', processedData.order_id);
                // Still return success to ToyyibPay to prevent retries
                return res.status(200).json({
                    success: false,
                    message: 'Order not found',
                    order_id: processedData.order_id
                });
            }

            console.log('✅ Order found:', {
                order_id: order.order_id,
                current_status: order.status,
                current_payment_status: order.payment_status
            });

            // Check bill transactions to verify settlement status
            let isSettled = false;
            if (processedData.bill_code) {
                try {
                    const billTransactions = await ToyyibPayService.getBillTransactions(
                        processedData.bill_code,
                        '1' // Only get successful transactions
                    );
                    
                    if (billTransactions && Array.isArray(billTransactions) && billTransactions.length > 0) {
                        const latestTransaction = billTransactions[0];
                        isSettled = latestTransaction.billpaymentSettlement === 'Settlement Done';
                        console.log('📊 Settlement status:', {
                            bill_code: processedData.bill_code,
                            isSettled,
                            settlement: latestTransaction.billpaymentSettlement
                        });
                    }
                } catch (settlementError) {
                    console.warn('⚠️ Error checking settlement status:', settlementError);
                }
            }

            // Update order based on payment status
            const updateData = {
                payment_status: processedData.payment_status,
                payment_method: 'toyyibpay',
                payment_reference: processedData.bill_code || order.payment_reference
            };

            // Set payment date if available
            if (processedData.transaction_time) {
                updateData.payment_date = new Date(processedData.transaction_time);
            } else if (processedData.payment_status === 'paid') {
                updateData.payment_date = new Date();
            }

            // If paid and settled, update order status
            if (processedData.payment_status === 'paid' && isSettled) {
                updateData.status = 'confirmed';
                updateData.confirmed_at = new Date();
                console.log('✅ Payment confirmed and settled - order status updated to confirmed');
            } else if (processedData.payment_status === 'paid' && !isSettled) {
                // Payment is paid but not settled yet - keep as pending
                updateData.status = 'pending';
                console.log('⏳ Payment paid but not settled yet - keeping status as pending');
            } else if (processedData.payment_status === 'failed') {
                updateData.status = 'cancelled';
            }

            // Update order
            const updatedOrder = await Order.update(order.id, updateData);

            console.log('✅ Order updated successfully:', {
                order_id: processedData.order_id,
                payment_status: processedData.payment_status,
                order_status: updateData.status,
                transaction_id: processedData.transaction_id
            });

            // Return success response (ToyyibPay expects 200 status)
            return res.status(200).json({
                success: true,
                message: 'Callback processed successfully',
                data: {
                    order_id: processedData.order_id,
                    payment_status: processedData.payment_status,
                    status: updateData.status
                }
            });
        } catch (error) {
            console.error('❌ Handle callback error:', error);
            console.error('Error stack:', error.stack);
            
            // Always return 200 to ToyyibPay to prevent retries
            // Log error for debugging but don't fail the callback
            return res.status(200).json({
                success: false,
                message: 'Callback processing error',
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

    // Get Bank List from ToyyibPay
    getBank: async (req, res) => {
        try {
            console.log('📥 Getting bank list from ToyyibPay...');

            // Call ToyyibPay service to get bank list
            const banks = await ToyyibPayService.getBank();

            // Format bank data for response
            // ToyyibPay API returns: {id, bank, status}
            const formattedBanks = Array.isArray(banks) 
                ? banks.map(bank => ({
                    id: bank.id,
                    bank_code: bank.id, // Use id as bank_code
                    bank_name: bank.bank, // Use bank as bank_name
                    bank: bank.bank,
                    status: bank.status,
                    is_active: bank.status === '1', // status '1' means active
                    // Include original fields for compatibility
                    ...bank
                }))
                : [];

            console.log('✅ Bank list retrieved:', {
                count: formattedBanks.length,
                sample: formattedBanks[0]
            });

            res.json({
                success: true,
                message: 'Bank list retrieved successfully',
                data: {
                    banks: formattedBanks,
                    count: formattedBanks.length
                }
            });
        } catch (error) {
            console.error('❌ Get bank list error:', error);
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
