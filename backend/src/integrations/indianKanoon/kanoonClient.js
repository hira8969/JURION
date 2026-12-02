const { v4: uuidv4 } = require("uuid");
const environment = require("../../config/environment");
const apiConfig = require("../../config/apiConfig");
const APIUsageLog = require("../../models/APIUsageLog");
const { AppError } = require("../../utils/apiResponse");
const logger = require("../../utils/logger");

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRetryDelayMs(response, attempt) {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - Date.now();
    if (Number.isFinite(ms) && ms > 0 && ms <= 5000) return ms;
  }
  return Math.min(200 * 2 ** attempt, 800);
}

function isConnectorConfigured() {
  return Boolean(
    environment.indianKanoon.enabled &&
    environment.indianKanoon.token &&
    environment.indianKanoon.commercialApprovalVerified
  );
}

async function logUsage({ requestId, userId, institutionId, operation, endpoint, httpStatus, attempts, durationMs, status }) {
  const unitCost = apiConfig.indianKanoon.operationCostsPaise[operation] || 0;
  try {
    await APIUsageLog.create({
      requestId,
      userId: userId || null,
      institutionId: institutionId || null,
      provider: "indian_kanoon",
      operation,
      endpoint,
      httpStatus,
      attempts,
      internalCostPaise: attempts * unitCost,
      durationMs,
      status,
    });
  } catch (err) {
    logger.warn("api_usage_log_failed", { requestId, error: err.message });
  }
}

async function requestKanoon({ operation, endpoint, userId = null, institutionId = null }) {
  const requestId = uuidv4();
  const startedAt = Date.now();

  if (!isConnectorConfigured()) {
    const approvalMissing = environment.indianKanoon.enabled &&
      environment.indianKanoon.token &&
      !environment.indianKanoon.commercialApprovalVerified;
    await logUsage({
      requestId,
      userId,
      institutionId,
      operation,
      endpoint,
      httpStatus: 503,
      attempts: 0,
      durationMs: Date.now() - startedAt,
      status: approvalMissing ? "not_authorized" : "unavailable",
    });
    throw new AppError(
      approvalMissing
        ? "Legal search is disabled until written commercial approval for the Indian Kanoon API is verified. No credits were charged."
        : "Legal search is unavailable because the Indian Kanoon connector is not enabled or its API token is missing. No credits were charged.",
      503,
      approvalMissing ? "connector_not_authorized" : "connector_unavailable"
    );
  }

  const url = new URL(endpoint, apiConfig.indianKanoon.baseUrl);
  if (url.origin !== apiConfig.indianKanoon.baseUrl) {
    throw new AppError("Invalid Indian Kanoon upstream endpoint.", 400, "invalid_endpoint");
  }

  let attempts = 0;
  while (attempts < apiConfig.indianKanoon.maxRetries) {
    attempts += 1;
    let response;
    try {
      response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Token ${environment.indianKanoon.token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(apiConfig.indianKanoon.timeoutMs),
      });
    } catch {
      if (attempts < apiConfig.indianKanoon.maxRetries) {
        await wait(200 * 2 ** (attempts - 1));
        continue;
      }
      await logUsage({
        requestId,
        userId,
        institutionId,
        operation,
        endpoint,
        httpStatus: 502,
        attempts,
        durationMs: Date.now() - startedAt,
        status: "error",
      });
      throw new AppError("Legal research provider could not be reached.", 502, "upstream_unavailable");
    }

    if ((response.status === 429 || response.status >= 500) && attempts < apiConfig.indianKanoon.maxRetries) {
      const delay = getRetryDelayMs(response, attempts - 1);
      await response.body?.cancel();
      await wait(delay);
      continue;
    }

    if (!response.ok) {
      await logUsage({
        requestId,
        userId,
        institutionId,
        operation,
        endpoint,
        httpStatus: response.status,
        attempts,
        durationMs: Date.now() - startedAt,
        status: response.status === 429 ? "rate_limited" : "error",
      });
      throw new AppError(
        response.status === 429
          ? "Indian Kanoon rate limit reached. Please retry shortly."
          : "Indian Kanoon could not complete this request.",
        response.status === 429 ? 429 : 502,
        response.status === 429 ? "upstream_rate_limited" : "upstream_error"
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      await logUsage({ requestId, userId, institutionId, operation, endpoint, httpStatus: response.status, attempts, durationMs: Date.now() - startedAt, status: "error" });
      throw new AppError("Indian Kanoon returned an unreadable response.", 502, "upstream_invalid_response");
    }
    await logUsage({
      requestId,
      userId,
      institutionId,
      operation,
      endpoint,
      httpStatus: response.status,
      attempts,
      durationMs: Date.now() - startedAt,
      status: "success",
    });
    return payload;
  }

  throw new AppError("Indian Kanoon request failed after retries.", 502, "upstream_error");
}

module.exports = { requestKanoon, isConnectorConfigured };

