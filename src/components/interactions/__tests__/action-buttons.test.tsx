import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CopyInteractionSummaryButton } from "../copy-interaction-summary-button";
import { PrintPageButton } from "@/components/shared/print-page-button";

describe("Interaction detail action buttons mobile touch targets & clipboard safety", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("enforces min-h-11 mobile height on CopyInteractionSummaryButton and PrintPageButton", () => {
    render(
      <div>
        <CopyInteractionSummaryButton locale="en" summaryText="Summary text" />
        <PrintPageButton locale="en" />
      </div>
    );

    const copyBtn = screen.getByRole("button", {
      name: /Copy consultation summary/i,
    });
    const printBtn = screen.getByRole("button", {
      name: /Print consultation reference/i,
    });

    expect(copyBtn.className).toContain("min-h-11");
    expect(printBtn.className).toContain("min-h-11");
  });

  it("never sets copied state when navigator.clipboard is missing or rejects", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });

    const { rerender } = render(
      <CopyInteractionSummaryButton locale="en" summaryText="Summary text" />
    );

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy consultation summary/i })
      );
      await Promise.resolve();
    });
    expect(
      screen.queryByRole("button", { name: /Summary copied/i })
    ).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      /Copy failed — select text manually/i
    );

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    rerender(
      <CopyInteractionSummaryButton locale="en" summaryText="Summary text" />
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy consultation summary/i })
      );
      await Promise.resolve();
    });
    expect(
      screen.queryByRole("button", { name: /Summary copied/i })
    ).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      /Copy failed — select text manually/i
    );

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    rerender(
      <CopyInteractionSummaryButton locale="en" summaryText="Summary text" />
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy consultation summary/i })
      );
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith("Summary text");
    expect(
      screen.getByRole("button", { name: /Summary copied/i })
    ).toBeInTheDocument();
  });
});
