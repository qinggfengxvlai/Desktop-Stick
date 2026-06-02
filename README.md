# 桌面贴纸

桌面贴纸是一个 Windows 桌面小工具，用于从指定文件夹自动读取 Excel/CSV 文件，并把表格内容按日期展示成始终置顶的桌面贴纸。每个表格文件对应一个页面，可以翻页查看。

## 功能说明

- 自动读取 `文档/桌面贴纸Excel` 文件夹内的 `.xlsx`、`.xls`、`.csv` 文件。
- 每个 Excel/CSV 文件自动生成一个贴纸页面。
- 按日期列匹配当天内容；如果没有日期列，则每天展示相同的全部内容。
- 当配置的展示列不存在时，默认展示除日期列以外的所有列。
- 支持手动设置工作表、日期列、展示列、页面名称。
- 支持上一页/下一页翻页。
- 支持始终置顶、透明度、字体大小、贴边自动隐藏。
- 支持全页面拖动，不占用任务栏图标。
- 支持右键菜单：设置、重新加载 Excel、上一页、下一页、始终置顶、关闭。
- 支持开机自动启动。
- 安装包会自动检测本机是否已安装：已安装则直接启动，未安装才进入安装流程。

## 使用方法

### 安装和启动

1. 运行安装包：

   ```text
   release/桌面贴纸 安装包 0.1.0.exe
   ```

2. 安装完成后，从桌面快捷方式或开始菜单启动 `桌面贴纸`。

3. 已安装后再次双击安装包，会直接启动应用；如需强制重新安装，可使用：

   ```powershell
   .\release\桌面贴纸 安装包 0.1.0.exe --force-install
   ```

### 添加表格文件

应用会自动创建并读取以下文件夹：

```text
C:\Users\<你的用户名>\Documents\桌面贴纸Excel
```

把 `.xlsx`、`.xls`、`.csv` 文件放入该文件夹后，右键贴纸选择 `重新加载 Excel`，或重启应用即可加载。

### 表格格式

推荐包含一列日期，例如：

| 日期 | 事项 | 负责人 |
| --- | --- | --- |
| 2026-06-02 | 晨会 | 小李 |

日期列支持常见格式：

- `2026-06-02`
- `2026/6/2`
- `2026年6月2日`
- Excel 日期单元格

如果表格没有日期列，应用不会报错，会每天展示相同的所有行。

### 设置项

点击贴纸左下角 `设置`，或右键贴纸打开菜单后选择 `设置`。

可配置：

- 开机自动启动
- 始终置顶
- 贴边隐藏
- 透明度
- 字体大小
- Excel/CSV 文件
- 页面名称
- 工作表
- 日期列
- 展示列

展示列使用英文逗号分隔，例如：

```text
日类型,建议时长,阶段,今日任务,技术/乐理重点
```

如果填写的展示列不存在，应用会自动展示除日期列外的所有列。

### 贴边隐藏

拖动贴纸时，只要贴纸边框超出屏幕工作区，就会自动隐藏到屏幕边缘；鼠标再次触碰边缘露出的区域会唤出贴纸。

## 开发使用

安装依赖：

```powershell
npm install
```

开发运行：

```powershell
npm run dev:electron
```

运行测试：

```powershell
npm run test:run
```

类型检查：

```powershell
npm run lint:types
```

打包 Windows 安装包：

```powershell
npm run package:win:mirror
```

## 代码简介

```text
electron/
  main.ts          Electron 主进程入口，负责窗口创建、菜单、贴边隐藏和启动流程
  preload.cts     预加载脚本，向渲染进程暴露安全 IPC API

src/main/
  windowManager.ts       桌面贴纸窗口创建、显示/隐藏、贴边逻辑
  edgeBounds.ts          贴边隐藏与唤出的边界计算
  ipcHandlers.ts         设置、Excel 读取、窗口拖动等 IPC 处理
  menuManager.ts         右键菜单
  excelImportFolder.ts   自动导入文件夹扫描
  autoLaunch.ts          Windows 开机启动项读写
  rendererEntry.ts       开发/打包环境下渲染入口解析

src/shared/
  excelService.ts        Excel/CSV 预览与当天内容读取
  date.ts                日期解析、归一化、星期计算
  settingsSchema.ts      设置默认值与校验
  types.ts               共享类型定义

src/renderer/
  App.tsx                前端主组件，负责页面状态、设置、翻页和拖动
  api.ts                 渲染进程 API 封装
  features/settings/     设置界面
  features/sticker/      贴纸显示界面
  styles.css             贴纸样式

tests/
  main/                  主进程逻辑测试
  shared/                Excel、日期、设置等共享逻辑测试
  renderer/              前端组件和样式行为测试
```

## 许可证

当前项目未声明开源许可证。公开发布前建议补充合适的 LICENSE 文件。
