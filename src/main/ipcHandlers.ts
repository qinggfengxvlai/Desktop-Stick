import { dialog, ipcMain, type BrowserWindow } from "electron";
import { todayLocalDate } from "../shared/date.js";
import { loadTodayRows, previewExcel } from "../shared/excelService.js";
import { parseSettings } from "../shared/settingsSchema.js";
import type { AppSettings, ExcelFileConfig, IpcResult } from "../shared/types.js";
import type { SettingsStore } from "./settingsStore.js";

export function registerIpcHandlers(win: BrowserWindow, store: SettingsStore): void {
  ipcMain.handle("settings:get", () => success(store.read()));

  ipcMain.handle("settings:save", (_event, settings: AppSettings) => {
    const parsed = parseSettings(settings);
    store.write(parsed);
    win.setAlwaysOnTop(parsed.window.alwaysOnTop, "screen-saver");
    win.setOpacity(parsed.window.opacity);
    win.setBounds({
      x: parsed.window.x,
      y: parsed.window.y,
      width: parsed.window.width,
      height: parsed.window.height
    });
    return success(store.read());
  });

  ipcMain.handle("excel:pick-files", async () => {
    const result = await dialog.showOpenDialog(win, {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Excel", extensions: ["xlsx", "xls"] }]
    });
    return success(result.canceled ? [] : result.filePaths);
  });

  ipcMain.handle("excel:preview", (_event, filePath: string) => previewExcel(filePath));

  ipcMain.handle("excel:load-today", (_event, config: ExcelFileConfig) =>
    loadTodayRows(config, todayLocalDate())
  );

  ipcMain.handle("pages:next", () => {
    win.webContents.send("menu:next-page");
    return success(null);
  });

  ipcMain.handle("pages:previous", () => {
    win.webContents.send("menu:previous-page");
    return success(null);
  });

  ipcMain.handle("window:set-always-on-top", (_event, enabled: boolean) => {
    win.setAlwaysOnTop(enabled, "screen-saver");
    return success(enabled);
  });

  ipcMain.handle("window:close", () => {
    win.close();
    return success(null);
  });
}

function success<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}
