import type { Dayjs } from "dayjs";
import type { Settings, Student, Subject } from "../types";
import { formatDateValue, TIME_FORMAT } from "./dates";

export type SettingsFormValues = Omit<Settings, "exam_start" | "exam_end"> & {
  exam_start?: Dayjs;
  exam_end?: Dayjs;
};

export type StudentFormValues = Omit<Student, "id" | "photo" | "signature" | "dob"> & {
  dob?: Dayjs;
};

export type SubjectFormValues = Omit<Subject, "id" | "exam_date" | "exam_time"> & {
  exam_date?: Dayjs;
  exam_time?: [Dayjs, Dayjs];
};

export type StudentSearchValues = {
  className?: string;
  section?: string;
};

export type PromoteFormValues = {
  className: string;
  section: string;
  clearRollNo: boolean;
};

export type StudentGridFilters = {
  admission_no: string;
  roll_no: string;
  name: string;
  father_name: string;
  mother_name: string;
  address: string;
  mobile: string;
  dob: string;
  photo: "" | "with" | "without";
};

export const emptyStudentGridFilters: StudentGridFilters = {
  admission_no: "",
  roll_no: "",
  name: "",
  father_name: "",
  mother_name: "",
  address: "",
  mobile: "",
  dob: "",
  photo: ""
};

export const studentPayloadFields: Array<keyof StudentFormValues> = [
  "admission_no",
  "roll_no",
  "name",
  "father_name",
  "mother_name",
  "address",
  "mobile",
  "class_name",
  "section",
  "dob"
];

export function settingsToPayload(values: SettingsFormValues): Partial<Settings> {
  return {
    ...values,
    exam_start: formatDateValue(values.exam_start),
    exam_end: formatDateValue(values.exam_end)
  };
}

export function subjectToPayload(values: SubjectFormValues): Omit<Subject, "id"> {
  const [startTime, endTime] = values.exam_time ?? [];
  return {
    ...values,
    exam_date: formatDateValue(values.exam_date),
    exam_time: startTime && endTime ? `${startTime.format(TIME_FORMAT)} - ${endTime.format(TIME_FORMAT)}` : "",
    max_marks: ""
  };
}
