const express = require("express");
const aiController = require("../controllers/aiController");
const { authenticate } = require("../middleware/authMiddleware");
const { uploadDocument } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.use(authenticate);

router.post("/ask", aiController.ask);
router.post("/analyse-document", uploadDocument.single("document"), aiController.analyseDocument);
router.post("/compare-cases", aiController.compareCases);
router.get("/conversations", aiController.listConversations);
router.get("/conversations/:id", aiController.getConversation);

module.exports = router;

