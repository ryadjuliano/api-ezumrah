const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
    // Find user by email
    static async findByEmail(email) {
        try {
            const [users] = await pool.execute(
                'SELECT * FROM users WHERE email = ?',
                [email]
            );
            return users.length > 0 ? users[0] : null;
        } catch (error) {
            console.error('Error finding user by email:', error);
            throw error;
        }
    }

    // Find user by ID
    static async findById(id) {
        try {
            const [users] = await pool.execute(
                'SELECT id, name, email, phone, role, ic_number, passport_number, passport_document_url, ic_completed_at, created_at, updated_at FROM users WHERE id = ?',
                [id]
            );
            return users.length > 0 ? users[0] : null;
        } catch (error) {
            console.error('Error finding user by ID:', error);
            throw error;
        }
    }

    // Check if user exists by email
    static async existsByEmail(email) {
        try {
            const [users] = await pool.execute(
                'SELECT id FROM users WHERE email = ?',
                [email]
            );
            return users.length > 0;
        } catch (error) {
            console.error('Error checking user existence:', error);
            throw error;
        }
    }

    // Create new user
    static async create(userData) {
        try {
            const { name, email, password, phone, role = 'user' } = userData;

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert user
            const [result] = await pool.execute(
                'INSERT INTO users (name, email, password, phone, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
                [name, email, hashedPassword, phone || null, role]
            );

            // Return user data without password
            return {
                id: result.insertId,
                name,
                email,
                phone: phone || null,
                role,
                created_at: new Date()
            };
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    // Verify password
    static async verifyPassword(plainPassword, hashedPassword) {
        try {
            return await bcrypt.compare(plainPassword, hashedPassword);
        } catch (error) {
            console.error('Error verifying password:', error);
            throw error;
        }
    }

    // Update user
    static async update(id, userData) {
        try {
            const { name, phone, password } = userData;
            const updates = [];
            const params = [];

            if (name) {
                updates.push('name = ?');
                params.push(name);
            }

            if (phone !== undefined) {
                updates.push('phone = ?');
                params.push(phone);
            }

            if (password) {
                const hashedPassword = await bcrypt.hash(password, 10);
                updates.push('password = ?');
                params.push(hashedPassword);
            }

            if (updates.length === 0) {
                return await this.findById(id);
            }

            updates.push('updated_at = NOW()');
            params.push(id);

            await pool.execute(
                `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
                params
            );

            return await this.findById(id);
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    }

    // Get user profile (without password)
    static async getProfile(id) {
        try {
            return await this.findById(id);
        } catch (error) {
            console.error('Error getting user profile:', error);
            throw error;
        }
    }

    // Get all users (for admin)
    static async findAll(filters = {}) {
        try {
            const { role, search, page = 1, limit = 20 } = filters;
            const offset = (page - 1) * limit;

            let query = 'SELECT id, name, email, phone, role, ic_number, passport_number, passport_document_url, ic_completed_at, created_at, updated_at FROM users WHERE 1=1';
            const params = [];

            if (role) {
                query += ' AND role = ?';
                params.push(role);
            }

            if (search) {
                query += ' AND (name LIKE ? OR email LIKE ?)';
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm);
            }

            // Parse limit and offset as integers (safe for interpolation since they're already integers)
            const limitInt = parseInt(limit) || 20;
            const offsetInt = parseInt(offset) || 0;

            query += ` ORDER BY created_at DESC LIMIT ${limitInt} OFFSET ${offsetInt}`;

            const [users] = await pool.execute(query, params);

            // Get total count
            let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
            const countParams = [];

            if (role) {
                countQuery += ' AND role = ?';
                countParams.push(role);
            }

            if (search) {
                countQuery += ' AND (name LIKE ? OR email LIKE ?)';
                const searchTerm = `%${search}%`;
                countParams.push(searchTerm, searchTerm);
            }

            const [countResult] = await pool.execute(countQuery, countParams);
            const total = countResult[0].total;

            return {
                users,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            console.error('Error finding all users:', error);
            throw error;
        }
    }

    // Delete user
    static async delete(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM users WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting user:', error);
            throw error;
        }
    }

    // Check if user has completed identity credentials
    static async hasIdentityCredentials(id) {
        try {
            const [users] = await pool.execute(
                'SELECT ic_number, passport_number, passport_document_url, ic_completed_at FROM users WHERE id = ?',
                [id]
            );
            
            if (users.length === 0) {
                return false;
            }
            
            const user = users[0];
            // Check if IC number and passport number are filled
            return !!(user.ic_number && user.passport_number);
        } catch (error) {
            console.error('Error checking identity credentials:', error);
            throw error;
        }
    }

    // Update identity credentials
    static async updateIdentityCredentials(id, icData) {
        try {
            const { ic_number, passport_number, passport_document_url } = icData;
            
            await pool.execute(
                `UPDATE users 
                 SET ic_number = ?, 
                     passport_number = ?, 
                     passport_document_url = ?,
                     ic_completed_at = NOW(),
                     updated_at = NOW()
                 WHERE id = ?`,
                [ic_number, passport_number, passport_document_url || null, id]
            );
            
            return await this.findById(id);
        } catch (error) {
            console.error('Error updating identity credentials:', error);
            throw error;
        }
    }

    // Get identity credentials status
    static async getIdentityCredentialsStatus(id) {
        try {
            const [users] = await pool.execute(
                'SELECT id, name, ic_number, passport_number, passport_document_url, ic_completed_at FROM users WHERE id = ?',
                [id]
            );
            
            if (users.length === 0) {
                return null;
            }
            
            const user = users[0];
            return {
                has_credentials: !!(user.ic_number && user.passport_number),
                ic_number: user.ic_number,
                passport_number: user.passport_number,
                passport_document_url: user.passport_document_url,
                completed_at: user.ic_completed_at
            };
        } catch (error) {
            console.error('Error getting identity credentials status:', error);
            throw error;
        }
    }
}

module.exports = User;

