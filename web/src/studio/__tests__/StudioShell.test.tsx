import { act, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider, useTranslation } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import mockTheme from "../../__mocks__/themeMock";
import { createAppI18n } from "../../i18n/i18n";
import StudioShell from "../StudioShell";

jest.mock("../useStudioAssistantModel", () => ({ useStudioAssistantModel: jest.fn() }));
jest.mock("../useStudioCredits", () => ({ useStudioCredits: () => ({ unavailable: true }) }));
jest.mock("../StudioContext", () => ({ StudioProvider: ({ children }: { children: React.ReactNode }) => children }));

function TimelinePage({ name }: { name?: string }) {
  const { t } = useTranslation();
  return (
    <StudioShell title={t("screen_remaining.studio.editVideo")} documentTitle={name}>
      <main />
    </StudioShell>
  );
}

it("brands the localized Studio page title and does not translate a stored document name", async () => {
  const i18n = createAppI18n("vi");
  const page = (name?: string) => (
    <MemoryRouter><I18nextProvider i18n={i18n}><ThemeProvider theme={mockTheme}>
      <TimelinePage name={name} />
    </ThemeProvider></I18nextProvider></MemoryRouter>
  );
  const { rerender } = render(page());
  expect(document.title).toBe("Chỉnh sửa video · WISA Studio");
  await act(() => i18n.changeLanguage("en"));
  expect(document.title).toBe("Edit video · WISA Studio");
  rerender(page("overlay 1"));
  expect(document.title).toBe("overlay 1 · WISA Studio");
  await act(() => i18n.changeLanguage("vi"));
  expect(document.title).toBe("overlay 1 · WISA Studio");
  expect(screen.getByText("Chỉnh sửa video")).toBeInTheDocument();
});
