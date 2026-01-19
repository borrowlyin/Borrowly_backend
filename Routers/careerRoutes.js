
const express = require("express");
const router = express.Router();
const careerController = require("../Controller/careerController");

router.get("/signed-url", careerController.getCareerSignedUrl);
router.post("/", careerController.createCareerApplication);
router.get("/", careerController.getAllCareerApplications);
router.put("/:id/status", careerController.updateCareerStatus);

module.exports = router;
