import type { ReactNode } from "react";
import { act, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import mockTheme from "../../__mocks__/themeMock";
import { createAppI18n } from "../../i18n/i18n";
import StudioAccountPage from "../StudioAccountPage";

const plans = [
  { id: "free", name: "Free", monthlyCredits: 300, priceUsdPerMonth: 0, blurb: "Try both creation paths with a monthly starter allowance." },
  { id: "creator", name: "Creator", monthlyCredits: 3000, priceUsdPerMonth: 12, blurb: "Enough for regular short-form work: stills, clips, and voice." },
  { id: "pro", name: "Pro", monthlyCredits: 10000, priceUsdPerMonth: 40, blurb: "Headroom for daily production and longer cuts." },
  { id: "custom", name: "Custom", monthlyCredits: 10000, priceUsdPerMonth: 40, blurb: "Headroom for daily production and longer cuts." }
];
const mutate = jest.fn();
jest.mock("../StudioShell", () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => <>{children}</> }));
jest.mock("../useStudioCredits", () => ({
  useStudioCredits: () => ({ status: { plans, plan: plans[0], balanceCredits: 300, spentCredits: 0, grantedCredits: 300, periodKey: "2026-05" } })
}));
jest.mock("../../trpc/client", () => ({
  trpc: { useUtils: () => ({}), credits: { setPlan: { useMutation: () => ({ mutate }) }, topup: { useMutation: () => ({ mutate }) } } }
}));

it("switches the descriptions of the three built-in plans without changing their names or a custom plan", async () => {
  const locale = createAppI18n("vi");
  render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}><StudioAccountPage /></ThemeProvider></I18nextProvider>);
  for (const id of ["free", "creator", "pro"] as const) {
    expect(screen.getByText(locale.t(`wisaDesktop.planBlurb.${id}`))).toBeInTheDocument();
  }
  expect(screen.getByText("Creator")).toBeInTheDocument();
  expect(screen.getByText("Pro")).toBeInTheDocument();
  expect(screen.getByText(plans[3].blurb)).toBeInTheDocument();
  await act(() => locale.changeLanguage("en"));
  expect(screen.getByText(plans[0].blurb)).toBeInTheDocument();
  expect(screen.getAllByText(plans[2].blurb)).toHaveLength(2);
  expect(mutate).not.toHaveBeenCalled();
});
