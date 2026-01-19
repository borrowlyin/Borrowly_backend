const sequelize = require("../config/db");
const fs = require("fs");
const path = require("path");

async function runMigration() {
  try {
    console.log("🚀 Running dashboard indexes migration...");

    const sqlPath = path.join(__dirname, "add_dashboard_indexes.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");

    await sequelize.query(sql);

    console.log("✅ Dashboard indexes created successfully!");
    console.log("📊 Indexes added:");
    console.log("   - idx_referrals_guide_code_status");
    console.log("   - idx_referrals_created_at");
    console.log("   - idx_affiliate_clicks_agent_valid");
    console.log("   - idx_agent_earnings_agent_status");
    console.log("   - idx_referrals_agent_status_created");

    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  }
}

runMigration();
