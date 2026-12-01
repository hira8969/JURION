const express = require("express");
const supportController = require("../controllers/supportController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticate);

router.get("/", supportController.listTickets);
router.post("/", supportController.createTicket);
router.post("/:id/reply", supportController.replyTicket);

module.exports = router;

