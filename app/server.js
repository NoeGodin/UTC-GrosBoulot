import express from "express";
import swaggerUi from "swagger-ui-express";
import swaggerJSDoc from "swagger-jsdoc";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import {
  organisationController,
  userController,
  offerController,
  jobSheetController,
  candidacyController,
  requestOrganisationController,
  requestRecruiterController,
  analyticsController,
  attachmentController,
    authController
} from "./controllers/index.js";
import analyticsMiddleware from "./middlewares/analytics.middleware.js";
import { logger } from "./utils/logger.js";
import { loadMainPage, makeHtmlId } from "./utils/helpers.js";
import { authMiddleware } from "./middlewares/auth.middleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API Documentation",
      version: "1.0.0",
      description: "Documentation de l'API",
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}`,
      },
    ],
  },
  apis: ["./app/controllers/*.js", "./app/server.js"],
};

const swaggerUiOptions = {
  explorer: true,
};

export const app = express();
const port = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.resolve(__dirname, "views"));

app.use(express.static(path.resolve(__dirname, "public")));

app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(analyticsMiddleware);

app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ message: "Internal server error" });
});

const swaggerSpec = swaggerJSDoc(swaggerOptions);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, swaggerUiOptions),
);

app.use("/organisation", organisationController);
app.use("/offer", offerController);
app.use("/user", userController);
app.use("/jobsheet", jobSheetController);
app.use("/analytics", analyticsController);
app.use("/candidacy", candidacyController);
app.use("/request-organisation", requestOrganisationController);
app.use("/request-recruiter", requestRecruiterController);
app.use("/attachment", attachmentController);
app.use("/auth", authController);

app.get("/", authMiddleware, (req, res) => {
  if (!req.user){
      return res.render("001-login", {
        title: "Connexion",
        userType: 'unregistered',
        error: false,
        success: false,
      });
  }

  loadMainPage(res,  req.user);
});

app.use((req, res) => {
  logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).render("error", {code: null, message: `Page ${req.originalUrl} not found for method: ${req.method}.` });
});

// Rends cette fonction accessible par les templats EJS
app.locals.makeHtmlId = makeHtmlId;

export const server = app.listen(port, () => {
  console.info(`App listening on port ${port}`);
});

process.on("uncaughtException", (error) => {
  logger.error(`Uncaught Exception: ${error.message}`);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
});
