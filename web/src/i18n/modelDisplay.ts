import type { TFunction } from "i18next";
import { PROVIDER_IDS, type ModelExecutionAvailability } from "@nodetool-ai/protocol";

const CLAUDE_SUBSCRIPTION_ALIASES = {
  fable: "Claude Fable",
  opus: "Claude Opus",
  sonnet: "Claude Sonnet",
  haiku: "Claude Haiku"
} as const;

export function modelDisplayName(
  model: { provider?: string | null; id?: string | null; name?: string | null } | null | undefined,
  t: TFunction
): string {
  const name = model?.name || model?.id || "";
  if (model?.provider === PROVIDER_IDS.CLAUDE_AGENT_SDK &&
      model.id && Object.hasOwn(CLAUDE_SUBSCRIPTION_ALIASES, model.id)) {
    const alias = CLAUDE_SUBSCRIPTION_ALIASES[model.id as keyof typeof CLAUDE_SUBSCRIPTION_ALIASES];
    if (name === `${alias} (subscription)`) {
      return t("wisaDesktop.subscriptionModel", { model: alias });
    }
  }
  return name;
}

const EXECUTION_REASONS = {
  "Execution availability was not reported by this server.": "unknown",
  "Runs on this device.": "device",
  "Download the model files before using it locally.": "downloadLocal",
  "Runs on the NodeTool host.": "host",
  "Download the model files to the NodeTool host before use.": "downloadHost",
  "No local execution adapter is registered for this model.": "noAdapter",
  "The local execution adapter is not installed.": "notInstalled",
  "The local execution adapter could not be verified.": "unverified",
  "Model files are present, but no installed TTS adapter can run them.": "ttsFiles",
  "No installed TTS adapter can run this model.": "ttsMissing",
  "Model files are present, but no execution adapter or provider target was reported.": "filesNoTarget",
  "No available execution target was found.": "noTarget"
} as const;

function translateExecutionReason(execution: ModelExecutionAvailability, providerName: string | undefined, t: TFunction): string | undefined {
  const source = execution.reason;
  const runtime = execution.runtime_name;
  if (source && Object.hasOwn(EXECUTION_REASONS, source)) {
    return t(`wisaDesktop.execution.reasons.${EXECUTION_REASONS[source as keyof typeof EXECUTION_REASONS]}`);
  }
  if (runtime && execution.kind === "local" && source === `Runs through ${runtime} on this device.`) {
    return t("wisaDesktop.execution.reasons.deviceRuntime", { runtime });
  }
  if (runtime && execution.kind === "server" && source === `Runs through ${runtime} on the NodeTool host.`) {
    return t("wisaDesktop.execution.reasons.hostRuntime", { runtime });
  }
  if (runtime && execution.kind === "api" && source === `Input is sent to ${runtime}. Provider billing applies.`) {
    return t("wisaDesktop.execution.reasons.apiRuntime", { runtime });
  }
  if (providerName && execution.kind === "unavailable" && source === `Configure ${providerName} before using this model.`) {
    return t("wisaDesktop.execution.reasons.configure", { runtime: providerName });
  }
  return undefined;
}

/** Translate app copy without inferring routing or masking a server diagnostic. */
export function modelExecutionCopy(
  execution: ModelExecutionAvailability,
  providerName: string | undefined,
  t: TFunction,
  original?: ModelExecutionAvailability | null
): { label: string; reason?: string } {
  const externalReason = original?.reason && !translateExecutionReason(original, providerName, t)
    ? original.reason
    : undefined;
  return {
    label: t(`wisaDesktop.execution.labels.${execution.kind}`),
    reason: externalReason ?? translateExecutionReason(execution, providerName, t) ?? execution.reason ?? undefined
  };
}
