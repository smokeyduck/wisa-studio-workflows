import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import mockTheme from "../../../__mocks__/themeMock";
import { createAppI18n } from "../../../i18n/i18n";
import { useNotificationStore } from "../../../stores/NotificationStore";
import NotificationButton from "../NotificationButton";

it("uses the selected app locale for the notification name and date without changing its message", async () => {
  const locale = createAppI18n("vi");
  const timestamp = new Date("2026-05-17T15:10:34Z");
  const content = "Fixture: /file.bin & E42";
  const original = useNotificationStore.getState();
  useNotificationStore.setState({ notifications: [{ id: "fixture", type: "warning", content, timestamp }] });
  const view = render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}>
    <NotificationButton />
  </ThemeProvider></I18nextProvider>);
  try {
    await userEvent.click(screen.getByRole("button", { name: /Thông báo/ }));
    const row = screen.getByRole("listitem", { name: `Cảnh báo: ${content}` });
    const expected = (language: string) => new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "medium" }).format(timestamp);
    expect(within(row).getByText(expected("vi"))).toBeInTheDocument();
    expect(within(row).getByText(content)).toBeInTheDocument();
    await act(() => locale.changeLanguage("en"));
    expect(screen.getByRole("listitem", { name: `Warning notification: ${content}` })).toBe(row);
    expect(within(row).getByText(expected("en"))).toBeInTheDocument();
    await act(() => locale.changeLanguage("vi"));
    expect(screen.getByRole("listitem", { name: `Cảnh báo: ${content}` })).toBe(row);
    expect(useNotificationStore.getState().notifications[0].content).toBe(content);
  } finally {
    view.unmount();
    useNotificationStore.setState(original);
  }
});
