import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useInlineEdit } from './useInlineEdit';

describe('useInlineEdit', () => {
  it('initial state is not editing', () => {
    const { result } = renderHook(() => useInlineEdit('Hello'));
    expect(result.current.editing).toBe(false);
    expect(result.current.editValue).toBe('Hello');
  });

  it('startEdit sets editing=true with current value', () => {
    const { result } = renderHook(() => useInlineEdit('Hello'));
    act(() => result.current.startEdit());
    expect(result.current.editing).toBe(true);
    expect(result.current.editValue).toBe('Hello');
  });

  it('commitEdit calls onCommit callback and sets editing=false', () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useInlineEdit('Hello', onCommit));

    act(() => result.current.startEdit());
    act(() => result.current.setEditValue('World'));
    act(() => result.current.commitEdit());

    expect(onCommit).toHaveBeenCalledWith('World');
    expect(result.current.editing).toBe(false);
  });

  it('commitEdit with empty value does not call onCommit', () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useInlineEdit('Hello', onCommit));

    act(() => result.current.startEdit());
    act(() => result.current.setEditValue('   '));
    act(() => result.current.commitEdit());

    expect(onCommit).not.toHaveBeenCalled();
    expect(result.current.editing).toBe(false);
  });

  it('commitEdit with unchanged value does not call onCommit', () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useInlineEdit('Hello', onCommit));

    act(() => result.current.startEdit());
    act(() => result.current.commitEdit());

    expect(onCommit).not.toHaveBeenCalled();
    expect(result.current.editing).toBe(false);
  });

  it('cancelEdit sets editing=false without calling onCommit', () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useInlineEdit('Hello', onCommit));

    act(() => result.current.startEdit());
    act(() => result.current.setEditValue('Changed'));
    act(() => result.current.cancelEdit());

    expect(onCommit).not.toHaveBeenCalled();
    expect(result.current.editing).toBe(false);
    expect(result.current.editValue).toBe('Hello');
  });
});
