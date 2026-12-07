import { applySeeds, createSelectionImage, measureMask, polygonizeMask } from "./selection.js";

let image;
let current;

self.onmessage = ({data}) => {
  if (data.image) {
    image = createSelectionImage(data.image);
    current = null;
    return;
  }
  if (data.convert) {
    const result = current?.revision === data.revision && current.bounds
      ? polygonizeMask({data: current.selection.data, width: image.width, height: image.height, bounds: current.bounds})
      : {shapes: []};
    self.postMessage({revision: data.revision, ...result});
    return;
  }

  const {revision, seeds, tolerance} = data;
  const previous = current?.tolerance === tolerance && current.seeds.length <= seeds.length
    && current.seeds.every(({x, y, subtract, radius, fromX, fromY}, i) => {
      const seed = seeds[i];
      return x === seed.x && y === seed.y && subtract === seed.subtract
        && radius === seed.radius && fromX === seed.fromX && fromY === seed.fromY;
    }) ? current : null;
  const selection = applySeeds(image, seeds.slice(previous?.seeds.length ?? 0), tolerance, previous?.selection);
  const bounds = measureMask(selection.data, image.width, image.height);
  current = {revision, seeds, tolerance, selection, bounds};
  if (!bounds) {
    self.postMessage({revision, preview: null});
    return;
  }

  const {minX: x, minY: y, maxX, maxY} = bounds;
  const width = maxX - x + 1, height = maxY - y + 1;
  const pixels = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (!selection.data[(y + row) * image.width + x + col]) continue;
      const i = (row * width + col) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = pixels[i + 3] = 255;
    }
  }
  self.postMessage({revision, preview: {pixels, x, y, width, height}}, [pixels.buffer]);
};
