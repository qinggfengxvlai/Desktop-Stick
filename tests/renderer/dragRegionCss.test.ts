import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(join(process.cwd(), "src/renderer/styles.css"), "utf8");
const appSource = readFileSync(join(process.cwd(), "src/renderer/App.tsx"), "utf8");
const preloadSource = readFileSync(join(process.cwd(), "electron/preload.cts"), "utf8");
const ipcSource = readFileSync(join(process.cwd(), "src/main/ipcHandlers.ts"), "utf8");

describe("manual window dragging", () => {
  it("does not use native drag regions that steal right-click events", () => {
    expect(styles).not.toContain("-webkit-app-region");
  });

  it("drags the window from the app shell through IPC", () => {
    expect(appSource).toContain("onPointerDown={startWindowDrag}");
    expect(appSource).toContain("isInteractiveDragTarget");
    expect(preloadSource).toContain("window:drag-start");
    expect(preloadSource).toContain("window:drag-move");
    expect(preloadSource).toContain("window:drag-end");
    expect(ipcSource).toContain('ipcMain.handle("window:drag-start"');
    expect(ipcSource).toContain('ipcMain.handle("window:drag-move"');
    expect(ipcSource).toContain('ipcMain.handle("window:drag-end"');
  });
});
