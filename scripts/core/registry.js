import { MODULE_ID } from "../common.js";
import { isDeveloperMode } from "../settings.js";
import { BaseVisual } from "./base-visual.js";
import { BaseVisualBehavior } from "../behaviors/base-visual-behavior.js";

export class VisualRegistry {
  #types = new Map();

  /** Register during init, before Foundry initializes document sheets. */
  register(id, {label, hint, icon = "fa-solid fa-wand-magic-sparkles", model, visual, sheet, developerOnly = false}) {
    const type = `${MODULE_ID}.${id}`;
    if (this.#types.has(type)) throw new Error(`Duplicate visual type: ${type}`);
    if (!(visual.prototype instanceof BaseVisual)) throw new TypeError("visual must extend BaseVisual");
    if (!(model.prototype instanceof BaseVisualBehavior)) throw new TypeError("model must extend BaseVisualBehavior");
    this.#types.set(type, Object.freeze({type, label, model, visual, sheet, developerOnly}));
    CONFIG.RegionBehavior.dataModels[type] = model;
    CONFIG.RegionBehavior.typeLabels[type] = `TYPES.RegionBehavior.${type}`;
    CONFIG.RegionBehavior.typeHints[type] = hint;
    CONFIG.RegionBehavior.typeIcons[type] = icon;
    foundry.applications.apps.DocumentSheetConfig.registerSheet(
      CONFIG.RegionBehavior.documentClass, MODULE_ID, sheet,
      {types: [type], makeDefault: true, label}
    );
    return type;
  }

  get(type) { return this.#types.get(type); }
  entries() { return Array.from(this.#types.values()); }
  getLabel(type) {
    const definition = this.get(type);
    return definition ? `Visual: ${game.i18n.localize(definition.label)}` : null;
  }

  /** Resolve after package initialization has finished configuring type labels. */
  refreshLabels() {
    for (const {type} of this.#types.values()) {
      const name = this.getLabel(type);
      const labels = game.i18n.translations.TYPES ??= {};
      (labels.RegionBehavior ??= {})[type] = name;
      CONFIG.RegionBehavior.typeLabels[type] = name;
    }
  }
  isEnabled(type) {
    const definition = this.get(type);
    return Boolean(definition && (!definition.developerOnly || isDeveloperMode()));
  }
}
export const visualRegistry = new VisualRegistry();
