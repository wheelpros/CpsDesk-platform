/*
 * Page-wide changes (theme now, language next) run through the browser's View
 * Transitions API. styles/motion.css picks the animation by `data-transition` on
 * <html>, and the reveal grows from `--vt-x`/`--vt-y` out to `--vt-r`. People
 * who ask for reduced motion, and browsers without the API, get the change at
 * once.
 */

export type TransitionKind = "theme" | "language";

export interface Point {
  x: number;
  y: number;
}

interface Viewport {
  width: number;
  height: number;
}

interface TransitionOptions {
  kind: TransitionKind;
  /** Where the change came from, such as the clicked control. */
  origin?: Point;
}

/** The centre of an element, in viewport coordinates. */
export function centreOf(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** How far a circle from `origin` has to grow to cover the farthest corner. */
export function revealRadius(origin: Point, viewport: Viewport): number {
  const dx = Math.max(origin.x, viewport.width - origin.x);
  const dy = Math.max(origin.y, viewport.height - origin.y);
  return Math.hypot(dx, dy);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function placeReveal(root: HTMLElement, origin: Point) {
  const radius = revealRadius(origin, { width: window.innerWidth, height: window.innerHeight });
  root.style.setProperty("--vt-x", `${origin.x}px`);
  root.style.setProperty("--vt-y", `${origin.y}px`);
  root.style.setProperty("--vt-r", `${radius}px`);
}

/** Runs `update` inside a view transition of the given kind, or straight away. */
export function runViewTransition(
  update: () => void | Promise<void>,
  { kind, origin }: TransitionOptions,
) {
  // Older browsers lack the API even though the DOM types always declare it.
  if (typeof document.startViewTransition !== "function" || prefersReducedMotion()) {
    void update();
    return;
  }
  const root = document.documentElement;
  root.dataset.transition = kind;
  if (origin) placeReveal(root, origin);
  document
    .startViewTransition(update)
    .finished.catch(() => undefined)
    .finally(() => delete root.dataset.transition);
}
