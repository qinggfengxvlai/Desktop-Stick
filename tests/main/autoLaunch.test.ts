import { describe, expect, it, vi } from "vitest";
import { applyAutoLaunch, readAutoLaunchEnabled } from "../../src/main/autoLaunch";

const appStub = {
  getLoginItemSettings: () => ({ openAtLogin: false }),
  setLoginItemSettings: vi.fn()
};

describe("autoLaunch", () => {
  it("reads the Windows Run startup value", () => {
    expect(
      readAutoLaunchEnabled(
        appStub,
        () => "桌面贴纸    REG_SZ    \"C:\\Program Files\\DesktopSticker\\桌面贴纸.exe\"",
        "win32"
      )
    ).toBe(true);
  });

  it("returns false when the Windows Run startup value is missing", () => {
    expect(
      readAutoLaunchEnabled(
        appStub,
        () => {
          throw new Error("missing");
        },
        "win32"
      )
    ).toBe(false);
  });

  it("writes the Windows Run startup value with the app executable path", () => {
    const commandRunner = vi.fn(() => "");

    applyAutoLaunch(
      appStub,
      true,
      "C:\\Program Files\\DesktopSticker\\桌面贴纸.exe",
      commandRunner,
      "win32"
    );

    expect(commandRunner).toHaveBeenCalledWith("reg", [
      "add",
      "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
      "/v",
      "桌面贴纸",
      "/t",
      "REG_SZ",
      "/d",
      "\"C:\\Program Files\\DesktopSticker\\桌面贴纸.exe\"",
      "/f"
    ]);
  });

  it("deletes the Windows Run startup value when disabled", () => {
    const commandRunner = vi.fn(() => "");

    applyAutoLaunch(appStub, false, "C:\\app.exe", commandRunner, "win32");

    expect(commandRunner).toHaveBeenCalledWith("reg", [
      "delete",
      "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
      "/v",
      "桌面贴纸",
      "/f"
    ]);
  });

  it("falls back to Electron login item settings outside Windows", () => {
    const setLoginItemSettings = vi.fn();

    applyAutoLaunch(
      {
        getLoginItemSettings: () => ({ openAtLogin: false }),
        setLoginItemSettings
      },
      true,
      "/Applications/DesktopSticker.app",
      vi.fn(),
      "darwin"
    );

    expect(setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
      path: "/Applications/DesktopSticker.app"
    });
  });
});
