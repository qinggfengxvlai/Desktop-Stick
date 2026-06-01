import { existsSync, readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { normalizeToLocalDate } from "./date.js";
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
    if (rows.length > 0 && !(config.dateColumn in rows[0])) {
      return failure("DATE_COLUMN_NOT_FOUND", "找不到日期列");
    }

    const matchedRows = rows.flatMap((row, index) => {
      const date = normalizeToLocalDate(row[config.dateColumn]);
      if (date !== today) {
        return [];
      }

      return [
        {
          rowIndex: index + 2,
          date,
          values: Object.fromEntries(
            config.displayColumns.map((column) => [column, stringifyCell(row[column])])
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

function failure<T>(code: AppErrorCode, message: string): IpcResult<T> {
  return { ok: false, error: { code, message } };
}
