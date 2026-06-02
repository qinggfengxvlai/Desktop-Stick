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

function writeCsv(content: string) {
  const dir = mkdtempSync(join(tmpdir(), "desktop-sticker-"));
  const filePath = join(dir, "schedule.csv");
  writeFileSync(filePath, content, "utf8");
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

  it("previews csv columns", () => {
    const path = writeCsv("Date,Task,Owner\n2026-06-01,Standup,Lee\n");
    const result = previewExcel(path);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sheets[0]).toEqual({
        name: "Sheet1",
        columns: ["Date", "Task", "Owner"]
      });
    }
  });

  it("loads csv rows matching today", () => {
    const path = writeCsv(
      "Date,Task,Owner\n2026-06-01,Standup,Lee\n2026-06-02,Demo,Wang\n"
    );

    const result = loadTodayRows(
      {
        ...config(path),
        dateColumn: "Date",
        displayColumns: ["Task", "Owner"]
      },
      "2026-06-01"
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows).toHaveLength(1);
      expect(result.data.rows[0].values).toEqual({ Task: "Standup", Owner: "Lee" });
    }
  });

  it("derives weekday display values from the matched date", () => {
    const path = writeWorkbook([{ 日期: "2026-06-02", 星期: "周三", 事项: "休息" }]);

    const result = loadTodayRows(
      {
        ...config(path),
        displayColumns: ["日期", "星期", "事项"]
      },
      "2026-06-02"
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows[0].values).toEqual({
        日期: "2026-06-02",
        星期: "周二",
        事项: "休息"
      });
    }
  });

  it("auto-detects the date and display columns when defaults do not match", () => {
    const path = writeWorkbook([
      {
        Day: "2026-06-01",
        Task: "Standup",
        Owner: "Lee",
        Priority: "High",
        Place: "Room A",
        Status: "Open",
        Note: "Bring laptop",
        Tag: "Work"
      },
      { Day: "2026-06-02", Task: "Demo", Owner: "Wang" }
    ]);

    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows).toHaveLength(1);
      expect(result.data.rows[0].values).toEqual({
        Task: "Standup",
        Owner: "Lee",
        Priority: "High",
        Place: "Room A",
        Status: "Open",
        Note: "Bring laptop",
        Tag: "Work"
      });
    }
  });

  it("loads all rows when no date-like column exists", () => {
    const path = writeWorkbook([
      { Name: "Lee", Task: "Standup" },
      { Name: "Wang", Task: "Demo" }
    ]);
    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows).toHaveLength(2);
      expect(result.data.rows[0]).toMatchObject({
        date: "2026-06-01",
        values: { Name: "Lee", Task: "Standup" }
      });
      expect(result.data.rows[1].values).toEqual({ Name: "Wang", Task: "Demo" });
    }
  });
});
