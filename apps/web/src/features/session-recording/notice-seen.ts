const STORAGE_KEY = "cpsdesk.recording-notice";
const SEEN = "seen";

/** Whether the recording notice was closed in this browser. */
export function wasNoticeSeen(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === SEEN;
  } catch {
    return false;
  }
}

export function markNoticeSeen() {
  try {
    localStorage.setItem(STORAGE_KEY, SEEN);
  } catch {
    // Storage blocked: the notice returns on the next visit.
  }
}
