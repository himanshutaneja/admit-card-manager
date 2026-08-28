import express from "express";
import fs from "node:fs";
import path from "node:path";
import { ASSET_DIR, getSettings, setSettingAsset, updateSettings } from "../db.js";
import { resolveStoredFilePath, toStoredPath } from "../helpers/files.js";
import { sendError } from "../helpers/http.js";
import { extFromUpload, upload } from "../helpers/uploads.js";

export const settingsRouter = express.Router();

settingsRouter.get("/", (_req, res) => res.json(getSettings()));

settingsRouter.put("/", (req, res) => {
  try {
    updateSettings(req.body);
    res.json(getSettings());
  } catch (error) {
    sendError(res, error);
  }
});

settingsRouter.get("/assets/:kind", (req, res) => {
  const kind = req.params.kind as "logo" | "principal_signature" | "class_teacher_signature";
  if (!["logo", "principal_signature", "class_teacher_signature"].includes(kind)) {
    res.status(404).end();
    return;
  }
  const assetPath = resolveStoredFilePath(String(getSettings()[kind] ?? ""), ASSET_DIR);
  if (!assetPath || !fs.statSync(assetPath).isFile()) {
    res.status(404).end();
    return;
  }
  res.sendFile(assetPath);
});

settingsRouter.post("/assets/:kind", upload.single("file"), (req, res) => {
  try {
    const kind = req.params.kind as "logo" | "principal_signature" | "class_teacher_signature";
    if (!["logo", "principal_signature", "class_teacher_signature"].includes(kind)) throw new Error("Invalid asset type.");
    if (!req.file) throw new Error("Image file is required.");
    const filePath = path.join(ASSET_DIR, `${kind}${extFromUpload(req.file)}`);
    fs.writeFileSync(filePath, req.file.buffer);
    setSettingAsset(kind, toStoredPath(filePath));
    res.json(getSettings());
  } catch (error) {
    sendError(res, error);
  }
});
