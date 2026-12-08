type Tree = Record<string, unknown>;
type Merged<T> = (T extends unknown ? (part: T) => void : never) extends (part: infer M) => void
  ? M
  : never;

/**
 * Joins a language's files into one tree. A big area is split over several
 * files, each holding some of its keys, so areas are merged one level down.
 */
export function mergeAreas<P extends Tree[]>(...parts: P): Merged<P[number]> {
  const tree: Record<string, unknown> = {};
  for (const part of parts) {
    for (const [area, value] of Object.entries(part)) {
      const known = tree[area];
      tree[area] =
        known && typeof known === "object" && typeof value === "object"
          ? { ...known, ...value }
          : value;
    }
  }
  return tree as Merged<P[number]>;
}
