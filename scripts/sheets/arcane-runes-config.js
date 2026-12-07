import { RunesConfig } from "./runes-config.js";
export class ArcaneRunesConfig extends RunesConfig {
  async _prepareContext(options){
    const c=await super._prepareContext(options);c.styleHint="VISUAL_REGIONS.ArcaneRunes.Hint";return c;
  }
}
