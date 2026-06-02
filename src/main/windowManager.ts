import { BrowserWindow, screen } from "electron";
import {
  containsPoint,
  getEdgeHiddenBounds,
  getRevealDecision,
  getRevealedBounds,
  getVisibleBounds,
  isEdgeHiddenBounds,
  Rectangle
} from "./edgeBounds.js";
import type { AppSettings } from "../shared/types.js";

export function createStickerWindow(settings: AppSettings, preloadPath: string): BrowserWindow {
  const display = screen.getDisplayMatching(settings.window).workArea;
  const bounds = getVisibleBounds(settings.window, display);
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: settings.window.alwaysOnTop,
    skipTaskbar: true,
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
  win.setResizable(false);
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
    win.setResizable(true);
    win.setBounds(revealedBounds);
  }
}

export function isWindowHiddenAtEdge(win: BrowserWindow): boolean {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  return isEdgeHiddenBounds(bounds, display);
}

export function isCursorInWindow(win: BrowserWindow): boolean {
  const cursor = screen.getCursorScreenPoint();
  const bounds = win.getBounds();
  return containsPoint(bounds, cursor);
}

export function hideWindowAtEdge(win: BrowserWindow, hiddenBounds: Rectangle): void {
  const currentBounds = win.getBounds();
  win.setBounds({
    ...hiddenBounds,
    width: currentBounds.width,
    height: currentBounds.height
  });
  win.setResizable(false);
}

export function revealIfCursorTouchesHiddenStrip(
  win: BrowserWindow,
  armed: boolean
): { revealed: boolean; armed: boolean } {
  const cursor = screen.getCursorScreenPoint();
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds).workArea;
  const decision = getRevealDecision({ bounds, display, cursor, armed });

  if (decision.shouldReveal) {
    revealFromEdge(win);
    return { revealed: true, armed: true };
  }

  return { revealed: false, armed: decision.armed };
}
