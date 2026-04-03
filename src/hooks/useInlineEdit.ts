import { useState, useCallback } from 'react';

export function useInlineEdit(label: string, onEditLabel?: (newLabel: string) => void) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(label);

  const startEdit = useCallback(() => {
    setEditValue(label);
    setEditing(true);
  }, [label]);

  const commitEdit = useCallback(() => {
    const trimmed = editValue.trim();
    if (trimmed.length > 0 && trimmed !== label && onEditLabel) {
      onEditLabel(trimmed);
    }
    setEditing(false);
  }, [editValue, label, onEditLabel]);

  const cancelEdit = useCallback(() => {
    setEditValue(label);
    setEditing(false);
  }, [label]);

  return { editing, editValue, setEditValue, startEdit, commitEdit, cancelEdit };
}
