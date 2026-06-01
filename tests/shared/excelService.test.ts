import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { loadTodayRows, previewExcel } from "../../src/shared/excelService";
import type { ExcelFileConfig } from "../../src/shared/types";

function writeWorkbook(rows: Array<Record<string, string | number>>) {
  const dir = mkdtempSync(join(tmpdir(), "desktop-sticker-"));
  const filePath = join(dir, "schedule.xlsx");
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "Sheet1");
  writeFileSync(filePath, XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
  return filePath;
}

function config(path: string): ExcelFileConfig {
  return {
    id: "schedule",
    path,
    name: "Schedule",
    sheetName: "Sheet1",
    dateColumn: "日期",
    displayColumns: ["事项", "负责人"],
    dateFormat: "auto",
    emptyBehavior: "show-empty-message"
  };
}

describe("excelService", () => {
  it("previews sheet names and columns", () => {
    const path = writeWorkbook([{ 日期: "2026-06-01", 事项: "晨会", 负责人: "小李" }]);
    const result = previewExcel(path);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sheets[0]).toEqual({
        name: "Sheet1",
        columns: ["日期", "事项", "负责人"]
      });
    }
  });

  it("loads all rows matching today", () => {
    const path = writeWorkbook([
      { 日期: "2026-06-01", 事项: "晨会", 负责人: "小李" },
      { 日期: "2026-06-01", 事项: "复盘", 负责人: "小王" },
      { 日期: "2026-06-02", 事项: "演示", 负责人: "小张" }
    ]);

    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows).toHaveLength(2);
      expect(result.data.rows[0].values).toEqual({ 事项: "晨会", 负责人: "小李" });
    }
  });

  it("returns an error when the date column is missing", () => {
    const path = writeWorkbook([{ Day: "2026-06-01", 事项: "晨会" }]);
    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("DATE_COLUMN_NOT_FOUND");
    }
  });
});
