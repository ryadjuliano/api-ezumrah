# API Ezumrah

Express.js API server for Ezumrah panel (admin) and React Native mobile app.

## Features

- **Authentication**: JWT-based authentication for both admin panel and mobile app
- **Order Management**: CRUD operations for orders (admin panel)
- **Transaction Management**: Create and manage transactions from React Native app
- **Mutawwif Orders**: Support for mutawwif service orders
- **MySQL Database**: Robust database schema with proper relationships

## Tech Stack

- Node.js
- Express.js
- MySQL2
- JWT (jsonwebtoken)
- Bcryptjs
- CORS
- Morgan

## Installation

1. Clone the repository or navigate to the project directory:
```bash
cd api-ezumrah
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` file with your database credentials:
```env
PORT=7000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ezumrah_db
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
API_VERSION=v1
```

4. Run database migrations:
```bash
npm run migrate
```

This will:
- Create the database if it doesn't exist
- Create all necessary tables (users, orders, mutawwif, etc.)
- Insert default admin user (email: `admin@ezumrah.com`, password: `admin123`)
- Insert sample mutawwif data

**Note**: Before running migrations, update the admin password hash in `migrations/create_tables.sql` with your desired password.

5. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:7000`

## API Endpoints

### Authentication

#### Login
```
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@ezumrah.com",
  "password": "admin123"
}

Response:
{
  "success": tr         ue,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "Admin User",
      "email": "admin@ezumrah.com",
      "role": "admin"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Register (Mobile App Users)
```
POST /api/v1/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+628123456789"
}
```

#### Get Profile (Protected)
```
GET /api/v1/auth/profile
Authorization: Bearer <token>
```

### Orders (Admin Panel - Requires Admin Role)

#### Get All Orders
```
GET /api/v1/orders?status=pending&search=john&page=1&limit=20
Authorization: Bearer <admin_token>
```

#### Get Order by ID
```
GET /api/v1/orders/:id
Authorization: Bearer <admin_token>
```

#### Update Order Status
```
PATCH /api/v1/orders/:id/status
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "confirmed",
  "notes": "Order confirmed by admin"
}
```

Valid statuses: `pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, `rejected`

#### Reject Order
```
PATCH /api/v1/orders/:id/reject
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "reason": "Order rejected due to incomplete information"
}
```

#### Get Order Statistics
```
GET /api/v1/orders/stats
Authorization: Bearer <admin_token>
```

### Transactions (React Native App)

#### Create Transaction/Order
```
POST /api/v1/transactions
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "mutawwif_id": 1,
  "service_type": "Umrah Service",
  "service_name": "Badal umrah",
  "service_date": "2024-01-14T14:00:00Z",
  "people_count": 2,
  "total_amount": 250000,
  "payment_method": "QRIS",
  "payment_type": "full",
  "promo_code": "PROMO123",
  "special_requests": "Wheelchair accessible",
  "customer_notes": "Please confirm before service date"
}
```

#### Get User's Transactions
```
GET /api/v1/transactions?status=pending
Authorization: Bearer <user_token>
```

#### Get Transaction by ID
```
GET /api/v1/transactions/:id
Authorization: Bearer <user_token>
```

#### Update Payment Status
```
PATCH /api/v1/transactions/:id/payment
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "payment_status": "paid",
  "payment_proof": "base64_image_or_url"
}
```

Valid payment statuses: `pending`, `paid`, `expired`, `failed`

## Database Schema

### Users
- `id`: Primary key
- `name`: User full name
- `email`: Unique email address
- `password`: Hashed password (bcrypt)
- `phone`: Phone number
- `role`: `admin` or `user`
- `created_at`, `updated_at`: Timestamps

### Mutawwif
- `id`: Primary key
- `name`: Mutawwif name
- `phone`: Contact phone
- `email`: Contact email
- `rating`: Rating (0.00 - 5.00)
- `profile_image`: Profile image URL
- `description`: Description
- `is_active`: Active status

### Orders
- `id`: Primary key
- `user_id`: Foreign key to users
- `mutawwif_id`: Foreign key to mutawwif
- `order_id`: Unique order identifier
- `service_type`: Type of service
- `service_name`: Name of service
- `service_date`: Service date and time
- `people_count`: Number of people
- `total_amount`: Total price
- `payment_method`: Payment method used
- `payment_type`: `full` or `deposit`
- `payment_status`: `pending`, `paid`, `expired`, `failed`
- `payment_deadline`: Payment deadline
- `payment_date`: Payment completion date
- `payment_proof`: Payment proof image/URL
- `promo_code`: Applied promo code
- `special_requests`: Special requests
- `customer_notes`: Customer notes
- `notes`: Admin notes
- `status`: Order status
- `created_at`, `updated_at`: Timestamps

## Default Admin Account

After running migrations:
- **Email**: `admin@ezumrah.com`
- **Password**: `admin123`

**Important**: Change the default password after first login!

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error message description",
  "error": "Detailed error (development only)"
}
```

## Security

- Passwords are hashed using bcrypt
- JWT tokens for authentication
- Role-based access control (admin vs user)
- CORS enabled
- SQL injection protection using parameterized queries

## Development

```bash
# Run in development mode with auto-reload
npm run dev

# Run migrations
npm run migrate
```

## Production Deployment

1. Set `NODE_ENV=production` in `.env`
2. Use a strong `JWT_SECRET`
3. Configure proper database credentials
4. Use process manager like PM2:
```bash
pm2 start src/server.js --name api-ezumrah
```

## Integration

### Panel Ezumrah
Update the API base URL in panel-ezumrah to point to this API:
```javascript
const API_BASE_URL = 'http://localhost:7000/api/v1';
```

### React Native Ezumrah
Update the API base URL in ezumrah React Native app:
```javascript
const API_BASE_URL = 'http://localhost:7000/api/v1';
// Or use your production URL
```

## License

MIT

