import { contextBridge, ipcRenderer } from "electron";
import type {
  AppSettings,
  ExcelFileConfig,
  ExcelPreview,
  IpcResult,
  TodayPageData
} from "../src/shared/types.js";

type MenuChannel = "menu:settings" | "menu:reload" | "menu:previous-page" | "menu:next-page";

function subscribe(channel: MenuChannel, callback: () => void): () => void {
  const listener = () => callback();
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api = {
  settings: {
    get: () => ipcRenderer.invoke("settings:get") as Promise<IpcResult<AppSettings>>,
    save: (settings: AppSettings) =>
      ipcRenderer.invoke("settings:save", settings) as Promise<IpcResult<AppSettings>>
  },
  excel: {
    pickFiles: () => ipcRenderer.invoke("excel:pick-files") as Promise<IpcResult<string[]>>,
    preview: (filePath: string) =>
      ipcRenderer.invoke("excel:preview", filePath) as Promise<IpcResult<ExcelPreview>>,
    loadToday: (config: ExcelFileConfig) =>
      ipcRenderer.invoke("excel:load-today", config) as Promise<IpcResult<TodayPageData>>
  },
  pages: {
    goNext: () => ipcRenderer.invoke("pages:next") as Promise<IpcResult<null>>,
    goPrevious: () => ipcRenderer.invoke("pages:previous") as Promise<IpcResult<null>>
  },
  menu: {
    onSettings: (callback: () => void) => subscribe("menu:settings", callback),
    onReload: (callback: () => void) => subscribe("menu:reload", callback),
    onPreviousPage: (callback: () => void) => subscribe("menu:previous-page", callback),
    onNextPage: (callback: () => void) => subscribe("menu:next-page", callback)
  },
  window: {
    setAlwaysOnTop: (enabled: boolean) =>
      ipcRenderer.invoke("window:set-always-on-top", enabled) as Promise<IpcResult<boolean>>,
    close: () => ipcRenderer.invoke("window:close") as Promise<IpcResult<null>>
  }
};

contextBridge.exposeInMainWorld("desktopSticker", api);
