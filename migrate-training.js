const sequelize = require('./config/db');

async function addTrainingColumns() {
  try {
    console.log('🔄 Adding training columns to agent_registration table...');
    
    // Add training_progress column
    await sequelize.query(`
      ALTER TABLE agent_registration 
      ADD COLUMN IF NOT EXISTS training_progress JSONB 
      DEFAULT '{"completed": 0, "videos": [false, false, false]}'::jsonb;
    `);
    
    // Add dashboard_unlocked column  
    await sequelize.query(`
      ALTER TABLE agent_registration 
      ADD COLUMN IF NOT EXISTS dashboard_unlocked BOOLEAN 
      DEFAULT false;
    `);
    
    console.log('✅ Training columns added successfully!');
    
    // Test query
    const [results] = await sequelize.query(`
      SELECT email, training_progress, dashboard_unlocked 
      FROM agent_registration 
      LIMIT 1;
    `);
    
    console.log('📊 Sample data:', results[0] || 'No agents found');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    await sequelize.close();
  }
}

addTrainingColumns();