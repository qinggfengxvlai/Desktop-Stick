import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const mainSource = readFileSync(join(process.cwd(), "electron/main.ts"), "utf8");
const menuSource = readFileSync(join(process.cwd(), "src/main/menuManager.ts"), "utf8");

describe("context menu registration", () => {
  it("registers both renderer and native Windows context menu handlers", () => {
    expect(mainSource).toContain("registerContextMenu(win)");
    expect(menuSource).toContain('win.webContents.on("context-menu"');
    expect(menuSource).toContain("hookWindowMessage");
    expect(menuSource).toContain("windowsContextMenuMessage");
    expect(menuSource).toContain("windowsRightButtonUpMessage");
  });
});
