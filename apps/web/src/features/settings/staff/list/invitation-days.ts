const DAY_MS = 86_400_000;

/** Days before an invitation stops working, the last part of a day counting as one. */
export const daysLeft = (expiresAt: string, now = new Date()) =>
  Math.max(1, Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / DAY_MS));
