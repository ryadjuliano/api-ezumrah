const { Order } = require('../models');

const orderController = {
    // Get all orders for the logged-in user
    getUserOrders: async (req, res) => {
        try {
            const userId = req.user.id;
            const { status, page = 1, limit = 20 } = req.query;

            console.log('📥 Get user orders request:', { userId, status, page, limit });

            // Get orders using Order model
            const orders = await Order.findByUserId(userId, { status });

            console.log('✅ Orders found:', orders.length);

            res.json({
                success: true,
                data: orders,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: orders.length
                }
            });
        } catch (error) {
            console.error('Get user orders error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get tracking status and mutawif location for an order (for Track Mutawif screen)
    getOrderTrackingStatus: async (req, res) => {
        try {
            const userId = req.user.id;
            const { orderId } = req.params;
            console.log('📥 Get order tracking status request:', { userId, orderId });

            if (!orderId) {
                return res.status(400).json({
                    success: false,
                    message: 'Order ID is required'
                });
            }

            const order = await Order.findByOrderId(orderId);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            if (order.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized to access this order'
                });
            }

            // Mutawif location (default: near Makkah; add mutawwif_latitude/mutawwif_longitude to orders later if needed)
            const latitude = 21.4225 + (Math.random() - 0.5) * 0.01;
            const longitude = 39.8262 + (Math.random() - 0.5) * 0.01;

            res.json({
                success: true,
                data: {
                    status: order.status || 'in_progress',
                    latitude,
                    longitude,
                    order_id: order.order_id,
                    mutawwif_name: order.mutawwif_name
                }
            });
        } catch (error) {
            console.error('Get order tracking status error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get order by ID (for the logged-in user)
    getOrderById: async (req, res) => {
        try {
            const userId = req.user.id;
            const { id } = req.params;


            console.log('📥 Get order by ID request:', { userId, orderId: id });

            // Get order
            const order = await Order.findById(id);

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

            // console.log('✅ Order found:', order.order_id);

            res.json({
                success: true,
                data: order
            });
        } catch (error) {
            console.error('Get order by ID error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get mutawwif orders specifically (for mutawwif history tab)
    getMutawwifOrders: async (req, res) => {
        try {
            const userId = req.user.id;
            const { status } = req.query;

            console.log('📥 Get mutawwif orders request:', { userId, status });

            // Get all user orders
            const allOrders = await Order.findByUserId(userId, { status });

            // Filter for mutawwif orders (those with mutawwif_id)
            const mutawwifOrders = allOrders.filter(order => order.mutawwif_id !== null);

            console.log('✅ Mutawwif orders found:', mutawwifOrders.length);

            res.json({
                success: true,
                data: mutawwifOrders,
                total: mutawwifOrders.length
            });
        } catch (error) {
            console.error('Get mutawwif orders error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get order statistics for user
    getUserOrderStats: async (req, res) => {
        try {
            const userId = req.user.id;

            console.log('📥 Get user order stats request:', { userId });

            const orders = await Order.findByUserId(userId);

            const stats = {
                total: orders.length,
                pending: orders.filter(o => o.status === 'pending').length,
                confirmed: orders.filter(o => o.status === 'confirmed').length,
                completed: orders.filter(o => o.status === 'completed').length,
                cancelled: orders.filter(o => ['cancelled', 'rejected'].includes(o.status)).length,
                totalAmount: orders.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0),
                paidAmount: orders.filter(o => o.payment_status === 'paid').reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0)
            };

            console.log('✅ Order stats calculated:', stats);

            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error('Get user order stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Cancel an order (for logged-in user)
    cancelUserOrder: async (req, res) => {
        try {
            const userId = req.user.id;
            const { orderId } = req.params;

            console.log('📥 Cancel order request:', { userId, orderId });

            if (!orderId) {
                return res.status(400).json({
                    success: false,
                    message: 'Order ID is required'
                });
            }

            // Find by order_id (public code, e.g. ORD-...)
            const order = await Order.findByOrderId(orderId);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            if (order.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized to cancel this order'
                });
            }

            // Only allow cancel for certain statuses
            const cancellableStatuses = ['pending', 'confirmed', 'in_progress'];
            if (!cancellableStatuses.includes(order.status)) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot cancel order with status '${order.status}'`
                });
            }

            const updated = await Order.updateStatus(order.id, 'cancelled', 'Order cancelled by user via app');

            console.log('✅ Order cancelled:', updated.order_id);

            res.json({
                success: true,
                message: 'Order cancelled successfully',
                data: updated
            });
        } catch (error) {
            console.error('Cancel user order error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },
    // Get all orders (for panel - admin only)
    getAllOrders: async (req, res) => {
        try {
            const { status, search, page = 1, limit = 20 } = req.query;

            const result = await Order.findAll({
                status,
                search,
                page,
                limit
            });

            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            console.error('Get orders error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get order by ID (for panel)
    getOrderById: async (req, res) => {
        try {
            const { id } = req.params;

            const order = await Order.findById(id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            res.json({
                success: true,
                data: order
            });
        } catch (error) {
            console.error('Get order error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Update order status (for panel - admin only)
    updateOrderStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const { status, notes } = req.body;

            // Validate status
            const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected'];
            if (!status || !validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Status must be one of: ${validStatuses.join(', ')}`
                });
            }

            // Check if order exists
            const existingOrder = await Order.findById(id);
            if (!existingOrder) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Update order using Order model
            const updatedOrder = await Order.updateStatus(id, status, notes);

            res.json({
                success: true,
                message: 'Order status updated successfully',
                data: updatedOrder
            });
        } catch (error) {
            console.error('Update order error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Reject order (for panel - admin only)
    rejectOrder: async (req, res) => {
        try {
            const { id } = req.params;
            const { reason } = req.body;

            // Check if order exists
            const existingOrder = await Order.findById(id);
            if (!existingOrder) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found'
                });
            }

            // Reject order using Order model
            const rejectedOrder = await Order.reject(id, reason);

            res.json({
                success: true,
                message: 'Order rejected successfully',
                data: rejectedOrder
            });
        } catch (error) {
            console.error('Reject order error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get order statistics (for panel)
    getOrderStats: async (req, res) => {
        try {
            const stats = await Order.getStats();

            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error('Get order stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = orderController;

