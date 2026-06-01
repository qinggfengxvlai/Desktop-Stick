import { describe, expect, it } from "vitest";
import { getEdgeHiddenBounds, getRevealedBounds } from "../../src/main/edgeBounds";

const display = { x: 0, y: 0, width: 1920, height: 1040 };

describe("edgeBounds", () => {
  it("hides a window dragged to the left edge", () => {
    expect(getEdgeHiddenBounds({ x: 3, y: 120, width: 360, height: 260 }, display)).toEqual({
      x: -350,
      y: 120,
      width: 360,
      height: 260
    });
  });

  it("hides a window dragged to the right edge", () => {
    expect(getEdgeHiddenBounds({ x: 1558, y: 120, width: 360, height: 260 }, display)).toEqual({
      x: 1910,
      y: 120,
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
});
