import { execFileSync } from "node:child_process";

const runKey = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";
const runValueName = "桌面贴纸";

interface LoginItemSettings {
  openAtLogin: boolean;
}

interface AutoLaunchApp {
  getLoginItemSettings(): LoginItemSettings;
  setLoginItemSettings(settings: { openAtLogin: boolean; path?: string }): void;
}

type CommandRunner = (file: string, args: string[]) => string;

export function readAutoLaunchEnabled(
  app: AutoLaunchApp,
  commandRunner: CommandRunner = runCommand,
  platform = process.platform
): boolean {
  if (platform !== "win32") {
    return app.getLoginItemSettings().openAtLogin;
  }

  try {
    const output = commandRunner("reg", ["query", runKey, "/v", runValueName]);
    return output.includes(runValueName);
  } catch {
    return false;
  }
}

export function applyAutoLaunch(
  app: AutoLaunchApp,
  enabled: boolean,
  executablePath = process.execPath,
  commandRunner: CommandRunner = runCommand,
  platform = process.platform
): void {
  if (platform !== "win32") {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      path: executablePath
    });
    return;
  }

  if (enabled) {
    commandRunner("reg", [
      "add",
      runKey,
      "/v",
      runValueName,
      "/t",
      "REG_SZ",
      "/d",
      `"${executablePath}"`,
      "/f"
    ]);
    return;
  }

  try {
    commandRunner("reg", ["delete", runKey, "/v", runValueName, "/f"]);
  } catch {
    // The startup value may not exist yet; disabling should still be idempotent.
  }
}

function runCommand(file: string, args: string[]): string {
  return execFileSync(file, args, { encoding: "utf8", windowsHide: true });
}
