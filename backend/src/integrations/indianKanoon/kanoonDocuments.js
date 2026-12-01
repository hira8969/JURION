const { requestKanoon } = require("./kanoonClient");
const { mapDocumentResponse } = require("./kanoonMapper");

async function getDocument(docId, context = {}) {
  const raw = await requestKanoon({
    operation: "document",
    endpoint: `/doc/${encodeURIComponent(docId)}/`,
    ...context,
  });
  return mapDocumentResponse(raw, docId);
}

async function getOriginalDocument(docId, context = {}) {
  return requestKanoon({
    operation: "original",
    endpoint: `/origdoc/${encodeURIComponent(docId)}/`,
    ...context,
  });
}

async function getDocumentFragments(docId, query, context = {}) {
  const url = new URL(`https://api.indiankanoon.org/docfragment/${encodeURIComponent(docId)}/`);
  url.searchParams.set("formInput", query);
  return requestKanoon({
    operation: "fragments",
    endpoint: `${url.pathname}${url.search}`,
    ...context,
  });
}

async function getDocumentMetadata(docId, context = {}) {
  return requestKanoon({
    operation: "metadata",
    endpoint: `/docmeta/${encodeURIComponent(docId)}/`,
    ...context,
  });
}

module.exports = {
  getDocument,
  getOriginalDocument,
  getDocumentFragments,
  getDocumentMetadata,
};

