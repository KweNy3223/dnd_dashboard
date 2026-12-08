export const DEFAULT_LAYOUTS = {
  initiative: { x: 100, y: 100, width: 360, height: 450, minWidth: 310, minHeight: 200 },
  dice: { x: 50, y: 50, width: 320, height: 460, minWidth: 250, minHeight: 150 },
  notes: { x: 200, y: 200, width: 350, height: 350, minWidth: 250, minHeight: 150 },
  timer: { x: 150, y: 150, width: 300, height: 260, minWidth: 280, minHeight: 220 },
  effects: { x: 200, y: 200, width: 380, height: 300, minWidth: 320, minHeight: 200 },
  bossTracker: { x: 300, y: 100, width: 380, height: 400, minWidth: 320, minHeight: 346 },
};

function fitSize(value, minimum, available) {
  return Math.min(available, Math.max(minimum, parseFloat(value)));
}

export function dragCardPosition(start, dx, dy, limits, grid) {
  const move = (position, delta, limit) => Math.max(0, Math.min(limit, position + Math.round(delta / grid) * grid));
  return { x: move(start.x, dx, limits.x), y: move(start.y, dy, limits.y) };
}

export function visibleLayout(type, saved, viewport, minimized) {
  const { x, y, width, height, minWidth, minHeight } = { ...DEFAULT_LAYOUTS[type], ...saved };
  if (!viewport.width || !viewport.height) return { x, y, width, height, minWidth, minHeight };
  const fittedWidth = fitSize(width, minWidth, viewport.width);
  const fittedHeight = fitSize(height, minHeight, viewport.height);
  return {
    x: Math.max(0, Math.min(x, viewport.width - fittedWidth)),
    y: Math.max(0, Math.min(y, viewport.height - (minimized ? 68 : fittedHeight))),
    width: fittedWidth,
    height: fittedHeight,
    minWidth: Math.min(minWidth, viewport.width),
    minHeight: Math.min(minHeight, viewport.height),
  };
}
