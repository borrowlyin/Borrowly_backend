const AgentRegistration = require("../../Model/Agent");
const Referral = require("../../Model/Referral");

// Middleware to auto-create referral if guide code is present
const trackReferral = (loanType) => {
  return async (req, res, next) => {
    try {
      // Handle different field name formats
      const referralCode = req.body.referralcode || req.body.referralCode;
      const email = req.body.email || req.body.mobile; // Use mobile as fallback for email
      const fullName = req.body.fullname || req.body.fullName;
      const mobile = req.body.mobile;
      const loanId = req.body.id;
      
      // Handle loan amount from different possible fields
      const loanAmountStr = req.body.desiredloanamount || 
                           req.body.desiredLoanAmount ||
                           req.body.businessdesiredloanamount ||
                           req.body.BusinessDesiredLoanAmount;
      
      // Convert loan amount string to numeric value (extract first number)
      let loanAmount = null;
      if (loanAmountStr) {
        // Extract numeric value from strings like "5-10 Lakh", "₹1-3 Lakh", etc.
        const match = loanAmountStr.match(/([0-9.]+)/);
        if (match) {
          let amount = parseFloat(match[1]);
          // Convert to actual amount (assuming Lakh = 100,000)
          if (loanAmountStr.toLowerCase().includes('lakh')) {
            amount = amount * 100000;
          } else if (loanAmountStr.toLowerCase().includes('crore')) {
            amount = amount * 10000000;
          }
          loanAmount = amount;
        }
      }

      console.log('Referral middleware - received data:', {
        referralCode,
        email,
        fullName,
        mobile,
        loanId,
        loanAmountStr,
        loanAmount,
        loanType
      });

      if (referralCode && referralCode.trim()) {
        const agent = await AgentRegistration.findOne({
          where: { guide_code: referralCode.trim(), approval: true },
        });

        console.log('Found agent for referral code:', agent ? agent.id : 'Not found');

        if (agent) {
          const existing = await Referral.findOne({ where: { loan_id: loanId } });

          if (!existing) {
            const referralData = {
              agent_id: agent.id,
              guide_code: referralCode.trim(),
              borrower_email: email || mobile, // Use mobile if no email
              borrower_name: fullName,
              borrower_phone: mobile,
              loan_type: loanType.toUpperCase(),
              loan_id: loanId,
              loan_amount: loanAmount,
              loan_status: "pending",
              created_at: new Date(),
              updated_at: new Date(),
            };
            
            console.log('Creating referral with data:', referralData);
            await Referral.create(referralData);
            console.log('Referral created successfully');
          } else {
            console.log('Referral already exists for loan_id:', loanId);
          }
        }
      } else {
        console.log('No referral code provided or empty');
      }

      next();
    } catch (error) {
      console.error("Referral tracking error:", error);
      next();
    }
  };
};

module.exports = { trackReferral };
