import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useVisibleHeight } from "./useVisibleHeight";

const viewport = Object.assign(new EventTarget(), { height: 700, scale: 1 });
const showViewport = (height: number, scale = 1) => {
  Object.assign(viewport, { height, scale });
  viewport.dispatchEvent(new Event("resize"));
};
const visibleHeight = () => document.documentElement.style.getPropertyValue("--visible-height");

beforeEach(() => {
  vi.stubGlobal("visualViewport", viewport);
  vi.stubGlobal("scrollTo", vi.fn());
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(700);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("makes the page shorter while a keyboard covers it", () => {
  const { unmount } = renderHook(useVisibleHeight);
  showViewport(400);
  expect(visibleHeight()).toBe("400px");
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  showViewport(700);
  expect(visibleHeight()).toBe("");
  showViewport(400);
  unmount();
  expect(visibleHeight()).toBe("");
});

it("ignores the browser's own bars and zooming in", () => {
  renderHook(useVisibleHeight);
  showViewport(640);
  expect(visibleHeight()).toBe("");
  showViewport(350, 2);
  expect(visibleHeight()).toBe("");
});
