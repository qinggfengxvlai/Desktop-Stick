# Desktop Excel Sticker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows desktop sticker app that reads external Excel files, shows rows matching the local date, maps each Excel file to one page, stays on top, supports page switching, right-click menu actions, settings, close, and edge auto-hide.

**Architecture:** Use Electron for native desktop window behavior and React for the sticker/settings UI. Keep Excel parsing, date normalization, and settings validation in shared modules so they can be tested without launching Electron.

**Tech Stack:** Electron, React, TypeScript, Vite, Vitest, xlsx, zod, electron-builder.

---

## File Structure

- Create: `package.json` - scripts, runtime dependencies, dev dependencies, packaging metadata.
- Create: `tsconfig.json` - root TypeScript settings.
- Create: `tsconfig.node.json` - Electron main/preload TypeScript settings.
- Create: `vite.config.ts` - renderer build and Vitest config.
- Create: `index.html` - renderer HTML entry.
- Create: `electron/main.ts` - Electron app bootstrap.
- Create: `electron/preload.ts` - safe IPC API exposed to React.
- Create: `src/main/windowManager.ts` - sticky window creation, always-on-top, position persistence, edge hide.
- Create: `src/main/menuManager.ts` - context menu commands.
- Create: `src/main/settingsStore.ts` - user settings JSON read/write.
- Create: `src/main/ipcHandlers.ts` - IPC handlers for settings, Excel, pages, and window commands.
- Create: `src/shared/types.ts` - shared domain types.
- Create: `src/shared/date.ts` - date normalization.
- Create: `src/shared/settingsSchema.ts` - settings validation/defaults.
- Create: `src/shared/excelService.ts` - Excel metadata preview and today's row extraction.
- Create: `src/renderer/main.tsx` - React entry.
- Create: `src/renderer/App.tsx` - top-level UI state.
- Create: `src/renderer/styles.css` - compact sticker styling.
- Create: `src/renderer/api.ts` - typed preload API wrapper.
- Create: `src/renderer/features/sticker/StickerView.tsx` - sticker content page.
- Create: `src/renderer/features/settings/SettingsView.tsx` - settings panel.
- Create: `tests/shared/date.test.ts` - date parsing tests.
- Create: `tests/shared/settingsSchema.test.ts` - settings validation tests.
- Create: `tests/shared/excelService.test.ts` - Excel parsing tests with generated workbooks.
- Create: `tests/main/settingsStore.test.ts` - settings store persistence tests.

---

### Task 1: Project Skeleton

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/renderer/main.tsx`
- Create: `src/renderer/App.tsx`
- Create: `src/renderer/styles.css`

- [ ] **Step 1: Create package manifest**

Create `package.json`:

```json
{
  "name": "desktop-excel-sticker",
  "version": "0.1.0",
  "private": true,
  "description": "Desktop sticker app that shows date-matched Excel rows.",
  "main": "dist-electron/main.js",
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "dev:electron": "concurrently -k \"npm run dev\" \"wait-on http://127.0.0.1:5173 && cross-env VITE_DEV_SERVER_URL=http://127.0.0.1:5173 electron .\"",
    "build": "tsc -p tsconfig.node.json && vite build",
    "test": "vitest",
    "test:run": "vitest run",
    "package:win": "npm run build && electron-builder --win nsis",
    "lint:types": "tsc --noEmit && tsc -p tsconfig.node.json --noEmit"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "electron-is-dev": "^3.0.1",
    "lucide-react": "^0.468.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "xlsx": "^0.18.5",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@types/node": "^22.10.2",
    "@types/react": "^19.0.1",
    "@types/react-dom": "^19.0.2",
    "@vitest/ui": "^2.1.8",
    "concurrently": "^9.1.0",
    "cross-env": "^7.0.3",
    "electron": "^33.2.1",
    "electron-builder": "^25.1.8",
    "jsdom": "^25.0.1",
    "typescript": "^5.7.2",
    "vite": "^6.0.3",
    "vitest": "^2.1.8",
    "wait-on": "^8.0.1"
  },
  "build": {
    "appId": "com.local.desktopExcelSticker",
    "productName": "桌面贴纸",
    "files": [
      "dist/**",
      "dist-electron/**",
      "package.json"
    ],
    "directories": {
      "output": "release"
    }
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
npm install
```

Expected: `package-lock.json` is created and `npm` exits with code 0.

- [ ] **Step 3: Create TypeScript and Vite config**

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src", "tests", "vite.config.ts"]
}
```

Create `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist-electron",
    "rootDir": ".",
    "types": ["node", "electron"]
  },
  "include": ["electron", "src/main", "src/shared"]
}
```

Create `vite.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist"
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
  }
});
```

- [ ] **Step 4: Create minimal renderer entry**

Create `index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>桌面贴纸</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/renderer/main.tsx"></script>
  </body>
</html>
```

Create `src/renderer/main.tsx`:

```tsx
import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

Create `src/renderer/App.tsx`:

```tsx
export function App() {
  return <main className="app-shell">桌面贴纸正在初始化</main>;
}
```

Create `src/renderer/styles.css`:

```css
:root {
  color: #1f2937;
  background: transparent;
  font-family: "Microsoft YaHei", "Segoe UI", sans-serif;
}

html,
body,
#root {
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.app-shell {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 14px;
  background: rgba(255, 252, 232, 0.94);
  border: 1px solid rgba(86, 67, 24, 0.2);
  border-radius: 8px;
  box-shadow: 0 12px 28px rgba(31, 41, 55, 0.18);
}
```

- [ ] **Step 5: Verify skeleton**

Run:

```powershell
npm run lint:types
npm run build
```

Expected: both commands exit with code 0.

- [ ] **Step 6: Commit skeleton**

Run:

```powershell
git add package.json package-lock.json tsconfig.json tsconfig.node.json vite.config.ts index.html src/renderer
git commit -m "chore: scaffold desktop sticker app"
```

---

### Task 2: Shared Types, Settings Schema, and Date Logic

**Files:**
- Create: `src/shared/types.ts`
- Create: `src/shared/date.ts`
- Create: `src/shared/settingsSchema.ts`
- Create: `tests/shared/date.test.ts`
- Create: `tests/shared/settingsSchema.test.ts`

- [ ] **Step 1: Write failing date tests**

Create `tests/shared/date.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { normalizeToLocalDate } from "../../src/shared/date";

describe("normalizeToLocalDate", () => {
  it("normalizes ISO date text", () => {
    expect(normalizeToLocalDate("2026-06-01")).toBe("2026-06-01");
  });

  it("normalizes slash date text", () => {
    expect(normalizeToLocalDate("2026/6/1")).toBe("2026-06-01");
  });

  it("normalizes Chinese date text", () => {
    expect(normalizeToLocalDate("2026年6月1日")).toBe("2026-06-01");
  });

  it("normalizes Excel serial dates", () => {
    expect(normalizeToLocalDate(46174)).toBe("2026-06-01");
  });

  it("returns null for unknown values", () => {
    expect(normalizeToLocalDate("not a date")).toBeNull();
  });
});
```

- [ ] **Step 2: Run date tests and verify failure**

Run:

```powershell
npm run test:run -- tests/shared/date.test.ts
```

Expected: FAIL because `src/shared/date.ts` does not exist.

- [ ] **Step 3: Add shared types**

Create `src/shared/types.ts`:

```ts
export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: AppError };

export type AppErrorCode =
  | "FILE_NOT_FOUND"
  | "FILE_UNREADABLE"
  | "SHEET_NOT_FOUND"
  | "DATE_COLUMN_NOT_FOUND"
  | "DATE_PARSE_FAILED"
  | "SETTINGS_INVALID"
  | "UNKNOWN";

export interface AppError {
  code: AppErrorCode;
  message: string;
}

export interface ExcelFileConfig {
  id: string;
  path: string;
  name: string;
  sheetName: string;
  dateColumn: string;
  displayColumns: string[];
  dateFormat: "auto";
  emptyBehavior: "show-empty-message";
}

export interface StickerWindowSettings {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  fontSize: number;
  alwaysOnTop: boolean;
  enableEdgeAutoHide: boolean;
}

export interface AppSettings {
  currentPageIndex: number;
  refreshIntervalMinutes: number;
  theme: "paper" | "light" | "dark";
  window: StickerWindowSettings;
  excelFiles: ExcelFileConfig[];
}

export interface ExcelPreview {
  sheets: Array<{
    name: string;
    columns: string[];
  }>;
}

export interface TodayRow {
  rowIndex: number;
  date: string;
  values: Record<string, string>;
}

export interface TodayPageData {
  configId: string;
  title: string;
  rows: TodayRow[];
}
```

- [ ] **Step 4: Implement date normalization**

Create `src/shared/date.ts`:

```ts
const excelEpoch = Date.UTC(1899, 11, 30);
const oneDay = 24 * 60 * 60 * 1000;

export function normalizeToLocalDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatLocalDate(value);
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return formatLocalDate(new Date(excelEpoch + value * oneDay));
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  const chinese = trimmed.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
  if (chinese) {
    return fromParts(chinese[1], chinese[2], chinese[3]);
  }

  const slashOrDash = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (slashOrDash) {
    return fromParts(slashOrDash[1], slashOrDash[2], slashOrDash[3]);
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return formatLocalDate(parsed);
  }

  return null;
}

export function todayLocalDate(): string {
  return formatLocalDate(new Date());
}

function fromParts(year: string, month: string, day: string): string | null {
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }
  return formatLocalDate(date);
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
```

- [ ] **Step 5: Write failing settings schema tests**

Create `tests/shared/settingsSchema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { defaultSettings, parseSettings } from "../../src/shared/settingsSchema";

describe("settings schema", () => {
  it("returns defaults for missing settings", () => {
    const parsed = parseSettings({});
    expect(parsed.window.alwaysOnTop).toBe(true);
    expect(parsed.window.enableEdgeAutoHide).toBe(true);
    expect(parsed.excelFiles).toEqual([]);
  });

  it("keeps configured excel files", () => {
    const parsed = parseSettings({
      excelFiles: [
        {
          id: "file-1",
          path: "C:/demo/schedule.xlsx",
          name: "Schedule",
          sheetName: "Sheet1",
          dateColumn: "日期",
          displayColumns: ["事项"],
          dateFormat: "auto",
          emptyBehavior: "show-empty-message"
        }
      ]
    });

    expect(parsed.excelFiles[0].name).toBe("Schedule");
  });

  it("exports a stable default size", () => {
    expect(defaultSettings.window.width).toBe(360);
    expect(defaultSettings.window.height).toBe(260);
  });
});
```

- [ ] **Step 6: Run settings tests and verify failure**

Run:

```powershell
npm run test:run -- tests/shared/settingsSchema.test.ts
```

Expected: FAIL because `src/shared/settingsSchema.ts` does not exist.

- [ ] **Step 7: Implement settings schema**

Create `src/shared/settingsSchema.ts`:

```ts
import { z } from "zod";
import type { AppSettings } from "./types";

const excelFileConfigSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  name: z.string().min(1),
  sheetName: z.string().min(1),
  dateColumn: z.string().min(1),
  displayColumns: z.array(z.string().min(1)),
  dateFormat: z.literal("auto"),
  emptyBehavior: z.literal("show-empty-message")
});

const windowSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().min(220),
  height: z.number().min(160),
  opacity: z.number().min(0.3).max(1),
  fontSize: z.number().min(12).max(28),
  alwaysOnTop: z.boolean(),
  enableEdgeAutoHide: z.boolean()
});

const appSettingsSchema = z.object({
  currentPageIndex: z.number().int().min(0),
  refreshIntervalMinutes: z.number().int().min(1).max(1440),
  theme: z.union([z.literal("paper"), z.literal("light"), z.literal("dark")]),
  window: windowSchema,
  excelFiles: z.array(excelFileConfigSchema)
});

export const defaultSettings: AppSettings = {
  currentPageIndex: 0,
  refreshIntervalMinutes: 5,
  theme: "paper",
  window: {
    x: 80,
    y: 80,
    width: 360,
    height: 260,
    opacity: 0.96,
    fontSize: 14,
    alwaysOnTop: true,
    enableEdgeAutoHide: true
  },
  excelFiles: []
};

export function parseSettings(value: unknown): AppSettings {
  const merged = {
    ...defaultSettings,
    ...(isRecord(value) ? value : {}),
    window: {
      ...defaultSettings.window,
      ...(isRecord(value) && isRecord(value.window) ? value.window : {})
    }
  };

  return appSettingsSchema.parse(merged);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
```

- [ ] **Step 8: Verify shared logic**

Run:

```powershell
npm run test:run -- tests/shared/date.test.ts tests/shared/settingsSchema.test.ts
npm run lint:types
```

Expected: tests and type checks pass.

- [ ] **Step 9: Commit shared foundation**

Run:

```powershell
git add src/shared tests/shared package.json package-lock.json
git commit -m "feat: add settings and date foundation"
```

---

### Task 3: Excel Service

**Files:**
- Create: `src/shared/excelService.ts`
- Create: `tests/shared/excelService.test.ts`

- [ ] **Step 1: Write failing Excel service tests**

Create `tests/shared/excelService.test.ts`:

```ts
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { loadTodayRows, previewExcel } from "../../src/shared/excelService";
import type { ExcelFileConfig } from "../../src/shared/types";

function writeWorkbook(rows: Array<Record<string, string | number>>) {
  const dir = mkdtempSync(join(tmpdir(), "desktop-sticker-"));
  const filePath = join(dir, "schedule.xlsx");
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "Sheet1");
  writeFileSync(filePath, XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
  return filePath;
}

function config(path: string): ExcelFileConfig {
  return {
    id: "schedule",
    path,
    name: "Schedule",
    sheetName: "Sheet1",
    dateColumn: "日期",
    displayColumns: ["事项", "负责人"],
    dateFormat: "auto",
    emptyBehavior: "show-empty-message"
  };
}

describe("excelService", () => {
  it("previews sheet names and columns", () => {
    const path = writeWorkbook([{ 日期: "2026-06-01", 事项: "晨会", 负责人: "小李" }]);
    const result = previewExcel(path);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sheets[0]).toEqual({
        name: "Sheet1",
        columns: ["日期", "事项", "负责人"]
      });
    }
  });

  it("loads all rows matching today", () => {
    const path = writeWorkbook([
      { 日期: "2026-06-01", 事项: "晨会", 负责人: "小李" },
      { 日期: "2026-06-01", 事项: "复盘", 负责人: "小王" },
      { 日期: "2026-06-02", 事项: "演示", 负责人: "小张" }
    ]);

    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.rows).toHaveLength(2);
      expect(result.data.rows[0].values).toEqual({ 事项: "晨会", 负责人: "小李" });
    }
  });

  it("returns an error when the date column is missing", () => {
    const path = writeWorkbook([{ Day: "2026-06-01", 事项: "晨会" }]);
    const result = loadTodayRows(config(path), "2026-06-01");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("DATE_COLUMN_NOT_FOUND");
    }
  });
});
```

- [ ] **Step 2: Run Excel tests and verify failure**

Run:

```powershell
npm run test:run -- tests/shared/excelService.test.ts
```

Expected: FAIL because `src/shared/excelService.ts` does not exist.

- [ ] **Step 3: Implement Excel preview and today filtering**

Create `src/shared/excelService.ts`:

```ts
import { existsSync, readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { normalizeToLocalDate } from "./date";
import type {
  AppErrorCode,
  ExcelFileConfig,
  ExcelPreview,
  IpcResult,
  TodayPageData
} from "./types";

export function previewExcel(filePath: string): IpcResult<ExcelPreview> {
  if (!existsSync(filePath)) {
    return failure("FILE_NOT_FOUND", "找不到 Excel 文件");
  }

  try {
    const workbook = XLSX.read(readFileSync(filePath), { type: "buffer", cellDates: true });
    return {
      ok: true,
      data: {
        sheets: workbook.SheetNames.map((name) => ({
          name,
          columns: readColumns(workbook.Sheets[name])
        }))
      }
    };
  } catch {
    return failure("FILE_UNREADABLE", "无法读取 Excel 文件");
  }
}

export function loadTodayRows(
  config: ExcelFileConfig,
  today: string
): IpcResult<TodayPageData> {
  if (!existsSync(config.path)) {
    return failure("FILE_NOT_FOUND", "找不到 Excel 文件");
  }

  try {
    const workbook = XLSX.read(readFileSync(config.path), { type: "buffer", cellDates: true });
    const sheet = workbook.Sheets[config.sheetName] ?? workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) {
      return failure("SHEET_NOT_FOUND", "找不到工作表");
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    if (rows.length > 0 && !(config.dateColumn in rows[0])) {
      return failure("DATE_COLUMN_NOT_FOUND", "找不到日期列");
    }

    const matchedRows = rows.flatMap((row, index) => {
      const date = normalizeToLocalDate(row[config.dateColumn]);
      if (date !== today) {
        return [];
      }

      return [
        {
          rowIndex: index + 2,
          date,
          values: Object.fromEntries(
            config.displayColumns.map((column) => [column, stringifyCell(row[column])])
          )
        }
      ];
    });

    return {
      ok: true,
      data: {
        configId: config.id,
        title: config.name,
        rows: matchedRows
      }
    };
  } catch {
    return failure("FILE_UNREADABLE", "无法读取 Excel 文件");
  }
}

function readColumns(sheet: XLSX.WorkSheet): string[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    header: 1,
    blankrows: false
  }) as unknown[][];
  return (rows[0] ?? []).map((value) => String(value));
}

function stringifyCell(value: unknown): string {
  if (value instanceof Date) {
    return value.toLocaleDateString();
  }
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

function failure<T>(code: AppErrorCode, message: string): IpcResult<T> {
  return { ok: false, error: { code, message } };
}
```

- [ ] **Step 4: Verify Excel service**

Run:

```powershell
npm run test:run -- tests/shared/excelService.test.ts
npm run lint:types
```

Expected: tests and type checks pass.

- [ ] **Step 5: Commit Excel service**

Run:

```powershell
git add src/shared/excelService.ts tests/shared/excelService.test.ts
git commit -m "feat: load excel rows for current date"
```

---

### Task 4: Electron Main Process, Preload, and IPC

**Files:**
- Create: `electron/main.ts`
- Create: `electron/preload.ts`
- Create: `src/main/settingsStore.ts`
- Create: `src/main/windowManager.ts`
- Create: `src/main/menuManager.ts`
- Create: `src/main/ipcHandlers.ts`
- Create: `tests/main/settingsStore.test.ts`

- [ ] **Step 1: Write failing settings store test**

Create `tests/main/settingsStore.test.ts`:

```ts
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSettingsStore } from "../../src/main/settingsStore";

let dir = "";

afterEach(() => {
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("settingsStore", () => {
  it("creates defaults on first read", () => {
    dir = mkdtempSync(join(tmpdir(), "desktop-sticker-settings-"));
    const store = createSettingsStore(dir);
    expect(store.read().window.alwaysOnTop).toBe(true);
  });

  it("persists updates", () => {
    dir = mkdtempSync(join(tmpdir(), "desktop-sticker-settings-"));
    const store = createSettingsStore(dir);
    const next = { ...store.read(), currentPageIndex: 1 };
    store.write(next);
    expect(createSettingsStore(dir).read().currentPageIndex).toBe(1);
  });
});
```

- [ ] **Step 2: Run settings store test and verify failure**

Run:

```powershell
npm run test:run -- tests/main/settingsStore.test.ts
```

Expected: FAIL because `src/main/settingsStore.ts` does not exist.

- [ ] **Step 3: Implement settings store**

Create `src/main/settingsStore.ts`:

```ts
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defaultSettings, parseSettings } from "../shared/settingsSchema";
import type { AppSettings } from "../shared/types";

export function createSettingsStore(userDataPath: string) {
  const settingsPath = join(userDataPath, "settings.json");

  function read(): AppSettings {
    mkdirSync(userDataPath, { recursive: true });
    if (!existsSync(settingsPath)) {
      write(defaultSettings);
      return defaultSettings;
    }

    try {
      return parseSettings(JSON.parse(readFileSync(settingsPath, "utf8")));
    } catch {
      const backupPath = join(userDataPath, `settings.invalid.${Date.now()}.json`);
      renameSync(settingsPath, backupPath);
      write(defaultSettings);
      return defaultSettings;
    }
  }

  function write(settings: AppSettings): void {
    mkdirSync(userDataPath, { recursive: true });
    writeFileSync(settingsPath, JSON.stringify(parseSettings(settings), null, 2), "utf8");
  }

  return { read, write, settingsPath };
}
```

- [ ] **Step 4: Implement window manager**

Create `src/main/windowManager.ts`:

```ts
import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import type { AppSettings } from "../shared/types";

export function createStickerWindow(settings: AppSettings): BrowserWindow {
  const win = new BrowserWindow({
    x: settings.window.x,
    y: settings.window.y,
    width: settings.window.width,
    height: settings.window.height,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: settings.window.alwaysOnTop,
    skipTaskbar: false,
    webPreferences: {
      preload: join(process.cwd(), "dist-electron/electron/preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setOpacity(settings.window.opacity);
  win.setAlwaysOnTop(settings.window.alwaysOnTop, "screen-saver");
  return win;
}

export function applyEdgeAutoHide(win: BrowserWindow): void {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  const threshold = 8;

  if (bounds.x <= display.x + threshold) {
    win.setBounds({ ...bounds, x: display.x - bounds.width + 10 });
  } else if (bounds.x + bounds.width >= display.x + display.width - threshold) {
    win.setBounds({ ...bounds, x: display.x + display.width - 10 });
  } else if (bounds.y <= display.y + threshold) {
    win.setBounds({ ...bounds, y: display.y - bounds.height + 10 });
  }
}

export function revealFromEdge(win: BrowserWindow): void {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;

  if (bounds.x < display.x) {
    win.setBounds({ ...bounds, x: display.x });
  } else if (bounds.x > display.x + display.width - 20) {
    win.setBounds({ ...bounds, x: display.x + display.width - bounds.width });
  } else if (bounds.y < display.y) {
    win.setBounds({ ...bounds, y: display.y });
  }
}
```

- [ ] **Step 5: Implement preload API**

Create `electron/preload.ts`:

```ts
import { contextBridge, ipcRenderer } from "electron";
import type { AppSettings, ExcelFileConfig, IpcResult, TodayPageData } from "../src/shared/types";

const api = {
  settings: {
    get: () => ipcRenderer.invoke("settings:get") as Promise<IpcResult<AppSettings>>,
    save: (settings: AppSettings) =>
      ipcRenderer.invoke("settings:save", settings) as Promise<IpcResult<AppSettings>>
  },
  excel: {
    pickFiles: () => ipcRenderer.invoke("excel:pick-files"),
    preview: (filePath: string) => ipcRenderer.invoke("excel:preview", filePath),
    loadToday: (config: ExcelFileConfig) =>
      ipcRenderer.invoke("excel:load-today", config) as Promise<IpcResult<TodayPageData>>
  },
  pages: {
    goNext: () => ipcRenderer.invoke("pages:next"),
    goPrevious: () => ipcRenderer.invoke("pages:previous")
  },
  window: {
    setAlwaysOnTop: (enabled: boolean) => ipcRenderer.invoke("window:set-always-on-top", enabled),
    close: () => ipcRenderer.invoke("window:close")
  }
};

contextBridge.exposeInMainWorld("desktopSticker", api);
```

- [ ] **Step 6: Implement IPC handlers and menu**

Create `src/main/ipcHandlers.ts`:

```ts
import { dialog, ipcMain, type BrowserWindow } from "electron";
import { todayLocalDate } from "../shared/date";
import { loadTodayRows, previewExcel } from "../shared/excelService";
import type { AppSettings } from "../shared/types";
import type { createSettingsStore } from "./settingsStore";

type SettingsStore = ReturnType<typeof createSettingsStore>;

export function registerIpcHandlers(win: BrowserWindow, store: SettingsStore): void {
  ipcMain.handle("settings:get", () => ({ ok: true, data: store.read() }));
  ipcMain.handle("settings:save", (_event, settings: AppSettings) => {
    store.write(settings);
    win.setAlwaysOnTop(settings.window.alwaysOnTop, "screen-saver");
    win.setOpacity(settings.window.opacity);
    return { ok: true, data: store.read() };
  });
  ipcMain.handle("excel:pick-files", async () => {
    const result = await dialog.showOpenDialog(win, {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Excel", extensions: ["xlsx", "xls"] }]
    });
    return { ok: true, data: result.canceled ? [] : result.filePaths };
  });
  ipcMain.handle("excel:preview", (_event, filePath: string) => previewExcel(filePath));
  ipcMain.handle("excel:load-today", (_event, config) => loadTodayRows(config, todayLocalDate()));
  ipcMain.handle("window:set-always-on-top", (_event, enabled: boolean) => {
    win.setAlwaysOnTop(enabled, "screen-saver");
    return { ok: true, data: enabled };
  });
  ipcMain.handle("window:close", () => {
    win.close();
    return { ok: true, data: null };
  });
}
```

Create `src/main/menuManager.ts`:

```ts
import { Menu, type BrowserWindow } from "electron";

export function showContextMenu(win: BrowserWindow): void {
  const menu = Menu.buildFromTemplate([
    { label: "设置", click: () => win.webContents.send("menu:settings") },
    { label: "重新加载 Excel", click: () => win.webContents.send("menu:reload") },
    { type: "separator" },
    { label: "上一页", click: () => win.webContents.send("menu:previous-page") },
    { label: "下一页", click: () => win.webContents.send("menu:next-page") },
    { type: "separator" },
    { label: "关闭", click: () => win.close() }
  ]);
  menu.popup({ window: win });
}
```

- [ ] **Step 7: Implement Electron bootstrap**

Create `electron/main.ts`:

```ts
import { app } from "electron";
import { createSettingsStore } from "../src/main/settingsStore";
import { createStickerWindow } from "../src/main/windowManager";
import { registerIpcHandlers } from "../src/main/ipcHandlers";
import { showContextMenu } from "../src/main/menuManager";

async function bootstrap() {
  const store = createSettingsStore(app.getPath("userData"));
  const win = createStickerWindow(store.read());
  registerIpcHandlers(win, store);

  win.webContents.on("context-menu", () => showContextMenu(win));

  if (process.env.VITE_DEV_SERVER_URL) {
    await win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    await win.loadFile("dist/index.html");
  }
}

app.whenReady().then(bootstrap);
app.on("window-all-closed", () => app.quit());
```

- [ ] **Step 8: Verify main process and settings store**

Run:

```powershell
npm run test:run -- tests/main/settingsStore.test.ts
npm run lint:types
```

Expected: tests and type checks pass.

- [ ] **Step 9: Commit Electron foundation**

Run:

```powershell
git add electron src/main tests/main
git commit -m "feat: add electron window and ipc foundation"
```

---

### Task 5: Sticker UI and Page Switching

**Files:**
- Create: `src/renderer/api.ts`
- Create: `src/renderer/features/sticker/StickerView.tsx`
- Modify: `src/renderer/App.tsx`
- Modify: `src/renderer/styles.css`

- [ ] **Step 1: Create typed renderer API**

Create `src/renderer/api.ts`:

```ts
import type { AppSettings, ExcelFileConfig, IpcResult, TodayPageData } from "../shared/types";

interface DesktopStickerApi {
  settings: {
    get(): Promise<IpcResult<AppSettings>>;
    save(settings: AppSettings): Promise<IpcResult<AppSettings>>;
  };
  excel: {
    pickFiles(): Promise<IpcResult<string[]>>;
    preview(filePath: string): Promise<IpcResult<{ sheets: Array<{ name: string; columns: string[] }> }>>;
    loadToday(config: ExcelFileConfig): Promise<IpcResult<TodayPageData>>;
  };
  window: {
    close(): Promise<IpcResult<null>>;
    setAlwaysOnTop(enabled: boolean): Promise<IpcResult<boolean>>;
  };
}

declare global {
  interface Window {
    desktopSticker: DesktopStickerApi;
  }
}

export const desktopSticker = window.desktopSticker;
```

- [ ] **Step 2: Create sticker view**

Create `src/renderer/features/sticker/StickerView.tsx`:

```tsx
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
    <section className="sticker">
      <header className="sticker__header">
        <button className="icon-button" onClick={onPrevious} aria-label="上一页">
          ‹
        </button>
        <div className="sticker__title">
          <strong>{page?.title ?? "桌面贴纸"}</strong>
          <span>
            {pageCount === 0 ? "未配置 Excel" : `${pageIndex + 1} / ${pageCount}`}
          </span>
        </div>
        <button className="icon-button" onClick={onNext} aria-label="下一页">
          ›
        </button>
      </header>

      <div className="sticker__body">
        {loading && <p className="state-text">正在加载</p>}
        {!loading && error && <p className="state-text state-text--error">{error}</p>}
        {!loading && !error && page && page.rows.length === 0 && (
          <p className="state-text">今日无内容</p>
        )}
        {!loading && !error && page?.rows.map((row) => (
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
        <button onClick={onOpenSettings}>设置</button>
      </footer>
    </section>
  );
}
```

- [ ] **Step 3: Wire App state**

Modify `src/renderer/App.tsx`:

```tsx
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
    setPageIndex(nextIndex);
    const nextSettings = { ...settings, currentPageIndex: nextIndex };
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
      {showSettings && <div className="settings-panel">设置面板将在下一任务接入</div>}
    </main>
  );
}
```

- [ ] **Step 4: Add sticker styles**

Append to `src/renderer/styles.css`:

```css
button {
  border: 1px solid rgba(86, 67, 24, 0.24);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.72);
  color: #1f2937;
  cursor: pointer;
  font: inherit;
}

.sticker {
  display: grid;
  grid-template-rows: auto 1fr auto;
  height: 100%;
  min-height: 0;
}

.sticker__header,
.sticker__footer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sticker__header {
  justify-content: space-between;
  -webkit-app-region: drag;
}

.sticker__header button,
.sticker__footer button {
  -webkit-app-region: no-drag;
}

.sticker__title {
  display: grid;
  gap: 2px;
  text-align: center;
}

.sticker__title span {
  color: #6b7280;
  font-size: 12px;
}

.icon-button {
  width: 30px;
  height: 30px;
  font-size: 20px;
  line-height: 1;
}

.sticker__body {
  min-height: 0;
  overflow: auto;
  padding: 10px 2px;
}

.row-card {
  border-top: 1px solid rgba(86, 67, 24, 0.18);
  padding: 8px 0;
}

.row-card__line {
  display: grid;
  grid-template-columns: minmax(64px, 0.8fr) minmax(0, 1.6fr);
  gap: 8px;
  align-items: baseline;
}

.row-card__line span {
  color: #6b7280;
  font-size: 12px;
}

.row-card__line strong {
  overflow-wrap: anywhere;
}

.state-text {
  margin: 24px 0;
  text-align: center;
  color: #6b7280;
}

.state-text--error {
  color: #b42318;
}

.settings-panel {
  position: absolute;
  inset: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(86, 67, 24, 0.22);
  border-radius: 8px;
}
```

- [ ] **Step 5: Verify renderer types and build**

Run:

```powershell
npm run lint:types
npm run build
```

Expected: both commands pass.

- [ ] **Step 6: Commit sticker UI**

Run:

```powershell
git add src/renderer
git commit -m "feat: add sticker page UI"
```

---

### Task 6: Settings UI for Excel Files

**Files:**
- Create: `src/renderer/features/settings/SettingsView.tsx`
- Modify: `src/renderer/App.tsx`
- Modify: `src/renderer/styles.css`

- [ ] **Step 1: Create settings view**

Create `src/renderer/features/settings/SettingsView.tsx`:

```tsx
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
    <section className="settings-view">
      <header className="settings-view__header">
        <strong>设置</strong>
        <button onClick={onClose}>关闭</button>
      </header>

      <div className="settings-view__toolbar">
        <button onClick={onPickFiles}>添加 Excel</button>
        <button onClick={onSave}>保存</button>
      </div>

      <div className="settings-list">
        {settings.excelFiles.map((file) => (
          <article className="settings-file" key={file.id}>
            <div className="settings-file__title">
              <strong>{file.name}</strong>
              <button onClick={() => onRemoveFile(file.id)}>删除</button>
            </div>
            <label>
              页面名称
              <input
                value={file.name}
                onChange={(event) => onUpdateFile(file.id, { name: event.target.value })}
              />
            </label>
            <label>
              工作表
              <input
                value={file.sheetName}
                onChange={(event) => onUpdateFile(file.id, { sheetName: event.target.value })}
              />
            </label>
            <label>
              日期列
              <input
                value={file.dateColumn}
                onChange={(event) => onUpdateFile(file.id, { dateColumn: event.target.value })}
              />
            </label>
            <label>
              展示列，使用英文逗号分隔
              <input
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
```

- [ ] **Step 2: Wire settings actions in App**

Modify `src/renderer/App.tsx` by importing and rendering `SettingsView`, then add these functions inside `App`:

```tsx
import { SettingsView } from "./features/settings/SettingsView";
import type { AppSettings, ExcelFileConfig, TodayPageData } from "../shared/types";
```

```tsx
async function pickFiles() {
  if (!settings) {
    return;
  }

  const result = await desktopSticker.excel.pickFiles();
  if (!result.ok) {
    setError(result.error.message);
    return;
  }

  const nextFiles: ExcelFileConfig[] = result.data.map((path) => {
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
  });

  setSettings({ ...settings, excelFiles: [...settings.excelFiles, ...nextFiles] });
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

async function saveSettings() {
  if (!settings) {
    return;
  }
  const result = await desktopSticker.settings.save(settings);
  if (result.ok) {
    setSettings(result.data);
    setShowSettings(false);
    setPageIndex(result.data.currentPageIndex);
    await loadPage(result.data, result.data.currentPageIndex);
  } else {
    setError(result.error.message);
  }
}
```

Replace the temporary settings panel with:

```tsx
{showSettings && settings && (
  <SettingsView
    settings={settings}
    onPickFiles={pickFiles}
    onRemoveFile={removeFile}
    onUpdateFile={updateFile}
    onSave={saveSettings}
    onClose={() => setShowSettings(false)}
  />
)}
```

- [ ] **Step 3: Add settings styles**

Append to `src/renderer/styles.css`:

```css
.settings-view {
  position: absolute;
  inset: 10px;
  display: grid;
  grid-template-rows: auto auto 1fr;
  gap: 10px;
  min-height: 0;
  padding: 12px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(86, 67, 24, 0.22);
  border-radius: 8px;
}

.settings-view__header,
.settings-view__toolbar,
.settings-file__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.settings-list {
  min-height: 0;
  overflow: auto;
}

.settings-file {
  display: grid;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px solid rgba(86, 67, 24, 0.18);
}

.settings-file label {
  display: grid;
  gap: 4px;
  color: #6b7280;
  font-size: 12px;
}

.settings-file input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid rgba(86, 67, 24, 0.24);
  border-radius: 6px;
  color: #1f2937;
  font: inherit;
}
```

- [ ] **Step 4: Verify settings UI**

Run:

```powershell
npm run lint:types
npm run build
```

Expected: both commands pass.

- [ ] **Step 5: Commit settings UI**

Run:

```powershell
git add src/renderer
git commit -m "feat: add excel settings UI"
```

---

### Task 7: Context Menu Commands and Edge Auto-Hide

**Files:**
- Modify: `electron/preload.ts`
- Modify: `src/main/menuManager.ts`
- Modify: `src/main/windowManager.ts`
- Modify: `src/main/ipcHandlers.ts`
- Modify: `src/renderer/api.ts`
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: Extend preload with menu event subscriptions**

Modify `electron/preload.ts` by adding:

```ts
const menuEvents = {
  onSettings: (callback: () => void) => {
    ipcRenderer.on("menu:settings", callback);
  },
  onReload: (callback: () => void) => {
    ipcRenderer.on("menu:reload", callback);
  },
  onPreviousPage: (callback: () => void) => {
    ipcRenderer.on("menu:previous-page", callback);
  },
  onNextPage: (callback: () => void) => {
    ipcRenderer.on("menu:next-page", callback);
  }
};
```

Then expose it inside `api`:

```ts
menu: menuEvents
```

- [ ] **Step 2: Extend renderer API type**

Modify `src/renderer/api.ts`:

```ts
interface DesktopStickerApi {
  settings: {
    get(): Promise<IpcResult<AppSettings>>;
    save(settings: AppSettings): Promise<IpcResult<AppSettings>>;
  };
  excel: {
    pickFiles(): Promise<IpcResult<string[]>>;
    preview(filePath: string): Promise<IpcResult<{ sheets: Array<{ name: string; columns: string[] }> }>>;
    loadToday(config: ExcelFileConfig): Promise<IpcResult<TodayPageData>>;
  };
  menu: {
    onSettings(callback: () => void): void;
    onReload(callback: () => void): void;
    onPreviousPage(callback: () => void): void;
    onNextPage(callback: () => void): void;
  };
  window: {
    close(): Promise<IpcResult<null>>;
    setAlwaysOnTop(enabled: boolean): Promise<IpcResult<boolean>>;
  };
}
```

- [ ] **Step 3: Connect menu events in App**

Add this effect to `src/renderer/App.tsx`:

```tsx
useEffect(() => {
  desktopSticker.menu.onSettings(() => setShowSettings(true));
  desktopSticker.menu.onReload(() => {
    if (settings) {
      void loadPage(settings, pageIndex);
    }
  });
  desktopSticker.menu.onPreviousPage(() => changePage(-1));
  desktopSticker.menu.onNextPage(() => changePage(1));
}, [settings, pageIndex, loadPage]);
```

- [ ] **Step 4: Persist window position and apply edge hide**

Modify `electron/main.ts` after creating `win`:

```ts
win.on("moved", () => {
  const settings = store.read();
  const bounds = win.getBounds();
  store.write({
    ...settings,
    window: {
      ...settings.window,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height
    }
  });
});

win.on("move", () => {
  const settings = store.read();
  if (settings.window.enableEdgeAutoHide) {
    applyEdgeAutoHide(win);
  }
});
```

Add this import:

```ts
import { applyEdgeAutoHide, createStickerWindow } from "../src/main/windowManager";
```

- [ ] **Step 5: Add reveal trigger**

Modify `src/main/windowManager.ts` so `createStickerWindow` adds a mouse enter hook:

```ts
win.on("show", () => revealFromEdge(win));
win.webContents.on("before-input-event", () => revealFromEdge(win));
```

If manual testing shows `before-input-event` is not enough while hidden, replace it with a small `setInterval` in `electron/main.ts` that checks `screen.getCursorScreenPoint()` and calls `revealFromEdge(win)` when the cursor is within 16 pixels of the hidden strip.

- [ ] **Step 6: Verify behavior manually**

Run:

```powershell
npm run dev:electron
```

Expected:

- Window opens as a small frameless sticker.
- Window stays above ordinary app windows.
- Right-click opens a menu with settings, reload, previous, next, and close.
- Previous and next menu commands change pages when Excel files are configured.
- Dragging to the left, right, or top screen edge hides most of the window.
- Moving the pointer to the exposed strip reveals the window.

- [ ] **Step 7: Commit menu and edge behavior**

Run:

```powershell
git add electron src/main src/renderer
git commit -m "feat: add menu commands and edge auto hide"
```

---

### Task 8: Packaging, Sample Data, and Final Verification

**Files:**
- Create: `samples/today-schedule.xlsx` using a script or manual Excel creation.
- Create: `docs/acceptance-checklist.md`
- Modify: `package.json` if packaging metadata needs adjustment.

- [ ] **Step 1: Create acceptance checklist**

Create `docs/acceptance-checklist.md`:

```md
# Desktop Excel Sticker Acceptance Checklist

- [ ] Add two external Excel files from Settings.
- [ ] Confirm each Excel file appears as one page.
- [ ] Confirm today's rows are shown for the current local date.
- [ ] Confirm multiple rows for the same date are all displayed.
- [ ] Confirm "今日无内容" appears when no row matches today.
- [ ] Confirm previous and next controls change pages.
- [ ] Confirm the sticker remains always on top.
- [ ] Confirm right-click menu opens Settings.
- [ ] Confirm right-click menu reloads Excel data.
- [ ] Confirm right-click menu closes the app.
- [ ] Confirm settings persist after app restart.
- [ ] Confirm dragging to left edge hides the sticker.
- [ ] Confirm dragging to right edge hides the sticker.
- [ ] Confirm dragging to top edge hides the sticker.
- [ ] Confirm mouse hover or click reveals the hidden sticker.
- [ ] Confirm Windows package is created in `release`.
```

- [ ] **Step 2: Run full automated verification**

Run:

```powershell
npm run test:run
npm run lint:types
npm run build
```

Expected: all commands pass.

- [ ] **Step 3: Run desktop smoke test**

Run:

```powershell
npm run dev:electron
```

Expected: the app launches and the manual acceptance checks can be completed.

- [ ] **Step 4: Build Windows package**

Run:

```powershell
npm run package:win
```

Expected: a Windows installer is produced under `release`.

- [ ] **Step 5: Commit packaging and checklist**

Run:

```powershell
git add docs/acceptance-checklist.md package.json package-lock.json samples
git commit -m "chore: add packaging verification checklist"
```

---

## Execution Order

1. Task 1 creates a runnable, typed Electron/React base.
2. Task 2 locks the data contracts and date behavior before Excel parsing.
3. Task 3 makes Excel loading testable and independent of UI.
4. Task 4 adds native desktop capabilities and safe IPC.
5. Task 5 renders the sticker and page navigation.
6. Task 6 lets users configure external Excel files.
7. Task 7 completes right-click menu behavior and edge auto-hide.
8. Task 8 packages and verifies the first Windows release.

## Review Notes

This plan maps every explicit requirement from the design spec to at least one task:

- Read external Excel files: Tasks 3 and 6.
- Display by date: Tasks 2 and 3.
- One Excel per page: Tasks 5 and 6.
- Page switching: Tasks 5 and 7.
- Always on top: Tasks 4 and 8.
- Right-click menu: Tasks 4 and 7.
- Close and settings options: Tasks 4, 6, and 7.
- Edge auto-hide: Task 7.
- Packaging and verification: Task 8.
