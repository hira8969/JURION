const express = require("express");
const institutionController = require("../controllers/institutionController");
const { authenticate } = require("../middleware/authMiddleware");
const { requireRoles, requireInstitutionAccess } = require("../middleware/roleMiddleware");
const { ROLES } = require("../constants/roles");

const router = express.Router();

router.use(authenticate);

router.post("/", institutionController.createInstitution);
router.post("/invitations/accept", institutionController.acceptInvitation);

router.get("/:id", requireInstitutionAccess, institutionController.getInstitution);
router.get("/:id/members", requireInstitutionAccess, institutionController.getMembers);
router.post(
  "/:id/invitations",
  requireInstitutionAccess,
  requireRoles(ROLES.INSTITUTION_OWNER),
  institutionController.inviteMember
);
router.patch(
  "/:id/members/:memberId",
  requireInstitutionAccess,
  requireRoles(ROLES.INSTITUTION_OWNER),
  institutionController.updateMember
);
router.get("/:id/departments", requireInstitutionAccess, institutionController.getDepartments);
router.post(
  "/:id/departments",
  requireInstitutionAccess,
  requireRoles(ROLES.INSTITUTION_OWNER),
  institutionController.createDepartment
);
router.get("/:id/analytics", requireInstitutionAccess, institutionController.getAnalytics);

module.exports = router;

