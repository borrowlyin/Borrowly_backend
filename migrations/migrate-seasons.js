const sequelize = require("../config/db");
const TrainingSeason = require("../Model/TrainingSeason");
const TrainingVideo = require("../Model/TrainingVideo");

// Define associations
TrainingSeason.hasMany(TrainingVideo, {
  foreignKey: "season_id",
  as: "videos",
});
TrainingVideo.belongsTo(TrainingSeason, {
  foreignKey: "season_id",
  as: "season",
});

async function migrate() {
  try {
    console.log("Starting migration...");

    await sequelize.sync({ alter: true });
    console.log("Tables created/updated");

    // Create sample seasons
    const season1 = await TrainingSeason.create({
      title: "Financial Fundamentals",
      description: "Learn the basics of financial services",
      order: 1,
    });

    const season2 = await TrainingSeason.create({
      title: "Loan Processing",
      description: "Master loan application and processing",
      order: 2,
    });

    // Add videos to seasons
    await TrainingVideo.bulkCreate([
      {
        season_id: season1.id,
        title: "Financial Basics",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        order: 1,
      },
      {
        season_id: season1.id,
        title: "Banking Overview",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        order: 2,
      },
      {
        season_id: season2.id,
        title: "Loan Process Overview",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        order: 1,
      },
      {
        season_id: season2.id,
        title: "Risk Assessment",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        order: 2,
      },
    ]);

    console.log("Migration completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
