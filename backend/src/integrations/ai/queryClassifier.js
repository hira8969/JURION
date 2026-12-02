const LEGAL_CUES = /\b(law|legal|court|judg(?:e)?ment|case|citation|precedent|statute|statutory|act|article\s+\d+|section\s+\d+|constitution|petition|appeal|bail|contract|negligence|liability|rights?|criminal|civil|plaintiff|defendant|advocate|ratio decidendi|jurisdiction|writ|ipc|crpc|bns|bnss|cpc|evidence act|supreme court|high court)\b/i;
const COMMON_NONLEGAL_CUES = /\b(make|cook|recipe|tea|coffee|weather|football|movie|song|translate|capital of|math|homework|joke)\b/i;

function classifyLegalQuery(query, { documentText = "", secondCaseText = "", conversationText = "" } = {}) {
  const queryText = String(query || "").trim();
  const text = `${queryText} ${String(documentText || "").trim()} ${String(secondCaseText || "").trim()} ${String(conversationText || "").trim()}`.trim();
  if (COMMON_NONLEGAL_CUES.test(queryText)) return "non_legal_query";
  if (LEGAL_CUES.test(text)) return "legal_query";
  if (queryText.split(/\s+/).filter(Boolean).length < 3) return "ambiguous_query";
  return "ambiguous_query";
}

module.exports = { classifyLegalQuery };
