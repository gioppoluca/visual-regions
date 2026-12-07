export const ATLAS_COLUMNS = 4;
const atlases = new Map();

/** Square cells; horizontal resolution determines both cell dimensions. */
export function sliceSpriteAtlas(texture, rows) {
  if (!Number.isInteger(rows) || rows < 1) throw new Error(game.i18n.localize("VISUAL_REGIONS.Atlas.InvalidRows"));
  const size = texture.width / ATLAS_COLUMNS;
  if (Math.abs(texture.height - size * rows) > 0.5) {
    throw new Error(game.i18n.format("VISUAL_REGIONS.Atlas.InvalidDimensions", {
      width: texture.width, height: texture.height, expected: size * rows, rows
    }));
  }
  return Array.from({length: ATLAS_COLUMNS * rows}, (_, i) => new PIXI.Texture(texture.baseTexture,
    new PIXI.Rectangle((i % ATLAS_COLUMNS) * size, Math.floor(i / ATLAS_COLUMNS) * size, size, size)));
}

export function loadSpriteAtlas(path, rows) {
  const key = JSON.stringify([path, rows]);
  if (!atlases.has(key)) atlases.set(key, PIXI.Assets.load(path).then(texture => sliceSpriteAtlas(texture, rows)));
  return atlases.get(key);
}
