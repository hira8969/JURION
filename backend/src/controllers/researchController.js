const researchService = require("../services/researchService");
const { sendSuccess, AppError } = require("../utils/apiResponse");

async function search(req, res, next) {
  try {
    const query = String(req.body?.query || req.query?.q || "").trim();
    const page = Number(req.body?.page ?? req.query?.page ?? 0);
    if (!query || query.length > 500) {
      throw new AppError("A search query between 1 and 500 characters is required.", 400, "invalid_query");
    }
    const data = await researchService.performLegalSearch({
      user: req.user,
      query,
      page,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getDocument(req, res, next) {
  try {
    const data = await researchService.fetchJudgment({
      user: req.user,
      docId: req.params.id,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getOriginal(req, res, next) {
  try {
    const data = await researchService.fetchOriginalJudgment({
      user: req.user,
      docId: req.params.id,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getFragments(req, res, next) {
  try {
    const query = String(req.query.q || "").trim();
    if (!query) throw new AppError("Query parameter q is required.", 400, "invalid_query");
    const data = await researchService.fetchJudgmentFragments({
      user: req.user,
      docId: req.params.id,
      query,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getMetadata(req, res, next) {
  try {
    const data = await researchService.fetchJudgmentMetadata({
      user: req.user,
      docId: req.params.id,
      idempotencyKey: req.headers["x-idempotency-key"],
    });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const history = await researchService.listResearchHistory(req.user._id);
    return sendSuccess(res, { data: { history } });
  } catch (err) {
    return next(err);
  }
}

async function getHistoryItem(req, res, next) {
  try {
    const item = await researchService.getResearchHistoryItem(req.user._id, req.params.id);
    return sendSuccess(res, { data: { item } });
  } catch (err) {
    return next(err);
  }
}

async function saveJudgment(req, res, next) {
  try {
    const saved = await researchService.saveJudgment(req.user, req.body);
    return sendSuccess(res, { statusCode: 201, message: "Judgment saved.", data: { saved } });
  } catch (err) {
    return next(err);
  }
}

async function getSavedJudgments(req, res, next) {
  try {
    const saved = await researchService.listSavedJudgments(req.user._id);
    return sendSuccess(res, { data: { saved } });
  } catch (err) {
    return next(err);
  }
}

async function deleteSavedJudgment(req, res, next) {
  try {
    await researchService.removeSavedJudgment(req.user._id, req.params.id);
    return sendSuccess(res, { message: "Removed from saved judgments." });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  search,
  getDocument,
  getOriginal,
  getFragments,
  getMetadata,
  getHistory,
  getHistoryItem,
  saveJudgment,
  getSavedJudgments,
  deleteSavedJudgment,
};

