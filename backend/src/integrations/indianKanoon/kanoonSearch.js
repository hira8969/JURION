const { requestKanoon } = require("./kanoonClient");
const { mapSearchResponse } = require("./kanoonMapper");

async function searchCaseLaw({ query, page = 0, userId = null, institutionId = null }) {
  const url = new URL("https://api.indiankanoon.org/search/");
  url.searchParams.set("formInput", query);
  url.searchParams.set("pagenum", String(page));

  const raw = await requestKanoon({
    operation: "search",
    endpoint: `${url.pathname}${url.search}`,
    userId,
    institutionId,
  });

  return mapSearchResponse(raw, page);
}

module.exports = { searchCaseLaw };

