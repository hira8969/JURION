const apiConfig = {
  indianKanoon: {
    baseUrl: "https://api.indiankanoon.org",
    timeoutMs: 12000,
    maxRetries: 3,
    operationCostsPaise: {
      search: 50,
      document: 20,
      original: 50,
      fragments: 5,
      metadata: 2,
    },
  },
  ecourtsIndia: {
    timeoutMs: 12000,
    pageSize: 20,
  },
  rateLimiting: {
    windowMs: 60000,
    maxRequestsPerMinute: 60,
    legalSearchMaxPerMinute: 20,
  },
};

module.exports = apiConfig;

