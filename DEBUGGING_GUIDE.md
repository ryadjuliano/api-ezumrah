# API Debugging Guide for 500 Errors

This guide helps you debug 500 Internal Server Error issues.

## Quick Checklist

When you get a 500 error, check these in order:

### 1. Check API Server Logs

Look at your terminal where the API server is running. You should see detailed error messages:

```
❌ Create transaction error: Error: Mutawwif not found
```

### 2. Verify Database Connection

Test if the database is accessible:

```bash
cd api-ezumrah
mysql -u root -p ezumrah_db
```

If you can't connect, check your `.env` file:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ezumrah_db
```

### 3. Check if Tables Exist

```sql
USE ezumrah_db;
SHOW TABLES;
```

You should see:
- `users`
- `mutawwif`
- `orders`
- `order_details`

If tables are missing, run:
```bash
mysql -u root -p < migrations/create_tables.sql
```

### 4. Check Mutawwif Data

```sql
SELECT * FROM mutawwif;
```

If empty or missing IDs, run:
```bash
mysql -u root -p < migrations/insert-sample-mutawwif.sql
```

Or manually insert:
```sql
INSERT INTO mutawwif (name, phone, email, rating, description, is_active) VALUES
('Ust. Ahmad Hakim', '+966501234567', 'ahmad@ezumrah.com', 4.9, 'Professional Guide', TRUE);
```

### 5. Check User Token

Make sure the user is logged in and has a valid token:

```bash
# Login to get token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the token from the response.

### 6. Test Transaction Creation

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
    "total_amount": 10000000
  }'
```

## Common 500 Error Causes

### Error: "Mutawwif not found"

**Cause:** The mutawwif_id doesn't exist in the database.

**Solution 1:** Add sample mutawwif data
```bash
mysql -u root -p < migrations/insert-sample-mutawwif.sql
```

**Solution 2:** Check what IDs exist
```sql
SELECT id, name FROM mutawwif WHERE is_active = TRUE;
```

Use one of the existing IDs in your app.

**Solution 3:** The API will now auto-create a sample mutawwif if none exists (latest update).

### Error: "Foreign key constraint fails"

**Cause:** Referenced user or mutawwif doesn't exist.

**Solution:** 
1. Verify user exists:
```sql
SELECT id, name, email FROM users WHERE id = 1;
```

2. Verify mutawwif exists:
```sql
SELECT id, name FROM mutawwif WHERE id = 1;
```

### Error: "Access denied for user"

**Cause:** Database credentials are wrong.

**Solution:** Update `.env` file with correct credentials:
```env
DB_USER=root
DB_PASSWORD=your_actual_password
```

### Error: "Table 'ezumrah_db.mutawwif' doesn't exist"

**Cause:** Database tables not created.

**Solution:** Run migration:
```bash
mysql -u root -p < migrations/create_tables.sql
```

### Error: "Cannot read property 'id' of undefined"

**Cause:** req.user is undefined (auth middleware issue).

**Solution:** 
1. Make sure you're sending Authorization header:
```
Authorization: Bearer YOUR_TOKEN_HERE
```

2. Check if token is valid:
```bash
# Login again to get fresh token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'
```

## Enable Debug Mode

Add to `.env`:
```env
NODE_ENV=development
```

This will show full error stack traces in API responses.

## Checking API Logs

The API now logs detailed information:

```
📥 Transaction Request: {
  userId: 1,
  mutawwif_id: '1',
  service_type: 'umrah_guide',
  service_name: 'Umrah Guide Service',
  service_date: '2025-03-15',
  people_count: 20,
  total_amount: 10000000
}
```

Look for:
- `📥` - Request received
- `✅` - Success
- `❌` - Error
- `⚠️` - Warning

## Testing Flow

1. **Start API Server:**
```bash
cd api-ezumrah
npm start
```

Expected output:
```
🚀 Server is running on port 8000
📡 API endpoint: http://localhost:8000/api/v1
```

2. **Check Health:**
```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2025-01-20T..."
}
```

3. **Register/Login:**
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

4. **Create Transaction:**
Use the token from step 3 to create a transaction.

## React Native App Logs

In React Native, check console for:

```
🔵 transactionService.createMutawwifTransaction called
📦 Sanitized Payload: {...}
🌐 Making POST request to /api/v1/transactions
✅ API Response received
```

Or error:
```
❌ API Error in transactionService: {...}
```

## Database Verification Queries

### Check recent transactions:
```sql
SELECT * FROM orders ORDER BY created_at DESC LIMIT 5;
```

### Check user transactions:
```sql
SELECT 
  o.*,
  u.name as user_name,
  m.name as mutawwif_name
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
LEFT JOIN mutawwif m ON o.mutawwif_id = m.id
WHERE u.email = 'test@example.com';
```

### Check pending transactions:
```sql
SELECT * FROM orders WHERE status = 'pending' AND payment_status = 'pending';
```

## Still Getting 500 Errors?

1. **Check all error logs** in API terminal
2. **Enable development mode** in `.env`
3. **Check database connection** 
4. **Verify all tables exist**
5. **Ensure mutawwif data exists**
6. **Verify user is authenticated**
7. **Check field names match exactly**

If still stuck, check the full error stack trace in development mode.

---

Last Updated: January 2026
