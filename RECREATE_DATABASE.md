# 🔄 Recreate Database with All Fields

This guide will help you recreate the database with all the latest fields including IC credentials, OTPs table, and payment reference.

## ⚠️ Warning

**This will DELETE ALL existing data!** Use this only if:
- You're starting fresh
- Your database is missing critical columns
- You have a backup of important data

## 🚀 Quick Recreate

### Method 1: Using MySQL Command Line

```bash
# Navigate to the project
cd /Users/sociolla/Documents/Iamindonesia/api-ezumrah

# Run the migration
mysql -u root -p < migrations/create_tables.sql

# Enter your MySQL password when prompted
```

### Method 2: Using MySQL Workbench

1. Open MySQL Workbench
2. Connect to your database server
3. Open `migrations/create_tables.sql`
4. Click Execute (⚡ icon)
5. Check the output for errors

### Method 3: Using Node.js Script

```bash
cd /Users/sociolla/Documents/Iamindonesia/api-ezumrah

node -e "
const pool = require('./src/config/database');
const fs = require('fs');

(async () => {
  try {
    console.log('🔄 Recreating database...\n');
    
    // Read SQL file
    const sql = fs.readFileSync('./migrations/create_tables.sql', 'utf8');
    
    // Split into statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));
    
    // Execute each statement
    for (const statement of statements) {
      if (statement) {
        try {
          await pool.query(statement);
          console.log('✅ Executed statement');
        } catch (error) {
          if (!error.message.includes('already exists')) {
            console.error('❌ Error:', error.message);
          }
        }
      }
    }
    
    console.log('\n✅ Database recreated successfully!');
    console.log('\n📊 Default credentials:');
    console.log('   Email: admin@ezumrah.com');
    console.log('   Password: admin123\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed:', error.message);
    process.exit(1);
  }
})();
"
```

## 📋 What's Included

### 1. **Users Table** (Updated)

New fields added:
- `ic_number` (VARCHAR 50) - ID/IC card number
- `passport_number` (VARCHAR 50) - Passport number
- `passport_document_url` (VARCHAR 500) - Uploaded passport file path
- `ic_completed_at` (DATETIME) - When user completed IC verification
- `role` updated to support: 'admin', 'user', 'mutawwif'

### 2. **OTPs Table** (New)

For registration verification:
- `email` - User email
- `phone` - User phone
- `otp` - 6-digit code
- `expires_at` - Expiration time (5 minutes)
- `is_verified` - Verification status
- `created_at` - Creation timestamp

### 3. **Orders Table** (Updated)

New fields added:
- `payment_reference` (VARCHAR 255) - For toyyibPay bill_code

### 4. **Default Data**

- ✅ Admin user: `admin@ezumrah.com` / `admin123`
- ✅ Sample mutawwifs

## ✅ Verification

After recreating, verify the structure:

```bash
mysql -u root -p -e "USE ezumrah_db; SHOW TABLES;"
```

Should show:
```
+----------------------+
| Tables_in_ezumrah_db |
+----------------------+
| mutawwif            |
| order_details       |
| orders              |
| otps                |
| users               |
+----------------------+
```

Check users table structure:

```bash
mysql -u root -p -e "USE ezumrah_db; DESCRIBE users;"
```

Should include:
```
| Field                 | Type          |
|-----------------------|---------------|
| id                    | int           |
| name                  | varchar(255)  |
| email                 | varchar(255)  |
| password              | varchar(255)  |
| phone                 | varchar(20)   |
| ic_number             | varchar(50)   | ← NEW
| passport_number       | varchar(50)   | ← NEW
| passport_document_url | varchar(500)  | ← NEW
| ic_completed_at       | datetime      | ← NEW
| role                  | enum          |
| created_at            | timestamp     |
| updated_at            | timestamp     |
```

Check orders table structure:

```bash
mysql -u root -p -e "USE ezumrah_db; DESCRIBE orders;"
```

Should include:
```
| payment_reference     | varchar(255)  | ← NEW (for toyyibPay)
```

## 🧪 Test the Setup

### 1. Test Admin Login

```bash
cd /Users/sociolla/Documents/Iamindonesia/api-ezumrah
npm start
```

Try logging in with:
- Email: `admin@ezumrah.com`
- Password: `admin123`

If login fails, run the password fix:

```bash
node migrations/fix-admin-password.js
```

### 2. Test User Registration

In your React Native app:
1. Open Register screen
2. Fill in details
3. Submit registration
4. Should receive OTP
5. Verify OTP
6. Should be logged in

### 3. Test Identity Credentials

1. Login as a user
2. Go to Jamaah Details screen
3. Should see IC warning card
4. Click "Complete Now"
5. Fill IC form
6. Submit
7. Should see success card

## 🔧 Troubleshooting

### Error: "Access denied"

```bash
# Grant permissions
mysql -u root -p -e "GRANT ALL PRIVILEGES ON ezumrah_db.* TO 'your_user'@'localhost';"
```

### Error: "Cannot connect to MySQL server"

Check if MySQL is running:
```bash
# macOS
brew services list

# Start MySQL if needed
brew services start mysql
```

### Error: "Table already exists"

The script handles this automatically. But if you want to force recreate:

```bash
mysql -u root -p -e "DROP DATABASE IF EXISTS ezumrah_db;"
mysql -u root -p < migrations/create_tables.sql
```

## 📦 Backup Before Recreate

If you have existing data you want to keep:

```bash
# Backup entire database
mysqldump -u root -p ezumrah_db > backup_$(date +%Y%m%d_%H%M%S).sql

# Backup just users table
mysqldump -u root -p ezumrah_db users > users_backup.sql

# Backup just orders
mysqldump -u root -p ezumrah_db orders > orders_backup.sql
```

Restore after recreate:

```bash
mysql -u root -p ezumrah_db < backup_file.sql
```

## 🎯 After Recreation

1. **Restart API server:**
   ```bash
   cd api-ezumrah
   npm start
   ```

2. **Clear app data:**
   - Uninstall and reinstall the app
   - OR clear app data in device settings

3. **Register new user:**
   - Open app
   - Register with email/phone
   - Verify OTP
   - Login

4. **Test all features:**
   - ✅ Login/Register
   - ✅ OTP verification
   - ✅ Profile view
   - ✅ Identity credentials
   - ✅ Create transaction
   - ✅ Payment (toyyibPay)

## ✅ Success!

Your database now has:
- ✅ IC credential fields
- ✅ OTPs table
- ✅ Payment reference field
- ✅ All indexes and foreign keys
- ✅ Default admin user
- ✅ Sample mutawwifs

---

**Status:** ✅ Database schema updated  
**Next:** Recreate database and test!
