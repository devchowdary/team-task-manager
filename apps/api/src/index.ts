import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { errorHandler, HttpError } from "./lib/errors";
import { authRouter } from "./routes/auth";
import { projectsRouter } from "./routes/projects";
import { tasksRouter } from "./routes/tasks";
import { dashboardRouter } from "./routes/dashboard";

const app = express();

const corsOrigin = (process.env.CORS_ORIGIN ?? "").trim();
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow non-browser requests (curl, Postman) that have no Origin.
      if (!origin) return cb(null, true);

      // If CORS_ORIGIN isn't set, allow all origins in dev.
      if (!corsOrigin) return cb(null, true);

      // Always allow localhost in dev to avoid Vite port churn.
      if (/^http:\/\/localhost:\d+$/.test(origin)) return cb(null, true);

      const allowed = new Set(corsOrigin.split(",").map((s) => s.trim()).filter(Boolean));
      return cb(null, allowed.has(origin));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/projects/:projectId/tasks", tasksRouter);

// Serve frontend in production (single Railway service option)
if (process.env.SERVE_WEB === "1") {
  const webDist = path.resolve(__dirname, "../../web/dist");
  app.use(express.static(webDist));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) throw new HttpError(404, "Not found");
    res.sendFile(path.join(webDist, "index.html"));
  });
}

app.use(errorHandler);

const port = Number(process.env.PORT || 8080);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
});

