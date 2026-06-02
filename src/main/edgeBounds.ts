export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

const exposedStrip = 10;

export function getEdgeHiddenBounds(bounds: Rectangle, display: Rectangle): Rectangle | null {
  const rightEdge = display.x + display.width;
  const windowRight = bounds.x + bounds.width;
  const bottomEdge = display.y + display.height;
  const windowBottom = bounds.y + bounds.height;

  if (bounds.x < display.x) {
    return { ...bounds, x: display.x - bounds.width + exposedStrip };
  }
  if (windowRight > rightEdge) {
    return { ...bounds, x: rightEdge - exposedStrip };
  }
  if (bounds.y < display.y) {
    return { ...bounds, y: display.y - bounds.height + exposedStrip };
  }
  if (windowBottom > bottomEdge) {
    return { ...bounds, y: bottomEdge - exposedStrip };
  }

  return null;
}

export function getRevealedBounds(bounds: Rectangle, display: Rectangle): Rectangle {
  const rightEdge = display.x + display.width;
  const bottomEdge = display.y + display.height;

  if (bounds.x < display.x) {
    return { ...bounds, x: display.x };
  }

  if (bounds.x + bounds.width > rightEdge) {
    return { ...bounds, x: rightEdge - bounds.width };
  }

  if (bounds.y < display.y) {
    return { ...bounds, y: display.y };
  }

  if (bounds.y + bounds.height > bottomEdge) {
    return { ...bounds, y: bottomEdge - bounds.height };
  }

  return bounds;
}

export function getVisibleBounds(bounds: Rectangle, display: Rectangle): Rectangle {
  const rightEdge = display.x + display.width;
  const bottomEdge = display.y + display.height;
  const width = Math.min(bounds.width, display.width);
  const height = Math.min(bounds.height, display.height);

  return {
    ...bounds,
    width,
    height,
    x: Math.min(Math.max(bounds.x, display.x), rightEdge - width),
    y: Math.min(Math.max(bounds.y, display.y), bottomEdge - height)
  };
}

export function getRevealDecision({
  bounds,
  display,
  cursor,
  armed
}: {
  bounds: Rectangle;
  display: Rectangle;
  cursor: Point;
  armed: boolean;
}): { shouldReveal: boolean; armed: boolean } {
  const exposedBounds = getExposedStripBounds(bounds, display);
  if (!exposedBounds) {
    return { shouldReveal: false, armed: true };
  }

  if (!containsPoint(exposedBounds, cursor)) {
    return { shouldReveal: false, armed: true };
  }

  return { shouldReveal: armed, armed };
}

export function isEdgeHiddenBounds(bounds: Rectangle, display: Rectangle): boolean {
  return getExposedStripBounds(bounds, display) !== null;
}

function getExposedStripBounds(bounds: Rectangle, display: Rectangle): Rectangle | null {
  const rightEdge = display.x + display.width;

  if (bounds.x < display.x) {
    return {
      x: display.x,
      y: bounds.y,
      width: exposedStrip,
      height: bounds.height
    };
  }

  if (bounds.x + bounds.width > rightEdge) {
    return {
      x: rightEdge - exposedStrip,
      y: bounds.y,
      width: exposedStrip,
      height: bounds.height
    };
  }

  if (bounds.y < display.y) {
    return {
      x: bounds.x,
      y: display.y,
      width: bounds.width,
      height: exposedStrip
    };
  }

  const bottomEdge = display.y + display.height;
  if (bounds.y + bounds.height > bottomEdge) {
    return {
      x: bounds.x,
      y: bottomEdge - exposedStrip,
      width: bounds.width,
      height: exposedStrip
    };
  }

  return null;
}

export function containsPoint(bounds: Rectangle, point: Point): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}
