import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { GENERATED_DIR, ROOT_DIR } from "./db.js";
import { admitCardsRouter } from "./routes/admitCards.js";
import { classesRouter } from "./routes/classes.js";
import { settingsRouter } from "./routes/settings.js";
import { studentsRouter } from "./routes/students.js";
import { subjectsRouter } from "./routes/subjects.js";

const app = express();
const port = Number(process.env.PORT || 5173);
const isProduction = process.env.NODE_ENV === "production";

app.use(express.json({ limit: "10mb" }));
app.use("/generated", express.static(GENERATED_DIR));

app.use("/api/settings", settingsRouter);
app.use("/api/classes", classesRouter);
app.use("/api/students", studentsRouter);
app.use("/api/subjects", subjectsRouter);
app.use("/api/admit-cards", admitCardsRouter);

app.use("/api", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

if (isProduction) {
  const clientDir = path.join(ROOT_DIR, "dist", "client");
  app.use(express.static(clientDir));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDir, "index.html")));
} else {
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      watch: {
        ignored: ["**/generated/**"]
      }
    },
    appType: "custom"
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    try {
      const template = fs.readFileSync(path.join(ROOT_DIR, "index.html"), "utf8");
      const html = await vite.transformIndexHtml(req.originalUrl, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      next(error);
    }
  });
}

app.listen(port, () => {
  console.log(`Admit Card Manager running at http://localhost:${port}`);
});
