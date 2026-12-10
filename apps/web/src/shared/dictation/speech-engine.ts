/*
 * The only file that knows about the browser's speech engine (Web Speech API).
 * A server-side engine (Whisper) would replace this file and nothing else.
 */

export type DictationErrorCode = "blocked" | "no-microphone" | "network" | "no-speech" | "failed";

export interface SpeechHandlers {
  /** Everything heard so far in this session, interim words included. */
  onText: (transcript: string) => void;
  onError: (code: DictationErrorCode) => void;
  onEnd: () => void;
}

interface SpeechEngine {
  start: () => void;
  stop: () => void;
}

export type SpeechEngineFactory = (lang: string, handlers: SpeechHandlers) => SpeechEngine;

interface RecognitionResult {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}

interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type RecognitionConstructor = new () => Recognition;

const SPEECH_LANGUAGES: Record<string, string> = {
  ar: "ar-EG",
  en: "en-US",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
  it: "it-IT",
};

const ERROR_CODES: Record<string, DictationErrorCode> = {
  "not-allowed": "blocked",
  "service-not-allowed": "blocked",
  "audio-capture": "no-microphone",
  network: "network",
  "no-speech": "no-speech",
};

function recognitionConstructor(): RecognitionConstructor | undefined {
  const speechWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

/** Firefox has no speech engine; there the mic isn't offered at all. */
export const isSpeechSupported = () => recognitionConstructor() !== undefined;

/** The engine needs the language up front; it follows the interface language. */
export const speechLanguageFor = (locale: string) =>
  SPEECH_LANGUAGES[locale.split("-")[0] ?? ""] ?? SPEECH_LANGUAGES.en!;

export const createBrowserSpeechEngine: SpeechEngineFactory = (lang, handlers) => {
  const Constructor = recognitionConstructor();
  if (!Constructor) throw new Error("Speech recognition is not available");
  const recognition = new Constructor();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalText = "";
  recognition.onresult = (event) => {
    let interim = "";
    for (let index = event.resultIndex; index < event.results.length; index++) {
      const result = event.results[index]!;
      if (result.isFinal) finalText += result[0].transcript;
      else interim += result[0].transcript;
    }
    handlers.onText(finalText + interim);
  };
  recognition.onerror = (event) => {
    // "aborted" is our own stop(); nothing went wrong.
    if (event.error === "aborted") return;
    handlers.onError(ERROR_CODES[event.error] ?? "failed");
  };
  recognition.onend = handlers.onEnd;

  return {
    start: () => recognition.start(),
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    },
  };
};
