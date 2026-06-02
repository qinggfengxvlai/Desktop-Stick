import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getRendererEntry } from "../../src/main/rendererEntry";

describe("rendererEntry", () => {
  it("uses the dev server url during development", () => {
    expect(
      getRendererEntry({
        appPath: "C:\\app\\resources\\app.asar",
        devServerUrl: "http://127.0.0.1:5173"
      })
    ).toEqual({ type: "url", value: "http://127.0.0.1:5173" });
  });

  it("loads the packaged renderer from the app path", () => {
    const appPath = "C:\\Users\\RottenWhiksey\\AppData\\Local\\Programs\\desktop-excel-sticker\\resources\\app.asar";

    expect(getRendererEntry({ appPath })).toEqual({
      type: "file",
      value: join(appPath, "dist", "index.html")
    });
  });
});
