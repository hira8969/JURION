const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

process.env.NODE_ENV = "test";
process.env.AI_PROVIDER = "sandbox";
process.env.JURION_ENABLE_LEGAL_API = "false";

const User = require("../src/models/User");
const Wallet = require("../src/models/Wallet");
const WalletTransaction = require("../src/models/WalletTransaction");
const CreditReservation = require("../src/models/CreditReservation");
const CreditTariff = require("../src/models/CreditTariff");
const AIConversation = require("../src/models/AIConversation");
const ResearchHistory = require("../src/models/ResearchHistory");
const researchService = require("../src/services/researchService");
const environment = require("../src/config/environment");

test("judgment analysis reserves and settles 30 once, releases failures, and session reads are free", async (t) => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  t.after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  await CreditTariff.create({ operation: "judgment_analysis", label: "Judgment Analysis", credits: 30 });
  const user = await User.create({
    name: "Credit Test",
    email: "credit-test@example.test",
    passwordHash: "test-hash",
  });
  const wallet = await Wallet.create({ ownerType: "user", userId: user._id, availableCredits: 100 });
  const query = "Analyze the Supreme Court judgment on Article 21 privacy rights and due process";
  const documentText = ("The Supreme Court considered Article 21 and the right to privacy. The judgment records the facts, issues, submissions, and the Court's reasoning on due process. ").repeat(8);
  const requestKey = "judgment-analysis-success-30";

  const first = await researchService.performAIResearch({
    user,
    mode: "judgment_analysis",
    query,
    documentText,
    idempotencyKey: requestKey,
  });
  assert.equal(first.creditsCharged, 30);
  assert.equal(String(first.conversationId).length > 0, true);

  let currentWallet = await Wallet.findById(wallet._id).lean();
  assert.equal(currentWallet.availableCredits, 70);
  assert.equal(currentWallet.reservedCredits, 0);
  assert.equal(currentWallet.lifetimeConsumedCredits, 30);
  const reservation = await CreditReservation.findOne({ userId: user._id, operation: "judgment_analysis" }).lean();
  assert.equal(reservation.reservedCredits, 30);
  assert.equal(reservation.settledCredits, 30);
  assert.equal(reservation.status, "settled");
  const successfulTransactions = await WalletTransaction.find({ walletId: wallet._id }).sort({ createdAt: 1 }).lean();
  assert.deepEqual(
    successfulTransactions.map((txn) => txn.type),
    ["reserve", "settle"]
  );
  assert.equal(new Set(successfulTransactions.map((txn) => txn.transactionId)).size, 2);
  const history = await ResearchHistory.findOne({ userId: user._id, type: "judgment_analysis" }).lean();
  assert.equal(history.creditsCharged, 30);
  const conversation = await AIConversation.findById(first.conversationId).lean();
  assert.equal(conversation.totalCreditsUsed, 30);

  const replay = await researchService.performAIResearch({
    user,
    mode: "judgment_analysis",
    query,
    documentText,
    idempotencyKey: requestKey,
  });
  assert.equal(String(replay.conversationId), String(first.conversationId));
  assert.equal(await WalletTransaction.countDocuments({ walletId: wallet._id }), 2);
  assert.equal(await AIConversation.countDocuments({ userId: user._id }), 1);

  const beforeReadTransactions = await WalletTransaction.countDocuments({ walletId: wallet._id });
  const viewedSession = await AIConversation.findOne({ _id: replay.conversationId, userId: user._id }).lean();
  assert.ok(viewedSession);
  assert.equal(await WalletTransaction.countDocuments({ walletId: wallet._id }), beforeReadTransactions);

  const originalProvider = environment.ai.provider;
  environment.ai.provider = "unsupported-test-provider";
  await assert.rejects(
    researchService.performAIResearch({
      user,
      mode: "judgment_analysis",
      query,
      documentText,
      idempotencyKey: "judgment-analysis-provider-failure",
    }),
    /not implemented/i
  );
  environment.ai.provider = originalProvider;
  currentWallet = await Wallet.findById(wallet._id).lean();
  assert.equal(currentWallet.availableCredits, 70);
  assert.equal(currentWallet.reservedCredits, 0);
  const failedReservation = await CreditReservation.findOne({ idempotencyKey: `ai:judgment_analysis:${user._id}:judgment-analysis-provider-failure` }).lean();
  assert.equal(failedReservation.reservedCredits, 30);
  assert.equal(failedReservation.status, "released");

  const abortController = new AbortController();
  abortController.abort();
  await assert.rejects(
    researchService.performAIResearch({
      user,
      mode: "judgment_analysis",
      query,
      documentText,
      idempotencyKey: "judgment-analysis-cancelled",
      signal: abortController.signal,
    }),
    /cancelled/i
  );
  currentWallet = await Wallet.findById(wallet._id).lean();
  assert.equal(currentWallet.availableCredits, 70);
  assert.equal(currentWallet.reservedCredits, 0);
  const cancelledReservation = await CreditReservation.findOne({ idempotencyKey: `ai:judgment_analysis:${user._id}:judgment-analysis-cancelled` }).lean();
  assert.equal(cancelledReservation.reservedCredits, 30);
  assert.equal(cancelledReservation.status, "released");
  assert.equal(await WalletTransaction.countDocuments({ walletId: wallet._id, type: "release" }), 2);

  const historyRecord = await ResearchHistory.findOne({ userId: user._id, idempotencyKey: requestKey }).lean();
  const transactionsBeforeDelete = await WalletTransaction.countDocuments({ walletId: wallet._id });
  assert.equal(await researchService.removeResearchHistory(new mongoose.Types.ObjectId(), historyRecord._id), null);
  assert.ok(await researchService.removeResearchHistory(user._id, historyRecord._id));
  assert.equal(await WalletTransaction.countDocuments({ walletId: wallet._id }), transactionsBeforeDelete);
  assert.ok(await AIConversation.findById(first.conversationId));
});
