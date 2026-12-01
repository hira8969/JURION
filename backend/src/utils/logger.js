function formatLog(level, event, meta = {}) {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...meta,
  });
}

const logger = {
  info(event, meta) {
    if (process.env.NODE_ENV !== "test") {
      console.info(formatLog("info", event, meta));
    }
  },
  warn(event, meta) {
    if (process.env.NODE_ENV !== "test") {
      console.warn(formatLog("warn", event, meta));
    }
  },
  error(event, meta) {
    console.error(formatLog("error", event, meta));
  },
};

module.exports = logger;

