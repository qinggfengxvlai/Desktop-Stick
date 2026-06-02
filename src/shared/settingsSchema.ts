import { z } from "zod";
import type { AppSettings } from "./types.js";

const excelFileConfigSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  name: z.string().min(1),
  sheetName: z.string().min(1),
  dateColumn: z.string().min(1),
  displayColumns: z.array(z.string().min(1)),
  dateFormat: z.literal("auto"),
  emptyBehavior: z.literal("show-empty-message")
});

const windowSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().min(220),
  height: z.number().min(160),
  opacity: z.number().min(0.3).max(1),
  fontSize: z.number().min(12).max(28),
  alwaysOnTop: z.boolean(),
  enableEdgeAutoHide: z.boolean()
});

const appSettingsSchema = z.object({
  currentPageIndex: z.number().int().min(0),
  refreshIntervalMinutes: z.number().int().min(1).max(1440),
  theme: z.union([z.literal("paper"), z.literal("light"), z.literal("dark")]),
  autoLaunch: z.boolean(),
  window: windowSchema,
  excelFiles: z.array(excelFileConfigSchema)
});

export const defaultSettings: AppSettings = {
  currentPageIndex: 0,
  refreshIntervalMinutes: 5,
  theme: "paper",
  autoLaunch: false,
  window: {
    x: 80,
    y: 80,
    width: 360,
    height: 260,
    opacity: 0.96,
    fontSize: 14,
    alwaysOnTop: true,
    enableEdgeAutoHide: true
  },
  excelFiles: []
};

export function parseSettings(value: unknown): AppSettings {
  const merged = {
    ...defaultSettings,
    ...(isRecord(value) ? value : {}),
    window: {
      ...defaultSettings.window,
      ...(isRecord(value) && isRecord(value.window) ? value.window : {})
    }
  };

  return appSettingsSchema.parse(merged);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
