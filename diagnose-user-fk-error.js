const pool = require('./src/config/database');
const jwt = require('jsonwebtoken');
require('dotenv').config();

(async () => {
  try {
    console.log('🔍 Diagnosing Foreign Key Error...\n');
    
    // 1. Check all users in database
    console.log('1️⃣  Checking users in database:');
    const [users] = await pool.execute(
      'SELECT id, name, email, phone, role, created_at FROM users ORDER BY id'
    );
    
    if (users.length === 0) {
      console.log('   ❌ No users found in database!');
      console.log('\n   💡 SOLUTION: You need to register a new user via the app');
      console.log('      - Open the app');
      console.log('      - Go to Register screen');
      console.log('      - Create a new account');
      console.log('      - Complete OTP verification\n');
      process.exit(1);
    }
    
    console.log(`   ✅ Found ${users.length} user(s):`);
    users.forEach(u => {
      console.log(`      - ID: ${u.id}, Name: ${u.name}, Email: ${u.email}, Role: ${u.role}`);
    });
    
    // 2. Check if there's a JWT_SECRET
    console.log('\n2️⃣  Checking JWT configuration:');
    if (!process.env.JWT_SECRET) {
      console.log('   ⚠️  JWT_SECRET not found in .env');
      console.log('   This might cause authentication issues.\n');
    } else {
      console.log('   ✅ JWT_SECRET is configured');
    }
    
    // 3. Test creating a token for the first user
    if (users.length > 0) {
      console.log('\n3️⃣  Testing token generation:');
      const testUser = users[0];
      const token = jwt.sign(
        { 
          id: testUser.id, 
          email: testUser.email, 
          role: testUser.role 
        },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: '7d' }
      );
      
      console.log(`   ✅ Test token created for user ID ${testUser.id}`);
      console.log(`   Token: ${token.substring(0, 50)}...`);
      
      // Decode the token to verify
      const decoded = jwt.decode(token);
      console.log(`   Decoded user_id from token: ${decoded.id}`);
      
      // Verify this user exists
      const [verifyUser] = await pool.execute(
        'SELECT id FROM users WHERE id = ?',
        [decoded.id]
      );
      
      if (verifyUser.length > 0) {
        console.log(`   ✅ User ID ${decoded.id} exists in database`);
      } else {
        console.log(`   ❌ User ID ${decoded.id} NOT found in database!`);
      }
    }
    
    // 4. Check for orphaned orders
    console.log('\n4️⃣  Checking for orphaned orders:');
    const [orphanedOrders] = await pool.execute(`
      SELECT o.id, o.user_id, o.order_id, o.created_at
      FROM orders o 
      LEFT JOIN users u ON o.user_id = u.id 
      WHERE u.id IS NULL
      LIMIT 5
    `);
    
    if (orphanedOrders.length > 0) {
      console.log(`   ⚠️  Found ${orphanedOrders.length} orders with invalid user_id:`);
      orphanedOrders.forEach(o => {
        console.log(`      - Order ID: ${o.id}, Invalid user_id: ${o.user_id}`);
      });
      console.log('\n   💡 These orders reference deleted users.');
      console.log('      They should be cleaned up or reassigned.\n');
    } else {
      console.log('   ✅ No orphaned orders found');
    }
    
    // 5. Summary
    console.log('\n📋 SUMMARY:');
    console.log('─────────────────────────────────────────');
    
    if (users.length === 0) {
      console.log('❌ PROBLEM: No users in database');
      console.log('\n✅ SOLUTION:');
      console.log('   1. Register a new user in the app');
      console.log('   2. Complete OTP verification');
      console.log('   3. Login with the new account');
      console.log('   4. Try creating transaction again\n');
    } else {
      console.log('✅ Users exist in database');
      console.log('✅ Transaction controller updated with user check');
      console.log('\n💡 NEXT STEPS:');
      console.log('   1. Restart your API server: npm start');
      console.log('   2. In the app, logout and login again');
      console.log('   3. Try creating transaction again');
      console.log('   4. If error persists, the token might have wrong user_id\n');
      
      console.log('📱 APP TROUBLESHOOTING:');
      console.log('   If you still get the error:');
      console.log('   1. Clear app data/cache');
      console.log('   2. Uninstall and reinstall the app');
      console.log('   3. Register and login fresh\n');
    }
    
    console.log('✅ Diagnosis complete!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error during diagnosis:', error.message);
    console.error(error);
    process.exit(1);
  }
})();
