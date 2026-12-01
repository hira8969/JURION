require("dotenv").config();
const bcrypt = require("bcryptjs");
const { connectDatabase, disconnectDatabase } = require("../config/database");
const { ensureDefaultTariffsAndPackages } = require("../services/creditService");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const { ROLES } = require("../constants/roles");
const logger = require("./logger");
const environment = require("../config/environment");

async function ensureSeedAdmin() {
  if (environment.nodeEnv === "production") {
    throw new Error("Seed-admin bootstrap is disabled in production.");
  }
  const adminEmail = String(process.env.DEV_SEED_ADMIN_EMAIL || "").toLowerCase().trim();
  const adminPassword = process.env.DEV_SEED_ADMIN_PASSWORD || "";
  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    throw new Error("Set DEV_SEED_ADMIN_EMAIL and a DEV_SEED_ADMIN_PASSWORD of at least 12 characters to create the development admin.");
  }
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      name: "JURION Super Admin",
      email: adminEmail,
      passwordHash,
      role: ROLES.SUPER_ADMIN,
      status: "active",
      emailVerified: true,
    });
    await Wallet.create({ ownerType: "user", userId: admin._id, availableCredits: 5000 });
    logger.info("seed_admin_created", { email: adminEmail });
  }
  return admin;
}

async function runSeed() {
  await connectDatabase();
  await ensureDefaultTariffsAndPackages();
  await ensureSeedAdmin();
  await disconnectDatabase();
}

if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error("seed_failed", { message: err.message });
      process.exit(1);
    });
}

module.exports = { ensureSeedAdmin, runSeed };

