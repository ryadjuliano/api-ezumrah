#!/bin/bash

echo "🔄 Recreating ezumrah_db database..."
echo ""
echo "⚠️  WARNING: This will delete all existing data!"
echo ""
read -p "Continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Cancelled"
    exit 1
fi

echo ""
echo "📦 Running migration..."
mysql -u root -p < migrations/create_tables.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database recreated successfully!"
    echo ""
    echo "📊 Tables created:"
    echo "   - users (with IC fields)"
    echo "   - otps (for registration)"
    echo "   - mutawwif"
    echo "   - orders (with payment_reference)"
    echo "   - order_details"
    echo ""
    echo "🔑 Default admin credentials:"
    echo "   Email: admin@ezumrah.com"
    echo "   Password: admin123"
    echo ""
    echo "🚀 Next steps:"
    echo "   1. Restart API: npm start"
    echo "   2. Clear app data"
    echo "   3. Register new user in app"
    echo "   4. Test features"
    echo ""
else
    echo ""
    echo "❌ Database recreation failed!"
    echo "Check the error messages above"
    exit 1
fi
