import { mkdirSync } from "node:fs";
import { app } from "electron";

jest.mock("node:fs", () => ({ mkdirSync: jest.fn() }));

jest.mock("electron", () => ({
  app: {
    getPath: jest.fn(() => "existing-electron-profile"),
    setPath: jest.fn(),
    setName: jest.fn()
  }
}));

it("sets the display name after pinning the current profile path", async () => {
  await import("../appBrand");

  expect(app.getPath).toHaveBeenCalledWith("userData");
  expect(mkdirSync).toHaveBeenCalledWith("existing-electron-profile", { recursive: true });
  expect(app.setPath).toHaveBeenCalledWith("userData", "existing-electron-profile");
  expect(app.setName).toHaveBeenCalledWith("Wisa");
  const [profilePinned] = jest.mocked(app.setPath).mock.invocationCallOrder;
  const [nameSet] = jest.mocked(app.setName).mock.invocationCallOrder;
  expect(profilePinned).toBeLessThan(nameSet);
});
