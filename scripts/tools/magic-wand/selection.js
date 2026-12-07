import MagicWand from "../../vendor/magic-wand-tool.js";

export function createSelectionImage({data, width, height}) {
  const blocked = new Uint8Array(width * height);
  for (let i = 0; i < blocked.length; i++) blocked[i] = data[i * 4 + 3] === 0;
  return {data, width, height, bytes: 4, blocked};
}

export function applySeeds(image, seeds, tolerance, selection = {data: new Uint8Array(image.blocked.length)}) {
  const {width, blocked} = image;
  for (const seed of seeds) {
    const {x, y, subtract, radius} = seed;
    if (radius) {
      paintStroke(selection.data, width, image.height, seed);
      selection.last = null;
      continue;
    }
    const index = y * width + x;
    const rgba = index * 4;
    const color = (image.data[rgba] << 16) | (image.data[rgba + 1] << 8) | image.data[rgba + 2];
    // Adjacent samples of the same color can reuse a completed connected fill.
    const last = selection.last;
    if (last?.color === color && last.subtract === subtract && last.fill.data[index]) continue;
    const fill = MagicWand.floodFill(image, x, y, tolerance, blocked);
    if (!fill) continue;
    selection.last = {color, subtract, fill};
    const {minX, minY, maxX, maxY} = fill.bounds;
    for (let row = minY; row <= maxY; row++) {
      const end = row * width + maxX;
      for (let i = row * width + minX; i <= end; i++) {
        if (fill.data[i]) selection.data[i] = subtract ? 0 : 1;
      }
    }
  }
  return selection;
}

function paintStroke(data, width, height, {x, y, fromX, fromY, radius, subtract}) {
  const dx = x - fromX, dy = y - fromY;
  const lengthSquared = dx * dx + dy * dy;
  const value = subtract ? 0 : 1;
  const left = Math.max(0, Math.ceil(Math.min(fromX, x) - radius));
  const right = Math.min(width - 1, Math.floor(Math.max(fromX, x) + radius));
  const top = Math.max(0, Math.ceil(Math.min(fromY, y) - radius));
  const bottom = Math.min(height - 1, Math.floor(Math.max(fromY, y) + radius));

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const along = lengthSquared ? Math.max(0, Math.min(1,
        ((col - fromX) * dx + (row - fromY) * dy) / lengthSquared)) : 0;
      const offsetX = col - fromX - dx * along, offsetY = row - fromY - dy * along;
      if (offsetX * offsetX + offsetY * offsetY <= radius * radius) data[row * width + col] = value;
    }
  }
}

export function measureMask(data, width, height) {
  const bounds = {minX: width, minY: height, maxX: -1, maxY: -1};
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[y * width + x]) continue;
      bounds.minX = Math.min(bounds.minX, x);
      bounds.minY = Math.min(bounds.minY, y);
      bounds.maxX = Math.max(bounds.maxX, x);
      bounds.maxY = y;
    }
  }
  return bounds.maxX < 0 ? null : bounds;
}

export function polygonizeMask(mask) {
  const contours = MagicWand.traceContours(mask).map(contour => ({
    ...contour, area: Math.abs(signedDoubleArea(contour.points)) / 2
  })).filter(contour => contour.area > 0);
  if (!contours.some(contour => !contour.inner)) return {shapes: []};

  // Detail is reduced only when the full-resolution geometry exceeds the save budget.
  for (const [tolerance, minArea] of [[0.75, 0], [1.5, 4], [2.5, 12], [4, 24]]) {
    const kept = contours.filter(contour => contour.area >= minArea);
    if (kept.length > 200) continue;
    const shapes = MagicWand.simplifyContours(kept, tolerance, 4)
      .map((contour, index) => {
        const points = polygonPoints(contour.points) ?? polygonPoints(kept[index].points);
        return points && {type: "polygon", hole: contour.inner, points};
      }).filter(Boolean);
    if (shapes.some(shape => !shape.hole)
      && shapes.reduce((count, shape) => count + shape.points.length / 2, 0) <= 12000) {
      return {shapes};
    }
  }
  return {shapes: [], tooComplex: true};
}

function polygonPoints(contour) {
  // The trace repeats the first vertex. Foundry closes its polygons itself.
  const loop = contour.slice(0, -1);
  if (loop.length < 3) return null;
  // The traced coordinates index pixel centers.
  return Math.abs(signedDoubleArea(loop)) > 0 ? loop.flatMap(({x, y}) => [x + 0.5, y + 0.5]) : null;
}

function signedDoubleArea(points) {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area;
}
