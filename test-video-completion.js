const AgentRegistration = require('./Model/Agent');
const sequelize = require('./config/db');

async function testVideoCompletion() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');
    
    const email = 'thinakaran@pregasusnexus.com';
    
    // Find the agent
    const agent = await AgentRegistration.findOne({ 
      where: { email } 
    });
    
    if (!agent) {
      console.log('❌ Agent not found');
      return;
    }
    
    console.log('📋 Current agent data:');
    console.log('Training Progress:', agent.training_progress);
    console.log('Dashboard Unlocked:', agent.dashboard_unlocked);
    
    // Complete first video
    let progress = agent.training_progress || { completed: 0, videos: [false, false, false] };
    
    if (!Array.isArray(progress.videos)) {
      progress.videos = [false, false, false];
    }
    
    // Mark first video as complete
    progress.videos[0] = true;
    progress.completed = progress.videos.filter(v => v === true).length;
    
    console.log('🔄 Updating with new progress:', progress);
    
    // Update using the model's update method
    await AgentRegistration.update(
      {
        training_progress: progress,
        dashboard_unlocked: progress.completed >= 3
      },
      {
        where: { email },
        returning: true
      }
    );
    
    // Verify the update
    const updatedAgent = await AgentRegistration.findOne({ 
      where: { email } 
    });
    
    console.log('✅ Updated agent data:');
    console.log('Training Progress:', updatedAgent.training_progress);
    console.log('Dashboard Unlocked:', updatedAgent.dashboard_unlocked);
    console.log('Videos completed:', updatedAgent.training_progress?.completed || 0);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

testVideoCompletion();