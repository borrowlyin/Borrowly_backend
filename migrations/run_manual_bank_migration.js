const sequelize = require('../config/db');

async function migrateLoanBankAssignments() {
  try {
    console.log('🔄 Adding manual bank entry fields to loan_bank_assignments...');
    
    await sequelize.query(`
      ALTER TABLE loan_bank_assignments 
      ADD COLUMN IF NOT EXISTS is_manual_entry BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS manual_bank_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS manual_ifsc_code VARCHAR(20),
      ADD COLUMN IF NOT EXISTS manual_branch VARCHAR(255),
      ADD COLUMN IF NOT EXISTS manual_account_number VARCHAR(50);
    `);
    
    console.log('✅ loan_bank_assignments table updated successfully');
    console.log('📊 New fields added:');
    console.log('   - is_manual_entry (BOOLEAN)');
    console.log('   - manual_bank_name (VARCHAR)');
    console.log('   - manual_ifsc_code (VARCHAR)');
    console.log('   - manual_branch (VARCHAR)');
    console.log('   - manual_account_number (VARCHAR)');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

migrateLoanBankAssignments();