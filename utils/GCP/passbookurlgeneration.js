const { Storage } = require("@google-cloud/storage");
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
  }
  return storage;
}

// Generate signed upload URL for passbook
exports.passbookSignedUploadUrl = async (agentId, extension = "bin") => {
  try {
    if (!agentId) throw new Error("agentId is required");

    const storage = getStorage();
    const filename = `Agent_Doc_Files/agent-bank/${agentId}/${crypto.randomUUID()}/passbook.${extension}`;
    const options = {
      version: "v4",
      action: "write",
      expires: Date.now() + 15 * 60 * 1000,
    };

    const [uploadUrl] = await storage.bucket(BUCKET).file(filename).getSignedUrl(options);
    const publicUrl = `https://vault.borrowly.in/${filename}`;

    return { uploadUrl, publicUrl, filename };
  } catch (error) {
    console.error("Error generating passbook upload URL:", error);
    throw new Error("Failed to generate passbook upload URL");
  }
};

// Generate signed download URL for passbook viewing
exports.passbookSignedDownloadUrl = async (filePath) => {
  try {
    if (!filePath) throw new Error("filePath is required");

    const storage = getStorage();
    const cleanPath = filePath.replace(/^https?:\/\/vault\.borrowly\.in\//, '');
    
    const options = {
      version: "v4",
      action: "read",
      expires: Date.now() + 15 * 60 * 1000,
    };

    const [downloadUrl] = await storage.bucket(BUCKET).file(cleanPath).getSignedUrl(options);
    return downloadUrl;
  } catch (error) {
    console.error("Error generating passbook download URL:", error);
    throw new Error("Failed to generate passbook download URL");
  }
};
