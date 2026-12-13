import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useLoginSlides, type ShownSlide } from "./login-slides";

const SLIDE_INTERVAL_MS = 6000;

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The original portal's slideshow beside the Log In / Register form: full
 * height, one slide at a time with a crossfade, a caption over a dark fade and
 * a row of dots. It moves on every six seconds unless the visitor prefers
 * reduced motion, has paused it, or is pointing at or tabbed into it.
 */
export function LoginSlideshow({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [held, setHeld] = useState(false);
  // Bumped by a dot so a manual jump earns a full interval before the next move.
  const [jumps, setJumps] = useState(0);

  const slides = useLoginSlides();
  const count = slides.length;
  const moving = count > 1 && !paused && !held;

  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(() => setCurrent((i) => (i + 1) % count), SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [moving, count, jumps]);

  const show = (index: number) => {
    setCurrent(index);
    setJumps((n) => n + 1);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("loginSlides.label")}
      className={cn("relative h-dvh overflow-hidden bg-brand text-on-slide", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
    >
      {slides.map((slide, index) => (
        <figure
          key={slide.key}
          aria-roledescription="slide"
          aria-label={t("loginSlides.position", { index: index + 1, count })}
          aria-hidden={index !== current}
          className={cn(
            "absolute inset-0 m-0 opacity-0 transition-opacity duration-900 ease-in-out",
            index === current && "opacity-100",
          )}
        >
          <img
            src={slide.image}
            alt=""
            draggable={false}
            decoding="async"
            className="size-full object-cover select-none"
          />
          {/* Keeps the caption and dots readable over a pale image. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-t from-slide-shade/78 via-slide-shade/35 via-32% to-transparent to-62%"
          />
          <figcaption className="absolute inset-x-12 bottom-15 z-10 max-[900px]:inset-x-6 max-[900px]:bottom-39.5">
            <p className="m-0 max-w-[32ch] text-[28px] leading-tight max-[900px]:max-w-[15ch] max-[900px]:text-[26px] max-[900px]:leading-[1.2] max-[900px]:font-bold">
              <Caption slide={slide} text={slide.title} />
            </p>
            {slide.subtitle && (
              <p className="mt-3 mb-0 max-w-[32ch] text-[15px] leading-[1.55] opacity-85 max-[900px]:mt-2.5 max-[900px]:text-sm">
                <Caption slide={slide} text={slide.subtitle} />
              </p>
            )}
          </figcaption>
        </figure>
      ))}
      {count > 1 && (
        <div className="absolute start-12 bottom-5.5 z-20 flex items-center gap-2 max-[900px]:start-6 max-[900px]:bottom-29">
          {slides.map((slide, index) => (
            <button
              key={slide.key}
              type="button"
              aria-label={t("loginSlides.show", { index: index + 1 })}
              aria-current={index === current || undefined}
              onClick={() => show(index)}
              className="flex h-6 items-center focus-visible:outline-on-slide"
            >
              <span
                className={cn(
                  "block h-2.25 w-2.25 rounded-full bg-on-slide/45 transition-[width,background-color] duration-300",
                  index === current && "w-6.5 bg-on-slide",
                )}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label={paused ? t("loginSlides.play") : t("loginSlides.pause")}
            onClick={() => setPaused((p) => !p)}
            className="ms-2 flex size-6 items-center justify-center rounded-full text-on-slide/85 hover:text-on-slide focus-visible:outline-on-slide"
          >
            {paused ? (
              <Play aria-hidden className="size-3.5 fill-current" />
            ) : (
              <Pause aria-hidden className="size-3.5 fill-current" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}

/** The agency's own captions may be in any language, so they read in their own direction. */
function Caption({ slide, text }: { slide: ShownSlide; text: string }) {
  return slide.typed ? <bdi>{text}</bdi> : text;
}
