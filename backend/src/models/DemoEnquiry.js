const mongoose = require("mongoose");

const demoEnquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: "", trim: true },
    organizationName: { type: String, required: true, trim: true },
    productInterest: {
      type: String,
      enum: ["JURION_TEAMS", "JURION_CAMPUS", "JURION_ENTERPRISE", "GENERAL"],
      default: "GENERAL",
    },
    teamSize: { type: String, default: "" },
    message: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: ["new", "contacted", "demo_scheduled", "closed"], default: "new" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DemoEnquiry", demoEnquirySchema);

