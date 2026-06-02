import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { defaultSettings } from "../../src/shared/settingsSchema";
import { SettingsView } from "../../src/renderer/features/settings/SettingsView";

describe("SettingsView", () => {
  it("edits an Excel file configuration", () => {
    const updateFile = vi.fn();
    render(
      <SettingsView
        settings={{
          ...defaultSettings,
          excelFiles: [
            {
              id: "file-1",
              path: "C:/demo/schedule.xlsx",
              name: "排班表",
              sheetName: "Sheet1",
              dateColumn: "日期",
              displayColumns: ["事项"],
              dateFormat: "auto",
              emptyBehavior: "show-empty-message"
            }
          ]
        }}
        onPickFiles={vi.fn()}
        onRemoveFile={vi.fn()}
        onUpdateSettings={vi.fn()}
        onUpdateFile={updateFile}
        onUpdateWindow={vi.fn()}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("页面名称"), {
      target: { value: "今日安排" }
    });

    expect(updateFile).toHaveBeenCalledWith("file-1", { name: "今日安排" });
  });

  it("fires primary actions", () => {
    const pickFiles = vi.fn();
    const save = vi.fn();
    const close = vi.fn();
    render(
      <SettingsView
        settings={defaultSettings}
        onPickFiles={pickFiles}
        onRemoveFile={vi.fn()}
        onUpdateSettings={vi.fn()}
        onUpdateFile={vi.fn()}
        onUpdateWindow={vi.fn()}
        onSave={save}
        onClose={close}
      />
    );

    fireEvent.click(screen.getByText("添加 Excel/CSV"));
    fireEvent.click(screen.getByText("保存"));
    fireEvent.click(screen.getByLabelText("关闭"));

    expect(pickFiles).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("opens browser file input when native file picker is unavailable", () => {
    const pickFiles = vi.fn();
    const pickBrowserFiles = vi.fn();
    render(
      <SettingsView
        settings={defaultSettings}
        onPickFiles={pickFiles}
        onPickBrowserFiles={pickBrowserFiles}
        onRemoveFile={vi.fn()}
        onUpdateSettings={vi.fn()}
        onUpdateFile={vi.fn()}
        onUpdateWindow={vi.fn()}
        onSave={vi.fn()}
        onClose={vi.fn()}
        useNativeFilePicker={false}
      />
    );

    const input = screen.getByLabelText("选择 Excel 文件") as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click").mockImplementation(() => undefined);

    expect(input.accept).toContain(".csv");

    fireEvent.click(screen.getByText("添加 Excel/CSV"));
    fireEvent.change(input, {
      target: {
        files: [new File(["demo"], "schedule.xlsx")]
      }
    });

    expect(pickFiles).not.toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(pickBrowserFiles).toHaveBeenCalledWith(["schedule.xlsx"]);
  });

  it("edits window behavior settings", () => {
    const updateWindow = vi.fn();
    const updateSettings = vi.fn();
    render(
      <SettingsView
        settings={defaultSettings}
        onPickFiles={vi.fn()}
        onRemoveFile={vi.fn()}
        onUpdateSettings={updateSettings}
        onUpdateFile={vi.fn()}
        onUpdateWindow={updateWindow}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText("开机自动启动"));
    fireEvent.click(screen.getByLabelText("贴边隐藏"));
    fireEvent.change(screen.getByLabelText("字体大小"), { target: { value: "18" } });

    expect(updateSettings).toHaveBeenCalledWith({ autoLaunch: true });
    expect(updateWindow).toHaveBeenCalledWith({ enableEdgeAutoHide: false });
    expect(updateWindow).toHaveBeenCalledWith({ fontSize: 18 });
  });
});
