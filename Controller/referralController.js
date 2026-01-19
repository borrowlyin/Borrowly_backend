const AgentRegistration = require("../Model/Agent");
const Referral = require("../Model/Referral");
const AgentEarning = require("../Model/AgentEarning");
const { commissionRates, minimumLoanAmount } = require("../config/commission");
const sequelize = require("../config/db");

// Validate guide code
exports.validateGuideCode = async (req, res) => {
  try {
    const { guide_code } = req.query;

    if (!guide_code) {
      return res.status(400).json({ valid: false, message: "Guide code is required" });
    }

    const agent = await AgentRegistration.findOne({
      where: { guide_code, approval: true },
      attributes: ["id", "full_name", "guide_code"],
    });

    if (!agent) {
      return res.status(404).json({ valid: false, message: "Invalid or unapproved guide code" });
    }

    return res.status(200).json({
      valid: true,
      agent: { name: agent.full_name, guide_code: agent.guide_code },
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Create referral entry
exports.createReferral = async (req, res) => {
  try {
    const { guide_code, borrower_email, borrower_name, borrower_phone, loan_type, loan_id, loan_amount } = req.body;

    if (!guide_code || !borrower_email || !loan_type || !loan_id) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const agent = await AgentRegistration.findOne({ where: { guide_code, approval: true } });

    if (!agent) {
      return res.status(404).json({ message: "Invalid guide code" });
    }

    const existing = await Referral.findOne({ where: { loan_id } });
    if (existing) {
      return res.status(409).json({ message: "Referral already exists for this loan" });
    }

    const referral = await Referral.create({
      agent_id: agent.id,
      guide_code,
      borrower_email,
      borrower_name,
      borrower_phone,
      loan_type: loan_type.toUpperCase(),
      loan_id,
      loan_amount: loan_amount || null,
      loan_status: "pending",
      created_at: new Date(),
      updated_at: new Date(),
    });

    return res.status(201).json({ message: "Referral created successfully", referral });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Update loan status and trigger commission
exports.updateLoanStatus = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { loan_id, status, loan_amount } = req.body;

    if (!loan_id || !status) {
      await transaction.rollback();
      return res.status(400).json({ message: "loan_id and status are required" });
    }

    const referral = await Referral.findOne({ where: { loan_id }, transaction });

    if (!referral) {
      await transaction.rollback();
      return res.status(404).json({ message: "Referral not found" });
    }

    referral.loan_status = status;
    if (loan_amount) referral.loan_amount = loan_amount;
    referral.updated_at = new Date();
    await referral.save({ transaction });

    if (status === "disbursed" && !referral.commission_calculated) {
      const amount = parseFloat(referral.loan_amount || loan_amount);

      if (!amount || amount < minimumLoanAmount) {
        await transaction.commit();
        return res.status(200).json({ message: "Loan status updated, but amount below commission threshold" });
      }

      const rate = commissionRates[referral.loan_type] || 0;
      const commissionAmount = (amount * rate) / 100;

      await AgentEarning.create(
        {
          agent_id: referral.agent_id,
          referral_id: referral.id,
          loan_type: referral.loan_type,
          loan_amount: amount,
          commission_rate: rate,
          commission_amount: commissionAmount,
          payout_status: "PENDING",
          source: "LOAN",
          created_at: new Date(),
          updated_at: new Date(),
        },
        { transaction }
      );

      referral.commission_calculated = true;
      await referral.save({ transaction });
    }

    await transaction.commit();
    return res.status(200).json({ message: "Loan status updated successfully", referral });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get agent referrals
exports.getAgentReferrals = async (req, res) => {
  try {
    const { guide_code } = req.params;

    const agent = await AgentRegistration.findOne({ where: { guide_code } });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const referrals = await Referral.findAll({
      where: { agent_id: agent.id },
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({ referrals });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get agent earnings
exports.getAgentEarnings = async (req, res) => {
  try {
    const { guide_code } = req.params;

    const agent = await AgentRegistration.findOne({ where: { guide_code } });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const earnings = await AgentEarning.findAll({
      where: { agent_id: agent.id },
      order: [["created_at", "DESC"]],
    });

    const totalEarned = earnings.reduce((sum, e) => sum + parseFloat(e.commission_amount), 0);
    const totalPaid = earnings.filter((e) => e.payout_status === "paid").reduce((sum, e) => sum + parseFloat(e.commission_amount), 0);
    const totalLocked = earnings.filter((e) => e.payout_status === "locked").reduce((sum, e) => sum + parseFloat(e.commission_amount), 0);

    return res.status(200).json({
      summary: { totalEarned, totalPaid, totalLocked },
      earnings,
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};
