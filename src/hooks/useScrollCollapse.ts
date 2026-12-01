import { useCallback, useState, type UIEvent } from 'react';

export function useScrollCollapse(threshold = 28) {
  const [collapsed, setCollapsed] = useState(false);

  const handleScroll = useCallback(
    (event: UIEvent<HTMLElement>) => {
      const scrollTop = event.currentTarget.scrollTop;
      setCollapsed(scrollTop > threshold);
    },
    [threshold],
  );

  return { collapsed, handleScroll };
}
