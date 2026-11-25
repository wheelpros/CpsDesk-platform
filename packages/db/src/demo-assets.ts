/** Stays at the root of src: the path must also hold from the bundled dist/index.js. */
export const assetUrl = (file: string) => new URL(`../assets/${file}`, import.meta.url);
