import { existsSync, readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { normalizeToLocalDate, weekdayLabelForLocalDate } from "./date.js";
import type {
  AppErrorCode,
  ExcelFileConfig,
  ExcelPreview,
  IpcResult,
  TodayPageData
} from "./types.js";

export function previewExcel(filePath: string): IpcResult<ExcelPreview> {
  if (!existsSync(filePath)) {
    return failure("FILE_NOT_FOUND", "找不到 Excel 文件");
  }

  try {
    const workbook = XLSX.read(readFileSync(filePath), { type: "buffer", cellDates: true });
    return {
      ok: true,
      data: {
        sheets: workbook.SheetNames.map((name) => ({
          name,
          columns: readColumns(workbook.Sheets[name])
        }))
      }
    };
  } catch {
    return failure("FILE_UNREADABLE", "无法读取 Excel 文件");
  }
}

export function loadTodayRows(
  config: ExcelFileConfig,
  today: string
): IpcResult<TodayPageData> {
  if (!existsSync(config.path)) {
    return failure("FILE_NOT_FOUND", "找不到 Excel 文件");
  }

  try {
    const workbook = XLSX.read(readFileSync(config.path), { type: "buffer", cellDates: true });
    const sheet = workbook.Sheets[config.sheetName] ?? workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) {
      return failure("SHEET_NOT_FOUND", "找不到工作表");
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    const columns = readColumns(sheet);
    const dateColumn = resolveDateColumn(config.dateColumn, columns, rows);
    const displayColumns = resolveDisplayColumns(config.displayColumns, columns, dateColumn);

    const matchedRows = rows.flatMap((row, index) => {
      const date = dateColumn ? normalizeToLocalDate(row[dateColumn]) : today;
      if (date !== today) {
        return [];
      }

      return [
        {
          rowIndex: index + 2,
          date,
          values: Object.fromEntries(
            displayColumns.map((column) => [
              column,
              stringifyDisplayCell(column, row[column], dateColumn, date)
            ])
          )
        }
      ];
    });

    return {
      ok: true,
      data: {
        configId: config.id,
        title: config.name,
        rows: matchedRows
      }
    };
  } catch {
    return failure("FILE_UNREADABLE", "无法读取 Excel 文件");
  }
}

function readColumns(sheet: XLSX.WorkSheet): string[] {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: false
  });
  return (rows[0] ?? []).map((value) => String(value));
}

function stringifyCell(value: unknown): string {
  if (value instanceof Date) {
    return value.toLocaleDateString();
  }
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

function stringifyDisplayCell(
  column: string,
  value: unknown,
  dateColumn: string | null,
  rowDate: string
): string {
  if (dateColumn && column === dateColumn) {
    return rowDate;
  }

  if (isWeekdayColumnName(column)) {
    return weekdayLabelForLocalDate(rowDate) ?? stringifyCell(value);
  }

  return stringifyCell(value);
}

function resolveDateColumn(
  configuredColumn: string,
  columns: string[],
  rows: Array<Record<string, unknown>>
): string | null {
  if (columns.includes(configuredColumn)) {
    return configuredColumn;
  }

  const namedColumn = columns.find((column) => isLikelyDateColumnName(column));
  if (namedColumn) {
    return namedColumn;
  }

  return (
    columns
      .map((column) => ({
        column,
        matches: rows.filter((row) => normalizeToLocalDate(row[column]) !== null).length
      }))
      .filter((candidate) => candidate.matches > 0)
      .sort((left, right) => right.matches - left.matches)[0]?.column ?? null
  );
}

function resolveDisplayColumns(
  configuredColumns: string[],
  columns: string[],
  dateColumn: string | null
): string[] {
  const configured = configuredColumns.filter((column) => columns.includes(column));
  if (configured.length > 0) {
    return configured;
  }

  return columns.filter((column) => column !== dateColumn);
}

function isLikelyDateColumnName(column: string): boolean {
  return /^(日期|时间|日程日期|date|day|time)$/i.test(column.trim());
}

function isWeekdayColumnName(column: string): boolean {
  return /^(星期|周几|weekday|day of week)$/i.test(column.trim());
}

function failure<T>(code: AppErrorCode, message: string): IpcResult<T> {
  return { ok: false, error: { code, message } };
}
