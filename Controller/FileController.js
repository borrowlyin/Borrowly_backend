const { getSignedAccessUrl } = require("../utils/GCP/GiveAccess");

async function generateSignedUrls(req, res) {
  const { urls, expiryMinutes } = req.body;

  if (!Array.isArray(urls)) {
    return res.status(400).json({ error: "urls must be an array" });
  }

  try {
    const signedUrls = await Promise.all(
      urls.map((url) => getSignedAccessUrl(url, expiryMinutes || 15))
    );
    res.json({ signedUrls });
  } catch (error) {
    console.error("Error generating signed URLs:", error);
    res.status(500).json({ error: "Failed to generate signed URLs" });
  }
}

async function generateSignedUrlsGet(req, res) {
  const { urls, expiryMinutes } = req.query;

  if (!urls) {
    return res.status(400).json({ error: "urls parameter is required" });
  }

  let urlArray;
  try {
    urlArray = Array.isArray(urls) ? urls : [urls];
  } catch (error) {
    return res.status(400).json({ error: "Invalid urls format" });
  }

  try {
    const signedUrls = await Promise.all(
      urlArray.map((url) => getSignedAccessUrl(url, parseInt(expiryMinutes) || 15))
    );
    res.json({ signedUrls });
  } catch (error) {
    console.error("Error generating signed URLs:", error);
    res.status(500).json({ error: "Failed to generate signed URLs" });
  }
}

module.exports = {
  generateSignedUrls,
  generateSignedUrlsGet,
};
