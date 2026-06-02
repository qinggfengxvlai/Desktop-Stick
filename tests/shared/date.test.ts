import { describe, expect, it } from "vitest";
import { normalizeToLocalDate, weekdayLabelForLocalDate } from "../../src/shared/date";

describe("normalizeToLocalDate", () => {
  it("normalizes ISO date text", () => {
    expect(normalizeToLocalDate("2026-06-01")).toBe("2026-06-01");
  });

  it("normalizes slash date text", () => {
    expect(normalizeToLocalDate("2026/6/1")).toBe("2026-06-01");
  });

  it("normalizes Chinese date text", () => {
    expect(normalizeToLocalDate("2026年6月1日")).toBe("2026-06-01");
  });

  it("normalizes Excel serial dates", () => {
    expect(normalizeToLocalDate(46174)).toBe("2026-06-01");
  });

  it("returns null for unknown values", () => {
    expect(normalizeToLocalDate("not a date")).toBeNull();
  });
});

describe("weekdayLabelForLocalDate", () => {
  it("formats weekday labels from local dates", () => {
    expect(weekdayLabelForLocalDate("2026-06-02")).toBe("周二");
    expect(weekdayLabelForLocalDate("2026-06-03")).toBe("周三");
  });
});
