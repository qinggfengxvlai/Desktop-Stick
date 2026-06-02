export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: AppError };

export type AppErrorCode =
  | "FILE_NOT_FOUND"
  | "FILE_UNREADABLE"
  | "SHEET_NOT_FOUND"
  | "DATE_COLUMN_NOT_FOUND"
  | "DATE_PARSE_FAILED"
  | "SETTINGS_INVALID"
  | "UNKNOWN";

export interface AppError {
  code: AppErrorCode;
  message: string;
}

export interface ExcelFileConfig {
  id: string;
  path: string;
  name: string;
  sheetName: string;
  dateColumn: string;
  displayColumns: string[];
  dateFormat: "auto";
  emptyBehavior: "show-empty-message";
}

export interface StickerWindowSettings {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  fontSize: number;
  alwaysOnTop: boolean;
  enableEdgeAutoHide: boolean;
}

export interface AppSettings {
  currentPageIndex: number;
  refreshIntervalMinutes: number;
  theme: "paper" | "light" | "dark";
  autoLaunch: boolean;
  window: StickerWindowSettings;
  excelFiles: ExcelFileConfig[];
}

export interface ExcelPreview {
  sheets: Array<{
    name: string;
    columns: string[];
  }>;
}

export interface TodayRow {
  rowIndex: number;
  date: string;
  values: Record<string, string>;
}

export interface TodayPageData {
  configId: string;
  title: string;
  rows: TodayRow[];
}
