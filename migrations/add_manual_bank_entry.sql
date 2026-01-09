-- Migration: Add is_manual_entry field to loan_bank_assignments table
-- This field indicates whether bank details were entered manually by admin or selected from dropdown

ALTER TABLE loan_bank_assignments 
ADD COLUMN is_manual_entry BOOLEAN DEFAULT FALSE;

-- Add manual bank details columns
ALTER TABLE loan_bank_assignments 
ADD COLUMN manual_bank_name VARCHAR(255) NULL,
ADD COLUMN manual_ifsc_code VARCHAR(20) NULL,
ADD COLUMN manual_branch VARCHAR(255) NULL,
ADD COLUMN manual_account_number VARCHAR(50) NULL;

-- Add comments for clarity
COMMENT ON COLUMN loan_bank_assignments.is_manual_entry IS 'TRUE if bank details were entered manually, FALSE if selected from dropdown';
COMMENT ON COLUMN loan_bank_assignments.manual_bank_name IS 'Bank name when manually entered by admin';
COMMENT ON COLUMN loan_bank_assignments.manual_ifsc_code IS 'IFSC code when manually entered by admin';
COMMENT ON COLUMN loan_bank_assignments.manual_branch IS 'Branch name when manually entered by admin';
COMMENT ON COLUMN loan_bank_assignments.manual_account_number IS 'Account number when manually entered by admin';