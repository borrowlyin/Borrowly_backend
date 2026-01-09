const AgentRegistration = require("../Model/Agent");

/**
 * Middleware to check if agent has an active subscription
 * Use this to protect routes that require subscription
 */
const requireSubscription = async (req, res, next) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    if (!agent.subscription_plan) {
      return res.status(403).json({
        error: "Subscription required",
        message: "Please purchase a subscription plan to access this feature",
        redirectTo: "/subscription",
      });
    }

    req.agent.subscriptionPlan = agent.subscription_plan;
    req.agent.dashboardUnlocked = agent.dashboard_unlocked;
    next();
  } catch (error) {
    res.status(500).json({ error: "Failed to verify subscription" });
  }
};

/**
 * Middleware to check if dashboard is unlocked
 * Use this specifically for dashboard routes
 */
const requireDashboardAccess = async (req, res, next) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    if (!agent.dashboard_unlocked) {
      return res.status(403).json({
        error: "Dashboard locked",
        message: "Purchase a subscription plan to unlock the dashboard",
        redirectTo: "/subscription",
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: "Failed to verify dashboard access" });
  }
};

/**
 * Middleware to attach subscription info to request
 * Use this for routes that need subscription info but don't require it
 */
const attachSubscriptionInfo = async (req, res, next) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (agent) {
      req.agent.subscriptionPlan = agent.subscription_plan || null;
      req.agent.dashboardUnlocked = agent.dashboard_unlocked || false;
    }

    next();
  } catch (error) {
    // Don't block request, just continue without subscription info
    next();
  }
};

module.exports = {
  requireSubscription,
  requireDashboardAccess,
  attachSubscriptionInfo,
};
