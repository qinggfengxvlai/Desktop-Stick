import { describe, expect, it } from "vitest";
import { defaultSettings, parseSettings } from "../../src/shared/settingsSchema";

describe("settings schema", () => {
  it("returns defaults for missing settings", () => {
    const parsed = parseSettings({});
    expect(parsed.autoLaunch).toBe(false);
    expect(parsed.window.alwaysOnTop).toBe(true);
    expect(parsed.window.enableEdgeAutoHide).toBe(true);
    expect(parsed.excelFiles).toEqual([]);
  });

  it("keeps configured excel files", () => {
    const parsed = parseSettings({
      excelFiles: [
        {
          id: "file-1",
          path: "C:/demo/schedule.xlsx",
          name: "Schedule",
          sheetName: "Sheet1",
          dateColumn: "日期",
          displayColumns: ["事项"],
          dateFormat: "auto",
          emptyBehavior: "show-empty-message"
        }
      ]
    });

    expect(parsed.excelFiles[0].name).toBe("Schedule");
  });

  it("exports a stable default size", () => {
    expect(defaultSettings.window.width).toBe(360);
    expect(defaultSettings.window.height).toBe(260);
  });
});
