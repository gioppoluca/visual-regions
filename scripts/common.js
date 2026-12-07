export const MODULE_ID = "visual-regions";
export const LAVA_CRUST_ATLAS = `modules/${MODULE_ID}/assets/lava/crust-atlas.png`;
export const RIVER_BED_TEXTURE = `modules/${MODULE_ID}/assets/pond/water-bed.png`;
export const SPIKES_ATLAS = `modules/${MODULE_ID}/assets/spikes/spikes-layers.png`;
export const WEB_ATLAS = `modules/${MODULE_ID}/assets/web/web-atlas.png`;
export const MOSS_ATLAS = `modules/${MODULE_ID}/assets/moss/moss-atlas.png`;
export const MOSS_MASK = `modules/${MODULE_ID}/assets/moss/moss-mask.png`;
export const SMOKE_ATLAS = `modules/${MODULE_ID}/assets/smoke/smoke-atlas.png`;
export const templatePath = name => `modules/${MODULE_ID}/templates/${name}.hbs`;
export const localize = key => game.i18n.localize(key);
export function log(...args) {
  if (game.settings.get(MODULE_ID, "debug")) console.debug(`${MODULE_ID} |`, ...args);
}
export function reportError(error, context) {
  console.error(`${MODULE_ID} | ${context}`, error);
}
