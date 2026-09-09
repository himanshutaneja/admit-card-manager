import fs from "node:fs";
import path from "node:path";
import type { Settings, Student, Subject } from "./db.js";
import { ASSET_DIR, PHOTO_DIR } from "./db.js";
import { resolveStoredFilePath } from "./helpers/files.js";

function esc(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function dataUri(filePath: string, fallbackDir?: string) {
  const resolved = resolveStoredFilePath(filePath, fallbackDir);
  if (!resolved || !fs.existsSync(resolved)) return "";
  const ext = path.extname(resolved).toLowerCase();
  const mime = ext === ".png" ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(resolved).toString("base64")}`;
}

function formatDateText(value: string) {
  const text = String(value ?? "").trim();
  const isoMatch = text.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (isoMatch) return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  const slashMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (slashMatch) return `${slashMatch[1]}-${slashMatch[2]}-${slashMatch[3]}`;
  return text;
}

function parseDateParts(value: string) {
  const text = String(value ?? "").trim();
  const dmy = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmy) return { day: Number(dmy[1]), month: Number(dmy[2]), year: Number(dmy[3]) };
  const ymd = text.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (ymd) return { day: Number(ymd[3]), month: Number(ymd[2]), year: Number(ymd[1]) };
  return undefined;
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

function formatCardDate(value: string, includeWeekday = false) {
  const parts = parseDateParts(value);
  if (!parts) return formatDateText(value);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getUTCDay()];
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][parts.month - 1];
  const day = String(parts.day).padStart(2, "0");
  return `${includeWeekday ? `${weekday}, ` : ""}${day} ${month}, ${parts.year}`;
}

export function safeFilename(value: string) {
  const text = value.trim() || "Class";
  return text.replace(/[^a-z0-9_-]+/gi, "_");
}

export function cardHtml(student: Student, settings: Settings, subjects: Subject[]) {
  const logo = dataUri(settings.logo, ASSET_DIR);
  const photo = dataUri(student.photo, PHOTO_DIR);
  const classSubjects = subjects
    .filter((x) => x.class_name.trim().toLowerCase() === student.class_name.trim().toLowerCase())
    .sort((a, b) => dateSortValue(a.exam_date) - dateSortValue(b.exam_date) || a.id - b.id);
  const subjectRows = classSubjects
    .map((x, index) => `<tr><td>${index + 1}</td><td>${esc(formatCardDate(x.exam_date, true))}</td><td>${esc(x.exam_time)}</td><td>${esc(x.subject)}</td><td></td></tr>`)
    .join("") || "<tr><td colspan='5'>Subject schedule not entered for this class.</td></tr>";
  const logoHtml = logo ? `<img class='logo' src='${logo}'>` : "<div class='logo-placeholder'>SCHOOL<br>LOGO</div>";
  const watermarkHtml = logo ? `<img class='watermark' src='${logo}'>` : "";
  const photoHtml = photo ? `<img class='photo' src='${photo}'>` : "<div class='photo placeholder'>PHOTO</div>";
  const standard = [student.class_name, student.section].filter(Boolean).join(" - ");
  const term = [settings.exam_title, settings.session].filter(Boolean).join(" ");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Admit Card</title>
<style>
@page{size:A4 landscape;margin:6mm}body{font-family:Arial,sans-serif;background:#ddd;margin:0;color:#000}.card{width:99mm;height:136mm;margin:4mm auto;background:white;box-sizing:border-box;border:1px solid #c9c9c9;position:relative;overflow:hidden}.header{height:15mm;background:#ebe9e9;display:flex;align-items:center;padding:1.2mm 2mm;box-sizing:border-box}.logo,.logo-placeholder{width:12mm;height:12mm;object-fit:contain;text-align:center;display:flex;align-items:center;justify-content:center;font-size:5.5px;line-height:1.1}.school{flex:1;text-align:center;line-height:1.12}.school h1{font-size:16px;font-weight:800;letter-spacing:0;margin:0;text-transform:uppercase;line-height:1.05}.school p{margin:.35mm 0;font-size:7.7px}.school .email{font-size:7.2px}.card-body{position:relative;padding:1.8mm 2.2mm 2.5mm}.watermark{position:absolute;width:40mm;height:40mm;object-fit:contain;left:50%;top:24mm;transform:translateX(-50%);opacity:.12;pointer-events:none}.topline{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;font-size:7.5px;font-weight:bold;margin:0 0 1.4mm}.topline h2{font-size:10px;text-decoration:underline;margin:0}.topline .session{text-align:right}.student-area{display:grid;grid-template-columns:1fr 18mm;gap:1.8mm;align-items:start}.student-info{display:grid;grid-template-columns:18mm 1fr 20mm 1fr;font-size:7.5px;row-gap:.6mm}.student-info .label{font-weight:bold}.student-info .value{min-height:3.2mm;border-bottom:1px dashed #333;padding:0 .8mm;line-height:1.15;white-space:normal;overflow-wrap:anywhere;word-break:break-word}.student-info .wide{grid-column:span 3}.photo{width:18mm;height:18mm;border-radius:2mm;object-fit:cover}.placeholder{display:flex;align-items:center;justify-content:center;border:1px solid #333;font-size:6px}.section-title{text-align:center;text-decoration:underline;font-size:10px;font-weight:bold;margin:1.5mm 0 .8mm}.schedule{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7.1px;line-height:1.1}.schedule th,.schedule td{border:1px solid #333;padding:.45mm .6mm;text-align:left;height:3.6mm;overflow-wrap:anywhere;word-break:break-word}.schedule th{text-align:center;font-weight:bold;background:#f6f6f6}.schedule td:first-child,.schedule th:first-child{width:7%;text-align:center}.schedule th:nth-child(2),.schedule td:nth-child(2){width:24%;text-align:center}.schedule th:nth-child(3),.schedule td:nth-child(3){width:24%;text-align:center}.schedule th:nth-child(4),.schedule td:nth-child(4){width:31%;text-align:center;white-space:nowrap;overflow-wrap:normal;word-break:normal}.schedule th:nth-child(5),.schedule td:nth-child(5){width:14%;text-align:center}.instructions-title{text-align:center;text-decoration:underline;font-weight:bold;font-size:7.5px;margin:0}.note{border:1px solid #333;min-height:15mm;max-height:18mm;overflow:hidden;padding:1.2mm;font-size:7.1px;line-height:1.15;white-space:pre-line;overflow-wrap:anywhere;word-break:break-word}.signatures{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm;margin-top:5mm;text-align:center;font-size:7px;font-weight:bold}.signature-line{border-top:1px dotted #333;width:20mm;margin:0 auto .8mm;height:1px}@media print{body{background:white}.card{margin:0}}
</style></head><body><div class="card">
<div class="header">${logoHtml}<div class="school"><h1>${esc(settings.school_name)}</h1><p>${esc(settings.address)}</p>${settings.email ? `<p class="email"><b>Email:</b> ${esc(settings.email)}</p>` : ""}</div></div>
<div class="card-body">${watermarkHtml}
<div class="topline"><div>Term: ${esc(term)}</div><h2>Admit Card</h2><div class="session">Session: ${esc(settings.session)}</div></div>
<div class="student-area"><div class="student-info">
<div class="label">Admission No.</div><div class="value wide">${esc(student.admission_no)}</div>
<div class="label">Student's Name</div><div class="value">${esc(student.name)}</div><div class="label">Father's Name</div><div class="value">${esc(student.father_name)}</div>
<div class="label">Mother's Name</div><div class="value">${esc(student.mother_name)}</div><div class="label">Roll No.</div><div class="value">${esc(student.roll_no)}</div>
<div class="label">Standard</div><div class="value">${esc(standard)}</div><div class="label">DOB</div><div class="value">${esc(formatCardDate(student.dob))}</div>
<div class="label">Address</div><div class="value">${esc(student.address)}</div><div class="label">Mobile No.</div><div class="value">${esc(student.mobile)}</div>
</div><div>${photoHtml}</div></div>
<div class="section-title">Exam Time Table</div>
<table class="schedule"><tr><th>S.No.</th><th>Date</th><th>Time</th><th>Exam</th><th>Invigilator's Sign.</th></tr>${subjectRows}</table>
<div class="instructions-title">Instructions</div><div class="note">${esc(settings.instructions)}</div>
<div class="signatures"><div><div class="signature-line"></div>Student's Sign.</div><div><div class="signature-line"></div>Teacher's Sign.</div><div><div class="signature-line"></div>Principal's Sign.</div></div>
</div>
</div></body></html>`;
}

export function classCardsHtml(students: Student[], settings: Settings, subjects: Subject[]) {
  if (!students.length) return "";
  const sample = cardHtml(students[0], settings, subjects);
  const css = `${sample.split("<style>", 2)[1].split("</style>", 1)[0]}
.cards-print{display:grid;grid-template-columns:repeat(2,139mm);grid-auto-rows:191mm;gap:0 6mm;justify-content:center;align-items:start;padding:0;box-sizing:border-box}.cards-print.single-card-print{grid-template-columns:139mm}.cards-print .card{margin:0;break-inside:avoid;page-break-inside:avoid;transform:scale(1.4);transform-origin:top left}.cards-print .card:nth-child(2n):not(:last-child){break-after:page;page-break-after:always}`;
  const cards = students.map((student) => {
    const html = cardHtml(student, settings, subjects);
    const start = html.indexOf('<div class="card">');
    const end = html.lastIndexOf("</div></body></html>");
    return html.slice(start, end + 6);
  });
  const printClass = students.length === 1 ? "cards-print single-card-print" : "cards-print";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Class Admit Cards</title><style>${css}</style></head><body><main class="${printClass}">${cards.join("")}</main></body></html>`;
}
