import { MODULE_ID, templatePath } from "./common.js";
import { registerSettings } from "./settings.js";
import { BaseVisual } from "./core/base-visual.js";
import { BaseVisualBehavior } from "./behaviors/base-visual-behavior.js";
import { BaseVisualConfig } from "./sheets/base-visual-config.js";
import { visualRegistry } from "./core/registry.js";
import { visualManager } from "./core/visual-manager.js";
import { SolidBehavior } from "./behaviors/solid-behavior.js";
import { SolidVisual } from "./visuals/solid-visual.js";
import { SolidConfig } from "./sheets/solid-config.js";
import { AcidPoolBehavior } from "./behaviors/acid-pool-behavior.js";
import { AcidPoolVisual } from "./visuals/acid-pool-visual.js";
import { AcidPoolConfig } from "./sheets/acid-pool-config.js";
import { localizeVisualTypeOptions } from "./sheets/type-labels.js";
import { PondBehavior } from "./behaviors/pond-behavior.js";
import { PondVisual } from "./visuals/pond-visual.js";
import { PondConfig } from "./sheets/pond-config.js";
import { QuicksandBehavior } from "./behaviors/quicksand-behavior.js";
import { QuicksandVisual } from "./visuals/quicksand-visual.js";
import { QuicksandConfig } from "./sheets/quicksand-config.js";
import { RiverBehavior } from "./behaviors/river-behavior.js";
import { RiverVisual } from "./visuals/river-visual.js";
import { RiverConfig } from "./sheets/river-config.js";
import { LavaBehavior } from "./behaviors/lava-behavior.js";
import { LavaVisual } from "./visuals/lava-visual.js";
import { LavaConfig } from "./sheets/lava-config.js";
import { MudBehavior } from "./behaviors/mud-behavior.js";
import { MudVisual } from "./visuals/mud-visual.js";
import { MudConfig } from "./sheets/mud-config.js";
import { ShoreBehavior } from "./behaviors/shore-behavior.js";
import { ShoreVisual } from "./visuals/shore-visual.js";
import { ShoreConfig } from "./sheets/shore-config.js";
import { MistBehavior } from "./behaviors/mist-behavior.js";
import { MistVisual } from "./visuals/mist-visual.js";
import { MistConfig } from "./sheets/mist-config.js";
import { ThornsBehavior } from "./behaviors/thorns-behavior.js";
import { ThornsVisual } from "./visuals/thorns-visual.js";
import { ThornsConfig } from "./sheets/thorns-config.js";
import { InsectsBehavior } from "./behaviors/insects-behavior.js";
import { InsectsVisual } from "./visuals/insects-visual.js";
import { InsectsConfig } from "./sheets/insects-config.js";

export function registerHooks() {
  Hooks.once("init", async () => {
    registerSettings(() => {
      if (!canvas?.ready) return;
      for (const region of canvas.regions.placeables) visualManager.syncRegion(region);
    });
    visualRegistry.register("solid", {
      label: "VISUAL_REGIONS.Types.Solid.Name",
      hint: "VISUAL_REGIONS.Types.Solid.Description",
      model: SolidBehavior, visual: SolidVisual, sheet: SolidConfig, developerOnly: true
    });
    visualRegistry.register("acidPool", {
      label: "VISUAL_REGIONS.Types.AcidPool.Name",
      hint: "VISUAL_REGIONS.Types.AcidPool.Description",
      icon: "fa-solid fa-flask-vial",
      model: AcidPoolBehavior, visual: AcidPoolVisual, sheet: AcidPoolConfig,
      developerOnly: false
    });
    visualRegistry.register("pond", {
      label: "VISUAL_REGIONS.Types.Pond.Name",
      hint: "VISUAL_REGIONS.Types.Pond.Description",
      model: PondBehavior, visual: PondVisual, sheet: PondConfig, developerOnly: false
    });
    visualRegistry.register("quicksand", {
      label: "VISUAL_REGIONS.Types.Quicksand.Name",
      hint: "VISUAL_REGIONS.Types.Quicksand.Description",
      model: QuicksandBehavior, visual: QuicksandVisual, sheet: QuicksandConfig, developerOnly: true
    });
    visualRegistry.register("river", {
      label: "VISUAL_REGIONS.Types.River.Name",
      hint: "VISUAL_REGIONS.Types.River.Description",
      model: RiverBehavior, visual: RiverVisual, sheet: RiverConfig, developerOnly: true
    });
    visualRegistry.register("lava", {
      label: "VISUAL_REGIONS.Types.Lava.Name",
      hint: "VISUAL_REGIONS.Types.Lava.Description",
      model: LavaBehavior, visual: LavaVisual, sheet: LavaConfig, developerOnly: false
    });
    visualRegistry.register("mud", {
      label: "VISUAL_REGIONS.Types.Mud.Name",
      hint: "VISUAL_REGIONS.Types.Mud.Description",
      model: MudBehavior, visual: MudVisual, sheet: MudConfig, developerOnly: true
    });
    visualRegistry.register("shore", {
      label: "VISUAL_REGIONS.Types.Shore.Name",
      hint: "VISUAL_REGIONS.Types.Shore.Description",
      model: ShoreBehavior, visual: ShoreVisual, sheet: ShoreConfig, developerOnly: true
    });
    visualRegistry.register("mist", {
      label: "VISUAL_REGIONS.Types.Mist.Name",
      hint: "VISUAL_REGIONS.Types.Mist.Description",
      model: MistBehavior, visual: MistVisual, sheet: MistConfig, developerOnly: true
    });
    visualRegistry.register("thorns", {
      label: "VISUAL_REGIONS.Types.Thorns.Name",
      hint: "VISUAL_REGIONS.Types.Thorns.Description",
      model: ThornsBehavior, visual: ThornsVisual, sheet: ThornsConfig, developerOnly: true
    });
    visualRegistry.register("insects", {
      label: "VISUAL_REGIONS.Types.Insects.Name",
      hint: "VISUAL_REGIONS.Types.Insects.Description",
      model: InsectsBehavior, visual: InsectsVisual, sheet: InsectsConfig, developerOnly: false
    });
    game.modules.get(MODULE_ID).api = Object.freeze({
      registry: visualRegistry, BaseVisual, BaseVisualBehavior, BaseVisualConfig
    });
    Hooks.callAll("visualRegionsRegisterTypes", visualRegistry);
    const templates = visualRegistry.entries().map(entry => entry.sheet.visualTemplate).filter(Boolean);
    await foundry.applications.handlebars.loadTemplates([templatePath("visual-config"), ...templates]);
  });
  Hooks.once("setup", () => visualRegistry.refreshLabels());
  Hooks.on("renderApplicationV2", (_application, element) => localizeVisualTypeOptions(element));
  Hooks.on("canvasReady", () => visualManager.initialize());
  Hooks.on("canvasTearDown", () => visualManager.clear());
  Hooks.on("drawRegion", region => visualManager.syncRegion(region, {geometry: true}));
  Hooks.on("refreshRegion", region => visualManager.syncRegion(region));
  Hooks.on("updateRegion", document => visualManager.syncRegion(document.object, {geometry: true}));
  Hooks.on("destroyRegion", region => visualManager.removeRegion(region.id));
  Hooks.on("deleteRegion", document => visualManager.removeRegion(document.id));
  for (const event of ["createRegionBehavior", "updateRegionBehavior", "deleteRegionBehavior"]) {
    Hooks.on(event, behavior => visualManager.syncRegion(behavior.parent?.object));
  }
}
