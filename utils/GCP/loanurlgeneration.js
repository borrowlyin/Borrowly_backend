const {Storage} = require("@google-cloud/storage");
const crypto = require("crypto");

const BUCKET = "vault.borrowly.in";
let storage = null;

function getStorage() {
  if (!storage) {
    const keyPath = process.env.GCPKEY;
    if (!keyPath) {
      throw new Error('GCPKEY environment variable is not set');
    }
    storage = new Storage({ keyFilename: keyPath });
    console.log('GCP Storage initialized with key:', keyPath);
  }
  return storage;
}

// In loanurlgeneration.js, update the loansignedupurl function:

exports.loansignedupurl = async (generatedUserId, extension = "pdf") => {
  try {
    if (!generatedUserId) {
      throw new Error("generatedUserId is required");
    }

    const storage = getStorage();
    const filename = `Customer_loan_application/${generatedUserId}/${crypto.randomUUID()}.${extension}`;
    const options = {
      version: "v4",
      action: "write",
      expires: Date.now() + 30 * 60 * 1000, // Increased to 30 minutes
    };
    
    const [uploadUrl] = await storage.bucket(BUCKET).file(filename).getSignedUrl(options);
    const publicUrl = `https://vault.borrowly.in/${filename}`;

    return { uploadUrl, publicUrl, filename };
  } catch (error) {
    console.error("Error generating upload URL:", error);
    throw new Error("Failed to generate upload URL");
  }
};


exports.loansigneddownloadurl = async (filePath) => {
  try {
    if (!filePath) throw new Error("filePath is required");

    const storage = getStorage();
    const options = {
      version: "v4",
      action: "read",
      expires: Date.now() + 15 * 60 * 1000,
    };

    const [url] = await storage.bucket(BUCKET).file(filePath).getSignedUrl(options);
    return url;
  } catch (error) {
    console.error("Error generating download URL:", error);
    throw new Error("Failed to generate download URL");
  }
};