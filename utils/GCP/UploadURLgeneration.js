const {Storage} = require("@google-cloud/storage");
const crypto = require("crypto");

// /secrets/GCPKEY

const keyPath = process.env.GCPKEY;
// const keyPath = './Gkey.json';
const fs = require('fs');

const storage = new Storage({ keyFilename: keyPath });
const BUCKET = "vault.borrowly.in";

exports.generateSignedUploadUrl = async function generateSignedUploadUrl(pendingUserId, fileExt = "bin") {
  const objectName = `Agent_Doc_Files/${pendingUserId}/${crypto.randomUUID()}.${fileExt}`;
  const options = {
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000,
  };
  const [url] = await storage.bucket(BUCKET).file(objectName).getSignedUrl(options);

  const publicUrl = `https://vault.borrowly.in/${objectName}`;

  return { uploadUrl: url,publicUrl, objectName };
}
