import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { MODULE_ID } from "../common.js";
import { POND_GROUPS } from "../visuals/pond/groups.js";

export class PondBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f = foundry.data.fields;
    const schema = {
      ...super.defineSchema(),
      color: new f.StringField({required: true, nullable: false, initial: "#397f91",
        validate: value => /^#[0-9a-f]{6}$/i.test(value)}),
      waterSpeed: new f.NumberField({required: true, nullable: false, initial: 0.35, min: 0, max: 2}),
      waterTextureEnabled: new f.BooleanField({initial: true}),
      waterTexture: new f.FilePathField({required: true, nullable: false, categories: ["IMAGE"],
        initial: `modules/${MODULE_ID}/assets/pond/water-bed.png`}),
      waterTextureScale: new f.NumberField({required: true, nullable: false, initial: 4, min: 0.25, max: 50}),
      waterDistortion: new f.NumberField({required: true, nullable: false, initial: 0.35, min: 0, max: 2}),
      causticsEnabled: new f.BooleanField({initial: true}),
      causticsStrength: new f.NumberField({required: true, nullable: false, initial: 0.35, min: 0, max: 1})
    };
    for (const group of POND_GROUPS) {
      const id = group.id;
      schema[`${id}Enabled`] = new f.BooleanField({initial: false});
      schema[`${id}Color`] = new f.StringField({required: true, nullable: false, initial: group.color,
        validate: value => /^#[0-9a-f]{6}$/i.test(value)});
      schema[`${id}Density`] = new f.NumberField({required: true, nullable: false, initial: group.density, min: 0, max: 20});
      schema[`${id}MinSize`] = new f.NumberField({required: true, nullable: false, initial: group.min, min: 4, max: 512});
      schema[`${id}MaxSize`] = new f.NumberField({required: true, nullable: false, initial: group.max, min: 4, max: 512});
      schema[`${id}Texture`] = new f.FilePathField({required: true, nullable: false, categories: ["IMAGE"],
        initial: `modules/${MODULE_ID}/assets/pond/${group.file ?? `${id}.png`}`});
      schema[`${id}Rows`] = new f.NumberField({required: true, nullable: false, initial: 4, integer: true, min: 1, max: 64});
    }
    return schema;
  }

  static validateJoint(data) {
    super.validateJoint(data);
    for (const {id, label} of POND_GROUPS) {
      if (data[`${id}MinSize`] > data[`${id}MaxSize`]) {
        throw new Error(game.i18n.format("VISUAL_REGIONS.Pond.InvalidSizes", {
          group: game.i18n.localize(`VISUAL_REGIONS.Pond.${label}`)
        }));
      }
    }
  }
}
