const pool = require('../config/database');

class Otp {
    // Generate random 6-digit OTP
    static generateOtp() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    // Create or update OTP for user
    static async createOtp(email, phone) {
        try {
            const otp = this.generateOtp();
            const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

            // Check if OTP already exists for this email
            const [existing] = await pool.execute(
                'SELECT id FROM otps WHERE email = ?',
                [email]
            );

            if (existing.length > 0) {
                // Update existing OTP
                await pool.execute(
                    'UPDATE otps SET otp = ?, phone = ?, expires_at = ?, is_verified = FALSE, created_at = NOW() WHERE email = ?',
                    [otp, phone, expiresAt, email]
                );
            } else {
                // Insert new OTP
                await pool.execute(
                    'INSERT INTO otps (email, phone, otp, expires_at, created_at) VALUES (?, ?, ?, ?, NOW())',
                    [email, phone || null, otp, expiresAt]
                );
            }

            return {
                otp,
                expiresAt
            };
        } catch (error) {
            console.error('Error creating OTP:', error);
            throw error;
        }
    }

    // Verify OTP
    static async verifyOtp(email, otp) {
        try {
            const [results] = await pool.execute(
                'SELECT * FROM otps WHERE email = ? AND otp = ? AND is_verified = FALSE',
                [email, otp]
            );

            if (results.length === 0) {
                return {
                    success: false,
                    message: 'Invalid OTP code'
                };
            }

            const otpRecord = results[0];

            // Check if OTP has expired
            if (new Date() > new Date(otpRecord.expires_at)) {
                return {
                    success: false,
                    message: 'OTP code has expired'
                };
            }

            // Mark OTP as verified
            await pool.execute(
                'UPDATE otps SET is_verified = TRUE WHERE id = ?',
                [otpRecord.id]
            );

            return {
                success: true,
                message: 'OTP verified successfully'
            };
        } catch (error) {
            console.error('Error verifying OTP:', error);
            throw error;
        }
    }

    // Check if email has verified OTP
    static async isOtpVerified(email) {
        try {
            const [results] = await pool.execute(
                'SELECT id FROM otps WHERE email = ? AND is_verified = TRUE',
                [email]
            );
            return results.length > 0;
        } catch (error) {
            console.error('Error checking OTP verification:', error);
            throw error;
        }
    }

    // Delete OTP record (cleanup after successful registration)
    static async deleteOtp(email) {
        try {
            await pool.execute(
                'DELETE FROM otps WHERE email = ?',
                [email]
            );
        } catch (error) {
            console.error('Error deleting OTP:', error);
            throw error;
        }
    }

    // Clean up expired OTPs (can be run periodically)
    static async cleanupExpiredOtps() {
        try {
            const [result] = await pool.execute(
                'DELETE FROM otps WHERE expires_at < NOW()'
            );
            return result.affectedRows;
        } catch (error) {
            console.error('Error cleaning up expired OTPs:', error);
            throw error;
        }
    }
}

module.exports = Otp;
