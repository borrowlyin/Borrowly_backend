const express = require("express");
const router = express.Router();

const { generateSignedUrls, generateSignedUrlsGet } = require("../Controller/FileController");

router.post("/sign-urls", generateSignedUrls);
router.get("/sign-urls", generateSignedUrlsGet);

module.exports = router;
