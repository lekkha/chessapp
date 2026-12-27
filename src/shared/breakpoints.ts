/**
 * D4: the smallest width of each layout, in px.
 * CSS media queries cannot read variables, so styles.css repeats these in em.
 * shared.test.ts fails if the two ever differ.
 */
export const BREAKPOINTS = { tablet: 600, smallDesktop: 900, wideDesktop: 1200 } as const;

const ROOT_FONT_PX = 16;

/** Matches below a breakpoint. Uses em so that enlarged text also switches layout (D11). */
export function belowBreakpoint(minWidthPx: number): string {
  return `(max-width: ${(minWidthPx / ROOT_FONT_PX - 0.01).toFixed(2)}em)`;
}
