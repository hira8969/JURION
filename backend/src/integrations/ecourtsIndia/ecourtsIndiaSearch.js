const environment = require("../../config/environment");
const apiConfig = require("../../config/apiConfig");
const { requestEcourtsIndia } = require("./ecourtsIndiaClient");
const { AppError } = require("../../utils/apiResponse");

function list(value) {
  return Array.isArray(value) ? value.filter(Boolean).join(", ") : String(value || "");
}

function mapSearchResult(item) {
  const petitioners = list(item.petitioners);
  const respondents = list(item.respondents);
  const title = petitioners && respondents
    ? `${petitioners} v. ${respondents}`
    : petitioners || respondents || item.cnr || "Court case";
  const details = [
    item.caseStatus ? `Status: ${item.caseStatus}` : "",
    item.decisionDate ? `Decision: ${item.decisionDate}` : "",
    item.filingDate ? `Filed: ${item.filingDate}` : "",
    item.nextHearingDate ? `Next hearing: ${item.nextHearingDate}` : "",
    list(item.actsAndSections),
    list(item.aiKeywords),
  ].filter(Boolean);

  return {
    tid: String(item.cnr || ""),
    title,
    court: String(item.courtCode || item.courtLevel || "Indian court"),
    headline: details.join(" · "),
    publishDate: item.decisionDate || item.filingDate || "",
    citation: String(item.cnr || ""),
    sourceUrl: `/app/case/${encodeURIComponent(String(item.cnr || ""))}`,
    caseRecord: true,
  };
}

async function searchEcourtsIndia({ query, page = 0, userId = null, institutionId = null }) {
  const normalizedPage = Number(page);
  if (!Number.isInteger(normalizedPage) || normalizedPage < 0 || normalizedPage > 99) {
    throw new AppError("Legal case search supports pages 1 through 100.", 400, "invalid_page");
  }
  const url = new URL("/api/partner/v2/search", environment.ecourtsIndia.baseUrl);
  url.searchParams.set("query", query);
  url.searchParams.set("page", String(normalizedPage + 1));
  url.searchParams.set("pageSize", String(apiConfig.ecourtsIndia.pageSize));
  const raw = await requestEcourtsIndia({
    operation: "search",
    endpoint: `${url.pathname}${url.search}`,
    userId,
    institutionId,
  });
  const result = raw?.data || raw || {};
  const items = Array.isArray(result.results) ? result.results : [];
  return {
    found: Number(result.totalHits) || items.length,
    page: Number(result.page) ? Number(result.page) - 1 : Number(page),
    docs: items.map(mapSearchResult),
    provider: "court_records",
  };
}

async function getEcourtsIndiaCase({ cnr, userId = null, institutionId = null }) {
  const raw = await requestEcourtsIndia({
    operation: "case_detail",
    endpoint: `/api/partner/case/${encodeURIComponent(cnr)}`,
    userId,
    institutionId,
  });
  return raw?.data || raw;
}

module.exports = { searchEcourtsIndia, getEcourtsIndiaCase, mapSearchResult };
