const pool = require('../config/database');

class Order {
  // Find order by ID (database primary key)
  static async findById(id) {
    try {
      const [orders] = await pool.execute(
        `SELECT 
          o.*,
          u.name as customer_name,
          u.email as customer_email,
          u.phone as customer_phone,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone,
          m.rating as mutawwif_rating
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE o.id = ?`,
        [id]
      );

      if (orders.length === 0) {
        return null;
      }

      const order = orders[0];

      // Get order details if any
      const [orderDetails] = await pool.execute(
        'SELECT * FROM order_details WHERE order_id = ?',
        [order.order_id]
      );

      order.order_details = orderDetails;

      return order;
    } catch (error) {
      console.error('Error finding order by ID:', error);
      throw error;
    }
  }

  // Find order by order_id (unique identifier)
  static async findByOrderId(orderId) {
    try {
      const [orders] = await pool.execute(
        `SELECT 
          o.*,
          u.name as customer_name,
          u.email as customer_email,
          u.phone as customer_phone,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE o.order_id = ?`,
        [orderId]
      );

      return orders.length > 0 ? orders[0] : null;
    } catch (error) {
      console.error('Error finding order by order_id:', error);
      throw error;
    }
  }

  // Find all orders with filters (for admin panel)
  static async findAll(filters = {}) {
    try {
      const { status, search, page = 1, limit = 20 } = filters;
      const offset = (page - 1) * limit;

      let query = `
        SELECT 
          o.*,
          u.name as customer_name,
          u.email as customer_email,
          u.phone as customer_phone,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE 1=1
      `;
      const params = [];

      // Filter by status
      if (status && status !== 'all') {
        query += ' AND o.status = ?';
        params.push(status);
      }

      // Search functionality
      if (search) {
        query += ' AND (o.order_id LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      // Parse limit and offset as integers (safe for interpolation since they're already integers)
      const limitInt = parseInt(limit) || 20;
      const offsetInt = parseInt(offset) || 0;
      
      query += ` ORDER BY o.created_at DESC LIMIT ${limitInt} OFFSET ${offsetInt}`;

      const [orders] = await pool.execute(query, params);

      // Get total count
      let countQuery = `
        SELECT COUNT(*) as total
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE 1=1
      `;
      const countParams = [];

      if (status && status !== 'all') {
        countQuery += ' AND o.status = ?';
        countParams.push(status);
      }

      if (search) {
        countQuery += ' AND (o.order_id LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm, searchTerm);
      }

      const [countResult] = await pool.execute(countQuery, countParams);
      const total = countResult[0].total;

      return {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error finding all orders:', error);
      throw error;
    }
  }

  // Create new order
  static async create(orderData) {
    try {
      const {
        user_id,
        mutawwif_id,
        order_id,
        service_type,
        service_name,
        service_date,
        people_count,
        total_amount,
        payment_method,
        payment_type,
        payment_deadline,
        promo_code,
        special_requests,
        customer_notes,
        status = 'pending'
      } = orderData;

      const [result] = await pool.execute(
        `INSERT INTO orders (
          user_id, mutawwif_id, order_id, service_type, service_name,
          service_date, people_count, total_amount, payment_method,
          payment_type, payment_deadline, promo_code, special_requests,
          customer_notes, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          user_id,
          mutawwif_id || null,
          order_id,
          service_type,
          service_name,
          service_date,
          people_count,
          total_amount,
          payment_method || null,
          payment_type || 'full',
          payment_deadline || null,
          promo_code || null,
          special_requests || null,
          customer_notes || null,
          status
        ]
      );

      return await this.findById(result.insertId);
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  // Update order status
  static async updateStatus(id, status, notes = null) {
    try {
      await pool.execute(
        'UPDATE orders SET status = ?, notes = ?, updated_at = NOW() WHERE id = ?',
        [status, notes, id]
      );

      return await this.findById(id);
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  // Update order
  static async update(id, orderData) {
    try {
      const {
        status,
        payment_status,
        payment_date,
        payment_proof,
        notes
      } = orderData;

      const updates = [];
      const params = [];

      if (status) {
        updates.push('status = ?');
        params.push(status);
      }

      if (payment_status) {
        updates.push('payment_status = ?');
        params.push(payment_status);
      }

      if (payment_date !== undefined) {
        updates.push('payment_date = ?');
        params.push(payment_date);
      }

      if (payment_proof !== undefined) {
        updates.push('payment_proof = ?');
        params.push(payment_proof);
      }

      if (notes !== undefined) {
        updates.push('notes = ?');
        params.push(notes);
      }

      if (updates.length === 0) {
        return await this.findById(id);
      }

      updates.push('updated_at = NOW()');
      params.push(id);

      await pool.execute(
        `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
        params
      );

      return await this.findById(id);
    } catch (error) {
      console.error('Error updating order:', error);
      throw error;
    }
  }

  // Reject order
  static async reject(id, reason = null) {
    try {
      return await this.updateStatus(id, 'rejected', reason || 'Order rejected by admin');
    } catch (error) {
      console.error('Error rejecting order:', error);
      throw error;
    }
  }

  // Get order statistics
  static async getStats() {
    try {
      const [stats] = await pool.execute(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'cancelled' OR status = 'rejected' THEN 1 ELSE 0 END) as cancelled,
          SUM(total_amount) as total_revenue
        FROM orders`
      );

      return stats[0];
    } catch (error) {
      console.error('Error getting order stats:', error);
      throw error;
    }
  }

  // Find orders by user ID
  static async findByUserId(userId, filters = {}) {
    try {
      const { status } = filters;

      let query = `
        SELECT 
          o.*,
          m.name as mutawwif_name,
          m.phone as mutawwif_phone,
          m.rating as mutawwif_rating,
          m.profile_image as mutawwif_image
        FROM orders o
        LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
        WHERE o.user_id = ?
      `;
      const params = [userId];

      if (status) {
        query += ' AND o.status = ?';
        params.push(status);
      }

      query += ' ORDER BY o.created_at DESC';

      const [orders] = await pool.execute(query, params);

      return orders;
    } catch (error) {
      console.error('Error finding orders by user ID:', error);
      throw error;
    }
  }

  // Delete order
  static async delete(id) {
    try {
      const [result] = await pool.execute(
        'DELETE FROM orders WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting order:', error);
      throw error;
    }
  }
}

module.exports = Order;

