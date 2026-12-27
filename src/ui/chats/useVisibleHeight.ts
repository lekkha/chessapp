import { useEffect } from "react";

/** Smaller differences come from the browser's own bars, not from a keyboard. */
const SMALLEST_KEYBOARD_PX = 100;

/**
 * D8: Safari on phones lays its keyboard over the page instead of making the page shorter. This
 * tells the styles how much of the page is left, so that the message box stays above the keyboard.
 * Other browsers do this by themselves, because of "interactiveWidget" in layout.tsx.
 */
export function useVisibleHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const page = document.documentElement;
    const update = () => {
      const isZoomedIn = viewport.scale > 1.01; // Then less of the page is visible for another reason.
      const hiddenPx = page.clientHeight - viewport.height;
      if (isZoomedIn || hiddenPx < SMALLEST_KEYBOARD_PX) {
        page.style.removeProperty("--visible-height");
        return;
      }
      page.style.setProperty("--visible-height", `${viewport.height}px`);
      window.scrollTo(0, 0); // Safari has moved the page up to show the box.
    };
    viewport.addEventListener("resize", update);
    return () => {
      viewport.removeEventListener("resize", update);
      page.style.removeProperty("--visible-height");
    };
  }, []);
}
