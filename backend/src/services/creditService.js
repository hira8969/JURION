const CreditTariff = require("../models/CreditTariff");
const CreditPackage = require("../models/CreditPackage");
const creditConfig = require("../config/creditConfig");
const pricingConfig = require("../config/pricingConfig");

async function ensureDefaultTariffsAndPackages() {
  const pkgCount = await CreditPackage.countDocuments();
  if (pkgCount === 0) {
    await CreditPackage.insertMany(pricingConfig.defaultPackages);
  }
  const tariffCount = await CreditTariff.countDocuments();
  if (tariffCount === 0) {
    await CreditTariff.insertMany(creditConfig.defaultTariffs);
  }
}

async function getTariffForOperation(operation) {
  let tariff = await CreditTariff.findOne({ operation, active: true }).lean();
  if (!tariff) {
    const fallback = creditConfig.defaultTariffs.find((t) => t.operation === operation);
    if (fallback) {
      tariff = await CreditTariff.create(fallback);
    }
  }
  return tariff || { operation, label: operation, credits: 5, estimatedInternalCostPaise: 50 };
}

async function listActivePackages() {
  await ensureDefaultTariffsAndPackages();
  return CreditPackage.find({ active: true }).sort({ sortOrder: 1, pricePaise: 1 }).lean();
}

async function listActiveTariffs() {
  await ensureDefaultTariffsAndPackages();
  return CreditTariff.find({ active: true }).sort({ operation: 1 }).lean();
}

module.exports = {
  ensureDefaultTariffsAndPackages,
  getTariffForOperation,
  listActivePackages,
  listActiveTariffs,
};

