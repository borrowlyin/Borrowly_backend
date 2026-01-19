function generateGuideCode(fullName = "", phone = "") {
  const lettersOnly = (fullName || "")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase();
  const nameSegment = (lettersOnly + "XXXX").slice(0, 4);
  const phoneDigits = (phone || "").replace(/\D/g, "");
  const phoneSegment = phoneDigits.length >= 4
    ? phoneDigits.slice(-4)
    : phoneDigits.padStart(4, "0");
  return `${nameSegment}${phoneSegment}`;
}

function detectIdType(govtId) {
  if (!govtId) return "UNKNOWN";
  const id = String(govtId).trim();
  if (id.length === 10) return "PAN";
  if (id.length === 12) return "AADHAAR";
  return "UNKNOWN";
}

module.exports = { generateGuideCode, detectIdType };
