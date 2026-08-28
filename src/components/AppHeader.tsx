import { Typography } from "antd";

const { Title, Text } = Typography;

type AppHeaderProps = {
  logoUrl: string;
  examText: string;
};

export function AppHeader({ logoUrl, examText }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-title">
        {logoUrl && <img className="app-logo" src={logoUrl} alt="School logo" />}
        <div>
          <Title level={3}>Admit Card Manager</Title>
          <Text type="secondary">{examText}</Text>
        </div>
      </div>
    </header>
  );
}
