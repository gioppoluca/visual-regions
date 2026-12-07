/** Natural colors are baked into each atlas; these groups never apply tint. */
export const INSECT_SPECIES = [
  {id: "spiders", enabled: true, density: 8, min: 18, max: 30, speed: 0.24, fps: 14},
  {id: "cockroaches", enabled: true, density: 10, min: 16, max: 26, speed: 0.38, fps: 18},
  {id: "beetles", enabled: true, density: 8, min: 14, max: 24, speed: 0.14, fps: 10},
  {id: "scorpions", enabled: false, density: 4, min: 22, max: 36, speed: 0.16, fps: 10},
  {id: "worms", enabled: false, density: 6, min: 18, max: 32, speed: 0.06, fps: 8},
  {id: "ants", enabled: true, density: 12, min: 10, max: 18, speed: 0.30, fps: 18},
  {id: "centipedes", enabled: false, density: 5, min: 22, max: 38, speed: 0.23, fps: 14},
  {id: "maggots", enabled: false, density: 8, min: 12, max: 22, speed: 0.04, fps: 8},
  {id: "woodlice", enabled: false, density: 8, min: 14, max: 24, speed: 0.10, fps: 10},
  {id: "crickets", enabled: false, density: 6, min: 18, max: 30, speed: 0.28, fps: 14}
];

/** Share the population budget proportionally across enabled species. */
export function allocatePopulation(data, area, gridSize) {
  const requested = INSECT_SPECIES.map(({id}) => data[`${id}Enabled`]
    ? Math.max(0, Math.round(area / (gridSize * gridSize) * data[`${id}Density`])) : 0);
  const total = requested.reduce((sum, n) => sum + n, 0);
  if (total <= data.maxParticles) return requested;
  const shares = requested.map(n => n * data.maxParticles / total);
  const counts = shares.map(Math.floor);
  const order = shares.map((n, i) => ({i, fraction: n - counts[i]})).sort((a, b) => b.fraction - a.fraction);
  for (let i = 0, left = data.maxParticles - counts.reduce((sum, n) => sum + n, 0); i < left; i++) counts[order[i].i]++;
  return counts;
}
