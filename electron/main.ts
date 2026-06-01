import { app } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { registerIpcHandlers } from "../src/main/ipcHandlers.js";
import { showContextMenu } from "../src/main/menuManager.js";
import { createSettingsStore } from "../src/main/settingsStore.js";
import { createStickerWindow } from "../src/main/windowManager.js";

async function bootstrap() {
  const compiledDir = dirname(fileURLToPath(import.meta.url));
  const store = createSettingsStore(app.getPath("userData"));
  const win = createStickerWindow(store.read(), join(compiledDir, "preload.js"));

  registerIpcHandlers(win, store);
  win.webContents.on("context-menu", () => showContextMenu(win));

  if (process.env.VITE_DEV_SERVER_URL) {
    await win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    await win.loadFile("dist/index.html");
  }
}

app.whenReady().then(bootstrap);

app.on("window-all-closed", () => {
  app.quit();
});
