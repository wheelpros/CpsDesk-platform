import { useSyncExternalStore } from "react";

/**
 * Small in-memory state kept per chat outside React, so live events and
 * sends can change it from anywhere and every chat row or panel showing it
 * re-renders. Values are replaced, never changed in place.
 */
export function createKeyedStore<T>(empty: T) {
  const values = new Map<string, T>();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };

  return {
    get: (key: string): T => values.get(key) ?? empty,
    set(key: string, value: T) {
      values.set(key, value);
      emit();
    },
    remove(key: string) {
      if (values.delete(key)) emit();
    },
    use: (key: string): T => useSyncExternalStore(subscribe, () => values.get(key) ?? empty),
  };
}
