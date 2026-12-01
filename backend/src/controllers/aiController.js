const fs = require("fs");
const researchService = require("../services/researchService");
const AIConversation = require("../models/AIConversation");
const { sendSuccess, AppError } = require("../utils/apiResponse");

function assertTextLimit(value, label, maxChars = 30000) {
  if (typeof value === "string" && value.length > maxChars) {
    throw new AppError(`${label} exceeds the ${maxChars} character limit.`, 413, "document_too_large");
  }
}

async function ask(req, res, next) {
  try {
    const query = String(req.body.query || "").trim();
    assertTextLimit(req.body.documentText, "Document text");
    if (!query) throw new AppError("A legal question is required.", 400, "invalid_query");
    const data = await researchService.performAIResearch({
      user: req.user,
      mode: req.body.mode || "ask",
      query,
      documentText: req.body.documentText || "",
      conversationId: req.body.conversationId || null,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function analyseDocument(req, res, next) {
  try {
    let documentText = String(req.body.documentText || "");
    assertTextLimit(documentText, "Document text");
    let documentTitle = req.body.documentTitle || "Uploaded Document";
    if (req.file) {
      documentTitle = req.file.originalname || documentTitle;
      if (req.file.mimetype === "text/plain") {
        documentText = fs.readFileSync(req.file.path, "utf8");
        assertTextLimit(documentText, "Document text");
      } else {
        throw new AppError("This server cannot extract text from PDF or Word files yet. Paste the document text or upload a TXT file.", 415, "document_extraction_unavailable");
      }
    }
    if (!documentText.trim()) {
      throw new AppError("Provide document text or upload a document to analyse.", 400, "missing_document");
    }

    const data = await researchService.performAIResearch({
      user: req.user,
      mode: req.body.mode || "document_analysis",
      query: req.body.query || "Analyse this legal document, extract key issues, clauses, and statutory references.",
      documentText,
      documentTitle,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  } finally {
    if (req.file?.path) {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
  }
}

async function compareCases(req, res, next) {
  try {
    const { caseOneText, caseTwoText, query } = req.body;
    assertTextLimit(caseOneText, "First case text");
    assertTextLimit(caseTwoText, "Second case text");
    if (!caseOneText || !caseTwoText) {
      throw new AppError("Both caseOneText and caseTwoText are required for comparison.", 400, "missing_cases");
    }
    const data = await researchService.performAIResearch({
      user: req.user,
      mode: "case_comparison",
      query: query || "Compare both judgments on facts, issues, ratio decidendi, and precedents.",
      documentText: caseOneText,
      secondCaseText: caseTwoText,
      documentTitle: "Case 1",
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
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

module.exports = { ask, analyseDocument, compareCases, listConversations, getConversation };

