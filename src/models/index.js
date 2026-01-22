// Export all models from a single entry point
const User = require('./User');
const Order = require('./Order');
const Transaction = require('./Transaction');

module.exports = {
    User,
    Order,
    Transaction
};

