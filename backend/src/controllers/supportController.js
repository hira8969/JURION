const { v4: uuidv4 } = require("uuid");
const SupportTicket = require("../models/SupportTicket");
const { ADMIN_ROLES } = require("../constants/roles");
const { sendSuccess, AppError } = require("../utils/apiResponse");

async function createTicket(req, res, next) {
  try {
    const allowedCategories = ["general", "billing", "technical", "legal_data", "institution", "account_deletion"];
    const allowedPriorities = ["low", "medium", "high", "urgent"];
    const category = String(req.body.category || "general").trim();
    const priority = String(req.body.priority || "medium").trim();
    const subject = String(req.body.subject || "").trim();
    const description = String(req.body.description || "").trim();

    if (!allowedCategories.includes(category)) {
      throw new AppError("Select a valid support category.", 400, "invalid_ticket_category");
    }
    if (!allowedPriorities.includes(priority)) {
      throw new AppError("Select a valid ticket priority.", 400, "invalid_ticket_priority");
    }
    if (!subject || subject.length > 200) {
      throw new AppError("Subject is required and must be 200 characters or fewer.", 400, "invalid_ticket_subject");
    }
    if (!description || description.length > 4000) {
      throw new AppError("Description is required and must be 4,000 characters or fewer.", 400, "invalid_ticket_description");
    }

    const ticket = await SupportTicket.create({
      ticketNumber: `TKT-${uuidv4().slice(0, 8).toUpperCase()}`,
      userId: req.user._id,
      institutionId: req.user.institutionId || null,
      category,
      priority,
      subject,
      description,
    });
    return sendSuccess(res, { statusCode: 201, message: "Support ticket created.", data: { ticket } });
  } catch (err) {
    return next(err);
  }
}

async function listTickets(req, res, next) {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    const filter = isAdmin ? {} : { userId: req.user._id };
    const tickets = await SupportTicket.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    return sendSuccess(res, { data: { tickets } });
  } catch (err) {
    return next(err);
  }
}

async function replyTicket(req, res, next) {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, userId: req.user._id };
    const ticket = await SupportTicket.findOne(filter);
    if (!ticket) throw new AppError("Ticket not found.", 404, "not_found");

    ticket.replies.push({
      authorId: req.user._id,
      authorRole: req.user.role,
      message: req.body.message,
    });
    if (req.body.status && isAdmin) {
      ticket.status = req.body.status;
    }
    await ticket.save();
    return sendSuccess(res, { message: "Reply added.", data: { ticket } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createTicket, listTickets, replyTicket };

