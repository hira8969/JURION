const fs = require("fs");
const researchService = require("../services/researchService");
const AIConversation = require("../models/AIConversation");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { extractDocumentText } = require("../integrations/ai/documentExtractor");

function assertTextLimit(value, label, maxChars = 30000) {
  if (typeof value === "string" && value.length > maxChars) {
    throw new AppError(`${label} exceeds the ${maxChars} character limit.`, 413, "document_too_large");
  }
}

async function ask(req, res, next) {
  const controller = new AbortController();
  const streaming = req.body?.stream === true;
  req.once("aborted", () => controller.abort());
  res.once("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  try {
    const query = String(req.body.query || "").trim();
    const mode = String(req.body.mode || "ask");
    if (!["ask", "judgment_analysis", "document_analysis", "case_comparison", "citation_research"].includes(mode)) {
      throw new AppError("Choose a supported legal AI mode.", 400, "invalid_ai_mode");
    }
    assertTextLimit(req.body.documentText, "Document text", 100000);
    assertTextLimit(req.body.secondCaseText, "Second case text", 300000);
    if (!query) throw new AppError("A legal question is required.", 400, "invalid_query");
    if (mode === "case_comparison" && (!req.body.documentText?.trim() || !req.body.secondCaseText?.trim())) {
      throw new AppError("Add text for both judgments before comparing them.", 400, "missing_cases");
    }
    if (!req.headers["x-idempotency-key"]) {
      throw new AppError("A unique idempotency key is required for AI requests.", 400, "idempotency_key_required");
    }
    const data = await researchService.performAIResearch({
      user: req.user,
      mode,
      query,
      documentText: req.body.documentText || "",
      secondCaseText: req.body.secondCaseText || "",
      conversationId: req.body.conversationId || null,
      idempotencyKey: req.headers["x-idempotency-key"],
      signal: controller.signal,
      onToken: streaming ? async (text) => {
        if (!res.headersSent) {
          res.status(200);
          res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("Connection", "keep-alive");
          res.flushHeaders?.();
        }
        if (controller.signal.aborted || res.destroyed) return;
        res.write(`event: delta\ndata: ${JSON.stringify({ text })}\n\n`);
        res.flush?.();
      } : undefined,
    });
    if (streaming) {
      if (controller.signal.aborted || res.destroyed) return;
      if (!res.headersSent) {
        res.status(200);
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
      }
      res.write(`event: done\ndata: ${JSON.stringify(data)}\n\n`);
      return res.end();
    }
    return sendSuccess(res, { data });
  } catch (err) {
    if (streaming && res.headersSent) {
      if (!res.destroyed) res.write(`event: error\ndata: ${JSON.stringify({ message: err.message || "Unable to complete this response." })}\n\n`);
      return res.end();
    }
    return next(err);
  }
}

async function analyseDocument(req, res, next) {
  let analysisController;
  try {
    analysisController = new AbortController();
    req.once("aborted", () => analysisController.abort());
    res.once("close", () => { if (!res.writableEnded) analysisController.abort(); });
    let documentText = String(req.body.documentText || "");
    assertTextLimit(documentText, "Document text");
    let documentTitle = req.body.documentTitle || "Uploaded Document";
    if (req.file) {
      documentTitle = req.file.originalname || documentTitle;
      documentText = await extractDocumentText(req.file.path, req.file.originalname);
      assertTextLimit(documentText, "Document text", 100000);
    }
    if (!documentText.trim()) {
      throw new AppError("Provide document text or upload a document to analyse.", 400, "missing_document");
    }
    if (!req.headers["x-idempotency-key"]) {
      throw new AppError("A unique idempotency key is required for AI requests.", 400, "idempotency_key_required");
    }

    const data = await researchService.performAIResearch({
      user: req.user,
      mode: req.body.mode || "document_analysis",
      query: req.body.query || "Analyse this legal document, extract key issues, clauses, and statutory references.",
      documentText,
      documentTitle,
      conversationId: req.body.conversationId || null,
      idempotencyKey: req.headers["x-idempotency-key"],
      signal: analysisController.signal,
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(analysisController?.signal.aborted ? new AppError("Analysis was cancelled.", 499, "request_cancelled") : err);
  } finally {
    if (req.file?.path) {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
  }
}

async function extractDocuments(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) throw new AppError("Choose at least one TXT, PDF, or DOCX file.", 400, "missing_document");
    const documents = [];
    for (const file of files) {
      try {
        const text = await extractDocumentText(file.path, file.originalname);
        assertTextLimit(text, file.originalname, 100000);
        documents.push({ title: file.originalname, text });
      } finally {
        fs.promises.unlink(file.path).catch(() => {});
      }
    }
    return sendSuccess(res, { data: { documents } });
  } catch (err) {
    for (const file of req.files || []) fs.promises.unlink(file.path).catch(() => {});
    return next(err);
  }
}

async function compareCases(req, res, next) {
  const controller = new AbortController();
  req.once("aborted", () => controller.abort());
  res.once("close", () => { if (!res.writableEnded) controller.abort(); });
  try {
    const { caseOneText, caseTwoText, query } = req.body;
    assertTextLimit(caseOneText, "First case text");
    assertTextLimit(caseTwoText, "Second case text");
    if (!caseOneText || !caseTwoText) {
      throw new AppError("Both caseOneText and caseTwoText are required for comparison.", 400, "missing_cases");
    }
    if (!req.headers["x-idempotency-key"]) {
      throw new AppError("A unique idempotency key is required for AI requests.", 400, "idempotency_key_required");
    }
    const data = await researchService.performAIResearch({
      user: req.user,
      mode: "case_comparison",
      query: query || "Compare both judgments on facts, issues, ratio decidendi, and precedents.",
      documentText: caseOneText,
      secondCaseText: caseTwoText,
      documentTitle: "Case 1",
      idempotencyKey: req.headers["x-idempotency-key"],
      signal: controller.signal,
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(controller.signal.aborted ? new AppError("Analysis was cancelled.", 499, "request_cancelled") : err);
  }
}

async function listConversations(req, res, next) {
  try {
    const conversations = await AIConversation.find({ userId: req.user._id })
      .select("title mode totalCreditsUsed updatedAt")
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();
    return sendSuccess(res, { data: { conversations } });
  } catch (err) {
    return next(err);
  }
}

async function getConversation(req, res, next) {
  try {
    const conversation = await AIConversation.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!conversation) {
      throw new AppError("AI conversation not found.", 404, "conversation_not_found");
    }
    return sendSuccess(res, { data: { conversation } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { ask, analyseDocument, extractDocuments, compareCases, listConversations, getConversation };

