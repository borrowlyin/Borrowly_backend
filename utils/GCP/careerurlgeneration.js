const { Storage } = require("@google-cloud/storage");
const crypto = require("crypto");

// Your GCP service account key path
const storage = new Storage({ keyFilename:  process.env.GCPKEY });       
const BUCKET = "vault.borrowly.in";
// ./Gkey.json
/**
 * Generate a signed upload URL for career applications (PDF or DOCX).
 * 
 * @param {string} generatedUserId - unique identifier for applicant
 * @param {string} extension - file extension (pdf or docx)
 * @returns {Promise<{ uploadUrl: string, publicUrl: string, filename: string, expectedContentType: string }>}
 */
exports.careersignedurl = async (generatedUserId, extension = "pdf") => {
  try {
    if (!generatedUserId) {
      throw new Error("generatedUserId is required");
    }

    // Map extension to expected MIME type
    const contentTypeMap = {
      pdf: "application/pdf",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
    const expectedContentType = contentTypeMap[extension.toLowerCase()] || "application/octet-stream";

    const filename = `Job_applications/${generatedUserId}/${crypto.randomUUID()}.${extension}`;
    const file = storage.bucket(BUCKET).file(filename);

    const [uploadUrl] = await file.getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 15 * 60 * 1000,
      contentType: expectedContentType, 
    });

    const publicUrl = `https://vault.borrowly.in/${filename}`;

    return { uploadUrl, publicUrl, filename, expectedContentType };
  } catch (error) {
    console.error("Error generating career signed upload URL:", error);
    throw new Error("Failed to generate career signed upload URL");
  }
};
