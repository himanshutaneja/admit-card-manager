import { SaveOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, Input, Space, Typography, Upload } from "antd";
import type { FormInstance } from "antd";
import type { UploadRequestOption } from "rc-upload/lib/interface";
import type { Settings } from "../types";
import { DATE_FORMAT } from "../lib/dates";
import type { SettingsFormValues } from "../lib/formValues";

const { Title, Text } = Typography;

type SettingsTabProps = {
  form: FormInstance<SettingsFormValues>;
  settings?: Settings;
  onSave: (values: SettingsFormValues) => void | Promise<void>;
  onUploadAsset: (kind: "logo" | "principal_signature" | "class_teacher_signature", options: UploadRequestOption) => void;
};

export function SettingsTab({ form, settings, onSave, onUploadAsset }: SettingsTabProps) {
  return (
    <section className="panel">
      <Title level={4}>School & Examination Setup</Title>
      <Form form={form} layout="vertical" onFinish={onSave}>
        <div className="form-grid">
          <Form.Item name="school_name" label="School Name"><Input /></Form.Item>
          <Form.Item name="phone" label="Phone"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
          <Form.Item name="exam_title" label="Exam Title"><Input /></Form.Item>
          <Form.Item name="session" label="Session"><Input /></Form.Item>
          <Form.Item name="exam_start" label="Start Date"><DatePicker format={DATE_FORMAT} className="full-width" /></Form.Item>
          <Form.Item name="exam_end" label="End Date"><DatePicker format={DATE_FORMAT} className="full-width" /></Form.Item>
          <Form.Item name="address" label="Address"><Input /></Form.Item>
        </div>
        <Form.Item name="instructions" label="Instructions"><Input.TextArea rows={4} /></Form.Item>
        <Space wrap>
          <Upload showUploadList={false} customRequest={(options) => onUploadAsset("logo", options)}><Button icon={<UploadOutlined />}>School Logo</Button></Upload>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>Save Settings</Button>
        </Space>
        {settings && <Text className="asset-note" type="secondary">Current assets are stored locally with the SQLite database.</Text>}
      </Form>
    </section>
  );
}
