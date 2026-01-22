-- Add identity credential fields to users table
ALTER TABLE users
ADD COLUMN ic_number VARCHAR(50) NULL AFTER phone,
ADD COLUMN passport_number VARCHAR(50) NULL AFTER ic_number,
ADD COLUMN passport_document_url VARCHAR(500) NULL AFTER passport_number,
ADD COLUMN ic_completed_at DATETIME NULL AFTER passport_document_url;

-- Add index for faster IC lookup
CREATE INDEX idx_ic_number ON users(ic_number);
CREATE INDEX idx_passport_number ON users(passport_number);
