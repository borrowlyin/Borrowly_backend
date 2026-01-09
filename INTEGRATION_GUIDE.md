# Integration Guide: Adding Referral Tracking to Loan Controllers

## 🎯 Goal
Automatically track referrals when borrowers submit loan applications with a guide code.

---

## 📝 Method 1: Using Middleware (Recommended)

### Step 1: Import Middleware in Route File

**File:** `Routers/PersonalLoanRouters.js`

```javascript
const { trackReferral } = require("../utils/Helder/referralMiddleware");

// Add middleware to loan creation route
router.post("/create", trackReferral("PERSONAL"), personalLoanController.createPersonalLoan);
```

### Step 2: Apply to All Loan Types

```javascript
// PersonalLoanRouters.js
router.post("/create", trackReferral("PERSONAL"), controller.createPersonalLoan);

// HomeLoanRoutes.js
router.post("/create", trackReferral("HOME"), controller.createHomeLoan);

// EducationLoanRoutes.js
router.post("/create", trackReferral("EDUCATION"), controller.createEducationLoan);

// BusinessLoanRoutes.js
router.post("/create", trackReferral("BUSINESS"), controller.createBusinessLoan);

// VehicleLoanRoutes.js
router.post("/create", trackReferral("VEHICLE"), controller.createVehicleLoan);

// GoldLoanRoutes.js
router.post("/create", trackReferral("GOLD"), controller.createGoldLoan);

// InsuranceLoanRoutes.js
router.post("/create", trackReferral("INSURANCE"), controller.createInsuranceLoan);
```

**Benefits:**
- ✅ Non-invasive (doesn't modify existing controller logic)
- ✅ Automatic tracking
- ✅ Fails silently (won't break loan creation if referral fails)
- ✅ Easy to add/remove

---

## 📝 Method 2: Direct Integration in Controller

If you prefer to add referral tracking directly in the controller:

### Example: PersonalLoanController.js

```javascript
const Referral = require("../Model/Referral");
const AgentRegistration = require("../Model/Agent");

exports.createPersonalLoan = async (req, res) => {
  try {
    const data = req.body;
    
    // ... existing validation and loan creation logic ...
    
    const loan = await PersonalLoan.create(data);
    
    // 🆕 Add referral tracking
    if (data.referralcode && data.referralcode.trim()) {
      try {
        const agent = await AgentRegistration.findOne({
          where: { guide_code: data.referralcode.trim(), approval: true }
        });
        
        if (agent) {
          await Referral.create({
            agent_id: agent.id,
            guide_code: data.referralcode.trim(),
            borrower_email: data.email,
            borrower_name: data.fullname,
            borrower_phone: data.mobile,
            loan_type: "PERSONAL",
            loan_id: loan.id,
            loan_amount: data.desiredloanamount,
            loan_status: "pending",
            created_at: new Date(),
            updated_at: new Date(),
          });
        }
      } catch (referralError) {
        console.error("Referral tracking error:", referralError);
        // Don't fail the loan creation if referral fails
      }
    }
    
    res.status(201).json({
      message: "Personal loan application created successfully",
      loan,
    });
  } catch (error) {
    console.error("Error creating personal loan:", error);
    res.status(500).json({ error: "Server error" });
  }
};
```

---

## 🔄 Updating Loan Status with Commission Trigger

### Admin Controller Integration

**File:** `Controller/adminController.js` or `Controller/loanApplicationController.js`

```javascript
const { updateLoanStatus } = require("./referralController");

exports.updateLoanApplicationStatus = async (req, res) => {
  try {
    const { loan_id, status, loan_type } = req.body;
    
    // Update loan in respective table (PersonalLoan, HomeLoan, etc.)
    await PersonalLoan.update(
      { status },
      { where: { id: loan_id } }
    );
    
    // 🆕 Update referral and trigger commission
    if (status === "disbursed") {
      const loan = await PersonalLoan.findByPk(loan_id);
      
      await updateLoanStatus({
        body: {
          loan_id: loan.id,
          status: "disbursed",
          loan_amount: loan.desiredloanamount
        }
      }, res);
    }
    
    res.status(200).json({ message: "Loan status updated successfully" });
  } catch (error) {
    console.error("Error updating loan status:", error);
    res.status(500).json({ error: "Server error" });
  }
};
```

---

## 🧪 Testing the Integration

### 1. Test Loan Creation with Guide Code

```bash
curl -X POST http://localhost:8080/api/personalloan/create \
  -H "Content-Type: application/json" \
  -d '{
    "fullname": "Test Borrower",
    "email": "borrower@test.com",
    "mobile": "9876543210",
    "referralcode": "ABC123",
    "desiredloanamount": "500000",
    "currentcompany": "Test Corp",
    "employmenttype": "Salaried",
    "residencecity": "Mumbai",
    "grossannualincome": "1000000"
  }'
```

### 2. Verify Referral Created

```bash
curl http://localhost:8080/api/referrals/agent/ABC123/referrals
```

### 3. Update Loan Status to Disbursed

```bash
curl -X PUT http://localhost:8080/api/referrals/update-status \
  -H "Content-Type: application/json" \
  -d '{
    "loan_id": "loan-uuid-here",
    "status": "disbursed",
    "loan_amount": 500000
  }'
```

### 4. Check Commission Created

```bash
curl http://localhost:8080/api/referrals/agent/ABC123/earnings
```

---

## 📊 Frontend Integration

### Borrower Loan Application Form

```javascript
// Add guide code input field
<input 
  type="text" 
  name="referralcode" 
  placeholder="Enter Agent Referral Code (Optional)"
  onChange={(e) => setReferralCode(e.target.value)}
/>

// Validate guide code before submission
const validateGuideCode = async (code) => {
  const response = await fetch(
    `${API_URL}/api/referrals/validate-guide-code?guide_code=${code}`
  );
  const data = await response.json();
  
  if (data.valid) {
    alert(`Referred by: ${data.agent.name}`);
  } else {
    alert("Invalid referral code");
  }
};
```

### Agent Dashboard

```javascript
// Fetch referrals
const fetchReferrals = async (guideCode) => {
  const response = await fetch(
    `${API_URL}/api/referrals/agent/${guideCode}/referrals`
  );
  const data = await response.json();
  return data.referrals;
};

// Fetch earnings
const fetchEarnings = async (guideCode) => {
  const response = await fetch(
    `${API_URL}/api/referrals/agent/${guideCode}/earnings`
  );
  const data = await response.json();
  return data;
};

// Display in dashboard
<div>
  <h3>Total Referrals: {referrals.length}</h3>
  <h3>Total Earned: ₹{earnings.summary.totalEarned}</h3>
  <h3>Locked: ₹{earnings.summary.totalLocked}</h3>
  <h3>Paid: ₹{earnings.summary.totalPaid}</h3>
</div>
```

---

## ✅ Checklist

- [ ] Run migration: `node migrate-referral-system.js`
- [ ] Add middleware to all loan routes
- [ ] Update admin loan status controller
- [ ] Add guide code field to borrower forms
- [ ] Create agent earnings dashboard
- [ ] Test end-to-end flow
- [ ] Configure commission rates in `config/commission.js`

---

## 🔒 Security Considerations

1. **Validate Guide Code:** Always check if agent is approved
2. **Prevent Duplicate Referrals:** Use unique constraint on loan_id
3. **Admin-Only Status Updates:** Protect status update endpoints with JWT middleware
4. **Transaction Safety:** Use DB transactions for commission calculations
5. **Audit Logging:** Log all status changes and payouts

---

## 📈 Performance Tips

1. **Index Fields:** Ensure indexes on `guide_code`, `loan_id`, `agent_id`
2. **Batch Processing:** Process commission calculations in background jobs for high volume
3. **Caching:** Cache commission rates to avoid repeated config reads
4. **Pagination:** Add pagination to referral/earnings lists

---

## 🐛 Troubleshooting

### Referral Not Created
- Check if guide code is valid and agent is approved
- Verify loan_id is unique
- Check server logs for errors

### Commission Not Calculated
- Ensure loan status is exactly "disbursed"
- Verify loan amount >= minimum threshold (₹50,000)
- Check if commission_calculated flag is false

### Duplicate Commission
- Check referral_id uniqueness in agent_earnings table
- Verify transaction rollback on errors
