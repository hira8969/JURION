const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    advocateId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 254 },
    phone: { type: String, trim: true, default: "", maxlength: 40 },
    notes: { type: String, trim: true, default: "", maxlength: 3000 },
    followUpAt: { type: Date, default: null },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

clientSchema.index({ advocateId: 1, updatedAt: -1 });

module.exports = mongoose.model("Client", clientSchema);
