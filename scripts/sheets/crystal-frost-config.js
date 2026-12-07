import { FrostConfig } from "./frost-config.js";
export class CrystalFrostConfig extends FrostConfig {
  async _prepareContext(options){
    const c=await super._prepareContext(options);c.styleHint="VISUAL_REGIONS.CrystalFrost.Hint";return c;
  }
}
