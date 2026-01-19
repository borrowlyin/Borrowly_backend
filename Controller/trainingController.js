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
    
    // Get fresh training progress from database
    const progress = agent.training_progress || { completed: 0, videos: [false, false, false] };
    
    console.log('Agent training_progress from DB:', agent.training_progress);
    console.log('Calculated progress:', progress);
    
    // Ensure videos array exists and has correct length
    if (!Array.isArray(progress.videos) || progress.videos.length !== 3) {
      progress.videos = [false, false, false];
      progress.completed = 0;
    }
    
    // Recalculate completed count to ensure consistency
    progress.completed = progress.videos.filter(v => v === true).length;
    
    const videosWithProgress = trainingVideos.map((video, index) => ({
      ...video,
      watched: progress.videos[index] === true
    }));
    
    const responseData = {
      videos: videosWithProgress,
      progress: progress.completed,
      dashboardUnlocked: agent.dashboard_unlocked === true
    };
    
    console.log('Sending training data:', responseData);
    
    res.json(responseData);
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
    
    if (!agent) {
      console.log('Agent not found for email:', req.agent.email);
      return res.status(404).json({ error: "Agent not found" });
    }
    
    // Get current progress or initialize
    let progress = agent.training_progress || { completed: 0, videos: [false, false, false] };
    
    console.log('Agent from DB before update:', {
      id: agent.id,
      email: agent.email,
      training_progress: agent.training_progress,
      dashboard_unlocked: agent.dashboard_unlocked
    });
    
    // Ensure progress.videos is an array
    if (!Array.isArray(progress.videos)) {
      progress.videos = [false, false, false];
    }
    
    // Mark video as complete if not already completed
    if (!progress.videos[videoIndex]) {
      progress.videos[videoIndex] = true;
      progress.completed = progress.videos.filter(v => v).length;
      
      console.log('Updated progress:', progress);
      
      const unlocked = progress.completed >= 3;
      
      // Force update with explicit values
      await AgentRegistration.update(
        {
          training_progress: progress,
          dashboard_unlocked: unlocked
        },
        {
          where: { email: req.agent.email },
          returning: true
        }
      );
      
      console.log('Database update completed');
      
      // Verify the update by fetching fresh data
      const updatedAgent = await AgentRegistration.findOne({
        where: { email: req.agent.email }
      });
      
      console.log('Verified agent after update:', {
        training_progress: updatedAgent.training_progress,
        dashboard_unlocked: updatedAgent.dashboard_unlocked
      });
      
      res.json({ 
        completed: progress.completed, 
        dashboardUnlocked: unlocked,
        message: `Video ${videoIndex + 1} completed successfully`,
        progress: updatedAgent.training_progress
      });
    } else {
      // Video already completed
      console.log('Video already completed:', videoIndex);
      res.json({ 
        completed: progress.completed, 
        dashboardUnlocked: agent.dashboard_unlocked || false,
        message: `Video ${videoIndex + 1} already completed`
      });
    }
  } catch (error) {
    console.error('Error in markVideoComplete:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: "Failed to update video progress",
      details: error.message 
    });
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