const AgentRegistration = require("../Model/Agent");
const AgentSubscription = require("../Model/AgentSubscription");
const AgentEarning = require("../Model/AgentEarning");
const { getCommission } = require("../config/commission");

const PLANS = {
  BASIC: { price: 399, seasons: 1 },
  STANDARD: { price: 599, seasons: 2 },
  PREMIUM: { price: 799, seasons: 3 },
};

let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  const Razorpay = require("razorpay");
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

const getPlans = (req, res) => {
  res.json({
    plans: [
      { name: "BASIC", price: 399, seasons: 1, currency: "INR" },
      { name: "STANDARD", price: 599, seasons: 2, currency: "INR" },
      { name: "PREMIUM", price: 799, seasons: 3, currency: "INR" },
    ],
  });
};

const createOrder = async (req, res) => {
  try {
    if (!razorpay) {
      return res
        .status(500)
        .json({
          error:
            "Razorpay not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env",
        });
    }

    const { plan } = req.body;
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });
    if (!PLANS[plan]) return res.status(400).json({ error: "Invalid plan" });

    const amount = PLANS[plan].price * 100;
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `sub_${agent.id}_${Date.now()}`,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } =
      req.body;

    // Fetch agent with all fields including referred_by
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
      attributes: [
        "id",
        "email",
        "guide_code",
        "referred_by",
        "subscription_plan",
        "dashboard_unlocked",
      ],
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });
    if (!PLANS[plan]) return res.status(400).json({ error: "Invalid plan" });

    const crypto = require("crypto");
    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      await AgentSubscription.create({
        agent_id: agent.id,
        plan,
        amount: PLANS[plan].price,
        payment_status: "FAILED",
        razorpay_order_id,
        razorpay_payment_id,
      });
      return res.status(400).json({ error: "Payment verification failed" });
    }

    const subscription = await AgentSubscription.create({
      agent_id: agent.id,
      plan,
      amount: PLANS[plan].price,
      payment_status: "SUCCESS",
      razorpay_order_id,
      razorpay_payment_id,
    });

    await agent.update({
      subscription_plan: plan,
      dashboard_unlocked: true,
    });

    // Invalidate agent cache after subscription update
    try {
      const { invalidateAgentCache } = require("./agentDashboardController");
      invalidateAgentCache(agent.id);
    } catch (cacheError) {
      console.log("Cache invalidation failed:", cacheError.message);
    }

    // Credit referral commission if agent was referred
    console.log(
      `🔍 Checking referral for agent ${agent.guide_code}, referred_by: ${agent.referred_by}`
    );

    if (agent.referred_by) {
      try {
        console.log(
          `🔍 Agent ${agent.guide_code} was referred by: ${agent.referred_by}`
        );

        const referrer = await AgentRegistration.findOne({
          where: { guide_code: agent.referred_by },
        });

        if (referrer) {
          const commissionAmount = getCommission(plan);
          console.log(
            `💰 Creating commission: ₹${commissionAmount} for referrer ${referrer.guide_code}`
          );

          const earning = await AgentEarning.create({
            agent_id: referrer.id,
            source: "REFERRAL_COMMISSION",
            subscription_id: subscription.id,
            referred_agent_id: agent.id,
            commission_amount: commissionAmount,
            payout_status: "PENDING",
            created_at: new Date(),
            updated_at: new Date(),
          });

          console.log(
            `✅ Commission ₹${commissionAmount} credited to agent ${referrer.guide_code} (ID: ${earning.id}) for referring ${agent.guide_code}`
          );

          // Invalidate referrer's cache too
          try {
            const {
              invalidateAgentCache,
            } = require("./agentDashboardController");
            invalidateAgentCache(referrer.id);
          } catch (cacheError) {
            console.log(
              "Referrer cache invalidation failed:",
              cacheError.message
            );
          }
        } else {
          console.log(
            `⚠️ Referrer with guide_code ${agent.referred_by} not found`
          );
        }
      } catch (commissionError) {
        console.error("❌ Commission credit failed:", commissionError.message);
        console.error("Stack:", commissionError.stack);
      }
    } else {
      console.log(
        `ℹ️ Agent ${agent.guide_code} has no referrer (referred_by is null)`
      );
    }

    res.json({
      success: true,
      plan,
      dashboardUnlocked: true,
      message: "Subscription activated successfully",
    });
  } catch (error) {
    console.error("❌ verifyPayment error:", error);
    res.status(500).json({ error: error.message });
  }
};

const getSubscriptionStatus = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
      attributes: ["subscription_plan", "dashboard_unlocked"],
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const subscription = await AgentSubscription.findOne({
      where: { agent_id: agent.id, payment_status: "SUCCESS" },
      order: [["purchased_at", "DESC"]],
    });

    res.json({
      hasPlan: !!agent.subscription_plan,
      plan: agent.subscription_plan,
      dashboardUnlocked: agent.dashboard_unlocked,
      allowedSeasons: agent.subscription_plan
        ? PLANS[agent.subscription_plan].seasons
        : 0,
      subscription: subscription || null,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getPlans,
  createOrder,
  verifyPayment,
  getSubscriptionStatus,
  PLANS,
};
