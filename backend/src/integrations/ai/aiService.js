const { v4: uuidv4 } = require("uuid");
const aiConfig = require("../../config/aiConfig");
const AIUsageLog = require("../../models/AIUsageLog");
const { buildPrompt } = require("./promptManager");
const { retrieveRelevantChunks } = require("./ragService");
const { generateCompletion } = require("./aiProvider");
const { searchCaseLaw } = require("../indianKanoon/kanoonSearch");
const { isConnectorConfigured } = require("../indianKanoon/kanoonClient");

function calculateCostPaise(inputTokens, outputTokens) {
  const inCost = (inputTokens / 1000) * aiConfig.costPer1kInputTokensPaise;
  const outCost = (outputTokens / 1000) * aiConfig.costPer1kOutputTokensPaise;
  return Math.round(inCost + outCost);
}

async function runLegalAI({
  user,
  mode = "ask",
  query,
  documentText = "",
  secondCaseText = "",
  documentTitle = "Uploaded Document",
  creditsCharged = 0,
}) {
  const requestId = uuidv4();
  const startedAt = Date.now();
  const candidateDocs = [];
  let uncertaintyNote = "";

  if (documentText) {
    candidateDocs.push({
      documentId: "uploaded-primary",
      title: documentTitle,
      text: documentText,
      verified: true,
    });
  }

  if (secondCaseText) {
    candidateDocs.push({
      documentId: "uploaded-secondary",
      title: "Comparison Case",
      text: secondCaseText,
      verified: true,
    });
  }

  if (isConnectorConfigured() && query) {
    try {
      const searchResult = await searchCaseLaw({
        query,
        page: 0,
        userId: user._id,
        institutionId: user.institutionId,
      });
      for (const doc of (searchResult.docs || []).slice(0, 5)) {
        candidateDocs.push({
          documentId: doc.tid,
          title: doc.title,
          sourceUrl: doc.sourceUrl,
          text: `${doc.title}. ${doc.court}. ${doc.headline}`,
          verified: true,
        });
      }
    } catch {
      uncertaintyNote = "External Indian Kanoon retrieval was unavailable; response relies only on provided text.";
    }
  } else if (!documentText) {
    uncertaintyNote = "Indian Kanoon live retrieval is not enabled; no external case law was retrieved.";
  }

  const retrievedSources = retrieveRelevantChunks(query, candidateDocs);
  const { systemPrompt, userPrompt } = buildPrompt({
    mode,
    query,
    sources: retrievedSources,
    documentText,
    secondCaseText,
  });

  const completion = await generateCompletion({
    systemPrompt,
    userPrompt,
    sources: retrievedSources,
  });

  const internalCostPaise = calculateCostPaise(completion.inputTokens, completion.outputTokens);

  await AIUsageLog.create({
    requestId,
    userId: user._id,
    institutionId: user.institutionId || null,
    operation: mode,
    provider: completion.provider,
    model: completion.model,
    inputTokens: completion.inputTokens,
    outputTokens: completion.outputTokens,
    internalCostPaise,
    creditsCharged,
    durationMs: Date.now() - startedAt,
    status: completion.isSandbox ? "sandbox" : "success",
  });

  return {
    answer: completion.content,
    citations: retrievedSources.map((s) => ({
      title: s.title,
      documentId: s.documentId,
      sourceUrl: s.sourceUrl,
      excerpt: s.excerpt.slice(0, 280),
      verified: s.verified,
    })),
    uncertaintyNote,
    usage: {
      provider: completion.provider,
      model: completion.model,
      inputTokens: completion.inputTokens,
      outputTokens: completion.outputTokens,
    },
  };
}

module.exports = { runLegalAI };

