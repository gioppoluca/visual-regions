import { ThornsConfig } from "./thorns-config.js";
export class WildThornsConfig extends ThornsConfig {
  async _prepareContext(options){
    const c=await super._prepareContext(options);c.styleHint="VISUAL_REGIONS.WildThorns.Hint";return c;
  }
}
