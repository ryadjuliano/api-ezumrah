# Database Setup Guide for api-ezumrah

This guide will help you set up the database for the ezumrah API.

## Prerequisites

- MySQL 5.7+ or MariaDB 10.3+
- Node.js installed
- Access to MySQL command line or phpMyAdmin

## Step 1: Create Database and Tables

Run the migration script to create the database and tables:

```bash
cd api-ezumrah
mysql -u root -p < migrations/create_tables.sql
```

Or if you prefer to do it manually:

```bash
mysql -u root -p
```

Then copy and paste the contents of `migrations/create_tables.sql`.

## Step 2: Verify Tables Created

```sql
USE ezumrah_db;
SHOW TABLES;
```

You should see:
- users
- mutawwif
- orders
- order_details

## Step 3: Verify Sample Data

Check if sample mutawwif data was inserted:

```sql
SELECT * FROM mutawwif;
```

You should see at least 2 sample mutawwif entries.

## Step 4: Add More Mutawwif Data (Optional)

If you need to add more mutawwif guides:

```sql
INSERT INTO mutawwif (name, phone, email, rating, description, is_active) VALUES
('Ust Muhammad Ibrahim', '+966501234568', 'muhammad@ezumrah.com', 4.7, 'Specialist in Hajj and Umrah guidance', TRUE),
('Ust Yusuf Hassan', '+966509876544', 'yusuf@ezumrah.com', 4.9, 'Expert in Islamic history and heritage sites', TRUE),
('Ust Khalid Ahmed', '+966501234569', 'khalid@ezumrah.com', 4.8, 'Professional tour guide with excellent reviews', TRUE);
```

## Step 5: Configure Database Connection

Update your `.env` file in the api-ezumrah folder:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ezumrah_db

# Server Configuration
PORT=8000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# API Version
API_VERSION=v1
```

## Step 6: Test Database Connection

Start the server:

```bash
npm start
```

If the connection is successful, you should see:
```
🚀 Server is running on port 8000
📡 API endpoint: http://localhost:8000/api/v1
🏥 Health check: http://localhost:8000/health
```

## Step 7: Test the API

### Create a Test User

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "phone": "+62812345678"
  }'
```

### Login

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the token from the response.

### Create a Transaction

```bash
curl -X POST http://localhost:8000/api/v1/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "mutawwif_id": "1",
    "service_type": "umrah_guide",
    "service_name": "Umrah Guide Service",
    "service_date": "2025-03-15",
    "people_count": 20,
    "total_amount": 10000000,
    "payment_type": "full",
    "special_requests": "Jamaah Group: Al-Hidayah",
    "customer_notes": "Contact: +62812345678"
  }'
```

## Database Schema

### Users Table
- `id`: Primary key
- `name`: User's full name
- `email`: Unique email address
- `password`: Hashed password (bcrypt)
- `phone`: Phone number
- `role`: 'admin' or 'user'

### Mutawwif Table
- `id`: Primary key
- `name`: Mutawwif's name
- `phone`: Contact number
- `email`: Email address
- `rating`: Rating (0.00 to 5.00)
- `profile_image`: Image URL
- `description`: Bio/description
- `is_active`: Active status

### Orders Table
- `id`: Primary key
- `user_id`: Foreign key to users
- `mutawwif_id`: Foreign key to mutawwif
- `order_id`: Unique order identifier
- `service_type`: Type of service
- `service_name`: Service name
- `service_date`: Date of service
- `people_count`: Number of people
- `total_amount`: Total price
- `payment_method`: Payment method
- `payment_type`: 'full' or 'deposit'
- `payment_status`: 'pending', 'paid', 'expired', 'failed'
- `status`: Order status

## Troubleshooting

### Error: Access denied for user

Make sure your MySQL user has the correct permissions:

```sql
GRANT ALL PRIVILEGES ON ezumrah_db.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

### Error: Table doesn't exist

Run the migration script again:

```bash
mysql -u root -p < migrations/create_tables.sql
```

### Error: Cannot find module 'mysql2'

Install the required dependencies:

```bash
npm install
```

### Error: Mutawwif not found

Check if mutawwif data exists:

```sql
SELECT * FROM mutawwif;
```

If empty, insert sample data:

```sql
INSERT INTO mutawwif (name, phone, email, rating, description, is_active) VALUES
('Ust Ahmad Hakim', '+966501234567', 'ahmad.hakim@ezumrah.com', 4.9, 'Experienced mutawwif', TRUE);
```

## Sample Data Queries

### Get all mutawwif
```sql
SELECT * FROM mutawwif WHERE is_active = TRUE;
```

### Get all pending orders
```sql
SELECT 
  o.*,
  u.name as user_name,
  m.name as mutawwif_name
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
WHERE o.status = 'pending';
```

### Get user's transaction history
```sql
SELECT * FROM orders WHERE user_id = 1 ORDER BY created_at DESC;
```

---

Last Updated: January 2026
