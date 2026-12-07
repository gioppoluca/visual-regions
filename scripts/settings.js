import { MODULE_ID } from "./common.js";
export function isDeveloperMode() {
  return game.settings.get(MODULE_ID, "developerMode");
}

export function registerSettings(onDeveloperModeChange) {
  game.settings.register(MODULE_ID, "developerMode", {
    name: "VISUAL_REGIONS.Settings.DeveloperMode.Name",
    hint: "VISUAL_REGIONS.Settings.DeveloperMode.Hint",
    scope: "world", config: true, type: Boolean, default: false,
    onChange: onDeveloperModeChange
  });
  game.settings.register(MODULE_ID, "debug", {
    name: "VISUAL_REGIONS.Settings.Debug.Name",
    hint: "VISUAL_REGIONS.Settings.Debug.Hint",
    scope: "client", config: true, type: Boolean, default: false
  });
}
