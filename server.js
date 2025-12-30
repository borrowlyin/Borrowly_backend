const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: require('path').join(__dirname, '.env') });
const bodyParser = require("body-parser");
const sequelize = require("./config/db");
const app = express();
const PORT = parseInt(process.env.PORT || '4528', 10);
const HOST = "0.0.0.0";


if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is missing");
  process.exit(1);
}


app.use(cors());

// Raw body parser for universal webhook route
app.use('/api/webhook/razorpay', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(bodyParser.json());

app.get("/healthz", (req, res) => {
  res.status(200).send({ status: "ok" });
});

// Routers
app.use("/api/loan-applications", require("./Routers/loanApplications"));
app.use("/api/contact-us", require("./Routers/contactUs"));
app.use("/api/newsletter", require("./Routers/newsletter"));

app.use("/api/admin", require('./Routers/adminRoutes'));
app.use("/api/dashboard", require('./Routers/dashboardRoutes'));
app.use("/api/training", require('./Routers/trainingRoutes'));
app.use("/api/agents", require("./Routers/AgentRoutes"));

app.use('/api/personalloan',require('./Routers/PersonalLoanRouters'))
app.use("/api/businessloan", require("./Routers/businessLoanRoutes"));
app.use("/api/homeloan", require("./Routers/HomeLoanRoutes"));
app.use("/api/insuranceloan", require("./Routers/InsuranceLoanRoutes"));
app.use("/api/educationloan", require("./Routers/educationLoanRoutes"));
app.use("/api/goldloan", require("./Routers/goldLoanRoutes"));

app.use("/api/vehicleloan", require("./Routers/vehicleloanRoutes"));
app.use("/api/files", require("./Routers/FileRoutes"));

app.use('/api/application_auth',require('./Routers/ApplicationRouter'))

app.use("/api/loans", require("./Routers/allLoansRoutes"));
app.use("/api/careers", require("./Routers/careerRoutes"));
app.use("/api", require("./Routers/DashRoutes"));
app.use("/api", require("./Routers/BankRoutes"));
app.use("/api", require("./Routers/LoanAssignmentRoutes"));

app.use("/api", require("./Routers/paymentRoutes"));

app.use("/api/Borrower",require('./Routers/BorrowerCustomerRouters'))

app.use("/api/loan-pricing", require("./Routers/loanPricingRoutes"));
app.use("/api/webhook", require("./Routers/WebhookRoutes"));


const server = app.listen(PORT, HOST, () => {
  console.log(`✅ Server is listening on http://${HOST}:${PORT}`);
});

(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");
  } catch (err) {
    console.error("❌ Unable to connect to the database:", err.message || err);
  }
})();


