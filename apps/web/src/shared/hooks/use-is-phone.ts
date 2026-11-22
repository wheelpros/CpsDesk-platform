import { useMediaQuery } from "./use-media-query";

/** The phone layout's width, the same the shell's drawer switches at. */
export const PHONE_QUERY = "(max-width: 768px)";

export const useIsPhone = () => useMediaQuery(PHONE_QUERY);
