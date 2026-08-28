import type { TablePaginationConfig } from "antd/es/table";

export const gridPagination: TablePaginationConfig = {
  defaultPageSize: 10,
  pageSizeOptions: ["10", "20", "50", "100"],
  showSizeChanger: true
};
