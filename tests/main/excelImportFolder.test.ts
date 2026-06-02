import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getExcelImportFolderPath,
  syncSettingsWithExcelImportFolder
} from "../../src/main/excelImportFolder";
import { defaultSettings } from "../../src/shared/settingsSchema";

describe("excelImportFolder", () => {
  it("creates a stable folder under Documents", () => {
    expect(getExcelImportFolderPath("C:\\Users\\Me\\Documents")).toBe(
      "C:\\Users\\Me\\Documents\\桌面贴纸Excel"
    );
  });

  it("adds Excel files from the import folder as pages", async () => {
    const dir = await mkdtemp(join(tmpdir(), "desktop-sticker-import-"));
    writeFileSync(join(dir, "today.xlsx"), "");
    writeFileSync(join(dir, "notes.txt"), "");
    writeFileSync(join(dir, "~$draft.xlsx"), "");

    const settings = syncSettingsWithExcelImportFolder(defaultSettings, dir);

    expect(settings.excelFiles).toHaveLength(1);
    expect(settings.excelFiles[0]).toMatchObject({
      path: join(dir, "today.xlsx"),
      name: "today.xlsx",
      sheetName: "Sheet1",
      dateColumn: "日期",
      displayColumns: ["事项"]
    });
  });

  it("adds csv files from the import folder as pages", async () => {
    const dir = await mkdtemp(join(tmpdir(), "desktop-sticker-import-"));
    writeFileSync(join(dir, "today.csv"), "Date,Task\n2026-06-01,Standup\n");

    const settings = syncSettingsWithExcelImportFolder(defaultSettings, dir);

    expect(settings.excelFiles).toHaveLength(1);
    expect(settings.excelFiles[0]).toMatchObject({
      path: join(dir, "today.csv"),
      name: "today.csv",
      sheetName: "Sheet1"
    });
  });

  it("preserves existing folder file configuration", async () => {
    const dir = await mkdtemp(join(tmpdir(), "desktop-sticker-import-"));
    const filePath = join(dir, "today.xlsx");
    writeFileSync(filePath, "");
    const existing = {
      ...defaultSettings,
      excelFiles: [
        {
          id: "import-folder:old",
          path: filePath,
          name: "Custom",
          sheetName: "Plan",
          dateColumn: "Day",
          displayColumns: ["Task"],
          dateFormat: "auto" as const,
          emptyBehavior: "show-empty-message" as const
        }
      ]
    };

    const settings = syncSettingsWithExcelImportFolder(existing, dir);

    expect(settings.excelFiles[0]).toMatchObject({
      name: "Custom",
      sheetName: "Plan",
      dateColumn: "Day",
      displayColumns: ["Task"]
    });
  });

  it("keeps manually configured files while removing missing imported files", async () => {
    const dir = await mkdtemp(join(tmpdir(), "desktop-sticker-import-"));
    mkdirSync(join(dir, "nested"));
    const settings = syncSettingsWithExcelImportFolder(
      {
        ...defaultSettings,
        currentPageIndex: 5,
        excelFiles: [
          {
            id: "manual",
            path: "C:\\manual.xlsx",
            name: "Manual",
            sheetName: "Sheet1",
            dateColumn: "日期",
            displayColumns: ["事项"],
            dateFormat: "auto",
            emptyBehavior: "show-empty-message"
          },
          {
            id: "import-folder:missing",
            path: join(dir, "missing.xlsx"),
            name: "Missing",
            sheetName: "Sheet1",
            dateColumn: "日期",
            displayColumns: ["事项"],
            dateFormat: "auto",
            emptyBehavior: "show-empty-message"
          }
        ]
      },
      dir
    );

    expect(settings.excelFiles.map((file) => file.name)).toEqual(["Manual"]);
    expect(settings.currentPageIndex).toBe(0);
  });
});
