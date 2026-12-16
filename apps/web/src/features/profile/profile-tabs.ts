export const PROFILE_TABS = ["details", "company", "team"] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];
