import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const RUNTIME_DIR = __dirname;
export const ROOT_DIR = path.resolve(__dirname, "..");
export const DB_PATH = path.join(ROOT_DIR, "school_admit_cards.db");
export const ASSET_DIR = path.join(ROOT_DIR, "assets");
export const PHOTO_DIR = path.join(ASSET_DIR, "photos");
export const GENERATED_DIR = path.join(RUNTIME_DIR, "generated");

fs.mkdirSync(PHOTO_DIR, { recursive: true });
fs.mkdirSync(GENERATED_DIR, { recursive: true });

export interface Settings {
  id: number;
  school_name: string;
  address: string;
  phone: string;
  email: string;
  logo: string;
  principal_signature: string;
  class_teacher_signature: string;
  exam_title: string;
  session: string;
  exam_start: string;
  exam_end: string;
  instructions: string;
}

export interface Student {
  id: number;
  admission_no: string;
  roll_no: string;
  name: string;
  father_name: string;
  mother_name: string;
  address: string;
  mobile: string;
  class_name: string;
  section: string;
  dob: string;
  photo: string;
  signature: string;
}

export interface Subject {
  id: number;
  class_name: string;
  subject: string;
  exam_date: string;
  exam_time: string;
  max_marks: string;
}

export const db = new DatabaseSync(DB_PATH);

const schema = `
CREATE TABLE IF NOT EXISTS settings(
 id INTEGER PRIMARY KEY CHECK(id=1),
 school_name TEXT DEFAULT 'Jyoti Vidyapeeth Sonepat',
 address TEXT DEFAULT 'Near Old D.C. Office, ITI Chowk, Sonepat',
 phone TEXT DEFAULT '+91 99960 55755',
 email TEXT DEFAULT 'jyotividyapeeth@gmail.com',
 logo TEXT DEFAULT '',
 principal_signature TEXT DEFAULT '',
 class_teacher_signature TEXT DEFAULT '',
 exam_title TEXT DEFAULT 'Half Yearly Examination',
 session TEXT DEFAULT '2026-27',
 exam_start TEXT DEFAULT '',
 exam_end TEXT DEFAULT '',
 instructions TEXT DEFAULT 'Bring this admit card on every examination day. Follow all examination rules.'
);
CREATE TABLE IF NOT EXISTS students(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 admission_no TEXT UNIQUE NOT NULL,
 roll_no TEXT,
 name TEXT NOT NULL,
 father_name TEXT,
 mother_name TEXT,
 address TEXT DEFAULT '',
 mobile TEXT DEFAULT '',
 class_name TEXT,
 section TEXT,
 dob TEXT,
 photo TEXT,
 signature TEXT
);
CREATE TABLE IF NOT EXISTS classes(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS sections(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 class_id INTEGER NOT NULL,
 name TEXT NOT NULL,
 UNIQUE(class_id,name),
 FOREIGN KEY(class_id) REFERENCES classes(id)
);
CREATE TABLE IF NOT EXISTS subjects(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 class_name TEXT NOT NULL,
 subject TEXT NOT NULL,
 exam_date TEXT,
 exam_time TEXT,
 max_marks TEXT
);
CREATE INDEX IF NOT EXISTS idx_students_class_section ON students(class_name, section);
CREATE INDEX IF NOT EXISTS idx_subjects_class_name ON subjects(class_name);
CREATE INDEX IF NOT EXISTS idx_sections_class_id ON sections(class_id);
`;

db.exec(schema);
const studentTableColumns = db.prepare("PRAGMA table_info(students)").all() as Array<{ name: string }>;
if (!studentTableColumns.some((column) => column.name === "address")) {
  db.exec("ALTER TABLE students ADD COLUMN address TEXT DEFAULT ''");
}
if (!studentTableColumns.some((column) => column.name === "mobile")) {
  db.exec("ALTER TABLE students ADD COLUMN mobile TEXT DEFAULT ''");
}
if ((db.prepare("SELECT COUNT(*) AS count FROM settings").get() as { count: number }).count === 0) {
  db.prepare("INSERT INTO settings(id) VALUES(1)").run();
}

export function transaction<T>(callback: () => T): T {
  db.exec("BEGIN");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function ensureClass(className: string): number | null {
  const name = className.trim();
  if (!name) return null;
  db.prepare("INSERT OR IGNORE INTO classes(name) VALUES(?)").run(name);
  return (db.prepare("SELECT id FROM classes WHERE name=?").get(name) as { id: number }).id;
}

export function ensureSection(className: string, section: string): number | null {
  const name = section.trim();
  const classId = ensureClass(className);
  if (!classId || !name) return null;
  db.prepare("INSERT OR IGNORE INTO sections(class_id,name) VALUES(?,?)").run(classId, name);
  return (db.prepare("SELECT id FROM sections WHERE class_id=? AND name=?").get(classId, name) as { id: number }).id;
}

export function migrateExistingData() {
  transaction(() => {
    for (const row of db.prepare("SELECT DISTINCT class_name FROM students WHERE TRIM(COALESCE(class_name,''))<>''").all() as Array<{ class_name: string }>) {
      ensureClass(row.class_name);
    }
    for (const row of db.prepare("SELECT DISTINCT class_name,section FROM students WHERE TRIM(COALESCE(class_name,''))<>'' AND TRIM(COALESCE(section,''))<>''").all() as Array<{ class_name: string; section: string }>) {
      ensureSection(row.class_name, row.section);
    }
    for (const row of db.prepare("SELECT DISTINCT class_name FROM subjects WHERE TRIM(COALESCE(class_name,''))<>''").all() as Array<{ class_name: string }>) {
      ensureClass(row.class_name);
    }
  });
  db.exec("PRAGMA optimize");
}

migrateExistingData();

export function getSettings(): Settings {
  return db.prepare("SELECT * FROM settings WHERE id=1").get() as unknown as Settings;
}

export function updateSettings(data: Partial<Settings>) {
  const fields = ["school_name", "address", "phone", "email", "exam_title", "session", "exam_start", "exam_end", "instructions"];
  const values = fields.map((field) => String(data[field as keyof Settings] ?? ""));
  db.prepare(`UPDATE settings SET ${fields.map((field) => `${field}=?`).join(",")} WHERE id=1`).run(...values);
}

export function setSettingAsset(kind: "logo" | "principal_signature" | "class_teacher_signature", filePath: string) {
  db.prepare(`UPDATE settings SET ${kind}=? WHERE id=1`).run(filePath);
}

export function getClassNames(): string[] {
  return (db.prepare("SELECT name FROM classes ORDER BY name COLLATE NOCASE").all() as Array<{ name: string }>).map((x) => x.name);
}

export function getSectionNames(className: string): string[] {
  return (db.prepare(`
    SELECT s.name FROM sections s JOIN classes c ON c.id=s.class_id
    WHERE c.name=? ORDER BY s.name COLLATE NOCASE
  `).all(className) as Array<{ name: string }>).map((x) => x.name);
}

export function getClasses() {
  return getClassNames().map((name) => ({ name, sections: getSectionNames(name) }));
}

function dateSortValue(value: string | undefined): number {
  const text = String(value ?? "").trim();
  if (!text) return Number.NEGATIVE_INFINITY;

  const dmy = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    return Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])).valueOf();
  }

  const ymd = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) {
    return Date.UTC(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3])).valueOf();
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? Number.NEGATIVE_INFINITY : parsed.getTime();
}

export function listStudents(): Student[] {
  return db.prepare("SELECT * FROM students ORDER BY class_name,section,CAST(roll_no AS INTEGER),roll_no,name").all() as unknown as Student[];
}

export function listSubjects(): Subject[] {
  return (db.prepare("SELECT * FROM subjects").all() as unknown as Subject[]).sort((a, b) => {
    const classCompare = a.class_name.localeCompare(b.class_name, undefined, { sensitivity: "base" });
    if (classCompare !== 0) return classCompare;
    return dateSortValue(a.exam_date) - dateSortValue(b.exam_date) || a.id - b.id;
  });
}

export function getClassStudents(className: string): Student[] {
  return db.prepare("SELECT * FROM students WHERE class_name=? ORDER BY section,CAST(roll_no AS INTEGER),roll_no,name").all(className) as unknown as Student[];
}

export function getClassSubjects(className: string): Subject[] {
  return (db.prepare("SELECT * FROM subjects WHERE class_name=?").all(className) as unknown as Subject[]).sort((a, b) => {
    return dateSortValue(a.exam_date) - dateSortValue(b.exam_date) || a.id - b.id;
  });
}
