import { app, dialog, ipcMain, type BrowserWindow } from "electron";
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { todayLocalDate } from "../shared/date.js";
import { loadTodayRows, previewExcel } from "../shared/excelService.js";
import { parseSettings } from "../shared/settingsSchema.js";
import type { AppSettings, ExcelFileConfig, IpcResult } from "../shared/types.js";
import { applyAutoLaunch } from "./autoLaunch.js";
import type { SettingsStore } from "./settingsStore.js";

export function registerIpcHandlers(
  win: BrowserWindow,
  store: SettingsStore,
  syncSettings: () => AppSettings = () => store.read()
): void {
  let dragStart:
    | {
        cursor: { x: number; y: number };
        bounds: Electron.Rectangle;
      }
    | null = null;

  ipcMain.handle("settings:get", () => {
    const settings = syncSettings();
    logDebug(`settings:get files=${settings.excelFiles.length} currentPageIndex=${settings.currentPageIndex}`);
    return success(settings);
  });

  ipcMain.handle("settings:save", (_event, settings: AppSettings) => {
    const parsed = parseSettings(settings);
    store.write(parsed);
    applyAutoLaunch(app, parsed.autoLaunch);
    logDebug(`settings:save autoLaunch=${parsed.autoLaunch}`);
    win.setAlwaysOnTop(parsed.window.alwaysOnTop, "screen-saver");
    win.setOpacity(parsed.window.opacity);
    win.setBounds({
      x: parsed.window.x,
      y: parsed.window.y,
      width: parsed.window.width,
      height: parsed.window.height
    });
    const saved = store.read();
    logDebug(`settings:save files=${saved.excelFiles.length} currentPageIndex=${saved.currentPageIndex}`);
    return success(saved);
  });

  ipcMain.handle("settings:save-page-index", (_event, currentPageIndex: number) => {
    const settings = store.read();
    const parsed = parseSettings({
      ...settings,
      currentPageIndex
    });
    store.write(parsed);
    logDebug(`settings:save-page-index currentPageIndex=${parsed.currentPageIndex}`);
    return success(store.read());
  });

  ipcMain.handle("excel:pick-files", async () => {
    const result = await dialog.showOpenDialog(win, {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Excel / CSV", extensions: ["xlsx", "xls", "csv"] }]
    });
    return success(result.canceled ? [] : result.filePaths);
  });

  ipcMain.handle("excel:preview", (_event, filePath: string) => previewExcel(filePath));

  ipcMain.handle("excel:load-today", (_event, config: ExcelFileConfig) => {
    const today = todayLocalDate();
    const result = loadTodayRows(config, today);
    logDebug(
      `excel:load-today today=${today} file=${config.name} sheet=${config.sheetName} dateColumn=${config.dateColumn} displayColumns=${config.displayColumns.join("|")} result=${result.ok ? `${result.data.rows.length} rows` : result.error.code}`
    );
    return result;
  });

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

  ipcMain.handle("window:drag-start", (_event, cursor: { x: number; y: number }) => {
    dragStart = {
      cursor,
      bounds: win.getBounds()
    };
    return success(null);
  });

  ipcMain.handle("window:drag-move", (_event, cursor: { x: number; y: number }) => {
    if (!dragStart) {
      return success(null);
    }

    win.setBounds({
      ...dragStart.bounds,
      x: dragStart.bounds.x + cursor.x - dragStart.cursor.x,
      y: dragStart.bounds.y + cursor.y - dragStart.cursor.y
    });
    return success(null);
  });

  ipcMain.handle("window:drag-end", () => {
    dragStart = null;
    return success(null);
  });

  ipcMain.handle("window:close", () => {
    win.close();
    return success(null);
  });
}

function success<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}

function logDebug(message: string): void {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    appendFileSync(join(app.getPath("userData"), "debug.log"), line, "utf8");
  } catch {
    // Debug logging must never break IPC calls.
  }
}
