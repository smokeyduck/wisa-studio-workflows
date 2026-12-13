import type { TFunction } from 'i18next';
import type { ParamDef } from './params';

export function parameterLabel(t: TFunction, def: ParamDef, compact = false): string | undefined {
  if (!def.labelKey) {
    return def.label;
  }
  const key = compact ? def.shortLabelKey ?? def.labelKey : def.labelKey;
  return t(key, { number: def.labelNumber, defaultValue: def.label ?? '' });
}
