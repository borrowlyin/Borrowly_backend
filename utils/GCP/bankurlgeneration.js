// utils/GCP/bankurlgeneration.js
const { Storage } = require("@google-cloud/storage");
const crypto = require("crypto");

// Initialize GCS client
const storage = new Storage({ keyFilename: process.env.GCPKEY });

const BUCKET = "vault.borrowly.in";

/**
 * Generate signed upload URL for Bank-related image uploads
 */
exports.bankSignedUploadUrl = async (userId, type = "profilephoto", extension = "jpg") => {
  try {
    if (!userId) throw new Error("userId is required");

    const folder = type === "idproof" ? "id_proofs" : "profile_photos";
    const filename = `Bank_detials/${folder}/${userId}/${crypto.randomUUID()}.${extension}`;
    const file = storage.bucket(BUCKET).file(filename);

    // Generate signed upload URL (for PUT upload)
    const [uploadUrl] = await file.getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: "application/octet-stream" // MUST match frontend
    });

    const publicUrl = `https://vault.borrowly.in/${filename}`;

    return { uploadUrl, publicUrl, filename };
  } catch (error) {
    console.error("❌ Error generating bank signed upload URL:", error);
    throw new Error("Failed to generate signed upload URL");
  }
};
