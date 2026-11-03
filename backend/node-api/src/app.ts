import "./env-loader";
import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

// Production-ready CORS handling for Vercel, localhost, and custom domains
const rawCorsOrigins = process.env.CORS_ORIGINS;
const configuredOrigins = rawCorsOrigins
  ? rawCorsOrigins.split(",").map((s) => s.trim())
  : null;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server or non-browser requests
      if (!origin) return callback(null, true);

      // Check configured origins
      if (configuredOrigins) {
        if (configuredOrigins.includes("*") || configuredOrigins.includes(origin)) {
          return callback(null, true);
        }
      }

      // Permissive defaults for local development and Vercel domains
      if (
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:") ||
        origin.endsWith(".vercel.app") ||
        origin.endsWith(".loca.lt")
      ) {
        return callback(null, true);
      }

      if (!configuredOrigins) {
        return callback(null, true);
      }

      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Top-level Health Checks
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "kinectra-node-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "kinectra-node-api",
    timestamp: new Date().toISOString(),
  });
});

// Support both prefixed (/api/*) and rewrite-stripped (/*) routing on Vercel
app.use("/api", router);
app.use(router);

export default app;
