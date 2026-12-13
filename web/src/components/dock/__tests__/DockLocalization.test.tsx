import { useRef, type ReactNode } from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { I18nextProvider } from "react-i18next";
import { useStore, type StoreApi } from "zustand";

import mockTheme from "../../../__mocks__/themeMock";
import { createAppI18n } from "../../../i18n/i18n";
import { createDockLayoutStore, type DockLayoutState } from "../../../stores/dock/DockLayoutStore";
import { timelineDockLayoutModel } from "../../../stores/timeline/TimelineDockLayout";
import { appBuilderPanelRegistrations } from "../../appbuilder/dock/appBuilderPanels";
import { gamePanelRegistry } from "../../game/shell/panelRegistry";
import { sketchPanelRegistrations } from "../../sketch/dock/sketchPanels";
import { timelinePanelRegistrations } from "../../timeline/dock/timelinePanels";
import { DockCanvas } from "../DockCanvas";
import { DockLayoutMenu } from "../DockLayoutMenu";
import { dockPanelTitle } from "../dockLabels";
import { useDockPresentation } from "../useDockPresentation";

const registry = timelinePanelRegistrations(false);
const views = registry.map(({ id }) => ({ id, node: <input aria-label={`${id} body`} defaultValue="Retained input" /> }));

function TimelineDock({ store }: { store: StoreApi<DockLayoutState> }): ReactNode {
  const root = useRef<HTMLDivElement | null>(null);
  const layout = useStore(store, (s) => s.layout);
  const presentation = useDockPresentation({ root, store, layout, registry, views, availableIds: registry.map(({ id }) => id) });
  return <section ref={root}>
    <DockLayoutMenu store={store} panels={registry} />
    <DockCanvas store={store} presentation={presentation} />
  </section>;
}

it("localizes a restored layout and relabels existing tabs without moving them or remounting their bodies", async () => {
  const locale = createAppI18n("vi");
  const user = userEvent.setup();
  const saved = new Map<string, string>();
  const storage = { getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value); },
    removeItem: (key: string) => { saved.delete(key); } };
  const scope = { userId: "example" };
  const original = createDockLayoutStore(timelineDockLayoutModel, scope, storage);
  original.getState().registerPanels(registry);
  original.getState().dispatch({ type: "activate", panelId: "effectControls" });
  original.getState().saveLayout("Inspector");
  const store = createDockLayoutStore(timelineDockLayoutModel, scope, storage);
  store.getState().registerPanels(registry);
  expect(store.getState().layout).toEqual(original.getState().layout);
  const originalLayout = store.getState().layout;
  const diskBefore = [...saved];
  render(<I18nextProvider i18n={locale}><ThemeProvider theme={mockTheme}><TimelineDock store={store} /></ThemeProvider></I18nextProvider>);

  const effect = await screen.findByRole("tab", { name: "Điều khiển hiệu ứng" });
  expect(effect).toHaveAttribute("data-dock-tab", "effectControls");
  expect(effect).toHaveAttribute("aria-selected", "true");
  expect(within(effect).getByTitle("Điều khiển hiệu ứng")).toBeInTheDocument();
  const input = screen.getByRole("textbox", { name: "effectControls body" });
  await user.type(input, " edited");
  await act(() => locale.changeLanguage("en"));
  expect(screen.getByRole("tab", { name: "Effect Controls" })).toBe(effect);
  expect(screen.getByRole("textbox", { name: "effectControls body" })).toBe(input);
  expect(input).toHaveFocus();
  expect(input).toHaveValue("Retained input edited");
  await act(() => locale.changeLanguage("vi"));
  expect(screen.getByRole("tab", { name: "Điều khiển hiệu ứng" })).toBe(effect);
  expect(store.getState().layout).toBe(originalLayout);
  expect([...saved]).toEqual(diskBefore);

  await user.click(screen.getByRole("button", { name: "Inspector" }));
  expect(screen.getByRole("menuitem", { name: "Inspector" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Dựng phim" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: /Điều khiển hiệu ứng/u })).toBeInTheDocument();
});

it("uses the localized labels from the Sketch, App Builder and Game registrations, not title matching", () => {
  const { t } = createAppI18n("vi");
  expect(sketchPanelRegistrations(t).find((panel) => panel.id === "layers")?.title).toBe("Lớp");
  expect(appBuilderPanelRegistrations(t).find((panel) => panel.id === "components")?.title).toBe("Thành phần");
  const hierarchy = gamePanelRegistry.getSnapshot().find((panel) => panel.id === "hierarchy");
  expect(hierarchy).toBeDefined();
  if (!hierarchy) { throw new Error("Missing built-in hierarchy"); }
  expect(dockPanelTitle(hierarchy, t)).toBe("Cây đối tượng");
  expect(dockPanelTitle({ title: "Hierarchy" }, t)).toBe("Hierarchy");
});
