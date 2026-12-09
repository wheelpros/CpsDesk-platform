import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenLive } from "./live-stream";

class FakeEventSource {
  static opened: FakeEventSource[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    FakeEventSource.opened.push(this);
  }
  close() {
    this.closed = true;
  }
  emit(data: string) {
    this.onmessage?.({ data } as MessageEvent<string>);
  }
}

beforeEach(() => {
  FakeEventSource.opened = [];
  vi.stubGlobal("EventSource", FakeEventSource);
});

afterEach(() => vi.unstubAllGlobals());

const listener = () => ({ event: vi.fn(), reconnected: vi.fn() });

describe("the live stream", () => {
  it("opens one stream for every listener in the tab, and closes it with the last", () => {
    const [first, second] = [listener(), listener()];
    const stopFirst = listenLive(first);
    const stopSecond = listenLive(second);
    expect(FakeEventSource.opened).toHaveLength(1);
    const [source] = FakeEventSource.opened;
    expect(source!.url).toBe("/api/live/stream");

    source!.emit('{"type":"x"}');
    expect(first.event).toHaveBeenCalledWith('{"type":"x"}');
    expect(second.event).toHaveBeenCalledWith('{"type":"x"}');

    stopFirst();
    expect(source!.closed).toBe(false);
    stopSecond();
    expect(source!.closed).toBe(true);
  });

  it("tells listeners about a reconnect, not the first connection", () => {
    const each = listener();
    const stop = listenLive(each);
    const [source] = FakeEventSource.opened;
    source!.onopen?.();
    expect(each.reconnected).not.toHaveBeenCalled();
    source!.onopen?.();
    expect(each.reconnected).toHaveBeenCalledOnce();
    stop();
  });
});
