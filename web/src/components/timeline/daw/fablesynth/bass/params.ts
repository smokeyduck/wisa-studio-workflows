// Canonical BL-1 parameter definitions. Single mono voice, so ids are flat
// (no pad namespace) — every knob, patch and worklet message keys off this
// table (same params-as-truth discipline as WT-1/DR-1).

import {
  PARAM_DEFS, fmtHz, fmtSec, fmtPct, fmtBi,
  LFO_DIVS, LFO_SHAPES, TABLE_NAMES,
  type ParamDef, type ParamValues,
} from '../params';

export { LFO_DIVS, LFO_SHAPES, TABLE_NAMES };

export const BASS_FILTER_TYPES = ['LP 12', 'LP 24', 'BP 12', 'HP 12', 'NOTCH'];
export const SUB_SHAPES = ['SINE', 'SQR'];

// The sequencer's note 0 / keyboard's lowest key. C2 keeps a two-octave
// keyboard centered on classic acid bass territory (C2..B3).
export const ROOT_MIDI = 36;
export const KEY_COUNT = 25; // two octaves + top C

const fmtSt = (v: number) => (v > 0 ? '+' : '') + Math.round(v) + ' ST';
const fmtCt = (v: number) => (v > 0 ? '+' : '') + Math.round(v) + ' CT';

export const BASS_PARAM_DEFS: ParamDef[] = [
  // ---- oscillator ----
  { id: 'osc.table', type: 'enum', options: TABLE_NAMES, def: 0 },
  { id: 'osc.pos', label: 'POS', labelKey: 'i18n-next44-fablesynth-controls.vSlider.position', min: 0, max: 1, def: 0.3, curve: 'lin', fmt: fmtPct },
  { id: 'osc.tune', label: 'TUNE', labelKey: 'timelineCopy.parameters.tune.full', min: -24, max: 24, def: 0, curve: 'int', fmt: fmtSt },
  { id: 'osc.fine', label: 'FINE', labelKey: 'timelineCopy.parameters.fine.full', shortLabelKey: 'timelineCopy.parameters.fine.short', min: -100, max: 100, def: 0, curve: 'int', fmt: fmtCt },
  { id: 'osc.unison', label: 'UNI', labelKey: 'timelineCopy.parameters.uni.full', shortLabelKey: 'timelineCopy.parameters.uni.short', min: 1, max: 7, def: 1, curve: 'int', fmt: (v) => String(Math.round(v)) },
  { id: 'osc.detune', label: 'DET', labelKey: 'timelineCopy.parameters.det.full', shortLabelKey: 'timelineCopy.parameters.det.short', min: 0, max: 1, def: 0.2, curve: 'lin', fmt: fmtPct },
  { id: 'osc.spread', label: 'SPRD', labelKey: 'timelineCopy.parameters.sprd.full', shortLabelKey: 'timelineCopy.parameters.sprd.short', min: 0, max: 1, def: 0, curve: 'lin', fmt: fmtPct },
  { id: 'osc.level', label: 'LVL', labelKey: 'timelineCopy.parameters.lvl.full', shortLabelKey: 'timelineCopy.parameters.lvl.short', min: 0, max: 1, def: 0.8, curve: 'lin', fmt: fmtPct },
  // ---- sub oscillator ----
  { id: 'sub.shape', type: 'enum', options: SUB_SHAPES, def: 0 },
  { id: 'sub.oct', label: 'OCT', labelKey: 'i18n-cont-music-09.harmony.octaveShort', shortLabelKey: 'timelineCopy.parameters.oct.short', min: -2, max: -1, def: -1, curve: 'int', fmt: (v) => String(Math.round(v)) },
  { id: 'sub.level', label: 'LVL', labelKey: 'timelineCopy.parameters.lvl.full', shortLabelKey: 'timelineCopy.parameters.lvl.short', min: 0, max: 1, def: 0.55, curve: 'lin', fmt: fmtPct },
  // ---- filter ----
  { id: 'flt.type', type: 'enum', options: BASS_FILTER_TYPES, def: 1 },
  { id: 'flt.cut', label: 'CUT', labelKey: 'timelineCopy.parameters.cut.full', shortLabelKey: 'timelineCopy.parameters.cut.short', min: 20, max: 20000, def: 340, curve: 'log', fmt: fmtHz },
  { id: 'flt.res', label: 'RES', labelKey: 'timelineCopy.parameters.res.full', shortLabelKey: 'timelineCopy.parameters.res.short', min: 0, max: 1, def: 0.62, curve: 'lin', fmt: fmtPct },
  { id: 'flt.drive', label: 'DRIVE', labelKey: 'timelineCopy.parameters.drive.full', shortLabelKey: 'timelineCopy.parameters.drive.short', min: 0, max: 1, def: 0.45, curve: 'lin', fmt: fmtPct },
  { id: 'flt.env', label: 'ENV', labelKey: 'i18n-cont-music-09.fableSynth.sections.envelope', shortLabelKey: 'timelineCopy.parameters.env.short', min: -1, max: 1, def: 0.7, curve: 'lin', fmt: fmtBi },
  { id: 'flt.track', label: 'TRACK', labelKey: 'timelineCopy.parameters.track.full', min: 0, max: 1, def: 0.3, curve: 'lin', fmt: fmtPct },
  // ---- envelopes: filter AD, amp ADSR ----
  { id: 'fenv.att', label: 'F·ATT', labelKey: 'timelineCopy.parameters.f_att.full', min: 0.0005, max: 0.5, def: 0.001, curve: 'log', fmt: fmtSec },
  { id: 'fenv.dec', label: 'F·DEC', labelKey: 'timelineCopy.parameters.f_dec.full', shortLabelKey: 'timelineCopy.parameters.f_dec.short', min: 0.005, max: 4, def: 0.18, curve: 'log', fmt: fmtSec },
  { id: 'aenv.att', label: 'ATT', labelKey: 'timelineCopy.parameters.att.full', shortLabelKey: 'timelineCopy.parameters.att.short', min: 0.0005, max: 0.5, def: 0.001, curve: 'log', fmt: fmtSec },
  { id: 'aenv.dec', label: 'DEC', labelKey: 'timelineCopy.parameters.dec.full', shortLabelKey: 'timelineCopy.parameters.dec.short', min: 0.005, max: 4, def: 0.3, curve: 'log', fmt: fmtSec },
  { id: 'aenv.sus', label: 'SUS', labelKey: 'timelineCopy.parameters.sus.full', shortLabelKey: 'timelineCopy.parameters.sus.short', min: 0, max: 1, def: 0.5, curve: 'lin', fmt: fmtPct },
  { id: 'aenv.rel', label: 'REL', labelKey: 'timelineCopy.parameters.rel.full', shortLabelKey: 'timelineCopy.parameters.rel.short', min: 0.005, max: 2, def: 0.08, curve: 'log', fmt: fmtSec },
  // ---- accent + slide (one knob each: accent = level + env + decay) ----
  { id: 'acc.amt', label: 'ACC AMT', labelKey: 'timelineCopy.parameters.acc_amt.full', shortLabelKey: 'timelineCopy.parameters.acc_amt.short', min: 0, max: 1, def: 0.7, curve: 'lin', fmt: fmtPct },
  { id: 'slide.time', label: 'SLD TIME', labelKey: 'timelineCopy.parameters.sld_time.full', shortLabelKey: 'timelineCopy.parameters.sld_time.short', min: 0.01, max: 0.5, def: 0.06, curve: 'log', fmt: fmtSec },
  // ---- LFO → cutoff, bar-locked ----
  { id: 'lfo.rate', type: 'enum', options: LFO_DIVS, def: 6 }, // 1/8.
  { id: 'lfo.shape', type: 'enum', options: LFO_SHAPES, def: 0 },
  { id: 'lfo.depth', label: 'DEPTH', labelKey: 'timelineCopy.parameters.depth.full', shortLabelKey: 'timelineCopy.parameters.depth.short', min: 0, max: 1, def: 0.15, curve: 'lin', fmt: fmtPct },
  // ---- FX (post-accent insert chain) ----
  { id: 'fx.drive.on', type: 'bool', def: 1 },
  { id: 'fx.drive.amt', label: 'AMT', labelKey: 'timelineCopy.parameters.amt.full', shortLabelKey: 'timelineCopy.parameters.amt.short', min: 0, max: 1, def: 0.35, curve: 'lin', fmt: fmtPct },
  { id: 'fx.drive.mix', label: 'MIX', labelKey: 'timelineCopy.parameters.mix.full', shortLabelKey: 'timelineCopy.parameters.mix.short', min: 0, max: 1, def: 0.2, curve: 'lin', fmt: fmtPct },
  { id: 'fx.chorus.on', type: 'bool', def: 0 },
  { id: 'fx.chorus.rate', label: 'RATE', labelKey: 'timelineCopy.parameters.rate.full', min: 0.05, max: 8, def: 0.6, curve: 'log', fmt: (v) => v.toFixed(2) + ' Hz' },
  { id: 'fx.chorus.depth', label: 'DEPTH', labelKey: 'timelineCopy.parameters.depth.full', shortLabelKey: 'timelineCopy.parameters.depth.short', min: 0, max: 1, def: 0.3, curve: 'lin', fmt: fmtPct },
  { id: 'fx.chorus.mix', label: 'MIX', labelKey: 'timelineCopy.parameters.mix.full', shortLabelKey: 'timelineCopy.parameters.mix.short', min: 0, max: 1, def: 0.12, curve: 'lin', fmt: fmtPct },
  { id: 'fx.delay.on', type: 'bool', def: 0 },
  { id: 'fx.delay.time', label: 'TIME', labelKey: 'timelineCopy.parameters.time.full', shortLabelKey: 'timelineCopy.parameters.time.short', min: 0.02, max: 1.5, def: 0.375, curve: 'log', fmt: fmtSec },
  { id: 'fx.delay.fb', label: 'FDBK', labelKey: 'timelineCopy.parameters.fdbk.full', min: 0, max: 0.92, def: 0.42, curve: 'lin', fmt: fmtPct },
  { id: 'fx.delay.mix', label: 'MIX', labelKey: 'timelineCopy.parameters.mix.full', shortLabelKey: 'timelineCopy.parameters.mix.short', min: 0, max: 1, def: 0.18, curve: 'lin', fmt: fmtPct },
  { id: 'fx.reverb.on', type: 'bool', def: 1 },
  { id: 'fx.reverb.size', label: 'SIZE', labelKey: 'timelineCopy.parameters.size.full', shortLabelKey: 'timelineCopy.parameters.size.short', min: 0, max: 1, def: 0.3, curve: 'lin', fmt: fmtPct },
  { id: 'fx.reverb.mix', label: 'MIX', labelKey: 'timelineCopy.parameters.mix.full', shortLabelKey: 'timelineCopy.parameters.mix.short', min: 0, max: 1, def: 0.1, curve: 'lin', fmt: fmtPct },
  // ---- transport + master ----
  { id: 'seq.bpm', label: 'BPM', min: 60, max: 200, def: 138, curve: 'int', fmt: (v) => String(Math.round(v)) },
  { id: 'master.swing', label: 'SWING', labelKey: 'timelineCopy.parameters.swing.full', shortLabelKey: 'timelineCopy.parameters.swing.short', min: 0, max: 1, def: 0.3, curve: 'lin', fmt: fmtPct },
  // Final visible gain stage: after FX, before the limiter.
  { id: 'master.volume', label: 'OUTPUT', labelKey: 'i18n-cont-music-09.fableSynth.sections.output', shortLabelKey: 'timelineCopy.parameters.output.short', min: 0, max: 1, def: 0.78, curve: 'lin', fmt: fmtPct },
  // Append web-only dynamics to preserve existing parameter positions.
  { id: 'fx.comp.on', type: 'bool', def: 0 },
  { id: 'fx.comp.thr', label: 'THRESH', labelKey: 'timelineCopy.parameters.thresh.full', min: -40, max: 0, def: -16, curve: 'lin', fmt: (v) => Math.round(v) + ' dB' },
  { id: 'fx.ott.on', type: 'bool', def: 0 },
  { id: 'fx.ott.depth', label: 'DEPTH', labelKey: 'timelineCopy.parameters.depth.full', shortLabelKey: 'timelineCopy.parameters.depth.short', min: 0, max: 1, def: 0.35, curve: 'lin', fmt: fmtPct },
  { id: 'fx.ott.time', label: 'TIME', labelKey: 'timelineCopy.parameters.time.full', shortLabelKey: 'timelineCopy.parameters.time.short', min: 0.01, max: 10, def: 1, curve: 'log', fmt: fmtPct },
  { id: 'fx.ott.up', label: 'UPWARD', labelKey: 'timelineCopy.parameters.upward.full', min: 0, max: 2, def: 1, curve: 'lin', fmt: fmtPct },
  { id: 'fx.ott.down', label: 'DOWNWARD', labelKey: 'timelineCopy.parameters.downward.full', min: 0, max: 2, def: 1, curve: 'lin', fmt: fmtPct },
  ...PARAM_DEFS.filter((d) => d.id.startsWith('fx.eq.')),
  ...PARAM_DEFS.filter((d) => ['fx.comp.att', 'fx.comp.rel', 'fx.comp.ratio', 'fx.drive.tone', 'fx.drive.type'].includes(d.id)),
  ...PARAM_DEFS.filter((d) => d.id === 'fx.comp.sc' || d.id === 'fx.comp.schp'),
  // Timeline only: the note velocity (1..127) at which a note counts as accented.
  { id: 'acc.vel', label: 'ACC VEL', labelKey: 'timelineCopy.parameters.acc_vel.full', shortLabelKey: 'timelineCopy.parameters.acc_vel.short', min: 1, max: 127, def: 100, curve: 'int', fmt: (v) => String(Math.round(v)) },
];

export const BASS_PARAMS: Record<string, ParamDef> = Object.fromEntries(BASS_PARAM_DEFS.map((d) => [d.id, d]));

export function defaultBassParams(): ParamValues {
  const o: ParamValues = {};
  for (const d of BASS_PARAM_DEFS) o[d.id] = d.def;
  return o;
}
