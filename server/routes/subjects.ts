import express from "express";
import { db, ensureClass, listSubjects, transaction } from "../db.js";
import { normalizeDateText } from "../helpers/dates.js";
import { requireText, sendError } from "../helpers/http.js";

export const subjectsRouter = express.Router();

subjectsRouter.get("/", (_req, res) => res.json(listSubjects()));

subjectsRouter.post("/", (req, res) => {
  try {
    const className = requireText(req.body.class_name, "Class");
    const subject = requireText(req.body.subject, "Subject");
    ensureClass(className);
    const existing = db.prepare(`
      SELECT id FROM subjects
      WHERE LOWER(TRIM(class_name))=LOWER(TRIM(?))
      AND LOWER(TRIM(subject))=LOWER(TRIM(?))
    `).get(className, subject) as { id: number } | undefined;
    if (existing) throw new Error(`${subject} has already been added for Class ${className}.`);
    const examDate = normalizeDateText(req.body.exam_date);
    if (examDate) {
      const sameDate = (db.prepare(`
        SELECT subject, exam_date FROM subjects
        WHERE LOWER(TRIM(class_name))=LOWER(TRIM(?))
        AND TRIM(COALESCE(exam_date,''))<>''
      `).all(className) as Array<{ subject: string; exam_date: string }>).find((row) => normalizeDateText(row.exam_date) === examDate);
      if (sameDate) throw new Error(`Class ${className} already has ${sameDate.subject} scheduled on ${examDate}. Use another date.`);
    }
    db.prepare("INSERT INTO subjects(class_name,subject,exam_date,exam_time,max_marks) VALUES(?,?,?,?,?)").run(className, subject, examDate, req.body.exam_time ?? "", "");
    res.json(listSubjects());
  } catch (error) {
    sendError(res, error);
  }
});

subjectsRouter.delete("/", (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map((id: unknown) => Number(id)).filter(Number.isFinite) : [];
    if (!ids.length) throw new Error("Select at least one subject.");
    transaction(() => {
      for (const id of ids) db.prepare("DELETE FROM subjects WHERE id=?").run(id);
    });
    res.json(listSubjects());
  } catch (error) {
    sendError(res, error);
  }
});
