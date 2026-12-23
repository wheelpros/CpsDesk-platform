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
      --ink-muted: light-dark(#596375, #a0a8b8);
      --line: light-dark(#e1e5ec, #2a2f3c);
      --brand: light-dark(${light.brand}, ${dark.brand});
      --brand-ink: light-dark(${light.brandInk}, ${dark.brandInk});
      --brand-hover: light-dark(${light.brandHover}, ${dark.brandHover});
      --brand-soft: light-dark(${light.brandSoft}, ${dark.brandSoft});
      --pad: 2rem;
    }
    * { box-sizing: border-box }
    html { scroll-padding-block-end: 6rem }
    body {
      margin: 0; min-height: 100svh; padding: 2rem 1rem; display: grid; place-items: center;
      background: var(--canvas); color: var(--ink); font: 1rem/1.5 system-ui, sans-serif;
    }
    main {
      width: min(100%, 39rem); min-width: 0; padding: var(--pad); background: var(--surface);
      border: 1px solid var(--line); border-radius: 1.25rem; overflow-wrap: anywhere;
    }
    header, form { display: flex; flex-direction: column }
    header { gap: .5rem }
    form { gap: 1.375rem; margin-block-start: 1.375rem }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem }
    img { display: block; max-width: min(100%, 10rem); max-height: 3rem }
    .brand { font-size: 1.25rem; color: var(--brand); font-weight: 800 }
    p { margin: 0; font-size: .9375rem }
    .account, .hint, .note, .detail, .app { color: var(--ink-muted); font-size: .8125rem }
    h1 { margin: .75rem 0 0; font-size: 1.625rem; line-height: 1.25; text-wrap: balance }
    h2 { margin: 0; font-size: 1rem; line-height: 1.4 }
    .app { display: flex; align-items: center; gap: .5rem }
    svg { flex: none; width: 1.25rem; height: 1.25rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round }
    .app svg { width: 1rem; height: 1rem }
    fieldset { min-width: 0; margin: 0; padding: 0; border: 0 }
    legend { padding: 0 }
    .hint { margin-block: .125rem .375rem }
    .areas { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14.5rem), 1fr)); column-gap: 1.25rem }
    .area { display: flex; align-items: center; gap: .75rem; min-height: 3.5rem; cursor: pointer }
    .area svg { color: var(--brand) }
    .area > span { min-width: 0; line-height: 1.35 }
    .name, .detail { display: block }
    .name { font-size: .9375rem; font-weight: 600 }
    input[type=checkbox] { flex: none; width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--brand) }
    details { border: 1px solid var(--line); border-radius: .875rem }
    summary { display: flex; align-items: center; gap: .75rem; min-height: 4rem; padding: .625rem 1rem; cursor: pointer; list-style: none; border-radius: .875rem }
    summary::-webkit-details-marker { display: none }
    summary:hover { background: var(--canvas) }
    .summary { flex: 1; min-width: 0 }
    .summary .hint { display: block; margin: 0 }
    details[open] .chevron { transform: rotate(180deg) }
    details > fieldset { padding: 0 1rem .625rem }
    .callout { margin-block-end: .375rem; padding: .625rem .75rem; border-radius: .625rem; background: var(--brand-soft); font-size: .8125rem }
    .actions { display: flex; gap: .75rem }
    button {
      flex: 2 1 0; min-height: 3rem; padding: .625rem 1.25rem; font: inherit; font-weight: 600;
      font-size: .9375rem; cursor: pointer; border: 1px solid transparent; border-radius: .75rem;
      background: var(--brand); color: var(--brand-ink);
    }
    button:hover { background: var(--brand-hover) }
    button[value=deny] { flex-grow: 1; background: var(--surface); color: var(--ink); border-color: var(--line) }
    button[value=deny]:hover { background: var(--canvas) }
    :focus-visible { outline: 3px solid var(--brand); outline-offset: 2px }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap }
    @media (max-width: 40rem) {
      :root { --pad: 1.25rem }
      body { display: block; padding: 0; background: var(--surface) }
      main { width: 100%; min-height: 100svh; border: 0; border-radius: 0; padding-block-end: 0 }
      .actions {
        position: sticky; inset-block-end: 0; margin-inline: calc(-1 * var(--pad));
        padding: .75rem var(--pad) 1.25rem; background: var(--surface); border-block-start: 1px solid var(--line);
      }
    }
  `;
}
