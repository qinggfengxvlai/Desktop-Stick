import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defaultSettings, parseSettings } from "../shared/settingsSchema.js";
import type { AppSettings } from "../shared/types.js";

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

export type SettingsStore = ReturnType<typeof createSettingsStore>;
