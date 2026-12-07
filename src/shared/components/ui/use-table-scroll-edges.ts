"use client";

import * as React from "react";

/**
 * Marks a horizontally scrolling box with whether content is hidden past
 * each edge, for pinned table columns to style themselves by:
 *
 *   data-scroll-start="true"  → scrolled right; columns are under the left pin
 *   data-scroll-end="true"    → more columns are under the right pin
 *
 * Written to the DOM node directly rather than React state — scroll fires
 * many times a second and nothing needs to re-render for it.
 */
export function useTableScrollEdges(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.dataset.scrollStart = String(el.scrollLeft > 1);
      el.dataset.scrollEnd = String(max - el.scrollLeft > 1);
      // The visible width, for content that must stay in view while the table
      // scrolls under it (see TableNestedContent).
      const style = getComputedStyle(el);
      const inner = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      el.style.setProperty("--table-visible-width", `${inner}px`);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    // Sidebar toggles, window resizes and rows loading in all change whether
    // the table overflows at all.
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);

    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [ref]);
}
