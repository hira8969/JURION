const aiConfig = require("../../config/aiConfig");

function chunkText(text, chunkSize = aiConfig.chunkSizeChars, overlap = aiConfig.chunkOverlapChars) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const chunks = [];
  let start = 0;
  let index = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + chunkSize);
    chunks.push({
      chunkIndex: index,
      text: clean.slice(start, end),
    });
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
    index += 1;
  }
  return chunks;
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function computeKeywordVectorScore(queryTokens, chunkTextValue) {
  if (!queryTokens.length) return 0;
  const chunkTokens = tokenize(chunkTextValue);
  if (!chunkTokens.length) return 0;

  const freq = new Map();
  for (const token of chunkTokens) {
    freq.set(token, (freq.get(token) || 0) + 1);
  }

  let matches = 0;
  for (const qt of queryTokens) {
    if (freq.has(qt)) {
      matches += 1 + Math.log(freq.get(qt));
    }
  }
  return matches / Math.sqrt(chunkTokens.length);
}

function retrieveRelevantChunks(query, documents = [], topK = aiConfig.topKChunks) {
  const queryTokens = tokenize(query);
  const scored = [];

  for (const doc of documents) {
    const chunks = chunkText(doc.text || doc.plainText || doc.headline || "");
    for (const chunk of chunks) {
      const score = computeKeywordVectorScore(queryTokens, chunk.text);
      scored.push({
        documentId: doc.documentId || doc.tid || "",
        title: doc.title || "Uploaded Document",
        sourceUrl: doc.sourceUrl || "",
        chunkIndex: chunk.chunkIndex,
        excerpt: chunk.text,
        score,
        verified: Boolean(doc.verified),
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

module.exports = { chunkText, retrieveRelevantChunks };

