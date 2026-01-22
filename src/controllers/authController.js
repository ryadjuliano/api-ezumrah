const jwt = require('jsonwebtoken');
const { User } = require('../models');
const Otp = require('../models/Otp');

const authController = {
    // Login for both panel admin and mobile app users
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            // Validate input
            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email and password are required'
                });
            }

            // Find user by email using User model
            const user = await User.findByEmail(email);

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password'
                });
            }

            // Verify password using User model
            const isValidPassword = await User.verifyPassword(password, user.password);
            if (!isValidPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password'
                });
            }

            // Generate JWT token
            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    name: user.name
                },
                process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
                {
                    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
                }
            );

            // Remove password from response
            delete user.password;

            res.json({
                success: true,
                message: 'Login successful',
                data: {
                    user,
                    token
                }
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Register new user (for mobile app) - Send OTP for verification
    register: async (req, res) => {
        try {
            const { name, email, password, phone } = req.body;

            // Validate input
            if (!name || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Name, email, and password are required'
                });
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid email format'
                });
            }

            // Check if user already exists using User model
            const userExists = await User.existsByEmail(email);

            if (userExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already registered'
                });
            }

            // Create new user using User model
            const newUser = await User.create({
                name,
                email,
                password,
                phone,
                role: 'user'
            });

            // Generate OTP and store it
            const { otp, expiresAt } = await Otp.createOtp(email, phone);

            // In production, send OTP via SMS/WhatsApp/Email
            // For development, we'll return it in response
            console.log(`📱 OTP for ${email}: ${otp}`);

            // TODO: Integrate SMS service (Twilio, AWS SNS, etc.) or WhatsApp API
            // await sendOtpToPhone(phone, otp);
            // await sendOtpToEmail(email, otp);

            res.status(201).json({
                success: true,
                message: 'Registration successful. Please verify your account with the OTP sent to your phone/email.',
                data: {
                    email,
                    phone,
                    userId: newUser.id,
                    // Only include OTP in development
                    ...(process.env.NODE_ENV === 'development' && { otp, expiresAt })
                }
            });
        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Verify OTP after registration
    verifyOtp: async (req, res) => {
        try {
            const { email, otp } = req.body;

            // Validate input
            if (!email || !otp) {
                return res.status(400).json({
                    success: false,
                    message: 'Email and OTP are required'
                });
            }

            // Verify OTP
            const verificationResult = await Otp.verifyOtp(email, otp);

            if (!verificationResult.success) {
                return res.status(400).json({
                    success: false,
                    message: verificationResult.message
                });
            }

            // Get user data
            const user = await User.findByEmail(email);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            // Generate JWT token
            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    name: user.name
                },
                process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
                {
                    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
                }
            );

            // Remove password from response
            delete user.password;

            // Clean up OTP record
            await Otp.deleteOtp(email);

            res.json({
                success: true,
                message: 'OTP verified successfully',
                data: {
                    user,
                    token
                }
            });
        } catch (error) {
            console.error('OTP verification error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Resend OTP
    resendOtp: async (req, res) => {
        try {
            const { email } = req.body;

            // Validate input
            if (!email) {
                return res.status(400).json({
                    success: false,
                    message: 'Email is required'
                });
            }

            // Check if user exists
            const user = await User.findByEmail(email);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            // Generate new OTP
            const { otp, expiresAt } = await Otp.createOtp(email, user.phone);

            // In production, send OTP via SMS/WhatsApp/Email
            console.log(`📱 Resent OTP for ${email}: ${otp}`);

            // TODO: Send OTP to phone/email
            // await sendOtpToPhone(user.phone, otp);

            res.json({
                success: true,
                message: 'OTP has been resent to your phone/email',
                data: {
                    email,
                    phone: user.phone,
                    // Only include OTP in development
                    ...(process.env.NODE_ENV === 'development' && { otp, expiresAt })
                }
            });
        } catch (error) {
            console.error('Resend OTP error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Get current user profile
    getProfile: async (req, res) => {
        try {
            const userId = req.user.id;

            const user = await User.getProfile(userId);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            res.json({
                success: true,
                data: user
            });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = authController;

