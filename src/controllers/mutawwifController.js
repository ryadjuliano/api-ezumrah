const pool = require('../config/database');

// Simple controller to list mutawwif records for admin panel
const mutawwifController = {
  async list(req, res) {
    try {
      const [rows] = await pool.execute(
        'SELECT id, name, email, phone, rating, is_active FROM mutawwif ORDER BY name ASC'
      );

      res.json({
        success: true,
        data: rows,
      });
    } catch (error) {
      console.error('Error listing mutawwif:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get mutawwif list',
        error: error.message,
      });
    }
  },
};

module.exports = mutawwifController;

