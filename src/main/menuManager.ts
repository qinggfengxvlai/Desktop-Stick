import { Menu, type BrowserWindow } from "electron";

const windowsContextMenuMessage = 0x007b;
const windowsRightButtonUpMessage = 0x0205;
const duplicatePopupWindowMs = 200;
let lastPopupAt = 0;

export function registerContextMenu(win: BrowserWindow): void {
  win.webContents.on("context-menu", () => showContextMenu(win));

  if (process.platform !== "win32") {
    return;
  }

  win.hookWindowMessage(windowsContextMenuMessage, () => showContextMenu(win));
  win.hookWindowMessage(windowsRightButtonUpMessage, () => showContextMenu(win));
}

export function showContextMenu(win: BrowserWindow): void {
  if (win.isDestroyed()) {
    return;
  }

  const now = Date.now();
  if (now - lastPopupAt < duplicatePopupWindowMs) {
    return;
  }
  lastPopupAt = now;

  const menu = Menu.buildFromTemplate([
    { label: "设置", click: () => win.webContents.send("menu:settings") },
    { label: "重新加载 Excel", click: () => win.webContents.send("menu:reload") },
    { type: "separator" },
    { label: "上一页", click: () => win.webContents.send("menu:previous-page") },
    { label: "下一页", click: () => win.webContents.send("menu:next-page") },
    { type: "separator" },
    {
      label: "始终置顶",
      type: "checkbox",
      checked: win.isAlwaysOnTop(),
      click: (item) => win.setAlwaysOnTop(item.checked, "screen-saver")
    },
    { type: "separator" },
    { label: "关闭", click: () => win.close() }
  ]);

  menu.popup({ window: win });
}
