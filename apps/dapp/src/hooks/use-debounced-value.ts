import { useEffect, useState } from "react";

const DEFAULT_DELAY = 500;

type DebouncedValue<T> = T;

export const useDebouncedValue = <T>(
  value: T,
  delay?: number
): DebouncedValue<T> => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay || DEFAULT_DELAY);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebouncedValue;
