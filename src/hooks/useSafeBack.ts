import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Navigates back safely within the SPA history stack.
 * Falls back to `fallbackPath` when the user landed directly on the route
 * (e.g. via deep link, /dev/flows, or role switcher) so Back never strands them.
 */
export function useSafeBack(fallbackPath = '/beranda') {
  const navigate = useNavigate();

  return useCallback(() => {
    const historyState = window.history.state as { idx?: number } | null;
    if (typeof historyState?.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
      return;
    }
    navigate(fallbackPath, { replace: true });
  }, [fallbackPath, navigate]);
}

