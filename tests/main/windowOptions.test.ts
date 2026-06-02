import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const windowManagerSource = readFileSync(
  join(process.cwd(), "src/main/windowManager.ts"),
  "utf8"
);

describe("window options", () => {
  it("keeps the sticker window out of the taskbar", () => {
    expect(windowManagerSource).toContain("skipTaskbar: true");
  });
});
