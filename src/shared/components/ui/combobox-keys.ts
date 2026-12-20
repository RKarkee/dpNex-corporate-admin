import type * as React from "react";

/**
 * UAT020: a closed drop-down opens from the keyboard too. Arrow Down or Up
 * opens the list; a typed character opens it with that character as the
 * search (so typing filters at once). Enter and Space already open it.
 */
export function openOnKeyDown(event: React.KeyboardEvent, open: (search?: string) => void) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    open();
  } else if (event.key.length === 1 && event.key !== " ") {
    event.preventDefault();
    open(event.key);
    // The search box selects its text when it takes focus; put the caret after
    // the typed letter instead, so the next letter adds to it.
    setTimeout(() => {
      const input = document.activeElement;
      if (input instanceof HTMLInputElement) input.setSelectionRange(input.value.length, input.value.length);
    }, 50);
  }
}
