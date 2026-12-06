import type { ComponentProps } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    prefetch: _prefetch,
    ...props
  }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations:
    () => (key: string, params?: Record<string, string | number>) => {
      if (params && Object.keys(params).length > 0) {
        return `${key}:${JSON.stringify(params)}`;
      }
      return key;
    },
}));

vi.mock("@/lib/actions/auth", () => ({
  login: vi.fn().mockResolvedValue({ success: true }),
  register: vi.fn().mockResolvedValue({ success: true }),
  forgotPassword: vi.fn().mockResolvedValue({ success: true }),
  resetPassword: vi.fn().mockResolvedValue({ success: true }),
}));

import { CopyTextButton } from "../copy-text-button";
import { BackToTop } from "../back-to-top";
import {
  LoginForm,
  RegisterForm,
  ResetPasswordForm,
} from "@/components/auth/auth-forms";
import { FaqSearch } from "@/app/[locale]/(marketing)/faq/faq-search";

describe("Wave 3 visual, chrome, auth, copy, and FAQ polish", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("CopyTextButton copies plain text and assembled emailParts with clipboard fallback", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const { unmount } = render(
      <CopyTextButton
        emailParts={["info", "herbally.app"]}
        label="Copy email"
        copiedLabel="Email copied"
      />
    );

    const btn = screen.getByRole("button", { name: "Copy email" });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith("info@herbally.app");
      expect(screen.getByRole("status")).toHaveTextContent("Email copied");
    });

    unmount();

    writeTextMock.mockRejectedValueOnce(new Error("Clipboard denied"));
    const execCommandMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: execCommandMock,
    });

    render(
      <CopyTextButton
        text="curl -fsSL https://herbally.app/open-data/manifest.json"
        label="Copy CLI"
        copiedLabel="Copied"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy CLI" }));
    await waitFor(() => {
      expect(execCommandMock).toHaveBeenCalledWith("copy");
      expect(screen.getByRole("status")).toHaveTextContent("Copied");
    });
  });

  it("Auth forms toggle password visibility while keeping 12-char minimum hints on Register and Reset", () => {
    const { rerender } = render(<LoginForm />);
    const loginPw = screen.getByLabelText("login.password") as HTMLInputElement;
    expect(loginPw.type).toBe("password");
    const loginToggle = screen.getByRole("button", { name: /Show password/i });
    expect(loginToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(loginToggle);
    expect(loginPw.type).toBe("text");
    expect(
      screen.getByRole("button", { name: /Hide password/i })
    ).toHaveAttribute("aria-pressed", "true");

    rerender(<RegisterForm />);
    const regPw = screen.getByLabelText(
      "register.password"
    ) as HTMLInputElement;
    expect(regPw).toHaveAttribute("minLength", "12");
    expect(regPw).toHaveAttribute("aria-describedby", "reg-password-hint");
    expect(screen.getByText(/Minimum 12 characters/i)).toBeInTheDocument();

    rerender(<ResetPasswordForm />);
    const resetPw = screen.getByLabelText("reset.password") as HTMLInputElement;
    expect(resetPw).toHaveAttribute("minLength", "12");
    expect(resetPw).toHaveAttribute("aria-describedby", "reset-password-hint");
  });

  it("FaqSearch provides live result count, Clear button, and empty-state reset card", () => {
    const { container } = render(
      <FaqSearch
        categories={[
          {
            catKey: "aboutHerbAlly",
            title: "About HerbAlly",
            questions: [
              { q: "Is HerbAlly free?", a: "Yes, free educational reference." },
            ],
          },
        ]}
      />
    );

    const searchInput = screen.getByRole("searchbox");
    fireEvent.change(searchInput, { target: { value: "free" } });
    expect(screen.getByText(/faqContent\.result/i)).toHaveAttribute(
      "aria-live",
      "polite"
    );

    fireEvent.change(searchInput, { target: { value: "zzzznomatch" } });
    const statusBox = container.querySelector(".herbarium-card[role='status']");
    expect(statusBox).not.toBeNull();
    expect(
      screen.getAllByRole("button", { name: "faqContent.clearSearch" })
    ).toHaveLength(2);
    const resetBtn = within(statusBox as HTMLElement).getByRole("button", {
      name: "faqContent.clearSearch",
    });
    fireEvent.click(resetBtn);
    expect((searchInput as HTMLInputElement).value).toBe("");
    expect(screen.getByText("Is HerbAlly free?")).toBeInTheDocument();
  });

  it("BackToTop appears cleanly after scrolling past 600px with accessible label", () => {
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      writable: true,
      value: 0,
    });

    render(<BackToTop />);
    expect(
      screen.queryByRole("button", { name: "common.backToTopLabel" })
    ).toBeNull();

    act(() => {
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        writable: true,
        value: 720,
      });
      window.dispatchEvent(new Event("scroll"));
    });

    const btn = screen.getByRole("button", { name: "common.backToTopLabel" });
    expect(btn).toHaveClass("glass-pill");
    const svg = btn.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});
