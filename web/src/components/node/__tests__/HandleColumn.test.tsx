import { act, render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import mockTheme from "../../../__mocks__/themeMock";
import { PortLabelVisibilityContext } from "../../../contexts/PortLabelVisibilityContext";
import { createAppI18n } from "../../../i18n/i18n";
import useMetadataStore from "../../../stores/MetadataStore";
import type { NodeMetadata, Property } from "../../../stores/ApiTypes";
import HandleColumn from "../HandleColumn";

jest.mock("../../../contexts/NodeContext", () => ({ useOptionalNodes: () => "nodetool.audio.FadeIn" }));
jest.mock("../KeyboardConnectionPicker", () => ({ __esModule: true, default: () => null }));
jest.mock("@xyflow/react", () => ({
  ...jest.requireActual("@xyflow/react"),
  Handle: ({ id }: { id: string }) => <span data-testid={`handle-${id}`} />
}));

it("translates the built-in canvas input without renaming its handle or a matching dynamic input", async () => {
  const locale = createAppI18n("vi");
  const type = { type: "audio", type_args: [], optional: false };
  const audio: Property = { name: "audio", title: "Audio", type, required: true };
  const edges = [Object.freeze({ id: "wire", source: "upstream", sourceHandle: "output", target: "builtin", targetHandle: "audio" })];
  const savedEdge = JSON.stringify(edges);
  const before = useMetadataStore.getState().metadata;
  useMetadataStore.getState().setMetadata({ "nodetool.audio.FadeIn": { properties: [audio] } as NodeMetadata });
  const view = render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}>
    <PortLabelVisibilityContext.Provider value>
      <div aria-label="Built-in"><HandleColumn id="builtin" properties={[audio]} connectedEdges={edges} /></div>
      <div aria-label="Custom"><HandleColumn id="custom" properties={[{ ...audio }]} /></div>
    </PortLabelVisibilityContext.Provider>
  </ThemeProvider></I18nextProvider>);
  try {
    const builtin = within(screen.getByLabelText("Built-in"));
    const custom = within(screen.getByLabelText("Custom"));
    const originalHandle = builtin.getByTestId("handle-audio");
    expect(await builtin.findByRole("button", { name: "Âm thanh (audio)" })).toBeInTheDocument();
    expect(custom.getByRole("button", { name: "Audio (audio)" })).toBeInTheDocument();
    await act(() => locale.changeLanguage("en"));
    expect(builtin.getByRole("button", { name: "Audio (audio)" })).toBeInTheDocument();
    expect(builtin.getByTestId("handle-audio")).toBe(originalHandle);
    await act(() => locale.changeLanguage("vi"));
    expect(builtin.getByRole("button", { name: "Âm thanh (audio)" })).toBeInTheDocument();
    expect(originalHandle.closest(".handle-only")).toHaveClass("is-connected");
    expect(JSON.stringify(edges)).toBe(savedEdge);
    expect(audio.name).toBe("audio");
  } finally {
    view.unmount();
    useMetadataStore.getState().setMetadata(before);
  }
});
