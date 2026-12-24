/**
 * Query options for a record opened in a form: fetched anew as the form opens,
 * then left alone, so the version it saves against is the one its fields show.
 * Wait for `isFetchedAfterMount` before showing the form.
 */
export const TO_EDIT = {
  refetchOnMount: "always",
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;
