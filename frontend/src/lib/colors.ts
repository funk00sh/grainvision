// Tableau 20 color palette for grain coloring
export const GRAIN_PALETTE = [
  '#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f',
  '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac',
  '#86bcb6', '#8cd17d', '#b6992d', '#499894', '#e15759',
  '#f1ce63', '#d37295', '#a0cbe8', '#ffbe7d', '#d4a6c8',
];

export function getGrainColor(grainId: number): string {
  return GRAIN_PALETTE[grainId % GRAIN_PALETTE.length];
}

export function getGrainFillColor(grainId: number, opacity: number = 0.35): string {
  const hex = getGrainColor(grainId);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
