import { app } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { registerIpcHandlers } from "../src/main/ipcHandlers.js";
import { showContextMenu } from "../src/main/menuManager.js";
import { createSettingsStore } from "../src/main/settingsStore.js";
import {
  applyEdgeAutoHide,
  createStickerWindow,
  revealIfCursorTouchesHiddenStrip
} from "../src/main/windowManager.js";

async function bootstrap() {
  const compiledDir = dirname(fileURLToPath(import.meta.url));
  const store = createSettingsStore(app.getPath("userData"));
  const win = createStickerWindow(store.read(), join(compiledDir, "preload.js"));
  let ignoreAutoHideMove = false;

  registerIpcHandlers(win, store);
  win.webContents.on("context-menu", () => showContextMenu(win));
  win.on("moved", () => {
    if (ignoreAutoHideMove) {
      ignoreAutoHideMove = false;
      return;
    }

    const settings = store.read();
    if (settings.window.enableEdgeAutoHide && applyEdgeAutoHide(win)) {
      ignoreAutoHideMove = true;
      return;
    }

    persistWindowBounds();
  });
  win.on("resized", persistWindowBounds);

  const revealTimer = setInterval(() => {
    if (!win.isDestroyed()) {
      revealIfCursorTouchesHiddenStrip(win);
    }
  }, 250);
  win.on("closed", () => clearInterval(revealTimer));

  function persistWindowBounds() {
    const settings = store.read();
    const bounds = win.getBounds();
    store.write({
      ...settings,
      window: {
        ...settings.window,
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height
      }
    });
  }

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
