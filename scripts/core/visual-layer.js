/** Primary canvas sorting: elevation first, then below/above the token sort layer. */
export class VisualLayer extends foundry.canvas.primary.PrimaryCanvasParticleContainer {
  constructor(region, sort = 0) {
    super();
    this.region = region;
    this.visualSort = sort;
    this.aboveTokens = false;
    this.visualElevation = 0;
    this.eventMode = "none";
  }
  get elevation() { return this.visualElevation ?? 0; }
  get sortLayer() {
    return foundry.canvas.groups.PrimaryCanvasGroup.SORT_LAYERS.TOKENS + (this.aboveTokens ? 1 : -1);
  }
  get sort() { return this.visualSort ?? 0; }
  get zIndex() { return 0; }

  setOrder(aboveTokens) {
    const bottom = this.region.document.elevation.bottom;
    const elevation = Number.isFinite(bottom) ? bottom : 0;
    if (this.aboveTokens === aboveTokens && this.visualElevation === elevation) return;
    this.aboveTokens = aboveTokens;
    this.visualElevation = elevation;
    this.parent?.sortChildren();
  }
}
