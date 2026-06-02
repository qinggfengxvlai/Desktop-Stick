const excelEpoch = Date.UTC(1899, 11, 30);
const oneDay = 24 * 60 * 60 * 1000;

export function normalizeToLocalDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatLocalDate(value);
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return formatLocalDate(new Date(excelEpoch + value * oneDay));
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  const chinese = trimmed.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
  if (chinese) {
    return fromParts(chinese[1], chinese[2], chinese[3]);
  }

  const slashOrDash = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (slashOrDash) {
    return fromParts(slashOrDash[1], slashOrDash[2], slashOrDash[3]);
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return formatLocalDate(parsed);
  }

  return null;
}

export function todayLocalDate(): string {
  return formatLocalDate(new Date());
}

export function weekdayLabelForLocalDate(localDate: string): string | null {
  const parts = localDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!parts) {
    return null;
  }

  const date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  if (
    date.getFullYear() !== Number(parts[1]) ||
    date.getMonth() !== Number(parts[2]) - 1 ||
    date.getDate() !== Number(parts[3])
  ) {
    return null;
  }

  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][date.getDay()];
}

function fromParts(year: string, month: string, day: string): string | null {
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }
  return formatLocalDate(date);
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
