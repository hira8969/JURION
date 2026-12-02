const practiceManagementService = require("../services/practiceManagementService");
const { sendSuccess } = require("../utils/apiResponse");

async function listClients(req, res, next) {
  try {
    const clients = await practiceManagementService.listClients(req.user._id);
    return sendSuccess(res, { data: { clients } });
  } catch (err) {
    return next(err);
  }
}

async function createClient(req, res, next) {
  try {
    const client = await practiceManagementService.createClient(req.user._id, req.body);
    return sendSuccess(res, { statusCode: 201, message: "Client created.", data: { client } });
  } catch (err) {
    return next(err);
  }
}

async function updateClient(req, res, next) {
  try {
    const client = await practiceManagementService.updateClient(req.user._id, req.params.id, req.body);
    return sendSuccess(res, { message: "Client updated.", data: { client } });
  } catch (err) {
    return next(err);
  }
}

async function listMatters(req, res, next) {
  try {
    const matters = await practiceManagementService.listMatters(req.user._id);
    return sendSuccess(res, { data: { matters } });
  } catch (err) {
    return next(err);
  }
}

async function createMatter(req, res, next) {
  try {
    const matter = await practiceManagementService.createMatter(req.user._id, req.body);
    return sendSuccess(res, { statusCode: 201, message: "Matter created.", data: { matter } });
  } catch (err) {
    return next(err);
  }
}

async function updateMatter(req, res, next) {
  try {
    const matter = await practiceManagementService.updateMatter(req.user._id, req.params.id, req.body);
    return sendSuccess(res, { message: "Matter updated.", data: { matter } });
  } catch (err) {
    return next(err);
  }
}

async function listAssignments(req, res, next) {
  try {
    const assignments = await practiceManagementService.listAssignments(req.user);
    return sendSuccess(res, { data: { assignments } });
  } catch (err) {
    return next(err);
  }
}

async function createAssignment(req, res, next) {
  try {
    const assignment = await practiceManagementService.createAssignment(req.user._id, req.body);
    return sendSuccess(res, { statusCode: 201, message: "Assignment created.", data: { assignment } });
  } catch (err) {
    return next(err);
  }
}

async function markAssignmentInProgress(req, res, next) {
  try {
    const assignment = await practiceManagementService.markAssignmentInProgress(req.user._id, req.params.id);
    return sendSuccess(res, { message: "Assignment marked in progress.", data: { assignment } });
  } catch (err) {
    return next(err);
  }
}

async function submitAssignment(req, res, next) {
  try {
    const assignment = await practiceManagementService.submitAssignment(req.user._id, req.params.id, req.body);
    return sendSuccess(res, { message: "Assignment submitted for review.", data: { assignment } });
  } catch (err) {
    return next(err);
  }
}

async function reviewAssignment(req, res, next) {
  try {
    const assignment = await practiceManagementService.reviewAssignment(req.user._id, req.params.id, req.body);
    return sendSuccess(res, { message: "Assignment review saved.", data: { assignment } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listClients,
  createClient,
  updateClient,
  listMatters,
  createMatter,
  updateMatter,
  listAssignments,
  createAssignment,
  markAssignmentInProgress,
  submitAssignment,
  reviewAssignment,
};
