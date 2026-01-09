const PersonalLoan = require("../Model/PersonalLoan");
const VehicleLoan = require("../Model/VehicleLoan");
const BusinessLoan = require("../Model/BusinessLoan");
const HomeLoan = require("../Model/HomeLoan");
const EducationLoan = require("../Model/EducationLoan");
const GoldLoan = require("../Model/GoldLoan");
const InsuranceLoan = require("../Model/InsuranceLoan");
const { updateLoanStatus } = require("./referralController");

const getLoanModel = (table) => {
  const models = {
    'personal_loans': PersonalLoan,
    'vehicle_loans': VehicleLoan,
    'business_loans': BusinessLoan,
    'home_loans': HomeLoan,
    'education_loans': EducationLoan,
    'gold_loans': GoldLoan,
    'insurance_loans': InsuranceLoan
  };
  return models[table];
};

const getLoanType = (table) => {
  const types = {
    'personal_loans': 'PERSONAL',
    'vehicle_loans': 'VEHICLE',
    'business_loans': 'BUSINESS',
    'home_loans': 'HOME',
    'education_loans': 'EDUCATION',
    'gold_loans': 'GOLD',
    'insurance_loans': 'INSURANCE'
  };
  return types[table];
};

// Approve loan application
exports.approveLoan = async (req, res) => {
  try {
    const { id, table } = req.params;
    const { notes, bankName, bankBranch, bankContact } = req.body;

    const LoanModel = getLoanModel(table);
    if (!LoanModel) {
      return res.status(400).json({ error: "Invalid loan type" });
    }

    const loan = await LoanModel.findByPk(id);
    if (!loan) {
      return res.status(404).json({ error: "Loan not found" });
    }

    const updateData = {
      status: "approved",
      approved_at: new Date(),
      admin_notes: notes,
      updated_at: new Date()
    };

    // Add bank details if provided
    if (bankName) updateData.assignedbank = bankName;
    if (bankBranch) updateData.bank_branch = bankBranch;
    if (bankContact) updateData.bank_contact = bankContact;

    await loan.update(updateData);

    res.json({ success: true, message: "Loan approved successfully", loan });
  } catch (error) {
    console.error('Approve loan error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Reject loan application
exports.rejectLoan = async (req, res) => {
  try {
    const { id, table } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: "Rejection reason is required" });
    }

    const LoanModel = getLoanModel(table);
    if (!LoanModel) {
      return res.status(400).json({ error: "Invalid loan type" });
    }

    const loan = await LoanModel.findByPk(id);
    if (!loan) {
      return res.status(404).json({ error: "Loan not found" });
    }

    await loan.update({
      status: "rejected",
      reason,
      admin_notes: reason,
      updated_at: new Date()
    });

    res.json({ success: true, message: "Loan rejected", loan });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Mark loan as disbursed (triggers commission)
exports.disburseLoan = async (req, res) => {
  try {
    const { id, table } = req.params;
    const { disbursed_amount, notes } = req.body;

    if (!disbursed_amount) {
      return res.status(400).json({ error: "Disbursed amount is required" });
    }

    const LoanModel = getLoanModel(table);
    if (!LoanModel) {
      return res.status(400).json({ error: "Invalid loan type" });
    }

    const loan = await LoanModel.findByPk(id);
    if (!loan) {
      return res.status(404).json({ error: "Loan not found" });
    }

    if (loan.status !== "approved") {
      return res.status(400).json({ error: "Loan must be approved before disbursement" });
    }

    await loan.update({
      status: "disbursed",
      disbursed_at: new Date(),
      disbursed_amount,
      admin_notes: notes,
      updated_at: new Date()
    });

    // Trigger commission if referral exists
    if (loan.referralcode && loan.ord_id) {
      try {
        await updateLoanStatus({
          body: {
            loan_id: loan.ord_id,
            status: "disbursed",
            loan_amount: disbursed_amount
          }
        }, {
          json: () => {},
          status: () => ({ json: () => {} })
        });
      } catch (commissionError) {
        console.error("Commission trigger failed:", commissionError);
      }
    }

    res.json({ 
      success: true, 
      message: "Loan disbursed successfully", 
      loan,
      commissionTriggered: !!loan.referralcode
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
