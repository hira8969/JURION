const mongoose = require("mongoose");
const environment = require("./environment");
const logger = require("../utils/logger");

let isConnected = false;
let memoryServer = null;

function isUsingMemoryDatabase() {
  return Boolean(memoryServer);
}

async function startDevelopmentMemoryDatabase() {
  if (environment.nodeEnv === "production" || environment.nodeEnv === "test") {
    return null;
  }

  const { MongoMemoryServer } = require("mongodb-memory-server");
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: environment.mongoDbName,
    },
  });
  return memoryServer.getUri();
}

async function connectDatabase(uriOverride) {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const targetUri = uriOverride || environment.mongoUri;
  if (environment.nodeEnv === "production" && (!targetUri.startsWith("mongodb+srv://") || uriOverride)) {
    throw new Error("Production database connections must use the configured MongoDB Atlas SRV URI.");
  }
  mongoose.set("strictQuery", true);

  const isRemoteAtlas = targetUri.startsWith("mongodb+srv://");

  try {
    await mongoose.connect(targetUri, {
      dbName: uriOverride ? undefined : environment.mongoDbName,
      autoIndex: environment.nodeEnv !== "production",
      serverSelectionTimeoutMS: isRemoteAtlas ? 15000 : 4000,
    });
  } catch (error) {
    const errorText = `${error.name || ""} ${error.message || ""} ${error.code || ""}`;
    const allowMemoryFallback = process.env.ALLOW_MEMORY_DB_FALLBACK === "true";
    const hasExplicitMongoUri = Boolean(process.env.MONGO_URI && process.env.MONGO_URI.trim());
    const canFallback =
      !uriOverride &&
      environment.nodeEnv !== "production" &&
      (!hasExplicitMongoUri || allowMemoryFallback) &&
      !isRemoteAtlas &&
      /ServerSelection|ECONNREFUSED|MongooseServerSelection|querySrv|ETIMEOUT|ENOTFOUND/i.test(errorText);

    if (!canFallback) {
      if (isRemoteAtlas) {
        logger.error("database_atlas_connection_failed", {
          message: "MongoDB Atlas connection failed. Check Atlas network access, credentials, and cluster availability.",
          errorName: error.name,
          errorCode: error.code,
        });
      }
      throw error;
    }

    const memoryUri = await startDevelopmentMemoryDatabase();
    if (!memoryUri) {
      throw error;
    }

    logger.warn("database_using_memory_server", {
      reason: isRemoteAtlas
        ? "MongoDB Atlas was unavailable; using an ephemeral development database."
        : "No local MongoDB instance was available.",
    });
    await mongoose.connect(memoryUri, {
      dbName: environment.mongoDbName,
      autoIndex: true,
    });
  }

  isConnected = true;
  logger.info("database_connected", { dbName: mongoose.connection.name });
  return mongoose.connection;
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info("database_disconnected");
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDatabase, disconnectDatabase, isUsingMemoryDatabase };

