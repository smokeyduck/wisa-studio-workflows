import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import mockTheme from "../../../__mocks__/themeMock";
import { PropertyDisplayContext } from "../../../contexts/PropertyDisplayContext";
import { EditorUiProvider } from "../../editor_ui";
import PropertyLabel from "../PropertyLabel";

it("portals typed Inspector help outside the clipped label cell", async () => {
  const description = "The audio file to apply fade-in to.";
  const help = "Tệp âm thanh cần tăng dần âm lượng lúc bắt đầu.";
  const user = userEvent.setup();
  render(<ThemeProvider theme={mockTheme}><EditorUiProvider scope="inspector">
    <div data-testid="clipped-cell" style={{ overflow: "hidden" }}>
      <PropertyDisplayContext.Provider value={{ name: "audio", label: "Âm thanh", sourceHelp: description, help }}>
        <PropertyLabel id="node-audio" name="audio" description={description} handleTooltipType={{ type: "audio", optional: false, type_args: [] }} />
        <input id="node-audio" />
      </PropertyDisplayContext.Provider>
    </div>
  </EditorUiProvider></ThemeProvider>);

  await user.hover(screen.getByText("Âm thanh", { exact: true }));
  const tooltip = await screen.findByRole("tooltip", undefined, { timeout: 2500 });
  expect(tooltip).toHaveTextContent(help);
  expect(screen.getByRole("textbox", { name: "Âm thanh" })).toBeInTheDocument();
  expect(screen.getByTestId("clipped-cell")).not.toContainElement(tooltip);
});
