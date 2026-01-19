const AgentRegistration = require("../Model/Agent");
const Referral = require("../Model/Referral");
const AffiliateClick = require("../Model/AffiliateClick");
const AgentEarning = require("../Model/AgentEarning");
const AgentBankDetail = require("../Model/AgentBankDetail");
const Payout = require("../Model/Payout");
const { Op, fn, col, literal } = require("sequelize");
const sequelize = require("../config/db");
const cache = require("../utils/cache");

// Get agent bank details
const getAgentBankDetails = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    // Validate agent_id
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id
      });
    }
    
    const cacheKey = `agent:bank-details:${agent_id}`;
    
    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      console.log(`🚀 CACHE HIT: Bank details for agent ${agent_id}`);
      return res.json(cachedData);
    }

    console.log(`💾 CACHE MISS: Fetching bank details from DB for agent ${agent_id}`);
    const bankDetails = await AgentBankDetail.findOne({
      where: { agent_id: agent_id },
      attributes: ['account_holder_name', 'account_number', 'ifsc_code', 'bank_name']
    });

    const responseData = {
      bankDetails: bankDetails || null
    };
    
    // Cache for 1 week (bank details rarely change)
    cache.set(cacheKey, responseData, 604800);
    console.log(`✅ CACHED: Bank details for agent ${agent_id} (TTL: 1 week)`);

    res.json(responseData);
  } catch (error) {
    console.error("Get bank details error:", error);
    res.status(500).json({ error: "Failed to fetch bank details" });
  }
};

// Update agent bank details
const updateAgentBankDetails = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    // Validate agent_id
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id
      });
    }
    
    const { account_holder_name, account_number, ifsc_code, bank_name } = req.body;

    const [bankDetails, created] = await AgentBankDetail.upsert({
      agent_id: agent_id,
      account_holder_name,
      account_number,
      ifsc_code,
      bank_name
    });

    // Invalidate cache after update
    cache.delete(`agent:bank-details:${agent_id}`);

    res.json({
      success: true,
      message: created ? "Bank details added successfully" : "Bank details updated successfully",
      bankDetails
    });
  } catch (error) {
    console.error("Update bank details error:", error);
    res.status(500).json({ error: "Failed to update bank details" });
  }
};

// Get cache statistics
const getCacheStats = async (req, res) => {
  try {
    const stats = cache.getStats();
    res.json({
      cacheStats: stats,
      message: `Cache contains ${stats.size} entries with ${stats.timers} active timers`
    });
  } catch (error) {
    console.error("Get cache stats error:", error);
    res.status(500).json({ error: "Failed to get cache stats" });
  }
};

// Get agent earnings and wallet data
const getAgentEarnings = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    // Validate agent_id
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id
      });
    }
    
    const cacheKey = `agent:earnings:${agent_id}`;
    
    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    // Get agent to check subscription plan
    const agent = await AgentRegistration.findByPk(agent_id, {
      attributes: ['subscription_plan', 'dashboard_unlocked']
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Simplified query - get only essential data
    const earnings = await AgentEarning.findAll({
      where: { agent_id: agent_id },
      attributes: ['commission_amount', 'payout_status', 'created_at', 'loan_type', 'loan_amount', 'payout_date', 'source'],
      order: [["created_at", "DESC"]],
      limit: 50, // Limit to recent 50 transactions for performance
      raw: true
    });

    // Calculate wallet totals efficiently
    let totalEarnings = 0, pendingAmount = 0, approvedAmount = 0, paidAmount = 0;
    
    const formattedEarnings = earnings.map(e => {
      const amount = parseFloat(e.commission_amount || 0);
      totalEarnings += amount;
      
      if (e.payout_status === 'PENDING') pendingAmount += amount;
      else if (e.payout_status === 'APPROVED') approvedAmount += amount;
      else if (e.payout_status === 'PAID') paidAmount += amount;
      
      return {
        id: e.id,
        created_at: e.created_at,
        source: e.source || 'REFERRAL_COMMISSION',
        loan_type: e.loan_type,
        loan_amount: e.loan_amount,
        commission_amount: e.commission_amount,
        payout_status: e.payout_status,
        payout_date: e.payout_date
      };
    });

    const responseData = {
      wallet: {
        totalEarnings,
        pendingAmount,
        approvedAmount,
        paidAmount
      },
      earnings: formattedEarnings,
      subscription: {
        plan: agent.subscription_plan,
        dashboardUnlocked: agent.dashboard_unlocked
      }
    };
    
    // Cache for 1 hour
    cache.set(cacheKey, responseData, 3600);
    
    res.json(responseData);
  } catch (error) {
    console.error("Get agent earnings error:", error);
    res.status(500).json({ error: "Failed to fetch earnings" });
  }
};

// Get all referrals for an agent (no limit)
const getAllAgentReferrals = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    // Validate agent_id
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id
      });
    }
    
    const cacheKey = `agent:referrals:${agent_id}`;
    
    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const agent = await AgentRegistration.findByPk(agent_id, {
      attributes: ["guide_code"]
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Simplified query for better performance
    const allReferrals = await Referral.findAll({
      where: { guide_code: agent.guide_code },
      attributes: [
        "borrower_name",
        "borrower_email",
        "loan_type", 
        "loan_amount",
        "loan_id",
        "loan_status",
        "created_at"
      ],
      order: [["created_at", "DESC"]],
      raw: true
    });

    const formattedReferrals = allReferrals.map(r => ({
      borrowerName: r.borrower_name || "N/A",
      borrowerEmail: r.borrower_email,
      loanType: formatLoanType(r.loan_type),
      amount: parseFloat(r.loan_amount) || 0,
      loanId: r.loan_id,
      date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '',
      status: r.loan_status ? r.loan_status.toUpperCase() : 'PENDING'
    }));

    const responseData = {
      referrals: formattedReferrals,
      total: formattedReferrals.length
    };
    
    // Cache for 1 hour
    cache.set(cacheKey, responseData, 3600);
    
    res.json(responseData);
  } catch (error) {
    console.error("Get all referrals error:", error);
    res.status(500).json({ error: "Failed to fetch referrals" });
  }
};

exports.getDashboardData = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      console.error('Invalid agent_id received:', agent_id);
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id,
        message: "Please check your frontend code - it's sending an object instead of agent ID"
      });
    }
    
    // NO CACHE - Always fetch fresh data for real-time updates

    const agent = await AgentRegistration.findByPk(agent_id, {
      attributes: ["id", "guide_code", "email", "subscription_plan", "dashboard_unlocked"]
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Determine accessible packages based on subscription
    let accessiblePackages = [];
    if (agent.subscription_plan) {
      const plan = agent.subscription_plan.toUpperCase();
      if (plan === 'BASIC') accessiblePackages = ['basic'];
      else if (plan === 'STANDARD') accessiblePackages = ['basic', 'standard'];
      else if (plan === 'PREMIUM') accessiblePackages = ['basic', 'standard', 'premium'];
    }

    // Check if agent completed ALL videos in ANY ONE accessible package
    const [packageCompletion] = await sequelize.query(`
      SELECT 
        tv.package_type,
        COUNT(tv.id) as total_videos,
        COUNT(CASE WHEN avp.completed = true THEN 1 END) as completed_videos
      FROM training_videos tv
      LEFT JOIN agent_video_progress avp ON tv.id = avp.video_id AND avp.agent_id = :agent_id
      WHERE tv.package_type IN (:accessiblePackages)
      GROUP BY tv.package_type
      HAVING COUNT(tv.id) = COUNT(CASE WHEN avp.completed = true THEN 1 END)
      LIMIT 1
    `, {
      replacements: { agent_id, accessiblePackages },
      type: sequelize.QueryTypes.SELECT
    });

    const dashboardUnlocked = !!packageCompletion;

    // Update dashboard_unlocked if it changed
    if (agent.dashboard_unlocked !== dashboardUnlocked) {
      await AgentRegistration.update(
        { dashboard_unlocked: dashboardUnlocked },
        { where: { id: agent_id } }
      );
    }

    if (!dashboardUnlocked) {
      return res.status(403).json({ 
        error: "Dashboard locked",
        message: "Complete all videos in at least one package to unlock the dashboard",
        dashboardUnlocked: false
      });
    }

    const [metricsResult] = await sequelize.query(`
      SELECT 
        COALESCE((SELECT COUNT(*) FROM affiliate_clicks WHERE agent_id = :agent_id AND is_valid = true), 0) as clicks,
        COALESCE((SELECT COUNT(*) FROM referrals WHERE guide_code = :guide_code), 0) as total_leads,
        COALESCE((SELECT COUNT(*) FROM referrals WHERE guide_code = :guide_code AND loan_status = 'disbursed'), 0) as paid_conversions,
        COALESCE((SELECT SUM(commission_amount) FROM agent_earnings WHERE agent_id = :agent_id), 0) as total_payouts,
        COALESCE((SELECT SUM(commission_amount) FROM agent_earnings WHERE agent_id = :agent_id AND payout_status = 'PAID'), 0) as affiliate_payouts
    `, {
      replacements: { agent_id, guide_code: agent.guide_code },
      type: sequelize.QueryTypes.SELECT
    });
    
    console.log('📊 Metrics query result:', metricsResult);

    const activeReferrals = await Referral.findAll({
      where: { guide_code: agent.guide_code },
      attributes: [
        "borrower_name",
        "borrower_email", 
        "loan_type",
        "loan_amount",
        "loan_id",
        "loan_status",
        "created_at"
      ],
      order: [["created_at", "DESC"]],
      limit: 5,
      raw: true
    });

    const formattedReferrals = activeReferrals.map(r => ({
      borrowerName: r.borrower_name || "N/A",
      borrowerEmail: r.borrower_email,
      loanType: formatLoanType(r.loan_type),
      amount: parseFloat(r.loan_amount) || 0,
      loanId: r.loan_id,
      date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '',
      status: r.loan_status ? r.loan_status.toUpperCase() : 'PENDING'
    }));

    const responseData = {
      metrics: {
        clicks: parseInt(metricsResult.clicks) || 0,
        totalLeads: parseInt(metricsResult.total_leads) || 0,
        paidConversions: parseInt(metricsResult.paid_conversions) || 0,
        totalPayouts: parseFloat(metricsResult.total_payouts) || 0,
        affiliatePayouts: parseFloat(metricsResult.affiliate_payouts) || 0
      },
      activeReferrals: formattedReferrals,
      subscription: {
        plan: agent.subscription_plan,
        dashboardUnlocked: true
      }
    };

    // NO CACHE - Return fresh data immediately
    res.json(responseData);
  } catch (error) {
    console.error("Dashboard data error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
};

exports.getReferralLinks = async (req, res) => {
  try {
    const { agent_id } = req.params;
    
    // Validate agent_id
    if (!agent_id || agent_id === '[object Object]' || isNaN(agent_id)) {
      return res.status(400).json({ 
        error: "Invalid agent ID provided",
        received: agent_id
      });
    }
    
    const cacheKey = `agent:referral-links:${agent_id}`;
    
    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const agent = await AgentRegistration.findByPk(agent_id, {
      attributes: ["guide_code"]
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    const baseUrl = process.env.FRONTEND_URL || "https://borrowly.in";
    const loanTypes = [
      { type: "PERSONAL", path: "personal-loan", label: "Personal Loan" },
      { type: "HOME", path: "home-loan", label: "Home Loan" },
      { type: "BUSINESS", path: "business-loan", label: "Business Loan" },
      { type: "EDUCATION", path: "education-loan", label: "Education Loan" },
      { type: "VEHICLE", path: "vehicle-loan", label: "Vehicle Loan" },
      { type: "GOLD", path: "gold-loan", label: "Gold Loan" },
      { type: "INSURANCE", path: "insurance", label: "Insurance" }
    ];

    const links = loanTypes.map(loan => ({
      loanType: loan.label,
      referralUrl: `${baseUrl}/${loan.path}?ref=${agent.guide_code}`
    }));

    const responseData = { links };
    
    // Cache for 1 week (referral links rarely change)
    cache.set(cacheKey, responseData, 604800);
    
    res.json(responseData);
  } catch (error) {
    console.error("Referral links error:", error);
    res.status(500).json({ error: "Failed to fetch referral links" });
  }
};

function formatLoanType(type) {
  const mapping = {
    PERSONAL: "Personal Loan",
    HOME: "Home Loan",
    BUSINESS: "Business Loan",
    EDUCATION: "Education Loan",
    VEHICLE: "Vehicle Loan",
    GOLD: "Gold Loan",
    INSURANCE: "Insurance"
  };
  return mapping[type] || type;
}

// Add cache invalidation function for subscription updates
const invalidateAgentCache = (agent_id) => {
  const cacheKeys = [
    `agent:dashboard:${agent_id}`,
    `agent:earnings:${agent_id}`,
    `agent:referrals:${agent_id}`,
    `agent:bank-details:${agent_id}`
  ];
  
  cacheKeys.forEach(key => {
    cache.delete(key);
    console.log(`🗑️ Invalidated cache: ${key}`);
  });
};

exports.getAllAgentReferrals = getAllAgentReferrals;
exports.getAgentEarnings = getAgentEarnings;
exports.getAgentBankDetails = getAgentBankDetails;
exports.updateAgentBankDetails = updateAgentBankDetails;
exports.getCacheStats = getCacheStats;
exports.invalidateAgentCache = invalidateAgentCache;
