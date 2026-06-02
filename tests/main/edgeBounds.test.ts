import { describe, expect, it } from "vitest";
import {
  containsPoint,
  getEdgeHiddenBounds,
  getRevealDecision,
  getRevealedBounds,
  getVisibleBounds,
  isEdgeHiddenBounds
} from "../../src/main/edgeBounds";

const display = { x: 0, y: 0, width: 1920, height: 1040 };

describe("edgeBounds", () => {
  it("does not hide while the window is still fully inside the display", () => {
    expect(getEdgeHiddenBounds({ x: 3, y: 3, width: 360, height: 260 }, display)).toBeNull();
    expect(getEdgeHiddenBounds({ x: 1557, y: 779, width: 360, height: 260 }, display)).toBeNull();
  });

  it("hides a window when its left edge crosses the display", () => {
    expect(getEdgeHiddenBounds({ x: -1, y: 120, width: 360, height: 260 }, display)).toEqual({
      x: -350,
      y: 120,
      width: 360,
      height: 260
    });
  });

  it("hides a window when its right edge crosses the display", () => {
    expect(getEdgeHiddenBounds({ x: 1561, y: 120, width: 360, height: 260 }, display)).toEqual({
      x: 1910,
      y: 120,
      width: 360,
      height: 260
    });
  });

  it("hides a window when its top edge crosses the display", () => {
    expect(getEdgeHiddenBounds({ x: 90, y: -1, width: 360, height: 260 }, display)).toEqual({
      x: 90,
      y: -250,
      width: 360,
      height: 260
    });
  });

  it("hides a window when its bottom edge crosses the display", () => {
    expect(getEdgeHiddenBounds({ x: 90, y: 781, width: 360, height: 260 }, display)).toEqual({
      x: 90,
      y: 1030,
      width: 360,
      height: 260
    });
  });

  it("reveals a window hidden at the top edge", () => {
    expect(getRevealedBounds({ x: 90, y: -250, width: 360, height: 260 }, display)).toEqual({
      x: 90,
      y: 0,
      width: 360,
      height: 260
    });
  });

  it("detects windows already hidden at an edge", () => {
    expect(isEdgeHiddenBounds({ x: 1910, y: 120, width: 360, height: 260 }, display)).toBe(true);
    expect(isEdgeHiddenBounds({ x: 90, y: 1030, width: 360, height: 260 }, display)).toBe(true);
    expect(isEdgeHiddenBounds({ x: 100, y: 120, width: 360, height: 260 }, display)).toBe(false);
  });

  it("moves startup bounds back into the visible display", () => {
    expect(getVisibleBounds({ x: 2550, y: 120, width: 360, height: 260 }, display)).toEqual({
      x: 1560,
      y: 120,
      width: 360,
      height: 260
    });
  });

  it("does not reveal immediately while the cursor is still on the hidden strip", () => {
    expect(
      getRevealDecision({
        bounds: { x: 1910, y: 120, width: 360, height: 260 },
        display,
        cursor: { x: 1918, y: 180 },
        armed: false
      })
    ).toEqual({ shouldReveal: false, armed: false });
  });

  it("reveals after the cursor leaves the strip and returns", () => {
    expect(
      getRevealDecision({
        bounds: { x: 1910, y: 120, width: 360, height: 260 },
        display,
        cursor: { x: 1500, y: 180 },
        armed: false
      })
    ).toEqual({ shouldReveal: false, armed: true });

    expect(
      getRevealDecision({
        bounds: { x: 1910, y: 120, width: 360, height: 260 },
        display,
        cursor: { x: 1918, y: 180 },
        armed: true
      })
    ).toEqual({ shouldReveal: true, armed: true });
  });

  it("containsPoint returns true for a point inside the rectangle", () => {
    const rect = { x: 100, y: 200, width: 300, height: 150 };
    expect(containsPoint(rect, { x: 100, y: 200 })).toBe(true);
    expect(containsPoint(rect, { x: 400, y: 350 })).toBe(true);
    expect(containsPoint(rect, { x: 250, y: 275 })).toBe(true);
  });

  it("containsPoint returns false for a point outside the rectangle", () => {
    const rect = { x: 100, y: 200, width: 300, height: 150 };
    expect(containsPoint(rect, { x: 99, y: 200 })).toBe(false);
    expect(containsPoint(rect, { x: 100, y: 199 })).toBe(false);
    expect(containsPoint(rect, { x: 401, y: 350 })).toBe(false);
    expect(containsPoint(rect, { x: 400, y: 351 })).toBe(false);
  });
});
