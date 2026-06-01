import { contextBridge, ipcRenderer } from "electron";
import type {
  AppSettings,
  ExcelFileConfig,
  ExcelPreview,
  IpcResult,
  TodayPageData
} from "../src/shared/types.js";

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
  window: {
    setAlwaysOnTop: (enabled: boolean) =>
      ipcRenderer.invoke("window:set-always-on-top", enabled) as Promise<IpcResult<boolean>>,
    close: () => ipcRenderer.invoke("window:close") as Promise<IpcResult<null>>
  }
};

contextBridge.exposeInMainWorld("desktopSticker", api);
