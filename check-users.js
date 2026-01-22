const pool = require('./src/config/database');

(async () => {
  try {
    console.log('🔍 Checking users in database...\n');
    
    // Get all users
    const [users] = await pool.execute(
      'SELECT id, name, email, phone, role, created_at FROM users ORDER BY id'
    );
    
    if (users.length === 0) {
      console.log('❌ No users found in database!');
      console.log('\n💡 Possible solutions:');
      console.log('   1. Register a new user via the app');
      console.log('   2. Import users from backup');
      console.log('   3. Create a test user manually\n');
      process.exit(0);
    }
    
    console.log(`✅ Found ${users.length} user(s):\n`);
    console.table(users.map(u => ({
      ID: u.id,
      Name: u.name,
      Email: u.email,
      Phone: u.phone,
      Role: u.role,
      Created: new Date(u.created_at).toLocaleString()
    })));
    
    // Check for orphaned tokens (if you have a sessions table)
    console.log('\n📊 User Statistics:');
    console.log(`   Total users: ${users.length}`);
    console.log(`   Admins: ${users.filter(u => u.role === 'admin').length}`);
    console.log(`   Regular users: ${users.filter(u => u.role === 'user').length}`);
    console.log(`   Mutawwifs: ${users.filter(u => u.role === 'mutawwif').length}`);
    
    // Check orders table for non-existent user references
    const [orphanedOrders] = await pool.execute(`
      SELECT o.id, o.user_id, o.order_id 
      FROM orders o 
      LEFT JOIN users u ON o.user_id = u.id 
      WHERE u.id IS NULL
      LIMIT 10
    `);
    
    if (orphanedOrders.length > 0) {
      console.log('\n⚠️  Found orders with invalid user_id:');
      console.table(orphanedOrders);
      console.log('   These orders reference deleted users and may cause issues.');
    }
    
    console.log('\n✅ User check complete!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error checking users:', error.message);
    process.exit(1);
  }
})();
