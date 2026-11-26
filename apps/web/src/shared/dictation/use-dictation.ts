import { useCallback, useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { startDictation, type TextField, type DictationSession } from "./dictation-session";
import {
  createBrowserSpeechEngine,
  isSpeechSupported,
  speechLanguageFor,
  type DictationErrorCode,
} from "./speech-engine";

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

/**
 * Voice typing for one text box. The box keeps its caller's ref (a form
 * library's register, say) and gets the mic's state alongside it.
 */
export function useDictation<T extends TextField>(externalRef: Ref<T> | undefined) {
  const { t, i18n } = useTranslation();
  const field = useRef<T | null>(null);
  const session = useRef<DictationSession | null>(null);
  const [recording, setRecording] = useState(false);
  const [supported] = useState(isSpeechSupported);

  const fieldRef = useCallback(
    (node: T | null) => {
      field.current = node;
      assignRef(externalRef, node);
    },
    [externalRef],
  );

  const stop = useCallback(() => session.current?.stop(), []);

  const start = () => {
    const node = field.current;
    if (!node || node.disabled || node.readOnly) return;
    let ended = false;
    const started = startDictation(node, {
      lang: speechLanguageFor(i18n.language),
      createEngine: createBrowserSpeechEngine,
      onError: (code: DictationErrorCode) => toast.error(t(`shared.dictation.errors.${code}`)),
      onEnd: () => {
        ended = true;
        session.current = null;
        setRecording(false);
      },
    });
    if (ended) return;
    session.current = started;
    setRecording(true);
    node.focus();
  };

  const toggle = () => (session.current ? stop() : start());

  /*
   * Physical, not logical: the box is dir="auto" and turns with its text,
   * while the mic stays at the start of the page's reading side.
   */
  const reserveMicSpace = (space: string): CSSProperties =>
    i18n.dir() === "rtl" ? { paddingRight: space } : { paddingLeft: space };

  useEffect(() => {
    const node: HTMLElement | null = field.current;
    if (!recording || !node) return;
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      stop();
    };
    node.addEventListener("keydown", stopOnEscape);
    return () => node.removeEventListener("keydown", stopOnEscape);
  }, [recording, stop]);

  useEffect(() => stop, [stop]);

  return { supported, recording, fieldRef, toggle, reserveMicSpace };
}
