import express from "express";
import fs from "node:fs";
import path from "node:path";
import { PHOTO_DIR, ROOT_DIR, db, ensureSection, listStudents, transaction } from "../db.js";
import { safeFilename } from "../admitCard.js";
import { parseCsv } from "../helpers/csv.js";
import { resolveStoredFilePath, toStoredPath } from "../helpers/files.js";
import { requireText, sendError } from "../helpers/http.js";
import { extFromUpload, upload } from "../helpers/uploads.js";

export const studentsRouter = express.Router();

type StudentImportRow = Record<string, string>;
type ExistingStudentLocation = { id: number; class_name: string; section: string };

function sameClassSection(existing: ExistingStudentLocation, className: string, section: string) {
  return existing.class_name.trim().toLowerCase() === className.trim().toLowerCase()
    && existing.section.trim().toLowerCase() === section.trim().toLowerCase();
}

studentsRouter.get("/", (_req, res) => res.json(listStudents()));

studentsRouter.get("/template", (_req, res) => {
  const templatePath = path.join(ROOT_DIR, "students_template.csv");
  if (!fs.existsSync(templatePath) || !fs.statSync(templatePath).isFile()) {
    res.status(404).json({ error: "Student CSV template not found." });
    return;
  }
  res.download(templatePath, "students_template.csv");
});

studentsRouter.get("/:id/photo", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(404).end();
    return;
  }
  const row = db.prepare("SELECT photo FROM students WHERE id=?").get(id) as { photo: string } | undefined;
  if (!row?.photo) {
    res.status(404).end();
    return;
  }
  const photoPath = resolveStoredFilePath(row.photo, PHOTO_DIR);
  if (!photoPath || !fs.statSync(photoPath).isFile()) {
    res.status(404).end();
    return;
  }
  res.sendFile(photoPath);
});

studentsRouter.post("/", upload.single("photo"), (req, res) => {
  try {
    const admissionNo = requireText(req.body.admission_no, "Admission No.");
    const name = requireText(req.body.name, "Student name");
    const className = requireText(req.body.class_name, "Class");
    const section = requireText(req.body.section, "Section");
    ensureSection(className, section);
    let photo = "";
    if (req.file) {
      const photoPath = path.join(PHOTO_DIR, `${safeFilename(admissionNo)}${extFromUpload(req.file)}`);
      fs.writeFileSync(photoPath, req.file.buffer);
      photo = toStoredPath(photoPath);
    }
    db.prepare(`
      INSERT INTO students(admission_no,roll_no,name,father_name,mother_name,address,mobile,class_name,section,dob,photo)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)
    `).run(admissionNo, req.body.roll_no ?? "", name, req.body.father_name ?? "", req.body.mother_name ?? "", req.body.address ?? "", req.body.mobile ?? "", className, section, req.body.dob ?? "", photo);
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});

studentsRouter.put("/:id", upload.single("photo"), (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new Error("Invalid student.");
    const existing = db.prepare("SELECT photo FROM students WHERE id=?").get(id) as { photo: string } | undefined;
    if (!existing) throw new Error("Student not found.");
    const admissionNo = requireText(req.body.admission_no, "Admission No.");
    const name = requireText(req.body.name, "Student name");
    const className = requireText(req.body.class_name, "Class");
    const section = requireText(req.body.section, "Section");
    ensureSection(className, section);
    let photo = existing.photo ?? "";
    if (req.file) {
      const photoPath = path.join(PHOTO_DIR, `${safeFilename(admissionNo)}${extFromUpload(req.file)}`);
      fs.writeFileSync(photoPath, req.file.buffer);
      photo = toStoredPath(photoPath);
    }
    db.prepare(`
      UPDATE students
      SET admission_no=?,roll_no=?,name=?,father_name=?,mother_name=?,address=?,mobile=?,class_name=?,section=?,dob=?,photo=?
      WHERE id=?
    `).run(admissionNo, req.body.roll_no ?? "", name, req.body.father_name ?? "", req.body.mother_name ?? "", req.body.address ?? "", req.body.mobile ?? "", className, section, req.body.dob ?? "", photo, id);
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});

studentsRouter.post("/import", upload.single("file"), (req, res) => {
  try {
    if (!req.file) throw new Error("CSV file is required.");
    const rows = parseCsv(req.file.buffer.toString("utf8")) as StudentImportRow[];
    const importClassName = String(req.body.class_name ?? "").trim();
    const importSection = String(req.body.section ?? "").trim();
    const required = ["admission_no", "name", "father_name", "mother_name", "address", "dob"];
    if (!importClassName) required.push("class_name");
    if (!importSection) required.push("section");
    if (!rows.length || !required.every((field) => field in rows[0])) throw new Error(`CSV must contain: ${required.join(", ")}`);
    transaction(() => {
      for (const row of rows) {
        const admissionNo = requireText(row.admission_no, "Admission No.");
        const name = requireText(row.name, "Student name");
        const className = requireText(importClassName || row.class_name, "Class");
        const section = requireText(importSection || row.section, "Section");
        const existing = db.prepare("SELECT id,class_name,section FROM students WHERE admission_no=?").get(admissionNo) as ExistingStudentLocation | undefined;
        if (existing) {
          if (!sameClassSection(existing, className, section)) {
            throw new Error(`Admission No. ${admissionNo} already belongs to Class ${existing.class_name}, Section ${existing.section}. It was not imported into Class ${className}, Section ${section}.`);
          }
          db.prepare(`
            UPDATE students
            SET roll_no=?,name=?,father_name=?,mother_name=?,address=?,mobile=?,dob=?
            WHERE id=?
          `).run(row.roll_no ?? "", name, row.father_name ?? "", row.mother_name ?? "", row.address ?? "", row.mobile ?? "", row.dob ?? "", existing.id);
        } else {
          ensureSection(className, section);
          db.prepare(`
            INSERT INTO students(admission_no,roll_no,name,father_name,mother_name,address,mobile,class_name,section,dob)
            VALUES(?,?,?,?,?,?,?,?,?,?)
          `).run(admissionNo, row.roll_no ?? "", name, row.father_name ?? "", row.mother_name ?? "", row.address ?? "", row.mobile ?? "", className, section, row.dob ?? "");
        }
      }
    });
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});

studentsRouter.post("/auto-roll", (req, res) => {
  try {
    const className = String(req.body.class_name ?? "").trim();
    const section = String(req.body.section ?? "").trim();
    const where: string[] = [];
    const params: string[] = [];
    if (className) {
      where.push("class_name=?");
      params.push(className);
    }
    if (section) {
      where.push("section=?");
      params.push(section);
    }
    const sql = `SELECT * FROM students${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY class_name,section,name`;
    const rows = db.prepare(sql).all(...params) as Array<{ id: number; class_name: string; section: string }>;
    const counters = new Map<string, number>();
    transaction(() => {
      for (const student of rows) {
        const key = `${student.class_name.trim()}|${student.section.trim()}`;
        const next = (counters.get(key) ?? 0) + 1;
        counters.set(key, next);
        db.prepare("UPDATE students SET roll_no=? WHERE id=?").run(String(next), student.id);
      }
    });
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});

studentsRouter.post("/promote", (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map((id: unknown) => Number(id)).filter(Number.isFinite) : [];
    const className = requireText(req.body.class_name, "Class");
    const section = requireText(req.body.section, "Section");
    if (!ids.length) throw new Error("Select at least one student.");
    ensureSection(className, section);
    transaction(() => {
      for (const id of ids) {
        if (req.body.clear_roll_no) db.prepare("UPDATE students SET class_name=?,section=?,roll_no='' WHERE id=?").run(className, section, id);
        else db.prepare("UPDATE students SET class_name=?,section=? WHERE id=?").run(className, section, id);
      }
    });
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});

studentsRouter.delete("/", (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map((id: unknown) => Number(id)).filter(Number.isFinite) : [];
    if (!ids.length) throw new Error("Select at least one student.");
    transaction(() => {
      for (const id of ids) db.prepare("DELETE FROM students WHERE id=?").run(id);
    });
    res.json(listStudents());
  } catch (error) {
    sendError(res, error);
  }
});
