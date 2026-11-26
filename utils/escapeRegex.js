// Escape characters that have a special meaning in regular expressions so
// user search text is matched literally (prevents ReDoS / regex injection).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = escapeRegex;
