-- Migration: Allow bank_id to be NULL for manual bank entries
-- This is needed because manual entries don't have a bank_id from the database

ALTER TABLE loan_bank_assignments 
ALTER COLUMN bank_id DROP NOT NULL;

-- Add comment for clarity
COMMENT ON COLUMN loan_bank_assignments.bank_id IS 'Bank ID from bank_details table. NULL for manual entries';