const express = require("express");
const researchController = require("../controllers/researchController");
const { authenticate } = require("../middleware/authMiddleware");
const { legalApiLimiter } = require("../middleware/rateLimitMiddleware");

const router = express.Router();

router.use(authenticate);

router.post("/search", legalApiLimiter, researchController.search);
router.get("/search", legalApiLimiter, researchController.search);
router.get("/cases/:cnr", legalApiLimiter, researchController.getEcourtsIndiaCase);
router.get("/history", researchController.getHistory);
router.get("/history/:id", researchController.getHistoryItem);
router.delete("/history/:id", researchController.deleteHistoryItem);
router.get("/saved", researchController.getSavedJudgments);
router.post("/saved", researchController.saveJudgment);
router.delete("/saved/:id", researchController.deleteSavedJudgment);
router.get("/documents/:id", legalApiLimiter, researchController.getDocument);
router.get("/documents/:id/original", legalApiLimiter, researchController.getOriginal);
router.get("/documents/:id/fragments", legalApiLimiter, researchController.getFragments);
router.get("/documents/:id/metadata", legalApiLimiter, researchController.getMetadata);

module.exports = router;

