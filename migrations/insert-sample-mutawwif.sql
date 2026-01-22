-- Insert sample mutawwif data for testing
-- Run this if you get "Mutawwif not found" errors

USE ezumrah_db;

-- Insert or update sample mutawwif guides
INSERT INTO mutawwif (id, name, phone, email, rating, description, is_active) VALUES
(1, 'Ust. Ahmad Hakim', '+966501234567', 'ahmad.hakim@ezumrah.com', 4.9, 'Experienced mutawwif with 10+ years of service in Umrah guidance', TRUE),
(2, 'Ust. Abdullah Rahman', '+966509876543', 'abdullah@ezumrah.com', 4.8, 'Professional guide specializing in Umrah and Hajj services', TRUE),
(3, 'Ust. Muhammad Ibrahim', '+966501234568', 'muhammad@ezumrah.com', 4.7, 'Specialist in Hajj and Umrah guidance with Islamic history expertise', TRUE),
(4, 'Ust. Yusuf Hassan', '+966509876544', 'yusuf@ezumrah.com', 4.9, 'Expert in Islamic history and heritage sites around Makkah and Madinah', TRUE),
(5, 'Ust. Khalid Ahmed', '+966501234569', 'khalid@ezumrah.com', 4.8, 'Professional tour guide with excellent reviews and fluent in multiple languages', TRUE)
ON DUPLICATE KEY UPDATE 
  name = VALUES(name),
  phone = VALUES(phone),
  email = VALUES(email),
  rating = VALUES(rating),
  description = VALUES(description),
  is_active = VALUES(is_active);

-- Verify insertion
SELECT * FROM mutawwif;

-- Show count
SELECT COUNT(*) as total_mutawwif FROM mutawwif WHERE is_active = TRUE;
