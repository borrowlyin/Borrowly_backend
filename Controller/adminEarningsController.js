const AgentEarning = require("../Model/AgentEarning");
const AgentRegistration = require("../Model/Agent");
const AgentBankDetail = require("../Model/AgentBankDetail");
const Payout = require("../Model/Payout");
const { Op } = require("sequelize");
const transporter = require("../config/mailer");

// Get all pending earnings
const getPendingEarnings = async (req, res) => {
  try {
    const { source, startDate, endDate, limit = 100, offset = 0 } = req.query;

    const where = { payout_status: 'PENDING' };
    if (source) where.source = source;
    if (startDate && endDate) {
      where.created_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const { count, rows } = await AgentEarning.findAndCountAll({
      where,
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email', 'guide_code', 'phone']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    const totalAmount = await AgentEarning.sum('commission_amount', { where });

    res.json({
      earnings: rows,
      pagination: {
        total: count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        totalAmount: totalAmount || 0
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all earnings with filters
const getAllEarnings = async (req, res) => {
  try {
    const { status, source, agentId, startDate, endDate, limit = 100, offset = 0 } = req.query;

    const where = {};
    if (status) where.payout_status = status;
    if (source) where.source = source;
    if (agentId) where.agent_id = agentId;
    if (startDate && endDate) {
      where.created_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const { count, rows } = await AgentEarning.findAndCountAll({
      where,
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email', 'guide_code', 'phone']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      earnings: rows,
      pagination: {
        total: count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Approve single earning
const approveEarning = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const adminId = req.admin?.id;

    const earning = await AgentEarning.findByPk(id, {
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email', 'guide_code']
        }
      ]
    });

    if (!earning) {
      return res.status(404).json({ error: 'Earning not found' });
    }

    if (earning.payout_status !== 'PENDING') {
      return res.status(400).json({ error: `Cannot approve earning with status ${earning.payout_status}` });
    }

    await earning.update({
      payout_status: 'APPROVED',
      approved_by: adminId,
      approved_at: new Date(),
      notes: notes || null,
      updated_at: new Date()
    });

    // Send response immediately
    res.json({
      success: true,
      message: 'Earning approved successfully',
      earning
    });

    // Send email notification asynchronously (don't wait)
    setImmediate(() => {
      transporter.sendMail({
        from: '"Borrowly Payouts" <no-reply@borrowly.in>',
        to: earning.agent.email,
        subject: 'Commission Approved - Borrowly',
        html: `
          <h2>Commission Approved!</h2>
          <p>Dear ${earning.agent.full_name},</p>
          <p>Your commission of <strong>₹${earning.commission_amount}</strong> has been approved and will be processed in the next payout cycle.</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li>Source: ${earning.source}</li>
            <li>Amount: ₹${earning.commission_amount}</li>
            <li>Approved on: ${new Date().toLocaleDateString()}</li>
          </ul>
          <p>Thank you for being a valued partner!</p>
          <p>Best regards,<br>Borrowly Team</p>
        `
      }).catch(err => console.error('Email notification failed:', err));
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Reject earning
const rejectEarning = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.admin?.id;

    if (!reason) {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }

    const earning = await AgentEarning.findByPk(id, {
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email']
        }
      ]
    });

    if (!earning) {
      return res.status(404).json({ error: 'Earning not found' });
    }

    if (earning.payout_status !== 'PENDING') {
      return res.status(400).json({ error: `Cannot reject earning with status ${earning.payout_status}` });
    }

    await earning.update({
      payout_status: 'REJECTED',
      approved_by: adminId,
      approved_at: new Date(),
      notes: reason,
      updated_at: new Date()
    });

    // Send response immediately
    res.json({
      success: true,
      message: 'Earning rejected',
      earning
    });

    // Send email notification asynchronously
    setImmediate(() => {
      transporter.sendMail({
        from: '"Borrowly Payouts" <no-reply@borrowly.in>',
        to: earning.agent.email,
        subject: 'Commission Update - Borrowly',
        html: `
          <h2>Commission Status Update</h2>
          <p>Dear ${earning.agent.full_name},</p>
          <p>Your commission request of ₹${earning.commission_amount} has been reviewed.</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p>If you have questions, please contact support.</p>
          <p>Best regards,<br>Borrowly Team</p>
        `
      }).catch(err => console.error('Email notification failed:', err));
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Bulk payout - Mark approved earnings as PAID
const bulkPayout = async (req, res) => {
  try {
    const { earningIds, paymentReference, notes } = req.body;
    const adminId = req.admin?.id;

    if (!earningIds || !Array.isArray(earningIds) || earningIds.length === 0) {
      return res.status(400).json({ error: 'earningIds array is required' });
    }

    if (!paymentReference) {
      return res.status(400).json({ error: 'Payment reference is required' });
    }

    const earnings = await AgentEarning.findAll({
      where: {
        id: { [Op.in]: earningIds },
        payout_status: 'APPROVED'
      },
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email', 'guide_code']
        }
      ]
    });

    if (earnings.length === 0) {
      return res.status(400).json({ error: 'No approved earnings found with provided IDs' });
    }

    const totalAmount = earnings.reduce((sum, e) => sum + parseFloat(e.commission_amount), 0);

    // Group earnings by agent
    const agentEarnings = {};
    earnings.forEach(e => {
      if (!agentEarnings[e.agent_id]) {
        agentEarnings[e.agent_id] = { agent: e.agent, amount: 0, earnings: [] };
      }
      agentEarnings[e.agent_id].amount += parseFloat(e.commission_amount);
      agentEarnings[e.agent_id].earnings.push(e);
    });

    // Create payout records for each agent
    const payoutPromises = Object.keys(agentEarnings).map(async (agentId) => {
      const { agent, amount } = agentEarnings[agentId];
      
      // Get agent's bank details
      const bankDetail = await AgentBankDetail.findOne({ where: { agent_id: agentId } });
      
      // Create payout record
      return Payout.create({
        agent_id: agentId,
        bank_detail_id: bankDetail?.id || null,
        amount: amount,
        status: 'completed',
        utr_number: paymentReference,
        notes: notes || `Bulk payout for ${agentEarnings[agentId].earnings.length} earnings`,
        payout_date: new Date(),
        created_at: new Date(),
        updated_at: new Date()
      });
    });

    await Promise.all(payoutPromises);

    // Update all earnings to PAID
    await AgentEarning.update(
      {
        payout_status: 'PAID',
        payout_date: new Date(),
        payout_reference: paymentReference,
        notes: notes || null,
        updated_at: new Date()
      },
      {
        where: {
          id: { [Op.in]: earningIds },
          payout_status: 'APPROVED'
        }
      }
    );

    // Send response immediately
    res.json({
      success: true,
      message: `${earnings.length} earnings marked as PAID`,
      totalAmount,
      processedCount: earnings.length,
      paymentReference
    });

    // Send emails asynchronously
    setImmediate(() => {
      Object.values(agentEarnings).forEach(({ agent, amount }) => {
        transporter.sendMail({
          from: '"Borrowly Payouts" <no-reply@borrowly.in>',
          to: agent.email,
          subject: 'Payment Processed - Borrowly',
          html: `
            <h2>Payment Processed!</h2>
            <p>Dear ${agent.full_name},</p>
            <p>Your commission of <strong>₹${amount}</strong> has been successfully processed.</p>
            <p><strong>Payment Details:</strong></p>
            <ul>
              <li>Amount: ₹${amount}</li>
              <li>Reference: ${paymentReference}</li>
              <li>Date: ${new Date().toLocaleDateString()}</li>
            </ul>
            <p>Thank you for your continued partnership!</p>
            <p>Best regards,<br>Borrowly Team</p>
          `
        }).catch(err => console.error(`Email failed for ${agent.email}:`, err));
      });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get earnings statistics
const getEarningsStats = async (req, res) => {
  try {
    const [
      totalPending,
      totalApproved,
      totalPaid,
      totalRejected,
      pendingAmount,
      approvedAmount,
      paidAmount
    ] = await Promise.all([
      AgentEarning.count({ where: { payout_status: 'PENDING' } }),
      AgentEarning.count({ where: { payout_status: 'APPROVED' } }),
      AgentEarning.count({ where: { payout_status: 'PAID' } }),
      AgentEarning.count({ where: { payout_status: 'REJECTED' } }),
      AgentEarning.sum('commission_amount', { where: { payout_status: 'PENDING' } }),
      AgentEarning.sum('commission_amount', { where: { payout_status: 'APPROVED' } }),
      AgentEarning.sum('commission_amount', { where: { payout_status: 'PAID' } })
    ]);

    res.json({
      stats: {
        pending: { count: totalPending, amount: pendingAmount || 0 },
        approved: { count: totalApproved, amount: approvedAmount || 0 },
        paid: { count: totalPaid, amount: paidAmount || 0 },
        rejected: { count: totalRejected }
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getPendingEarnings,
  getAllEarnings,
  approveEarning,
  rejectEarning,
  bulkPayout,
  getEarningsStats
};
