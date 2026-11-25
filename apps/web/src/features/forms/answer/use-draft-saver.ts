import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { myFormsApi } from "../forms-api";
import { refreshForms } from "../forms-queries";
import { draftOf, type Answers } from "./answers";

const PAUSE_MS = 700;

export type SaveState = "idle" | "saving" | "saved" | "failed";

/** One form's answers on their way to the server, the newest always last. */
class DraftQueue {
  private saved: string;
  private latest: string;
  private closed = false;
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly formId: string,
    initial: string,
  ) {
    this.saved = initial;
    this.latest = initial;
  }

  /** Takes the newest answers; false when there is nothing new to save. */
  offer(body: string): boolean {
    this.latest = body;
    return !this.closed && body !== this.saved;
  }

  get isPending() {
    return !this.closed && this.latest !== this.saved;
  }

  save(): Promise<unknown> {
    this.last = this.last.catch(() => undefined).then(() => this.put());
    return this.last;
  }

  /** Once the answers are sent there is no draft to keep. */
  close() {
    this.closed = true;
  }

  private async put() {
    const body = this.latest;
    if (!this.isPending) return;
    await myFormsApi.saveDraft(this.formId, { answers: JSON.parse(body) });
    this.saved = body;
  }
}

/** Saves the answers shortly after each change, and at once when the person leaves. */
export function useDraftSaver(formId: string, answers: Answers) {
  const queryClient = useQueryClient();
  const body = JSON.stringify(draftOf(answers));
  const [queue] = useState(() => new DraftQueue(formId, body));
  const [state, setState] = useState<SaveState>("idle");
  const isOpen = useRef(true);

  useEffect(() => {
    if (!queue.offer(body)) return;
    setState("saving");
    const timer = setTimeout(() => {
      queue.save().then(
        () => isOpen.current && setState(queue.isPending ? "saving" : "saved"),
        () => isOpen.current && setState("failed"),
      );
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [queue, body]);

  useEffect(() => {
    isOpen.current = true;
    const flush = () => void (queue.isPending && queue.save());
    document.addEventListener("visibilitychange", flush);
    return () => {
      isOpen.current = false;
      document.removeEventListener("visibilitychange", flush);
      // The list shows how far each form has got.
      void Promise.resolve(queue.isPending && queue.save())
        .catch(() => undefined)
        .then(() => refreshForms(queryClient));
    };
  }, [queue, queryClient]);

  return { state, close: () => queue.close() };
}
