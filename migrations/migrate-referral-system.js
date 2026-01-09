const sequelize = require("../config/db");
const Referral = require("../Model/Referral");
const AgentEarning = require("../Model/AgentEarning");

async function migrateReferralTables() {
  try {
    console.log("🔄 Starting referral system migration...");

    await sequelize.authenticate();
    console.log("✅ Database connected");

    await Referral.sync({ alter: true });
    console.log("✅ Referrals table created/updated");

    await AgentEarning.sync({ alter: true });
    console.log("✅ Agent earnings table created/updated");

    console.log("🎉 Migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
}

migrateReferralTables();
