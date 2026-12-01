import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyTheme } from "../use-theme";

describe("applyTheme", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("dark") ? false : true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.className = "";
  });

  it("adds theme-switching during theme swap and removes it after two animation frames", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      callbacks.push(cb);
      return callbacks.length;
    });

    applyTheme("dark");

    const root = document.documentElement;
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.classList.contains("light")).toBe(false);
    expect(root.classList.contains("theme-switching")).toBe(true);
    expect(callbacks).toHaveLength(1);

    callbacks[0](16);
    expect(root.classList.contains("theme-switching")).toBe(true);
    expect(callbacks).toHaveLength(2);

    callbacks[1](32);
    expect(root.classList.contains("theme-switching")).toBe(false);
  });

  it("skips DOM mutations when the resolved theme class is already active", () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame");
    document.documentElement.classList.add("dark");

    applyTheme("dark");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("theme-switching")).toBe(
      false
    );
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
