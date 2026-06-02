import { defaultSettings } from "../shared/settingsSchema";
import type {
  AppSettings,
  ExcelFileConfig,
  ExcelPreview,
  IpcResult,
  TodayPageData
} from "../shared/types";

interface DragPoint {
  x: number;
  y: number;
}

interface DesktopStickerApi {
  settings: {
    get(): Promise<IpcResult<AppSettings>>;
    save(settings: AppSettings): Promise<IpcResult<AppSettings>>;
    savePageIndex(currentPageIndex: number): Promise<IpcResult<AppSettings>>;
  };
  excel: {
    pickFiles(): Promise<IpcResult<string[]>>;
    preview(filePath: string): Promise<IpcResult<ExcelPreview>>;
    loadToday(config: ExcelFileConfig): Promise<IpcResult<TodayPageData>>;
  };
  pages: {
    goNext(): Promise<IpcResult<null>>;
    goPrevious(): Promise<IpcResult<null>>;
  };
  menu: {
    onSettings(callback: () => void): () => void;
    onReload(callback: () => void): () => void;
    onPreviousPage(callback: () => void): () => void;
    onNextPage(callback: () => void): () => void;
  };
  window: {
    close(): Promise<IpcResult<null>>;
    setAlwaysOnTop(enabled: boolean): Promise<IpcResult<boolean>>;
    dragStart(point: DragPoint): Promise<IpcResult<null>>;
    dragMove(point: DragPoint): Promise<IpcResult<null>>;
    dragEnd(): Promise<IpcResult<null>>;
  };
}

declare global {
  interface Window {
    desktopSticker?: DesktopStickerApi;
  }
}

const browserFallback: DesktopStickerApi = {
  settings: {
    get: async () => ({ ok: true, data: defaultSettings }),
    save: async (settings) => ({ ok: true, data: settings }),
    savePageIndex: async (currentPageIndex) => ({
      ok: true,
      data: { ...defaultSettings, currentPageIndex }
    })
  },
  excel: {
    pickFiles: async () => ({ ok: true, data: [] }),
    preview: async () => ({ ok: true, data: { sheets: [] } }),
    loadToday: async (config) => ({
      ok: true,
      data: {
        configId: config.id,
        title: config.name,
        rows: []
      }
    })
  },
  pages: {
    goNext: async () => ({ ok: true, data: null }),
    goPrevious: async () => ({ ok: true, data: null })
  },
  menu: {
    onSettings: () => () => undefined,
    onReload: () => () => undefined,
    onPreviousPage: () => () => undefined,
    onNextPage: () => () => undefined
  },
  window: {
    close: async () => ({ ok: true, data: null }),
    setAlwaysOnTop: async (enabled) => ({ ok: true, data: enabled }),
    dragStart: async () => ({ ok: true, data: null }),
    dragMove: async () => ({ ok: true, data: null }),
    dragEnd: async () => ({ ok: true, data: null })
  }
};

export const hasNativeDesktopApi = Boolean(window.desktopSticker);
export const desktopSticker = window.desktopSticker ?? browserFallback;
