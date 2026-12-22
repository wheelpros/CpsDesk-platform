export const PHASE_PAGE_TABS = ["phase", "team", "approval"] as const;
export type PhasePageTab = (typeof PHASE_PAGE_TABS)[number];
