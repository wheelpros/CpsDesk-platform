import { Bold, Italic, Link2, List, ListOrdered, Underline, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

interface RichTextEditorProps {
  /** Sanitised HTML from the API, or what was typed. */
  value: string;
  onChange: (html: string) => void;
  labelId: string;
  maxText: number;
  describedBy?: string;
}

type Command = "bold" | "italic" | "underline" | "insertUnorderedList" | "insertOrderedList";

const TOOLS: { command: Command; icon: LucideIcon; label: string }[] = [
  { command: "bold", icon: Bold, label: "projects.editor.bold" },
  { command: "italic", icon: Italic, label: "projects.editor.italic" },
  { command: "underline", icon: Underline, label: "projects.editor.underline" },
  { command: "insertUnorderedList", icon: List, label: "projects.editor.bullets" },
  { command: "insertOrderedList", icon: ListOrdered, label: "projects.editor.numbers" },
];

const isAllowedLink = (href: string) => /^(https?:\/\/|mailto:)/i.test(href.trim());

/**
 * A small formatting editor: bold, italic, underline, lists and links. What
 * it holds is only ever the API's sanitised HTML or the person's own typing,
 * and the API sanitises again on save, so nothing foreign runs here.
 */
export function RichTextEditor({
  value,
  onChange,
  labelId,
  maxText,
  describedBy,
}: RichTextEditorProps) {
  const { t } = useTranslation();
  const editor = useRef<HTMLDivElement>(null);
  const [length, setLength] = useState(0);
  const counterId = useId();
  // The selection a link goes on, kept while the address is typed elsewhere.
  const saved = useRef<Range | null>(null);
  // What the browser made of the HTML so far: leaving the field untouched isn't a change.
  const known = useRef("");

  // The starting HTML goes in once; after that the editor owns its content.
  useEffect(() => {
    if (!editor.current) return;
    editor.current.innerHTML = value;
    known.current = editor.current.innerHTML;
    setLength(textLength(editor.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changed() {
    if (!editor.current || editor.current.innerHTML === known.current) return;
    known.current = editor.current.innerHTML;
    setLength(textLength(editor.current));
    onChange(known.current);
  }

  function remember() {
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    saved.current = range && editor.current?.contains(range.commonAncestorContainer) ? range : null;
  }

  function run(command: Command | "createLink", argument?: string) {
    editor.current?.focus();
    if (command === "createLink" && saved.current) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(saved.current);
    }
    // execCommand is deprecated but still the only built-in way to format an editable region.
    document.execCommand(command, false, argument);
    changed();
  }

  return (
    <div className="overflow-hidden rounded-control border border-field-line bg-field focus-within:border-brand focus-within:bg-surface focus-within:ring-3 focus-within:ring-brand/10">
      <div
        role="toolbar"
        aria-label={t("projects.editor.toolbar")}
        className="flex flex-wrap gap-1 border-b border-field-line p-1.5"
      >
        {TOOLS.map((tool) => (
          <Button
            key={tool.command}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t(tool.label)}
            title={t(tool.label)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(tool.command)}
          >
            <tool.icon aria-hidden />
          </Button>
        ))}
        <LinkTool onOpen={remember} onAdd={(href) => run("createLink", href)} />
      </div>
      <div
        ref={editor}
        role="textbox"
        aria-multiline
        aria-labelledby={labelId}
        aria-describedby={[counterId, describedBy].filter(Boolean).join(" ")}
        contentEditable
        // Session recordings never show typing. Clarity only knows that for form fields.
        data-clarity-mask="true"
        suppressContentEditableWarning
        dir="auto"
        // Otherwise a new line is a <div>, which the API drops, running the lines together.
        onFocus={() => document.execCommand("defaultParagraphSeparator", false, "p")}
        onInput={changed}
        onBlur={changed}
        className="rich-text min-h-32 px-3.5 py-2.5 text-sm text-ink outline-none"
      />
      <p
        id={counterId}
        className={cn(
          "border-t border-field-line px-3.5 py-1.5 text-end text-xs tabular-nums",
          // The editor sits on the field colour, where the muted grey is a shade too faint.
          length > maxText ? "text-danger" : "text-tab-ink",
        )}
      >
        {t("projects.editor.counter", { count: length, max: maxText })}
      </p>
    </div>
  );
}

function LinkTool({ onOpen, onAdd }: { onOpen: () => void; onAdd: (href: string) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("https://");
  const valid = isAllowedLink(href);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) onOpen();
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("projects.editor.link")}
          title={t("projects.editor.link")}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Link2 aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="grid gap-2 p-3">
        <Input
          type="url"
          dir="ltr"
          value={href}
          onChange={(event) => setHref(event.target.value)}
          aria-label={t("projects.editor.linkAddress")}
        />
        <Button
          type="button"
          size="sm"
          disabled={!valid}
          onClick={() => {
            onAdd(href.trim());
            setOpen(false);
            setHref("https://");
          }}
        >
          {t("projects.editor.addLink")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

const textLength = (element: HTMLElement) => [...(element.textContent ?? "").trim()].length;
