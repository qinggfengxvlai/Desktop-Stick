import { BrowserWindow, screen } from "electron";
import { getEdgeHiddenBounds, getRevealedBounds } from "./edgeBounds.js";
import type { AppSettings } from "../shared/types.js";

export function createStickerWindow(settings: AppSettings, preloadPath: string): BrowserWindow {
  const win = new BrowserWindow({
    x: settings.window.x,
    y: settings.window.y,
    width: settings.window.width,
    height: settings.window.height,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: settings.window.alwaysOnTop,
    skipTaskbar: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setOpacity(settings.window.opacity);
  win.setAlwaysOnTop(settings.window.alwaysOnTop, "screen-saver");
  return win;
}

export function applyEdgeAutoHide(win: BrowserWindow): boolean {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  const hiddenBounds = getEdgeHiddenBounds(bounds, display);

  if (!hiddenBounds) {
    return false;
  }

  win.setBounds(hiddenBounds);
  return true;
}

export function revealFromEdge(win: BrowserWindow): void {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  const revealedBounds = getRevealedBounds(bounds, display);

  if (
    revealedBounds.x !== bounds.x ||
    revealedBounds.y !== bounds.y ||
    revealedBounds.width !== bounds.width ||
    revealedBounds.height !== bounds.height
  ) {
    win.setBounds(revealedBounds);
  }
}

export function revealIfCursorTouchesHiddenStrip(win: BrowserWindow): void {
  const cursor = screen.getCursorScreenPoint();
  const bounds = win.getBounds();
  const insideWindowBounds =
    cursor.x >= bounds.x &&
    cursor.x <= bounds.x + bounds.width &&
    cursor.y >= bounds.y &&
    cursor.y <= bounds.y + bounds.height;

  if (insideWindowBounds) {
    revealFromEdge(win);
  }
}
