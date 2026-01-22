const { snap, core } = require('../config/midtrans');
const { Order } = require('../models');

class MidtransService {
    /**
     * Create Midtrans payment transaction
     * @param {Object} orderData - Order data
     * @returns {Promise<Object>} Midtrans transaction token and redirect URL
     */
    static async createTransaction(orderData) {
        try {
            const {
                order_id,
                gross_amount,
                customer_name,
                customer_email,
                customer_phone,
                item_details
            } = orderData;

            // Midtrans transaction parameter
            const parameter = {
                transaction_details: {
                    order_id: order_id,
                    gross_amount: gross_amount
                },
                customer_details: {
                    first_name: customer_name,
                    email: customer_email,
                    phone: customer_phone
                },
                item_details: item_details || [{
                    id: 'ITEM-1',
                    price: gross_amount,
                    quantity: 1,
                    name: 'Mutawwif Service'
                }],
                callbacks: {
                    finish: `${process.env.APP_URL}/api/${process.env.API_VERSION || 'v1'}/callback/payment/finish`,
                    error: `${process.env.APP_URL}/api/${process.env.API_VERSION || 'v1'}/callback/payment/error`,
                    pending: `${process.env.APP_URL}/api/${process.env.API_VERSION || 'v1'}/callback/payment/pending`
                },
                credit_card: {
                    secure: true
                }
            };

            console.log('Creating Midtrans transaction:', parameter);

            // Create transaction with Snap
            const transaction = await snap.createTransaction(parameter);
            
            console.log('Midtrans transaction created:', {
                token: transaction.token,
                redirect_url: transaction.redirect_url
            });

            return {
                token: transaction.token,
                redirect_url: transaction.redirect_url
            };
        } catch (error) {
            console.error('Midtrans create transaction error:', error);
            throw new Error(`Failed to create Midtrans transaction: ${error.message}`);
        }
    }

    /**
     * Check transaction status
     * @param {string} orderId - Order ID
     * @returns {Promise<Object>} Transaction status
     */
    static async checkTransactionStatus(orderId) {
        try {
            const statusResponse = await core.transaction.status(orderId);
            
            console.log('Midtrans transaction status:', statusResponse);

            return {
                order_id: statusResponse.order_id,
                transaction_id: statusResponse.transaction_id,
                transaction_status: statusResponse.transaction_status,
                fraud_status: statusResponse.fraud_status,
                payment_type: statusResponse.payment_type,
                gross_amount: statusResponse.gross_amount,
                transaction_time: statusResponse.transaction_time
            };
        } catch (error) {
            console.error('Midtrans check status error:', error);
            throw new Error(`Failed to check transaction status: ${error.message}`);
        }
    }

    /**
     * Handle Midtrans notification (webhook)
     * @param {Object} notification - Notification data from Midtrans
     * @returns {Promise<Object>} Updated order
     */
    static async handleNotification(notification) {
        try {
            const {
                order_id,
                transaction_status,
                fraud_status,
                payment_type,
                transaction_id
            } = notification;

            console.log('Midtrans notification received:', {
                order_id,
                transaction_status,
                fraud_status
            });

            // Get order from database
            const order = await Order.findByOrderId(order_id);
            
            if (!order) {
                throw new Error(`Order not found: ${order_id}`);
            }

            let orderStatus = order.status;
            let paymentStatus = 'pending';

            // Update order status based on transaction status
            if (transaction_status === 'capture') {
                if (fraud_status === 'accept') {
                    paymentStatus = 'paid';
                    orderStatus = 'confirmed';
                }
            } else if (transaction_status === 'settlement') {
                paymentStatus = 'paid';
                orderStatus = 'confirmed';
            } else if (transaction_status === 'cancel' || transaction_status === 'deny' || transaction_status === 'expire') {
                paymentStatus = 'failed';
                orderStatus = 'cancelled';
            } else if (transaction_status === 'pending') {
                paymentStatus = 'pending';
                orderStatus = 'pending';
            }

            // Update order in database
            const updatedOrder = await Order.update(order.id, {
                payment_status: paymentStatus,
                status: orderStatus,
                payment_date: paymentStatus === 'paid' ? new Date() : null,
                notes: `Payment via ${payment_type}. Transaction ID: ${transaction_id}`
            });

            console.log('Order updated:', {
                order_id,
                payment_status: paymentStatus,
                status: orderStatus
            });

            return updatedOrder;
        } catch (error) {
            console.error('Midtrans notification handling error:', error);
            throw error;
        }
    }

    /**
     * Cancel transaction
     * @param {string} orderId - Order ID
     * @returns {Promise<Object>} Cancellation result
     */
    static async cancelTransaction(orderId) {
        try {
            const cancelResponse = await core.transaction.cancel(orderId);
            
            console.log('Midtrans transaction cancelled:', cancelResponse);

            return cancelResponse;
        } catch (error) {
            console.error('Midtrans cancel transaction error:', error);
            throw new Error(`Failed to cancel transaction: ${error.message}`);
        }
    }
}

module.exports = MidtransService;
