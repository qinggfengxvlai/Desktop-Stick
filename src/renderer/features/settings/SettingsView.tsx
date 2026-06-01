import { FilePlus, Save, X } from "lucide-react";
import type { AppSettings, ExcelFileConfig } from "../../../shared/types";

interface SettingsViewProps {
  settings: AppSettings;
  onPickFiles(): void;
  onRemoveFile(id: string): void;
  onUpdateFile(id: string, patch: Partial<ExcelFileConfig>): void;
  onSave(): void;
  onClose(): void;
}

export function SettingsView({
  settings,
  onPickFiles,
  onRemoveFile,
  onUpdateFile,
  onSave,
  onClose
}: SettingsViewProps) {
  return (
    <section className="settings-view" aria-label="设置">
      <header className="settings-view__header">
        <strong>设置</strong>
        <button className="icon-button" onClick={onClose} aria-label="关闭" title="关闭">
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="settings-view__toolbar">
        <button onClick={onPickFiles}>
          <FilePlus size={16} aria-hidden="true" />
          <span>添加 Excel</span>
        </button>
        <button onClick={onSave}>
          <Save size={16} aria-hidden="true" />
          <span>保存</span>
        </button>
      </div>

      <div className="settings-list">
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
