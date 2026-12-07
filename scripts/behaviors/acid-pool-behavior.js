import { MODULE_ID } from "../common.js";
import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class AcidPoolBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f = foundry.data.fields;
    return {
      ...super.defineSchema(),
      color: new f.StringField({required: true, nullable: false, initial: "#80ba25",
        validate: value => /^#[0-9a-f]{6}$/i.test(value)}),
      bubbles: new f.BooleanField({initial: true}),
      bubbleAtlas: new f.FilePathField({required: true, nullable: false, categories: ["IMAGE"],
        initial: `modules/${MODULE_ID}/assets/acid-pool/bubble-burst.png`}),
      bubbleAtlasRows: new f.NumberField({required: true, nullable: false, initial: 4, integer: true, min: 1, max: 64}),
      bubbleColor: new f.StringField({required: true, nullable: false, initial: "#dcff83",
        validate: value => /^#[0-9a-f]{6}$/i.test(value)}),
      bubbleMinSize: new f.NumberField({required: true, nullable: false, initial: 24, min: 4, max: 512}),
      bubbleMaxSize: new f.NumberField({required: true, nullable: false, initial: 72, min: 4, max: 512}),
      bubbleDensity: new f.NumberField({required: true, nullable: false, initial: 0.35, min: 0, max: 10})
    };
  }

  static validateJoint(data) {
    super.validateJoint(data);
    if (data.bubbleMinSize > data.bubbleMaxSize) {
      throw new Error(game.i18n.localize("VISUAL_REGIONS.AcidPool.InvalidSizes"));
    }
  }
}
