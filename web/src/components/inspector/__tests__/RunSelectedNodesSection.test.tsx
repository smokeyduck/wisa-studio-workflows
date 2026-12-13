import { act, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import mockTheme from "../../../__mocks__/themeMock";
import { createAppI18n } from "../../../i18n/i18n";
import RunSelectedNodesSection from "../RunSelectedNodesSection";

const runSelectedNodes = jest.fn();
jest.mock("../../../hooks/nodes/useRunSelectedNodes", () => ({
  MIN_RUNS: 1,
  MAX_RUNS: 10,
  useRunSelectedNodes: () => ({
    runSelectedNodes,
    isWorkflowRunning: false,
    runProgress: { current: 1, total: 2 }
  })
}));

it("keeps the full action name when the visible caption is compact and translates progress in place", async () => {
  const locale = createAppI18n("vi");
  render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}>
    <RunSelectedNodesSection />
  </ThemeProvider></I18nextProvider>);
  const action = screen.getByRole("button", { name: "Chạy các nút đã chọn" });
  expect(action).toHaveTextContent("Chạy nút đã chọn");
  expect(screen.getByText("Lượt 1/2")).toBeInTheDocument();
  await act(() => locale.changeLanguage("en"));
  expect(screen.getByRole("button", { name: "Run selected nodes" })).toBe(action);
  expect(screen.getByText("Run 1/2")).toBeInTheDocument();
  await act(() => locale.changeLanguage("vi"));
  expect(screen.getByRole("button", { name: "Chạy các nút đã chọn" })).toBe(action);
  expect(runSelectedNodes).not.toHaveBeenCalled();
});
