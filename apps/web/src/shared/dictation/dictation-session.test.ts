import { afterEach, describe, expect, it, vi } from "vitest";
import { startDictation, type TextField } from "./dictation-session";
import type { SpeechEngineFactory, SpeechHandlers } from "./speech-engine";

interface FakeEngine {
  handlers: SpeechHandlers;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

function fakeEngines() {
  const engines: FakeEngine[] = [];
  const createEngine: SpeechEngineFactory = (_lang, handlers) => {
    const engine = { handlers, start: vi.fn(), stop: vi.fn(() => handlers.onEnd()) };
    engines.push(engine);
    return engine;
  };
  return { engines, createEngine };
}

function textarea(value = "") {
  const field = document.createElement("textarea");
  field.value = value;
  document.body.append(field);
  return field;
}

function start(field: TextField, createEngine: SpeechEngineFactory) {
  const options = { lang: "en-US", createEngine, onError: vi.fn(), onEnd: vi.fn() };
  return { session: startDictation(field, options), ...options };
}

afterEach(() => document.body.replaceChildren());

describe("startDictation", () => {
  it("passes the language to the engine and starts it", () => {
    const fakes = fakeEngines();
    const createEngine = vi.fn(fakes.createEngine);
    start(textarea(), createEngine);
    expect(createEngine).toHaveBeenCalledWith("en-US", expect.any(Object));
    expect(fakes.engines[0]!.start).toHaveBeenCalled();
  });

  it("writes what is heard and fires input events", () => {
    const { engines, createEngine } = fakeEngines();
    const field = textarea("Hi");
    const onInput = vi.fn();
    field.addEventListener("input", onInput);
    start(field, createEngine);

    engines[0]!.handlers.onText("there");
    engines[0]!.handlers.onText("there friend");

    expect(field.value).toBe("Hi there friend");
    expect(onInput).toHaveBeenCalledTimes(2);
  });

  it("stops the other box when a second one starts", () => {
    const { engines, createEngine } = fakeEngines();
    const first = start(textarea(), createEngine);
    start(textarea(), createEngine);

    expect(engines[0]!.stop).toHaveBeenCalled();
    expect(first.onEnd).toHaveBeenCalledTimes(1);
  });

  it("ignores text that arrives after stopping", () => {
    const { engines, createEngine } = fakeEngines();
    const field = textarea();
    const { session } = start(field, createEngine);

    session.stop();
    engines[0]!.handlers.onText("late");

    expect(field.value).toBe("");
  });

  it("reports errors and ends once", () => {
    const { engines, createEngine } = fakeEngines();
    const { onError, onEnd } = start(textarea(), createEngine);

    engines[0]!.handlers.onError("blocked");
    engines[0]!.handlers.onEnd();
    engines[0]!.handlers.onEnd();

    expect(onError).toHaveBeenCalledWith("blocked");
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("reports a failed start", () => {
    const createEngine: SpeechEngineFactory = (_lang, handlers) => ({
      start: () => {
        throw new Error("busy");
      },
      stop: () => handlers.onEnd(),
    });
    const { onError, onEnd } = start(textarea(), createEngine);

    expect(onError).toHaveBeenCalledWith("failed");
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
