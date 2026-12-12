/** Calm, brand-like colour sets: background, two shapes and a highlight. */
export const PALETTES = [
  ["#0f766e", "#14b8a6", "#99f6e4", "#f59e0b"],
  ["#1e3a8a", "#3b82f6", "#bfdbfe", "#f472b6"],
  ["#7c2d12", "#ea580c", "#fed7aa", "#fde047"],
  ["#4c1d95", "#8b5cf6", "#ddd6fe", "#34d399"],
  ["#831843", "#db2777", "#fbcfe8", "#fcd34d"],
  ["#14532d", "#22c55e", "#bbf7d0", "#38bdf8"],
  ["#334155", "#64748b", "#e2e8f0", "#f97316"],
] as const;

export type Palette = (typeof PALETTES)[number];

/** A small repeatable random source, so the same seed always draws the same picture. */
export function randomFrom(seed: string): () => number {
  let state = [...seed].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 2166136261);
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export const paletteFor = (random: () => number): Palette =>
  PALETTES[Math.floor(random() * PALETTES.length)]!;
