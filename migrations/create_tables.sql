-- Create database if not exists
CREATE DATABASE IF NOT EXISTS ezumrah_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE ezumrah_db;

-- Drop foreign key constraints first if tables exist (for re-running migrations)
SET FOREIGN_KEY_CHECKS = 0;

-- Drop tables in correct order (child tables first)
DROP TABLE IF EXISTS otps;
DROP TABLE IF EXISTS order_details;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS mutawwif;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- Users table (for both admin panel and mobile app users)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  ic_number VARCHAR(50),
  passport_number VARCHAR(50),
  passport_document_url VARCHAR(500),
  ic_completed_at DATETIME,
  role ENUM('admin', 'user', 'mutawwif') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_ic_number (ic_number),
  INDEX idx_passport_number (passport_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- OTPs table (for registration verification)
CREATE TABLE otps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  otp VARCHAR(6) NOT NULL,
  expires_at DATETIME NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at DATETIME NOT NULL,
  INDEX idx_email (email),
  INDEX idx_otp (otp),
  INDEX idx_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mutawwif table (guides)
CREATE TABLE mutawwif (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(255),
  rating DECIMAL(3, 2) DEFAULT 0.00,
  profile_image TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Orders table
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  mutawwif_id INT,
  order_id VARCHAR(100) NOT NULL UNIQUE,
  service_type VARCHAR(100) NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  service_date DATETIME NOT NULL,
  people_count INT NOT NULL DEFAULT 1,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50),
  payment_type ENUM('full', 'deposit') DEFAULT 'full',
  payment_status ENUM('pending', 'paid', 'expired', 'failed') DEFAULT 'pending',
  payment_reference VARCHAR(255),
  payment_deadline DATETIME,
  payment_date DATETIME,
  payment_proof TEXT,
  promo_code VARCHAR(50),
  special_requests TEXT,
  customer_notes TEXT,
  notes TEXT,
  status ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_mutawwif_id (mutawwif_id),
  INDEX idx_order_id (order_id),
  INDEX idx_payment_reference (payment_reference),
  INDEX idx_status (status),
  INDEX idx_payment_status (payment_status),
  INDEX idx_created_at (created_at),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_mutawwif FOREIGN KEY (mutawwif_id) REFERENCES mutawwif(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Order details table (for additional order information)
CREATE TABLE order_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  field_value TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id (order_id),
  CONSTRAINT fk_order_details_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default admin user (password: admin123)
-- Password hash for 'admin123' using bcrypt (10 rounds)
-- Note: If login fails, run: node migrations/fix-admin-password.js
-- This will update/insert the admin user with a fresh password hash
INSERT INTO users (name, email, password, role) VALUES
('Admin User', 'admin@ezumrah.com', '$2a$10$h39qMlRphdaOlOZPUBtR..h/v0PJn6ujhQs/CXMCfB3qgLYXTi8Gy', 'admin')
ON DUPLICATE KEY UPDATE password = VALUES(password), email = VALUES(email);

-- Insert sample mutawwif
INSERT INTO mutawwif (name, phone, email, rating, description, is_active) VALUES
('Ust Ahmad Hakim', '+966501234567', 'ahmad.hakim@ezumrah.com', 4.9, 'Experienced mutawwif with 10+ years of service', TRUE),
('Ust Abdullah Rahman', '+966509876543', 'abdullah@ezumrah.com', 4.8, 'Professional guide specializing in Umrah services', TRUE)
ON DUPLICATE KEY UPDATE name=name;

