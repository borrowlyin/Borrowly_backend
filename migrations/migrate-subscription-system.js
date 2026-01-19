const AgentRegistration = require("../Model/Agent");
const AgentSubscription = require("../Model/AgentSubscription");
const sequelize = require("../config/db");

async function migrateSubscriptionSystem() {
  try {
    console.log("🔄 Starting subscription system migration...");

    await sequelize.authenticate();
    console.log("✅ Database connected");

    // Add subscription_plan column to agent_registration table
    await sequelize.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'agent_registration' 
          AND column_name = 'subscription_plan'
        ) THEN
          ALTER TABLE agent_registration 
          ADD COLUMN subscription_plan VARCHAR(20) CHECK (subscription_plan IN ('BASIC', 'STANDARD', 'PREMIUM'));
          RAISE NOTICE 'Added subscription_plan column';
        ELSE
          RAISE NOTICE 'subscription_plan column already exists';
        END IF;
      END $$;
    `);

    // Create agent_subscriptions table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS agent_subscriptions (
        id BIGSERIAL PRIMARY KEY,
        agent_id BIGINT NOT NULL REFERENCES agent_registration(id) ON DELETE CASCADE,
        plan VARCHAR(20) NOT NULL CHECK (plan IN ('BASIC', 'STANDARD', 'PREMIUM')),
        amount INTEGER NOT NULL,
        payment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED')),
        razorpay_payment_id VARCHAR(255),
        razorpay_order_id VARCHAR(255),
        purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✅ agent_subscriptions table created/verified");

    // Create index for faster queries
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_agent_subscriptions_agent_id 
      ON agent_subscriptions(agent_id);
    `);
    console.log("✅ Indexes created");

    // Update existing agents: reset dashboard_unlocked to false for agents without subscription
    const agents = await AgentRegistration.findAll();
    console.log(`📋 Found ${agents.length} agents`);

    for (const agent of agents) {
      if (!agent.subscription_plan) {
        await agent.update({
          dashboard_unlocked: false,
        });
        console.log(`🔒 Reset dashboard access for: ${agent.email}`);
      } else {
        console.log(`✅ Agent ${agent.email} has plan: ${agent.subscription_plan}`);
      }
    }

    console.log("✅ Subscription system migration completed successfully");

    // Show summary
    const summary = await AgentRegistration.findAll({
      attributes: ["email", "subscription_plan", "dashboard_unlocked"],
    });

    console.log("\n📊 Subscription Status Summary:");
    summary.forEach((agent) => {
      console.log(
        `${agent.email}: Plan=${agent.subscription_plan || "NONE"}, Dashboard=${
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

migrateSubscriptionSystem();
