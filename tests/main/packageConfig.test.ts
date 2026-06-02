import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
const installerScript = readFileSync(join(process.cwd(), "build", "installer.nsh"), "utf8");

describe("package config", () => {
  it("creates clear shortcuts and distinguishes the installer artifact", () => {
    expect(packageJson.build.productName).toBe("桌面贴纸");
    expect(packageJson.build.nsis).toMatchObject({
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: "桌面贴纸",
      include: "build/installer.nsh"
    });
    expect(packageJson.build.nsis.artifactName).toContain("安装包");
  });

  it("launches the installed app instead of reinstalling when already installed", () => {
    expect(installerScript).toContain("!macro customInit");
    expect(installerScript).toContain("force-install");
    expect(installerScript).toContain("desktop-excel-sticker\\桌面贴纸.exe");
    expect(installerScript).toContain("Exec");
    expect(installerScript).toContain("Quit");
  });
});
