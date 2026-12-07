export const MAGIC_WAND_TOOL = "visualRegionsMagicWand";
let panel;

export function registerMagicWand() {
  Hooks.on("getSceneControlButtons", controls => {
    const tools = controls.regions?.tools;
    if (!tools || !game.user.isGM) return;
    tools[MAGIC_WAND_TOOL] = {
      name: MAGIC_WAND_TOOL,
      title: "VISUAL_REGIONS.MagicWand.Title",
      icon: "fa-solid fa-wand-magic-sparkles",
      order: Math.max(0, ...Object.values(tools).map(tool => tool.order ?? 0)) + 1,
      creation: false,
      control: false,
      interaction: false,
      visible: !canvas.regions?.templateMode,
      onChange: (_event, active) => {
        if (active) void openMagicWand();
        else void panel?.close();
      }
    };
  });
  Hooks.on("canvasTearDown", () => {
    const app = panel;
    panel = null;
    void app?.close();
  });
}

async function openMagicWand() {
  const scene = canvas.scene, level = canvas.level;
  try {
    const {MagicWandPanel} = await import("./panel.js");
    if (panel || !canvas.ready || canvas.scene !== scene || canvas.level !== level
      || ui.controls.tool?.name !== MAGIC_WAND_TOOL) return;
    const app = new MagicWandPanel();
    panel = app;
    app.addEventListener("close", () => {
      if (panel !== app) return;
      panel = null;
      if (canvas.ready && ui.controls.tool?.name === MAGIC_WAND_TOOL) {
        void ui.controls.activate({control: "regions", tool: "select"});
      }
    }, {once: true});
    await app.render({force: true});
  } catch (error) {
    await panel?.close();
    panel = null;
    console.error("Visual Regions | Magic Wand", error);
    ui.notifications.error(game.i18n.localize("VISUAL_REGIONS.MagicWand.ReadError"));
  }
}
