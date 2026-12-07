import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { MODULE_ID } from "../common.js";
import { INSECT_SPECIES } from "../visuals/insects/species.js";

export class InsectsBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f = foundry.data.fields;
    const schema = {
      ...super.defineSchema(),
      opacity: new f.NumberField({required: true, nullable: false, initial: 1, min: 0, max: 1}),
      maxParticles: new f.NumberField({required: true, nullable: false, initial: 2500, integer: true, min: 1, max: 10000}),
      movementSpeed: new f.NumberField({required: true, nullable: false, initial: 1, min: 0, max: 5}),
      minLife: new f.NumberField({required: true, nullable: false, initial: 5, min: 1, max: 120}),
      maxLife: new f.NumberField({required: true, nullable: false, initial: 18, min: 1, max: 120}),
      escapeDuration: new f.NumberField({required: true, nullable: false, initial: 0.55, min: 0, max: 2})
    };
    for (const species of INSECT_SPECIES) {
      const {id} = species;
      schema[`${id}Enabled`] = new f.BooleanField({initial: species.enabled});
      schema[`${id}Density`] = new f.NumberField({required: true, nullable: false, initial: species.density, min: 0, max: 100});
      schema[`${id}MinSize`] = new f.NumberField({required: true, nullable: false, initial: species.min, min: 4, max: 256});
      schema[`${id}MaxSize`] = new f.NumberField({required: true, nullable: false, initial: species.max, min: 4, max: 256});
      schema[`${id}Texture`] = new f.FilePathField({required: true, nullable: false, categories: ["IMAGE"],
        initial: `modules/${MODULE_ID}/assets/insects/${id}.png`});
      schema[`${id}Rows`] = new f.NumberField({required: true, nullable: false, initial: 4, integer: true, min: 1, max: 64});
    }
    return schema;
  }

  static validateJoint(data) {
    super.validateJoint(data);
    if (data.minLife > data.maxLife) throw new Error(game.i18n.localize("VISUAL_REGIONS.Insects.InvalidLife"));
    for (const {id} of INSECT_SPECIES) {
      if (data[`${id}MinSize`] > data[`${id}MaxSize`]) {
        throw new Error(game.i18n.format("VISUAL_REGIONS.Insects.InvalidSizes", {
          species: game.i18n.localize(`VISUAL_REGIONS.Insects.Species.${id}`)
        }));
      }
    }
  }
}
