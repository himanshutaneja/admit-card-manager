import multer from "multer";
import path from "node:path";

export const upload = multer({ storage: multer.memoryStorage() });

export function extFromUpload(file: Express.Multer.File) {
  const ext = path.extname(file.originalname).toLowerCase();
  return [".jpg", ".jpeg", ".png"].includes(ext) ? ext : ".jpg";
}
