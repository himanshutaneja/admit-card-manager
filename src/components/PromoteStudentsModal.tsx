import { Checkbox, Form, Modal, Select, Typography } from "antd";
import type { FormInstance } from "antd";
import type { ClassSummary } from "../types";
import type { PromoteFormValues } from "../lib/formValues";

const { Text } = Typography;

type PromoteStudentsModalProps = {
  open: boolean;
  form: FormInstance<PromoteFormValues>;
  selectedCount: number;
  classOptions: Array<{ label: string; value: string }>;
  sectionsFor: (className: string) => ClassSummary["sections"];
  onCancel: () => void;
  onFinish: (values: PromoteFormValues) => void;
};

export function PromoteStudentsModal({
  open,
  form,
  selectedCount,
  classOptions,
  sectionsFor,
  onCancel,
  onFinish
}: PromoteStudentsModalProps) {
  return (
    <Modal title="Promote Students" open={open} onCancel={onCancel} onOk={() => form.submit()} okText="Promote">
      <Form form={form} layout="vertical" initialValues={{ clearRollNo: true }} onValuesChange={(changed) => {
        if ("className" in changed) form.setFieldValue("section", undefined);
      }} onFinish={onFinish}>
        <Text type="secondary">Selected students: {selectedCount}</Text>
        <Form.Item name="className" label="New Class" rules={[{ required: true }]}><Select options={classOptions} /></Form.Item>
        <Form.Item noStyle shouldUpdate>
          {() => (
            <Form.Item name="section" label="New Section" rules={[{ required: true }]}>
              <Select options={sectionsFor(form.getFieldValue("className")).map((section) => ({ label: section, value: section }))} />
            </Form.Item>
          )}
        </Form.Item>
        <Form.Item name="clearRollNo" valuePropName="checked"><Checkbox>Clear old roll numbers</Checkbox></Form.Item>
      </Form>
    </Modal>
  );
}
