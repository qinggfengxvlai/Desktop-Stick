import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSettingsStore } from "../../src/main/settingsStore";

let dir = "";

afterEach(() => {
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = "";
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
