import Markdown from "react-markdown";

/** Notes are Markdown; only plain text structure renders, never raw HTML or images. */
const MARKDOWN_ELEMENTS = [
  "p",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "code",
  "pre",
  "a",
  "br",
  "hr",
];

export function PhaseNotes({ notes }: { notes: string }) {
  return (
    <div className="rich-text text-[13px]">
      <Markdown allowedElements={MARKDOWN_ELEMENTS} unwrapDisallowed>
        {notes}
      </Markdown>
    </div>
  );
}
