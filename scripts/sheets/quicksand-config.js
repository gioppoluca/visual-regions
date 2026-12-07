import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class QuicksandConfig extends BaseVisualConfig {
  static get visualTemplate() { return templatePath("visuals/quicksand"); }
}
