import { Menu, type BrowserWindow } from "electron";

export function showContextMenu(win: BrowserWindow): void {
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
