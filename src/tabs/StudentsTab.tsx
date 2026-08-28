import {
  ClearOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  FileAddOutlined,
  SearchOutlined,
  UploadOutlined,
  UserSwitchOutlined
} from "@ant-design/icons";
import { Button, Form, Input, Select, Space, Table, Typography, Upload } from "antd";
import type { FormInstance } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { UploadRequestOption } from "rc-upload/lib/interface";
import type { Key } from "react";
import type { Student } from "../types";
import { formatDateText } from "../lib/dates";
import type { StudentGridFilters, StudentSearchValues } from "../lib/formValues";
import { gridPagination } from "../lib/table";

const { Title } = Typography;

type StudentsTabProps = {
  searchForm: FormInstance<StudentSearchValues>;
  classOptions: Array<{ label: string; value: string }>;
  loading: boolean;
  visibleStudents: Student[];
  selectedStudentIds: Key[];
  selectedStudentsInContext: Student[];
  hasSearchContext: boolean;
  filters: StudentGridFilters;
  sectionsFor: (className: string) => string[];
  onSearch: (values: StudentSearchValues) => void;
  onClearSearch: () => void;
  onFilterChange: <K extends keyof StudentGridFilters>(key: K, value: StudentGridFilters[K]) => void;
  onClearFilters: () => void;
  onSelectionChange: (keys: Key[]) => void;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDownloadTemplate: () => void;
  onImportStudents: (options: UploadRequestOption) => void;
  onPromote: () => void;
  onAutoRoll: () => void;
  onDeleteSelected: () => void;
};

export function StudentsTab({
  searchForm,
  classOptions,
  loading,
  visibleStudents,
  selectedStudentIds,
  selectedStudentsInContext,
  hasSearchContext,
  filters,
  sectionsFor,
  onSearch,
  onClearSearch,
  onFilterChange,
  onClearFilters,
  onSelectionChange,
  onAddStudent,
  onEditStudent,
  onDownloadTemplate,
  onImportStudents,
  onPromote,
  onAutoRoll,
  onDeleteSelected
}: StudentsTabProps) {
  const columns: ColumnsType<Student> = [
    { title: "Admission No", dataIndex: "admission_no", width: 130 },
    { title: "Roll No", dataIndex: "roll_no", width: 90 },
    { title: "Class", dataIndex: "class_name", width: 90 },
    { title: "Section", dataIndex: "section", width: 90 },
    { title: "Name", dataIndex: "name", width: 160 },
    { title: "DOB", dataIndex: "dob", width: 120, render: (value: string) => formatDateText(value) },
    { title: "Father", dataIndex: "father_name", width: 150 },
    { title: "Mother", dataIndex: "mother_name", width: 150 },
    { title: "Address", dataIndex: "address", width: 220, ellipsis: true, render: (value: string) => <span title={value ?? ""}>{value}</span> },
    { title: "Mobile", dataIndex: "mobile", width: 130 },
    { title: "Photo", dataIndex: "photo", width: 80, render: (value: string) => value ? "Yes" : "No" },
    {
      title: "Action",
      key: "action",
      width: 90,
      align: "center",
      render: (_, record) => (
        <Button
          icon={<EditOutlined />}
          aria-label={`Edit ${record.name}`}
          onClick={() => onEditStudent(record)}
        />
      )
    }
  ];

  return (
    <section className="panel">
      <Title level={4}>Students</Title>
      <Form form={searchForm} layout="inline" className="student-search-form" onValuesChange={(changed) => {
        if ("className" in changed) searchForm.setFieldValue("section", undefined);
      }} onFinish={(values) => {
        onSearch(values);
        onSelectionChange([]);
      }}>
        <Form.Item name="className" label="Class" rules={[{ required: true, message: "Class is required" }]}><Select allowClear placeholder="Class" options={classOptions} className="select-field" /></Form.Item>
        <Form.Item noStyle shouldUpdate>
          {() => {
            const className = searchForm.getFieldValue("className");
            return (
              <Form.Item name="section" label="Section" rules={[{ required: true, message: "Section is required" }]}>
                <Select
                  allowClear
                  disabled={!className}
                  placeholder="Section"
                  className="select-field"
                  options={sectionsFor(className).map((section) => ({ label: section, value: section }))}
                />
              </Form.Item>
            );
          }}
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Search</Button>
        <Button icon={<ClearOutlined />} onClick={onClearSearch}>Clear</Button>
      </Form>
      <Space wrap className="toolbar">
        <Button type="primary" icon={<FileAddOutlined />} disabled={!hasSearchContext} onClick={onAddStudent}>Add Student</Button>
        <Button htmlType="button" icon={<DownloadOutlined />} onClick={onDownloadTemplate}>Download CSV Template</Button>
        <Upload disabled={!hasSearchContext} showUploadList={false} customRequest={onImportStudents}><Button htmlType="button" disabled={!hasSearchContext} icon={<UploadOutlined />}>Import CSV</Button></Upload>
        <Button icon={<UserSwitchOutlined />} disabled={!selectedStudentsInContext.length} onClick={onPromote}>Promote</Button>
        <Button disabled={!hasSearchContext} onClick={onAutoRoll}>Automatic Roll Numbers</Button>
        <Button danger icon={<DeleteOutlined />} disabled={!selectedStudentsInContext.length} onClick={onDeleteSelected}>Delete</Button>
      </Space>
      <div className="student-grid-filters">
        <Input allowClear placeholder="Admission No" value={filters.admission_no} onChange={(event) => onFilterChange("admission_no", event.target.value)} />
        <Input allowClear placeholder="Roll No" value={filters.roll_no} onChange={(event) => onFilterChange("roll_no", event.target.value)} />
        <Input allowClear placeholder="Name" value={filters.name} onChange={(event) => onFilterChange("name", event.target.value)} />
        <Input allowClear placeholder="DOB" value={filters.dob} onChange={(event) => onFilterChange("dob", event.target.value)} />
        <Input allowClear placeholder="Father" value={filters.father_name} onChange={(event) => onFilterChange("father_name", event.target.value)} />
        <Input allowClear placeholder="Mother" value={filters.mother_name} onChange={(event) => onFilterChange("mother_name", event.target.value)} />
        <Input allowClear placeholder="Address" value={filters.address} onChange={(event) => onFilterChange("address", event.target.value)} />
        <Input allowClear placeholder="Mobile" value={filters.mobile} onChange={(event) => onFilterChange("mobile", event.target.value)} />
        <Select
          allowClear
          placeholder="Photo"
          value={filters.photo || undefined}
          onChange={(value) => onFilterChange("photo", (value ?? "") as StudentGridFilters["photo"])}
          options={[
            { label: "With Photo", value: "with" },
            { label: "No Photo", value: "without" }
          ]}
        />
        <Button icon={<ClearOutlined />} onClick={onClearFilters}>Clear Filters</Button>
      </div>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={visibleStudents}
        pagination={gridPagination}
        scroll={{ x: 1550 }}
        rowSelection={{ selectedRowKeys: selectedStudentIds, onChange: onSelectionChange }}
      />
    </section>
  );
}
