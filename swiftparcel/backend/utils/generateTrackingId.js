/**
 * Generate a unique SwiftParcel tracking ID (e.g. SP17336400000001234).
 */
const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

module.exports = generateTrackingId;
