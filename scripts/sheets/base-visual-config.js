import { templatePath } from "../common.js";
import { visualRegistry } from "../core/registry.js";
/** Native DocumentSheetV2 submission, permissions, validation and footer. */
export class BaseVisualConfig extends foundry.applications.sheets.RegionBehaviorConfig {
  static PARTS = {
    form: {template: templatePath("visual-config"), scrollable: [""]},
    footer: {template: "templates/generic/form-footer.hbs"}
  };

  static get visualTemplate() { return null; }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.developerOnly = visualRegistry.get(this.document.type)?.developerOnly ?? false;
    context.opacityLabel = "VISUAL_REGIONS.Fields.Opacity";
    context.showCommonColor = true;
    context.showSurfaceControls = true;
    context.visualTemplate = this.constructor.visualTemplate;
    context.visual = this.document.system.toObject();
    context.visualFields = this.document.system.schema.fields;
    return context;
  }
}
