export const POST_PAGE_TABS = ["post", "team", "approval"] as const;
export type PostPageTab = (typeof POST_PAGE_TABS)[number];
