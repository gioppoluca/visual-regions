import { BlackTentaclesBehavior } from "./behaviors/black-tentacles-behavior.js";
import { BlackTentaclesVisual } from "./visuals/black-tentacles-visual.js";
import { BlackTentaclesConfig } from "./sheets/black-tentacles-config.js";
import { InscriptionsBehavior } from "./behaviors/inscriptions-behavior.js";
import { InscriptionsVisual } from "./visuals/inscriptions-visual.js";
import { InscriptionsConfig } from "./sheets/inscriptions-config.js";
import { WildThornsBehavior } from "./behaviors/wild-thorns-behavior.js";
import { WildThornsVisual } from "./visuals/wild-thorns-visual.js";
import { WildThornsConfig } from "./sheets/wild-thorns-config.js";
import { CrystalFrostBehavior } from "./behaviors/crystal-frost-behavior.js";
import { CrystalFrostVisual } from "./visuals/crystal-frost-visual.js";
import { CrystalFrostConfig } from "./sheets/crystal-frost-config.js";
import { BasaltLavaBehavior } from "./behaviors/basalt-lava-behavior.js";
import { BasaltLavaVisual } from "./visuals/basalt-lava-visual.js";
import { BasaltLavaConfig } from "./sheets/basalt-lava-config.js";
import { TentaclesBehavior } from "./behaviors/tentacles-behavior.js";
import { TentaclesVisual } from "./visuals/tentacles-visual.js";
import { TentaclesConfig } from "./sheets/tentacles-config.js";
import { LightningBehavior } from "./behaviors/lightning-behavior.js";
import { LightningVisual } from "./visuals/lightning-visual.js";
import { LightningConfig } from "./sheets/lightning-config.js";
import { ThundercloudBehavior } from "./behaviors/thundercloud-behavior.js";
import { ThundercloudVisual } from "./visuals/thundercloud-visual.js";
import { ThundercloudConfig } from "./sheets/thundercloud-config.js";
import { ChaosBehavior } from "./behaviors/chaos-behavior.js";
import { ChaosVisual } from "./visuals/chaos-visual.js";
import { ChaosConfig } from "./sheets/chaos-config.js";
import { registerMagicWand } from "./tools/magic-wand/controls.js";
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
import { SpikesBehavior } from "./behaviors/spikes-behavior.js";
import { SpikesVisual } from "./visuals/spikes-visual.js";
import { SpikesConfig } from "./sheets/spikes-config.js";
import { InsectsBehavior } from "./behaviors/insects-behavior.js";
import { InsectsVisual } from "./visuals/insects-visual.js";
import { InsectsConfig } from "./sheets/insects-config.js";

import { RunesBehavior } from "./behaviors/runes-behavior.js";
import { RunesVisual } from "./visuals/runes-visual.js";
import { RunesConfig } from "./sheets/runes-config.js";
import { runeFonts } from "./visuals/runes/fonts.js";

import { MossBehavior } from "./behaviors/moss-behavior.js";
import { MossVisual } from "./visuals/moss-visual.js";
import { MossConfig } from "./sheets/moss-config.js";
import { MoldBehavior } from "./behaviors/mold-behavior.js";
import { MoldVisual } from "./visuals/mold-visual.js";
import { MoldConfig } from "./sheets/mold-config.js";
import { LavaCracksBehavior } from "./behaviors/lava-cracks-behavior.js";
import { LavaCracksVisual } from "./visuals/lava-cracks-visual.js";
import { LavaCracksConfig } from "./sheets/lava-cracks-config.js";
import { SmokeBehavior } from "./behaviors/smoke-behavior.js";
import { SmokeVisual } from "./visuals/smoke-visual.js";
import { SmokeConfig } from "./sheets/smoke-config.js";
import { GreaseBehavior } from "./behaviors/grease-behavior.js";
import { GreaseVisual } from "./visuals/grease-visual.js";
import { GreaseConfig } from "./sheets/grease-config.js";
import { FireBehavior } from "./behaviors/fire-behavior.js";
import { FireVisual } from "./visuals/fire-visual.js";
import { FireConfig } from "./sheets/fire-config.js";
import { FrostBehavior } from "./behaviors/frost-behavior.js";
import { FrostVisual } from "./visuals/frost-visual.js";
import { FrostConfig } from "./sheets/frost-config.js";
import { HazeBehavior } from "./behaviors/haze-behavior.js";
import { HazeVisual } from "./visuals/haze-visual.js";
import { HazeConfig } from "./sheets/haze-config.js";
import { WebBehavior } from "./behaviors/web-behavior.js";
import { WebVisual } from "./visuals/web-visual.js";
import { WebConfig } from "./sheets/web-config.js";

export function registerHooks() {
  registerMagicWand();
  Hooks.once("init", async () => {
    registerSettings(() => {
      if (!canvas?.ready) return;
      for (const region of canvas.regions.placeables) visualManager.syncRegion(region);
    });
    Hooks.callAll("visualRegionsRegisterRuneFonts", runeFonts);
    visualRegistry.register("blackTentacles", {
      label:"VISUAL_REGIONS.Types.BlackTentacles.Name",hint:"VISUAL_REGIONS.Types.BlackTentacles.Description",
      icon:"fa-solid fa-worm",model:BlackTentaclesBehavior,visual:BlackTentaclesVisual,sheet:BlackTentaclesConfig,developerOnly:false
    });
    visualRegistry.register("tentacles", {
      label:"VISUAL_REGIONS.Types.Tentacles.Name",hint:"VISUAL_REGIONS.Types.Tentacles.Description",
      icon:"fa-solid fa-worm",model:TentaclesBehavior,visual:TentaclesVisual,sheet:TentaclesConfig,developerOnly:false
    });
    visualRegistry.register("lightning", {
      label:"VISUAL_REGIONS.Types.Lightning.Name",hint:"VISUAL_REGIONS.Types.Lightning.Description",
      icon:"fa-solid fa-bolt-lightning",model:LightningBehavior,visual:LightningVisual,sheet:LightningConfig,developerOnly:false
    });
    visualRegistry.register("thundercloud", {
      label:"VISUAL_REGIONS.Types.Thundercloud.Name",hint:"VISUAL_REGIONS.Types.Thundercloud.Description",
      icon:"fa-solid fa-cloud-bolt",model:ThundercloudBehavior,visual:ThundercloudVisual,sheet:ThundercloudConfig,developerOnly:false
    });
    visualRegistry.register("chaos", {
      label:"VISUAL_REGIONS.Types.Chaos.Name",hint:"VISUAL_REGIONS.Types.Chaos.Description",
      icon:"fa-solid fa-bolt",model:ChaosBehavior,visual:ChaosVisual,sheet:ChaosConfig,developerOnly:false
    });
    visualRegistry.register("inscriptions", {
      label:"VISUAL_REGIONS.Types.Inscriptions.Name",hint:"VISUAL_REGIONS.Types.Inscriptions.Description",
      icon:"fa-solid fa-pen-nib",model:InscriptionsBehavior,visual:InscriptionsVisual,sheet:InscriptionsConfig,developerOnly:false
    });
    visualRegistry.register("runes", {
      label:"VISUAL_REGIONS.Types.Runes.Name",hint:"VISUAL_REGIONS.Types.Runes.Description",
      icon:"fa-solid fa-ring",model:RunesBehavior,visual:RunesVisual,sheet:RunesConfig,developerOnly:false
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
      model: RiverBehavior, visual: RiverVisual, sheet: RiverConfig, developerOnly: false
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
      model: ThornsBehavior, visual: ThornsVisual, sheet: ThornsConfig, developerOnly: false
    });
    visualRegistry.register("spikes", {
      label: "VISUAL_REGIONS.Types.Spikes.Name",
      hint: "VISUAL_REGIONS.Types.Spikes.Description",
      icon: "fa-solid fa-mountain",
      model: SpikesBehavior, visual: SpikesVisual, sheet: SpikesConfig, developerOnly: false
    });
    visualRegistry.register("insects", {
      label: "VISUAL_REGIONS.Types.Insects.Name",
      hint: "VISUAL_REGIONS.Types.Insects.Description",
      model: InsectsBehavior, visual: InsectsVisual, sheet: InsectsConfig, developerOnly: false
    });
    visualRegistry.register("moss", {
      label: "VISUAL_REGIONS.Types.Moss.Name", hint: "VISUAL_REGIONS.Types.Moss.Description",
      model: MossBehavior, visual: MossVisual, sheet: MossConfig, developerOnly: false
    });
    visualRegistry.register("mold", {
      label: "VISUAL_REGIONS.Types.Mold.Name", hint: "VISUAL_REGIONS.Types.Mold.Description",
      model: MoldBehavior, visual: MoldVisual, sheet: MoldConfig, developerOnly: false
    });
    visualRegistry.register("lavaCracks", {
      label: "VISUAL_REGIONS.Types.LavaCracks.Name", hint: "VISUAL_REGIONS.Types.LavaCracks.Description",
      model: LavaCracksBehavior, visual: LavaCracksVisual, sheet: LavaCracksConfig, developerOnly: false
    });
    visualRegistry.register("smoke", {
      label: "VISUAL_REGIONS.Types.Smoke.Name", hint: "VISUAL_REGIONS.Types.Smoke.Description",
      model: SmokeBehavior, visual: SmokeVisual, sheet: SmokeConfig, developerOnly: false
    });
    visualRegistry.register("grease", {
      label: "VISUAL_REGIONS.Types.Grease.Name", hint: "VISUAL_REGIONS.Types.Grease.Description",
      model: GreaseBehavior, visual: GreaseVisual, sheet: GreaseConfig, developerOnly: false
    });
    visualRegistry.register("fire", {
      label: "VISUAL_REGIONS.Types.Fire.Name", hint: "VISUAL_REGIONS.Types.Fire.Description",
      model: FireBehavior, visual: FireVisual, sheet: FireConfig, developerOnly: false
    });
    visualRegistry.register("frost", {
      label: "VISUAL_REGIONS.Types.Frost.Name", hint: "VISUAL_REGIONS.Types.Frost.Description",
      model: FrostBehavior, visual: FrostVisual, sheet: FrostConfig, developerOnly: false
    });
    visualRegistry.register("haze", {
      label: "VISUAL_REGIONS.Types.Haze.Name", hint: "VISUAL_REGIONS.Types.Haze.Description",
      model: HazeBehavior, visual: HazeVisual, sheet: HazeConfig, developerOnly: false
    });
    visualRegistry.register("web", {
      label: "VISUAL_REGIONS.Types.Web.Name", hint: "VISUAL_REGIONS.Types.Web.Description",
      icon: "fa-solid fa-spider",
      model: WebBehavior, visual: WebVisual, sheet: WebConfig, developerOnly: false
    });
    visualRegistry.register("wildThorns", {
      label:"VISUAL_REGIONS.Types.WildThorns.Name",hint:"VISUAL_REGIONS.Types.WildThorns.Description",
      icon:"fa-solid fa-leaf",model:WildThornsBehavior,visual:WildThornsVisual,sheet:WildThornsConfig,developerOnly:false
    });
    visualRegistry.register("crystalFrost", {
      label:"VISUAL_REGIONS.Types.CrystalFrost.Name",hint:"VISUAL_REGIONS.Types.CrystalFrost.Description",
      icon:"fa-solid fa-snowflake",model:CrystalFrostBehavior,visual:CrystalFrostVisual,sheet:CrystalFrostConfig,developerOnly:false
    });
    visualRegistry.register("basaltLava", {
      label:"VISUAL_REGIONS.Types.BasaltLava.Name",hint:"VISUAL_REGIONS.Types.BasaltLava.Description",
      icon:"fa-solid fa-volcano",model:BasaltLavaBehavior,visual:BasaltLavaVisual,sheet:BasaltLavaConfig,developerOnly:false
    });
    game.modules.get(MODULE_ID).api = Object.freeze({
      registry: visualRegistry, runeFonts, BaseVisual, BaseVisualBehavior, BaseVisualConfig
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
