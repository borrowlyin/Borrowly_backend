const AgentRegistration = require("../Model/Agent");

// Get count of agents referred by this agent
const getMyReferredAgentsCount = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
      attributes: ['id', 'guide_code']
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Count agents referred by this agent's guide_code
    const count = await AgentRegistration.count({
      where: { referred_by: agent.guide_code }
    });

    res.json({
      referredAgentsCount: count
    });
  } catch (error) {
    console.error('Get referred agents count error:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getMyReferredAgentsCount
};
