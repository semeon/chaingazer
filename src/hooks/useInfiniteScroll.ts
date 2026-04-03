import { useEffect, useRef, useState } from 'react';

export function useInfiniteScroll(totalCount: number, pageSize: number) {
  const [displayCount, setDisplayCount] = useState(pageSize);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasMore = displayCount < totalCount;

  const resetCount = () => setDisplayCount(pageSize);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (observerEntries) => {
        if (observerEntries[0].isIntersecting) {
          setDisplayCount((prev) => prev + pageSize);
        }
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, pageSize]);

  return { displayCount, hasMore, sentinelRef, resetCount };
}
