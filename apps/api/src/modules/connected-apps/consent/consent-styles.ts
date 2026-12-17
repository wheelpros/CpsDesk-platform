import { DEFAULT_BRAND, deriveBrandTheme, SURFACES } from "@cpsdesk/theme";

// The consent document runs without the web bundle or scripts.
export function consentStyles(color: string | null) {
  const { light, dark } = deriveBrandTheme(color ?? DEFAULT_BRAND);
  return `
    :root {
      color-scheme: light dark;
      --canvas: light-dark(${SURFACES.light.canvas}, ${SURFACES.dark.canvas});
      --surface: light-dark(${SURFACES.light.surface}, ${SURFACES.dark.surface});
      --ink: light-dark(#101828, #e8ebf2);
      --ink-muted: light-dark(#667085, #a0a8b8);
      --line: light-dark(#eaecf0, #2a2f3c);
      --brand: light-dark(${light.brand}, ${dark.brand});
      --brand-ink: light-dark(${light.brandInk}, ${dark.brandInk});
      --brand-hover: light-dark(${light.brandHover}, ${dark.brandHover});
      --brand-soft: light-dark(${light.brandSoft}, ${dark.brandSoft});
    }
    * { box-sizing: border-box }
    body {
      margin: 0; min-height: 100svh; padding: 1rem; display: grid; place-items: center;
      background: var(--canvas); color: var(--ink); font: 1rem/1.55 system-ui, sans-serif;
    }
    main {
      width: min(100%, 29rem); min-width: 0; padding: clamp(1.25rem, 5vw, 2.25rem);
      background: var(--surface); border-radius: 1.25rem; border: 1px solid var(--line);
      box-shadow: 0 8px 32px rgb(16 24 40 / 6%); overflow-wrap: anywhere;
    }
    img { display: block; max-width: min(100%, 10rem); max-height: 4rem }
    strong { font-size: 1.25rem; color: var(--brand); font-weight: 800 }
    h1 { margin: 1.5rem 0 0; font-size: 1.5rem; line-height: 1.3 }
    p { margin: .75rem 0 0; font-size: .9375rem }
    .account, .notice { color: var(--ink-muted); font-size: .875rem }
    .account { margin-block-start: .375rem }
    section { margin-block-start: 1.5rem; padding: 1.125rem; background: var(--brand-soft); border-radius: .875rem }
    h2 { display: flex; align-items: center; gap: .5rem; font-size: 1.0625rem; margin: 0 }
    svg { flex: none; width: 1.2rem; height: 1.2rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round }
    h2 svg { color: var(--brand) }
    form { margin-block-start: 1.75rem; display: flex; flex-wrap: wrap; gap: .75rem }
    fieldset { flex: 1 0 100%; min-width: 0; margin: 0 0 .5rem; padding: 0; border: 0 }
    legend { padding: 0; font-weight: 600 }
    fieldset .notice { margin: .25rem 0 .5rem }
    label { display: flex; align-items: center; gap: .75rem; min-height: 2.75rem; font-size: .9375rem; cursor: pointer }
    input[type=checkbox] { flex: none; width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--brand) }
    button {
      padding: .75rem 1rem; min-height: 3rem; flex: 1 0 auto; max-width: 100%;
      font: inherit; font-weight: 600; font-size: .9375rem; cursor: pointer;
      border: 1px solid transparent; border-radius: .75rem;
      background: var(--brand); color: var(--brand-ink);
    }
    button:hover { background: var(--brand-hover) }
    button[value=deny] { background: var(--surface); color: var(--ink); border-color: var(--line) }
    button[value=deny]:hover { background: var(--canvas) }
    :focus-visible { outline: 3px solid var(--brand); outline-offset: 3px }
    @media (max-width: 25rem) { button { flex-basis: 100% } }
  `;
}
