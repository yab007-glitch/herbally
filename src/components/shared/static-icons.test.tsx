import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import {
  StaticAlertOctagonIcon,
  StaticAlertTriangleIcon,
  StaticArrowLeftIcon,
  StaticArrowRightIcon,
  StaticBeakerIcon,
  StaticCalculatorIcon,
  StaticExternalLinkIcon,
  StaticFlaskConicalIcon,
  StaticHelpCircleIcon,
  StaticInfoIcon,
  StaticLeafIcon,
  StaticPillIcon,
  StaticShieldCheckIcon,
  StaticShieldIcon,
  StaticStethoscopeIcon,
} from "./static-icons";

describe("static server SVG icons", () => {
  it("render decorative aria-hidden SVGs with viewBox and custom className", () => {
    const icons = [
      StaticLeafIcon,
      StaticPillIcon,
      StaticArrowRightIcon,
      StaticArrowLeftIcon,
      StaticExternalLinkIcon,
      StaticAlertOctagonIcon,
      StaticAlertTriangleIcon,
      StaticInfoIcon,
      StaticShieldCheckIcon,
      StaticShieldIcon,
      StaticStethoscopeIcon,
      StaticCalculatorIcon,
      StaticFlaskConicalIcon,
      StaticBeakerIcon,
      StaticHelpCircleIcon,
    ];

    for (const Icon of icons) {
      const { container } = render(<Icon className="size-4 text-primary" />);
      const svg = container.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
      expect(svg).toHaveClass("size-4", "text-primary");
    }
  });
});
