import { useCallback, useEffect, useState } from "react";
import { desktopSticker } from "./api";
import { StickerView } from "./features/sticker/StickerView";
import type { AppSettings, TodayPageData } from "../shared/types";

export function App() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [page, setPage] = useState<TodayPageData | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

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

  function changePage(direction: 1 | -1) {
    if (!settings || settings.excelFiles.length === 0) {
      return;
    }

    const nextIndex =
      (pageIndex + direction + settings.excelFiles.length) % settings.excelFiles.length;
    const nextSettings = { ...settings, currentPageIndex: nextIndex };

    setPageIndex(nextIndex);
    setSettings(nextSettings);
    void desktopSticker.settings.save(nextSettings);
    void loadPage(nextSettings, nextIndex);
  }

  return (
    <main className="app-shell">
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
      {showSettings && <div className="settings-panel">设置面板正在准备</div>}
    </main>
  );
}
