const sequelize = require('./config/db');

async function verifySetup() {
  try {
    console.log('🔍 Verifying Training System Setup...\n');
    
    // 1. Check if columns exist
    console.log('1️⃣ Checking database schema...');
    const [columns] = await sequelize.query(`
      SELECT column_name, data_type, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'agent_registration' 
      AND column_name IN ('training_progress', 'dashboard_unlocked');
    `);
    
    console.log('Training columns:', columns);
    
    // 2. Check existing agents
    console.log('\n2️⃣ Checking existing agents...');
    const [agents] = await sequelize.query(`
      SELECT email, training_progress, dashboard_unlocked 
      FROM agent_registration 
      LIMIT 3;
    `);
    
    console.log('Sample agents:', agents);
    
    // 3. Test updating an agent
    if (agents.length > 0) {
      const testEmail = agents[0].email;
      console.log(`\n3️⃣ Testing update for: ${testEmail}`);
      
      await sequelize.query(`
        UPDATE agent_registration 
        SET training_progress = '{"completed": 2, "videos": [true, true, false]}'::jsonb,
            dashboard_unlocked = false
        WHERE email = :email
      `, { replacements: { email: testEmail } });
      
      const [updated] = await sequelize.query(`
        SELECT training_progress, dashboard_unlocked 
        FROM agent_registration 
        WHERE email = :email
      `, { replacements: { email: testEmail } });
      
      console.log('Updated agent:', updated[0]);
    }
    
    console.log('\n✅ Database setup is correct!');
    console.log('\n📋 Next steps:');
    console.log('1. Start your server: npm start');
    console.log('2. Open test-frontend.html in browser');
    console.log('3. Use email:', agents[0]?.email || 'test.agent@borrowly.com');
    
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
  } finally {
    await sequelize.close();
  }
}

verifySetup();