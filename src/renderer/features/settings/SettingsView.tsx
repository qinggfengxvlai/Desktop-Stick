import { useRef } from "react";
import { FilePlus, Save, X } from "lucide-react";
import type {
  AppSettings,
  ExcelFileConfig,
  StickerWindowSettings
} from "../../../shared/types";

interface SettingsViewProps {
  settings: AppSettings;
  onPickFiles(): void;
  onPickBrowserFiles?(fileNames: string[]): void;
  onRemoveFile(id: string): void;
  onUpdateSettings(patch: Partial<AppSettings>): void;
  onUpdateFile(id: string, patch: Partial<ExcelFileConfig>): void;
  onUpdateWindow(patch: Partial<StickerWindowSettings>): void;
  onSave(): void;
  onClose(): void;
  useNativeFilePicker?: boolean;
}

export function SettingsView({
  settings,
  onPickFiles,
  onPickBrowserFiles,
  onRemoveFile,
  onUpdateSettings,
  onUpdateFile,
  onUpdateWindow,
  onSave,
  onClose,
  useNativeFilePicker = true
}: SettingsViewProps) {
  const browserFileInputRef = useRef<HTMLInputElement>(null);

  function openExcelPicker() {
    if (useNativeFilePicker) {
      onPickFiles();
      return;
    }

    browserFileInputRef.current?.click();
  }

  function pickBrowserFiles(files: FileList | null) {
    const fileNames = Array.from(files ?? []).map((file) => file.name);
    if (fileNames.length > 0) {
      onPickBrowserFiles?.(fileNames);
    }
  }

  return (
    <section className="settings-view" aria-label="设置">
      <header className="settings-view__header">
        <strong>设置</strong>
        <button className="icon-button" onClick={onClose} aria-label="关闭" title="关闭">
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="settings-view__toolbar">
        <button onClick={openExcelPicker}>
          <FilePlus size={16} aria-hidden="true" />
          <span>添加 Excel/CSV</span>
        </button>
        <input
          ref={browserFileInputRef}
          aria-label="选择 Excel 文件"
          className="visually-hidden"
          type="file"
          accept=".xlsx,.xls,.csv"
          multiple
          onChange={(event) => pickBrowserFiles(event.currentTarget.files)}
        />
        <button onClick={onSave}>
          <Save size={16} aria-hidden="true" />
          <span>保存</span>
        </button>
      </div>

      <div className="settings-list">
        <section className="settings-window" aria-label="窗口设置">
          <strong>窗口</strong>
          <label className="check-row">
            <input
              aria-label="开机自动启动"
              type="checkbox"
              checked={settings.autoLaunch}
              onChange={(event) => onUpdateSettings({ autoLaunch: event.target.checked })}
            />
            <span>开机自动启动</span>
          </label>
          <label className="check-row">
            <input
              aria-label="始终置顶"
              type="checkbox"
              checked={settings.window.alwaysOnTop}
              onChange={(event) => onUpdateWindow({ alwaysOnTop: event.target.checked })}
            />
            <span>始终置顶</span>
          </label>
          <label className="check-row">
            <input
              aria-label="贴边隐藏"
              type="checkbox"
              checked={settings.window.enableEdgeAutoHide}
              onChange={(event) =>
                onUpdateWindow({ enableEdgeAutoHide: event.target.checked })
              }
            />
            <span>贴边隐藏</span>
          </label>
          <label>
            透明度
            <input
              aria-label="透明度"
              type="range"
              min="0.3"
              max="1"
              step="0.05"
              value={settings.window.opacity}
              onChange={(event) => onUpdateWindow({ opacity: Number(event.target.value) })}
            />
          </label>
          <label>
            字体大小
            <input
              aria-label="字体大小"
              type="number"
              min="12"
              max="28"
              value={settings.window.fontSize}
              onChange={(event) => onUpdateWindow({ fontSize: Number(event.target.value) })}
            />
          </label>
        </section>

        {settings.excelFiles.length === 0 && <p className="state-text">未添加 Excel</p>}
        {settings.excelFiles.map((file) => (
          <article className="settings-file" key={file.id}>
            <div className="settings-file__title">
              <strong>{file.name}</strong>
              <button onClick={() => onRemoveFile(file.id)}>删除</button>
            </div>
            <label>
              页面名称
              <input
                aria-label="页面名称"
                value={file.name}
                onChange={(event) => onUpdateFile(file.id, { name: event.target.value })}
              />
            </label>
            <label>
              工作表
              <input
                aria-label="工作表"
                value={file.sheetName}
                onChange={(event) => onUpdateFile(file.id, { sheetName: event.target.value })}
              />
            </label>
            <label>
              日期列
              <input
                aria-label="日期列"
                value={file.dateColumn}
                onChange={(event) => onUpdateFile(file.id, { dateColumn: event.target.value })}
              />
            </label>
            <label>
              展示列，使用英文逗号分隔
              <input
                aria-label="展示列"
                value={file.displayColumns.join(",")}
                onChange={(event) =>
                  onUpdateFile(file.id, {
                    displayColumns: event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean)
                  })
                }
              />
            </label>
          </article>
        ))}
      </div>
    </section>
  );
}
