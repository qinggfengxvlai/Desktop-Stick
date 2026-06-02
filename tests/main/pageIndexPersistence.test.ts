import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(join(process.cwd(), "src/renderer/App.tsx"), "utf8");
const ipcSource = readFileSync(join(process.cwd(), "src/main/ipcHandlers.ts"), "utf8");

describe("page index persistence", () => {
  it("saves page changes without applying window bounds", () => {
    const changePageStart = appSource.indexOf("const changePage = useCallback");
    const changePageEnd = appSource.indexOf("useEffect(() =>", changePageStart);
    const changePageSource = appSource.slice(changePageStart, changePageEnd);

    expect(changePageSource).toContain("desktopSticker.settings.savePageIndex(nextIndex)");
    expect(changePageSource).not.toContain("desktopSticker.settings.save(nextSettings)");

    const handlerStart = ipcSource.indexOf('ipcMain.handle("settings:save-page-index"');
    const handlerEnd = ipcSource.indexOf('ipcMain.handle("excel:pick-files"', handlerStart);
    const handlerSource = ipcSource.slice(handlerStart, handlerEnd);

    expect(handlerSource).toContain("currentPageIndex");
    expect(handlerSource).not.toContain("win.setBounds");
  });
});
