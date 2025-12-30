const { Storage } = require("@google-cloud/storage");
const { URL } = require("url");

const storage = new Storage({ keyFilename: process.env.GCPKEY });
const DEFAULT_BUCKET = "vault.borrowly.in";

async function getBankFileSignedUrl(fileUrl, expiryMinutes = 15) {
  try {
    const parsedUrl = new URL(fileUrl);
    let bucketName = DEFAULT_BUCKET;
    let objectPath = "";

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
      objectPath = fileUrl.replace(/^\/+/, "");
    }

    const [signedUrl] = await storage
      .bucket(bucketName)
      .file(objectPath)
      .getSignedUrl({
        version: "v4",
        action: "read",
        expires: Date.now() + expiryMinutes * 60 * 1000,
        responseDisposition: "inline",
        responseType: "image/jpeg"
      });

    return signedUrl;
  } catch (error) {
    console.error("Error generating bank file signed URL:", error);
    throw new Error("Failed to generate bank file signed URL");
  }
}

module.exports = { getBankFileSignedUrl };