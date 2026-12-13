/**
 * @jest-environment jsdom
 */
import { markAutomaticTitle } from "../../../utils/automaticTitle";
import { PROJECT_GLYPH } from "../../projects/projectIdentity";
import {
  PROJECT_HOME_GLYPH,
  TYPE_GLYPH,
  tabDisplayTitle
} from "../tabTypeIdentity";

describe("tabDisplayTitle", () => {
  it("labels the project overview tab with the project name", () => {
    expect(
      tabDisplayTitle({ type: "project", title: "Marketing recipes" })
    ).toBe("Marketing recipes");
  });

  it("labels the editor landing surface Home", () => {
    expect(
      tabDisplayTitle({ type: "project-new", title: "Editor home" })
    ).toBe("Home");
  });

  it("keeps document tab titles unchanged", () => {
    expect(
      tabDisplayTitle({ type: "timeline", title: "The Next Tide" })
    ).toBe("The Next Tide");
  });
});

describe("tabDisplayTitle with a translation", () => {
  const translate = (key: string): string => `zh:${key}`;

  it("translates a page tab that keeps its default title", () => {
    expect(
      tabDisplayTitle({ type: "page", ref: "settings", title: "Settings" }, translate)
    ).toBe("zh:i18n-next51.page.titles.settings");
    expect(
      tabDisplayTitle({ type: "page", ref: "models", title: "Model manager" }, translate)
    ).toBe("zh:i18n-next51.page.titles.models");
  });

  it("translates the Home tab and an unnamed conversation", () => {
    expect(
      tabDisplayTitle({ type: "project-new", title: "Editor home" }, translate)
    ).toBe("zh:pass3_32.projects.home.homeTab");
    expect(
      tabDisplayTitle({ type: "chat", ref: "t1", title: "New conversation" }, translate, true)
    ).toBe("zh:i18n-next5.conversation.newConversation");
    expect(
      tabDisplayTitle({ type: "workflow", ref: "w1", title: "New Workflow" }, translate, true)
    ).toBe("zh:pass3_36.workflows.createWorkflow.newWorkflow");
  });

  it.each([["chat", "New conversation"], ["workflow", "New Workflow"], ["project", "Personal"]] as const)(
    "preserves a user-chosen %s title identical to an English default",
    (type, title) => {
      expect(tabDisplayTitle({ type, title }, translate)).toBe(title);
    }
  );

  it("localizes a guided app title only when the live tab has automatic provenance", () => {
    const draft = {
      id: "draft", type: "guided-flow", title: "New app",
      setupTarget: { kind: "app", id: "app", projectId: "project", name: "New app", ownsProject: false }
    } as const;
    expect(tabDisplayTitle(draft, translate)).toBe("New app");
    markAutomaticTitle(draft);
    expect(tabDisplayTitle(draft, translate)).toBe("zh:i18n-next30.applications.newApp");
    expect(tabDisplayTitle({ ...draft }, translate)).toBe("New app");
  });

  it("shows a title the user typed as stored", () => {
    expect(
      tabDisplayTitle({ type: "chat", ref: "t1", title: "月饼海报" }, translate)
    ).toBe("月饼海报");
    expect(
      tabDisplayTitle({ type: "page", ref: "settings", title: "我的设置" }, translate)
    ).toBe("我的设置");
  });
});

describe("TYPE_GLYPH", () => {
  it("does not reuse the project diamond on the Home tab", () => {
    expect(TYPE_GLYPH.project).toBe(PROJECT_HOME_GLYPH);
    expect(TYPE_GLYPH.project).not.toBe(PROJECT_GLYPH);
    expect(TYPE_GLYPH["project-list"]).toBe(PROJECT_GLYPH);
  });
});
