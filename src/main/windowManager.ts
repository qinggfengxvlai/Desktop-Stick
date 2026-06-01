import { BrowserWindow, screen } from "electron";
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

export function applyEdgeAutoHide(win: BrowserWindow): void {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  const threshold = 8;

  if (bounds.x <= display.x + threshold) {
    win.setBounds({ ...bounds, x: display.x - bounds.width + 10 });
  } else if (bounds.x + bounds.width >= display.x + display.width - threshold) {
    win.setBounds({ ...bounds, x: display.x + display.width - 10 });
  } else if (bounds.y <= display.y + threshold) {
    win.setBounds({ ...bounds, y: display.y - bounds.height + 10 });
  }
}

export function revealFromEdge(win: BrowserWindow): void {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;

  if (bounds.x < display.x) {
    win.setBounds({ ...bounds, x: display.x });
  } else if (bounds.x > display.x + display.width - 20) {
    win.setBounds({ ...bounds, x: display.x + display.width - bounds.width });
  } else if (bounds.y < display.y) {
    win.setBounds({ ...bounds, y: display.y });
  }
}
