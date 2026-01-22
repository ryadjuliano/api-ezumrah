const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function fixAdminPassword() {
  let connection;

  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ezumrah_db'
    });

    console.log('✅ Connected to database');

    // Check if admin user exists
    const [users] = await connection.execute(
      'SELECT id, email, password FROM users WHERE email = ?',
      ['admin@ezumrah.com']
    );

    // Generate new password hash
    const newHash = await bcrypt.hash('admin123', 10);
    console.log('🔑 Generated new password hash');

    if (users.length === 0) {
      // Create admin user if doesn't exist
      await connection.execute(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['Admin User', 'admin@ezumrah.com', newHash, 'admin']
      );
      console.log('✅ Created admin user');
    } else {
      // Update existing admin password
      await connection.execute(
        'UPDATE users SET password = ? WHERE email = ?',
        [newHash, 'admin@ezumrah.com']
      );
      console.log('✅ Updated admin password');

      // Verify the password works
      const verifyResult = await bcrypt.compare('admin123', newHash);
      console.log('✅ Password verification test:', verifyResult ? 'PASSED' : 'FAILED');
    }

    console.log('\n✅ Admin password fixed successfully!');
    console.log('📧 Email: admin@ezumrah.com');
    console.log('🔐 Password: admin123');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run fix
fixAdminPassword();

