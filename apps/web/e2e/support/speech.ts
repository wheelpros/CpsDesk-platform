import type { Page } from "./fixtures";

interface FakeSpeech {
  lang: string | null;
  listening: boolean;
  hear: (transcript: string) => void;
  fail: (error: string) => void;
}

/**
 * Stands in for the browser's speech engine, which a test can't talk to. The
 * page sees a working webkitSpeechRecognition; the test says what it "heard".
 */
export async function fakeSpeechEngine(page: Page) {
  await page.addInitScript(() => {
    type Handler<E> = ((event: E) => void) | null;
    const speech = { lang: null, listening: false } as unknown as FakeSpeech;
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: Handler<unknown> = null;
      onerror: Handler<{ error: string }> = null;
      onend: Handler<void> = null;
      start() {
        speech.lang = this.lang;
        speech.listening = true;
        speech.hear = (transcript) =>
          this.onresult?.({
            resultIndex: 0,
            results: [Object.assign([{ transcript }], { isFinal: true })],
          });
        speech.fail = (error) => {
          this.onerror?.({ error });
          this.stop();
        };
      }
      stop() {
        if (!speech.listening) return;
        speech.listening = false;
        this.onend?.();
      }
    }
    Object.assign(window, {
      SpeechRecognition: FakeRecognition,
      webkitSpeechRecognition: FakeRecognition,
      fakeSpeech: speech,
    });
  });
}

/** Firefox, in effect: no speech engine at all. */
export async function removeSpeechEngine(page: Page) {
  await page.addInitScript(() => {
    for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
      Reflect.deleteProperty(window, name);
    }
  });
}

// Each callback runs in the page, so it reaches the fake through window, not a shared helper.
type SpeechWindow = { fakeSpeech: FakeSpeech };

export const speechLanguage = (page: Page) =>
  page.evaluate(() => (window as unknown as SpeechWindow).fakeSpeech.lang);

export const hear = (page: Page, transcript: string) =>
  page.evaluate((text) => (window as unknown as SpeechWindow).fakeSpeech.hear(text), transcript);

export const failSpeech = (page: Page, error: string) =>
  page.evaluate((code) => (window as unknown as SpeechWindow).fakeSpeech.fail(code), error);
