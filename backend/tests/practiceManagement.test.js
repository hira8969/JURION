const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const User = require("../src/models/User");
const Client = require("../src/models/Client");
const Matter = require("../src/models/Matter");
const Assignment = require("../src/models/Assignment");
const practiceManagementService = require("../src/services/practiceManagementService");
const { ROLES } = require("../src/constants/roles");

process.env.NODE_ENV = "test";

test("advocate client and matter ownership is isolated and student assignments follow review workflow", async (t) => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  t.after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  await Promise.all([User, Client, Matter, Assignment].map((model) => model.init()));
  const [advocate, otherAdvocate, student, otherStudent] = await Promise.all([
    User.create({ name: "Advocate One", email: "advocate-one@example.test", passwordHash: "test", role: ROLES.ADVOCATE }),
    User.create({ name: "Advocate Two", email: "advocate-two@example.test", passwordHash: "test", role: ROLES.ADVOCATE }),
    User.create({ name: "Student One", email: "student-one@example.test", passwordHash: "test", role: ROLES.LAW_STUDENT }),
    User.create({ name: "Student Two", email: "student-two@example.test", passwordHash: "test", role: ROLES.LAW_STUDENT }),
  ]);

  const client = await practiceManagementService.createClient(advocate._id, {
    name: "Client One",
    email: "CLIENT@example.test",
  });
  assert.equal(client.email, "client@example.test");
  assert.equal((await practiceManagementService.listClients(otherAdvocate._id)).length, 0);

  const matter = await practiceManagementService.createMatter(advocate._id, {
    clientId: String(client._id),
    title: "Property dispute",
    caseNumber: "CS/12/2026",
  });
  assert.equal(String(matter.clientId), String(client._id));
  assert.equal((await practiceManagementService.listMatters(otherAdvocate._id)).length, 0);
  await assert.rejects(
    practiceManagementService.createMatter(otherAdvocate._id, {
      clientId: String(client._id),
      title: "Cross-advocate matter",
    }),
    { code: "client_not_found" }
  );
  await assert.rejects(
    practiceManagementService.createClient(advocate._id, {
      name: "Invalid follow-up",
      followUpAt: "not-a-date",
    }),
    { code: "validation_error" }
  );

  const assignment = await practiceManagementService.createAssignment(advocate._id, {
    title: "Research limitation period",
    studentEmail: student.email,
    description: "Find authorities and summarize the applicable limitation period.",
  });
  assert.equal(String(assignment.studentId), String(student._id));
  assert.equal((await practiceManagementService.listAssignments(otherStudent)).length, 0);
  await assert.rejects(
    practiceManagementService.submitAssignment(otherStudent._id, assignment._id, { submission: "Unauthorized submission" }),
    { code: "assignment_not_found" }
  );

  await practiceManagementService.markAssignmentInProgress(student._id, assignment._id);
  await practiceManagementService.submitAssignment(student._id, assignment._id, { submission: "Authorities and summary." });
  let saved = await Assignment.findById(assignment._id).lean();
  assert.equal(saved.status, "submitted");
  assert.equal((await practiceManagementService.listAssignments(advocate)).length, 1);

  await practiceManagementService.reviewAssignment(advocate._id, assignment._id, {
    status: "revision_requested",
    feedback: "Add the relevant statutory section.",
  });
  await practiceManagementService.submitAssignment(student._id, assignment._id, { submission: "Revised authorities, statute, and summary." });
  await practiceManagementService.reviewAssignment(advocate._id, assignment._id, {
    status: "approved",
    feedback: "Approved.",
  });
  saved = await Assignment.findById(assignment._id).lean();
  assert.equal(saved.status, "approved");
  assert.equal(saved.feedback, "Approved.");
});
