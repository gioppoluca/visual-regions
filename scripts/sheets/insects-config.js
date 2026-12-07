import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { INSECT_SPECIES } from "../visuals/insects/species.js";
export class InsectsConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS = {
    position: {height: 700},
    window: {resizable: true, contentClasses: ["flexcol"]}
  };
  static PARTS = {
    ...super.PARTS,
    form: {...super.PARTS.form, classes: ["scrollable", "flex1"]}
  };
  static get visualTemplate() { return templatePath("visuals/insects"); }
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.showCommonColor = false;
    context.showSurfaceControls = false;
    context.species = INSECT_SPECIES.map(({id}) => ({
      label: `VISUAL_REGIONS.Insects.Species.${id}`,
      enabled: context.visual[`${id}Enabled`], enabledName: `system.${id}Enabled`,
      fields: ["Density", "MinSize", "MaxSize", "Rows"].map(key => ({
        label: `VISUAL_REGIONS.Insects.${key}`, name: `system.${id}${key}`,
        value: context.visual[id + key], min: key === "Rows" ? 1 : key === "Density" ? 0 : 4,
        max: key === "Rows" ? 64 : key === "Density" ? 100 : 256, step: key === "Density" ? 0.5 : 1
      })),
      texture: context.visual[`${id}Texture`], textureName: `system.${id}Texture`
    }));
    return context;
  }
}
