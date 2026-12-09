/**
 * One event stream per tab, shared by every module that listens for live
 * events (Messages, Notifications). Each listener reads the raw JSON and keeps
 * the events it knows. The browser reconnects by itself after a drop; on a
 * reconnect, listeners reload whatever they might have missed.
 */
export interface LiveListener {
  event(data: string): void;
  reconnected(): void;
}

const STREAM_URL = "/api/live/stream";

const listeners = new Set<LiveListener>();
let source: EventSource | null = null;

function open(): EventSource {
  const stream = new EventSource(STREAM_URL);
  let reconnecting = false;
  stream.onopen = () => {
    if (reconnecting) for (const listener of listeners) listener.reconnected();
    reconnecting = true;
  };
  stream.onmessage = ({ data }: MessageEvent<string>) => {
    for (const listener of listeners) listener.event(data);
  };
  return stream;
}

/** Starts listening; the returned function stops, and the last one out closes the stream. */
export function listenLive(listener: LiveListener): () => void {
  listeners.add(listener);
  source ??= open();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    source?.close();
    source = null;
  };
}
