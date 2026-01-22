const { User } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../../uploads/passports');
        // Create directory if it doesn't exist
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'passport-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|pdf/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only JPEG, PNG, and PDF files are allowed!'));
        }
    }
}).single('passport_document');

const identityController = {
    // Check if user has completed identity credentials
    checkIdentityStatus: async (req, res) => {
        try {
            const userId = req.user.id;

            const status = await User.getIdentityCredentialsStatus(userId);

            if (!status) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            res.json({
                success: true,
                data: status
            });
        } catch (error) {
            console.error('Check identity status error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    // Update identity credentials
    updateIdentityCredentials: async (req, res) => {
        // Handle file upload
        upload(req, res, async function (err) {
            if (err instanceof multer.MulterError) {
                return res.status(400).json({
                    success: false,
                    message: 'File upload error',
                    error: err.message
                });
            } else if (err) {
                return res.status(400).json({
                    success: false,
                    message: err.message
                });
            }

            try {
                const userId = req.user.id;
                const { ic_number, passport_number } = req.body;

                // Validate input
                if (!ic_number || !passport_number) {
                    return res.status(400).json({
                        success: false,
                        message: 'IC number and passport number are required'
                    });
                }

                // Get file path if uploaded
                let passport_document_url = null;
                if (req.file) {
                    // Store relative path
                    passport_document_url = `/uploads/passports/${req.file.filename}`;
                }

                // Update user identity credentials
                const updatedUser = await User.updateIdentityCredentials(userId, {
                    ic_number,
                    passport_number,
                    passport_document_url
                });

                res.json({
                    success: true,
                    message: 'Identity credentials updated successfully',
                    data: {
                        user: updatedUser,
                        has_credentials: true
                    }
                });
            } catch (error) {
                console.error('Update identity credentials error:', error);
                
                // Delete uploaded file if error occurs
                if (req.file) {
                    fs.unlink(req.file.path, (err) => {
                        if (err) console.error('Error deleting file:', err);
                    });
                }

                res.status(500).json({
                    success: false,
                    message: 'Internal server error',
                    error: error.message
                });
            }
        });
    }
};

module.exports = identityController;
