import { useLayoutEffect, useRef } from 'react';

// The fullscreen dialog replaces the inline viewer, including its trigger.
export function useModelFocus(expanded: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  const wasExpanded = useRef(false);
  useLayoutEffect(() => {
    if (wasExpanded.current && !expanded) button.current?.focus({ preventScroll: true });
    wasExpanded.current = expanded;
  }, [expanded]);
  return button;
}
