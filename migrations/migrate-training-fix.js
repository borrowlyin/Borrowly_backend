const AgentRegistration = require("../Model/Agent");
const sequelize = require("../config/db");

async function migrateTrainingData() {
  try {
    console.log("🔄 Starting training data migration...");

    await sequelize.authenticate();
    console.log("✅ Database connected");

    // Find all agents without proper training progress
    const agents = await AgentRegistration.findAll({
      where: {
        training_progress: null,
      },
    });

    console.log(
      `📋 Found ${agents.length} agents needing training data initialization`
    );

    for (const agent of agents) {
      await agent.update({
        training_progress: { completed: 0, videos: [false, false, false] },
        dashboard_unlocked: false,
      });
      console.log(`✅ Updated agent: ${agent.email}`);
    }

    // Also update agents with incomplete training_progress structure
    const allAgents = await AgentRegistration.findAll();

    for (const agent of allAgents) {
      let needsUpdate = false;
      let progress = agent.training_progress || {
        completed: 0,
        videos: [false, false, false],
      };

      // Ensure proper structure
      if (!progress.videos || !Array.isArray(progress.videos)) {
        progress.videos = [false, false, false];
        needsUpdate = true;
      }

      if (typeof progress.completed !== "number") {
        progress.completed = progress.videos
          ? progress.videos.filter((v) => v).length
          : 0;
        needsUpdate = true;
      }

      // Ensure dashboard_unlocked is properly set
      const shouldBeUnlocked = progress.completed >= 3;
      if (agent.dashboard_unlocked !== shouldBeUnlocked) {
        needsUpdate = true;
      }

      if (needsUpdate) {
        await agent.update({
          training_progress: progress,
          dashboard_unlocked: shouldBeUnlocked,
        });
        console.log(`🔧 Fixed training data for: ${agent.email}`);
      }
    }

    console.log("✅ Training data migration completed successfully");

    // Show summary
    const summary = await AgentRegistration.findAll({
      attributes: ["email", "training_progress", "dashboard_unlocked"],
    });

    console.log("\n📊 Training Status Summary:");
    summary.forEach((agent) => {
      const progress = agent.training_progress || { completed: 0 };
      console.log(
        `${agent.email}: ${progress.completed}/3 videos, Dashboard: ${
          agent.dashboard_unlocked ? "🔓" : "🔒"
        }`
      );
    });
  } catch (error) {
    console.error("❌ Migration failed:", error);
  } finally {
    process.exit(0);
  }
}

migrateTrainingData();
