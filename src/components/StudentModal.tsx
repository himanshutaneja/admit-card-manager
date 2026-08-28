import { CameraOutlined } from "@ant-design/icons";
import { Avatar, Button, DatePicker, Form, Input, Modal, Select, Upload } from "antd";
import type { FormInstance } from "antd";
import type { ClassSummary, Student } from "../types";
import { DATE_FORMAT } from "../lib/dates";
import type { StudentFormValues } from "../lib/formValues";

type StudentModalProps = {
  open: boolean;
  editingStudent: Student | null;
  form: FormInstance<StudentFormValues>;
  photoPreview: string;
  classOptions: Array<{ label: string; value: string }>;
  sectionsFor: (className: string) => ClassSummary["sections"];
  onCancel: () => void;
  onFinish: (values: StudentFormValues) => void | Promise<void>;
  onPhotoSelect: (file: File) => boolean;
};

export function StudentModal({
  open,
  editingStudent,
  form,
  photoPreview,
  classOptions,
  sectionsFor,
  onCancel,
  onFinish,
  onPhotoSelect
}: StudentModalProps) {
  return (
    <Modal width={760} title={editingStudent ? "Edit Student" : "Add Student"} open={open} onCancel={onCancel} onOk={() => form.submit()} okText="Save">
      <Form form={form} layout="vertical" className="student-form" onFinish={onFinish}>
        <div className="student-form-grid">
          <Form.Item className="student-field-admission" name="admission_no" label="Admission No." rules={[{ required: true, message: "Admission No. is required" }]}><Input /></Form.Item>
          <div className="student-photo-editor">
            <Avatar size={112} src={photoPreview || undefined} />
            <Upload beforeUpload={onPhotoSelect} showUploadList={false} maxCount={1} accept="image/png,image/jpeg">
              <Button
                type="primary"
                shape="circle"
                icon={<CameraOutlined />}
                aria-label="Upload student photo"
                className="student-photo-camera"
              />
            </Upload>
          </div>
          <Form.Item className="student-field-roll" name="roll_no" label="Roll No."><Input /></Form.Item>
          <Form.Item className="student-field-name" name="name" label="Name" rules={[{ required: true, message: "Name is required" }]}><Input /></Form.Item>
          <Form.Item className="student-field-dob" name="dob" label="DOB" rules={[{ required: true, message: "DOB is required" }]}><DatePicker format={DATE_FORMAT} className="full-width" /></Form.Item>
          <Form.Item className="student-field-father" name="father_name" label="Father's Name" rules={[{ required: true, message: "Father's Name is required" }]}><Input /></Form.Item>
          <Form.Item className="student-field-mother" name="mother_name" label="Mother's Name" rules={[{ required: true, message: "Mother's Name is required" }]}><Input /></Form.Item>
          <Form.Item className="student-field-address" name="address" label="Address" rules={[{ required: true, message: "Address is required" }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item className="student-field-mobile" name="mobile" label="Mobile No."><Input /></Form.Item>
          <Form.Item className="student-field-class" name="class_name" label="Class" rules={[{ required: true, message: "Class is required" }]}><Select disabled options={classOptions} /></Form.Item>
          <Form.Item noStyle shouldUpdate>
            {() => (
              <Form.Item className="student-field-section" name="section" label="Section" rules={[{ required: true, message: "Section is required" }]}>
                <Select disabled options={sectionsFor(form.getFieldValue("class_name")).map((section) => ({ label: section, value: section }))} />
              </Form.Item>
            )}
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
}
