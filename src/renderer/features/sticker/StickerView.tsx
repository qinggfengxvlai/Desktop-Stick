import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import type { TodayPageData } from "../../../shared/types";

interface StickerViewProps {
  page: TodayPageData | null;
  pageIndex: number;
  pageCount: number;
  error: string | null;
  loading: boolean;
  onPrevious(): void;
  onNext(): void;
  onOpenSettings(): void;
}

export function StickerView({
  page,
  pageIndex,
  pageCount,
  error,
  loading,
  onPrevious,
  onNext,
  onOpenSettings
}: StickerViewProps) {
  return (
    <section className="sticker" aria-label="桌面贴纸">
      <header className="sticker__header">
        <button className="icon-button" onClick={onPrevious} aria-label="上一页" title="上一页">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="sticker__title">
          <strong>{page?.title ?? "桌面贴纸"}</strong>
          <span>{pageCount === 0 ? "未配置 Excel" : `${pageIndex + 1} / ${pageCount}`}</span>
        </div>
        <button className="icon-button" onClick={onNext} aria-label="下一页" title="下一页">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="sticker__body">
        {loading && <p className="state-text">正在加载</p>}
        {!loading && error && <p className="state-text state-text--error">{error}</p>}
        {!loading && !error && page && page.rows.length === 0 && (
          <p className="state-text">今日无内容</p>
        )}
        {!loading &&
          !error &&
          page?.rows.map((row) => (
            <article className="row-card" key={row.rowIndex}>
              {Object.entries(row.values).map(([label, value]) => (
                <div className="row-card__line" key={label}>
                  <span>{label}</span>
                  <strong>{value || "-"}</strong>
                </div>
              ))}
            </article>
          ))}
      </div>

      <footer className="sticker__footer">
        <button className="settings-button" onClick={onOpenSettings}>
          <Settings size={16} aria-hidden="true" />
          <span>设置</span>
        </button>
      </footer>
    </section>
  );
}
