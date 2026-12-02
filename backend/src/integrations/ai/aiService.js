const { v4: uuidv4 } = require("uuid");
const aiConfig = require("../../config/aiConfig");
const AIUsageLog = require("../../models/AIUsageLog");
const { buildPrompt } = require("./promptManager");
const { retrieveRelevantChunks } = require("./ragService");
const { generateCompletion } = require("./aiProvider");
const { searchCaseLaw } = require("../indianKanoon/kanoonSearch");
const { isConnectorConfigured } = require("../indianKanoon/kanoonClient");
const { searchEcourtsIndia } = require("../ecourtsIndia/ecourtsIndiaSearch");
const { isConnectorConfigured: isEcourtsIndiaConfigured } = require("../ecourtsIndia/ecourtsIndiaClient");
const environment = require("../../config/environment");
const { classifyLegalQuery } = require("./queryClassifier");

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
  conversationHistory = [],
  onToken,
  signal,
}) {
  const requestId = uuidv4();
  const startedAt = Date.now();
  const candidateDocs = [];
  let uncertaintyNote = "";

  if (mode === "judgment_analysis") {
    const classification = classifyLegalQuery(query, {
      documentText,
      secondCaseText,
      conversationText: conversationHistory.map((message) => message.content).join(" "),
    });
    if (classification === "non_legal_query" || classification === "ambiguous_query") {
      const message = classification === "non_legal_query"
        ? "Please enter a legal question, case name, judgment, or statutory provision so I can help with legal analysis."
        : "Please clarify your legal question, or provide a case name, judgment, or statutory provision for analysis.";
      return {
        answer: message,
        citations: [],
        uncertaintyNote: "No legal analysis was generated because the input could not be identified as a clear legal query.",
        classification,
        usage: { provider: "validation", model: "query-classifier", inputTokens: 0, outputTokens: 0 },
        releaseCredits: true,
      };
    }
  }
  if (signal?.aborted) throw new Error("Analysis request was cancelled.");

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

  for (const message of conversationHistory) {
    for (const citation of message.citations || []) {
      if (!citation.excerpt) continue;
      candidateDocs.push({
        documentId: citation.documentId || "conversation-source",
        title: citation.title || "Previously retrieved legal source",
        sourceUrl: citation.sourceUrl || "",
        text: citation.excerpt,
        verified: Boolean(citation.verified),
      });
    }
  }

  const selectedCaseLawSource = environment.aiLegalSearchProvider;
  const caseLawReady = selectedCaseLawSource === "ecourts_india"
    ? isEcourtsIndiaConfigured()
    : isConnectorConfigured();

  if (caseLawReady && query) {
    try {
      const search = selectedCaseLawSource === "ecourts_india" ? searchEcourtsIndia : searchCaseLaw;
      const searchResult = await search({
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
      uncertaintyNote = "Connected case-law retrieval was unavailable; response relies only on provided text.";
    }
  }

  const retrievedSources = retrieveRelevantChunks(query, candidateDocs);
  if (signal?.aborted) throw new Error("Analysis request was cancelled.");
  const sufficientLegalMaterial = retrievedSources.some((source) => source.verified && source.excerpt.trim().length >= 120);
  if (mode === "judgment_analysis" && !sufficientLegalMaterial) {
    return {
      answer: "There is not enough verified legal source material to analyze this judgment. Please provide the judgment text, a case name or citation, or a statutory provision.",
      citations: [],
      uncertaintyNote: "Analysis sections are withheld until relevant verified legal source material is available.",
      classification: "legal_query",
      usage: { provider: "validation", model: "source-check", inputTokens: 0, outputTokens: 0 },
      releaseCredits: true,
    };
  }
  const { systemPrompt, userPrompt } = buildPrompt({
    mode,
    query,
    sources: retrievedSources,
    documentText,
    secondCaseText,
    conversationHistory,
    sufficientLegalMaterial,
  });

  const completion = await generateCompletion({
    systemPrompt,
    userPrompt,
    sources: retrievedSources,
    signal,
    mode,
    onToken,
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
    classification: mode === "judgment_analysis" ? "legal_query" : undefined,
    usage: {
      provider: completion.provider,
      model: completion.model,
      inputTokens: completion.inputTokens,
      outputTokens: completion.outputTokens,
    },
  };
}

module.exports = { runLegalAI };

