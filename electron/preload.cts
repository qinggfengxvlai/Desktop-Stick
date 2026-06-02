type AppSettings = import("../src/shared/types.js").AppSettings;
type ExcelFileConfig = import("../src/shared/types.js").ExcelFileConfig;
type ExcelPreview = import("../src/shared/types.js").ExcelPreview;
type IpcResult<T> = import("../src/shared/types.js").IpcResult<T>;
type TodayPageData = import("../src/shared/types.js").TodayPageData;
type DragPoint = { x: number; y: number };

const { contextBridge, ipcRenderer } = require("electron") as typeof import("electron");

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
      ipcRenderer.invoke("settings:save", settings) as Promise<IpcResult<AppSettings>>,
    savePageIndex: (currentPageIndex: number) =>
      ipcRenderer.invoke("settings:save-page-index", currentPageIndex) as Promise<
        IpcResult<AppSettings>
      >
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
    dragStart: (point: DragPoint) =>
      ipcRenderer.invoke("window:drag-start", point) as Promise<IpcResult<null>>,
    dragMove: (point: DragPoint) =>
      ipcRenderer.invoke("window:drag-move", point) as Promise<IpcResult<null>>,
    dragEnd: () => ipcRenderer.invoke("window:drag-end") as Promise<IpcResult<null>>,
    close: () => ipcRenderer.invoke("window:close") as Promise<IpcResult<null>>
  }
};

contextBridge.exposeInMainWorld("desktopSticker", api);
