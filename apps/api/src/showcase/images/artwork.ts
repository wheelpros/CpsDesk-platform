import { paletteFor, randomFrom } from "./palettes";

/*
 * Original abstract artwork, drawn from a seed: no text (a server may have no
 * fonts) and nothing copied, so the demo needs no image licences.
 */

/** A wide picture of soft overlapping shapes, for project images, covers and posts. */
export function coverSvg(seed: string, width: number, height: number): string {
  const random = randomFrom(seed);
  const [background, shape, light, highlight] = paletteFor(random);
  const circles = Array.from({ length: 5 }, (_, i) => {
    const r = (0.15 + random() * 0.35) * height;
    const colour = [shape, light, highlight][i % 3];
    const x = random() * width;
    const y = random() * height;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="${colour}" opacity="${(0.35 + random() * 0.5).toFixed(2)}"/>`;
  }).join("");
  const wave = `<path d="M0 ${height * 0.7} C ${width * 0.3} ${height * 0.5}, ${width * 0.6} ${height * 0.95}, ${width} ${height * 0.65} L ${width} ${height} L 0 ${height} Z" fill="${light}" opacity="0.5"/>`;
  return svg(
    width,
    height,
    `<rect width="100%" height="100%" fill="${background}"/>${circles}${wave}`,
  );
}

/** A square portrait-style mark: a head-and-shoulders silhouette on a coloured ground. */
export function avatarSvg(seed: string): string {
  const random = randomFrom(seed);
  const [background, shape, light] = paletteFor(random);
  const body = `<path d="M40 240 C 40 170, 216 170, 216 240 Z" fill="${light}"/>`;
  const head = `<circle cx="128" cy="105" r="52" fill="${light}"/>`;
  const ring = `<circle cx="128" cy="128" r="122" fill="none" stroke="${shape}" stroke-width="12"/>`;
  return svg(
    256,
    256,
    `<rect width="100%" height="100%" fill="${background}"/>${head}${body}${ring}`,
  );
}

/** A sheet of logo-like marks on white, for the brand files in the library. */
export function markSheetSvg(seed: string): string {
  const random = randomFrom(seed);
  const [background, shape, light, highlight] = paletteFor(random);
  const marks = [0, 1, 2]
    .map((i) => {
      const x = 160 + i * 240;
      const colours = [background, shape, highlight];
      return `<rect x="${x - 70}" y="130" width="140" height="140" rx="${20 + i * 25}" fill="${colours[i]}"/><circle cx="${x}" cy="200" r="38" fill="${light}"/>`;
    })
    .join("");
  return svg(800, 400, `<rect width="100%" height="100%" fill="#ffffff"/>${marks}`);
}

/** Five colour swatches, for a palette file. */
export function swatchesSvg(seed: string): string {
  const colours = [...paletteFor(randomFrom(seed)), "#f8fafc"];
  const blocks = colours
    .map((colour, i) => `<rect x="${i * 160}" y="0" width="160" height="400" fill="${colour}"/>`)
    .join("");
  return svg(800, 400, blocks);
}

function svg(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}
