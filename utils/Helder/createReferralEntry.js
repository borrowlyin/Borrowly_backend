const Referral = require("../../Model/Referral");
const AgentRegistration = require("../../Model/Agent");

/**
 * Creates a referral entry for any loan type
 * @param {Object} loanData - The loan data containing referral code and borrower info
 * @param {string} loanId - The created loan ID
 * @param {string} loanType - The loan type (PERSONAL, HOME, BUSINESS, EDUCATION, VEHICLE, GOLD, INSURANCE)
 */
const createReferralEntry = async (loanData, loanId, loanType) => {
  console.log('🔥🔥🔥 REFERRAL FUNCTION CALLED 🔥🔥🔥');
  try {
    console.log('=== REFERRAL TRACKING START ===');
    console.log('Loan Type:', loanType);
    console.log('Loan ID:', loanId);
    console.log('Loan Data Keys:', Object.keys(loanData));
    
    const referralCode = loanData.referralcode || loanData.referralCode;
    console.log('Referral Code Found:', referralCode);
    
    if (!referralCode || !referralCode.trim()) {
      console.log('No referral code provided - skipping');
      return null;
    }

    console.log('Looking for agent with guide_code:', referralCode.trim());
    const agent = await AgentRegistration.findOne({
      where: { guide_code: referralCode.trim(), approval: true }
    });

    if (!agent) {
      console.log(`❌ No approved agent found for referral code: ${referralCode}`);
      return null;
    }
    
    console.log('✅ Agent found:', { id: agent.id, name: agent.full_name, guide_code: agent.guide_code });

    // Extract loan amount from various possible fields
    const loanAmountStr = 
      loanData.desiredloanamount || 
      loanData.desiredLoanAmount ||
      loanData.businessdesiredloanamount ||
      loanData.BusinessDesiredLoanAmount ||
      loanData.loanamount ||
      loanData.loanAmount;

    let loanAmount = null;
    if (loanAmountStr) {
      const match = loanAmountStr.match(/([0-9.]+)/);
      if (match) {
        let amount = parseFloat(match[1]);
        const lowerStr = loanAmountStr.toLowerCase();
        if (lowerStr.includes('lakh') || lowerStr.includes('lac')) {
          amount = amount * 100000;
        } else if (lowerStr.includes('crore')) {
          amount = amount * 10000000;
        }
        loanAmount = amount;
      }
    }

    const referralEntry = await Referral.create({
      agent_id: agent.id,
      guide_code: referralCode.trim(),
      borrower_email: loanData.email || loanData.mobile,
      borrower_name: loanData.fullname || loanData.fullName,
      borrower_phone: loanData.mobile,
      loan_type: loanType.toUpperCase(),
      loan_id: loanId,
      loan_amount: loanAmount,
      loan_status: "pending",
      created_at: new Date(),
      updated_at: new Date()
    });

    console.log(`✅ Referral created successfully for ${loanType} loan`);
    console.log('Referral ID:', referralEntry.id);
    console.log('=== REFERRAL TRACKING END ===');
    return referralEntry;

  } catch (error) {
    console.error(`❌ Error creating referral for ${loanType} loan:`, error.message);
    console.error('Stack:', error.stack);
    return null;
  }
};

module.exports = { createReferralEntry };
