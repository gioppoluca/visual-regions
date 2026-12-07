- ![](https://img.shields.io/badge/Foundry-v14-informational)
- ![Latest Release Download Count](https://img.shields.io/github/downloads/gioppoluca/visual-regions/latest/module.zip)
- ![Total Download Count](https://img.shields.io/github/downloads/gioppoluca/visual-regions/total?color=d1b124&label=Total%20Download)
- ![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fvisual-regions&colorB=4aa94a)

# Visual Regions

**Bring your battlemaps to life.**

Visual Regions adds animated terrain, atmospheric effects, and magical details to your Foundry VTT scenes. Turn a painted pool into rippling water, send lava through a cavern, cover a ruined chamber in frost, or trace an ancient boundary with glowing runes.

Effects follow the Scene Regions you create, so you can shape them around the features already on your map. Draw an area yourself, select it with the Magic Wand, or refine it with the brush, then choose the look that fits your encounter.

**26 visual styles · Foundry VTT v14**

## Watch the demo

[View the full demo video](https://github.com/user-attachments/assets/dbe86378-9c64-4b03-a2c3-717f14c50345)

## Make the map part of the encounter

- **Animate the environment.** Add flowing rivers, bubbling acid, fire, molten lava, drifting smoke, and storm clouds.
- **Give locations character.** Scatter brambles, moss, mold, webs, insects, and spikes across abandoned rooms or wild terrain.
- **Create magical spaces.** Outline wards with glowing runes, connect chosen points with lightning, or fill an area with shifting organic filaments.
- **Fit effects to your map.** Use irregular Regions, openings, and separate areas to follow the scene's layout. Branches and some decorations can extend naturally beyond their placement area.
- **Combine different looks.** Add multiple visual behaviors to the same Region and enable or disable each one independently.
- **Choose the details.** Adjust the colors, opacity, scale, density, movement, and optional decorations offered by each style. Your configuration is saved with the scene.

## Explore the styles

### Water and molten terrain

| Style | What it adds |
| --- | --- |
| **Pond** | Gently moving water with optional ripples, fish, insects, plants, reeds, and shoreline details. |
| **River** | Flowing water with ripples, foam, and optional drifting leaves and branches. |
| **Acid pool** | Animated liquid with optional bursting bubbles and independent liquid and bubble colors. |
| **Lava** | Flowing molten material with drifting crust plates and optional sparks. |
| **Lava cracks** | Recessed, glowing fractures that preserve the existing ground between the cracks. |
| **Basalt lava** | A complete lava surface with dark, fixed rock islands above animated incandescent channels. |

### Growth, creatures, and ground details

| Style | What it adds |
| --- | --- |
| **Thorns** | Tangled brambles with three bark colors, shaded relief, optional shadows, and gentle wind. |
| **Wild brambles** | Illustrated thorn branches with natural green and olive leaves, a bark palette, optional shadows, and wind. |
| **Moss** | Textured moss colonies with shaded relief and a selective color palette. |
| **Mold** | Patches of mold with fine filaments and soft margins. |
| **Insects** | A crawling swarm with ten independently selectable species and varied sizes. |
| **Web** | Transparent spiderwebs with gentle movement and layers around tokens. |
| **Spikes** | A staggered field of spikes emerging from fixed ground sockets. |
| **Grease** | A translucent oily film with highlights and slow surface movement. |

### Fire, frost, and atmosphere

| Style | What it adds |
| --- | --- |
| **Fire** | Animated fire viewed from above, with optional embers and smoke. |
| **Frost** | Branching frost over the map, with soft edges, relief, optional growth, and glints. |
| **Crystal frost** | Larger, six-armed ice crystals over a translucent frost film. |
| **Smoke** | Moving smoke with a surface veil and optional banks below and above tokens. |
| **Haze** | A thin drifting veil for subtle atmosphere. |
| **Thundercloud** | A cloud shaped to your Region, lit by internal flashes. |

### Runes, lightning, and strange phenomena

| Style | What it adds |
| --- | --- |
| **Perimeter runes** | Glowing symbols along an inward border, with independent inner and outer lines, custom text, optional engraving, pulsing light, and scrolling glyphs. |
| **Runic inscriptions** | Random runes or custom text in rows inside the Region, with optional engraving and glow. |
| **Lightning** | Electrical discharges between boundary points or chosen anchors, with paths around holes. |
| **Chaos** | Animated abstract electrical arcs with customizable colors and transparency. |
| **Summoned tentacles** | Eight overhead tentacle variants with rendered grasping animation, persistent bodies, and smoke entirely beneath them. |
| **Tentacles** | Organic, tentacle-like filaments that can evolve continuously or form a static pattern. |

## Get started

### Installation

1. Download the full module archive and extract it into your Foundry user data directory. The resulting path should be `Data/modules/visual-regions/module.json`.
2. Restart Foundry, open your world, and enable **Visual Regions** in **Manage Modules**.
3. Open a scene with a background map.

Visual Regions is built for **Foundry VTT v14** and does not require a particular game system or another Foundry module. The interface is available in English and Italian.

### Add your first effect

1. Select Foundry's **Regions** scene controls and draw a Region over part of your map.
2. Open that Region's configuration and add a behavior whose name starts with **Visual:**.
3. Choose a style, such as **Visual: Pond**, **Visual: Fire**, or **Visual: Perimeter runes**.
4. Open the behavior's configuration, adjust its appearance, and save.
5. Switch away from the Regions editing tool to view the result without the editing highlight.

Add another visual behavior to layer effects, or use the behavior's **Disabled** checkbox to hide an effect while keeping its settings.

## Select areas directly from your map

The **Magic Wand** helps you turn existing map features into Regions without tracing every edge by hand. It is available to the GM in the **Regions** scene controls.

1. Open **Magic Wand** and click or drag over the scene's background image to select similar colors.
2. Adjust **Color tolerance** to control how broadly the selection spreads.
3. Hold **Shift** to add more areas, or **Alt** to subtract from the selection.
4. Switch to **Brush** and adjust **Brush diameter** to paint missing areas or fill gaps. Hold **Alt** to erase parts of the selection.
5. Check the preview, then click **Create Region**.
6. Add a **Visual:** behavior to the new Region.

The selection remains editable until you create the Region. The tool works with a readable static background image for the currently viewed level.

## Customize the scene

### Tune the effect to the encounter

Each style presents its own relevant controls. Start with the defaults, then adjust the details that matter for your scene: a quieter current, darker smoke, denser brambles, larger crystals, or a different magical palette.

Pond and River offer optional decorative elements. Fire can include embers and smoke.

Both rune styles offer **Alcarin Tengwar**, **Noto Sans Runic**, **Arcane Sigils**, **Chymic**, **Umberune**, and **Hayghin Daedric**. Enter custom text or use an automatic decorative sequence. Latin letters map to rune symbols; digits, spaces, standard ASCII punctuation, and common typographic punctuation are supported, using a readable fallback when necessary. These mappings are decorative substitutions rather than linguistic translations. Native rune characters can also be entered directly.

**Perimeter runes** can show the inner line, the outer line, or both. Choose steady light, a pulse, or a traveling glow, and enable scrolling to move the glyphs around the boundary. Enable **Repeat text** to place complete copies around each contour.

**Runic inscriptions** places random glyphs or custom text in rows inside the Region. Custom text supports word wrapping and explicit line breaks. Glyphs avoid holes and respect the configured boundary padding. If the full inscription cannot fit, reduce its size or spacing, or shorten the text.

**Etched** is optional and off by default in both rune styles. It adds dark grooves and directional bevel highlights while keeping glow intensity and width active. Combine engraving with glow, or set glow to zero for an unlit inscription. Adjust depth, bevel width, and light angle to suit the map.

**Thorns** and **Wild brambles** offer optional shadows, disabled by default. Adjust shadow opacity and distance; the shadow extends opposite the light angle and follows the same wind movement as its branches.

For **River** and **Lava**, use the flow controls to choose the origin and direction. Where offered, you can pick an origin directly inside the Region.

### Choose which lava fits the location

Use **Lava** for a moving current carrying crust plates. Choose **Lava cracks** to keep the original floor visible between glowing fractures. Choose **Basalt lava** when the whole area should become volcanic terrain, with stationary dark islands and moving lava beneath them.

### Animated summoned tentacles

Choose **Visual: Summoned tentacles** for a Black Tentacles-style effect seen
from directly above. Eight variants each use 96 frames rendered from a posed 3D
model. Four distinct motions reach and grasp upward, scout the ground like a
snake, send a rising and falling wave along a longer arm, or deliver two rapid
whip strikes. Four other variants combine coiling, reaching and grasping. Raised
poses are naturally foreshortened by the overhead view. Roots stay fixed and
bodies remain present throughout the cycle, with no animated sprite scaling,
image warping or fading.

Set **Tentacle color** and **Smoke color** separately. Grayscale shading keeps
volume and detail across dark and vivid palettes. Subtle ground shadows are
rendered into the same frames as the bodies. Smoke is always below the tentacles.
Adjust density, minimum–maximum size, speed, random mirroring, and smoke opacity
and size. Sizes stay fixed during playback; the wave variant has a genuinely
longer body. Mirroring reflects the complete body and shadow together.

**Distance from edge (%)** controls the minimum distance of the bases from outer
edges and holes, independently of sprite size. The default is **10% of one grid
cell**; use **0** for placement up to the edge. The Region limits only the bases:
bodies, shadows and smoke can extend beyond its edges and over holes. This lets
large individuals populate the whole area instead of collecting
in its center. Set speed to zero to pause the current pose and smoke; the seed
preserves placement, size, mirroring and independent phases after reload.

### Arrange effects around tokens

Where available, **Surface above tokens** and **Particles above tokens** let you control the two layers independently. Some styles use a fixed order: frost and lava cracks stay below tokens, while Lightning appears above them.

Ordering also depends on elevation. Check the intended player view when preparing scenes with multiple levels or overlapping effects.

## Tips for preparing a session

- **Start with one effect.** Check its scale and opacity against your map before adding more layers.
- **Leave space for detail.** Very narrow Regions may have too little room for large rune glyphs or decorative clusters. Reduce their size or inset when needed.
- **Allow for natural edges.** Brambles and some decorations use whole images, so their tips may extend past the Region boundary or over the edge of a hole.
- **Balance detail and performance.** Large areas, dense populations, and several overlapping animated effects require more graphics work. Reduce density or quality where those controls are available, and check a player device as well as the GM's screen.
- **Use static options when they suit the scene.** Tentacles offers a static mode; Basalt lava can be frozen by setting its speed to zero. Other styles provide their own motion controls.

Visual Regions provides the appearance of an area. Configure damage, movement restrictions, teleportation, or other gameplay consequences separately using the Region behaviors or tools appropriate to your game.

## Installation Instructions
To install and use the module, simply paste the following URL into the Install Module dialog on the Setup menu of the application.

https://github.com/gioppoluca/visual-regions/releases/latest/download/module.json

If you wish to manually install the module download the zip archive from the Releases Page.

## Support

Please open issues on this repo for any problems that you can have using this module.
For discussing on my modules please join my [discord server:](https://discord.gg/FgKtjFRn3e)

If you want to support this work
<a href="https://www.buymeacoffee.com/lucagioppo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>


## Credits

Created by **Luca Gioppo**.



