const { v4: uuidv4 } = require("uuid");
const environment = require("../../config/environment");
const apiConfig = require("../../config/apiConfig");
const APIUsageLog = require("../../models/APIUsageLog");
const { AppError } = require("../../utils/apiResponse");
const logger = require("../../utils/logger");

function isConnectorConfigured() {
  return Boolean(environment.ecourtsIndia.enabled && environment.ecourtsIndia.token);
}

async function requestEcourtsIndia({ endpoint, operation = "search", userId = null, institutionId = null }) {
  const requestId = uuidv4();
  const startedAt = Date.now();
  if (!isConnectorConfigured()) {
    throw new AppError("Legal case search is currently unavailable. No credits were charged.", 503, "legal_search_unavailable");
  }

  const url = new URL(endpoint, environment.ecourtsIndia.baseUrl);
  if (url.origin !== environment.ecourtsIndia.baseUrl || !url.pathname.startsWith("/api/partner/")) {
    throw new AppError("Invalid legal search configuration.", 400, "invalid_endpoint");
  }

  let statusCode = 0;
  let status = "error";
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${environment.ecourtsIndia.token}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(apiConfig.ecourtsIndia.timeoutMs),
    });
    statusCode = response.status;
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 401 || response.status === 403) {
        throw new AppError("Legal case search is currently unavailable. No credits were charged.", 503, "legal_search_unavailable");
      }
      if (response.status === 429) {
        throw new AppError("Legal case search is temporarily busy. Please retry shortly.", 503, "legal_search_unavailable");
      }
      throw new AppError("Legal case search could not be completed. Please retry shortly.", 502, "legal_search_unavailable");
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
    throw new AppError("Legal case search returned an unreadable response.", 502, "legal_search_unavailable");
    }
    status = "success";
    return payload;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Legal case search is temporarily unavailable. Please retry shortly.", 503, "legal_search_unavailable");
  } finally {
    try {
      await APIUsageLog.create({
        requestId,
        userId: userId || null,
        institutionId: institutionId || null,
        provider: "ecourtsindia",
        operation,
        endpoint: new URL(endpoint, environment.ecourtsIndia.baseUrl).pathname,
        httpStatus: statusCode,
        attempts: 1,
        internalCostPaise: 0,
        durationMs: Date.now() - startedAt,
        status,
      });
    } catch (error) {
      logger.warn("api_usage_log_failed", { requestId, error: error.message });
    }
  }
}

module.exports = { isConnectorConfigured, requestEcourtsIndia };
