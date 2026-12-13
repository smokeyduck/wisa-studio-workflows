/**
 * The `+ New` menu's guided starters file into the selected project directly.
 */
import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createAppI18n } from "../../../i18n/i18n";
import { useEntityLibraryStore } from "../../../stores/EntityLibraryStore";

const createNewThread = jest.fn(async () => "thread-gen-1");
jest.mock("../../../stores/GlobalChatStore", () => ({
  __esModule: true,
  default: {
    getState: () => ({
      threads: {},
      createNewThread
    })
  }
}));

const createStoryboard = jest.fn(async () => ({
  id: "b1",
  projectId: "p-current",
  name: "Untitled storyboard"
}));
jest.mock("../../../hooks/storyboard/useStoryboards", () => ({
  useCreateStoryboard: () => ({ mutateAsync: createStoryboard })
}));

const createScript = jest.fn(async () => ({ id: "s1" }));
jest.mock("../../../hooks/script/useScripts", () => ({
  useCreateScript: () => ({ mutateAsync: createScript })
}));

const createTimeline = jest.fn(async () => ({ id: "seq-1" }));
const seedTimelineDetail = jest.fn();
const deleteTimeline = jest.fn(async () => undefined);
jest.mock("../../../hooks/useTimelineSequence", () => ({
  useCreateTimeline: () => ({ mutateAsync: createTimeline }),
  useDeleteTimeline: () => ({ mutateAsync: deleteTimeline }),
  useSeedTimelineDetail: () => seedTimelineDetail
}));

const managerCreate = jest.fn(async () => ({ id: "wf-1" }));
jest.mock("../../../contexts/WorkflowManagerContext", () => ({
  useWorkflowManager: <T,>(selector: (s: { create: jest.Mock }) => T): T =>
    selector({ create: managerCreate })
}));

const addNotification = jest.fn();
jest.mock("../../../stores/NotificationStore", () => ({
  useNotificationStore: <T,>(
    selector: (s: { addNotification: jest.Mock }) => T
  ): T => selector({ addNotification })
}));

const openTab = jest.fn();
const workspaceStoreState = {
  openTab,
  openForegroundTab: openTab,
  activeProjectId: "p-current" as string | null,
  personalProjectId: null as string | null
};
jest.mock("../../../stores/WorkspaceTabsStore", () => ({
  creationProjectId: () => "p-current",
  useWorkspaceTabsStore: Object.assign(
    <T,>(selector: (s: typeof workspaceStoreState) => T): T =>
      selector(workspaceStoreState),
    { getState: () => workspaceStoreState }
  ),
  LOOSE_PROJECT_ID: "default"
}));

const createProject = jest.fn(async () => ({
  id: "p-new",
  name: "New storyboard"
}));
const openProject = jest.fn(async () => true);
jest.mock("../../../hooks/useProjects", () => ({
  useCreateProject: () => ({ mutateAsync: createProject }),
  useOpenProject: () => openProject,
  useProjects: () => ({
    data: [{ id: "p-current", name: "Aurora launch", isPersonal: false }]
  })
}));

jest.mock("../../../stores/useAuth", () => ({
  useAuth: <T,>(selector: (s: { user: null }) => T): T =>
    selector({ user: null })
}));

const timelineUpdate = jest.fn();
const gameCreate = jest.fn(async () => ({ game: { id: "game-1", projectId: "p-game", name: "Untitled game" } }));
jest.mock("../../../trpc/client", () => ({
  trpcClient: { timeline: { update: { mutate: timelineUpdate } }, games: { create: { mutate: gameCreate } } }
}));

const openCreateSession = jest.fn(async (..._args: unknown[]) => "session-1");
jest.mock("../../create/openCreateSession", () => ({
  openCreateSession: (...args: unknown[]) => openCreateSession(...args)
}));

const openPageTab = jest.fn();
jest.mock("../openPageTab", () => ({
  openPageTab: (key: string) => openPageTab(key)
}));

import { useGuidedFlowStarters } from "../useGuidedFlowStarters";

const renderStarters = (onStarted = jest.fn()) => {
  const hook = renderHook(
    (started: jest.Mock) => useGuidedFlowStarters(started),
    { initialProps: onStarted }
  );
  const storyboard = () =>
    hook.result.current.starters.find((entry) => entry.id === "storyboard")!;
  return { hook, storyboard, onStarted };
};

beforeEach(() => {
  jest.clearAllMocks();
  openProject.mockResolvedValue(true);
});

describe("useGuidedFlowStarters", () => {
  it("starts a storyboard in the selected project without making a project", async () => {
    const { hook, storyboard, onStarted } = renderStarters();
    await act(async () => {
      await storyboard().start();
    });

    expect(createStoryboard).toHaveBeenCalledWith({
      name: "Untitled storyboard",
      projectId: "p-current",
      document: expect.objectContaining({ setupStage: "idea" })
    });
    expect(openTab).toHaveBeenCalledWith(
      expect.objectContaining({ type: "storyboard", projectId: "p-current" })
    );
    expect(createProject).not.toHaveBeenCalled();
    expect(openProject).not.toHaveBeenCalled();
    expect(onStarted).toHaveBeenCalledTimes(1);
    expect(hook.result.current.starting).toBeNull();
  });

  it("uses an explicitly supplied project id", async () => {
    const { storyboard } = renderStarters();
    await act(async () => {
      await storyboard().start("p-other");
    });

    expect(createStoryboard).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "p-other" })
    );
  });

  it("opens the entity library in the guided add flow", async () => {
    useEntityLibraryStore.setState({ createRequested: false });
    const { hook } = renderStarters();
    const entity = hook.result.current.starters.find(
      (entry) => entry.id === "entity"
    )!;
    act(() => {
      void entity.start();
    });

    await waitFor(() => expect(openPageTab).toHaveBeenCalledWith("entities"));
    expect(useEntityLibraryStore.getState().createRequested).toBe(true);
    expect(createProject).not.toHaveBeenCalled();
  });
});

it("creates the guided defaults in Vietnamese and marks only the ephemeral app title", async () => {
  const locale = createAppI18n("vi");
  const { result } = renderHook(() => useGuidedFlowStarters(), {
    wrapper: ({ children }: { children: ReactNode }) => <I18nextProvider i18n={locale}>{children}</I18nextProvider>
  });
  for (const kind of ["storyboard", "script", "workflow", "game", "app"]) {
    await act(async () => { await result.current.starters.find((entry) => entry.id === kind)?.start(); });
  }
  expect(createStoryboard).toHaveBeenCalledWith(expect.objectContaining({ name: "Bảng phân cảnh chưa đặt tên" }));
  expect(createScript).toHaveBeenCalledWith(expect.objectContaining({ name: "Kịch bản chưa đặt tên" }));
  expect(managerCreate).toHaveBeenCalledWith(expect.objectContaining({ name: "Quy trình chưa có tiêu đề" }));
  expect(managerCreate).toHaveBeenCalledWith(expect.objectContaining({ name: "Trò chơi chưa có tiêu đề" }));
  expect(openTab.mock.calls.filter(([input]) => input.automaticTitle)).toEqual([
    [expect.objectContaining({ type: "guided-flow", title: "New app", automaticTitle: true })]
  ]);
});

it("starts the Game flow on a workflow that carries the game setup", async () => {
  const { hook } = renderStarters();
  await act(async () => { await hook.result.current.starters.find((entry) => entry.id === "game")!.start("p-game"); });
  expect(managerCreate).toHaveBeenCalledWith(expect.objectContaining({
    project_id: "p-game",
    settings: { game: expect.objectContaining({ stage: "idea", brief: "", template: "topdown" }) }
  }));
  // No game exists until the flow builds one.
  expect(gameCreate).not.toHaveBeenCalled();
  expect(openTab).toHaveBeenCalledWith(expect.objectContaining({ type: "workflow", projectId: "p-game" }));
});

it("names the picture flow Image in the menu and opens a Create tab for images", async () => {
  const { hook } = renderStarters();
  const image = hook.result.current.starters.find((entry) => entry.id === "image")!;
  expect(image.title).toBe("Image");
  await act(async () => { await image.start("p1"); });
  expect(openCreateSession).toHaveBeenCalledWith("p1", { mode: "image" });
  expect(createNewThread).not.toHaveBeenCalled();
});

it("names the video flow Video in the menu and opens a Create tab for video", async () => {
  const { hook } = renderStarters();
  const video = hook.result.current.starters.find((entry) => entry.id === "video")!;
  expect(video.title).toBe("Video");
  await act(async () => { await video.start("p1"); });
  expect(openCreateSession).toHaveBeenCalledWith("p1", { mode: "video" });
});

it("opens Read aloud as a Create tab for speech", async () => {
  const { hook } = renderStarters();
  const speech = hook.result.current.starters.find((entry) => entry.id === "speech")!;
  await act(async () => { await speech.start("p1"); });
  expect(openCreateSession).toHaveBeenCalledWith("p1", { mode: "audio" });
});
