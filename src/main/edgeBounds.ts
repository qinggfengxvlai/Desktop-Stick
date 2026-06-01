export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

const edgeThreshold = 8;
const exposedStrip = 10;

export function getEdgeHiddenBounds(bounds: Rectangle, display: Rectangle): Rectangle | null {
  if (bounds.x >= display.x - edgeThreshold && bounds.x <= display.x + edgeThreshold) {
    return { ...bounds, x: display.x - bounds.width + exposedStrip };
  }

  const rightEdge = display.x + display.width;
  const windowRight = bounds.x + bounds.width;
  if (Math.abs(windowRight - rightEdge) <= edgeThreshold) {
    return { ...bounds, x: rightEdge - exposedStrip };
  }

  if (bounds.y >= display.y - edgeThreshold && bounds.y <= display.y + edgeThreshold) {
    return { ...bounds, y: display.y - bounds.height + exposedStrip };
  }

  return null;
}

export function getRevealedBounds(bounds: Rectangle, display: Rectangle): Rectangle {
  const rightEdge = display.x + display.width;

  if (bounds.x < display.x) {
    return { ...bounds, x: display.x };
  }

  if (bounds.x + bounds.width > rightEdge) {
    return { ...bounds, x: rightEdge - bounds.width };
  }

  if (bounds.y < display.y) {
    return { ...bounds, y: display.y };
  }

  return bounds;
}
