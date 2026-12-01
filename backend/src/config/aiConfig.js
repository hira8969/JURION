const environment = require("./environment");

const aiConfig = {
  provider: environment.ai.provider,
  model: environment.ai.model,
  embeddingModel: environment.ai.embeddingModel,
  maxTokens: 2048,
  temperature: 0.2,
  timeoutMs: 30000,
  chunkSizeChars: 1200,
  chunkOverlapChars: 200,
  topKChunks: 5,
  costPer1kInputTokensPaise: 15,
  costPer1kOutputTokensPaise: 60,
};

module.exports = aiConfig;

