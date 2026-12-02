const express = require("express");
const practiceManagementController = require("../controllers/practiceManagementController");
const { authenticate } = require("../middleware/authMiddleware");
const { requireRoles } = require("../middleware/roleMiddleware");
const { ROLES } = require("../constants/roles");

const router = express.Router();
const advocateOnly = requireRoles(ROLES.ADVOCATE);
const practiceUsers = requireRoles(ROLES.ADVOCATE, ROLES.LAW_STUDENT);

router.use(authenticate);

router.get("/clients", advocateOnly, practiceManagementController.listClients);
router.post("/clients", advocateOnly, practiceManagementController.createClient);
router.patch("/clients/:id", advocateOnly, practiceManagementController.updateClient);

router.get("/matters", advocateOnly, practiceManagementController.listMatters);
router.post("/matters", advocateOnly, practiceManagementController.createMatter);
router.patch("/matters/:id", advocateOnly, practiceManagementController.updateMatter);

router.get("/assignments", practiceUsers, practiceManagementController.listAssignments);
router.post("/assignments", advocateOnly, practiceManagementController.createAssignment);
router.patch("/assignments/:id/progress", requireRoles(ROLES.LAW_STUDENT), practiceManagementController.markAssignmentInProgress);
router.patch("/assignments/:id/submission", requireRoles(ROLES.LAW_STUDENT), practiceManagementController.submitAssignment);
router.patch("/assignments/:id/review", advocateOnly, practiceManagementController.reviewAssignment);

module.exports = router;
