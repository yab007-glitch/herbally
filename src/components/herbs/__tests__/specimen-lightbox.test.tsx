// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    width,
    height,
    className,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  ),
}));

import { SpecimenLightbox } from "../specimen-lightbox";

describe("SpecimenLightbox", () => {
  it("renders children bare without trigger when imageUrl is missing", () => {
    render(
      <SpecimenLightbox
        imageUrl={null}
        herbName="Turmeric"
        scientificName="Curcuma longa"
      >
        <div data-testid="fallback-plate">Fallback plate</div>
      </SpecimenLightbox>
    );

    expect(screen.getByTestId("fallback-plate")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens accessible dialog on click and closes on Escape key", () => {
    render(
      <SpecimenLightbox
        imageUrl="/herbs/turmeric.jpg"
        herbName="Turmeric"
        scientificName="Curcuma longa"
        locale="en"
      >
        <span>Thumb</span>
      </SpecimenLightbox>
    );

    const trigger = screen.getByRole("button", {
      name: /Enlarge verified photograph of Turmeric/i,
    });
    act(() => {
      fireEvent.click(trigger);
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(
      screen.getByRole("img", {
        name: /Verified botanical photograph of Turmeric \(Curcuma longa\)/i,
      })
    ).toBeTruthy();

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("applies custom buttonClassName to the zoom trigger when provided", () => {
    render(
      <SpecimenLightbox
        imageUrl="/herbs/turmeric.jpg"
        herbName="Turmeric"
        scientificName="Curcuma longa"
        locale="en"
        buttonClassName="w-full rounded-xl"
      >
        <span>Thumb</span>
      </SpecimenLightbox>
    );

    const trigger = screen.getByRole("button", {
      name: /Enlarge verified photograph of Turmeric/i,
    });
    expect(trigger.className).toContain("w-full");
    expect(trigger.className).toContain("rounded-xl");
  });
});
