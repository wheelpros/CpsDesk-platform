export interface LoginSlide {
  /** Same-origin image; it is scaled to cover a tall column, so keep the subject near the middle. */
  image: string;
  /** Locale keys for the caption. */
  title: string;
  subtitle: string;
}

/*
 * Mock slides until uploads exist. The original portal let the Director upload
 * them in Settings (login-slides.php); when that arrives, replace this list
 * with a query on the agency's slides and keep the same shape, with the
 * caption text coming from the API instead of locale keys.
 */
export const loginSlides: readonly LoginSlide[] = [
  {
    image: "/login-slides/projects.svg",
    title: "loginSlides.projects.title",
    subtitle: "loginSlides.projects.subtitle",
  },
  {
    image: "/login-slides/messages.svg",
    title: "loginSlides.messages.title",
    subtitle: "loginSlides.messages.subtitle",
  },
  {
    image: "/login-slides/meetings.svg",
    title: "loginSlides.meetings.title",
    subtitle: "loginSlides.meetings.subtitle",
  },
];
