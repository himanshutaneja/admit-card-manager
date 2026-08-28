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

export interface ClassSummary {
  name: string;
  sections: string[];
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
}

export interface Subject {
  id: number;
  class_name: string;
  subject: string;
  exam_date: string;
  exam_time: string;
  max_marks?: string;
}

export interface GenerateResult {
  count: number;
  htmlDir: string;
  htmlFilePath: string;
  combinedHtmlUrl: string;
}
