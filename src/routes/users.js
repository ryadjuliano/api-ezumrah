const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// All user management routes require authenticated admin
router.use(authMiddleware);
router.use(adminMiddleware);

// List users
router.get('/', userController.getAllUsers);

// Get single user
router.get('/:id', userController.getUserById);

// Delete user
router.delete('/:id', userController.deleteUser);

module.exports = router;

