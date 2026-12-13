import { useCallback, useEffect, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((previous: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable or full. The in-memory value still works.
    }
  }, [key, value]);

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) =>
        typeof next === "function"
          ? (next as (previous: T) => T)(previous)
          : next,
      );
    },
    [],
  );

  return [value, update];
}
