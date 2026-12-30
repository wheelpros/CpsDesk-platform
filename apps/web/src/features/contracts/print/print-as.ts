/**
 * Prints the page once its fonts are here, under a name of its own: browsers
 * offer the title as the file's name when it is saved as a PDF. Answers with
 * how to call it off.
 */
export function printAs(name: string, onClosed: () => void): () => void {
  const title = document.title;
  let isWanted = true;
  const close = () => {
    document.title = title;
    onClosed();
  };
  void document.fonts.ready.then(() => {
    if (!isWanted) return;
    window.addEventListener("afterprint", close, { once: true });
    document.title = name;
    window.print();
  });
  return () => {
    isWanted = false;
    window.removeEventListener("afterprint", close);
    document.title = title;
  };
}
