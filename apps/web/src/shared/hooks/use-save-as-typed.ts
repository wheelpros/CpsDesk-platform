import { useCallback, useEffect, useRef, useState } from "react";

const PAUSE_MS = 700;

export type SaveState = "idle" | "saving" | "saved" | "failed";

/** One record on its way to the server, the newest version always last. */
class SaveQueue<T> {
  private saved: string;
  private latest: string;
  private closed = false;
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    initial: string,
    private readonly send: (value: T) => Promise<unknown>,
  ) {
    this.saved = initial;
    this.latest = initial;
  }

  /** Takes the newest version; false when there is nothing new to save. */
  offer(body: string): boolean {
    this.latest = body;
    return this.isPending;
  }

  get isPending() {
    return !this.closed && this.latest !== this.saved;
  }

  save(): Promise<unknown> {
    this.last = this.last.catch(() => undefined).then(() => this.put());
    return this.last;
  }

  close() {
    this.closed = true;
  }

  private async put() {
    const body = this.latest;
    if (!this.isPending) return;
    await this.send(JSON.parse(body) as T);
    this.saved = body;
  }
}

interface SaveAsTypedOptions<T> {
  /** What the server should hold. Compared as JSON. */
  value: T;
  save: (value: T) => Promise<unknown>;
  /** Once the page is left and the last change is in, such as reloading a list. */
  onLeft: () => unknown;
}

/** Saves a record shortly after each change, and at once when the person leaves. */
export function useSaveAsTyped<T>({ value, save, onLeft }: SaveAsTypedOptions<T>) {
  const body = JSON.stringify(value);
  const handlers = useRef({ save, onLeft });
  useEffect(() => {
    handlers.current = { save, onLeft };
  });
  const [queue] = useState(() => new SaveQueue<T>(body, (latest) => handlers.current.save(latest)));
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<unknown>(null);
  const isOpen = useRef(true);

  /** Sends what isn't saved yet. Fails when the server refuses it. */
  const flush = useCallback(async () => {
    try {
      await queue.save();
      if (!isOpen.current) return;
      setError(null);
      setState(queue.isPending ? "saving" : "saved");
    } catch (reason) {
      if (isOpen.current) {
        setError(reason);
        setState("failed");
      }
      throw reason;
    }
  }, [queue]);

  useEffect(() => {
    if (!queue.offer(body)) return;
    setState("saving");
    const timer = setTimeout(() => void flush().catch(() => undefined), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [queue, body, flush]);

  useEffect(() => {
    isOpen.current = true;
    const saveNow = () => void (queue.isPending && flush().catch(() => undefined));
    document.addEventListener("visibilitychange", saveNow);
    return () => {
      isOpen.current = false;
      document.removeEventListener("visibilitychange", saveNow);
      void Promise.resolve(queue.isPending && queue.save())
        .catch(() => undefined)
        .then(() => handlers.current.onLeft());
    };
  }, [queue, flush]);

  return {
    state,
    error,
    flush,
    /** Once the record is sent on or gone, there is nothing left to save. */
    close: useCallback(() => queue.close(), [queue]),
    isPending: useCallback(() => queue.isPending, [queue]),
  };
}
