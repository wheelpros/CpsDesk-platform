import type { ContentShape } from "@cpsdesk/contracts";

/** Each shape's real proportions. A picture that differs is cropped to fill them. */
export const SHAPE_ASPECT: Record<ContentShape, string> = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  story: "aspect-[9/16]",
  landscape: "aspect-video",
};

/** The same proportions for the upload tiles inside, which read them from this variable. */
export const SHAPE_TILES: Record<ContentShape, string> = {
  square: "[--tile-aspect:1/1]",
  portrait: "[--tile-aspect:4/5]",
  story: "[--tile-aspect:9/16]",
  landscape: "[--tile-aspect:16/9]",
};
