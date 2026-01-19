const AffiliateClick = require("../Model/AffiliateClick");
const AgentRegistration = require("../Model/Agent");
const { Op } = require("sequelize");
const sequelize = require("../config/db");
const cache = require("../utils/cache");

// Track affiliate link click
exports.trackClick = async (req, res) => {
  try {
    const { referralCode, loanType } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    const referrer = req.headers['referer'] || req.headers['referrer'];

    if (!referralCode) {
      return res.status(400).json({ error: "Referral code is required" });
    }

    // Find agent by referral code
    const agent = await AgentRegistration.findOne({
      where: { guide_code: referralCode, approval: true }
    });

    if (!agent) {
      return res.status(404).json({ error: "Invalid referral code" });
    }

    // Fraud detection: Check for duplicate clicks from same IP within 30 seconds (reduced for testing)
    const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
    const recentClick = await AffiliateClick.findOne({
      where: {
        agent_id: agent.id,
        ip_address: ipAddress,
        loan_type: loanType || null,
        clicked_at: { [Op.gte]: thirtySecondsAgo }
      }
    });

    const isValid = !recentClick;

    console.log(`🔍 Checking duplicate for agent ${agent.guide_code}, IP: ${ipAddress}, loanType: ${loanType}, found recent: ${!!recentClick}`);

    // If duplicate detected, return early without creating new record
    if (!isValid) {
      console.log(`⚠️ Duplicate click detected for agent ${agent.guide_code} from IP ${ipAddress}`);
      return res.status(200).json({
        success: true,
        isValid: false,
        message: "Duplicate click detected - not counted"
      });
    }

    // Create click record
    const click = await AffiliateClick.create({
      agent_id: agent.id,
      referral_code: referralCode,
      loan_type: loanType || null,
      ip_address: ipAddress,
      user_agent: userAgent,
      referrer: referrer,
      is_valid: true,
      clicked_at: new Date()
    });

    // Increment total_clicks
    await AgentRegistration.increment('total_clicks', {
      where: { id: agent.id }
    });

    console.log(`✅ Click tracked for agent ${agent.guide_code}, total_clicks incremented`);

    res.status(201).json({
      success: true,
      clickId: click.id,
      isValid: true,
      message: "Click tracked successfully"
    });

  } catch (error) {
    console.error("Error tracking click:", error);
    res.status(500).json({ error: "Failed to track click" });
  }
};

// Get clicks for specific agent
exports.getAgentClicks = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { startDate, endDate, loanType, validOnly } = req.query;

    const whereClause = { agent_id: agentId };

    if (startDate && endDate) {
      whereClause.clicked_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    if (loanType) {
      whereClause.loan_type = loanType;
    }

    if (validOnly === 'true') {
      whereClause.is_valid = true;
    }

    const clicks = await AffiliateClick.findAll({
      where: whereClause,
      order: [['clicked_at', 'DESC']],
      limit: 1000
    });

    const totalClicks = clicks.length;
    const validClicks = clicks.filter(c => c.is_valid).length;
    const invalidClicks = totalClicks - validClicks;

    res.json({
      totalClicks,
      validClicks,
      invalidClicks,
      clicks
    });

  } catch (error) {
    console.error("Error fetching agent clicks:", error);
    res.status(500).json({ error: "Failed to fetch clicks" });
  }
};

// Get click statistics for agent
exports.getClickStats = async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await AgentRegistration.findByPk(agentId);
    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    const totalClicks = await AffiliateClick.count({
      where: { agent_id: agentId, is_valid: true }
    });

    const clicksByLoanType = await AffiliateClick.findAll({
      where: { agent_id: agentId, is_valid: true },
      attributes: [
        'loan_type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['loan_type']
    });

    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentClicks = await AffiliateClick.count({
      where: {
        agent_id: agentId,
        is_valid: true,
        clicked_at: { [Op.gte]: last30Days }
      }
    });

    res.json({
      agentId: agent.id,
      guideCode: agent.guide_code,
      totalClicks: agent.total_clicks || totalClicks,
      recentClicks,
      clicksByLoanType
    });

  } catch (error) {
    console.error("Error fetching click stats:", error);
    res.status(500).json({ error: "Failed to fetch statistics" });
  }
};

// Get top performing links
exports.getTopLinks = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { limit = 10 } = req.query;

    const topLinks = await AffiliateClick.findAll({
      where: { agent_id: agentId, is_valid: true },
      attributes: [
        'loan_type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'clicks']
      ],
      group: ['loan_type'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      limit: parseInt(limit)
    });

    res.json({ topLinks });

  } catch (error) {
    console.error("Error fetching top links:", error);
    res.status(500).json({ error: "Failed to fetch top links" });
  }
};
