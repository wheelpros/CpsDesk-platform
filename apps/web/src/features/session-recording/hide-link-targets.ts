/*
 * Clarity sends the address of every link clicked, masked or not, and here that
 * can be a client's email, phone number or file. Its listener reads `href` from
 * the element, so the element is given an empty one first. The browser follows
 * the attribute, which stays as it is, so the link still works.
 */
function hideTarget(event: Event) {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (link) Object.defineProperty(link, "href", { value: "", configurable: true });
}

/** Listens on the window, which hears a click before Clarity's listener on the document. */
export function hideLinkTargets() {
  window.addEventListener("click", hideTarget, true);
  window.addEventListener("contextmenu", hideTarget, true);
}
