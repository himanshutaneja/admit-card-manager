import path from "node:path";
import fs from "node:fs";
import { ASSET_DIR, PHOTO_DIR, ROOT_DIR } from "../db.js";

export function isWorkspacePath(filePath: string) {
  const rootPath = path.resolve(ROOT_DIR);
  const relativePath = path.relative(rootPath, path.resolve(filePath));
  return relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));
}

export function isInsidePath(parentPath: string, filePath: string) {
  const relativePath = path.relative(path.resolve(parentPath), path.resolve(filePath));
  return relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));
}

export function toStoredPath(filePath: string) {
  return path.relative(ROOT_DIR, filePath);
}

export function resolveStoredFilePath(value: string, fallbackDir?: string) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const primaryPath = path.isAbsolute(text) ? text : path.resolve(ROOT_DIR, text);
  if (isWorkspacePath(primaryPath) && fs.existsSync(primaryPath)) return primaryPath;
  if (fallbackDir) {
    const fallbackPath = path.join(fallbackDir, path.basename(text));
    if (isWorkspacePath(fallbackPath) && fs.existsSync(fallbackPath)) return fallbackPath;
  }
  const assetFallbackPath = path.join(ASSET_DIR, path.basename(text));
  if (isWorkspacePath(assetFallbackPath) && fs.existsSync(assetFallbackPath)) return assetFallbackPath;
  const photoFallbackPath = path.join(PHOTO_DIR, path.basename(text));
  if (isWorkspacePath(photoFallbackPath) && fs.existsSync(photoFallbackPath)) return photoFallbackPath;
  return "";
}
