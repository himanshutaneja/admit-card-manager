import { DeleteOutlined, FileAddOutlined } from "@ant-design/icons";
import { Button, Form, Input, Select, Space, Table, Tag, Typography } from "antd";
import type { FormInstance } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { ClassSummary } from "../types";
import { sectionValue } from "../lib/mappers";
import { gridPagination } from "../lib/table";

const { Title, Text } = Typography;

type ClassesTabProps = {
  classForm: FormInstance<{ name: string }>;
  sectionForm: FormInstance<{ className: string; section: string | string[] }>;
  classes: ClassSummary[];
  classOptions: Array<{ label: string; value: string }>;
  loading: boolean;
  sectionsFor: (className: string) => string[];
  onAddClass: (name: string) => void | Promise<void>;
  onAddSection: (className: string, section: string) => void | Promise<void>;
  onDeleteClass: (record: ClassSummary) => void;
  onDeleteSection: (className: string, section: string) => void;
};

export function ClassesTab({
  classForm,
  sectionForm,
  classes,
  classOptions,
  loading,
  sectionsFor,
  onAddClass,
  onAddSection,
  onDeleteClass,
  onDeleteSection
}: ClassesTabProps) {
  const columns: ColumnsType<ClassSummary> = [
    { title: "Class", dataIndex: "name", width: 180 },
    {
      title: "Sections",
      dataIndex: "sections",
      render: (sections: string[]) => sections.length ? sections.map((section) => <Tag key={section}>{section}</Tag>) : <Text type="secondary">No sections</Text>
    },
    {
      title: "Action",
      key: "action",
      width: 90,
      align: "center",
      render: (_, record) => (
        <Button
          danger
          icon={<DeleteOutlined />}
          aria-label={`Delete class ${record.name}`}
          onClick={() => onDeleteClass(record)}
        />
      )
    }
  ];

  return (
    <section className="panel">
      <Title level={4}>Classes & Sections</Title>
      <Space direction="vertical" size="middle" className="full-width">
        <Form form={classForm} layout="inline" onFinish={({ name }) => onAddClass(name)}>
          <Form.Item name="name" rules={[{ required: true, message: "Class is required" }]}><Input placeholder="Class" /></Form.Item>
          <Button type="primary" htmlType="submit" icon={<FileAddOutlined />}>Add Class</Button>
        </Form>
        <Form form={sectionForm} layout="inline" onValuesChange={(changed) => {
          if ("className" in changed) sectionForm.setFieldValue("section", undefined);
        }} onFinish={({ className, section }) => onAddSection(className, sectionValue(section) ?? "")}>
          <Form.Item name="className" rules={[{ required: true, message: "Class is required" }]}><Select placeholder="Class" options={classOptions} className="select-field" /></Form.Item>
          <Form.Item noStyle shouldUpdate>
            {() => (
              <Form.Item name="section" rules={[{ required: true, message: "Section is required" }]}>
                <Select
                  mode="tags"
                  maxCount={1}
                  showSearch
                  placeholder="Section"
                  className="select-field"
                  options={sectionsFor(sectionForm.getFieldValue("className")).map((section) => ({ label: section, value: section }))}
                />
              </Form.Item>
            )}
          </Form.Item>
          <Space size={6} className="section-actions">
            <Button type="primary" htmlType="submit" icon={<FileAddOutlined />}>Add Section</Button>
            <Button danger icon={<DeleteOutlined />} onClick={() => {
              const className = sectionForm.getFieldValue("className");
              const section = sectionValue(sectionForm.getFieldValue("section"));
              onDeleteSection(className ?? "", section ?? "");
            }}>Delete Section</Button>
          </Space>
        </Form>
        <Table
          rowKey="name"
          loading={loading}
          columns={columns}
          dataSource={classes}
          pagination={gridPagination}
        />
      </Space>
    </section>
  );
}
