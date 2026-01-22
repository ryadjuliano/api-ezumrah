require('dotenv').config();
const toyyibPayService = require('./src/services/toyyibPayService');

(async () => {
    console.log('🧪 Testing ToyyibPay Service...\n');
    
    // Check configuration
    console.log('1️⃣  Configuration Check:');
    console.log('─────────────────────────────────────');
    console.log('Base URL:', process.env.TOYYIBPAY_BASE_URL || 'https://toyyibpay.com');
    console.log('Secret Key:', process.env.TOYYIBPAY_SECRET_KEY ? `${process.env.TOYYIBPAY_SECRET_KEY.substring(0, 10)}...` : '❌ NOT SET');
    console.log('Category Code:', process.env.TOYYIBPAY_CATEGORY_CODE || '❌ NOT SET');
    console.log('Callback URL:', process.env.TOYYIBPAY_CALLBACK_URL || 'http://localhost:8000/api/v1/callback/toyyibpay');
    console.log('Return URL:', process.env.TOYYIBPAY_RETURN_URL || 'ezumrah://payment');
    
    if (!process.env.TOYYIBPAY_SECRET_KEY || !process.env.TOYYIBPAY_CATEGORY_CODE) {
        console.log('\n❌ CONFIGURATION ERROR!');
        console.log('\n📝 Required steps:');
        console.log('   1. Sign up at https://toyyibpay.com');
        console.log('   2. Get your Secret Key from dashboard');
        console.log('   3. Create a category and get Category Code');
        console.log('   4. Add to .env file:');
        console.log('      TOYYIBPAY_SECRET_KEY=your-secret-key');
        console.log('      TOYYIBPAY_CATEGORY_CODE=your-category-code');
        console.log('      TOYYIBPAY_BASE_URL=https://toyyibpay.com (or sandbox URL)\n');
        process.exit(1);
    }
    
    // Test creating a bill
    console.log('\n2️⃣  Testing Bill Creation:');
    console.log('─────────────────────────────────────');
    
    try {
        const testBill = {
            order_id: 'TEST-' + Date.now(),
            bill_name: 'Test Order',
            bill_description: 'Test payment for ezumrah',
            amount: 10.00, // RM 10.00
            customer_name: 'Test Customer',
            customer_email: 'test@example.com',
            customer_phone: '0123456789',
            external_reference_no: 'TEST-REF-' + Date.now()
        };
        
        console.log('📤 Creating test bill:', testBill);
        
        const result = await toyyibPayService.createBill(testBill);
        
        console.log('\n✅ SUCCESS! Bill created:');
        console.log('   Bill Code:', result.bill_code);
        console.log('   Payment URL:', result.payment_url);
        console.log('   Amount:', `RM ${result.amount}`);
        console.log('\n💡 You can test payment at:', result.payment_url);
        
        // Test checking bill status
        console.log('\n3️⃣  Testing Bill Status Check:');
        console.log('─────────────────────────────────────');
        
        const status = await toyyibPayService.checkTransactionStatus(result.bill_code);
        console.log('Bill Status:', status);
        
        console.log('\n✅ All tests passed!');
        console.log('\n📋 Next steps:');
        console.log('   1. Restart your API: npm start');
        console.log('   2. Test payment in the app');
        console.log('   3. Check callback URL is accessible from internet');
        console.log('   4. Monitor logs for payment updates\n');
        
    } catch (error) {
        console.log('\n❌ TEST FAILED!');
        console.log('Error:', error.message);
        
        if (error.message.includes('ToyyibPay API Error')) {
            console.log('\n💡 Common Issues:');
            console.log('   - Invalid Secret Key');
            console.log('   - Invalid Category Code');
            console.log('   - Category is inactive');
            console.log('   - Account not verified');
            console.log('\n📝 Check:');
            console.log('   1. Login to ToyyibPay dashboard');
            console.log('   2. Verify your account is active');
            console.log('   3. Check category is active');
            console.log('   4. Regenerate Secret Key if needed\n');
        }
        
        process.exit(1);
    }
    
    process.exit(0);
})();
