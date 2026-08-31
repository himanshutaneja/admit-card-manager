import express from "express";
import fs from "node:fs";
import path from "node:path";
import { GENERATED_DIR, getClassStudents, getClassSubjects, getSettings } from "../db.js";
import { classCardsHtml, safeFilename } from "../admitCard.js";
import { isInsidePath } from "../helpers/files.js";
import { requireText, sendError } from "../helpers/http.js";

export const admitCardsRouter = express.Router();

function selectedStudentsForRequest(className: string, studentId: unknown) {
  const students = getClassStudents(className);
  const idText = String(studentId ?? "").trim();
  if (!idText) return students;

  const id = Number(idText);
  if (!Number.isInteger(id) || id <= 0) throw new Error("Select a valid student.");
  const student = students.find((item) => item.id === id);
  if (!student) throw new Error("The selected student was not found in the selected class.");
  return [student];
}

admitCardsRouter.get("/preview", (req, res) => {
  try {
    const className = requireText(req.query.className, "Class");
    const students = selectedStudentsForRequest(className, req.query.studentId);
    if (!students.length) throw new Error("No students found for the selected class.");
    res.type("html").send(classCardsHtml(students, getSettings(), getClassSubjects(className)));
  } catch (error) {
    sendError(res, error);
  }
});

admitCardsRouter.post("/generate", (req, res) => {
  try {
    const className = requireText(req.body.className, "Class");
    const students = selectedStudentsForRequest(className, req.body.studentId);
    if (!students.length) throw new Error("No students found for the selected class.");
    const settings = getSettings();
    const subjects = getClassSubjects(className);
    const slug = safeFilename(className);
    const studentSlug = students.length === 1 ? safeFilename(`${students[0].name}_${students[0].admission_no || students[0].id}`) : "";
    const htmlDir = path.join(GENERATED_DIR, "HTML_Admit_Cards", slug);
    const pdfRoot = path.join(GENERATED_DIR, "PDF_Admit_Cards");
    const stalePdfDir = path.join(pdfRoot, slug);
    fs.mkdirSync(htmlDir, { recursive: true });
    if (isInsidePath(GENERATED_DIR, stalePdfDir) && fs.existsSync(stalePdfDir)) {
      fs.rmSync(stalePdfDir, { recursive: true, force: true });
    }
    if (isInsidePath(GENERATED_DIR, pdfRoot) && fs.existsSync(pdfRoot) && fs.readdirSync(pdfRoot).length === 0) {
      fs.rmdirSync(pdfRoot);
    }
    for (const item of fs.readdirSync(htmlDir, { withFileTypes: true })) {
      const itemPath = path.join(htmlDir, item.name);
      if (item.isFile() && /^Admit_Card_.*\.html$/i.test(item.name) && isInsidePath(htmlDir, itemPath)) {
        fs.rmSync(itemPath);
      }
    }
    const combinedHtmlPath = path.join(htmlDir, studentSlug ? `Admit_Card_${studentSlug}.html` : `Admit_Cards_Class_${slug}.html`);
    const combinedHtmlFileName = path.basename(combinedHtmlPath);
    fs.writeFileSync(combinedHtmlPath, classCardsHtml(students, settings, subjects), "utf8");
    res.json({
      count: students.length,
      htmlDir,
      htmlFilePath: combinedHtmlPath,
      combinedHtmlUrl: `/generated/HTML_Admit_Cards/${slug}/${combinedHtmlFileName}`
    });
  } catch (error) {
    sendError(res, error);
  }
});
