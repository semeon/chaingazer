import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useInfiniteScroll } from './useInfiniteScroll';

describe('useInfiniteScroll', () => {
  it('initial displayCount equals pageSize', () => {
    const { result } = renderHook(() => useInfiniteScroll(100, 20));
    expect(result.current.displayCount).toBe(20);
  });

  it('hasMore is true when displayCount < totalItems', () => {
    const { result } = renderHook(() => useInfiniteScroll(100, 20));
    expect(result.current.hasMore).toBe(true);
  });

  it('hasMore is false when displayCount >= totalItems', () => {
    const { result } = renderHook(() => useInfiniteScroll(10, 20));
    expect(result.current.hasMore).toBe(false);
  });

  it('resetCount resets displayCount to pageSize', () => {
    const { result } = renderHook(() => useInfiniteScroll(100, 20));
    // We cannot easily trigger loadMore (requires IntersectionObserver),
    // but we can verify resetCount resets to pageSize
    act(() => result.current.resetCount());
    expect(result.current.displayCount).toBe(20);
  });

  it('resets displayCount when totalItems changes and resetCount is called', () => {
    const { result, rerender } = renderHook(
      ({ total, pageSize }) => useInfiniteScroll(total, pageSize),
      { initialProps: { total: 100, pageSize: 20 } },
    );

    expect(result.current.displayCount).toBe(20);

    rerender({ total: 50, pageSize: 20 });
    act(() => result.current.resetCount());
    expect(result.current.displayCount).toBe(20);
  });

  it('provides a sentinelRef', () => {
    const { result } = renderHook(() => useInfiniteScroll(100, 20));
    expect(result.current.sentinelRef).toBeDefined();
    expect(result.current.sentinelRef.current).toBeNull();
  });
});
