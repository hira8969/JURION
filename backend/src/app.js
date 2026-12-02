const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const environment = require("./config/environment");
const corsOptions = require("./config/cors");
const requestIdMiddleware = require("./middleware/requestIdMiddleware");
const { generalLimiter } = require("./middleware/rateLimitMiddleware");
const { sanitizeMiddleware } = require("./middleware/validationMiddleware");
const { notFoundHandler, errorMiddleware } = require("./middleware/errorMiddleware");

const publicRoutes = require("./routes/publicRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const walletRoutes = require("./routes/walletRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const researchRoutes = require("./routes/researchRoutes");
const aiRoutes = require("./routes/aiRoutes");
const practiceManagementRoutes = require("./routes/practiceManagementRoutes");
const institutionRoutes = require("./routes/institutionRoutes");
const adminRoutes = require("./routes/adminRoutes");
const supportRoutes = require("./routes/supportRoutes");

const app = express();

app.set("trust proxy", environment.trustProxy);
app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());
app.use(requestIdMiddleware);
app.use(generalLimiter);

app.use(
  express.json({
    limit: "2mb",
    verify(req, _res, buf) {
      req.rawBody = buf.toString("utf8");
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(sanitizeMiddleware);

const prefix = environment.apiPrefix;

app.use(`${prefix}`, publicRoutes);
app.use(`${prefix}/auth`, authRoutes);
app.use(`${prefix}/users`, userRoutes);
app.use(`${prefix}/wallet`, walletRoutes);
app.use(`${prefix}/payments`, paymentRoutes);
app.use(`${prefix}/research`, researchRoutes);
app.use(`${prefix}/ai`, aiRoutes);
app.use(`${prefix}/practice`, practiceManagementRoutes);
app.use(`${prefix}/institutions`, institutionRoutes);
app.use(`${prefix}/admin`, adminRoutes);
app.use(`${prefix}/support`, supportRoutes);

app.use(notFoundHandler);
app.use(errorMiddleware);

module.exports = app;

