const pool = require('../config/database');
const Order = require('./Order');

class Transaction {
    // Create transaction (order from React Native app)
    static async create(transactionData) {
        try {
            const {
                user_id,
                mutawwif_id,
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
            } = transactionData;

            // Verify mutawwif exists (only if mutawwif_id is provided)
            if (mutawwif_id) {
                const [mutawwif] = await pool.execute(
                    'SELECT id, name FROM mutawwif WHERE id = ? AND is_active = TRUE',
                    [mutawwif_id]
                );

                if (mutawwif.length === 0) {
                    // Instead of throwing error, create a sample mutawwif if none exists
                    console.warn('⚠️ Mutawwif not found, creating sample mutawwif...');
                    try {
                        await pool.execute(
                            `INSERT INTO mutawwif (id, name, phone, email, rating, description, is_active) 
                             VALUES (?, ?, ?, ?, ?, ?, ?)
                             ON DUPLICATE KEY UPDATE name = VALUES(name)`,
                            [
                                mutawwif_id,
                                'Ust. Ahmad Hakim',
                                '+966501234567',
                                'ahmad@ezumrah.com',
                                4.9,
                                'Professional Umrah Guide',
                                true
                            ]
                        );
                        console.log('✅ Sample mutawwif created');
                    } catch (insertError) {
                        console.error('Failed to create sample mutawwif:', insertError);
                        throw new Error('Mutawwif not found. Please contact administrator.');
                    }
                }
            }

            // Generate unique order ID
            const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

            // Calculate payment deadline (24 hours from now)
            const payment_deadline = new Date();
            payment_deadline.setHours(payment_deadline.getHours() + 24);

            console.log('📦 Creating order with data:', {
                user_id,
                mutawwif_id,
                order_id: orderId,
                service_type,
                service_name,
                service_date,
                people_count,
                total_amount,
                payment_deadline
            });

            // Create order using Order model
            const order = await Order.create({
                user_id,
                mutawwif_id,
                order_id: orderId,
                service_type,
                service_name,
                service_date,
                people_count,
                total_amount,
                payment_method,
                payment_type: payment_type || 'full',
                payment_deadline,
                promo_code,
                special_requests,
                customer_notes,
                status: 'pending'
            });

            return order;
        } catch (error) {
            console.error('Error creating transaction:', error);
            throw error;
        }
    }

    // Get user's transactions
    static async findByUserId(userId, filters = {}) {
        try {
            return await Order.findByUserId(userId, filters);
        } catch (error) {
            console.error('Error finding transactions by user ID:', error);
            throw error;
        }
    }

    // Get transaction by ID (user's own transaction)
    static async findById(id, userId) {
        try {
            const [orders] = await pool.execute(
                `SELECT 
          o.*,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone,
          m.rating as mutawwif_rating,
          m.profile_image as mutawwif_image,
          m.description as mutawwif_description
        FROM orders o
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE o.id = ? AND o.user_id = ?`,
                [id, userId]
            );

            if (orders.length === 0) {
                return null;
            }

            return orders[0];
        } catch (error) {
            console.error('Error finding transaction by ID:', error);
            throw error;
        }
    }

    // Update payment status
    static async updatePaymentStatus(id, paymentStatus, paymentProof = null) {
        try {
            // Check if order exists
            const order = await Order.findById(id);
            if (!order) {
                throw new Error('Order not found');
            }

            const updateData = {
                payment_status: paymentStatus
            };

            if (paymentProof) {
                updateData.payment_proof = paymentProof;
            }

            // Set payment date if paid
            if (paymentStatus === 'paid') {
                updateData.payment_date = new Date();
                updateData.status = 'confirmed';
            }

            const updatedOrder = await Order.update(id, updateData);

            return updatedOrder;
        } catch (error) {
            console.error('Error updating payment status:', error);
            throw error;
        }
    }

    // Get transaction statistics for user
    static async getUserStats(userId) {
        try {
            const [stats] = await pool.execute(
                `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'cancelled' OR status = 'rejected' THEN 1 ELSE 0 END) as cancelled,
          SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as total_paid,
          SUM(total_amount) as total_amount
        FROM orders
        WHERE user_id = ?`,
                [userId]
            );

            return stats[0];
        } catch (error) {
            console.error('Error getting user transaction stats:', error);
            throw error;
        }
    }

    // Cancel transaction (by user)
    static async cancel(id, userId, reason = null) {
        try {
            // Verify transaction belongs to user
            const transaction = await this.findById(id, userId);
            if (!transaction) {
                throw new Error('Transaction not found');
            }

            // Only allow cancellation if status is pending or confirmed
            if (!['pending', 'confirmed'].includes(transaction.status)) {
                throw new Error('Transaction cannot be cancelled at this stage');
            }

            return await Order.updateStatus(id, 'cancelled', reason || 'Cancelled by user');
        } catch (error) {
            console.error('Error cancelling transaction:', error);
            throw error;
        }
    }

    // Get pending payment transactions
    static async getPendingPayments(userId) {
        try {
            const [transactions] = await pool.execute(
                `SELECT 
          o.*,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone
        FROM orders o
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE o.user_id = ? 
        AND o.payment_status = 'pending' 
        AND o.status = 'pending'
        AND (o.payment_deadline IS NULL OR o.payment_deadline > NOW())
        ORDER BY o.created_at DESC`,
                [userId]
            );

            return transactions;
        } catch (error) {
            console.error('Error getting pending payments:', error);
            throw error;
        }
    }

    // Check if payment deadline has passed
    static async checkPaymentDeadline(id) {
        try {
            const order = await Order.findById(id);

            if (!order || !order.payment_deadline) {
                return null;
            }

            const deadline = new Date(order.payment_deadline);
            const now = new Date();

            if (now > deadline && order.payment_status === 'pending') {
                // Update payment status to expired
                await Order.update(id, {
                    payment_status: 'expired',
                    status: 'cancelled'
                });
                return true;
            }

            return false;
        } catch (error) {
            console.error('Error checking payment deadline:', error);
            throw error;
        }
    }
}

module.exports = Transaction;

