function stripHtml(value) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function mapSearchResponse(raw, page = 0) {
  const docs = Array.isArray(raw?.docs) ? raw.docs : [];
  return {
    found: raw?.found || docs.length,
    page: Number(page),
    attribution: "Source: Indian Kanoon (https://indiankanoon.org)",
    docs: docs.map((doc) => ({
      tid: String(doc.tid || ""),
      title: stripHtml(doc.title) || "Untitled Legal Document",
      court: stripHtml(doc.docsource),
      headline: stripHtml(doc.headline),
      publishDate: doc.publishdate || "",
      citation: stripHtml(doc.citation),
      sourceUrl: doc.tid ? `https://indiankanoon.org/doc/${encodeURIComponent(String(doc.tid))}/` : "",
    })),
  };
}

function mapDocumentResponse(raw, docId) {
  return {
    tid: String(docId),
    title: stripHtml(raw?.title) || "Untitled Legal Document",
    court: stripHtml(raw?.docsource),
    publishDate: raw?.publishdate || "",
    citation: stripHtml(raw?.citation),
    docHtml: raw?.doc || "",
    plainText: stripHtml(raw?.doc),
    citeList: Array.isArray(raw?.citeList) ? raw.citeList : [],
    citedbyList: Array.isArray(raw?.citedbyList) ? raw.citedbyList : [],
    sourceUrl: `https://indiankanoon.org/doc/${encodeURIComponent(String(docId))}/`,
    attribution: "Source: Indian Kanoon (https://indiankanoon.org)",
  };
}

module.exports = { stripHtml, mapSearchResponse, mapDocumentResponse };

