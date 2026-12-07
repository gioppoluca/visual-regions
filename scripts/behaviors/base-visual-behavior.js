/** Persistent configuration only. GPU objects belong to BaseVisual instances. */
export class BaseVisualBehavior extends foundry.data.regionBehaviors.RegionBehaviorType {
  static defineSchema() {
    const f = foundry.data.fields;
    return {
      color: new f.StringField({required: true, nullable: false, initial: "#3288bd",
        validate: value => /^#[0-9a-f]{6}$/i.test(value)}),
      opacity: new f.NumberField({required: true, nullable: false, initial: 0.5, min: 0, max: 1}),
      surfaceAboveTokens: new f.BooleanField({initial: false}),
      particlesAboveTokens: new f.BooleanField({initial: false})
    };
  }
}
