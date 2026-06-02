import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { desktopSticker, hasNativeDesktopApi } from "./api";
import { SettingsView } from "./features/settings/SettingsView";
import { StickerView } from "./features/sticker/StickerView";
import type {
  AppSettings,
  ExcelFileConfig,
  StickerWindowSettings,
  TodayPageData
} from "../shared/types";

export function App() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [page, setPage] = useState<TodayPageData | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const activeDragPointerId = useRef<number | null>(null);

  const loadPage = useCallback(async (nextSettings: AppSettings, nextIndex: number) => {
    setLoading(true);
    setError(null);
    const config = nextSettings.excelFiles[nextIndex];
    if (!config) {
      setPage(null);
      setLoading(false);
      return;
    }

    const result = await desktopSticker.excel.loadToday(config);
    if (result.ok) {
      setPage(result.data);
    } else {
      setPage(null);
      setError(result.error.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    desktopSticker.settings.get().then((result) => {
      if (!result.ok) {
        setError(result.error.message);
        setLoading(false);
        return;
      }

      setSettings(result.data);
      setPageIndex(result.data.currentPageIndex);
      void loadPage(result.data, result.data.currentPageIndex);
    });
  }, [loadPage]);

  const changePage = useCallback(
    (direction: 1 | -1) => {
    if (!settings || settings.excelFiles.length === 0) {
      return;
    }

    const nextIndex =
      (pageIndex + direction + settings.excelFiles.length) % settings.excelFiles.length;
    const nextSettings = { ...settings, currentPageIndex: nextIndex };

    setPageIndex(nextIndex);
    setSettings(nextSettings);
    void desktopSticker.settings.savePageIndex(nextIndex).then((result) => {
      if (result.ok) {
        setSettings(result.data);
      } else {
        setError(result.error.message);
      }
    });
    void loadPage(nextSettings, nextIndex);
    },
    [loadPage, pageIndex, settings]
  );

  useEffect(() => {
    const unsubscriptions = [
      desktopSticker.menu.onSettings(() => setShowSettings(true)),
      desktopSticker.menu.onReload(() => {
        void desktopSticker.settings.get().then((result) => {
          if (!result.ok) {
            setError(result.error.message);
            return;
          }

          const nextIndex =
            result.data.excelFiles.length === 0
              ? 0
              : Math.min(pageIndex, result.data.excelFiles.length - 1);
          setSettings(result.data);
          setPageIndex(nextIndex);
          void loadPage(result.data, nextIndex);
        });
      }),
      desktopSticker.menu.onPreviousPage(() => changePage(-1)),
      desktopSticker.menu.onNextPage(() => changePage(1))
    ];

    return () => unsubscriptions.forEach((unsubscribe) => unsubscribe());
  }, [changePage, loadPage, pageIndex, settings]);

  async function pickFiles() {
    if (!settings) {
      return;
    }

    const result = await desktopSticker.excel.pickFiles();
    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    const nextFiles = result.data.map(createExcelConfig);

    setSettings({ ...settings, excelFiles: [...settings.excelFiles, ...nextFiles] });
  }

  function pickBrowserFiles(fileNames: string[]) {
    if (!settings) {
      return;
    }

    setSettings({
      ...settings,
      excelFiles: [...settings.excelFiles, ...fileNames.map(createExcelConfig)]
    });
  }

  function removeFile(id: string) {
    if (!settings) {
      return;
    }

    setSettings({
      ...settings,
      currentPageIndex: 0,
      excelFiles: settings.excelFiles.filter((file) => file.id !== id)
    });
    setPageIndex(0);
  }

  function updateFile(id: string, patch: Partial<ExcelFileConfig>) {
    if (!settings) {
      return;
    }

    setSettings({
      ...settings,
      excelFiles: settings.excelFiles.map((file) =>
        file.id === id ? { ...file, ...patch } : file
      )
    });
  }

  function updateSettings(patch: Partial<AppSettings>) {
    if (!settings) {
      return;
    }

    setSettings({
      ...settings,
      ...patch
    });
  }

  function updateWindow(patch: Partial<StickerWindowSettings>) {
    if (!settings) {
      return;
    }

    setSettings({
      ...settings,
      window: {
        ...settings.window,
        ...patch
      }
    });
  }

  async function saveSettings() {
    if (!settings) {
      return;
    }

    const normalizedIndex =
      settings.excelFiles.length === 0
        ? 0
        : Math.min(settings.currentPageIndex, settings.excelFiles.length - 1);
    const nextSettings = { ...settings, currentPageIndex: normalizedIndex };
    const result = await desktopSticker.settings.save(nextSettings);

    if (result.ok) {
      setSettings(result.data);
      setShowSettings(false);
      setPageIndex(result.data.currentPageIndex);
      await loadPage(result.data, result.data.currentPageIndex);
    } else {
      setError(result.error.message);
    }
  }

  function startWindowDrag(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || isInteractiveDragTarget(event.target)) {
      return;
    }

    activeDragPointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    void desktopSticker.window.dragStart({ x: event.screenX, y: event.screenY });
  }

  function moveWindowDrag(event: PointerEvent<HTMLElement>) {
    if (activeDragPointerId.current !== event.pointerId) {
      return;
    }

    event.preventDefault();
    void desktopSticker.window.dragMove({ x: event.screenX, y: event.screenY });
  }

  function endWindowDrag(event: PointerEvent<HTMLElement>) {
    if (activeDragPointerId.current !== event.pointerId) {
      return;
    }

    activeDragPointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    void desktopSticker.window.dragEnd();
  }

  return (
    <main
      className="app-shell"
      style={{ fontSize: settings?.window.fontSize }}
      onPointerDown={startWindowDrag}
      onPointerMove={moveWindowDrag}
      onPointerUp={endWindowDrag}
      onPointerCancel={endWindowDrag}
      onLostPointerCapture={endWindowDrag}
    >
      <StickerView
        page={page}
        pageIndex={pageIndex}
        pageCount={settings?.excelFiles.length ?? 0}
        error={error}
        loading={loading}
        onPrevious={() => changePage(-1)}
        onNext={() => changePage(1)}
        onOpenSettings={() => setShowSettings(true)}
      />
      {showSettings && settings && (
        <SettingsView
          settings={settings}
          onPickFiles={pickFiles}
          onPickBrowserFiles={pickBrowserFiles}
          onRemoveFile={removeFile}
          onUpdateSettings={updateSettings}
          onUpdateFile={updateFile}
          onUpdateWindow={updateWindow}
          onSave={saveSettings}
          onClose={() => setShowSettings(false)}
          useNativeFilePicker={hasNativeDesktopApi}
        />
      )}
    </main>
  );
}

function isInteractiveDragTarget(target: EventTarget): boolean {
  return (
    target instanceof Element &&
    Boolean(target.closest("button,input,textarea,select,label,.settings-list"))
  );
}

function createExcelConfig(path: string): ExcelFileConfig {
  const name = path.split(/[\\/]/).pop() ?? path;
  return {
    id: crypto.randomUUID(),
    path,
    name,
    sheetName: "Sheet1",
    dateColumn: "日期",
    displayColumns: ["事项"],
    dateFormat: "auto",
    emptyBehavior: "show-empty-message"
  };
}
