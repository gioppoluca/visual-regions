import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { POND_GROUPS } from "../visuals/pond/groups.js";
export class PondConfig extends BaseVisualConfig {
  static get visualTemplate() { return templatePath("visuals/pond"); }
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.opacityLabel = "VISUAL_REGIONS.Pond.Opacity";
    context.pondGroups = POND_GROUPS.map(({id, label}) => {
      const fields = {};
      for (const key of ["Enabled", "Color", "Density", "MinSize", "MaxSize", "Texture", "Rows"]) {
        fields[key] = {name: `system.${id}${key}`, value: context.visual[`${id}${key}`]};
      }
      return {label: `VISUAL_REGIONS.Pond.${label}`,
        densityHint: id === "wavelets" ? "VISUAL_REGIONS.Pond.WaveletsDensityHint" : id === "waterRings" ? "VISUAL_REGIONS.Pond.RingsDensityHint" : `VISUAL_REGIONS.Pond.${id === "plants" || id === "typha" || id === "shore" || id === "wavelets" ? "BoundaryDensityHint" : "AreaDensityHint"}`, ...fields};
    });
    return context;
  }
}
