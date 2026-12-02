const ResearchHistory = require("../models/ResearchHistory");
const SavedJudgment = require("../models/SavedJudgment");
const AIConversation = require("../models/AIConversation");
const CreditReservation = require("../models/CreditReservation");
const { searchCaseLaw } = require("../integrations/indianKanoon/kanoonSearch");
const { searchEcourtsIndia, getEcourtsIndiaCase } = require("../integrations/ecourtsIndia/ecourtsIndiaSearch");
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
const environment = require("../config/environment");

async function executeWithCredits({ user, operation, idempotencyKey, fn, deduplicate = false, signal }) {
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
    if (deduplicate && reservation.duplicate) {
      throw new AppError("This analysis request is already processing or has already completed. Refresh the session list before retrying.", 409, "idempotent_request_replayed");
    }
  }

  try {
    const executionResult = await fn(creditsNeeded);
    const releaseCredits = Boolean(executionResult?.releaseCredits);
    const result = { ...(executionResult || {}) };
    delete result.releaseCredits;
    if (signal?.aborted) throw new AppError("Analysis was cancelled before completion.", 499, "request_cancelled");
    if (reservation) {
      if (releaseCredits) await releaseReservation(reservation.reservationId, "analysis_not_completed", user);
      else await settleReservation(reservation.reservationId, undefined, user);
    }
    return { result, creditsCharged: releaseCredits ? 0 : creditsNeeded };
  } catch (err) {
    if (reservation && !reservation.duplicate) {
      await releaseReservation(reservation.reservationId, err.code || "execution_failed", user);
    }
    throw err;
  }
}

async function performLegalSearch({ user, query, page = 0, source = environment.aiLegalSearchProvider, idempotencyKey }) {
  const search = source === "ecourts_india" ? searchEcourtsIndia : searchCaseLaw;
  if (source !== "ecourts_india" && source !== "indian_kanoon") {
    throw new AppError("Choose a supported legal search source.", 400, "invalid_search_source");
  }
  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation: "legal_search",
    idempotencyKey,
    fn: () =>
      search({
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
    resultCount: result.totalResults ?? result.found ?? result.docs?.length ?? 0,
    cachedData: {
      docs: result.docs || [],
      totalResults: result.totalResults ?? result.found ?? 0,
      sandbox: Boolean(result.sandbox),
      provider: result.provider || source,
    },
    creditsCharged,
    status: "completed",
  });

  const publicResult = { ...result };
  delete publicResult.provider;
  delete publicResult.attribution;
  if (Array.isArray(result.docs)) {
    publicResult.docs = result.docs.map((doc) => {
      const publicDoc = { ...doc };
      delete publicDoc.provider;
      return publicDoc;
    });
  }
  return { ...publicResult, creditsCharged };
}

async function fetchEcourtsIndiaCase({ user, cnr, idempotencyKey }) {
  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation: "judgment_view",
    idempotencyKey,
    fn: () => getEcourtsIndiaCase({ cnr, userId: user._id, institutionId: user.institutionId }),
  });
  const caseData = result?.courtCaseData || result || {};
  const entityInfo = result?.entityInfo || {};
  const parties = [
    ...(Array.isArray(caseData.petitioners) ? caseData.petitioners : []),
    ...(Array.isArray(caseData.respondents) ? caseData.respondents : []),
  ];
  const headline = [caseData.caseStatus, caseData.caseType, caseData.courtCode].filter(Boolean).join(" - ");
  await ResearchHistory.create({
    userId: user._id,
    institutionId: user.institutionId || null,
    type: "judgment_view",
    query: cnr,
    documentId: cnr,
    cachedData: { provider: "ecourts_india", cnr, caseData, entityInfo },
    creditsCharged,
    status: "completed",
  });
  return { cnr, caseData, entityInfo, parties, headline, creditsCharged };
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
  signal,
  onToken,
}) {
  const operationMap = {
    ask: "ai_ask",
    judgment_analysis: "judgment_analysis",
    document_analysis: "document_analysis",
    case_comparison: "case_comparison",
    citation_research: "citation_research",
  };
  const operation = operationMap[mode] || "ai_ask";
  const aiRequestKey = String(idempotencyKey || "").trim();
  if (!aiRequestKey) {
    throw new AppError("A unique idempotency key is required for AI requests.", 400, "idempotency_key_required");
  }
  if (aiRequestKey) {
    const previous = await ResearchHistory.findOne({ userId: user._id, type: operation, idempotencyKey: aiRequestKey }).lean();
    if (previous?.cachedData?.response) return previous.cachedData.response;
    if (previous) {
      throw new AppError("This analysis request is already processing. Refresh the session list before retrying.", 409, "idempotent_request_replayed");
    }
    const activeReservation = await CreditReservation.findOne({ idempotencyKey: `ai:${operation}:${user._id}:${aiRequestKey}`, status: "reserved" }).lean();
    if (activeReservation) {
      throw new AppError("This analysis request is already processing. Refresh the session list before retrying.", 409, "idempotent_request_replayed");
    }
  }
  let conversation = conversationId
    ? await AIConversation.findOne({ _id: conversationId, userId: user._id })
    : null;
  if (conversationId && !conversation) {
    throw new AppError("AI conversation not found.", 404, "conversation_not_found");
  }

  let conversationHistory = conversation?.messages || [];
  let persistedConversationId = null;
  const { result, creditsCharged } = await executeWithCredits({
    user,
    operation,
    idempotencyKey: aiRequestKey ? `ai:${operation}:${user._id}:${aiRequestKey}` : idempotencyKey,
    deduplicate: Boolean(aiRequestKey),
    signal,
    fn: async (charged) => {
      const aiResult = await runLegalAI({
        user,
        mode,
        query,
        documentText,
        secondCaseText,
        documentTitle,
        conversationHistory,
        creditsCharged: charged,
        signal,
        onToken,
      });
      if (aiResult.releaseCredits) return aiResult;
      if (signal?.aborted) throw new AppError("Analysis was cancelled before completion.", 499, "request_cancelled");

      const persistedConversation = conversation || new AIConversation({
        userId: user._id,
        institutionId: user.institutionId || null,
        title: query.slice(0, 80),
        mode,
        messages: [],
      });
      persistedConversation.messages.push({ role: "user", content: query });
      persistedConversation.messages.push({
        role: "assistant",
        content: aiResult.answer,
        citations: aiResult.citations,
        uncertaintyNote: aiResult.uncertaintyNote,
      });
      persistedConversation.totalCreditsUsed += charged;
      await persistedConversation.save();
      conversation = persistedConversation;
      conversationHistory = persistedConversation.messages.slice(0, -2);
      persistedConversationId = persistedConversation._id;
      return aiResult;
    },
  });

  const response = {
    ...result,
    conversationId: persistedConversationId || conversation?._id || null,
    creditsCharged,
  };
  delete response.usage;
  try {
    await ResearchHistory.create({
      userId: user._id,
      institutionId: user.institutionId || null,
      type: operation,
      query,
      conversationId: persistedConversationId || conversation?._id || null,
      ...(aiRequestKey ? { idempotencyKey: aiRequestKey } : {}),
      summary: result.answer.slice(0, 300),
      cachedData: {
        answer: result.answer,
        citations: result.citations || [],
        uncertaintyNote: result.uncertaintyNote || "",
        usage: result.usage || null,
        ...(aiRequestKey ? { response } : {}),
      },
      creditsCharged,
      status: "completed",
    });
  } catch (error) {
    if (error.code !== 11000 || !aiRequestKey) throw error;
    const saved = await ResearchHistory.findOne({ userId: user._id, type: operation, idempotencyKey: aiRequestKey }).lean();
    if (saved?.cachedData?.response) return saved.cachedData.response;
    throw new AppError("This analysis request was already completed.", 409, "idempotent_request_replayed");
  }

  return response;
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
  if (item.cachedData && typeof item.cachedData === "object") {
    delete item.cachedData.provider;
    delete item.cachedData.attribution;
    delete item.cachedData.usage;
    if (item.cachedData.response) delete item.cachedData.response.usage;
    if (Array.isArray(item.cachedData.docs)) {
      item.cachedData.docs = item.cachedData.docs.map((doc) => {
        const publicDoc = { ...doc };
        delete publicDoc.provider;
        return publicDoc;
      });
    }
  }
  return item;
}

async function removeResearchHistory(userId, id) {
  return ResearchHistory.findOneAndDelete({ _id: id, userId });
}

module.exports = {
  performLegalSearch,
  fetchJudgment,
  fetchEcourtsIndiaCase,
  fetchOriginalJudgment,
  fetchJudgmentFragments,
  fetchJudgmentMetadata,
  performAIResearch,
  saveJudgment,
  listSavedJudgments,
  removeSavedJudgment,
  listResearchHistory,
  getResearchHistoryItem,
  removeResearchHistory,
};

