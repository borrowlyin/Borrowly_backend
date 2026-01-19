alreadconst AgentRegistration = require("../Model/Agent");
const PersonalLoan = require("../Model/PersonalLoan");
const HomeLoan = require("../Model/HomeLoan");
const BusinessLoan = require("../Model/BusinessLoan");
const VehicleLoan = require("../Model/VehicleLoan");
const EducationLoan = require("../Model/EducationLoan");
const { Op } = require('sequelize');

// Get all leads for an agent
const getAgentLeads = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
      attributes: ['id', 'guide_code']
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Fetch leads from all loan types where agent_code matches
    const [personalLoans, homeLoans, businessLoans, vehicleLoans, educationLoans] = await Promise.all([
      PersonalLoan.findAll({
        where: { agent_code: agent.guide_code },
        attributes: ['id', 'loan_id', 'full_name', 'email', 'loan_amount', 'loan_status', 'createdAt'],
        order: [['createdAt', 'DESC']]
      }),
      HomeLoan.findAll({
        where: { agent_code: agent.guide_code },
        attributes: ['id', 'loan_id', 'full_name', 'email', 'loan_amount', 'loan_status', 'createdAt'],
        order: [['createdAt', 'DESC']]
      }),
      BusinessLoan.findAll({
        where: { agent_code: agent.guide_code },
        attributes: ['id', 'loan_id', 'full_name', 'email', 'loan_amount', 'loan_status', 'createdAt'],
        order: [['createdAt', 'DESC']]
      }),
      VehicleLoan.findAll({
        where: { agent_code: agent.guide_code },
        attributes: ['id', 'loan_id', 'full_name', 'email', 'loan_amount', 'loan_status', 'createdAt'],
        order: [['createdAt', 'DESC']]
      }),
      EducationLoan.findAll({
        where: { agent_code: agent.guide_code },
        attributes: ['id', 'loan_id', 'full_name', 'email', 'loan_amount', 'loan_status', 'createdAt'],
        order: [['createdAt', 'DESC']]
      })
    ]);

    // Combine and format all leads
    const allLeads = [
      ...personalLoans.map(loan => ({ ...loan.toJSON(), loan_type: 'Personal' })),
      ...homeLoans.map(loan => ({ ...loan.toJSON(), loan_type: 'Home' })),
      ...businessLoans.map(loan => ({ ...loan.toJSON(), loan_type: 'Business' })),
      ...vehicleLoans.map(loan => ({ ...loan.toJSON(), loan_type: 'Vehicle' })),
      ...educationLoans.map(loan => ({ ...loan.toJSON(), loan_type: 'Education' }))
    ];

    // Sort by creation date (newest first)
    allLeads.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Format the response
    const formattedLeads = allLeads.map(lead => ({
      id: lead.id,
      loan_id: lead.loan_id,
      borrower_name: lead.full_name,
      borrower_email: lead.email,
      loan_type: lead.loan_type,
      loan_amount: lead.loan_amount,
      loan_status: lead.loan_status || 'pending',
      created_at: lead.createdAt
    }));

    res.json({
      success: true,
      leads: formattedLeads,
      total: formattedLeads.length
    });
  } catch (error) {
    console.error('Get agent leads error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get leads statistics for an agent
const getLeadsStats = async (req, res) => {
  try {
    const agent = await AgentRegistration.findOne({
      where: { email: req.agent.email },
      attributes: ['id', 'guide_code']
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    // Get counts from all loan types
    const [personalCount, homeCount, businessCount, vehicleCount, educationCount] = await Promise.all([
      PersonalLoan.count({ where: { agent_code: agent.guide_code } }),
      HomeLoan.count({ where: { agent_code: agent.guide_code } }),
      BusinessLoan.count({ where: { agent_code: agent.guide_code } }),
      VehicleLoan.count({ where: { agent_code: agent.guide_code } }),
      EducationLoan.count({ where: { agent_code: agent.guide_code } })
    ]);

    const totalLeads = personalCount + homeCount + businessCount + vehicleCount + educationCount;

    // Get status-wise counts (assuming all models have loan_status field)
    const statusCounts = await Promise.all([
      // Approved
      Promise.all([
        PersonalLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'approved' } }),
        HomeLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'approved' } }),
        BusinessLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'approved' } }),
        VehicleLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'approved' } }),
        EducationLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'approved' } })
      ]),
      // Pending
      Promise.all([
        PersonalLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'pending' } }),
        HomeLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'pending' } }),
        BusinessLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'pending' } }),
        VehicleLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'pending' } }),
        EducationLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'pending' } })
      ]),
      // Disbursed
      Promise.all([
        PersonalLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'disbursed' } }),
        HomeLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'disbursed' } }),
        BusinessLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'disbursed' } }),
        VehicleLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'disbursed' } }),
        EducationLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'disbursed' } })
      ]),
      // Rejected
      Promise.all([
        PersonalLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'rejected' } }),
        HomeLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'rejected' } }),
        BusinessLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'rejected' } }),
        VehicleLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'rejected' } }),
        EducationLoan.count({ where: { agent_code: agent.guide_code, loan_status: 'rejected' } })
      ])
    ]);

    const approvedCount = statusCounts[0].reduce((sum, count) => sum + count, 0);
    const pendingCount = statusCounts[1].reduce((sum, count) => sum + count, 0);
    const disbursedCount = statusCounts[2].reduce((sum, count) => sum + count, 0);
    const rejectedCount = statusCounts[3].reduce((sum, count) => sum + count, 0);

    res.json({
      success: true,
      stats: {
        total: totalLeads,
        approved: approvedCount,
        pending: pendingCount,
        disbursed: disbursedCount,
        rejected: rejectedCount,
        byType: {
          personal: personalCount,
          home: homeCount,
          business: businessCount,
          vehicle: vehicleCount,
          education: educationCount
        }
      }
    });
  } catch (error) {
    console.error('Get leads stats error:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getAgentLeads,
  getLeadsStats
};