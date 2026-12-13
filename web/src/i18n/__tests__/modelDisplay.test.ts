import { createAppI18n } from "../i18n";
import { modelDisplayName, modelExecutionCopy } from "../modelDisplay";
import { executionForDisplay } from "../../utils/modelNormalization";
import type { ModelExecutionAvailability } from "@nodetool-ai/protocol";

const vi = createAppI18n("vi");
const en = createAppI18n("en");

it.each([["fable", "Fable"], ["opus", "Opus"], ["sonnet", "Sonnet"], ["haiku", "Haiku"]])(
  "translates only the reviewed subscription alias %s",
  (id, name) => {
    const model = Object.freeze({ provider: "claude_agent_sdk", id, name: `Claude ${name} (subscription)` });
    expect(modelDisplayName(model, vi.t)).toBe(`Claude ${name} (gói đăng ký)`);
    expect(modelDisplayName(model, en.t)).toBe(model.name);
    expect(modelDisplayName({ ...model, provider: "custom" }, vi.t)).toBe(model.name);
    expect(modelDisplayName({ ...model, id: "custom" }, vi.t)).toBe(model.name);
    expect(modelDisplayName({ ...model, name: "Custom name (subscription)" }, vi.t)).toBe("Custom name (subscription)");
  }
);

it("uses the resolved execution kind and preserves runtime names and custom reasons", () => {
  const original: ModelExecutionAvailability = {
    kind: "server", state: "ready", label: "Server", execution_site: "nodetool_host",
    runtime_name: "Local runtime 2", reason: "Runs through Local runtime 2 on the NodeTool host."
  };
  const local = executionForDisplay({ execution: original }, true);
  expect(modelExecutionCopy(local, undefined, vi.t, original)).toEqual({
    label: "Trên thiết bị", reason: "Chạy qua Local runtime 2 trên thiết bị này."
  });
  expect(modelExecutionCopy(local, undefined, en.t, original)).toEqual({ label: "Local", reason: local.reason });
  expect(modelExecutionCopy(original, undefined, vi.t).label).toBe("Máy chủ");
  expect(modelExecutionCopy({ ...original, kind: "api" }, undefined, vi.t).label).toBe("API");
  const diagnostic = { ...original, reason: "Cannot read runtime.bin: ERR_DLOPEN_FAILED" };
  expect(modelExecutionCopy(local, undefined, vi.t, diagnostic).reason).toBe(diagnostic.reason);
  expect(modelExecutionCopy(executionForDisplay({}, true), undefined, vi.t)).toEqual({
    label: "Không khả dụng", reason: "Máy chủ này không báo mô hình có thể chạy hay không."
  });
  expect(original.label).toBe("Server");
});
