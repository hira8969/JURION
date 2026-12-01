const ResearchHistory = require("../models/ResearchHistory");
const SavedJudgment = require("../models/SavedJudgment");
const AIConversation = require("../models/AIConversation");
const { searchCaseLaw } = require("../integrations/indianKanoon/kanoonSearch");
const {
  getDocument,
  getOriginalDocument,
  getDocumentFragments,
  getDocumentMetadata,
} = require("../integrations/indianKanoon/kanoonDocuments");
const { runLegalAI } = require("../integrations/ai/aiService");
const { getTariffForOperation } = require("./creditService");
const { reserveCredits, settleReservation, releaseReservation } = require("./walletService");
const { AppError } = require("../utils/apiResponse");

async function executeWithCredits({ user, operation, idempotencyKey, fn }) {
  const tariff = await getTariffForOperation(operation);
  const creditsNeeded = tariff.credits || 0;
  let reservation = null;

  if (creditsNeeded > 0) {
    reservation = await reserveCredits({
      user,
      operation,
      credits: creditsNeeded,
      idempotencyKey,
    });
  }

  try {
    const result = await fn(creditsNeeded);
    if (reservation) {
      await settleReservation(reservation.reservationId, creditsNeeded, user);
    }
    return { result, creditsCharged: creditsNeeded };
  } catch (err) {
    if (reservation) {
      await releaseReservation(reservation.reservationId, err.code || "execution_failed", user);
    }
    throw err;
  }
}

async function performLegalSearch({ user, query, page = 0, idempotencyKey }) {
  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation: "legal_search",
    idempotencyKey,
    fn: () =>
      searchCaseLaw({
        query,
        page,
        userId: user._id,
        institutionId: user.institutionId,
      }),
  });

  await ResearchHistory.create({
    userId: user._id,
    institutionId: user.institutionId || null,
    type: "legal_search",
    query,
    filters: { page },
    resultCount: result.docs?.length || 0,
    cachedData: {
      docs: result.docs || [],
      totalResults: result.totalResults || 0,
      sandbox: Boolean(result.sandbox),
    },
    creditsCharged,
    status: "completed",
  });

  return { ...result, creditsCharged };
}

async function fetchJudgment({ user, docId, idempotencyKey }) {
  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation: "judgment_view",
    idempotencyKey,
    fn: () =>
      getDocument(docId, {
        userId: user._id,
        institutionId: user.institutionId,
      }),
  });

  await ResearchHistory.create({
    userId: user._id,
    institutionId: user.institutionId || null,
    type: "judgment_view",
    query: result.title || `Document ${docId}`,
    documentId: String(docId),
    cachedData: {
      tid: result.tid,
      title: result.title,
      court: result.court || "",
      citation: result.citation || "",
      sourceUrl: result.sourceUrl || "",
      attribution: result.attribution || "",
      plainText: result.plainText || "",
    },
    creditsCharged,
    status: "completed",
  });

  return { ...result, creditsCharged };
}

async function fetchOriginalJudgment({ user, docId, idempotencyKey }) {
  return executeWithCredits({
    user,
    operation: "judgment_original",
    idempotencyKey,
    fn: () => getOriginalDocument(docId, { userId: user._id, institutionId: user.institutionId }),
  });
}

async function fetchJudgmentFragments({ user, docId, query, idempotencyKey }) {
  return executeWithCredits({
    user,
    operation: "judgment_fragments",
    idempotencyKey,
    fn: () => getDocumentFragments(docId, query, { userId: user._id, institutionId: user.institutionId }),
  });
}

async function fetchJudgmentMetadata({ user, docId, idempotencyKey }) {
  return executeWithCredits({
    user,
    operation: "judgment_metadata",
    idempotencyKey,
    fn: () => getDocumentMetadata(docId, { userId: user._id, institutionId: user.institutionId }),
  });
}

async function performAIResearch({
  user,
  mode,
  query,
  documentText = "",
  secondCaseText = "",
  documentTitle = "",
  conversationId = null,
  idempotencyKey,
}) {
  const operationMap = {
    ask: "ai_ask",
    judgment_analysis: "judgment_analysis",
    document_analysis: "document_analysis",
    case_comparison: "case_comparison",
    citation_research: "citation_research",
  };
  const operation = operationMap[mode] || "ai_ask";

  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation,
    idempotencyKey,
    fn: (charged) =>
      runLegalAI({
        user,
        mode,
        query,
        documentText,
        secondCaseText,
        documentTitle,
        creditsCharged: charged,
      }),
  });

  let conversation;
  if (conversationId) {
    conversation = await AIConversation.findOne({ _id: conversationId, userId: user._id });
  }
  if (!conversation) {
    conversation = new AIConversation({
      userId: user._id,
      institutionId: user.institutionId || null,
      title: query.slice(0, 80),
      mode,
      messages: [],
    });
  }

  conversation.messages.push({ role: "user", content: query });
  conversation.messages.push({
    role: "assistant",
    content: result.answer,
    citations: result.citations,
    uncertaintyNote: result.uncertaintyNote,
  });
  conversation.totalCreditsUsed += creditsCharged;
  await conversation.save();

  await ResearchHistory.create({
    userId: user._id,
    institutionId: user.institutionId || null,
    type: operation,
    query,
    conversationId: conversation._id,
    summary: result.answer.slice(0, 300),
    cachedData: {
      answer: result.answer,
      citations: result.citations || [],
      uncertaintyNote: result.uncertaintyNote || "",
      usage: result.usage || null,
    },
    creditsCharged,
    status: "completed",
  });

  return {
    conversationId: conversation._id,
    creditsCharged,
    ...result,
  };
}

async function saveJudgment(user, payload) {
  return SavedJudgment.findOneAndUpdate(
    { userId: user._id, documentId: String(payload.documentId) },
    {
      userId: user._id,
      institutionId: user.institutionId || null,
      documentId: String(payload.documentId),
      title: payload.title,
      court: payload.court || "",
      citation: payload.citation || "",
      sourceUrl: payload.sourceUrl || "",
      folderName: payload.folderName || "General Research",
      notes: payload.notes || "",
      tags: Array.isArray(payload.tags) ? payload.tags : [],
    },
    { upsert: true, new: true }
  );
}

async function listSavedJudgments(userId) {
  return SavedJudgment.find({ userId }).sort({ updatedAt: -1 }).lean();
}

async function removeSavedJudgment(userId, id) {
  return SavedJudgment.findOneAndDelete({ _id: id, userId });
}

async function listResearchHistory(userId, limit = 50) {
  return ResearchHistory.find({ userId }).select("-cachedData").sort({ createdAt: -1 }).limit(limit).lean();
}

async function getResearchHistoryItem(userId, id) {
  const item = await ResearchHistory.findOne({ _id: id, userId }).lean();
  if (!item) {
    throw new AppError("Research history entry not found.", 404, "history_not_found");
  }
  return item;
}

module.exports = {
  performLegalSearch,
  fetchJudgment,
  fetchOriginalJudgment,
  fetchJudgmentFragments,
  fetchJudgmentMetadata,
  performAIResearch,
  saveJudgment,
  listSavedJudgments,
  removeSavedJudgment,
  listResearchHistory,
  getResearchHistoryItem,
};

