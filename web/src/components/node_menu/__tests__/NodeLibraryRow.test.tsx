/**
 * NodeLibraryRow — nodes with the same title from different providers must
 * be told apart, so each row shows the node's namespace under its title.
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { ThemeProvider } from "@mui/material/styles";

import NodeLibraryRow from "../NodeLibraryRow";
import { createAppI18n } from "../../../i18n/i18n";
import mockTheme from "../../../__mocks__/themeMock";
import type { NodeMetadata } from "../../../stores/ApiTypes";

const makeNode = (nodeType: string): NodeMetadata =>
  ({
    node_type: nodeType,
    title: nodeType.split(".").pop() ?? nodeType,
    namespace: nodeType.split(".").slice(0, -1).join("."),
    description: "",
    properties: [],
    outputs: []
  }) as unknown as NodeMetadata;

const renderRow = (node: NodeMetadata) =>
  render(
    <ThemeProvider theme={mockTheme}>
      <NodeLibraryRow node={node} onDragStart={jest.fn()} onClick={jest.fn()} />
    </ThemeProvider>
  );

describe("NodeLibraryRow", () => {
  it("shows the namespace under the title", () => {
    renderRow(makeNode("fal.text_to_image.FluxDev"));

    expect(screen.getByText("FluxDev")).toBeInTheDocument();
    expect(screen.getByText("fal.text_to_image")).toBeInTheDocument();
  });

  it("localizes only the built-in display title and passes the original node to actions", async () => {
    const locale = createAppI18n("vi");
    const node = makeNode("nodetool.constant.String");
    const external = makeNode("external.constant.String");
    const add = jest.fn();
    render(
      <I18nextProvider i18n={locale}>
        <ThemeProvider theme={mockTheme}>
          <NodeLibraryRow node={node} onDragStart={jest.fn()} onClick={add} />
          <NodeLibraryRow node={external} onDragStart={jest.fn()} onClick={add} />
        </ThemeProvider>
      </I18nextProvider>
    );
    fireEvent.click(screen.getByText("Chuỗi văn bản"));
    expect(add).toHaveBeenCalledWith(node);
    expect(node.title).toBe("String");
    expect(screen.getByText("String")).toBeInTheDocument();
    await act(async () => { await locale.changeLanguage("en"); });
    expect(screen.getAllByText("String")).toHaveLength(2);
  });

  it("tells same-named nodes from different providers apart", () => {
    const { unmount } = renderRow(makeNode("replicate.image.FluxDev"));
    expect(screen.getByText("replicate.image")).toBeInTheDocument();
    unmount();

    renderRow(makeNode("kie.image.FluxDev"));
    expect(screen.getByText("kie.image")).toBeInTheDocument();
  });
});
