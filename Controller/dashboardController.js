const LoanApplication = require("../Model/LoanApplication");
const ContactUs = require("../Model/ContactUs");
const AgentRegistration = require("../Model/Agent");
const Payment = require("../Model/Payment");
const Referral = require("../Model/Referral");
const { Op, fn, col } = require("sequelize");

exports.getAgentDashboardStats = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email }
    });

    if (!agent) return res.status(404).json({ error: "Agent not found" });

    // Get referrals by this agent's guide code
    const referrals = await Referral.findAll({
      where: { guide_code: agent.guide_code }
    });

    const totalLeads = referrals.length;
    const paidConversions = referrals.filter(r => r.loan_status === 'disbursed').length;
    const clicks = agent.total_clicks || 0;

    // Get payments - agent_email column doesn't exist, skip for now
    let totalPayouts = 0;
    let affiliatePayouts = 0;
    // TODO: Implement proper payment tracking for agents when schema is updated

    // Count active and pending from referrals (not LoanApplication)
    const activeLoans = referrals.filter(r => ['approved', 'disbursed'].includes(r.loan_status)).length;
    const pendingApprovals = referrals.filter(r => r.loan_status === 'pending').length;

    // Get recent referrals with details
    const recentReferrals = referrals
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 10)
      .map(r => ({
        id: r.id,
        borrowerName: r.borrower_name,
        borrowerEmail: r.borrower_email,
        borrowerPhone: r.borrower_phone,
        loanType: r.loan_type,
        loanId: r.loan_id,
        loanAmount: r.loan_amount,
        status: r.loan_status,
        createdAt: r.created_at
      }));

    res.json({
      dashboardUnlocked: agent.dashboard_unlocked,
      stats: {
        clicks,
        totalLeads,
        paidConversions,
        totalPayouts: totalPayouts.toFixed(2),
        affiliatePayouts: affiliatePayouts.toFixed(2),
        activeLoans,
        pendingApprovals
      },
      referrals: recentReferrals
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: "Failed to fetch agent dashboard stats", details: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const startOfThisMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const startOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
    const endOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 0);

    // ===== Loan counts =====
    const loanThisMonth = await LoanApplication.count({
      where: { created_at: { [Op.gte]: startOfThisMonth } }
    });
    const loanLastMonth = await LoanApplication.count({
      where: { created_at: { [Op.between]: [startOfLastMonth, endOfLastMonth] } }
    });

    const loanChange = loanLastMonth === 0
      ? (loanThisMonth === 0 ? "0%" : "+100%")
      : (((loanThisMonth - loanLastMonth) / loanLastMonth) * 100).toFixed(1) + "%";

    // ===== Contact counts =====
    const contactThisMonth = await ContactUs.count({
      where: { created_at: { [Op.gte]: startOfThisMonth } }
    });
    const contactLastMonth = await ContactUs.count({
      where: { created_at: { [Op.between]: [startOfLastMonth, endOfLastMonth] } }
    });

    const contactChange = contactLastMonth === 0
      ? (contactThisMonth === 0 ? "0%" : "+100%")
      : (((contactThisMonth - contactLastMonth) / contactLastMonth) * 100).toFixed(1) + "%";

    // ===== Top Loan Types this month =====
    const loanTypes = await LoanApplication.findAll({
      attributes: [
        "loan_type",
        [fn("COUNT", col("id")), "total_querries"]
      ],
      where: { created_at: { [Op.gte]: startOfThisMonth } },
      group: ["loan_type"],
      order: [[fn("COUNT", col("id")), "DESC"]]
    });

    const topLoanTypes = loanTypes.map((item, index) => ({
      rank: index + 1,
      loan_type: item.loan_type,
      total_querries: parseInt(item.get("total_querries"))
    }));

    // ===== Response =====
    res.json({
      loan_enquiries: {
        total: loanThisMonth,
        monthly_change: loanChange
      },
      contact_messages: {
        total: contactThisMonth,
        monthly_change: contactChange
      },
      top_loan_types: topLoanTypes
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
};
