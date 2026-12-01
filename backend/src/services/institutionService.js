const { v4: uuidv4 } = require("uuid");
const Institution = require("../models/Institution");
const Department = require("../models/Department");
const Invitation = require("../models/Invitation");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const Invoice = require("../models/Invoice");
const ResearchHistory = require("../models/ResearchHistory");
const { ROLES, INSTITUTION_ROLES } = require("../constants/roles");
const { sha256, randomToken } = require("../utils/crypto");
const { AppError } = require("../utils/apiResponse");
const { recordAudit } = require("./auditService");

function toSlug(name) {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${uuidv4().slice(0, 6)}`;
}

async function createInstitution({ owner, name, productType, billingEmail, domain = "", gstin = "", billingAddress = "" }) {
  if (owner.institutionId) {
    throw new AppError("User already belongs to an institution.", 409, "already_in_institution");
  }

  const institution = await Institution.create({
    name: name.trim(),
    slug: toSlug(name),
    productType,
    ownerId: owner._id,
    billingEmail: billingEmail || owner.email,
    domain,
    gstin,
    billingAddress,
  });

  await Wallet.create({
    ownerType: "institution",
    institutionId: institution._id,
    availableCredits: 0,
    reservedCredits: 0,
  });

  await User.findByIdAndUpdate(owner._id, {
    institutionId: institution._id,
    role: ROLES.INSTITUTION_OWNER,
  });

  await recordAudit({
    actorId: owner._id,
    actorRole: ROLES.INSTITUTION_OWNER,
    institutionId: institution._id,
    action: "institution.created",
    resourceType: "Institution",
    resourceId: institution._id,
  });

  return institution;
}

async function getInstitutionDetails(institutionId) {
  const institution = await Institution.findById(institutionId).lean();
  if (!institution) throw new AppError("Institution not found.", 404, "not_found");
  const wallet = await Wallet.findOne({ ownerType: "institution", institutionId }).lean();
  const memberCount = await User.countDocuments({ institutionId, status: { $ne: "deleted" } });
  const departmentCount = await Department.countDocuments({ institutionId });
  return { institution, wallet, memberCount, departmentCount };
}

async function listMembers(institutionId) {
  return User.find({ institutionId, status: { $ne: "deleted" } })
    .select("name email role departmentId allocatedCreditsLimit allocatedCreditsUsed status lastLoginAt")
    .populate("departmentId", "name")
    .sort({ createdAt: -1 })
    .lean();
}

async function createDepartment({ institutionId, name, description = "", monthlyCreditBudget = 0 }) {
  return Department.create({ institutionId, name: name.trim(), description, monthlyCreditBudget });
}

async function listDepartments(institutionId) {
  return Department.find({ institutionId }).sort({ name: 1 }).lean();
}

async function inviteMember({ institutionId, invitedBy, email, role, departmentId = null, allocatedCreditsLimit = 0 }) {
  if (!INSTITUTION_ROLES.includes(role)) {
    throw new AppError("Invalid institutional role.", 400, "invalid_role");
  }
  const token = randomToken(24);
  const invitation = await Invitation.create({
    institutionId,
    departmentId: departmentId || null,
    email: email.toLowerCase().trim(),
    role,
    allocatedCreditsLimit,
    tokenHash: sha256(token),
    invitedBy,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return { invitation, inviteToken: token };
}

async function acceptInvitation({ token, user }) {
  const invitation = await Invitation.findOne({
    tokenHash: sha256(token),
    status: "pending",
    expiresAt: { $gt: new Date() },
  });
  if (!invitation) {
    throw new AppError("Invitation is invalid or expired.", 400, "invalid_invitation");
  }

  await User.findByIdAndUpdate(user._id, {
    institutionId: invitation.institutionId,
    departmentId: invitation.departmentId,
    role: invitation.role,
    allocatedCreditsLimit: invitation.allocatedCreditsLimit,
  });

  invitation.status = "accepted";
  invitation.acceptedAt = new Date();
  await invitation.save();

  return invitation;
}

async function updateMemberAllocation({ institutionId, memberId, allocatedCreditsLimit, role, departmentId }) {
  const updates = {};
  if (allocatedCreditsLimit !== undefined) updates.allocatedCreditsLimit = Math.max(0, Number(allocatedCreditsLimit));
  if (role && INSTITUTION_ROLES.includes(role)) updates.role = role;
  if (departmentId !== undefined) updates.departmentId = departmentId || null;

  const member = await User.findOneAndUpdate(
    { _id: memberId, institutionId },
    updates,
    { new: true }
  ).select("-passwordHash");
  if (!member) throw new AppError("Member not found in this institution.", 404, "not_found");
  return member;
}

async function getInstitutionAnalytics(institutionId) {
  const [recentActivity, totalResearch, invoices] = await Promise.all([
    ResearchHistory.find({ institutionId }).sort({ createdAt: -1 }).limit(25).lean(),
    ResearchHistory.countDocuments({ institutionId }),
    Invoice.find({ institutionId }).sort({ issuedAt: -1 }).limit(20).lean(),
  ]);
  return { totalResearch, recentActivity, invoices };
}

module.exports = {
  createInstitution,
  getInstitutionDetails,
  listMembers,
  createDepartment,
  listDepartments,
  inviteMember,
  acceptInvitation,
  updateMemberAllocation,
  getInstitutionAnalytics,
};

