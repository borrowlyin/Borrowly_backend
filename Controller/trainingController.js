const AgentRegistration = require("../Model/Agent");
const { trainingVideos } = require("../config/videos");

const authMiddleware = (req, res, next) => {
  const { email } = req.headers;
  if (!email) return res.status(401).json({ error: "Email header required" });
  req.agent = { email };
  next();
};

const getTrainingVideos = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email }
    });
    
    if (!agent) return res.status(404).json({ error: "Agent not found" });
    
    const progress = agent.training_progress || { completed: 0, videos: [false, false, false] };
    
    console.log('Agent training_progress from DB:', agent.training_progress);
    console.log('Calculated progress:', progress);
    
    const videosWithProgress = trainingVideos.map((video, index) => ({
      ...video,
      watched: progress.videos[index] || false
    }));
    
    console.log('Sending training data:', {
      videos: videosWithProgress,
      progress: progress.completed,
      dashboardUnlocked: agent.dashboard_unlocked || false
    });
    
    res.json({
      videos: videosWithProgress,
      progress: progress.completed,
      dashboardUnlocked: agent.dashboard_unlocked || false
    });
  } catch (error) {
    console.error('Error in getTrainingVideos:', error);
    res.status(500).json({ error: "Failed to fetch training videos" });
  }
};

const markVideoComplete = async (req, res) => {
  try {
    const { videoIndex } = req.body;
    
    console.log('Marking video complete:', { email: req.agent.email, videoIndex });
    
    if (videoIndex < 0 || videoIndex > 2) {
      return res.status(400).json({ error: "Invalid video index" });
    }
    
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email }
    });
    
    if (!agent) return res.status(404).json({ error: "Agent not found" });
    
    let progress = agent.training_progress || { completed: 0, videos: [false, false, false] };
    
    console.log('Agent from DB before update:', {
      training_progress: agent.training_progress,
      dashboard_unlocked: agent.dashboard_unlocked
    });
    console.log('Current progress:', progress);
    
    if (!progress.videos[videoIndex]) {
      progress.videos[videoIndex] = true;
      progress.completed = progress.videos.filter(v => v).length;
    }
    
    const unlocked = progress.completed === 3;
    
    console.log('Updated progress:', progress, 'Unlocked:', unlocked);
    
    await agent.update({
      training_progress: progress,
      dashboard_unlocked: unlocked
    });
    
    // Verify the update
    const updatedAgent = await AgentRegistration.findOne({
      where: { email: req.agent.email }
    });
    
    console.log('Database updated successfully');
    console.log('Agent after update:', {
      training_progress: updatedAgent.training_progress,
      dashboard_unlocked: updatedAgent.dashboard_unlocked
    });
    
    res.json({ 
      completed: progress.completed, 
      dashboardUnlocked: unlocked 
    });
  } catch (error) {
    console.error('Error in markVideoComplete:', error);
    res.status(500).json({ error: "Failed to update video progress" });
  }
};

const checkTrainingComplete = async (req, res, next) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email }
    });
    
    if (!agent || !agent.dashboard_unlocked) {
      return res.status(403).json({ 
        error: "Complete all 3 training videos to access dashboard" 
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "Failed to verify training status" });
  }
};

module.exports = {
  authMiddleware,
  getTrainingVideos,
  markVideoComplete,
  checkTrainingComplete
};