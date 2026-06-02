import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, normalize } from "node:path";
import type { AppSettings, ExcelFileConfig } from "../shared/types.js";

const importedFileIdPrefix = "import-folder:";
const excelImportFolderName = "桌面贴纸Excel";

export function getExcelImportFolderPath(documentsPath: string): string {
  return join(documentsPath, excelImportFolderName);
}

export function ensureExcelImportFolder(documentsPath: string): string {
  const folderPath = getExcelImportFolderPath(documentsPath);
  mkdirSync(folderPath, { recursive: true });
  return folderPath;
}

export function syncSettingsWithExcelImportFolder(
  settings: AppSettings,
  folderPath: string
): AppSettings {
  if (!existsSync(folderPath)) {
    mkdirSync(folderPath, { recursive: true });
  }

  const importedFiles = readExcelFiles(folderPath);
  const manualFiles = settings.excelFiles.filter((file) => !isImportedFolderFile(file));
  const existingImportedByPath = new Map(
    settings.excelFiles
      .filter(isImportedFolderFile)
      .map((file) => [normalizePath(file.path), file])
  );
  const manualPaths = new Set(manualFiles.map((file) => normalizePath(file.path)));
  const nextImportedFiles = importedFiles
    .filter((filePath) => !manualPaths.has(normalizePath(filePath)))
    .map((filePath) => {
      const existing = existingImportedByPath.get(normalizePath(filePath));
      return existing ?? createImportedExcelConfig(filePath);
    });
  const excelFiles = [...manualFiles, ...nextImportedFiles];

  return {
    ...settings,
    currentPageIndex:
      excelFiles.length === 0 ? 0 : Math.min(settings.currentPageIndex, excelFiles.length - 1),
    excelFiles
  };
}

function readExcelFiles(folderPath: string): string[] {
  return readdirSync(folderPath)
    .filter((name) => isSupportedDataFileName(name))
    .map((name) => join(folderPath, name))
    .filter((filePath) => statSync(filePath).isFile())
    .sort((left, right) => left.localeCompare(right));
}

function createImportedExcelConfig(filePath: string): ExcelFileConfig {
  return {
    id: `${importedFileIdPrefix}${normalizePath(filePath)}`,
    path: filePath,
    name: basename(filePath),
    sheetName: "Sheet1",
    dateColumn: "日期",
    displayColumns: ["事项"],
    dateFormat: "auto",
    emptyBehavior: "show-empty-message"
  };
}

function isImportedFolderFile(file: ExcelFileConfig): boolean {
  return file.id.startsWith(importedFileIdPrefix);
}

function isSupportedDataFileName(name: string): boolean {
  const extension = extname(name).toLowerCase();
  return (
    !name.startsWith("~$") &&
    (extension === ".xlsx" || extension === ".xls" || extension === ".csv")
  );
}

function normalizePath(filePath: string): string {
  return normalize(filePath).toLowerCase();
}
