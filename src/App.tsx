import { App as AntApp, Form, Tabs, Typography } from "antd";
import type { UploadRequestOption } from "rc-upload/lib/interface";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Key } from "react";
import { api } from "./api";
import { AppHeader } from "./components/AppHeader";
import { PromoteStudentsModal } from "./components/PromoteStudentsModal";
import { StudentModal } from "./components/StudentModal";
import { GenerateTab } from "./tabs/GenerateTab";
import { ClassesTab } from "./tabs/ClassesTab";
import { SettingsTab } from "./tabs/SettingsTab";
import { StudentsTab } from "./tabs/StudentsTab";
import { SubjectsTab } from "./tabs/SubjectsTab";
import type { ClassSummary, Settings, Student, Subject } from "./types";
import { formatDateText, parseDate, DATE_FORMAT } from "./lib/dates";
import {
  emptyStudentGridFilters,
  settingsToPayload,
  studentPayloadFields,
  subjectToPayload
} from "./lib/formValues";
import type {
  PromoteFormValues,
  SettingsFormValues,
  StudentFormValues,
  StudentGridFilters,
  StudentSearchValues,
  SubjectFormValues
} from "./lib/formValues";
import { settingsToFormValues } from "./lib/mappers";

const { Text } = Typography;

export default function AdmitCardManager() {
  const { message, modal } = AntApp.useApp();
  const [settingsForm] = Form.useForm<SettingsFormValues>();
  const [classForm] = Form.useForm<{ name: string }>();
  const [sectionForm] = Form.useForm<{ className: string; section: string | string[] }>();
  const [studentForm] = Form.useForm<StudentFormValues>();
  const [studentSearchForm] = Form.useForm<StudentSearchValues>();
  const [subjectForm] = Form.useForm<SubjectFormValues>();
  const [promoteForm] = Form.useForm<PromoteFormValues>();
  const [settings, setSettings] = useState<Settings>();
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Key[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<Key[]>([]);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [studentPhoto, setStudentPhoto] = useState<File | null>(null);
  const [studentPhotoPreview, setStudentPhotoPreview] = useState("");
  const studentPhotoPreviewObjectUrl = useRef<string | null>(null);
  const [studentSearch, setStudentSearch] = useState<StudentSearchValues>({});
  const [studentGridFilters, setStudentGridFilters] = useState<StudentGridFilters>(emptyStudentGridFilters);
  const [subjectFilterClass, setSubjectFilterClass] = useState("");
  const [generateClass, setGenerateClass] = useState("");
  const [generateStudentId, setGenerateStudentId] = useState("");

  const headerExamText = [
    String(settings?.exam_title ?? "").trim(),
    String(settings?.session ?? "").trim()
  ].filter(Boolean).join(" ") || "Examination";
  const headerLogoUrl = settings?.logo ? `/api/settings/assets/logo?v=${encodeURIComponent(settings.logo)}` : "";
  const classOptions = useMemo(() => classes.map((item) => ({ label: item.name, value: item.name })), [classes]);
  const generateClassStudents = useMemo(() => students.filter((student) => student.class_name === generateClass), [students, generateClass]);
  const generateStudentOptions = useMemo(() => [
    { label: "All students", value: "" },
    ...generateClassStudents.map((student) => ({
      label: [student.name, student.roll_no ? `Roll ${student.roll_no}` : "", student.admission_no ? `Adm ${student.admission_no}` : ""].filter(Boolean).join(" - "),
      value: String(student.id)
    }))
  ], [generateClassStudents]);
  const filteredSubjects = useMemo(() => (
    subjectFilterClass ? subjects.filter((subject) => subject.class_name === subjectFilterClass) : subjects
  ), [subjects, subjectFilterClass]);
  const hasStudentSearchContext = Boolean(studentSearch.className && studentSearch.section);
  const searchedStudents = useMemo(() => {
    if (!studentSearch.className || !studentSearch.section) return [];
    return students.filter((student) => (
      student.class_name === studentSearch.className
      && student.section === studentSearch.section
    ));
  }, [students, studentSearch]);
  const visibleStudents = useMemo(() => searchedStudents.filter((student) => {
    const includesFilter = (value: string, filter: string) => value.toLowerCase().includes(filter.trim().toLowerCase());
    return includesFilter(student.admission_no, studentGridFilters.admission_no)
      && includesFilter(student.roll_no, studentGridFilters.roll_no)
      && includesFilter(student.name, studentGridFilters.name)
      && includesFilter(student.father_name, studentGridFilters.father_name)
      && includesFilter(student.mother_name, studentGridFilters.mother_name)
      && includesFilter(student.address ?? "", studentGridFilters.address)
      && includesFilter(student.mobile ?? "", studentGridFilters.mobile)
      && includesFilter(formatDateText(student.dob), studentGridFilters.dob)
      && (studentGridFilters.photo === "" || (studentGridFilters.photo === "with" ? Boolean(student.photo) : !student.photo));
  }), [searchedStudents, studentGridFilters]);
  const selectedStudentsInContext = useMemo(() => {
    const ids = new Set(selectedStudentIds.map(Number));
    return visibleStudents.filter((student) => ids.has(student.id));
  }, [visibleStudents, selectedStudentIds]);

  function sectionsFor(className: string) {
    return classes.find((item) => item.name === className)?.sections ?? [];
  }

  function updateStudentGridFilter<K extends keyof StudentGridFilters>(key: K, value: StudentGridFilters[K]) {
    setStudentGridFilters((current) => ({ ...current, [key]: value }));
  }

  function revokeStudentPhotoPreview() {
    if (studentPhotoPreviewObjectUrl.current) {
      URL.revokeObjectURL(studentPhotoPreviewObjectUrl.current);
      studentPhotoPreviewObjectUrl.current = null;
    }
  }

  function clearStudentPhotoSelection() {
    revokeStudentPhotoPreview();
    setStudentPhoto(null);
    setStudentPhotoPreview("");
  }

  function setExistingStudentPhotoPreview(student: Student) {
    revokeStudentPhotoPreview();
    setStudentPhoto(null);
    setStudentPhotoPreview(student.photo ? `/api/students/${student.id}/photo?photo=${encodeURIComponent(student.photo)}` : "");
  }

  function selectStudentPhoto(file: File) {
    revokeStudentPhotoPreview();
    const previewUrl = URL.createObjectURL(file);
    studentPhotoPreviewObjectUrl.current = previewUrl;
    setStudentPhoto(file);
    setStudentPhotoPreview(previewUrl);
    return false;
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [settingsData, classData, studentData, subjectData] = await Promise.all([api.settings(), api.classes(), api.students(), api.subjects()]);
      setSettings(settingsData);
      setClasses(classData);
      setStudents(studentData);
      setSubjects(subjectData);
      settingsForm.setFieldsValue(settingsToFormValues(settingsData));
      if (!generateClass && classData[0]) setGenerateClass(classData[0].name);
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Unable to load data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => () => revokeStudentPhotoPreview(), []);

  useEffect(() => {
    if (classes.length && !classes.some((item) => item.name === generateClass)) setGenerateClass(classes[0].name);
    if (!classes.length) setGenerateClass("");
  }, [classes, generateClass]);

  useEffect(() => {
    if (generateStudentId && !generateClassStudents.some((student) => String(student.id) === generateStudentId)) {
      setGenerateStudentId("");
    }
  }, [generateClassStudents, generateStudentId]);

  useEffect(() => {
    const contextIds = new Set(visibleStudents.map((student) => student.id));
    setSelectedStudentIds((current) => current.filter((id) => contextIds.has(Number(id))));
  }, [visibleStudents]);

  useEffect(() => {
    const visibleSubjectIds = new Set(filteredSubjects.map((subject) => subject.id));
    setSelectedSubjectIds((current) => current.filter((id) => visibleSubjectIds.has(Number(id))));
  }, [filteredSubjects]);

  async function run<T>(action: () => Promise<T>, success: string) {
    setLoading(true);
    try {
      const result = await action();
      message.success(success);
      return result;
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Action failed");
      return undefined;
    } finally {
      setLoading(false);
    }
  }

  async function uploadAsset(kind: "logo" | "principal_signature" | "class_teacher_signature", options: UploadRequestOption) {
    try {
      const next = await api.uploadSettingAsset(kind, options.file as File);
      setSettings(next);
      settingsForm.setFieldsValue(settingsToFormValues(next));
      options.onSuccess?.({}, options.file);
      message.success("Image saved.");
    } catch (error) {
      options.onError?.(error as Error);
      message.error(error instanceof Error ? error.message : "Upload failed");
    }
  }

  async function generatePrintFiles() {
    setLoading(true);
    try {
      const result = await api.generateClassCards(generateClass, generateStudentId);
      modal.success({
        title: "Print file generated",
        content: (
          <div>
            <p>File generated successfully at path:</p>
            <p><Text code>{result.htmlFilePath}</Text></p>
          </div>
        ),
        okText: "OK"
      });
    } catch (error) {
      modal.error({
        title: "Print file generation failed",
        content: error instanceof Error ? error.message : "Unable to generate the print file.",
        okText: "OK"
      });
    } finally {
      setLoading(false);
    }
  }

  function downloadStudentTemplate() {
    const link = document.createElement("a");
    link.href = "/api/students/template";
    link.download = "students_template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function saveSettings(values: SettingsFormValues) {
    const next = await run(() => api.saveSettings(settingsToPayload(values)), "Settings saved.");
    if (next) setSettings(next);
  }

  async function addClass(name: string) {
    const next = await run(() => api.addClass(name), "Class added.");
    if (next) {
      setClasses(next);
      classForm.resetFields();
    }
  }

  async function addSection(className: string, section: string) {
    const next = await run(() => api.addSection(className, section), "Section added.");
    if (next) {
      setClasses(next);
      sectionForm.setFieldValue("section", undefined);
    }
  }

  function deleteClass(record: ClassSummary) {
    const studentCount = students.filter((student) => student.class_name === record.name).length;
    const subjectCount = subjects.filter((subject) => subject.class_name === record.name).length;
    modal.confirm({
      title: "Delete class?",
      content: `Delete Class ${record.name}? This cannot be undone and will remove ${record.sections.length} section(s), ${studentCount} student(s), and ${subjectCount} subject(s).`,
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const next = await api.deleteClasses([record.name]);
        setClasses(next);
        setStudents(await api.students());
        setSubjects(await api.subjects());
      }
    });
  }

  function deleteSection(className: string, section: string) {
    if (!className || !section) {
      message.warning("Select a class and section.");
      return;
    }
    const studentCount = students.filter((student) => student.class_name === className && student.section === section).length;
    modal.confirm({
      title: "Delete section?",
      content: `Delete Section ${section} from Class ${className}? This cannot be undone and will remove ${studentCount} student(s).`,
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const next = await api.deleteSection(className, section);
        setClasses(next);
        setStudents(await api.students());
      }
    });
  }

  function clearStudentSearch() {
    studentSearchForm.resetFields();
    setStudentSearch({});
    setSelectedStudentIds([]);
  }

  function openAddStudent() {
    setEditingStudent(null);
    clearStudentPhotoSelection();
    studentForm.resetFields();
    studentForm.setFieldsValue({
      class_name: studentSearch.className,
      section: studentSearch.section
    });
    setStudentModalOpen(true);
  }

  function openEditStudent(record: Student) {
    setEditingStudent(record);
    setExistingStudentPhotoPreview(record);
    studentForm.setFieldsValue({
      admission_no: record.admission_no,
      roll_no: record.roll_no,
      name: record.name,
      father_name: record.father_name,
      mother_name: record.mother_name,
      address: record.address ?? "",
      mobile: record.mobile ?? "",
      dob: parseDate(record.dob),
      class_name: record.class_name,
      section: record.section
    });
    setStudentModalOpen(true);
  }

  function closeStudentModal() {
    setStudentModalOpen(false);
    setEditingStudent(null);
    clearStudentPhotoSelection();
    studentForm.resetFields();
  }

  async function saveStudent(values: StudentFormValues) {
    const form = new FormData();
    const payload = { ...studentForm.getFieldsValue(true), ...values };
    for (const key of studentPayloadFields) {
      const value = payload[key];
      form.append(key, key === "dob" && dayjs.isDayjs(value) ? value.format(DATE_FORMAT) : String(value ?? ""));
    }
    if (studentPhoto) form.append("photo", studentPhoto);
    const next = await run(() => editingStudent ? api.updateStudent(editingStudent.id, form) : api.addStudent(form), editingStudent ? "Student updated." : "Student added.");
    if (next) {
      setStudents(next);
      setClasses(await api.classes());
      clearStudentPhotoSelection();
      setEditingStudent(null);
      studentForm.resetFields();
      setStudentModalOpen(false);
    }
  }

  async function importStudents(options: UploadRequestOption) {
    try {
      const next = await api.importStudents(options.file as File, studentSearch.className, studentSearch.section);
      setStudents(next);
      setClasses(await api.classes());
      options.onSuccess?.({}, options.file);
      message.success("Students imported.");
    } catch (error) {
      options.onError?.(error as Error);
      message.error(error instanceof Error ? error.message : "Import failed");
    }
  }

  async function assignRollNumbers() {
    const next = await run(() => api.autoRoll(studentSearch.className, studentSearch.section), "Roll numbers assigned.");
    if (next) setStudents(next);
  }

  function deleteSelectedStudents() {
    const ids = selectedStudentsInContext.map((student) => student.id);
    const names = selectedStudentsInContext.map((student) => student.name);
    modal.confirm({
      title: "Delete selected students?",
      content: `Delete ${ids.length} selected student(s)? This cannot be undone.\n\n${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`,
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const next = await api.deleteStudents(ids);
        setStudents(next);
        setSelectedStudentIds([]);
      }
    });
  }

  function promoteStudents(values: PromoteFormValues) {
    const ids = selectedStudentsInContext.map((student) => student.id);
    const names = selectedStudentsInContext.map((student) => student.name);
    modal.confirm({
      title: "Promote selected students?",
      content: `Promote ${ids.length} student(s) to Class ${values.className}, Section ${values.section}?${values.clearRollNo ? " Old roll numbers will be cleared." : ""}\n\n${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`,
      okText: "Promote",
      onOk: async () => {
        const next = await api.promoteStudents(ids, values.className, values.section, values.clearRollNo);
        setStudents(next);
        setPromoteModalOpen(false);
        promoteForm.resetFields();
      }
    });
  }

  async function addSubject(values: SubjectFormValues) {
    const className = String(values.class_name ?? "").trim();
    const subjectName = String(values.subject ?? "").trim();
    const alreadyAdded = subjects.some((subject) => (
      subject.class_name.trim().toLowerCase() === className.toLowerCase()
      && subject.subject.trim().toLowerCase() === subjectName.toLowerCase()
    ));
    if (alreadyAdded) {
      message.warning(`${subjectName} has already been added for Class ${className}.`);
      return;
    }
    const next = await run(() => api.addSubject(subjectToPayload(values)), "Subject added.");
    if (next) {
      setSubjects(next);
      subjectForm.resetFields();
    }
  }

  function deleteSelectedSubjects() {
    modal.confirm({
      title: "Delete selected subjects?",
      content: `Delete ${selectedSubjectIds.length} selected subject schedule row(s)?`,
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const next = await api.deleteSubjects(selectedSubjectIds.map(Number));
        setSubjects(next);
        setSelectedSubjectIds([]);
      }
    });
  }

  return (
    <main className="app-shell">
      <AppHeader logoUrl={headerLogoUrl} examText={headerExamText} />
      <Tabs
        items={[
          { key: "settings", label: "School & Exam", children: <SettingsTab form={settingsForm} settings={settings} onSave={saveSettings} onUploadAsset={uploadAsset} /> },
          {
            key: "classes",
            label: "Classes & Sections",
            children: (
              <ClassesTab
                classForm={classForm}
                sectionForm={sectionForm}
                classes={classes}
                classOptions={classOptions}
                loading={loading}
                sectionsFor={sectionsFor}
                onAddClass={addClass}
                onAddSection={addSection}
                onDeleteClass={deleteClass}
                onDeleteSection={deleteSection}
              />
            )
          },
          {
            key: "students",
            label: "Students",
            children: (
              <StudentsTab
                searchForm={studentSearchForm}
                classOptions={classOptions}
                loading={loading}
                visibleStudents={visibleStudents}
                selectedStudentIds={selectedStudentIds}
                selectedStudentsInContext={selectedStudentsInContext}
                hasSearchContext={hasStudentSearchContext}
                filters={studentGridFilters}
                sectionsFor={sectionsFor}
                onSearch={setStudentSearch}
                onClearSearch={clearStudentSearch}
                onFilterChange={updateStudentGridFilter}
                onClearFilters={() => setStudentGridFilters(emptyStudentGridFilters)}
                onSelectionChange={setSelectedStudentIds}
                onAddStudent={openAddStudent}
                onEditStudent={openEditStudent}
                onDownloadTemplate={downloadStudentTemplate}
                onImportStudents={(options) => void importStudents(options)}
                onPromote={() => setPromoteModalOpen(true)}
                onAutoRoll={() => void assignRollNumbers()}
                onDeleteSelected={deleteSelectedStudents}
              />
            )
          },
          {
            key: "subjects",
            label: "Subjects",
            children: (
              <SubjectsTab
                form={subjectForm}
                classOptions={classOptions}
                loading={loading}
                subjects={filteredSubjects}
                selectedSubjectIds={selectedSubjectIds}
                subjectFilterClass={subjectFilterClass}
                onAddSubject={addSubject}
                onDeleteSelected={deleteSelectedSubjects}
                onFilterClassChange={setSubjectFilterClass}
                onSelectionChange={setSelectedSubjectIds}
              />
            )
          },
          {
            key: "generate",
            label: "Generate / Print",
            children: (
              <GenerateTab
                classOptions={classOptions}
                generateClass={generateClass}
                generateStudentId={generateStudentId}
                studentOptions={generateStudentOptions}
                loading={loading}
                onGenerateClassChange={(className) => {
                  setGenerateClass(className);
                  setGenerateStudentId("");
                }}
                onGenerateStudentChange={setGenerateStudentId}
                onGeneratePrintFiles={() => void generatePrintFiles()}
              />
            )
          }
        ]}
      />
      <StudentModal
        open={studentModalOpen}
        editingStudent={editingStudent}
        form={studentForm}
        photoPreview={studentPhotoPreview}
        classOptions={classOptions}
        sectionsFor={sectionsFor}
        onCancel={closeStudentModal}
        onFinish={(values) => void saveStudent(values)}
        onPhotoSelect={selectStudentPhoto}
      />
      <PromoteStudentsModal
        open={promoteModalOpen}
        form={promoteForm}
        selectedCount={selectedStudentsInContext.length}
        classOptions={classOptions}
        sectionsFor={sectionsFor}
        onCancel={() => setPromoteModalOpen(false)}
        onFinish={promoteStudents}
      />
    </main>
  );
}
