const pool = require('../config/database');

class Service {
    // Create a new service
    static async create(serviceData) {
        try {
            const {
                mutawwif_id,
                title,
                description,
                duration_days,
                price,
                location,
                service_photos,
                include_transportation,
                include_meals,
                include_ziarah,
                status = 'pending'
            } = serviceData;

            // Convert service_photos array to JSON string if it's an array
            const photosJson = Array.isArray(service_photos) 
                ? JSON.stringify(service_photos) 
                : service_photos || null;

            const [result] = await pool.execute(
                `INSERT INTO services (
                    mutawwif_id, title, description, duration_days, price, location,
                    service_photos, include_transportation, include_meals, include_ziarah, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    mutawwif_id,
                    title,
                    description || null,
                    duration_days,
                    price,
                    location || null,
                    photosJson,
                    include_transportation ? 1 : 0,
                    include_meals ? 1 : 0,
                    include_ziarah ? 1 : 0,
                    status
                ]
            );

            return await this.findById(result.insertId);
        } catch (error) {
            console.error('Error creating service:', error);
            throw error;
        }
    }

    // Find service by ID
    static async findById(id) {
        try {
            const [services] = await pool.execute(
                `SELECT s.*, m.name as mutawwif_name, m.phone as mutawwif_phone, m.email as mutawwif_email
                 FROM services s
                 LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                 WHERE s.id = ?`,
                [id]
            );
            if (services.length > 0) {
                const service = services[0];
                // Parse service_photos JSON if it exists
                if (service.service_photos) {
                    try {
                        service.service_photos = JSON.parse(service.service_photos);
                    } catch (e) {
                        service.service_photos = [];
                    }
                } else {
                    service.service_photos = [];
                }
                return service;
            }
            return null;
        } catch (error) {
            console.error('Error finding service by ID:', error);
            throw error;
        }
    }

    // Find all services by mutawwif_id
    static async findByMutawwifId(mutawwifId, filters = {}) {
        try {
            const { status, search, page = 1, limit = 20 } = filters;
            const offset = (page - 1) * limit;

            let query = `SELECT s.*, m.name as mutawwif_name 
                         FROM services s
                         LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                         WHERE s.mutawwif_id = ?`;
            const params = [mutawwifId];

            if (status) {
                query += ' AND s.status = ?';
                params.push(status);
            }

            if (search) {
                query += ' AND (s.title LIKE ? OR s.description LIKE ?)';
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm);
            }

            const limitInt = parseInt(limit) || 20;
            const offsetInt = parseInt(offset) || 0;

            query += ` ORDER BY s.created_at DESC LIMIT ${limitInt} OFFSET ${offsetInt}`;

            const [services] = await pool.execute(query, params);

            // Parse service_photos for each service
            services.forEach(service => {
                if (service.service_photos) {
                    try {
                        service.service_photos = JSON.parse(service.service_photos);
                    } catch (e) {
                        service.service_photos = [];
                    }
                } else {
                    service.service_photos = [];
                }
            });

            // Get total count
            let countQuery = 'SELECT COUNT(*) as total FROM services WHERE mutawwif_id = ?';
            const countParams = [mutawwifId];

            if (status) {
                countQuery += ' AND status = ?';
                countParams.push(status);
            }

            if (search) {
                countQuery += ' AND (title LIKE ? OR description LIKE ?)';
                const searchTerm = `%${search}%`;
                countParams.push(searchTerm, searchTerm);
            }

            const [countResult] = await pool.execute(countQuery, countParams);
            const total = countResult[0].total;

            return {
                services,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            console.error('Error finding services by mutawwif_id:', error);
            throw error;
        }
    }

    // Get all active services (for public listing)
    static async findAllActive(filters = {}) {
        try {
            const { search, page = 1, limit = 20 } = filters;
            const offset = (page - 1) * limit;

            let query = `SELECT s.*, m.name as mutawwif_name, m.rating as mutawwif_rating
                         FROM services s
                         LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                         WHERE s.status = 'active' AND m.is_active = TRUE`;
            const params = [];

            if (search) {
                query += ' AND (s.title LIKE ? OR s.description LIKE ? OR m.name LIKE ?)';
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm, searchTerm);
            }

            const limitInt = parseInt(limit) || 20;
            const offsetInt = parseInt(offset) || 0;

            query += ` ORDER BY s.created_at DESC LIMIT ${limitInt} OFFSET ${offsetInt}`;

            const [services] = await pool.execute(query, params);

            // Parse service_photos for each service
            services.forEach(service => {
                if (service.service_photos) {
                    try {
                        service.service_photos = JSON.parse(service.service_photos);
                    } catch (e) {
                        service.service_photos = [];
                    }
                } else {
                    service.service_photos = [];
                }
            });

            // Get total count
            let countQuery = `SELECT COUNT(*) as total 
                              FROM services s
                              LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                              WHERE s.status = 'active' AND m.is_active = TRUE`;
            const countParams = [];

            if (search) {
                countQuery += ' AND (s.title LIKE ? OR s.description LIKE ? OR m.name LIKE ?)';
                const searchTerm = `%${search}%`;
                countParams.push(searchTerm, searchTerm, searchTerm);
            }

            const [countResult] = await pool.execute(countQuery, countParams);
            const total = countResult[0].total;

            return {
                services,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            console.error('Error finding all active services:', error);
            throw error;
        }
    }

    // Get all services for admin (any status)
    static async findAllAdmin(filters = {}) {
        try {
            const { status, search, page = 1, limit = 20 } = filters;
            const offset = (page - 1) * limit;

            let query = `SELECT s.*, m.name as mutawwif_name, m.rating as mutawwif_rating
                         FROM services s
                         LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                         WHERE 1=1`;
            const params = [];

            if (status && status !== 'all') {
                query += ' AND s.status = ?';
                params.push(status);
            }

            if (search) {
                query += ' AND (s.title LIKE ? OR s.description LIKE ? OR m.name LIKE ?)';
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm, searchTerm);
            }

            const limitInt = parseInt(limit) || 20;
            const offsetInt = parseInt(offset) || 0;

            query += ` ORDER BY s.created_at DESC LIMIT ${limitInt} OFFSET ${offsetInt}`;

            const [services] = await pool.execute(query, params);

            services.forEach(service => {
                if (service.service_photos) {
                    try {
                        service.service_photos = JSON.parse(service.service_photos);
                    } catch (e) {
                        service.service_photos = [];
                    }
                } else {
                    service.service_photos = [];
                }
            });

            // Count
            let countQuery = `SELECT COUNT(*) as total
                              FROM services s
                              LEFT JOIN mutawwif m ON s.mutawwif_id = m.id
                              WHERE 1=1`;
            const countParams = [];

            if (status && status !== 'all') {
                countQuery += ' AND s.status = ?';
                countParams.push(status);
            }

            if (search) {
                countQuery += ' AND (s.title LIKE ? OR s.description LIKE ? OR m.name LIKE ?)';
                const searchTerm = `%${search}%`;
                countParams.push(searchTerm, searchTerm, searchTerm);
            }

            const [countResult] = await pool.execute(countQuery, countParams);
            const total = countResult[0].total;

            return {
                services,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            console.error('Error finding all services for admin:', error);
            throw error;
        }
    }

    // Update service
    static async update(id, serviceData) {
        try {
            const {
                title,
                description,
                duration_days,
                price,
                location,
                service_photos,
                include_transportation,
                include_meals,
                include_ziarah,
                status
            } = serviceData;

            const updates = [];
            const params = [];

            if (title !== undefined) {
                updates.push('title = ?');
                params.push(title);
            }

            if (description !== undefined) {
                updates.push('description = ?');
                params.push(description);
            }

            if (duration_days !== undefined) {
                updates.push('duration_days = ?');
                params.push(duration_days);
            }

            if (price !== undefined) {
                updates.push('price = ?');
                params.push(price);
            }

            if (location !== undefined) {
                updates.push('location = ?');
                params.push(location);
            }

            if (service_photos !== undefined) {
                const photosJson = Array.isArray(service_photos) 
                    ? JSON.stringify(service_photos) 
                    : service_photos;
                updates.push('service_photos = ?');
                params.push(photosJson);
            }

            if (include_transportation !== undefined) {
                updates.push('include_transportation = ?');
                params.push(include_transportation ? 1 : 0);
            }

            if (include_meals !== undefined) {
                updates.push('include_meals = ?');
                params.push(include_meals ? 1 : 0);
            }

            if (include_ziarah !== undefined) {
                updates.push('include_ziarah = ?');
                params.push(include_ziarah ? 1 : 0);
            }

            if (status !== undefined) {
                updates.push('status = ?');
                params.push(status);
            }

            if (updates.length === 0) {
                return await this.findById(id);
            }

            updates.push('updated_at = NOW()');
            params.push(id);

            await pool.execute(
                `UPDATE services SET ${updates.join(', ')} WHERE id = ?`,
                params
            );

            return await this.findById(id);
        } catch (error) {
            console.error('Error updating service:', error);
            throw error;
        }
    }

    // Delete service
    static async delete(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM services WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting service:', error);
            throw error;
        }
    }
}

module.exports = Service;
