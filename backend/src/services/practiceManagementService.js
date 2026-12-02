const mongoose = require("mongoose");
const Client = require("../models/Client");
const Matter = require("../models/Matter");
const Assignment = require("../models/Assignment");
const User = require("../models/User");
const { ROLES } = require("../constants/roles");
const { AppError } = require("../utils/apiResponse");

function requireText(value, label, maxLength) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${label} is required.`, 400, "validation_error");
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new AppError(`${label} cannot exceed ${maxLength} characters.`, 400, "validation_error");
  }
  return text;
}

function optionalText(value, label, maxLength) {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new AppError(`${label} must be text.`, 400, "validation_error");
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new AppError(`${label} cannot exceed ${maxLength} characters.`, 400, "validation_error");
  }
  return text;
}

function optionalDate(value, label) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${label} must be a valid date.`, 400, "validation_error");
  }
  return date;
}

function requireObjectId(value, label) {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`${label} is invalid.`, 400, "validation_error");
  }
  return value;
}

function optionalStatus(value, allowed, label) {
  if (value === undefined) return undefined;
  if (!allowed.includes(value)) {
    throw new AppError(`${label} is invalid.`, 400, "validation_error");
  }
  return value;
}

function validateEmail(value, label) {
  const email = requireText(value, label, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(`${label} must be a valid email address.`, 400, "validation_error");
  }
  return email;
}

async function listClients(advocateId) {
  return Client.find({ advocateId }).sort({ updatedAt: -1 }).lean();
}

async function createClient(advocateId, payload) {
  const email = payload.email === undefined || payload.email === "" ? "" : validateEmail(payload.email, "Client email");
  return Client.create({
    advocateId,
    name: requireText(payload.name, "Client name", 120),
    email,
    phone: optionalText(payload.phone ?? "", "Phone", 40),
    notes: optionalText(payload.notes ?? "", "Notes", 3000),
    followUpAt: optionalDate(payload.followUpAt ?? null, "Follow-up date"),
    status: optionalStatus(payload.status ?? "active", ["active", "inactive"], "Client status"),
  });
}

async function updateClient(advocateId, clientId, payload) {
  requireObjectId(clientId, "Client ID");
  const updates = {};
  if (payload.name !== undefined) updates.name = requireText(payload.name, "Client name", 120);
  if (payload.email !== undefined) updates.email = payload.email === "" ? "" : validateEmail(payload.email, "Client email");
  for (const [field, label, max] of [["phone", "Phone", 40], ["notes", "Notes", 3000]]) {
    const value = optionalText(payload[field], label, max);
    if (value !== undefined) updates[field] = value;
  }
  const followUpAt = optionalDate(payload.followUpAt, "Follow-up date");
  if (followUpAt !== undefined) updates.followUpAt = followUpAt;
  const status = optionalStatus(payload.status, ["active", "inactive"], "Client status");
  if (status !== undefined) updates.status = status;
  if (!Object.keys(updates).length) {
    throw new AppError("Provide at least one client field to update.", 400, "validation_error");
  }
  const client = await Client.findOneAndUpdate(
    { _id: clientId, advocateId },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!client) throw new AppError("Client not found.", 404, "client_not_found");
  return client;
}

async function listMatters(advocateId) {
  return Matter.find({ advocateId }).populate("clientId", "name").sort({ updatedAt: -1 }).lean();
}

async function assertOwnedClient(advocateId, clientId) {
  requireObjectId(clientId, "Client");
  const client = await Client.findOne({ _id: clientId, advocateId }).select("_id").lean();
  if (!client) throw new AppError("Client not found.", 404, "client_not_found");
}

async function createMatter(advocateId, payload) {
  const clientId = payload.clientId;
  await assertOwnedClient(advocateId, clientId);
  return Matter.create({
    advocateId,
    clientId,
    title: requireText(payload.title, "Matter title", 160),
    caseNumber: optionalText(payload.caseNumber ?? "", "Case number", 80),
    court: optionalText(payload.court ?? "", "Court", 120),
    status: optionalStatus(payload.status ?? "active", ["active", "pending", "closed"], "Matter status"),
    nextHearingAt: optionalDate(payload.nextHearingAt ?? null, "Next hearing date"),
    notes: optionalText(payload.notes ?? "", "Notes", 3000),
  });
}

async function updateMatter(advocateId, matterId, payload) {
  requireObjectId(matterId, "Matter ID");
  const updates = {};
  if (payload.clientId !== undefined) {
    await assertOwnedClient(advocateId, payload.clientId);
    updates.clientId = payload.clientId;
  }
  if (payload.title !== undefined) updates.title = requireText(payload.title, "Matter title", 160);
  for (const [field, label, max] of [["caseNumber", "Case number", 80], ["court", "Court", 120], ["notes", "Notes", 3000]]) {
    const value = optionalText(payload[field], label, max);
    if (value !== undefined) updates[field] = value;
  }
  const status = optionalStatus(payload.status, ["active", "pending", "closed"], "Matter status");
  if (status !== undefined) updates.status = status;
  const nextHearingAt = optionalDate(payload.nextHearingAt, "Next hearing date");
  if (nextHearingAt !== undefined) updates.nextHearingAt = nextHearingAt;
  if (!Object.keys(updates).length) {
    throw new AppError("Provide at least one matter field to update.", 400, "validation_error");
  }
  const matter = await Matter.findOneAndUpdate(
    { _id: matterId, advocateId },
    { $set: updates },
    { new: true, runValidators: true }
  ).populate("clientId", "name");
  if (!matter) throw new AppError("Matter not found.", 404, "matter_not_found");
  return matter;
}

async function listAssignments(user) {
  const filter = user.role === ROLES.LAW_STUDENT
    ? { studentId: user._id }
    : { advocateId: user._id };
  return Assignment.find(filter)
    .populate("advocateId", "name")
    .populate("studentId", "name email")
    .sort({ dueAt: 1, updatedAt: -1 })
    .lean();
}

async function createAssignment(advocateId, payload) {
  const studentEmail = validateEmail(payload.studentEmail, "Student email");
  const student = await User.findOne({
    email: studentEmail,
    role: ROLES.LAW_STUDENT,
    status: "active",
  }).select("_id").lean();
  if (!student) {
    throw new AppError("No active law-student account matches that email.", 404, "student_not_found");
  }
  return Assignment.create({
    advocateId,
    studentId: student._id,
    title: requireText(payload.title, "Assignment title", 160),
    description: requireText(payload.description, "Assignment instructions", 5000),
    dueAt: optionalDate(payload.dueAt ?? null, "Due date"),
  });
}

async function markAssignmentInProgress(studentId, assignmentId) {
  requireObjectId(assignmentId, "Assignment ID");
  const assignment = await Assignment.findOneAndUpdate(
    { _id: assignmentId, studentId, status: "assigned" },
    { $set: { status: "in_progress" } },
    { new: true, runValidators: true }
  ).populate("advocateId", "name").populate("studentId", "name email");
  if (!assignment) {
    throw new AppError("Assignment not found or it can no longer be started.", 404, "assignment_not_found");
  }
  return assignment;
}

async function submitAssignment(studentId, assignmentId, payload) {
  requireObjectId(assignmentId, "Assignment ID");
  const submission = requireText(payload.submission, "Submission", 10000);
  const assignment = await Assignment.findOneAndUpdate(
    { _id: assignmentId, studentId, status: { $in: ["assigned", "in_progress", "revision_requested"] } },
    { $set: { submission, status: "submitted", feedback: "" } },
    { new: true, runValidators: true }
  ).populate("advocateId", "name").populate("studentId", "name email");
  if (!assignment) {
    throw new AppError("Assignment not found or it cannot be submitted in its current state.", 404, "assignment_not_found");
  }
  return assignment;
}

async function reviewAssignment(advocateId, assignmentId, payload) {
  requireObjectId(assignmentId, "Assignment ID");
  const status = optionalStatus(payload.status, ["approved", "revision_requested"], "Review status");
  if (!status) throw new AppError("Review status is required.", 400, "validation_error");
  const feedback = optionalText(payload.feedback ?? "", "Feedback", 5000);
  const assignment = await Assignment.findOneAndUpdate(
    { _id: assignmentId, advocateId, status: "submitted" },
    { $set: { status, feedback } },
    { new: true, runValidators: true }
  ).populate("advocateId", "name").populate("studentId", "name email");
  if (!assignment) {
    throw new AppError("Assignment not found or it is not awaiting review.", 404, "assignment_not_found");
  }
  return assignment;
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
