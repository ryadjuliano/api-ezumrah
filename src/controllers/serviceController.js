const Service = require('../models/Service');
const pool = require('../config/database');

// Create a new service
const createService = async (req, res) => {
    try {
        const {
            mutawwif_id: bodyMutawwifId,
            title,
            description,
            duration_days,
            price,
            location,
            service_photos,
            include_transportation,
            include_meals,
            include_ziarah
        } = req.body;

        // Validate required fields
        if (!title || !duration_days || !price) {
            return res.status(400).json({
                success: false,
                message: 'Title, duration, and price are required'
            });
        }

        // Get mutawwif_id either from body (admin panel) or derive from logged-in user
        const userId = req.user.id;

        let mutawwifId = bodyMutawwifId || null;

        if (!mutawwifId) {
            // Check if user is a mutawwif or get mutawwif_id from users table
            const [mutawwifRecords] = await pool.execute(
                'SELECT id FROM mutawwif WHERE email = (SELECT email FROM users WHERE id = ?) OR id = ?',
                [userId, userId]
            );

            if (mutawwifRecords.length > 0) {
                mutawwifId = mutawwifRecords[0].id;
            } else {
                // If no mutawwif record exists, create one based on user profile
                const [user] = await pool.execute(
                    'SELECT name, email, phone FROM users WHERE id = ?',
                    [userId]
                );

                if (user.length === 0) {
                    return res.status(404).json({
                        success: false,
                        message: 'User not found'
                    });
                }

                const [mutawwifResult] = await pool.execute(
                    'INSERT INTO mutawwif (name, email, phone, is_active) VALUES (?, ?, ?, TRUE) ON DUPLICATE KEY UPDATE name=name',
                    [user[0].name, user[0].email, user[0].phone]
                );

                if (mutawwifResult.insertId) {
                    mutawwifId = mutawwifResult.insertId;
                } else {
                    const [existingMutawwif] = await pool.execute(
                        'SELECT id FROM mutawwif WHERE email = ?',
                        [user[0].email]
                    );
                    mutawwifId = existingMutawwif[0].id;
                }
            }
        }

        // Create service
        const service = await Service.create({
            mutawwif_id: mutawwifId,
            title,
            description,
            duration_days: parseInt(duration_days),
            price: parseFloat(price),
            location,
            service_photos: service_photos || [],
            include_transportation: include_transportation || false,
            include_meals: include_meals || false,
            include_ziarah: include_ziarah || false,
            status: 'pending' // Services start as pending until approved
        });

        res.status(201).json({
            success: true,
            message: 'Service created successfully',
            data: service
        });
    } catch (error) {
        console.error('Error creating service:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create service',
            error: error.message
        });
    }
};

// Get all services for the authenticated mutawwif
const getMyServices = async (req, res) => {
    try {
        const userId = req.user.id;

        // Get mutawwif_id from user
        const [mutawwifRecords] = await pool.execute(
            'SELECT id FROM mutawwif WHERE email = (SELECT email FROM users WHERE id = ?) OR id = ?',
            [userId, userId]
        );

        if (mutawwifRecords.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Mutawwif profile not found'
            });
        }

        const mutawwifId = mutawwifRecords[0].id;
        const { status, search, page, limit } = req.query;

        const result = await Service.findByMutawwifId(mutawwifId, {
            status,
            search,
            page: parseInt(page) || 1,
            limit: parseInt(limit) || 20
        });

        res.json({
            success: true,
            data: result.services,
            pagination: result.pagination
        });
    } catch (error) {
        console.error('Error getting services:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get services',
            error: error.message
        });
    }
};

// Get service by ID
const getServiceById = async (req, res) => {
    try {
        const { id } = req.params;
        const service = await Service.findById(id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        res.json({
            success: true,
            data: service
        });
    } catch (error) {
        console.error('Error getting service:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get service',
            error: error.message
        });
    }
};

// Update service
const updateService = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Verify service belongs to user
        const service = await Service.findById(id);
        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Check if user owns this service
        const [mutawwifRecords] = await pool.execute(
            'SELECT id FROM mutawwif WHERE email = (SELECT email FROM users WHERE id = ?) OR id = ?',
            [userId, userId]
        );

        if (mutawwifRecords.length === 0 || mutawwifRecords[0].id !== service.mutawwif_id) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to update this service'
            });
        }

        const updatedService = await Service.update(id, req.body);

        res.json({
            success: true,
            message: 'Service updated successfully',
            data: updatedService
        });
    } catch (error) {
        console.error('Error updating service:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update service',
            error: error.message
        });
    }
};

// Delete service
const deleteService = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Verify service belongs to user
        const service = await Service.findById(id);
        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Check if user owns this service
        const [mutawwifRecords] = await pool.execute(
            'SELECT id FROM mutawwif WHERE email = (SELECT email FROM users WHERE id = ?) OR id = ?',
            [userId, userId]
        );

        if (mutawwifRecords.length === 0 || mutawwifRecords[0].id !== service.mutawwif_id) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to delete this service'
            });
        }

        const deleted = await Service.delete(id);

        if (deleted) {
            res.json({
                success: true,
                message: 'Service deleted successfully'
            });
        } else {
            res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }
    } catch (error) {
        console.error('Error deleting service:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete service',
            error: error.message
        });
    }
};

// Get all active services (public endpoint)
const getAllActiveServices = async (req, res) => {
    try {
        const { search, page, limit } = req.query;

        const result = await Service.findAllActive({
            search,
            page: parseInt(page) || 1,
            limit: parseInt(limit) || 20
        });

        res.json({
            success: true,
            data: result.services,
            pagination: result.pagination
        });
    } catch (error) {
        console.error('Error getting active services:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get services',
            error: error.message
        });
    }
};

// Get all services for admin (any status)
const getAllServicesAdmin = async (req, res) => {
    try {
        const { status, search, page, limit } = req.query;

        const result = await Service.findAllAdmin({
            status,
            search,
            page: parseInt(page) || 1,
            limit: parseInt(limit) || 20
        });

        res.json({
            success: true,
            data: result.services,
            pagination: result.pagination
        });
    } catch (error) {
        console.error('Error getting admin services:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get services',
            error: error.message
        });
    }
};

module.exports = {
    createService,
    getMyServices,
    getServiceById,
    updateService,
    deleteService,
    getAllActiveServices,
    getAllServicesAdmin
};
