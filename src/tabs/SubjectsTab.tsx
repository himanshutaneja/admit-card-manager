import { DeleteOutlined, FileAddOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, Input, Select, Table, TimePicker, Typography } from "antd";
import type { FormInstance } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { Key } from "react";
import type { Subject } from "../types";
import { DATE_FORMAT, TIME_FORMAT, formatDateText } from "../lib/dates";
import type { SubjectFormValues } from "../lib/formValues";
import { gridPagination } from "../lib/table";

const { Title } = Typography;

type SubjectsTabProps = {
  form: FormInstance<SubjectFormValues>;
  classOptions: Array<{ label: string; value: string }>;
  loading: boolean;
  subjects: Subject[];
  selectedSubjectIds: Key[];
  subjectFilterClass: string;
  onAddSubject: (values: SubjectFormValues) => void | Promise<void>;
  onDeleteSelected: () => void;
  onFilterClassChange: (value: string) => void;
  onSelectionChange: (keys: Key[]) => void;
};

export function SubjectsTab({
  form,
  classOptions,
  loading,
  subjects,
  selectedSubjectIds,
  subjectFilterClass,
  onAddSubject,
  onDeleteSelected,
  onFilterClassChange,
  onSelectionChange
}: SubjectsTabProps) {
  const columns: ColumnsType<Subject> = [
    { title: "Class", dataIndex: "class_name", width: 140 },
    { title: "Subject", dataIndex: "subject", width: 180 },
    { title: "Exam Date", dataIndex: "exam_date", width: 140, render: (value: string) => formatDateText(value) },
    { title: "Exam Time", dataIndex: "exam_time", width: 180 }
  ];

  return (
    <section className="panel">
      <Title level={4}>Subjects</Title>
      <Form form={form} layout="inline" className="subject-form" onFinish={onAddSubject}>
        <Form.Item name="class_name" rules={[{ required: true, message: "Class is required" }]}><Select placeholder="Class" options={classOptions} className="select-field" /></Form.Item>
        <Form.Item name="subject" rules={[{ required: true, message: "Subject is required" }]}><Input placeholder="Subject" /></Form.Item>
        <Form.Item name="exam_date"><DatePicker format={DATE_FORMAT} placeholder="Exam Date" /></Form.Item>
        <Form.Item name="exam_time">
          <TimePicker.RangePicker
            format={TIME_FORMAT}
            use12Hours
            minuteStep={5}
            placeholder={["Start Time", "End Time"]}
          />
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<FileAddOutlined />}>Add</Button>
        <Button danger icon={<DeleteOutlined />} disabled={!selectedSubjectIds.length} onClick={onDeleteSelected}>Delete</Button>
      </Form>
      <div className="subject-grid-filters">
        <Select
          allowClear
          placeholder="Filter Class"
          value={subjectFilterClass || undefined}
          onChange={(value) => onFilterClassChange(value ?? "")}
          options={classOptions}
          className="select-field"
        />
      </div>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={subjects}
        pagination={gridPagination}
        rowSelection={{ selectedRowKeys: selectedSubjectIds, onChange: onSelectionChange }}
      />
    </section>
  );
}
