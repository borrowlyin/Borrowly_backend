const TrainingSeason = require("../Model/TrainingSeason");
const TrainingVideo = require("../Model/TrainingVideo");
const AgentRegistration = require("../Model/Agent");
const { PLANS } = require("./subscriptionController");

// Admin: Create Season
const createSeason = async (req, res) => {
  try {
    const { title, description, order } = req.body;
    const season = await TrainingSeason.create({ title, description, order });
    res.status(201).json(season);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Get All Seasons
const getAllSeasons = async (req, res) => {
  try {
    const seasons = await TrainingSeason.findAll({
      where: { is_active: true },
      order: [["order", "ASC"]],
      include: [{
        model: TrainingVideo,
        as: "videos",
        where: { is_active: true },
        required: false,
        order: [["order", "ASC"]],
      }],
    });
    res.json(seasons);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Add Video to Season
const addVideoToSeason = async (req, res) => {
  try {
    const { season_id, title, url, order } = req.body;
    const video = await TrainingVideo.create({ season_id, title, url, order });
    res.status(201).json(video);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Update Season
const updateSeason = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, order } = req.body;
    await TrainingSeason.update({ title, description, order }, { where: { id } });
    res.json({ message: "Season updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Delete Season
const deleteSeason = async (req, res) => {
  try {
    const { id } = req.params;
    await TrainingSeason.update({ is_active: false }, { where: { id } });
    res.json({ message: "Season deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Update Video
const updateVideo = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, url, order } = req.body;
    await TrainingVideo.update({ title, url, order }, { where: { id } });
    res.json({ message: "Video updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: Delete Video
const deleteVideo = async (req, res) => {
  try {
    const { id } = req.params;
    await TrainingVideo.update({ is_active: false }, { where: { id } });
    res.json({ message: "Video deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Agent: Get Training Content with Progress
const getTrainingContent = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });

    if (!agent.subscription_plan) {
      return res.status(403).json({ 
        error: "No active subscription", 
        message: "Please purchase a subscription plan to access training content" 
      });
    }

    const allowedSeasons = PLANS[agent.subscription_plan].seasons;
    const seasons = await TrainingSeason.findAll({
      where: { is_active: true },
      order: [["order", "ASC"]],
      limit: allowedSeasons,
    });

    const seasonIds = seasons.map(s => s.id);
    const videos = await TrainingVideo.findAll({
      where: { season_id: seasonIds, is_active: true },
      order: [["season_id", "ASC"], ["order", "ASC"]],
    });

    const progress = agent.training_progress || {};
    let totalVideos = 0;
    let completedVideos = 0;
    let lastCompletedSeasonIndex = -1;

    const seasonsWithVideos = seasons.map((season, seasonIndex) => {
      const seasonVideos = videos.filter(v => v.season_id === season.id);
      const seasonKey = `season_${season.id}`;
      const seasonProgress = progress[seasonKey] || {};
      
      let seasonCompleted = 0;
      const videosWithStatus = seasonVideos.map((video, videoIndex) => {
        const watched = seasonProgress[video.id] === true;
        if (watched) {
          completedVideos++;
          seasonCompleted++;
        }
        totalVideos++;

        const isPreviousSeasonCompleted = seasonIndex === 0 || lastCompletedSeasonIndex >= seasonIndex - 1;
        const isPreviousVideoCompleted = videoIndex === 0 || seasonProgress[seasonVideos[videoIndex - 1].id] === true;
        const isLocked = !isPreviousSeasonCompleted || !isPreviousVideoCompleted;

        return { 
          ...video.toJSON(), 
          watched,
          locked: isLocked,
          current: !watched && !isLocked
        };
      });

      const isSeasonCompleted = seasonCompleted === seasonVideos.length && seasonVideos.length > 0;
      if (isSeasonCompleted) lastCompletedSeasonIndex = seasonIndex;

      return {
        ...season.toJSON(),
        videos: videosWithStatus,
        completed: isSeasonCompleted,
        locked: seasonIndex > 0 && lastCompletedSeasonIndex < seasonIndex - 1
      };
    });

    res.json({
      seasons: seasonsWithVideos,
      progress: { completed: completedVideos, total: totalVideos },
      dashboardUnlocked: agent.dashboard_unlocked,
      subscriptionPlan: agent.subscription_plan,
      allowedSeasons,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Agent: Mark Video Complete
const markVideoComplete = async (req, res) => {
  try {
    const { videoId } = req.body;

    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const video = await TrainingVideo.findByPk(videoId);
    if (!video) return res.status(404).json({ error: "Video not found" });

    const progress = agent.training_progress || {};
    const seasonKey = `season_${video.season_id}`;
    
    if (!progress[seasonKey]) progress[seasonKey] = {};
    progress[seasonKey][videoId] = true;

    let completedCount = 0;
    Object.values(progress).forEach(seasonProgress => {
      completedCount += Object.values(seasonProgress).filter(v => v === true).length;
    });

    const totalVideos = await TrainingVideo.count({
      where: { is_active: true },
    });

    await AgentRegistration.update(
      { training_progress: progress },
      { where: { email: req.agent.email } }
    );

    res.json({
      completed: completedCount,
      total: totalVideos,
      dashboardUnlocked: agent.dashboard_unlocked,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createSeason,
  getAllSeasons,
  addVideoToSeason,
  updateSeason,
  deleteSeason,
  updateVideo,
  deleteVideo,
  getTrainingContent,
  markVideoComplete,
};
