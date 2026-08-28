import { PrinterOutlined } from "@ant-design/icons";
import { Button, Select, Space, Typography } from "antd";

const { Title } = Typography;

type GenerateTabProps = {
  classOptions: Array<{ label: string; value: string }>;
  generateClass: string;
  loading: boolean;
  onGenerateClassChange: (className: string) => void;
  onGeneratePrintFiles: () => void;
};

export function GenerateTab({
  classOptions,
  generateClass,
  loading,
  onGenerateClassChange,
  onGeneratePrintFiles
}: GenerateTabProps) {
  return (
    <section className="panel generate-panel">
      <Title level={4}>Generate / Print</Title>
      <Space wrap>
        <Select placeholder="Class" value={generateClass || undefined} options={classOptions} onChange={onGenerateClassChange} className="select-field" />
        <Button htmlType="button" icon={<PrinterOutlined />} disabled={!generateClass} onClick={() => window.open(`/api/admit-cards/preview?className=${encodeURIComponent(generateClass)}`, "_blank")}>Preview / Print Class</Button>
        <Button htmlType="button" type="primary" loading={loading} disabled={!generateClass} onClick={onGeneratePrintFiles}>Generate Print Files</Button>
      </Space>
    </section>
  );
}
