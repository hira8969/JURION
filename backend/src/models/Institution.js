const mongoose = require("mongoose");
const { INSTITUTION_PRODUCTS } = require("../constants/roles");

const institutionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    productType: {
      type: String,
      enum: Object.values(INSTITUTION_PRODUCTS),
      required: true,
      index: true,
    },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    domain: { type: String, trim: true, lowercase: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    billingEmail: { type: String, trim: true, lowercase: true, required: true },
    billingAddress: { type: String, trim: true, default: "" },
    seatLimit: { type: Number, default: 25, min: 1 },
    status: { type: String, enum: ["active", "suspended", "pending"], default: "active", index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Institution", institutionSchema);

