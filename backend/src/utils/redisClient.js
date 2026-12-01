const Redis = require("ioredis");
const environment = require("../config/environment");
const logger = require("./logger");

let redisClient = null;

function getRedisClient() {
  if (!environment.redisUrl) {
    return null;
  }
  if (!redisClient) {
    redisClient = new Redis(environment.redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy(times) { return times > 5 ? null : Math.min(times * 500, 3000); },
    });
    redisClient.connect().catch((err) => logger.warn("redis_connect_failed", { message: err.message }));
    redisClient.on("error", (err) => {
      logger.warn("redis_error", { message: err.message });
    });
  }
  return redisClient;
}

module.exports = { getRedisClient };

