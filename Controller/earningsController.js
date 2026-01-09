const AgentEarning = require("../Model/AgentEarning");
const AgentRegistration = require("../Model/Agent");
const { Op } = require("sequelize");

// Get agent earnings with filters
const getAgentEarnings = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { source, status, limit = 50, offset = 0 } = req.query;

    const where = { agent_id: agentId };
    if (source) where.source = source;
    if (status) where.payout_status = status;

    const earnings = await AgentEarning.findAll({
      where,
      order: [["created_at", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({ earnings });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get earnings summary for agent wallet
const getEarningsSummary = async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await AgentRegistration.findByPk(agentId);
    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const [
      totalEarnings,
      referralEarnings,
      loanEarnings,
      bonusEarnings,
      pendingEarnings,
      approvedEarnings,
      paidEarnings,
    ] = await Promise.all([
      AgentEarning.sum("commission_amount", { where: { agent_id: agentId } }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, source: "REFERRAL_COMMISSION" },
      }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, source: "LOAN" },
      }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, source: "BONUS" },
      }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, payout_status: "PENDING" },
      }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, payout_status: "APPROVED" },
      }),
      AgentEarning.sum("commission_amount", {
        where: { agent_id: agentId, payout_status: "PAID" },
      }),
    ]);

    res.json({
      agentId,
      guide_code: agent.guide_code,
      wallet: {
        totalEarnings: totalEarnings || 0,
        referralEarnings: referralEarnings || 0,
        loanEarnings: loanEarnings || 0,
        bonusEarnings: bonusEarnings || 0,
        pendingAmount: pendingEarnings || 0,
        approvedAmount: approvedEarnings || 0,
        paidAmount: paidEarnings || 0,
        availableForWithdrawal: (approvedEarnings || 0) + (pendingEarnings || 0),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get earnings by email (for agent dashboard)
const getEarningsByEmail = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });

    req.params.agentId = agent.id;
    return getEarningsSummary(req, res);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getAgentEarnings,
  getEarningsSummary,
  getEarningsByEmail,
};
