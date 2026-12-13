import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import mockTheme from "../../../__mocks__/themeMock";
import { createAppI18n } from "../../../i18n/i18n";
import ComfyTargetSelector from "../ComfyTargetSelector";

const settings = { COMFY_TARGET: "server", COMFY_SERVER_URL: "http://127.0.0.1:18188", COMFY_WORKER_URL: "" };
const fetchSettings = jest.fn(async () => {});
const updateSettings = jest.fn();
const health = jest.fn();

jest.mock("../../../contexts/NodeContext", () => ({
  useNodes: (select: (state: { workflow: { run_mode: string } }) => unknown) =>
    select({ workflow: { run_mode: jest.requireActual("@nodetool-ai/protocol").COMFY_RUN_MODE } })
}));
jest.mock("../../../stores/RemoteSettingStore", () => ({
  __esModule: true,
  default: (select: (state: unknown) => unknown) => select({
    getSettingValue: (key: keyof typeof settings) => settings[key], fetchSettings, updateSettings
  })
}));
jest.mock("../../../hooks/useWorkers", () => ({
  useWorkers: () => ({ instances: [{ id: "fixture", profile_name: "Local Worker 7", ws_url: "ws://127.0.0.1:18099", status: "running" }] })
}));
jest.mock("../../../trpc/client", () => ({ trpcClient: { worker: { health: { query: (...args: unknown[]) => health(...args) } } } }));
jest.mock("../../../serverState/useComfyNodeMetadata", () => ({ reloadComfyNodeCatalog: jest.fn() }));

it("localizes only the Comfy menu copy and does not change targets or contact a worker", async () => {
  const locale = createAppI18n("vi");
  render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}><ComfyTargetSelector /></ThemeProvider></I18nextProvider>);
  const trigger = screen.getByRole("button", { name: "Máy chủ: 127.0.0.1:18188" });
  await userEvent.click(trigger);
  expect(screen.getByText("Máy thực thi: Local Worker 7")).toBeInTheDocument();
  expect(screen.getByText("Dùng GPU của Comfy với COMFY_API_KEY của bạn")).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "URL máy chủ ComfyUI" })).toHaveValue(settings.COMFY_SERVER_URL);
  expect(screen.getByRole("button", { name: "Sử dụng" })).toBeEnabled();
  await act(() => locale.changeLanguage("en"));
  expect(screen.getByText("Worker: Local Worker 7")).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "ComfyUI server URL" })).toHaveValue(settings.COMFY_SERVER_URL);
  expect(updateSettings).not.toHaveBeenCalled();
  expect(health).not.toHaveBeenCalled();
});
