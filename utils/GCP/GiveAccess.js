const { Storage } = require("@google-cloud/storage");
const { URL } = require("url");

const storage = new Storage({ keyFilename: process.env.GCPKEY });
const DEFAULT_BUCKET = "vault.borrowly.in";

async function getSignedAccessUrl(fileUrl, expiryMinutes = 15) {
  try {
    const parsedUrl = new URL(fileUrl);
    let bucketName = DEFAULT_BUCKET;
    let objectPath = "";

    console.log("Parsing URL:", fileUrl, "Hostname:", parsedUrl.hostname);

    if (parsedUrl.hostname === "storage.googleapis.com") {
      const parts = parsedUrl.pathname.replace(/^\/+/, "").split("/");
      bucketName = parts.shift();
      objectPath = parts.join("/");
    } else if (parsedUrl.hostname.endsWith("storage.googleapis.com")) {
      bucketName = parsedUrl.hostname.split(".")[0];
      objectPath = parsedUrl.pathname.replace(/^\/+/, "");
    } else if (parsedUrl.hostname === "vault.borrowly.in") {
      bucketName = "vault.borrowly.in";
      objectPath = parsedUrl.pathname.replace(/^\/+/, "");
    } else {
      // Fallback: assume it's just a path within the default bucket
      bucketName = DEFAULT_BUCKET;
      objectPath = fileUrl.replace(/^\/+/, "");
    }

    console.log("Using bucket:", bucketName, "Object path:", objectPath);

    const [signedUrl] = await storage
      .bucket(bucketName)
      .file(objectPath)
      .getSignedUrl({
        version: "v4",
        action: "read",
        expires: Date.now() + expiryMinutes * 60 * 1000,

      });

    return signedUrl;
  } catch (error) {
    console.error("Error generating signed URL:", error);
    console.warn("Returning original URL due to signing error");
    return fileUrl; // Return original URL as fallback
  }
}

module.exports = { getSignedAccessUrl };