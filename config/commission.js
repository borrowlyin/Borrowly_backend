// Commission configuration for different loan types
// Rates are in percentage (e.g., 2.5 means 2.5% of loan amount)

module.exports = {
  commissionRates: {
    PERSONAL: 2.5,
    HOME: 1.5,
    EDUCATION: 2.0,
    BUSINESS: 3.0,
    VEHICLE: 2.0,
    GOLD: 1.0,
    INSURANCE: 2.5,
  },

  // Minimum loan amount to qualify for commission (in INR)
  minimumLoanAmount: 50,

  // Commission payout threshold (agent must earn at least this much to request payout)
  payoutThreshold: 500,

  // Valid loan statuses
  loanStatuses: {
    PENDING: "pending",
    APPROVED: "approved",
    DISBURSED: "disbursed",
    REJECTED: "rejected",
  },

  // Commission triggers only on this status
  commissionTriggerStatus: "disbursed",

  // Referral Commission Configuration
  COMMISSION_CONFIG: {
    BASIC: {
      price: 399,
      commission: 40,
    },
    STANDARD: {
      price: 599,
      commission: 60,
    },
    PREMIUM: {
      price: 799,
      commission: 80,
    },
  },

  // Get commission amount for a plan
  getCommission: (plan) => {
    return module.exports.COMMISSION_CONFIG[plan]?.commission || 0;
  },

  // Get plan price
  getPlanPrice: (plan) => {
    return module.exports.COMMISSION_CONFIG[plan]?.price || 0;
  },
};
