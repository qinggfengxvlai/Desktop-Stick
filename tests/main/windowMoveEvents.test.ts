import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const mainSource = readFileSync(join(process.cwd(), "electron/main.ts"), "utf8");

describe("window move events", () => {
  it("debounces edge auto-hide while the window is moving", () => {
    expect(mainSource).toContain("let windowIsMoving = false;");
    expect(mainSource).toContain("function scheduleAutoHideCheck()");
    expect(mainSource).toContain('win.on("move", scheduleAutoHideCheck)');
    expect(mainSource).toContain('win.on("moved", scheduleAutoHideCheck)');
    expect(mainSource).toContain("if (!windowIsMoving && !win.isDestroyed())");
    expect(mainSource).not.toContain('win.on("move", handleWindowMoved)');
  });
});
