// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReportIssueModal } from "../report-issue-modal";

describe("ReportIssueModal", () => {
  it("submits zero-PII issue or correction + source URL to /api/safety-incidents and surfaces triage ticket", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accepted: true,
          id: "inc-42",
          triageStatus: "open_triage",
          slaDueAt: "2026-12-22T00:00:00.000Z",
        }),
        { status: 201 }
      )
    );
    try {
      render(
        <ReportIssueModal
          locale="en"
          surfaceUrl="/interactions/ginger/warfarin"
          contextLabel="Ginger + Warfarin"
        />
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: /Report issue or suggest correction/i,
        })
      );

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: /Suggest correction \+ source/i })
      );
      fireEvent.change(screen.getByLabelText(/Short summary/i), {
        target: { value: "Verify updated PMID citation" },
      });
      fireEvent.change(screen.getByLabelText(/Factual details/i), {
        target: { value: "Primary monograph link should cite updated record." },
      });
      fireEvent.change(
        screen.getByLabelText(/Supporting primary source URL/i),
        {
          target: { value: "https://pubmed.ncbi.nlm.nih.gov/32959922/" },
        }
      );

      fireEvent.click(
        screen.getByRole("button", { name: /Submit to triage queue/i })
      );

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1);
      });
      const [, init] = fetchMock.mock.calls[0];
      const sent = JSON.parse(String(init?.body));
      expect(sent.surfaceUrl).toBe("/interactions/ginger/warfarin");
      expect(sent.details).toContain(
        "Supporting source: https://pubmed.ncbi.nlm.nih.gov/32959922/"
      );
      expect(await screen.findByRole("status")).toHaveTextContent("inc-42");

      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      fetchMock.mockRestore();
    }
  });
});
