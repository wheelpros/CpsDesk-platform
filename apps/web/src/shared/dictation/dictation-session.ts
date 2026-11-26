import { placeDictation } from "./dictation-text";
import type { DictationErrorCode, SpeechEngineFactory } from "./speech-engine";

export type TextField = HTMLTextAreaElement | HTMLInputElement;

export interface DictationSession {
  readonly field: TextField;
  stop: () => void;
}

interface SessionOptions {
  lang: string;
  createEngine: SpeechEngineFactory;
  onError: (code: DictationErrorCode) => void;
  onEnd: () => void;
}

/** One mic at a time: starting another box stops this one. */
let active: DictationSession | null = null;

/*
 * React tracks a field's value through its own setter, so writing `value`
 * directly would go unnoticed. The prototype's setter plus a real "input"
 * event reach react-hook-form and controlled fields the way typing does.
 */
function writeValue(field: TextField, value: string, caret: number) {
  const prototype = Object.getPrototypeOf(field) as object;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
  field.setSelectionRange(caret, caret);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

export function startDictation(field: TextField, options: SessionOptions): DictationSession {
  active?.stop();

  const place = placeDictation({
    value: field.value,
    selectionStart: field.selectionStart ?? field.value.length,
    selectionEnd: field.selectionEnd ?? field.value.length,
    focused: field.ownerDocument.activeElement === field,
    maxLength: field.maxLength,
  });

  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    if (active === session) active = null;
    options.onEnd();
  };

  const engine = options.createEngine(options.lang, {
    onText: (transcript) => {
      if (ended) return;
      const next = place(transcript);
      if (next.value !== field.value) writeValue(field, next.value, next.caret);
    },
    onError: (code) => {
      if (!ended) options.onError(code);
    },
    onEnd: finish,
  });

  const session: DictationSession = {
    field,
    stop: () => {
      finish();
      engine.stop();
    },
  };
  active = session;

  try {
    engine.start();
  } catch {
    finish();
    options.onError("failed");
  }
  return session;
}
