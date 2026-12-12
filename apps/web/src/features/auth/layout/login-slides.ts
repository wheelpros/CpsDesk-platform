import { publicSlideListSchema } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AGENCY_SLIDES_KEY } from "@/shared/agency/agency-context";
import { request } from "@/shared/lib/api";

export interface ShownSlide {
  key: string;
  /** Same-origin image; it is scaled to cover a tall column, so keep the subject near the middle. */
  image: string;
  title: string;
  subtitle: string | null;
  /** The agency's own words, isolated on screen; the built-in captions are translated. */
  typed: boolean;
}

/** Shown until the Director adds slides of their own in Settings. */
const BUILT_IN = [
  { key: "projects", image: "/login-slides/projects.svg" },
  { key: "messages", image: "/login-slides/messages.svg" },
  { key: "meetings", image: "/login-slides/meetings.svg" },
] as const;

const agencySlidesQuery = {
  queryKey: AGENCY_SLIDES_KEY,
  queryFn: () => request(publicSlideListSchema, "/agency/slides"),
  staleTime: Infinity,
};

/** The agency's visible slides, or the built-in ones. Empty while the list loads, so nothing swaps in. */
export function useLoginSlides(): ShownSlide[] {
  const { t } = useTranslation();
  const agencySlides = useQuery(agencySlidesQuery);
  if (agencySlides.isPending) return [];
  const own = agencySlides.data?.items ?? [];
  if (own.length > 0) {
    return own.map((slide) => ({
      key: slide.id,
      image: slide.imageUrl,
      title: slide.title,
      subtitle: slide.subtitle,
      typed: true,
    }));
  }
  return BUILT_IN.map(({ key, image }) => ({
    key,
    image,
    title: t(`loginSlides.${key}.title`),
    subtitle: t(`loginSlides.${key}.subtitle`),
    typed: false,
  }));
}
