const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: require('path').join(__dirname, '.env') });
const bodyParser = require("body-parser");
const sequelize = require("./config/db");
const app = express();
const PORT = parseInt(process.env.PORT || '8080', 10);
const HOST = "0.0.0.0";

// Process error handling
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  console.error('Stack:', error.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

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
  res.status(200).send({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    pid: process.pid
  });
});

// Add error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Express Error:', error);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Routers
app.use("/api/loan-applications", require("./Routers/loanApplications"));
app.use("/api/contact-us", require("./Routers/contactUs"));
app.use("/api/newsletter", require("./Routers/newsletter"));

app.use("/api/admin", require('./Routers/adminRoutes'));
app.use("/api/admin/earnings", require('./Routers/adminEarningsRoutes'));
app.use("/api/dashboard", require('./Routers/dashboardRoutes'));
app.use("/api/training", require('./Routers/trainingRoutes'));
app.use("/api/seasons", require('./Routers/seasonRoutes'));
app.use("/api/subscription", require('./Routers/subscriptionRoutes'));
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
app.use("/api/referrals", require("./Routers/referralRoutes"));
app.use("/api/affiliate", require("./Routers/affiliateClickRoutes"));
app.use("/api/earnings", require("./Routers/earningsRoutes"));
app.use("/api/agent-bank", require("./Routers/agentBankRoutes"));
app.use("/api/loan-status", require("./Routers/loanStatusRoutes"));
app.use("/api/agent", require("./Routers/agentDashboardRoutes"));


const server = app.listen(PORT, HOST, () => {
  console.log(`✅ Server is listening on http://${HOST}:${PORT}`);
  console.log(`🚀 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📊 Process ID: ${process.pid}`);
});

// Keep the server alive
server.keepAliveTimeout = 120000; // 2 minutes
server.headersTimeout = 120000; // 2 minutes

// Prevent the process from exiting
process.stdin.resume();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🔄 SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🔄 SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");
    
    // Test database with a simple query
    await sequelize.query('SELECT 1+1 as result');
    console.log("✅ Database query test passed.");
    console.log("🚀 Server is ready to accept connections!");
    console.log("📱 Press Ctrl+C to stop the server");
    
  } catch (err) {
    console.error("❌ Unable to connect to the database:", err.message || err);
    console.error("❌ Database connection failed, server will continue but may not work properly");
  }
})();


