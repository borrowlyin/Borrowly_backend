const express = require("express");
const router = express.Router();
const DashController = require("../Controller/DashController");

router.get("/dashboard-data", DashController.getDashboardData);

module.exports = router;
