import { app } from "electron";
import { readSettings, updateSetting } from "../settings";
import { desktopRoleLabel, formatDesktopText, getDesktopDisplayLocale, readDesktopLanguageState, setDesktopLocale } from "../desktopLocale";

jest.mock("electron", () => ({
  app: { getPreferredSystemLanguages: jest.fn() },
}));
jest.mock("../settings", () => ({ readSettings: jest.fn(), updateSetting: jest.fn() }));

let saved: Record<string, unknown>;

beforeEach(() => {
  saved = {};
  jest.mocked(readSettings).mockImplementation(() => saved);
  jest.mocked(updateSetting).mockImplementation((key, value) => {
    saved = { ...saved, [key]: value };
    return saved;
  });
  jest.mocked(app.getPreferredSystemLanguages).mockReturnValue(["vi_VN", "en-GB"]);
  readDesktopLanguageState("en");
  jest.clearAllMocks();
});

it("matches the first supported system language without persisting a clean profile", () => {
  expect(readDesktopLanguageState("de", "auto")).toEqual({ preference: null, systemLocale: "vi" });
  expect(updateSetting).not.toHaveBeenCalled();
  expect(getDesktopDisplayLocale()).toBe("vi");
  expect(desktopRoleLabel("Copy")).toEqual({ label: "Sao chép" });
  expect(formatDesktopText("NodeTool: Running on {port}", { port: 7777 })).toBe("NodeTool: Đang chạy ở cổng 7777");
});

it("preserves manual English and Vietnamese across system changes and re-enables auto", () => {
  setDesktopLocale("en");
  expect(saved.interfaceLocale).toBe("en");
  expect(desktopRoleLabel("Copy")).toEqual({});
  expect(readDesktopLanguageState("vi", "vi").preference).toBe("en");
  setDesktopLocale("vi");
  jest.mocked(app.getPreferredSystemLanguages).mockReturnValue(["de-AT"]);
  expect(readDesktopLanguageState("en")).toEqual({ preference: "vi", systemLocale: "de" });
  expect(getDesktopDisplayLocale()).toBe("vi");
  setDesktopLocale("auto");
  expect(saved.interfaceLocale).toBe("auto");
  expect(getDesktopDisplayLocale()).toBe("de");
});

it("falls back to the browser and migrates a cached preference only once", () => {
  jest.mocked(app.getPreferredSystemLanguages).mockReturnValue(["tr-TR"]);
  expect(readDesktopLanguageState("de", "vi")).toEqual({ preference: "vi", systemLocale: "de" });
  expect(updateSetting).toHaveBeenCalledWith("interfaceLocale", "vi");
  expect(readDesktopLanguageState("en", "auto")).toEqual({ preference: "vi", systemLocale: "en" });
  expect(updateSetting).toHaveBeenCalledTimes(1);
});

it("falls back to English without an OS or browser match and normalizes legacy YAML", () => {
  jest.mocked(app.getPreferredSystemLanguages).mockReturnValue(["tr-TR", "ar-EG"]);
  expect(readDesktopLanguageState(null, "auto")).toEqual({ preference: null, systemLocale: null });
  expect(getDesktopDisplayLocale()).toBe("en");
  saved.interfaceLocale = "vi_VN";
  expect(readDesktopLanguageState(null).preference).toBe("vi");
  expect(getDesktopDisplayLocale()).toBe("vi");
});

it("rejects unsupported writes and preserves technical error details", () => {
  expect(() => setDesktopLocale({ locale: "vi" })).toThrow();
  expect(updateSetting).not.toHaveBeenCalled();
  expect(formatDesktopText("Could not switch vault: {error}", { error: "ABC {port}" }))
    .toBe("Không thể chuyển kho dữ liệu: ABC {port}");
  expect(formatDesktopText("Error from provider: EACCES")).toBe("Error from provider: EACCES");
});
