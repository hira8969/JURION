const { v4: uuidv4 } = require("uuid");
const Invoice = require("../models/Invoice");
const paymentConfig = require("../config/paymentConfig");

async function generateInvoice({ payment, user, pkg }) {
  const existing = await Invoice.findOne({ paymentId: payment._id });
  if (existing) return existing;

  const invoiceNumber = `${paymentConfig.invoicePrefix}${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;
  return Invoice.create({
    invoiceNumber,
    paymentId: payment._id,
    userId: user._id,
    institutionId: payment.institutionId || null,
    billingName: user.name,
    billingEmail: user.email,
    lineItems: [
      {
        description: `JURION ${pkg.name} Credit Pack (${payment.creditsToGrant} credits)`,
        quantity: 1,
        unitPricePaise: payment.subtotalPaise,
        totalPaise: payment.subtotalPaise,
      },
    ],
    subtotalPaise: payment.subtotalPaise,
    discountPaise: payment.discountPaise,
    taxPaise: payment.taxPaise,
    totalPaise: payment.amountPaise,
    currency: payment.currency,
  });
}

async function listUserInvoices(userId) {
  return Invoice.find({ userId }).sort({ issuedAt: -1 }).lean();
}

module.exports = { generateInvoice, listUserInvoices };

