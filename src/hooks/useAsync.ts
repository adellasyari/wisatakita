import { useCallback, useState } from 'react';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useAsync<T, Args extends unknown[]>(
  fn: (...args: Args) => Promise<T>,
  initialData: T | null = null,
) {
  const [state, setState] = useState<AsyncState<T>>({
    data: initialData,
    loading: false,
    error: null,
  });

  const execute = useCallback(
    async (...args: Args): Promise<T | null> => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await fn(...args);
        setState({ data: result, loading: false, error: null });
        return result;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses permintaan.';
        setState((prev) => ({ ...prev, loading: false, error: message }));
        return null;
      }
    },
    [fn],
  );

  return { ...state, execute };
}
