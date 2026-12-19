"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Edit-in-place state. When editing stops (saved or cancelled), keyboard
 * focus goes back to the button that started it.
 */
export function useInlineEdit() {
  const [editing, setEditing] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (!editing && returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [editing]);

  return {
    editing,
    triggerRef,
    start: () => setEditing(true),
    stop: () => {
      returnFocus.current = true;
      setEditing(false);
    },
  };
}
