const TrainingSeason = require("../Model/TrainingSeason");
const TrainingVideo = require("../Model/TrainingVideo");
const sequelize = require("../config/db");

async function setupSeasons() {
  try {
    console.log("🔄 Setting up training seasons...");

    await sequelize.authenticate();
    console.log("✅ Database connected");

    // Check existing seasons
    const existingSeasons = await TrainingSeason.findAll();
    console.log(`📋 Found ${existingSeasons.length} existing seasons`);

    if (existingSeasons.length >= 3) {
      console.log("✅ Already have 3+ seasons. Listing them:");
      existingSeasons.forEach(s => {
        console.log(`   - Season ${s.order}: ${s.title} (ID: ${s.id})`);
      });
      process.exit(0);
    }

    // Create Season 1
    const season1 = await TrainingSeason.findOrCreate({
      where: { order: 1 },
      defaults: {
        title: "Season 1: Foundation Training",
        description: "Learn the basics of loan processing and agent responsibilities",
        order: 1,
        is_active: true
      }
    });
    console.log(`✅ Season 1: ${season1[0].title}`);

    // Create Season 2
    const season2 = await TrainingSeason.findOrCreate({
      where: { order: 2 },
      defaults: {
        title: "Season 2: Advanced Techniques",
        description: "Master advanced loan processing and customer handling",
        order: 2,
        is_active: true
      }
    });
    console.log(`✅ Season 2: ${season2[0].title}`);

    // Create Season 3
    const season3 = await TrainingSeason.findOrCreate({
      where: { order: 3 },
      defaults: {
        title: "Season 3: Expert Strategies",
        description: "Expert-level strategies for maximizing commissions",
        order: 3,
        is_active: true
      }
    });
    console.log(`✅ Season 3: ${season3[0].title}`);

    // Add sample videos to each season
    const videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; // Sample video

    // Season 1 Videos
    await TrainingVideo.findOrCreate({
      where: { season_id: season1[0].id, order: 1 },
      defaults: {
        season_id: season1[0].id,
        title: "Introduction to Borrowly Platform",
        url: videoUrl,
        order: 1,
        is_active: true
      }
    });

    await TrainingVideo.findOrCreate({
      where: { season_id: season1[0].id, order: 2 },
      defaults: {
        season_id: season1[0].id,
        title: "Understanding Loan Types",
        url: videoUrl,
        order: 2,
        is_active: true
      }
    });

    // Season 2 Videos
    await TrainingVideo.findOrCreate({
      where: { season_id: season2[0].id, order: 1 },
      defaults: {
        season_id: season2[0].id,
        title: "Advanced Customer Handling",
        url: videoUrl,
        order: 1,
        is_active: true
      }
    });

    await TrainingVideo.findOrCreate({
      where: { season_id: season2[0].id, order: 2 },
      defaults: {
        season_id: season2[0].id,
        title: "Document Verification Process",
        url: videoUrl,
        order: 2,
        is_active: true
      }
    });

    // Season 3 Videos
    await TrainingVideo.findOrCreate({
      where: { season_id: season3[0].id, order: 1 },
      defaults: {
        season_id: season3[0].id,
        title: "Commission Optimization",
        url: videoUrl,
        order: 1,
        is_active: true
      }
    });

    await TrainingVideo.findOrCreate({
      where: { season_id: season3[0].id, order: 2 },
      defaults: {
        season_id: season3[0].id,
        title: "Building Your Network",
        url: videoUrl,
        order: 2,
        is_active: true
      }
    });

    console.log("✅ Sample videos added to all seasons");

    // Verify setup
    const allSeasons = await TrainingSeason.findAll({
      include: [{ model: TrainingVideo, as: 'videos' }],
      order: [['order', 'ASC']]
    });

    console.log("\n📊 Final Setup:");
    allSeasons.forEach(season => {
      console.log(`\n${season.title} (ID: ${season.id})`);
      console.log(`   Videos: ${season.videos?.length || 0}`);
    });

    console.log("\n✅ Training seasons setup completed!");
    console.log("\n📋 Subscription Access:");
    console.log("   BASIC (₹399)    → Season 1");
    console.log("   STANDARD (₹599) → Season 1 & 2");
    console.log("   PREMIUM (₹799)  → Season 1, 2 & 3");

  } catch (error) {
    console.error("❌ Setup failed:", error);
  } finally {
    process.exit(0);
  }
}

setupSeasons();
