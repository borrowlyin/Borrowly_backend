const sequelize = require('../config/db');
const AgentEarning = require('../Model/AgentEarning');

async function migrateEarningsTable() {
  try {
    console.log('🔄 Migrating agent_earnings table with wallet system...');
    
    await AgentEarning.sync({ alter: true });
    
    console.log('✅ agent_earnings table updated successfully');
    console.log('📊 New fields added:');
    console.log('   - source (REFERRAL_COMMISSION, LOAN, BONUS)');
    console.log('   - subscription_id (for referral commissions)');
    console.log('   - referred_agent_id (who triggered commission)');
    console.log('   - payout_status (PENDING, APPROVED, PAID, REJECTED)');
    console.log('   - approved_by (admin who approved)');
    console.log('   - approved_at, notes');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateEarningsTable();
