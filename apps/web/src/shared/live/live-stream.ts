import { useSyncExternalStore } from "react";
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

const watchers = new Set<() => void>();
let reconnecting = false;
function setReconnecting(value: boolean) {
  if (value === reconnecting) return;
  reconnecting = value;
  for (const watcher of watchers) watcher();
}
function subscribe(watcher: () => void) {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
}
export function useReconnecting() {
  return useSyncExternalStore(subscribe, () => reconnecting);
}

function open(): EventSource {
  const stream = new EventSource(STREAM_URL);
  let connected = false;
  stream.onerror = () => {
    if (stream === source) setReconnecting(true);
  };
  stream.onopen = () => {
    setReconnecting(false);
    if (connected) for (const listener of listeners) listener.reconnected();
    connected = true;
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
    setReconnecting(false);
  };
}
