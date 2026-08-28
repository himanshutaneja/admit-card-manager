import express from "express";
import { db, ensureClass, ensureSection, getClasses, getSectionNames, transaction } from "../db.js";
import { requireText, sendError } from "../helpers/http.js";

export const classesRouter = express.Router();

classesRouter.get("/", (_req, res) => res.json(getClasses()));

classesRouter.post("/", (req, res) => {
  try {
    ensureClass(requireText(req.body.name, "Class name"));
    res.json(getClasses());
  } catch (error) {
    sendError(res, error);
  }
});

classesRouter.delete("/", (req, res) => {
  try {
    const names = Array.isArray(req.body.names) ? req.body.names.map((x: unknown) => String(x).trim()).filter(Boolean) : [];
    if (!names.length) throw new Error("Select at least one class.");
    transaction(() => {
      for (const className of names) {
        const classRow = db.prepare("SELECT id FROM classes WHERE name=?").get(className) as { id: number } | undefined;
        if (classRow) db.prepare("DELETE FROM sections WHERE class_id=?").run(classRow.id);
        db.prepare("DELETE FROM students WHERE class_name=?").run(className);
        db.prepare("DELETE FROM subjects WHERE class_name=?").run(className);
        db.prepare("DELETE FROM classes WHERE name=?").run(className);
      }
    });
    res.json(getClasses());
  } catch (error) {
    sendError(res, error);
  }
});

classesRouter.post("/:className/sections", (req, res) => {
  try {
    ensureSection(requireText(req.params.className, "Class"), requireText(req.body.name, "Section"));
    res.json(getClasses());
  } catch (error) {
    sendError(res, error);
  }
});

classesRouter.delete("/:className/sections/:section", (req, res) => {
  try {
    const className = requireText(req.params.className, "Class");
    const section = requireText(req.params.section, "Section");
    const classRow = db.prepare("SELECT id FROM classes WHERE name=?").get(className) as { id: number } | undefined;
    if (classRow) db.prepare("DELETE FROM sections WHERE class_id=? AND name=?").run(classRow.id, section);
    db.prepare("DELETE FROM students WHERE class_name=? AND section=?").run(className, section);
    res.json(getClasses());
  } catch (error) {
    sendError(res, error);
  }
});

classesRouter.get("/:className/sections", (req, res) => res.json(getSectionNames(req.params.className)));
