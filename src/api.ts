import type { ClassSummary, GenerateResult, Settings, Student, Subject } from "./types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: options?.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...options
  });
  const contentType = response.headers.get("content-type") ?? "";
  const text = await response.text();
  const json = contentType.includes("application/json") && text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    throw new Error(json?.error || text || "Request failed");
  }
  if (!contentType.includes("application/json")) {
    throw new Error("Server returned an unexpected response. Please restart the app server and try again.");
  }
  return json as T;
}

export const api = {
  settings: () => request<Settings>("/api/settings"),
  saveSettings: (data: Partial<Settings>) => request<Settings>("/api/settings", { method: "PUT", body: JSON.stringify(data) }),
  uploadSettingAsset: (kind: "logo" | "principal_signature" | "class_teacher_signature", file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Settings>(`/api/settings/assets/${kind}`, { method: "POST", body: form });
  },
  classes: () => request<ClassSummary[]>("/api/classes"),
  addClass: (name: string) => request<ClassSummary[]>("/api/classes", { method: "POST", body: JSON.stringify({ name }) }),
  addSection: (className: string, name: string) => request<ClassSummary[]>(`/api/classes/${encodeURIComponent(className)}/sections`, { method: "POST", body: JSON.stringify({ name }) }),
  deleteClasses: (names: string[]) => request<ClassSummary[]>("/api/classes", { method: "DELETE", body: JSON.stringify({ names }) }),
  deleteSection: (className: string, section: string) => request<ClassSummary[]>(`/api/classes/${encodeURIComponent(className)}/sections/${encodeURIComponent(section)}`, { method: "DELETE" }),
  students: () => request<Student[]>("/api/students"),
  addStudent: (data: FormData) => request<Student[]>("/api/students", { method: "POST", body: data }),
  updateStudent: (id: number, data: FormData) => request<Student[]>(`/api/students/${id}`, { method: "PUT", body: data }),
  importStudents: (file: File, className?: string, section?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (className) form.append("class_name", className);
    if (section) form.append("section", section);
    return request<Student[]>("/api/students/import", { method: "POST", body: form });
  },
  autoRoll: (className?: string, section?: string) => request<Student[]>("/api/students/auto-roll", { method: "POST", body: JSON.stringify({ class_name: className, section }) }),
  promoteStudents: (ids: number[], className: string, section: string, clearRollNo: boolean) =>
    request<Student[]>("/api/students/promote", { method: "POST", body: JSON.stringify({ ids, class_name: className, section, clear_roll_no: clearRollNo }) }),
  deleteStudents: (ids: number[]) => request<Student[]>("/api/students", { method: "DELETE", body: JSON.stringify({ ids }) }),
  subjects: () => request<Subject[]>("/api/subjects"),
  addSubject: (data: Omit<Subject, "id">) => request<Subject[]>("/api/subjects", { method: "POST", body: JSON.stringify(data) }),
  deleteSubjects: (ids: number[]) => request<Subject[]>("/api/subjects", { method: "DELETE", body: JSON.stringify({ ids }) }),
  generateClassCards: (className: string, studentId?: string) => request<GenerateResult>("/api/admit-cards/generate", { method: "POST", body: JSON.stringify({ className, studentId }) })
};
