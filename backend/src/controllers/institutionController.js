const institutionService = require("../services/institutionService");
const { sendSuccess } = require("../utils/apiResponse");

async function createInstitution(req, res, next) {
  try {
    const institution = await institutionService.createInstitution({
      owner: req.user,
      ...req.body,
    });
    return sendSuccess(res, { statusCode: 201, message: "Institution created.", data: { institution } });
  } catch (err) {
    return next(err);
  }
}

async function getInstitution(req, res, next) {
  try {
    const data = await institutionService.getInstitutionDetails(req.params.id);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getMembers(req, res, next) {
  try {
    const members = await institutionService.listMembers(req.params.id);
    return sendSuccess(res, { data: { members } });
  } catch (err) {
    return next(err);
  }
}

async function inviteMember(req, res, next) {
  try {
    const result = await institutionService.inviteMember({
      institutionId: req.params.id,
      invitedBy: req.user._id,
      ...req.body,
    });
    return sendSuccess(res, { statusCode: 201, message: "Invitation created.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function acceptInvitation(req, res, next) {
  try {
    const invitation = await institutionService.acceptInvitation({
      token: req.body.token,
      user: req.user,
    });
    return sendSuccess(res, { message: "Invitation accepted.", data: { invitation } });
  } catch (err) {
    return next(err);
  }
}

async function updateMember(req, res, next) {
  try {
    const member = await institutionService.updateMemberAllocation({
      institutionId: req.params.id,
      memberId: req.params.memberId,
      ...req.body,
    });
    return sendSuccess(res, { message: "Member updated.", data: { member } });
  } catch (err) {
    return next(err);
  }
}

async function getDepartments(req, res, next) {
  try {
    const departments = await institutionService.listDepartments(req.params.id);
    return sendSuccess(res, { data: { departments } });
  } catch (err) {
    return next(err);
  }
}

async function createDepartment(req, res, next) {
  try {
    const department = await institutionService.createDepartment({
      institutionId: req.params.id,
      ...req.body,
    });
    return sendSuccess(res, { statusCode: 201, message: "Department created.", data: { department } });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const analytics = await institutionService.getInstitutionAnalytics(req.params.id);
    return sendSuccess(res, { data: analytics });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createInstitution,
  getInstitution,
  getMembers,
  inviteMember,
  acceptInvitation,
  updateMember,
  getDepartments,
  createDepartment,
  getAnalytics,
};

