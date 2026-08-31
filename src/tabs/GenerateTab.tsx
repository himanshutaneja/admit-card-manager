import { PrinterOutlined } from "@ant-design/icons";
import { Button, Select, Space, Typography } from "antd";

const { Title } = Typography;

type GenerateTabProps = {
  classOptions: Array<{ label: string; value: string }>;
  generateClass: string;
  generateStudentId: string;
  studentOptions: Array<{ label: string; value: string }>;
  loading: boolean;
  onGenerateClassChange: (className: string) => void;
  onGenerateStudentChange: (studentId: string) => void;
  onGeneratePrintFiles: () => void;
};

export function GenerateTab({
  classOptions,
  generateClass,
  generateStudentId,
  studentOptions,
  loading,
  onGenerateClassChange,
  onGenerateStudentChange,
  onGeneratePrintFiles
}: GenerateTabProps) {
  const previewParams = new URLSearchParams({ className: generateClass });
  if (generateStudentId) previewParams.set("studentId", generateStudentId);

  return (
    <section className="panel generate-panel">
      <Title level={4}>Generate / Print</Title>
      <Space wrap>
        <Select placeholder="Class" value={generateClass || undefined} options={classOptions} onChange={onGenerateClassChange} className="select-field" />
        <Select
          placeholder="Student"
          value={generateStudentId}
          options={studentOptions}
          onChange={onGenerateStudentChange}
          className="student-print-select"
          disabled={!generateClass}
          showSearch
          optionFilterProp="label"
        />
        <Button htmlType="button" icon={<PrinterOutlined />} disabled={!generateClass} onClick={() => window.open(`/api/admit-cards/preview?${previewParams.toString()}`, "_blank")}>Preview / Print</Button>
        <Button htmlType="button" type="primary" loading={loading} disabled={!generateClass} onClick={onGeneratePrintFiles}>Generate Print Files</Button>
      </Space>
    </section>
  );
}
