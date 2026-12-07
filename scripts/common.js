export const MODULE_ID = "visual-regions";
export const templatePath = name => `modules/${MODULE_ID}/templates/${name}.hbs`;
export const localize = key => game.i18n.localize(key);
export function log(...args) {
  if (game.settings.get(MODULE_ID, "debug")) console.debug(`${MODULE_ID} |`, ...args);
}
export function reportError(error, context) {
  console.error(`${MODULE_ID} | ${context}`, error);
}
