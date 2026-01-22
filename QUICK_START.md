# Quick Start Guide

## Prerequisites

- Node.js >= 16.0.0
- MySQL >= 5.7 or MySQL 8.0
- npm or yarn

## Setup Steps

### 1. Install Dependencies

```bash
cd api-ezumrah
npm install
```

### 2. Configure Environment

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
DB_PASSWORD=your_mysql_password
DB_NAME=ezumrah_db
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d
API_VERSION=v1
```

### 3. Create Database and Tables

```bash
npm run migrate
```

This will:
- Create the database `ezumrah_db`
- Create all necessary tables
- Insert default admin user (email: `admin@ezumrah.com`, password: `admin123`)
- Insert sample mutawwif data

### 4. Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The API will be running at `http://localhost:7000`

### 5. Test the API

**Health Check:**
```bash
curl http://localhost:7000/health
```

**Login as Admin:**
```bash
curl -X POST http://localhost:7000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@ezumrah.com",
    "password": "admin123"
  }'
```

**Register New User (Mobile App):**
```bash
curl -X POST http://localhost:7000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "phone": "+628123456789"
  }'
```

## Default Credentials

**Admin Panel:**
- Email: `admin@ezumrah.com`
- Password: `admin123`

⚠️ **Important**: Change the default admin password after first login!

## API Base URLs

- **Development**: `http://localhost:7000/api/v1`
- **Production**: Update with your production domain

## Next Steps

1. Update the API base URL in `panel-ezumrah` to connect to this API
2. Update the API base URL in `ezumrah` React Native app
3. Test all endpoints
4. Configure CORS if needed for production

## Troubleshooting

### Database Connection Error
- Check MySQL is running
- Verify database credentials in `.env`
- Ensure MySQL user has proper permissions

### Port Already in Use
- Change `PORT` in `.env` file
- Or kill the process using port 7000: `lsof -ti:7000 | xargs kill`

### Migration Errors
- Ensure MySQL user has CREATE DATABASE permission
- Check if database already exists and drop it first if needed

