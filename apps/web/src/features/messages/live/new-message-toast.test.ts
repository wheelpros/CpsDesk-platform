import { isolate } from "@/shared/lib/bidi";
import type { ChatEvent, Message } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toastNewMessage } from "./new-message-toast";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const chatId = "0b7c1c5e-31f2-4b6a-9d3c-2f6c1c7b9a10";
const created = (mine: boolean, muted = false): ChatEvent => ({
  type: "message.created",
  muted,
  message: { chatId, body: "Proofs\nare ready", sender: { mine, name: "Sara" } } as Message,
});
const context = (watching: boolean) => ({
  isWatching: () => watching,
  open: vi.fn(),
  t: ((key: string) => key) as unknown as TFunction,
});

describe("toastNewMessage", () => {
  beforeEach(() => vi.mocked(toast.success).mockClear());

  it("shows their new message, one toast per chat", () => {
    toastNewMessage(created(false), context(false));
    expect(toast.success).toHaveBeenCalledWith(
      isolate("Sara"),
      expect.objectContaining({
        id: `message-${chatId}`,
        description: isolate("Proofs are ready"),
      }),
    );
  });

  it("stays quiet for your own message, a muted chat or the chat on screen", () => {
    toastNewMessage(created(true), context(false));
    toastNewMessage(created(false, true), context(false));
    toastNewMessage(created(false), context(true));
    expect(toast.success).not.toHaveBeenCalled();
  });
});
