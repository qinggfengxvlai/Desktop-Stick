import { app, screen } from "electron";
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { registerIpcHandlers } from "../src/main/ipcHandlers.js";
import { applyAutoLaunch } from "../src/main/autoLaunch.js";
import { registerContextMenu } from "../src/main/menuManager.js";
import {
  ensureExcelImportFolder,
  syncSettingsWithExcelImportFolder
} from "../src/main/excelImportFolder.js";
import { getRendererEntry } from "../src/main/rendererEntry.js";
import { createSettingsStore } from "../src/main/settingsStore.js";
import {
  applyEdgeAutoHide,
  createStickerWindow,
  hideWindowAtEdge,
  isCursorInWindow,
  isWindowHiddenAtEdge,
  revealIfCursorTouchesHiddenStrip
} from "../src/main/windowManager.js";
import type { Rectangle } from "../src/main/edgeBounds.js";

function logDebug(msg: string) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  console.error(line.trim());
  try {
    appendFileSync(join(app.getPath("userData"), "debug.log"), line);
  } catch {
    // ignore
  }
}

async function bootstrap() {
  const compiledDir = dirname(fileURLToPath(import.meta.url));
  const store = createSettingsStore(app.getPath("userData"));
  const excelImportFolder = ensureExcelImportFolder(app.getPath("documents"));
  logDebug(`BOOT userData=${app.getPath("userData")} documents=${app.getPath("documents")}`);
  syncExcelImportFolder();
  applyAutoLaunch(app, store.read().autoLaunch);
  const win = createStickerWindow(store.read(), join(compiledDir, "preload.cjs"));
  let ignoreAutoHideMove = false;
  let revealArmed = true;
  let revealedByCursor = false;
  let revealedWindowBounds: Rectangle | null = null;
  let savedHiddenBounds: Rectangle | null = null;
  let windowIsMoving = false;
  let autoHideTimer: ReturnType<typeof setTimeout> | null = null;

  registerIpcHandlers(win, store, syncExcelImportFolder);
  win.webContents.on("did-finish-load", () => logDebug("RENDERER did-finish-load"));
  win.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    logDebug(`RENDERER did-fail-load code=${errorCode} description=${errorDescription} url=${validatedURL}`);
  });
  win.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    logDebug(`RENDERER console level=${level} ${sourceId}:${line} ${message}`);
  });
  registerContextMenu(win);
  function handleWindowMoved() {
    if (ignoreAutoHideMove) {
      ignoreAutoHideMove = false;
      return;
    }

    const settings = store.read();
    if (settings.window.enableEdgeAutoHide && applyEdgeAutoHide(win)) {
      logDebug(`MOVE: auto-hidden at edge, resetting revealedByCursor`);
      revealedByCursor = false;
      revealedWindowBounds = null;
      savedHiddenBounds = null;
      revealArmed = false;
      ignoreAutoHideMove = true;
      return;
    }

    if (isWindowHiddenAtEdge(win)) {
      return;
    }

    if (revealedByCursor) {
      const current = win.getBounds();
      if (
        revealedWindowBounds &&
        Math.abs(current.x - revealedWindowBounds.x) <= 1 &&
        Math.abs(current.y - revealedWindowBounds.y) <= 1
      ) {
        logDebug(`MOVE: spurious (same pos), keeping revealedByCursor=true`);
        return;
      }
      logDebug(`MOVE: window moved away from revealed position, resetting`);
      revealedByCursor = false;
      revealedWindowBounds = null;
      savedHiddenBounds = null;
    }

    persistWindowBounds();
  }

  function scheduleAutoHideCheck() {
    windowIsMoving = true;
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
    }

    autoHideTimer = setTimeout(() => {
      autoHideTimer = null;
      windowIsMoving = false;
      handleWindowMoved();
    }, 350);
  }

  win.on("move", scheduleAutoHideCheck);
  win.on("moved", scheduleAutoHideCheck);
  win.on("resized", persistWindowBounds);

  const revealTimer = setInterval(() => {
    if (!windowIsMoving && !win.isDestroyed()) {
      try {
        if (revealedByCursor) {
          const cursorInWindow = isCursorInWindow(win);
          if (!cursorInWindow) {
            const bounds = win.getBounds();
            const cursor = screen.getCursorScreenPoint();
            logDebug(`POLL: cursor left! cursor=(${cursor.x},${cursor.y}) win=(${bounds.x},${bounds.y},${bounds.width}x${bounds.height})`);
            if (savedHiddenBounds) {
              if (
                revealedWindowBounds &&
                (Math.abs(bounds.x - revealedWindowBounds.x) > 2 ||
                  Math.abs(bounds.y - revealedWindowBounds.y) > 2)
              ) {
                logDebug(`POLL: window was moved manually, resetting`);
                revealedByCursor = false;
                revealedWindowBounds = null;
                savedHiddenBounds = null;
                revealArmed = false;
                return;
              }
              logDebug(`HIDE: moving to ${JSON.stringify(savedHiddenBounds)}`);
              hideWindowAtEdge(win, savedHiddenBounds);
              revealedByCursor = false;
              revealedWindowBounds = null;
              savedHiddenBounds = null;
              revealArmed = false;
            }
            return;
          }
        } else {
          const wasHidden = isWindowHiddenAtEdge(win);
          const hiddenBounds = wasHidden ? { ...win.getBounds() } : null;
          const result = revealIfCursorTouchesHiddenStrip(win, revealArmed);
          if (result.revealed) {
            logDebug(`REVEAL: armed=${revealArmed} hiddenBounds=${hiddenBounds ? 'yes' : 'no'}`);
            ignoreAutoHideMove = true;
            if (hiddenBounds) {
              savedHiddenBounds = hiddenBounds;
              revealedByCursor = true;
              revealedWindowBounds = { ...win.getBounds() };
              logDebug(`REVEAL: saved hiddenBounds, revealedByCursor=true`);
            }
            windowIsMoving = false;
            if (autoHideTimer) {
              clearTimeout(autoHideTimer);
              autoHideTimer = null;
            }
          }
          revealArmed = result.armed;
        }
      } catch (err) {
        logDebug(`POLL ERROR: ${String(err)}`);
      }
    }
  }, 250);
  win.on("closed", () => {
    clearInterval(revealTimer);
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
    }
  });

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

  function syncExcelImportFolder() {
    const syncedSettings = syncSettingsWithExcelImportFolder(store.read(), excelImportFolder);
    store.write(syncedSettings);
    return syncedSettings;
  }

  const rendererEntry = getRendererEntry({
    appPath: app.getAppPath(),
    devServerUrl: process.env.VITE_DEV_SERVER_URL
  });

  if (rendererEntry.type === "url") {
    await win.loadURL(rendererEntry.value);
  } else {
    await win.loadFile(rendererEntry.value);
  }
}

app.whenReady().then(bootstrap);

app.on("window-all-closed", () => {
  app.quit();
});
