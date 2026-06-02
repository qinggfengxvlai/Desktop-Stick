import { join } from "node:path";

export type RendererEntry =
  | { type: "url"; value: string }
  | { type: "file"; value: string };

export function getRendererEntry({
  appPath,
  devServerUrl
}: {
  appPath: string;
  devServerUrl?: string;
}): RendererEntry {
  if (devServerUrl) {
    return { type: "url", value: devServerUrl };
  }

  return { type: "file", value: join(appPath, "dist", "index.html") };
}
