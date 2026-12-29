import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  COLOR_GRADING_ADJUST_KEYS,
  COLOR_GRADING_ADVANCED_LIMITS,
  COLOR_GRADING_COLOR_SPACE,
  COLOR_GRADING_CONTRACT_VERSION,
  COLOR_GRADING_CURVE_KEYS,
  COLOR_GRADING_DETAIL_KEYS,
  COLOR_GRADING_EFFECT_KEYS,
  COLOR_GRADING_EXAMPLE,
  COLOR_GRADING_HUE_CURVE_KEYS,
  COLOR_GRADING_LUT_KEYS,
  COLOR_GRADING_MAX_CURVE_POINTS,
  COLOR_GRADING_MAX_SECONDARIES,
  COLOR_GRADING_SOURCE_TAGS,
  COLOR_GRADING_TOP_LEVEL_KEYS,
  COLOR_GRADING_WHEEL_KEYS,
  MAX_PLAYBACK_RATE,
  MIN_PLAYBACK_RATE,
  clampPlaybackRate,
  findSceneTemplate,
  parseNumeric,
  readAuthoredDurationSeconds,
  readMediaOffsetSeconds,
  readPlaybackRate,
  resolveMediaDuration,
  resolveNaturalDurationSeconds,
  templateContent
} from "./chunk-RADFYYSJ.js";
import {
  decodeAuthoredAttribute,
  scanHtmlOpeningTags
} from "./chunk-LEC4V7YB.js";
import {
  parseHTML2 as parseHTML
} from "./chunk-R5GEQYQY.js";

// ../core/dist/compiler/timingResolver.js
function resolveTimings(input) {
  const { elements, wordTimings, anchors } = input;
  const anchorMap = /* @__PURE__ */ new Map();
  for (const anchor of anchors) {
    anchorMap.set(anchor.hfId, anchor);
  }
  const wordMap = /* @__PURE__ */ new Map();
  for (const wt of wordTimings) {
    wordMap.set(wt.index, wt);
  }
  const result = {};
  for (const el of elements) {
    const anchor = anchorMap.get(el.hfId);
    if (anchor === void 0) {
      result[el.hfId] = {
        enterAt: el.start,
        exitAt: el.start + el.duration,
        holdDuration: 0
      };
      continue;
    }
    const word = wordMap.get(anchor.wordIndex);
    const wordStart = word !== void 0 ? word.start : 0;
    const enterOffset = anchor.enterOffset ?? 0;
    const enterAt = wordStart + enterOffset;
    const holdDuration = Math.max(0, anchor.slotEnd - (enterAt + anchor.enterDuration + anchor.exitDuration));
    const exitAt = enterAt + anchor.enterDuration + holdDuration + anchor.exitDuration;
    result[el.hfId] = { enterAt, exitAt, holdDuration };
  }
  return result;
}

// ../core/dist/audioFx.js
var HF_AUDIO_FX_ATTR = "data-fx-chain";
var HF_AUDIO_FX_DATA_KEY = HF_AUDIO_FX_ATTR.slice("data-".length);
var HF_AUDIO_FX_CHAIN_VERSION = 1;
var freq = (key = "frequency", label = "Frequency", def = 1e3, min = 20, max = 2e4) => ({
  kind: "number",
  key,
  label,
  unit: "Hz",
  min,
  max,
  step: 1,
  default: def,
  scale: "log",
  automatable: true
});
var qParam = (def = 0.707, hint = "Bandwidth: higher is narrower.") => ({
  kind: "number",
  key: "q",
  label: "Q",
  unit: "",
  min: 0.1,
  max: 20,
  step: 0.01,
  default: def,
  scale: "log",
  automatable: true,
  hint
});
var gainDb = (min = -40, max = 40, def = 0) => ({
  kind: "number",
  key: "gain",
  label: "Gain",
  unit: "dB",
  min,
  max,
  step: 0.1,
  default: def,
  automatable: true
});
var poles = {
  kind: "enum",
  key: "poles",
  label: "Slope",
  options: [
    { value: "1", label: "6 dB/oct" },
    { value: "2", label: "12 dB/oct" }
  ],
  default: "2",
  hint: "Two poles is the usual biquad; one pole is gentler."
};
var HF_AUDIO_FX = [
  {
    id: "gain",
    label: "Gain",
    group: "dynamics",
    description: "Raise or lower the whole signal. Automate it to duck under something else.",
    // Cuts go deep, boosts stay modest: this is a level stage for making room,
    // and a chain that can add 40 dB clips long before it is useful.
    params: [gainDb(-60, 12, 0)],
    web: "gain-node"
  },
  {
    id: "peaking",
    label: "Peaking EQ",
    group: "filter",
    description: "Boost or cut a band, leaving everything either side alone.",
    params: [freq("frequency", "Frequency", 1e3), gainDb(-40, 40, 0), qParam(1)],
    web: "biquad-peaking"
  },
  {
    id: "lowshelf",
    label: "Low Shelf",
    group: "filter",
    description: "Lift or drop everything below the corner frequency.",
    // No Q: the Web Audio spec leaves it unused for shelving filters, so the
    // control moved nothing — and being automatable, a lane drawn on it would
    // have been silently inert.
    params: [freq("frequency", "Frequency", 200, 20, 2e3), gainDb(-40, 40, 0)],
    web: "biquad-lowshelf"
  },
  {
    id: "highshelf",
    label: "High Shelf",
    group: "filter",
    description: "Lift or drop everything above the corner frequency.",
    params: [freq("frequency", "Frequency", 4e3, 500, 2e4), gainDb(-40, 40, 0)],
    web: "biquad-highshelf"
  },
  {
    id: "highpass",
    label: "High-pass",
    group: "filter",
    description: "Remove low frequencies: the usual fix for rumble on a voice.",
    params: [freq("frequency", "Cutoff", 300, 20, 2e4), qParam(0.707), poles],
    web: "biquad-highpass"
  },
  {
    id: "lowpass",
    label: "Low-pass",
    group: "filter",
    description: "Remove high frequencies, which darkens or muffles a track.",
    params: [freq("frequency", "Cutoff", 8e3, 100, 2e4), qParam(0.707), poles],
    web: "biquad-lowpass"
  },
  {
    id: "compressor",
    label: "Compressor",
    group: "dynamics",
    description: "Pull loud parts down so the quiet ones can come up.",
    params: [
      {
        kind: "number",
        key: "threshold",
        label: "Threshold",
        unit: "dB",
        min: -60,
        max: 0,
        step: 0.5,
        default: -24,
        hint: "Level above which the compressor starts working."
      },
      {
        kind: "number",
        key: "ratio",
        label: "Ratio",
        unit: ":1",
        min: 1,
        max: 20,
        step: 0.1,
        default: 4
      },
      {
        kind: "number",
        key: "attack",
        label: "Attack",
        unit: "ms",
        min: 0.01,
        max: 2e3,
        step: 0.1,
        default: 20,
        scale: "log"
      },
      {
        kind: "number",
        key: "release",
        label: "Release",
        unit: "ms",
        min: 0.01,
        max: 9e3,
        step: 1,
        default: 250,
        scale: "log"
      },
      {
        kind: "number",
        key: "knee",
        label: "Knee",
        unit: "",
        min: 1,
        max: 8,
        step: 0.01,
        default: 2.83,
        hint: "1 is a hard corner; higher eases into it."
      },
      {
        kind: "number",
        key: "makeup",
        label: "Makeup",
        unit: "dB",
        min: 0,
        max: 36,
        step: 0.1,
        default: 0
      },
      {
        kind: "number",
        key: "mix",
        label: "Mix",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 1,
        hint: "Below 1 blends the dry signal back in."
      }
    ],
    web: "worklet-compressor"
  },
  {
    id: "limiter",
    label: "Limiter",
    group: "dynamics",
    description: "Peak limiter that follows the signal's level. It has no lookahead, so a fast peak or an inter-sample peak can pass the ceiling; use the true-peak limiter for a delivery limit.",
    params: [
      {
        kind: "number",
        key: "limit",
        label: "Ceiling",
        unit: "dB",
        min: -24,
        max: 0,
        step: 0.1,
        default: -1
      },
      {
        kind: "number",
        key: "attack",
        label: "Attack",
        unit: "ms",
        min: 0.1,
        max: 80,
        step: 0.1,
        default: 5
      },
      {
        kind: "number",
        key: "release",
        label: "Release",
        unit: "ms",
        min: 1,
        max: 8e3,
        step: 1,
        default: 50,
        scale: "log"
      },
      {
        kind: "number",
        key: "level_out",
        label: "Output",
        unit: "dB",
        min: -24,
        max: 24,
        step: 0.1,
        default: 0
      }
    ],
    web: "worklet-limiter"
  },
  {
    id: "truepeak",
    label: "True-peak limiter",
    group: "dynamics",
    description: "Lookahead limiter that holds a 4x estimate of the inter-sample peak at a dBTP ceiling; full-band noise can land up to about 1.7 dB above it. Adds lookahead plus about 0.3 ms of latency.",
    params: [
      {
        kind: "number",
        key: "ceiling",
        label: "Ceiling",
        unit: "dBTP",
        min: -24,
        max: 0,
        step: 0.1,
        default: -1,
        hint: "Target true peak, measured on a 4x oversampled signal. Dense full-band sound can end up to about 1.7 dB above it."
      },
      {
        kind: "number",
        key: "lookahead",
        label: "Lookahead",
        unit: "ms",
        min: 0.5,
        max: 10,
        step: 0.1,
        default: 3,
        hint: "How far ahead the gain starts falling. Longer is smoother and adds the same latency."
      },
      {
        kind: "number",
        key: "release",
        label: "Release",
        unit: "ms",
        min: 10,
        max: 2e3,
        step: 1,
        default: 80,
        scale: "log"
      }
    ],
    web: "worklet-truepeak"
  },
  {
    id: "gate",
    label: "Noise Gate",
    group: "dynamics",
    description: "Silence the track when it drops below the threshold.",
    params: [
      {
        kind: "number",
        key: "threshold",
        label: "Threshold",
        unit: "dB",
        min: -80,
        max: 0,
        step: 0.5,
        default: -35
      },
      {
        kind: "number",
        key: "range",
        label: "Range",
        unit: "dB",
        min: -80,
        max: 0,
        step: 0.5,
        default: -24,
        hint: "How far down the gate pulls when closed."
      },
      {
        kind: "number",
        key: "ratio",
        label: "Ratio",
        unit: ":1",
        min: 1,
        max: 20,
        step: 0.1,
        default: 10
      },
      {
        kind: "number",
        key: "attack",
        label: "Attack",
        unit: "ms",
        min: 0.01,
        max: 9e3,
        step: 0.1,
        default: 1,
        scale: "log"
      },
      {
        kind: "number",
        key: "release",
        label: "Release",
        unit: "ms",
        min: 0.01,
        max: 9e3,
        step: 1,
        default: 100,
        scale: "log"
      },
      {
        kind: "number",
        key: "knee",
        label: "Knee",
        unit: "",
        min: 1,
        max: 8,
        step: 0.01,
        default: 2.83
      }
    ],
    web: "worklet-gate"
  },
  {
    id: "saturate",
    label: "Saturation",
    group: "nonlinear",
    description: "Soft-clip the waveform for warmth or outright distortion.",
    params: [
      {
        kind: "enum",
        key: "type",
        label: "Curve",
        options: [
          { value: "tanh", label: "Tanh" },
          { value: "atan", label: "Arctan" },
          { value: "cubic", label: "Cubic" },
          { value: "exp", label: "Exponential" },
          { value: "alg", label: "Algebraic" },
          { value: "quintic", label: "Quintic" },
          { value: "sin", label: "Sine" },
          { value: "erf", label: "Error function" },
          { value: "hard", label: "Hard clip" }
        ],
        default: "tanh"
      },
      {
        kind: "number",
        key: "threshold",
        label: "Threshold",
        unit: "dB",
        min: -40,
        max: 0,
        step: 0.1,
        default: -6
      },
      {
        kind: "number",
        key: "output",
        automatable: true,
        label: "Output",
        unit: "dB",
        min: -24,
        max: 24,
        step: 0.1,
        default: 0
      },
      {
        kind: "number",
        key: "oversample",
        label: "Oversample",
        unit: "x",
        min: 1,
        max: 8,
        step: 1,
        default: 4,
        hint: "Higher costs more but keeps aliasing down."
      }
    ],
    web: "waveshaper"
  },
  {
    id: "bitcrush",
    label: "Bitcrush",
    group: "nonlinear",
    description: "Drop bit depth and sample rate for a lo-fi, digital sound.",
    params: [
      {
        kind: "number",
        key: "bits",
        label: "Bit depth",
        unit: "bit",
        min: 1,
        max: 32,
        step: 0.1,
        default: 8
      },
      {
        kind: "number",
        key: "samples",
        label: "Sample hold",
        unit: "x",
        min: 1,
        max: 250,
        step: 1,
        default: 1,
        hint: "Repeats each sample N times, a crude downsample."
      },
      {
        kind: "number",
        key: "mix",
        label: "Mix",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 1
      }
    ],
    web: "worklet-bitcrush"
  },
  {
    id: "pitchshift",
    label: "Pitch shift",
    group: "time",
    // The granular algorithm reads from a 100 ms grain, so its output runs a
    // constant ~50 ms behind its input and nothing in the graph subtracts that
    // — there is no latency/pre-roll concept here yet. It is inaudible on its
    // own and audible against picture or against an unshifted track, so it is
    // stated rather than hidden. `semitones: 0` bypasses the node entirely.
    description: "Shifts pitch up or down without changing playback speed. Adds ~50 ms of latency.",
    params: [
      {
        kind: "number",
        key: "semitones",
        label: "Semitones",
        unit: "st",
        min: -12,
        max: 12,
        step: 1,
        default: 0
      },
      {
        kind: "number",
        key: "mix",
        label: "Mix",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 1
      }
    ],
    web: "worklet-pitchshift"
  },
  {
    id: "delay",
    label: "Delay",
    group: "time",
    description: "Repeating echoes behind the dry signal.",
    params: [
      {
        kind: "number",
        key: "time",
        automatable: true,
        label: "Time",
        unit: "ms",
        min: 1,
        max: 5e3,
        step: 1,
        default: 250,
        scale: "log"
      },
      // aecho rejects a decay of exactly 0 ("out of allowed range: (0, 1]"),
      // so the floor is a hair above silence rather than at it.
      {
        kind: "number",
        key: "feedback",
        automatable: true,
        label: "Feedback",
        unit: "",
        min: 0.01,
        max: 0.95,
        step: 0.01,
        default: 0.35
      },
      {
        kind: "number",
        key: "mix",
        automatable: true,
        label: "Mix",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.4
      }
    ],
    web: "delay-feedback"
  },
  {
    id: "chorus",
    label: "Chorus",
    group: "time",
    description: "Detuned copies of the signal for width and thickness.",
    params: [
      {
        kind: "number",
        key: "delay",
        automatable: true,
        label: "Delay",
        unit: "ms",
        min: 1,
        max: 100,
        step: 0.1,
        default: 7
      },
      {
        kind: "number",
        key: "depth",
        automatable: true,
        label: "Depth",
        unit: "ms",
        min: 0,
        max: 10,
        step: 0.01,
        default: 2
      },
      {
        kind: "number",
        key: "speed",
        automatable: true,
        label: "Rate",
        unit: "Hz",
        min: 0.01,
        max: 10,
        step: 0.01,
        default: 1
      },
      {
        kind: "number",
        key: "mix",
        automatable: true,
        label: "Mix",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.5
      }
    ],
    web: "chorus-lfo"
  },
  {
    id: "phaser",
    label: "Phaser",
    group: "time",
    description: "Sweeping notches moving through the spectrum.",
    params: [
      {
        kind: "number",
        key: "in_gain",
        automatable: true,
        label: "Input",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.4
      },
      {
        kind: "number",
        key: "out_gain",
        automatable: true,
        label: "Output",
        unit: "",
        min: 0,
        max: 2,
        step: 0.01,
        default: 0.74
      },
      // aphaser advertises a delay range starting at 0 but rejects it at
      // runtime with "delay is too small"; 0.1 ms is the real floor.
      {
        kind: "number",
        key: "delay",
        label: "Delay",
        unit: "ms",
        min: 0.1,
        max: 5,
        step: 0.1,
        default: 3
      },
      {
        kind: "number",
        key: "decay",
        label: "Decay",
        unit: "",
        min: 0,
        max: 0.99,
        step: 0.01,
        default: 0.4
      },
      {
        kind: "number",
        key: "speed",
        automatable: true,
        label: "Rate",
        unit: "Hz",
        min: 0.1,
        max: 2,
        step: 0.01,
        default: 0.5
      },
      {
        kind: "enum",
        key: "type",
        label: "Waveform",
        options: [
          { value: "0", label: "Triangular" },
          { value: "1", label: "Sinusoidal" }
        ],
        default: "0"
      }
    ],
    web: "allpass-phaser"
  },
  {
    id: "reverb",
    label: "Reverb",
    group: "time",
    description: "Room tail. Both ends convolve the same generated impulse, so preview matches render.",
    params: [
      {
        kind: "number",
        key: "size",
        label: "Room size",
        unit: "",
        min: 0.05,
        max: 1,
        step: 0.01,
        default: 0.7
      },
      {
        kind: "number",
        key: "damping",
        label: "Damping",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.5,
        hint: "Higher rolls the top off the tail faster."
      },
      {
        kind: "number",
        key: "wet",
        automatable: true,
        label: "Wet",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.35
      },
      {
        kind: "number",
        key: "dry",
        automatable: true,
        label: "Dry",
        unit: "",
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.7
      }
    ],
    web: "convolver"
  }
];
var BY_ID = new Map(HF_AUDIO_FX.map((d) => [d.id, d]));
function getAudioFxDef(id) {
  return BY_ID.get(id);
}
var HF_AUDIO_FX_IDS = HF_AUDIO_FX.map((d) => d.id);
function normalizeAudioFxParams(id, values) {
  const def = BY_ID.get(id);
  if (!def)
    return {};
  const out = {};
  for (const p of def.params) {
    const raw = values?.[p.key];
    if (p.kind === "enum") {
      const ok = p.options.some((o) => o.value === raw);
      out[p.key] = ok ? raw : p.default;
      continue;
    }
    const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : Number.NaN;
    out[p.key] = Number.isFinite(n) ? Math.min(p.max, Math.max(p.min, n)) : p.default;
  }
  return out;
}
var AudioFxChainError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AudioFxChainError";
  }
};
function parseAudioFxChain(json) {
  let raw;
  try {
    raw = JSON.parse(json);
  } catch (err) {
    throw new AudioFxChainError(`Chain file is not valid JSON: ${err.message}`);
  }
  if (typeof raw !== "object" || raw === null) {
    throw new AudioFxChainError("Chain file must be a JSON object.");
  }
  const obj = raw;
  if (obj.version !== HF_AUDIO_FX_CHAIN_VERSION) {
    throw new AudioFxChainError(`Unsupported chain version: ${String(obj.version)}`);
  }
  if (!Array.isArray(obj.nodes)) {
    throw new AudioFxChainError("Chain file is missing a `nodes` array.");
  }
  const nodes = obj.nodes.map(parseAudioFxNode);
  return { version: HF_AUDIO_FX_CHAIN_VERSION, nodes };
}
function enabledAudioFxNodes(chain) {
  return chain.nodes.filter((n) => n.enabled !== false);
}
function parseAudioFxNode(n, i) {
  if (typeof n !== "object" || n === null) {
    throw new AudioFxChainError(`Node ${i} is not an object.`);
  }
  const node = n;
  if (typeof node.type !== "string" || !BY_ID.has(node.type)) {
    throw new AudioFxChainError(`Node ${i} has unknown effect type: ${String(node.type)}`);
  }
  return withoutUndefined({
    type: node.type,
    id: nonEmptyString(node.id),
    fromCarve: onlyTrue(node.fromCarve),
    // fromPreset and label both survive the round trip or a preset stops being
    // able to find its own nodes after a reload: re-applying would stack a
    // second copy and the rack would lose the grouping it braces them with.
    fromPreset: nonEmptyString(node.fromPreset),
    label: nonEmptyString(node.label),
    fromEq: nonEmptyString(node.fromEq),
    fromLeveller: onlyTrue(node.fromLeveller),
    presetAmount: clampedPresetAmount(node.presetAmount),
    enabled: node.enabled !== false,
    params: normalizeAudioFxParams(node.type, node.params ?? void 0)
  });
}
function nonEmptyString(value) {
  return typeof value === "string" && value ? value : void 0;
}
function onlyTrue(value) {
  return value === true ? true : void 0;
}
function clampedPresetAmount(value) {
  if (typeof value !== "number" || !Number.isFinite(value))
    return void 0;
  return Math.min(1, Math.max(0, value));
}
function withoutUndefined(obj) {
  for (const key of Object.keys(obj)) {
    if (obj[key] === void 0)
      delete obj[key];
  }
  return obj;
}

// ../core/dist/audioGain.js
var MAX_AUDIO_GAIN_DB = 12;
function audioDbToGain(db) {
  return 10 ** (db / 20);
}
var MAX_AUDIO_GAIN = audioDbToGain(MAX_AUDIO_GAIN_DB);
function clampAudioGain(value) {
  if (!Number.isFinite(value))
    return 1;
  return Math.max(0, Math.min(MAX_AUDIO_GAIN, value));
}
function gainTimesLane(gain, lane) {
  return clampAudioGain(gain * lane);
}
function clipGain(volume, tweened) {
  return tweened ? 1 : clampAudioGain(volume);
}
function formatAudioGain(gain) {
  return clampAudioGain(gain).toFixed(6).replace(/\.?0+$/, "");
}

// ../core/dist/audioAutomation.js
var HF_AUDIO_AUTOMATION_ATTR = "data-automation";
var HF_AUDIO_AUTOMATION_DATA_KEY = HF_AUDIO_AUTOMATION_ATTR.slice("data-".length);
var HF_AUDIO_AUTOMATION_VERSION = 1;
var MAX_AUTOMATION_POINTS = 512;
var AudioAutomationError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AudioAutomationError";
  }
};
var VOLUME_TARGET = "volume";
var RATE_TARGET = "rate";
function parseAutomationTarget(target) {
  if (target === VOLUME_TARGET)
    return { kind: "volume" };
  if (target === RATE_TARGET)
    return { kind: "rate" };
  const parts = target.split(".");
  if (parts.length === 3 && parts[0] === "fx" && parts[1] === PRESET_TARGET_KEY) {
    const presetId = parts[2];
    return presetId ? { kind: "preset", presetId } : null;
  }
  if (parts.length !== 3 || parts[0] !== "fx")
    return null;
  const [, nodeId, param] = parts;
  if (!nodeId || !param)
    return null;
  return { kind: "fx", nodeId, param };
}
function fxAutomationTarget(nodeId, param) {
  return `fx.${nodeId}.${param}`;
}
var PRESET_TARGET_KEY = "preset";
var PRESET_RANGE = {
  min: 0,
  max: 1,
  step: 0.01,
  unit: "",
  label: "Amount",
  scale: "linear",
  default: 1
};
var VOLUME_RANGE = {
  min: 0,
  max: MAX_AUDIO_GAIN,
  step: 0.01,
  unit: "",
  label: "Volume",
  scale: "linear",
  default: 1
};
function volumeSegmentSampleCount(duration) {
  return Math.min(4096, Math.max(2, Math.ceil(duration * 30)));
}
function isBentSegment(point) {
  return Boolean(point.curve) || point.viaX !== void 0 && point.viaY !== void 0;
}
function gainedVolume(v, gain, gainAhead = false) {
  const g = clampAudioGain(gain);
  const product = gainTimesLane(g, v);
  return gainAhead && g > 0 ? product / g : product;
}
function gainedVolumePoints(lane, gain, gainAhead = false) {
  const out = [];
  const points = lane.points;
  const g = clampAudioGain(gain);
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const crosses = b !== void 0 && (g * a.v - MAX_AUDIO_GAIN) * (g * b.v - MAX_AUDIO_GAIN) < 0;
    if (!crosses) {
      out.push({ ...a, v: gainedVolume(a.v, gain, gainAhead) });
      continue;
    }
    out.push({ t: a.t, v: gainedVolume(a.v, gain, gainAhead) });
    if (isBentSegment(a)) {
      const steps = volumeSegmentSampleCount(b.t - a.t);
      for (let k = 1; k < steps; k += 1) {
        const t = a.t + (b.t - a.t) * k / steps;
        out.push({ t, v: gainedVolume(sampleAutomationLane(lane, t), gain, gainAhead) });
      }
    } else {
      const t = a.t + (MAX_AUDIO_GAIN / g - a.v) / (b.v - a.v) * (b.t - a.t);
      out.push({ t, v: gainedVolume(MAX_AUDIO_GAIN / g, g, gainAhead) });
    }
  }
  return out;
}
var RATE_RANGE = {
  min: MIN_PLAYBACK_RATE,
  max: MAX_PLAYBACK_RATE,
  step: 0.05,
  unit: "x",
  label: "Speed",
  scale: "log",
  default: 1
};
function resolveAutomationRange(target, chain) {
  const parsed = parseAutomationTarget(target);
  if (!parsed)
    return null;
  if (parsed.kind === "volume")
    return VOLUME_RANGE;
  if (parsed.kind === "rate")
    return RATE_RANGE;
  if (parsed.kind === "preset") {
    const present = chain?.nodes.some((n) => n.fromPreset === parsed.presetId);
    return present ? { ...PRESET_RANGE, label: `${parsed.presetId} \xB7 Amount` } : null;
  }
  const node = chain?.nodes.find((n) => n.id === parsed.nodeId);
  if (!node)
    return null;
  const def = getAudioFxDef(node.type);
  const param = def?.params.find((p) => p.key === parsed.param);
  if (!param || param.kind !== "number")
    return null;
  return {
    min: param.min,
    max: param.max,
    step: param.step,
    unit: param.unit,
    label: `${def?.label ?? node.type} \xB7 ${param.label}`,
    scale: param.scale === "log" && param.min > 0 ? "log" : "linear",
    default: param.default
  };
}
function numberOrNull(raw) {
  if (typeof raw === "number")
    return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
function clampCurve(v) {
  const n = numberOrNull(v);
  if (n === null || n === 0)
    return 0;
  return Math.min(1, Math.max(-1, n));
}
function clampVia(rawX, rawY) {
  const x = numberOrNull(rawX);
  const y = numberOrNull(rawY);
  if (x === null || y === null)
    return null;
  const inside = (n) => Math.min(0.999, Math.max(1e-3, n));
  const cx = inside(x);
  const cy = inside(y);
  if (Math.abs(cx - cy) < 1e-6)
    return null;
  return { x: cx, y: cy };
}
function shapeFields(p) {
  const curve = clampCurve(p?.curve);
  const via = clampVia(p?.viaX, p?.viaY);
  return {
    ...curve ? { curve } : {},
    ...via ? { viaX: via.x, viaY: via.y } : {}
  };
}
function cleanPoint(p, range) {
  const t = numberOrNull(p?.t);
  const v = numberOrNull(p?.v);
  if (t === null || v === null)
    return null;
  const clamped = range ? Math.min(range.max, Math.max(range.min, v)) : v;
  return { t: Math.max(0, t), v: clamped, ...shapeFields(p) };
}
function normalizePoints(points, range) {
  const clean = points.map((p) => cleanPoint(p, range)).filter((p) => p !== null).sort((a, b) => a.t - b.t);
  const out = [];
  for (const p of clean) {
    if (out.length > 0 && out[out.length - 1].t === p.t)
      out[out.length - 1] = p;
    else
      out.push(p);
  }
  return out.slice(0, MAX_AUTOMATION_POINTS);
}
function normalizeAutomation(automation) {
  const lanes = [];
  for (const lane of automation.lanes) {
    if (!parseAutomationTarget(lane.target))
      continue;
    const range = lane.target === VOLUME_TARGET ? VOLUME_RANGE : lane.target === RATE_TARGET ? RATE_RANGE : null;
    const points = normalizePoints(lane.points ?? [], range);
    if (points.length > 0)
      lanes.push({ target: lane.target, points });
  }
  return { version: HF_AUDIO_AUTOMATION_VERSION, lanes };
}
function resolveAutomation(automation, chain) {
  const lanes = [];
  for (const lane of automation.lanes) {
    const range = resolveAutomationRange(lane.target, chain);
    if (!range)
      continue;
    const points = normalizePoints(lane.points, range);
    if (points.length > 0)
      lanes.push({ target: lane.target, points });
  }
  return { version: HF_AUDIO_AUTOMATION_VERSION, lanes };
}
function parseAutomation(json) {
  let raw;
  try {
    raw = JSON.parse(json);
  } catch (err) {
    throw new AudioAutomationError(`Automation is not valid JSON: ${err.message}`);
  }
  if (typeof raw !== "object" || raw === null) {
    throw new AudioAutomationError("Automation must be a JSON object.");
  }
  const obj = raw;
  if (obj.version !== HF_AUDIO_AUTOMATION_VERSION) {
    throw new AudioAutomationError(`Unsupported automation version: ${String(obj.version)}`);
  }
  if (!Array.isArray(obj.lanes)) {
    throw new AudioAutomationError("Automation is missing a `lanes` array.");
  }
  const lanes = obj.lanes.map((l, i) => {
    if (typeof l !== "object" || l === null) {
      throw new AudioAutomationError(`Lane ${i} is not an object.`);
    }
    const lane = l;
    if (typeof lane.target !== "string" || !parseAutomationTarget(lane.target)) {
      throw new AudioAutomationError(`Lane ${i} has an unreadable target: ${String(lane.target)}`);
    }
    if (!Array.isArray(lane.points)) {
      throw new AudioAutomationError(`Lane ${i} is missing a \`points\` array.`);
    }
    return { target: lane.target, points: lane.points };
  });
  return normalizeAutomation({ version: HF_AUDIO_AUTOMATION_VERSION, lanes });
}
function serializeAutomation(automation) {
  return JSON.stringify({
    version: HF_AUDIO_AUTOMATION_VERSION,
    lanes: automation.lanes.map((lane) => ({
      target: lane.target,
      points: lane.points.map((p) => ({
        t: p.t,
        v: p.v,
        ...p.curve ? { curve: p.curve } : {},
        ...p.viaX !== void 0 && p.viaY !== void 0 ? { viaX: p.viaX, viaY: p.viaY } : {}
      }))
    }))
  });
}
function applyCurve(x, curve) {
  if (!curve)
    return x;
  return Math.pow(x, Math.pow(2, 2 * curve));
}
function viaConic(viaX, viaY) {
  const dx = viaX - 0.5;
  const dy = viaY - 0.5;
  const edge = 0.999;
  const MAX_WEIGHT = 1e6;
  const needX = dx > 0 ? dx / (edge - viaX) : dx < 0 ? -dx / (viaX - (1 - edge)) : 0;
  const needY = dy > 0 ? dy / (edge - viaY) : dy < 0 ? -dy / (viaY - (1 - edge)) : 0;
  const w = Math.min(MAX_WEIGHT, Math.max(1, needX, needY));
  return { cx: viaX + dx / w, cy: viaY + dy / w, w };
}
function shapeVia(x, viaX, viaY) {
  const { cx, cy, w } = viaConic(viaX, viaY);
  const spread = 2 - 2 * w;
  const a = x * spread - 1 + 2 * w * cx;
  const b = -x * spread - 2 * w * cx;
  const t = conicParam(a, b, x);
  const rest = 1 - t;
  const denominator = rest * rest + 2 * w * t * rest + t * t;
  if (!(denominator > 0))
    return x;
  return (2 * w * cy * t * rest + t * t) / denominator;
}
function conicParam(a, b, c) {
  if (Math.abs(a) < 1e-12)
    return Math.abs(b) < 1e-12 ? c : -c / b;
  const root = Math.sqrt(Math.max(0, b * b - 4 * a * c));
  const first = (-b + root) / (2 * a);
  const second = (-b - root) / (2 * a);
  const onArc = (t) => t >= -1e-9 && t <= 1 + 1e-9;
  if (onArc(first))
    return Math.min(1, Math.max(0, first));
  if (onArc(second))
    return Math.min(1, Math.max(0, second));
  return c;
}
function shapeProgress(x, point) {
  const via = clampVia(point.viaX, point.viaY);
  if (via)
    return shapeVia(Math.min(1, Math.max(0, x)), via.x, via.y);
  return applyCurve(x, point.curve);
}
function lerpValue(a, b, x, scale) {
  if (scale === "log" && a > 0 && b > 0) {
    return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * x);
  }
  return a + (b - a) * x;
}
function sampleAutomationLane(lane, t, scale = "linear") {
  const pts = lane.points;
  if (pts.length === 0)
    return 0;
  const first = pts[0];
  if (t <= first.t)
    return first.v;
  const last = pts[pts.length - 1];
  if (t >= last.t)
    return last.v;
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = lo + hi >> 1;
    if (pts[mid].t <= t)
      lo = mid;
    else
      hi = mid;
  }
  const a = pts[lo];
  const b = pts[hi];
  const span = b.t - a.t;
  if (span <= 0)
    return b.v;
  return lerpValue(a.v, b.v, shapeProgress((t - a.t) / span, a), scale);
}

// ../core/dist/runtime/audioAutomationVolume.js
var cache = /* @__PURE__ */ new Map();
var CACHE_LIMIT = 64;
function laneFromAttr(raw, target = VOLUME_TARGET) {
  const key = `${target}\0${raw}`;
  const hit = cache.get(key);
  if (hit !== void 0)
    return hit;
  let lane = null;
  try {
    lane = parseAutomation(raw).lanes.find((l) => l.target === target) ?? null;
  } catch {
    lane = null;
  }
  if (cache.size > CACHE_LIMIT)
    cache.clear();
  cache.set(key, lane);
  return lane;
}

// ../core/dist/speedRamp.js
var SHIFT_RESAMPLES = 16;
function shiftRateLane(spec, dt) {
  if (typeof spec === "number" || dt === 0)
    return spec;
  const next = spec.points.findIndex((p) => p.t > dt);
  const later = next < 0 ? [] : spec.points.slice(next).map((p) => ({ ...p, t: p.t - dt }));
  const left = next > 0 ? spec.points[next - 1] : void 0;
  const shaped = left !== void 0 && (left.curve || left.viaX !== void 0);
  const cut = shaped && next > 0 ? spec.points[next].t - dt : 0;
  const samples = Array.from({ length: shaped ? SHIFT_RESAMPLES - 1 : 0 }, (_, k) => {
    const t = (k + 1) * cut / SHIFT_RESAMPLES;
    return { t, v: rateAt(spec, dt + t) };
  });
  return { ...spec, points: [{ t: 0, v: rateAt(spec, dt) }, ...samples, ...later] };
}
var CELLS_PER_SEGMENT = 48;
var tables = /* @__PURE__ */ new WeakMap();
function buildTable(lane) {
  const pts = lane.points;
  const firstRate = pts[0].v;
  const lastRate = pts[pts.length - 1].v;
  const ts = [0];
  const ss = [0];
  const push = (t) => {
    const prevT = ts[ts.length - 1];
    if (t <= prevT)
      return;
    const prevRate = sampleAutomationLane(lane, prevT, "log");
    ts.push(t);
    ss.push(ss[ss.length - 1] + (prevRate + sampleAutomationLane(lane, t, "log")) / 2 * (t - prevT));
  };
  const first = Math.max(0, pts[0].t);
  push(first);
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1].t;
    const b = pts[i].t;
    if (b <= 0)
      continue;
    for (let k = 1; k <= CELLS_PER_SEGMENT; k += 1)
      push(Math.max(a, 0) + (b - a) * k / CELLS_PER_SEGMENT);
  }
  return { ts: Float64Array.from(ts), ss: Float64Array.from(ss), firstRate, lastRate };
}
function tableFor(lane) {
  let table = tables.get(lane);
  if (!table) {
    table = buildTable(lane);
    tables.set(lane, table);
  }
  return table;
}
function usable(spec) {
  return typeof spec !== "number" && spec.points.length > 0;
}
function rateAt(spec, t) {
  if (typeof spec === "number")
    return spec;
  return usable(spec) ? sampleAutomationLane(spec, t, "log") : 1;
}
function interpolate(xs, ys, x) {
  let lo = 0;
  let hi = xs.length - 1;
  while (hi - lo > 1) {
    const mid = lo + hi >> 1;
    if (xs[mid] <= x)
      lo = mid;
    else
      hi = mid;
  }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}
function sourceTimeAt(spec, t) {
  if (typeof spec === "number")
    return t * spec;
  if (!usable(spec))
    return t;
  const { ts, ss, firstRate, lastRate } = tableFor(spec);
  const last = ts.length - 1;
  if (t <= 0)
    return t * firstRate;
  if (t >= ts[last])
    return ss[last] + (t - ts[last]) * lastRate;
  return interpolate(ts, ss, t);
}
function timeAtSourceTime(spec, source) {
  if (typeof spec === "number")
    return source / spec;
  if (!usable(spec))
    return source;
  const { ts, ss, firstRate, lastRate } = tableFor(spec);
  const last = ts.length - 1;
  if (source <= 0)
    return source / firstRate;
  if (source >= ss[last])
    return ts[last] + (source - ss[last]) / lastRate;
  return interpolate(ss, ts, source);
}
function parseRateLane(raw) {
  return raw ? laneFromAttr(raw, RATE_TARGET) : null;
}
function resolveRateSpec(automationAttr, constant) {
  return parseRateLane(automationAttr) ?? constant;
}
var SPEED_PRESETS = [
  {
    id: "montage",
    label: "Montage",
    points: [
      [0, 0.9],
      [0.15, 0.3],
      [0.5, 2.5],
      [0.85, 0.3],
      [1, 0.9]
    ]
  },
  {
    id: "hero",
    label: "Hero",
    points: [
      [0, 1],
      [0.25, 1.6],
      [0.5, 0.25],
      [0.75, 1.6],
      [1, 1]
    ]
  },
  {
    id: "bullet",
    label: "Bullet",
    points: [
      [0, 3],
      [0.4, 3],
      [0.5, 0.15],
      [0.6, 3],
      [1, 3]
    ]
  },
  {
    id: "jump-cut",
    label: "Jump cut",
    points: [
      [0, 0.5],
      [0.24, 0.5],
      [0.26, 3],
      [0.5, 3],
      [0.52, 0.5],
      [0.74, 0.5],
      [0.76, 3],
      [1, 3]
    ]
  },
  {
    id: "flash-in",
    label: "Flash in",
    points: [
      [0, 0.3],
      [0.6, 0.6],
      [1, 5]
    ]
  },
  {
    id: "flash-out",
    label: "Flash out",
    points: [
      [0, 5],
      [0.4, 0.6],
      [1, 0.3]
    ]
  },
  {
    id: "ramp-in",
    label: "Ramp in",
    points: [
      [0, 0.5],
      [1, 1]
    ]
  },
  {
    id: "ramp-out",
    label: "Ramp out",
    points: [
      [0, 1],
      [1, 0.5]
    ]
  },
  {
    id: "slowmo-middle",
    label: "Slow-mo middle",
    points: [
      [0, 1],
      [1 / 3, 0.35],
      [2 / 3, 0.35],
      [1, 1]
    ]
  }
];

// ../core/dist/runtime/sourceLength.js
var measured = /* @__PURE__ */ new WeakMap();
function sourceLengthOf(media) {
  if (Number.isFinite(media.duration))
    return media.duration;
  const kept = measured.get(media);
  return kept !== void 0 && kept.src === media.src ? kept.seconds : Number.NaN;
}

// ../core/dist/runtime/domRealm.js
var XHTML_NS = "http://www.w3.org/1999/xhtml";
function isElementNode(value) {
  return value != null && value.nodeType === 1;
}
function isHtmlElement(value) {
  return isElementNode(value) && value.namespaceURI === XHTML_NS;
}
function isHtmlTag(value, tag) {
  return isHtmlElement(value) && value.localName === tag;
}
function isVideoElement(value) {
  return isHtmlTag(value, "video");
}
function isAudioElement(value) {
  return isHtmlTag(value, "audio");
}
function isMediaElement(value) {
  return isVideoElement(value) || isAudioElement(value);
}
function isImageElement(value) {
  return isHtmlTag(value, "img");
}

// ../core/dist/runtime/playbackRate.js
var normalizePlaybackRate = clampPlaybackRate;
function parseStrictFiniteTimingNumber(raw) {
  return parseNumeric(raw);
}
function readElementPlaybackRate(el) {
  return readPlaybackRate((name) => el.getAttribute(name), isMediaElement(el) ? el.defaultPlaybackRate : 1);
}
function normalizeRateSpec(spec) {
  return typeof spec === "object" ? spec : normalizePlaybackRate(spec ?? 1);
}
function readElementRateSpec(el) {
  return resolveRateSpec(el.getAttribute("data-automation"), readElementPlaybackRate(el));
}
function readMediaStart(el) {
  return readMediaOffsetSeconds((name) => el.getAttribute(name));
}
function resolveNaturalMediaTimelineDuration(el, sourceDuration) {
  return resolveNaturalMediaTimelineDurationFromValues(sourceDuration, readMediaStart(el), readElementRateSpec(el));
}
function resolveTimedImageDurationSeconds(el, startSeconds = 0) {
  if (!isImageElement(el))
    return null;
  if (!el.hasAttribute("data-start") && !el.hasAttribute("data-track-index"))
    return null;
  return resolveMediaDuration({
    tag: "img",
    authoredDurationSeconds: readAuthoredDurationSeconds((name) => el.getAttribute(name), startSeconds),
    sourceDurationSeconds: null,
    mediaStartSeconds: 0,
    playbackRate: 1
  }).seconds;
}
function resolveNaturalMediaTimelineDurationFromValues(sourceDuration, mediaStart, playbackRate) {
  if (typeof playbackRate === "number") {
    return resolveNaturalDurationSeconds(sourceDuration, mediaStart, playbackRate);
  }
  if (!Number.isFinite(sourceDuration))
    return null;
  return timeAtSourceTime(playbackRate, Math.max(0, sourceDuration - mediaStart));
}

// ../core/dist/compiler/timingCompiler.js
var MEDIA_DURATION_CLAMP_EPSILON_SECONDS = 0.05;
function shouldClampMediaDuration(declaredDuration, maxDuration) {
  return declaredDuration > maxDuration + MEDIA_DURATION_CLAMP_EPSILON_SECONDS;
}
function shouldClampResolvedMediaDuration(tagName, declaredDuration, maxDuration) {
  return tagName === "audio" && shouldClampMediaDuration(declaredDuration, maxDuration);
}
function sourceAttribute(tag, name) {
  return scanHtmlOpeningTags(tag)[0]?.attributes.find((attr) => attr.name === name);
}
function getAttr(tag, name) {
  return tagAttrReader(tag).getAttribute(name);
}
function tagAttrReader(tag) {
  const attributes = scanHtmlOpeningTags(tag)[0]?.attributes ?? [];
  return {
    getAttribute: (name) => {
      const attr = attributes.find((attr2) => attr2.name === name);
      return attr?.kind === "value" ? decodeAuthoredAttribute(attr.value) : null;
    }
  };
}
function hasAttr(tag, name) {
  return sourceAttribute(tag, name) !== void 0;
}
function injectAttr(tag, attr, value) {
  return tag.replace(/>$/, ` ${attr}="${value}">`);
}
function setAttr(tag, name, value) {
  const attr = sourceAttribute(tag, name);
  if (!attr)
    return injectAttr(tag, name, value);
  return tag.slice(0, attr.start) + `${name}="${value}"` + tag.slice(attr.end);
}
function* iterateOpeningTags(html, names) {
  for (const span of scanHtmlOpeningTags(html)) {
    if (span.closed && names.includes(span.name)) {
      yield { tag: html.slice(span.start, span.end), index: span.start, end: span.end };
    }
  }
}
function replaceOpeningTags(html, names, replace) {
  const parts = [];
  let cursor = 0;
  for (const { tag, index, end } of iterateOpeningTags(html, names)) {
    parts.push(html.slice(cursor, index), replace(tag));
    cursor = end;
  }
  parts.push(html.slice(cursor));
  return parts.join("");
}
function applyDurationsById(html, resolutions, apply) {
  const durationsById = /* @__PURE__ */ new Map();
  for (const { id, duration } of resolutions) {
    const durations = durationsById.get(id);
    if (durations)
      durations.push(duration);
    else
      durationsById.set(id, [duration]);
  }
  const parts = [];
  let cursor = 0;
  for (const span of scanHtmlOpeningTags(html)) {
    if (!span.closed)
      continue;
    const attr = span.attributes.find((attr2) => attr2.name === "id");
    if (attr?.kind !== "value")
      continue;
    const durations = durationsById.get(decodeAuthoredAttribute(attr.value));
    if (!durations)
      continue;
    parts.push(html.slice(cursor, span.start), durations.reduce(apply, html.slice(span.start, span.end)));
    cursor = span.end;
  }
  parts.push(html.slice(cursor));
  return parts.join("");
}
function withDefaultTimingAttrs(tag, tagName, generateId) {
  let result = tag;
  let id = getAttr(result, "id");
  if (!id) {
    id = `hf-${tagName}-${generateId()}`;
    result = injectAttr(result, "id", id);
  }
  let startStr = getAttr(result, "data-start");
  if (startStr === null) {
    result = injectAttr(result, "data-start", "0");
    result = injectAttr(result, "data-hf-auto-start", "");
    startStr = "0";
  }
  return { tag: result, id, start: parseNumeric(startStr) };
}
function withVideoAudioFlag(tag, isVideo) {
  if (!isVideo || hasAttr(tag, "data-has-audio"))
    return tag;
  return injectAttr(tag, "data-has-audio", hasAttr(tag, "muted") ? "false" : "true");
}
function compileTag(tag, isVideo, generateId) {
  const tagName = isVideo ? "video" : "audio";
  const defaults = withDefaultTimingAttrs(tag, tagName, generateId);
  let result = defaults.tag;
  let unresolved = null;
  const { id, start } = defaults;
  const attrReader = tagAttrReader(result);
  const mediaStart = readMediaStart(attrReader);
  const playbackRate = readElementRateSpec(attrReader);
  if (!hasAttr(result, "data-end")) {
    const durationStr = getAttr(result, "data-duration");
    const duration = parseStrictFiniteTimingNumber(durationStr);
    if (duration != null) {
      if (start != null) {
        result = injectAttr(result, "data-end", String(start + duration));
      }
    } else {
      unresolved = {
        id,
        tagName,
        src: getAttr(result, "src") ?? void 0,
        start: start ?? 0,
        mediaStart,
        playbackRate
      };
    }
  }
  result = withVideoAudioFlag(result, isVideo);
  return { tag: result, unresolved };
}
function compileTimingAttrs(html) {
  const unresolved = [];
  let nextVideoId = 0;
  let nextAudioId = 0;
  html = replaceOpeningTags(html, ["video"], (match) => {
    const { tag, unresolved: u } = compileTag(match, true, () => nextVideoId++);
    if (u)
      unresolved.push(u);
    return tag;
  });
  html = replaceOpeningTags(html, ["audio"], (match) => {
    const { tag, unresolved: u } = compileTag(match, false, () => nextAudioId++);
    if (u)
      unresolved.push(u);
    return tag;
  });
  for (const { tag: match } of iterateOpeningTags(html, ["div", "section"])) {
    if (!hasAttr(match, "data-start"))
      continue;
    if (hasAttr(match, "data-end") || hasAttr(match, "data-duration"))
      continue;
    const id = getAttr(match, "id");
    const compositionSrc = getAttr(match, "data-composition-src");
    if (id) {
      const startStr = getAttr(match, "data-start");
      unresolved.push({
        id,
        tagName: "div",
        start: parseNumeric(startStr) ?? 0,
        mediaStart: 0,
        playbackRate: 1,
        compositionSrc: compositionSrc ?? void 0
      });
    }
  }
  return { html, unresolved };
}
function injectDurations(html, resolutions) {
  return applyDurationsById(html, resolutions, (tag, duration) => {
    let result = tag;
    if (parseStrictFiniteTimingNumber(getAttr(result, "data-duration")) == null) {
      result = setAttr(result, "data-duration", String(duration));
    }
    if (!hasAttr(result, "data-end")) {
      const start = parseNumeric(getAttr(result, "data-start"));
      if (start != null) {
        result = injectAttr(result, "data-end", String(start + duration));
      }
    }
    return result;
  });
}
function extractResolvedMedia(html) {
  const resolved = [];
  for (const { tag } of iterateOpeningTags(html, ["video", "audio"])) {
    const id = getAttr(tag, "id");
    const durationStr = getAttr(tag, "data-duration");
    if (!id || durationStr === null)
      continue;
    const duration = parseStrictFiniteTimingNumber(durationStr);
    if (duration == null || duration <= 0)
      continue;
    const isVideo = /^<video/i.test(tag);
    const startStr = getAttr(tag, "data-start");
    const attrReader = tagAttrReader(tag);
    resolved.push({
      id,
      tagName: isVideo ? "video" : "audio",
      src: getAttr(tag, "src") ?? void 0,
      start: parseNumeric(startStr) ?? 0,
      duration,
      mediaStart: readMediaStart(attrReader),
      playbackRate: readElementRateSpec(attrReader),
      loop: hasAttr(tag, "loop")
    });
  }
  return resolved;
}
function clampDurations(html, clamps) {
  return applyDurationsById(html, clamps, (tag, duration) => {
    if (hasAttr(tag, "data-duration"))
      tag = setAttr(tag, "data-duration", String(duration));
    const start = parseNumeric(getAttr(tag, "data-start"));
    if (start != null && hasAttr(tag, "data-end")) {
      tag = setAttr(tag, "data-end", String(start + duration));
    }
    return tag;
  });
}

// ../core/dist/mediaLink.js
var MEDIA_LINK_ATTR = "data-link";
function readNumber(el, names, fallback) {
  for (const name of names) {
    const raw = el.getAttribute(name);
    if (raw === null || raw.trim() === "")
      continue;
    const value = Number(raw);
    if (Number.isFinite(value))
      return value;
  }
  return fallback;
}
function readLinkTiming(el) {
  return {
    start: readNumber(el, ["data-start"], 0),
    duration: readNumber(el, ["data-duration"], 0),
    mediaStart: readMediaOffsetSeconds((name) => el.getAttribute(name)),
    playbackRate: readNumber(el, ["data-playback-rate"], 1)
  };
}
var LINK_SCOPE_SELECTOR = "[data-composition-id], [data-composition-file]";
function mintLinkId(taken) {
  const used = new Set(taken);
  let n = 1;
  while (used.has(`lk-${n}`))
    n += 1;
  return `lk-${n}`;
}
function takenLinkIds(doc) {
  return Array.from(doc.querySelectorAll(`[id], [${MEDIA_LINK_ATTR}], [${SYNC_ORIGIN_ATTR}]`)).flatMap((el) => [
    el.id,
    el.getAttribute(MEDIA_LINK_ATTR) ?? "",
    el.getAttribute(SYNC_ORIGIN_ATTR) ?? ""
  ]);
}
function renameShared(doc, ids, attr, taken) {
  const renamed = /* @__PURE__ */ new Map();
  for (const id of ids) {
    const el = doc.getElementById(id);
    const old = el?.getAttribute(attr);
    if (!el || !old)
      continue;
    let fresh = renamed.get(old);
    if (!fresh) {
      fresh = mintLinkId(taken);
      taken.add(fresh);
      renamed.set(old, fresh);
    }
    el.setAttribute(attr, fresh);
  }
}
function relinkSplitHalves(doc, rightHalfIds) {
  const taken = new Set(takenLinkIds(doc));
  renameShared(doc, rightHalfIds, MEDIA_LINK_ATTR, taken);
  renameShared(doc, idsWithBothSidesCut(doc, rightHalfIds), SYNC_ORIGIN_ATTR, taken);
}
function idsWithBothSidesCut(doc, rightHalfIds) {
  const tagsByOrigin = /* @__PURE__ */ new Map();
  const originOf = (id) => doc.getElementById(id)?.getAttribute(SYNC_ORIGIN_ATTR) ?? null;
  for (const id of rightHalfIds) {
    const origin = originOf(id);
    const tag = doc.getElementById(id)?.tagName.toLowerCase();
    if (!origin || !tag)
      continue;
    tagsByOrigin.set(origin, (tagsByOrigin.get(origin) ?? /* @__PURE__ */ new Set()).add(tag));
  }
  return rightHalfIds.filter((id) => {
    const tags = tagsByOrigin.get(originOf(id) ?? "");
    return tags?.has("video") === true && tags.has("audio");
  });
}
var SYNC_ORIGIN_ATTR = "data-sync-origin";
var rateOf = (timing) => timing.playbackRate > 0 ? timing.playbackRate : 1;
function sourceZeroTime(timing) {
  return timing.start - timing.mediaStart / rateOf(timing);
}
function syncOffsetFrames(clip, partner, fps) {
  if (Math.abs(rateOf(clip) - rateOf(partner)) > 1e-6)
    return null;
  const frames = Math.round((sourceZeroTime(clip) - sourceZeroTime(partner)) * fps);
  return Object.is(frames, -0) ? 0 : frames;
}
function sharedSeconds(a, b) {
  return Math.min(a.start + a.duration, b.start + b.duration) - Math.max(a.start, b.start);
}
function sameOriginInScope(el, tag, origin) {
  const scopeOf = (node) => node.closest(LINK_SCOPE_SELECTOR) ?? el.ownerDocument;
  const scope = scopeOf(el);
  return Array.from(scope.querySelectorAll(tag)).filter((candidate) => candidate.getAttribute(SYNC_ORIGIN_ATTR) === origin && scopeOf(candidate) === scope);
}
function findSyncPartner(el) {
  const origin = el.getAttribute(SYNC_ORIGIN_ATTR);
  const tag = el.tagName.toLowerCase();
  if (!origin || tag !== "video" && tag !== "audio")
    return null;
  const partnerTag = tag === "video" ? "audio" : "video";
  const own = readLinkTiming(el);
  let best = null;
  for (const candidate of sameOriginInScope(el, partnerTag, origin)) {
    const timing = readLinkTiming(candidate);
    const shared = sharedSeconds(own, timing);
    const distance = Math.abs(timing.start - own.start);
    if (!best || shared > best.shared || shared === best.shared && distance < best.distance) {
      best = { el: candidate, shared, distance };
    }
  }
  return best?.el ?? null;
}

// ../core/dist/audibleVideo.js
var AUDIBLE_VIDEO_QUALIFIER = ':not([muted]):is(:not([data-has-audio]),[data-has-audio="true"])';
var AUDIBLE_MEDIA_SELECTOR = `audio[data-start], video[data-start]${AUDIBLE_VIDEO_QUALIFIER}`;
function isAudibleVideoElement(el) {
  if (el.tagName.toLowerCase() !== "video" || el.hasAttribute("muted"))
    return false;
  const declared = el.getAttribute("data-has-audio");
  return declared === null || declared === "true";
}
function audibleVideoNeedsWebAudio(fields) {
  return (fields.volume ?? 1) > 1 || Boolean(fields.fxChain || fields.automation || fields.audioGroup || fields.masterChain);
}

// ../core/dist/compiler/mediaRenderIds.js
var MEDIA_RENDER_ID_ATTR = "data-hf-render-id";
var AUDIO_GROUP_RENDER_ID_ATTR = "data-hf-group-render-id";
var MEDIA_SELECTOR = "video, audio, img[src]";
var AUDIO_GROUP_SELECTOR = "hf-audio-group[id]";
function uniqueRenderId(baseId, taken) {
  if (!taken.has(baseId))
    return baseId;
  let suffix = 2;
  while (taken.has(`${baseId}__hf${suffix}`))
    suffix += 1;
  return `${baseId}__hf${suffix}`;
}
function assignMediaRenderIds(document2) {
  const taken = /* @__PURE__ */ new Set();
  const pending = [];
  const elements = [
    ...document2.querySelectorAll(MEDIA_SELECTOR),
    ...document2.querySelectorAll(AUDIO_GROUP_SELECTOR)
  ];
  for (const el of elements) {
    const existing = el.getAttribute(MEDIA_RENDER_ID_ATTR);
    if (existing && !taken.has(existing)) {
      taken.add(existing);
      continue;
    }
    pending.push(el);
  }
  for (const el of pending) {
    const baseId = el.getAttribute("id");
    const renderId = uniqueRenderId(baseId || `hf-media-${taken.size}`, taken);
    taken.add(renderId);
    el.setAttribute(MEDIA_RENDER_ID_ATTR, renderId);
  }
  assignAudioGroupRenderIds(document2);
}
function assignAudioGroupRenderIds(document2) {
  const busesById = indexAudioGroupBuses(document2);
  if (busesById.size === 0)
    return;
  for (const member of document2.querySelectorAll(`audio[data-audio-group], video[data-audio-group]${AUDIBLE_VIDEO_QUALIFIER}`)) {
    const groupId = member.getAttribute("data-audio-group");
    const buses = groupId ? busesById.get(groupId) : void 0;
    if (!groupId || !buses?.length)
      continue;
    const renderId = busForMember(member, groupId, buses)?.getAttribute(MEDIA_RENDER_ID_ATTR);
    if (renderId)
      member.setAttribute(AUDIO_GROUP_RENDER_ID_ATTR, renderId);
  }
}
function indexAudioGroupBuses(document2) {
  const busesById = /* @__PURE__ */ new Map();
  for (const bus of document2.querySelectorAll(AUDIO_GROUP_SELECTOR)) {
    const id = bus.getAttribute("id");
    if (!id)
      continue;
    const existing = busesById.get(id);
    if (existing)
      existing.push(bus);
    else
      busesById.set(id, [bus]);
  }
  return busesById;
}
function busForMember(member, groupId, buses) {
  if (buses.length === 1)
    return buses[0];
  const scope = member.closest?.("[data-composition-id]");
  if (!scope)
    return buses[0];
  return buses.find((candidate) => candidate.getAttribute("id") === groupId && candidate.closest?.("[data-composition-id]") === scope) ?? buses[0];
}

// ../core/dist/htmlInCanvas.js
var CAPTURE_CANVAS_SELECTOR = 'canvas[layoutsubtree], canvas[content="drawable"]';
function htmlInCanvasForm(win = window) {
  const ctx = win.CanvasRenderingContext2D?.prototype;
  if (!ctx || !("drawElementImage" in ctx))
    return null;
  const canvas = win.document.createElement("canvas");
  if (!("requestPaint" in canvas))
    return null;
  if ("layoutSubtree" in canvas)
    return "layoutsubtree";
  return "updateElementGeometry" in canvas ? "drawable" : null;
}

// ../core/dist/pageMotionBlur.js
var PAGE_MOTION_BLUR_OFF_GLOBAL = "__HF_PAGE_MOTION_BLUR_OFF__";
var PAGE_DEVICE_SCALE_GLOBAL = "__HF_DEVICE_SCALE_FACTOR__";
function installAcceleratedCanvasTracker() {
  const key = "__hfAcceleratedCanvases";
  const known = Reflect.get(window, key);
  const seen = known instanceof WeakSet ? known : /* @__PURE__ */ new WeakSet();
  if (seen !== known)
    Object.defineProperty(window, key, { value: seen });
  const accelerated = ["webgl", "webgl2", "experimental-webgl", "webgpu"];
  const wrap = (name, onCall) => {
    const proto = HTMLCanvasElement.prototype;
    const original = Reflect.get(proto, name);
    if (typeof original !== "function" || "__hfAccelTracked" in original)
      return;
    const tracked = function(...args) {
      const result = Reflect.apply(original, this, args);
      onCall(this, args, result);
      return result;
    };
    Object.defineProperty(tracked, "__hfAccelTracked", { value: true });
    Object.defineProperty(proto, name, { value: tracked, writable: true, configurable: true });
  };
  const ownWindowSet = (canvas) => {
    const view = canvas.ownerDocument?.defaultView;
    const own = view ? Reflect.get(view, key) : void 0;
    return own && typeof own.add === "function" ? own : seen;
  };
  wrap("getContext", (canvas, args, ctx) => {
    if (ctx && accelerated.includes(String(args[0])))
      ownWindowSet(canvas).add(canvas);
  });
  wrap("transferControlToOffscreen", (canvas) => {
    ownWindowSet(canvas).add(canvas);
  });
}
function acceleratedCanvasTrackerSource() {
  return `(${installAcceleratedCanvasTracker.toString()})();`;
}

// ../core/dist/compiler/htmlTokens.js
var RUNTIME_BOOTSTRAP_ATTR = "data-hyperframes-preview-runtime";
function lowerAscii(text) {
  return text.replace(/[A-Z][\s\S]{0,65535}/g, (chunk) => chunk.replace(/[A-Z]+/g, (letters) => letters.toLowerCase()));
}
function startsWithLower(text, token, at) {
  if (at < 0 || at + token.length > text.length)
    return false;
  for (let i = 0; i < token.length; i += 1) {
    const code = text.charCodeAt(at + i);
    if ((code >= 65 && code <= 90 ? code + 32 : code) !== token.charCodeAt(i))
      return false;
  }
  return true;
}
function indexOfLower(text, token, from) {
  for (let at = text.indexOf(token.charAt(0), from); at !== -1; at = text.indexOf(token.charAt(0), at + 1)) {
    if (startsWithLower(text, token, at))
      return at;
  }
  return -1;
}
function escapeInlineScriptSource(source) {
  return escapeCaseInsensitiveToken(escapeCaseInsensitiveToken(source, "</script", (match) => `<\\/${match.slice(2)}`), "<!--", () => "\\x3C!--");
}
function escapeCaseInsensitiveToken(source, token, replacement) {
  const loweredToken = lowerAscii(token);
  let output = "";
  let cursor = 0;
  while (cursor < source.length) {
    const tokenStart = indexOfLower(source, loweredToken, cursor);
    if (tokenStart === -1) {
      output += source.slice(cursor);
      break;
    }
    output += source.slice(cursor, tokenStart) + replacement(source.slice(tokenStart, tokenStart + token.length));
    cursor = tokenStart + token.length;
  }
  return output;
}

// ../core/dist/compiler/htmlDocument.js
var RUNTIME_FILES = [
  "hyperframe.runtime.iife.js",
  "hyperframes-runtime.modular.inline.js",
  "hyperframe-runtime.modular-runtime.inline.js"
];
var SIMPLE_RUNTIME_FLAG_ASSIGNMENTS = [
  /^window\.__playerReady\s*=\s*(?:true|false)\s*;?$/,
  /^window\.__renderReady\s*=\s*(?:true|false)\s*;?$/
];
var LEADING_COMMENTS = /^(?:\s|<!--(?:>|->|[\s\S]*?-->))*/;
function locateSceneRoot(html) {
  const { document: document2 } = parseHTML(html);
  const liveRoot = document2.querySelector("[data-composition-id]");
  const templates = Array.from(document2.querySelectorAll("template"));
  const scene = findSceneTemplate(templates);
  const sceneRoot = (scene && templateContent(scene)?.querySelector("[data-composition-id]")) ?? null;
  return {
    root: sceneRoot,
    hasTemplate: templates.length > 0,
    hasLiveRoot: liveRoot !== null
  };
}
function isTemplateEntry(html) {
  const { root, hasTemplate, hasLiveRoot } = locateSceneRoot(html);
  return hasTemplate && root !== null && !hasLiveRoot;
}
function isFullHtmlDocument(html) {
  return /^(?:<!doctype|<html[\s>/])/i.test(html.replace(LEADING_COMMENTS, ""));
}
function parseHTMLContent(html) {
  if (isFullHtmlDocument(html)) {
    return parseHTML(html).document;
  }
  return parseHTML(`<!DOCTYPE html><html><head></head><body>${html}</body></html>`).document;
}
function lastIndexOfLower(text, token) {
  for (let at = text.lastIndexOf(token.charAt(0)); at !== -1; at = at === 0 ? -1 : text.lastIndexOf(token.charAt(0), at - 1)) {
    if (startsWithLower(text, token, at))
      return at;
  }
  return -1;
}
function stripEmbeddedRuntimeScripts(html) {
  if (!html)
    return html;
  let output = "";
  let cursor = 0;
  while (cursor < html.length) {
    const scriptStart = findScriptStart(html, cursor);
    if (scriptStart === -1) {
      output += html.slice(cursor);
      break;
    }
    output += html.slice(cursor, scriptStart);
    const startTagEnd = findTagEnd(html, scriptStart + 1);
    if (startTagEnd === -1) {
      output += html.slice(scriptStart);
      break;
    }
    const closeTagEnd = findScriptCloseTagEnd(html, startTagEnd + 1);
    const scriptEnd = closeTagEnd === -1 ? html.length : closeTagEnd;
    const block = html.slice(scriptStart, scriptEnd);
    if (!shouldStripRuntimeScriptBlock(block, html.slice(scriptStart, startTagEnd + 1))) {
      output += block;
    }
    cursor = scriptEnd;
  }
  return output;
}
function findScriptStart(html, from) {
  let index = indexOfLower(html, "<script", from);
  while (index !== -1) {
    const next = html[index + "<script".length] ?? "";
    if (isTagBoundary(next))
      return index;
    index = indexOfLower(html, "<script", index + 1);
  }
  return -1;
}
function findTagEnd(html, from) {
  let quote;
  let state = "tagName";
  for (let index = from; index < html.length; index += 1) {
    const char = html.charAt(index);
    if (quote) {
      quote = char === quote ? void 0 : quote;
      continue;
    }
    if (char === ">")
      return index;
    if (state === "equals" && (char === '"' || char === "'")) {
      quote = char;
      state = "between";
      continue;
    }
    state = nextTagState(state, char, index === from);
  }
  return -1;
}
function nextTagState(state, char, first) {
  if (isHtmlWhitespace(char))
    return stateAfterWhitespace(state);
  if (char === "/" && !first)
    return stateAfterSlash(state);
  if (char === "=" && state === "name")
    return "equals";
  if (state === "equals")
    return "value";
  return state === "between" ? "name" : state;
}
function stateAfterWhitespace(state) {
  return state === "tagName" || state === "value" ? "between" : state;
}
function stateAfterSlash(state) {
  return state === "equals" || state === "value" ? "value" : "between";
}
function findScriptCloseTagEnd(html, from) {
  let index = indexOfLower(html, "</script", from);
  while (index !== -1) {
    const closeTagEnd = findScriptCloseTagBoundary(html, index + "</script".length);
    if (closeTagEnd !== -1)
      return closeTagEnd;
    index = indexOfLower(html, "</script", index + 1);
  }
  return -1;
}
function findScriptCloseTagBoundary(html, from) {
  let cursor = from;
  while (cursor < html.length && isHtmlWhitespace(html[cursor] ?? "")) {
    cursor += 1;
  }
  return html[cursor] === ">" ? cursor + 1 : -1;
}
function shouldStripRuntimeScriptBlock(block, startTag) {
  const script = parseHTML(`${startTag}</script>`).document.querySelector("script");
  if (script?.hasAttribute(RUNTIME_BOOTSTRAP_ATTR) || isRuntimeFileUrl(script?.getAttribute("src"))) {
    return true;
  }
  const scriptSource = getScriptSource(block).trim();
  return SIMPLE_RUNTIME_FLAG_ASSIGNMENTS.some((pattern) => pattern.test(scriptSource));
}
function isRuntimeFileUrl(src) {
  const path = lowerAscii(src?.split(/[?#]/, 1)[0] ?? "");
  return RUNTIME_FILES.some((file) => path === file || path.endsWith(`/${file}`));
}
function getScriptSource(block) {
  const startTagEnd = findTagEnd(block, 1);
  if (startTagEnd === -1)
    return "";
  const closeTagStart = lastIndexOfLower(block, "</script");
  const end = closeTagStart === -1 ? block.length : closeTagStart;
  return block.slice(startTagEnd + 1, end);
}
function isTagBoundary(char) {
  return char === "" || char === ">" || char === "/" || isHtmlWhitespace(char);
}
function isHtmlWhitespace(char) {
  return char === " " || char === "\n" || char === "	" || char === "\r" || char === "\f";
}
function inlineScriptTags(scripts) {
  return scripts.map((source, index) => `${source}
//# sourceURL=hyperframes://injected/${index}`).map((source) => `<script>${escapeInlineScriptSource(source)}</script>`).join("\n");
}
var RAW_TEXT_TAGS = ["script", "style", "title", "textarea"];
var COMMENT_END = /--!?>/g;
function* markupStarts(html) {
  const unclosedRawText = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor !== -1) {
    const open = html.indexOf("<", cursor);
    if (open === -1)
      return;
    yield open;
    cursor = skipMarkup(html, open, unclosedRawText);
  }
}
function findDocumentTag(html, tag) {
  for (const open of markupStarts(html)) {
    if (isTagAt(html, open, tag))
      return open;
  }
  return -1;
}
function mapStartTagsAndStyles(html, map) {
  let out = "";
  let cursor = 0;
  for (const open of markupStarts(html)) {
    if (open < cursor || !/[a-z]/i.test(html.charAt(open + 1)))
      continue;
    const end = findTagEnd(html, open + 1);
    if (end === -1)
      break;
    out += html.slice(cursor, open) + map.tag(html.slice(open, end + 1));
    cursor = end + 1;
    if (!isTagAt(html, open, "<style"))
      continue;
    const close = findRawTextClose(html, "style", cursor);
    if (close === -1)
      continue;
    out += map.style(html.slice(cursor, close));
    cursor = close;
  }
  return out + html.slice(cursor);
}
function findStartTags(html, name) {
  const token = `<${lowerAscii(name)}`;
  const starts = [];
  let templateDepth = 0;
  for (const open of markupStarts(html)) {
    if (templateDepth === 0 && isTagAt(html, open, token))
      starts.push(open);
    if (isTagAt(html, open, "<template"))
      templateDepth++;
    else if (templateDepth > 0 && isTagAt(html, open, "</template"))
      templateDepth--;
  }
  return starts;
}
function isTagAt(html, at, token) {
  return startsWithLower(html, token, at) && isTagBoundary(html.charAt(at + token.length));
}
function skipMarkup(html, open, unclosedRawText) {
  if (html.startsWith("<!--", open))
    return skipComment(html, open);
  const next = html.charAt(open + 1);
  if (next === "/" && !/[a-z]/i.test(html.charAt(open + 2))) {
    const bogusEnd = html.indexOf(">", open);
    return bogusEnd === -1 ? -1 : bogusEnd + 1;
  }
  if (!/[a-z/]/i.test(next))
    return open + 1;
  const tagEnd = findTagEnd(html, open + 1);
  return tagEnd === -1 ? -1 : skipRawText(html, open, tagEnd, unclosedRawText);
}
function skipComment(html, open) {
  if (html.startsWith("<!-->", open) || html.startsWith("<!--->", open)) {
    return html.indexOf(">", open) + 1;
  }
  COMMENT_END.lastIndex = open + 4;
  const end = COMMENT_END.exec(html);
  return end ? end.index + end[0].length : -1;
}
function skipRawText(html, open, tagEnd, unclosedRawText) {
  const rawText = RAW_TEXT_TAGS.find((name) => isTagAt(html, open, `<${name}`));
  if (!rawText)
    return tagEnd + 1;
  const close = unclosedRawText.has(rawText) ? -1 : findRawTextClose(html, rawText, tagEnd + 1);
  if (close !== -1)
    return close;
  unclosedRawText.add(rawText);
  return html.charAt(tagEnd - 1) === "/" ? tagEnd + 1 : -1;
}
function findRawTextClose(html, name, from) {
  const close = `</${name}`;
  for (let at = indexOfLower(html, close, from); at !== -1; at = indexOfLower(html, close, at + 1)) {
    if (isTagAt(html, at, close))
      return at;
  }
  return -1;
}
function findOuterTemplateClose(html) {
  let depth = 0;
  for (const open of markupStarts(html)) {
    if (isTagAt(html, open, "<template"))
      depth++;
    else if (isTagAt(html, open, "</template") && --depth === 0)
      return open;
  }
  return -1;
}
var COMPOSITION_ID_ATTR = /\sdata-composition-id\s*=/i;
var isDocumentWrapper = (html, open) => isTagAt(html, open, "<html") || isTagAt(html, open, "<body");
function carriesCompositionId(html, open) {
  const end = findTagEnd(html, open + 1);
  return end !== -1 && COMPOSITION_ID_ATTR.test(html.slice(open, end));
}
function hasCompositionOutsideTemplates(html) {
  let depth = 0;
  let idOnWrapper = false;
  let idInTemplate = false;
  for (const open of markupStarts(html)) {
    if (isTagAt(html, open, "<template")) {
      depth++;
      if (carriesCompositionId(html, open))
        idInTemplate = true;
    } else if (isTagAt(html, open, "</template"))
      depth = Math.max(0, depth - 1);
    else if (/[a-z]/i.test(html.charAt(open + 1)) && carriesCompositionId(html, open)) {
      if (depth > 0)
        idInTemplate = true;
      else if (isDocumentWrapper(html, open))
        idOnWrapper = true;
      else
        return true;
    }
  }
  return idOnWrapper && !idInTemplate;
}
function insertBeforeDocumentTag(html, tag, markup) {
  const at = tag === "</template" ? findOuterTemplateClose(html) : findDocumentTag(html, tag);
  return at === -1 ? null : html.slice(0, at) + markup + html.slice(at);
}
function insertBeforeCloseTag(html, name, markup) {
  return insertBeforeDocumentTag(html, `</${name}`, markup);
}
function insertTagInHead(html, tag) {
  const withHead = insertBeforeCloseTag(html, "head", `${tag}
`);
  if (withHead !== null)
    return withHead;
  const htmlOpenMatch = html.match(/<html\b[^>]*>/i);
  if (htmlOpenMatch?.index != null) {
    const insertPos = htmlOpenMatch.index + htmlOpenMatch[0].length;
    return `${html.slice(0, insertPos)}<head>${tag}</head>${html.slice(insertPos)}`;
  }
  const doctypeIdx = indexOfLower(html, "<!doctype", 0);
  if (doctypeIdx >= 0) {
    const insertPos = html.indexOf(">", doctypeIdx) + 1;
    return html.slice(0, insertPos) + tag + html.slice(insertPos);
  }
  return tag + html;
}
var ACCEL_TRACKER_ATTR = "data-hf-accel-tracker";
var OPTS_INTO_MOTION_BLUR = /\sdata-motion-blur\s*=\s*["']?on[\s"'>]/i;
function insertRuntimeTag(html, tag, atHeadStart = false) {
  const withRuntime = atHeadStart ? injectTagsAtHeadStart(html, tag) : insertTagInHead(html, tag);
  if (!OPTS_INTO_MOTION_BLUR.test(html) || html.includes(ACCEL_TRACKER_ATTR))
    return withRuntime;
  const tracker = `<script ${ACCEL_TRACKER_ATTR}>${acceleratedCanvasTrackerSource()}</script>`;
  return injectTagsAtHeadStart(withRuntime, tracker);
}
function injectTagsAtHeadStart(html, tags) {
  const headOpen = findDocumentTag(html, "<head");
  const headOpenEnd = headOpen === -1 ? -1 : findTagEnd(html, headOpen + 1);
  if (headOpenEnd !== -1) {
    return `${html.slice(0, headOpenEnd + 1)}
${tags}${html.slice(headOpenEnd + 1)}`;
  }
  return insertBeforeDocumentTag(html, "<body", `${tags}
`) ?? `${tags}
${html}`;
}
var BYTE_ORDER_MARK = 65279;
function headContentStart(html) {
  let cursor = html.charCodeAt(0) === BYTE_ORDER_MARK ? 1 : 0;
  let at = cursor;
  for (; ; ) {
    const prolog = skipProlog(html, cursor);
    at = Math.max(at, prolog.doctypeEnd);
    cursor = prolog.next;
    const isHead = isTagAt(html, cursor, "<head");
    if (!isHead && !isTagAt(html, cursor, "<html"))
      return at;
    const end = findTagEnd(html, cursor + 1);
    if (end === -1)
      return at;
    if (isHead)
      return end + 1;
    at = cursor = end + 1;
  }
}
function skipProlog(html, from) {
  let doctypeEnd = 0;
  let next = from;
  while (next < html.length) {
    const end = prologItemEnd(html, next);
    if (end <= next)
      break;
    if (startsWithLower(html, "<!doctype", next))
      doctypeEnd = end;
    next = end;
  }
  return { next, doctypeEnd };
}
function prologItemEnd(html, at) {
  if (isHtmlWhitespace(html.charAt(at)))
    return at + 1;
  if (html.startsWith("<!--", at))
    return skipComment(html, at);
  if (!html.startsWith("<!", at) && !html.startsWith("<?", at))
    return at;
  const close = html.indexOf(">", at);
  return close === -1 ? -1 : close + 1;
}
function injectScriptsAtHeadStart(html, scripts) {
  if (scripts.length === 0)
    return html;
  return injectTagsAtHeadStart(html, inlineScriptTags(scripts));
}
function injectScriptsIntoHtml(html, headScripts, bodyScripts, stripEmbeddedRuntime = true) {
  if (stripEmbeddedRuntime) {
    html = stripEmbeddedRuntimeScripts(html);
  }
  if (headScripts.length > 0) {
    const headTags = inlineScriptTags(headScripts);
    const withHead = insertBeforeCloseTag(html, "head", `${headTags}
`);
    html = withHead ?? insertBeforeDocumentTag(html, "<body", `${headTags}
`) ?? `${headTags}
${html}`;
  }
  if (bodyScripts.length > 0) {
    const bodyTags = inlineScriptTags(bodyScripts);
    html = insertBeforeCloseTag(html, "body", `${bodyTags}
`) ?? `${html}
${bodyTags}`;
  }
  return html;
}

// ../core/dist/generated/svg-selector-aliases-inline.js
var SVG_SELECTOR_ALIASES_IIFE = '"use strict";(()=>{function q(e){return e?/[\\w-]/.test(e)||e.charCodeAt(0)>=128:!1}function L(e){return e===" "||e==="	"||e===`\n`||e==="\\r"||e==="\\f"}var Y=/^[0-9a-fA-F]{1,6}/;function Z(e){let n=e>=55296&&e<=57343;return e===0||e>1114111||n?65533:e}function K(e,n){return e[n]==="\\r"&&e[n+1]===`\n`?n+2:L(e[n])?n+1:n}function T(e,n){let t=e[n+1];if(t===void 0||/[\\n\\r\\f]/.test(t))return null;let s=Y.exec(e.slice(n+1,n+7));if(!s)return{value:t,end:n+2};let r=Z(Number.parseInt(s[0],16));return{value:String.fromCodePoint(r),end:K(e,n+1+s[0].length)}}function ee(e,n){let t=r=>q(r)&&!/[0-9-]/.test(r),s=r=>e[r]==="\\\\"&&T(e,r)!==null;return e[n]==="-"?e[n+1]==="-"||t(e[n+1])||s(n+1):t(e[n])||s(n)}function C(e,n){let t=n;for(;e.startsWith("/*",t);){let s=e.indexOf("*/",t+2);t=s<0?e.length:s+2}return t}function I(e,n){let t=C(e,n);for(;L(e[t]);)t=C(e,t+1);return t}function y(e,n){if(!ee(e,n))return null;let t=n,s="";for(;t<e.length;){let r=e[t];if(r==="\\\\"){let i=T(e,t);if(!i)break;s+=i.value,t=i.end;continue}if(!q(r))break;s+=r,t+=1}return t===n?null:{value:s,end:t}}var $=45;function O(e){return e>=48&&e<=57}function ne(e){return e>=128||e===$||e===95||O(e)||e>=65&&e<=90||e>=97&&e<=122}function te(e,n){let t=e.charCodeAt(n);return t>=1&&t<=31||t===127?!0:O(t)?n===0||n===1&&e.charCodeAt(0)===$:!1}function x(e){let n="";for(let t=0;t<e.length;t+=1){let s=e.charCodeAt(t),r=e[t];s===0?n+="\\uFFFD":te(e,t)?n+=`\\\\${s.toString(16)} `:t===0&&e.length===1&&s===$?n+=`\\\\${r}`:ne(s)?n+=r:n+=`\\\\${r}`}return n}var A=-1,R=-2,M=/\\\\(?:[0-9a-fA-F]{1,6}(?:\\r\\n|[ \\t\\r\\n\\f])?|[\\s\\S])/y;function H(e){let n=e.length,t=new Int32Array(n+2).fill(A);for(let o=n-2;o>=0;o-=1)t[o]=e[o]==="*"&&e[o+1]==="/"?o:t[o+1];let s=o=>{let l=t[o+2];return l===A?A:l+2},r=(o,l,S)=>{let W=[],h=l,k;for(;;){if(h>=n){k=A;break}if(o[h]!==R){k=o[h];break}W.push(h);let w=S(h);if(typeof w!="number"){k=w[0];break}h=w}for(let w of W)o[w]=k;return k},i={\'"\':new Int32Array(n).fill(R),"\'":new Int32Array(n).fill(R)},a=(o,l)=>r(i[o],l,S=>e[S]===o?[S]:e[S]==="\\\\"?S+1<n?S+2:[A]:S+1),f=o=>{let l=a(e[o],o+1);return l===A?A:l+1},g=o=>{let l=e[o];return l==="/"&&e[o+1]==="*"?s(o):l===\'"\'||l==="\'"?f(o):l!=="\\\\"?o+1:o+1<n?o+2:A},m=new Int32Array(n).fill(R),p=o=>r(m,o,l=>{if(e[l]==="]")return[l];let S=g(l);return S===A?[A]:S}),c=o=>(M.lastIndex=o,M.test(e)?M.lastIndex:A),u=o=>{let l=p(o+1);return l===A?A:l+1},d=o=>{let l=e[o];return l==="/"?e[o+1]==="*"?s(o):A:l==="\\\\"?c(o):l===\'"\'||l==="\'"?f(o):l==="["?u(o):A},b=[];for(let o=0;o<n;){let l=d(o);l===A?o+=1:(b.push([o,l]),o=l)}return b}function U(e){let n=new Array(e.length).fill(!0);for(let[t,s]of H(e))n.fill(!1,t,s);return n}function j(e){let n=[];if(!e.includes("#"))return n;let t=U(e);for(let s=0;s<e.length;s+=1){if(!t[s]||e[s]!=="#")continue;let r=y(e,s+1);r&&(n.push(r.value),s=r.end-1)}return n}function V(e,n,t){if(n.length===0||!e.includes("#"))return e;let s=new Set(n),r=U(e),i="",a=0;for(;a<e.length;){let f=r[a]&&e[a]==="#"?y(e,a+1):null;f&&s.has(f.value)?(i+=t(f.value,e.slice(a,f.end)),a=f.end):(i+=e[a],a+=1)}return i}function re(e){let n="";for(let t=0;t<e.length;t+=1){if(e[t]==="\\\\"){let s=e[t+1];if(s!==void 0&&/[\\n\\r\\f]/.test(s)){t=K(e,t+1)-1;continue}let r=T(e,t);if(r){n+=r.value,t=r.end-1;continue}}n+=e[t]}return n}function F(e){return Array.from(e,n=>{let t=n.charCodeAt(0);return t===0?"\\uFFFD":t<32||t===127||n==="<"?`\\\\${t.toString(16)} `:n===\'"\'||n==="\\\\"?`\\\\${n}`:n}).join("")}function se(e,n){return e?{kind:"any"}:n===void 0?{kind:"none"}:{kind:"named",prefix:n}}function ie(e,n){return e[n]==="|"&&e[n+1]!=="="}function oe(e,n){let t=e[n]==="*",s=t?{value:"*",end:n+1}:y(e,n),r=C(e,s?.end??n);if(!ie(e,r))return t?null:s?{token:s,namespace:{kind:"none"}}:null;let i=y(e,C(e,r+1));return i?{token:i,namespace:se(t,s?.value)}:null}function ae(e){if(e[0]!=="[")return null;let n=I(e,1),t=oe(e,n);if(!t)return null;let{token:s,namespace:r}=t;return{name:s.value,rawName:e.slice(n,s.end),namespace:r,end:s.end}}function ue(e,n){let t=/^(?:"((?:\\\\[\\s\\S]|[^"\\\\])*)"|\'((?:\\\\[\\s\\S]|[^\'\\\\])*)\')/.exec(e.slice(n));return t?{value:re(t[1]??t[2]),end:n+t[0].length}:y(e,n)}function le(e,n){let t=I(e,n),s=y(e,t);if(s){if(!/^[is]$/i.test(s.value))return null;t=I(e,s.end)}return e[t]!=="]"||t!==e.length-1?null:{flag:s?.value}}function z(e){let n=ae(e);if(!n)return null;let t=I(e,n.end),r=["=","~=","|=","^=","$=","*="].find(f=>e.startsWith(f,t));if(!r)return null;let i=ue(e,I(e,t+r.length));if(!i)return null;let a=le(e,i.end);return a?{name:n.name,rawName:n.rawName,namespace:n.namespace,operator:r,value:i.value,flag:a.flag}:null}function _(e,n){let t="",s=0;for(let[r,i]of H(e))e[r]==="["&&(t+=e.slice(s,r)+n(e.slice(r,i)),s=i);return t+e.slice(s)}var fe="data-hf-svg-reference-aliases",v=e=>e.replace(/[A-Z]/g,n=>n.toLowerCase()),G=(e,n)=>JSON.stringify([v(e),n]),D=new WeakMap;function P(e,n,t){let s=e.get(n);s||e.set(n,s={all:[],lookups:new Map}),s.all.push(t)}function de(e,n){let{namespaceURI:t}=n;t===null&&P(e.unprefixed,v(n.name),n),P(e.anyNamespace,v(n.localName),n),P(e.inNamespace,G(n.localName,t),n)}function ge(e){let n=D.get(e);if(n)return n;n={everyRecordedId:new Set,renamedIdAlternatives:new Map,unprefixed:new Map,anyNamespace:new Map,inNamespace:new Map};let t=new Map,s=new Set;for(let r of e){if(r.name==="id"&&n.everyRecordedId.add(r.before),r.before===r.after)continue;let i=JSON.stringify([r.name,r.localName,r.namespaceURI,r.before,r.after]);if(s.has(i)||(s.add(i),de(n,r),r.name!=="id"))continue;let a=t.get(r.before);a||t.set(r.before,a=new Set([`#${x(r.before)}`])),a.add(`#${x(r.after)}`)}for(let[r,i]of t)n.renamedIdAlternatives.set(r,`:is(${[...i].join(", ")})`);return D.set(e,n),n}var me=e=>e,J=e=>e.split("").reverse().join(""),pe=/[ \\t\\r\\n\\f]+/;function Q(e,n,t){let s=e.lookups.get(n);if(s)return s;let r=e.all.map((i,a)=>[t(i.before),a]);return r.sort(([i],[a])=>i<a?-1:i>a?1:0),s={keys:r.map(([i])=>i),at:r.map(([,i])=>i)},e.lookups.set(n,s),s}function N({keys:e,at:n},t,s=!1){let r=0;for(let a=e.length;r<a;){let f=r+a>>>1;e[f]<t?r=f+1:a=f}let i=[];for(let a=r;a<e.length&&(s?e[a]===t:e[a].startsWith(t));a++)i.push(n[a]);return i}function be(e,n,t,s){let r=e.lookups.get(n);if(!r){r=new Map;for(let[i,a]of e.all.entries())for(let f of new Set(t(a.before).split(pe))){let g=r.get(f);g?g.push(i):r.set(f,[i])}e.lookups.set(n,r)}return r.get(s)??[]}var E=({entry:e,fold:n,id:t})=>Q(e,t("^="),n),Ae={"=":e=>N(E(e),e.value,!0),"^=":e=>N(E(e),e.value),"$=":({entry:e,value:n,fold:t,id:s})=>N(Q(e,s("$="),r=>J(t(r))),J(n)),"|=":e=>[...N(E(e),e.value,!0),...N(E(e),`${e.value}-`)],"~=":({entry:e,value:n,fold:t,id:s})=>be(e,s("~="),t,n),"*=":({entry:e,value:n,fold:t,chargeScan:s})=>e.all.flatMap((r,i)=>(s?.(r.before.length),t(r.before).includes(n)?[i]:[]))};function Se(e,{operator:n,value:t,flag:s},r){if(!t&&n!=="="&&n!=="|=")return[];let i=s?.toLowerCase()==="i",a=i?v:me,f=g=>i?`${g} i`:g;return Ae[n]({entry:e,value:a(t),fold:a,id:f,chargeScan:r})}function he(e,{name:n,namespace:t},s){if(t.kind==="none")return e.unprefixed.get(v(n));if(t.kind==="any")return e.anyNamespace.get(v(n));let r=s.get(t.prefix);return r===void 0?void 0:e.inNamespace.get(G(n,r))}function ye(e,n,t,s){let r=he(e,n,t);return r?Se(r,n,s).sort((i,a)=>i-a).map(i=>r.all[i]):[]}function B(e,n,t,s,r,i){let a=ge(t),f=c=>{let u=z(c);if(!u||u.namespace.kind==="named"!=(s!==void 0))return c;let{rawName:d,flag:b}=u,o=new Set([c]);for(let l of ye(a,u,s,i)){let S=`[${d}="${F(l.after)}"${b?` ${b}`:""}]`;o.has(S)||(r?.(S.length+(o.size===1?7:2)),o.add(S))}return o.size===1?c:`:is(${[...o].join(", ")})`};if(s)return _(e,f);let g=new Map(n.map(({id:c,replacement:u})=>[c,u])),m=j(e).filter(c=>g.has(c)||a.renamedIdAlternatives.has(c)),p=V(e,m,(c,u)=>{let d=g.get(c)??a.renamedIdAlternatives.get(c);return r?.(d.length-u.length),d});return _(p,f)}function ve(e,n,t=!0){let s=[],i=(t?[...e.querySelectorAll(`[${n}]`)]:[]).map(f=>f.getAttribute(n)),a=e.getAttribute?.(n);a&&i.unshift(a);for(let f of i){let g;try{g=JSON.parse(f)}catch{continue}if(!Array.isArray(g))continue;let m=g;for(let p of m){if(!ke(p))continue;let{name:c,localName:u,namespaceURI:d,before:b,after:o}=p;s.push({name:c,localName:u,namespaceURI:d,before:b,after:o})}}return s}function ke(e){if(!e||typeof e!="object")return!1;let{name:n,localName:t,namespaceURI:s,before:r,after:i}=e;return typeof n=="string"&&typeof t=="string"&&(s===null||typeof s=="string")&&typeof r=="string"&&typeof i=="string"}function we(e){let n=[],t=[],s=!1,r,i=new WeakMap,a=(m,p)=>{for(let c of m){if("selectorText"in c){let u=c,d=i.get(u),b=u.selectorText,o=d?.applied===b?d.authored:b,l=B(o,[],t,p);l!==b&&(u.selectorText=l),l===o?i.delete(u):i.set(u,{authored:o,applied:u.selectorText})}"cssRules"in c&&a(c.cssRules,p)}},f=()=>{if(t.length)for(let m of e.document.styleSheets){let p;try{p=m.cssRules}catch{continue}let c=new Map;for(let u of p){if(!("namespaceURI"in u))continue;let{prefix:d,namespaceURI:b}=u;d&&c.set(d,b||null)}c.size&&a(p,c)}},g={rewrite:(m,p=[])=>{if(typeof m!="string"||!m.includes("#")&&!m.includes("["))return m;let c=B(m,p.length?[...p,...n]:n,t);if(c!==m){if(!r){let u=e.document.createElement("div");r=u.matches.bind(u)}r(m)}return c},refresh(){t=ve(e.document,fe).filter(u=>u.before!==u.after);let m=new Set(t.filter(u=>u.name==="id").map(u=>u.before)),p=new Set;n=[];for(let u of e.document.querySelectorAll("[data-hf-authored-id][id]")){let d=u.getAttribute("data-hf-authored-id");if(!d||d===u.id||p.has(d)||m.has(d))continue;p.add(d);let b=F(d);n.push({id:d,replacement:`:is(#${x(d)}, [data-hf-authored-id="${b}"])`})}if(f(),s||!n.length&&!t.length)return;let c=e.Element.prototype;c.querySelector=new Proxy(c.querySelector,{apply(u,d,b){return Reflect.apply(u,d,[g.rewrite(b[0])])}}),c.querySelectorAll=new Proxy(c.querySelectorAll,{apply(u,d,b){return Reflect.apply(u,d,[g.rewrite(b[0])])}}),s=!0}};e.__hfSvgSelectorAliases=g,g.refresh()}function X(){let e=window;e.__hfSvgSelectorAliases||we(e)}X();})();\n';
function getSvgSelectorAliasesScript() {
  return SVG_SELECTOR_ALIASES_IIFE;
}

// ../core/dist/compiler/compositionScoping.js
import postcss from "postcss";

// ../core/dist/compiler/selectorIdTokens.js
function isNameChar(char) {
  if (!char)
    return false;
  return /[\w-]/.test(char) || char.charCodeAt(0) >= 128;
}
function isCssWhitespace(char) {
  return char === " " || char === "	" || char === "\n" || char === "\r" || char === "\f";
}
var HEX_ESCAPE_RE = /^[0-9a-fA-F]{1,6}/;
function sanitizeCodePoint(codePoint) {
  const isSurrogate = codePoint >= 55296 && codePoint <= 57343;
  return codePoint === 0 || codePoint > 1114111 || isSurrogate ? 65533 : codePoint;
}
function skipEscapeWhitespace(text, index) {
  if (text[index] === "\r" && text[index + 1] === "\n")
    return index + 2;
  return isCssWhitespace(text[index]) ? index + 1 : index;
}
function consumeCssEscape(text, index) {
  const next = text[index + 1];
  if (next === void 0 || /[\n\r\f]/.test(next))
    return null;
  const hex = HEX_ESCAPE_RE.exec(text.slice(index + 1, index + 7));
  if (!hex)
    return { value: next, end: index + 2 };
  const codePoint = sanitizeCodePoint(Number.parseInt(hex[0], 16));
  return {
    value: String.fromCodePoint(codePoint),
    end: skipEscapeWhitespace(text, index + 1 + hex[0].length)
  };
}
function startsCssIdentifier(text, start) {
  const isStart = (char) => isNameChar(char) && !/[0-9-]/.test(char);
  const escape = (index) => text[index] === "\\" && consumeCssEscape(text, index) !== null;
  if (text[start] === "-")
    return text[start + 1] === "-" || isStart(text[start + 1]) || escape(start + 1);
  return isStart(text[start]) || escape(start);
}
function skipCssComments(text, start) {
  let index = start;
  while (text.startsWith("/*", index)) {
    const end = text.indexOf("*/", index + 2);
    index = end < 0 ? text.length : end + 2;
  }
  return index;
}
function skipCssTrivia(text, start) {
  let index = skipCssComments(text, start);
  while (isCssWhitespace(text[index]))
    index = skipCssComments(text, index + 1);
  return index;
}
function decodeCssIdentifierAt(text, start) {
  if (!startsCssIdentifier(text, start))
    return null;
  let index = start;
  let value = "";
  while (index < text.length) {
    const char = text[index];
    if (char === "\\") {
      const escape = consumeCssEscape(text, index);
      if (!escape)
        break;
      value += escape.value;
      index = escape.end;
      continue;
    }
    if (!isNameChar(char))
      break;
    value += char;
    index += 1;
  }
  return index === start ? null : { value, end: index };
}
var CODE_UNIT_HYPHEN = 45;
function isDigitCodeUnit(codeUnit) {
  return codeUnit >= 48 && codeUnit <= 57;
}
function isPlainNameCodeUnit(codeUnit) {
  return codeUnit >= 128 || codeUnit === CODE_UNIT_HYPHEN || codeUnit === 95 || isDigitCodeUnit(codeUnit) || codeUnit >= 65 && codeUnit <= 90 || codeUnit >= 97 && codeUnit <= 122;
}
function needsHexEscape(value, index) {
  const codeUnit = value.charCodeAt(index);
  if (codeUnit >= 1 && codeUnit <= 31 || codeUnit === 127)
    return true;
  if (!isDigitCodeUnit(codeUnit))
    return false;
  return index === 0 || index === 1 && value.charCodeAt(0) === CODE_UNIT_HYPHEN;
}
function escapeCssIdentifier(value) {
  let result = "";
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index);
    const char = value[index];
    if (codeUnit === 0)
      result += "\uFFFD";
    else if (needsHexEscape(value, index))
      result += `\\${codeUnit.toString(16)} `;
    else if (index === 0 && value.length === 1 && codeUnit === CODE_UNIT_HYPHEN)
      result += `\\${char}`;
    else if (isPlainNameCodeUnit(codeUnit))
      result += char;
    else
      result += `\\${char}`;
  }
  return result;
}
var NO_MATCH = -1;
var UNKNOWN = -2;
var ESCAPE_AT = /\\(?:[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?|[\s\S])/y;
function guardedSelectorSegments(selector) {
  const n = selector.length;
  const commentClose = new Int32Array(n + 2).fill(NO_MATCH);
  for (let i = n - 2; i >= 0; i -= 1) {
    commentClose[i] = selector[i] === "*" && selector[i + 1] === "/" ? i : commentClose[i + 1];
  }
  const commentEnd = (start) => {
    const close = commentClose[start + 2];
    return close === NO_MATCH ? NO_MATCH : close + 2;
  };
  const walk = (memo, from, step) => {
    const passed = [];
    let i = from;
    let found;
    for (; ; ) {
      if (i >= n) {
        found = NO_MATCH;
        break;
      }
      if (memo[i] !== UNKNOWN) {
        found = memo[i];
        break;
      }
      passed.push(i);
      const next = step(i);
      if (typeof next !== "number") {
        found = next[0];
        break;
      }
      i = next;
    }
    for (const at of passed)
      memo[at] = found;
    return found;
  };
  const quoteClose = { '"': new Int32Array(n).fill(UNKNOWN), "'": new Int32Array(n).fill(UNKNOWN) };
  const closeQuote = (quote, from) => walk(quoteClose[quote], from, (i) => {
    if (selector[i] === quote)
      return [i];
    if (selector[i] === "\\")
      return i + 1 < n ? i + 2 : [NO_MATCH];
    return i + 1;
  });
  const quoteEnd = (start) => {
    const close = closeQuote(selector[start], start + 1);
    return close === NO_MATCH ? NO_MATCH : close + 1;
  };
  const bracketTokenEnd = (i) => {
    const char = selector[i];
    if (char === "/" && selector[i + 1] === "*")
      return commentEnd(i);
    if (char === '"' || char === "'")
      return quoteEnd(i);
    if (char !== "\\")
      return i + 1;
    return i + 1 < n ? i + 2 : NO_MATCH;
  };
  const bracketClose = new Int32Array(n).fill(UNKNOWN);
  const closeBracket = (from) => walk(bracketClose, from, (i) => {
    if (selector[i] === "]")
      return [i];
    const end = bracketTokenEnd(i);
    return end === NO_MATCH ? [NO_MATCH] : end;
  });
  const escapeEnd = (start) => {
    ESCAPE_AT.lastIndex = start;
    return ESCAPE_AT.test(selector) ? ESCAPE_AT.lastIndex : NO_MATCH;
  };
  const bracketEnd = (start) => {
    const close = closeBracket(start + 1);
    return close === NO_MATCH ? NO_MATCH : close + 1;
  };
  const segmentEnd = (start) => {
    const char = selector[start];
    if (char === "/")
      return selector[start + 1] === "*" ? commentEnd(start) : NO_MATCH;
    if (char === "\\")
      return escapeEnd(start);
    if (char === '"' || char === "'")
      return quoteEnd(start);
    return char === "[" ? bracketEnd(start) : NO_MATCH;
  };
  const segments = [];
  for (let start = 0; start < n; ) {
    const end = segmentEnd(start);
    if (end === NO_MATCH) {
      start += 1;
    } else {
      segments.push([start, end]);
      start = end;
    }
  }
  return segments;
}
function markUnguardedOffsets(selector) {
  const mask = new Array(selector.length).fill(true);
  for (const [start, end] of guardedSelectorSegments(selector))
    mask.fill(false, start, end);
  return mask;
}
function selectorIdTokens(selector) {
  const ids = [];
  if (!selector.includes("#"))
    return ids;
  const unguarded = markUnguardedOffsets(selector);
  for (let index = 0; index < selector.length; index += 1) {
    if (!unguarded[index] || selector[index] !== "#")
      continue;
    const token = decodeCssIdentifierAt(selector, index + 1);
    if (!token)
      continue;
    ids.push(token.value);
    index = token.end - 1;
  }
  return ids;
}
function replaceSelectorIdTokens(selector, candidateIds, resolveReplacement) {
  if (candidateIds.length === 0 || !selector.includes("#"))
    return selector;
  const candidates = new Set(candidateIds);
  const unguarded = markUnguardedOffsets(selector);
  let result = "";
  let index = 0;
  while (index < selector.length) {
    const token = unguarded[index] && selector[index] === "#" ? decodeCssIdentifierAt(selector, index + 1) : null;
    if (token && candidates.has(token.value)) {
      result += resolveReplacement(token.value, selector.slice(index, token.end));
      index = token.end;
    } else {
      result += selector[index];
      index += 1;
    }
  }
  return result;
}
function decodeCssString(value) {
  let result = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === "\\") {
      const next = value[index + 1];
      if (next !== void 0 && /[\n\r\f]/.test(next)) {
        index = skipEscapeWhitespace(value, index + 1) - 1;
        continue;
      }
      const escaped = consumeCssEscape(value, index);
      if (escaped) {
        result += escaped.value;
        index = escaped.end - 1;
        continue;
      }
    }
    result += value[index];
  }
  return result;
}
function escapeCssAttributeValue(value) {
  return Array.from(value, (char) => {
    const code = char.charCodeAt(0);
    if (code === 0)
      return "\uFFFD";
    if (code < 32 || code === 127 || char === "<")
      return `\\${code.toString(16)} `;
    return char === '"' || char === "\\" ? `\\${char}` : char;
  }).join("");
}
function attributeNamespace(wildcard, prefix) {
  if (wildcard)
    return { kind: "any" };
  return prefix === void 0 ? { kind: "none" } : { kind: "named", prefix };
}
function isNamespaceSeparator(text, offset) {
  return text[offset] === "|" && text[offset + 1] !== "=";
}
function readQualifiedAttributeName(text, start) {
  const wildcard = text[start] === "*";
  const first = wildcard ? { value: "*", end: start + 1 } : decodeCssIdentifierAt(text, start);
  const separator = skipCssComments(text, first?.end ?? start);
  if (!isNamespaceSeparator(text, separator)) {
    if (wildcard)
      return null;
    return first ? { token: first, namespace: { kind: "none" } } : null;
  }
  const token = decodeCssIdentifierAt(text, skipCssComments(text, separator + 1));
  if (!token)
    return null;
  return { token, namespace: attributeNamespace(wildcard, first?.value) };
}
function readAttributeName(predicate) {
  if (predicate[0] !== "[")
    return null;
  const start = skipCssTrivia(predicate, 1);
  const qualified = readQualifiedAttributeName(predicate, start);
  if (!qualified)
    return null;
  const { token, namespace } = qualified;
  return {
    name: token.value,
    rawName: predicate.slice(start, token.end),
    namespace,
    end: token.end
  };
}
function readAttributeValue(predicate, start) {
  const quoted = /^(?:"((?:\\[\s\S]|[^"\\])*)"|'((?:\\[\s\S]|[^'\\])*)')/.exec(predicate.slice(start));
  if (quoted)
    return { value: decodeCssString(quoted[1] ?? quoted[2]), end: start + quoted[0].length };
  return decodeCssIdentifierAt(predicate, start);
}
function readAttributeEnding(predicate, start) {
  let offset = skipCssTrivia(predicate, start);
  const token = decodeCssIdentifierAt(predicate, offset);
  if (token) {
    if (!/^[is]$/i.test(token.value))
      return null;
    offset = skipCssTrivia(predicate, token.end);
  }
  if (predicate[offset] !== "]" || offset !== predicate.length - 1)
    return null;
  return { flag: token?.value };
}
function parseAttributeSelector(predicate) {
  const name = readAttributeName(predicate);
  if (!name)
    return null;
  const offset = skipCssTrivia(predicate, name.end);
  const operators = ["=", "~=", "|=", "^=", "$=", "*="];
  const operator = operators.find((candidate) => predicate.startsWith(candidate, offset));
  if (!operator)
    return null;
  const value = readAttributeValue(predicate, skipCssTrivia(predicate, offset + operator.length));
  if (!value)
    return null;
  const ending = readAttributeEnding(predicate, value.end);
  if (!ending)
    return null;
  return {
    name: name.name,
    rawName: name.rawName,
    namespace: name.namespace,
    operator,
    value: value.value,
    flag: ending.flag
  };
}
function replaceSelectorAttributeTokens(selector, rewrite) {
  let result = "";
  let copied = 0;
  for (const [start, end] of guardedSelectorSegments(selector)) {
    if (selector[start] !== "[")
      continue;
    result += selector.slice(copied, start) + rewrite(selector.slice(start, end));
    copied = end;
  }
  return result + selector.slice(copied);
}

// ../core/dist/sceneParts.js
var SCENE_PART_ATTR = "data-hf-scene";
var SCENE_PARTS_META = "hf-scene-parts";
var SCENE_FONTS_ATTR = "data-hf-scene-fonts";
var SCENE_NO_SWAP_ATTR = "data-hf-scene-no-swap";

// ../core/dist/compiler/compositionScoping.js
var AUTHORED_ROOT_ID_ATTR = "data-hf-authored-id";
var INNER_ROOT_ATTR = "data-hf-inner-root";
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function escapeCssAttributeValue2(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/</g, "\\3c ");
}
function getAuthoredRootIdSelectorForms(authoredRootId) {
  const trimmed = authoredRootId.trim();
  if (!trimmed)
    return [];
  return Array.from(/* @__PURE__ */ new Set([trimmed, escapeCssIdentifier(trimmed)])).filter(Boolean);
}
function replaceAuthoredRootIdSelectors(selector, authoredRootId, replacement) {
  const forms = getAuthoredRootIdSelectorForms(authoredRootId);
  return replaceSelectorIdTokens(selector, forms, () => replacement);
}
function normalizeAuthoredRootIdSelector(selector, authoredRootId) {
  const trimmed = authoredRootId?.trim();
  if (!trimmed)
    return selector;
  return replaceAuthoredRootIdSelectors(selector, trimmed, `[${AUTHORED_ROOT_ID_ATTR}="${escapeCssAttributeValue2(trimmed)}"]`);
}
function compositionBoxSelector(scope) {
  return `${scope}:not(:has([${INNER_ROOT_ATTR}])), ${scope} > [${INNER_ROOT_ATTR}]`;
}
function dropRootCompositionIdAttr(selector, authoredRootId, compositionId) {
  const trimmed = authoredRootId?.trim();
  if (!trimmed)
    return selector;
  const authored = escapeRegExp(`[${AUTHORED_ROOT_ID_ATTR}="${escapeCssAttributeValue2(trimmed)}"]`);
  const quotedCompId = escapeRegExp(compositionId);
  const comp = String.raw`\[\s*data-composition-id\s*=\s*(?:"${quotedCompId}"|'${quotedCompId}')\s*\]`;
  return selector.replace(new RegExp(`(${authored})${comp}|${comp}(${authored})`, "g"), "$1$2");
}
function scopeSelector(selector, scope, compositionId, authoredRootId, compoundAuthoredRoot, scopeRootSelectors) {
  const authored = normalizeAuthoredRootIdSelector(selector, authoredRootId);
  const wrapperAlone = dropRootCompositionIdAttr(authored, authoredRootId, compositionId);
  const scopeOnce = (text) => scopeSelectorOnce(text, scope, compositionId, authoredRootId, compoundAuthoredRoot, scopeRootSelectors);
  if (wrapperAlone === authored)
    return scopeOnce(selector);
  return `${scopeOnce(authored).trim()}, ${scopeOnce(wrapperAlone).trim()}`;
}
function scopeSelectorOnce(selector, scope, compositionId, authoredRootId, compoundAuthoredRoot, scopeRootSelectors) {
  const selectorWithoutAuthoredRootId = normalizeAuthoredRootIdSelector(selector, authoredRootId);
  const selectorWithoutRootTiming = normalizeCompositionRootSelector(selectorWithoutAuthoredRootId, scope, compositionId);
  const trimmed = selectorWithoutRootTiming.trim();
  if (!trimmed)
    return selector;
  if (trimmed === "*")
    return selector;
  if (/^(html|body|:root)$/i.test(trimmed)) {
    return scopeRootSelectors ? compositionBoxSelector(scope) : selector;
  }
  const compositionIdPattern = new RegExp(`\\[\\s*data-composition-id\\s*[\\^\\*\\$]?=\\s*(["'])${escapeRegExp(compositionId)}\\1\\s*\\]`, "g");
  if (compositionIdPattern.test(trimmed)) {
    const isRootBoxSelector = trimmed.replace(compositionIdPattern, "").trim() === "";
    if (isRootBoxSelector) {
      return compositionBoxSelector(scope);
    }
    return selectorWithoutRootTiming.replace(compositionIdPattern, () => scope);
  }
  const leading = selectorWithoutRootTiming.match(/^\s*/)?.[0] ?? "";
  const trailing = selectorWithoutRootTiming.match(/\s*$/)?.[0] ?? "";
  if (compoundAuthoredRoot) {
    const authoredRootAttr = authoredRootId ? `[${AUTHORED_ROOT_ID_ATTR}="${escapeCssAttributeValue2(authoredRootId)}"]` : null;
    if (authoredRootAttr && trimmed.startsWith(authoredRootAttr)) {
      const rest = trimmed.slice(authoredRootAttr.length);
      return `${leading}${scope}${authoredRootAttr}${rest}${trailing}`;
    }
  }
  return `${leading}${scope} ${trimmed}${trailing}`;
}
function normalizeCompositionRootSelector(selector, scope, compositionId) {
  const quotedCompId = escapeRegExp(compositionId);
  const compAttr = String.raw`\[\s*data-composition-id\s*=\s*(?:"${quotedCompId}"|'${quotedCompId}')\s*\]`;
  const timingAttr = String.raw`\s*\[\s*data-(?:start|duration)\s*=\s*(?:"[^"]*"|'[^']*')\s*\]`;
  return selector.replace(new RegExp(`${compAttr}(?:${timingAttr})+`, "g"), () => scope).replace(new RegExp(`(?:${timingAttr})+${compAttr}`, "g"), () => scope);
}
var GLOBAL_AT_RULES = /* @__PURE__ */ new Set(["keyframes", "-webkit-keyframes", "font-face"]);
function isAtRuleNode(node) {
  return node?.type === "atrule";
}
function isInsideGlobalAtRule(rule) {
  let current = rule.parent;
  while (current) {
    if (isAtRuleNode(current) && GLOBAL_AT_RULES.has(current.name.toLowerCase())) {
      return true;
    }
    current = current.parent;
  }
  return false;
}
function isNestedInsideAnotherRule(rule) {
  let current = rule.parent;
  while (current) {
    if (current.type === "rule")
      return true;
    current = current.parent;
  }
  return false;
}
function scopeCssToComposition(css, compositionId, scopeSelectorOverride, authoredRootId, options) {
  const trimmedCompositionId = compositionId.trim();
  if (!css || !trimmedCompositionId)
    return css;
  const scope = scopeSelectorOverride || `[data-composition-id="${escapeCssAttributeValue2(trimmedCompositionId)}"]`;
  const root = parseCss(css);
  return root ? scopeParsedCss(root, css.length, scope, trimmedCompositionId, authoredRootId, options) : "";
}
function scopedSelectorsBound(selectors, scope, authoredRootId) {
  const authoredAttribute = 26 + 2 * (authoredRootId?.trim().length ?? 0);
  let bound = 0;
  for (const selector of selectors) {
    const mentions = selector.split("data-composition-id").length - 1;
    const hashes = selector.split("#").length - 1;
    const form = selector.length + hashes * authoredAttribute + (mentions + 2) * scope.length + 64;
    bound += 2 * form + 2;
  }
  return bound;
}
function parseCss(css) {
  try {
    return postcss.parse(css);
  } catch {
    return null;
  }
}
function forEachScopedRule(root, visit) {
  root.walkRules((rule) => {
    if (isInsideGlobalAtRule(rule))
      return;
    if (isNestedInsideAnotherRule(rule))
      return;
    visit(rule);
  });
}
function scopeParsedCss(root, cssLength, scope, compositionId, authoredRootId, options) {
  const charge = options?.charge;
  charge?.(cssLength);
  forEachScopedRule(root, (rule) => {
    const authored = rule.selector.length;
    const selectors = rule.selectors;
    const separator = selectors.length > 1 ? rule.selector.match(/,\s*/)?.[0].length ?? 1 : 0;
    const reserved = charge ? scopedSelectorsBound(selectors, scope, authoredRootId) + (selectors.length - 1) * separator : 0;
    charge?.(reserved);
    rule.selectors = selectors.map((selector) => scopeSelector(selector, scope, compositionId, authoredRootId, options?.compoundAuthoredRoot, options?.scopeRootSelectors));
    charge?.(rule.selector.length - authored - reserved);
  });
  return root.toResult({ map: false }).css;
}
var PLACEHOLDER_ID = "hf-scope-placeholder";
var PLACEHOLDER_SCOPE = `[data-composition-id="${PLACEHOLDER_ID}"]`;
var PLAIN_ID = /^[\w.:-]+$/;
var PLAIN_SCOPE = /^\[data-composition-id="([\w.:-]+)"\]$/;
function createCompositionCssScoper() {
  const templates = /* @__PURE__ */ new Map();
  return (css, compositionId, scopeSelectorOverride, authoredRootId, options) => {
    const trimmedId = compositionId.trim();
    const scope = scopeSelectorOverride ?? "";
    const scopeId = PLAIN_SCOPE.exec(scope)?.[1];
    if (!scopeId || scopeId === trimmedId || !PLAIN_ID.test(trimmedId) || trimmedId === PLACEHOLDER_ID)
      return scopeCssToComposition(css, compositionId, scopeSelectorOverride, authoredRootId, options);
    const key = JSON.stringify([
      trimmedId,
      authoredRootId ?? null,
      Boolean(options?.compoundAuthoredRoot),
      Boolean(options?.scopeRootSelectors),
      css
    ]);
    let template = templates.get(key);
    if (template === void 0) {
      template = scopeTemplate(css, trimmedId, authoredRootId, options);
      templates.set(key, template);
    }
    if (template === null) {
      return scopeCssToComposition(css, compositionId, scopeSelectorOverride, authoredRootId, options);
    }
    const pieces = template.split(PLACEHOLDER_SCOPE);
    options?.charge?.(template.length + (pieces.length - 1) * (scope.length - PLACEHOLDER_SCOPE.length));
    return pieces.join(scope);
  };
}
function scopeTemplate(css, compositionId, authoredRootId, options) {
  if (css.includes(PLACEHOLDER_SCOPE))
    return null;
  if (!css)
    return css;
  const root = parseCss(css);
  if (!root)
    return "";
  let rawSelector = false;
  forEachScopedRule(root, (rule) => {
    rawSelector ||= Boolean(rule.raws.selector);
  });
  return rawSelector ? null : (
    // The cached template stays in memory for the render, so it is charged as well as each join.
    scopeParsedCss(root, css.length, PLACEHOLDER_SCOPE, compositionId, authoredRootId, options)
  );
}
function isFontFaceAtRule(node) {
  return node.type === "atrule" && node.name.toLowerCase() === "font-face";
}
function fontFaceKey(atRule) {
  const decls = [];
  atRule.walkDecls((decl) => {
    const value = decl.value.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\s+/g, (_m, str) => str ?? " ");
    decls.push(`${decl.prop.trim().toLowerCase()}:${value.trim()}${decl.important ? "!important" : ""}`);
  });
  return decls.join(";");
}
var dedupeFontFaceRules = (styleTexts) => dropFontFaces(styleTexts);
function hoistFontFaceRules(styleTexts) {
  const faces = [];
  return { styles: dropFontFaces(styleTexts, faces), faces };
}
function dropFontFaces(styleTexts, hoisted) {
  const seen = /* @__PURE__ */ new Set();
  return [...styleTexts].reverse().map((css) => {
    if (!css || !/@font-face/i.test(css))
      return css;
    let root;
    try {
      root = postcss.parse(css);
    } catch {
      return css;
    }
    let changed = false;
    for (const node of [...root.nodes ?? []].reverse()) {
      if (!isFontFaceAtRule(node))
        continue;
      const key = fontFaceKey(node);
      if (!seen.has(key)) {
        seen.add(key);
        if (!hoisted)
          continue;
        hoisted.unshift(node.toString());
      }
      node.remove();
      changed = true;
    }
    return changed ? root.toResult({ map: false }).css : css;
  }).reverse();
}
function jsonScriptLiteral(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
var SCOPED_HYPERFRAMES_EXPRESSION = `!__hfBaseHyperframes
    ? __hfBaseHyperframes
    : Object.assign({}, __hfBaseHyperframes, {
        assetUrl: function(path) {
          var page = window.document.baseURI;
          return new URL(path, __hfCompositionSrc ? new URL(__hfCompositionSrc, page) : page).href;
        },
        getVariables: function() {
          var byComp = window.__hfVariablesByComp;
          var scoped = byComp && __hfTimelineCompId ? byComp[__hfTimelineCompId] : null;
          return scoped ? Object.assign({}, scoped) : {};
        },
      })`;
var AUTHORED_SOURCE_BEGIN = "/*hf-authored-begin*/";
var AUTHORED_SOURCE_END = "/*hf-authored-end*/";
function scopedModulePrelude(timelineCompositionId, compositionSrc) {
  return `const __hyperframes = (function(__hfBaseHyperframes, __hfTimelineCompId, __hfCompositionSrc) {
  return ${SCOPED_HYPERFRAMES_EXPRESSION};
})(window.__hyperframes, ${jsonScriptLiteral(timelineCompositionId)}, ${jsonScriptLiteral(compositionSrc?.trim() || null)});
${wrapScopedCompositionScript("", timelineCompositionId)}
`;
}
function wrapScopedCompositionScript(source, compositionId, errorLabel = "[HyperFrames] composition script error:", scopeSelectorOverride, timelineCompositionId = compositionId, authoredRootId, compositionSrc) {
  const compositionIdLiteral = jsonScriptLiteral(compositionId);
  const timelineCompositionIdLiteral = jsonScriptLiteral(timelineCompositionId);
  const errorLabelLiteral = jsonScriptLiteral(errorLabel);
  const escapedCompositionId = escapeRegExp(compositionId);
  const authoredRootIdLiteral = jsonScriptLiteral(authoredRootId?.trim() || null);
  const scopeSelectorLiteral = jsonScriptLiteral(scopeSelectorOverride ?? null);
  const rootSelectorPatternLiteral = jsonScriptLiteral(String.raw`\[\s*data-composition-id\s*=\s*(?:"${escapedCompositionId}"|'${escapedCompositionId}')\s*\]`);
  const timelineRootSelectorPatternLiteral = jsonScriptLiteral(String.raw`\[\s*data-composition-id\s*=\s*(?:"${escapeRegExp(timelineCompositionId)}"|'${escapeRegExp(timelineCompositionId)}')\s*\]`);
  const timingSelectorPatternLiteral = jsonScriptLiteral(String.raw`\s*\[\s*data-(?:start|duration)\s*=\s*(?:"[^"]*"|'[^']*')\s*\]`);
  const aliasInstallerOutsideAuthoredStrictness = `(function(){ ${getSvgSelectorAliasesScript()} })();`;
  return `(function(){
  ${aliasInstallerOutsideAuthoredStrictness}
  var __hfCompId = ${compositionIdLiteral};
  var __hfTimelineCompId = ${timelineCompositionIdLiteral};
  var __hfErrorLabel = ${errorLabelLiteral};
  var __hfAuthoredRootId = ${authoredRootIdLiteral};
  var __hfCompositionSrc = ${jsonScriptLiteral(compositionSrc?.trim() || null)};
  var __hfAuthoredRootAttr = ${jsonScriptLiteral(AUTHORED_ROOT_ID_ATTR)};
  var __hfEscapeAttr = function(value) {
    return (value + "").replace(/\\\\/g, "\\\\\\\\").replace(/"/g, "\\\\\\"");
  };
  var __hfRootSelector = ${scopeSelectorLiteral} || (__hfCompId
    ? '[data-composition-id="' + __hfEscapeAttr(__hfCompId) + '"]'
    : "");
  var __hfRoot = null;
  var __hfRootSelectorPattern = ${rootSelectorPatternLiteral};
  var __hfTimelineRootSelectorPattern = ${timelineRootSelectorPatternLiteral};
  var __hfTimingSelectorPattern = ${timingSelectorPatternLiteral};
  var __hfAuthoredRootSelector = __hfAuthoredRootId
    ? "[" + __hfAuthoredRootAttr + '="' + __hfEscapeAttr(__hfAuthoredRootId) + '"]'
    : "";
  var __hfAuthoredRootEntries = __hfAuthoredRootSelector
    ? [{ id: __hfAuthoredRootId, replacement: __hfAuthoredRootSelector }]
    : [];
  var __hfRootSelectorText = function() { return __hfRootSelector; };
  var __hfNormalizeSelector = function(selector) {
    if (!__hfCompId || typeof selector !== "string") return selector;
    var normalized = selector
      .replace(new RegExp(__hfRootSelectorPattern + '(?:' + __hfTimingSelectorPattern + ')+', 'g'), __hfRootSelectorText)
      .replace(new RegExp('(?:' + __hfTimingSelectorPattern + ')+' + __hfRootSelectorPattern, 'g'), __hfRootSelectorText)
      .replace(new RegExp(__hfRootSelectorPattern, 'g'), __hfRootSelectorText);
    if (__hfTimelineCompId !== __hfCompId) {
      normalized = normalized.replace(new RegExp(__hfTimelineRootSelectorPattern, 'g'), __hfRootSelectorText);
    }
    return window.__hfSvgSelectorAliases.rewrite(normalized, __hfAuthoredRootEntries);
  };
  var __hfFindRoot = function() {
    if (!__hfRoot && __hfRootSelector) {
      __hfRoot = window.document.querySelector(__hfRootSelector);
    }
    return __hfRoot;
  };
  var __hfContains = function(node) {
    var root = __hfFindRoot();
    return !root || node === root || root.contains(node);
  };
  var __hfQueryAll = function(selector) {
    var root = __hfFindRoot();
    if (!root || typeof selector !== "string") {
      return window.document.querySelectorAll(selector);
    }
    return Array.prototype.filter.call(window.document.querySelectorAll(__hfNormalizeSelector(selector)), function(node) {
      return __hfContains(node);
    });
  };
  var __hfQueryOne = function(selector) {
    var matches = __hfQueryAll(selector);
    return matches[0] || null;
  };
  var __hfGetElementById = function(id) {
    var found = window.document.getElementById(id);
    if (found && __hfContains(found)) return found;
    var root = __hfFindRoot();
    if (!root) return found || null;
    var idValue = id + "";
    if (__hfAuthoredRootId && __hfAuthoredRootId === idValue && root.getAttribute && root.getAttribute(__hfAuthoredRootAttr) === idValue) {
      return root;
    }
    if (root.id === idValue) return root;
    if (typeof root.querySelector !== "function") return null;
    try {
      var authoredRootMatch = root.querySelector('[' + __hfAuthoredRootAttr + '="' + __hfEscapeAttr(idValue) + '"]');
      if (authoredRootMatch) return authoredRootMatch;
    } catch {}
    if (typeof CSS !== "undefined" && CSS && typeof CSS.escape === "function") {
      try {
        return root.querySelector("#" + CSS.escape(idValue)) || null;
      } catch {}
    }
    try {
      return root.querySelector('[id="' + __hfEscapeAttr(idValue) + '"]') || null;
    } catch {}
    return null;
  };
  var __hfScopedDocument = typeof Proxy === "function"
    ? new Proxy(window.document, {
        get: function(target, prop, receiver) {
          if (prop === "querySelector") return __hfQueryOne;
          if (prop === "querySelectorAll") return __hfQueryAll;
          if (prop === "getElementById") return __hfGetElementById;
          var value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      })
    : window.document;
  var __hfTimelineRegistryProxy = null;
  var __hfGetTimelineRegistry = function() {
    window.__timelines = window.__timelines || {};
    if (!__hfCompId || __hfCompId === __hfTimelineCompId || typeof Proxy !== "function") {
      return window.__timelines;
    }
    if (!__hfTimelineRegistryProxy) {
      __hfTimelineRegistryProxy = new Proxy(window.__timelines, {
        get: function(target, prop, receiver) {
          if (prop !== __hfCompId) {
            return Reflect.get(target, prop, target);
          }
          var runtimeValue = Reflect.get(target, __hfTimelineCompId, target);
          return runtimeValue === undefined ? Reflect.get(target, prop, target) : runtimeValue;
        },
        set: function(target, prop, value, receiver) {
          if (prop !== __hfCompId) {
            return Reflect.set(target, prop, value, target);
          }
          // The authored node remains in the compiled DOM when its local id
          // differs from the runtime mount id, so readiness legitimately sees
          // both compositions. Publish the same timeline under both identities,
          // unless another mount of the same file already owns the authored one.
          var authoredValue = Reflect.get(target, __hfCompId, target);
          var ownsAuthored =
            authoredValue === undefined ||
            authoredValue === Reflect.get(target, __hfTimelineCompId, target);
          var runtimeSet = Reflect.set(target, __hfTimelineCompId, value, target);
          if (!ownsAuthored) return runtimeSet;
          return Reflect.set(target, __hfCompId, value, target) && runtimeSet;
        },
      });
    }
    return __hfTimelineRegistryProxy;
  };
  var __hfScopedWindow = typeof Proxy === "function"
    ? new Proxy(window, {
        get: function(target, prop, receiver) {
          if (prop === "__timelines") return __hfGetTimelineRegistry();
          // Inside a sub-composition, __hyperframes is passed as a bare script
          // param bound to the SCOPED variant (per-comp getVariables). But
          // authors routinely write the documented window.__hyperframes.
          // getVariables() form, which would otherwise fall through to the host
          // page's base __hyperframes and return the WRONG (or empty) variables
          // for this instance. Route it to the scoped variant too so both
          // spellings resolve to this composition's own variables.
          // (__hfScopedHyperframes is a hoisted var assigned below, before any
          // sub-comp script -- the only code that reads this -- runs.)
          if (prop === "__hyperframes") return __hfScopedHyperframes;
          // Native window methods must stay bound to the real window. Handed
          // back unbound, "this" at call time is this Proxy and Chrome rejects
          // it with "Illegal invocation", which broke window.addEventListener,
          // setTimeout, matchMedia and getComputedStyle inside every
          // sub-composition -- including the window.addEventListener("hf-seek",
          // ...) form the Three.js and TypeGPU adapters document. The sibling
          // document and gsap proxies here already bind.
          //
          // Only bind non-constructors. Function.prototype.bind drops static
          // members, so binding a class exposed on window (window.Texts and
          // friends) would silently strip its statics. Built-in methods have
          // no .prototype; classes and constructor functions do.
          var value = Reflect.get(target, prop, target);
          return typeof value === "function" && value.prototype === undefined
            ? value.bind(target)
            : value;
        },
        set: function(target, prop, value, receiver) {
          if (prop === "__timelines") {
            // Common authoring boilerplate assigns the registry back to
            // itself (window.__timelines = window.__timelines || {}). The
            // getter above returns our proxy; do not replace the canonical
            // registry with that proxy or later wrappers will stack proxies.
            if (value === __hfTimelineRegistryProxy) return true;
            target.__timelines = value || {};
            __hfTimelineRegistryProxy = null;
            return true;
          }
          return Reflect.set(target, prop, value, target);
        },
      })
    : window;
  var __hfResolveGsapTarget = function(target) {
    if (typeof target !== "string" && !Array.isArray(target)) return target;
    var resolved = typeof target === "string" ? __hfQueryAll(target) : target.reduce(function(resolved, item) {
      if (typeof item === "string") {
        return resolved.concat(Array.prototype.slice.call(__hfQueryAll(item)));
      }
      resolved.push(item);
      return resolved;
    }, []);
    if (!resolved.length) {
      // GSAP warns "GSAP target " + targets + " not found"; a bare empty match list prints an
      // empty name. Keep the authored selector as the text while still targeting nothing here.
      var originalTarget = String(target);
      resolved = [];
      resolved.toString = function() { return originalTarget; };
    }
    return resolved;
  };
  var __hfScopeTimeline = function(timeline) {
    if (!timeline || timeline.__hfScopedCompositionRoot === __hfFindRoot()) return timeline;
    ["to", "from", "fromTo", "set"].forEach(function(method) {
      var original = timeline[method];
      if (typeof original !== "function") return;
      timeline[method] = function(target) {
        var args = Array.prototype.slice.call(arguments);
        args[0] = __hfResolveGsapTarget(target);
        return original.apply(timeline, args);
      };
    });
    try {
      Object.defineProperty(timeline, "__hfScopedCompositionRoot", {
        value: __hfFindRoot(),
        configurable: true,
      });
    } catch {
      // Best-effort: timelines coming from user code may have a frozen target
      // or a non-extensible defineProperty path. Swallow \u2014 the scoped root
      // is an enrichment, not a correctness invariant for playback.
    }
    return timeline;
  };
  var __hfBaseGsap = typeof gsap === "undefined" ? window.gsap : gsap;
  var __hfScopedGsap = !__hfBaseGsap || typeof Proxy !== "function"
    ? __hfBaseGsap
    : new Proxy(__hfBaseGsap, {
        get: function(target, prop, receiver) {
          if (prop === "timeline") {
            return function() {
              return __hfScopeTimeline(target.timeline.apply(target, arguments));
            };
          }
          if (prop === "to" || prop === "from" || prop === "fromTo" || prop === "set") {
            return function(firstArg) {
              var args = Array.prototype.slice.call(arguments);
              args[0] = __hfResolveGsapTarget(firstArg);
              return target[prop].apply(target, args);
            };
          }
          if (prop === "utils" && target.utils && typeof Proxy === "function") {
            return new Proxy(target.utils, {
              get: function(utilsTarget, utilsProp, utilsReceiver) {
                if (utilsProp === "toArray") {
                  return function(firstArg) {
                    var args = Array.prototype.slice.call(arguments);
                    args[0] = __hfResolveGsapTarget(firstArg);
                    return utilsTarget.toArray.apply(utilsTarget, args);
                  };
                }
                if (utilsProp === "selector") {
                  return function(base) {
                    var baseEl = typeof base === "string" ? __hfQueryOne(base) : base;
                    var root = baseEl || __hfFindRoot();
                    return function(selector) {
                      if (!root || typeof selector !== "string") return [];
                      return Array.prototype.filter.call(
                        window.document.querySelectorAll(__hfNormalizeSelector(selector)),
                        function(node) {
                          return node === root || (typeof root.contains === "function" && root.contains(node));
                        },
                      );
                    };
                  };
                }
                var value = Reflect.get(utilsTarget, utilsProp, utilsTarget);
                return typeof value === "function" ? value.bind(utilsTarget) : value;
              },
            });
          }
          var value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
  var __hfBaseHyperframes = window.__hyperframes;
  var __hfScopedHyperframes = ${SCOPED_HYPERFRAMES_EXPRESSION};
  var __hfRun = function() {
    var report = window.__hfScriptState;
    if (typeof report === "function") report("start", __hfCompositionSrc || "index.html");
    try {
      (function(document, gsap, window, __hyperframes) {
${AUTHORED_SOURCE_BEGIN}
${source.replace(/<\/(script)/gi, "<\\/$1")}
${AUTHORED_SOURCE_END}
      }).call(window, __hfScopedDocument, __hfScopedGsap, __hfScopedWindow, __hfScopedHyperframes);
    } catch (_err) {
      console.error(__hfErrorLabel, __hfCompId, _err);
    } finally {
      if (typeof report === "function") report("finish", __hfCompositionSrc || "index.html");
    }
  };
  // What the script started on the global gsap timeline, by any route, for a scene swap to revert.
  // Only a page with a scene manifest can swap; elsewhere the first script stores null and none records.
  var __hfRecordAnimations = function(run) {
    if (window.__hfSceneAnimations === undefined) {
      window.__hfSceneAnimations = window.document.querySelector(${jsonScriptLiteral(`meta[name="${SCENE_PARTS_META}"]`)})
        ? {}
        : null;
    }
    var byComp = window.__hfSceneAnimations;
    var globalTimeline = __hfBaseGsap && __hfBaseGsap.globalTimeline;
    if (!byComp || !globalTimeline || !__hfTimelineCompId) return run();
    var before = globalTimeline.getChildren(false);
    // A set completes as it is made and would leave the timeline before the diff below.
    var autoRemove = globalTimeline.autoRemoveChildren;
    globalTimeline.autoRemoveChildren = false;
    run();
    globalTimeline.autoRemoveChildren = autoRemove;
    var recorded = (byComp[__hfTimelineCompId] = byComp[__hfTimelineCompId] || []);
    globalTimeline.getChildren(false).forEach(function(animation) {
      if (before.indexOf(animation) >= 0) return;
      recorded.push(animation);
      // Dropped as the timeline drops a finished tween (it keeps a paused one); moved back, a tween re-adds itself.
      if (autoRemove && !animation.getChildren && animation.totalProgress() === 1) globalTimeline.remove(animation);
    });
  };
  __hfFindRoot();
  __hfRecordAnimations(__hfRun);
})();`;
}
function wrapInlineScriptWithErrorBoundary(source, errorLabel) {
  return `(function(){ try { Function(${jsonScriptLiteral(source)}).call(window); } catch (_err) { console.error(${jsonScriptLiteral(errorLabel)}, _err); } })();`;
}
function buildVariablesByCompScript(variablesByComp) {
  if (!variablesByComp || Object.keys(variablesByComp).length === 0)
    return null;
  const json = jsonScriptLiteral(variablesByComp);
  return `window.__hfVariablesByComp = Object.assign({}, window.__hfVariablesByComp || {}, ${json});`;
}
function emitVariablesByCompScript(document2, variablesByComp) {
  const text = buildVariablesByCompScript(variablesByComp);
  if (!text || !document2.head)
    return;
  const script = document2.createElement("script");
  script.textContent = text;
  document2.head.appendChild(script);
}

// ../core/dist/compiler/compositionAssembly.js
var COMPOSITION_ID_ATTR2 = "data-composition-id";
var COMPOSITION_SRC_ATTR = "data-composition-src";
var COMPOSITION_ROOT_SELECTOR = `[${COMPOSITION_ID_ATTR2}]`;
var COMPOSITION_HOST_SELECTOR = `[${COMPOSITION_SRC_ATTR}]`;
var STYLE_SELECTOR = "style";
var SCRIPT_SELECTOR = "script";
var HOISTED_LINK_SELECTOR = 'link[rel="stylesheet"], link[rel="preconnect"]';
var JAVASCRIPT_TYPES = /* @__PURE__ */ new Set([
  "",
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/javascript1.0",
  "text/javascript1.1",
  "text/javascript1.2",
  "text/javascript1.3",
  "text/javascript1.4",
  "text/javascript1.5",
  "text/jscript",
  "text/livescript",
  "text/x-ecmascript",
  "text/x-javascript"
]);
var scriptType = (el) => (el.getAttribute("type") || "").trim().toLowerCase();
function isJavaScriptType(el) {
  return JAVASCRIPT_TYPES.has(scriptType(el));
}
function isExecutableScript(el) {
  const type = scriptType(el);
  if (type === "module" || type === "importmap")
    return true;
  return JAVASCRIPT_TYPES.has(type) && el.getAttribute("nomodule") === null;
}
function inertScripts(node) {
  return toArray(node?.querySelectorAll(SCRIPT_SELECTOR)).filter((el) => !isExecutableScript(el));
}
function executableScripts(node) {
  return toArray(node?.querySelectorAll(SCRIPT_SELECTOR)).filter(isExecutableScript);
}
function extractedCompositionAssets(node) {
  return [
    ...toArray(node.querySelectorAll(`${STYLE_SELECTOR}, ${HOISTED_LINK_SELECTOR}`)),
    ...executableScripts(node)
  ];
}
var MAX_SUB_COMPOSITION_DEPTH = 20;
function toArray(items) {
  return items ? Array.from(items) : [];
}
function planCompositionAssembly(input) {
  const { contentNode, head, documentElement, hasTemplate, compositionId } = input;
  const compositionRoots = toArray(contentNode.querySelectorAll(COMPOSITION_ROOT_SELECTOR));
  const innerRoot = compositionId ? compositionRoots.find((root) => root.getAttribute(COMPOSITION_ID_ATTR2) === compositionId) ?? null : compositionRoots[0] ?? null;
  const declaredCompositionId = (innerRoot ?? compositionRoots[0])?.getAttribute(COMPOSITION_ID_ATTR2)?.trim() || "";
  const assetHead = hasTemplate ? null : head ?? null;
  const mountedInert = innerRoot ? inertScripts(innerRoot) : [];
  return {
    innerRoot,
    authoredCompositionId: compositionId || declaredCompositionId || null,
    scriptCompositionId: declaredCompositionId || compositionId || null,
    authoredRootId: innerRoot?.getAttribute("id")?.trim() || null,
    styleSources: [
      ...toArray(assetHead?.querySelectorAll(STYLE_SELECTOR)),
      ...toArray(contentNode.querySelectorAll(STYLE_SELECTOR))
    ],
    scriptSources: [...executableScripts(assetHead), ...executableScripts(contentNode)],
    linkSources: [
      ...toArray(head?.querySelectorAll(HOISTED_LINK_SELECTOR)),
      ...toArray(contentNode.querySelectorAll(HOISTED_LINK_SELECTOR))
    ],
    inertScriptsOutsideRoot: [
      ...inertScripts(assetHead),
      ...innerRoot ? inertScripts(contentNode).filter((el) => !mountedInert.includes(el)) : []
    ],
    variableDefaultCarriers: [documentElement, innerRoot].filter((carrier) => carrier != null)
  };
}
function enumerateNestedCompositionHosts(assembledHost, ancestry) {
  const hosts = [];
  const skipped = [];
  for (const nestedHost of assembledHost.querySelectorAll(COMPOSITION_HOST_SELECTOR)) {
    const src = nestedHost.getAttribute(COMPOSITION_SRC_ATTR);
    if (!src)
      continue;
    if (ancestry.includes(src)) {
      skipped.push({ src, reason: "circular composition reference" });
      continue;
    }
    if (ancestry.length >= MAX_SUB_COMPOSITION_DEPTH) {
      skipped.push({ src, reason: "nesting depth exceeded" });
      continue;
    }
    hosts.push({ host: nestedHost, src });
  }
  return { hosts, skipped };
}
function countPageRoot(counts, hosts) {
  const root = hosts[0]?.ownerDocument.querySelector("[data-composition-id]");
  const rootId = root && !hosts.includes(root) ? root.getAttribute("data-composition-id") : null;
  const mounts = rootId ? counts.get(rootId) : void 0;
  if (rootId && mounts)
    counts.set(rootId, mounts + 1);
}

// ../core/dist/compiler/scriptRuns.js
function isClassicInline(el) {
  return !el.hasAttribute("nomodule") && isJavaScriptType(el);
}
function isSeparateExecution(el, isPinned) {
  return el.hasAttribute("src") || el.hasAttribute("defer") || el.hasAttribute("async") || isPinned(el) || (el.getAttribute("type") || "").trim().toLowerCase() === "module";
}
function inlineScriptRuns(scripts, isPinned = () => false) {
  const runs = [];
  let members = [];
  for (const el of scripts) {
    if (isSeparateExecution(el, isPinned)) {
      if (members.length === 0)
        continue;
      runs.push({ members, anchor: el });
      members = [];
    } else if (isClassicInline(el)) {
      members.push(el);
    }
  }
  if (members.length > 0)
    runs.push({ members, anchor: null });
  return runs;
}
var AFTER_FONTS_SCRIPT_TYPE = "text/hf-after-fonts";
var AFTER_FONTS_MODULE_TYPE = `${AFTER_FONTS_SCRIPT_TYPE}+module`;
var AFTER_FONTS_SCRIPTS = `script[type="${AFTER_FONTS_SCRIPT_TYPE}"], script[type="${AFTER_FONTS_MODULE_TYPE}"]`;
var AFTER_FONTS_CLAIM = "__hfAfterFontsClaimed";
var INLINED_FILE_ATTR = "data-hf-inlined-src";
var COMPOSITION_SOURCE_URL = "hyperframes-composition://body";
var DEFERRED_FILE = `[defer][src], [defer][${INLINED_FILE_ATTR}]`;
var AFTER_FONTS_FALLBACK_ATTR = "data-hf-after-fonts-fallback";
var afterFontsFallback = () => `document.addEventListener("DOMContentLoaded", function () {
  if (window.${AFTER_FONTS_CLAIM}) return;
  var T = "${AFTER_FONTS_SCRIPT_TYPE}";
  var all = [].slice.call(document.querySelectorAll('${AFTER_FONTS_SCRIPTS}'));
  if (!all.length) return;
  console.warn("[hyperframes] the runtime has no web-font gate; composition scripts run without waiting for fonts");
  var late = function (el) { return el.type !== T || el.matches('${DEFERRED_FILE}'); };
  var queue = all.filter(function (el) { return !late(el); }).concat(all.filter(late));
  (function next() {
    var el = queue.shift();
    if (!el) return;
    var s = document.createElement("script");
    for (var i = 0; i < el.attributes.length; i++) s.setAttribute(el.attributes[i].name, el.attributes[i].value);
    if (el.type === T) s.removeAttribute("type"); else s.type = "module";
    s.async = el.hasAttribute("async");
    s.text = el.text;
    var waits = s.type !== "module" && s.hasAttribute("src") && !s.async && !s.noModule;
    if (waits) { s.addEventListener("load", next); s.addEventListener("error", next); }
    el.replaceWith(s);
    if (!waits) next();
  })();
});
//# sourceURL=hyperframes://after-fonts-fallback`;
function deferScriptsUntilFonts(document2, isFramework = () => false) {
  let deferred = false;
  for (const el of document2.querySelectorAll("body script")) {
    if (isFramework(el) || el.closest("noscript, svg"))
      continue;
    if (isClassicInline(el))
      el.setAttribute("type", AFTER_FONTS_SCRIPT_TYPE);
    else if ((el.getAttribute("type") || "").trim().toLowerCase() === "module") {
      el.setAttribute("type", AFTER_FONTS_MODULE_TYPE);
    } else
      continue;
    deferred = true;
  }
  if (!deferred || !document2.head || document2.querySelector(`script[${AFTER_FONTS_FALLBACK_ATTR}]`)) {
    return;
  }
  const fallback = document2.createElement("script");
  fallback.setAttribute(AFTER_FONTS_FALLBACK_ATTR, "");
  fallback.textContent = afterFontsFallback();
  document2.head.insertBefore(fallback, document2.head.firstChild);
}
function cssStyleMergeKey(el) {
  const rawType = el.getAttribute("type") ?? "";
  const type = el.tagName.toLowerCase() === "link" ? rawType.split(";")[0].trim() : rawType;
  if (type !== "" && type.toLowerCase() !== "text/css")
    return void 0;
  const media = (el.getAttribute("media") ?? "").trim().toLowerCase();
  return JSON.stringify([media === "all" ? "" : media, el.getAttribute("title") ?? ""]);
}
var UNCONDITIONAL_CSS_KEY = JSON.stringify(["", ""]);
function isAlwaysAppliedStyle(el) {
  return cssStyleMergeKey(el) === UNCONDITIONAL_CSS_KEY && !el.closest("template, noscript, svg");
}
function linkDedupeKey(el) {
  return JSON.stringify([
    el.getAttribute("href"),
    (el.getAttribute("rel") ?? "").trim().toLowerCase(),
    cssStyleMergeKey(el) ?? el.getAttribute("type"),
    el.hasAttribute("disabled")
  ]);
}
function hasSameLink(scope, link) {
  const key = linkDedupeKey(link);
  return [...scope.querySelectorAll("link[href]")].some((other) => !other.closest("noscript") && linkDedupeKey(other) === key);
}
function headStyleRuns(styles, isPinned = () => false) {
  const runs = [];
  let previousKey;
  for (const el of styles) {
    const key = isPinned(el) ? void 0 : cssStyleMergeKey(el);
    if (key !== void 0 && key === previousKey)
      runs.at(-1).push(el);
    else if (key !== void 0)
      runs.push([el]);
    previousKey = key;
  }
  return runs;
}
function compositionStyle(el, css) {
  return { css, media: el.getAttribute("media"), title: el.getAttribute("title") };
}
function styleElementsFor(document2, sheets, join) {
  const elements = sheets.map(({ css, media, title }) => {
    const el = document2.createElement("style");
    if (media !== null)
      el.setAttribute("media", media);
    if (title !== null)
      el.setAttribute("title", title);
    el.textContent = css;
    return el;
  });
  return headStyleRuns(elements).map((run) => {
    run[0].textContent = join(run.map((el) => el.textContent || ""));
    return run[0];
  });
}

// ../core/dist/colorLuts.js
var CubeLutParseError = class extends Error {
  lineNumber;
  constructor(message, lineNumber = null) {
    super(lineNumber == null ? message : `${message} at line ${lineNumber}`);
    this.name = "CubeLutParseError";
    this.lineNumber = lineNumber;
  }
};
var DEFAULT_DOMAIN_MIN = [0, 0, 0];
var DEFAULT_DOMAIN_MAX = [1, 1, 1];
var DEFAULT_MAX_CUBE_LUT_SIZE = 65;
function stripComment(line) {
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"')
      inQuote = !inQuote;
    if (char === "#" && !inQuote)
      return line.slice(0, i);
  }
  return line;
}
function parseFiniteNumber(value, lineNumber) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new CubeLutParseError(`Invalid number "${value}"`, lineNumber);
  }
  return parsed;
}
function parseVec3(parts, keyword, lineNumber) {
  if (parts.length !== 3) {
    throw new CubeLutParseError(`${keyword} expects three numbers`, lineNumber);
  }
  return [
    parseFiniteNumber(parts[0], lineNumber),
    parseFiniteNumber(parts[1], lineNumber),
    parseFiniteNumber(parts[2], lineNumber)
  ];
}
function parseSize(value, keyword, lineNumber) {
  if (!value)
    throw new CubeLutParseError(`${keyword} expects a size`, lineNumber);
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 2) {
    throw new CubeLutParseError(`${keyword} must be an integer greater than 1`, lineNumber);
  }
  return parsed;
}
function validateDomain(domainMin, domainMax) {
  if (domainMax[0] <= domainMin[0] || domainMax[1] <= domainMin[1] || domainMax[2] <= domainMin[2]) {
    throw new CubeLutParseError("DOMAIN_MAX values must be greater than DOMAIN_MIN values");
  }
}
function parseTitle(line) {
  const quoted = /^TITLE\s+"([^"]*)"\s*$/i.exec(line);
  if (quoted)
    return quoted[1] ?? null;
  const bare = /^TITLE\s+(.+)\s*$/i.exec(line);
  return bare ? (bare[1] ?? "").trim() || null : null;
}
function isNumericDataLine(token) {
  return /^[+-]?(?:\d|\.\d)/.test(token);
}
function parseCubeLut(input, options = {}) {
  const maxSize = options.maxSize ?? DEFAULT_MAX_CUBE_LUT_SIZE;
  let title = null;
  let domainMin = DEFAULT_DOMAIN_MIN;
  let domainMax = DEFAULT_DOMAIN_MAX;
  let lut1dSize = null;
  let lut3dSize = null;
  const rows = [];
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const line = stripComment(lines[i] ?? "").trim();
    if (!line)
      continue;
    const parts = line.split(/\s+/);
    const keyword = (parts[0] ?? "").toUpperCase();
    const rest = parts.slice(1);
    if (keyword === "TITLE") {
      title = parseTitle(line);
      continue;
    }
    if (keyword === "DOMAIN_MIN") {
      domainMin = parseVec3(rest, keyword, lineNumber);
      continue;
    }
    if (keyword === "DOMAIN_MAX") {
      domainMax = parseVec3(rest, keyword, lineNumber);
      continue;
    }
    if (keyword === "LUT_3D_INPUT_RANGE") {
      if (rest.length !== 2) {
        throw new CubeLutParseError(`${keyword} expects two numbers`, lineNumber);
      }
      const min = parseFiniteNumber(rest[0], lineNumber);
      const max = parseFiniteNumber(rest[1], lineNumber);
      if (max <= min) {
        throw new CubeLutParseError("LUT_3D_INPUT_RANGE max must exceed min", lineNumber);
      }
      domainMin = [min, min, min];
      domainMax = [max, max, max];
      continue;
    }
    if (keyword === "LUT_1D_SIZE") {
      lut1dSize = parseSize(rest[0], keyword, lineNumber);
      continue;
    }
    if (keyword === "LUT_3D_SIZE") {
      lut3dSize = parseSize(rest[0], keyword, lineNumber);
      if (lut3dSize > maxSize) {
        throw new CubeLutParseError(`LUT_3D_SIZE ${lut3dSize} exceeds max ${maxSize}`, lineNumber);
      }
      continue;
    }
    if (!isNumericDataLine(keyword)) {
      if (keyword.startsWith("LUT_")) {
        throw new CubeLutParseError(`Unsupported cube keyword ${keyword}`, lineNumber);
      }
      continue;
    }
    if (!lut3dSize) {
      if (lut1dSize) {
        throw new CubeLutParseError("1D cube LUTs are not supported yet", lineNumber);
      }
      throw new CubeLutParseError("LUT data appears before LUT_3D_SIZE", lineNumber);
    }
    if (parts.length !== 3) {
      throw new CubeLutParseError("LUT data rows must contain three numbers", lineNumber);
    }
    rows.push(parseFiniteNumber(parts[0], lineNumber), parseFiniteNumber(parts[1], lineNumber), parseFiniteNumber(parts[2], lineNumber));
  }
  if (lut1dSize && lut3dSize) {
    throw new CubeLutParseError("Mixed 1D and 3D cube LUTs are not supported yet");
  }
  if (!lut3dSize) {
    if (lut1dSize)
      throw new CubeLutParseError("1D cube LUTs are not supported yet");
    throw new CubeLutParseError("Missing LUT_3D_SIZE");
  }
  validateDomain(domainMin, domainMax);
  const expectedRows = lut3dSize * lut3dSize * lut3dSize;
  if (rows.length !== expectedRows * 3) {
    throw new CubeLutParseError(`Expected ${expectedRows} LUT rows for size ${lut3dSize}, found ${rows.length / 3}`);
  }
  return {
    title,
    size: lut3dSize,
    domainMin,
    domainMax,
    data: new Float32Array(rows)
  };
}
function clampUnit(value) {
  if (!Number.isFinite(value))
    return 0;
  return Math.min(1, Math.max(0, value));
}
function unitFloatToByte(value) {
  return Math.round(clampUnit(value) * 255);
}
function packCubeLutToRgba8(lut) {
  const size = lut.size;
  const width = size * size;
  const height = size;
  const packed = new Uint8Array(width * height * 4);
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        const lutIndex = ((b * size + g) * size + r) * 3;
        const pixelIndex = (g * width + b * size + r) * 4;
        packed[pixelIndex] = unitFloatToByte(lut.data[lutIndex] ?? 0);
        packed[pixelIndex + 1] = unitFloatToByte(lut.data[lutIndex + 1] ?? 0);
        packed[pixelIndex + 2] = unitFloatToByte(lut.data[lutIndex + 2] ?? 0);
        packed[pixelIndex + 3] = 255;
      }
    }
  }
  return { width, height, data: packed };
}

// ../core/dist/colorGradingCurves.js
var HF_COLOR_CURVE_LUT_SIZE = 1024;
var HF_COLOR_CURVE_MAX_POINTS = COLOR_GRADING_MAX_CURVE_POINTS;
function endpointSlope(firstSpan, secondSpan, firstSlope, secondSlope) {
  const slope = ((2 * firstSpan + secondSpan) * firstSlope - firstSpan * secondSlope) / (firstSpan + secondSpan);
  if (Math.sign(slope) !== Math.sign(firstSlope))
    return 0;
  if (Math.sign(firstSlope) !== Math.sign(secondSlope) && Math.abs(slope) > 3 * Math.abs(firstSlope)) {
    return 3 * firstSlope;
  }
  return slope;
}
function valueAt(values, index) {
  const value = values[index];
  if (value === void 0)
    throw new RangeError("Color curve points must be contiguous");
  return value;
}
function pointSlopes(points) {
  const spans = [];
  const slopes = [];
  let previous = valueAt(points, 0);
  for (const point of points.slice(1)) {
    const span = point[0] - previous[0];
    spans.push(span);
    slopes.push((point[1] - previous[1]) / span);
    previous = point;
  }
  const firstSlope = valueAt(slopes, 0);
  if (points.length === 2)
    return [firstSlope, firstSlope];
  const result = new Array(points.length);
  result[0] = endpointSlope(valueAt(spans, 0), valueAt(spans, 1), firstSlope, valueAt(slopes, 1));
  result[result.length - 1] = endpointSlope(valueAt(spans, spans.length - 1), valueAt(spans, spans.length - 2), valueAt(slopes, slopes.length - 1), valueAt(slopes, slopes.length - 2));
  for (let index = 1; index < points.length - 1; index += 1) {
    const before = valueAt(slopes, index - 1);
    const after = valueAt(slopes, index);
    if (before === 0 || after === 0 || Math.sign(before) !== Math.sign(after)) {
      result[index] = 0;
      continue;
    }
    const beforeSpan = valueAt(spans, index - 1);
    const afterSpan = valueAt(spans, index);
    const beforeWeight = 2 * afterSpan + beforeSpan;
    const afterWeight = afterSpan + 2 * beforeSpan;
    result[index] = (beforeWeight + afterWeight) / (beforeWeight / before + afterWeight / after);
  }
  return result;
}
function validateCurvePoints(points, size) {
  if (points.length < 2)
    throw new RangeError("A color curve requires at least two points");
  if (!Number.isInteger(size) || size < 2) {
    throw new RangeError("Curve LUT size must be at least 2");
  }
  let previousInput = Number.NEGATIVE_INFINITY;
  for (const [input, output] of points) {
    if (!Number.isFinite(input) || !Number.isFinite(output)) {
      throw new TypeError("Color curve points must be finite");
    }
    if (input <= previousInput) {
      throw new RangeError("Color curve inputs must be strictly increasing");
    }
    previousInput = input;
  }
}
function validateOutputRange(points, outputMin, outputMax) {
  if (!Number.isFinite(outputMin) || !Number.isFinite(outputMax) || outputMin >= outputMax) {
    throw new RangeError("Curve output bounds must be finite and increasing");
  }
  if (points.some(([, output]) => output < outputMin || output > outputMax)) {
    throw new RangeError(`Curve outputs must be between ${outputMin} and ${outputMax}`);
  }
}
function interpolateCurveSegment(input, start, end, startTangent, endTangent) {
  const span = end[0] - start[0];
  const t = Math.min(1, Math.max(0, (input - start[0]) / span));
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * start[1] + (t3 - 2 * t2 + t) * span * startTangent + (-2 * t3 + 3 * t2) * end[1] + (t3 - t2) * span * endTangent;
}
function compileCurveSamples(points, size, inputAt, outputMin, outputMax) {
  validateOutputRange(points, outputMin, outputMax);
  const tangents = pointSlopes(points);
  const samples = new Float32Array(size);
  let segment = 0;
  for (let index = 0; index < size; index += 1) {
    const input = inputAt(index);
    while (segment < points.length - 2 && input > valueAt(points, segment + 1)[0]) {
      segment += 1;
    }
    const start = valueAt(points, segment);
    const end = valueAt(points, segment + 1);
    const output = interpolateCurveSegment(input, start, end, valueAt(tangents, segment), valueAt(tangents, segment + 1));
    samples[index] = Math.min(outputMax, Math.max(outputMin, output));
  }
  return samples;
}
function compileHfColorCurve(points, size = HF_COLOR_CURVE_LUT_SIZE) {
  validateCurvePoints(points, size);
  if (points.length > HF_COLOR_CURVE_MAX_POINTS) {
    throw new RangeError(`A color curve supports at most ${HF_COLOR_CURVE_MAX_POINTS} points`);
  }
  if (points.some(([input]) => input < 0 || input > 1)) {
    throw new RangeError("Color curve inputs must be between 0 and 1");
  }
  if (points[0]?.[0] !== 0 || points[points.length - 1]?.[0] !== 1) {
    throw new RangeError("Color curves must include input endpoints 0 and 1");
  }
  return compileCurveSamples(points, size, (index) => index / (size - 1), 0, 1);
}
function compileHfHueCurve(points, outputMin, outputMax, size = HF_COLOR_CURVE_LUT_SIZE) {
  if (points.length < 3)
    throw new RangeError("A hue curve requires at least three points");
  if (points.length > HF_COLOR_CURVE_MAX_POINTS) {
    throw new RangeError(`A hue curve supports at most ${HF_COLOR_CURVE_MAX_POINTS} points`);
  }
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  for (let index = 0; index < sorted.length; index += 1) {
    const point = sorted[index];
    if (!point || point[0] < 0 || point[0] >= 360) {
      throw new RangeError("Hue curve inputs must be from 0 up to 360 degrees");
    }
    if (index > 0 && point[0] === sorted[index - 1]?.[0]) {
      throw new RangeError("Hue curve inputs must be unique");
    }
  }
  const before = sorted.slice(-2).map(([hue, delta]) => [hue - 360, delta]);
  const after = sorted.slice(0, 2).map(([hue, delta]) => [hue + 360, delta]);
  const periodic = [...before, ...sorted, ...after];
  validateCurvePoints(periodic, size);
  return compileCurveSamples(periodic, size, (index) => index / size * 360, outputMin, outputMax);
}

// ../core/dist/colorGrading.js
var HF_COLOR_GRADING_ATTR = "data-color-grading";
var HF_COLOR_GRADING_CANVAS_ID_PREFIX = "__hf_color_grading_";
var HF_COLOR_GRADING_COLOR_SPACE = COLOR_GRADING_COLOR_SPACE;
var HF_COLOR_GRADING_SOURCE_TAGS = COLOR_GRADING_SOURCE_TAGS;
var ADJUST_ZERO = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 0
};
var DETAIL_DEFAULTS = {
  vignette: 0,
  vignetteMidpoint: 0.5,
  vignetteRoundness: 0,
  vignetteFeather: 0.65,
  grain: 0,
  grainSize: 0.25,
  grainRoughness: 0.5
};
var EFFECT_DEFAULTS = {
  blur: 0,
  pixelate: 0,
  chromaBleed: 0,
  tapeDamage: 0,
  tapeTracking: 0,
  tapeNoise: 1,
  tapeSpeed: 0.5,
  filmArtifacts: 0,
  halftone: 0,
  halftoneSize: 0,
  twoInkPrint: 0,
  twoInkPrintSize: 0,
  ascii: 0,
  asciiSize: 5 / 76,
  asciiInvert: 0,
  asciiStyle: 0,
  asciiColor: 1,
  asciiRotation: 0,
  dither: 0,
  ditherSize: 0,
  bloom: 0,
  bloomRadius: 8,
  monoScreen: 0,
  monoScreenSize: 0,
  monoScreenAngle: 0,
  monoScreenSpread: 0,
  monoScreenShape: 0,
  monoScreenInvert: 0,
  scanlines: 0,
  scanlineCount: 0,
  scanlineSoftness: 0,
  chromaticAberration: 0,
  chromaticAngle: 0,
  crtCurvature: 0,
  digitalGlitch: 0,
  digitalGlitchColorSplit: 0,
  digitalGlitchLineTear: 0,
  digitalGlitchPixelate: 0,
  digitalGlitchBlockAmount: 0,
  digitalGlitchBlockDisplacement: 0,
  digitalGlitchBlockOpacity: 0,
  digitalGlitchSpeed: 0,
  engraving: 0,
  engravingSpacing: 7 / 17,
  engravingMinThickness: 0.2,
  engravingMaxThickness: 3.2 / 7,
  engravingAngle: 0.25,
  engravingContrast: 7 / 15,
  engravingSharpness: 0.59,
  engravingWave: 0.2,
  engravingWaveFrequency: 2 / 9,
  crosshatch: 0,
  crosshatchSpacing: 7 / 25,
  crosshatchThickness: 0.25,
  crosshatchAngle: 0.25,
  crosshatchContrast: 1 / 3,
  crosshatchEdges: 0.5,
  crosshatchLineWeight: 0,
  crosshatchWave: 0.33,
  crosshatchWaveFrequency: 2 / 9,
  kuwahara: 0,
  kuwaharaRadius: 1 / 7,
  kuwaharaSharpness: 5 / 16,
  kuwaharaSaturation: 0.5
};
var HF_COLOR_GRADING_TOP_LEVEL_KEYS = COLOR_GRADING_TOP_LEVEL_KEYS;
var HF_COLOR_GRADING_LUT_KEYS = COLOR_GRADING_LUT_KEYS;
var HF_COLOR_GRADING_PALETTES = [
  { id: "noir", label: "Noir", group: "Classic", colors: ["#000000", "#ffffff"] },
  {
    id: "ink-paper",
    label: "Ink & Paper",
    group: "Classic",
    colors: ["#1a1a2e", "#f5f5dc"]
  },
  {
    id: "terminal",
    label: "Terminal",
    group: "Classic",
    colors: ["#001100", "#00ff00"]
  },
  {
    id: "amber-glow",
    label: "Amber Glow",
    group: "Classic",
    colors: ["#1a0f00", "#ffcc00"]
  },
  {
    id: "handheld-green",
    label: "Handheld Green",
    group: "Classic",
    colors: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"]
  },
  {
    id: "golden-hour",
    label: "Golden Hour",
    group: "Mood",
    colors: ["#1a1205", "#4a3510", "#8b6914", "#d4a017", "#fff8dc"]
  },
  {
    id: "deep-sea",
    label: "Deep Sea",
    group: "Mood",
    colors: ["#0a1628", "#1a3a5c", "#2d6187", "#5ba4c9", "#a8dce8"]
  },
  {
    id: "arctic-night",
    label: "Arctic Night",
    group: "Mood",
    colors: ["#0a0a14", "#1a2a4a", "#3a5a8a", "#6a9aca", "#cae8ff"]
  },
  {
    id: "synthwave",
    label: "Synthwave",
    group: "Mood",
    colors: ["#120458", "#7b2cbf", "#e040fb", "#ff6ec7", "#fff59d"]
  },
  {
    id: "vaporwave",
    label: "Vaporwave",
    group: "Mood",
    colors: ["#1a0a2e", "#3d1a5c", "#ff71ce", "#01cdfe", "#fffb96"]
  },
  {
    id: "forest",
    label: "Forest",
    group: "Mood",
    colors: ["#1a2e1a", "#2d4a2d", "#4a7c4a", "#7ab37a", "#c8e6c8"]
  },
  {
    id: "sepia",
    label: "Sepia",
    group: "Mono",
    colors: ["#1a1610", "#3d3020", "#6b5a40", "#a89070", "#e8dcc8"]
  },
  {
    id: "blueprint",
    label: "Blueprint",
    group: "Mono",
    colors: ["#001830", "#003060", "#0050a0", "#0080e0", "#e0f0ff"]
  },
  {
    id: "warm-print",
    label: "Warm Print",
    group: "HyperFrames",
    colors: ["#17121a", "#824c50", "#e09873", "#f7ddb1"]
  },
  {
    id: "electric-ink",
    label: "Electric Ink",
    group: "HyperFrames",
    colors: ["#080717", "#3c185f", "#7e2278", "#d9339f", "#ff6b66", "#aafae0"]
  }
];
var HF_COLOR_GRADING_ADJUST_KEYS = COLOR_GRADING_ADJUST_KEYS;
var HF_COLOR_GRADING_WHEEL_KEYS = COLOR_GRADING_WHEEL_KEYS;
var HF_COLOR_GRADING_CURVE_KEYS = COLOR_GRADING_CURVE_KEYS;
var HF_COLOR_GRADING_HUE_CURVE_KEYS = COLOR_GRADING_HUE_CURVE_KEYS;
var HF_COLOR_GRADING_DETAIL_KEYS = COLOR_GRADING_DETAIL_KEYS;
var HF_COLOR_GRADING_EFFECT_KEYS = COLOR_GRADING_EFFECT_KEYS;
var VINTAGE_WASH_ADJUST = {
  exposure: 0.03,
  contrast: -0.12,
  highlights: -0.1,
  shadows: 0.16,
  whites: -0.04,
  blacks: 0.08,
  temperature: 0.13,
  vibrance: -0.08,
  saturation: -0.08
};
var VINTAGE_WASH_DETAILS = { vignette: 0.18 };
function preset(id, label, adjust = {}, details = {}, effects = {}, intensity = 1) {
  return {
    id,
    label,
    intensity,
    adjust: { ...ADJUST_ZERO, ...adjust },
    details: { ...DETAIL_DEFAULTS, ...details },
    effects: { ...EFFECT_DEFAULTS, ...effects }
  };
}
var HF_COLOR_GRADING_PRESETS = [
  preset("neutral", "Neutral"),
  preset("warm-daylight", "Warm Daylight", {
    exposure: 0.06,
    contrast: 0.07,
    highlights: -0.06,
    shadows: 0.08,
    temperature: 0.18,
    saturation: 0.08
  }),
  preset("clean-studio", "Clean Studio", {
    contrast: 0.08,
    highlights: -0.08,
    shadows: 0.06,
    temperature: -0.08,
    tint: 0.03,
    saturation: 0.04
  }),
  preset("skin-soft", "Skin Soft", {
    exposure: 0.04,
    contrast: -0.03,
    highlights: -0.12,
    shadows: 0.12,
    temperature: 0.08,
    tint: 0.02,
    saturation: 0.04
  }),
  preset("food-pop", "Food Pop", {
    exposure: 0.06,
    contrast: 0.1,
    shadows: 0.06,
    temperature: 0.14,
    vibrance: 0.1,
    saturation: 0.18
  }),
  preset("night-lift", "Night Lift", {
    exposure: 0.08,
    contrast: 0.08,
    highlights: -0.18,
    shadows: 0.2,
    blacks: -0.08,
    saturation: 0.04
  }, {
    vignette: 0.12
  }),
  preset("muted-editorial", "Muted Editorial", {
    exposure: -0.02,
    contrast: 0.08,
    highlights: -0.08,
    shadows: 0.06,
    blacks: -0.05,
    temperature: -0.03,
    saturation: -0.12
  }, {
    vignette: 0.1
  }),
  preset("vintage-wash", "Vintage Wash", VINTAGE_WASH_ADJUST, VINTAGE_WASH_DETAILS),
  preset("mono-clean", "Mono Clean", {
    contrast: 0.12,
    highlights: -0.04,
    shadows: 0.04,
    blacks: -0.08,
    saturation: -1
  }),
  preset("mono-fade", "Mono Fade", {
    contrast: -0.04,
    highlights: -0.06,
    shadows: 0.1,
    blacks: 0.12,
    saturation: -1
  }, {
    vignette: 0.08
  }),
  preset("soft-boost", "Soft Boost", {
    exposure: 0.06,
    contrast: -0.04,
    highlights: -0.14,
    shadows: 0.16,
    vibrance: 0.08,
    saturation: 0.1
  }),
  preset("bright-pop", "Bright Pop", {
    exposure: 0.12,
    contrast: 0.12,
    whites: 0.08,
    blacks: -0.04,
    vibrance: 0.08,
    saturation: 0.14
  }),
  preset("deep-contrast", "Deep Contrast", {
    exposure: -0.03,
    contrast: 0.2,
    highlights: -0.08,
    shadows: -0.08,
    blacks: -0.12,
    saturation: 0.06
  }),
  preset("creator-camcorder", "Creator Camcorder", {
    contrast: 0.08,
    highlights: -0.05,
    shadows: 0.02,
    whites: 0.03,
    blacks: -0.04,
    temperature: -0.03,
    tint: -0.015,
    vibrance: -0.03,
    saturation: -0.06
  }, { vignette: 0.06, grain: 0.08, grainSize: 0.18, grainRoughness: 0.58 }, { chromaBleed: 0.55 }, 0.72),
  preset("vhs-playback", "VHS Playback", { contrast: -0.04, saturation: -0.08 }, { grain: 0.16, grainSize: 0.12, grainRoughness: 0.72 }, {
    tapeDamage: 0.82,
    tapeTracking: 0.85,
    tapeNoise: 0.3,
    tapeSpeed: 0.5,
    chromaBleed: 0.5,
    chromaticAberration: 0.18,
    scanlines: 0.35,
    scanlineCount: 0.17,
    scanlineSoftness: 1,
    digitalGlitch: 0.32,
    digitalGlitchLineTear: 0.08,
    digitalGlitchSpeed: 0.5
  }),
  preset("home-movie-8mm", "8mm Home Movie", VINTAGE_WASH_ADJUST, {
    ...VINTAGE_WASH_DETAILS,
    vignette: 0.28,
    vignetteMidpoint: 0.54,
    vignetteFeather: 0.72,
    grain: 0.34,
    grainSize: 0.18,
    grainRoughness: 0.72
  }, { filmArtifacts: 0.62 }, 0.72),
  preset("editorial-halftone", "Editorial Halftone", { contrast: 0.04, saturation: 0.04 }, {}, { halftone: 0.94, halftoneSize: 0.36 }),
  preset("two-ink-print", "Two-Ink Print", { contrast: 0.08, highlights: -0.06, shadows: 0.04 }, {}, { twoInkPrint: 1, twoInkPrintSize: 0.42 })
];
var PRESETS_BY_ID = new Map(HF_COLOR_GRADING_PRESETS.map((preset2) => [preset2.id, preset2]));
var VARIABLE_REF_RE = /^\$(?:\{([A-Za-z0-9_.:-]+)\}|([A-Za-z0-9_.:-]+))$/;
var ADJUST_LIMITS = {
  exposure: { min: -2, max: 2 },
  contrast: { min: -1, max: 1 },
  highlights: { min: -1, max: 1 },
  shadows: { min: -1, max: 1 },
  whites: { min: -1, max: 1 },
  blacks: { min: -1, max: 1 },
  temperature: { min: -1, max: 1 },
  tint: { min: -1, max: 1 },
  vibrance: { min: -1, max: 1 },
  saturation: { min: -1, max: 1 }
};
var TONAL_WHEEL_DEFAULT = {
  hue: 0,
  amount: 0,
  level: 0
};
var WHEEL_LIMITS = {
  amount: COLOR_GRADING_ADVANCED_LIMITS.unit,
  level: COLOR_GRADING_ADVANCED_LIMITS.signedUnit
};
var RGB_CURVE_IDENTITY = [
  [0, 0],
  [1, 1]
];
var HUE_CURVE_IDENTITY = [];
var HUE_CURVE_LIMITS = {
  hueVsHue: COLOR_GRADING_ADVANCED_LIMITS.secondaryHueShift,
  hueVsSaturation: COLOR_GRADING_ADVANCED_LIMITS.signedUnit,
  hueVsLuma: COLOR_GRADING_ADVANCED_LIMITS.signedUnit
};
var SECONDARY_HUE_DEFAULT = {
  center: 0,
  range: 180,
  softness: 0
};
var SECONDARY_SOFT_RANGE_DEFAULT = {
  min: 0,
  max: 1,
  softness: 0.05
};
var DETAIL_LIMITS = {
  vignette: COLOR_GRADING_ADVANCED_LIMITS.unit,
  vignetteMidpoint: COLOR_GRADING_ADVANCED_LIMITS.unit,
  vignetteRoundness: COLOR_GRADING_ADVANCED_LIMITS.signedUnit,
  vignetteFeather: COLOR_GRADING_ADVANCED_LIMITS.unit,
  grain: COLOR_GRADING_ADVANCED_LIMITS.unit,
  grainSize: COLOR_GRADING_ADVANCED_LIMITS.unit,
  grainRoughness: COLOR_GRADING_ADVANCED_LIMITS.unit
};
var UNIT_LIMIT = COLOR_GRADING_ADVANCED_LIMITS.unit;
var EFFECT_LIMIT_OVERRIDES = COLOR_GRADING_ADVANCED_LIMITS.effects;
var HF_COLOR_GRADING_ACTIVE_EFFECT_KEYS = [
  "blur",
  "pixelate",
  "chromaBleed",
  "tapeDamage",
  "filmArtifacts",
  "halftone",
  "twoInkPrint",
  "ascii",
  "dither",
  "bloom",
  "monoScreen",
  "scanlines",
  "chromaticAberration",
  "crtCurvature",
  "digitalGlitch",
  "engraving",
  "crosshatch",
  "kuwahara"
];
var EFFECT_FAMILIES = [
  {
    id: "essentials",
    label: "Essentials",
    description: "Common optical, focus, and privacy-oriented primitives."
  },
  {
    id: "retro-glitch",
    label: "Retro & Glitch",
    description: "Tape, film, CRT, channel separation, and digital disruption."
  },
  {
    id: "print",
    label: "Print",
    description: "Halftone, limited-ink, dither, and screen-print rendering."
  },
  {
    id: "art",
    label: "Art",
    description: "ASCII, engraved, crosshatched, and painterly rendering."
  }
];
var EFFECT_METADATA = {
  blur: {
    family: "essentials",
    label: "Blur",
    description: "Defocus or soften a full media layer."
  },
  pixelate: {
    family: "essentials",
    label: "Pixelate",
    description: "Turn a media layer into a block mosaic."
  },
  bloom: {
    family: "essentials",
    label: "Bloom",
    description: "Add thresholded glow around bright image regions."
  },
  chromaBleed: {
    family: "retro-glitch",
    label: "Chroma Softening",
    description: "Smear color like low-bandwidth video."
  },
  tapeDamage: {
    family: "retro-glitch",
    label: "Tape Damage",
    description: "Add moving tracking errors and tape noise."
  },
  filmArtifacts: {
    family: "retro-glitch",
    label: "Film Artifacts",
    description: "Add deterministic dust and film wear."
  },
  scanlines: {
    family: "retro-glitch",
    label: "Scanlines",
    description: "Overlay configurable horizontal display lines."
  },
  crtCurvature: {
    family: "retro-glitch",
    label: "CRT Curvature",
    description: "Warp media toward curved CRT geometry."
  },
  chromaticAberration: {
    family: "retro-glitch",
    label: "Channel Separation",
    description: "Offset color channels by angle."
  },
  digitalGlitch: {
    family: "retro-glitch",
    label: "Digital Glitch",
    description: "Compose tears, blocks, and color splits."
  },
  halftone: {
    family: "print",
    label: "Halftone",
    description: "Render source color through a print-dot raster."
  },
  twoInkPrint: {
    family: "print",
    label: "Two-Ink Print",
    description: "Reduce media to a two-ink print treatment."
  },
  dither: {
    family: "print",
    label: "Ordered Dither",
    description: "Quantize media into an ordered limited palette."
  },
  monoScreen: {
    family: "print",
    label: "Mono Screen",
    description: "Build monochrome dot, shape, or line artwork."
  },
  ascii: {
    family: "art",
    label: "ASCII",
    description: "Render media as configurable procedural glyph cells."
  },
  engraving: {
    family: "art",
    label: "Engraving",
    description: "Translate luminance into directional engraved lines."
  },
  crosshatch: {
    family: "art",
    label: "Crosshatch",
    description: "Translate media into layered hand-hatched lines."
  },
  kuwahara: {
    family: "art",
    label: "Kuwahara Paint",
    description: "Apply edge-preserving painterly smoothing."
  }
};
var HF_COLOR_GRADING_EFFECT_PRESETS = HF_COLOR_GRADING_PRESETS.filter((preset2) => HF_COLOR_GRADING_ACTIVE_EFFECT_KEYS.some((key) => preset2.effects[key] > 1e-4));
var HF_COLOR_GRADING_GRADE_PRESETS = HF_COLOR_GRADING_PRESETS.filter((preset2) => !HF_COLOR_GRADING_EFFECT_PRESETS.includes(preset2));
var HF_COLOR_GRADING_EFFECT_APPLY_DEFAULTS = {
  blur: { blur: 0.45 },
  pixelate: { pixelate: 0.55 },
  bloom: { bloom: 0.55, bloomRadius: 8 },
  chromaBleed: { chromaBleed: 0.55 },
  tapeDamage: {
    tapeDamage: 0.65,
    tapeTracking: 0.55,
    tapeNoise: 0.25,
    tapeSpeed: 0.5
  },
  filmArtifacts: { filmArtifacts: 0.55 },
  scanlines: { scanlines: 0.35, scanlineCount: 0.17, scanlineSoftness: 1 },
  chromaticAberration: { chromaticAberration: 0.15, chromaticAngle: 0 },
  crtCurvature: { crtCurvature: 0.2 },
  digitalGlitch: {
    digitalGlitch: 0.55,
    digitalGlitchColorSplit: 0.25,
    digitalGlitchLineTear: 0.25,
    digitalGlitchPixelate: 0.15,
    digitalGlitchBlockAmount: 0.5,
    digitalGlitchBlockDisplacement: 0.25,
    digitalGlitchBlockOpacity: 0,
    digitalGlitchSpeed: 0.5
  },
  halftone: { halftone: 0.94, halftoneSize: 0.36 },
  twoInkPrint: { twoInkPrint: 1, twoInkPrintSize: 0.42 },
  ascii: {
    ascii: 1,
    asciiSize: 5 / 76,
    asciiInvert: 0,
    asciiStyle: 0,
    asciiColor: 1,
    asciiRotation: 0
  },
  dither: { dither: 1, ditherSize: 0.5 },
  monoScreen: {
    monoScreen: 1,
    monoScreenSize: 0.35,
    monoScreenAngle: 0.25,
    monoScreenSpread: 0.3,
    monoScreenShape: 0,
    monoScreenInvert: 0
  },
  engraving: {
    engraving: 1,
    engravingSpacing: 7 / 17,
    engravingMinThickness: 0.2,
    engravingMaxThickness: 3.2 / 7,
    engravingAngle: 0.25,
    engravingContrast: 7 / 15,
    engravingSharpness: 0.59,
    engravingWave: 0.2,
    engravingWaveFrequency: 2 / 9
  },
  crosshatch: {
    crosshatch: 1,
    crosshatchSpacing: 7 / 25,
    crosshatchThickness: 0.25,
    crosshatchAngle: 0.25,
    crosshatchContrast: 1 / 3,
    crosshatchEdges: 0.5,
    crosshatchLineWeight: 0,
    crosshatchWave: 0.33,
    crosshatchWaveFrequency: 2 / 9
  },
  kuwahara: {
    kuwahara: 1,
    kuwaharaRadius: 1 / 7,
    kuwaharaSharpness: 5 / 16,
    kuwaharaSaturation: 0.5
  }
};
var HF_COLOR_GRADING_ANIMATABLE_PROPERTIES = [
  { path: "intensity", name: "--hf-color-grading-intensity", min: 0, max: 1 },
  { path: "lut.intensity", name: "--hf-color-grading-lut-intensity", min: 0, max: 1 },
  { path: "adjust.exposure", name: "--hf-color-grading-exposure", min: -2, max: 2 },
  { path: "effects.blur", name: "--hf-color-grading-blur", min: 0, max: 1 },
  { path: "effects.bloom", name: "--hf-color-grading-bloom", min: 0, max: 3 },
  { path: "effects.kuwahara", name: "--hf-color-grading-kuwahara", min: 0, max: 1 },
  { path: "effects.pixelate", name: "--hf-color-grading-pixelate", min: 0, max: 1 },
  { path: "effects.ascii", name: "--hf-color-grading-ascii", min: 0, max: 1 },
  { path: "effects.dither", name: "--hf-color-grading-dither", min: 0, max: 1 }
];
function effectLimit(key) {
  return EFFECT_LIMIT_OVERRIDES[key] ?? UNIT_LIMIT;
}
var PALETTE_EFFECT_KEYS = /* @__PURE__ */ new Set([
  "ascii",
  "dither",
  "monoScreen",
  "engraving",
  "crosshatch"
]);
var MULTIPASS_EFFECT_KEYS = /* @__PURE__ */ new Set(["blur", "bloom", "kuwahara"]);
function getHfColorGradingCapabilities() {
  return {
    version: COLOR_GRADING_CONTRACT_VERSION,
    targetTags: ["img", "video"],
    colorSpace: HF_COLOR_GRADING_COLOR_SPACE,
    intensity: { identity: 1, min: 0, max: 1 },
    palette: { minColors: 2, maxColors: 6, colorFormat: "#rrggbb" },
    lut: {
      format: "3d-cube",
      maxCubeSize: DEFAULT_MAX_CUBE_LUT_SIZE,
      intensity: { ...UNIT_LIMIT }
    },
    presets: [...HF_COLOR_GRADING_GRADE_PRESETS, ...HF_COLOR_GRADING_EFFECT_PRESETS].map((preset2) => ({
      id: preset2.id,
      label: preset2.label,
      intensity: preset2.intensity
    })),
    example: COLOR_GRADING_EXAMPLE,
    adjust: HF_COLOR_GRADING_ADJUST_KEYS.map((key) => ({
      key,
      identity: ADJUST_ZERO[key],
      ...ADJUST_LIMITS[key]
    })),
    wheels: {
      zones: HF_COLOR_GRADING_WHEEL_KEYS,
      controls: {
        hue: {
          identity: 0,
          unit: "degrees",
          wrap: true,
          min: COLOR_GRADING_ADVANCED_LIMITS.hueDegrees.min,
          maxExclusive: COLOR_GRADING_ADVANCED_LIMITS.hueDegrees.max
        },
        amount: { identity: 0, ...WHEEL_LIMITS.amount },
        level: { identity: 0, ...WHEEL_LIMITS.level }
      }
    },
    curves: {
      channels: HF_COLOR_GRADING_CURVE_KEYS,
      input: { min: 0, max: 1 },
      output: { min: 0, max: 1 },
      minPoints: 2,
      maxPoints: COLOR_GRADING_MAX_CURVE_POINTS,
      implicitEndpoints: true,
      endpointsCountTowardMax: true
    },
    hueCurves: {
      channels: HF_COLOR_GRADING_HUE_CURVE_KEYS.map((key) => ({
        key,
        input: { min: 0, maxExclusive: 360, unit: "degrees", wrap: true },
        output: HUE_CURVE_LIMITS[key]
      })),
      minPoints: 3,
      maxPoints: COLOR_GRADING_MAX_CURVE_POINTS
    },
    secondaries: {
      max: COLOR_GRADING_MAX_SECONDARIES,
      hue: {
        center: {
          min: COLOR_GRADING_ADVANCED_LIMITS.hueDegrees.min,
          maxExclusive: COLOR_GRADING_ADVANCED_LIMITS.hueDegrees.max,
          unit: "degrees",
          wrap: true
        },
        range: { ...COLOR_GRADING_ADVANCED_LIMITS.secondaryHueRange, unit: "degrees" },
        softness: { ...COLOR_GRADING_ADVANCED_LIMITS.secondaryHueSoftness, unit: "degrees" },
        rangePlusSoftnessMax: COLOR_GRADING_ADVANCED_LIMITS.secondaryHueCombinedMax
      },
      saturation: {
        min: { ...UNIT_LIMIT },
        max: { ...UNIT_LIMIT },
        relation: "min < max",
        softness: { ...COLOR_GRADING_ADVANCED_LIMITS.secondarySoftRangeSoftness }
      },
      luma: {
        min: { ...UNIT_LIMIT },
        max: { ...UNIT_LIMIT },
        relation: "min < max",
        softness: { ...COLOR_GRADING_ADVANCED_LIMITS.secondarySoftRangeSoftness }
      },
      correction: {
        hueShift: { ...COLOR_GRADING_ADVANCED_LIMITS.secondaryHueShift, unit: "degrees" },
        saturation: { ...COLOR_GRADING_ADVANCED_LIMITS.signedUnit },
        luma: { ...COLOR_GRADING_ADVANCED_LIMITS.signedUnit },
        temperature: { ...COLOR_GRADING_ADVANCED_LIMITS.signedUnit },
        tint: { ...COLOR_GRADING_ADVANCED_LIMITS.signedUnit }
      }
    },
    effectFamilies: EFFECT_FAMILIES,
    details: HF_COLOR_GRADING_DETAIL_KEYS.map((key) => ({
      key,
      identity: DETAIL_DEFAULTS[key],
      ...DETAIL_LIMITS[key]
    })),
    effects: HF_COLOR_GRADING_ACTIVE_EFFECT_KEYS.map((key) => {
      const apply = HF_COLOR_GRADING_EFFECT_APPLY_DEFAULTS[key];
      return {
        key,
        ...EFFECT_METADATA[key],
        apply: { ...apply },
        supportsPalette: PALETTE_EFFECT_KEYS.has(key),
        renderLane: MULTIPASS_EFFECT_KEYS.has(key) ? "multipass" : "single-pass",
        controls: HF_COLOR_GRADING_EFFECT_KEYS.filter((control) => Object.hasOwn(apply, control)).map((control) => ({
          key: control,
          identity: EFFECT_DEFAULTS[control],
          recommended: apply[control] ?? EFFECT_DEFAULTS[control],
          ...effectLimit(control)
        }))
      };
    }),
    palettes: HF_COLOR_GRADING_PALETTES.map(({ id, label, group, colors }) => ({
      id,
      label,
      group,
      colors
    })),
    animatable: HF_COLOR_GRADING_ANIMATABLE_PROPERTIES
  };
}
var EFFECT_PALETTE_COLOR = /^#[0-9a-f]{6}$/i;
function normalizePalette(value) {
  if (!Array.isArray(value) || value.length < 2 || value.length > 6)
    return null;
  if (!value.every((color) => typeof color === "string" && EFFECT_PALETTE_COLOR.test(color))) {
    return null;
  }
  return value.map((color) => color.toLowerCase());
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function clamp(value, min, max) {
  if (!Number.isFinite(value))
    return 0;
  return Math.min(max, Math.max(min, value));
}
function clampUnit2(value, fallback) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed))
    return fallback;
  return Math.min(1, Math.max(0, parsed));
}
function readLimitedValue(value, limit) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed))
    return 0;
  return clamp(parsed, limit.min, limit.max);
}
function wrapDegrees(value, fallback = 0) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed))
    return fallback;
  return (parsed % 360 + 360) % 360;
}
function smoothstep(min, max, value) {
  const normalized = clamp((value - min) / (max - min), 0, 1);
  return normalized * normalized * (3 - 2 * normalized);
}
function softRangeMask(value, min, max, softness) {
  if (value < min) {
    return softness <= 0 ? 0 : smoothstep(min - softness, min, value);
  }
  if (value > max) {
    return softness <= 0 ? 0 : 1 - smoothstep(max, max + softness, value);
  }
  return 1;
}
function calculateHfColorGradingSecondaryMask(hue, saturation, luma, key) {
  const hueDistance = Math.abs(((hue - key.hue.center + 540) % 360 + 360) % 360 - 180);
  const hueMask = key.hue.range < 179.999 && saturation < 1e-3 ? 0 : hueDistance <= key.hue.range ? 1 : key.hue.softness <= 0 ? 0 : 1 - smoothstep(key.hue.range, key.hue.range + key.hue.softness, hueDistance);
  return hueMask * softRangeMask(saturation, key.saturation.min, key.saturation.max, key.saturation.softness) * softRangeMask(luma, key.luma.min, key.luma.max, key.luma.softness);
}
function normalizeWheels(value) {
  const wheels = isRecord(value) ? value : {};
  return HF_COLOR_GRADING_WHEEL_KEYS.reduce((result, key) => {
    const wheel = isRecord(wheels[key]) ? wheels[key] : {};
    result[key] = {
      hue: wrapDegrees(wheel.hue, TONAL_WHEEL_DEFAULT.hue),
      amount: readLimitedValue(wheel.amount ?? TONAL_WHEEL_DEFAULT.amount, WHEEL_LIMITS.amount),
      level: readLimitedValue(wheel.level ?? TONAL_WHEEL_DEFAULT.level, WHEEL_LIMITS.level)
    };
    return result;
  }, {
    shadows: { ...TONAL_WHEEL_DEFAULT },
    midtones: { ...TONAL_WHEEL_DEFAULT },
    highlights: { ...TONAL_WHEEL_DEFAULT }
  });
}
function normalizeCurvePoint(value) {
  if (!Array.isArray(value) || value.length !== 2)
    return null;
  const input = Number(value[0]);
  const output = Number(value[1]);
  return Number.isFinite(input) && Number.isFinite(output) ? [clamp(input, 0, 1), clamp(output, 0, 1)] : null;
}
function hasDuplicateCurveInputs(points) {
  return points.some((point, index) => index > 0 && point[0] === points[index - 1]?.[0]);
}
function completeCurveEndpoints(points) {
  if ((points[0]?.[0] ?? 0) > 0)
    points.unshift([0, 0]);
  if ((points.at(-1)?.[0] ?? 1) < 1)
    points.push([1, 1]);
}
function normalizeCurve(value) {
  if (!Array.isArray(value) || value.length < 2)
    return RGB_CURVE_IDENTITY;
  const points = [];
  for (const valuePoint of value) {
    const point = normalizeCurvePoint(valuePoint);
    if (!point)
      return RGB_CURVE_IDENTITY;
    points.push(point);
  }
  points.sort((a, b) => a[0] - b[0]);
  if (hasDuplicateCurveInputs(points))
    return RGB_CURVE_IDENTITY;
  completeCurveEndpoints(points);
  if (points.length > COLOR_GRADING_MAX_CURVE_POINTS)
    return RGB_CURVE_IDENTITY;
  return points;
}
function normalizeCurves(value) {
  const curves = isRecord(value) ? value : {};
  return HF_COLOR_GRADING_CURVE_KEYS.reduce((result, key) => {
    result[key] = normalizeCurve(curves[key]);
    return result;
  }, {
    master: RGB_CURVE_IDENTITY,
    red: RGB_CURVE_IDENTITY,
    green: RGB_CURVE_IDENTITY,
    blue: RGB_CURVE_IDENTITY
  });
}
function normalizeHueCurvePoint(value, limit) {
  if (!Array.isArray(value) || value.length !== 2)
    return null;
  const hue = Number(value[0]);
  const delta = Number(value[1]);
  return Number.isFinite(hue) && Number.isFinite(delta) ? [wrapDegrees(hue), clamp(delta, limit.min, limit.max)] : null;
}
function normalizeHueCurve(value, limit) {
  if (!Array.isArray(value) || value.length < 3 || value.length > COLOR_GRADING_MAX_CURVE_POINTS) {
    return HUE_CURVE_IDENTITY;
  }
  const points = [];
  for (const candidate of value) {
    const point = normalizeHueCurvePoint(candidate, limit);
    if (!point)
      return HUE_CURVE_IDENTITY;
    points.push(point);
  }
  points.sort((a, b) => a[0] - b[0]);
  return hasDuplicateCurveInputs(points) ? HUE_CURVE_IDENTITY : points;
}
function normalizeHueCurves(value) {
  const curves = isRecord(value) ? value : {};
  return HF_COLOR_GRADING_HUE_CURVE_KEYS.reduce((result, key) => {
    result[key] = normalizeHueCurve(curves[key], HUE_CURVE_LIMITS[key]);
    return result;
  }, {
    hueVsHue: HUE_CURVE_IDENTITY,
    hueVsSaturation: HUE_CURVE_IDENTITY,
    hueVsLuma: HUE_CURVE_IDENTITY
  });
}
function normalizeSoftRange(value) {
  const range = isRecord(value) ? value : {};
  const first = readLimitedValue(range.min ?? SECONDARY_SOFT_RANGE_DEFAULT.min, UNIT_LIMIT);
  const second = readLimitedValue(range.max ?? SECONDARY_SOFT_RANGE_DEFAULT.max, UNIT_LIMIT);
  return {
    min: Math.min(first, second),
    max: Math.max(first, second),
    softness: readLimitedValue(range.softness ?? SECONDARY_SOFT_RANGE_DEFAULT.softness, COLOR_GRADING_ADVANCED_LIMITS.secondarySoftRangeSoftness)
  };
}
function normalizeSecondaryHue(value) {
  const hue = isRecord(value) ? value : {};
  const range = readLimitedValue(hue.range ?? SECONDARY_HUE_DEFAULT.range, COLOR_GRADING_ADVANCED_LIMITS.secondaryHueRange);
  return {
    center: wrapDegrees(hue.center, SECONDARY_HUE_DEFAULT.center),
    range,
    softness: readLimitedValue(hue.softness ?? SECONDARY_HUE_DEFAULT.softness, {
      min: COLOR_GRADING_ADVANCED_LIMITS.secondaryHueSoftness.min,
      max: COLOR_GRADING_ADVANCED_LIMITS.secondaryHueCombinedMax - range
    })
  };
}
function normalizeSecondaryCorrection(value) {
  return {
    hueShift: readLimitedValue(value.hueShift ?? 0, COLOR_GRADING_ADVANCED_LIMITS.secondaryHueShift),
    saturation: readLimitedValue(value.saturation ?? 0, COLOR_GRADING_ADVANCED_LIMITS.signedUnit),
    luma: readLimitedValue(value.luma ?? 0, COLOR_GRADING_ADVANCED_LIMITS.signedUnit),
    temperature: readLimitedValue(value.temperature ?? 0, COLOR_GRADING_ADVANCED_LIMITS.signedUnit),
    tint: readLimitedValue(value.tint ?? 0, COLOR_GRADING_ADVANCED_LIMITS.signedUnit)
  };
}
function normalizeSecondary(value) {
  if (!isRecord(value) || !isRecord(value.key) || !isRecord(value.correction))
    return null;
  return {
    enabled: value.enabled !== false,
    key: {
      hue: normalizeSecondaryHue(value.key.hue),
      saturation: normalizeSoftRange(value.key.saturation),
      luma: normalizeSoftRange(value.key.luma)
    },
    correction: normalizeSecondaryCorrection(value.correction)
  };
}
function normalizeSecondaries(value) {
  if (!Array.isArray(value))
    return [];
  const result = [];
  for (const candidate of value.slice(0, COLOR_GRADING_MAX_SECONDARIES)) {
    const secondary = normalizeSecondary(candidate);
    if (secondary)
      result.push(secondary);
  }
  return result;
}
function normalizePresetId(value) {
  if (value == null)
    return null;
  const preset2 = String(value).trim();
  return preset2 ? preset2 : null;
}
function normalizeLut(value) {
  if (value == null)
    return null;
  if (typeof value === "string") {
    const src = value.trim();
    return src ? { src, intensity: 1 } : null;
  }
  if (!isRecord(value))
    return null;
  const rawSrc = value.src;
  if (typeof rawSrc !== "string" || rawSrc.trim() === "")
    return null;
  return {
    src: rawSrc.trim(),
    intensity: clampUnit2(value.intensity, 1)
  };
}
function readColorGradingObject(raw) {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed)
      return null;
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        return isRecord(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }
    return { preset: trimmed };
  }
  return isRecord(raw) ? raw : null;
}
function resolveStringVariableRef(value, variables) {
  const match = value.trim().match(VARIABLE_REF_RE);
  if (!match)
    return value;
  const key = match[1] ?? match[2] ?? "";
  return key && Object.hasOwn(variables, key) ? variables[key] : value;
}
function resolveHfColorGradingVariables(raw, variables) {
  if (typeof raw === "string") {
    const direct = resolveStringVariableRef(raw, variables);
    if (direct !== raw)
      return direct;
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{"))
      return raw;
    try {
      return resolveHfColorGradingVariables(JSON.parse(trimmed), variables);
    } catch {
      return raw;
    }
  }
  if (Array.isArray(raw)) {
    return raw.map((value) => resolveHfColorGradingVariables(value, variables));
  }
  if (!isRecord(raw))
    return raw;
  const resolved = {};
  for (const [key, value] of Object.entries(raw)) {
    resolved[key] = resolveHfColorGradingVariables(value, variables);
  }
  return resolved;
}
function getHfColorGradingPreset(id) {
  if (!id)
    return null;
  return PRESETS_BY_ID.get(id) ?? null;
}
function normalizeHfColorGrading(raw) {
  const grading = readColorGradingObject(raw);
  if (!grading)
    return null;
  if (grading.enabled === false)
    return null;
  const presetId = normalizePresetId(grading.preset);
  const preset2 = getHfColorGradingPreset(presetId);
  const presetAdjust = preset2?.adjust ?? ADJUST_ZERO;
  const presetDetails = preset2?.details ?? DETAIL_DEFAULTS;
  const presetEffects = preset2?.effects ?? EFFECT_DEFAULTS;
  const rawAdjust = isRecord(grading.adjust) ? grading.adjust : {};
  const rawDetails = isRecord(grading.details) ? grading.details : {};
  const rawEffects = isRecord(grading.effects) ? grading.effects : {};
  const adjust = HF_COLOR_GRADING_ADJUST_KEYS.reduce((result, key) => {
    result[key] = readLimitedValue(rawAdjust[key] ?? presetAdjust[key], ADJUST_LIMITS[key]);
    return result;
  }, { ...ADJUST_ZERO });
  const details = HF_COLOR_GRADING_DETAIL_KEYS.reduce((result, key) => {
    result[key] = readLimitedValue(rawDetails[key] ?? presetDetails[key], DETAIL_LIMITS[key]);
    return result;
  }, { ...DETAIL_DEFAULTS });
  const effects = HF_COLOR_GRADING_EFFECT_KEYS.reduce((result, key) => {
    result[key] = readLimitedValue(rawEffects[key] ?? presetEffects[key], EFFECT_LIMIT_OVERRIDES[key] ?? UNIT_LIMIT);
    return result;
  }, { ...EFFECT_DEFAULTS });
  return {
    enabled: true,
    preset: presetId,
    intensity: clampUnit2(grading.intensity, preset2?.intensity ?? 1),
    adjust,
    wheels: normalizeWheels(grading.wheels),
    curves: normalizeCurves(grading.curves),
    hueCurves: normalizeHueCurves(grading.hueCurves),
    secondaries: normalizeSecondaries(grading.secondaries),
    details,
    effects,
    palette: normalizePalette(grading.palette),
    lut: normalizeLut(grading.lut),
    colorSpace: typeof grading.colorSpace === "string" && grading.colorSpace.trim() ? grading.colorSpace.trim() : HF_COLOR_GRADING_COLOR_SPACE
  };
}
function normalizeHfColorGradingWithVariables(raw, variables) {
  return normalizeHfColorGrading(resolveHfColorGradingVariables(raw, variables));
}
function hasWheelGrade(wheels) {
  return HF_COLOR_GRADING_WHEEL_KEYS.some((key) => Math.abs(wheels[key].amount) > 1e-4 || Math.abs(wheels[key].level) > 1e-4);
}
function hasHfColorGradingRgbCurveValues(curves) {
  return HF_COLOR_GRADING_CURVE_KEYS.some((key) => curves[key].some(([input, output]) => Math.abs(input - output) > 1e-4));
}
function hasHfColorGradingHueCurveValues(curves) {
  return HF_COLOR_GRADING_HUE_CURVE_KEYS.some((key) => curves[key].some(([, delta]) => Math.abs(delta) > 1e-4));
}
function hasHfColorGradingSecondaryValues(secondaries) {
  return secondaries.some((secondary) => secondary.enabled && Object.values(secondary.correction).some((value) => Math.abs(value) > 1e-4));
}
function authoredHueCurves(curves) {
  return Object.fromEntries(HF_COLOR_GRADING_HUE_CURVE_KEYS.filter((key) => curves[key].length > 0).map((key) => [
    key,
    curves[key]
  ]));
}
function serializeHfColorGrading(grading) {
  const normalized = normalizeHfColorGrading(grading);
  if (!normalized)
    return "";
  const { enabled: _enabled, wheels, curves, hueCurves, secondaries, palette, ...serializable } = normalized;
  return JSON.stringify({
    ...serializable,
    ...hasWheelGrade(wheels) ? { wheels } : {},
    ...hasHfColorGradingRgbCurveValues(curves) ? { curves } : {},
    ...hasHfColorGradingHueCurveValues(hueCurves) ? { hueCurves: authoredHueCurves(hueCurves) } : {},
    // Preserve a keyed secondary even before it changes pixels so Studio and
    // CLI can author its qualifier and correction in separate transactions.
    ...secondaries.length > 0 ? { secondaries } : {},
    ...palette ? { palette } : {}
  });
}
function isHfColorGradingActive(grading) {
  if (!grading?.enabled)
    return false;
  const hasIndependentTreatment = Math.abs(grading.details.vignette) > 1e-4 || Math.abs(grading.details.grain) > 1e-4 || HF_COLOR_GRADING_ACTIVE_EFFECT_KEYS.some((key) => Math.abs(grading.effects[key]) > 1e-4);
  if (hasIndependentTreatment)
    return true;
  if (grading.intensity === 0)
    return false;
  if (grading.lut && grading.lut.intensity !== 0)
    return true;
  return HF_COLOR_GRADING_ADJUST_KEYS.some((key) => Math.abs(grading.adjust[key]) > 1e-4) || (grading.wheels ? hasWheelGrade(grading.wheels) : false) || (grading.curves ? hasHfColorGradingRgbCurveValues(grading.curves) : false) || (grading.hueCurves ? hasHfColorGradingHueCurveValues(grading.hueCurves) : false) || (grading.secondaries ? hasHfColorGradingSecondaryValues(grading.secondaries) : false);
}
function hasHfColorGradingAuthoredValues(grading) {
  if (!grading)
    return false;
  if (grading.secondaries?.length)
    return true;
  return isHfColorGradingActive(grading);
}

// ../core/dist/generated/runtime-inline.js
var RUNTIME_IIFE = '"use strict";(()=>{var RG=Object.create;var Bp=Object.defineProperty;var MG=Object.getOwnPropertyDescriptor;var CG=Object.getOwnPropertyNames;var kG=Object.getPrototypeOf,LG=Object.prototype.hasOwnProperty;var PG=(e,t,n)=>t in e?Bp(e,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):e[t]=n;var Pe=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(n){throw t=0,n}};var NG=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of CG(t))!LG.call(e,o)&&o!==n&&Bp(e,o,{get:()=>t[o],enumerable:!(r=MG(t,o))||r.enumerable});return e};var FG=(e,t,n)=>(n=e!=null?RG(kG(e)):{},NG(t||!e||!e.__esModule?Bp(n,"default",{value:e,enumerable:!0}):n,e));var se=(e,t,n)=>PG(e,typeof t!="symbol"?t+"":t,n);var hL=Pe(($fe,B0)=>{var ve=String,pL=function(){return{isColorSupported:!1,reset:ve,bold:ve,dim:ve,italic:ve,underline:ve,inverse:ve,hidden:ve,strikethrough:ve,black:ve,red:ve,green:ve,yellow:ve,blue:ve,magenta:ve,cyan:ve,white:ve,gray:ve,bgBlack:ve,bgRed:ve,bgGreen:ve,bgYellow:ve,bgBlue:ve,bgMagenta:ve,bgCyan:ve,bgWhite:ve,blackBright:ve,redBright:ve,greenBright:ve,yellowBright:ve,blueBright:ve,magentaBright:ve,cyanBright:ve,whiteBright:ve,bgBlackBright:ve,bgRedBright:ve,bgGreenBright:ve,bgYellowBright:ve,bgBlueBright:ve,bgMagentaBright:ve,bgCyanBright:ve,bgWhiteBright:ve}};B0.exports=pL();B0.exports.createColors=pL});var W0=Pe(()=>{});var bf=Pe((zfe,yL)=>{"use strict";var gL=hL(),bL=W0(),hl=class e extends Error{constructor(t,n,r,o,i,s){super(t),this.name="CssSyntaxError",this.reason=t,i&&(this.file=i),o&&(this.source=o),s&&(this.plugin=s),typeof n<"u"&&typeof r<"u"&&(typeof n=="number"?(this.line=n,this.column=r):(this.line=n.line,this.column=n.column,this.endLine=r.line,this.endColumn=r.column)),this.setMessage(),Error.captureStackTrace&&Error.captureStackTrace(this,e)}setMessage(){this.message=this.plugin?this.plugin+": ":"",this.message+=this.file?this.file:"<css input>",typeof this.line<"u"&&(this.message+=":"+this.line+":"+this.column),this.message+=": "+this.reason}showSourceCode(t){if(!this.source)return"";let n=this.source;t==null&&(t=gL.isColorSupported);let r=d=>d,o=d=>d,i=d=>d;if(t){let{bold:d,gray:f,red:m}=gL.createColors(!0);o=g=>d(m(g)),r=g=>f(g),bL&&(i=g=>bL(g))}let s=n.split(/\\r?\\n/),a=Math.max(this.line-3,0),l=Math.min(this.line+2,s.length),c=String(l).length;return s.slice(a,l).map((d,f)=>{let m=a+1+f,g=" "+(" "+m).slice(-c)+" | ";if(m===this.line){if(d.length>160){let b=20,S=Math.max(0,this.column-b),v=Math.max(this.column+b,this.endColumn+b),A=d.slice(S,v),x=r(g.replace(/\\d/g," "))+d.slice(0,Math.min(this.column-1,b-1)).replace(/[^\\t]/g," ");return o(">")+r(g)+i(A)+`\n `+x+o("^")}let E=r(g.replace(/\\d/g," "))+d.slice(0,this.column-1).replace(/[^\\t]/g," ");return o(">")+r(g)+i(d)+`\n `+E+o("^")}return" "+r(g)+i(d)}).join(`\n`)}toString(){let t=this.showSourceCode();return t&&(t=`\n\n`+t+`\n`),this.name+": "+this.message+t}};yL.exports=hl;hl.default=hl});var U0=Pe((Kfe,wL)=>{"use strict";var Vz=/(<)(\\/?style\\b)/gi,$z=/(<)(!--)/g,jz=/[\\t\\n\\f\\r "#\'()/;[\\\\\\]{}]/;function Mn(e){return typeof e!="string"||!e.includes("<")?e:e.replace(Vz,"\\\\3c $2").replace($z,"\\\\3c $2")}var EL={after:`\n`,beforeClose:`\n`,beforeComment:`\n`,beforeDecl:`\n`,beforeOpen:" ",beforeRule:`\n`,colon:": ",commentLeft:" ",commentRight:" ",emptyBody:"",indent:"    ",semicolon:!1};function qz(e){return e[0].toUpperCase()+e.slice(1)}function SL(e,t){let n="@"+t.name,r=t.params?e.rawValue(t,"params"):"",o=t.raws.afterName;return typeof o>"u"?o=r?" ":"":o===""&&r&&!jz.test(r[0])&&(o=" "),n+o+r}function zz(e){if(!e.prop.startsWith("--"))return!1;let t=e.raws.before;return typeof t>"u"||!/\\S$/.test(t)}function vL(e,t,n){let r=n.nodes,o=r.length-1;for(;o>0&&r[o].type==="comment";)o-=1;let i=e.raw(n,"semicolon"),s=n.type==="document";for(let a=r.length-1;a>=0;a--){let l=r[a],c=o!==a||i;!c&&a<r.length-1&&(l.type==="atrule"&&!l.nodes||l.type==="decl"&&zz(l))&&(c=!0),t.push({document:s,node:l,semicolon:c})}}function xL(e,t,n,r){let o=e.raw(n,"between","beforeOpen");e.builder(Mn(r+o)+"{",n,"start");let i=n.nodes&&n.nodes.length,s=()=>{let a=i?e.raw(n,"after"):e.raw(n,"after","emptyBody");a&&e.builder(Mn(a)),e.builder("}",n,"end"),n.type==="rule"&&n.raws.ownSemicolon&&e.builder(Mn(n.raws.ownSemicolon),n,"end")};i?(t.push(s),vL(e,t,n)):s()}var gl=class e{constructor(t){this.builder=t}atrule(t,n){let r=SL(this,t);if(t.nodes)this.block(t,r);else{let o=(t.raws.between||"")+(n?";":"");this.builder(Mn(r+o),t)}}beforeAfter(t,n){let r;t.type==="decl"?r=this.raw(t,null,"beforeDecl"):t.type==="comment"?r=this.raw(t,null,"beforeComment"):n==="before"?r=this.raw(t,null,"beforeRule"):r=this.raw(t,null,"beforeClose");let o=t.parent,i=0;for(;o&&o.type!=="root";)i+=1,o=o.parent;if(r.includes(`\n`)){let s=this.raw(t,null,"indent");if(s.length)for(let a=0;a<i;a++)r+=s}return r}block(t,n){let r=this.raw(t,"between","beforeOpen");this.builder(Mn(n+r)+"{",t,"start");let o;t.nodes&&t.nodes.length?(this.body(t),o=this.raw(t,"after")):o=this.raw(t,"after","emptyBody"),o&&this.builder(Mn(o)),this.builder("}",t,"end")}body(t){let n=e.prototype,r=["atrule","block","body","rule","stringify"].every(i=>this[i]===n[i]),o=[];for(vL(this,o,t);o.length>0;){let i=o.pop();if(typeof i=="function"){i();continue}let s=i.node,a=this.raw(s,"before");a&&this.builder(i.document?a:Mn(a)),r&&s.type==="rule"?xL(this,o,s,this.rawValue(s,"selector")):r&&s.type==="atrule"&&s.nodes?xL(this,o,s,SL(this,s)):this.stringify(s,i.semicolon)}}comment(t){let n=this.raw(t,"left","commentLeft"),r=this.raw(t,"right","commentRight");this.builder(Mn("/*"+n+t.text+r+"*/"),t)}decl(t,n){let r=t.raws,o=this.raw(t,"between","colon"),i=t.prop+o+this.rawValue(t,"value");t.important&&(i+=r.important||" !important"),n&&(i+=";"),this.builder(Mn(i),t)}document(t){this.body(t)}raw(t,n,r){let o;if(r||(r=n),n&&(o=t.raws[n],typeof o<"u"))return o;let i=t.parent;if(r==="before"&&(!i||i.type==="root"&&i.first===t||i&&i.type==="document"))return"";if(!i)return EL[r];let s=t.root(),a=s.rawCache||(s.rawCache={});if(typeof a[r]<"u")return a[r];if(r==="before"||r==="after")return this.beforeAfter(t,r);{let l="raw"+qz(r);this[l]?o=this[l](s,t):s.walk(c=>{if(o=c.raws[n],typeof o<"u")return!1})}return typeof o>"u"&&(o=EL[r]),a[r]=o,o}rawBeforeClose(t){let n;return t.walk(r=>{if(r.nodes&&r.nodes.length>0&&typeof r.raws.after<"u")return n=r.raws.after,n.includes(`\n`)&&(n=n.replace(/[^\\n]+$/,"")),!1}),n&&(n=n.replace(/\\S/g,"")),n}rawBeforeComment(t,n){let r;return t.walkComments(o=>{if(typeof o.raws.before<"u")return r=o.raws.before,r.includes(`\n`)&&(r=r.replace(/[^\\n]+$/,"")),!1}),typeof r>"u"?r=this.raw(n,null,"beforeDecl"):r&&(r=r.replace(/\\S/g,"")),r}rawBeforeDecl(t,n){let r;return t.walkDecls(o=>{if(typeof o.raws.before<"u")return r=o.raws.before,r.includes(`\n`)&&(r=r.replace(/[^\\n]+$/,"")),!1}),typeof r>"u"?r=this.raw(n,null,"beforeRule"):r&&(r=r.replace(/\\S/g,"")),r}rawBeforeOpen(t){let n;return t.walk(r=>{if(r.type!=="decl"&&(n=r.raws.between,typeof n<"u"))return!1}),n}rawBeforeRule(t){let n;return t.walk(r=>{if(r.nodes&&(r.parent!==t||t.first!==r)&&typeof r.raws.before<"u")return n=r.raws.before,n.includes(`\n`)&&(n=n.replace(/[^\\n]+$/,"")),!1}),n&&(n=n.replace(/\\S/g,"")),n}rawColon(t){let n;return t.walkDecls(r=>{if(typeof r.raws.between<"u")return n=r.raws.between.replace(/[^\\s:]/g,""),!1}),n}rawEmptyBody(t){let n;return t.walk(r=>{if(r.nodes&&r.nodes.length===0&&(n=r.raws.after,typeof n<"u"))return!1}),n}rawIndent(t){if(t.raws.indent)return t.raws.indent;let n;return t.walk(r=>{let o=r.parent;if(o&&o!==t&&o.parent&&o.parent===t&&typeof r.raws.before<"u"){let i=r.raws.before.split(`\n`);return n=i[i.length-1],n=n.replace(/\\S/g,""),!1}}),n}rawSemicolon(t){let n;return t.walk(r=>{if(r.nodes&&r.nodes.length&&r.last.type==="decl"&&(n=r.raws.semicolon,typeof n<"u"))return!1}),n}rawValue(t,n){let r=t[n],o=t.raws[n];return o&&o.value===r?o.raw:r}root(t){if(t.source&&t.source.input.hasBOM&&this.builder("\\uFEFF",t,"start"),this.body(t),t.raws.after){let n=t.raws.after,r=t.parent&&t.parent.type==="document";this.builder(r?n:Mn(n))}}rule(t){this.block(t,this.rawValue(t,"selector")),t.raws.ownSemicolon&&this.builder(Mn(t.raws.ownSemicolon),t,"end")}stringify(t,n){if(!this[t.type])throw new Error("Unknown AST node type "+t.type+". Maybe you need to change PostCSS stringifier.");this[t.type](t,n)}};wL.exports=gl;gl.default=gl});var bl=Pe((Xfe,AL)=>{"use strict";var Kz=U0();function V0(e,t){new Kz(t).stringify(e)}AL.exports=V0;V0.default=V0});var yl=Pe((Yfe,$0)=>{"use strict";$0.exports.isClean=Symbol("isClean");$0.exports.my=Symbol("my")});var xl=Pe((Jfe,TL)=>{"use strict";var Xz=bf(),Yz=U0(),Jz=bl(),{isClean:El,my:Qz}=yl();function Zz(e,t){let n=new e.constructor,r=[[e,n,t]];for(;r.length>0;){let[o,i,s]=r.pop();for(let a in o){if(!Object.prototype.hasOwnProperty.call(o,a)||a==="proxyCache")continue;let l=o[a],c=typeof l;if(a==="parent"&&c==="object")s&&(i[a]=s);else if(a==="source")i[a]=l;else if(Array.isArray(l)){let d=[];i[a]=d;for(let f of l){let m=new f.constructor;d.push(m),r.push([f,m,i])}}else{if(c==="object"&&l!==null){let d=new l.constructor;r.push([l,d,void 0]),l=d}i[a]=l}}}return n}function jn(e,t){if(t&&typeof t.offset<"u")return t.offset;let n=1,r=1,o=0;for(let i=0;i<e.length;i++){if(r===t.line&&n===t.column){o=i;break}e[i]===`\n`?(n=1,r+=1):n+=1}return o}var Sl=class e{get proxyOf(){return this}constructor(t={}){this.raws={},this[El]=!1,this[Qz]=!0;for(let n of Object.keys(t))if(n!=="__proto__")if(n==="nodes"){this.nodes=[];for(let r of t[n])typeof r.clone=="function"&&r.parent?this.append(r.clone()):this.append(r)}else this[n]=t[n]}addToError(t){if(t.postcssNode=this,t.stack&&this.source&&/\\n\\s{4}at /.test(t.stack)){let n=this.source;t.stack=t.stack.replace(/\\n\\s{4}at /,`$&${n.input.from}:${n.start.line}:${n.start.column}$&`)}return t}after(t){return this.parent.insertAfter(this,t),this}assign(t={}){for(let n in t)this[n]=t[n];return this}before(t){return this.parent.insertBefore(this,t),this}cleanRaws(t){delete this.raws.before,delete this.raws.after,t||delete this.raws.between}clone(t={}){let n=Zz(this);for(let r in t)n[r]=t[r];return n}cloneAfter(t={}){let n=this.clone(t);return this.parent.insertAfter(this,n),n}cloneBefore(t={}){let n=this.clone(t);return this.parent.insertBefore(this,n),n}error(t,n={}){if(this.source){let{end:r,start:o}=this.rangeBy(n);return this.source.input.error(t,{column:o.column,line:o.line},{column:r.column,line:r.line},n)}return new Xz(t)}getProxyProcessor(){return{get(t,n){return n==="proxyOf"?t:n==="root"?()=>t.root().toProxy():t[n]},set(t,n,r){return t[n]===r||(t[n]=r,(n==="prop"||n==="value"||n==="name"||n==="params"||n==="important"||n==="text")&&t.markDirty()),!0}}}markClean(){this[El]=!0}markDirty(){if(this[El]){this[El]=!1;let t=this;for(;t=t.parent;)t[El]=!1}}next(){if(!this.parent)return;let t=this.parent.index(this);return this.parent.nodes[t+1]}positionBy(t={}){let n="document"in this.source.input?this.source.input.document:this.source.input.css,r={column:this.source.start.column,line:this.source.start.line,offset:jn(n,this.source.start)};if(t.index)r=this.positionInside(t.index);else if(t.word){let i=n.slice(jn(n,this.source.start),jn(n,this.source.end)).indexOf(t.word);i!==-1&&(r=this.positionInside(i))}return r}positionInside(t){let n=this.source.start.column,r=this.source.start.line,o="document"in this.source.input?this.source.input.document:this.source.input.css,i=jn(o,this.source.start),s=i+t;for(let a=i;a<s;a++)o[a]===`\n`?(n=1,r+=1):n+=1;return{column:n,line:r,offset:s}}prev(){if(!this.parent)return;let t=this.parent.index(this);return this.parent.nodes[t-1]}rangeBy(t={}){let n="document"in this.source.input?this.source.input.document:this.source.input.css,r={column:this.source.start.column,line:this.source.start.line,offset:jn(n,this.source.start)},o=this.source.end?{column:this.source.end.column+1,line:this.source.end.line,offset:typeof this.source.end.offset=="number"?this.source.end.offset:jn(n,this.source.end)+1}:{column:r.column+1,line:r.line,offset:r.offset+1};if(t.word){let s=n.slice(jn(n,this.source.start),jn(n,this.source.end)).indexOf(t.word);s!==-1&&(r=this.positionInside(s),o=this.positionInside(s+t.word.length))}else t.start?r={column:t.start.column,line:t.start.line,offset:jn(n,t.start)}:typeof t.index=="number"&&(r=this.positionInside(t.index)),t.end?o={column:t.end.column,line:t.end.line,offset:jn(n,t.end)}:typeof t.endIndex=="number"?o=this.positionInside(t.endIndex):typeof t.index=="number"&&(o=this.positionInside(t.index+1));return(o.line<r.line||o.line===r.line&&o.column<=r.column)&&(o={column:r.column+1,line:r.line,offset:r.offset+1}),{end:o,start:r}}raw(t,n){return new Yz().raw(this,t,n)}remove(){return this.parent&&this.parent.removeChild(this),this.parent=void 0,this}replaceWith(...t){if(this.parent){let n=this,r=!1;for(let o of t)o===this?r=!0:r?(this.parent.insertAfter(n,o),n=o):this.parent.insertBefore(n,o);r||this.remove()}return this}root(){let t=this;for(;t.parent&&t.parent.type!=="document";)t=t.parent;return t}toJSON(t,n){let r=n==null;n=n||new Map;let o=[],i=[[this,o,0]];for(let a=0;a<i.length;a++){let[l,c,d]=i[a],f={};c[d]=f;for(let m in l){if(!Object.prototype.hasOwnProperty.call(l,m)||m==="parent"||m==="proxyCache")continue;let g=l[m];if(Array.isArray(g)){let E=[];f[m]=E;for(let b=0;b<g.length;b++){let S=g[b];typeof S=="object"&&S.toJSON?S.toJSON===e.prototype.toJSON?i.push([S,E,b]):E[b]=S.toJSON(null,n):E[b]=S}}else if(typeof g=="object"&&g.toJSON)g.toJSON===e.prototype.toJSON?i.push([g,f,m]):f[m]=g.toJSON(null,n);else if(m==="source"){if(g==null)continue;let E=n.get(g.input);E==null&&(E=n.size,n.set(g.input,E)),f[m]={end:g.end,inputId:E,start:g.start}}else f[m]=g}}let s=o[0];return r&&(s.inputs=[...n.keys()].map(a=>a.toJSON())),s}toProxy(){return this.proxyCache||(this.proxyCache=new Proxy(this,this.getProxyProcessor())),this.proxyCache}toString(t=Jz){t.stringify&&(t=t.stringify);let n="";return t(this,r=>{n+=r}),n}warn(t,n,r={}){let o={node:this};for(let i in r)o[i]=r[i];return t.warn(n,o)}};TL.exports=Sl;Sl.default=Sl});var wl=Pe((Qfe,_L)=>{"use strict";var e8=xl(),vl=class extends e8{constructor(t){super(t),this.type="comment"}};_L.exports=vl;vl.default=vl});var Tl=Pe((Zfe,RL)=>{"use strict";var t8=xl(),Al=class extends t8{get variable(){return this.prop.startsWith("--")||this.prop[0]==="$"}constructor(t){t&&typeof t.value<"u"&&typeof t.value!="string"&&(t={...t,value:String(t.value)}),super(t),this.type="decl"}};RL.exports=Al;Al.default=Al});var yr=Pe((eme,IL)=>{"use strict";var CL=wl(),kL=Tl(),ML=xl(),{isClean:LL,my:PL}=yl(),j0,NL,FL,q0;function n8(e){let t=e.slice();for(;t.length>0;){let n=t.pop();if(delete n.source,n.nodes){n.nodes=n.nodes.slice();for(let r of n.nodes)t.push(r)}}return e.slice()}function r8(e){let t=[e];for(;t.length>0;){let n=t.pop();if(n[LL]=!1,n.proxyOf.nodes)for(let r of n.proxyOf.nodes)t.push(r)}}var qn=class e extends ML{get first(){if(this.proxyOf.nodes)return this.proxyOf.nodes[0]}get last(){if(this.proxyOf.nodes)return this.proxyOf.nodes[this.proxyOf.nodes.length-1]}append(...t){for(let n of t){let r=this.normalize(n,this.last);for(let o of r)this.proxyOf.nodes.push(o)}return this.markDirty(),this}cleanRaws(t){let n=[this];for(;n.length>0;){let r=n.pop();if(r!==this&&r.cleanRaws!==e.prototype.cleanRaws){r.cleanRaws(t);continue}if(ML.prototype.cleanRaws.call(r,t),r.nodes)for(let o of r.nodes)n.push(o)}}each(t){if(!this.proxyOf.nodes)return;let n=this.getIterator(),r,o;for(;this.indexes[n]<this.proxyOf.nodes.length&&(r=this.indexes[n],o=t(this.proxyOf.nodes[r],r),o!==!1);)this.indexes[n]+=1;return delete this.indexes[n],o}every(t){return this.nodes.every(t)}getIterator(){this.lastEach||(this.lastEach=0),this.indexes||(this.indexes={}),this.lastEach+=1;let t=this.lastEach;return this.indexes[t]=0,t}getProxyProcessor(){return{get(t,n){return n==="proxyOf"?t:t[n]?n==="each"||typeof n=="string"&&n.startsWith("walk")?(...r)=>t[n](...r.map(o=>typeof o=="function"?(i,s)=>o(i.toProxy(),s):o)):n==="every"||n==="some"?r=>t[n]((o,...i)=>r(o.toProxy(),...i)):n==="root"?()=>t.root().toProxy():n==="nodes"?t.nodes.map(r=>r.toProxy()):n==="first"||n==="last"?t[n].toProxy():t[n]:t[n]},set(t,n,r){return t[n]===r||(t[n]=r,(n==="name"||n==="params"||n==="selector")&&t.markDirty()),!0}}}index(t){return typeof t=="number"?t:(t.proxyOf&&(t=t.proxyOf),this.proxyOf.nodes.indexOf(t))}insertAfter(t,n){let r=this.index(t),o=this.normalize(n,this.proxyOf.nodes[r]).reverse();r=this.index(t);for(let s of o)this.proxyOf.nodes.splice(r+1,0,s);let i;for(let s in this.indexes)i=this.indexes[s],r<i&&(this.indexes[s]=i+o.length);return this.markDirty(),this}insertBefore(t,n){let r=this.index(t),o=r===0?"prepend":!1,i=this.normalize(n,this.proxyOf.nodes[r],o).reverse();r=this.index(t);for(let a of i)this.proxyOf.nodes.splice(r,0,a);let s;for(let a in this.indexes)s=this.indexes[a],r<=s&&(this.indexes[a]=s+i.length);return this.markDirty(),this}normalize(t,n){if(typeof t=="string")t=n8(NL(t).nodes);else if(typeof t>"u")t=[];else if(Array.isArray(t)){t=t.slice(0);for(let o of t)o.parent&&o.parent.removeChild(o,"ignore")}else if(t.type==="root"&&this.type!=="document"){t=t.nodes.slice(0);for(let o of t)o.parent&&o.parent.removeChild(o,"ignore")}else if(t.type)t=[t];else if(t.prop){if(typeof t.value>"u")throw new Error("Value field is missed in node creation");typeof t.value!="string"&&(t.value=String(t.value)),t=[new kL(t)]}else if(t.selector||t.selectors)t=[new q0(t)];else if(t.name)t=[new j0(t)];else if(t.text)t=[new CL(t)];else throw new Error("Unknown node type in node creation");return t.map(o=>(o[PL]||e.rebuild(o),o=o.proxyOf,o.parent&&o.parent.removeChild(o),o[LL]&&r8(o),o.raws||(o.raws={}),typeof o.raws.before>"u"&&n&&typeof n.raws.before<"u"&&(o.raws.before=n.raws.before.replace(/\\S/g,"")),o.parent=this.proxyOf,o))}prepend(...t){t=t.reverse();for(let n of t){let r=this.normalize(n,this.first,"prepend").reverse();for(let o of r)this.proxyOf.nodes.unshift(o);for(let o in this.indexes)this.indexes[o]=this.indexes[o]+r.length}return this.markDirty(),this}push(t){return t.parent=this,this.proxyOf.nodes.push(t),this}removeAll(){for(let t of this.proxyOf.nodes)t.parent=void 0;return this.proxyOf.nodes=[],this.markDirty(),this}removeChild(t){t=this.index(t),this.proxyOf.nodes[t].parent=void 0,this.proxyOf.nodes.splice(t,1);let n;for(let r in this.indexes)n=this.indexes[r],n>=t&&(this.indexes[r]=n-1);return this.markDirty(),this}replaceValues(t,n,r){return r||(r=n,n={}),this.walkDecls(o=>{n.props&&!n.props.includes(o.prop)||n.fast&&!o.value.includes(n.fast)||(o.value=o.value.replace(t,r))}),this.markDirty(),this}some(t){return this.nodes.some(t)}walk(t){if(!this.proxyOf.nodes)return;let n=[{iterator:this.getIterator(),node:this.proxyOf}];for(;n.length>0;){let{iterator:r,node:o}=n[n.length-1],i=o.indexes[r];if(i>=o.proxyOf.nodes.length){delete o.indexes[r],n.pop();let l=n[n.length-1];l&&(l.node.indexes[l.iterator]+=1);continue}let s=o.proxyOf.nodes[i],a;try{a=t(s,i)}catch(l){throw s.addToError(l)}if(a===!1){for(let l of n)delete l.node.indexes[l.iterator];return!1}s.walk&&s.proxyOf.nodes?n.push({iterator:s.getIterator(),node:s}):o.indexes[r]+=1}}walkAtRules(t,n){return n?t instanceof RegExp?this.walk((r,o)=>{if(r.type==="atrule"&&t.test(r.name))return n(r,o)}):this.walk((r,o)=>{if(r.type==="atrule"&&r.name===t)return n(r,o)}):(n=t,this.walk((r,o)=>{if(r.type==="atrule")return n(r,o)}))}walkComments(t){return this.walk((n,r)=>{if(n.type==="comment")return t(n,r)})}walkDecls(t,n){return n?t instanceof RegExp?this.walk((r,o)=>{if(r.type==="decl"&&t.test(r.prop))return n(r,o)}):this.walk((r,o)=>{if(r.type==="decl"&&r.prop===t)return n(r,o)}):(n=t,this.walk((r,o)=>{if(r.type==="decl")return n(r,o)}))}walkRules(t,n){return n?t instanceof RegExp?this.walk((r,o)=>{if(r.type==="rule"&&t.test(r.selector))return n(r,o)}):this.walk((r,o)=>{if(r.type==="rule"&&r.selector===t)return n(r,o)}):(n=t,this.walk((r,o)=>{if(r.type==="rule")return n(r,o)}))}};qn.registerParse=e=>{NL=e};qn.registerRule=e=>{q0=e};qn.registerAtRule=e=>{j0=e};qn.registerRoot=e=>{FL=e};IL.exports=qn;qn.default=qn;qn.rebuild=e=>{let t=[e];for(;t.length>0;){let n=t.pop();if(n.type==="atrule"?Object.setPrototypeOf(n,j0.prototype):n.type==="rule"?Object.setPrototypeOf(n,q0.prototype):n.type==="decl"?Object.setPrototypeOf(n,kL.prototype):n.type==="comment"?Object.setPrototypeOf(n,CL.prototype):n.type==="root"&&Object.setPrototypeOf(n,FL.prototype),n[PL]=!0,n.nodes)for(let r of n.nodes)t.push(r)}}});var yf=Pe((tme,OL)=>{"use strict";var DL=yr(),as=class extends DL{constructor(t){super(t),this.type="atrule"}append(...t){return this.proxyOf.nodes||(this.nodes=[]),super.append(...t)}prepend(...t){return this.proxyOf.nodes||(this.nodes=[]),super.prepend(...t)}};OL.exports=as;as.default=as;DL.registerAtRule(as)});var Ef=Pe((nme,BL)=>{"use strict";var o8=yr(),HL,GL,ti=class extends o8{constructor(t){super({type:"document",...t}),this.nodes||(this.nodes=[])}toResult(t={}){return new HL(new GL,this,t).stringify()}};ti.registerLazyResult=e=>{HL=e};ti.registerProcessor=e=>{GL=e};BL.exports=ti;ti.default=ti});var UL=Pe((rme,WL)=>{var i8="useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict",s8=(e,t=21)=>(n=t)=>{let r="",o=n|0;for(;o-- >0;)r+=e[Math.random()*e.length|0];return r},a8=(e=21)=>{let t="",n=e|0;for(;n-- >0;)t+=i8[Math.random()*64|0];return t};WL.exports={nanoid:a8,customAlphabet:s8}});var Sf=Pe(()=>{});var xf=Pe(()=>{});var z0=Pe(()=>{});var VL=Pe(()=>{});var K0=Pe((fme,zL)=>{"use strict";var{existsSync:l8,readFileSync:u8,realpathSync:c8}=VL(),{dirname:vf,isAbsolute:d8,join:f8,relative:m8,sep:p8}=Sf(),{SourceMapConsumer:$L,SourceMapGenerator:jL}=xf();function qL(e){try{return c8(e)}catch{return e}}function h8(e){return Buffer?Buffer.from(e,"base64").toString():window.atob(e)}var _l=class{constructor(t,n){if(n.map===!1)return;n.unsafeMap&&(this.unsafeMap=!0),this.loadAnnotation(t),this.inline=this.startWith(this.annotation,"data:");let r=n.map?n.map.prev:void 0,o=this.loadMap(n.from,r);!this.mapFile&&n.from&&(this.mapFile=n.from),this.mapFile&&(this.root=vf(this.mapFile)),o&&(this.text=o)}consumer(){return this.consumerCache||(this.consumerCache=new $L(this.json||this.text)),this.consumerCache}decodeInline(t){let n=/^data:application\\/json;charset=utf-?8;base64,/,r=/^data:application\\/json;base64,/,o=/^data:application\\/json;charset=utf-?8,/,i=/^data:application\\/json,/,s=t.match(o)||t.match(i);if(s)return decodeURIComponent(t.substr(s[0].length));let a=t.match(n)||t.match(r);if(a)return h8(t.substr(a[0].length));let l=t.slice(22);throw l=l.slice(0,l.indexOf(",")),new Error("Unsupported source map encoding "+l)}getAnnotationURL(t){return t.replace(/^\\/\\*\\s*# sourceMappingURL=/,"").trim()}isMap(t){return typeof t!="object"?!1:typeof t.mappings=="string"||typeof t._mappings=="string"||Array.isArray(t.sections)}loadAnnotation(t){let n=t.match(/\\/\\*\\s*# sourceMappingURL=/g);if(!n)return;let r=t.lastIndexOf(n.pop()),o=t.indexOf("*/",r);r>-1&&o>-1&&(this.annotation=this.getAnnotationURL(t.substring(r,o)))}loadFile(t,n,r){if(!r&&!this.unsafeMap){if(!/\\.map$/i.test(t)||!n)return;let o=m8(qL(vf(n)),qL(t));if(o===".."||o.startsWith(".."+p8)||d8(o))return}if(this.root=vf(t),l8(t))return this.mapFile=t,u8(t,"utf-8").toString().trim()}loadMap(t,n){if(n===!1)return!1;if(n){if(typeof n=="string")return n;if(typeof n=="function"){let r=n(t);if(r){let o=this.loadFile(r,t,!0);if(!o)throw new Error("Unable to load previous source map: "+r.toString());return o}}else{if(n instanceof $L)return jL.fromSourceMap(n).toString();if(n instanceof jL)return n.toString();if(this.isMap(n))return JSON.stringify(n);throw new Error("Unsupported previous source map format: "+n.toString())}}else{if(this.inline)return this.decodeInline(this.annotation);if(this.annotation){let r=this.annotation;t&&(r=f8(vf(t),r));let o=this.loadFile(r,t,!1);if(o)try{this.json=JSON.parse(o.replace(/^\\)]}\'[^\\n]*\\n/,""))}catch{return}return o}}}startWith(t,n){return t?t.substr(0,n.length)===n:!1}withContent(){return!!(this.consumer().sourcesContent&&this.consumer().sourcesContent.length>0)}};zL.exports=_l;_l.default=_l});var Rl=Pe((mme,QL)=>{"use strict";var{nanoid:g8}=UL(),{isAbsolute:J0,resolve:Q0}=Sf(),{SourceMapConsumer:b8,SourceMapGenerator:y8}=xf(),{fileURLToPath:KL,pathToFileURL:wf}=z0(),XL=bf(),E8=K0(),X0=W0(),Y0=Symbol("lineToIndexCache"),S8=!!(b8&&y8),YL=!!(Q0&&J0);function JL(e){if(e[Y0])return e[Y0];let t=e.css.split(`\n`),n=new Array(t.length),r=0;for(let o=0,i=t.length;o<i;o++)n[o]=r,r+=t[o].length+1;return e[Y0]=n,n}var ls=class{get from(){return this.file||this.id}constructor(t,n={}){if(t===null||typeof t>"u"||typeof t=="object"&&!t.toString)throw new Error(`PostCSS received ${t} instead of CSS string`);if(this.css=t.toString(),this.css[0]==="\\uFEFF"||this.css[0]==="\\uFFFE"?(this.hasBOM=!0,this.css=this.css.slice(1)):this.hasBOM=!1,this.document=this.css,n.document&&(this.document=n.document.toString()),n.from&&(!YL||/^\\w+:\\/\\//.test(n.from)||J0(n.from)?this.file=n.from:this.file=Q0(n.from)),YL&&S8){let r=new E8(this.css,n);if(r.text){this.map=r;let o=r.consumer().file;!this.file&&o&&(this.file=this.mapResolve(o))}}this.file||(this.id="<input css "+g8(6)+">"),this.map&&(this.map.file=this.from)}error(t,n,r,o={}){let i,s,a,l,c;if(n&&typeof n=="object"){let f=n,m=r;if(typeof f.offset=="number"){l=f.offset;let g=this.fromOffset(l);n=g.line,r=g.col}else n=f.line,r=f.column,l=this.fromLineAndColumn(n,r);if(typeof m.offset=="number"){a=m.offset;let g=this.fromOffset(a);s=g.line,i=g.col}else s=m.line,i=m.column,a=this.fromLineAndColumn(m.line,m.column)}else if(r)l=this.fromLineAndColumn(n,r);else{l=n;let f=this.fromOffset(l);n=f.line,r=f.col}let d=this.origin(n,r,s,i);return d?c=new XL(t,d.endLine===void 0?d.line:{column:d.column,line:d.line},d.endLine===void 0?d.column:{column:d.endColumn,line:d.endLine},d.source,d.file,o.plugin):c=new XL(t,s===void 0?n:{column:r,line:n},s===void 0?r:{column:i,line:s},this.css,this.file,o.plugin),c.input={column:r,endColumn:i,endLine:s,endOffset:a,line:n,offset:l,source:this.css},this.file&&(wf&&(c.input.url=wf(this.file).toString()),c.input.file=this.file),c}fromLineAndColumn(t,n){return JL(this)[t-1]+n-1}fromOffset(t){let n=JL(this),r=n[n.length-1],o=0;if(t>=r)o=n.length-1;else{let i=n.length-2,s;for(;o<i;)if(s=o+(i-o>>1),t<n[s])i=s-1;else if(t>=n[s+1])o=s+1;else{o=s;break}}return{col:t-n[o]+1,line:o+1}}mapResolve(t){return/^\\w+:\\/\\//.test(t)?t:Q0(this.map.consumer().sourceRoot||this.map.root||".",t)}origin(t,n,r,o){if(!this.map)return!1;let i=this.map.consumer(),s=i.originalPositionFor({column:n-1,line:t});if(!s.source)return!1;let a;if(typeof r=="number"){let f=i.originalPositionFor({column:o-1,line:r});f.source&&(a=f)}let l;J0(s.source)?l=wf(s.source):l=new URL(s.source,this.map.consumer().sourceRoot||wf(this.map.mapFile));let c={column:s.column+1,endColumn:a&&a.column+1,endLine:a&&a.line,line:s.line,url:l.toString()};if(l.protocol==="file:")if(KL)c.file=KL(l);else throw new Error("file: protocol is not available in this PostCSS build");let d=i.sourceContentFor(s.source);return d&&(c.source=d),c}toJSON(){let t={};for(let n of["hasBOM","css","file","id"])this[n]!=null&&(t[n]=this[n]);return this.map&&(t.map={...this.map},t.map.consumerCache&&(t.map.consumerCache=void 0)),t}};QL.exports=ls;ls.default=ls;X0&&X0.registerInput&&X0.registerInput(ls)});var us=Pe((pme,nP)=>{"use strict";var ZL=yr(),eP,tP,uo=class extends ZL{constructor(t){super(t),this.type="root",this.nodes||(this.nodes=[])}normalize(t,n,r){let o=new Set;for(let s of Array.isArray(t)?t:[t])s&&typeof s=="object"&&!s.parent&&s.raws&&typeof s.raws.before<"u"&&o.add(s.raws);let i=super.normalize(t);if(n){if(r==="prepend")this.nodes.length>1?n.raws.before=this.nodes[1].raws.before:delete n.raws.before;else if(this.first!==n)for(let s of i)o.has(s.raws)||(s.raws.before=n.raws.before)}return i}removeChild(t,n){let r=this.index(t);return!n&&r===0&&this.nodes.length>1&&(this.nodes[1].raws.before=this.nodes[r].raws.before),super.removeChild(t)}toResult(t={}){return new eP(new tP,this,t).stringify()}};uo.registerLazyResult=e=>{eP=e};uo.registerProcessor=e=>{tP=e};nP.exports=uo;uo.default=uo;ZL.registerRoot(uo)});var Z0=Pe((hme,rP)=>{"use strict";var Ml={comma(e){return Ml.split(e,[","],!0)},space(e){let t=[" ",`\n`,"	"];return Ml.split(e,t)},split(e,t,n){if(typeof e!="string")return[];let r=[],o="",i=!1,s=0,a=!1,l="",c=!1;for(let f of e)if(c?c=!1:f==="\\\\"?c=!0:a?f===l&&(a=!1):f===\'"\'||f==="\'"?(a=!0,l=f):f==="("?s+=1:f===")"?s>0&&(s-=1):s===0&&t.includes(f)&&(i=!0),i){let m=o.trim();(n||m!=="")&&r.push(m),o="",i=!1}else o+=f;let d=o.trim();return(n||d!=="")&&r.push(d),r}};rP.exports=Ml;Ml.default=Ml});var Af=Pe((gme,iP)=>{"use strict";var oP=yr(),x8=Z0(),cs=class extends oP{get selectors(){return x8.comma(this.selector)}set selectors(t){let n=this.selector?this.selector.match(/,\\s*/):null,r=n?n[0]:","+this.raw("between","beforeOpen");this.selector=t.join(r)}constructor(t){super(t),this.type="rule",this.nodes||(this.nodes=[])}};iP.exports=cs;cs.default=cs;oP.registerRule(cs)});var lP=Pe((bme,aP)=>{"use strict";var v8=yf(),w8=wl(),A8=Tl(),T8=Rl(),_8=K0(),R8=us(),M8=Af();function sP(e,t){return e.inputs?e.inputs.map(n=>{let r={...n,__proto__:T8.prototype};return r.map&&(r.map={...r.map,__proto__:_8.prototype}),r}):t}function C8(e,t,n){let r={...e};if(delete r.inputs,delete r.nodes,r.source){let{inputId:i,...s}=r.source;r.source=s,i!=null&&(r.source.input=t[i])}let o;if(r.type==="root")o=new R8(r);else if(r.type==="decl")o=new A8(r);else if(r.type==="rule")o=new M8(r);else if(r.type==="comment")o=new w8(r);else if(r.type==="atrule")o=new v8(r);else throw new Error("Unknown node type: "+e.type);if(n){o.nodes=n;for(let i of n)i.parent=o}return o}function Tf(e,t){if(Array.isArray(e))return e.map(o=>Tf(o));let n,r=[{childIndex:0,children:[],inputs:sP(e,t),json:e}];for(;r.length>0;){let o=r[r.length-1],i=o.json.nodes;if(i&&o.childIndex<i.length){let a=i[o.childIndex];o.childIndex+=1,r.push({childIndex:0,children:[],inputs:sP(a,o.inputs),json:a});continue}r.pop();let s=C8(o.json,o.inputs,i?o.children:void 0);r.length>0?r[r.length-1].children.push(s):n=s}return n}aP.exports=Tf;Tf.default=Tf});var ty=Pe((yme,pP)=>{"use strict";var{dirname:_f,relative:cP,resolve:dP,sep:fP}=Sf(),{SourceMapConsumer:mP,SourceMapGenerator:Rf}=xf(),{pathToFileURL:uP}=z0(),k8=Rl(),L8=!!(mP&&Rf),P8=!!(_f&&dP&&cP&&fP),ey=class{constructor(t,n,r,o){this.stringify=t,this.mapOpts=r.map||{},this.root=n,this.opts=r,this.css=o,this.originalCSS=o,this.usesFileUrls=!this.mapOpts.from&&this.mapOpts.absolute,this.memoizedFileURLs=new Map,this.memoizedPaths=new Map,this.memoizedURLs=new Map}addAnnotation(){let t;this.isInline()?t="data:application/json;base64,"+this.toBase64(this.map.toString()):typeof this.mapOpts.annotation=="string"?t=this.mapOpts.annotation:typeof this.mapOpts.annotation=="function"?t=this.mapOpts.annotation(this.opts.to,this.root):t=this.outputFile()+".map";let n=`\n`;this.css.includes(`\\r\n`)&&(n=`\\r\n`),this.css+=n+"/*# sourceMappingURL="+t+" */"}applyPrevMaps(){for(let t of this.previous()){let n=this.toUrl(this.path(t.file)),r=t.root||_f(t.file),o;this.mapOpts.sourcesContent===!1?(o=new mP(t.text),o.sourcesContent&&(o.sourcesContent=null)):o=t.consumer(),this.map.applySourceMap(o,n,this.toUrl(this.path(r)))}}clearAnnotation(){if(this.mapOpts.annotation!==!1){if(this.root){let t;for(let n=this.root.nodes.length-1;n>=0;n--)t=this.root.nodes[n],t.type==="comment"&&t.text.startsWith("# sourceMappingURL=")&&this.root.removeChild(n)}else if(this.css){let t="/*# sourceMappingURL=",n;for(;(n=this.css.lastIndexOf(t))!==-1;){let r=this.css.indexOf("*/",n+t.length);if(r===-1)break;for(;n>0&&this.css[n-1]===`\n`;)n--;this.css=this.css.slice(0,n)+this.css.slice(r+2)}}}}generate(){if(this.clearAnnotation(),P8&&L8&&this.isMap())return this.generateMap();{let t="";return this.stringify(this.root,n=>{t+=n}),[t]}}generateMap(){if(this.root)this.generateString();else if(this.previous().length===1){let t=this.previous()[0].consumer();t.file=this.outputFile(),this.map=Rf.fromSourceMap(t,{ignoreInvalidMapping:!0})}else this.map=new Rf({file:this.outputFile(),ignoreInvalidMapping:!0}),this.map.addMapping({generated:{column:0,line:1},original:{column:0,line:1},source:this.opts.from?this.toUrl(this.path(this.opts.from)):"<no source>"});return this.isSourcesContent()&&this.setSourcesContent(),this.root&&this.previous().length>0&&this.applyPrevMaps(),this.isAnnotation()&&this.addAnnotation(),this.isInline()?[this.css]:[this.css,this.map]}generateString(){this.css="",this.map=new Rf({file:this.outputFile(),ignoreInvalidMapping:!0});let t=1,n=1,r="<no source>",o={generated:{column:0,line:0},original:{column:0,line:0},source:""},i,s;this.stringify(this.root,(a,l,c)=>{if(this.css+=a,l&&c!=="end"&&(o.generated.line=t,o.generated.column=n-1,l.source&&l.source.start?(o.source=this.sourcePath(l),o.original.line=l.source.start.line,o.original.column=l.source.start.column-1,this.map.addMapping(o)):(o.source=r,o.original.line=1,o.original.column=0,this.map.addMapping(o))),s=a.match(/\\n/g),s?(t+=s.length,i=a.lastIndexOf(`\n`),n=a.length-i):n+=a.length,l&&c!=="start"){let d=l.parent||{raws:{}};(!(l.type==="decl"||l.type==="atrule"&&!l.nodes)||l!==d.last||d.raws.semicolon)&&(l.source&&l.source.end?(o.source=this.sourcePath(l),o.original.line=l.source.end.line,o.original.column=l.source.end.column-1,o.generated.line=t,o.generated.column=n-2,this.map.addMapping(o)):(o.source=r,o.original.line=1,o.original.column=0,o.generated.line=t,o.generated.column=n-1,this.map.addMapping(o)))}})}isAnnotation(){return this.isInline()?!0:typeof this.mapOpts.annotation<"u"?this.mapOpts.annotation:this.previous().length?this.previous().some(t=>t.annotation):!0}isInline(){if(typeof this.mapOpts.inline<"u")return this.mapOpts.inline;let t=this.mapOpts.annotation;return typeof t<"u"&&t!==!0?!1:this.previous().length?this.previous().some(n=>n.inline):!0}isMap(){return typeof this.opts.map<"u"?!!this.opts.map:this.previous().length>0}isSourcesContent(){return typeof this.mapOpts.sourcesContent<"u"?this.mapOpts.sourcesContent:this.previous().length?this.previous().some(t=>t.withContent()):!0}outputFile(){return this.opts.to?this.path(this.opts.to):this.opts.from?this.path(this.opts.from):"to.css"}path(t){if(this.mapOpts.absolute||t.charCodeAt(0)===60||/^\\w+:\\/\\//.test(t))return t;let n=this.memoizedPaths.get(t);if(n)return n;let r=this.opts.to?_f(this.opts.to):".";typeof this.mapOpts.annotation=="string"&&(r=_f(dP(r,this.mapOpts.annotation)));let o=cP(r,t);return this.memoizedPaths.set(t,o),o}previous(){if(!this.previousMaps)if(this.previousMaps=[],this.root)this.root.walk(t=>{if(t.source&&t.source.input.map){let n=t.source.input.map;this.previousMaps.includes(n)||this.previousMaps.push(n)}});else{let t=new k8(this.originalCSS,this.opts);t.map&&this.previousMaps.push(t.map)}return this.previousMaps}setSourcesContent(){let t={};if(this.root)this.root.walk(n=>{if(n.source){let r=n.source.input.from;if(r&&!t[r]){t[r]=!0;let o=this.usesFileUrls?this.toFileUrl(r):this.toUrl(this.path(r));this.map.setSourceContent(o,n.source.input.css)}}});else if(this.css){let n=this.opts.from?this.toUrl(this.path(this.opts.from)):"<no source>";this.map.setSourceContent(n,this.css)}}sourcePath(t){return this.mapOpts.from?this.toUrl(this.mapOpts.from):this.usesFileUrls?this.toFileUrl(t.source.input.from):this.toUrl(this.path(t.source.input.from))}toBase64(t){return Buffer?Buffer.from(t).toString("base64"):window.btoa(unescape(encodeURIComponent(t)))}toFileUrl(t){let n=this.memoizedFileURLs.get(t);if(n)return n;if(uP){let r=uP(t).toString();return this.memoizedFileURLs.set(t,r),r}else throw new Error("`map.absolute` option is not available in this PostCSS build")}toUrl(t){let n=this.memoizedURLs.get(t);if(n)return n;fP==="\\\\"&&(t=t.replace(/\\\\/g,"/"));let r=encodeURI(t).replace(/[#?]/g,encodeURIComponent);return this.memoizedURLs.set(t,r),r}};pP.exports=ey});var bP=Pe((Eme,gP)=>{"use strict";var Mf=/[\\t\\n\\f\\r "#\'()/;[\\\\\\]{}]/g,Cf=/[\\t\\n\\f\\r !"#\'():;@[\\\\\\]{}]|\\/(?=\\*)/g,N8=/.[\\r\\n"\'(/\\\\]/,hP=/[\\da-f]/i;gP.exports=function(t,n={}){let r=t.css.valueOf(),o=n.ignoreErrors,i,s,a,l,c,d,f,m,g,E,b=r.length,S=0,v=[],A=[],x=-1;function C(){return S}function O(R){throw t.error("Unclosed "+R,S)}function P(){return A.length===0&&S>=b}function M(R){if(A.length)return A.pop();if(S>=b)return;let H=R?R.ignoreUnclosed:!1;switch(i=r.charCodeAt(S),i){case 10:case 32:case 9:case 13:case 12:{l=S;do l+=1,i=r.charCodeAt(l);while(i===32||i===10||i===9||i===13||i===12);d=["space",r.slice(S,l)],S=l-1;break}case 91:case 93:case 123:case 125:case 58:case 59:case 41:{let W=String.fromCharCode(i);d=[W,W,S];break}case 40:{if(E=v.length?v.pop()[1]:"",g=r.charCodeAt(S+1),E==="url"&&g!==39&&g!==34&&g!==32&&g!==10&&g!==9&&g!==12&&g!==13){l=S;do{if(f=!1,l=r.indexOf(")",l+1),l===-1)if(o||H){l=S;break}else O("bracket");for(m=l;r.charCodeAt(m-1)===92;)m-=1,f=!f}while(f);d=["brackets",r.slice(S,l+1),S,l],S=l}else S<=x?d=["(","(",S]:(l=r.indexOf(")",S+1),s=r.slice(S,l+1),l===-1||N8.test(s)?(x=l===-1?b:l,d=["(","(",S]):(d=["brackets",s,S,l],S=l));break}case 39:case 34:{c=i===39?"\'":\'"\',l=S;do{if(f=!1,l=r.indexOf(c,l+1),l===-1)if(o||H){l=S+1;break}else O("string");for(m=l;r.charCodeAt(m-1)===92;)m-=1,f=!f}while(f);d=["string",r.slice(S,l+1),S,l],S=l;break}case 64:{Mf.lastIndex=S+1,Mf.test(r),Mf.lastIndex===0?l=r.length-1:l=Mf.lastIndex-2,d=["at-word",r.slice(S,l+1),S,l],S=l;break}case 92:{for(l=S,a=!0;r.charCodeAt(l+1)===92;)l+=1,a=!a;if(i=r.charCodeAt(l+1),a&&i!==47&&i!==32&&i!==10&&i!==9&&i!==13&&i!==12&&(l+=1,hP.test(r.charAt(l)))){for(;hP.test(r.charAt(l+1));)l+=1;r.charCodeAt(l+1)===32&&(l+=1)}d=["word",r.slice(S,l+1),S,l],S=l;break}default:{i===47&&r.charCodeAt(S+1)===42?(l=r.indexOf("*/",S+2)+1,l===0&&(o||H?l=r.length:O("comment")),d=["comment",r.slice(S,l+1),S,l],S=l):(Cf.lastIndex=S+1,Cf.test(r),Cf.lastIndex===0?l=r.length-1:l=Cf.lastIndex-2,d=["word",r.slice(S,l+1),S,l],v.push(d),S=l);break}}return S++,d}function N(R){A.push(R)}return{back:N,endOfFile:P,nextToken:M,position:C}}});var xP=Pe((Sme,SP)=>{"use strict";var F8=yf(),I8=wl(),D8=Tl(),O8=us(),yP=Af(),H8=bP(),EP={empty:!0,space:!0};function G8(e){for(let t=e.length-1;t>=0;t--){let n=e[t],r=n[3]||n[2];if(r)return r}}function ny(e,t,n){let r="";for(let o=t;o<n;o++)r+=e[o][1];return r}var ry=class{constructor(t){this.input=t,this.root=new O8,this.current=this.root,this.spaces="",this.semicolon=!1,this.createTokenizer(),this.root.source={input:t,start:{column:1,line:1,offset:0}}}atrule(t){let n=new F8;n.name=t[1].slice(1),n.name===""&&this.unnamedAtrule(n,t),this.init(n,t[2]);let r,o,i,s=!1,a=!1,l=[],c=[];for(;!this.tokenizer.endOfFile();){if(t=this.tokenizer.nextToken(),r=t[0],r==="("||r==="["?c.push(r==="("?")":"]"):r==="{"&&c.length>0?c.push("}"):r===c[c.length-1]&&c.pop(),c.length===0)if(r===";"){n.source.end=this.getPosition(t[2]),n.source.end.offset++,this.semicolon=!0;break}else if(r==="{"){a=!0;break}else if(r==="}"){if(l.length>0){for(i=l.length-1,o=l[i];o&&o[0]==="space";)o=l[--i];o&&(n.source.end=this.getPosition(o[3]||o[2]),n.source.end.offset++)}this.end(t);break}else l.push(t);else l.push(t);if(this.tokenizer.endOfFile()){s=!0;break}}n.raws.between=this.spacesAndCommentsFromEnd(l),l.length?(n.raws.afterName=this.spacesAndCommentsFromStart(l),this.raw(n,"params",l),s&&(t=l[l.length-1],n.source.end=this.getPosition(t[3]||t[2]),n.source.end.offset++,this.spaces=n.raws.between,n.raws.between="")):(n.raws.afterName="",n.params=""),a&&(n.nodes=[],this.current=n)}checkMissedSemicolon(t){let n=this.colon(t);if(n===!1)return;let r=0,o;for(let i=n-1;i>=0&&(o=t[i],!(o[0]!=="space"&&(r+=1,r===2)));i--);throw this.input.error("Missed semicolon",o[0]==="word"?o[3]+1:o[2])}colon(t){let n=0,r,o,i;for(let[s,a]of t.entries()){if(o=a,i=o[0],i==="("&&(n+=1),i===")"&&(n-=1),n===0&&i===":")if(!r)this.doubleColon(o);else{if(r[0]==="word"&&r[1]==="progid")continue;return s}r=o}return!1}comment(t){let n=new I8;this.init(n,t[2]),n.source.end=this.getPosition(t[3]||t[2]),n.source.end.offset++;let r=t[1].slice(2,-2);if(!r.trim())n.text="",n.raws.left=r,n.raws.right="";else{let o=r.match(/^(\\s*)([^]*\\S)(\\s*)$/);n.text=o[2],n.raws.left=o[1],n.raws.right=o[3]}}createTokenizer(){this.tokenizer=H8(this.input)}decl(t,n){let r=new D8;this.init(r,t[0][2]);let o=t[t.length-1];o[0]===";"&&(this.semicolon=!0,t.pop()),r.source.end=this.getPosition(o[3]||o[2]||G8(t)),r.source.end.offset++;let i=0;for(;t[i][0]!=="word";)i===t.length-1&&this.unknownWord([t[i]]),i++;r.raws.before+=ny(t,0,i),r.source.start=this.getPosition(t[i][2]);let s=i;for(;i<t.length;){let m=t[i][0];if(m===":"||m==="space"||m==="comment")break;i++}r.prop=ny(t,s,i);let a=i,l;for(;i<t.length&&(l=t[i],i++,l[0]!==":");)l[0]==="word"&&/\\w/.test(l[1])&&this.unknownWord([l]);r.raws.between=ny(t,a,i),(r.prop[0]==="_"||r.prop[0]==="*")&&(r.raws.before+=r.prop[0],r.prop=r.prop.slice(1));let c=i;for(;i<t.length;){let m=t[i][0];if(m!=="space"&&m!=="comment")break;i++}let d=t.slice(c,i);t=t.slice(i),this.precheckMissedSemicolon(t);for(let m=t.length-1;m>=0;m--){if(l=t[m],l[1].toLowerCase()==="!important"){r.important=!0;let g=this.stringFrom(t,m);g=this.spacesFromEnd(t)+g,g!==" !important"&&(r.raws.important=g);break}else if(l[1].toLowerCase()==="important"){let g=t.slice(0),E="";for(let b=m;b>0;b--){let S=g[b][0];if(E.trim().startsWith("!")&&S!=="space")break;E=g.pop()[1]+E}E.trim().startsWith("!")&&(r.important=!0,r.raws.important=E,t=g)}if(l[0]!=="space"&&l[0]!=="comment")break}t.some(m=>m[0]!=="space"&&m[0]!=="comment")&&(r.raws.between+=d.map(m=>m[1]).join(""),d=[]),this.raw(r,"value",d.concat(t),n),r.value.includes(":")&&!n&&this.checkMissedSemicolon(t)}doubleColon(t){throw this.input.error("Double colon",{offset:t[2]},{offset:t[2]+t[1].length})}emptyRule(t){let n=new yP;this.init(n,t[2]),n.selector="",n.raws.between="",this.current=n}end(t){this.current.nodes&&this.current.nodes.length&&(this.current.raws.semicolon=this.semicolon),this.semicolon=!1,this.current.raws.after=(this.current.raws.after||"")+this.spaces,this.spaces="",this.current.parent?(this.current.source.end=this.getPosition(t[2]),this.current.source.end.offset++,this.current=this.current.parent):this.unexpectedClose(t)}endFile(){this.current.parent&&this.unclosedBlock(),this.current.nodes&&this.current.nodes.length&&(this.current.raws.semicolon=this.semicolon),this.current.raws.after=(this.current.raws.after||"")+this.spaces,this.root.source.end=this.getPosition(this.tokenizer.position())}freeSemicolon(t){if(this.spaces+=t[1],this.current.nodes){let n=this.current.nodes[this.current.nodes.length-1];n&&n.type==="rule"&&!n.raws.ownSemicolon&&(n.raws.ownSemicolon=this.spaces,this.spaces="",n.source.end=this.getPosition(t[2]),n.source.end.offset++)}}getPosition(t){let n=this.input.fromOffset(t);return{column:n.col,line:n.line,offset:t}}init(t,n){this.current.push(t),t.source={input:this.input,start:this.getPosition(n)},t.raws.before=this.spaces,this.spaces="",t.type!=="comment"&&(this.semicolon=!1)}other(t){let n=!1,r=null,o=!1,i=null,s=[],a=t[1].startsWith("--"),l=[],c=t;for(;c;){if(r=c[0],l.push(c),r==="("||r==="[")i||(i=c),s.push(r==="("?")":"]");else if(a&&o&&r==="{")i||(i=c),s.push("}");else if(s.length===0)if(r===";")if(o){this.decl(l,a);return}else break;else if(r==="{"){this.rule(l);return}else if(r==="}"){this.tokenizer.back(l.pop()),n=!0;break}else r===":"&&(o=!0);else r===s[s.length-1]&&(s.pop(),s.length===0&&(i=null));c=this.tokenizer.nextToken()}if(this.tokenizer.endOfFile()&&(n=!0),s.length>0&&this.unclosedBracket(i),n&&o){if(!a)for(;l.length&&(c=l[l.length-1][0],!(c!=="space"&&c!=="comment"));)this.tokenizer.back(l.pop());this.decl(l,a)}else this.unknownWord(l)}parse(){let t;for(;!this.tokenizer.endOfFile();)switch(t=this.tokenizer.nextToken(),t[0]){case"space":this.spaces+=t[1];break;case";":this.freeSemicolon(t);break;case"}":this.end(t);break;case"comment":this.comment(t);break;case"at-word":this.atrule(t);break;case"{":this.emptyRule(t);break;default:this.other(t);break}this.endFile()}precheckMissedSemicolon(){}raw(t,n,r,o){let i,s,a=r.length,l="",c=!0,d,f;for(let m=0;m<a;m+=1)i=r[m],s=i[0],s==="space"&&m===a-1&&!o?c=!1:s==="comment"?(f=r[m-1]?r[m-1][0]:"empty",d=r[m+1]?r[m+1][0]:"empty",!EP[f]&&!EP[d]?l.slice(-1)===","?c=!1:l+=i[1]:c=!1):l+=i[1];if(!c){let m=r.reduce((g,E)=>g+E[1],"");t.raws[n]={raw:m,value:l}}t[n]=l}rule(t){t.pop();let n=new yP;this.init(n,t[0][2]),n.raws.between=this.spacesAndCommentsFromEnd(t),this.raw(n,"selector",t),this.current=n}spacesAndCommentsFromEnd(t){let n,r="";for(;t.length&&(n=t[t.length-1][0],!(n!=="space"&&n!=="comment"));)r=t.pop()[1]+r;return r}spacesAndCommentsFromStart(t){let n,r="";for(;t.length&&(n=t[0][0],!(n!=="space"&&n!=="comment"));)r+=t.shift()[1];return r}spacesFromEnd(t){let n,r="";for(;t.length&&(n=t[t.length-1][0],n==="space");)r=t.pop()[1]+r;return r}stringFrom(t,n){let r="";for(let o=n;o<t.length;o++)r+=t[o][1];return t.splice(n,t.length-n),r}unclosedBlock(){let t=this.current.source.start;throw this.input.error("Unclosed block",t.line,t.column)}unclosedBracket(t){throw this.input.error("Unclosed bracket",{offset:t[2]},{offset:t[2]+1})}unexpectedClose(t){throw this.input.error("Unexpected }",{offset:t[2]},{offset:t[2]+1})}unknownWord(t){throw this.input.error("Unknown word "+t[0][1],{offset:t[0][2]},{offset:t[0][2]+t[0][1].length})}unnamedAtrule(t,n){throw this.input.error("At-rule without name",{offset:n[2]},{offset:n[2]+n[1].length})}};SP.exports=ry});var Lf=Pe((xme,vP)=>{"use strict";var B8=yr(),W8=Rl(),U8=xP();function kf(e,t){let n=new W8(e,t),r=new U8(n);try{r.parse()}catch(o){throw o}return r.root}vP.exports=kf;kf.default=kf;B8.registerParse(kf)});var oy=Pe((vme,wP)=>{"use strict";var V8=yr(),{my:$8}=yl(),Cl=class{constructor(t,n={}){if(this.type="warning",this.text=t,n.node&&n.node.source){n.node[$8]||V8.rebuild(n.node);let r=n.node.rangeBy(n);this.line=r.start.line,this.column=r.start.column,this.endLine=r.end.line,this.endColumn=r.end.column}for(let r in n)this[r]=n[r]}toString(){return this.node?this.node.error(this.text,{index:this.index,plugin:this.plugin,word:this.word}).message:this.plugin?this.plugin+": "+this.text:this.text}};wP.exports=Cl;Cl.default=Cl});var Pf=Pe((wme,AP)=>{"use strict";var j8=oy(),kl=class{get content(){return this.css}constructor(t,n,r){this.processor=t,this.messages=[],this.root=n,this.opts=r,this.css="",this.map=void 0}toString(){return this.css}warn(t,n={}){n.plugin||this.lastPlugin&&this.lastPlugin.postcssPlugin&&(n.plugin=this.lastPlugin.postcssPlugin);let r=new j8(t,n);return this.messages.push(r),r}warnings(){return this.messages.filter(t=>t.type==="warning")}};AP.exports=kl;kl.default=kl});var iy=Pe((Ame,_P)=>{"use strict";var TP={};_P.exports=function(t){TP[t]||(TP[t]=!0,typeof globalThis.console<"u"&&globalThis.console.warn&&globalThis.console.warn(t))}});var ly=Pe((_me,kP)=>{"use strict";var q8=yr(),z8=Ef(),K8=ty(),X8=Lf(),RP=Pf(),Y8=us(),J8=bl(),{isClean:Cn,my:Q8}=yl(),Tme=iy(),Z8={atrule:"AtRule",comment:"Comment",decl:"Declaration",document:"Document",root:"Root",rule:"Rule"},eK={AtRule:!0,AtRuleExit:!0,Comment:!0,CommentExit:!0,Declaration:!0,DeclarationExit:!0,Document:!0,DocumentExit:!0,Once:!0,OnceExit:!0,postcssPlugin:!0,prepare:!0,Root:!0,RootExit:!0,Rule:!0,RuleExit:!0},tK={Once:!0,postcssPlugin:!0,prepare:!0},ds=0;function Ll(e){return typeof e=="object"&&typeof e.then=="function"}function sy(e){let t=!1,n=Z8[e.type];return e.type==="decl"?t=e.prop.toLowerCase():e.type==="atrule"&&(t=e.name.toLowerCase()),t&&e.append?[n,n+"-"+t,ds,n+"Exit",n+"Exit-"+t]:t?[n,n+"-"+t,n+"Exit",n+"Exit-"+t]:e.append?[n,ds,n+"Exit"]:[n,n+"Exit"]}function MP(e){let t;return e.type==="document"?t=["Document",ds,"DocumentExit"]:e.type==="root"?t=["Root",ds,"RootExit"]:t=sy(e),{eventIndex:0,events:t,iterator:0,node:e,visitorIndex:0,visitors:[]}}function CP(e){let t=[e];for(;t.length>0;){let n=t.pop();if(n[Cn]=!1,n.nodes)for(let r of n.nodes)t.push(r)}return e}var ay={},co=class e{get content(){return this.stringify().content}get css(){return this.stringify().css}get map(){return this.stringify().map}get messages(){return this.sync().messages}get opts(){return this.result.opts}get processor(){return this.result.processor}get root(){return this.sync().root}get[Symbol.toStringTag](){return"LazyResult"}constructor(t,n,r){this.stringified=!1,this.processed=!1;let o;if(typeof n=="object"&&n!==null&&(n.type==="root"||n.type==="document"))o=CP(n);else if(n instanceof e||n instanceof RP)o=CP(n.root),n.map&&(typeof r.map>"u"&&(r.map={}),r.map.inline||(r.map.inline=!1),r.map.prev=n.map);else{let i=X8;r.syntax&&(i=r.syntax.parse),r.parser&&(i=r.parser),i.parse&&(i=i.parse);try{o=i(n,r)}catch(s){this.processed=!0,this.error=s}o&&!o[Q8]&&q8.rebuild(o)}this.result=new RP(t,o,r),this.helpers={...ay,postcss:ay,result:this.result},this.plugins=this.processor.plugins.map(i=>typeof i=="object"&&i.prepare?{...i,...i.prepare(this.result)}:i)}async(){return this.error?Promise.reject(this.error):this.processed?Promise.resolve(this.result):(this.processing||(this.processing=this.runAsync()),this.processing)}catch(t){return this.async().catch(t)}finally(t){return this.async().then(t,t)}getAsyncError(){throw new Error("Use process(css).then(cb) to work with async plugins")}handleError(t,n){let r=this.result.lastPlugin;try{n&&n.addToError(t),this.error=t,t.name==="CssSyntaxError"&&!t.plugin?(t.plugin=r.postcssPlugin,t.setMessage()):r.postcssVersion}catch(o){globalThis.console&&globalThis.console.error&&globalThis.console.error(o)}return t}prepareVisitors(){this.listeners={};let t=(n,r,o)=>{this.listeners[r]||(this.listeners[r]=[]),this.listeners[r].push([n,o])};for(let n of this.plugins)if(typeof n=="object")for(let r in n){if(!eK[r]&&/^[A-Z]/.test(r))throw new Error(`Unknown event ${r} in ${n.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`);if(!tK[r])if(typeof n[r]=="object")for(let o in n[r])o==="*"?t(n,r,n[r][o]):t(n,r+"-"+o.toLowerCase(),n[r][o]);else typeof n[r]=="function"&&t(n,r,n[r])}this.hasListener=Object.keys(this.listeners).length>0}async runAsync(){this.plugin=0;for(let t=0;t<this.plugins.length;t++){let n=this.plugins[t],r=this.runOnRoot(n);if(Ll(r))try{await r}catch(o){throw this.handleError(o)}}if(this.prepareVisitors(),this.hasListener){let t=this.result.root;for(;!t[Cn];){t[Cn]=!0;let n=[MP(t)];for(;n.length>0;){let r=this.visitTick(n);if(Ll(r))try{await r}catch(o){let i=n[n.length-1].node;throw this.handleError(o,i)}}}if(this.listeners.OnceExit)for(let[n,r]of this.listeners.OnceExit){this.result.lastPlugin=n;try{if(t.type==="document"){let o=t.nodes.map(i=>r(i,this.helpers));await Promise.all(o)}else await r(t,this.helpers)}catch(o){throw this.handleError(o)}}}return this.processed=!0,this.stringify()}runOnRoot(t){this.result.lastPlugin=t;try{if(typeof t=="object"&&t.Once){if(this.result.root.type==="document"){let n=this.result.root.nodes.map(r=>t.Once(r,this.helpers));return Ll(n[0])?Promise.all(n):n}return t.Once(this.result.root,this.helpers)}else if(typeof t=="function")return t(this.result.root,this.result)}catch(n){throw this.handleError(n)}}stringify(){if(this.error)throw this.error;if(this.stringified)return this.result;this.stringified=!0,this.sync();let t=this.result.opts,n=J8;t.syntax&&(n=t.syntax.stringify),t.stringifier&&(n=t.stringifier),n.stringify&&(n=n.stringify);let r=this.result.root.source;if(t.map===void 0&&!(r&&r.input&&r.input.map)){let s="";return n(this.result.root,a=>{s+=a}),this.result.css=s,this.result}let i=new K8(n,this.result.root,this.result.opts).generate();return this.result.css=i[0],this.result.map=i[1],this.result}sync(){if(this.error)throw this.error;if(this.processed)return this.result;if(this.processed=!0,this.processing)throw this.getAsyncError();for(let t of this.plugins){let n=this.runOnRoot(t);if(Ll(n))throw this.getAsyncError()}if(this.prepareVisitors(),this.hasListener){let t=this.result.root;for(;!t[Cn];)t[Cn]=!0,this.walkSync(t);if(this.listeners.OnceExit)if(t.type==="document")for(let n of t.nodes)this.visitSync(this.listeners.OnceExit,n);else this.visitSync(this.listeners.OnceExit,t)}return this.result}then(t,n){return this.async().then(t,n)}toString(){return this.css}visitSync(t,n){for(let[r,o]of t){this.result.lastPlugin=r;let i;try{i=o(n,this.helpers)}catch(s){throw this.handleError(s,n.proxyOf)}if(n.type!=="root"&&n.type!=="document"&&!n.parent)return!0;if(Ll(i))throw this.getAsyncError()}}visitTick(t){let n=t[t.length-1],{node:r,visitors:o}=n;if(r.type!=="root"&&r.type!=="document"&&!r.parent){t.pop();return}if(o.length>0&&n.visitorIndex<o.length){let[s,a]=o[n.visitorIndex];n.visitorIndex+=1,n.visitorIndex===o.length&&(n.visitors=[],n.visitorIndex=0),this.result.lastPlugin=s;try{return a(r.toProxy(),this.helpers)}catch(l){throw this.handleError(l,r)}}if(n.iterator!==0){let s=n.iterator;n.descending&&(n.descending=!1,r.indexes[s]+=1);let a;for(;a=r.nodes[r.indexes[s]];){if(!a[Cn]){a[Cn]=!0,n.descending=!0,t.push(MP(a));return}r.indexes[s]+=1}n.iterator=0,delete r.indexes[s]}let i=n.events;for(;n.eventIndex<i.length;){let s=i[n.eventIndex];if(n.eventIndex+=1,s===ds){r.nodes&&r.nodes.length&&(r[Cn]=!0,n.iterator=r.getIterator());return}else if(this.listeners[s]){n.visitors=this.listeners[s];return}}t.pop()}walkSync(t){t[Cn]=!0;let n=[{eventIndex:0,events:sy(t),iterator:0,node:t}];for(;n.length>0;){let r=n[n.length-1],o=r.node;if(r.iterator!==0){let i=r.iterator;r.descending&&(r.descending=!1,o.indexes[i]+=1);let s,a=!1;for(;s=o.nodes[o.indexes[i]];){if(!s[Cn]){s[Cn]=!0,r.descending=!0,n.push({eventIndex:0,events:sy(s),iterator:0,node:s}),a=!0;break}o.indexes[i]+=1}if(a)continue;r.iterator=0,delete o.indexes[i]}if(r.eventIndex<r.events.length){let i=r.events[r.eventIndex];if(r.eventIndex+=1,i===ds)o.nodes&&o.nodes.length&&(r.iterator=o.getIterator());else{let s=this.listeners[i];s&&this.visitSync(s,o.toProxy())&&n.pop()}continue}n.pop()}}warnings(){return this.sync().warnings()}};co.registerPostcss=e=>{ay=e};kP.exports=co;co.default=co;Y8.registerLazyResult(co);z8.registerLazyResult(co)});var PP=Pe((Mme,LP)=>{"use strict";var nK=ty(),rK=Lf(),oK=Pf(),iK=bl(),Rme=iy(),Pl=class{get content(){return this.result.css}get css(){return this.result.css}get map(){return this.result.map}get messages(){return[]}get opts(){return this.result.opts}get processor(){return this.result.processor}get root(){if(this._root)return this._root;let t,n=rK;try{t=n(this._css,this._opts)}catch(r){this.error=r}if(this.error)throw this.error;return this._root=t,t}get[Symbol.toStringTag](){return"NoWorkResult"}constructor(t,n,r){n=n.toString(),this.stringified=!1,this._processor=t,this._css=n,this._opts=r,this._map=void 0;let o=iK;this.result=new oK(this._processor,void 0,this._opts),this.result.css=n;let i=this;Object.defineProperty(this.result,"root",{get(){return i.root}});let s=new nK(o,void 0,this._opts,n);if(s.isMap()){let[a,l]=s.generate();a&&(this.result.css=a),l&&(this.result.map=l)}else s.clearAnnotation(),this.result.css=s.css}async(){return this.error?Promise.reject(this.error):Promise.resolve(this.result)}catch(t){return this.async().catch(t)}finally(t){return this.async().then(t,t)}sync(){if(this.error)throw this.error;return this.result}then(t,n){return this.async().then(t,n)}toString(){return this._css}warnings(){return[]}};LP.exports=Pl;Pl.default=Pl});var FP=Pe((Cme,NP)=>{"use strict";var sK=Ef(),aK=ly(),lK=PP(),uK=us(),ni=class{constructor(t=[]){this.version="8.5.28",this.plugins=this.normalize(t)}normalize(t){let n=[];for(let r of t)if(r.postcss===!0?r=r():r.postcss&&(r=r.postcss),typeof r=="object"&&Array.isArray(r.plugins))n=n.concat(r.plugins);else if(typeof r=="object"&&r.postcssPlugin)n.push(r);else if(typeof r=="function")n.push(r);else if(!(typeof r=="object"&&(r.parse||r.stringify)))throw new Error(r+" is not a PostCSS plugin");return n}process(t,n={}){return!this.plugins.length&&!n.parser&&!n.stringifier&&!n.syntax?new lK(this,t,n):new aK(this,t,n)}use(t){return this.plugins=this.plugins.concat(this.normalize([t])),this}};NP.exports=ni;ni.default=ni;uK.registerProcessor(ni);sK.registerProcessor(ni)});var UP=Pe((kme,WP)=>{"use strict";var IP=yf(),DP=wl(),cK=yr(),dK=bf(),OP=Tl(),HP=Ef(),fK=lP(),mK=Rl(),pK=ly(),hK=Z0(),gK=xl(),bK=Lf(),uy=FP(),yK=Pf(),GP=us(),BP=Af(),EK=bl(),SK=oy();function Ie(...e){return e.length===1&&Array.isArray(e[0])&&(e=e[0]),new uy(e)}Ie.plugin=function(t,n){let r=!1;function o(...s){globalThis.console&&globalThis.console.warn&&!r&&(r=!0,globalThis.console.warn(t+`: postcss.plugin was deprecated. Migration guide:\nhttps://evilmartians.com/chronicles/postcss-8-plugin-migration`),process.env.LANG&&process.env.LANG.startsWith("zh")&&globalThis.console.warn(t+`: \\u91CC\\u9762 postcss.plugin \\u88AB\\u5F03\\u7528. \\u8FC1\\u79FB\\u6307\\u5357:\nhttps://www.w3ctech.com/topic/2226`));let a=n(...s);return a.postcssPlugin=t,a.postcssVersion=new uy().version,a}let i;return Object.defineProperty(o,"postcss",{get(){return i||(i=o()),i}}),o.process=function(s,a,l){return Ie([o(l)]).process(s,a)},o};Ie.stringify=EK;Ie.parse=bK;Ie.fromJSON=fK;Ie.list=hK;Ie.comment=e=>new DP(e);Ie.atRule=e=>new IP(e);Ie.decl=e=>new OP(e);Ie.rule=e=>new BP(e);Ie.root=e=>new GP(e);Ie.document=e=>new HP(e);Ie.CssSyntaxError=dK;Ie.Declaration=OP;Ie.Container=cK;Ie.Processor=uy;Ie.Document=HP;Ie.Comment=DP;Ie.Warning=SK;Ie.AtRule=IP;Ie.Result=yK;Ie.Input=mK;Ie.Rule=BP;Ie.Root=GP;Ie.Node=gK;pK.registerPostcss(Ie);WP.exports=Ie;Ie.default=Ie});function ev(e){return e?/[\\w-]/.test(e)||e.charCodeAt(0)>=128:!1}function tv(e){return e===" "||e==="	"||e===`\n`||e==="\\r"||e==="\\f"}var IG=/^[0-9a-fA-F]{1,6}/;function DG(e){let t=e>=55296&&e<=57343;return e===0||e>1114111||t?65533:e}function nv(e,t){return e[t]==="\\r"&&e[t+1]===`\n`?t+2:tv(e[t])?t+1:t}function Up(e,t){let n=e[t+1];if(n===void 0||/[\\n\\r\\f]/.test(n))return null;let r=IG.exec(e.slice(t+1,t+7));if(!r)return{value:n,end:t+2};let o=DG(Number.parseInt(r[0],16));return{value:String.fromCodePoint(o),end:nv(e,t+1+r[0].length)}}function OG(e,t){let n=o=>ev(o)&&!/[0-9-]/.test(o),r=o=>e[o]==="\\\\"&&Up(e,o)!==null;return e[t]==="-"?e[t+1]==="-"||n(e[t+1])||r(t+1):n(e[t])||r(t)}function Uu(e,t){let n=t;for(;e.startsWith("/*",n);){let r=e.indexOf("*/",n+2);n=r<0?e.length:r+2}return n}function Ks(e,t){let n=Uu(e,t);for(;tv(e[n]);)n=Uu(e,n+1);return n}function wi(e,t){if(!OG(e,t))return null;let n=t,r="";for(;n<e.length;){let o=e[n];if(o==="\\\\"){let i=Up(e,n);if(!i)break;r+=i.value,n=i.end;continue}if(!ev(o))break;r+=o,n+=1}return n===t?null:{value:r,end:n}}var Vp=45;function rv(e){return e>=48&&e<=57}function HG(e){return e>=128||e===Vp||e===95||rv(e)||e>=65&&e<=90||e>=97&&e<=122}function GG(e,t){let n=e.charCodeAt(t);return n>=1&&n<=31||n===127?!0:rv(n)?t===0||t===1&&e.charCodeAt(0)===Vp:!1}function nr(e){let t="";for(let n=0;n<e.length;n+=1){let r=e.charCodeAt(n),o=e[n];r===0?t+="\\uFFFD":GG(e,n)?t+=`\\\\${r.toString(16)} `:n===0&&e.length===1&&r===Vp?t+=`\\\\${o}`:HG(r)?t+=o:t+=`\\\\${o}`}return t}var St=-1,Wu=-2,Wp=/\\\\(?:[0-9a-fA-F]{1,6}(?:\\r\\n|[ \\t\\r\\n\\f])?|[\\s\\S])/y;function ov(e){let t=e.length,n=new Int32Array(t+2).fill(St);for(let b=t-2;b>=0;b-=1)n[b]=e[b]==="*"&&e[b+1]==="/"?b:n[b+1];let r=b=>{let S=n[b+2];return S===St?St:S+2},o=(b,S,v)=>{let A=[],x=S,C;for(;;){if(x>=t){C=St;break}if(b[x]!==Wu){C=b[x];break}A.push(x);let O=v(x);if(typeof O!="number"){C=O[0];break}x=O}for(let O of A)b[O]=C;return C},i={\'"\':new Int32Array(t).fill(Wu),"\'":new Int32Array(t).fill(Wu)},s=(b,S)=>o(i[b],S,v=>e[v]===b?[v]:e[v]==="\\\\"?v+1<t?v+2:[St]:v+1),a=b=>{let S=s(e[b],b+1);return S===St?St:S+1},l=b=>{let S=e[b];return S==="/"&&e[b+1]==="*"?r(b):S===\'"\'||S==="\'"?a(b):S!=="\\\\"?b+1:b+1<t?b+2:St},c=new Int32Array(t).fill(Wu),d=b=>o(c,b,S=>{if(e[S]==="]")return[S];let v=l(S);return v===St?[St]:v}),f=b=>(Wp.lastIndex=b,Wp.test(e)?Wp.lastIndex:St),m=b=>{let S=d(b+1);return S===St?St:S+1},g=b=>{let S=e[b];return S==="/"?e[b+1]==="*"?r(b):St:S==="\\\\"?f(b):S===\'"\'||S==="\'"?a(b):S==="["?m(b):St},E=[];for(let b=0;b<t;){let S=g(b);S===St?b+=1:(E.push([b,S]),b=S)}return E}function iv(e){let t=new Array(e.length).fill(!0);for(let[n,r]of ov(e))t.fill(!1,n,r);return t}function Vu(e){let t=[];if(!e.includes("#"))return t;let n=iv(e);for(let r=0;r<e.length;r+=1){if(!n[r]||e[r]!=="#")continue;let o=wi(e,r+1);o&&(t.push(o.value),r=o.end-1)}return t}function $u(e,t,n){if(t.length===0||!e.includes("#"))return e;let r=new Set(t),o=iv(e),i="",s=0;for(;s<e.length;){let a=o[s]&&e[s]==="#"?wi(e,s+1):null;a&&r.has(a.value)?(i+=n(a.value,e.slice(s,a.end)),s=a.end):(i+=e[s],s+=1)}return i}function BG(e){let t="";for(let n=0;n<e.length;n+=1){if(e[n]==="\\\\"){let r=e[n+1];if(r!==void 0&&/[\\n\\r\\f]/.test(r)){n=nv(e,n+1)-1;continue}let o=Up(e,n);if(o){t+=o.value,n=o.end-1;continue}}t+=e[n]}return t}function $p(e){return Array.from(e,t=>{let n=t.charCodeAt(0);return n===0?"\\uFFFD":n<32||n===127||t==="<"?`\\\\${n.toString(16)} `:t===\'"\'||t==="\\\\"?`\\\\${t}`:t}).join("")}function WG(e,t){return e?{kind:"any"}:t===void 0?{kind:"none"}:{kind:"named",prefix:t}}function UG(e,t){return e[t]==="|"&&e[t+1]!=="="}function VG(e,t){let n=e[t]==="*",r=n?{value:"*",end:t+1}:wi(e,t),o=Uu(e,r?.end??t);if(!UG(e,o))return n?null:r?{token:r,namespace:{kind:"none"}}:null;let i=wi(e,Uu(e,o+1));return i?{token:i,namespace:WG(n,r?.value)}:null}function $G(e){if(e[0]!=="[")return null;let t=Ks(e,1),n=VG(e,t);if(!n)return null;let{token:r,namespace:o}=n;return{name:r.value,rawName:e.slice(t,r.end),namespace:o,end:r.end}}function jG(e,t){let n=/^(?:"((?:\\\\[\\s\\S]|[^"\\\\])*)"|\'((?:\\\\[\\s\\S]|[^\'\\\\])*)\')/.exec(e.slice(t));return n?{value:BG(n[1]??n[2]),end:t+n[0].length}:wi(e,t)}function qG(e,t){let n=Ks(e,t),r=wi(e,n);if(r){if(!/^[is]$/i.test(r.value))return null;n=Ks(e,r.end)}return e[n]!=="]"||n!==e.length-1?null:{flag:r?.value}}function sv(e){let t=$G(e);if(!t)return null;let n=Ks(e,t.end),o=["=","~=","|=","^=","$=","*="].find(a=>e.startsWith(a,n));if(!o)return null;let i=jG(e,Ks(e,n+o.length));if(!i)return null;let s=qG(e,i.end);return s?{name:t.name,rawName:t.rawName,namespace:t.namespace,operator:o,value:i.value,flag:s.flag}:null}function jp(e,t){let n="",r=0;for(let[o,i]of ov(e))e[o]==="["&&(n+=e.slice(r,o)+t(e.slice(o,i)),r=i);return n+e.slice(r)}var Kt="data-hf-svg-reference-aliases",Ai=e=>e.replace(/[A-Z]/g,t=>t.toLowerCase()),uv=(e,t)=>JSON.stringify([Ai(e),t]),av=new WeakMap;function qp(e,t,n){let r=e.get(t);r||e.set(t,r={all:[],lookups:new Map}),r.all.push(n)}function KG(e,t){let{namespaceURI:n}=t;n===null&&qp(e.unprefixed,Ai(t.name),t),qp(e.anyNamespace,Ai(t.localName),t),qp(e.inNamespace,uv(t.localName,n),t)}function cv(e){let t=av.get(e);if(t)return t;t={everyRecordedId:new Set,renamedIdAlternatives:new Map,unprefixed:new Map,anyNamespace:new Map,inNamespace:new Map};let n=new Map,r=new Set;for(let o of e){if(o.name==="id"&&t.everyRecordedId.add(o.before),o.before===o.after)continue;let i=JSON.stringify([o.name,o.localName,o.namespaceURI,o.before,o.after]);if(r.has(i)||(r.add(i),KG(t,o),o.name!=="id"))continue;let s=n.get(o.before);s||n.set(o.before,s=new Set([`#${nr(o.before)}`])),s.add(`#${nr(o.after)}`)}for(let[o,i]of n)t.renamedIdAlternatives.set(o,`:is(${[...i].join(", ")})`);return av.set(e,t),t}function dv(e){return cv(e).everyRecordedId}var XG=e=>e,lv=e=>e.split("").reverse().join(""),YG=/[ \\t\\r\\n\\f]+/;function fv(e,t,n){let r=e.lookups.get(t);if(r)return r;let o=e.all.map((i,s)=>[n(i.before),s]);return o.sort(([i],[s])=>i<s?-1:i>s?1:0),r={keys:o.map(([i])=>i),at:o.map(([,i])=>i)},e.lookups.set(t,r),r}function Xs({keys:e,at:t},n,r=!1){let o=0;for(let s=e.length;o<s;){let a=o+s>>>1;e[a]<n?o=a+1:s=a}let i=[];for(let s=o;s<e.length&&(r?e[s]===n:e[s].startsWith(n));s++)i.push(t[s]);return i}function JG(e,t,n,r){let o=e.lookups.get(t);if(!o){o=new Map;for(let[i,s]of e.all.entries())for(let a of new Set(n(s.before).split(YG))){let l=o.get(a);l?l.push(i):o.set(a,[i])}e.lookups.set(t,o)}return o.get(r)??[]}var ju=({entry:e,fold:t,id:n})=>fv(e,n("^="),t),QG={"=":e=>Xs(ju(e),e.value,!0),"^=":e=>Xs(ju(e),e.value),"$=":({entry:e,value:t,fold:n,id:r})=>Xs(fv(e,r("$="),o=>lv(n(o))),lv(t)),"|=":e=>[...Xs(ju(e),e.value,!0),...Xs(ju(e),`${e.value}-`)],"~=":({entry:e,value:t,fold:n,id:r})=>JG(e,r("~="),n,t),"*=":({entry:e,value:t,fold:n,chargeScan:r})=>e.all.flatMap((o,i)=>(r?.(o.before.length),n(o.before).includes(t)?[i]:[]))};function ZG(e,{operator:t,value:n,flag:r},o){if(!n&&t!=="="&&t!=="|=")return[];let i=r?.toLowerCase()==="i",s=i?Ai:XG,a=l=>i?`${l} i`:l;return QG[t]({entry:e,value:s(n),fold:s,id:a,chargeScan:o})}function e2(e,{name:t,namespace:n},r){if(n.kind==="none")return e.unprefixed.get(Ai(t));if(n.kind==="any")return e.anyNamespace.get(Ai(t));let o=r.get(n.prefix);return o===void 0?void 0:e.inNamespace.get(uv(t,o))}function t2(e,t,n,r){let o=e2(e,t,n);return o?ZG(o,t,r).sort((i,s)=>i-s).map(i=>o.all[i]):[]}function qu(e,t,n,r,o,i){let s=cv(n),a=f=>{let m=sv(f);if(!m||m.namespace.kind==="named"!=(r!==void 0))return f;let{rawName:g,flag:E}=m,b=new Set([f]);for(let S of t2(s,m,r,i)){let v=`[${g}="${$p(S.after)}"${E?` ${E}`:""}]`;b.has(v)||(o?.(v.length+(b.size===1?7:2)),b.add(v))}return b.size===1?f:`:is(${[...b].join(", ")})`};if(r)return jp(e,a);let l=new Map(t.map(({id:f,replacement:m})=>[f,m])),c=Vu(e).filter(f=>l.has(f)||s.renamedIdAlternatives.has(f)),d=$u(e,c,(f,m)=>{let g=l.get(f)??s.renamedIdAlternatives.get(f);return o?.(g.length-m.length),g});return jp(d,a)}function mv(e){let t=!1,n=[e];for(let r=n.pop();r;r=n.pop())for(let o of Array.from(r.children)){o.hasAttribute(Kt)&&(o.removeAttribute(Kt),t=!0);let i=o.localName==="template"&&!o.firstElementChild&&"content"in o;n.push(i?o.content:o)}return t}function Lo(e,t,n=!0){let r=[],i=(n?[...e.querySelectorAll(`[${t}]`)]:[]).map(a=>a.getAttribute(t)),s=e.getAttribute?.(t);s&&i.unshift(s);for(let a of i){let l;try{l=JSON.parse(a)}catch{continue}if(!Array.isArray(l))continue;let c=l;for(let d of c){if(!n2(d))continue;let{name:f,localName:m,namespaceURI:g,before:E,after:b}=d;r.push({name:f,localName:m,namespaceURI:g,before:E,after:b})}}return r}function n2(e){if(!e||typeof e!="object")return!1;let{name:t,localName:n,namespaceURI:r,before:o,after:i}=e;return typeof t=="string"&&typeof n=="string"&&(r===null||typeof r=="string")&&typeof o=="string"&&typeof i=="string"}function r2(e){let t=[],n=[],r=!1,o,i=new WeakMap,s=(c,d)=>{for(let f of c){if("selectorText"in f){let m=f,g=i.get(m),E=m.selectorText,b=g?.applied===E?g.authored:E,S=qu(b,[],n,d);S!==E&&(m.selectorText=S),S===b?i.delete(m):i.set(m,{authored:b,applied:m.selectorText})}"cssRules"in f&&s(f.cssRules,d)}},a=()=>{if(n.length)for(let c of e.document.styleSheets){let d;try{d=c.cssRules}catch{continue}let f=new Map;for(let m of d){if(!("namespaceURI"in m))continue;let{prefix:g,namespaceURI:E}=m;g&&f.set(g,E||null)}f.size&&s(d,f)}},l={rewrite:(c,d=[])=>{if(typeof c!="string"||!c.includes("#")&&!c.includes("["))return c;let f=qu(c,d.length?[...d,...t]:t,n);if(f!==c){if(!o){let m=e.document.createElement("div");o=m.matches.bind(m)}o(c)}return f},refresh(){n=Lo(e.document,Kt).filter(m=>m.before!==m.after);let c=new Set(n.filter(m=>m.name==="id").map(m=>m.before)),d=new Set;t=[];for(let m of e.document.querySelectorAll("[data-hf-authored-id][id]")){let g=m.getAttribute("data-hf-authored-id");if(!g||g===m.id||d.has(g)||c.has(g))continue;d.add(g);let E=$p(g);t.push({id:g,replacement:`:is(#${nr(g)}, [data-hf-authored-id="${E}"])`})}if(a(),r||!t.length&&!n.length)return;let f=e.Element.prototype;f.querySelector=new Proxy(f.querySelector,{apply(m,g,E){return Reflect.apply(m,g,[l.rewrite(E[0])])}}),f.querySelectorAll=new Proxy(f.querySelectorAll,{apply(m,g,E){return Reflect.apply(m,g,[l.rewrite(E[0])])}}),r=!0}};e.__hfSvgSelectorAliases=l,l.refresh()}function Po(){let e=window;e.__hfSvgSelectorAliases?e.__hfSvgSelectorAliases.refresh():r2(e)}function zu(){return globalThis}function Ys(e){let t="unknown error";try{e instanceof Error?(t=`${e.name}: ${e.message}`,t+=i2(e,t)):t=String(e)}catch(n){U("runtime.startupError",n)}t=t.replace(/\\s+/g," ").trim(),window.__hfStartupError=`HyperFrames runtime failed: ${t}. Check the composition\'s scripts and window.__timelines entries; if they look right, report this as a HyperFrames bug.`}var pv="[hyperframes] scene timeline callback threw:";function hv(e,t){let n="unknown error";try{n=t instanceof Error?`${t.name}: ${t.message}`:String(t)}catch(o){U("runtime.buildReadyRejection",o)}let r=`window.__hf.buildReady[${JSON.stringify(e)}] rejected: ${n}. The composition reported that its own setup failed, so it cannot be rendered. Fix that setup, or resolve the promise only once the scene is drawable.`;return window.__hfStartupError=r,r}function U(e,t){if(typeof window>"u")return;let n=zu(),r=n.__hf?.onSwallowed;if(r)try{r({label:e,error:t})}catch(o){}(n.__hfDebug||n.__HYPERFRAMES_DEBUG)&&globalThis.console.debug(`[hyperframes] ${e} swallowed:`,t)}function o2(e){let t=/(?:\\(|@|\\bat )(\\S+?):\\d+(?::\\d+)?\\)?$/.exec(e)?.[1];return!t||t.startsWith("hyperframes://")?!1:t.startsWith("hyperframes-composition://")||/\\.html?(?:[?#]|$)/i.test(t)||typeof document<"u"&&t===document.URL}function i2(e,t){try{let n=e.stack;if(typeof n!="string")return"";let i=(n===t||n.startsWith(`${t}\n`)||n.startsWith(`${t}\\r`)?n.slice(t.length):n).split(/[\\r\\n]+/).map(l=>l.trim().replace(/\\s+/g," ")).filter(l=>/^at\\s+\\S/.test(l)||/^[^@]*@.+:\\d+(?::\\d+)?$/.test(l)),s=i.slice(0,3),a=i.find(o2);return a&&!s.includes(a)&&s.push(a),s.length?` [thrown at: ${s.join(" <- ")}]`:""}catch(n){return U("runtime.startupError.stack",n),""}}var gv=new WeakMap;function bv(e){Number.isFinite(e.duration)&&e.duration>0&&gv.set(e,{src:e.src,seconds:e.duration})}function tt(e){if(Number.isFinite(e.duration))return e.duration;let t=gv.get(e);return t!==void 0&&t.src===e.src?t.seconds:Number.NaN}var zp=new WeakMap,yv=new WeakSet;function Ev(e,t){zp.set(e,t)}var Sv=e=>zp.get(e);function xv(e){return yv.delete(e)}function vv(e){for(let t of e)zp.has(t)&&yv.add(t)}var Ku=()=>globalThis.__HF_VIRTUAL_TIME__;function he(e,t,...n){return(Ku()?.originalSetTimeout??setTimeout)(e,t,...n)}function fe(e){(Ku()?.originalClearTimeout??clearTimeout)(e??void 0)}function Xu(e,t,...n){return(Ku()?.originalSetInterval??setInterval)(e,t,...n)}function Yu(e){(Ku()?.originalClearInterval??clearInterval)(e??void 0)}var Ju=null;function on(e){let t=Ju;Ju=e;try{e.load()}finally{Ju=t}}var wv=e=>Ju===e;function ut(e){return e+1e-5}function Av(){let{userAgent:e,maxTouchPoints:t}=navigator;return/iP(hone|ad|od)/.test(e)||/Macintosh/.test(e)&&t>1}function Tv(){return/Chrom(e|ium)\\/\\d/.test(navigator.userAgent)}function nt(){let{userAgent:e}=navigator;return/AppleWebKit/.test(e)&&!/Chrom(e|ium)\\/|Edg\\/|Android/.test(e)}var Kp="hf:transition:";function s2(e){if(!e.startsWith(Kp))return null;let t=e.slice(Kp.length).split(":");return t.length<3||!t[0]||!t[1]?null:[t[0],t[1]]}function _v(e,t){for(let n of[t,`el-${t}`]){let r=e.getElementById(n);if(r?.hasAttribute("data-start"))return r}return Array.from(e.querySelectorAll("[data-start]")).find(n=>n.getAttribute("data-hf-id")===t||n.getAttribute("data-composition-id")===t)??null}function a2(e){try{return e?.getLabels?.()??e?.labels??{}}catch{return{}}}function Xp(e,t){let n=new Map;if(!t)return n;for(let r of Object.values(t))for(let o of Object.keys(a2(r))){let i=s2(o);if(!i)continue;let s=_v(e,i[0]),a=_v(e,i[1]);s&&a&&(n.set(s,o),n.set(a,o))}return n}var No="hyperframes-studio-preview",Js="data-hf-preview-seek-hold",rr="data-hf-preview-video-frame",Qs="data-hf-preview-video-source",Ti="data-hf-preview-video-canvas",l2="capture",u2="hyperframes-preview-for-another-site";function Yp(e){return e.querySelector(`meta[name="${u2}"]`)!==null}function Rv(e){return e.querySelector(`meta[name="${No}"]`)!==null&&!Yp(e)}function Qu(e,t){let n=e.previousElementSibling;return e.hasAttribute(rr)&&n?.localName==="canvas"&&n.hasAttribute(Ti)?e.ownerDocument.defaultView?.getComputedStyle(n).opacity??t.opacity:t.opacity}var c2="data-hf-player-frame",d2="hyperframes-player";function Zu(e){return e.querySelector(`meta[name="${No}"]`)!==null}function _i(e){let t=e.defaultView,n=t?.frameElement?.hasAttribute(c2)===!0;return Zu(e)?nt()&&n:n||t?.name===d2}function ec(e){return Zu(e)||_i(e)}function hn(e){return e.querySelector(`meta[name="${No}"]`)?.getAttribute("content")===l2}var f2="hf-capture-stills",tc="data-hf-capture-still";function Mv(e){return hn(e)&&e.querySelector(`meta[name="${f2}"]`)!==null}var Fo="data-hf-upcoming",nc="data-hf-preview-lazy",Cv="__hfPreviewErrors";function kv(e){let t=e.map(n=>n instanceof Error?n.message:String(n)).join(" ");return t.includes("favicon")?null:t}var Io="data-hf-preview-raster",gn="data-hf-autostamped",rt="data-hf-clip-hidden",bn="data-hf-far-scene",Nr="data-hf-parked-scene",Zs="data-hf-file-size",rc=[rr,Qs,Ti,Fo,bn,Nr,nc,Io,gn,Zs],Lv=e=>e.hasAttribute(rt)&&e.style.visibility==="hidden";function Pv(e,t){for(let[n,r]of t)e.setAttribute(n,r);e.removeAttribute(gn)}function m2(e){let t=e.parentElement?.closest("[data-composition-id]");return t?.getAttribute("data-composition-file")??t?.getAttribute("data-composition-src")??void 0}function Nv(e,t="[data-hf-id], [id]"){let n=new Map,r=(o,i)=>{let s=n.get(o);s?s.push(i):n.set(o,[i])};for(let o of e.querySelectorAll(t)){let i=o.getAttribute("data-hf-id"),s=o.getAttribute("id");i&&r(`hf:${i}`,o),s&&r(`id:${s}`,o)}return o=>{let i=[...o.hfId&&n.get(`hf:${o.hfId}`)||[],...n.get(`id:${o.domId??o.id}`)??[]];return i.find(s=>m2(s)===o.sourceFile)??i[0]??null}}var Fv="http://www.w3.org/1999/xhtml";function Ce(e){return e!=null&&e.nodeType===1}function Te(e){return Ce(e)&&e.namespaceURI===Fv}function Do(e,t){return Te(e)&&e.localName===t}function Ee(e){return Do(e,"video")}function or(e){return Do(e,"audio")}function Iv(e){return Do(e,"source")}function Re(e){return Ee(e)||or(e)}function xt(e){return Do(e,"img")}function ir(e){return Do(e,"canvas")}function Dv(e){return Do(e,"style")}function Ov(e){return Do(e,"link")}function mt(e){return Ce(e)&&(e.namespaceURI===Fv||e.namespaceURI==="http://www.w3.org/2000/svg")}function oc(e,t=""){return e.style.setProperty("visibility","visible",t),e.hasAttribute(rt)?(e.removeAttribute(rt),function(){e.setAttribute(rt,"")}):()=>{}}function Hv(){let e=window;return(e.HyperShader!==void 0||e.__hf?.transitions!==void 0)&&e.__hfClipRevealAware!==!0}var Uv="data-hf-first-pass-hide",Gv="[data-start]:not(video, audio, img) { visibility: hidden !important; }",p2=\'img[loading="lazy"] { display: none !important; }\',Zp="data-hf-skip-hidden-images";var Vv=`[data-start]:not(video, audio, img, [${Fo}], [${gn}])`,ic=`${Vv}[${rt}]`,h2=`meta[name="${No}"]`,Qp="data-hf-hidden-clip-contents",Bv=`[${rt}][${rt}]`,Wv=`[${rt}][style*="visibility: hidden"]`,$v=e=>`${Vv}${e} img { display: none !important; }`,g2="hf-hidden-clip",jv=e=>{let t=[e,`${e} *`].flatMap(r=>[r,`${r}::before`,`${r}::after`]).join(", "),n=`${e} * { visibility: hidden !important; } ${t} { filter: none !important; }`;return`${n} @layer ${g2} { ${n} }`};function qv(e=()=>!0){return eh(Array.from(document.querySelectorAll(`[${rt}]`)).filter(e))}function eh(e){let t=e.map(n=>oc(n));return()=>{for(let n of e)n.style.getPropertyValue("visibility")!=="hidden"&&n.style.setProperty("visibility","hidden","important");for(let n of t)n()}}function Jp(e,t,n){let r=document.createElement("style");r.setAttribute(t,""),r.textContent=n,e.appendChild(r)}function sc(){return ec(document)}function th(){return document.querySelector(`style[${Zp}]`)!==null}function zv(){if(typeof document>"u")return;let e=document.head??document.documentElement;if(!e)return;let t=document.querySelector(h2)!==null,n=hn(document);t&&!n&&!th()&&Jp(e,Zp,$v(Bv)),document.querySelector(`style[${Qp}]`)||Jp(e,Qp,jv(Bv));let r=window;if(r.__hfFirstPassHidden||r.__hyperframeRuntimeBootstrapped)return;let o=t?`${Gv} ${p2}`:Gv;Jp(e,Uv,o),r.__hfFirstPassHidden=!0}function Kv(){let e=window;if(!e.__hfFirstPassHidden)return!1;e.__hfFirstPassHidden=!1;for(let t of document.querySelectorAll(`style[${Uv}]`))t.remove();return!0}function Xv(){if(!Hv())return;let e=document.querySelector(`style[${Zp}]`);e&&(e.textContent=$v(Wv));let t=document.querySelector(`style[${Qp}]`);t&&(t.textContent=jv(Wv))}var b2=new Set(["transform","translate","rotate","scale"]),ac=`[${Io}]`,y2=`${ac} { will-change: auto !important; }`,Yv=new Set([...rc,rt]),Oo=null,Ho=null,lc=null,nh=null,sn=new Set,Jv=new WeakMap;function E2(e){return e.willChange.split(",").every(t=>b2.has(t.trim()))}function rh(e,t,n=!0){for(let r of n?[null,"::before","::after"]:["::before","::after"]){let o=getComputedStyle(e,r);if(!(r&&o.content==="none")&&(o.position==="fixed"||!t&&(o.zIndex!=="auto"||o.mixBlendMode!=="normal")))return!0}return!1}function S2(e,t){if(t.position==="static")return!1;let n=t.zIndex!=="auto";if(rh(e,n,!1))return!1;for(let r of e.querySelectorAll("*"))if(rh(r,n))return!1;return!0}function Qv(e,t){return`${t.zIndex}|${e.style?.willChange??""}`}function ih(e,t){if(e===Oo)return!1;let n=sn.has(e);n&&t&&ea(e,!1);let r=getComputedStyle(e),i=(n&&!t||E2(r))&&S2(e,r);return i&&Jv.set(e,Qv(e,r)),i}function ea(e,t){e.toggleAttribute(Io,t),t?sn.add(e):sn.delete(e)}function x2(e){e.hasAttribute(Io)&&sn.add(e)}function Zv(e,t){t!==sn.has(e)&&ea(e,t)}function v2(e,t){Zv(e,ih(e,t))}function ew(e){let t=e.parentElement?.closest(ac);for(;t;)rh(e,getComputedStyle(t).zIndex!=="auto")&&ea(t,!1),t=t.parentElement?.closest(ac)}function w2(){let e=[],t=(n,r)=>{for(let o of n){let i=o.type===CSSRule.STYLE_RULE;i&&o.style.getPropertyValue("will-change")&&e.push(r?"*":o.selectorText);let s=o.styleSheet;s&&t(s.cssRules,r),"cssRules"in o&&t(o.cssRules,r||i)}};try{for(let n of[...document.styleSheets,...document.adoptedStyleSheets??[]])n!==Oo?.sheet&&t(n.cssRules,!1);document.createDocumentFragment().querySelector(e.join(",")||"*")}catch{return"*"}return e.join(",")}function tw(){return lc??(lc=w2())}function nw(e){if(sn.has(e)||e.style?.getPropertyValue("will-change"))return!0;let t=tw();return t!==""&&e.matches(t)}function rw(e,t){let n=[];for(let r of[e,...e.querySelectorAll("*")]){if(t.checked.has(r))continue;t.checked.add(r),x2(r);let o=r===e||t.changed.has(r);n.push([r,nw(r)&&ih(r,o)])}for(let[r,o]of n)Zv(r,o);if(sn.size)for(let[r]of n)ew(r)}function A2(e){if(sn.has(e)){let t=getComputedStyle(e);(t.position==="static"||Qv(e,t)!==Jv.get(e))&&v2(e,!0)}ew(e)}function ow(){for(let e of document.querySelectorAll(ac))ea(e,!1);sn.clear()}function oh(){ow(),lc=null;let e=[...document.querySelectorAll("*")].filter(t=>nw(t)&&ih(t,!0));for(let t of e)ea(t,!0);sh()}function T2(e,t){!Ce(e.target)||Yv.has(e.attributeName??"")||(e.attributeName==="style"?A2(e.target):rw(e.target,t))}function _2(e){return[...e.addedNodes].filter(t=>Ce(t)&&(t.localName==="style"||t.localName==="link"))}function R2(e){let t=new Set;for(let n of e){let r=n.attributeName;r===null||r==="style"||Yv.has(r)||Ce(n.target)&&t.add(n.target)}return t}function sh(){let e=sn.size>0||tw()!=="";!Ho||e===nh||(nh=e,Ho.observe(document.documentElement,{subtree:!0,childList:!0,attributes:e}))}function M2(e){if(e.some(t=>t.removedNodes.length))for(let t of sn)t.isConnected||sn.delete(t)}function C2(e){let t=e.flatMap(_2);for(let r of t)r.addEventListener("load",()=>Ho&&oh(),{once:!0});if(t.length)return oh();M2(e);let n={changed:R2(e),checked:new Set};for(let r of e)if(r.type==="attributes")T2(r,n);else for(let o of r.addedNodes)Ce(o)&&rw(o,n);sh()}function k2(){Ho?.disconnect(),Ho=null,Oo?.remove(),Oo=null,lc=null,nh=null,ow()}function iw(e){if(!(!(e>0)||!Number.isFinite(e))){if(e>=1)return k2();Ho||(Oo=document.createElement("style"),Oo.textContent=y2,(document.head??document.documentElement).append(Oo),oh(),Ho=new MutationObserver(C2),sh())}}var L2=/\\s/;var ah=e=>e!==void 0&&L2.test(e),uc=e=>e===\'"\'||e==="\'";function sw(e){let t=0,n=-1;return r=>((r<t||r>n)&&(t=r,n=e(r)),n)}function vt(e,t){return sw(n=>(t.lastIndex=n,t.exec(e)?.index??e.length))}function P2(e,t,n){return sw(r=>{let o=t(r);for(;o<e.length&&!n(o);)o=t(o+1);return o})}function N2(e){return{ws:vt(e,/\\S/g),stop:vt(e,/[)"\']/g),close:vt(e,/\\S/g)}}function F2(e,t,n,r){let o=e[t],i=n.stop(t+1);if(i===t+1||e[i]!==o||r&&(ah(e[t+1])||ah(e[i-1])))return null;let s=n.close(i+1);return e[s]===")"?{end:s+1,quote:o,url:e.slice(t+1,i)}:null}function I2(e,t,n){let r=n.ws(t);if(uc(e[r]))return F2(e,r,n,!1);if(e[r]===")")return r>t?{end:r+1,quote:"",url:e[r-1]}:null;let o=n.stop(r);return e[o]===")"?{end:o+1,quote:"",url:e.slice(r,o)}:null}function*D2(e,t){let n=/\\burl\\(/g,r=N2(e);for(let o=n.exec(e);o;o=n.exec(e)){let i=t(e,o.index+4,r);i&&(yield{index:o.index,parts:[e.slice(o.index,i.end),i.quote,i.url]},n.lastIndex=i.end)}}var aw=e=>D2(e,I2);function cc(e,t,n){let r=n,o="",i=0;for(let{index:s,parts:a}of t)o+=e.slice(i,s)+r(...a),i=s+a[0].length;return o+e.slice(i)}function*dc(e){let t=/url\\(/gi,n=vt(e,/\\S/g),r=vt(e,/[\\s"\')]/g),o=vt(e,/\\S/g);for(let i=t.exec(e);i;i=t.exec(e)){let s=n(i.index+4),a=uc(e[s])?e[s]:"",l=s+a.length,c=e[l]==="#"?r(l+1):l+1;if(c===l+1||a&&e[c]!==a)continue;let d=c+a.length,f=o(d);if(e[f]!==")")continue;let m=e.slice(i.index,f+1),g=e.slice(l+1,c);yield{index:i.index,parts:[m,e.slice(i.index,s),a,g,e.slice(d,f+1)]},t.lastIndex=f+1}}function O2(e){let t=vt(e,/\\S/g),n=s=>P2(e,vt(e,new RegExp(s,"g")),a=>e[t(a+1)]===")"),r=-1,o=-1,i=s=>{if(s!==r)for(r=o=s;ah(e[o-1]);)o--;return o};return{ws:vt(e,/\\S/g),lineEnd:vt(e,/[\\n\\r\\u2028\\u2029]/g),paren:vt(e,/\\)/g),close:vt(e,/\\S/g),closer:{\'"\':n(\'"\'),"\'":n("\'")},quote:{\'"\':vt(e,/"/g),"\'":vt(e,/\'/g)},wsRunStart:i}}function H2(e,t,n){let r=n.ws(t+4),o=e[r],i=n.lineEnd(r),s=uc(o)?n.closer[o](r+1):i;if(s<i){let c=[o,e.slice(r+1,s),void 0,void 0];return{end:n.close(s+1)+1,groups:c}}let a=n.paren(r);if(a===e.length)return null;let l=Math.max(r,n.wsRunStart(a));return l>i?null:{end:a+1,groups:["",e.slice(r,l),void 0,void 0]}}function G2(e,t,n){let r=n.ws(t+7),o=e[r];if(r===t+7||!uc(o))return null;let i=n.quote[o](r+1);return i>=n.lineEnd(r+1)?null:{end:i+1,groups:[void 0,void 0,o,e.slice(r+1,i)]}}function*lw(e){let t=/url\\(|@import/gi,n=O2(e);for(let r=t.exec(e);r;r=t.exec(e)){let i=(r[0].length===4?H2:G2)(e,r.index,n);i&&(yield{index:r.index,parts:[e.slice(r.index,i.end),...i.groups]},t.lastIndex=i.end)}}function*uw(e){let t=/@font-face/gi,n=vt(e,/\\S/g),r=vt(e,/\\}/g);for(let o=t.exec(e);o;o=t.exec(e)){let i=n(o.index+10),s=e[i]==="{"?r(i+1):e.length;s!==e.length&&(yield{index:o.index,parts:[e.slice(o.index,s+1),e.slice(i+1,s)]},t.lastIndex=s+1)}}var yt="data-hf-scene",In="hf-scene-parts",lh="data-hf-scene-fonts",uh=e=>Array.from(uw(e),({parts:t})=>t[0]),Fr="data-hf-scene-no-swap";var B2=`[${yt}]:not(style, script)`,W2=new Set(["absolute","fixed"]);function U2(e,t){let n=e.flatMap((s,a)=>s.start<=t&&t<=s.end?[a]:[]),r=e.filter(s=>s.start<=t).length-1,o=n.length>0?n[0]:r,i=n.length>0?n[n.length-1]:r;return e.map((s,a)=>a>=o-1&&a<=i+1)}function V2(e,t){let n=U2(e.map(r=>r.span),t);return new Set(e.filter((r,o)=>!n[o]).map(r=>r.host))}var cw=(e,t)=>({size:t,outOfFlow:W2.has(getComputedStyle(e).position)});function $2(){let e=new WeakMap,t=typeof ResizeObserver=="function"?new ResizeObserver(r=>{for(let{target:o,borderBoxSize:i}of r){let s=i?.[0];s&&e.set(o,cw(o,`${Math.round(s.inlineSize)}px ${Math.round(s.blockSize)}px`))}}):null,n=[];return{watch(r){for(let o of n)o.isConnected||t?.unobserve(o);for(let o of r)t?.observe(o);n=r},of:r=>e.get(r)??cw(r,`${r.offsetWidth}px ${r.offsetHeight}px`)}}function dw(e){let t=null,n=null,r=new Map,o=$2(),i=l=>l.map(c=>({host:c,span:e(c)})).filter(c=>Number.isFinite(c.span?.start)).sort((c,d)=>c.span.start-d.span.start),s=l=>{let c=!1;for(let d of l){if(d.hasAttribute(bn))continue;let{size:f,outOfFlow:m}=o.of(d);if(!m){l.delete(d);continue}let g=d.getAttribute(yt);c||(c=r.get(g)!==f),r.set(g,f)}return c},a=()=>{n??(n=document.createElement("style")),n.textContent=[`[${bn}] { content-visibility: hidden; }`,...Array.from(r,([l,c])=>`[${yt}="${CSS.escape(l)}"][${bn}] { contain-intrinsic-size: ${c}; }`)].join(`\n`),n.isConnected||document.head.appendChild(n)};return l=>{if((!t||t.some(d=>!d.isConnected))&&o.watch(t=Array.from(document.querySelectorAll(B2))),t.length===0)return;let c=V2(i(t),l);(s(c)||!n?.isConnected)&&a();for(let d of t)c.has(d)!==d.hasAttribute(bn)&&d.toggleAttribute(bn)}}var Ir="data-hf-authored-duration",Dr="data-hf-authored-end";function ta(e){if(e==null||typeof e=="string"&&e.trim()==="")return null;let t=typeof e=="number"?e:Number(e);return Number.isFinite(t)?t:null}function Ri(e){let t=ta(e.start);if(t==null)return null;let n=Math.max(0,t),r=ta(e.duration),o=ta(e.authoredDuration),i=r!=null&&r>0?r:o!=null&&o>0?o:null;if(i!=null)return{start:n,duration:i,end:n+i};let s=ta(e.end),a=ta(e.authoredEnd),l=s!=null&&s>n?s:a!=null&&a>n?a:null;return{start:n,duration:l==null?null:l-n,end:l}}var an=new WeakMap,Or=new WeakMap,fw=e=>Or.get(e),yn=new WeakMap;function Gr(e,t,n,r=Or.get(e)?.holdsWhenIdle??!1){Or.set(e,{authored:t,written:n,holdsWhenIdle:r})}function mw(e){return ch(e)&&Or.get(e).holdsWhenIdle}function ch(e){let t=Or.get(e);return t!==void 0&&t.written===e.getAttribute("src")}function pw(e){return ch(e)&&Or.get(e).written===null}function fc(e){return Or.get(e)?.authored??null}function Xe(e){return an.has(e)?an.get(e)??null:ch(e)?Or.get(e).authored:e.getAttribute("src")}var Hr=new WeakMap;function hw(e){return Hr.has(e)?Hr.get(e)?.poster??null:e.getAttribute("poster")}var j2=2e3;function gw(e){let t=Hr.get(e);return t!==void 0&&performance.now()-t.since<j2}var Be=Object.freeze({start:"data-start",duration:"data-duration",trackIndex:"data-track-index",derivedEnd:"data-end",legacyTrack:"data-layer"}),Ane=Object.freeze([Be.start,Be.duration,Be.trackIndex]),Tne=Object.freeze([Be.derivedEnd]),_ne=Object.freeze([Be.derivedEnd,Be.legacyTrack]);function Xt(e){if(e==null||e.trim()==="")return null;let t=Number(e);return Number.isFinite(t)?t:null}var Ew=/^[A-Za-z0-9_.:-]+$/;function Sw(e,t){let n=e.charCodeAt(t);return n>=48&&n<=57}function bw(e,t){let n=t;for(;n>=0&&Sw(e,n);)n--;return n}function q2(e,t){let n=t;for(;n>=0&&(e[n]??"").trim()==="";)n--;return n}function z2(e){let t=e.length-1;if(!Sw(e,t))return null;let n=bw(e,t);return e[n]==="."&&(n=bw(e,n-1)),n+1}function K2(e){let t=z2(e);if(t==null)return null;let n=q2(e,t-1),r=e[n];if(r!=="+"&&r!=="-")return null;let o=e.slice(0,n).trim();if(!Ew.test(o))return null;let i=Number(e.slice(t));return Number.isFinite(i)?{refId:o,operator:r,magnitude:i}:null}function na(e){let t=(e??"").trim();if(!t)return null;let n=Xt(t);if(n!=null)return{kind:"absolute",value:n};if(Ew.test(t))return{kind:"reference",refId:t,offset:0};let r=K2(t);return r?{kind:"reference",refId:r.refId,offset:r.operator==="-"?-r.magnitude:r.magnitude}:null}function kt(e,t,n,r){e.push({code:t,attribute:n,value:r})}function X2(e,t,n,r){if(t==null||t.trim()==="")return n.defaultStart===void 0?0:n.defaultStart;if(!e)return kt(r,"invalid-start",Be.start,t),null;if(e.kind==="absolute")return Math.max(0,e.value);let o=n.resolveReferenceEnd?.(e.refId);return o==null||!Number.isFinite(o)?(kt(r,"unresolved-start-reference",Be.start,t),null):Math.max(0,o+e.offset)}var Y2=1e-9;function J2(e,t){return Math.abs(e-t)<=Y2}function Q2(e,t,n){let r=Xt(e);if(r==null){kt(n,"deprecated-end",Be.derivedEnd,e),kt(n,"invalid-end",Be.derivedEnd,e);return}if(t==null){kt(n,"deprecated-end",Be.derivedEnd,e);return}J2(r,t)||(kt(n,"deprecated-end",Be.derivedEnd,e),kt(n,"conflicting-end",Be.derivedEnd,e))}function Z2(e,t,n){let r=Xt(e);return r==null||r<0?(kt(n,"invalid-duration",Be.duration,e),{duration:null,end:null,durationSource:"invalid"}):{duration:r,end:t==null?null:t+r,durationSource:"duration"}}function eB(e,t,n){kt(n,"deprecated-end",Be.derivedEnd,e);let r=Xt(e);return r==null?(kt(n,"invalid-end",Be.derivedEnd,e),{duration:null,end:null,durationSource:"invalid"}):t==null?{duration:null,end:r,durationSource:"legacy-end"}:r<t?(kt(n,"end-before-start",Be.derivedEnd,e),{duration:null,end:null,durationSource:"invalid"}):{duration:r-t,end:r,durationSource:"legacy-end"}}function tB(e,t,n){let r=e.getAttribute(Be.duration),o=e.getAttribute(Be.derivedEnd);if(r==null)return o==null?{duration:null,end:null,durationSource:"missing"}:eB(o,t,n);let i=Z2(r,t,n);return o!=null&&Q2(o,i.end,n),i}function yw(e,t,n,r){let o=Xt(e);return o==null||!Number.isInteger(o)?(kt(r,"invalid-track-index",t,e),{trackIndex:0,trackSource:"invalid"}):{trackIndex:o,trackSource:n}}function nB(e,t){let n=e.getAttribute(Be.trackIndex),r=e.getAttribute(Be.legacyTrack);if(n==null&&r==null)return{trackIndex:0,trackSource:"default"};if(n==null&&r!=null)return kt(t,"deprecated-layer",Be.legacyTrack,r),yw(r,Be.legacyTrack,"legacy-layer",t);let o=yw(n??"",Be.trackIndex,"track-index",t);if(r==null)return o;kt(t,"deprecated-layer",Be.legacyTrack,r);let i=Xt(r);return i!=null&&i!==o.trackIndex&&kt(t,"conflicting-layer",Be.legacyTrack,r),o}function xw(e,t={}){let n=[],r=e.getAttribute(Be.start),o=na(r),i=X2(o,r,t,n),s=tB(e,i,n),a=nB(e,n);return{startExpression:o,start:i,...s,...a,diagnostics:n}}var vw=e=>{let t=Xt(e);return t!==null&&t>=0?t:null};function Mi(e){return vw(e("data-playback-start"))??vw(e("data-media-start"))??0}var ra=.1,oa=10;function dh(e){return Number.isFinite(e)&&e>0?Math.max(ra,Math.min(oa,e)):1}function ww(e,t=1){let n=Number.parseFloat(e("data-playback-rate")??"");return dh(Number.isFinite(n)&&n>0?n:t)}function fh(e){let t=Xt(e("data-duration"));return t!==null&&t>0?t:null}function Aw(e,t){let n=fh(e);if(n!==null)return n;let r=Xt(e("data-end"));return r!==null?r-t:null}var rB=3;function mh(e,t,n){return Number.isFinite(e)?Math.max(0,e-t)/dh(n):null}function ph(e){let{tag:t,authoredDurationSeconds:n,sourceDurationSeconds:r,mediaStartSeconds:o,playbackRate:i}=e;if(n!==null&&n>0)return{seconds:n,source:"authored"};if(t==="img")return{seconds:rB,source:"default"};if(r===null)return{seconds:null,source:"pending",reason:"source duration not yet probed"};let s=mh(r,o,i);return s===null?{seconds:null,source:"pending",reason:"source reported a non-finite duration"}:{seconds:s,source:"media"}}var Dn="data-fx-chain",Lne=Dn.slice(5),Tw=1,ia=(e="frequency",t="Frequency",n=1e3,r=20,o=2e4)=>({kind:"number",key:e,label:t,unit:"Hz",min:r,max:o,step:1,default:n,scale:"log",automatable:!0}),hh=(e=.707,t="Bandwidth: higher is narrower.")=>({kind:"number",key:"q",label:"Q",unit:"",min:.1,max:20,step:.01,default:e,scale:"log",automatable:!0,hint:t}),mc=(e=-40,t=40,n=0)=>({kind:"number",key:"gain",label:"Gain",unit:"dB",min:e,max:t,step:.1,default:n,automatable:!0}),_w={kind:"enum",key:"poles",label:"Slope",options:[{value:"1",label:"6 dB/oct"},{value:"2",label:"12 dB/oct"}],default:"2",hint:"Two poles is the usual biquad; one pole is gentler."},Mw=[{id:"gain",label:"Gain",group:"dynamics",description:"Raise or lower the whole signal. Automate it to duck under something else.",params:[mc(-60,12,0)],web:"gain-node"},{id:"peaking",label:"Peaking EQ",group:"filter",description:"Boost or cut a band, leaving everything either side alone.",params:[ia("frequency","Frequency",1e3),mc(-40,40,0),hh(1)],web:"biquad-peaking"},{id:"lowshelf",label:"Low Shelf",group:"filter",description:"Lift or drop everything below the corner frequency.",params:[ia("frequency","Frequency",200,20,2e3),mc(-40,40,0)],web:"biquad-lowshelf"},{id:"highshelf",label:"High Shelf",group:"filter",description:"Lift or drop everything above the corner frequency.",params:[ia("frequency","Frequency",4e3,500,2e4),mc(-40,40,0)],web:"biquad-highshelf"},{id:"highpass",label:"High-pass",group:"filter",description:"Remove low frequencies: the usual fix for rumble on a voice.",params:[ia("frequency","Cutoff",300,20,2e4),hh(.707),_w],web:"biquad-highpass"},{id:"lowpass",label:"Low-pass",group:"filter",description:"Remove high frequencies, which darkens or muffles a track.",params:[ia("frequency","Cutoff",8e3,100,2e4),hh(.707),_w],web:"biquad-lowpass"},{id:"compressor",label:"Compressor",group:"dynamics",description:"Pull loud parts down so the quiet ones can come up.",params:[{kind:"number",key:"threshold",label:"Threshold",unit:"dB",min:-60,max:0,step:.5,default:-24,hint:"Level above which the compressor starts working."},{kind:"number",key:"ratio",label:"Ratio",unit:":1",min:1,max:20,step:.1,default:4},{kind:"number",key:"attack",label:"Attack",unit:"ms",min:.01,max:2e3,step:.1,default:20,scale:"log"},{kind:"number",key:"release",label:"Release",unit:"ms",min:.01,max:9e3,step:1,default:250,scale:"log"},{kind:"number",key:"knee",label:"Knee",unit:"",min:1,max:8,step:.01,default:2.83,hint:"1 is a hard corner; higher eases into it."},{kind:"number",key:"makeup",label:"Makeup",unit:"dB",min:0,max:36,step:.1,default:0},{kind:"number",key:"mix",label:"Mix",unit:"",min:0,max:1,step:.01,default:1,hint:"Below 1 blends the dry signal back in."}],web:"worklet-compressor"},{id:"limiter",label:"Limiter",group:"dynamics",description:"Peak limiter that follows the signal\'s level. It has no lookahead, so a fast peak or an inter-sample peak can pass the ceiling; use the true-peak limiter for a delivery limit.",params:[{kind:"number",key:"limit",label:"Ceiling",unit:"dB",min:-24,max:0,step:.1,default:-1},{kind:"number",key:"attack",label:"Attack",unit:"ms",min:.1,max:80,step:.1,default:5},{kind:"number",key:"release",label:"Release",unit:"ms",min:1,max:8e3,step:1,default:50,scale:"log"},{kind:"number",key:"level_out",label:"Output",unit:"dB",min:-24,max:24,step:.1,default:0}],web:"worklet-limiter"},{id:"truepeak",label:"True-peak limiter",group:"dynamics",description:"Lookahead limiter that holds a 4x estimate of the inter-sample peak at a dBTP ceiling; full-band noise can land up to about 1.7 dB above it. Adds lookahead plus about 0.3 ms of latency.",params:[{kind:"number",key:"ceiling",label:"Ceiling",unit:"dBTP",min:-24,max:0,step:.1,default:-1,hint:"Target true peak, measured on a 4x oversampled signal. Dense full-band sound can end up to about 1.7 dB above it."},{kind:"number",key:"lookahead",label:"Lookahead",unit:"ms",min:.5,max:10,step:.1,default:3,hint:"How far ahead the gain starts falling. Longer is smoother and adds the same latency."},{kind:"number",key:"release",label:"Release",unit:"ms",min:10,max:2e3,step:1,default:80,scale:"log"}],web:"worklet-truepeak"},{id:"gate",label:"Noise Gate",group:"dynamics",description:"Silence the track when it drops below the threshold.",params:[{kind:"number",key:"threshold",label:"Threshold",unit:"dB",min:-80,max:0,step:.5,default:-35},{kind:"number",key:"range",label:"Range",unit:"dB",min:-80,max:0,step:.5,default:-24,hint:"How far down the gate pulls when closed."},{kind:"number",key:"ratio",label:"Ratio",unit:":1",min:1,max:20,step:.1,default:10},{kind:"number",key:"attack",label:"Attack",unit:"ms",min:.01,max:9e3,step:.1,default:1,scale:"log"},{kind:"number",key:"release",label:"Release",unit:"ms",min:.01,max:9e3,step:1,default:100,scale:"log"},{kind:"number",key:"knee",label:"Knee",unit:"",min:1,max:8,step:.01,default:2.83}],web:"worklet-gate"},{id:"saturate",label:"Saturation",group:"nonlinear",description:"Soft-clip the waveform for warmth or outright distortion.",params:[{kind:"enum",key:"type",label:"Curve",options:[{value:"tanh",label:"Tanh"},{value:"atan",label:"Arctan"},{value:"cubic",label:"Cubic"},{value:"exp",label:"Exponential"},{value:"alg",label:"Algebraic"},{value:"quintic",label:"Quintic"},{value:"sin",label:"Sine"},{value:"erf",label:"Error function"},{value:"hard",label:"Hard clip"}],default:"tanh"},{kind:"number",key:"threshold",label:"Threshold",unit:"dB",min:-40,max:0,step:.1,default:-6},{kind:"number",key:"output",automatable:!0,label:"Output",unit:"dB",min:-24,max:24,step:.1,default:0},{kind:"number",key:"oversample",label:"Oversample",unit:"x",min:1,max:8,step:1,default:4,hint:"Higher costs more but keeps aliasing down."}],web:"waveshaper"},{id:"bitcrush",label:"Bitcrush",group:"nonlinear",description:"Drop bit depth and sample rate for a lo-fi, digital sound.",params:[{kind:"number",key:"bits",label:"Bit depth",unit:"bit",min:1,max:32,step:.1,default:8},{kind:"number",key:"samples",label:"Sample hold",unit:"x",min:1,max:250,step:1,default:1,hint:"Repeats each sample N times, a crude downsample."},{kind:"number",key:"mix",label:"Mix",unit:"",min:0,max:1,step:.01,default:1}],web:"worklet-bitcrush"},{id:"pitchshift",label:"Pitch shift",group:"time",description:"Shifts pitch up or down without changing playback speed. Adds ~50 ms of latency.",params:[{kind:"number",key:"semitones",label:"Semitones",unit:"st",min:-12,max:12,step:1,default:0},{kind:"number",key:"mix",label:"Mix",unit:"",min:0,max:1,step:.01,default:1}],web:"worklet-pitchshift"},{id:"delay",label:"Delay",group:"time",description:"Repeating echoes behind the dry signal.",params:[{kind:"number",key:"time",automatable:!0,label:"Time",unit:"ms",min:1,max:5e3,step:1,default:250,scale:"log"},{kind:"number",key:"feedback",automatable:!0,label:"Feedback",unit:"",min:.01,max:.95,step:.01,default:.35},{kind:"number",key:"mix",automatable:!0,label:"Mix",unit:"",min:0,max:1,step:.01,default:.4}],web:"delay-feedback"},{id:"chorus",label:"Chorus",group:"time",description:"Detuned copies of the signal for width and thickness.",params:[{kind:"number",key:"delay",automatable:!0,label:"Delay",unit:"ms",min:1,max:100,step:.1,default:7},{kind:"number",key:"depth",automatable:!0,label:"Depth",unit:"ms",min:0,max:10,step:.01,default:2},{kind:"number",key:"speed",automatable:!0,label:"Rate",unit:"Hz",min:.01,max:10,step:.01,default:1},{kind:"number",key:"mix",automatable:!0,label:"Mix",unit:"",min:0,max:1,step:.01,default:.5}],web:"chorus-lfo"},{id:"phaser",label:"Phaser",group:"time",description:"Sweeping notches moving through the spectrum.",params:[{kind:"number",key:"in_gain",automatable:!0,label:"Input",unit:"",min:0,max:1,step:.01,default:.4},{kind:"number",key:"out_gain",automatable:!0,label:"Output",unit:"",min:0,max:2,step:.01,default:.74},{kind:"number",key:"delay",label:"Delay",unit:"ms",min:.1,max:5,step:.1,default:3},{kind:"number",key:"decay",label:"Decay",unit:"",min:0,max:.99,step:.01,default:.4},{kind:"number",key:"speed",automatable:!0,label:"Rate",unit:"Hz",min:.1,max:2,step:.01,default:.5},{kind:"enum",key:"type",label:"Waveform",options:[{value:"0",label:"Triangular"},{value:"1",label:"Sinusoidal"}],default:"0"}],web:"allpass-phaser"},{id:"reverb",label:"Reverb",group:"time",description:"Room tail. Both ends convolve the same generated impulse, so preview matches render.",params:[{kind:"number",key:"size",label:"Room size",unit:"",min:.05,max:1,step:.01,default:.7},{kind:"number",key:"damping",label:"Damping",unit:"",min:0,max:1,step:.01,default:.5,hint:"Higher rolls the top off the tail faster."},{kind:"number",key:"wet",automatable:!0,label:"Wet",unit:"",min:0,max:1,step:.01,default:.35},{kind:"number",key:"dry",automatable:!0,label:"Dry",unit:"",min:0,max:1,step:.01,default:.7}],web:"convolver"}],gh=new Map(Mw.map(e=>[e.id,e]));function sa(e){return gh.get(e)}var Pne=Mw.map(e=>e.id);function aa(e,t){let n=gh.get(e);if(!n)return{};let r={};for(let o of n.params){let i=t?.[o.key];if(o.kind==="enum"){let a=o.options.some(l=>l.value===i);r[o.key]=a?i:o.default;continue}let s=typeof i=="number"?i:typeof i=="string"&&i.trim()!==""?Number(i):Number.NaN;r[o.key]=Number.isFinite(s)?Math.min(o.max,Math.max(o.min,s)):o.default}return r}var Br=class extends Error{constructor(t){super(t),this.name="AudioFxChainError"}};function Cw(e){let t;try{t=JSON.parse(e)}catch(o){throw new Br(`Chain file is not valid JSON: ${o.message}`)}if(typeof t!="object"||t===null)throw new Br("Chain file must be a JSON object.");let n=t;if(n.version!==Tw)throw new Br(`Unsupported chain version: ${String(n.version)}`);if(!Array.isArray(n.nodes))throw new Br("Chain file is missing a `nodes` array.");let r=n.nodes.map(oB);return{version:Tw,nodes:r}}function la(e){return e.nodes.filter(t=>t.enabled!==!1)}function oB(e,t){if(typeof e!="object"||e===null)throw new Br(`Node ${t} is not an object.`);let n=e;if(typeof n.type!="string"||!gh.has(n.type))throw new Br(`Node ${t} has unknown effect type: ${String(n.type)}`);return sB({type:n.type,id:pc(n.id),fromCarve:Rw(n.fromCarve),fromPreset:pc(n.fromPreset),label:pc(n.label),fromEq:pc(n.fromEq),fromLeveller:Rw(n.fromLeveller),presetAmount:iB(n.presetAmount),enabled:n.enabled!==!1,params:aa(n.type,n.params??void 0)})}function pc(e){return typeof e=="string"&&e?e:void 0}function Rw(e){return e===!0?!0:void 0}function iB(e){if(!(typeof e!="number"||!Number.isFinite(e)))return Math.min(1,Math.max(0,e))}function sB(e){for(let t of Object.keys(e))e[t]===void 0&&delete e[t];return e}function aB(e){return 10**(e/20)}var Go=aB(12);function ct(e){return Number.isFinite(e)?Math.max(0,Math.min(Go,e)):1}function gc(e,t){return ct(e*t)}function kw(e,t){return t?1:ct(e)}function hc(e){return Number.isFinite(e)?Math.max(0,Math.min(1,e)):1}function Lw(e,t){let n=typeof HTMLMediaElement>"u"?void 0:Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,"volume"),r=n?.get,o=n?.set;if(!r||!o)return t();let i=Number(r.call(e));Object.defineProperty(e,"volume",{configurable:!0,get:()=>i,set:s=>{i=Number(s),o.call(e,hc(i))}});try{return t()}finally{delete e.volume,o.call(e,hc(i))}}var En="data-automation",Bne=En.slice(5),yc=1,lB=512,sr=class extends Error{constructor(t){super(t),this.name="AudioAutomationError"}},Ci="volume",Ec="rate";function ca(e){if(e===Ci)return{kind:"volume"};if(e===Ec)return{kind:"rate"};let t=e.split(".");if(t.length===3&&t[0]==="fx"&&t[1]===uB){let o=t[2];return o?{kind:"preset",presetId:o}:null}if(t.length!==3||t[0]!=="fx")return null;let[,n,r]=t;return!n||!r?null:{kind:"fx",nodeId:n,param:r}}var uB="preset";var cB={min:0,max:1,step:.01,unit:"",label:"Amount",scale:"linear",default:1},Sc={min:0,max:Go,step:.01,unit:"",label:"Volume",scale:"linear",default:1};function dB(e){return Math.min(4096,Math.max(2,Math.ceil(e*30)))}function bh(e){return!!e.curve||e.viaX!==void 0&&e.viaY!==void 0}function bc(e,t,n=!1){let r=ct(t),o=gc(r,e);return n&&r>0?o/r:o}function Pw(e,t,n=!1){let r=[],o=e.points,i=ct(t);for(let s=0;s<o.length;s+=1){let a=o[s],l=o[s+1];if(!(l!==void 0&&(i*a.v-Go)*(i*l.v-Go)<0)){r.push({...a,v:bc(a.v,t,n)});continue}if(r.push({t:a.t,v:bc(a.v,t,n)}),bh(a)){let d=dB(l.t-a.t);for(let f=1;f<d;f+=1){let m=a.t+(l.t-a.t)*f/d;r.push({t:m,v:bc(Sn(e,m),t,n)})}}else{let d=a.t+(Go/i-a.v)/(l.v-a.v)*(l.t-a.t);r.push({t:d,v:bc(Go/i,i,n)})}}return r}var Nw={min:ra,max:oa,step:.05,unit:"x",label:"Speed",scale:"log",default:1};function yh(e,t){let n=ca(e);if(!n)return null;if(n.kind==="volume")return Sc;if(n.kind==="rate")return Nw;if(n.kind==="preset")return t?.nodes.some(a=>a.fromPreset===n.presetId)?{...cB,label:`${n.presetId} \\xB7 Amount`}:null;let r=t?.nodes.find(s=>s.id===n.nodeId);if(!r)return null;let o=sa(r.type),i=o?.params.find(s=>s.key===n.param);return!i||i.kind!=="number"?null:{min:i.min,max:i.max,step:i.step,unit:i.unit,label:`${o?.label??r.type} \\xB7 ${i.label}`,scale:i.scale==="log"&&i.min>0?"log":"linear",default:i.default}}function ua(e){if(typeof e=="number")return Number.isFinite(e)?e:null;if(typeof e=="string"&&e.trim()!==""){let t=Number(e);return Number.isFinite(t)?t:null}return null}function fB(e){let t=ua(e);return t===null||t===0?0:Math.min(1,Math.max(-1,t))}function Fw(e,t){let n=ua(e),r=ua(t);if(n===null||r===null)return null;let o=a=>Math.min(.999,Math.max(.001,a)),i=o(n),s=o(r);return Math.abs(i-s)<1e-6?null:{x:i,y:s}}function mB(e){let t=fB(e?.curve),n=Fw(e?.viaX,e?.viaY);return{...t?{curve:t}:{},...n?{viaX:n.x,viaY:n.y}:{}}}function pB(e,t){let n=ua(e?.t),r=ua(e?.v);if(n===null||r===null)return null;let o=t?Math.min(t.max,Math.max(t.min,r)):r;return{t:Math.max(0,n),v:o,...mB(e)}}function Iw(e,t){let n=e.map(o=>pB(o,t)).filter(o=>o!==null).sort((o,i)=>o.t-i.t),r=[];for(let o of n)r.length>0&&r[r.length-1].t===o.t?r[r.length-1]=o:r.push(o);return r.slice(0,lB)}function hB(e){let t=[];for(let n of e.lanes){if(!ca(n.target))continue;let r=n.target===Ci?Sc:n.target===Ec?Nw:null,o=Iw(n.points??[],r);o.length>0&&t.push({target:n.target,points:o})}return{version:yc,lanes:t}}function Dw(e,t){let n=[];for(let r of e.lanes){let o=yh(r.target,t);if(!o)continue;let i=Iw(r.points,o);i.length>0&&n.push({target:r.target,points:i})}return{version:yc,lanes:n}}function xc(e){let t;try{t=JSON.parse(e)}catch(o){throw new sr(`Automation is not valid JSON: ${o.message}`)}if(typeof t!="object"||t===null)throw new sr("Automation must be a JSON object.");let n=t;if(n.version!==yc)throw new sr(`Unsupported automation version: ${String(n.version)}`);if(!Array.isArray(n.lanes))throw new sr("Automation is missing a `lanes` array.");let r=n.lanes.map((o,i)=>{if(typeof o!="object"||o===null)throw new sr(`Lane ${i} is not an object.`);let s=o;if(typeof s.target!="string"||!ca(s.target))throw new sr(`Lane ${i} has an unreadable target: ${String(s.target)}`);if(!Array.isArray(s.points))throw new sr(`Lane ${i} is missing a \\`points\\` array.`);return{target:s.target,points:s.points}});return hB({version:yc,lanes:r})}function gB(e,t){return t?Math.pow(e,Math.pow(2,2*t)):e}function bB(e,t){let n=e-.5,r=t-.5,o=.999,i=1e6,s=n>0?n/(o-e):n<0?-n/(e-(1-o)):0,a=r>0?r/(o-t):r<0?-r/(t-(1-o)):0,l=Math.min(i,Math.max(1,s,a));return{cx:e+n/l,cy:t+r/l,w:l}}function yB(e,t,n){let{cx:r,cy:o,w:i}=bB(t,n),s=2-2*i,a=e*s-1+2*i*r,l=-e*s-2*i*r,c=EB(a,l,e),d=1-c,f=d*d+2*i*c*d+c*c;return f>0?(2*i*o*c*d+c*c)/f:e}function EB(e,t,n){if(Math.abs(e)<1e-12)return Math.abs(t)<1e-12?n:-n/t;let r=Math.sqrt(Math.max(0,t*t-4*e*n)),o=(-t+r)/(2*e),i=(-t-r)/(2*e),s=a=>a>=-1e-9&&a<=1+1e-9;return s(o)?Math.min(1,Math.max(0,o)):s(i)?Math.min(1,Math.max(0,i)):n}function SB(e,t){let n=Fw(t.viaX,t.viaY);return n?yB(Math.min(1,Math.max(0,e)),n.x,n.y):gB(e,t.curve)}function xB(e,t,n,r){return r==="log"&&e>0&&t>0?Math.exp(Math.log(e)+(Math.log(t)-Math.log(e))*n):e+(t-e)*n}function Sn(e,t,n="linear"){let r=e.points;if(r.length===0)return 0;let o=r[0];if(t<=o.t)return o.v;let i=r[r.length-1];if(t>=i.t)return i.v;let s=0,a=r.length-1;for(;a-s>1;){let f=s+a>>1;r[f].t<=t?s=f:a=f}let l=r[s],c=r[a],d=c.t-l.t;return d<=0?c.v:xB(l.v,c.v,SB((t-l.t)/d,l),n)}function Ow(e){return e.points.length<=1||e.points.every(t=>t.v===e.points[0].v)}function Hw(e,t,n,r,o="linear"){let i=Math.max(2,Math.floor(r)),s=new Float32Array(i),a=n-t;for(let l=0;l<i;l+=1)s[l]=Sn(e,t+a*l/(i-1),o);return s}var vc=new Map,vB=64;function Eh(e,t=Ci){let n=`${t}\\0${e}`,r=vc.get(n);if(r!==void 0)return r;let o=null;try{o=xc(e).lanes.find(i=>i.target===t)??null}catch{o=null}return vc.size>vB&&vc.clear(),vc.set(n,o),o}function Gw(e,t){let n=(typeof e.getAttribute=="function"?e.getAttribute(En):null)??"";if(!n)return null;let r=Eh(n);return!r||r.points.length===0?null:Sn(r,t)}var Bw=48,Ww=new WeakMap;function wB(e){let t=e.points,n=t[0].v,r=t[t.length-1].v,o=[0],i=[0],s=l=>{let c=o[o.length-1];if(l<=c)return;let d=Sn(e,c,"log");o.push(l),i.push(i[i.length-1]+(d+Sn(e,l,"log"))/2*(l-c))},a=Math.max(0,t[0].t);s(a);for(let l=1;l<t.length;l+=1){let c=t[l-1].t,d=t[l].t;if(!(d<=0))for(let f=1;f<=Bw;f+=1)s(Math.max(c,0)+(d-c)*f/Bw)}return{ts:Float64Array.from(o),ss:Float64Array.from(i),firstRate:n,lastRate:r}}function Uw(e){let t=Ww.get(e);return t||(t=wB(e),Ww.set(e,t)),t}function Sh(e){return typeof e!="number"&&e.points.length>0}function da(e,t){return typeof e=="number"?e:Sh(e)?Sn(e,t,"log"):1}function Vw(e,t,n){let r=0,o=e.length-1;for(;o-r>1;){let i=r+o>>1;e[i]<=n?r=i:o=i}return t[r]+(t[o]-t[r])*(n-e[r])/(e[o]-e[r])}function Wr(e,t){if(typeof e=="number")return t*e;if(!Sh(e))return t;let{ts:n,ss:r,firstRate:o,lastRate:i}=Uw(e),s=n.length-1;return t<=0?t*o:t>=n[s]?r[s]+(t-n[s])*i:Vw(n,r,t)}function ar(e,t){if(typeof e=="number")return t/e;if(!Sh(e))return t;let{ts:n,ss:r,firstRate:o,lastRate:i}=Uw(e),s=n.length-1;return t<=0?t/o:t>=r[s]?n[s]+(t-r[s])/i:Vw(r,n,t)}function AB(e){return e?Eh(e,Ec):null}function $w(e,t){return AB(e)??t}var zne=[{id:"montage",label:"Montage",points:[[0,.9],[.15,.3],[.5,2.5],[.85,.3],[1,.9]]},{id:"hero",label:"Hero",points:[[0,1],[.25,1.6],[.5,.25],[.75,1.6],[1,1]]},{id:"bullet",label:"Bullet",points:[[0,3],[.4,3],[.5,.15],[.6,3],[1,3]]},{id:"jump-cut",label:"Jump cut",points:[[0,.5],[.24,.5],[.26,3],[.5,3],[.52,.5],[.74,.5],[.76,3],[1,3]]},{id:"flash-in",label:"Flash in",points:[[0,.3],[.6,.6],[1,5]]},{id:"flash-out",label:"Flash out",points:[[0,5],[.4,.6],[1,.3]]},{id:"ramp-in",label:"Ramp in",points:[[0,.5],[1,1]]},{id:"ramp-out",label:"Ramp out",points:[[0,1],[1,.5]]},{id:"slowmo-middle",label:"Slow-mo middle",points:[[0,1],[1/3,.35],[2/3,.35],[1,1]]}];function je(e){return Xt(e)}function Lt(e){return ww(t=>e.getAttribute(t),Re(e)?e.defaultPlaybackRate:1)}function Yt(e){return $w(e.getAttribute("data-automation"),Lt(e))}function Bt(e){return Mi(t=>e.getAttribute(t))}function On(e,t){return TB(t,Bt(e),Yt(e))}function Bo(e){let t=ph({tag:"video",authoredDurationSeconds:fh(n=>e.getAttribute(n)),sourceDurationSeconds:Number.isFinite(tt(e))?tt(e):null,mediaStartSeconds:Bt(e),playbackRate:Lt(e)});return t.source==="media"?On(e,tt(e)):t.seconds}function ki(e,t=0){return!xt(e)||!e.hasAttribute("data-start")&&!e.hasAttribute("data-track-index")?null:ph({tag:"img",authoredDurationSeconds:Aw(n=>e.getAttribute(n),t),sourceDurationSeconds:null,mediaStartSeconds:0,playbackRate:1}).seconds}function TB(e,t,n){return typeof n=="number"?mh(e,t,n):Number.isFinite(e)?ar(n,Math.max(0,e-t)):null}var _B=e=>e.paused?.()===!0?(e.startTime?.()??0)+(e.totalDuration?.()??0)/Math.abs(e.timeScale?.()||1):0;function lr(e){try{if(typeof e?.duration!="function")return null;let t=e.getChildren?.(!1,!1,!0),n=Array.isArray(t)?t:[],r=Math.max(Number(e.duration()),...n.map(_B));return Number.isFinite(r)?r:null}catch(t){return U("runtime.timelineDuration",t),null}}function Wo(e){if(e==null||e.trim()==="")return null;let t=Number.parseFloat(e);return Number.isFinite(t)&&t>0?t:null}function Ur(e){if(e==null||e.trim()==="")return null;let t=Number.parseInt(e,10);return Number.isFinite(t)&&t>0?t:null}function jw(e){let t=e?.querySelector("[data-composition-id][data-width][data-height]")??e?.querySelector("[data-width][data-height]");if(!t)return null;let n=Ur(t.getAttribute("data-width")),r=Ur(t.getAttribute("data-height"));return n!==null&&r!==null?{width:n,height:r}:null}function wt(e=document){let t=e.querySelector(\'[data-composition-id][data-root="true"]\');return Te(t)?t:e.querySelector("[data-composition-id]")}var RB=new Set(["SCRIPT","STYLE","LINK","META","TEMPLATE","NOSCRIPT"]);function xh(e){return e.id||e.getAttribute("data-hf-id")||null}function MB(e){return je(e)}function CB(e,t){let n=e.getAttribute("data-composition-id");if(!n)return null;let r=lr(t[n]);return r!=null&&r>0?r:null}function kB(e){return Re(e)?Number.isFinite(tt(e))?On(e,tt(e)):null:ki(e)}function LB(e,t,n,r){let o=MB(e.getAttribute("data-duration"));return o!=null&&o>0?o:CB(e,t)??kB(e)??Math.max(0,n-r)}function PB(e){for(let[t,n]of e){let r=t.parentElement;for(;r;){let o=e.get(r);if(o){n.parentId=o.id,o.children.push(n);break}r=r.parentElement}}}function qw(e){let{startResolver:t,timelineRegistry:n,rootDuration:r}=e,o=new Map,i=wt(),s=0;for(let a of document.querySelectorAll("[data-start]")){if(a===i||RB.has(a.tagName))continue;let l=t.resolveStartForElement(a,0);if(LB(a,n,r,l)<=0)continue;let c={id:xh(a)??`__clip-${s++}`,element:a,parentId:null,children:[]};o.set(a,c)}return PB(o),{roots:Array.from(o.values()).filter(a=>a.parentId===null)}}var fa="[data-start], [data-track-index], [data-composition-id], video, audio, img";var vh="css:root",zw=["backdrop-filter","clip-path","filter","mask","mask-border-source","mask-image","perspective","rotate","scale","transform","translate","-webkit-mask-image"],NB=new Set([...zw,"contain","isolation","mask-border","mix-blend-mode","opacity"]),FB=new Set(["absolute","relative"]),IB=new Set(["flex","inline-flex","grid","inline-grid"]),DB=new Set(["layout","paint","strict","content"]),OB=new Set(["size","inline-size"]);function HB(e){return e.position==="fixed"||e.position==="sticky"}function GB(e,t){if(t.zIndex==="auto"||t.zIndex==="")return!1;if(FB.has(t.position))return!0;let n=e.parentElement?e.ownerDocument.defaultView?.getComputedStyle(e.parentElement).display:null;return n!=null&&IB.has(n)}function BB(e){let t=Number.parseFloat(e.opacity);if(Number.isFinite(t)&&t<1||e.getPropertyValue("isolation")==="isolate")return!0;let n=e.getPropertyValue("mix-blend-mode");return n&&n!=="normal"?!0:zw.some(r=>{let o=e.getPropertyValue(r);return o!==""&&o!=="none"})}function WB(e){return e.getPropertyValue("contain").split(/\\s+/).some(n=>DB.has(n))?!0:OB.has(e.getPropertyValue("container-type"))}function UB(e){return e.getPropertyValue("will-change").split(",").map(t=>t.trim()).some(t=>NB.has(t))}function VB(e,t){return e.hasAttribute(Io)||HB(t)||GB(e,t)||BB(t)||WB(t)?!0:UB(t)}function $B(e){let t=[],n=e;for(;n?.parentElement;)t.push(Array.prototype.indexOf.call(n.parentElement.children,n)),n=n.parentElement;return`css:${t.reverse().join(".")}`}function wc(e,t){let n=t?.get(e.parentElement);if(n!==void 0)return n;let r=jB(e);return t?.set(e.parentElement,r),r}function jB(e){let t=e.ownerDocument.defaultView;if(!t)return vh;let n=e.parentElement;for(;n&&n!==e.ownerDocument.documentElement;){try{if(VB(n,t.getComputedStyle(n)))return $B(n)}catch{return vh}n=n.parentElement}return vh}var Ac="data-hf-media-start-basis";function Kw(e){return e?.trim().toLowerCase()==="global"?"global":"local"}function qB(e){return Kw(e.basis)==="global"?e.authoredStart:e.hostStart+e.authoredStart}function Xw(e){return Jw(e)?qB({authoredStart:e.authoredStart,hostStart:e.hostStart,basis:e.basis}):e.ordinaryStart()}function Yw(e){return Jw(e)&&Kw(e.basis)==="global"}function Jw(e){return!e.hasAutoStart&&e.authoredStart!=null&&e.hostStart!==0}function wh(e){return Mi(t=>e.getAttribute(t))}function Qw(e,t){return e-wh(t)}function Uo(e,t){return t.reduce((n,r)=>{let o=Math.max(n.start,r.start);return{start:o,end:Math.max(o,Math.min(n.end,r.end))}},e)}function Et(e){let t=e.timelineRegistry??{},n=e.includeAuthoredTimingAttrs??!1,r=e.documentRef??document,o=new WeakMap,i=new WeakMap,s=new Set,a=R=>(R.hasAttribute("data-composition-id")?R.parentElement:R)?.closest("[data-composition-id]")??null,l=(R,H)=>{let W=a(H);if(W){for(let te of W.querySelectorAll(`[id="${R}"]`))if(a(te)===W)return te}let Z=r.getElementById(R);return Z||(Array.from(r.querySelectorAll("[data-composition-id]")).find(te=>te.getAttribute("data-composition-id")===R)??null)},c=(R,H)=>n?R.getAttribute(H):null,d=R=>Ri({start:0,duration:R.getAttribute("data-duration"),authoredDuration:c(R,"data-hf-authored-duration")})?.duration??Ri({start:C(R,0),end:R.getAttribute("data-end"),authoredEnd:c(R,"data-hf-authored-end")})?.duration??null,f=R=>R!=null&&Number.isFinite(R)&&R>0?R:null,m=R=>{let H=R.getAttribute("data-composition-id");return H?f(lr(t[H])):null},g=R=>{let H=i.get(R);if(H!==void 0)return H;let W=d(R)??f(Re(R)?On(R,tt(R)):null)??f(ki(R))??m(R);return i.set(R,W),W},E="[data-composition-src], [data-composition-id], [data-composition-file]",b=R=>R.matches(E),S=R=>!R.hasAttribute("data-composition-id")||na(R.getAttribute("data-start"))?null:R.parentElement?.closest(`[data-start], ${E}`)??null,v=(R,H)=>Qw(C(R,H),S(R)??R),A=(R,H)=>{let W=R.hasAttribute("data-composition-id")?R.parentElement?.closest("[data-composition-id]"):R.closest("[data-composition-id]");return W?v(W,H):0},x=(R,H)=>{let W=na(R.getAttribute("data-start"));if(!W){let $=S(R);return $?C($,H):H}if(W.kind==="absolute")return A(R,H)+Math.max(0,W.value);let Z=l(W.refId,R);if(!Z)return H;let te=C(Z,0),X=g(Z)??0,B=Math.min(0,A(R,0));return Math.max(B,te+X+W.offset)},C=(R,H)=>{let W=o.get(R);if(W!==void 0)return W??H;if(s.has(R))return H;s.add(R);try{let Z=x(R,H);return o.set(R,Z),Z}finally{s.delete(R)}},O=R=>{let H=R.closest("[data-composition-id]");return{authoredStart:je(R.getAttribute("data-start")),hostStart:H?v(H,0):0,hasAutoStart:R.hasAttribute("data-hf-auto-start"),basis:R.getAttribute(Ac)}};return{resolveStartForElement:(R,H=0)=>C(R,Math.max(0,H)),resolveDurationForElement:R=>g(R),resolveMediaStartForElement:R=>{let H=O(R);return Xw({...H,ordinaryStart:()=>C(R,H.hostStart)})},resolveHostStartForElement:R=>A(R,0),resolveHostSlotsForElement:R=>{let H=[];for(let W=R.parentElement;W;W=W.parentElement){if(!b(W)||S(W)||wh(W)<=0)continue;let Z=C(W,0),te=d(W);H.push({start:Z,end:te?Z+te:1/0})}return H},isRootGlobalMediaStartForElement:R=>Re(R)&&Yw(O(R))}}var ma=e=>4*Number.EPSILON*Math.max(1,Math.abs(e));function Li(e,t){return!Number.isFinite(e)||!Number.isFinite(t)?e===t:Math.abs(e-t)<=ma(Math.max(Math.abs(e),Math.abs(t)))}var zB=["width","height","top","left","right","bottom","inset","object-fit","object-position","z-index","opacity","visibility","filter","mix-blend-mode","backdrop-filter","border-width","border-style","border-color","border-radius","overflow","clip-path","mask","mask-image","mask-size","mask-position","mask-repeat","transform","transform-origin","translate","rotate","scale","box-sizing"];function Ah(e){return Number.isFinite(e)&&e>0?e:30}function Th(e){return Number.isFinite(e)&&e>0?e:0}function _h(e,t){let n=Ah(t);return Math.floor(Th(e)*n+1e-9)/n}function eA(e,t,n){let r=Number.isInteger(n)?n:1;if(r<=1)return _h(e,t);let o=Ah(t)*r;return Math.round(Th(e)*o)/o}function Zw(e,t){let n=Ah(t),r=Th(e),o=r*n,i=Math.round(o);return Math.abs(o-i)<=.001?i/n:r}function tA(e,t,n){return{start:Zw(e,n),end:Number.isFinite(t)?Zw(t,n):t}}function nA(e,t,n=zB){for(let r of n){let o=t.getPropertyValue(r);o&&e.setProperty(r,o)}}var rA=(e,t)=>e>=t||Li(e,t),Hn=(e,t,n)=>rA(e,t)&&e<n&&!Li(e,n),KB=1e-6,pa=(e,t,n,r)=>Hn(e,t,n)||rA(e,t)&&r>0&&n>=r-KB,Tc=(e,t,n,r,o)=>{let i=tA(t,n,r);return pa(e,i.start,i.end,o)};function Rh(e){let t=e.trim().toLowerCase();return!(!t||t==="main"||t.includes("caption")||t.includes("ambient"))}var Vo="hf-runtime-filler",Mh="runtime_media_load_failed",XB=["seconds-time","rational-fps","seek-keep-playing","composition-manifest-v1","runtime-data","play-range","announce-timeline"];function YB(e,t){let n=Math.abs(e),r=Math.abs(t);for(;r!==0;){let o=n%r;n=r,r=o}return n||1}function JB(e){let t=Number.isFinite(e)&&e>0?e:30,n=Math.abs(t*1001-Math.round(t*1001))<1e-6,r=Number.isInteger(t)?1:n?1001:1e6,o=Math.round(t*r),i=YB(o,r);return{numerator:o/i,denominator:r/i}}function oA(e,t,n){return Math.max(e,(Math.ceil(t*n-1e-6)-1)/n)}function Ch(e){if(typeof e!="object"||e===null)return null;let t=e;return!Number.isFinite(t.numerator)||!Number.isFinite(t.denominator)||(t.numerator??0)<=0||(t.denominator??0)<=0?null:Number(t.numerator)/Number(t.denominator)}function _c(e){return{protocolVersion:1,capabilities:XB,fps:JB(e)}}function QB(e){return Array.isArray(e)&&e.every(t=>typeof t=="string")}function iA(e,t=30){if(typeof e!="object"||e===null)return{status:"legacy",fps:t};let n=e;if(n.protocolVersion===void 0)return{status:"legacy",fps:t};if(n.protocolVersion!==1)return{status:"unsupported",code:"unsupported_protocol_version",receivedVersion:n.protocolVersion};let r=Ch(n.fps);return r===null||!QB(n.capabilities)?{status:"unsupported",code:"invalid_protocol_metadata",receivedVersion:n.protocolVersion}:{status:"supported",fps:r,metadata:n}}var Rc="data-composition-src";var kh=["data-composition-file",Rc],sA=["data-composition-id","data-hf-original-composition-id"];var Pt=/^[0-9a-f]{16}:[1-9][0-9]{0,14}$/,Gn=256,ha=1e4,Ye=2e3,$o=1e5,Lh=64,Bn=256,ga=64,Wn=2048,lA=200,ZB=new Set(["div","span","p","strong","h1","h2","h3","h4","h5","h6"]);function uA(e){return ZB.has(e)}function cA(e){return uA(e.tagName.toLowerCase())&&e.children.length===0}function dA(e){if(!Te(e)||!uA(e.localName)||!Array.from(e.children).every(a=>Te(a)&&cA(a)))return null;let t=(e.textContent??"").replace(/\\s+/g," ").trim();if(!t)return null;let n=e.ownerDocument.defaultView?.getComputedStyle(e);if(!n||(n.backgroundImage||"none")!=="none")return null;let{fontFamily:r,fontWeight:o,color:i,backgroundColor:s}=n;return{value:t,fontFamily:r,fontWeight:o,color:i,backgroundColor:s}}function Mc(e){let t=dA(e);return t?{value:t.value.slice(0,lA),fontFamily:t.fontFamily.slice(0,Ye),fontWeight:t.fontWeight.slice(0,Ye),color:t.color.slice(0,Ye),backgroundColor:t.backgroundColor.slice(0,Ye)}:null}function fA(e){let t=globalThis.CSS;if(typeof t?.escape=="function")return t.escape(e);if(e==="-")return"\\\\-";let n="";for(let r=0;r<e.length;r+=1){let o=e[r]??"",i=o.charCodeAt(0);if(i===0){n+="\\uFFFD";continue}let s=i>=48&&i<=57,a=i>=65&&i<=90,l=i>=97&&i<=122,c=i>=1&&i<=31||i===127,d=r===0&&s,f=r===1&&e.startsWith("-")&&s;if(c||d||f){n+=`\\\\${i.toString(16)} `;continue}if(a||l||s||o==="-"||o==="_"||i>=128){n+=o;continue}n+=`\\\\${o}`}return n}function ur(e){return e.replace(/\\\\/g,"\\\\\\\\").replace(/"/g,\'\\\\"\').replace(/\\n/g,"\\\\a ").replace(/\\r/g,"\\\\d ").replace(/\\f/g,"\\\\c ")}function ba(e){if(e.id&&typeof e.id=="string")return`#${fA(e.id)}`;let t=e.getAttribute("data-composition-id");if(t)return`[data-composition-id="${ur(t)}"]`;let n=e.getAttribute("data-hf-group");return n?`[data-hf-group="${ur(n)}"]`:mA(e)}var eW=String.raw`(?:[A-Za-z0-9_-]|[^\\x00-\\x7f]|\\\\[0-9a-f]{1,6} |\\\\[^0-9a-f\\n\\r\\f])+`,tW=String.raw`"(?:[^"\\\\\\n\\r\\f]|\\\\\\\\|\\\\"|\\\\a |\\\\d |\\\\c )+"`,Jre=new RegExp(`^\\\\.(?!-?[0-9]|-$)${eW}$`),Qre=new RegExp(`^\\\\[data-(?:composition-id|hf-group)=${tW}\\\\]$`);function mA(e){let t=Array.from(e.classList).map(r=>r.trim()).filter(Boolean);if(t.length===0)return;let n=t.find(r=>r!=="clip"&&!r.startsWith("__hf-"))??t[0];return n?`.${fA(n)}`:void 0}function aA(e,t){for(let n=e;n;n=n.parentElement){let r=n;if(t.some(o=>r.hasAttribute(o)))return r}return null}function Ph(e){let[t,n]=kh,[r,o]=sA,i=aA(e,kh),s=aA(e,[r]);return{file:i?.getAttribute(t)??i?.getAttribute(n)??null,compositionId:s?.getAttribute(r)??null,originalCompositionId:s?.getAttribute(o)??null}}var pA=e=>e!==null&&Number.isFinite(e)&&e>0;function ya(e){let t=e.clipEndsSeconds.filter(r=>r===null).length;if(pA(e.authoredDurationSeconds))return{seconds:e.authoredDurationSeconds,source:"authored",pendingClips:t};let n=e.clipEndsSeconds.filter(pA);return n.length>0?{seconds:Math.max(...n),source:"derived",pendingClips:t}:{seconds:null,source:"unresolved",pendingClips:t,reason:t>0?"every clip\'s length is still pending":"no authored duration and no clip with a length"}}function Cc(){return{capturedTimeline:null,isPlaying:!1,currentTime:0,deterministicAdapters:[],canonicalFps:30,bridgeMuted:!1,bridgeVolume:1,mediaOutputMuted:!1,nativeMediaSyncDisabled:!1,webAudioMediaDisabled:!1,mediaAutoplayBlockedPosted:!1,mediaForceSyncNextTick:!1,playbackRate:1,bridgeLastPostedFrame:-1,bridgeLastPostedAt:0,bridgeLastPostedPlaying:!1,bridgeLastPostedMuted:!1,bridgeMaxPostIntervalMs:80,controlBridgeHandler:null,beforeUnloadHandler:null,injectedCompStyles:[],injectedCompScripts:[],injectedCompLinks:[],cachedTimedMediaEls:[],cachedMediaClips:[],cachedVideoClips:[],cachedMediaTimelineDurationSeconds:0,tornDown:!1,transportClock:null,transportRafId:null}}var Pi=7200,cr=1/60,Ea=e=>e!==null&&e>cr?e:null;function Nh(e){return{width:Ur(e.getAttribute("data-width")),height:Ur(e.getAttribute("data-height"))}}function Fh(e,t){let n=null;for(let r of e.querySelectorAll("video[data-start], audio[data-start]")){let o=t.mediaStart(r);if(!Number.isFinite(o))continue;let i=t.mediaDuration(r);if(i==null||i<=cr)continue;let s=Math.max(0,o)+i;(!n||s>n.seconds)&&(n={seconds:s,element:r})}return n&&Ea(n.seconds)!==null?n:null}function nW(e,t){return Fh(e,t)?.seconds??null}function Ih(e,t){let n=[];for(let o of e.querySelectorAll("[data-composition-id][data-start]")){if(o.parentElement?.closest("[data-composition-id]")!==e)continue;let i=t.resolveStartForElement(o,0),s=t.resolveDurationForElement(o);!Number.isFinite(i)||s==null||s<=0||n.push(Math.max(0,i)+s)}let r=je(e.getAttribute("data-duration"));return Ea(ya({authoredDurationSeconds:null,clipEndsSeconds:[r,...n]}).seconds)}var rW=e=>e.hasAttribute("data-composition-id")||e.hasAttribute("data-composition-src");function Dh(e,t,{unregisteredLottie:n}){let r=[];for(let i of e.querySelectorAll("[data-start]")){let s=t.resolveStartForElement(i,0);if(!Number.isFinite(s))continue;let a=t.resolveDurationForElement(i);a!=null?r.push(Math.max(0,s)+a):(Re(i)||rW(i))&&r.push(null)}(n||e.querySelector("[data-lottie-src]"))&&r.push(null);let o=ya({authoredDurationSeconds:null,clipEndsSeconds:r});return o.pendingClips>0?{...o,seconds:null,source:"unresolved",reason:"a clip\'s length is pending"}:o}function oW(e){return Oh(e).seconds}function Oh(e){if(e.declared!==null&&Number.isFinite(e.declared)&&e.declared>0)return{seconds:e.declared,from:"declared",floorIndex:null};let t=Ea(e.timeline()),n=e.floors().map(f=>f??0),r=Math.max(0,...n),o=Number.isFinite(e.fallback)&&e.fallback>cr?e.fallback:0,i=Math.max(r,o),a=t!==null&&t>=Pi&&Ea(i)!==null?null:t,l=r>=o,c=f=>({seconds:f,from:l?"floor":"fallback",floorIndex:l?n.indexOf(r):null});if(a!==null)return a>=i?{seconds:a,from:"timeline",floorIndex:null}:c(i);if(Ea(r)!==null)return c(i);if(o>0)return{seconds:o,from:"fallback",floorIndex:null};let d=e.derived();return{seconds:d>0?d:0,from:"derived",floorIndex:null}}function iW(e){let t=wt(e);if(!t)return null;let n=Et({timelineRegistry:{},includeAuthoredTimingAttrs:!0,documentRef:e}),r=oW({declared:je(t.getAttribute("data-duration")),timeline:()=>null,floors:()=>[nW(e,{mediaStart:n.resolveMediaStartForElement,mediaDuration:Bo}),Ih(t,n)],fallback:0,derived:()=>Dh(t,n,{unregisteredLottie:!1}).seconds??0});return{...Nh(t),fps:Cc().canonicalFps,durationSeconds:r}}var hA="static-composition";function gA(e){let t=iW(e)?.durationSeconds??0;return t>0?{durationSeconds:t,compositionSize:jw(e)}:null}function Aa(e,t){let n=e.tagName.toLowerCase();if(n==="script"||n==="style"||n==="link"||n==="meta")return null;let o=n==="video"||n==="audio"?t.resolver.resolveMediaStartForElement(e):t.resolver.resolveStartForElement(e,0),i=t.resolver.resolveDurationForElement(e),s=e.getAttribute("data-composition-id");if(s){let l=t.timelineRegistry[s],c=lr(l);!(e.hasAttribute("data-duration")||e.hasAttribute("data-end")||e.hasAttribute(Ir)||e.hasAttribute(Dr))&&(i==null||i<=0)&&c!=null&&c>0&&(i=c)}let a=s!==null&&e===wt(e.ownerDocument);return{start:o,end:!a&&i!=null&&i>0?o+i:Number.POSITIVE_INFINITY}}function kc(e,t){let n=Aa(e,t);return n?Tc(t.currentTime,n.start,n.end,t.canonicalFps,t.compositionDuration):!1}function xa(e){return je(e)}function va(e){let t=e.getAttribute("data-duration"),n=e.getAttribute(Ir),r=Ri({start:0,duration:t,authoredDuration:n})?.duration;return r??([t,n].map(xa).some(i=>i!=null&&i<=0)?0:null)}function bA(e){return Ri({start:0,end:e.getAttribute("data-end"),authoredEnd:e.getAttribute(Dr)})?.end??null}function Hh(e){try{let t=e.style?.zIndex;if(t&&t!=="auto"){let n=parseInt(t,10);if(Number.isFinite(n))return n}return 0}catch{return 0}}function Gh(...e){let t=e.filter(n=>Number.isFinite(n??null));return t.length===0?null:Math.max(...t)}function Ni(e,t){let n=e.getAttribute("data-track-index")??e.getAttribute("data-track");if(n==null)return t;let r=Number.parseInt(n,10);return Number.isFinite(r)?r:t}function wa(e){let t=String(e??"").trim();if(!t)return null;let n=t.toLowerCase();if(n.startsWith("data:")||n.startsWith("javascript:"))return null;try{return new URL(t,document.baseURI).toString()}catch{return t}}function yA(e){let t=Xe(e)??e.getAttribute("data-src");if(t)return wa(t);let n=e.getAttribute("data-composition-src");if(n)return wa(n);let r=e.querySelector("img[src], video[src], audio[src], source[src]");return r?wa(Xe(r)):null}function aW(e){let t=e.className;return typeof t!="string"?null:t.split(/\\s+/).map(n=>n.trim()).find(n=>n&&n!=="clip"&&!n.startsWith("__hf-"))??null}function lW(e){if(!e)return null;let t;try{t=new URL(e,document.baseURI).pathname.split("/").filter(Boolean).at(-1)}catch{t=e.replace(/[?#].*$/,"").split(/[\\\\/]/).filter(Boolean).at(-1)}if(!t)return null;try{return decodeURIComponent(t)}catch{return t}}function uW(e){let t=e.textContent?.replace(/\\s+/g," ").trim();return t?t.length>32?`${t.slice(0,31)}...`:t:null}function Sa(e){let t=e.replace(/\\.[^.]+$/i,"").replace(/[-_]+/g," ").replace(/\\s+/g," ").trim();return t?t.replace(/\\b\\w/g,n=>n.toUpperCase()):e}function EA(e){return e.getAttribute("data-hf-original-composition-id")??e.getAttribute("data-composition-id")}function cW(e,t,n){let r=e.getAttribute("data-timeline-label")??e.getAttribute("data-label")??e.getAttribute("aria-label")??null;if(r?.trim())return r.trim();let o=EA(e);if(o)return Sa(o);let i=e.id;if(i)return Sa(i);let s=aW(e);if(s)return Sa(s);let a=lW(yA(e));if(a)return Sa(a);let l=uW(e);return l||`${Sa(t)} ${n+1}`}function Bh(e){let t=new Map,r=window.__timelines??{},o=Xp(document,r),i=Et({timelineRegistry:r,includeAuthoredTimingAttrs:!0}),s=q=>{if(!q)return null;let Q=lr(r[q]);return Q!=null&&Q>0?Q:null},a=q=>{try{let Q=r[q]?.duration?.();return typeof Q=="number"&&Number.isFinite(Q)?Q:null}catch(Q){return U("runtime.timeline.ownLength",Q),null}},l=()=>{let q=Array.from(document.querySelectorAll("video[data-start], audio[data-start]"));if(q.length===0)return null;let Q=0;for(let J of q){let me=i.resolveMediaStartForElement(J);if(!Number.isFinite(me))continue;let Se=Bo(J);Se==null||Se<=0||(Q=Math.max(Q,Math.max(0,me)+Se))}return Q>0?Q:null},c=(q,Q)=>{let J=[],me=null,Se=null,ge=null,ae=q.parentElement;for(;ae;){let ne=ae.getAttribute("data-composition-id");ne&&(J.push(ne),!ge&&ae!==Q&&(ge=ne),me==null&&(me=i.resolveStartForElement(ae,0)),Se==null&&(Se=xa(ae.getAttribute("data-duration"))??s(ne)??null)),ae=ae.parentElement}return{parentCompositionId:ge,compositionAncestors:J.reverse(),inheritedStart:me,inheritedDuration:Se}},d=wt(),f=Array.from(document.querySelectorAll("[data-composition-id]")),m=d?.getAttribute("data-composition-id")??null,g=d?i.resolveStartForElement(d,0):0,E=l(),b=E!=null?Math.max(0,E-Math.max(0,g)):null,S=s(m),v=va(d??document.body),A=Gh(...f.filter(q=>q!==d).map(q=>{let Q=i.resolveStartForElement(q,0),J=i.resolveDurationForElement(q)??s(q.getAttribute("data-composition-id"))??null;return!Number.isFinite(Q)||J==null||J<=0?null:Math.max(0,Q)+J})),x=A!=null?Math.max(0,A-Math.max(0,g)):null,C=typeof S=="number"&&Number.isFinite(S)&&S>0?S:null,O=typeof v=="number"&&Number.isFinite(v)&&v>0?v:null,P=typeof b=="number"&&Number.isFinite(b)&&b>0?b:null,M=typeof x=="number"&&Number.isFinite(x)&&x>0?x:null,N=Gh(P,M),R=C!=null&&N!=null&&C>=Pi,W=O??(R?N:Gh(C,P,M))??null,te=(W!=null?g+W:null)??(typeof E=="number"&&Number.isFinite(E)&&E>0?E:null),X=(q,Q)=>!Number.isFinite(Q)||Q<=0?0:te==null||!Number.isFinite(te)?Q:!Number.isFinite(q)||q>=te?0:Math.max(0,Math.min(Q,te-q)),B=[],$=[],ee=Array.from(document.querySelectorAll(fa)),k=0,D=(q,Q)=>{if(q===d||["SCRIPT","STYLE","LINK","META","TEMPLATE","NOSCRIPT"].includes(q.tagName))return null;let J=c(q,d),me=q.tagName.toLowerCase(),Se=me==="video"||me==="audio"?i.resolveMediaStartForElement(q):i.resolveStartForElement(q,J.inheritedStart??0),ge=q.getAttribute("data-composition-id"),ae=!!ge&&ge!==m,ne=va(q);if(ne==null&&ae&&(ne=s(ge)),ne==null&&Re(q)&&Number.isFinite(tt(q))&&(ne=On(q,tt(q))),ne==null&&(ne=ki(q,Se)),ne==null){let Ze=J.inheritedDuration;if(Ze!=null&&Ze>0){let dn=(J.inheritedStart??0)+Ze;ne=Math.max(0,dn-Se)}}if(ne==null||ne<=0||(ne=X(Se,ne),ne<=0))return null;let bt=i.resolveHostSlotsForElement(q);if(bt.length>0){let Ze=Uo({start:Se,end:Se+ne},bt),Fe=ae;if(Ze.end<=Ze.start&&!Fe)return null;Se=Ze.start,ne=Ze.end-Ze.start}let Qe=ge&&ge!==m?"composition":me==="video"?"video":me==="audio"?"audio":me==="img"?"image":"element";return{id:xh(q)??ge??null,label:cW(q,Qe,B.length),start:Se,duration:ne,track:Ni(q,Q),zIndex:Hh(q),stackingContextId:wc(q,t),kind:Qe,tagName:me,compositionId:q.getAttribute("data-composition-id"),compositionAncestors:J.compositionAncestors,parentCompositionId:J.parentCompositionId,nodePath:null,compositionSrc:wa(q.getAttribute("data-composition-src")),playbackStart:Bt(q),playbackRate:Lt(q),assetUrl:yA(q),timelineRole:q.getAttribute("data-timeline-role"),timelineLabel:q.getAttribute("data-timeline-label"),timelineGroup:q.getAttribute("data-timeline-group"),timelinePriority:xa(q.getAttribute("data-timeline-priority")),text:Mc(q),transitionLabel:o.get(q)??null,timelineDuration:ae?a(ge):null}},T=q=>{B.push(q),k=Math.max(k,q.start+q.duration)};for(let[q,Q]of ee.entries()){let J=D(Q,q);J&&T(J)}for(let q of e.parked??[]){let Q=e.parkedClips?.get(q.name);if(!Q){let J=ee.length;Q=Array.from(q.host().querySelectorAll(fa)).flatMap((me,Se)=>D(me,J+Se)??[]),e.parkedClips?.set(q.name,Q)}for(let J of Q)T(J)}let L=new Set(B.map(q=>q.id)),V=d?.getAttribute("data-composition-id")??null,K=V?r[V]??null:null;if(K&&d){let q=K;if(typeof q.getChildren=="function")try{let Q=q.getChildren(!0,!0,!1)??[],J=new Map;for(let ge of d.children){let ae=ge;if(!ae.id)continue;let ne=ae.tagName.toLowerCase();ne==="script"||ne==="style"||ne==="link"||J.set(ae,{id:ae.id,start:1/0,end:-1/0})}let me=ge=>{let ae=ge;for(;ae;){if(J.has(ae))return ae;if(ae===d)return null;ae=ae.parentElement}return null};for(let ge of Q){if(typeof ge.targets!="function"||typeof ge.startTime!="function"||typeof ge.duration!="function")continue;let ae=ge.startTime(),ne=ge.parent;for(;ne&&ne!==K&&typeof ne.startTime=="function";)ae+=ne.startTime(),ne=ne.parent;let bt=ae+ge.duration();if(!(!Number.isFinite(ae)||!Number.isFinite(bt)))for(let Qe of ge.targets()){if(!Ce(Qe))continue;let Ze=me(Qe);if(!Ze)continue;let Fe=J.get(Ze);Fe&&(Fe.start=Math.min(Fe.start,ae),Fe.end=Math.max(Fe.end,bt))}}let Se=B.length>0?Math.max(...B.map(ge=>ge.track))+1:0;for(let[ge,ae]of J){if(ae.start===1/0||ae.end===-1/0)continue;let ne=ge;if(L.has(ne.id))continue;let bt=Math.max(0,ae.end-ae.start);if(bt<=0)continue;let Qe=X(ae.start,bt);Qe<=0||(k=Math.max(k,ae.start+Qe),B.push({id:ne.id,label:ne.getAttribute("data-timeline-label")??ne.getAttribute("data-label")??ne.getAttribute("aria-label")??ne.id,start:ae.start,duration:Qe,track:Ni(ne,Se),zIndex:Hh(ne),stackingContextId:wc(ne,t),kind:"element",tagName:ne.tagName.toLowerCase(),compositionId:ne.getAttribute("data-composition-id"),compositionAncestors:V?[V]:[],parentCompositionId:V,nodePath:null,compositionSrc:null,playbackStart:Bt(ne),playbackRate:Lt(ne),assetUrl:null,timelineRole:ne.getAttribute("data-timeline-role"),timelineLabel:ne.getAttribute("data-timeline-label"),timelineGroup:ne.getAttribute("data-timeline-group"),timelinePriority:xa(ne.getAttribute("data-timeline-priority")),text:Mc(ne),transitionLabel:o.get(ne)??null,timelineDuration:null}),L.add(ne.id))}}catch(Q){U("runtime.timeline.site1",Q)}}if(d&&W!=null&&W>0){let q=B.length>0?Math.max(...B.map(Q=>Q.track))+1:0;for(let Q of d.children){let J=Q;if(!J.id||L.has(J.id))continue;let me=J.getAttribute("data-timeline-role");if(me!=="overlay"&&me!=="persistent-overlay")continue;let Se=J.tagName.toLowerCase();if(Se==="script"||Se==="style"||Se==="link"||Se==="meta"||window.getComputedStyle(J).display==="none")continue;let ae=X(0,W);ae<=0||(k=Math.max(k,ae),B.push({id:J.id,label:J.getAttribute("data-timeline-label")??J.getAttribute("data-label")??J.getAttribute("aria-label")??J.id,start:0,duration:ae,track:Ni(J,q),zIndex:Hh(J),stackingContextId:wc(J,t),kind:"element",tagName:Se,compositionId:J.getAttribute("data-composition-id"),compositionAncestors:V?[V]:[],parentCompositionId:V,nodePath:null,compositionSrc:null,playbackStart:Bt(J),playbackRate:Lt(J),assetUrl:null,timelineRole:me,timelineLabel:J.getAttribute("data-timeline-label"),timelineGroup:J.getAttribute("data-timeline-group"),timelinePriority:xa(J.getAttribute("data-timeline-priority")),text:Mc(J),transitionLabel:o.get(J)??null,timelineDuration:null}),L.add(J.id))}}for(let q of f){if(q===d)continue;let Q=q.getAttribute("data-composition-id");if(!Q||!Rh(Q))continue;let J=i.resolveStartForElement(q,0),me=va(q);if((me==null||me<=0)&&bA(q)!=null){let ne=bA(q);me=Math.max(0,ne-J)}let Se=s(Q),ge=me&&me>0?me:Se;if(ge==null||ge<=0)continue;let ae=X(J,ge);ae<=0||$.push({id:Q,label:q.getAttribute("data-label")??EA(q)??Q,start:J,duration:ae,thumbnailUrl:wa(q.getAttribute("data-thumbnail-url")),avatarName:null})}let ce=Math.max(k||0,W??0),Le=ce>0?ce:1,Ge=Math.max(1,Math.ceil(Le*Math.max(1,e.canonicalFps)));return{..._c(e.canonicalFps),source:"hf-preview",type:"timeline",compositionContractVersion:1,durationSeconds:Le,durationInFrames:Ge,clips:B,scenes:$,compositionWidth:Ur(d?.getAttribute("data-width"))??1920,compositionHeight:Ur(d?.getAttribute("data-height"))??1080}}var Vr=new Map,Wh=(e,t="")=>`${t}[${yt}="${CSS.escape(e)}"]`,xA=e=>va(e)??0,Uh=e=>Array.from(e.querySelectorAll("video, audio, [data-composition-id]")).every(t=>xA(t)>0),dW=e=>{let t=e.parentElement;return!e.hasAttribute(Fr)&&!e.hasAttribute("data-hf-original-composition-id")&&($r(e)||Uh(e))&&t?.hasAttribute("data-composition-id")===!0&&t.closest(`[${yt}]`)===null};function Vh(e){let t=Number(e.getAttribute("data-start")?.trim()||Number.NaN),n=xA(e);return Number.isFinite(t)&&n>0?{start:t,end:t+n}:null}function vA(){return document.querySelector(`meta[name="${In}"]`)?Array.from(document.querySelectorAll(`[${yt}]:not(style, script)`)).flatMap(e=>{let t=dW(e)?Vh(e):null;return t?[{name:e.getAttribute(yt),host:e,...t}]:[]}).sort((e,t)=>e.start-t.start):[]}var Lc=()=>vA().filter(({name:e})=>Vr.has(e)).map(({name:e,start:t,end:n})=>({name:e,start:t,end:n})),fW=10;function Pc(e,t,n){let r=e.find(i=>i.start>t),o=i=>i.start<=t?t<=i.end:n?i.start<=t+fW:i===r;return new Set(e.filter(o).map(i=>i.name))}var Fi=e=>document.querySelector(`${Wh(e)}:not(style, script)`),$r=e=>e.hasAttribute(Nr);function $h(e){let t=Fi(e);if(!t||$r(t))return t;for(let r of document.querySelectorAll(Wh(e,"script")))r.remove();let n=t.cloneNode(!1);return n.setAttribute(Nr,""),t.replaceWith(n),n}function wA(e){let t=Fi(e),n=Vr.get(e);if(!t||!$r(t)||!n)return null;let r=document.createElement("template");r.innerHTML=n.html;let o=document.importNode(r.content.firstElementChild,!0);for(let{name:i,value:s}of Array.from(t.attributes))i!==Nr&&o.setAttribute(i,s);return t.replaceWith(o),{host:o,placeholder:t,scripts:n.scripts.map(i=>i.cloneNode(!0))}}function AA(e=0){Vr.clear(),Nc.clear();let t=vA(),n=Pc(t,e,!1);for(let{name:r,host:o}of t){let i=Array.from(document.querySelectorAll(Wh(r,"script")));Vr.set(r,{html:o.outerHTML,scripts:i.map(s=>s.cloneNode(!0))}),n.has(r)||$h(r)}}var SA={"data-duration":Ir,"data-end":Dr};function mW(e,t,n){let r=new Set([...t.getAttributeNames(),...n.getAttributeNames()].filter(o=>t.getAttribute(o)!==n.getAttribute(o)));for(let o of r){let i=n.getAttribute(o);i===null?e.removeAttribute(o):e.setAttribute(o,i),o in SA&&e.removeAttribute(SA[o])}}function jh(e,t,n){let r=Vr.get(e);if(!r)return;Nc.delete(e);let o=Fi(e);if(o&&$r(o)){let i=document.createElement("template");i.innerHTML=r.html,mW(o,i.content.firstElementChild,t)}Vr.set(e,{html:t.outerHTML,scripts:n.map(i=>i.cloneNode(!0))})}var Nc=new Map,TA=e=>{let t=$r(e)?e.getAttribute(yt):null;return t!==null&&Vr.has(t)&&e.parentElement?t:null};function qh(e){let t=TA(e);if(t===null)return null;let n=e.parentElement.cloneNode(!1),r=document.createElement("template");return r.innerHTML=Vr.get(t).html,n.append(r.content),n.firstElementChild}var _A=()=>Array.from(document.querySelectorAll(`[${Nr}]`)).flatMap(e=>{let t=TA(e);return t===null?[]:[{name:t,host:()=>qh(e)}]});var pW=e=>(e.timeScale?.()??1)===1&&(e.repeat?.()??0)===0,RA=(e,t)=>t+(e.startTime?.()??0),hW=(e,t)=>t+(e.totalDuration?.()??1/0),gW=e=>e.targets?.()??[];function bW(e,t){for(let n=Ce(e)?e:null;n;n=n.parentElement)n.hasAttribute(rt)&&t.add(n)}function MA(e,t,n){let r=new Set,o=(c,d)=>d>t&&c<=n,i=c=>c.getChildren?.(!1,!1,!0)??[],s=(c,d)=>c.getChildren?.(!1,!0,!1,t-d)??[],a=(c,d)=>{let f=RA(c,d);if(f>t&&f<=n)for(let m of gW(c))bW(m,r)},l=(c,d)=>{let f=i(c).every(m=>{let g=RA(m,d);return pW(m)&&(!o(g,hW(m,g))||l(m,g))});if(f)for(let m of s(c,d))a(m,d);return f};return l(e,0)?r:null}function zh(e,t,n){for(let r of t){let o=e.getAttribute(r);if(o===null||o.trim()==="")continue;let i=Number(o);if(Number.isFinite(i))return i}return n}function CA(e){return{start:zh(e,["data-start"],0),duration:zh(e,["data-duration"],0),mediaStart:Mi(t=>e.getAttribute(t)),playbackRate:zh(e,["data-playback-rate"],1)}}var kA=\':not([muted]):is(:not([data-has-audio]),[data-has-audio="true"])\',Voe=`audio[data-start], video[data-start]${kA}`;function Ta(e){if(e.tagName.toLowerCase()!=="video"||e.hasAttribute("muted"))return!1;let t=e.getAttribute("data-has-audio");return t===null||t==="true"}function LA(e){return(e.volume??1)>1||!!(e.fxChain||e.automation||e.audioGroup||e.masterChain)}function yW(e){let t=e.getAttribute("src")||e.querySelector("source")?.getAttribute("src");if(!t)return null;try{return new URL(t,e.ownerDocument.baseURI).href}catch{return null}}function PA(e){if(e.preload==="metadata"||e.preload==="none")return null;let t=e.tagName.toLowerCase();if(t!=="audio"&&!Ta(e))return null;let n=yW(e);if(!n)return null;let r=xw(e);return{kind:t==="audio"?"audio":"video",src:n,start:r.start??0,duration:r.duration??Number.POSITIVE_INFINITY,mediaStart:CA(e).mediaStart}}var _a="data-hf-render-id",NA="data-hf-group-render-id";function Kh(e){return e.getAttribute(_a)||e.id||null}var EW="__render_frame_",SW="__";function xW(e){return`${EW}${e}${SW}`}function vW(e){let t=Kh(e);return t?xW(t):null}function xn(e){let t=vW(e),n=t?document.getElementById(t):null;if(!n)return null;let r=e.nextElementSibling;for(;r&&r.id!==t;)r=r.nextElementSibling;return r??(r=n),xt(r)?r:null}var Fc=new WeakMap;function Xh(e,t){let n=Fc.get(e)??new Set;n.add(t),Fc.set(e,n)}function Yh(e,t){return Fc.get(e)?.delete(t)===!0}function FA(e,t){return Fc.get(e)?.has(t)===!0}function Wt(e,t){e.hasAttribute?.("preload")===!1&&Xh(e,"preload"),e.preload=t}var IA=.1,Ic=new WeakMap,wW=e=>[e.getAttribute("src"),...[...e.querySelectorAll("source")].map(t=>t.getAttribute("src"))].join(" ");function OA(e,t){let n=wW(e),r=Ic.get(e),o=e.error!==null||e.networkState===3;r?.list===n&&(r.preload==="auto"||t==="metadata")&&!o||(Ic.set(e,{list:n,preload:t}),on(e))}function Ra(e){let t=window.__HF_RENDER_FRAME_VIDEO_IDS;return e.tagName==="VIDEO"&&t?.includes(Kh(e)??"")===!0}function Dc(e){if(Ra(e))return;e.preload!=="auto"&&Wt(e,"auto");let t=e.tagName==="VIDEO"&&e.networkState===2;e.readyState<3&&!t&&OA(e,"auto")}function HA(e){if(!Tv())return Dc(e);Ra(e)||(e.preload!=="metadata"&&Wt(e,"metadata"),e.readyState===0&&e.networkState!==2&&OA(e,"metadata"))}var Jh=new WeakMap;function Qh(e){Jh.get(e)?.()}function GA(e,t){if(Qh(e),Ra(e))return;let n=()=>{if(!e.isConnected||!e.paused||e.seeking||!t())return;let i=Bt(e);if(!(Math.abs(e.currentTime-i)<=.02))try{e.currentTime=ut(i)}catch(s){U("runtime.preload.playbackStart",s)}};if(e.readyState>0){n();return}let r=()=>{e.removeEventListener("loadedmetadata",o),e.removeEventListener("error",r),e.removeEventListener("abort",r),Jh.delete(e)},o=()=>{r(),n()};Jh.set(e,r),e.addEventListener("loadedmetadata",o),e.addEventListener("error",r),e.addEventListener("abort",r)}function Ii(e){Qh(e),Ic.delete(e);for(let t of e.querySelectorAll("source"))t.remove();e.removeAttribute("src"),on(e)}function AW(e){let{buffered:t,duration:n}=e;return Number.isFinite(n)&&n>0&&t.length===1&&t.start(0)<=IA&&t.end(0)>=n-IA}function Oc(e,t=!1){if(e.querySelector("source")||!t&&AW(e))return;if(mw(e))return VA(e);let n=e.getAttribute("src");if(n===null||Zu(document)){Ii(e),n!==null&&e.setAttribute("src",n);return}Qh(e),Ic.delete(e),e.removeAttribute("src"),e.setAttribute("src",n)}function Ma(e){return je(e.getAttribute("data-duration"))!=null}var BA=32*1024*1024,DA=new Map,WA=new Map;function UA(e){let t=Xe(e);if(!t)return!1;try{return(WA.get(new URL(t,document.baseURI).href)??0)>=BA}catch{return!1}}function TW(e){let t;try{t=new URL(e,document.baseURI).href}catch{return Promise.resolve(null)}let n=DA.get(t);if(n)return n;let r=(async()=>{let o=new AbortController;try{let i=await fetch(t,{headers:{Range:"bytes=0-0"},signal:o.signal}),s=/\\/(\\d+)$/.exec(i.headers.get("content-range")??"")?.[1]??(i.status===200?i.headers.get("content-length"):null);return s===null?null:(WA.set(t,Number(s)),Number(s))}catch{return null}finally{o.abort()}})();return DA.set(t,r),r}function _W(e){let t=e.getAttribute("src"),n=Bt(e);if(!_i(document)||!t||t.includes("#")||e.loop||e.querySelector("source")||!(n>0))return;let r=`${t}#t=${n}`;Gr(e,t,r),e.setAttribute("src",r)}function VA(e){let t=Xe(e);t!==null&&(Gr(e,t,null,!0),Ii(e))}function Hc(e){if(!pw(e)||yn.has(e))return;let t=fc(e),n=Bt(e),r=n>0?`${t}#t=${n}`:t;Gr(e,t,r),e.setAttribute("src",r)}var RW=(e,t)=>e.preload==="none"&&e.networkState!==2&&!t.includes("#")&&!e.loop&&!e.querySelector("source");function MW(e,t,n,r){let o=e.getAttribute("src");if(!nt()||!_i(document)||!o)return r?.();TW(o).then(i=>{if(i===null||i<BA)return r?.();if(!(e.getAttribute("src")!==o||!e.paused||e.seeking)){if(t&&RW(e,o))return VA(e);_W(e),n()}})}function $A(){let e=window;if(e.__hfMediaDeferral?.disconnect(),e.__hfMediaDeferral=void 0,!sc())return;let t=(n,r,o=!1)=>{if(je(n.getAttribute("data-start"))==null||!Ma(n)&&!hn(document))return;let s=n,a=s.preload,l=r(n)>0;l&&Wt(s,"none");let c=()=>Wt(s,a);MW(s,l,c,l&&o?c:void 0)};if(e.__hfMediaDeferral=new MutationObserver(n=>{let r=Et({}).resolveMediaStartForElement;for(let o of n)for(let i of o.addedNodes){if(i.nodeType!==1)continue;let s=i;s.matches("video, audio")&&t(s,r);for(let a of s.querySelectorAll("video, audio"))t(a,r)}}),e.__hfMediaDeferral.observe(document.documentElement,{childList:!0,subtree:!0}),nt()){let n=Et({}).resolveMediaStartForElement;for(let r of document.querySelectorAll("video, audio"))t(r,n,!0)}}var zA=30;function KA(e){zA=Number.isFinite(e)&&e>0?e:30}var CW=new Set(["ready","state","stage-size"]),kW=new Set(["play","pause","stop-media","seek","tick","set-muted","set-volume","set-media-output-muted","set-playback-rate","set-idle-heartbeat","set-display-scale"]),jA=!1,XA=()=>jA||(jA=typeof document<"u"&&Yp(document)),LW=crypto.randomUUID?.()??String(performance.timeOrigin);function _e(e){if(!(XA()&&!CW.has(e.type)))try{let t=_c(zA);window.parent.postMessage({...e,...t,documentId:LW},"*")}catch(t){U("bridge.postMessage",t)}}var PW=800,NW=5e3,FW=100,IW=1e3;function jr(e){return typeof e=="number"&&Number.isFinite(e)}function Di(e,t){return e==null?t:jr(e)?e:null}function Gc(e){return typeof e=="string"&&e.length<=IW}function Oi(e){return e==null||Gc(e)}function DW(e){if(e===null||Gc(e))return!0;if(typeof e!="object"||Array.isArray(e))return!1;let t=e;return Oi(t.id)&&Oi(t.hfId)&&Oi(t.selector)&&(t.selectorIndex==null||jr(t.selectorIndex))}function OW(e){if(e===null)return!0;if(typeof e!="object"||Array.isArray(e))return!1;let t=e;return Gc(t.id)&&Oi(t.hfId)&&Oi(t.domId)&&Oi(t.sourceFile)}function HW(e,t){let n=e.target??null;if(OW(n)){if(e.time===null)return t.onScrubAudio?.(n,null,0);!jr(e.time)||!jr(e.volume)||t.onScrubAudio?.(n,Math.max(0,e.time),Math.max(0,Math.min(1,e.volume)))}}function qA(e,t,n){let r=e??null;DW(r)&&n(r,t??null)}var GW=new Map(Object.entries({play:(e,t)=>t.onPlay(),pause:(e,t)=>t.onPause(),"stop-media":(e,t)=>t.onStopMedia(),seek:(e,t)=>{let n=BW(e,t);n!==null&&t.onSeek(n,e.seekMode==="drag"?"drag":"commit")},tick:(e,t)=>t.onTick(),"set-muted":(e,t)=>t.onSetMuted(e.muted===!0),"set-volume":(e,t)=>{let n=Di(e.volume,1);n!==null&&t.onSetVolume(Math.max(0,Math.min(1,n)))},"set-media-output-muted":(e,t)=>t.onSetMediaOutputMuted(e.muted===!0),"set-native-media-sync-disabled":(e,t)=>t.onSetNativeMediaSyncDisabled(e.disabled===!0),"set-web-audio-media-disabled":(e,t)=>t.onSetWebAudioMediaDisabled(e.disabled===!0),"set-playback-rate":(e,t)=>{let n=Di(e.playbackRate,1);n!==null&&t.onSetPlaybackRate(n)},"set-idle-heartbeat":(e,t)=>t.onSetIdleHeartbeat(e.slow===!0),"set-display-scale":(e,t)=>{jr(e.scale)&&e.scale>0&&t.onSetDisplayScale?.(e.scale)},"set-preview-quality":(e,t)=>{jr(e.level)&&t.onSetPreviewQuality?.(e.level)},"set-copies-ahead":(e,t)=>t.onSetCopiesAhead?.(e.on===!0),"retry-preview-copies":(e,t)=>t.onRetryPreviewCopies?.(),"request-preview-facts":(e,t)=>t.onRequestPreviewFacts?.(),"announce-timeline":(e,t)=>t.onAnnounceTimeline?.(),"set-root-duration":(e,t)=>{let n=Di(e.durationSeconds,0);n!==null&&t.onSetRootDuration(n)},"set-play-range":(e,t)=>{let n=Di(e.startSeconds,0),r=e.endSeconds??null;n===null||r!==null&&!jr(r)||t.onSetPlayRange(n,r)},"set-color-grading":(e,t)=>qA(e.target,e.grading,t.onSetColorGrading),"set-color-grading-compare":(e,t)=>qA(e.target,e.compare,t.onSetColorGradingCompare),"enable-pick-mode":(e,t)=>t.onEnablePickMode(),"disable-pick-mode":(e,t)=>t.onDisablePickMode(),"flash-elements":e=>VW(e),"scrub-audio":HW,"set-runtime-data":(e,t)=>{typeof e.channel=="string"&&t.onSetRuntimeData?.(e.channel,e.payload,e.requestId)},"clear-runtime-data":(e,t)=>{typeof e.channel=="string"&&t.onClearRuntimeData?.(e.channel,e.requestId)}}));function BW(e,t){if(e.timeSeconds!=null)return jr(e.timeSeconds)?Math.max(0,e.timeSeconds):null;let n=Di(e.frame,0);if(n===null)return null;let o=Ch(e.fps)??t.getCanonicalFps();return Math.max(0,n)/o}function WW(e){let t=iA(e);return t.status!=="unsupported"?!1:(_e({source:"hf-preview",type:"diagnostic",code:`runtime.protocol.${t.code}`,details:{receivedVersion:typeof t.receivedVersion=="string"||typeof t.receivedVersion=="number"?t.receivedVersion:null}}),!0)}function UW(e){return!Array.isArray(e)||e.length>FW?null:e.every(Gc)?e:null}function VW(e){let t=e,n=UW(t.selectors),r=Di(t.duration,PW);!n||r===null||r<=0||r>NW||qW(n,r)}function $W(e){return typeof e=="string"&&(!XA()||kW.has(e))}function YA(e){let t=n=>{if(n.source!==window.parent&&n.source!==window)return;let r=n.data;if(!r||r.source!=="hf-parent"||r.type!=="control"||WW(r))return;let o=r.action;if(!$W(o))return;let i=GW.get(o);i&&i(r,e)};return window.addEventListener("message",t),_e({source:"hf-preview",type:"ready"}),t}var jW=`\n  .__hf-flash {\n    outline: 2px solid rgba(59, 130, 246, 0.6) !important;\n    outline-offset: 2px !important;\n    animation: __hf-flash-pulse var(--hf-flash-duration, 800ms) ease-out forwards !important;\n  }\n  @keyframes __hf-flash-pulse {\n    0% { outline-color: rgba(59, 130, 246, 0.8); }\n    100% { outline-color: transparent; }\n  }\n`;function qW(e,t){if(!document.getElementById("__hf-flash-styles")){let n=document.createElement("style");n.id="__hf-flash-styles",n.textContent=jW,document.head.appendChild(n)}for(let n of e)try{document.querySelectorAll(n).forEach(o=>{mt(o)&&o.style.setProperty("--hf-flash-duration",`${t}ms`),o.classList.add("__hf-flash"),he(()=>o.classList.remove("__hf-flash"),t)})}catch(r){U("bridge.flashElements.querySelector",r)}}var Ca={windowSeconds:3,choppyShare:.25,warmupSeconds:1,reportEveryMs:1e3},zW=.5,ln=[],Bc=null,Zh=0,JA="",eg=!1,tg=0,ZA="monotonic",eT=new WeakMap;function tT(e){let t=n=>{n.target&&eT.set(n.target,performance.now())};return e.addEventListener("loadstart",t,!0),()=>e.removeEventListener("loadstart",t,!0)}var KW=e=>performance.getEntriesByName(e).at(-1)?.startTime;function nT(e,t){let n=eT.get(e)??(e.currentSrc?KW(e.currentSrc):void 0);return{kind:e.tagName==="VIDEO"?"video":"audio",readyState:e.readyState,networkState:e.networkState,fetchMs:n===void 0?null:Math.round(t-n)}}function rT(e){_e({source:"hf-preview",type:"preview-health",health:e})}function ka(){ln=[],Bc=null,eg&&rT(null),eg=!1,tg=0}var QA=null;function oT(e){e!==QA&&(QA=e,ka())}function Wc(){ka()}function XW(e,t,n){let r=Ca.windowSeconds*1e3;for(;ln[0]&&ln[0].atMs<e-r;)ln.shift();let o=ln[0];if(!o)return;let i=e-(o.atMs-o.gapMs);if(i<r||e-tg<Ca.reportEveryMs)return;let s=ln.filter(b=>b.drawn).length,a=i/1e3*t*n,l=a>0?1-Math.min(s,a)/a:0,c=ln.reduce((b,S)=>b+(S.waiting?S.gapMs:0),0),d=ln.reduce((b,S)=>b+(S.frozen?S.gapMs:0),0),f=Math.max(l,c/i),m=null;for(let b of ln)m=b.heldBy??m;let g=ln.map(b=>b.gapMs).sort((b,S)=>b-S),E=b=>Math.round(g[Math.ceil(b*g.length)-1]??0);eg=!0,tg=e,rT({droppedShare:Math.round(f*1e3)/1e3,seconds:Math.round(i/100)/10,choppy:f>=Ca.choppyShare,fps:Math.round(s/(i/1e3)*10)/10,worstFrameMs:Math.round(Math.max(...ln.map(b=>b.gapMs))),skippedShare:Math.round(l*1e3)/1e3,waitingShare:Math.round(c/i*1e3)/1e3,frozenShare:Math.round(d/i*1e3)/1e3,gapP50Ms:E(.5),gapP95Ms:E(.95),clockSource:ZA,heldBy:m,mode:"play"})}function iT(e){let{nowMs:t,filmTime:n,fps:r,rate:o}=e,i=`${r}|${o}|${e.layoutKey}`;if(!e.playing||e.hidden){ka();return}i!==JA&&(JA=i,ka());let s=Math.floor(n*r+1e-6),a=Bc;if(Bc={ms:t,film:n,frame:s},!a){Zh=t+Ca.warmupSeconds*1e3;return}let l=t-a.ms,c=a.film+l/1e3*o;if(n<a.film||n>c+zW){ka(),Bc={ms:t,film:n,frame:s},Zh=t+Ca.warmupSeconds*1e3;return}t<Zh||(ZA=e.clock,ln.push({atMs:t,gapMs:l,drawn:s!==a.frame,waiting:e.waiting,frozen:e.frozen===!0,heldBy:e.heldBy??null}),XW(t,r,o))}function YW(e,t,n){let r=e.filter(i=>Number.isFinite(i.time)&&Number.isFinite(i.volume)).map(i=>({time:Math.max(0,i.time-t),volume:ct(i.volume)})).sort((i,s)=>i.time-s.time),o=[];for(let i of r){let s=o.at(-1);s&&Math.abs(s.time-i.time)<1e-9?s.volume=i.volume:o.push(i)}return o.length===0||o[0].time>0&&o.unshift({time:0,volume:ct(n)}),o}function sT(e,t){if(e.length===0)return 1;let n=0;for(;n<e.length-2&&t>=e[n+1].time;)n+=1;let r=e[n],o=e[n+1]??r,i=o.time-r.time,s=i<=0?0:Math.min(1,Math.max(0,(t-r.time)/i));return r.volume+(o.volume-r.volume)*s}function JW(e,t,n,r){let o=e.at(-1);!o||Math.abs(o.volume-n.volume)>1e-4?(o&&t&&t.time>o.time&&e.push(t),e.push(n)):r&&n.time>o.time&&e.push(n)}function QW(e){let t=Number.parseFloat(e??"");return Number.isFinite(t)?t:void 0}function ZW(e,t){let n=Et({timelineRegistry:window.__timelines,includeAuthoredTimingAttrs:!0}).resolveMediaStartForElement(e),r=je(e.dataset.end)??void 0,o=je(e.dataset.duration)??void 0,i=t;o!==void 0&&o>0?i=n+o:r!==void 0&&r>n&&(i=r);let s=QW(e.dataset.volume)??1;return{start:n,end:i,staticVolume:ct(s)}}function eU(e,t,n,r,{start:o,end:i,staticVolume:s}){let a=1/Math.min(60,Math.max(1,r)),l=Math.max(0,o),c=Math.min(n,i),d=Lw(e,()=>{e.volume=s;let m=[],g;for(let E=l;E<=c+1e-6;E=Math.min(c,E+a)){t(E);let b=Number(e.volume);if(Number.isFinite(b)){let S={time:Number(E.toFixed(6)),volume:Number(ct(b).toFixed(6))};JW(m,g,S,E===c),g=S}if(E===c)break}return m});return d.some(m=>Math.abs(m.volume-s)>1e-4)?d:null}function Uc(e,t,n=0){return n>3||e===null||typeof e!="object"?!1:Array.isArray(e)?e.some(r=>Uc(r,t,n+1)):Object.getPrototypeOf(e)!==Object.prototype?!1:Object.entries(e).some(([r,o])=>t(r)||Uc(o,t,n+1))}var tU=e=>typeof e?.nodeType=="number";function nU(e,t){for(let n=Object(e);n;n=Object.getPrototypeOf(n)){let r=Object.getOwnPropertyDescriptor(n,t);if(r)return typeof r.set=="function"}return!1}function ng(e){let t={elements:new Set,anySetter:!1,unknown:!0};if(typeof e.getChildren!="function")return t;try{let n={elements:new Set,anySetter:!1,unknown:!1};for(let r of e.getChildren(!0,!0,!1)){let o=r.targets?.()??[];for(let i of o)tU(i)?Uc(r.vars,s=>s==="volume")&&n.elements.add(i):!n.anySetter&&Uc(r.vars,s=>nU(i,s))&&(n.anySetter=!0)}return n}catch{return t}}var rU=(e,t)=>e.unknown||e.anySetter||e.elements.has(t);function aT(e,t,n,r,o={}){if(o.allowLiveTimelineSeek===!1||!t||!Re(e)||n<=0||!rU(o.movers?.()??ng(t),e))return;let i=c=>{try{typeof t.totalTime=="function"?t.totalTime(c,!0):typeof t.seek=="function"&&t.seek(c,!0)}catch{}},s=typeof t.totalTime=="function"?Number(t.totalTime()):typeof t.seek=="function"?Number(t.seek()):0,a=ZW(e,n),l=eU(e,i,n,60,a);if(Number.isFinite(s)&&i(s),l){let c=YW(l,a.start,a.staticVolume);c.length>0&&r.set(e,c)}}var cT="data-fade-in",dT="data-fade-out",xie=cT.slice(5),vie=dT.slice(5),fT=Object.freeze({fadeIn:0,fadeOut:0});function rg(e){return Number.isFinite(e)&&e>0?e:0}function lT(e){return e==null||e===""?0:rg(Number.parseFloat(e))}function Vc(e){return{fadeIn:lT(e.getAttribute(cT)),fadeOut:lT(e.getAttribute(dT))}}function og(e,t){let n=rg(e.fadeIn),r=rg(e.fadeOut);if(!Number.isFinite(t)||t<=0)return{fadeIn:n,fadeOut:r};let o=n+r;if(o<=t)return{fadeIn:n,fadeOut:r};let i=t/o;return{fadeIn:n*i,fadeOut:r*i}}function $c(e,t,n){if(!Number.isFinite(e))return 1;let{fadeIn:r,fadeOut:o}=og(n,t),i=1;return r>0&&(i*=uT(e/r)),o>0&&Number.isFinite(t)&&(i*=uT((t-e)/o)),i}function uT(e){return!Number.isFinite(e)||e<0?0:e>1?1:e}var Jt="hf-audio-group",qr="data-audio-group";function La(e){let t=e?.getAttribute("data-volume"),n=t?parseFloat(t):1;return Number.isFinite(n)?n:1}function ig(e,t){let n=Array.from(e?.querySelectorAll?.(`${Jt}[${_a}]`)??[]).find(o=>o.getAttribute(_a)===t);if(n)return n;let r=e?.getElementById(t)??null;return r&&r.tagName?.toLowerCase()===Jt?r:null}function jc(e,t){let n=t?.getAttribute?.(NA)??t?.getAttribute?.(qr);return n?ig(e,n)?.hasAttribute("data-hidden")??!1:!1}function sg(e){let t=e.querySelector("[data-composition-id]");return t&&!t.parentElement?.closest("[data-composition-id]")?t:null}function mT(e){return sg(e)?.getAttribute(Dn)||void 0}function qc(e){return typeof e.tagName!="string"||typeof e.getAttribute!="function"||!oU(e)?null:e.getAttribute(qr)||null}function oU(e){return e.tagName.toLowerCase()==="audio"?!0:typeof e.hasAttribute=="function"&&Ta(e)}function pT(e){let t="__hf-audio-group-inert";if(!e?.head||e.getElementById(t))return;let n=e.createElement("style");n.id=t,n.textContent=`${Jt}{display:contents!important}${Jt}[data-hidden]{display:none!important}`,e.head.appendChild(n)}var pt=class extends Error{constructor(n,r=null){super(r==null?n:`${n} at line ${r}`);se(this,"lineNumber");this.name="CubeLutParseError",this.lineNumber=r}},iU=[0,0,0],sU=[1,1,1],zc=65;function aU(e){let t=!1;for(let n=0;n<e.length;n++){let r=e[n];if(r===\'"\'&&(t=!t),r==="#"&&!t)return e.slice(0,n)}return e}function zr(e,t){let n=Number(e);if(!Number.isFinite(n))throw new pt(`Invalid number "${e}"`,t);return n}function hT(e,t,n){if(e.length!==3)throw new pt(`${t} expects three numbers`,n);return[zr(e[0],n),zr(e[1],n),zr(e[2],n)]}function gT(e,t,n){if(!e)throw new pt(`${t} expects a size`,n);let r=Number(e);if(!Number.isInteger(r)||r<2)throw new pt(`${t} must be an integer greater than 1`,n);return r}function lU(e,t){if(t[0]<=e[0]||t[1]<=e[1]||t[2]<=e[2])throw new pt("DOMAIN_MAX values must be greater than DOMAIN_MIN values")}function uU(e){let t=/^TITLE\\s+"([^"]*)"\\s*$/i.exec(e);if(t)return t[1]??null;let n=/^TITLE\\s+(.+)\\s*$/i.exec(e);return n&&(n[1]??"").trim()||null}function cU(e){return/^[+-]?(?:\\d|\\.\\d)/.test(e)}function bT(e,t={}){let n=t.maxSize??zc,r=null,o=iU,i=sU,s=null,a=null,l=[],c=e.replace(/^\\uFEFF/,"").split(/\\r?\\n/);for(let f=0;f<c.length;f++){let m=f+1,g=aU(c[f]??"").trim();if(!g)continue;let E=g.split(/\\s+/),b=(E[0]??"").toUpperCase(),S=E.slice(1);if(b==="TITLE"){r=uU(g);continue}if(b==="DOMAIN_MIN"){o=hT(S,b,m);continue}if(b==="DOMAIN_MAX"){i=hT(S,b,m);continue}if(b==="LUT_3D_INPUT_RANGE"){if(S.length!==2)throw new pt(`${b} expects two numbers`,m);let v=zr(S[0],m),A=zr(S[1],m);if(A<=v)throw new pt("LUT_3D_INPUT_RANGE max must exceed min",m);o=[v,v,v],i=[A,A,A];continue}if(b==="LUT_1D_SIZE"){s=gT(S[0],b,m);continue}if(b==="LUT_3D_SIZE"){if(a=gT(S[0],b,m),a>n)throw new pt(`LUT_3D_SIZE ${a} exceeds max ${n}`,m);continue}if(!cU(b)){if(b.startsWith("LUT_"))throw new pt(`Unsupported cube keyword ${b}`,m);continue}if(!a)throw s?new pt("1D cube LUTs are not supported yet",m):new pt("LUT data appears before LUT_3D_SIZE",m);if(E.length!==3)throw new pt("LUT data rows must contain three numbers",m);l.push(zr(E[0],m),zr(E[1],m),zr(E[2],m))}if(s&&a)throw new pt("Mixed 1D and 3D cube LUTs are not supported yet");if(!a)throw s?new pt("1D cube LUTs are not supported yet"):new pt("Missing LUT_3D_SIZE");lU(o,i);let d=a*a*a;if(l.length!==d*3)throw new pt(`Expected ${d} LUT rows for size ${a}, found ${l.length/3}`);return{title:r,size:a,domainMin:o,domainMax:i,data:new Float32Array(l)}}function dU(e){return Number.isFinite(e)?Math.min(1,Math.max(0,e)):0}function Pa(e){return Math.round(dU(e)*255)}function ag(e){let t=e.size,n=t*t,r=t,o=new Uint8Array(n*r*4);for(let i=0;i<t;i++)for(let s=0;s<t;s++)for(let a=0;a<t;a++){let l=((i*t+s)*t+a)*3,c=(s*n+i*t+a)*4;o[c]=Pa(e.data[l]??0),o[c+1]=Pa(e.data[l+1]??0),o[c+2]=Pa(e.data[l+2]??0),o[c+3]=255}return{width:n,height:r,data:o}}function lg(e,t){if(!(t>=4)||e.size*e.size<=t)return e;let n=Math.max(2,Math.floor(Math.sqrt(t))),r=new Float32Array(n*n*n*3),o=e.size-1,i=(a,l,c,d)=>e.data[((c*e.size+l)*e.size+a)*3+d]??0,s=(a,l,c)=>a+(l-a)*c;for(let a=0;a<n;a++)for(let l=0;l<n;l++)for(let c=0;c<n;c++){let d=c/(n-1)*o,f=l/(n-1)*o,m=a/(n-1)*o,g=Math.floor(d),E=Math.floor(f),b=Math.floor(m),S=Math.min(o,g+1),v=Math.min(o,E+1),A=Math.min(o,b+1);for(let x=0;x<3;x++){let C=O=>s(s(i(g,E,O,x),i(S,E,O,x),d-g),s(i(g,v,O,x),i(S,v,O,x),d-g),f-E);r[((a*n+l)*n+c)*3+x]=s(C(b),C(A),m-b)}}return{...e,size:n,data:r}}var yT="rec709";var ET=["video","img","canvas"],ST="hf-color-group",xT="data-color-group",We={hueDegrees:{min:0,max:360,inclusiveMax:!1},unit:{min:0,max:1},signedUnit:{min:-1,max:1},secondaryHueRange:{min:0,max:180},secondaryHueSoftness:{min:0,max:180},secondaryHueCombinedMax:180,secondarySoftRangeSoftness:{min:0,max:.5},secondaryHueShift:{min:-180,max:180},effects:{asciiStyle:{min:0,max:7},bloom:{min:0,max:3},bloomRadius:{min:1,max:100},monoScreenShape:{min:0,max:4}}};var vT=["exposure","contrast","highlights","shadows","whites","blacks","temperature","tint","vibrance","saturation"];var wT=["shadows","midtones","highlights"],AT=["master","red","green","blue"],TT=["hueVsHue","hueVsSaturation","hueVsLuma"];var _T=["vignette","vignetteMidpoint","vignetteRoundness","vignetteFeather","grain","grainSize","grainRoughness"],RT=["blur","pixelate","chromaBleed","tapeDamage","tapeTracking","tapeNoise","tapeSpeed","filmArtifacts","halftone","halftoneSize","twoInkPrint","twoInkPrintSize","ascii","asciiSize","asciiInvert","asciiStyle","asciiColor","asciiRotation","dither","ditherSize","bloom","bloomRadius","monoScreen","monoScreenSize","monoScreenAngle","monoScreenSpread","monoScreenShape","monoScreenInvert","scanlines","scanlineCount","scanlineSoftness","chromaticAberration","chromaticAngle","crtCurvature","digitalGlitch","digitalGlitchColorSplit","digitalGlitchLineTear","digitalGlitchPixelate","digitalGlitchBlockAmount","digitalGlitchBlockDisplacement","digitalGlitchBlockOpacity","digitalGlitchSpeed","engraving","engravingSpacing","engravingMinThickness","engravingMaxThickness","engravingAngle","engravingContrast","engravingSharpness","engravingWave","engravingWaveFrequency","crosshatch","crosshatchSpacing","crosshatchThickness","crosshatchAngle","crosshatchContrast","crosshatchEdges","crosshatchLineWeight","crosshatchWave","crosshatchWaveFrequency","kuwahara","kuwaharaRadius","kuwaharaSharpness","kuwaharaSaturation"];var Lie=We.unit,Pie=We.signedUnit,Nie=We.effects;var Un=1024,Na=16;function MT(e,t,n,r){let o=((2*e+t)*n-e*r)/(e+t);return Math.sign(o)!==Math.sign(n)?0:Math.sign(n)!==Math.sign(r)&&Math.abs(o)>3*Math.abs(n)?3*n:o}function ht(e,t){let n=e[t];if(n===void 0)throw new RangeError("Color curve points must be contiguous");return n}function fU(e){let t=[],n=[],r=ht(e,0);for(let s of e.slice(1)){let a=s[0]-r[0];t.push(a),n.push((s[1]-r[1])/a),r=s}let o=ht(n,0);if(e.length===2)return[o,o];let i=new Array(e.length);i[0]=MT(ht(t,0),ht(t,1),o,ht(n,1)),i[i.length-1]=MT(ht(t,t.length-1),ht(t,t.length-2),ht(n,n.length-1),ht(n,n.length-2));for(let s=1;s<e.length-1;s+=1){let a=ht(n,s-1),l=ht(n,s);if(a===0||l===0||Math.sign(a)!==Math.sign(l)){i[s]=0;continue}let c=ht(t,s-1),d=ht(t,s),f=2*d+c,m=d+2*c;i[s]=(f+m)/(f/a+m/l)}return i}function CT(e,t){if(e.length<2)throw new RangeError("A color curve requires at least two points");if(!Number.isInteger(t)||t<2)throw new RangeError("Curve LUT size must be at least 2");let n=Number.NEGATIVE_INFINITY;for(let[r,o]of e){if(!Number.isFinite(r)||!Number.isFinite(o))throw new TypeError("Color curve points must be finite");if(r<=n)throw new RangeError("Color curve inputs must be strictly increasing");n=r}}function mU(e,t,n){if(!Number.isFinite(t)||!Number.isFinite(n)||t>=n)throw new RangeError("Curve output bounds must be finite and increasing");if(e.some(([,r])=>r<t||r>n))throw new RangeError(`Curve outputs must be between ${t} and ${n}`)}function pU(e,t,n,r,o){let i=n[0]-t[0],s=Math.min(1,Math.max(0,(e-t[0])/i)),a=s*s,l=a*s;return(2*l-3*a+1)*t[1]+(l-2*a+s)*i*r+(-2*l+3*a)*n[1]+(l-a)*i*o}function kT(e,t,n,r,o){mU(e,r,o);let i=fU(e),s=new Float32Array(t),a=0;for(let l=0;l<t;l+=1){let c=n(l);for(;a<e.length-2&&c>ht(e,a+1)[0];)a+=1;let d=ht(e,a),f=ht(e,a+1),m=pU(c,d,f,ht(i,a),ht(i,a+1));s[l]=Math.min(o,Math.max(r,m))}return s}function Hi(e,t=Un){if(CT(e,t),e.length>Na)throw new RangeError(`A color curve supports at most ${Na} points`);if(e.some(([n])=>n<0||n>1))throw new RangeError("Color curve inputs must be between 0 and 1");if(e[0]?.[0]!==0||e[e.length-1]?.[0]!==1)throw new RangeError("Color curves must include input endpoints 0 and 1");return kT(e,t,n=>n/(t-1),0,1)}function cg(e,t,n,r=Un){if(e.length<3)throw new RangeError("A hue curve requires at least three points");if(e.length>Na)throw new RangeError(`A hue curve supports at most ${Na} points`);let o=[...e].sort((l,c)=>l[0]-c[0]);for(let l=0;l<o.length;l+=1){let c=o[l];if(!c||c[0]<0||c[0]>=360)throw new RangeError("Hue curve inputs must be from 0 up to 360 degrees");if(l>0&&c[0]===o[l-1]?.[0])throw new RangeError("Hue curve inputs must be unique")}let i=o.slice(-2).map(([l,c])=>[l-360,c]),s=o.slice(0,2).map(([l,c])=>[l+360,c]),a=[...i,...o,...s];return CT(a,r),kT(a,r,l=>l/r*360,t,n)}var dr="data-color-grading",Ft="data-hf-color-grading-source-hidden",jo="data-hf-authored-opacity";function Yc(e){return e.getAttribute(jo)}function Jc(e,t){t===""?e.removeProperty("opacity"):e.setProperty("opacity",t)}var IT="__hf_color_grading_",gU=yT,Fa=ET,mg={exposure:0,contrast:0,highlights:0,shadows:0,whites:0,blacks:0,temperature:0,tint:0,vibrance:0,saturation:0},pg={vignette:0,vignetteMidpoint:.5,vignetteRoundness:0,vignetteFeather:.65,grain:0,grainSize:.25,grainRoughness:.5},hg={blur:0,pixelate:0,chromaBleed:0,tapeDamage:0,tapeTracking:0,tapeNoise:1,tapeSpeed:.5,filmArtifacts:0,halftone:0,halftoneSize:0,twoInkPrint:0,twoInkPrintSize:0,ascii:0,asciiSize:5/76,asciiInvert:0,asciiStyle:0,asciiColor:1,asciiRotation:0,dither:0,ditherSize:0,bloom:0,bloomRadius:8,monoScreen:0,monoScreenSize:0,monoScreenAngle:0,monoScreenSpread:0,monoScreenShape:0,monoScreenInvert:0,scanlines:0,scanlineCount:0,scanlineSoftness:0,chromaticAberration:0,chromaticAngle:0,crtCurvature:0,digitalGlitch:0,digitalGlitchColorSplit:0,digitalGlitchLineTear:0,digitalGlitchPixelate:0,digitalGlitchBlockAmount:0,digitalGlitchBlockDisplacement:0,digitalGlitchBlockOpacity:0,digitalGlitchSpeed:0,engraving:0,engravingSpacing:7/17,engravingMinThickness:.2,engravingMaxThickness:3.2/7,engravingAngle:.25,engravingContrast:7/15,engravingSharpness:.59,engravingWave:.2,engravingWaveFrequency:2/9,crosshatch:0,crosshatchSpacing:7/25,crosshatchThickness:.25,crosshatchAngle:.25,crosshatchContrast:1/3,crosshatchEdges:.5,crosshatchLineWeight:0,crosshatchWave:.33,crosshatchWaveFrequency:2/9,kuwahara:0,kuwaharaRadius:1/7,kuwaharaSharpness:5/16,kuwaharaSaturation:.5};var Qc=vT,DT=wT,OT=AT,bg=TT,yg=_T,Eg=RT,LT={exposure:.03,contrast:-.12,highlights:-.1,shadows:.16,whites:-.04,blacks:.08,temperature:.13,vibrance:-.08,saturation:-.08},PT={vignette:.18};function gt(e,t,n={},r={},o={},i=1){return{id:e,label:t,intensity:i,adjust:{...mg,...n},details:{...pg,...r},effects:{...hg,...o}}}var Sg=[gt("neutral","Neutral"),gt("warm-daylight","Warm Daylight",{exposure:.06,contrast:.07,highlights:-.06,shadows:.08,temperature:.18,saturation:.08}),gt("clean-studio","Clean Studio",{contrast:.08,highlights:-.08,shadows:.06,temperature:-.08,tint:.03,saturation:.04}),gt("skin-soft","Skin Soft",{exposure:.04,contrast:-.03,highlights:-.12,shadows:.12,temperature:.08,tint:.02,saturation:.04}),gt("food-pop","Food Pop",{exposure:.06,contrast:.1,shadows:.06,temperature:.14,vibrance:.1,saturation:.18}),gt("night-lift","Night Lift",{exposure:.08,contrast:.08,highlights:-.18,shadows:.2,blacks:-.08,saturation:.04},{vignette:.12}),gt("muted-editorial","Muted Editorial",{exposure:-.02,contrast:.08,highlights:-.08,shadows:.06,blacks:-.05,temperature:-.03,saturation:-.12},{vignette:.1}),gt("vintage-wash","Vintage Wash",LT,PT),gt("mono-clean","Mono Clean",{contrast:.12,highlights:-.04,shadows:.04,blacks:-.08,saturation:-1}),gt("mono-fade","Mono Fade",{contrast:-.04,highlights:-.06,shadows:.1,blacks:.12,saturation:-1},{vignette:.08}),gt("soft-boost","Soft Boost",{exposure:.06,contrast:-.04,highlights:-.14,shadows:.16,vibrance:.08,saturation:.1}),gt("bright-pop","Bright Pop",{exposure:.12,contrast:.12,whites:.08,blacks:-.04,vibrance:.08,saturation:.14}),gt("deep-contrast","Deep Contrast",{exposure:-.03,contrast:.2,highlights:-.08,shadows:-.08,blacks:-.12,saturation:.06}),gt("creator-camcorder","Creator Camcorder",{contrast:.08,highlights:-.05,shadows:.02,whites:.03,blacks:-.04,temperature:-.03,tint:-.015,vibrance:-.03,saturation:-.06},{vignette:.06,grain:.08,grainSize:.18,grainRoughness:.58},{chromaBleed:.55},.72),gt("vhs-playback","VHS Playback",{contrast:-.04,saturation:-.08},{grain:.16,grainSize:.12,grainRoughness:.72},{tapeDamage:.82,tapeTracking:.85,tapeNoise:.3,tapeSpeed:.5,chromaBleed:.5,chromaticAberration:.18,scanlines:.35,scanlineCount:.17,scanlineSoftness:1,digitalGlitch:.32,digitalGlitchLineTear:.08,digitalGlitchSpeed:.5}),gt("home-movie-8mm","8mm Home Movie",LT,{...PT,vignette:.28,vignetteMidpoint:.54,vignetteFeather:.72,grain:.34,grainSize:.18,grainRoughness:.72},{filmArtifacts:.62},.72),gt("editorial-halftone","Editorial Halftone",{contrast:.04,saturation:.04},{},{halftone:.94,halftoneSize:.36}),gt("two-ink-print","Two-Ink Print",{contrast:.08,highlights:-.06,shadows:.04},{},{twoInkPrint:1,twoInkPrintSize:.42})],bU=new Map(Sg.map(e=>[e.id,e])),yU=/^\\$(?:\\{([A-Za-z0-9_.:-]+)\\}|([A-Za-z0-9_.:-]+))$/;var EU={exposure:{min:-2,max:2},contrast:{min:-1,max:1},highlights:{min:-1,max:1},shadows:{min:-1,max:1},whites:{min:-1,max:1},blacks:{min:-1,max:1},temperature:{min:-1,max:1},tint:{min:-1,max:1},vibrance:{min:-1,max:1},saturation:{min:-1,max:1}},Gi={hue:0,amount:0,level:0},NT={amount:We.unit,level:We.signedUnit},Kr=[[0,0],[1,1]],Bi=[],SU={hueVsHue:We.secondaryHueShift,hueVsSaturation:We.signedUnit,hueVsLuma:We.signedUnit},dg={center:0,range:180,softness:0},fg={min:0,max:1,softness:.05},xU={vignette:We.unit,vignetteMidpoint:We.unit,vignetteRoundness:We.signedUnit,vignetteFeather:We.unit,grain:We.unit,grainSize:We.unit,grainRoughness:We.unit},gg=We.unit,vU=We.effects,HT=["blur","pixelate","chromaBleed","tapeDamage","filmArtifacts","halftone","twoInkPrint","ascii","dither","bloom","monoScreen","scanlines","chromaticAberration","crtCurvature","digitalGlitch","engraving","crosshatch","kuwahara"];var wU=Sg.filter(e=>HT.some(t=>e.effects[t]>1e-4)),Uie=Sg.filter(e=>!wU.includes(e)),Vie={blur:{blur:.45},pixelate:{pixelate:.55},bloom:{bloom:.55,bloomRadius:8},chromaBleed:{chromaBleed:.55},tapeDamage:{tapeDamage:.65,tapeTracking:.55,tapeNoise:.25,tapeSpeed:.5},filmArtifacts:{filmArtifacts:.55},scanlines:{scanlines:.35,scanlineCount:.17,scanlineSoftness:1},chromaticAberration:{chromaticAberration:.15,chromaticAngle:0},crtCurvature:{crtCurvature:.2},digitalGlitch:{digitalGlitch:.55,digitalGlitchColorSplit:.25,digitalGlitchLineTear:.25,digitalGlitchPixelate:.15,digitalGlitchBlockAmount:.5,digitalGlitchBlockDisplacement:.25,digitalGlitchBlockOpacity:0,digitalGlitchSpeed:.5},halftone:{halftone:.94,halftoneSize:.36},twoInkPrint:{twoInkPrint:1,twoInkPrintSize:.42},ascii:{ascii:1,asciiSize:5/76,asciiInvert:0,asciiStyle:0,asciiColor:1,asciiRotation:0},dither:{dither:1,ditherSize:.5},monoScreen:{monoScreen:1,monoScreenSize:.35,monoScreenAngle:.25,monoScreenSpread:.3,monoScreenShape:0,monoScreenInvert:0},engraving:{engraving:1,engravingSpacing:7/17,engravingMinThickness:.2,engravingMaxThickness:3.2/7,engravingAngle:.25,engravingContrast:7/15,engravingSharpness:.59,engravingWave:.2,engravingWaveFrequency:2/9},crosshatch:{crosshatch:1,crosshatchSpacing:7/25,crosshatchThickness:.25,crosshatchAngle:.25,crosshatchContrast:1/3,crosshatchEdges:.5,crosshatchLineWeight:0,crosshatchWave:.33,crosshatchWaveFrequency:2/9},kuwahara:{kuwahara:1,kuwaharaRadius:1/7,kuwaharaSharpness:5/16,kuwaharaSaturation:.5}},GT=[{path:"intensity",name:"--hf-color-grading-intensity",min:0,max:1},{path:"lut.intensity",name:"--hf-color-grading-lut-intensity",min:0,max:1},{path:"adjust.exposure",name:"--hf-color-grading-exposure",min:-2,max:2},{path:"effects.blur",name:"--hf-color-grading-blur",min:0,max:1},{path:"effects.bloom",name:"--hf-color-grading-bloom",min:0,max:3},{path:"effects.kuwahara",name:"--hf-color-grading-kuwahara",min:0,max:1},{path:"effects.pixelate",name:"--hf-color-grading-pixelate",min:0,max:1},{path:"effects.ascii",name:"--hf-color-grading-ascii",min:0,max:1},{path:"effects.dither",name:"--hf-color-grading-dither",min:0,max:1}];var AU=/^#[0-9a-f]{6}$/i;function TU(e){return!Array.isArray(e)||e.length<2||e.length>6||!e.every(t=>typeof t=="string"&&AU.test(t))?null:e.map(t=>t.toLowerCase())}function At(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function Xc(e,t,n){return Number.isFinite(e)?Math.min(n,Math.max(t,e)):0}function BT(e,t){let n=typeof e=="number"?e:Number(e);return Number.isFinite(n)?Math.min(1,Math.max(0,n)):t}function Nt(e,t){let n=typeof e=="number"?e:Number(e);return Number.isFinite(n)?Xc(n,t.min,t.max):0}function xg(e,t=0){let n=typeof e=="number"?e:Number(e);return Number.isFinite(n)?(n%360+360)%360:t}function _U(e){let t=At(e)?e:{};return DT.reduce((n,r)=>{let o=At(t[r])?t[r]:{};return n[r]={hue:xg(o.hue,Gi.hue),amount:Nt(o.amount??Gi.amount,NT.amount),level:Nt(o.level??Gi.level,NT.level)},n},{shadows:{...Gi},midtones:{...Gi},highlights:{...Gi}})}function RU(e){if(!Array.isArray(e)||e.length!==2)return null;let t=Number(e[0]),n=Number(e[1]);return Number.isFinite(t)&&Number.isFinite(n)?[Xc(t,0,1),Xc(n,0,1)]:null}function WT(e){return e.some((t,n)=>n>0&&t[0]===e[n-1]?.[0])}function MU(e){(e[0]?.[0]??0)>0&&e.unshift([0,0]),(e.at(-1)?.[0]??1)<1&&e.push([1,1])}function CU(e){if(!Array.isArray(e)||e.length<2)return Kr;let t=[];for(let n of e){let r=RU(n);if(!r)return Kr;t.push(r)}return t.sort((n,r)=>n[0]-r[0]),WT(t)||(MU(t),t.length>16)?Kr:t}function kU(e){let t=At(e)?e:{};return OT.reduce((n,r)=>(n[r]=CU(t[r]),n),{master:Kr,red:Kr,green:Kr,blue:Kr})}function LU(e,t){if(!Array.isArray(e)||e.length!==2)return null;let n=Number(e[0]),r=Number(e[1]);return Number.isFinite(n)&&Number.isFinite(r)?[xg(n),Xc(r,t.min,t.max)]:null}function PU(e,t){if(!Array.isArray(e)||e.length<3||e.length>16)return Bi;let n=[];for(let r of e){let o=LU(r,t);if(!o)return Bi;n.push(o)}return n.sort((r,o)=>r[0]-o[0]),WT(n)?Bi:n}function NU(e){let t=At(e)?e:{};return bg.reduce((n,r)=>(n[r]=PU(t[r],SU[r]),n),{hueVsHue:Bi,hueVsSaturation:Bi,hueVsLuma:Bi})}function FT(e){let t=At(e)?e:{},n=Nt(t.min??fg.min,gg),r=Nt(t.max??fg.max,gg);return{min:Math.min(n,r),max:Math.max(n,r),softness:Nt(t.softness??fg.softness,We.secondarySoftRangeSoftness)}}function FU(e){let t=At(e)?e:{},n=Nt(t.range??dg.range,We.secondaryHueRange);return{center:xg(t.center,dg.center),range:n,softness:Nt(t.softness??dg.softness,{min:We.secondaryHueSoftness.min,max:We.secondaryHueCombinedMax-n})}}function IU(e){return{hueShift:Nt(e.hueShift??0,We.secondaryHueShift),saturation:Nt(e.saturation??0,We.signedUnit),luma:Nt(e.luma??0,We.signedUnit),temperature:Nt(e.temperature??0,We.signedUnit),tint:Nt(e.tint??0,We.signedUnit)}}function DU(e){return!At(e)||!At(e.key)||!At(e.correction)?null:{enabled:e.enabled!==!1,key:{hue:FU(e.key.hue),saturation:FT(e.key.saturation),luma:FT(e.key.luma)},correction:IU(e.correction)}}function OU(e){if(!Array.isArray(e))return[];let t=[];for(let n of e.slice(0,4)){let r=DU(n);r&&t.push(r)}return t}function HU(e){if(e==null)return null;let t=String(e).trim();return t||null}function GU(e){if(e==null)return null;if(typeof e=="string"){let n=e.trim();return n?{src:n,intensity:1}:null}if(!At(e))return null;let t=e.src;return typeof t!="string"||t.trim()===""?null:{src:t.trim(),intensity:BT(e.intensity,1)}}function BU(e){if(typeof e=="string"){let t=e.trim();if(!t)return null;if(t.startsWith("{"))try{let n=JSON.parse(t);return At(n)?n:null}catch{return null}return{preset:t}}return At(e)?e:null}function WU(e,t){let n=e.trim().match(yU);if(!n)return e;let r=n[1]??n[2]??"";return r&&Object.hasOwn(t,r)?t[r]:e}function Kc(e,t){if(typeof e=="string"){let r=WU(e,t);if(r!==e)return r;let o=e.trim();if(!o.startsWith("{"))return e;try{return Kc(JSON.parse(o),t)}catch{return e}}if(Array.isArray(e))return e.map(r=>Kc(r,t));if(!At(e))return e;let n={};for(let[r,o]of Object.entries(e))n[r]=Kc(o,t);return n}function UU(e){return e?bU.get(e)??null:null}function Xr(e){let t=BU(e);if(!t||t.enabled===!1)return null;let n=HU(t.preset),r=UU(n),o=r?.adjust??mg,i=r?.details??pg,s=r?.effects??hg,a=At(t.adjust)?t.adjust:{},l=At(t.details)?t.details:{},c=At(t.effects)?t.effects:{},d=Qc.reduce((g,E)=>(g[E]=Nt(a[E]??o[E],EU[E]),g),{...mg}),f=yg.reduce((g,E)=>(g[E]=Nt(l[E]??i[E],xU[E]),g),{...pg}),m=Eg.reduce((g,E)=>(g[E]=Nt(c[E]??s[E],vU[E]??gg),g),{...hg});return{enabled:!0,preset:n,intensity:BT(t.intensity,r?.intensity??1),adjust:d,wheels:_U(t.wheels),curves:kU(t.curves),hueCurves:NU(t.hueCurves),secondaries:OU(t.secondaries),details:f,effects:m,palette:TU(t.palette),lut:GU(t.lut),colorSpace:typeof t.colorSpace=="string"&&t.colorSpace.trim()?t.colorSpace.trim():gU}}function UT(e,t){return Xr(Kc(e,t))}function VT(e){return DT.some(t=>Math.abs(e[t].amount)>1e-4||Math.abs(e[t].level)>1e-4)}function Zc(e){return OT.some(t=>e[t].some(([n,r])=>Math.abs(n-r)>1e-4))}function ed(e){return bg.some(t=>e[t].some(([,n])=>Math.abs(n)>1e-4))}function vg(e){return e.some(t=>t.enabled&&Object.values(t.correction).some(n=>Math.abs(n)>1e-4))}function VU(e){return Object.fromEntries(bg.filter(t=>e[t].length>0).map(t=>[t,e[t]]))}function $T(e){let t=Xr(e);if(!t)return"";let{enabled:n,wheels:r,curves:o,hueCurves:i,secondaries:s,palette:a,...l}=t;return JSON.stringify({...l,...VT(r)?{wheels:r}:{},...Zc(o)?{curves:o}:{},...ed(i)?{hueCurves:VU(i)}:{},...s.length>0?{secondaries:s}:{},...a?{palette:a}:{}})}function jT(e){return e?.enabled?Math.abs(e.details.vignette)>1e-4||Math.abs(e.details.grain)>1e-4||HT.some(n=>Math.abs(e.effects[n])>1e-4)?!0:e.intensity===0?!1:e.lut&&e.lut.intensity!==0?!0:Qc.some(n=>Math.abs(e.adjust[n])>1e-4)||(e.wheels?VT(e.wheels):!1)||(e.curves?Zc(e.curves):!1)||(e.hueCurves?ed(e.hueCurves):!1)||(e.secondaries?vg(e.secondaries):!1):!1}function Wi(e){return e.currentSrc||e.src}function Ia(e){return qT(Wi(e))}function qT(e){if(!e)return null;let t;try{t=new URL(e,document.baseURI)}catch{return null}if(t.origin!==window.location.origin)return null;try{return decodeURIComponent(t.pathname)}catch{return t.pathname}}function $U(e,t){let n=null;for(let r of Object.keys(t))e.endsWith(r)&&(n===null||r.length>n.length)&&(n=r);return n?t[n]??null:null}function jU(e,t){let n=e.normalize("NFC").toLowerCase(),r=-1,o=null,i=!1;for(let[s,a]of Object.entries(t)){let l=s.normalize("NFC").toLowerCase();n.endsWith(l)&&(l.length>r?(r=l.length,o=a,i=!1):l.length===r&&(i=!0))}return i?null:o}function Ui(e,t){return t[e]??$U(e,t)??jU(e,t)}function fr(e){return Vi(Wi(e))}function Vi(e){let t=window.__HF_MEDIA_SOURCE_FACTS__,n=qT(e);return t&&n!==null?Ui(n,t):null}var wg="__hf_native_video_look",qU=1.961,zU=e=>e<=.0031308?12.92*e:1.055*Math.pow(e,1/2.4)-.055;function KU(e){return Math.round(255*zU(Math.pow(e/255,qU)))}function XU(){let{userAgent:e}=navigator;return/Macintosh/.test(e)&&!nt()&&/Chrom(e|ium)\\//.test(e)}function YU(e){let t=fr(e)?.bitDepth;return typeof t=="number"&&t>0&&t<=8}function JU(e){if(e.getElementById(wg))return;let t=Array.from({length:256},(o,i)=>(KU(i)/255).toFixed(4)).join(" "),n=o=>`<feFunc${o} type="table" tableValues="${t}"/>`,r=e.createElement("div");r.innerHTML=`<svg width="0" height="0" style="position:absolute" aria-hidden="true" data-hyperframes-ignore data-hf-ignore data-layout-ignore data-hyperframes-picker-ignore ${Ti}><filter id="${wg}" color-interpolation-filters="sRGB"><feComponentTransfer>${n("R")}${n("G")}${n("B")}</feComponentTransfer></filter></svg>`,(e.body??e.documentElement).append(r.firstElementChild)}function td(e,t,n){if(!XU()||!YU(t))return;JU(e.ownerDocument);let r=`url(#${wg})`;e.style.setProperty("filter",n==="none"?r:`${r} ${n}`)}var nd=()=>HTMLVideoElement.prototype.requestVideoFrameCallback?.__hfPausedCallbacks;function zT(e,t){let n=e.states.get(t);return n||(n={pending:new Map,frame:null,count:0,nativeCount:0,synthetic:!1,dirty:!1},e.states.set(t,n)),n}function KT(e,t,n,r,o){return e.request.call(t,function(i,s){r.native=null;let a=Math.max(0,s.presentedFrames-n.nativeCount);if(n.nativeCount=s.presentedFrames,!n.frame){if(n.pending.delete(o()),!n.synthetic){n.count=s.presentedFrames,r.callback.call(this,i,s);return}n.count+=a,r.callback.call(this,i,{...s,presentedFrames:n.count})}})}function rd(){let e=HTMLVideoElement.prototype,t=e.requestVideoFrameCallback;if(typeof t!="function"||t.__hfPausedCallbacks)return;let n={states:new WeakMap,request:t,cancel:e.cancelVideoFrameCallback},r=function(o){let i=zT(n,this),s={callback:o,native:null},a=KT(n,this,i,s,()=>a);return s.native=a,i.pending.set(a,s),a};r.__hfPausedCallbacks=n,e.requestVideoFrameCallback=r,e.cancelVideoFrameCallback=function(o){let i=n.states.get(this)?.pending.get(o);if(!i)return n.cancel.call(this,o);n.states.get(this)?.pending.delete(o),i.native!==null&&n.cancel.call(this,i.native)}}function XT(e,t){let n=nd();if(!n)return;let r=zT(n,e);r.frame=t,r.dirty=!0}function YT(e){let t=nd(),n=t?.states.get(e);if(!t||!n?.frame||!n.dirty)return;n.dirty=!1,n.synthetic=!0,n.count++;let r=performance.now(),o={...n.frame,presentedFrames:n.count,presentationTime:r,expectedDisplayTime:r,processingDuration:0};for(let[i,s]of[...n.pending])if(n.pending.delete(i)){s.native!==null&&t.cancel.call(e,s.native);try{s.callback.call(void 0,r,o)}catch(a){reportError(a)}}}function JT(e){let t=nd(),n=t?.states.get(e);if(!(!t||!n)){n.frame=null,n.dirty=!1;for(let[r,o]of n.pending)o.native===null&&(o.native=KT(t,e,n,o,()=>r))}}function QT(e,t){let n=nd(),r=n?.request??e.requestVideoFrameCallback,o=n?.cancel??e.cancelVideoFrameCallback,i=null,s=!1,a=e.paused?null:e.currentTime,l=()=>{s||(s=!0,i!==null&&typeof o=="function"&&o.call(e,i),e.removeEventListener("playing",f),e.removeEventListener("timeupdate",m))},c=()=>{!s&&typeof r=="function"&&(i=r.call(e,d))},d=()=>{i=null,!s&&(t()?l():c())},f=()=>{a=e.currentTime},m=()=>{s||a===null||e.paused||e.currentTime===a||t()&&l()};return e.addEventListener("playing",f),e.addEventListener("timeupdate",m),c(),l}var ZT=["hf-proxy","hf-proxy-box","hf-proxy-light","hf-proxy-retry"];var Tg=128*1024*1024;var Ag=e=>Object.prototype.toString.call(e)==="[object Object]",QU=e=>Number.isSafeInteger(e)&&Number(e)>=0;function ZU(e){let t;try{t=new URL(e.source,document.baseURI)}catch{return null}if(t.origin!==new URL(document.baseURI).origin)return null;let n={};for(let i of ZT){let s=t.searchParams.get(i);s!==null&&(n[i]=s)}let r=Vi(e.source),o={path:t.pathname,params:n,time:e.time};return r?.frameRate&&(o.frameRate=r.frameRate),r?.variableFrameRate!==void 0&&(o.variableFrameRate=r.variableFrameRate),o}var od=()=>new DOMException("Preview cancelled","AbortError");function e_(e){let t=new Map,n=0,r=!1,o=l=>{if(!(!Ag(l)||!Array.isArray(l.frames)))for(let c of l.frames)Ag(c)&&c.image?.close?.()};e.onmessage=l=>{let c=l.data,d=Ag(c)&&QU(c.id)?t.get(c.id):void 0;if(!d)return o(c);t.delete(c.id),d.resolve(c)};let i=(l,c)=>new Promise((d,f)=>{if(r)return f(od());let m=()=>{t.delete(l.id)&&(e.postMessage({type:"abort",id:l.id}),f(od()))};t.set(l.id,{resolve:g=>{c?.removeEventListener("abort",m),d(g)},reject:f}),c?.addEventListener("abort",m,{once:!0}),e.postMessage(l)}),s={async decode(l,c){c.throwIfAborted();let d=l.map(ZU);if(d.some(m=>m===null))throw new Error("Preview source is not on the preview server");let f=await i({type:"decode",id:++n,asks:d},c);if(f.type==="failed")throw new Error(f.message);if(f.type!=="frames")throw new Error("Preview frames malformed");if(c.aborted||r)throw o(f),od();return f.frames.map(m=>{let g=!1;return{source:m.image,timestamp:m.timestamp,duration:m.duration,width:m.width,height:m.height,release(){g||(g=!0,m.image.close())}}})},async suspend(){await i({type:"suspend",id:++n}).catch(()=>{})},dispose(){if(!r){r=!0;for(let l of t.values())l.reject(od());t.clear();try{e.postMessage({type:"close"})}catch{}e.close(),window.removeEventListener("pagehide",a)}}},a=()=>s.dispose();return window.addEventListener("pagehide",a,{once:!0}),s}var Je=new Map,n_=new WeakSet;function $i(e){return Je.get(e)?.canvas??null}function r_(e){return Je.get(e)?.driving===!0}function o_(e){let t=Je.get(e);return!t||typeof VideoFrame>"u"?null:(t.gpuFrame??(t.gpuFrame=new VideoFrame(t.canvas,{timestamp:Math.round(t.time*1e6)})),t.gpuFrame)}function Rg(e){let t=document.createElement("canvas");t.width=e.videoWidth,t.height=e.videoHeight;let n=t.getContext("2d");if(!n)return null;let r=nV(e);try{return n.drawImage(r??e,0,0),t}catch{return null}finally{r?.close()}}var tV=nt;function nV(e){if(tV())return null;try{return new VideoFrame(e)}catch{return null}}function Mg(e){if($i(e)||e.hasAttribute(Ft))return null;let t=getComputedStyle(e);return t.display==="none"||t.visibility==="hidden"||e.readyState<2||!e.videoWidth||!e.videoHeight?null:t}function t_(e){let t=Object.getPrototypeOf(e.video),n;for(;t&&!n;)n=Object.getOwnPropertyDescriptor(t,"currentTime"),t=Object.getPrototypeOf(t);let r=n?.set;Object.defineProperty(e.video,"currentTime",{configurable:!0,get:()=>e.time,set:o=>{Math.abs(o-e.time)<=1e-5*2||(n_.add(e.video),qo(e),r?.call(e.video,o))}}),e.restoreTime=()=>{Reflect.deleteProperty(e.video,"currentTime")}}function qo(e){e.stopWaiting?.(),e.restoreTime(),JT(e.video),e.gpuFrame?.close(),e.video.removeAttribute(rr),e.video.removeAttribute(Qs),e.canvas.remove(),e.canvas.width=e.canvas.height=0,Je.delete(e.video)}function Cg(e){let t=Je.get(e);t&&qo(t)}function _g(e){let{video:t,canvas:n}=e;if(t.removeAttribute(rr),t.hasAttribute(Ft)){n.remove();return}let r=getComputedStyle(t);for(let o of Array.from(r)){let i=r.getPropertyValue(o);n.style.getPropertyValue(o)!==i&&n.style.setProperty(o,i)}r.position!=="absolute"&&r.position!=="fixed"&&(n.style.position="absolute",n.style.inset="auto",n.style.left=`${t.offsetLeft}px`,n.style.top=`${t.offsetTop}px`,n.style.margin="0"),td(n,t,r.filter||"none"),n.style.setProperty("pointer-events","none","important"),n.style.setProperty("animation","none","important"),n.style.setProperty("transition","none","important"),t.previousElementSibling!==n&&t.before(n),t.setAttribute(rr,"")}function i_(e){e.setAttribute(Ti,""),e.setAttribute("data-layout-ignore",""),e.setAttribute("data-hyperframes-ignore",""),e.setAttribute("data-hyperframes-picker-ignore",""),e.setAttribute("data-hf-ignore",""),e.setAttribute("aria-hidden","true")}function rV(e,t){if(t){let{entry:o,context:i}=t;o.stopWaiting?.(),o.stopWaiting=void 0,o.gpuFrame?.close(),o.gpuFrame=void 0,i.clearRect(0,0,o.canvas.width,o.canvas.height),i.drawImage(e.canvas,0,0),e.canvas.width=e.canvas.height=0,o.time=e.time,o.driving||t_(o),o.driving=!0;return}let{video:n,canvas:r}=e;Cg(n),i_(r),Je.set(n,e),n.setAttribute(Qs,""),t_(e)}function s_(){rd();let e=null,t=document.createElement("style");t.textContent=`[${rr}] { opacity: 0 !important; }`;let n=new MutationObserver(o=>{for(let i of[...Je.values()])!i.video.isConnected||o.some(s=>s.type==="childList"&&s.target===i.video||s.type==="attributes"&&s.attributeName==="src"&&(s.target===i.video||s.target.parentElement===i.video))?qo(i):o.some(s=>s.target.contains(i.video))&&_g(i)});n.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["src","style","class","hidden","data-hidden"]});let r=(o,i)=>{for(let s of[...Je.values()]){if(!o?.has(s.video)){qo(s);continue}s.nativeSkipped=!0;let a=f=>Je.get(s.video)!==s?!0:s.video.readyState<2||s.video.seeking||i&&!i(s.video,f)?!1:(qo(s),!0),l=()=>{a(!1)},c=["loadeddata","canplay","seeked"];s.stopWaiting?.();for(let f of c)s.video.addEventListener(f,l);let d=QT(s.video,()=>a(!0));s.stopWaiting=()=>{for(let f of c)s.video.removeEventListener(f,l);d()}}Je.size===0&&t.remove()};return{get active(){return[...Je.values()].some(o=>!o.stopWaiting)},holdNative(o){let i=[];for(let s of o){if(!Mg(s))continue;let a=Rg(s);if(!a)continue;let l={video:s,canvas:a,time:s.currentTime,driving:!1,restoreTime:()=>{}};i.push(l),i_(a),Je.set(s,l),s.setAttribute(Qs,""),t.isConnected||document.head.append(t),_g(l)}return()=>{for(let s of i)Je.get(s.video)===s&&!s.driving&&qo(s)}},skipped:o=>Je.get(o)?.nativeSkipped===!0,retained:o=>Je.get(o)?.stopWaiting!==void 0,available:()=>e!==null,setProvider(o){e!==o&&(e?.dispose(),e=o)},async prepare(o,i){if(!e||o.length===0||o.some(({video:E})=>n_.has(E)||!Je.has(E)&&Object.hasOwn(E,"currentTime")))return null;let s=e,a=E=>JSON.stringify([E.src,...Array.from(E.querySelectorAll("source"),b=>b.src)]),l=o.map(({video:E})=>a(E)),c=await s.decode(o,i),d=!1,f=()=>{if(!d){d=!0;for(let E of c)E.release()}},m=()=>!i.aborted&&e===s&&o.every(({video:E},b)=>E.isConnected&&a(E)===l[b]);return!m()||!(c.reduce((E,b)=>E+b.width*b.height*4,0)<=Tg&&c.length===o.length&&c.every((E,b)=>{let S=o[b].time;return E.width>0&&E.height>0&&E.timestamp<=S+1e-5&&S<E.timestamp+E.duration+1e-5}))?(f(),null):{valid:m,present(){if(!m())return f(),!1;let E=[],b=new Map;try{c.forEach((v,A)=>{let{video:x,time:C}=o[A],O=document.createElement("canvas");O.width=v.width,O.height=v.height,E.push({video:x,canvas:O,time:C,driving:!0,restoreTime:()=>{}});let P=O.getContext("2d");if(!P)throw new Error("Preview canvas unavailable");P.drawImage(v.source,0,0,O.width,O.height);let M=Je.get(x);if(M&&M.canvas.width===v.width&&M.canvas.height===v.height){let N=M.canvas.getContext("2d");if(!N)throw new Error("Preview canvas unavailable");b.set(E[E.length-1],{entry:M,context:N})}})}catch{for(let{canvas:v}of E)v.width=v.height=0;return!1}finally{f()}let S=new Set(o.map(({video:v})=>v));for(let v of[...Je.values()])S.has(v.video)||qo(v);t.isConnected||document.head.append(t);for(let[v,A]of E.entries()){rV(A,b.get(A));let{timestamp:x,width:C,height:O}=c[v];XT(A.video,{mediaTime:x,width:C,height:O})}return!0},refresh(){for(let E of Je.values())_g(E)},release:f}},suspendProvider:()=>e?.suspend?.(),prepareNative(){for(let o of Je.values())o.driving=!1,o.restoreTime()},notify(){for(let{video:o}of Je.values())YT(o)},clear:r,destroy(){n.disconnect(),r(),e?.dispose(),e=null}}}var kg=-1,qi=new Map,ji,Lg=0;function a_(e){let t=[],n=!0,r={time:e,waitUntil:o=>{if(!n)throw new Error("hf-seek waitUntil() must be called synchronously from the event listener");t.push(o)}};try{window.dispatchEvent(new CustomEvent("hf-seek",{detail:r}))}catch(o){U("runtime.adapters.seek-dispatch.site1",o)}finally{n=!1}t.length!==0&&ot(Promise.all(t),"hf-seek")}function ot(e,t){let n=e.then(()=>({status:"fulfilled"})).catch(r=>({status:"rejected",reason:r}));qi.set(n,t),n.then(r=>{qi.delete(n)&&r.status==="rejected"&&ji===void 0&&(ji={reason:r.reason})})}function id(e){e!==kg&&(kg=e,a_(e))}function sd(e){kg=e,a_(e)}function l_(){return Lg>0}async function u_(){for(let e=[...qi.keys()];e.length>0;e=[...qi.keys()])await Promise.all(e)}function c_(){return qi.size>0}async function oV(e,t){if(t===void 0)return Promise.all(e);let n,r=new Promise(o=>{n=he(()=>o(null),Math.max(0,t-Date.now()))});try{return await Promise.race([Promise.all(e),r])}finally{fe(n)}}async function d_(e){let t=()=>[...qi].filter(([,i])=>e?.videoFrames!==!1||i!=="video-frame"),n=e?.timeoutMs,r=n===void 0?void 0:Date.now()+n;Lg+=1;let o=ji;try{await Promise.resolve();for(let s=t();s.length>0;s=t()){let a=r===void 0||Date.now()<r?await oV(s.map(([c])=>c),r):null;if(!a){let c=[...new Set(t().map(([,d])=>d))].join(", ");throw Object.assign(new Error(`seek did not settle within ${n} ms: still waiting on ${c}`),{name:"SeekNotSettledError"})}let l=a.find(c=>c.status==="rejected");o===void 0&&l?.status==="rejected"&&(o={reason:l.reason})}let i=ji;if(o===void 0&&(o=i),ji===i&&(ji=void 0),o)throw o.reason}finally{Lg-=1}}var Ut=.04,zo=.5,iV=.03,sV=[[.3,.25],[.1,.1]],aV=.01,lV=.1,uV=.1,cV=.65,zi=new WeakMap,Da=new WeakSet;function Pg(e){Da.add(e)}function f_(e,t,n,r,o=e.tagName==="AUDIO"){let i=Math.abs(t);if(o&&nt())return zi.delete(e),{rate:n,seek:r&&i>cV};r&&i<=Ut&&Da.delete(e);let s=!Da.has(e)||i>zo;if(o&&r&&i>uV&&s)return zi.delete(e),Da.add(e),{rate:n,seek:!0};let a=Math.sign(t),l=zi.get(e);if(i>Ut)zi.set(e,a);else if(l!==a||i<=aV)return zi.delete(e),{rate:n,seek:!1};let c=sV.find(([f])=>i>f)?.[1]??iV,d=o?Math.min(c,lV):c;return{rate:n*(1+a*d),seek:!1}}function Ng(e){zi.delete(e),Da.delete(e)}function Ba(e){return Bt(e)}var m_=["seeked","loadeddata","error","emptied","abort"],Wg=5e3,dV=1,fV=.4,Dg=new WeakMap;function mV(e,t,n){let r=Dg.get(e);return!r||r.ct!==t||e.paused||e.seeking||e.readyState<3?(Dg.set(e,{ct:t,at:n}),0):n-r.at}var ld=new WeakMap,pV=.05,ad=new WeakMap;function p_(e){let t=e.readyState<e.HAVE_CURRENT_DATA&&e.networkState===e.NETWORK_LOADING&&!window.__HF_EXPORT_RENDER_SEEK_CONFIG;e.tagName!=="VIDEO"||!(e.seeking||t)||xn(e)||(ad.get(e)?.(),ot(new Promise(n=>{let r=i=>{if(!(i?.type==="loadeddata"&&e.seeking)){fe(o);for(let s of m_)e.removeEventListener(s,r,!0);ad.get(e)===r&&ad.delete(e),n()}},o=he(r,Wg);for(let i of m_)e.addEventListener(i,r,!0);ad.set(e,r)}),"video-frame"))}function E_(e){let t=e.isVideo||e.loops,n=t?e.explicitDuration??e.sourceDuration:e.sourceDuration,r=(t?[n,e.hostRemaining]:[n,e.hostRemaining,e.explicitDuration]).filter(o=>o!=null&&Number.isFinite(o)&&o>=0);return r.length>0?Math.min(...r):null}function S_(e){let t=e?.elements??Array.from(document.querySelectorAll("video, audio")),n=e?.shouldIncludeElement?t.filter(s=>e.shouldIncludeElement?.(s)):t.filter(s=>s.hasAttribute("data-start")),r=[],o=[],i=0;for(let s of n){let a=e?.resolveStartSeconds?e.resolveStartSeconds(s):Number.parseFloat(s.dataset.start??"0");if(!Number.isFinite(a))continue;let l=Ba(s),c=Lt(s),d=Yt(s),f=s.loop,m=tt(s),g=Number.isFinite(m)&&m>0?m:null,E=e?.resolveDurationSeconds?.(s)??Number.parseFloat(s.dataset.duration??"");(!Number.isFinite(E)||E<0)&&g!=null&&(E=Math.max(0,ar(d,g-l)));let S=Number.isFinite(E)&&E>=0?a+E:Number.POSITIVE_INFINITY,v=a,A=Uo({start:a,end:S},e?.resolveHostSlots?.(s)??[]);(A.start!==a||A.end!==S)&&({start:a,end:S}=A,E=S-a);let x=Number.parseFloat(s.dataset.volume??""),C={el:s,start:a,origin:v,mediaStart:l,duration:Number.isFinite(S)?E:Number.POSITIVE_INFINITY,end:S,volume:Number.isFinite(x)?x:null,playbackRate:c,rate:d,loop:f,sourceDuration:g,fades:Vc(s)};r.push(C),s.tagName==="VIDEO"&&o.push(C),Number.isFinite(S)&&(i=Math.max(i,S))}return{timedMediaEls:n,mediaClips:r,videoClips:o,maxMediaEnd:i}}var Og=new WeakMap,Yi=new WeakMap,Oa=new WeakMap,Hg=new WeakSet,Xo=new WeakSet,Fg=new WeakSet;function hV(e){if(vV(e),Xo.has(e))return;Xo.add(e);let t=()=>Xo.delete(e);e.addEventListener("playing",t,{once:!0}),e.addEventListener("pause",t,{once:!0}),e.addEventListener("error",t,{once:!0})}function x_(e){if(Av())for(let t of e)t.defaultMuted||!t.paused||Xo.has(t)||Yo(t)||(t.play().catch(()=>{}),t.pause())}var gV=3,bV=1,yV=2,EV=0,v_=1,SV=5e3,Xi=new WeakMap,h_=new WeakSet,g_=new WeakSet,Gg=new WeakSet,xV=e=>e.currentSrc||e.src;function vV(e){h_.has(e)||(h_.add(e),e.addEventListener("loadeddata",()=>Xi.set(e,null)),e.addEventListener("emptied",()=>(Xi.delete(e),Gg.delete(e))),e.addEventListener("progress",()=>Gg.add(e))),Xi.has(e)||Xi.set(e,e.readyState>v_?null:performance.now())}function wV(e){let t=Xi.get(e);return t==null||performance.now()-t<SV?null:e.readyState===v_&&e.networkState===bV?"after its header":e.readyState===EV&&e.networkState===yV&&!Gg.has(e)?"never started":null}var AV={"after its header":"the browser stopped loading it after its header","never started":"the browser never started loading it"};function Yo(e){if(e.error!=null||e.networkState===gV)return!0;let t=wV(e);return t?(g_.has(e)||(g_.add(e),globalThis.console.warn(`[hyperframes] skipping "${xV(e)}": ${AV[t]}; the rest plays`)),!0):!1}var Bg=new WeakMap;function Ig(e){return Number.isFinite(e)?Math.max(0,Math.min(1,e)):1}function ud(e){ld.delete(e),Dg.delete(e),Og.delete(e),Yi.delete(e),Oa.delete(e),Hg.delete(e),Bg.delete(e),Ng(e),Ko.delete(e),A_(e),Ga.delete(e)}function cd(e){return Yi.has(e)}function Ug(e){return Yi.get(e)}var Vg=1.5;function Tt(e,t){let n=Math.max(0,Math.min(t,e.end)-(e.origin??e.start)),r=e.mediaStart+Wr(e.rate??e.playbackRate,n);if(e.sourceDuration==null)return r;let o=e.sourceDuration-e.mediaStart;return e.loop&&o>0&&r>=e.sourceDuration?e.mediaStart+(r-e.mediaStart)%o:!e.loop&&e.el.tagName==="VIDEO"?Math.min(r,e.sourceDuration):r}function TV(e,t,n,r){let{el:o}=e,i=e.start-t;if(!n||i<=0||i>Vg*r||!o.paused||o.seeking||o.readyState<o.HAVE_METADATA||xn(o)||"__HF_EXPORT_RENDER_SEEK_CONFIG"in window&&window.__HF_EXPORT_RENDER_SEEK_CONFIG)return;let s=Tt(e,e.start);if(!(!Number.isFinite(s)||s<0||Math.abs(o.currentTime-s)<=.001))try{o.currentTime=ut(s)}catch(a){U("runtime.media.preseek",a)}}var b_=1/16,w_=.1,Ko=new WeakSet,_V=.5,Ki=new WeakMap,$g=new WeakMap,jg=new WeakMap,RV=e=>typeof e.requestVideoFrameCallback=="function";function MV(e,t){if(Ki.get(e)===t)return;Ki.set(e,t);let n=null,r=Number.POSITIVE_INFINITY,o=0,i=(s,a)=>{if(Ki.get(e)!==t)return;if(e.paused){Ki.delete(e);return}let l=n===null?Number.NaN:a.mediaTime-n;if(l>0&&l<w_){r=Math.min(r,l),o=Math.max(o,l);let c=Math.floor((t-.001-a.mediaTime)/r);jg.set(e,{outPoint:t,at:a.mediaTime+c*r})}if(n=a.mediaTime,a.mediaTime+(o||Ut)<t-.001){e.requestVideoFrameCallback(i);return}Ki.delete(e),$g.set(e,t),Ko.add(e),e.pause()};e.requestVideoFrameCallback(i)}function A_(e){Ki.delete(e),$g.delete(e),jg.delete(e)}function CV(e,t,n){if(!n)return t-Ut;let r=jg.get(e);return r?.outPoint===t?r.at:t}var Ha=null,Ga=new WeakMap,y_=!1;function kV(e,t,n,r){let o=Ga.get(e);if(!o||t<o.at)return;Ga.delete(e);let i=((n-o.offset)/r+o.lead)*o.weight,s=Ha===null?i:(Ha+i)/2;Ha=Math.min(.1,Math.max(0,s))}function LV(e){if(e.tagName!=="VIDEO"||!e.defaultMuted)return;let t=e.audioTracks;for(let n of Array.from(t??[]))n.enabled=!1}function qg(e){let t=!!(e.outputMuted||e.userMuted),n=y_?1:.5;y_=e.playing&&e.clockAdvancing!==!1;for(let r of e.clips){let{el:o}=r;if(!o.isConnected)continue;LV(o);let i=r.rate??r.playbackRate,s=r.origin??r.start,a=o.tagName==="VIDEO"&&!r.loop,l=Hn(e.timeSeconds,r.start,r.end),c=r.start-e.timeSeconds,d=o.tagName==="AUDIO"?e.cueAheadSeconds??0:e.playing&&Ha!==null?Ha*e.playbackRate+(e.cueAheadSeconds??0)/2:0,f=!l&&c>0&&c*Math.max(1,da(i,r.start-s))<=Math.max(d,Fg.has(o)?Ut:0);f?Fg.add(o):Fg.delete(o);let m=a&&!l&&(e.timeSeconds>=r.end||Li(e.timeSeconds,r.end))&&pa(e.timeSeconds,r.start,r.end,e.getCompositionDuration()),g=Tt(r,e.timeSeconds-(e.clockAhead?.(o)??0)),E=m||a&&r.sourceDuration!=null&&g>=r.sourceDuration&&l,b=Yi.get(o),S=o.tagName==="AUDIO"&&(b===void 0||g<b-.04),v=!r.loop&&r.sourceDuration!=null&&g>=r.mediaStart&&g<r.sourceDuration&&(a||S);if((l||m||f)&&g>=0&&(!o.ended||r.loop||E||v)){Yi.set(o,g);let C=Ig(e.userVolume??1),O=ct(r.volume??1),P=Bg.get(o),M=Ig(o.volume),N,R=Gw(o,e.timeSeconds-s),H=e.isWebAudioRouted?.(o)===!0,W=R===null&&(r.volumeKeyframes?.length??0)>0,Z=H?kw(O,W):1;if(R!==null)N=H?1:gc(O,R);else if(r.volumeKeyframes&&r.volumeKeyframes.length>0){let $e=e.timeSeconds-s;N=ct(sT(r.volumeKeyframes,$e))}else H?N=1:P===void 0?N=O>1?O:M:Math.abs(M-P)>1e-4?N=M:N=O;let te=N,X=r.fades??fT;(X.fadeIn>0||X.fadeOut>0)&&(N*=$c(e.timeSeconds-s,r.duration+r.start-s,X));let $=o.closest("[data-hidden]")!==null||jc(o.ownerDocument,o)?0:Ig(N*C);if(Math.abs(o.volume-$)>1e-6&&(o.volume=$),Bg.set(o,$),te===N?e.onElementVolume?.(o,$,N,Z):e.onElementVolume?.(o,$,N,Z,te),(t||e.isWebAudioOwned?.(o))&&!o.muted&&(o.muted=!0),o.preload!=="auto"&&!Ra(o)&&Wt(o,"auto"),!e.playing&&r_(o)){o.paused||o.pause();continue}let ee=da(i,e.timeSeconds-s)*e.playbackRate,k=e.playing&&ee>=b_,D=2,T=o.currentTime||0,L=r.loop&&r.mediaStart===0&&r.sourceDuration!=null&&e.playing&&!o.paused?r.sourceDuration:0,V=g-T,K=L>0?V-Math.round(V/L)*L:V,ce=Math.abs(K),Le=Og.get(o);Og.set(o,K);let Ge=Le===void 0,q=!Ge&&Math.abs(K-Le)>.5,Q=o.tagName==="AUDIO"&&nt(),J=Q?mV(o,T,e.timeSeconds):0,me=ce>(Q?dV:3)||J>=fV,Se=o.tagName==="AUDIO"&&Ge&&T-g>Ut,ge=E&&ce>.001||o.ended&&v&&ce>.001||Se||ce>zo&&(Ge||q||me);if(o.tagName==="VIDEO"&&!E){let $e=Tt(r,r.end),en=RV(o);en&&k&&!r.loop&&!o.paused&&$e-T<=_V*ee&&MV(o,$e);let Eo=$g.get(o)===$e,So=!r.loop&&(K<-w_||Eo||T>=CV(o,$e,en));!k||!So&&K>=-Ut?Ko.delete(o):So&&(!o.paused||Eo)&&(Ko.add(o),o.paused||o.pause())}let ae=Ko.has(o),ne=!o.paused&&k;ne&&kV(o,e.timeSeconds,K,ee);let Qe=e.playing&&!k||Le!==void 0&&Math.abs(K-Le)<.004,Ze=!1;if(!ne&&!e.keepLateMedia&&!ae&&!ge&&!Ge&&Qe&&ce>Ut){let $e=(Oa.get(o)??0)+1;Oa.set(o,$e),$e>=D&&(Ze=!0,Oa.set(o,0))}else ce<=Ut&&Oa.set(o,0);let Fe=!ne&&!ae&&e.forceSync&&ce>.02,dn=ne&&!ge?f_(o,K,ee,Qe):null,Tr=dn?.seek===!0,Nn=Tr&&e.seekUnderDip?.(o,g)===!0;try{dn||Ng(o);let $e=Math.max(b_,dn?.rate??ee);Math.abs(o.playbackRate-$e)>1e-6&&(o.playbackRate=$e)}catch($e){U("runtime.media.site1",$e)}let qe=ld.get(o);if(!(E&&e.playing&&qe?.target===g&&Math.abs(o.currentTime-qe.landed)<pV)&&(ge||Ze||Fe||Tr&&!Nn)){if(!(o.tagName==="VIDEO"&&!!xn(o))){try{o.currentTime=ut(g)}catch(en){U("runtime.media.site2",en)}if(E?ld.set(o,{target:g,landed:o.currentTime}):ld.delete(o),Math.abs(o.currentTime-g)>.5&&!Hg.has(o)){Hg.add(o),on(o);try{o.currentTime=ut(g)}catch(en){U("runtime.media.site3",en)}}p_(o),Pg(o)}Xo.delete(o),Ko.delete(o),A_(o),Ga.delete(o)}else k||p_(o);E?o.paused||o.pause():k&&!Ko.has(o)&&e.clockAdvancing!==!1&&o.paused&&!Xo.has(o)&&!Yo(o)?(hV(o),Pg(o),a&&Ga.set(o,{weight:n,offset:g-(o.currentTime||0),lead:Math.max(0,r.start-e.timeSeconds)/e.playbackRate,at:Math.max(e.timeSeconds,r.start)+.25*e.playbackRate}),o.play().catch($e=>{Xo.delete(o),($e&&typeof $e=="object"&&"name"in $e?String($e.name??""):"")==="NotAllowedError"&&(Xi.delete(o),e.onAutoplayBlocked?.())})):!k&&!o.paused&&o.pause();continue}let x=Hn(e.timeSeconds,r.start,r.end);ud(o),x&&Yi.set(o,g),o.paused||o.pause(),TV(r,e.timeSeconds,e.playing,e.playbackRate)}}var zg={lookSeconds:1,movedShare:.1,minDueSeconds:.05},PV=2,__=new WeakMap,dd=new WeakSet;function T_(e,t){__.set(e,{film:t,time:e.currentTime})}function NV(e,t,n,r){let o=Tt(e,r)-Tt(e,n.film),i=t.currentTime-n.time;o>=zg.minDueSeconds&&i<o*zg.movedShare?dd.add(t):dd.delete(t)}function R_(e,t){let n=!1;for(let r of e){let o=r.el;if(!Ee(o))continue;let i=__.get(o);!i||t<i.film?(T_(o,t),dd.delete(o)):t-i.film>=zg.lookSeconds&&(NV(r,o,i,t),T_(o,t)),(o.readyState<PV||dd.has(o))&&(n=!0)}return n}var Xg="data-hf-seek-video",Kg=5e3,M_=["loadedmetadata","loadeddata","canplay","seeked","error"];function FV(e){let t=Mg(e);if(!t)return;let n=Rg(e);if(n){for(let r of Array.from(t))n.style.setProperty(r,t.getPropertyValue(r));return td(n,e,t.filter||"none"),n.style.setProperty("animation","none","important"),n.style.setProperty("transition","none","important"),n.style.setProperty("pointer-events","none","important"),n.setAttribute("data-layout-ignore",""),n.setAttribute("aria-hidden","true"),e.before(n),e.setAttribute(Xg,""),()=>{e.removeAttribute(Xg),n.remove()}}}function IV(e){let t=e.map(FV),n=document.createElement("style");return n.textContent=`[${Xg}] { display: none !important; }`,t.some(Boolean)&&document.head.appendChild(n),document.documentElement.setAttribute(Js,""),()=>{for(let r of t)r?.();n.remove(),document.documentElement.removeAttribute(Js)}}function C_(e){let t=null,n=null,r=null,o=[],i=()=>{},s=[],a=()=>{},l=!1,c=!1,d=0,f=M=>M||e.frames?.available(),m=({el:M,...N},R)=>!M.isConnected||M.readyState>=2&&!M.seeking&&Math.abs(M.currentTime-Tt({el:M,...N},R))<.02,g=(M,N)=>e.scenesReadyAt(N)&&M.every(R=>Yo(R.el)||e.frames?.skipped?.(R.el)||m(R,N)),E=()=>{r?.(),r=null},b=(M,N,R)=>e.frames?.clear(N?new Set(M.flatMap(H=>Ee(H.el)&&!m(H,R)?[H.el]:[])):void 0),S=M=>{t===M&&(t=null),n===M&&(n=null),fe(M?.deadline)},v=()=>{let M=e.videosToHold(),N=e.frames?.hold?.(M);N&&o.push(N),r??(r=IV(M))},A=(M=!1)=>{let N=t??n;if(S(N),d++,i(),i=()=>{},a(),a=()=>{},!M){E();for(let R of o.splice(0))R()}N?.resolve()},x=(M,N)=>{if(M.decoderRelease===void 0)try{M.decoderRelease=e.frames?.suspend?.()??null}catch{M.decoderRelease=null}M.decoderRelease?M.decoderRelease.then(N,N):N()},C=()=>{let M=t??n;if(!M)return;a();let N=++d,R=M.time,H=e.clipsAt(R);s=H;let W=H.map(Q=>({el:Q.el,time:Tt(Q,R)})),Z=new AbortController,te=null,X=!0,B=!1,$=!1,ee=()=>(t===M||n===M)&&d===N&&!$;a=()=>{Z.abort(),te?.release()};let k=()=>{o.length=0,E(),te||b(e.clipsAt(R),M.native,R),l=!0,c=M.settled;try{e.commit(R),te?.refresh()}finally{l=!1,c=!1}},D=()=>{let Q=e.clipsAt(R);return Q.length!==W.length||Q.some((J,me)=>J.el!==W[me]?.el||Math.abs(Tt(J,R)-W[me].time)>1e-8)},T=()=>te?D()?(i(),C(),!1):!te.valid()||!te.present()?(K(),!1):!0:!0,L=()=>{if(!ee()||!T())return;if($=!0,i(),i=()=>{},M.time!==R){if(te||g(e.clipsAt(R),R)){if(k(),t!==M&&n!==M)return;v()}C();return}S(M),d++;let Q=a;a=()=>{};try{k()}finally{Q(),M.resolve()}};M.force=()=>{ee()&&(M.time===R?L():(i(),C(),M.force()))};let V=()=>{X||!ee()||(te?e.scenesReadyAt(R):g(e.clipsAt(R),R))&&L()},K=()=>{!ee()||B||(B=!0,Z.abort(),te?.release(),te=null,e.frames?.prepareNative(),e.prepare(e.clipsAt(R),R),X=!1,V())},ce=()=>{if(ee()){if(!B){V();return}X=!0,e.prepare(e.clipsAt(R),R),X=!1,V()}},Le=H.map(({el:Q})=>{for(let J of M_)Q.addEventListener(J,J==="loadedmetadata"?ce:V,J==="error");return()=>{for(let J of M_)Q.removeEventListener(J,J==="loadedmetadata"?ce:V,J==="error")}}),Ge=()=>{ee()&&(M.native?V():!B&&!te?(K(),ee()&&(q=he(Ge,Kg))):e.frames?.active?.()?(t=null,n=M,M.resolve()):L())},q=he(Ge,Kg);i=()=>{fe(q);for(let Q of Le)Q()},M.native?x(M,K):n!==M&&e.frames&&f(M.native)?e.frames.prepare(H,R,Z.signal,M.settled).then(Q=>{if(!ee()||Z.signal.aborted){Q?.release();return}if(!Q)return K();te=Q,X=!1,V()}).catch(K):K()},O=M=>{let N=t;N.time=M;let R=e.clipsAt(M);return(R.length!==s.length||R.some((H,W)=>H.el!==s[W]?.el))&&(i(),C()),N.done},P=(M,N=!1,R=!1)=>{if(n&&A(!0),t&&(t.native!==N||t.settled!==R)&&A(!0),t)return O(M);if(!f(N)&&g(e.clipsAt(M),M)){E(),b(e.clipsAt(M),N,M),e.commit(M);return}let H=()=>{},W=new Promise(te=>{H=te}),Z={time:M,native:N,settled:R,done:W,resolve:H,force:()=>{}};return t=Z,N&&(t.deadline=he(()=>Z.force(),Kg*2)),v(),C(),W};return{get committing(){return l},get refining(){return c},get time(){return t?.time},get targetTime(){return(t??n)?.time},ownsRecovery(M){return n!==null&&s.some(N=>N.el===M)},seek:P,refine(M){return P(M,!1,!0)},refresh(){(t||n)&&(i(),C())},handoff(M){return A(!0),e.frames?.prepareNative(),P(M,!0)},cancel:A}}var DV=1e3,Yr=new Map,L_=!1,k_=!1,Wa,fd=!1;function OV(){for(let r of Yr.keys())r.isConnected||Yr.delete(r);let e=[...Yr.values()],t=e.length>0;if(!t&&!k_)return!1;k_=t;let n=e.reduce((r,o)=>r+(o.state==="ready"?1:o.progress??0),0);return _e({source:"hf-preview",type:"preview-copies",copies:t?{total:e.length,ready:e.filter(r=>r.state==="ready").length,failed:e.filter(r=>r.state==="failed").length,progress:n/e.length,error:e.some(r=>r.state==="failed")?"failed":null}:null}),!0}function Yg(){if(Wa!==void 0){fd=!0;return}OV()&&(Wa=he(()=>{Wa=void 0,fd&&(fd=!1,Yg())},DV))}function P_(e){for(let[t,n]of Yr)n.light&&Yr.delete(t);L_=e<1,fe(Wa),Wa=void 0,fd=!1,Yg()}function mr(e,t,n=null,r=!0){r&&!L_||(Yr.set(e,{state:t,progress:n,light:r}),Yg())}function N_(){return[...Yr].filter(([,e])=>e.state==="failed").map(([e])=>e)}function F_(){return[...Yr.values()].every(e=>!e.light||e.state==="ready")}var HV=.25,GV=140;function BV(e){let t=e&&Nv(document,"audio")(e);return or(t)?t:document.querySelector("audio[data-timeline-role=\'music\']")}function I_({lease:e,release:t}){let n=null,r=null,o=null,i=null,s=()=>{fe(r),r=null;let c=n;if(n=null,!!c){t(c);try{c.pause(),o!==null&&(c.muted=o),i!==null&&(c.volume=i)}catch{}o=null,i=null}},a=(c,d,f)=>{n&&n!==c&&s(),o??(o=c.muted),i??(i=c.volume),n=c,e(c);try{c.muted=!1,c.volume=HV*f,Math.abs(c.currentTime-d)>.04&&(c.currentTime=ut(d)),c.paused&&c.play().catch(()=>{})}catch{}fe(r),r=he(s,GV)};return{scrub:(c,d,f)=>{if(d===null)return s();let m=BV(c);m&&a(m,d,f)},stop:s}}var md=new Set(["script","style"]);function Jg(e,t){if(md.has(e.localName))return"";let n="",r=document.createTreeWalker(e,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:o=>o.nodeType===Node.ELEMENT_NODE&&md.has(o.localName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});for(let o=r.nextNode();o&&!(o.nodeType===Node.TEXT_NODE&&(n+=o.nodeValue,n.length>t));o=r.nextNode());return n}var WV=1e3;function pd(e){let t=e.tagName.toLowerCase(),n=Jg(e,WV).trim().replace(/\\s+/g," "),r=(i,s)=>{let a=Array.from(i);if(a.length<=s)return i;let l=a.slice(0,s-1).join(""),d=a[s-1]!==" "?l.lastIndexOf(" "):-1;return`${(d>=l.length/2?l.slice(0,d):l).trimEnd()}\\u2026`},o=/^h[1-6]$/.test(t);return o||t==="p"||t==="span"||t==="div"?n.length>0?r(n,56):o?"Heading":"Text":t==="img"?"Image":t==="video"?"Video":t==="audio"?"Audio":t==="svg"?"Shape":e.getAttribute("data-composition-src")?"Composition":t==="section"?"Section":`${t.charAt(0).toUpperCase()}${t.slice(1)}`}var Qg=/^data-[a-z0-9_-]+$/;var UV=new Set(["span","strong","b","em","i","u","s","br","sub","sup","small"]),VV=new Set(["class","id","style","title","lang","dir"]),Zg=e=>Array.from(e.querySelectorAll("*")).every(t=>UV.has(t.localName)&&t.getAttributeNames().every(n=>VV.has(n)||Qg.test(n))),hd=e=>Zg(e)&&e.innerHTML.length<=2e5;var D_="",G_=()=>D_||(D_=Array.from(crypto.getRandomValues(new Uint8Array(8)),e=>e.toString(16).padStart(2,"0")).join("")),O_=new WeakMap,Ji=new Map,$V=new FinalizationRegistry(e=>{Ji.get(e)?.deref()||Ji.delete(e)}),jV=0;function vn(e){let t=O_.get(e);return t===void 0&&(t=++jV,O_.set(e,t),$V.register(e,t)),Ji.has(t)||Ji.set(t,new WeakRef(e)),`${G_()}:${t}`}function He(e){let[t,n]=e.split(":");if(t!==G_())return null;let r=Number(n),o=Ji.get(r)?.deref();return o||Ji.delete(r),o?.isConnected&&o.ownerDocument===document?o:null}var qV=(e,t)=>e.file===t.file&&e.compositionId===t.compositionId&&e.originalCompositionId===t.originalCompositionId;function eb(e){let t=Ph(e);return[t.file,t.compositionId,t.originalCompositionId].every(r=>r===null||r.length<=Ye)?t:null}function zV(e,t){if(!t?.startsWith("."))return null;let n=[],r;try{r=document.querySelectorAll(t)}catch{return null}for(let o of r){if(o===e)return n;let i=eb(o);if(!i)return null;let s=n.find(a=>qV(a.source,i));if(s)s.count+=1;else if(n.push({source:i,count:1})>Lh)return null}return null}function gd(e,t,n,r=!1){return e.length<=t?e:(n.truncated=!0,((r&&e.startsWith("data:")?e.slice(0,e.indexOf(",")+1):"")||e).slice(0,t))}function KV(e,t){return gd(Jg(e,ha),ha,t)}function XV(e,t){let n={},r=e.style;if(!r)return n;r.length>Gn&&(t.truncated=!0);for(let o=0;o<Math.min(r.length,Gn);o+=1){let i=r.item(o);if(i.length>Ye){t.truncated=!0;continue}n[i]=gd(r.getPropertyValue(i),Ye,t,!0)}return n}function YV(e,t){let n=Array.from(e.attributes).filter(o=>o.name!=="style"),r=n.filter(o=>o.name.length<=Ye);return(r.length<n.length||r.length>Gn)&&(t.truncated=!0),r.slice(0,Gn).map(o=>[o.name,gd(o.value,Ye,t,!0)])}function JV(e,t){let n=[],r=md.has(e.localName);for(let o of e.childNodes){if(n.length>=Gn){t.truncated=!0;break}o.nodeType===Node.ELEMENT_NODE?n.push({handle:vn(o)}):o.nodeType===Node.TEXT_NODE&&!r&&n.push({text:gd(o.nodeValue??"",ha,t)})}return n}function Ua(e){let t=e.getBoundingClientRect();return{handle:vn(e),tag:e.tagName.toLowerCase().slice(0,Ye),rect:{x:t.x,y:t.y,width:t.width,height:t.height}}}var H_=e=>e&&e.length<=Ye?e:void 0;function QV(e){let t=eb(e);if(!t)return null;let n=H_(ba(e)),r={truncated:!1};return{...Ua(e),label:pd(e).slice(0,Ye),parent:e.parentElement?vn(e.parentElement):null,id:H_(e.id)??null,selector:n??null,matchesBefore:zV(e,n),source:t,locked:e.closest("[data-timeline-locked]")!==null,attributes:YV(e,r),inlineStyles:XV(e,r),text:KV(e,r),children:JV(e,r),truncated:r.truncated,textMarkup:hd(e)}}function B_(e,t){return document.elementsFromPoint(e,t).slice(0,ga).map(Ua)}function W_(e){return e.map(t=>{let n=He(t);return n?QV(n):null})}function U_(e){return e.map(t=>{let n=He(t);if(!n)return null;let r=[],o=n.parentElement;for(;o&&r.length<Bn;o=o.parentElement)r.push(vn(o));return r})}function V_(e){let t=[],n=!1;for(let r of document.querySelectorAll(e)){if(t.length===Wn)return{matches:t,truncated:!0};let o=eb(r);o?t.push({handle:vn(r),source:o}):n=!0}return{matches:t,truncated:n}}var ZV="data-composition-id";function e3(e){let t=e&&e!=="none"?e.trim().split(/\\s+/):[],n=t.pop();return n?t.length===0?`rotate(${n})`:t.length===1?`rotate${t[0].toUpperCase()}(${n})`:`rotate3d(${t.join(", ")}, ${n})`:""}function t3(e){let t=e&&e!=="none"?e.trim().split(/\\s+/):[];return t.length===0?"":`${t.length===3?"scale3d":"scale"}(${t.join(", ")})`}function n3(e,t,n){let r=n(e);if(!r||r3(e,n))return null;let o=r.transform&&r.transform!=="none"?r.transform:"",i=[e3(r.rotate),t3(r.scale),o];try{let s=new t(i.filter(Boolean).join(" "));return $_(s)?s:null}catch{return null}}function r3(e,t){let n=e.parentElement&&t(e.parentElement);return n?!!n.perspective&&n.perspective!=="none"||n.transformStyle==="preserve-3d":!1}var $_=e=>[e.m13,e.m23,e.m14,e.m24,e.m44-1].every(t=>Math.abs(t)<1e-9);function j_(e,t,n,r){let o=[],i;for(let a=e;a&&(i=r?.get(a),!(i!==void 0||(o.push(a),a.hasAttribute(ZV))));a=a.parentElement);let s=i===void 0?new t:i;for(let a=o.length-1;a>=0;a-=1){let l=o[a];if(s!==null){let c=n3(l,t,n),d=c&&s.multiply(c);s=d&&$_(d)?d:null}r?.set(l,s)}return s}var z_=60,K_=1e-4;function o3(e,t){let n=e.getComputedStyle(t);if(n.display==="none"||n.visibility==="hidden")return!1;let r=Number.parseFloat(Qu(t,n));return!(Number.isFinite(r)&&r<=.01&&!t.hasAttribute(Ft))}function Vn(e,t){let n=e.ownerDocument.defaultView;if(!n)return!0;let r=[],o=!0;for(let i=e;i;i=i.parentElement){let s=t?.get(i);if(s!==void 0){o=s;break}r.push(i)}for(let i=r.length-1;i>=0;i-=1){let s=r[i];o=o&&o3(n,s),t?.set(s,o)}return o}function yd(e,t,n){let r=e.DOMMatrix;if(!r)return null;let o=e.getComputedStyle(t);try{let i=j_(t,r,s=>s===t?o:e.getComputedStyle(s),n);return i?{matrix:i,cs:o}:null}catch{return null}}function X_(e){let t=Number.isFinite(e.a)?e.a:1,n=Number.isFinite(e.b)?e.b:0,r=Number.isFinite(e.c)?e.c:0,o=Number.isFinite(e.d)?e.d:1,i=Math.atan2(n,t)*180/Math.PI,s=t*o-n*r,a=Math.atan2(-r,o)*180/Math.PI,l=s<0&&Math.abs(a)<Math.abs(i)?a:i;return Number.isFinite(l)?l:0}function Y_(e,t,{matrix:n,cs:r}){let o=e.DOMPoint;if(!o)return null;let i=t.offsetWidth,s=t.offsetHeight,a=r.transformOrigin.split(" ").map(A=>Number.parseFloat(A)),l=Number.isFinite(a[0])?a[0]:i/2,c=Number.isFinite(a[1])?a[1]:s/2,d=(A,x)=>{let C=n.transformPoint(new o(A-l,x-c));return{x:C.x,y:C.y}},f={nw:d(0,0),ne:d(i,0),se:d(i,s),sw:d(0,s)},m=[f.nw.x,f.ne.x,f.se.x,f.sw.x],g=[f.nw.y,f.ne.y,f.se.y,f.sw.y],E=t.getBoundingClientRect(),b=E.left-Math.min(...m),S=E.top-Math.min(...g),v=A=>({x:A.x+b,y:A.y+S});return{nw:v(f.nw),ne:v(f.ne),se:v(f.se),sw:v(f.sw)}}var q_=e=>{let t=Number.parseFloat(e??"");return Number.isFinite(t)&&t>0?t:null},J_=e=>{let{x:t,y:n,width:r,height:o}=e.getBoundingClientRect();return{x:t,y:n,width:r,height:o}};function i3(e){let t=e.closest("[data-composition-file],[data-composition-src]");if(!t)return null;let{width:n,height:r}=t.getBoundingClientRect();return{width:n,height:r,declaredWidth:q_(t.getAttribute("data-width")),declaredHeight:q_(t.getAttribute("data-height"))}}function s3(e){let t=e.style?.getPropertyValue("clip-path").trim()||window.getComputedStyle(e).getPropertyValue("clip-path").trim();return t.length<=Ye?t:null}function a3(e){let{offsetWidth:t=0,offsetHeight:n=0}=e;return{width:t,height:n}}var l3=e=>e&&Object.values(e).every(t=>Number.isFinite(t.x)&&Number.isFinite(t.y))?e:null,u3=({a:e,b:t,c:n,d:r})=>t!==0||n!==0||e<0||r<0;function bd(e,t){let n=yd(window,e,t),r=n?X_(n.matrix):0,o=Math.abs(r)<K_?0:r,i=n&&u3(n.matrix)?Y_(window,e,n):null;return{rect:J_(e),angle:o,corners:l3(i),source:i3(e),clipPath:s3(e),layout:a3(e)}}var Ed=80,c3=new Set(["script","style","link","meta","base","template","br","wbr"]);function tb(e,t,n=Ed){let r=[],o=new Map,i=s=>{if(!(r.length>=n))for(let a of Array.from(s.children)){if(c3.has(a.tagName.toLowerCase())||a.hasAttribute("data-composition-id")||t.has(a))continue;let l=a;Vn(l,o)&&(r.push(l),i(l))}};return i(e),r}function Qi(e,t){let n=new Map,r=new Map,o=e.map(l=>{let c=He(l);if(!c)return null;let d=c.hasAttribute("data-hf-group")?Array.from(c.children).slice(0,Gn).map(J_):null;return{...bd(c,n),visible:Vn(c,r),members:d}}),i=t===void 0?null:He(t);if(!i)return{elements:o,children:null};let s=i.querySelectorAll("*"),a=s.length<=z_?Array.from(s,l=>bd(l,n)):[];return{elements:o,children:a}}var d3=32,Q_=8,f3=e=>Object.prototype.toString.call(e)==="[object Object]",m3=(e,t)=>f3(e)&&Object.keys(e).sort().join()===t;function Z_(e){if(!m3(e,"handles")||!Array.isArray(e.handles))return null;let{handles:t}=e;return t.length>d3?null:t.every(r=>typeof r=="string"&&Pt.test(r))?{handles:t}:null}var wn=new Map,eR=0;function p3(e,t,n){let{elements:r}=Qi(t,void 0);try{e.postMessage({v:eR,event:"geometry",at:n,elements:r})}catch{wn.delete(e)}}function h3(){Va?.unobserve(document.documentElement),$a=!1;let e=performance.timeOrigin+performance.now();try{for(let[t,n]of wn)p3(t,n,e)}catch(t){U("watchGeometry.push",t)}finally{nb()}}var Va=null,$a=!1,Zi=0;function g3(){Zi=0,wn.size&&(Va??(Va=new ResizeObserver(h3)),Va.observe(document.documentElement),$a=!0)}function nb(){wn.size&&!Zi&&!$a&&(Zi=requestAnimationFrame(g3)),!wn.size&&(Zi&&cancelAnimationFrame(Zi),$a&&Va?.unobserve(document.documentElement),Zi=0,$a=!1)}function rb(e){e?wn.delete(e):wn.clear(),nb()}var b3=()=>rb();function tR(e,{handles:t},n){if(!t.length)wn.delete(e);else if(wn.has(e)||wn.size<Q_)wn.set(e,t);else throw new Error(`at most ${Q_} ports may watch geometry`);return eR=n,window.addEventListener("pagehide",b3),nb(),{watching:t.length}}var y3=["to","from","fromTo","set"],E3=0;function nR(e){let n=e?.core?.Timeline?.prototype;if(!(!n||n._hfStamped)){n._hfStamped=!0;for(let r of y3){let o=n[r];n[r]=function(...i){let s=o.apply(this,i);return this._recent&&this._recent._hfAuthored===void 0&&(this._recent._hfAuthored=++E3),s}}}}function rR(e,t){let n;for(let r=e;r&&r!==t;r=r.parent)n=r._hfAuthored??n;return n}function sb(e,t,n){e.totalDuration?.();let r=e.getChildren?.(!1,!0,!0)??[],o=G3(e,n,t).map(l=>[l,l.ratio,l._zTime,l._act]),i=pR(r,t).map(l=>[l,l._ts]),s=new Set;for(let[l]of i)for(let c=l.parent;c&&!s.has(c);c=c.parent)s.add(c);let a=[...s].map(l=>[l,l._dur,l._tDur,l._end,l._dirty]);for(let[l]of i)l._ts=0;try{S3(e,r,t,n)}finally{for(let[l,c]of i)l._ts=c;for(let[l,c,d,f,m]of a)Object.assign(l,{_dur:c,_tDur:d,_end:f,_dirty:m})}for(let[l,c,d,f]of o)l.ratio=c,l._zTime=d,l._act=f}function S3(e,t,n,r){let o=n>=ja;e.totalTime(o?n-ja:n+ja,!0),ER(t,n,o?ja:0),e.totalTime(n,!0);let i=r??x3(t);o?i&&mR(i.owner,n-ja,n,i.version):dR(e,i,n)}function x3(e){let t=e[0]?.parent;return t?{owner:t,version:""}:void 0}function dR(e,t,n){if(t)for(let r of D3(e,t,n)){let{ratio:o,_zTime:i,_act:s}=r;r.render(0,!0,!0),Object.assign(r,{ratio:o,_zTime:i,_act:s})}}function v3(e){let t=e,[n]="_first"in t?t._first?[t._first]:[]:e.getChildren?.(!1,!0,!0)??[],r=n?.parent;return r!==void 0&&!r._initted}var oR=new WeakMap,iR=new WeakMap,w3=new Set(["duration","ease","delay","repeat","repeatDelay","yoyo","yoyoEase","repeatRefresh","stagger","overwrite","immediateRender","lazy","id","paused","reversed","callbackScope","runBackwards","data","inherit","defaults","parent"]),A3=new Set(["keyframes","startAt","transform"]),T3={scaleX:"scale",scaleY:"scale",autoAlpha:"opacity",rotate:"rotation"};function _3({startAt:e,...t}){let n=sR(t);if(e===void 0)return n;let r=e&&typeof e=="object"?sR(e):null;return n&&r&&new Set([...n,...r])}function sR(e){let t=new Set;for(let n of Object.keys(e)){if(A3.has(n))return null;!n.startsWith("on")&&!w3.has(n)&&t.add(T3[n]??n)}return t}function R3([e,t],n){let r=Number(n._ts);if(!r)return null;let[o,i]=n._repeat||r<0?[0,Number(n.totalDuration?.()??1/0)]:[e,t];return[Number(n._start)+o/Math.abs(r),i/Math.abs(r)]}function pr(e){return e.__hfReal??e}function M3(e,t){let n=pr(t),r=[Number(e._start),Number(e.totalDuration?.()??0)];for(let o=e.parent;r&&o&&o!==n;o=o.parent)r=R3(r,o);return r&&{start:r[0],end:r[0]+r[1],properties:_3(e.vars??{}),order:rR(e,n)}}function C3(e){let t=new Map;for(let n of e.getChildren?.(!0,!0,!1)??[]){let r=n,o=M3(r,e);if(o)for(let i of r.targets?.()??[])t.set(i,[...t.get(i)??[],o])}return[...t.values()].flatMap(P3)}function k3(e,t){return!e.properties||!t.properties||[...e.properties].some(n=>t.properties.has(n))}function L3(e,t){return e.order!==void 0&&t.order!==void 0&&e.order<t.order}function P3(e){let t=[];return e.sort((n,r)=>n.start-r.start),e.forEach((n,r)=>{for(let o of e.slice(r+1)){if(o.start>=n.end)break;k3(n,o)&&t.push({laterStart:o.start,sharedEnd:Math.min(n.end,o.end),earlierEnd:n.end,laterIsSet:o.end===o.start&&!L3(o,n)})}}),t}function fR(e,t){let n=iR.get(e);return n?.version!==t&&(n={version:t,spans:C3(e)},iR.set(e,n)),n.spans}var N3=1e-4;function mR(e,t,n,r){if(!(n>t))return;let o=1/0;for(let{laterStart:i,earlierEnd:s,laterIsSet:a}of fR(e,r))a&&s>t&&s<=n&&(o=Math.min(o,i));o===1/0||o>=t||(e.totalTime?.(Math.max(0,o-N3),!0),e.totalTime?.(n,!0))}function F3(e,t,n,r=""){let o=oR.get(e);oR.set(e,t);let i=o===void 0?Math.floor(t*n+1e-6):Math.ceil((t-o)*n-1e-6)-1;if(i<1)return[];let s=new Set;for(let{laterStart:a,sharedEnd:l}of fR(e,r)){let c=Math.max(1,Math.ceil((t-l)*n-1e-6)-1),d=Math.min(i,Math.floor((t-a)*n+1e-6)+1);for(let f=c;f<=d;f++)s.add(f)}return[...s].sort((a,l)=>l-a).map(a=>t-a/n)}function aR(e,t,n,r){let o=Number(e.totalTime?.());return e.totalTime?.(t,n),mR(e,o,t,r),o}function Jr(e,t,n,r,o){if(typeof e.totalTime!="function")return typeof e.seek=="function"&&e.seek(t,n),!1;let i=r?.version??"";if(o)for(let a of F3(e,t,o,i))aR(e,a,n,i);let s=aR(e,t,n,i);return t<s&&r&&dR(e,r,t),s!==t||!v3(e)?!1:(Qr(e,t,r),!0)}function Qr(e,t,n){typeof e.totalTime=="function"&&sb({totalTime:e.totalTime.bind(e),totalDuration:e.totalDuration?.bind(e),getChildren:e.getChildren?.bind(e)},t,n)}var ob=1e-6;function pR(e,t,n=[]){for(let r of e)r.startTime()>t+ob?n.push(r):r.getChildren&&r.endTime()>=t&&pR(r.getChildren(!1,!0,!0),r.time(),n);return n}function ab(e){return(e.getChildren?.(!0,!0,!0)??[]).filter(t=>{let n=t;return typeof n.getChildren=="function"||n.totalDuration?.()===0})}var lR=new WeakMap,uR=.05;function I3(e,t){let n=pr(t),r=Number(e._start);for(let o=e.parent;o&&o!==n;o=o.parent){if(o._repeat||!o._ts)return null;r=Number(o._start)+r/o._ts}return Number.isFinite(r)?r:null}function hR(e,t){let n={version:t.version,always:[],points:[]};for(let r of ab(e)){let o=r,i=typeof o.getChildren=="function"?null:I3(o,t.owner);i===null?n.always.push(r):n.points.push({at:i,mark:r})}return n.points.sort((r,o)=>r.at-o.at),n}function gR(e,t){let n=0,r=e.length;for(;n<r;){let o=n+r>>1;e[o].at<t?n=o+1:r=o}return n}function lb(e,t){let n=lR.get(t.owner);return n?.version!==t.version&&(n=hR(e,t),lR.set(t.owner,n)),n}function D3(e,t,n){let{points:r}=t.version?lb(e,t):hR(e,t),o=[];for(let i=gR(r,n-ob);i<r.length&&!(r[i].at>n+ob);i++)o.push(r[i].mark);return o}function O3(e,t){let n=t?lb(e,t):null,o=(n?[...n.always,...n.points.map(i=>i.mark)]:ab(e)).map(i=>[i,i.ratio,i._zTime,i._act]);return()=>{for(let[i,s,a,l]of o)i.ratio=s,i._zTime=a,i._act=l}}function bR({scenes:e,root:t,structureOf:n}){let r=t?[...e,t]:e,o=r.map(i=>O3(i,n(i)));return i=>{i();for(let s of r)s.totalTime&&!n(s)&&sb({totalTime:s.totalTime.bind(s),totalDuration:s.totalDuration?.bind(s),getChildren:s.getChildren?.bind(s)},Number(s.totalTime()));for(let s of o)s()}}var H3=["onStart","onComplete","onReverseComplete","onRepeat"],cR=()=>{};function ib(e,t){t(e);for(let n of e.getChildren?.(!1,!0,!0)??[])ib(n,t);e.timeline&&ib(e.timeline,t)}function yR(e){let t=[];for(let n of e)ib(pr(n),({vars:r})=>{if(r)for(let o of H3)typeof r[o]!="function"||r[o]===cR||(t.push([r,o,r[o]]),r[o]=cR)});return()=>{for(let[n,r,o]of t)n[r]=o}}function G3(e,t,n){if(!t)return ab(e);let r=lb(e,t),{points:o}=r,i=[...r.always],s=n+uR;for(let a=gR(o,n-uR);a<o.length&&!(o[a].at>s);a++)i.push(o[a].mark);return i}var Sd=2e-8,ja=.001,B3=e=>{let t=e;return typeof t?.render=="function"&&typeof t.startTime=="function"&&typeof t.paused=="function"&&typeof t.timeScale=="function"&&t.timeScale()>0&&!t.paused()};function W3(e){return e.vars?.keyframes&&(e.render(Sd,!0),e.render(-Sd,!0)),e._startAt&&e._startAt.render(Sd,!0,!0),!!(e.vars?.keyframes||e._startAt)}function ER(e,t,n){for(let r of e.filter(B3)){let o=(t-r.startTime())*r.timeScale();Math.abs(o)<1e-9&&W3(r)||o>0&&U3(r,o,n*r.timeScale())}}function U3(e,t,n){t<n&&e._startAt&&e._startAt.render(Sd,!0,!0);let r=e.getChildren?e:e.timeline;r?.getChildren&&t<=e.totalDuration()&&ER(r.getChildren(!1,!0,!0),t,n)}function SR(e){return{name:"gsap",discover:()=>{},seek:t=>{let n=e.getTimeline();if(!n)return;n.pause();let r=Math.max(0,Number(t.time)||0),o=t.suppressEvents===!0;typeof n.totalTime=="function"?(n.totalTime(r,o),sb({totalTime:n.totalTime.bind(n),totalDuration:n.totalDuration?.bind(n),getChildren:n.getChildren?.bind(n)},r)):n.seek(r,o)},pause:()=>{let t=e.getTimeline();t&&t.pause()}}}var xd=["box-sizing","width","height","min-width","min-height","max-width","max-height"],ub=["translate","rotate","transform",...xd],es=()=>window.gsap;function wR(){let e=window.__timelines;return Object.entries(e??{}).find(([n,r])=>n!=="__proxied"&&typeof r?.seek=="function")?.[1]??null}var hr=new WeakMap,qa=new Map,V3=0;function $3(e){let t=[],n=0,r="";for(let o of e.trim())n+=o==="("?1:o===")"?-1:0,/\\s/.test(o)&&n===0?(r&&t.push(r),r=""):r+=o;return r&&t.push(r),t}function xR(e,t){let[n,r]=t==="width"?["left","right"]:["top","bottom"],o=l=>Number.parseFloat(e.getPropertyValue(l))||0,i=o(`padding-${n}`)+o(`padding-${r}`)+o(`border-${n}-width`)+o(`border-${r}-width`),s=o(t)-(e.getPropertyValue("box-sizing")==="border-box"?i:0),a=e.getPropertyValue("transform-box");return a==="content-box"||a==="fill-box"?s:s+i}function j3(e,t){return e.replace(/(-?\\d*\\.?\\d+(?:e[-+]?\\d+)?)%/gi,(n,r)=>`${Number(r)*t/100}px`)}function vd(e){let t=getComputedStyle(e),n=t.getPropertyValue("translate");if(!n||n==="none")return[];let r=[xR(t,"width"),xR(t,"height")];return $3(n).map((o,i)=>i<2?j3(o,r[i]):o)}function wd(e){let t=hr.get(e);if(!t){let{style:n}=e;t={draft:++V3,inline:ub.map(r=>[r,n.getPropertyValue(r),n.getPropertyPriority(r)]),translate:vd(e)},hr.set(e,t)}return t}function Jo(e,t){let n=hr.get(e);for(let[r,o,i]of n?.inline??[])!t.includes(r)||r==="transform"&&!n?.drewTransform||(o?e.style.setProperty(r,o,i):e.style.removeProperty(r))}function Ad([e="0px",t="0px",n],r){return`calc(${e} + ${r.x}px) calc(${t} + ${r.y}px)${n?` ${n}`:""}`}function vR(e,t,n){e.style.setProperty("translate",n),t.drawnTranslate=e.style.getPropertyValue("translate")}function AR(e,t){let n=wd(e);if(t.route!=="gsap")return vR(e,n,Ad(n.translate,t));let r=es(),o=i=>Number(r?.getProperty?.(e,i))||0;n.gsapPosition??(n.gsapPosition={x:o("x"),y:o("y")}),vR(e,n,"none"),r?.set?.(e,{x:t.x,y:t.y})}function Td(e,t){let n=hr.get(e),r=["x","y"].filter(o=>Number.isFinite(t[o]));if(!(!r.length||!mt(e))){n||e.style.setProperty("translate","none");for(let o of n?.inline??[])o[0]==="translate"&&([o[1],o[2]]=["none",""]);for(let o of r)n?.gsapPosition&&(n.gsapPosition[o]=t[o])}}function q3(e){let{gsapPosition:t}=hr.get(e)??{};t&&es()?.set?.(e,{...t})}function z3(){let e=Object.values(window.__timelines??{});for(let t of e){let n=t.totalTime?.();typeof n=="number"&&(Jr(t,0,!0),Jr(t,n,!0))}}function cb(e,t){e.setProperty("box-sizing","border-box"),e.setProperty("width",`${t.width}px`),e.setProperty("height",`${t.height}px`);for(let n of["min-width","min-height"])e.setProperty(n,"0px");for(let n of["max-width","max-height"])e.setProperty(n,"none")}function TR(e,t){wd(e),cb(e.style,t)}function _R(e){let t=hr.get(e)?.gsapRotation;t!==void 0&&es()?.set?.(e,{rotation:t})}function RR(e,t){let n=wd(e);if(!t)return Jo(e,["rotate","transform"]),n.drewTransform=!1,_R(e);if(t.route==="css")return void e.style.setProperty("rotate",`${t.angle}deg`);if(t.route==="transform")return n.drewTransform=!0,void e.style.setProperty("transform",t.value);let r=es();n.gsapRotation??(n.gsapRotation=Number(r?.getProperty?.(e,"rotation"))||0),e.style.setProperty("rotate","none"),r?.set?.(e,{rotation:t.angle})}function MR(e,t){let n=wd(e);e.style.setProperty("translate","none"),es()?.set?.(e,{...t}),n.putMarkBack??(n.putMarkBack=oc(e)),n.propsSet=[...new Set([...n.propsSet??[],...Object.keys(t)])]}function K3(e,t){Jo(e,ub),t.putMarkBack?.(),t.propsSet?.length&&es()?.set?.(e,{clearProps:t.propsSet.join(",")});let n=wR();n&&(Qr(n,n.time()),CR())}function X3(e){Jo(e,["translate"]);let t=getComputedStyle(e).getPropertyValue("translate");t&&t!=="none"&&e.style.setProperty("translate","none")}function Y3(e,t){if(t.gsapPosition!==void 0)return X3(e);e.style.getPropertyValue("translate")===t.drawnTranslate&&Jo(e,["translate"])}function J3(e,t){let n=hr.get(e);return!n||"draft"in t&&t.draft!==n.draft?!1:(qa.delete(e),t.end==="clear"&&K3(e,n),t.end==="restore"&&(Jo(e,ub),q3(e),_R(e)),t.end==="keep-size"&&Y3(e,n),hr.delete(e),t.end==="restore")}function Q3(e,t){return!("rotate"in t)&&"rotate"in e?{rotate:e.rotate}:{}}function Z3(e,t){return!e.props||!t.props?{}:{props:{...t.props,values:{...e.props.values,...t.props.values}}}}function e$(e,t){return!e||"end"in e||"end"in t?t:{...t,...Q3(e,t),...Z3(e,t)}}function t$(e,t){return"end"in t?J3(e,t):(qa.set(e,e$(qa.get(e),t)),"rotate"in t&&RR(e,t.rotate??null),t.translate?AR(e,t.translate):Jo(e,["translate"]),t.size?TR(e,t.size):Jo(e,xd),t.props&&(wR()?.seek(t.props.seconds),MR(e,t.props.values)),!1)}function n$(e,t){"rotate"in t&&t.rotate&&RR(e,t.rotate),t.translate&&AR(e,t.translate),t.size&&TR(e,t.size),t.props&&MR(e,t.props.values)}function CR(){for(let[e,t]of qa)e.isConnected&&!("end"in t)?n$(e,t):qa.delete(e)}function r$(){z3(),CR()}function ts(e){let t=0,n=!1,r={};for(let o of e){let i=He(o.handle);if(!mt(i))continue;n=t$(i,o)||n,t++;let s=hr.get(i);s&&(r[o.handle]=s.draft)}return n&&r$(),{drawn:t,drafts:r}}var o$=new Set(["x","y","z","rotation","rotationX","rotationY","rotationZ","transformPerspective","scale","scaleX","scaleY","opacity","width","height"]),kR=e=>Object.prototype.toString.call(e)==="[object Object]";function db(e){if(!kR(e)||Object.keys(e).sort().join()!=="handle,props")return null;let{handle:t,props:n}=e;if(typeof t!="string"||!Pt.test(t)||!kR(n))return null;let r=Object.entries(n);return r.every(([i,s])=>o$.has(i)&&typeof s=="number"&&Number.isFinite(s))&&r.length>0?{handle:t,props:n}:null}function LR({handle:e,props:t,drafts:n}){n&&ts(n);let r=He(e),o=window.gsap;return!r||typeof o?.set!="function"?{applied:!1}:(o.set(r,{...t}),Td(r,t),{applied:!0})}var fb="3.15.0",FR="https://cdn.jsdelivr.net/npm",IR="hyperframes-gsap-base-url",DR="data-hf-gsap-plugin",OR="hf-no-path-tween",HR=e=>/motionPath["\']?\\s*[:{]/.test(e),i$=e=>URL.canParse(e,"http://localhost/")?new URL(e,"http://localhost/").pathname:null;function GR(e){return/\\/gsap(-\\d+(\\.\\d+)*)?(\\.min)?\\.js$/i.test(i$(e)??"")}function s$(e){let t=e.split(/[?#]/,1)[0];return`${t.slice(0,t.lastIndexOf("/")+1)}MotionPathPlugin.min.js`}function a$(e){return e==="localhost"||e==="[::1]"||/^127\\.\\d+\\.\\d+\\.\\d+$/.test(e)}function l$(e){let t=e?.trim();if(!t)return FR;if(!/^https?:\\/\\//i.test(t)||!URL.canParse(t)||/[?#]/.test(t))throw new Error("GSAP base URL must be an absolute HTTP(S) URL without a query or fragment");let n=new URL(t);if(n.username||n.password)throw new Error("GSAP base URL must not contain credentials");if(n.protocol==="http:"&&!a$(n.hostname))throw new Error("GSAP base URL must use HTTPS unless it points at this machine");return n.href.replace(/\\/+$/,"")}function u$(e){let t=e.trim();if(!/^\\/(?![/\\\\])/.test(t)||/[?#\\\\]/.test(t))throw new Error("GSAP local root must be a same-origin path such as /vendor/npm");let n="http://local.invalid",r=new URL(t,n),o=r.pathname.replace(/\\/+$/,"");if(r.origin!==n||!o)throw new Error("GSAP local root must be a same-origin path such as /vendor/npm");return o}function c$(e,t){let n=e&&/^\\d+(\\.\\d+)*$/.test(e)?e:fb;if(t?.trim().startsWith("/")){let r=u$(t);return`${n===fb?r:FR}/gsap@${n}/dist/`}return`${l$(t)}/gsap@${n}/dist/`}function PR(e,t){return`${c$(e,t)}MotionPathPlugin.min.js`}var NR=e=>URL.canParse(e)?new URL(e).origin:"null";function BR(e){let t=NR(e.documentUrl),n=e.mirror?.trim();if(n?.startsWith("/"))return t==="null"?null:new URL(PR(fb,n),t).href;let r=e.version??e.gsapFile?.match(/gsap@([\\d.]+)/)?.[1];if(n)return PR(r,n);if(!e.gsapFile||!URL.canParse(e.gsapFile,e.baseUrl))return null;let o=new URL(s$(e.gsapFile),e.baseUrl).href;return e.pageOwned||t!=="null"&&NR(o)===t?o:null}var pb="data-composition-id",d$="data-composition-src",f$=`[${pb}]`,Lae=`[${d$}]`,hb="style",WR="script",gb=\'link[rel="stylesheet"], link[rel="preconnect"]\',m$=new Set(["","application/ecmascript","application/javascript","application/x-ecmascript","application/x-javascript","text/ecmascript","text/javascript","text/javascript1.0","text/javascript1.1","text/javascript1.2","text/javascript1.3","text/javascript1.4","text/javascript1.5","text/jscript","text/livescript","text/x-ecmascript","text/x-javascript"]),p$=e=>(e.getAttribute("type")||"").trim().toLowerCase();function UR(e){let t=p$(e);return t==="module"||t==="importmap"?!0:m$.has(t)&&e.getAttribute("nomodule")===null}function mb(e){return Zr(e?.querySelectorAll(WR)).filter(t=>!UR(t))}function bb(e){return Zr(e?.querySelectorAll(WR)).filter(UR)}function VR(e){return[...Zr(e.querySelectorAll(`${hb}, ${gb}`)),...bb(e)]}function Zr(e){return e?Array.from(e):[]}function $R(e){let{contentNode:t,head:n,documentElement:r,hasTemplate:o,compositionId:i}=e,s=Zr(t.querySelectorAll(f$)),a=i?s.find(f=>f.getAttribute(pb)===i)??null:s[0]??null,l=(a??s[0])?.getAttribute(pb)?.trim()||"",c=o?null:n??null,d=a?mb(a):[];return{innerRoot:a,authoredCompositionId:i||l||null,scriptCompositionId:l||i||null,authoredRootId:a?.getAttribute("id")?.trim()||null,styleSources:[...Zr(c?.querySelectorAll(hb)),...Zr(t.querySelectorAll(hb))],scriptSources:[...bb(c),...bb(t)],linkSources:[...Zr(n?.querySelectorAll(gb)),...Zr(t.querySelectorAll(gb))],inertScriptsOutsideRoot:[...mb(c),...a?mb(t).filter(f=>!d.includes(f)):[]],variableDefaultCarriers:[r,a].filter(f=>f!=null)}}function jR(e,t){let n=t[0]?.ownerDocument.querySelector("[data-composition-id]"),r=n&&!t.includes(n)?n.getAttribute("data-composition-id"):null,o=r?e.get(r):void 0;r&&o&&e.set(r,o+1)}var yb="text/hf-after-fonts",zR=`${yb}+module`,KR=`script[type="${yb}"], script[type="${zR}"]`,XR="__hfAfterFontsClaimed",_d="data-hf-inlined-src";var YR=`[defer][src], [defer][${_d}]`;function Rd(e){let t=e.getAttribute("type");return t===yb?null:t===zR?"module":t}function h$(e){let t=e.getAttribute("type")??"",n=e.tagName.toLowerCase()==="link"?t.split(";")[0].trim():t;if(n!==""&&n.toLowerCase()!=="text/css")return;let r=(e.getAttribute("media")??"").trim().toLowerCase();return JSON.stringify([r==="all"?"":r,e.getAttribute("title")??""])}var Iae=JSON.stringify(["",""]);function qR(e){return JSON.stringify([e.getAttribute("href"),(e.getAttribute("rel")??"").trim().toLowerCase(),h$(e)??e.getAttribute("type"),e.hasAttribute("disabled")])}function JR(e,t){let n=qR(t);return[...e.querySelectorAll("link[href]")].some(r=>!r.closest("noscript")&&qR(r)===n)}var Eb=[{name:"data-hf-studio-path-offset",value:"true"},{name:"data-hf-studio-box-size",value:"true"},{name:"data-hf-studio-rotation",value:"true"},{name:"data-hf-studio-motion",value:null}],QR="__hfStudioSeekReapplyStarted",Oae=Eb.map(({name:e,value:t})=>t===null?n=>new RegExp(`\\\\s${e}\\\\s*=`,"i").test(n):n=>[...n.matchAll(new RegExp(`\\\\s${e}\\\\s*=\\\\s*(["\']?)([^"\'\\\\s/>]*)\\\\1`,"gi"))].some(r=>r[2]===t));var Sb=e=>e.startsWith("data-hf-studio-motion");var g$=64,b$=2e3,y$=256,ZR=512,E$=2e5,S$=/^[^\\s"\'>/=]{1,256}$/,x$="[id], [data-hf-id]",v$=new Set(["class","style","data-start","data-end","data-duration","data-track-index","data-media-start","data-playback-start","data-playback-rate","data-volume","data-audio-muted","data-hidden","data-label","data-timeline-label","data-width","data-height","data-x","data-y","data-hf-group"]),w$=new Set(Eb.map(({name:e})=>e)),A$=e=>e.startsWith("data-hf-studio-")&&!Sb(e),eM=e=>v$.has(e)||A$(e),T$=e=>!Sb(e)&&(eM(e)||e==="loading"||e.startsWith("data-")),_$=e=>e.some(([,,t])=>t.some(([n])=>w$.has(n)))&&window[QR]!==!0,xb=(e,t)=>Object.prototype.toString.call(e)==="[object Object]"&&Object.keys(e).sort().join()===t;function R$(e){if(!Array.isArray(e)||e.length!==2)return null;let[t,n]=e;return typeof t=="string"&&S$.test(t)&&typeof n=="string"&&n.length<=E$?[t,n]:null}function M$(e){if(!xb(e,"attributes,key"))return null;let{key:t,attributes:n}=e;if(typeof t!="string"||t.length>ZR||!/^(hf|id):./.test(t)||!Array.isArray(n)||n.length>y$)return null;let r=n.map(R$);return r.every(Boolean)?{key:t,attributes:r}:null}var C$=e=>e===null||typeof e=="string"&&e.length>0&&e.length<=ZR;function k$(e){if(!xb(e,"elements,file"))return null;let{file:t,elements:n}=e;if(!C$(t)||!Array.isArray(n)||!n.length)return null;let r=n.map(M$);return r.every(Boolean)?{file:t,elements:r}:null}function vb(e){if(!Array.isArray(e)||e.length>g$)return null;let t=e.map(k$);return t.every(Boolean)&&t.reduce((r,o)=>r+o.elements.length,0)<=b$?t:null}function wb(e){if(!xb(e,"scopes,scripted,time"))return null;let{scripted:t,time:n}=e;if(typeof t!="boolean"||typeof n!="number"||!Number.isFinite(n)||n<0)return null;let r=vb(e.scopes);return r?.length?{scopes:r,scripted:t,time:n}:null}function L$(e){let t=e.getAttribute("data-hf-id");if(t)return`hf:${t}`;let n=e.getAttribute("id");return n?`id:${n}`:null}function P$(e){let t=new Map;for(let n of e.querySelectorAll(x$)){let r=L$(n);if(r){if(t.has(r))return null;t.set(r,n)}}return t}function N$(e){return e===null?[document]:Array.from(document.querySelectorAll("[data-composition-file]")).filter(t=>t.getAttribute("data-composition-file")===e)}function F$(e,t){let n=Xr(e);return!n||n.lut&&n.lut.src!==Xr(t)?.lut?.src?null:$T(n)}function I$(e,t){let n=[];for(let[r,o]of t){let i=r===dr?F$(o,e.getAttribute(dr)):eM(r)?o:null;if(i===null)return null;n.push([r,i])}return n}function D$(e,t,n){let r=P$(e);if(!r)return!1;for(let{key:o,attributes:i}of t){let s=r.get(o);if(!s||s.hasAttribute("data-hf-inner-root"))return!1;let a=new Set(i.map(([f])=>f)),l=s.getAttributeNames().filter(f=>!a.has(f)&&!FA(s,f)),c=i.filter(([f,m])=>s.getAttribute(f)!==m),d=I$(s,c);if(!l.every(T$)||!d)return!1;n.push([s,l,d])}return!0}function Ab(e){let t=[];for(let{file:n,elements:r}of e){let o=N$(n);if(!o.length||!o.every(i=>D$(i,r,t)))return null}return _$(t)?null:t}function Tb(e){for(let[t,n,r]of e){for(let o of n)t.removeAttribute(o);for(let[o,i]of r)t.setAttribute(o,i)}}function O$(e,t){let n=()=>{let r=e.__player?.isPlaying?.()===!0;e.__player?.seek?.(t),e.__hfForceTimelineRebind?.(),e.__hfStudioManualEditsApply?.(),r&&e.__player?.play?.()};e.__hfSuppressSceneMutations?e.__hfSuppressSceneMutations(n):n()}function tM({scopes:e,scripted:t,time:n}){let r=window,o=Ab(e);return!o||typeof r.__player?.seek!="function"?"refused":t&&o.some(([i])=>"_gsap"in i)?"gsap-parsed":(Tb(o),O$(r,n),"applied")}var rM=new Set(["data-start","data-end","data-duration","data-track-index","data-media-start","data-playback-start","data-playback-rate"]);function H$(e,t){let n=new Map,r=new Set;for(let o of e.querySelectorAll("[data-hf-id], [id]")){let i=sM(o)===t?fM(o):null;if(i!==null&&(o.hasAttribute("data-hf-inner-root")&&r.add(i),!r.has(i))){if(n.has(i))return null;n.set(i,o)}}return{live:n,rewritten:r}}function _b(e,t,n){let r=H$(e,t);if(!r)return null;let{live:o,rewritten:i}=r,s=[];for(let[a,l]of n){let c=o.get(a);if(!c&&i.has(a))continue;if(!c)return null;let d=l.filter(([f,m])=>c.getAttribute(f)!==m);d.length>0&&s.push([c,d])}return s}var Rb=e=>{for(let[t,n]of e)Pv(t,n)},G$=new Set(["css","startAt","keyframes"]);function Mb(e){return!e||typeof e!="object"?[]:Object.entries(e).flatMap(([t,n])=>[t.replace(/[A-Z]/g,r=>`-${r.toLowerCase()}`),...G$.has(t)||/^\\d|%$/.test(t)?Mb(n):[]])}function oM(e){return(e.targets?.()??[]).filter(t=>!!(t?.style&&t.nodeType))}function iM(e,t){return(e.getChildren?.(!1)??[]).flatMap(n=>t.has(n)?[]:n.getChildren?iM(n,t):[n])}function sM(e){return e.parentElement?.closest("[data-composition-file]")?.getAttribute("data-composition-file")??null}function Md(e,t,n){let r=e.get(t)??new Set;for(let o of n)r.add(o);e.set(t,r)}function B$(e,t,n,r=[]){let o=new Map,i=e.__timelines??{},s=new Set(Object.entries(i).flatMap(([a,l])=>n.includes(a)?[]:[l]));for(let a of n)try{for(let l of iM(i[a]??{},s)){let c=Mb(l.vars);for(let d of oM(l))Md(o,d,c)}}catch{}U$(t,n,s,o),V$(t,n,o);for(let a of r)try{for(let l of t.querySelectorAll(a.selector))Md(o,l,a.props)}catch{}return o}function W$(e){let t=new Set;for(let n of e)try{for(let r of n?.getChildren?.(!0)??[])for(let o of oM(r))t.add(o)}catch{}return t}function Cb(e,t){return e.querySelectorAll(`[data-composition-id="${ur(t)}"]`)[0]}function kb(e,t){return t.map(r=>Cb(e,r)).find(Boolean)?.closest("[data-composition-file]")?.getAttribute("data-composition-file")??null}function U$(e,t,n,r){let o=W$(n),i=new Set(t.map(s=>Cb(e,s)));i.delete(void 0);for(let s of i)for(let a of s?[s,...s.querySelectorAll("*")]:[])r.has(a)||o.has(a)||!("_gsap"in a)||(a===s||i.has(a.parentElement?.closest("[data-composition-id]")))&&r.set(a,new Set)}var Cd=new WeakMap;function aM(e,t){let n=Cd.get(e.ownerDocument)??new Map;Cd.set(e.ownerDocument,n),Md(n,e,Mb(t))}function V$(e,t,n){let r=new Set(t.map(o=>Cb(e,o)));for(let[o,i]of Cd.get(e)??[])!r.has(o)&&!r.has(o.parentElement?.closest("[data-composition-id]"))||Md(n,o,i)}function $$(e){for(let t of e.keys())Cd.get(t.ownerDocument)?.delete(t)}function j$(e){return e.includes("gsap.timeline")||e.includes("__timelines")||e.includes(".to(")||e.includes(".set(")}function Lb(e){let t=[];for(let n of e.querySelectorAll("script:not([src])"))j$(n.textContent||"")&&t.push(n);return t}function q$(e){return[...e.matchAll(/__timelines\\s*\\[\\s*["\'`]([^"\'`]+)["\'`]\\s*\\]/g)].map(t=>t[1]).filter(t=>t!=="__proxied")}function Pb(e,t){return e.filter(n=>{let r=n.textContent||"";return t.some(o=>r.includes(`__timelines["${o}"]`)||r.includes(`__timelines[\'${o}\']`))})}function z$(e,t){let n=e.__timelines;return n?t.every(r=>n[r]!=null):!1}function K$(e,t,n){if(e.transform=t?.transform??"",!!t)for(let r of["translate","rotate","scale",...n])r!=="opacity"&&e.setProperty(r,t.getPropertyValue(r),t.getPropertyPriority(r))}function Nb(e,t){let n=e.__player?.isPlaying?.()===!0;e.__player?.seek?.(t),e.__hfForceTimelineRebind?.(),e.__hfStudioManualEditsApply?.(),n&&e.__player?.play?.()}var X$=e=>e.getAttribute("src")??e.getAttribute(_d);function Y$(e){for(let t of e.querySelectorAll(`script[src], script[${_d}]`)){let n=X$(t);if(n&&GR(n))return n}return null}var J$=e=>e.head.querySelector(`meta[name="${IR}"]`)?.content;function lM(e,t,n=!0){return BR({gsapFile:Y$(e),mirror:J$(e),version:t,documentUrl:e.URL,baseUrl:e.baseURI,pageOwned:n})}function nM(e,t){try{return e.__hfSuppressSceneMutations?e.__hfSuppressSceneMutations(t):t(),!0}catch(n){return globalThis.console.error("[hyperframes] GSAP soft reload threw; a full reload follows",n),!1}}function Q$(e,t){let n=e.__timelines;if(n)for(let r of t){let o=n[r];if(o){try{o.clear?.(),o.kill?.()}catch{}delete n[r]}}}function Z$(e,t,n){let r=[...t.keys()];if(r.length===0||!e.gsap?.set)return;let o=r.map(i=>[i,i.style.cssText]);e.gsap.set(r,{clearProps:"all"});for(let[i,s]of o){let a=i.style;a.cssText=s;let l=n.get(i)??null;K$(a,l,t.get(i));let c=l?l.opacity:Yc(i);c!==null&&Jc(a,c)}}function uM(e,t,n,r){if(e.__hfMotionPathWaiters)return void e.__hfMotionPathWaiters.push([n,r]);let o=[[n,r]];e.__hfMotionPathWaiters=o;let i=l=>{e.__hfMotionPathWaiters=void 0;for(let[c,d]of o)(l?c:d)()},s=lM(t,e.gsap?.version);if(!s)return i(!1);let a=t.createElement("script");a.src=s,a.setAttribute(DR,""),a.onload=()=>i(!!e.MotionPathPlugin),a.onerror=()=>i(!1),t.head.appendChild(a)}function e5(e,t,n){if(!n||!e.gsap||!e.__hfForceTimelineRebind)return null;let r=q$(n);if(r.length===0)return null;let o=Lb(t);if(o.length===0)return null;let i=Pb(o,r);return o.length>1&&i.length===0?null:{targetKeys:r,staleScripts:i}}function t5(e,t,n,r){let o=new Map;for(let i of t.keys()){let s=n.authoredStyle(i,sM(i),r);if(s===void 0)return null;let a=s===null?null:e.createElement("div");a?.setAttribute("style",s),o.set(i,a?.style??null)}return o}function kd(e=window){return(e.__hfSwapsWaiting??0)>0}function cM(e=window,t=document){if(e.MotionPathPlugin||e.__hfMotionPathWaiters||!e.gsap||t.querySelector(`meta[name="${OR}"]`)||!lM(t,e.gsap.version,!1))return;uM(e,t,()=>e.MotionPathPlugin&&e.gsap?.registerPlugin?.(e.MotionPathPlugin),()=>{})}function n5(e,t,n){e.MotionPathPlugin&&e.gsap?.registerPlugin&&e.gsap.registerPlugin(e.MotionPathPlugin);let r=t.createElement("script");r.textContent=`(function(){${n}\n})();`;let o=t.body.querySelectorAll("*").length+1;return t.body.appendChild(r),t.body.querySelectorAll("*").length>o}function r5(e,t){let n=e.__hfTimelineGenerations??(e.__hfTimelineGenerations=new Map),r=t.map(o=>[o,(n.get(o)??0)+1]);for(let[o,i]of r)n.set(o,i);return()=>r.every(([o,i])=>n.get(o)===i)}function o5(e,t,n){let{script:r}=n,o=e5(e,t,r);if(!o)return"cannot-soft-reload";let{targetKeys:i,staleScripts:s}=o,a=n.time??e.__player?.getTime?.()??0,l=B$(e,t,i,n.sets),c=kb(t,i),d=t5(t,l,n,c);if(!d)return"cannot-soft-reload";let f=n.timing?_b(t,c,n.timing):[];if(f===null||!nM(e,()=>{n.restorePlan&&Tb(n.restorePlan),Rb(f)}))return"cannot-soft-reload";let m=r5(e,i),g=b=>{let S=!1;return nM(e,()=>{Q$(e,i),Z$(e,l,d),$$(l);for(let A of s)A.remove();S=n5(e,t,r),Nb(e,b)})&&!S};return!HR(r)||e.MotionPathPlugin||!e.gsap?g(a)?z$(e,i)?"applied":"verify-failed":"cannot-soft-reload":(e.__hfSwapsWaiting=(e.__hfSwapsWaiting??0)+1,new Promise(b=>{let S=v=>{e.__hfSwapsWaiting=(e.__hfSwapsWaiting??1)-1,b(v)};uM(e,t,()=>{if(!m())return S("superseded");let v=e.__player?.getTime?.()??a;S(g(v)?"applied":"cannot-soft-reload")},()=>S(m()?"cannot-soft-reload":"superseded"))}))}var i5=1e6,s5=1e3,a5=64,l5=2e3,u5=1e4,dM=512,c5=16384,d5=1e4,f5=64,Ld=e=>Object.prototype.toString.call(e)==="[object Object]",Qo=(e,t)=>typeof e=="string"&&e.length<=t;function m5(e){if(!Ld(e)||Object.keys(e).sort().join()!=="props,selector")return null;let{selector:t,props:n}=e;return!Qo(t,l5)||t.length===0||!Array.isArray(n)||n.length>a5?null:n.every(r=>Qo(r,64))?{selector:t,props:n}:null}var p5=e=>Array.isArray(e)&&e.length===2&&Qo(e[0],dM)&&/^(hf:|#)./.test(e[0])&&Qo(e[1],c5),h5=e=>Array.isArray(e)&&e.length===2&&rM.has(e[0])&&Qo(e[1],f5),g5=e=>Array.isArray(e)&&e.length===2&&Qo(e[0],dM)&&/^(hf:|#)./.test(e[0])&&Array.isArray(e[1])&&e[1].length<=rM.size&&e[1].every(h5);function Fb(e){return Array.isArray(e)&&e.length<=d5&&e.every(g5)?e:null}function Ib(e){if(!Ld(e)||Object.keys(e).sort().join()!=="authored,restore,script,sets,time,timing")return null;let{script:n,time:r,sets:o,authored:i}=e,s=Fb(e.timing),a=vb(e.restore);if(!s||!a||!Qo(n,i5)||n.length===0||typeof r!="number"||!Number.isFinite(r)||r<0||!Array.isArray(o)||o.length>s5||!Array.isArray(i)||i.length>u5)return null;let l=o.map(m5);return!l.every(Boolean)||!i.every(p5)?null:{script:n,time:r,sets:l,authored:i,timing:s,restore:a}}function fM(e){let t=e.getAttribute("data-hf-id");return t?`hf:${t}`:e.id?`#${e.id}`:null}async function Db(e){let t=new Map(e.authored),n=Ab(e.restore);return n?{result:await o5(window,document,{script:e.script,time:e.time,sets:e.sets,timing:e.timing,restorePlan:n,authoredStyle:(o,i,s)=>{if(i!==s)return;let a=fM(o);return a===null?null:t.get(a)??null}})}:{result:"cannot-soft-reload"}}function mM(e){if(!Ld(e)||!("rerun"in e))return wb(e);let{rerun:t,...n}=e,r=wb(n);if(!r)return null;let o=b5(t,r);return o?{...r,rerun:o}:r}function b5(e,t){if(!Ld(e)||Object.keys(e).sort().join()!=="authored,script,sets,timing")return null;let n=Ib({...e,time:t.time,restore:t.scopes});return n&&{script:n.script,sets:n.sets,authored:n.authored,timing:n.timing}}async function pM(e){let t=tM(e);if(t!=="gsap-parsed"||!e.rerun)return{applied:t==="applied",reran:!1};let{result:n}=await Db({...e.rerun,time:e.time,restore:e.scopes});return{applied:n!=="cannot-soft-reload",reran:n==="applied"||n==="verify-failed"}}var y5=e=>Object.prototype.toString.call(e)==="[object Object]";function Pd(e){if(!y5(e))return null;let{handle:t,end:n,draft:r}=e;if(typeof t!="string"||!Pt.test(t))return null;let o=Object.keys(e).sort().join();return o==="end,handle"?n==="keep"||n==="restore"||n==="clear"?{handle:t,end:n}:null:o!=="draft,end,handle"||!Number.isSafeInteger(r)||r<1?null:n==="keep"||n==="restore"||n==="keep-size"||n==="clear"?{handle:t,end:n,draft:r}:null}var hM=["x","y","rotation","rotationX","rotationY","rotationZ","z","transformPerspective","scaleX","scaleY","scale","opacity"],E5=new Set([...hM,"width","height"]);function S5(e,t){if(!e.targets)return!1;for(let n of e.targets())if(n===t||t.id&&n.id===t.id)return!0;return!1}function x5(e,t){return e?t.some(n=>Object.prototype.hasOwnProperty.call(e,n)):!1}function v5(e,t){let n=e?.keyframes;return!n||typeof n!="object"?!1:!Array.isArray(n)&&t.some(o=>Object.prototype.hasOwnProperty.call(n,o))?!0:(Array.isArray(n)?n:Object.values(n)).some(o=>o!=null&&typeof o=="object"&&t.some(i=>Object.prototype.hasOwnProperty.call(o,i)))}var gM=e=>typeof e.duration=="function"?e.duration():0,w5=(e,t)=>gM(e)>0==(t==="keyframe");function A5(e,t){if(typeof t.time!="function")return!1;let n=t.time(),r=typeof e.startTime=="function"?e.startTime():0;return n>=r-.001&&n<=r+gM(e)+.001}var T5=(e,t,n)=>t==="set"?x5(e,n):v5(e,n);function _5(e,t){return(t?[t]:Object.keys(e)).map(r=>e[r]).filter(r=>typeof r?.getChildren=="function")}function R5(e,t,n,r){let o=e.timelines?e.document?.querySelector(t):null;if(!e.timelines||!o)return[];let i=[];for(let s of _5(e.timelines,r))for(let a of s.getChildren(!0))a.vars&&S5(a,o)&&w5(a,n)&&i.push({tween:a,timeline:s});return i}function M5(e,t,n,r,o){let i=R5(e,t,n,r);return(o&&o.length>0?i.find(({tween:a})=>T5(a.vars,n,o)):n==="keyframe"?i.find(({tween:a,timeline:l})=>A5(a,l)):void 0)??i[0]??null}function C5(e){let t={};for(let[n,r]of Object.entries(e)){if(typeof r!="number"||!Number.isFinite(r))return null;t[n]=r}return Object.keys(t).length>0?t:null}function k5(e,t,n){let r=e.document?.querySelector(t)??null,o=C5(n);return typeof e.gsap?.set!="function"||!r||!o?null:(e.gsap.set(r,o),Td(r,o),aM(r,o),r)}function L5(e){return e.length===0?!1:e.every(t=>!!t&&typeof t=="object"&&Object.values(t).every(n=>typeof n=="number"&&Number.isFinite(n)))}function P5(e,t){let n=e.vars;if(!n||"motionPath"in n)return!1;let r=!1;for(let o of hM){let i=t[o];if(i!==void 0){if(typeof i!="number"||!Number.isFinite(i)||typeof n[o]=="string")return!1;n[o]=i,r=!0}}return r}function N5(e,t){let n=e.vars;return!n||"motionPath"in n||!Array.isArray(n.keyframes)||!L5(t)?!1:(n.keyframes=t.map(r=>({...r})),!0)}function F5(e,t,n){let r={};for(let[i,s]of Object.entries(e))r[i]={...s};let o=null;for(let i of Object.keys(r)){let s=parseFloat(i);if(Number.isFinite(s)&&Math.abs(s-t)<.05){o=i;break}}return o??(o=`${t}%`),r[o]={...r[o]??{},...n},r}var I5=e=>!!e.vars&&typeof e.startTime=="function"&&typeof e.kill=="function"&&typeof e.parent?.to=="function";function D5(e){let t=e.keyframes;return"motionPath"in e||!t||typeof t!="object"||Array.isArray(t)?null:t}var O5=e=>Object.values(e).every(t=>typeof t=="number"&&Number.isFinite(t));function H5(e,t,n){if(!I5(e)||!O5(n))return null;let r=D5(e.vars),o=e.targets?.();if(!r||!o||o.length===0)return null;let i=F5(r,t,n),s=e.startTime(),a=e.parent;e.kill();let l=new Set(a.getChildren?.(!1));return a.to(o,{...e.vars,keyframes:i},s),a.getChildren?.(!1).find(c=>!l.has(c))??null}function G5(e){if(e.kind==="set")return Object.keys(e.props).filter(t=>e.props[t]!==void 0);if(e.kind==="keyframe-rebuild")return Object.keys(e.props)}function B5(e){return e.kind==="set"||e.kind==="global-set"?e.props.opacity!==void 0:e.kind==="keyframes"?e.keyframes.some(t=>"opacity"in t):"opacity"in e.props}function W5(e){for(let t of e.targets?.()??[]){let n=t;if(!n?.style||typeof n.getAttribute!="function")continue;let r=Yc(n);r!==null&&Jc(n.style,r)}}function U5(e,t){return t.kind==="set"?P5(e,t.props)?e:null:t.kind==="keyframes"?N5(e,t.keyframes)?e:null:t.kind==="keyframe-rebuild"?H5(e,t.pct,t.props):null}var bM=e=>{let t=e.parent?.time?.();return!(typeof t=="number"&&t>=(e.startTime?.()??0))||!!e._initted};function V5(e){for(let t of e){let n=t.parent,r=n?.totalTime?.();n&&typeof r=="number"&&!bM(t)&&Qr(n,r)}}function $5(e){let t=[];for(let n=e.parent;n;n=n.parent)t.push(n);return t}function j5(e,t){let n=e.player,r=typeof n?.getTime=="function"?n.getTime():typeof t.time=="function"?t.time():0;n?.seek?.(Number.isFinite(r)?r:0)}function q5(e,t,n,r,o=!1,i=[]){try{let s=n.kind==="set"?"set":"keyframe",a=M5(e,t,s,r,G5(n));if(!a)return!1;let{tween:l,timeline:c}=a;B5(n)&&W5(l);let d=U5(l,n);return d?(i.push(d),n.kind!=="keyframe-rebuild"&&l.invalidate?.(),vv($5(d)),o||j5(e,c),!0):!1}catch{return!1}}var yM=64,z5=64,K5=2e3;function X5(e){for(let t=e.length-1;t>=0;t--)if(e[t].change.kind!=="global-set")return t;return-1}var za=e=>Object.prototype.toString.call(e)==="[object Object]";function Ob(e){if(!za(e))return null;let t=Object.entries(e);return t.every(([r,o])=>E5.has(r)&&typeof o=="number"&&Number.isFinite(o))&&t.length>0?e:null}var Y5={set:"kind,props","global-set":"kind,props","keyframe-rebuild":"kind,pct,props",keyframes:"keyframes,kind"};function J5(e){if(!Array.isArray(e)||e.length===0||e.length>z5)return null;let t=e.map(Ob);return t.every(Boolean)?{kind:"keyframes",keyframes:t}:null}function Q5(e,t){let n=Ob(t),r=typeof e=="number"&&e>=0&&e<=100;return n&&r?{kind:"keyframe-rebuild",pct:e,props:n}:null}function Z5(e){if(!za(e)||typeof e.kind!="string")return null;let t=e.kind;if(Object.keys(e).sort().join()!==Y5[t])return null;if(t==="keyframes")return J5(e.keyframes);if(t==="keyframe-rebuild")return Q5(e.pct,e.props);let n=Ob(e.props);return n?{kind:t,props:n}:null}function ej(e){if(e===void 0)return[];if(!Array.isArray(e)||e.length>yM)return null;let t=e.map(Pd);return t.includes(null)?null:t}function tj(e){if(!za(e)||Object.keys(e).sort().join()!=="patches,seek")return null;let{patches:t,seek:n}=e;if(typeof n!="boolean"||!Array.isArray(t)||t.length===0||t.length>yM)return null;let r=[];for(let o of t){if(!za(o)||Object.keys(o).sort().join()!=="change,selector")return null;let{selector:i}=o,s=Z5(o.change);if(!(typeof i=="string"&&i.length>0&&i.length<=K5)||!s)return null;r.push({selector:i,change:s})}return{patches:r,seek:n}}function EM(e){if(!za(e))return null;let{endsDrafts:t,...n}=e,r=tj(n),o=ej(t);return!r||!o?null:o.length?{...r,endsDrafts:o}:r}function SM({patches:e,seek:t,endsDrafts:n}){let r=window,o={timelines:r.__timelines,document,gsap:r.gsap,player:r.__player};if(kd())return{patched:!1};let i=X5(e),s=[],a=e.find(({selector:d,change:f},m)=>f.kind==="global-set"?k5(o,d,f.props)===null:!q5(o,d,f,void 0,!(t&&m===i),s));t&&V5(s);let l=!t||s.every(bM),c=a===void 0&&l;return c&&n&&ts(n),{patched:c}}var nj=256,rj=512,oj=256,ij=2048,sj=5e7,aj=6e4,lj=500,Hb=e=>Object.prototype.toString.call(e)==="[object Object]",xM=(e,t,n)=>Array.isArray(e)&&e.length<=t&&e.every(r=>typeof r=="string"&&r.length<=n);function uj(e,t){let n=e.querySelector(`meta[name="${In}"]`);if(!n)return;let r;try{r=JSON.parse(n.content)}catch{return}for(let o of t){let i=e.querySelectorAll(`[data-composition-file="${ur(o)}"]`);i.length===0&&o.endsWith(".html")&&(r.shared="");for(let s of i){let a=s.closest(`[${yt}]`)?.getAttribute(yt);a&&a in r.scenes&&(r.scenes[a]="")}}n.content=JSON.stringify(r)}function vM(e){return!Hb(e)||Object.keys(e).join()!=="names"?null:xM(e.names,nj,rj)?{names:e.names}:null}function wM(e){return!Hb(e)||Object.keys(e).join()!=="files"?null:xM(e.files,oj,ij)?{files:e.files}:null}function AM(e){if(!Hb(e)||Object.keys(e).sort().join()!=="html,timeoutMs")return null;let{html:t,timeoutMs:n}=e;return typeof t!="string"||t.length===0||t.length>sj?null:typeof n=="number"&&n>0&&n<=aj?{html:t,timeoutMs:n}:null}async function TM({names:e}){let t=window.__hfHoldScenes;return typeof t!="function"?{held:!1}:(await t(e),{held:!0})}function _M({files:e}){return uj(document,e),{marked:!0}}async function RM({html:e,timeoutMs:t}){let n=window.__hfSwapScenes;if(typeof n!="function")return{swapped:!1,reason:"the preview cannot swap scenes"};let r=new AbortController,o=he(()=>r.abort(new Error("the swap took too long")),t);try{return await n(e,r.signal),{swapped:!0}}catch(i){return{swapped:!1,reason:String(i).slice(0,lj)}}finally{fe(o)}}var MM=(e,t)=>Math.abs(e-t)<1e-6,cj=(e,t)=>{let n=e.targets?.()??[];try{return n.length>0&&n.every(r=>r.matches?.(t)===!0)}catch{return!1}};function dj(e,t){let n=e.getChildren(!1,!0,!1).filter(o=>o.data!==Vo);return n.length!==t.tweens.length?null:t.tweens.every((o,i)=>{let s=n[i];return cj(s,o.selector)&&MM(s.startTime()-s.delay(),o.wasStart)&&MM(s.duration(),o.wasDuration)})?n:null}var CM=(e,t)=>Math.abs(e-t)<=.002;function fj(e){let t=e[0],n=e.at(-1),r=e.reduce((a,l)=>l.wasDuration>a.wasDuration?l:a),o=n.wasStart-t.wasStart,i=o>r.wasDuration?(n.start-t.start)/o:r.wasDuration>0?r.duration/r.wasDuration:1,s=e.every(a=>CM(a.start,t.start+i*(a.wasStart-t.wasStart))&&CM(a.duration,i*a.wasDuration));return i>0&&s}var mj=e=>e.every((t,n)=>n===0||(e[n-1].start-t.start||e[n-1].source-t.source)<0);function pj(e,t,n,r){let o=new Map;n.forEach((s,a)=>{for(let l of s.targets?.()??[]){let c=o.get(l);c?c.push(a):o.set(l,[a])}});let i=new Set;for(let[s,a]of o){if(!a.some(f=>t.tweens[f].moved))continue;let l=a.map(f=>t.tweens[f]),c=l.every(f=>f.duration===f.wasDuration),d=a.every(f=>!n[f].delay()&&!n[f].repeatDelay?.());if(!mj(l)||!fj(l)||!(c||d))return!1;i.add(s)}return!hj(e,r,i)}function hj(e,t,n){let r=new Set([e]),o=s=>r.has(s)?!1:(r.add(s),s.getChildren(!1,!0,!1).some(a=>a.targets?.().some(l=>n.has(l)))||s.getChildren(!1,!1,!0).some(o)),i=t.filter(s=>typeof s?.getChildren=="function");return e.getChildren(!1,!1,!0).some(o)||i.some(o)}function gj(e,t,n){let r=e?.__timelines?.[n.key];if(typeof r?.getChildren!="function")return!1;let o=dj(r,n);if(!o)return!1;if(n.tweens.some(i=>i.moved)){let i=Object.values(e?.__timelines??{});if(!pj(r,n,o,i))return!1;let s=n.tweens.map((l,c)=>({...l,tween:o[c]})).sort((l,c)=>l.source-c.source);for(let{tween:l}of s)r.remove(l);for(let{tween:l,start:c,duration:d}of s)l.duration()!==d&&l.duration(d),r.add(l,c);let a=r.time();r.progress(1e-4,!0),r.totalTime(a,!1)}return t.textContent=n.after,!0}var bj=1e3,yj=512,Ej=2e3,Sj=1e6,xj="duration,moved,selector,source,start,wasDuration,wasStart",kM=e=>Object.prototype.toString.call(e)==="[object Object]",LM=e=>typeof e=="number"&&Number.isFinite(e),vj=e=>typeof e=="string"&&e.length>0&&e.length<=Ej,wj=e=>Number.isInteger(e)&&e>=0;function Aj({start:e,duration:t,wasStart:n,wasDuration:r}){return[e,t,n,r].every(LM)?t>=0&&r>=0:!1}function Tj(e){return!kM(e)||Object.keys(e).sort().join()!==xj?null:vj(e.selector)&&Aj(e)&&wj(e.source)&&typeof e.moved=="boolean"?e:null}function PM(e){if(!kM(e)||Object.keys(e).sort().join()!=="after,key,time,timing,tweens")return null;let{key:t,after:n,time:r,tweens:o}=e;if(typeof t!="string"||t.length===0||t.length>yj||typeof n!="string"||n.length===0||n.length>Sj||!LM(r)||r<0||!Array.isArray(o)||o.length===0||o.length>bj)return null;let i=o.map(Tj),s=Fb(e.timing);return!s||!i.every(Boolean)?null:{key:t,after:n,time:r,tweens:i,timing:s}}function NM(e){let t=window;if(kd(t))return{result:"unchanged"};let[n,...r]=Pb(Lb(document),[e.key]);if(!n||r.length>0)return{result:"unchanged"};let o=_b(document,kb(document,[e.key]),e.timing);if(!o)return{result:"failed"};try{if(!gj(t,n,e))return{result:"unchanged"};if(!t.__hfForceTimelineRebind)return{result:"failed"};let i=()=>{Rb(o),Nb(t,e.time)};return t.__hfSuppressSceneMutations?t.__hfSuppressSceneMutations(i):i(),{result:"moved"}}catch(i){return globalThis.console.error("[hyperframes] Moving the live tweens threw; a full reload follows",i),{result:"failed"}}}var _j=new Set(["Space","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End","PageUp","PageDown","Delete","Backspace","Escape","Enter","Tab"]);var Rj=new Set(["mod","cmd","ctrl","shift","alt"]);function Nd(e){let t=e.length>1?e.slice(0,-1).lastIndexOf("+"):-1,n=t<0?[]:e.slice(0,t).split("+").map(a=>a.toLowerCase()),r=e.slice(t+1),o=_j.has(r),i=!o&&!/^[A-Za-z]$/.test(r);if(n.some(a=>!Rj.has(a))||!o&&[...r].length!==1||i&&n.includes("shift"))return null;let s={mod:n.includes("mod"),meta:n.includes("cmd"),ctrl:n.includes("ctrl"),shift:n.includes("shift"),alt:n.includes("alt"),key:o?r:r.toLowerCase(),named:o};return s.alt&&(s.ctrl||s.mod)?null:s}var Mj=(e,t)=>e.code===t||e.key===(t==="Space"?" ":t);function Cj(e,t){if(e.key.toLowerCase()===t.key)return!0;let n=/^[0-9]$/.test(t.key)?`Digit${t.key}`:`Key${t.key.toUpperCase()}`;return e.altKey&&/^[a-z0-9]$/.test(t.key)&&e.code===n}function FM(e,t){return!(!t.named&&!/^[a-z]$/.test(t.key))&&!!e.shiftKey!==t.shift||!!e.altKey!==t.alt?!1:(t.mod?e.metaKey||e.ctrlKey:!!e.metaKey===t.meta&&!!e.ctrlKey===t.ctrl)&&(t.named?Mj(e,t.key):Cj(e,t))}var DM=1e5,Ka=e=>Object.prototype.toString.call(e)==="[object Object]",Fd=e=>Number.isSafeInteger(e)&&e>=0&&e<DM;function OM(e){if(!Ka(e)||Object.keys(e).join()!=="words")return null;let{words:t}=e;return!Array.isArray(t)||t.length>DM?null:t.every(Fd)?{words:t}:null}function Gb(e){let t=[];for(let n of e.children){let r=n;if(r.dataset.captionWrapper==="true"){let o=r.querySelector(":scope > span");o&&t.push(o)}else r.tagName==="SPAN"&&t.push(r)}return t}function IM(e,t){let n=document.createDocumentFragment(),r=e.split(/\\s+/).filter(Boolean).map(o=>{let i=document.createElement("span");return i.textContent=o+" ",i.style.display="inline",n.appendChild(i)});return t(n),r}function kj(e){let t=e.childNodes[0];if(t?.nodeType===Node.TEXT_NODE)return IM(t.textContent||"",r=>e.replaceChild(r,t));let n=e.querySelector(":scope > span");return n?.textContent?.trim()?IM(n.textContent,r=>n.replaceWith(r)):[]}function HM({words:e}){let t=document.querySelectorAll(".caption-group"),n=[];return e.forEach((r,o)=>{let i=t[o];if(!i)return;let s=window.getComputedStyle(i);if(parseFloat(s.opacity)<=.01||s.visibility==="hidden")return;let a=Gb(i);a.length===0&&i.textContent?.trim()&&(a=kj(i));for(let l=0;l<Math.min(r,a.length);l++){if(n.length>=Wn)return;let{left:c,top:d,width:f,height:m}=a[l].getBoundingClientRect();n.push({group:o,word:l,rect:{x:c,y:d,width:f,height:m}})}}),{boxes:n}}var Bb={x:0,y:0,scale:1,rotation:0},Lj=new Set(Object.keys(Bb)),BM=1e5,Pj=e=>Number.isFinite(e)&&Math.abs(e)<=BM;function Nj(e){return Ka(e)&&Object.entries(e).every(([n,r])=>Lj.has(n)&&Pj(r))?e:null}function Fj(e){if(!Ka(e))return null;let{group:t,word:n,set:r,...o}=e;if(Object.keys(o).length||!Fd(t)||!Fd(n))return null;if(!("set"in e))return{group:t,word:n};let i=Nj(r);return i?{group:t,word:n,set:i}:null}function WM(e){if(!Ka(e)||Object.keys(e).join()!=="entries")return null;let{entries:t}=e;if(!Array.isArray(t)||!t.length||t.length>Bn)return null;let n=t.map(Fj);return n.includes(null)?null:{entries:n}}var UM=()=>window.gsap,Ij=[["x",/translate\\(([^,]+)px,\\s*[^)]+px\\)/],["y",/translate\\([^,]+px,\\s*([^)]+)px\\)/],["scale",/scale\\(([^)]+)\\)/],["rotation",/rotate\\(([^)]+)deg\\)/]];function GM(e){let t=UM(),n={...Bb};for(let[r,o]of Ij)if(t?.getProperty)n[r]=t.getProperty(e,r)||Bb[r];else{let i=(e.style.transform||"").match(o);i&&(n[r]=parseFloat(i[1]))}return n}function Dj(e,{x:t,y:n,scale:r,rotation:o}){let i=UM();i?.set?i.set(e,{x:t,y:n,scale:r,rotation:o}):e.style.transform=`translate(${t.toFixed(1)}px, ${n.toFixed(1)}px) rotate(${o.toFixed(1)}deg) scale(${r.toFixed(3)})`}function Oj(e){if(e.dataset.captionWrapper==="true")return e;let t=e.parentElement;if(t?.dataset.captionWrapper==="true")return t;let n=document.createElement("span");return n.style.display="inline-block",n.dataset.captionWrapper="true",e.parentNode?.insertBefore(n,e),n.appendChild(e),n}function Hj(e,t){let n=document.querySelectorAll(".caption-group")[e];return n?Gb(n)[t]??null:null}function VM({entries:e}){return{words:e.map(({group:n,word:r,set:o})=>{let i=Hj(n,r);if(!i)return null;let s=Oj(i);o&&Dj(s,{...GM(s),...o});let{left:a,top:l,width:c,height:d}=i.getBoundingClientRect();return{transform:GM(s),rect:{x:a,y:l,width:c,height:d}}})}}var Gj="hfId,id,selector,selectorIndex",eo=e=>Object.prototype.toString.call(e)==="[object Object]",Xa=()=>Reflect.get(window,"__hf")?.colorGrading,Wb=e=>e===null||typeof e=="string"&&e.length<=2e3;function Ya(e){if(!eo(e)||Object.keys(e).sort().join()!==Gj)return null;let{id:t,hfId:n,selector:r,selectorIndex:o}=e,i=o===null||Number.isSafeInteger(o)&&o>=0;return Wb(t)&&Wb(n)&&Wb(r)&&i?e:null}function $M(e){if(!eo(e)||Object.keys(e).join()!=="target")return null;let t=Ya(e.target);return t?{target:t}:null}function jM({target:e}){return{status:Xa()?.getStatus(e)??null}}var Bj=64,Wj=64,Uj=320;function Vj(e){if(!eo(e)||Object.keys(e).sort().join()!=="grading,id")return null;let{id:t,grading:n}=e;return typeof t!="string"||!t||t.length>Wj?null:n===null||eo(n)?{id:t,grading:n}:null}function qM(e){if(!eo(e)||Object.keys(e).sort().join()!=="candidates,maxDimension,target,useMediaTime")return null;let{candidates:t,maxDimension:n,useMediaTime:r}=e,o=Ya(e.target);if(!o||typeof r!="boolean"||!Array.isArray(t)||!t.length||t.length>Bj||!(Number.isFinite(n)&&n>0)||n>Uj)return null;let s=t.map(Vj);return s.includes(null)?null:{target:o,candidates:s,maxDimension:n,useMediaTime:r}}async function zM({target:e,candidates:t,maxDimension:n,useMediaTime:r}){let o=Xa();return o?{batch:await o.renderPreviews(e,t,{maxDimension:n,useMediaTime:r})}:{batch:null}}var Ub=null;function KM(e){if(!eo(e)||Object.keys(e).join()!=="target")return null;let{target:t}=e;if(t===null)return{target:t};let n=Ya(t);return n?{target:n}:null}function XM({target:e}){return Ub?.(),Ub=e?Xa()?.startPreviewPlayback(e)??null:null,{started:Ub!==null}}var $j=["data-volume","data-hidden","data-label",Dn,En],jj=512,qj=2e5,Id=e=>typeof e=="string"&&e.length>0&&e.length<=jj;function YM(e){if(Object.prototype.toString.call(e)!=="[object Object]")return null;let t=e;if(Object.keys(t).sort().join()!=="attr,id,value")return null;let{id:n,attr:r,value:o}=t;return Id(n)&&typeof r=="string"&&$j.includes(r)&&(o===null||typeof o=="string"&&o.length<=qj)?{id:n,attr:r,value:o}:null}function Vb(e){let t=document.getElementById(e);return t?.localName===Jt?t:null}function JM({id:e,attr:t,value:n}){let r=Vb(e);return r?(n===null?r.removeAttribute(t):r.setAttribute(t,n),{applied:!0}):{applied:!1}}var $b=e=>Object.prototype.toString.call(e)==="[object Object]",jb=(e,t)=>Object.keys(e).sort().join()===t;function zj(e){if(!$b(e)||!jb(e,"group,handle"))return null;let{handle:t,group:n}=e;return typeof t=="string"&&Pt.test(t)&&(n===null||Id(n))?{handle:t,group:n}:null}function Kj(e){if(!$b(e)||!jb(e,"id,label,present"))return null;let{id:t,label:n,present:r}=e,o=n===null||typeof n=="string"&&n.length<=Ye;return Id(t)&&o&&typeof r=="boolean"?{id:t,label:n,present:r}:null}function QM(e){if(!$b(e)||!jb(e,"element,members"))return null;let{members:t,element:n}=e;if(!Array.isArray(t)||t.length>Bn)return null;let r=t.map(zj),o=n===null?null:Kj(n);return r.includes(null)||n!==null&&!o?null:{members:r,element:o}}function Xj({id:e,label:t,present:n}){if(!n){let o=Vb(e);return o?.remove(),o!==null}if(!document.body||document.getElementById(e))return!1;let r=document.createElement(Jt);return r.id=e,t&&r.setAttribute("data-label",t),document.body.appendChild(r),!0}function ZM({members:e,element:t},n){return{previous:e.map(({handle:o,group:i})=>{let s=n(o);if(!s)return null;let a=s.getAttribute(qr);return i?s.setAttribute(qr,i):s.removeAttribute(qr),a}),changed:t?Xj(t):!1}}function eC(e){if(Object.prototype.toString.call(e)!=="[object Object]")return null;let{on:t,...n}=e;return typeof t=="boolean"&&Object.keys(n).length===0?{on:t}:null}function tC({on:e},t){return t?e?(t.start(),{levels:t.read()}):(t.stop(),{levels:null}):{levels:null}}var Yj=64;var Jj=/^(?:-?[a-z][a-z0-9-]*|--[\\w\\u0080-\\uffff-]+)$/,Qj=new Set(["loop","muted","alt","title","src"]),Zj=new Set(["img","video","audio"]),e6=e=>Qg.test(e)||Qj.has(e);function Dd(e){if(e.length>2e5)return!1;let t=document.createElement("template");return t.innerHTML=e,Zg(t.content)}var Hd=new WeakSet,qb=e=>e===null||typeof e=="string"&&e.length<=2e5;function nC(e,t){return!Array.isArray(e)||e.length>Yj?null:e.every(r=>Array.isArray(r)&&t(r))?e:null}var t6=([e,t,n,...r])=>typeof e=="string"&&Jj.test(e)&&qb(t)&&(n===void 0||n==="important")&&r.length===0,n6=([e,t,...n])=>typeof e=="string"&&e6(e)&&qb(t)&&n.length===0,r6=new Set(["attributes,handle,styles","attributes,handle,html,styles","attributes,expect,handle,html,styles"]),rC=e=>e===void 0||typeof e=="string"&&e.length<=2e5,o6=(e,t)=>rC(e)&&rC(t)&&(t===void 0||e!==void 0);function iC(e){if(Object.prototype.toString.call(e)!=="[object Object]")return null;let t=e,n=Object.keys(t).sort().join();if(!r6.has(n))return null;let{handle:r,html:o,expect:i}=t;if(typeof r!="string"||!Pt.test(r)||!o6(o,i))return null;let s=nC(t.styles,t6),a=nC(t.attributes,n6);if(!s||!a)return null;let l={handle:r,styles:s,attributes:a};return o!==void 0&&(l.html=o),i!==void 0&&(l.expect=i),l}var oC={applied:!1,styles:[],attributes:[]};function i6(e,{attributes:t,html:n,expect:r}){return t.some(([o])=>o==="src")&&!Zj.has(e.localName)||r!==void 0&&(Hd.has(e)||e.innerHTML!==r)?!0:n!==void 0&&!(Dd(e.innerHTML)&&Dd(n))}function s6(e,{styles:t,attributes:n,html:r}){let o=e.style;return{applied:!0,styles:t.map(([i])=>{let s=o.getPropertyValue(i)||null;return o.getPropertyPriority(i)?[i,s,"important"]:[i,s]}),attributes:n.map(([i])=>[i,e.getAttribute(i)]),...r!==void 0&&{html:e.innerHTML}}}function a6(e,{styles:t,attributes:n,html:r}){for(let[o,i,s]of t)i===null?e.style.removeProperty(o):e.style.setProperty(o,i,s??"");for(let[o,i]of n)i===null?e.removeAttribute(o):e.setAttribute(o,i);r!==void 0&&(e.innerHTML=r)}function sC(e){let t=He(e.handle);if(!mt(t)||i6(t,e))return oC;let n=s6(t,e);return[...n.styles,...n.attributes].every(([,r])=>qb(r))?(a6(t,e),n):oC}var aC=new Set(["SPAN","B","STRONG","I","EM","U","BR"]),l6=new Set(["color","background-color","font-weight","font-style","text-decoration-line","font-family","font-size","letter-spacing","line-height","-webkit-text-fill-color"]),u6=new Set(["data-hf-text-key","data-hf-id"]),c6=/^[A-Za-z0-9_:-]+$/,d6=new Set(["SCRIPT","STYLE","TEMPLATE","NOSCRIPT","IFRAME","OBJECT","EMBED","SVG","MATH"]),f6=/javascript:|vbscript:|@import|<\\//i,m6=/(?:url|src|image|image-set|cross-fade|element|expression)\\(/i,p6=1,h6=3;function Ja(e){return aC.has(e.toUpperCase())}function Kb(e,t){return u6.has(e.toLowerCase())&&c6.test(t)}function Xb(e,t){return l6.has(e.toLowerCase())&&t.length>0&&!f6.test(t)&&!m6.test(uC(t))}function g6(e){return e.nodeType===p6}function lC(e){let t=Array.from(e.childNodes,n=>({phase:"visit",node:n})).reverse();for(let n=t.pop();n;n=t.pop()){if(n.phase==="sanitize"){aC.has(n.tag)?y6(n.element):b6(n.element);continue}let r=n.node;if(r.nodeType===h6)continue;if(!g6(r)){r.parentNode?.removeChild(r);continue}let o=r,i=o.tagName.toUpperCase();if(d6.has(i)){o.parentNode?.removeChild(o);continue}t.push({phase:"sanitize",element:o,tag:i});for(let s of Array.from(o.childNodes).reverse())t.push({phase:"visit",node:s})}}function b6(e){let t=e.parentNode;if(t){for(;e.firstChild;)t.insertBefore(e.firstChild,e);t.removeChild(e)}}function y6(e){let t=e.getAttribute("style");for(let r of Array.from(e.getAttributeNames())){let o=e.getAttribute(r)??"";Kb(r,o)||e.removeAttribute(r)}if(t===null)return;let n=E6(t);n?e.setAttribute("style",n):e.removeAttribute("style")}function E6(e){return(w6(e)??[]).map(t=>{let n=t.indexOf(":");if(n===-1)return null;let r=t.slice(0,n).trim().toLowerCase(),o=S6(t.slice(n+1));return o===null||!Xb(r,o)?null:`${r}: ${o}`}).filter(t=>t!==null).join("; ")}var zb=/\\s+|"[^"\\\\\\n\\r\\f]*"|\'[^\'\\\\\\n\\r\\f]*\'|[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?(?:%|[a-z]+)?|#[\\w-]+|-?-?[a-z_\\u00a0-\\uffff][\\w\\u00a0-\\uffff-]*\\(?|[(),/+*-]|!important\\b/giy;function S6(e){let t=[];for(zb.lastIndex=0;zb.lastIndex<e.length;){let n=zb.exec(e)?.[0];if(n===void 0)return null;t.push(/^\\s/.test(n)?" ":n)}return t.join("").trim()}var x6=/"[^"\\\\\\n\\r\\f]*"|\'[^\'\\\\\\n\\r\\f]*\'/g,uC=e=>e.replace(x6,t=>"_".repeat(t.length)),v6=/[\\\\"\'{}[\\]]|\\/\\*/;function w6(e){let t=uC(e);if(v6.test(t)||!A6(t))return null;let n=[],r=0;for(let o=t.indexOf(";");o!==-1;o=t.indexOf(";",r))n.push(e.slice(r,o)),r=o+1;return n.push(e.slice(r)),n.filter(o=>o.trim())}function A6(e){let t=0;for(let n of e)if(n==="("?t++:n===")"&&t--,t<0||t>0&&n===";")return!1;return t===0}var T6={B:{"font-weight":"700"},STRONG:{"font-weight":"700"},I:{"font-style":"italic"},EM:{"font-style":"italic"},U:{"text-decoration-line":"underline"}},fC="\\0";function Jb(e,t){if(e.collapsed)return;let n=pC(e.startContainer);if(!n||!mC(n,e))return;let r=hC(n),o=R6(r,Gd(n,e.startContainer,e.startOffset),Gd(n,e.endContainer,e.endOffset));if(!o)return;let i=I6(r,o.start,o.end,t);B6(n,i),_6(n),z6(n,o.start,o.end)}function _6(e){let t=e.ownerDocument.defaultView;if(t?.getComputedStyle)for(let n of e.querySelectorAll("span")){if(!n.style.color)continue;n.style.getPropertyValue("-webkit-text-fill-color")===n.style.color&&n.style.removeProperty("-webkit-text-fill-color");let o=t.getComputedStyle(n),i=o.webkitTextFillColor;!i||!o.color||i!==o.color&&n.style.setProperty("-webkit-text-fill-color",n.style.color)}}function R6(e,t,n){if(t===null||n===null||t>=n)return null;let r=e.map(s=>s.text).join(""),o=new Intl.Segmenter(void 0,{granularity:"grapheme"}),i=[0,...Array.from(o.segment(r),M6)];return{start:C6(i,t),end:i.find(s=>s>=n)??n}}function M6({index:e,segment:t}){return e+t.length}function C6(e,t){let n=t;for(let r of e){if(r>t)return n;n=r}return n}function mC(e,t){return e.contains(t.startContainer)&&e.contains(t.endContainer)}function Bd(e){let t=pC(e.startContainer);if(!t||!mC(t,e))return null;let n=Gd(t,e.startContainer,e.startOffset),r=Gd(t,e.endContainer,e.endOffset);if(n===null||r===null)return null;let o=n===r,i=gC(hC(t)).slice(o?Math.max(0,n-1):n,o?Math.max(1,n):r).map(s=>({char:s.char,style:s.style,painter:s.painter??null}));return i.length>0?i:null}function pC(e){let t=e.nodeType===1?e:e.parentElement,n=t?.closest("[contenteditable]");if(n)return n.getAttribute("contenteditable")?.toLowerCase()==="false"?null:n;for(;t?.parentElement&&Ja(t.tagName);)t=t.parentElement;return t}function hC(e){let t=[],n=Array.from(e.childNodes,r=>({node:r,inherited:{},origin:null})).reverse();for(let r=n.pop();r;r=n.pop())n.push(...k6(r,t));return t}function k6(e,t){let{node:n,inherited:r,origin:o}=e;if(n.nodeType===3){let s=n.textContent??"";return s&&t.push({...cC(s,r,o),painter:n.parentElement}),[]}if(!L6(n))return[];let i=n;return i.tagName==="BR"?(t.push(cC(fC,r,o)),[]):P6(i,r,o)}function L6(e){return e.nodeType===1&&"style"in e}function cC(e,t,n){return{text:e,style:t,origin:n,identity:N6(n)}}function P6(e,t,n){let r=Ja(e.tagName),o=r?{...t,...T6[e.tagName],...F6(e)}:t,i=r&&!n&&Qb(e).size>0?e:n;return Array.from(e.childNodes,s=>({node:s,inherited:o,origin:i})).reverse()}function N6(e){return e?JSON.stringify([...Qb(e)].sort(([t],[n])=>t<n?-1:1)):""}function F6(e){let t={};for(let n=0;n<e.style.length;n+=1){let r=e.style.item(n);if(!r)continue;let o=e.style.getPropertyValue(r);Xb(r,o)&&(t[r]=o)}return t}function gC(e){let t=[];for(let n of e)for(let r=0;r<n.text.length;r+=1)t.push({char:n.text[r]??"",style:n.style,origin:n.origin,identity:n.identity,painter:n.painter});return t}function I6(e,t,n,r){let o=e.map(a=>a.text).join(""),i=gC(e),s=[];for(let a=0;a<o.length;a+=1)O6(s,o[a]??"",D6(i[a],a>=t&&a<n,r));return s}function D6(e,t,n){let r=e?.style??{};return{style:t?H6(r,n):r,origin:e?.origin??null,identity:e?.identity??""}}function O6(e,t,n){let r=e[e.length-1];if(r&&r.identity===n.identity&&G6(r.style,n.style)){r.text+=t;return}e.push({text:t,...n})}function H6(e,t){let n={...e};for(let[r,o]of Object.entries(t))o===null?delete n[r]:n[r]=o;return n}function G6(e,t){return Yb(e)===Yb(t)}function Yb(e){return Object.keys(e).sort().map(t=>`${t}: ${e[t]}`).join("; ")}function B6(e,t){let n=e.ownerDocument,r=W6(n,t);if(e.replaceChildren(),r.length>1&&j6(e)){let o=n.createElement("span");o.append(...r),e.append(o);return}e.append(...r)}function W6(e,t){let n=[],r=new Set;for(let o of t){let i=o.origin&&!r.has(o.origin)?Qb(o.origin):new Map;i.size>0&&o.origin&&r.add(o.origin),n.push(...U6(e,o,i))}return n}function U6(e,t,n){let r=Yb(t.style),o=[];for(let[i,s]of t.text.split(fC).entries()){if(i>0&&o.push(e.createElement("br")),!s)continue;if(!r&&n.size===0){o.push(e.createTextNode(s));continue}let a=e.createElement("span");for(let[l,c]of n)a.setAttribute(l,c);r&&a.setAttribute("style",r),a.textContent=s,o.push(a),n.clear()}return o}var V6="data-hf-id";function Qb(e){let t=new Map;for(let n of e.getAttributeNames()){if(n==="style"||n===V6)continue;let r=e.getAttribute(n)??"";Kb(n,r)&&t.set(n,r)}return t}var $6=new Set(["flex","inline-flex","grid","inline-grid","-webkit-box","-webkit-inline-box"]);function j6(e){let t=e.ownerDocument.defaultView;return t?$6.has(t.getComputedStyle(e).display):!1}function Gd(e,t,n){if(t===e)return Array.from(e.childNodes).slice(0,n).reduce((s,a)=>s+q6(a),0);let r=0,o=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),i=o.nextNode();for(;i;){if(i===t)return r+n;r+=bC(i),i=o.nextNode()}return null}function bC(e){return e.nodeType===3?(e.textContent??"").length:yC(e)==="BR"?1:0}function q6(e){let t=0,n=[e];for(let r=n.pop();r;r=n.pop())t+=bC(r),n.push(...Array.from(r.childNodes));return t}function yC(e){return e.nodeType===1?e.tagName:""}function z6(e,t,n){let r=e.ownerDocument,o=r.defaultView?.getSelection(),i=dC(e,t),s=dC(e,n);if(!o||!i||!s)return;let a=r.createRange();a.setStart(i.node,i.offset),a.setEnd(s.node,s.offset),o.removeAllRanges(),o.addRange(a)}function dC(e,t){let n=0,r=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),o=r.nextNode(),i=null;for(;o;){if(o.nodeType!==3){yC(o)==="BR"&&(n+=1),o=r.nextNode();continue}let s=(o.textContent??"").length;if(n+s>=t)return{node:o,offset:t-n};n+=s,i=o,o=r.nextNode()}return i?{node:i,offset:(i.textContent??"").length}:{node:e,offset:0}}var EC=["color","font-weight","font-style","text-decoration-line"];function SC(e,t){let n=Bd(e);if(!n)return{};let r={};for(let o of t){let i=n[0]?.style[o];i!==void 0&&n.every(({style:s})=>s[o]===i)&&(r[o]=i)}return r}function xC(e,t){let n=Bd(e);if(!n)return[];let r=new Set,o=[];for(let{char:i,style:s,painter:a}of n){if(!i.trim()||s[t]===void 0)continue;let c=a?.ownerDocument.defaultView?.getComputedStyle(a).getPropertyValue(t)||s[t];r.has(c)||(r.add(c),o.push(c))}return o}function vC(e,t){let n=Bd(e);if(!n)return null;let r=n.filter(({char:i})=>i.trim());return(r.find(({style:i})=>i[t]!==void 0)??r[0]??n[0])?.painter??null}var K6="2px solid #3CE6AC",AC=256,X6=16,wC={color:e=>e.length<=AC,"font-weight":e=>e==="700","font-style":e=>e==="italic","text-decoration-line":e=>e==="underline"},e0=e=>Object.prototype.toString.call(e)==="[object Object]",Wd=(e,t)=>Object.keys(e).sort().join()===t,Y6=e=>typeof e=="string"&&Pt.test(e),J6=e=>e0(e)&&Wd(e,"x,y")&&Number.isFinite(e.x)&&Number.isFinite(e.y);function TC(e){if(!e0(e)||!Y6(e.handle))return null;let{handle:t,action:n}=e;if(n==="start"&&Wd(e,"action,caret,handle")){let{caret:r}=e;return r===null||J6(r)?{handle:t,action:n,caret:r}:null}return n==="end"&&Wd(e,"action,handle,keep")&&typeof e.keep=="boolean"?{handle:t,action:n,keep:e.keep}:n==="style"&&Wd(e,"action,handle,style")&&Q6(e.style)?{handle:t,action:n,style:e.style}:null}var Q6=e=>e0(e)&&Object.keys(e).length>0&&Object.entries(e).every(([t,n])=>Object.hasOwn(wC,t)&&(n===null||typeof n=="string"&&wC[t](n))),Zb=e=>typeof e=="string"&&e.length<=AC;var to=null,Ud={applied:!1,html:null,previous:null};function Z6(e){let t=e.ownerDocument.defaultView?.getSelection();if(!t||t.rangeCount===0)return;let n=t.getRangeAt(0);(e.contains(n.startContainer)||e.contains(n.endContainer))&&t.removeAllRanges()}function _C(e){let t=e.ownerDocument.defaultView?.getSelection();if(!t||t.rangeCount===0||t.isCollapsed)return null;let n=t.getRangeAt(0);return e.contains(n.commonAncestorContainer)?n:null}var eq=e=>Object.fromEntries(Object.entries(e).filter(([,t])=>Zb(t)));function tq(e){let t=_C(e),n=e.ownerDocument.defaultView;if(!t||!n)return null;let{left:r,top:o,width:i,height:s}=t.getBoundingClientRect(),a=vC(t,"color"),l=a?n.getComputedStyle(a).color:null;return{rect:{x:r,y:o,width:i,height:s},viewportWidth:n.innerWidth||1,styles:eq(SC(t,EC)),colours:xC(t,"color").filter(Zb).slice(0,X6),painted:Zb(l)?l:null}}function nq(e){lC(e);let t=e.innerHTML;return Dd(t)?t:null}function Vd(e){let t=to;if(!t)return null;to=null,t.stop();let{element:n}=t;Hd.delete(n);let r=e?nq(n):null;return(r===null||!n.isConnected)&&(n.innerHTML=t.original),n.removeAttribute("contenteditable"),n.style.outline=t.outline,n.style.outlineOffset=t.outlineOffset,n.isConnected&&(Z6(n),n.blur()),{html:r,previous:t.original}}function $d(){Vd(!1)}function RC(e,t){let n=e;if(typeof n.caretRangeFromPoint=="function")return n.caretRangeFromPoint(t.x,t.y);let o=e.caretPositionFromPoint?.(t.x,t.y);if(!o)return null;let i=e.createRange();return i.setStart(o.offsetNode,o.offset),i}function rq(e,t){let n=e.ownerDocument,r=n.defaultView?.getSelection();if(!r)return;let o=t?RC(n,t):null;(!o||!e.contains(o.startContainer))&&(o=n.createRange(),o.selectNodeContents(e)),o.collapse(!1),r.removeAllRanges(),r.addRange(o)}function MC(e){let t=i=>{i&&e.ownerDocument.execCommand("insertText",!1,i)},n=i=>{i.preventDefault(),t(i.clipboardData?.getData("text/plain"))},r=i=>i.preventDefault(),o=i=>{i.preventDefault(),t(i.dataTransfer?.getData("text/plain"))};return e.addEventListener("paste",n),e.addEventListener("dragover",r),e.addEventListener("drop",o),()=>{e.removeEventListener("paste",n),e.removeEventListener("dragover",r),e.removeEventListener("drop",o)}}function oq(e,t,n){let r=a=>{(a.key!=="Enter"||a.shiftKey)&&a.key!=="Escape"||(a.preventDefault(),t())},o=new MutationObserver(()=>{e.isConnected||t()});o.observe(e.ownerDocument,{childList:!0,subtree:!0});let i=e.ownerDocument.defaultView,s=MC(e);return e.addEventListener("keydown",r),e.addEventListener("blur",t),e.ownerDocument.addEventListener("selectionchange",n),i?.addEventListener("pagehide",$d),()=>{e.ownerDocument.removeEventListener("selectionchange",n),s(),e.removeEventListener("keydown",r),e.removeEventListener("blur",t),i?.removeEventListener("pagehide",$d),o.disconnect()}}function iq(e,t,n,r){Vd(!1);let o=He(e);if(!mt(o)||!hd(o))return Ud;let i=o,s={handle:e,element:i,port:n,original:i.innerHTML,outline:i.style.outline,outlineOffset:i.style.outlineOffset,stop:()=>{},report:()=>{if(to!==s)return;let l=tq(i);n.postMessage({v:r,event:"text-edit-selection",handle:e,selection:l})}},a=()=>{if(to!==s)return;let l=Vd(!0);l&&n.postMessage({v:r,event:"text-edit-ended",handle:e,...l})};return s.stop=oq(i,a,s.report),to=s,Hd.add(i),i.style.outline=K6,i.style.outlineOffset="2px",i.setAttribute("contenteditable","true"),i.focus({preventScroll:!0}),rq(i,t),{applied:!0,html:null,previous:s.original}}function CC(e,t,n){if(e.action==="start")return iq(e.handle,e.caret,t,n);if(to?.handle!==e.handle||to.port!==t)return Ud;if(e.action==="style")return sq(to,e.style);let r=Vd(e.keep);return r?{applied:!0,...r}:Ud}function sq(e,t){let n=_C(e.element);return n?(Jb(n,t),e.report(),{applied:!0,html:null,previous:null}):Ud}var kC=.95,aq=new Set(["video","img","canvas","svg"]);function NC(e,t){return t.width<=1||t.height<=1?!1:e.width/t.width>=kC&&e.height/t.height>=kC}function t0(e,t){return aq.has(e.tagName.toLowerCase())?!1:NC(e.getBoundingClientRect(),t)}var LC=new Set(["img","video","canvas","svg","audio"]);function lq(e){let t=e.ownerDocument.defaultView;if(!t)return!1;let n=t.getComputedStyle(e);return!!(n.backgroundImage!=="none"||n.backgroundColor&&n.backgroundColor!=="transparent"&&n.backgroundColor!=="rgba(0, 0, 0, 0)"||n.borderWidth&&parseFloat(n.borderWidth)>0&&n.borderStyle!=="none"||n.boxShadow&&n.boxShadow!=="none")}function uq(e){let t=e.tagName.toLowerCase();if(LC.has(t)||lq(e))return!1;let{children:n}=e;if(n.length===0)return(e.textContent??"").trim().length===0;for(let r=0;r<n.length;r+=1){let o=n[r];if(Ce(o)&&(LC.has(o.tagName.toLowerCase())||Vn(o)))return!1}return!0}function cq(e){let t=e.getBoundingClientRect();return!(t.width<=1||t.height<=1||!Vn(e)||uq(e))}var dq=new Set(["base","br","canvas","link","meta","script","source","style","template","track","wbr"]);function FC(e){let t=e.tagName.toLowerCase();if(dq.has(t))return!1;let n=e.ownerDocument.defaultView?.getComputedStyle(e);return!(n?.display==="none"||n?.visibility==="hidden")}function IC(e){if(!e.hasAttribute("data-composition-id"))return ba(e)}function no(e){return FC(e)&&IC(e)!==void 0}function DC(e){let t=[];for(let o of e){if(!Ce(o))continue;let i=o;cq(i)&&no(i)&&t.push(i)}if(t.length===0)return[];let n=[],r=t[0];for(let o=1;o<t.length;o++){let i=t[o];r.contains(i)||n.push(r),r=i}return n.push(r),n}var PC=new WeakMap;function fq(e,t){let n=PC.get(e);if(n!==void 0)return n;let r=e.createElement("div"),o=e.createElement("div");r.style.pointerEvents="none",r.appendChild(o);let i=e.body??e.documentElement;if(!i)return!1;i.appendChild(r);let s=t.getComputedStyle(o).pointerEvents!=="none";return r.remove(),PC.set(e,s),s}function mq(e,t){let n=t.getComputedStyle(e).pointerEvents;return n!==""&&n!=="inherit"&&n!=="unset"}function pq(e,t){let n=e.parentElement;for(;n;){if(t.getComputedStyle(n).pointerEvents==="none"){let r=e;for(;r&&r!==n;){if(mq(r,t))return t.getComputedStyle(r).pointerEvents==="none";r=r.parentElement}return!0}n=n.parentElement}return!1}function jd(e){let t=e.ownerDocument.defaultView;return t?t.getComputedStyle(e).pointerEvents==="none"?!0:fq(e.ownerDocument,t)?pq(e,t):!1:!1}function hq(e){let t=new WeakSet;for(let n of e)Ce(n)&&jd(n)&&t.add(n);return t}function gq(e){let t=hq(e);return DC(e).filter(n=>!t.has(n))}function OC(e){if(!e||typeof e!="object")return null;let t=e;return t.nodeType===1?e:t.nodeType===3&&t.parentElement?t.parentElement:null}function bq(e,t,n){let r=null,o=1/0;for(let i of Array.from(e.querySelectorAll("[data-hf-group]"))){let s=1/0,a=1/0,l=-1/0,c=-1/0;for(let f of Array.from(i.children)){let m=f.getBoundingClientRect();m.width===0&&m.height===0||(s=Math.min(s,m.left),a=Math.min(a,m.top),l=Math.max(l,m.right),c=Math.max(c,m.bottom))}if(l<s||t<s||t>l||n<a||n>c)continue;let d=(l-s)*(c-a);d<o&&(o=d,r=i)}return r}function yq(e,t){let n=bq(e,t.x,t.y);if(n&&!jd(n)&&no(n))return n;let r=OC(e.elementFromPoint(t.x,t.y));return!r||!no(r)||jd(r)||!Vn(r)||t0(r,t.viewport)?null:r}function HC(e,t){if(typeof e.elementsFromPoint=="function"){let r=e.elementsFromPoint(t.x,t.y);return gq(r).filter(o=>!t0(o,t.viewport))}let n=OC(e.elementFromPoint(t.x,t.y));return!n||!no(n)?[]:jd(n)?[]:Vn(n)?t0(n,t.viewport)?[]:[n]:[]}function GC(e,t,n){let o=(e.querySelector("[data-composition-id]")??e.documentElement??null)?.getBoundingClientRect(),i=o?.width||e.defaultView?.innerWidth||0,s=o?.height||e.defaultView?.innerHeight||0;return!i||!s?null:{x:t*i,y:n*s,viewport:{width:i,height:s}}}function BC(e,t){let n=GC(document,e,t);if(!n)return{target:null,stack:[]};let r=HC(document,n),i=(typeof document.elementsFromPoint=="function"?r[0]:void 0)??yq(document,n);return{target:i&&Ua(i),stack:r.slice(0,ga).map(Ua)}}function WC(e){return e.hasAttribute("data-composition-src")||e.hasAttribute("data-composition-file")}function n0(e){for(let t of Array.from(e.children))if(!Ja(t.tagName)||t.namespaceURI!=="http://www.w3.org/1999/xhtml"||!n0(t))return!1;return!0}function UC(e,t){let n=e.tagName.toLowerCase();return n==="img"||n==="picture"?"image":n==="video"?"video":n==="audio"?"audio":n==="svg"?"vector":e.hasAttribute("data-hf-group")||WC(e)?"group":n0(e)&&e.textContent?.trim()?"text":t?"group":"shape"}function r0(e){let t=e.style?.zIndex;if(t&&t!=="auto"){let o=parseInt(t,10);if(Number.isFinite(o))return o}let n=e.ownerDocument?.defaultView?.getComputedStyle(e).zIndex;if(!n||n==="auto")return 0;let r=parseInt(n,10);return Number.isFinite(r)?r:0}var Eq=e=>Array.from(e.children).filter(t=>Ce(t)&&no(t)).length;function Sq(e,t=Number.POSITIVE_INFINITY){let n=[],r=!1,o=(i,s)=>{if(r||Lv(i))return;let a=no(i);if(a){if(n.length===t){r=!0;return}n.push({element:i,depth:s,childCount:Eq(i)})}for(let l of Array.from(i.children))Ce(l)&&o(l,a?s+1:s)};for(let i of e)Ce(i)&&o(i,0);return{layers:n,truncated:r}}function VC(e,t=0){let n=e?He(e):null;if(e&&!n)return{layers:[],truncated:!1,missingGroup:!0};let r=document.querySelector("[data-composition-id]")??document.documentElement,o=n?Array.from(n.children):r?[r]:[],i=Sq(o,t+Wn);return{truncated:i.truncated,missingGroup:!1,layers:i.layers.slice(t).map(({element:s,depth:a,childCount:l})=>({handle:vn(s),depth:a,childCount:l,zIndex:r0(s),kind:UC(s,l>0)}))}}var $C=new Set(["AUDIO","SCRIPT","STYLE","LINK","META","TEMPLATE","NOSCRIPT"]);function jC({handle:e}){let t=He(e),n=t?.parentElement;if(!t||!n)return{family:null,locked:!1};let r=Array.from(n.children).filter(o=>o===t||Ce(o)&&!$C.has(o.tagName));return{family:r.length>Wn?null:r.map(o=>({handle:vn(o),zIndex:r0(o)})),locked:!!t.closest("[data-timeline-locked]")}}var xq=e=>e.ownerDocument?.defaultView?.getComputedStyle(e).transform??"none";function vq(e){let t=/(matrix3d|matrix)\\(([^)]+)\\)/.exec(e),n=t?.[2]?.split(",")??[];return t?.[1]==="matrix3d"?[n[12],n[13]]:[n[4],n[5]]}function qC(e){let[t,n]=vq(xq(e));return{x:Number(t)||0,y:Number(n)||0}}function wq(e){let t=e.ownerDocument?.defaultView?.getComputedStyle(e).translate??"none",[n="0",r="0"]=t==="none"?[]:t.split(" "),o=(i,s)=>i.endsWith("%")?Number.parseFloat(i)/100*s:Number.parseFloat(i)||0;return[o(n,e.offsetWidth),o(r,e.offsetHeight)]}function Aq(e,t,n){let r=e.ownerDocument?.defaultView?.getComputedStyle(e);if(!r||!/^(absolute|fixed)$/.test(r.position))return{ax:0,ay:0};let o=e.computedStyleMap?.(),i=a=>String(o?.get(a)??"")==="auto",s=(a,l)=>i(a)&&!i(l)?-.5:.5;return{ax:s("left","right")+t,ay:s("top","bottom")+n}}function zC(e){let t=0,n=0,r=e;for(;r;){if(t+=r.offsetLeft,n+=r.offsetTop,r!==e){let v=qC(r);t+=v.x,n+=v.y}let S=r.offsetParent;if(!S||S.hasAttribute("data-composition-id"))break;r=S}let o=e._gsap,i=o!==void 0&&"x"in o&&!o.uncache,[s,a]=wq(e),l=(S,v,A)=>i?(Number(S)||0)/100:v&&Math.round(A/2)===Math.round(-v)?-.5:0,c=i?{x:0,y:0}:qC(e),[d,f]=[l(o?.xPercent,s+c.x,e.offsetWidth),l(o?.yPercent,a+c.y,e.offsetHeight)],m=t+e.offsetWidth*(.5+d)+(i?s:0),g=n+e.offsetHeight*(.5+f)+(i?a:0),{ax:E,ay:b}=Aq(e,d,f);return{x:m,y:g,w:e.offsetWidth,h:e.offsetHeight,ax:E,ay:b}}function KC(e){let t=e.ownerDocument?.defaultView?.getComputedStyle(e).transform;if(!t||!t.startsWith("matrix3d("))return 1;let n=t.slice(9,-1).split(","),r=Number.parseFloat(n[15]??"");return Number.isFinite(r)&&r>0?r:1}function XC(e){let t=!!window.MotionPathPlugin,n=document.querySelector(e);return Te(n)?{home:zC(n),perspective:1/KC(n),visible:Vn(n),plugin:t}:{home:null,perspective:1,visible:!0,plugin:t}}var An=1,tk="editing-connect",nk="editing-port",u0=["hello","runtime-snapshot","wait-for-seek","set-loop-start","computed-styles","authored-styles","font-faces","elements-at-point","pointer-targets","describe","ancestors","query","geometry","layers","draft","gesture-start","gesture-base","console-errors","watch-keys","restore-attributes","caption-words","caption-transform","color-grading-status","color-grading-previews","color-grading-playback","watch-geometry","audio-meter","document-markup","set-audio-group-attribute","assign-audio-group","gsap-snapshot","motion-path-home","max-z-index","crop-lift","edit-element","remove-elements","stacking-family","gsap-set","patch-tweens","soft-reload","hold-scenes","mark-scenes-stale","swap-scenes","live-retime","assets-unloaded","text-edit","serve-paused-frames"];var Tq=36e3,_q=32,Rq=["x","y","opacity","scale","rotation","rotationX","rotationY","z"];function dt(e){return Object.prototype.toString.call(e)==="[object Object]"}var Mq=2e3,Cq=64,kq=256,Lq=/^(?:[a-z][a-z0-9-]*|--[\\w\\u0080-\\uffff-]+)$/,_t=(e,t)=>dt(e)&&Object.keys(e).sort().join()===t,gr=e=>e===void 0||dt(e)&&Object.keys(e).length===0?{}:null,o0=e=>typeof e=="string"&&e.length>0&&e.length<=Mq,br=e=>typeof e=="string"&&Pt.test(e);function Pq(e){let t=Object.keys(e).sort().join(),{selector:n,handle:r}=e;return t==="properties,selector"&&o0(n)?{selector:n}:t==="handle,properties"&&br(r)?{handle:r}:null}function YC(e){if(!Array.isArray(e)||e.length>Cq)return null;let t=e.filter(n=>typeof n=="string"&&n.length<=kq&&Lq.test(n));return t.length===e.length?t:null}function ns(e){if(!_t(e,"handles")||!Array.isArray(e.handles))return null;let{handles:t}=e;return!t.length||t.length>Bn?null:t.every(br)?{handles:t}:null}function JC(e){if(!_t(e,"x,y"))return null;let{x:t,y:n}=e;return Number.isFinite(t)&&Number.isFinite(n)?{x:t,y:n}:null}var i0=e=>Number.isSafeInteger(e)&&e>=0;function Nq(e){if(!dt(e))return null;let{group:t,offset:n,...r}=e;return[Object.keys(r).length===0,t===void 0||br(t),n===void 0||i0(n)].includes(!1)?null:{...br(t)&&{group:t},...i0(n)&&{offset:n}}}var qd=(e,t)=>Number.isFinite(e)&&e>=t&&Math.abs(e)<=$o;function rk(e,t,n){return e===null?!0:_t(e,t)?t.split(",").every(r=>qd(e[r],n)):!1}var Fq=/^(?:(?:translate|scale|rotate)(?:[XYZ]|3d)?|skew[XY]?|matrix(?:3d)?|perspective|calc|var|min|max|clamp)$/,Iq=/([\\w-]+)\\(([\\w\\s.,%+\\-*/]*)\\)/g;function Dq(e){if(typeof e!="string"||e.length>512||e.includes("/*"))return!1;let t=e;for(let n="";t!==n;)n=t,t=t.replace(Iq,(r,o)=>Fq.test(o)?"0":r);return/^[\\s0]*$/.test(t)}var Oq=e=>_t(e,"angle,route")&&(e.route==="css"||e.route==="gsap")||_t(e,"angle,route,value")&&e.route==="transform"&&Dq(e.value);function Hq(e){return _t(e,"route,x,y")?e.route==="gsap"&&qd(e.x,-$o)&&qd(e.y,-$o):rk(e,"x,y",-$o)}function Gq(e){return e==null?!0:Oq(e)?Number.isFinite(e.angle)&&Math.abs(e.angle)<=Tq:!1}function Bq(e){return!dt(e)||!br(e.handle)?null:"end"in e?Pd(e):Wq(e)?e:null}function Wq(e){let{handle:t,translate:n,size:r,rotate:o,props:i,...s}=e;return Object.keys(s).length||!("translate"in e)||!("size"in e)?!1:![Hq(n),rk(r,"height,width",0),Gq(o)].includes(!1)&&jq(i,n)}var Uq=e=>_t(e,"seconds,values")&&dt(e.values)&&Number.isFinite(e.seconds)&&e.seconds>=0,Vq=([e,t])=>Rq.includes(e)&&qd(t,-$o),$q=e=>e.includes("x")||e.includes("y");function jq(e,t){if(e==null)return!0;if(!Uq(e))return!1;let n=Object.entries(e.values);return!n.length||t!==null&&$q(n.map(([r])=>r))?!1:n.every(Vq)}function qq(e){if(!dt(e)||!("drafts"in e))return db(e);let{drafts:t,...n}=e,r=db(n),o=ok({drafts:t});return r&&o?{...r,drafts:o.drafts}:null}function ok(e){if(!_t(e,"drafts")||!Array.isArray(e.drafts))return null;let{drafts:t}=e;if(!t.length||t.length>Bn)return null;let n=t.map(Bq);return n.includes(null)?null:{drafts:n}}var zq=64;function Kq(e){if(!_t(e,"combos")||!Array.isArray(e.combos))return null;let{combos:t}=e;return t.length>_q?null:t.every(r=>typeof r=="string"&&r.length<=zq&&Nd(r))?{combos:t}:null}var Xq={hello:gr,"runtime-snapshot":gr,"wait-for-seek":gr,"set-loop-start":e=>{if(!dt(e)||Object.keys(e).join()!=="seconds")return null;let{seconds:t}=e;return t===null?{seconds:t}:typeof t=="number"&&Number.isFinite(t)&&t>=0?{seconds:t}:null},"computed-styles":e=>{if(!dt(e))return null;let t=Pq(e),n=YC(e.properties);return t&&n?{...t,properties:n}:null},"authored-styles":e=>{if(!_t(e,"handle,properties")||!br(e.handle))return null;let t=YC(e.properties);return t?.length?{handle:e.handle,properties:t}:null},"font-faces":gr,"elements-at-point":JC,"pointer-targets":JC,describe:ns,ancestors:ns,query:e=>_t(e,"selector")&&o0(e.selector)?{selector:e.selector}:null,geometry:e=>{if(!dt(e))return null;let{children:t,...n}=e,r=ns(n);return!r||!("children"in e)?r:br(t)?{...r,children:t}:null},layers:e=>gr(e)??Nq(e),draft:ok,"gesture-start":ns,"gesture-base":ns,"console-errors":e=>_t(e,"from")&&i0(e.from)?{from:e.from}:null,"watch-keys":Kq,"restore-attributes":mM,"caption-words":OM,"caption-transform":WM,"color-grading-status":$M,"color-grading-previews":qM,"color-grading-playback":KM,"watch-geometry":Z_,"audio-meter":eC,"document-markup":gr,"set-audio-group-attribute":YM,"assign-audio-group":QM,"gsap-snapshot":gr,"motion-path-home":e=>_t(e,"selector")&&o0(e.selector)?{selector:e.selector}:null,"max-z-index":gr,"crop-lift":e=>_t(e,"handle,lift")&&br(e.handle)&&typeof e.lift=="boolean"?{handle:e.handle,lift:e.lift}:null,"edit-element":iC,"remove-elements":ns,"stacking-family":e=>_t(e,"handle")&&br(e.handle)?{handle:e.handle}:null,"gsap-set":qq,"patch-tweens":EM,"soft-reload":Ib,"hold-scenes":vM,"mark-scenes-stale":wM,"swap-scenes":AM,"live-retime":PM,"assets-unloaded":gr,"text-edit":TC,"serve-paused-frames":e=>_t(e,"channel")&&e.channel instanceof MessagePort?{channel:e.channel}:null};function ik(e){if(!dt(e)||!Number.isSafeInteger(e.id)||e.id<0)return{ok:!1,id:null,code:"malformed",message:"request needs a numeric id"};let t=e.id;if(e.v!==An)return{ok:!1,id:t,code:"unsupported-version",message:"unsupported version"};let n=u0.find(o=>o===e.kind);if(!n)return{ok:!1,id:t,code:"unknown-kind",message:"unknown request kind"};let r=Xq[n](e.params);return r?{ok:!0,id:t,kind:n,params:r}:{ok:!1,id:t,code:"invalid-params",message:`invalid params for ${n}`}}function sk(){let e=0;for(let t of Array.from(document.body?.querySelectorAll("*")??[])){let n=Number.parseInt(getComputedStyle(t).zIndex,10);Number.isFinite(n)&&n>e&&(e=n)}return{zIndex:e}}var c0=null;function ak(e){c0=e}function un(e,t){if(c0)try{c0({source:"hf-preview",type:"analytics",event:e,properties:t??{}})}catch(n){U("runtime.analytics.site1",n)}}var f0="data-hf-edit-base-x",m0="data-hf-edit-base-y",ro="data-hf-edit-original-translate",zd=e=>{let t=parseFloat(e??"");return Number.isFinite(t)?t:0},Xd=e=>{let t=[],n=0,r="";for(let o of e.trim())o==="("&&(n+=1),o===")"&&(n=Math.max(0,n-1)),/\\s/.test(o)&&n===0?(r&&t.push(r),r=""):r+=o;return r&&t.push(r),t},lk=/^-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)px$/,d0=(e,t)=>lk.test(e)&&lk.test(t)?`${parseFloat(e)+parseFloat(t)}px`:`calc(${e} + ${t})`,Yq=(e,t,n)=>{if(!e||e==="none")return`${t} ${n}`;let[r,o,i]=Xd(e);if(r===void 0)return`${t} ${n}`;if(o===void 0)return`${d0(r,t)} ${n}`;let s=i===void 0?"":` ${i}`;return`${d0(r,t)} ${d0(o,n)}${s}`},Jq=e=>{try{e.ownerDocument.defaultView?.gsap?.getProperty?.(e,"x")}catch{}},Qq=e=>{let t=e.style.getPropertyValue("translate").trim();if(t)return t==="none"?"":t;try{let n=e.ownerDocument.defaultView,r=n?n.getComputedStyle(e).getPropertyValue("translate").trim():"";return r==="none"?"":r}catch{return""}},Kd=new WeakMap;function mk(e){Kd.delete(e)}function Zq(e,t){let n=Kd.get(e);if(!t?.force&&n!==void 0&&e.style.getPropertyValue("translate")!==n){un("position_edit_fold_skipped",{hfId:e.getAttribute("data-hf-id")});return}let r=zd(e.getAttribute("data-x"))-zd(e.getAttribute(f0)),o=zd(e.getAttribute("data-y"))-zd(e.getAttribute(m0));e.hasAttribute(ro)||e.setAttribute(ro,Qq(e)),n===void 0&&Jq(e);let i=e.getAttribute(ro)??"",s=Yq(i,`${r}px`,`${o}px`);e.style.setProperty("translate",s),Kd.set(e,e.style.getPropertyValue("translate"))}function Qa(e,t){let n=e.querySelectorAll(`[${ro}]:not([${f0}]):not([${m0}])`);for(let i=0;i<n.length;i++){let s=n[i];if(s===void 0||!mt(s))continue;let a=s.getAttribute(ro)??"";a===""?s.style.removeProperty("translate"):s.style.setProperty("translate",a),s.removeAttribute(ro),Kd.delete(s)}let r=e.querySelectorAll(`[${f0}], [${m0}]`),o=0;for(let i=0;i<r.length;i++){let s=r[i];s===void 0||!mt(s)||(Zq(s,t),o+=1)}return o}var uk="__hfPositionEditsSeekReapplyWrapped",ck=new WeakSet,dk=new WeakMap,fk=new WeakMap;function pk(e){let t=e,n=()=>{try{Qa(t.document)}catch{}},r=f=>typeof f=="function"&&(ck.has(f)||!!f[uk]),o=f=>{ck.add(f);try{Object.defineProperty(f,uk,{value:!0})}catch{}},i=f=>{if(typeof f!="function"||r(f))return f;let m=function(...g){let E=f.apply(this,g);return n(),E};return o(m),m},s=(f,m)=>{let g=dk.get(f);if(g?.has(m))return!0;let E=Object.getOwnPropertyDescriptor(f,m);if(E?.configurable===!1){let v=f[m];return typeof v=="function"&&(f[m]=i(v),n()),!1}let b=f[m],S=E?.set;return Object.defineProperty(f,m,{configurable:!0,enumerable:E?.enumerable??!0,get:()=>b,set:v=>{b=i(v),S?.call(f,v)}}),b=i(b),g??(g=new Set),g.add(m),dk.set(f,g),n(),!0},a=(f,m)=>{let g=fk.get(t),E=Object.getOwnPropertyDescriptor(t,f);if(!g?.has(f)){if(E?.configurable===!1){let v=t[f];return v?s(v,m):!1}let S=t[f];Object.defineProperty(t,f,{configurable:!0,enumerable:E?.enumerable??!0,get:()=>S,set:v=>{S=v,S&&s(S,m)}}),g??(g=new Set),g.add(f),fk.set(t,g)}let b=t[f];return b?s(b,m):!1},l=()=>{let f=a("__hf","seek"),m=a("__player","renderSeek");return f&&m};if(l())return;let c=120,d=t.setInterval(()=>{if(l()){t.clearInterval(d);return}c-=1,c<=0&&t.clearInterval(d)},50)}var p0=(e,t)=>{let n=e.getPropertyValue(t).trim();return n==="none"?"":n};function h0(e,t=!0){let n=e.ownerDocument.defaultView;if(!n)return 0;let r=n.getComputedStyle(e),o=t?p0(r,"rotate"):"",i=p0(r,"scale"),s=p0(r,"transform"),a=c=>{if(!c)return 0;let d=new n.DOMMatrix(c);return Math.atan2(d.b,d.a)*180/Math.PI},l=[o&&`rotate(${o})`,i&&`scale(${i.split(/\\s+/).join(",")})`];try{return a([...l,s].join(" ").trim())}catch{return a(s)}}function e4(e){let t="";for(let n of Array.from(e.ownerDocument.styleSheets)){let r=[];try{r=Array.from(n.cssRules)}catch{}for(let o of r){let i=o.style?.getPropertyValue("transform");i&&e.matches(o.selectorText)&&(t=i)}}return t}function t4(e){let t=e.ownerDocument.defaultView,n=t?.getComputedStyle(e).transform??"none",r=n==="none"?null:new t.DOMMatrix(n);if(!r||r.m41===0&&r.m42===0)return"";let o=e.style.getPropertyValue("transform")||e4(e);return o==="none"?"":o}var n4=/^translate(?:3d|X|Y|Z)?\\(/i,r4=/^rotate\\(\\s*-?[\\d.]+(?:e[+-]?\\d+)?deg\\s*\\)$/i;function o4(e){let t=e.ownerDocument.defaultView?.getComputedStyle(e),n=t?.display==="inline",r=t4(e);if(!r)return{property:"rotate",before:"",after:"",share:h0(e,!1),sign:1,inline:n};let o=Xd(r),i=o.findIndex(b=>!n4.test(b)),s=i<0?o.length:i,a=o.slice(s);r4.test(a[0]??"")&&a.shift();let[l,c]=[o.slice(0,s).join(" "),a.join(" ")],[d=1,f=d]=Xd(t?.getPropertyValue("scale")??"").map(Number.parseFloat),m=e.style,g=[m.getPropertyValue("transform"),m.getPropertyPriority("transform")];m.setProperty("transform",`${l} ${c}`.trim()||"none");let E=h0(e);return m.setProperty("transform",g[0]??"",g[1]??""),{property:"transform",before:l,after:c,share:E,sign:d*f<0?-1:1,inline:n}}var hk=e=>({angle:h0(e),target:o4(e)});var oo=100,i4=.01;function s4(e){let{style:t}=e,n=t.getPropertyValue("translate"),r=t.getPropertyPriority("translate"),o=vd(e),i=s=>{t.setProperty("translate",Ad(o,s));let{left:a,top:l,width:c,height:d}=e.getBoundingClientRect();return c>0||d>0?{x:a+c/2,y:l+d/2}:null};try{let s=i({x:0,y:0}),a=i({x:oo,y:0}),l=i({x:0,y:oo});if(!s||!a||!l)return null;let c=g=>({x:(g.x-s.x)/oo,y:(g.y-s.y)/oo}),[d,f]=[c(a),c(l)],m=g=>Number.isFinite(g.x)&&Number.isFinite(g.y)&&Math.hypot(g.x,g.y)>=i4;return m(d)&&m(f)?{a:d.x,b:d.y,c:f.x,d:f.y}:null}finally{n?t.setProperty("translate",n,r):t.removeProperty("translate")}}function a4(e,t){let{style:n}=e,r=[...xd,"translate"].map(s=>[s,n.getPropertyValue(s),n.getPropertyPriority(s)]),o=Ad(vd(e),{x:0,y:0}),i=(s,a)=>{n.setProperty("translate",o),cb(n,{width:s,height:a});let l=e.getBoundingClientRect();return l.width>0||l.height>0?{x:l.left+l.width/2,y:l.top+l.height/2}:null};try{if(t.width<1||t.height<1)return null;let s=i(t.width,t.height),a=i(t.width+oo,t.height),l=i(t.width,t.height+oo);if(!s||!a||!l)return null;let c=E=>[(E.x-s.x)/oo,(E.y-s.y)/oo],[[d,f],[m,g]]=[c(a),c(l)];return[d,f,m,g].every(Number.isFinite)?{a:d,b:f,c:m,d:g}:null}finally{for(let[s,a,l]of r)a?n.setProperty(s,a,l):n.removeProperty(s)}}var l4=["x","y","xPercent","yPercent","left","top","translateX","translateY"],g0=[...l4,"motionPath"],u4=["rotation","rotationX","rotationY","rotationZ","rotate","rotateX","rotateY","rotateZ"];function gk(e,t){if(t.some(o=>o in e))return!0;let n=e.keyframes;return!n||typeof n!="object"?!1:(Array.isArray(n)?n:[n,...Object.values(n)]).some(o=>!!o&&typeof o=="object"&&t.some(i=>Object.prototype.hasOwnProperty.call(o,i)))}function bk(e){return Object.values(window.__timelines??{}).flatMap(n=>(n?.getChildren?.(!0)??[]).filter(r=>(r.targets?.()??[]).some(o=>o===e||!!e.id&&o?.id===e.id)))}var el=e=>!!e._gsap?.renderTransform,c4=e=>!!e&&typeof e=="object"&&Object.getPrototypeOf(e)===Object.prototype;function yk(e,t=1){let n={...e},o=(t>0?Object.values(e).filter(c4):[]).map(i=>yk(i,t-1));return()=>{for(let i of Object.keys(e))i in n||Reflect.deleteProperty(e,i);Object.assign(e,n);for(let i of o)i()}}function d4(e){let t=e.getAttributeNames(),n=new Map(t.map(r=>[r,e.getAttribute(r)??""]));return()=>{for(let r of e.getAttributeNames())n.has(r)||e.removeAttribute(r);for(let[r,o]of n)e.getAttribute(r)!==o&&e.setAttribute(r,o)}}function Yd(e,t){if(el(e))return t();let n=e,r=n._gsap,o=r?yk(r):()=>Reflect.deleteProperty(n,"_gsap"),i=d4(e);try{return t()}finally{i(),o()}}function Ek(e){let t=He(e),n=window.gsap;if(!t)return null;if(!n?.getProperty)return{x:0,y:0,opacity:1,scale:1};let r=i=>Number(n.getProperty?.(t,i)),o={x:r("x"),y:r("y"),opacity:r("opacity"),scale:r("scaleX")};return Object.values(o).every(Number.isFinite)?{...o,drawsProps:!0}:null}var Za=(e,t)=>Number(window.gsap?.getProperty?.(e,t))||0;function f4(e){let t=bk(e).filter(r=>r.vars&&gk(r.vars,g0));if(!el(e)&&!t.length)return null;let n=t.some(r=>(r.duration?.()??0)>0);return{x:Za(e,"x"),y:Za(e,"y"),moving:n,drawsTranslate:!0}}function m4(e){let t=bk(e).some(n=>n.vars&&gk(n.vars,u4));return!el(e)&&!t?null:Yd(e,()=>Za(e,"rotation"))}function p4(e){let t=yd(window,e)?.matrix;return t?{a:t.a,b:t.b,c:t.c,d:t.d}:null}function Sk(e){let t=e.map(He),{elements:n}=Qi(e,void 0),r=n.map((c,d)=>{let f=t[d];if(!c||!mt(f))return null;let m=m4(f);return{...c,move:s4(f),grow:a4(f,c.layout),gsap:f4(f),gsapAt:Yd(f,()=>({x:Za(f,"x"),y:Za(f,"y")})),gsapRotation:m,cssRotation:m===null?hk(f):null,planar:p4(f)}}),o=document.querySelector("[data-composition-id]")??document.documentElement,i=new Set(t.filter(c=>!!c)),s=new Map,l=tb(o,i).slice(0,Ed).map(c=>bd(c,s));return{elements:r,snap:l}}var h4=new Set(["ease","easeEach","duration","delay","stagger","overwrite","data","id"]),Tn=class extends Error{constructor(t){super(`the preview\'s GSAP state is past the snapshot bound on ${t}`)}};function rs(e){if(e.length>4096)throw new Tn("text length");return e}var xk=e=>typeof e=="string"?rs(e):null,b0=e=>typeof e=="number"&&Number.isFinite(e)?e:0;async function wk(){let e=window;await e.__hfWaitForSeekCompletion?.();let t=e.gsap,n=new y0,r=[],o=new Set;for(let[a,l]of Object.entries(e.__timelines??{})){if(typeof l?.getChildren!="function")continue;let c=l.getChildren(!0).filter(d=>typeof d.targets=="function");for(let d of c)o.add(d);if(r.length>=2048)throw new Tn("timelines");r.push({id:rs(a),time:typeof l.time=="function"?b0(l.time()):null,defaultEase:xk(l.vars?.defaults?.ease),tweens:c.map(d=>n.tween(d))})}let i=(t?.globalTimeline?.getChildren?.(!0,!0,!1)??[]).filter(a=>typeof a.targets=="function"&&!o.has(a)).map(a=>n.tween(a)),s=e.__player?.getTime?.();return{time:typeof s=="number"&&Number.isFinite(s)?s:null,defaultEase:xk(t?.defaults?.().ease),timelines:r,globalTweens:i,targets:n.targets(t)}}var y0=class{constructor(){se(this,"tweens",0);se(this,"fields",0);se(this,"channels",new Map)}tween(t){if(++this.tweens>2048)throw new Tn("tweens");let n=(t.targets?.()??[]).filter(Ce),r=this.plain(t.vars,0),o=Ak(t._pt),i=(t.timeline?.getChildren?.()??[]).map(a=>this.tween(a));for(let a of n)this.note(a,r,o,i);let s=dt(r)?r:{};return{targets:n.map(vn),vars:s,...g4(t),parsed:o,parts:i}}targets(t){if(this.channels.size>512)throw new Tn("targets");return[...this.channels].map(([n,r])=>{if(r.size>64)throw new Tn("channels");let o={},i=l=>{let c=Number(t?.getProperty?.(n,l));Number.isFinite(c)&&(o[l]=c)},s=el(n)||g0.some(l=>r.has(l));Yd(n,()=>{for(let l of r)i(l);if(s)for(let l of["x","y"])l in o||i(l)});let a=n.getAttribute("class")??"";if(a.length>4096)throw new Tn("class names");return{handle:vn(n),id:rs(n.id),className:a,values:o}})}note(t,n,r,o){let i=this.channels.get(t)??new Set;this.channels.set(t,i);let s=dt(n)?[n,...S4(n.keyframes)]:[];for(let a of s)for(let[l,c]of Object.entries(a))!h4.has(l)&&E4(c)&&i.add(l);for(let{p:a}of[...r,...o.flatMap(l=>l.parsed)])i.add(a)}plain(t,n){if(++this.fields>1e5)throw new Tn("tween fields");return Array.isArray(t)?this.list(t,n):b4(t)?this.record(t,n):y4(t)}list(t,n){return vk(n),t.map(r=>this.plain(r,n+1)??null)}record(t,n){vk(n);let r={};for(let[o,i]of Object.entries(t)){let s=this.plain(i,n+1);s!==void 0&&(r[rs(o)]=s)}return r}};function g4(e){return{start:b0(e.startTime?.()),duration:b0(e.duration?.()),from:!!e._from,initted:!!e._initted}}var b4=e=>dt(e)&&[Object.prototype,null].includes(Object.getPrototypeOf(e));function vk(e){if(e>=6)throw new Tn("nesting")}function y4(e){return typeof e=="number"?Number.isFinite(e)?e:void 0:typeof e!="string"?typeof e=="boolean"||e===null?e:void 0:rs(e)}var E4=e=>typeof e=="number"||typeof e=="string"||Array.isArray(e);function S4(e){return Array.isArray(e)?e.filter(dt):dt(e)?[e,...Object.values(e).filter(dt)]:[]}function Ak(e,t=new Set){let n=[];for(let r=e;r&&!t.has(r);r=r._next)if(t.add(r),typeof r.p=="string"&&typeof r.s=="number"&&typeof r.c=="number"&&n.push({p:rs(r.p),s:r.s,c:r.c}),n.push(...Ak(r.d?._pt,t)),n.length>64)throw new Tn("parsed channels");return n}var E0=new WeakMap;function x4(e){let t=r=>`"${r.replace(/["\\\\]/g,"\\\\$&")}"`,n=e.getAttribute("data-hf-id");return n?`[data-hf-id=${t(n)}]`:e.id?`[id=${t(e.id)}]`:null}function Tk({handle:e,lift:t}){let n=He(e);if(!n)return{lifted:!1,clipPath:null};E0.get(n)?.remove(),E0.delete(n);let r=window.getComputedStyle(n).clipPath.trim(),o=t?x4(n):null;if(!o)return{lifted:!1,clipPath:r};let i=document.createElement("style");return i.textContent=`${o}{clip-path:none!important}`,(document.head??document.documentElement).append(i),E0.set(n,i),{lifted:!0,clipPath:r}}function v4(e){if(typeof e!="object"||e===null)return!0;let t=e;return t.isLoaded===!0||typeof t.totalFrames=="number"&&t.totalFrames>0}var w4=3,A4=3;function _k(e,t){for(let n of e.querySelectorAll("video, audio")){let r=n;if(!r.error&&r.networkState!==A4&&r.readyState<w4)return!0}return(t??[]).some(n=>!v4(n))}function T4(e){let t=Jd(e);return t?t.isContentEditable?!0:S0(t,M4)!==null:!1}function _4(e){return T4(e)||S0(Jd(e),R4)!=null}var R4="[role=\'slider\'],video[controls],audio[controls]",M4=["input","textarea","select","[contenteditable]:not([contenteditable=\'false\'])","[role=\'textbox\']","[role=\'searchbox\']","[role=\'combobox\']","[role=\'switch\']","[role=\'dialog\'][aria-modal=\'true\']",".cm-editor"].join(",");function Jd(e){if(!e||typeof e!="object")return null;let t=e;if(typeof t.closest!="function")return null;let n=t.shadowRoot?.activeElement;return n?Jd(n):e}function S0(e,t){for(let n=e;n;){let r=n.closest(t);if(r)return r;n=n.getRootNode?.()?.host??null}return null}var C4=["button","a[href]","[role=\'button\']","[role=\'checkbox\']","[role=\'menuitem\']","[role=\'menuitemradio\']","[role=\'radio\']","[role=\'spinbutton\']"].join(",");function Rk(e){return _4(e)?!0:S0(Jd(e),C4)!=null}function Mk(){return{html:document.documentElement.outerHTML,baseURI:document.baseURI}}var k4=new Set(["html","head","body","script","style","link","meta","template","noscript"]),L4=e=>e.hasAttribute("data-composition-id")&&!e.parentElement?.closest("[data-composition-id]");function P4(e){return!e||k4.has(e.localName)||L4(e)?!1:e.matches(fa)}function Ck({handles:e}){let t=e.map(He);if(!t.every(P4))return{removed:0};let n=[...new Set(t)].filter((r,o,i)=>!i.some(s=>s!==r&&s.contains(r)));for(let r of n)r.remove();return{removed:n.length}}var kk=256,Qd=e=>e.slice(0,Ye);function Lk(){return[...document.styleSheets].flatMap(e=>{try{return[...e.cssRules]}catch{return[]}})}var N4=e=>"selectorText"in e,F4=e=>e.cssText.startsWith("@font-face");function I4(e,t){try{return e.matches(t)}catch{return!1}}function Pk({handle:e,properties:t}){let n=He(e);if(!n)return{styles:null};let r=n.style,o=Lk().filter(N4),i={};for(let s of t){let a=o.filter(c=>c.style.getPropertyValue(s)&&I4(n,c.selectorText)),l=r?.getPropertyValue(s)||a.at(-1)?.style.getPropertyValue(s);l&&(i[s]=Qd(l))}return{styles:i}}function Nk(){let e=new Set;for(let n of document.fonts??[]){if(e.size>=kk)break;e.add(Qd(n.family))}let t=Lk().filter(F4).slice(0,kk).map(n=>({family:Qd(n.style.getPropertyValue("font-family")),src:Qd(n.style.getPropertyValue("src"))}));return{families:[...e],ownFaces:t}}function Ok(e,t=[]){for(let n of e)n.id&&n.parentId&&t.push([n.id,n.parentId]),Ok(n.children,t);return t}var tl=null;function D4(){if(tl)return tl.seen;let e=Reflect.get(window,Cv),t=Array.isArray(e)?e.map(String):[],n=globalThis.console.error;globalThis.console.error=(...i)=>{n.apply(globalThis.console,i);let s=kv(i);s!==null&&t.push(s)};let r=i=>t.push(i.message||String(i));return window.addEventListener("error",r),tl={seen:t,stop:()=>{globalThis.console.error=n,window.removeEventListener("error",r)}},t}var Zo=new Map;function Hk(e,t){let{type:n,key:r,code:o,altKey:i,ctrlKey:s,metaKey:a,shiftKey:l,repeat:c}=t,d={v:An,event:"key",key:{type:n==="keyup"?"keyup":"keydown",key:r,code:o,altKey:i,ctrlKey:s,metaKey:a,shiftKey:l,repeat:c}};e.postMessage(d)}function Fk(e){if(!(e.defaultPrevented||Rk(e.target)))for(let[t,n]of Zo)n.combos.some(r=>FM(e,r))&&(e.preventDefault(),n.down.add(e.code||e.key),Hk(t,e))}function Ik(e){for(let[t,n]of Zo)n.down.delete(e.code||e.key)&&Hk(t,e)}function Gk(e){e?(window.addEventListener("keydown",Fk,!0),window.addEventListener("keyup",Ik,!0)):(window.removeEventListener("keydown",Fk,!0),window.removeEventListener("keyup",Ik,!0))}function O4(e,t){if(t.length===0)Zo.delete(e);else{let n=Zo.get(e)?.down??new Set;Zo.set(e,{combos:t.map(r=>Nd(r)),down:n})}return Gk(Zo.size>0),{watching:t.length}}var H4={hello:()=>({version:An,kinds:[...u0]}),"runtime-snapshot":()=>({playerReady:!!window.__player,startupError:typeof window.__hfStartupError=="string"?window.__hfStartupError:null,clipManifest:window.__clipManifest??null,clipParents:Ok(window.__clipTree?.roots??[])}),"wait-for-seek":async()=>{let e=window.__hfWaitForSeekCompletion;return typeof e!="function"?{waited:!1}:(await e(),{waited:!0})},"set-loop-start":({seconds:e})=>{let t=window.__hf?.setLoopStart;return typeof t!="function"?{applied:!1}:(t(e),{applied:!0})},"computed-styles":e=>{let{properties:t}=e,n="handle"in e?He(e.handle):document.querySelector(e.selector);if(!n)return{styles:null};let r=window.getComputedStyle(n),o={};for(let i of t){let s=i==="opacity"?Qu(n,r):r.getPropertyValue(i);s&&(o[i]=s)}return{styles:o}},"authored-styles":Pk,"font-faces":()=>Nk(),"elements-at-point":({x:e,y:t})=>({elements:B_(e,t)}),"pointer-targets":({x:e,y:t})=>BC(e,t),describe:({handles:e})=>({elements:W_(e)}),ancestors:({handles:e})=>({ancestors:U_(e)}),query:({selector:e})=>V_(e),geometry:({handles:e,children:t})=>Qi(e,t),layers:({group:e,offset:t})=>VC(e,t),draft:({drafts:e})=>({...ts(e),gsapSetTakesDrafts:!0}),"gesture-start":({handles:e})=>Sk(e),"gesture-base":({handles:e})=>({elements:e.map(Ek)}),"console-errors":({from:e})=>{let t=D4(),n=t.slice(e,e+Wn);return{errors:n,truncated:e+n.length<t.length}},"watch-keys":({combos:e},t)=>O4(t,e),"restore-attributes":pM,"caption-words":HM,"caption-transform":VM,"color-grading-status":jM,"color-grading-previews":zM,"color-grading-playback":XM,"watch-geometry":(e,t)=>tR(t,e,An),"audio-meter":e=>tC(e,window.__hf?.audioMeter),"document-markup":Mk,"set-audio-group-attribute":JM,"assign-audio-group":e=>ZM(e,He),"gsap-snapshot":()=>wk(),"motion-path-home":({selector:e})=>XC(e),"max-z-index":()=>sk(),"crop-lift":Tk,"edit-element":sC,"remove-elements":Ck,"stacking-family":jC,"gsap-set":LR,"patch-tweens":SM,"soft-reload":Db,"hold-scenes":TM,"mark-scenes-stale":_M,"swap-scenes":RM,"live-retime":NM,"assets-unloaded":()=>({unloaded:_k(document,window.__hfLottie)}),"serve-paused-frames":({channel:e})=>{let t=window.__hf?.setPausedVideoFrameProvider;return t?(t(e_(e)),{served:!0}):(e.close(),{served:!1})},"text-edit":(e,t)=>CC(e,t,An)};function G4(e){let t=n=>{try{e.postMessage(n)}catch(r){n.ok?t(Dk(n.id,r)):U("editingAgent.reply",r)}};e.onmessage=n=>{let r=ik(n.data);if(!r.ok){t({v:An,id:r.id,ok:!1,error:{code:r.code,message:r.message}});return}let o=H4[r.kind];Promise.resolve().then(()=>o(r.params,e)).then(i=>t({v:An,id:r.id,ok:!0,result:i}),i=>t(Dk(r.id,i)))}}function Dk(e,t){let n=t instanceof Error?t.message:String(t);return{v:An,id:e,ok:!1,error:{code:"failed",message:n.slice(0,500)}}}function Bk(e=window.parent){let t=new Set,n=r=>{if(e===window||r.source!==e)return;let o=r.data;if(!dt(o)||o.source!=="hf-parent"||o.type!==tk||o.v!==An||!Rv(document))return;let i=new MessageChannel,s=i.port1;t.add(s),G4(s);try{e.postMessage({source:"hf-preview",type:nk,v:An},"*",[i.port2])}catch(a){U("editingAgent.handoff",a),s.close(),t.delete(s);return}cM()};return window.addEventListener("message",n),{dispose(){window.removeEventListener("message",n);for(let r of t)r.close();t.clear(),tl?.stop(),tl=null,Zo.clear(),Gk(!1),rb(),$d()}}}function B4(e){let t=e.toLowerCase().replace(/[^a-z0-9]+/g,"-"),n=0,r=t.length;for(;n<r&&t[n]==="-";)n++;for(;r>n&&t[r-1]==="-";)r--;let o=t.slice(n,r);return o.length>0?o:"node"}function os(e){return`--${B4(e)}`}function Wk(e){let t=new Map;for(let n of e){let r=os(n),o=t.get(r);o?o.includes(n)||o.push(n):t.set(r,[n])}return[...t.values()].filter(n=>n.length>1)}function x0(e){let n=e.closest("[data-composition-id]")?.getAttribute("data-composition-id")?.trim()??"";return n?window.__hfVariablesByComp?.[n]:void 0}function Zd(e){let t=window,n=x0(e);if(n)return n;let r=t.__hyperframes?.getVariables?.();return r&&typeof r=="object"?r:t.__hfVariables??{}}function Vk(){if(typeof document>"u")return{};let e=$k(),t={};for(let o of e)Object.assign(t,nl(o));let n=tf(),r={...t,...n};for(let o of e)w0(o,r);return r}function $k(){let e=new Set;document.documentElement?.hasAttribute("data-composition-variables")&&e.add(document.documentElement);for(let t of Array.from(document.querySelectorAll("[data-composition-variables]")))x0(t)||e.add(t);return e}function jk(){return typeof document>"u"?[]:Array.from($k(),e=>e.getAttribute("data-composition-variables")??"")}var Uk=new Set;function qk(e){let t=e?.getAttribute("data-composition-variables");if(!t)return[];let n;try{n=JSON.parse(t)}catch{return[]}return Array.isArray(n)?n.filter(r=>!!r&&typeof r=="object"):[]}function W4(e,t){return t?.trim()||e.getAttribute("data-composition-id")?.trim()||e.querySelector("[data-composition-id]")?.getAttribute("data-composition-id")?.trim()||"composition"}function U4(e){return Array.isArray(e.options)?e.options.map(t=>t&&typeof t=="object"?t.value:t).filter(t=>typeof t=="string"||typeof t=="number"):[]}function V4(e,t){if(typeof e.id!="string")return null;let n=t[e.id];if(n==null||"default"in e&&String(n)===String(e.default))return null;let r=U4(e);return r.length===0||r.some(o=>String(o)===String(n))?null:{id:e.id,value:n,allowed:r}}function w0(e,t,n){if(!e)return;let r=qk(e);if(r.length===0)return;let o=W4(e,n);for(let i of r){let s=V4(i,t);if(!s)continue;let a=`${o}|${s.id}|${String(s.value)}`;if(Uk.has(a))continue;Uk.add(a);let l="default"in i?JSON.stringify(i.default):"the composition default";globalThis.console.warn(`[hyperframes] runtime_unknown_enum_value: ${o} variable "${s.id}" got ${JSON.stringify(s.value)}, which is not a declared option (${s.allowed.join(", ")}). Rendering ${l} instead.`)}}function nl(e){let t={};for(let n of qk(e))typeof n.id!="string"||!("default"in n)||(t[n.id]=n.default);return t}var v0="data-hf-css-vars";function ef(e){return"style"in e&&typeof e.style?.setProperty=="function"}function A0(e,t){if(!ef(e))return;let n=[];for(let[r,o]of Object.entries(t))if(typeof o=="string"&&o!==""||typeof o=="number"){let i=os(r);e.style.setProperty(i,String(o)),n.push(i)}n.length>0&&e.setAttribute(v0,n.join(" "))}function zk(e,t,n){let r={};for(let[o,i]of Object.entries(t)){let s=os(o);((ef(e)?e.style.getPropertyValue(s):"")||(n?n.getComputedStyle(e).getPropertyValue(s):"")).trim()===""&&(r[o]=i)}return r}function Kk(e){if(!ef(e))return;let t=e.getAttribute(v0);if(t){for(let n of t.split(" "))n.startsWith("--")&&e.style.removeProperty(n);e.removeAttribute(v0)}}function Xk(e){let t=new Set;e.documentElement?.hasAttribute("data-composition-variables")&&t.add(e.documentElement);for(let o of Array.from(e.querySelectorAll("[data-composition-variables]")))t.add(o);let n=tf(),r=[];for(let o of t)r.push(...$4(o,n,e.defaultView));for(let o of Wk(r))globalThis.console.warn(`composition variables ${o.join(", ")} collapse to the same CSS property ${os(o[0]??"")}. Rename one to avoid cross-talk`)}function $4(e,t,n){if(!ef(e))return[];let r=nl(e),o={};for(let[i,s]of Object.entries(r)){if(i in t)continue;let a=os(i);(e.style.getPropertyValue(a)||(n?n.getComputedStyle(e).getPropertyValue(a):"")).trim()===""&&(o[i]=s)}for(let[i,s]of Object.entries(t))i in r&&(o[i]=s);return A0(e,o),Object.keys(r)}function Yk(e){let t=e.getAttribute("data-variable-values");if(!t)return{};let n;try{n=JSON.parse(t)}catch{return{}}return!n||typeof n!="object"||Array.isArray(n)?{}:n}function tf(){if(typeof window>"u")return{};let e=window.__hfVariables;return!e||typeof e!="object"||Array.isArray(e)?{}:e}function nf(e,t,n,r){let o=!1;try{e.pause()}catch(i){o=!0,U(r,i)}try{e.currentTime=t}catch(i){U(n,i)}if(o)try{e.pause()}catch(i){U(r,i)}}function Jk(e){let t=[],n=(m,g=()=>m.getAnimations())=>{if(typeof m.getAnimations!="function")return[];try{return g()}catch{return[]}},r=m=>{let g=new Map;if(t.length===0)return g;let E=typeof CSSAnimation<"u";for(let b of n(document,m)){if(E&&!(b instanceof CSSAnimation))continue;let S=b.effect;if(!S?.target||S.pseudoElement)continue;let v=g.get(S.target);v?v.push(b):g.set(S.target,[b])}return g},o=(m=[],g=[])=>[...g,...m.filter(E=>!g.includes(E)&&E.playState!=="idle")],i=m=>{let g=m.closest("[data-start]")??m;return e?.resolveStartSeconds?e.resolveStartSeconds(g):Number.parseFloat(g.getAttribute("data-start")??"0")||0},s=m=>{let g=A=>(A||"").split(",").map(x=>Number.parseFloat(x)/(x.trim().endsWith("ms")?1e3:1)),E=g(m.animationDuration),b=g(m.animationDelay),S=m.animationName.split(","),v=0;return S.forEach((A,x)=>{if(A.trim()==="none")return;let C=b[x%b.length]+E[x%E.length];C>v&&(v=C)}),{cycleSeconds:v,delays:S.map((A,x)=>b[x%b.length]||0)}},a=(m,g)=>{let E=null;try{E=m.effect?.getComputedTiming?.()??null}catch(S){U("runtime.adapters.css.site5",S)}if(!E)return{};let b=Number(E.endTime);return Number.isFinite(b)?{endSeconds:g+b/1e3}:{unbounded:!0}},l=(m,g)=>{for(let E of m)nf(E,g,"runtime.adapters.css.site1","runtime.adapters.css.site2")},c=m=>{for(let g of m)try{g.play()}catch(E){U("runtime.adapters.css.site3",E)}},d=m=>{for(let g of m)try{g.pause()}catch(E){U("runtime.adapters.css.site4",E)}},f=m=>{m.baseDelay?m.el.style.animationDelay=m.baseDelay:m.el.style.removeProperty("animation-delay"),m.basePlayState?m.el.style.animationPlayState=m.basePlayState:m.el.style.removeProperty("animation-play-state")};return{name:"css",discover:()=>{for(let E of t)f(E);let m=new Map(t.map(E=>[E.el,E.handles]));t=[];let g=document.querySelectorAll("*");for(let E of g){if(!Te(E))continue;let b=window.getComputedStyle(E);!b.animationName||b.animationName==="none"||t.push({el:E,baseDelay:E.style.animationDelay||"",basePlayState:E.style.animationPlayState||"",...s(b),handles:m.get(E)})}},getAnimationCycleEndSeconds:()=>{let m=0;for(let g of t)!g.el.isConnected||g.cycleSeconds<=0||(m=Math.max(m,i(g.el)+g.cycleSeconds));return m>0?m:null},getInferredDurationSeconds:()=>{let m=0;for(let g of t){if(!g.el.isConnected)continue;let E=i(g.el);for(let b of n(g.el)){let S=a(b,E);S.endSeconds!=null&&(m=Math.max(m,S.endSeconds))}}return m>0?m:null},seek:m=>{let g=Number(m.time)||0,E=r(m.pageAnimations);for(let b of t)b.handles=o(b.handles,E.get(b.el));for(let b of t){if(!b.el.isConnected)continue;let S=i(b.el),v=Math.max(0,g-S)*1e3;if(b.handles?.length){b.el.style.animationDelay!==b.baseDelay&&f(b),l(b.handles,v);continue}b.el.style.animationPlayState="paused",b.el.style.animationDelay=b.delays.map(A=>`${Number((A-v/1e3).toFixed(3))}s`).join(", ")}},pause:m=>{let g=r(m?.pageAnimations);for(let E of t){if(!E.el.isConnected)continue;let b=g.get(E.el);b&&(d(b),f(E))}},play:()=>{let m=r();for(let g of t)g.el.isConnected&&(f(g),c(m.get(g.el)??[]))},revert:()=>{t=[]}}}function Qk(){return{name:"animejs",discover:()=>{try{let e=window.anime;if(!e||typeof e.running>"u")return;let t=e.running;if(!Array.isArray(t)||t.length===0)return;let n=window.__hfAnime??[],r=new Set(n);for(let o of t)r.has(o)||n.push(o);window.__hfAnime=n}catch(e){U("runtime.adapters.animejs.site1",e)}},seek:e=>{let t=Math.max(0,(Number(e.time)||0)*1e3),n=window.__hfAnime;if(!(!n||n.length===0))for(let r of n)try{typeof r.seek=="function"&&r.seek(t)}catch(o){U("runtime.adapters.animejs.site2",o)}},pause:()=>{let e=window.__hfAnime;if(!(!e||e.length===0))for(let t of e)try{typeof t.pause=="function"&&t.pause()}catch(n){U("runtime.adapters.animejs.site3",n)}},play:()=>{let e=window.__hfAnime;if(!(!e||e.length===0))for(let t of e)try{typeof t.play=="function"&&t.play()}catch(n){U("runtime.adapters.animejs.site4",n)}},revert:()=>{}}}function n1(e){let t=r=>{let o=e1(r),i=o&&typeof o.closest=="function"?o.closest("[data-composition-id]"):null;return i&&e?.resolveStartSeconds?e.resolveStartSeconds(i):0},n=(r,o)=>Math.max(0,o-t(r));return{name:"lottie",discover:()=>{try{let r=window.lottie;if(r&&typeof r.getRegisteredAnimations=="function"){let o=r.getRegisteredAnimations();if(Array.isArray(o)&&o.length>0){let i=window.__hfLottie??[],s=new Set(i);for(let a of o)s.has(a)||i.push(a);window.__hfLottie=i}}}catch(r){U("runtime.adapters.lottie.site1",r)}},seek:r=>{let o=Math.max(0,Number(r.time)||0),i=window.__hfLottie;if(!(!i||i.length===0))for(let s of i)try{let a=n(s,o),l=s.loop===!0;if(rf(s)){let c=a*s.frameRate;s.totalFrames>0&&l?s.goToAndStop(T0(c,s.totalFrames),!0):s.totalFrames>0&&c>=s.totalFrames?s.goToAndStop(s.totalFrames-1,!0):s.goToAndStop(a*1e3,!1)}else if(_0(s)){if(typeof s.setFrame=="function"){let c=s.totalFrames??0,d=s.duration??0;if(!Number.isFinite(c)||c<=0||!Number.isFinite(d)||d<=0)continue;let f=a*c/d;s.setFrame(Math.min(l?T0(f,c):f,c-1))}else if(typeof s.setCurrentRawFrameValue=="function"){let c=s.totalFrames??0,d=s.frameRate??30,f=l&&c>0?T0(a*d,c):a*d;c>0&&s.setCurrentRawFrameValue(Math.min(f,c-1))}else if(typeof s.seek=="function"){let c=s.duration??0;if(Number.isFinite(c)&&c>0){let d=Math.min(100,(l?a%c:a)/c*100);s.seek(d)}}}}catch(a){U("runtime.adapters.lottie.site2",a)}},pause:()=>{let r=window.__hfLottie;if(!(!r||r.length===0))for(let o of r)try{(rf(o)||_0(o))&&o.pause()}catch(i){U("runtime.adapters.lottie.site3",i)}},revert:()=>{},getInferredDurationSeconds:()=>Zk((r,o)=>o),getAnimationCycleEndSeconds:()=>Zk((r,o)=>e1(r)?.isConnected===!1?null:t(r)+o)}}function Zk(e){let t=window.__hfLottie;if(!t||t.length===0)return null;let n=0,r=!1;for(let o of t){let i=null;try{let s=j4(o);i=s==null?null:e(o,s)}catch(s){U("runtime.adapters.lottie.site4",s)}i!=null&&(r=!0,n=Math.max(n,i))}return r?n:null}function e1(e){return rf(e)?e.wrapper:e.canvas}function T0(e,t){let n=e%t;return t-n<1e-6?0:n}function t1(e,t){return!Number.isFinite(e)||!e||e<=0||!Number.isFinite(t)||!t||t<=0?null:e/t}function j4(e){return rf(e)?t1(e.totalFrames,e.frameRate):_0(e)?Number.isFinite(e.duration)&&(e.duration??0)>0?e.duration??null:t1(e.totalFrames,e.frameRate):null}function rf(e){return typeof e=="object"&&e!==null&&typeof e.goToAndStop=="function"}function _0(e){return typeof e=="object"&&e!==null&&typeof e.pause=="function"&&("totalFrames"in e||"duration"in e)}function r1(){let e=null,t=0,n=null,r=null,o=null,i=null,s=()=>{if(typeof window>"u")return null;let d=window.THREE?.DefaultLoadingManager;return!d||typeof d!="object"||typeof d.itemsLoaded!="number"||typeof d.itemsTotal!="number"?null:d},a=c=>{i||c.itemsTotal<=c.itemsLoaded||(i=new Promise(d=>{c.onLoad=function(){try{o?.call(this)}finally{i=null,c.onLoad=o??null,d()}}}))},l=c=>{n!==c&&(n=c,r=c.onStart??null,o=c.onLoad??null,c.onStart=function(d,f,m){try{r?.call(this,d,f,m)}finally{a(c)}})};return{name:"three",discover:()=>{let c=s();c&&(l(c),a(c))},seek:c=>{e=Math.max(0,Number(c.time)||0),t=e,window.__hfThreeTime=e,id(e)},pause:()=>{e==null&&(e=Math.max(0,t))},play:()=>{e=null},revert:()=>{e=null,t=0},getReadyPromise:()=>{let c=s();return!c||c.itemsTotal<=c.itemsLoaded?null:(i||a(c),i)}}}function $n(e){let t=null,n=new WeakSet;return{name:e.name,discover:()=>{},seek:()=>{},pause:()=>{},play:()=>{},revert:()=>{},getReadyPromise:()=>{let r=e.getInstances();if(r.length===0)return null;let o=r.filter(i=>!n.has(i));return o.length===0?null:t||(t=Promise.allSettled(o.map(i=>e.waitFor(i).then(()=>{n.add(i)}))).then(()=>{t=null}),t)}}}function o1(){return $n({name:"mapbox",getInstances:()=>{if(typeof window>"u")return[];let e=window.__hfMapbox;return Array.isArray(e)?e:[]},waitFor:e=>new Promise(t=>{if(e.loaded()){t();return}e.on("load",t)})})}function i1(){return $n({name:"leaflet",getInstances:()=>{if(typeof window>"u")return[];let e=window.__hfLeaflet;return Array.isArray(e)?e:[]},waitFor:e=>new Promise(t=>e.whenReady(t))})}function s1(){return $n({name:"google-maps",getInstances:()=>{if(typeof window>"u")return[];let e=window.__hfGoogleMaps;return Array.isArray(e)?e:[]},waitFor:e=>new Promise(t=>{let n=e.addListener("tilesloaded",()=>{n.remove(),t()})})})}function a1(){return $n({name:"maplibre",getInstances:()=>{if(typeof window>"u")return[];let e=window.__hfMaplibre;return Array.isArray(e)?e:[]},waitFor:e=>new Promise(t=>{if(e.loaded()){t();return}e.on("load",t)})})}function l1(){return $n({name:"d3",getInstances:()=>{if(typeof window>"u")return[];let e=window.__hfD3;return Array.isArray(e)?e:[]},waitFor:e=>e.end()})}var q4=250;function u1(){let e=null,t=0,n=null,r=()=>{n!==null&&(Yu(n),n=null)},o=()=>{n===null&&document.querySelector("[data-composition-id][data-requires-webgpu]")&&(n=Xu(()=>{e!==null&&(l_()||(window.__hfTypegpuTime=e,sd(e)))},q4))};return{name:"typegpu",discover:()=>{},seek:i=>{e=Math.max(0,Number(i.time)||0),t=e,window.__hfTypegpuTime=e,id(e)},pause:()=>{e==null&&(e=Math.max(0,t)),o()},play:()=>{r(),e=null},revert:()=>{r(),e=null,t=0}}}var is=new Map,c1=()=>is.size>0;function d1(e){if(is.has(e.element))throw new Error("This element already has a frame source");let t=e.sourceRange;if(t&&(!Number.isFinite(t.start)||t.start<0||!Number.isFinite(t.duration)||t.duration<=0||!Number.isFinite(t.fps)||t.fps<=0))throw new Error("Frame source ranges require a nonnegative start, positive duration and FPS");let n=new AbortController,r=new Promise(c=>{n.signal.addEventListener("abort",()=>c(),{once:!0})}),o=Promise.race([Promise.resolve(e.ready),r]);o.catch(()=>{});let i=null,s=null,a=async()=>{let c;try{for(await o;!n.signal.aborted&&i!==null;){let d=i;i=null;try{await Promise.race([e.render(d,n.signal),r])}catch(f){c??(c={reason:f})}}if(c)throw c.reason}finally{i=null,s=null}},l={element:e.element,ready:o,seek(c){return i=t?t.start+Math.min(Math.max(0,c),Math.max(0,t.duration-1/t.fps)):c,s??(s=a()),s},dispose(){n.signal.aborted||(n.abort(),i=null,is.delete(e.element),e.dispose?.())}};return is.set(e.element,l),l.dispose}function f1(e){let t=new Set,n=[],r=null,o=()=>{for(let a of t)is.get(a.element)!==a&&t.delete(a);let s=[];for(let[a,l]of is){if(!a.isConnected){l.dispose();continue}t.has(l)||(t.add(l),ot(l.ready,"frame-source")),s.push([a,l])}return s},i=new MutationObserver(()=>{o()});return i.observe(document,{childList:!0,subtree:!0}),{name:"frame-source",discover:()=>{o()},pause:()=>{},seek:({time:s})=>{for(let[a,l]of o()){let c=e.start(a),d=e.duration(a),f=c+(d??1/0);if(!Tc(s,c,f,e.canonicalFps(),e.compositionDuration()))continue;let g=Math.max(0,s-c),E=Bt(a)+Wr(Yt(a),g);ot(l.seek(E),"frame-source")}},getReadyPromise:()=>{let s=o().map(([,a])=>a);return s.length===0?null:((s.length!==n.length||s.some((a,l)=>a!==n[l]))&&(n=s,r=Promise.all(s.map(a=>a.ready))),r)},revert:()=>{i.disconnect();for(let s of t)s.dispose();t.clear()}}}function m1(e){let t=e.nextElementSibling;if(xt(t)&&t.classList.contains("__render_frame__")&&t.complete&&t.naturalWidth>0)return t;let n=xn(e);return n&&n.complete&&n.naturalWidth>0?n:$i(e)}function p1(){for(let e of[globalThis.CanvasRenderingContext2D,globalThis.OffscreenCanvasRenderingContext2D]){if(!e?.prototype?.drawImage)continue;let t=e.prototype.drawImage;if(t.__hfVideoPatched)continue;let n=function(...r){Ee(r[0])&&(r[0]=$i(r[0])??r[0]),t.apply(this,r)};n.__hfVideoPatched=!0,e.prototype.drawImage=n}}function h1(){let e=globalThis.GPUDevice,t=e?.prototype.importExternalTexture;if(!e||typeof t!="function"||t.__hfVideoPatched)return;let n=function(r){let o=Ee(r.source)?o_(r.source):null;return t.call(this,o?{...r,source:o}:r)};n.__hfVideoPatched=!0,e.prototype.importExternalTexture=n}function g1(){let e=globalThis.GPUQueue;if(!e?.prototype?.copyExternalImageToTexture)return;let t=e.prototype.copyExternalImageToTexture;e.prototype.copyExternalImageToTexture=function(n,r,o){if(Ee(n?.source)){let i=m1(n.source);if(i)return t.call(this,{...n,source:i},r,o)}return t.call(this,n,r,o)}}function b1(){let e=[globalThis.WebGL2RenderingContext,globalThis.WebGLRenderingContext],t=["texImage2D","texSubImage2D"];for(let n of e){let r=n?.prototype;if(r)for(let o of t){let i=r[o];if(typeof i!="function"||i.__hfVideoPatched)continue;let s=function(...a){let l=a.length-1,c=a[l];if(Ee(c)){let d=m1(c);d&&(a[l]=d)}return i.apply(this,a)};s.__hfVideoPatched=!0,r[o]=s}}}var y1=e=>typeof CSSAnimation<"u"&&e instanceof CSSAnimation||typeof CSSTransition<"u"&&e instanceof CSSTransition;function E1(){let e=!1,t=0,n=!1,r,o,i,s=new Set,a=new WeakMap,l=(v=()=>document.getAnimations())=>{if(!document.getAnimations)return[];try{return v()}catch{return[]}},c=v=>{let A=Number(v.currentTime);return Number.isFinite(A)&&A>0?A:0},d=(v,A)=>A<=0?v:v>=A?Math.max(0,v-A):v,f=(v,A)=>!e&&A===0&&(v.playState==="running"||v.playState==="finished")&&v.playbackRate===1&&!!document.timeline&&v.timeline===document.timeline&&!y1(v),m=(v,A)=>{let x=a.get(v);if(x)return x;let C={compositionTimeMs:A,animationTimeMs:f(v,A)?0:e?d(c(v),A):c(v)};return a.set(v,C),C},g=(v,A)=>{if(!s.has(v)){s.add(v);let x=()=>{s.delete(v)};try{v.addEventListener("finish",x,{once:!0}),v.addEventListener("cancel",x,{once:!0})}catch(C){U("runtime.adapters.waapi.site4",C)}}m(v,A)},E=(v,A)=>{for(let x of v)g(x,A)},b=()=>{if(n||typeof Element>"u")return;let v=Element.prototype;if(typeof v.animate!="function"||v.__hfOriginalAnimate)return;let A=v.animate;try{Object.defineProperty(v,"__hfOriginalAnimate",{value:A,configurable:!0});let x=function(...C){let O=A.apply(this,C);return g(O,t),O};v.animate=x,r=v,o=A,i=x,n=!0}catch{}},S=v=>{let A=null;try{A=v.effect?.getComputedTiming?.()??null}catch(O){U("runtime.adapters.waapi.site4",O)}if(!A)return{};let x=Number(A.endTime);return Number.isFinite(x)?{endSeconds:(a.get(v)?.compositionTimeMs??0)/1e3+x/1e3}:{unbounded:!0}};return{name:"waapi",discover:()=>{b(),E(l(),t),e=!0},seek:v=>{let A=Math.max(0,(Number(v.time)||0)*1e3);t=A,(!e||s.size>0)&&E(l(v.pageAnimations),e?A:0);for(let x of s){if(x.playState==="idle"&&y1(x)){s.delete(x);continue}let C=e?m(x,A):m(x,0),O=C.animationTimeMs+Math.max(0,A-C.compositionTimeMs);nf(x,O,"runtime.adapters.waapi.site1","runtime.adapters.waapi.site2")}},pause:v=>{e||E(l(v?.pageAnimations),t);for(let A of s)try{A.pause()}catch(x){U("runtime.adapters.waapi.site3",x)}},revert:()=>{if(s.clear(),a=new WeakMap,e=!1,t=0,r&&o&&i&&r.animate===i)try{r.animate=o,r.__hfOriginalAnimate===o&&delete r.__hfOriginalAnimate}catch(v){U("runtime.adapters.waapi.site5",v)}r=void 0,o=void 0,i=void 0,n=!1},getInferredDurationSeconds:()=>{let v=0;for(let A of l()){let x=S(A);x.endSeconds!=null&&(v=Math.max(v,x.endSeconds))}return v>0?v:null}}}var x1="hf-proxy-box",v1="hf-proxy-light",of="hf-proxy-retry",R0="hf-proxy-still",w1="X-HF-Proxy-Progress",M0="X-HF-Proxy-Priority",z4=[256,304,362,430,512,608,724,862,1024,1218,1448,1722,2048,2436,2896,3444,4096,4870,5792,6888,8192];function S1(e){return e>0?z4.find(t=>t>=e)??null:null}function C0(e,t){let n=S1(e),r=S1(t);return n&&r?{width:n,height:r}:null}function A1(e){return`${e.width}x${e.height}`}var rl=[1,.5,.25,.125];function T1(e){return rl.some(t=>t===e)}var K4=.5,X4=4e7;function ol(e,t){return C0(e.width*t,e.height*t)??e}function il(e,t){return t.width*t.height<=K4*e.width*e.height}function sf(e,t){return il(e,t)||e.bitDepth>8||e.bitrate>=X4}function k0(e,t,n){return n<1?sf(e,t):il(e,t)}function _1(e){let t=e.sampleAspectRatio??1,n=t>1?Math.round(e.width*t):e.width,r=t<1?Math.round(e.height/t):e.height;return Math.abs(e.rotation??0)%180===90?{width:r,height:n}:{width:n,height:r}}var Y4=3;function J4(e){let t=new URL(e,document.baseURI);return t.searchParams.delete(of),t.href}function Q4(e,t,n){n?.();let r={Range:"bytes=0-0"};return e?r[M0]="1":t&&(r[M0]="0"),r}function Z4(e,t){let n=e?.status===202?e.headers.get(w1):null;n!==null&&Number.isFinite(Number(n))&&t?.(Math.min(1,Math.max(0,Number(n))))}async function af(e,t,n,r=()=>!1,o=!1,i){let s=0,a=e,l=hn(document);try{for(;t();){let c=Q4(!l&&r(),o||l,i),d=await fetch(a,{headers:c,cache:"no-store"}).catch(()=>null);a=J4(e),d?.body?.cancel().catch(()=>{});let f=d?.status===202||d?.status===503;if(Z4(d,n),!f&&d?.ok)return!0;if(!f&&++s>Y4)return!1;let m=Math.min(Number(d?.headers.get("Retry-After"))||2,30);await new Promise(g=>he(g,m*1e3))}}catch{return!1}return!1}var ez="hf-proxy",R1="runtime_media_proxy_fallback",M1="runtime_media_proxy_unavailable",C1=new WeakSet,_n=new WeakMap,so=1,I0=new WeakSet,Vt=window.parent===window?1:null,I1=()=>{},tz=new Promise(e=>I1=e),nz=1e3,ao=new Map,io=new WeakMap;function rz(){return Vt!==null?Promise.resolve(Vt):Promise.race([tz.then(()=>Vt),new Promise(e=>he(()=>e(null),nz))])}function ss(e,t){if(["none","scale-down"].includes(getComputedStyle(e).objectFit))return null;let n=e.getBoundingClientRect(),r=document.documentElement,o=t*(window.devicePixelRatio||1);return C0(Math.max(n.width,r.clientWidth)*o,Math.max(n.height,r.clientHeight)*o)}function D1(e){if(!(!(e>0)||!Number.isFinite(e))){Vt=e,I1();for(let t of ao.keys())cf(t,e)}}function cl(e){let t=window.__HF_MEDIA_CODEC_MAP__,n=Ia(e);return t&&n!==null?Ui(n,t):null}function cf(e,t){let n=ao.get(e);if(!n)return;if(!e.isConnected||e.getAttribute("src")!==n.href){ao.delete(e);return}let r=ss(e,t),o=so<1,i=r&&o?ol(r,so):r;if(!(o&&!i)){if(i&&n.light&&iz(e,i))return uz(e);if(sz(n.box,i,o))return oz(e);lz(e,n,o||!i?i:az(i,n.box))}}function oz(e){io.delete(e)&&mr(e,"ready")}function iz(e,t){let n=fr(e);return n!==null&&!k0(n,t,so)}function sz(e,t,n){return n?t?.width===e.width&&t.height===e.height:t!==null&&t.width<=e.width&&t.height<=e.height}function az(e,t){return{width:Math.max(e.width,t.width),height:Math.max(e.height,t.height)}}function lz(e,t,n){let r=dl(t.originalSrc,t.variant,n,t.light,I0.delete(e));if(io.get(e)===r)return;io.set(e,r);let o=()=>io.get(e)===r&&e.isConnected&&e.getAttribute("src")===t.href;mr(e,"making",null,t.light),af(r,o,i=>o()&&mr(e,"making",i,t.light),()=>cd(e)).then(i=>{o()&&mr(e,i?"ready":"failed",null,t.light),i&&o()&&G1(e,r,t.originalSrc,t.variant,n,t.light),io.get(e)===r&&io.delete(e)})}function uz(e){let t=an.get(e)??null;for(let n of[ao,io,_n,an])n.delete(e);ud(e),Wc(),t===null?(N0.get(e)?.(),e.removeAttribute("src")):(H1(e),e.setAttribute("src",t)),on(e)}var cz=640,O1=2,k1=["loadeddata","seeked","error"],N0=new WeakMap;function H1(e){if(!Ee(e)||Hr.has(e))return;let t=dz(e);if(!t)return;Hr.set(e,{poster:e.getAttribute("poster"),since:performance.now()}),e.setAttribute("poster",t);let n=()=>{for(let i of k1)e.removeEventListener(i,r);N0.delete(e);let o=Hr.get(e)?.poster??null;Hr.delete(e),o===null?e.removeAttribute("poster"):e.setAttribute("poster",o)},r=o=>{(o.type==="error"||e.readyState>=O1&&!e.seeking)&&n()};for(let o of k1)e.addEventListener(o,r);N0.set(e,n)}function dz(e){if(e.readyState<O1||!e.videoWidth||!e.videoHeight)return null;let t=Math.min(1,cz/e.videoWidth),n=document.createElement("canvas");n.width=Math.max(1,Math.round(e.videoWidth*t)),n.height=Math.max(1,Math.round(e.videoHeight*t));try{let r=n.getContext("2d");return r?(r.drawImage(e,0,0,n.width,n.height),n.toDataURL("image/jpeg",.85)):null}catch{return null}}function G1(e,t,n,r,o,i=!1){o?ao.set(e,{originalSrc:n,variant:r,href:t,box:o,light:i}):ao.delete(e),ud(e),Wc(),H1(e),mz(e,t,n),e.src=t,on(e)}var sl=null,L1=new Set,lf=new WeakMap,uf=new WeakMap,fz=e=>/[?&]hf-proxy=/.test(e??"");function mz(e,t,n){let r=uf.get(e);uf.delete(e);let o=Ee(e)&&(r??B1(e))?pz(e,n):null;if(!o){lf.delete(e),e.removeAttribute(Zs);return}let i=`${o.width}x${o.height}`;lf.set(e,{href:t,mark:i}),e.setAttribute(Zs,i);let s=`:where(video[${Zs}="${i}"][src="${ur(t)}"]) { width: ${o.width}px; height: ${o.height}px; flex-shrink: 0; }`;L1.has(s)||(L1.add(s),sl??(sl=document.createElement("style")),sl.textContent+=`${s}\n`,sl.isConnected||document.head.appendChild(sl))}function B1(e){if(lf.get(e)?.href===e.getAttribute("src"))return!0;if(e.getClientRects().length===0)return!1;let t=getComputedStyle(e),n=a=>parseFloat(a)||0,r=e.clientWidth-n(t.paddingLeft)-n(t.paddingRight),o=e.clientHeight-n(t.paddingTop)-n(t.paddingBottom),[i,s]=e.videoWidth?[e.videoWidth,e.videoHeight]:[300,150];return Math.abs(r-i)<1&&Math.abs(o-s)<1}function pz(e,t){let n=lf.get(e);if(n?.href===e.getAttribute("src")){let[o=0,i=0]=n.mark.split("x").map(Number);return{width:o,height:i}}if(!fz(e.getAttribute("src"))&&e.videoWidth>0)return P1(e,{width:e.videoWidth,height:e.videoHeight});let r=Vi(t);return r&&P1(e,_1(r))}function P1(e,t){let n=getComputedStyle(e);if(n.boxSizing!=="border-box")return t;let r=(...o)=>o.reduce((i,s)=>i+(parseFloat(s)||0),0);return{width:t.width+r(n.paddingLeft,n.paddingRight,n.borderLeftWidth,n.borderRightWidth),height:t.height+r(n.paddingTop,n.paddingBottom,n.borderTopWidth,n.borderBottomWidth)}}function lo(e){return window.__HF_EXPORT_RENDER_SEEK_CONFIG?!0:Ee(e)&&!!xn(e)}var F0=new WeakSet;function hz(e,t,n,r,o){let i=Ug(e);if(i===void 0||F0.has(e)||e.hasAttribute("poster"))return;let s=new URL(dl(t,n,r,o),document.baseURI);s.searchParams.set(R0,i.toFixed(1)),F0.add(e),e.setAttribute("poster",s.href)}function L0(e){F0.delete(e)&&e.removeAttribute("poster")}function dl(e,t,n,r=!1,o=!1){let i=new URL(e,document.baseURI);return i.searchParams.set(ez,t),n&&i.searchParams.set(x1,A1(n)),r&&n&&i.searchParams.set(v1,"1"),o&&i.searchParams.set(of,"1"),i.href}var gz={cross_origin:"video reports zero decodable width but its source is cross-origin; no local proxy can be served for it",proxy_playback_failed:"the authoring proxy itself failed to decode; render output is unaffected",browser_safe_codec:"the file errored but its codec is browser-decodable; a proxy cannot help (the file itself is likely corrupt)",invalid_source_url:"the media source URL is malformed and cannot be proxied"};function ll(e,t,n){if(C1.has(e))return;C1.add(e);let r=gz[t];_e({source:"hf-preview",type:"diagnostic",code:M1,details:{asset:n,codecName:null,reason:t,note:r}}),globalThis.console.info(`[hyperframes] ${M1}: "${n}" (${t}): ${r}`)}function D0(e,t=!0){let n=Xe(e);return n===null?!1:(yn.set(e,fw(e)),Gr(e,n,null),Ii(e),t&&df(new Promise(r=>{e.addEventListener("loadeddata",r,{once:!0}),e.addEventListener("error",r,{once:!0})})),!0)}var bz={h264:\'video/mp4; codecs="avc1.6E0028"\',hevc:\'video/mp4; codecs="hvc1.2.4.L120.B0"\',vp9:\'video/webm; codecs="vp09.02.10.10"\',av1:\'video/mp4; codecs="av01.0.08M.10"\'};function yz(e,t){let n=Vi(t);if(!n||n.bitDepth<=8)return!0;let r=n.codec===void 0?void 0:bz[n.codec];return r!==void 0&&e.canPlayType(r)!==""}var ei=null,N1=e=>e.isConnected&&!an.has(e)&&_n.has(e);function W1(e,t){if(e===ei&&!(t&&N1(e))&&(ei=null,N1(e)&&D0(e)),ei&&!ei.isConnected&&(ei=null),!t||ei||!yn.has(e)||e.getAttribute("src")!==null||ul.has(e))return;let n=yn.get(e),r=n?n.written:fc(e);r===null||!yz(e,r)||(ei=e,yn.delete(e),Gr(e,n?.authored??r,r,n?.holdsWhenIdle),e.setAttribute("src",r))}function U1(e,t){if(!yn.has(e))return;let n=yn.get(e);if(yn.delete(e),t===null||e.getAttribute("src")!==null)return;let r=n?n.written:t;Gr(e,n?.authored??t,r,n?.holdsWhenIdle),r!==null&&e.setAttribute("src",r)}function df(e){ot(Promise.race([e,new Promise(t=>he(t,Wg))]),"video-frame")}async function Ez(e,t,n){let{originalSrc:r,originalAttr:o,variant:i,lightFacts:s,level:a,live:l}=t,c=n===null?null:ss(e,n),d=c&&a<1?ol(c,a):c;if(s&&!(d&&k0(s,d,a))){_n.get(e)===o&&_n.delete(e);return}Ee(e)&&uf.set(e,B1(e));let f=s&&d&&il(s,d)&&D0(e),m=dl(r,i,d,s!==void 0,I0.delete(e)),g=s!==void 0;mr(e,"making",null,g);let E=await af(m,l,S=>mr(e,"making",S,g),()=>cd(e),!1,g&&!f?void 0:()=>hz(e,r,i,d,g)),b=l();if((!E||!b)&&uf.delete(e),f&&U1(e,E&&b?null:o),!b){L0(e),_n.get(e)===o&&_n.delete(e),s&&e.isConnected&&e.getAttribute("src")===o&&j1(e);return}if(!E){L0(e),mr(e,"failed",null,g),ll(e,"proxy_playback_failed",r);return}return mr(e,"ready",null,g),an.set(e,f?o:Xe(e)),G1(e,m,r,i,d,s!==void 0),Vt!==null&&cf(e,Vt),new Promise(S=>{e.addEventListener("loadeddata",S,{once:!0}),e.addEventListener("error",S,{once:!0})}).then(()=>L0(e))}function O0(e){return e?e.hasAlpha?"vp8":"h264":"auto"}function ff(e,t=null,n="reactive",r){if(an.has(e)||(Hc(e),_n.has(e)&&_n.get(e)===e.getAttribute("src")))return;let o=Wi(e),i=O0(t);try{new URL(o,document.baseURI)}catch(g){U("runtime.mediaProxy.swap",g),ll(e,"invalid_source_url",o);return}let s=e.getAttribute("src");_n.set(e,s);let a=so,c={originalSrc:o,originalAttr:s,variant:i,lightFacts:r,level:a,live:()=>e.isConnected&&(e.getAttribute("src")===s||yn.has(e)&&e.getAttribute("src")===null)&&(!r||so===a)},d=rz().then(g=>Ez(e,c,g));if(r)return;df(d);let f=t?.codecName??null;_e({source:"hf-preview",type:"diagnostic",code:R1,details:{asset:o,codecName:f,trigger:n,note:"render output is unaffected; only this preview element was swapped to an authoring proxy"}}),globalThis.console.info(`[hyperframes] ${R1}: "${o}" uses a codec (${f??"unknown"}) this browser can\'t decode; auto-swapped to an authoring proxy for this preview only. Render output is unaffected.`)}function V1(e){if(lo(e)||!Ee(e)||an.has(e))return;let t=cl(e),n=t?.representativeMime?e.canPlayType(t.representativeMime):"",r=n==="probably"||n==="maybe";t?.browserHostile&&!r?ff(e,t,"proactive"):H0(e,t)}function H0(e,t){if(an.has(e)||_n.has(e))return;if(hn(document))return xz(e);let n=fr(e);n&&ff(e,t,"light",n)}var ul=new WeakMap,F1=new WeakMap;function Sz(e){let t=Ee(e)?fr(e):null;if(!t||t.hasAlpha||cl(e)?.hasAlpha)return!1;let n=ss(e,1);return n!==null&&il(t,n)}function xz(e){let t=e.getAttribute("poster");Mv(document)&&Sz(e)&&D0(e,!1)&&ul.set(e,t)}function $1(e,t){let n=t&&ul.has(e)?Xe(e):null,r=n===null?void 0:Ug(e);if(n===null||r===void 0)return;let o=new URL(dl(n,O0(cl(e)),ss(e,1),!0),document.baseURI);if(o.searchParams.set(R0,r.toFixed(3)),e.getAttribute("poster")===o.href)return;e.setAttribute("poster",o.href),e.removeAttribute(tc);let i=new Image;F1.set(e,i);let s=()=>F1.get(e)===i&&e.getAttribute("poster")===o.href;df(new Promise(a=>{i.onload=()=>{s()&&e.setAttribute(tc,""),a()},i.onerror=()=>{s()&&vz(e,n),a()}})),i.src=o.href}function vz(e,t){let n=ul.get(e);ul.delete(e),e.removeAttribute(tc),n?e.setAttribute("poster",n):e.removeAttribute("poster"),df(new Promise(r=>{e.addEventListener("loadeddata",r,{once:!0}),e.addEventListener("error",r,{once:!0})})),U1(e,t)}function j1(e){if(!(lo(e)||!Ee(e))){if(ao.has(e)&&Vt!==null)return cf(e,Vt);H0(e,cl(e))}}function q1(e){if(!(!T1(e)||e===so)){so=e,P_(e),Wc();for(let t of document.querySelectorAll("video"))j1(t)}}function z1(){if(Vt===null)return[];let e=[...document.querySelectorAll("video")].flatMap(t=>{let n=fr(t),r=n&&ss(t,Vt??1);return n&&r?[{facts:n,shown:r}]:[]});return rl.filter(t=>t<1&&e.some(({facts:n,shown:r})=>sf(n,ol(r,t))))}var wz=2e3,Az=.5,al=null,P0=!1,K1=new Set;function Tz(e,t){if(Vt===null||!t(e)||an.has(e))return null;let n=ss(e,Vt);return n&&ol(n,Az)}function _z(e){if(so<1)return null;for(let t of document.querySelectorAll("video")){let n=fr(t),r=n&&Tz(t,e);if(!n||!r||!sf(n,r))continue;let o=O0(cl(t)),i=dl(Wi(t),o,r,!0,!1);if(!K1.has(i))return i}return null}function X1(e,t,n=cd){if(al!==null&&Yu(al),al=null,!e)return;let r=()=>al!==null&&!t(),o=()=>{if(P0||t())return;let i=_z(n);i!==null&&(P0=!0,af(i,r,void 0,void 0,!0).then(s=>{P0=!1,(s||r())&&K1.add(i)}))};al=Xu(o,wz),o()}function Y1(){let e=new Map;for(let t of document.querySelectorAll("video")){let n=Ia(t),r=window.__HF_MEDIA_CODEC_MAP__,{width:o=0,height:i=0,bitDepth:s=0,codec:a}=fr(t)??{},l=r&&n!==null?Ui(n,r)?.codecName:void 0,c=a??l??"unknown",d=`${c}|${o}|${i}|${s}`,f=e.get(d)??{codec:c,width:o,height:i,bitDepth:s,count:0};f.count+=1,e.set(d,f)}return[...e.values()]}function J1(){for(let e of N_()){I0.add(e),_n.delete(e),io.delete(e);let t=window.__HF_MEDIA_CODEC_MAP__,n=Ia(e),r=t&&n!==null?Ui(n,t):null;ao.has(e)&&Vt!==null?cf(e,Vt):r?.browserHostile?ff(e,r,"reactive"):H0(e,r)}}function Q1(e){lo(e)||Ee(e)&&e.videoWidth===0&&eL(e,"reactive")}function Z1(e){lo(e)||Ee(e)&&eL(e,"tertiary")}function eL(e,t){let n=Wi(e);if(an.has(e)){ll(e,"proxy_playback_failed",n);return}let r=window.__HF_MEDIA_CODEC_MAP__;if(!r)return;let o=Ia(e);if(o===null){ll(e,"cross_origin",n);return}let i=Ui(o,r);if(i&&!i.browserHostile){ll(e,"browser_safe_codec",n);return}ff(e,i,t)}var mf=/^(|transparent|rgba\\(.*,\\s*0\\)|.*\\/\\s*0%?\\s*\\))$/,Rz=new Set(["IMG","VIDEO","IFRAME","EMBED","OBJECT","CANVAS"]),tL="http://www.w3.org/2000/svg",Mz=new Set(["svg","g","foreignObject"]),Cz=["Top","Right","Bottom","Left"],kz={left:-1/0,right:1/0,top:-1/0,bottom:1/0},nL=e=>!!e.backgroundImage&&e.backgroundImage!=="none"||!mf.test(e.backgroundColor),Lz=e=>{let t=e.getPropertyValue("-webkit-text-fill-color")||e.color,n=Number.parseFloat(e.getPropertyValue("-webkit-text-stroke-width"))||0,r=e.getPropertyValue("-webkit-text-stroke-color")||e.color;return!mf.test(t)||n>0&&!mf.test(r)},rL=e=>Cz.map(t=>e[`border${t}Style`]!=="none"&&!mf.test(e[`border${t}Color`])&&Number.parseFloat(e[`border${t}Width`])||0),pf=e=>e.bottom-e.top,G0=(e,t,n)=>t>=e.left&&t<=e.right&&n>=e.top&&n<=e.bottom,oL=(e,t)=>({left:Math.min(e.left,t.left),right:Math.max(e.right,t.right),top:Math.min(e.top,t.top),bottom:Math.max(e.bottom,t.bottom)}),Pz=(e,t)=>t.display==="none"||t.position==="absolute"||t.position==="fixed"||Number.parseFloat(t.opacity)<=.01&&!e.hasAttribute(Ft);function Nz(e,t,n){if(e.width<=0&&e.height<=0)return!1;let r=3*(Number.parseFloat(t.fontSize)||16),o=Math.max(r,Math.min(2*e.height,20*r/3));return n<e.top-o||n>e.bottom+o}function Fz(e,t,n,r){let[o,i,s,a]=rL(t);if(!(o||i||s||a))return!1;let l=e.getBoundingClientRect(),{offsetWidth:c,offsetHeight:d}=e,f=c>0?l.width/c:1,m=d>0?l.height/d:1,g={left:l.left+a*f,right:l.right-i*f,top:l.top+o*m,bottom:l.bottom-s*m};return!G0(g,n,r)}function Iz(e){let t=[];for(let n of[...e].sort((r,o)=>r.left-o.left)){let r=t.findIndex(o=>n.top<o.bottom&&n.bottom>o.top&&n.left-o.right<=2*Math.max(pf(o),pf(n)));r<0?t.push(n):t[r]=oL(t[r],n)}return t}function Dz(e){let t=[...e].sort((n,r)=>n.top-r.top);return t.flatMap((n,r)=>t.slice(r+1).flatMap(o=>{let i=o.left<n.right&&o.right>n.left,s=o.top-n.bottom<=2*Math.min(pf(n),pf(o));return i&&s&&o.top>n.bottom?[oL(n,o)]:[]}))}function iL(e,t,n){let r=e.defaultView,o=typeof e.createRange().getClientRects=="function",i=e.createRange(),s=new Map,a=new Map,l=new Map,c=S=>{let v=a.get(S);if(v===void 0){let A=r.getComputedStyle(S);v=Pz(S,A)||o&&Nz(S.getBoundingClientRect(),A,n),a.set(S,v)}return v},d=S=>{let v=l.get(S);if(v===void 0){let A=S.parentElement,x=A&&S.nodeValue?.trim()?r.getComputedStyle(A):null;v=!!x&&x.visibility!=="hidden"&&Lz(x),l.set(S,v)}return v},f=S=>{if(!o)return[kz];let v=[];i.selectNodeContents(S);for(let A of i.getClientRects()){let x=A.bottom-A.top;A.width>0&&x>0&&n>=A.top-2*x&&n<=A.bottom+2*x&&v.push(A)}return v},m=S=>{let v=s.get(S);if(v)return v;v=[];for(let A of S.childNodes)A.nodeType===3?d(A)&&v.push(...f(A)):A.nodeType===1&&A.hasChildNodes()&&!c(A)&&v.push(...m(A));return s.set(S,v),v};function g(S){let v=Iz(m(S));return v.some(A=>G0(A,t,n))||Dz(v).some(A=>G0(A,t,n))}function E(S,v){let A=r.getComputedStyle(S,v);return!A.content||A.content==="none"||A.content==="normal"||A.display==="none"?!1:A.content!==\'""\'||nL(A)||rL(A).some(x=>x>0)}let b=(S,v)=>/inset/.test(v.boxShadow)||Fz(S,v,t,n)||E(S,"::before")||E(S,"::after");return S=>{if(Rz.has(S.tagName)||!(S.namespaceURI!==tL||Mz.has(S.localName))||!r)return!0;let A=r.getComputedStyle(S);return nL(A)||b(S,A)||S.namespaceURI!==tL&&g(S)}}var Oz=["[data-hyperframes-ignore]","[data-hyperframes-picker-ignore]","[data-hf-ignore]","[data-no-inspect]","[data-no-pick]","[data-hyper-shader-loading]"].join(","),Hz=["[data-hyperframes-picker-block]","[data-hyper-shader-loading]"].join(","),sL="[data-hf-inner-root],[data-composition-id]:not([data-composition-id] *)",aL=`${sL}{pointer-events:auto!important}`,Gz=`@layer hf-picker{${aL}}`;function lL(e){let t=!1,n=null,r=null,o=null,i=null,s,a=new Set;function l(T,L){try{window.dispatchEvent(new CustomEvent(T,{detail:L}))}catch(V){U("runtime.picker.site1",V)}}function c(T){o=T,l("hyperframe:picker:hovered",{elementInfo:o,isPickMode:t,timestamp:Date.now()})}function d(T){i=T,l("hyperframe:picker:selected",{elementInfo:i,isPickMode:t,timestamp:Date.now()})}function f(T){if(a=new Set(Array.from(document.querySelectorAll(sL)).filter(K=>getComputedStyle(K).pointerEvents==="none")),a.size===0)return T();let L=m(),V=L?g(L):E();try{return T()}finally{V(),a=new Set}}function m(){if(s!==void 0)return s;if(s=null,!Array.isArray(document.adoptedStyleSheets)||typeof CSSStyleSheet>"u")return null;try{let T=new CSSStyleSheet;T.replaceSync(Gz),s=T}catch(T){U("runtime.picker.site2",T)}return s}function g(T){return document.adoptedStyleSheets=[...document.adoptedStyleSheets,T],()=>{document.adoptedStyleSheets=document.adoptedStyleSheets.filter(L=>L!==T)}}function E(){let T=document.createElement("style");return T.textContent=aL,(document.head??document.documentElement).appendChild(T),()=>T.remove()}function b(T,L){let V=L.getComputedStyle(T),K=Number.parseFloat(V.opacity||"1");if(Number.isFinite(K)&&K<.2&&!(T.textContent??"").trim()){let Le=V.backgroundImage;if(Le&&Le!=="none")return!0}return C(T,L)}function S(T){if(T.namespaceURI!=="http://www.w3.org/2000/svg")return!1;let L=T.tagName.toLowerCase();return L==="filter"||L==="defs"||L.startsWith("fe")}function v(T){if(T.namespaceURI!=="http://www.w3.org/2000/svg"||T.tagName.toLowerCase()!=="rect")return!1;let L=(T.getAttribute("filter")??"").trim();return L&&L!=="none"?!0:(T.ownerDocument.defaultView?.getComputedStyle(T).filter??"none").startsWith("url(")}function A(T){if((T.textContent??"").trim())return!1;if(S(T)||v(T))return!0;let L=[...T.children];return L.length>0&&L.every(V=>A(V))}function x(T,L){let V=Number.parseFloat(L.getComputedStyle(T).opacity||"1");return Number.isFinite(V)&&V<.2}function C(T,L){if(!A(T))return!1;for(let V=T;V&&V!==document.body&&V!==document.documentElement;V=V.parentElement)if(x(V,L)&&A(V))return!0;return!1}function O(T){let L=T.ownerDocument.defaultView;if(!L)return!1;let V=T;if(L.getComputedStyle(T).visibility==="hidden"||b(T,L))return!0;for(;V&&V!==document.body&&V!==document.documentElement;){let K=L.getComputedStyle(V);if(K.display==="none"||K.pointerEvents==="none")return!0;let ce=Number.parseFloat(K.opacity);if(Number.isFinite(ce)&&ce<=.01&&!V.hasAttribute(Ft)&&!V.hasAttribute(rr))return!0;V=V.parentElement}return!1}function P(T){if(!T||T===document.body||T===document.documentElement)return!1;let L=T.tagName.toLowerCase();return!(L==="script"||L==="style"||L==="link"||L==="meta"||a.has(T)||T.closest(Oz)||O(T))}function M(T){return!!T?.closest(Hz)}function N(T){let L=T.parentElement?.getAttribute("data-composition-id");return!T.hasAttribute("data-hf-inner-root")||!L?null:`[data-composition-id="${CSS.escape(L)}"] > [data-hf-inner-root]`}function R(T){let L=N(T);if(L)return L;let V=T;if(V.id)return`#${CSS.escape(V.id)}`;let K=T.getAttribute("data-composition-id");if(K)return`[data-composition-id="${CSS.escape(K)}"]`;let ce=T.getAttribute("data-composition-src");if(ce)return`[data-composition-src="${CSS.escape(ce)}"]`;let Le=T.getAttribute("data-track-index");if(Le)return`[data-track-index="${CSS.escape(Le)}"]`;let Ge=T.tagName.toLowerCase(),q=T.parentElement;if(!q)return Ge;let Q=q.querySelectorAll(`:scope > ${Ge}`);if(Q.length===1)return Ge;for(let J=0;J<Q.length;J+=1)if(Q[J]===T)return`${Ge}:nth-of-type(${J+1})`;return Ge}function H(T,L,V){let K=typeof V=="number"&&V>0?V:8,ce=[];if(document.elementsFromPoint)ce=document.elementsFromPoint(T,L);else if(document.elementFromPoint){let J=document.elementFromPoint(T,L);ce=J?[J]:[]}if(M(ce[0]??null))return[];let Le={},Ge=[],q=[],Q=iL(document,T,L);for(let[J,me]of ce.entries()){if(!P(me))continue;let Se=`${me.tagName}::${me.id||""}::${J}`;if(!Le[Se]&&(Le[Se]=!0,Ge.push(me),(q.some(ge=>me.contains(ge))||Q(me))&&(q.push(me),q.length>=K)))break}return q.length>0?q:Ge.slice(0,K)}function W(T){let L=T.getBoundingClientRect(),V={};for(let ce of Array.from(T.attributes))ce.name.startsWith("data-")&&(V[ce.name]=ce.value);return{id:T.id||null,className:T.getAttribute("class")||null,tagName:T.tagName.toLowerCase(),selector:R(T),label:pd(T),boundingBox:{x:L.left,y:L.top,width:L.width,height:L.height},textContent:T.textContent?T.textContent.trim().slice(0,200):null,src:Xe(T)||T.getAttribute("data-composition-src")||null,dataAttributes:V}}function Z(T,L,V){return f(()=>H(T,L,V)).map(W)}function te(T){if(!t)return;let L=f(()=>{let K=H(T.clientX,T.clientY,1)[0]??(Ce(T.target)?T.target:null);return P(K)?K:null});if(!L||n===L)return;n&&n.classList.remove("__hf-pick-highlight"),n=L,L.classList.add("__hf-pick-highlight");let V=W(L);c(V),e.postMessage({source:"hf-preview",type:"element-hovered",elementInfo:V})}function X(){if(!t||!n?.isConnected)return;let T=W(n);c(T),e.postMessage({source:"hf-preview",type:"element-hovered",elementInfo:T})}function B(T){if(!t)return;T.preventDefault(),T.stopPropagation(),T.stopImmediatePropagation();let L=Z(T.clientX,T.clientY,8);L.length!==0&&(c(L[0]??null),e.postMessage({source:"hf-preview",type:"element-pick-candidates",candidates:L,selectedIndex:0,point:{x:T.clientX,y:T.clientY}}))}function $(T){T.key==="Escape"&&(k(),e.postMessage({source:"hf-preview",type:"pick-mode-cancelled"}))}function ee(){t||(t=!0,r=document.createElement("style"),r.textContent=[".__hf-pick-highlight { outline: 2px solid #4f8cf7 !important; outline-offset: 2px; cursor: crosshair !important; }",".__hf-pick-active * { cursor: crosshair !important; }"].join(`\n`),document.head.appendChild(r),document.body.classList.add("__hf-pick-active"),document.addEventListener("mousemove",te,!0),document.addEventListener("click",B,!0),document.addEventListener("keydown",$,!0),document.addEventListener("scroll",X,!0),window.addEventListener("resize",X),l("hyperframe:picker:mode",{isPickMode:!0,timestamp:Date.now()}))}function k(){t&&(t=!1,n&&(n.classList.remove("__hf-pick-highlight"),n=null),r&&(r.remove(),r=null),document.body.classList.remove("__hf-pick-active"),document.removeEventListener("mousemove",te,!0),document.removeEventListener("click",B,!0),document.removeEventListener("keydown",$,!0),document.removeEventListener("scroll",X,!0),window.removeEventListener("resize",X),l("hyperframe:picker:mode",{isPickMode:!1,timestamp:Date.now()}))}function D(){window.__HF_PICKER_API={enable:ee,disable:k,isActive:()=>t,getHovered:()=>o,getSelected:()=>i,getCandidatesAtPoint:(T,L,V)=>Number.isFinite(T)&&Number.isFinite(L)?Z(T,L,V):[],pickAtPoint:(T,L,V)=>{if(!Number.isFinite(T)||!Number.isFinite(L))return null;let K=Z(T,L,8);if(!K.length)return null;let ce=Math.max(0,Math.min(K.length-1,Number(V??0))),Le=K[ce]??null;return Le?(d(Le),e.postMessage({source:"hf-preview",type:"element-picked",elementInfo:Le}),k(),Le):null},describe:T=>Ce(T)?W(T):null,pickManyAtPoint:(T,L,V)=>{if(!Number.isFinite(T)||!Number.isFinite(L))return[];let K=Z(T,L,8);if(!K.length)return[];let ce=[],Le=Array.isArray(V)?V:[0];for(let Ge of Le){let q=Math.max(0,Math.min(K.length-1,Math.floor(Number(Ge)))),Q=K[q];if(!Q)continue;ce.some(me=>me.selector===Q.selector&&me.tagName===Q.tagName)||ce.push(Q)}return ce.length?(d(ce[0]??null),e.postMessage({source:"hf-preview",type:"element-picked-many",elementInfos:ce}),k(),ce):[]}},l("hyperframe:picker:api-ready",{hasApi:!0,timestamp:Date.now()})}return{enablePickMode:ee,disablePickMode:k,installPickerApi:D}}function fl(e,t,n){let r=e?.[t];return typeof r=="function"?Number(r.call(e))||n:typeof r=="number"&&Number.isFinite(r)?r:(r!=null&&U("runtime.player.nonConformantNum",{prop:t,actual:typeof r}),n)}function Rn(e,t){let n=e?.[t];if(typeof n=="function"){n.call(e);return}n!==void 0&&U("runtime.player.nonConformantVoid",{method:t,actual:typeof n})}function ml(e,t,n){if(e){for(let r of Object.values(e))if(!(!r||r===t))try{n(r)}catch(o){U("runtime.player.site1",o)}}}function hf(e,t,n){return n?.exact===!0?Number.isFinite(e)&&e>0?e:0:eA(e,t,n?.subFrameDivisions)}function uL(e,t,n,r){let o=hf(t,n,r),i=r?.suppressEvents===!0;return Rn(e,"pause"),typeof e.totalTime=="function"?e.totalTime(o,i):typeof e.seek=="function"&&e.seek(o,i),o}function Bz(e,t,n,r,o){let i=[];ml(e,t,s=>{Rn(s,"play"),i.push(s)});try{return uL(t,n,r,o)}finally{for(let s of i)try{Rn(s,"pause")}catch(a){U("runtime.player.site2",a)}}}function Wz(e,t){ml(e,t,n=>{Rn(n,"play")})}function cL(e){let t=e.transport;return t?{_timeline:null,play:()=>t.play(),pause:()=>t.pause(),seek:(n,r)=>t.seek(n,r),renderSeek:(n,r)=>t.renderSeek(n,r),getTime:()=>t.getTime(),getDuration:()=>t.getDuration(),isPlaying:()=>t.isPlaying(),setPlaybackRate:n=>t.setPlaybackRate(n),getPlaybackRate:()=>t.getPlaybackRate()}:{_timeline:null,play:()=>{let n=e.getTimeline();if(!n||e.getIsPlaying())return;let r=Math.max(0,Number(e.getSafeDuration?.()??fl(n,"duration",0))||0);r>0&&Math.max(0,fl(n,"time",0))>=r&&(Rn(n,"pause"),typeof n.seek=="function"&&n.seek(0,!1),e.onDeterministicSeek(0),e.setIsPlaying(!1),e.onSyncMedia(0,!1),e.onRenderFrameSeek(0)),typeof n.timeScale=="function"&&n.timeScale(e.getPlaybackRate()),Rn(n,"play"),ml(e.getTimelineRegistry?.(),n,o=>{typeof o.timeScale=="function"&&o.timeScale(e.getPlaybackRate()),Rn(o,"play")}),e.onDeterministicPlay(),e.setIsPlaying(!0),e.onShowNativeVideos(),e.onStatePost(!0)},pause:()=>{let n=e.getTimeline();if(!n)return;Rn(n,"pause"),ml(e.getTimelineRegistry?.(),n,o=>{Rn(o,"pause")});let r=Math.max(0,fl(n,"time",0));e.onDeterministicSeek(r),e.onDeterministicPause(),e.setIsPlaying(!1),e.onSyncMedia(r,!1),e.onRenderFrameSeek(r),e.onStatePost(!0)},seek:(n,r)=>{let o=e.getTimeline();if(!o)return;let i=Math.max(0,Number(n)||0),s=e.getIsPlaying(),a=Bz(e.getTimelineRegistry?.(),o,i,e.getCanonicalFps());e.onDeterministicSeek(a),r?.keepPlaying&&s?(typeof o.timeScale=="function"&&o.timeScale(e.getPlaybackRate()),Rn(o,"play"),ml(e.getTimelineRegistry?.(),o,l=>{typeof l.timeScale=="function"&&l.timeScale(e.getPlaybackRate()),Rn(l,"play")}),e.onDeterministicPlay(),e.onShowNativeVideos(),e.onSyncMedia(a,!0)):(e.setIsPlaying(!1),e.onSyncMedia(a,!1)),e.onRenderFrameSeek(a),e.onStatePost(!0)},renderSeek:(n,r)=>{let o=e.getTimeline(),i=e.getCanonicalFps(),s=o?(Wz(e.getTimelineRegistry?.(),o),uL(o,n,i,r)):hf(Math.max(0,Number(n)||0),i,r);e.onDeterministicSeek(s,r),e.setIsPlaying(!1),e.onSyncMedia(s,!1),e.onRenderFrameSeek(s),e.onStatePost(!0)},getTime:()=>fl(e.getTimeline(),"time",0),getDuration:()=>fl(e.getTimeline(),"duration",0),isPlaying:()=>e.getIsPlaying(),setPlaybackRate:n=>e.setPlaybackRate(n),getPlaybackRate:()=>e.getPlaybackRate()}}function gf(e){return e.localName==="template"&&"content"in e}function pl(e){return gf(e)?e.content??null:null}function dL(e){return Array.from(e).find(gf)}function fL(e){return Array.from(e).find(t=>pl(t)?.querySelector("[data-composition-id]")!=null)}var Uz=\'"use strict";(()=>{function q(e){return e?/[\\\\w-]/.test(e)||e.charCodeAt(0)>=128:!1}function L(e){return e===" "||e==="	"||e===`\\n`||e==="\\\\r"||e==="\\\\f"}var Y=/^[0-9a-fA-F]{1,6}/;function Z(e){let n=e>=55296&&e<=57343;return e===0||e>1114111||n?65533:e}function K(e,n){return e[n]==="\\\\r"&&e[n+1]===`\\n`?n+2:L(e[n])?n+1:n}function T(e,n){let t=e[n+1];if(t===void 0||/[\\\\n\\\\r\\\\f]/.test(t))return null;let s=Y.exec(e.slice(n+1,n+7));if(!s)return{value:t,end:n+2};let r=Z(Number.parseInt(s[0],16));return{value:String.fromCodePoint(r),end:K(e,n+1+s[0].length)}}function ee(e,n){let t=r=>q(r)&&!/[0-9-]/.test(r),s=r=>e[r]==="\\\\\\\\"&&T(e,r)!==null;return e[n]==="-"?e[n+1]==="-"||t(e[n+1])||s(n+1):t(e[n])||s(n)}function C(e,n){let t=n;for(;e.startsWith("/*",t);){let s=e.indexOf("*/",t+2);t=s<0?e.length:s+2}return t}function I(e,n){let t=C(e,n);for(;L(e[t]);)t=C(e,t+1);return t}function y(e,n){if(!ee(e,n))return null;let t=n,s="";for(;t<e.length;){let r=e[t];if(r==="\\\\\\\\"){let i=T(e,t);if(!i)break;s+=i.value,t=i.end;continue}if(!q(r))break;s+=r,t+=1}return t===n?null:{value:s,end:t}}var $=45;function O(e){return e>=48&&e<=57}function ne(e){return e>=128||e===$||e===95||O(e)||e>=65&&e<=90||e>=97&&e<=122}function te(e,n){let t=e.charCodeAt(n);return t>=1&&t<=31||t===127?!0:O(t)?n===0||n===1&&e.charCodeAt(0)===$:!1}function x(e){let n="";for(let t=0;t<e.length;t+=1){let s=e.charCodeAt(t),r=e[t];s===0?n+="\\\\uFFFD":te(e,t)?n+=`\\\\\\\\${s.toString(16)} `:t===0&&e.length===1&&s===$?n+=`\\\\\\\\${r}`:ne(s)?n+=r:n+=`\\\\\\\\${r}`}return n}var A=-1,R=-2,M=/\\\\\\\\(?:[0-9a-fA-F]{1,6}(?:\\\\r\\\\n|[ \\\\t\\\\r\\\\n\\\\f])?|[\\\\s\\\\S])/y;function H(e){let n=e.length,t=new Int32Array(n+2).fill(A);for(let o=n-2;o>=0;o-=1)t[o]=e[o]==="*"&&e[o+1]==="/"?o:t[o+1];let s=o=>{let l=t[o+2];return l===A?A:l+2},r=(o,l,S)=>{let W=[],h=l,k;for(;;){if(h>=n){k=A;break}if(o[h]!==R){k=o[h];break}W.push(h);let w=S(h);if(typeof w!="number"){k=w[0];break}h=w}for(let w of W)o[w]=k;return k},i={\\\'"\\\':new Int32Array(n).fill(R),"\\\'":new Int32Array(n).fill(R)},a=(o,l)=>r(i[o],l,S=>e[S]===o?[S]:e[S]==="\\\\\\\\"?S+1<n?S+2:[A]:S+1),f=o=>{let l=a(e[o],o+1);return l===A?A:l+1},g=o=>{let l=e[o];return l==="/"&&e[o+1]==="*"?s(o):l===\\\'"\\\'||l==="\\\'"?f(o):l!=="\\\\\\\\"?o+1:o+1<n?o+2:A},m=new Int32Array(n).fill(R),p=o=>r(m,o,l=>{if(e[l]==="]")return[l];let S=g(l);return S===A?[A]:S}),c=o=>(M.lastIndex=o,M.test(e)?M.lastIndex:A),u=o=>{let l=p(o+1);return l===A?A:l+1},d=o=>{let l=e[o];return l==="/"?e[o+1]==="*"?s(o):A:l==="\\\\\\\\"?c(o):l===\\\'"\\\'||l==="\\\'"?f(o):l==="["?u(o):A},b=[];for(let o=0;o<n;){let l=d(o);l===A?o+=1:(b.push([o,l]),o=l)}return b}function U(e){let n=new Array(e.length).fill(!0);for(let[t,s]of H(e))n.fill(!1,t,s);return n}function j(e){let n=[];if(!e.includes("#"))return n;let t=U(e);for(let s=0;s<e.length;s+=1){if(!t[s]||e[s]!=="#")continue;let r=y(e,s+1);r&&(n.push(r.value),s=r.end-1)}return n}function V(e,n,t){if(n.length===0||!e.includes("#"))return e;let s=new Set(n),r=U(e),i="",a=0;for(;a<e.length;){let f=r[a]&&e[a]==="#"?y(e,a+1):null;f&&s.has(f.value)?(i+=t(f.value,e.slice(a,f.end)),a=f.end):(i+=e[a],a+=1)}return i}function re(e){let n="";for(let t=0;t<e.length;t+=1){if(e[t]==="\\\\\\\\"){let s=e[t+1];if(s!==void 0&&/[\\\\n\\\\r\\\\f]/.test(s)){t=K(e,t+1)-1;continue}let r=T(e,t);if(r){n+=r.value,t=r.end-1;continue}}n+=e[t]}return n}function F(e){return Array.from(e,n=>{let t=n.charCodeAt(0);return t===0?"\\\\uFFFD":t<32||t===127||n==="<"?`\\\\\\\\${t.toString(16)} `:n===\\\'"\\\'||n==="\\\\\\\\"?`\\\\\\\\${n}`:n}).join("")}function se(e,n){return e?{kind:"any"}:n===void 0?{kind:"none"}:{kind:"named",prefix:n}}function ie(e,n){return e[n]==="|"&&e[n+1]!=="="}function oe(e,n){let t=e[n]==="*",s=t?{value:"*",end:n+1}:y(e,n),r=C(e,s?.end??n);if(!ie(e,r))return t?null:s?{token:s,namespace:{kind:"none"}}:null;let i=y(e,C(e,r+1));return i?{token:i,namespace:se(t,s?.value)}:null}function ae(e){if(e[0]!=="[")return null;let n=I(e,1),t=oe(e,n);if(!t)return null;let{token:s,namespace:r}=t;return{name:s.value,rawName:e.slice(n,s.end),namespace:r,end:s.end}}function ue(e,n){let t=/^(?:"((?:\\\\\\\\[\\\\s\\\\S]|[^"\\\\\\\\])*)"|\\\'((?:\\\\\\\\[\\\\s\\\\S]|[^\\\'\\\\\\\\])*)\\\')/.exec(e.slice(n));return t?{value:re(t[1]??t[2]),end:n+t[0].length}:y(e,n)}function le(e,n){let t=I(e,n),s=y(e,t);if(s){if(!/^[is]$/i.test(s.value))return null;t=I(e,s.end)}return e[t]!=="]"||t!==e.length-1?null:{flag:s?.value}}function z(e){let n=ae(e);if(!n)return null;let t=I(e,n.end),r=["=","~=","|=","^=","$=","*="].find(f=>e.startsWith(f,t));if(!r)return null;let i=ue(e,I(e,t+r.length));if(!i)return null;let a=le(e,i.end);return a?{name:n.name,rawName:n.rawName,namespace:n.namespace,operator:r,value:i.value,flag:a.flag}:null}function _(e,n){let t="",s=0;for(let[r,i]of H(e))e[r]==="["&&(t+=e.slice(s,r)+n(e.slice(r,i)),s=i);return t+e.slice(s)}var fe="data-hf-svg-reference-aliases",v=e=>e.replace(/[A-Z]/g,n=>n.toLowerCase()),G=(e,n)=>JSON.stringify([v(e),n]),D=new WeakMap;function P(e,n,t){let s=e.get(n);s||e.set(n,s={all:[],lookups:new Map}),s.all.push(t)}function de(e,n){let{namespaceURI:t}=n;t===null&&P(e.unprefixed,v(n.name),n),P(e.anyNamespace,v(n.localName),n),P(e.inNamespace,G(n.localName,t),n)}function ge(e){let n=D.get(e);if(n)return n;n={everyRecordedId:new Set,renamedIdAlternatives:new Map,unprefixed:new Map,anyNamespace:new Map,inNamespace:new Map};let t=new Map,s=new Set;for(let r of e){if(r.name==="id"&&n.everyRecordedId.add(r.before),r.before===r.after)continue;let i=JSON.stringify([r.name,r.localName,r.namespaceURI,r.before,r.after]);if(s.has(i)||(s.add(i),de(n,r),r.name!=="id"))continue;let a=t.get(r.before);a||t.set(r.before,a=new Set([`#${x(r.before)}`])),a.add(`#${x(r.after)}`)}for(let[r,i]of t)n.renamedIdAlternatives.set(r,`:is(${[...i].join(", ")})`);return D.set(e,n),n}var me=e=>e,J=e=>e.split("").reverse().join(""),pe=/[ \\\\t\\\\r\\\\n\\\\f]+/;function Q(e,n,t){let s=e.lookups.get(n);if(s)return s;let r=e.all.map((i,a)=>[t(i.before),a]);return r.sort(([i],[a])=>i<a?-1:i>a?1:0),s={keys:r.map(([i])=>i),at:r.map(([,i])=>i)},e.lookups.set(n,s),s}function N({keys:e,at:n},t,s=!1){let r=0;for(let a=e.length;r<a;){let f=r+a>>>1;e[f]<t?r=f+1:a=f}let i=[];for(let a=r;a<e.length&&(s?e[a]===t:e[a].startsWith(t));a++)i.push(n[a]);return i}function be(e,n,t,s){let r=e.lookups.get(n);if(!r){r=new Map;for(let[i,a]of e.all.entries())for(let f of new Set(t(a.before).split(pe))){let g=r.get(f);g?g.push(i):r.set(f,[i])}e.lookups.set(n,r)}return r.get(s)??[]}var E=({entry:e,fold:n,id:t})=>Q(e,t("^="),n),Ae={"=":e=>N(E(e),e.value,!0),"^=":e=>N(E(e),e.value),"$=":({entry:e,value:n,fold:t,id:s})=>N(Q(e,s("$="),r=>J(t(r))),J(n)),"|=":e=>[...N(E(e),e.value,!0),...N(E(e),`${e.value}-`)],"~=":({entry:e,value:n,fold:t,id:s})=>be(e,s("~="),t,n),"*=":({entry:e,value:n,fold:t,chargeScan:s})=>e.all.flatMap((r,i)=>(s?.(r.before.length),t(r.before).includes(n)?[i]:[]))};function Se(e,{operator:n,value:t,flag:s},r){if(!t&&n!=="="&&n!=="|=")return[];let i=s?.toLowerCase()==="i",a=i?v:me,f=g=>i?`${g} i`:g;return Ae[n]({entry:e,value:a(t),fold:a,id:f,chargeScan:r})}function he(e,{name:n,namespace:t},s){if(t.kind==="none")return e.unprefixed.get(v(n));if(t.kind==="any")return e.anyNamespace.get(v(n));let r=s.get(t.prefix);return r===void 0?void 0:e.inNamespace.get(G(n,r))}function ye(e,n,t,s){let r=he(e,n,t);return r?Se(r,n,s).sort((i,a)=>i-a).map(i=>r.all[i]):[]}function B(e,n,t,s,r,i){let a=ge(t),f=c=>{let u=z(c);if(!u||u.namespace.kind==="named"!=(s!==void 0))return c;let{rawName:d,flag:b}=u,o=new Set([c]);for(let l of ye(a,u,s,i)){let S=`[${d}="${F(l.after)}"${b?` ${b}`:""}]`;o.has(S)||(r?.(S.length+(o.size===1?7:2)),o.add(S))}return o.size===1?c:`:is(${[...o].join(", ")})`};if(s)return _(e,f);let g=new Map(n.map(({id:c,replacement:u})=>[c,u])),m=j(e).filter(c=>g.has(c)||a.renamedIdAlternatives.has(c)),p=V(e,m,(c,u)=>{let d=g.get(c)??a.renamedIdAlternatives.get(c);return r?.(d.length-u.length),d});return _(p,f)}function ve(e,n,t=!0){let s=[],i=(t?[...e.querySelectorAll(`[${n}]`)]:[]).map(f=>f.getAttribute(n)),a=e.getAttribute?.(n);a&&i.unshift(a);for(let f of i){let g;try{g=JSON.parse(f)}catch{continue}if(!Array.isArray(g))continue;let m=g;for(let p of m){if(!ke(p))continue;let{name:c,localName:u,namespaceURI:d,before:b,after:o}=p;s.push({name:c,localName:u,namespaceURI:d,before:b,after:o})}}return s}function ke(e){if(!e||typeof e!="object")return!1;let{name:n,localName:t,namespaceURI:s,before:r,after:i}=e;return typeof n=="string"&&typeof t=="string"&&(s===null||typeof s=="string")&&typeof r=="string"&&typeof i=="string"}function we(e){let n=[],t=[],s=!1,r,i=new WeakMap,a=(m,p)=>{for(let c of m){if("selectorText"in c){let u=c,d=i.get(u),b=u.selectorText,o=d?.applied===b?d.authored:b,l=B(o,[],t,p);l!==b&&(u.selectorText=l),l===o?i.delete(u):i.set(u,{authored:o,applied:u.selectorText})}"cssRules"in c&&a(c.cssRules,p)}},f=()=>{if(t.length)for(let m of e.document.styleSheets){let p;try{p=m.cssRules}catch{continue}let c=new Map;for(let u of p){if(!("namespaceURI"in u))continue;let{prefix:d,namespaceURI:b}=u;d&&c.set(d,b||null)}c.size&&a(p,c)}},g={rewrite:(m,p=[])=>{if(typeof m!="string"||!m.includes("#")&&!m.includes("["))return m;let c=B(m,p.length?[...p,...n]:n,t);if(c!==m){if(!r){let u=e.document.createElement("div");r=u.matches.bind(u)}r(m)}return c},refresh(){t=ve(e.document,fe).filter(u=>u.before!==u.after);let m=new Set(t.filter(u=>u.name==="id").map(u=>u.before)),p=new Set;n=[];for(let u of e.document.querySelectorAll("[data-hf-authored-id][id]")){let d=u.getAttribute("data-hf-authored-id");if(!d||d===u.id||p.has(d)||m.has(d))continue;p.add(d);let b=F(d);n.push({id:d,replacement:`:is(#${x(d)}, [data-hf-authored-id="${b}"])`})}if(f(),s||!n.length&&!t.length)return;let c=e.Element.prototype;c.querySelector=new Proxy(c.querySelector,{apply(u,d,b){return Reflect.apply(u,d,[g.rewrite(b[0])])}}),c.querySelectorAll=new Proxy(c.querySelectorAll,{apply(u,d,b){return Reflect.apply(u,d,[g.rewrite(b[0])])}}),s=!0}};e.__hfSvgSelectorAliases=g,g.refresh()}function X(){let e=window;e.__hfSvgSelectorAliases||we(e)}X();})();\\n\';function mL(){return Uz}var Ve=FG(UP(),1),Nf=Ve.default,Lme=Ve.default.stringify,Pme=Ve.default.fromJSON,Nme=Ve.default.plugin,Fme=Ve.default.parse,Ime=Ve.default.list,Dme=Ve.default.document,Ome=Ve.default.comment,Hme=Ve.default.atRule,Gme=Ve.default.rule,Bme=Ve.default.decl,Wme=Ve.default.root,Ume=Ve.default.CssSyntaxError,Vme=Ve.default.Declaration,$me=Ve.default.Container,jme=Ve.default.Processor,qme=Ve.default.Document,zme=Ve.default.Comment,Kme=Ve.default.Warning,Xme=Ve.default.AtRule,Yme=Ve.default.Result,Jme=Ve.default.Input,Qme=Ve.default.Rule,Zme=Ve.default.Root,epe=Ve.default.Node;var Ff="data-hf-authored-id",VP="data-hf-inner-root";function ri(e){return e.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&")}function If(e){return e.replace(/\\\\/g,"\\\\\\\\").replace(/"/g,\'\\\\"\').replace(/</g,"\\\\3c ")}function xK(e){let t=e.trim();return t?Array.from(new Set([t,nr(t)])).filter(Boolean):[]}function vK(e,t,n){let r=xK(t);return $u(e,r,()=>n)}function jP(e,t){let n=t?.trim();return n?vK(e,n,`[${Ff}="${If(n)}"]`):e}function $P(e){return`${e}:not(:has([${VP}])), ${e} > [${VP}]`}function wK(e,t,n){let r=t?.trim();if(!r)return e;let o=ri(`[${Ff}="${If(r)}"]`),i=ri(n),s=String.raw`\\[\\s*data-composition-id\\s*=\\s*(?:"${i}"|\'${i}\')\\s*\\]`;return e.replace(new RegExp(`(${o})${s}|${s}(${o})`,"g"),"$1$2")}function AK(e,t,n,r,o,i){let s=jP(e,r),a=wK(s,r,n),l=c=>TK(c,t,n,r,o,i);return a===s?l(e):`${l(s).trim()}, ${l(a).trim()}`}function TK(e,t,n,r,o,i){let s=jP(e,r),a=_K(s,t,n),l=a.trim();if(!l||l==="*")return e;if(/^(html|body|:root)$/i.test(l))return i?$P(t):e;let c=new RegExp(`\\\\[\\\\s*data-composition-id\\\\s*[\\\\^\\\\*\\\\$]?=\\\\s*(["\'])${ri(n)}\\\\1\\\\s*\\\\]`,"g");if(c.test(l))return l.replace(c,"").trim()===""?$P(t):a.replace(c,()=>t);let d=a.match(/^\\s*/)?.[0]??"",f=a.match(/\\s*$/)?.[0]??"";if(o){let m=r?`[${Ff}="${If(r)}"]`:null;if(m&&l.startsWith(m)){let g=l.slice(m.length);return`${d}${t}${m}${g}${f}`}}return`${d}${t} ${l}${f}`}function _K(e,t,n){let r=ri(n),o=String.raw`\\[\\s*data-composition-id\\s*=\\s*(?:"${r}"|\'${r}\')\\s*\\]`,i=String.raw`\\s*\\[\\s*data-(?:start|duration)\\s*=\\s*(?:"[^"]*"|\'[^\']*\')\\s*\\]`;return e.replace(new RegExp(`${o}(?:${i})+`,"g"),()=>t).replace(new RegExp(`(?:${i})+${o}`,"g"),()=>t)}var RK=new Set(["keyframes","-webkit-keyframes","font-face"]);function MK(e){return e?.type==="atrule"}function CK(e){let t=e.parent;for(;t;){if(MK(t)&&RK.has(t.name.toLowerCase()))return!0;t=t.parent}return!1}function kK(e){let t=e.parent;for(;t;){if(t.type==="rule")return!0;t=t.parent}return!1}function qP(e,t,n,r,o){let i=t.trim();if(!e||!i)return e;let s=n||`[data-composition-id="${If(i)}"]`,a=PK(e);return a?FK(a,e.length,s,i,r,o):""}function LK(e,t,n){let r=26+2*(n?.trim().length??0),o=0;for(let i of e){let s=i.split("data-composition-id").length-1,a=i.split("#").length-1,l=i.length+a*r+(s+2)*t.length+64;o+=2*l+2}return o}function PK(e){try{return Nf.parse(e)}catch{return null}}function NK(e,t){e.walkRules(n=>{CK(n)||kK(n)||t(n)})}function FK(e,t,n,r,o,i){let s=i?.charge;return s?.(t),NK(e,a=>{let l=a.selector.length,c=a.selectors,d=c.length>1?a.selector.match(/,\\s*/)?.[0].length??1:0,f=s?LK(c,n,o)+(c.length-1)*d:0;s?.(f),a.selectors=c.map(m=>AK(m,n,r,o,i?.compoundAuthoredRoot,i?.scopeRootSelectors)),s?.(a.selector.length-l-f)}),e.toResult({map:!1}).css}var IK="hf-scope-placeholder",spe=`[data-composition-id="${IK}"]`;function Qt(e){return JSON.stringify(e).replace(/</g,"\\\\u003c")}var zP=`!__hfBaseHyperframes\n    ? __hfBaseHyperframes\n    : Object.assign({}, __hfBaseHyperframes, {\n        assetUrl: function(path) {\n          var page = window.document.baseURI;\n          return new URL(path, __hfCompositionSrc ? new URL(__hfCompositionSrc, page) : page).href;\n        },\n        getVariables: function() {\n          var byComp = window.__hfVariablesByComp;\n          var scoped = byComp && __hfTimelineCompId ? byComp[__hfTimelineCompId] : null;\n          return scoped ? Object.assign({}, scoped) : {};\n        },\n      })`,DK="/*hf-authored-begin*/",OK="/*hf-authored-end*/";function KP(e,t){return`const __hyperframes = (function(__hfBaseHyperframes, __hfTimelineCompId, __hfCompositionSrc) {\n  return ${zP};\n})(window.__hyperframes, ${Qt(e)}, ${Qt(t?.trim()||null)});\n${cy("",e)}\n`}function cy(e,t,n="[HyperFrames] composition script error:",r,o=t,i,s){let a=Qt(t),l=Qt(o),c=Qt(n),d=ri(t),f=Qt(i?.trim()||null),m=Qt(r??null),g=Qt(String.raw`\\[\\s*data-composition-id\\s*=\\s*(?:"${d}"|\'${d}\')\\s*\\]`),E=Qt(String.raw`\\[\\s*data-composition-id\\s*=\\s*(?:"${ri(o)}"|\'${ri(o)}\')\\s*\\]`),b=Qt(String.raw`\\s*\\[\\s*data-(?:start|duration)\\s*=\\s*(?:"[^"]*"|\'[^\']*\')\\s*\\]`);return`(function(){\n  ${`(function(){ ${mL()} })();`}\n  var __hfCompId = ${a};\n  var __hfTimelineCompId = ${l};\n  var __hfErrorLabel = ${c};\n  var __hfAuthoredRootId = ${f};\n  var __hfCompositionSrc = ${Qt(s?.trim()||null)};\n  var __hfAuthoredRootAttr = ${Qt(Ff)};\n  var __hfEscapeAttr = function(value) {\n    return (value + "").replace(/\\\\\\\\/g, "\\\\\\\\\\\\\\\\").replace(/"/g, "\\\\\\\\\\\\"");\n  };\n  var __hfRootSelector = ${m} || (__hfCompId\n    ? \'[data-composition-id="\' + __hfEscapeAttr(__hfCompId) + \'"]\'\n    : "");\n  var __hfRoot = null;\n  var __hfRootSelectorPattern = ${g};\n  var __hfTimelineRootSelectorPattern = ${E};\n  var __hfTimingSelectorPattern = ${b};\n  var __hfAuthoredRootSelector = __hfAuthoredRootId\n    ? "[" + __hfAuthoredRootAttr + \'="\' + __hfEscapeAttr(__hfAuthoredRootId) + \'"]\'\n    : "";\n  var __hfAuthoredRootEntries = __hfAuthoredRootSelector\n    ? [{ id: __hfAuthoredRootId, replacement: __hfAuthoredRootSelector }]\n    : [];\n  var __hfRootSelectorText = function() { return __hfRootSelector; };\n  var __hfNormalizeSelector = function(selector) {\n    if (!__hfCompId || typeof selector !== "string") return selector;\n    var normalized = selector\n      .replace(new RegExp(__hfRootSelectorPattern + \'(?:\' + __hfTimingSelectorPattern + \')+\', \'g\'), __hfRootSelectorText)\n      .replace(new RegExp(\'(?:\' + __hfTimingSelectorPattern + \')+\' + __hfRootSelectorPattern, \'g\'), __hfRootSelectorText)\n      .replace(new RegExp(__hfRootSelectorPattern, \'g\'), __hfRootSelectorText);\n    if (__hfTimelineCompId !== __hfCompId) {\n      normalized = normalized.replace(new RegExp(__hfTimelineRootSelectorPattern, \'g\'), __hfRootSelectorText);\n    }\n    return window.__hfSvgSelectorAliases.rewrite(normalized, __hfAuthoredRootEntries);\n  };\n  var __hfFindRoot = function() {\n    if (!__hfRoot && __hfRootSelector) {\n      __hfRoot = window.document.querySelector(__hfRootSelector);\n    }\n    return __hfRoot;\n  };\n  var __hfContains = function(node) {\n    var root = __hfFindRoot();\n    return !root || node === root || root.contains(node);\n  };\n  var __hfQueryAll = function(selector) {\n    var root = __hfFindRoot();\n    if (!root || typeof selector !== "string") {\n      return window.document.querySelectorAll(selector);\n    }\n    return Array.prototype.filter.call(window.document.querySelectorAll(__hfNormalizeSelector(selector)), function(node) {\n      return __hfContains(node);\n    });\n  };\n  var __hfQueryOne = function(selector) {\n    var matches = __hfQueryAll(selector);\n    return matches[0] || null;\n  };\n  var __hfGetElementById = function(id) {\n    var found = window.document.getElementById(id);\n    if (found && __hfContains(found)) return found;\n    var root = __hfFindRoot();\n    if (!root) return found || null;\n    var idValue = id + "";\n    if (__hfAuthoredRootId && __hfAuthoredRootId === idValue && root.getAttribute && root.getAttribute(__hfAuthoredRootAttr) === idValue) {\n      return root;\n    }\n    if (root.id === idValue) return root;\n    if (typeof root.querySelector !== "function") return null;\n    try {\n      var authoredRootMatch = root.querySelector(\'[\' + __hfAuthoredRootAttr + \'="\' + __hfEscapeAttr(idValue) + \'"]\');\n      if (authoredRootMatch) return authoredRootMatch;\n    } catch {}\n    if (typeof CSS !== "undefined" && CSS && typeof CSS.escape === "function") {\n      try {\n        return root.querySelector("#" + CSS.escape(idValue)) || null;\n      } catch {}\n    }\n    try {\n      return root.querySelector(\'[id="\' + __hfEscapeAttr(idValue) + \'"]\') || null;\n    } catch {}\n    return null;\n  };\n  var __hfScopedDocument = typeof Proxy === "function"\n    ? new Proxy(window.document, {\n        get: function(target, prop, receiver) {\n          if (prop === "querySelector") return __hfQueryOne;\n          if (prop === "querySelectorAll") return __hfQueryAll;\n          if (prop === "getElementById") return __hfGetElementById;\n          var value = Reflect.get(target, prop, target);\n          return typeof value === "function" ? value.bind(target) : value;\n        },\n      })\n    : window.document;\n  var __hfTimelineRegistryProxy = null;\n  var __hfGetTimelineRegistry = function() {\n    window.__timelines = window.__timelines || {};\n    if (!__hfCompId || __hfCompId === __hfTimelineCompId || typeof Proxy !== "function") {\n      return window.__timelines;\n    }\n    if (!__hfTimelineRegistryProxy) {\n      __hfTimelineRegistryProxy = new Proxy(window.__timelines, {\n        get: function(target, prop, receiver) {\n          if (prop !== __hfCompId) {\n            return Reflect.get(target, prop, target);\n          }\n          var runtimeValue = Reflect.get(target, __hfTimelineCompId, target);\n          return runtimeValue === undefined ? Reflect.get(target, prop, target) : runtimeValue;\n        },\n        set: function(target, prop, value, receiver) {\n          if (prop !== __hfCompId) {\n            return Reflect.set(target, prop, value, target);\n          }\n          // The authored node remains in the compiled DOM when its local id\n          // differs from the runtime mount id, so readiness legitimately sees\n          // both compositions. Publish the same timeline under both identities,\n          // unless another mount of the same file already owns the authored one.\n          var authoredValue = Reflect.get(target, __hfCompId, target);\n          var ownsAuthored =\n            authoredValue === undefined ||\n            authoredValue === Reflect.get(target, __hfTimelineCompId, target);\n          var runtimeSet = Reflect.set(target, __hfTimelineCompId, value, target);\n          if (!ownsAuthored) return runtimeSet;\n          return Reflect.set(target, __hfCompId, value, target) && runtimeSet;\n        },\n      });\n    }\n    return __hfTimelineRegistryProxy;\n  };\n  var __hfScopedWindow = typeof Proxy === "function"\n    ? new Proxy(window, {\n        get: function(target, prop, receiver) {\n          if (prop === "__timelines") return __hfGetTimelineRegistry();\n          // Inside a sub-composition, __hyperframes is passed as a bare script\n          // param bound to the SCOPED variant (per-comp getVariables). But\n          // authors routinely write the documented window.__hyperframes.\n          // getVariables() form, which would otherwise fall through to the host\n          // page\'s base __hyperframes and return the WRONG (or empty) variables\n          // for this instance. Route it to the scoped variant too so both\n          // spellings resolve to this composition\'s own variables.\n          // (__hfScopedHyperframes is a hoisted var assigned below, before any\n          // sub-comp script -- the only code that reads this -- runs.)\n          if (prop === "__hyperframes") return __hfScopedHyperframes;\n          // Native window methods must stay bound to the real window. Handed\n          // back unbound, "this" at call time is this Proxy and Chrome rejects\n          // it with "Illegal invocation", which broke window.addEventListener,\n          // setTimeout, matchMedia and getComputedStyle inside every\n          // sub-composition -- including the window.addEventListener("hf-seek",\n          // ...) form the Three.js and TypeGPU adapters document. The sibling\n          // document and gsap proxies here already bind.\n          //\n          // Only bind non-constructors. Function.prototype.bind drops static\n          // members, so binding a class exposed on window (window.Texts and\n          // friends) would silently strip its statics. Built-in methods have\n          // no .prototype; classes and constructor functions do.\n          var value = Reflect.get(target, prop, target);\n          return typeof value === "function" && value.prototype === undefined\n            ? value.bind(target)\n            : value;\n        },\n        set: function(target, prop, value, receiver) {\n          if (prop === "__timelines") {\n            // Common authoring boilerplate assigns the registry back to\n            // itself (window.__timelines = window.__timelines || {}). The\n            // getter above returns our proxy; do not replace the canonical\n            // registry with that proxy or later wrappers will stack proxies.\n            if (value === __hfTimelineRegistryProxy) return true;\n            target.__timelines = value || {};\n            __hfTimelineRegistryProxy = null;\n            return true;\n          }\n          return Reflect.set(target, prop, value, target);\n        },\n      })\n    : window;\n  var __hfResolveGsapTarget = function(target) {\n    if (typeof target !== "string" && !Array.isArray(target)) return target;\n    var resolved = typeof target === "string" ? __hfQueryAll(target) : target.reduce(function(resolved, item) {\n      if (typeof item === "string") {\n        return resolved.concat(Array.prototype.slice.call(__hfQueryAll(item)));\n      }\n      resolved.push(item);\n      return resolved;\n    }, []);\n    if (!resolved.length) {\n      // GSAP warns "GSAP target " + targets + " not found"; a bare empty match list prints an\n      // empty name. Keep the authored selector as the text while still targeting nothing here.\n      var originalTarget = String(target);\n      resolved = [];\n      resolved.toString = function() { return originalTarget; };\n    }\n    return resolved;\n  };\n  var __hfScopeTimeline = function(timeline) {\n    if (!timeline || timeline.__hfScopedCompositionRoot === __hfFindRoot()) return timeline;\n    ["to", "from", "fromTo", "set"].forEach(function(method) {\n      var original = timeline[method];\n      if (typeof original !== "function") return;\n      timeline[method] = function(target) {\n        var args = Array.prototype.slice.call(arguments);\n        args[0] = __hfResolveGsapTarget(target);\n        return original.apply(timeline, args);\n      };\n    });\n    try {\n      Object.defineProperty(timeline, "__hfScopedCompositionRoot", {\n        value: __hfFindRoot(),\n        configurable: true,\n      });\n    } catch {\n      // Best-effort: timelines coming from user code may have a frozen target\n      // or a non-extensible defineProperty path. Swallow \\u2014 the scoped root\n      // is an enrichment, not a correctness invariant for playback.\n    }\n    return timeline;\n  };\n  var __hfBaseGsap = typeof gsap === "undefined" ? window.gsap : gsap;\n  var __hfScopedGsap = !__hfBaseGsap || typeof Proxy !== "function"\n    ? __hfBaseGsap\n    : new Proxy(__hfBaseGsap, {\n        get: function(target, prop, receiver) {\n          if (prop === "timeline") {\n            return function() {\n              return __hfScopeTimeline(target.timeline.apply(target, arguments));\n            };\n          }\n          if (prop === "to" || prop === "from" || prop === "fromTo" || prop === "set") {\n            return function(firstArg) {\n              var args = Array.prototype.slice.call(arguments);\n              args[0] = __hfResolveGsapTarget(firstArg);\n              return target[prop].apply(target, args);\n            };\n          }\n          if (prop === "utils" && target.utils && typeof Proxy === "function") {\n            return new Proxy(target.utils, {\n              get: function(utilsTarget, utilsProp, utilsReceiver) {\n                if (utilsProp === "toArray") {\n                  return function(firstArg) {\n                    var args = Array.prototype.slice.call(arguments);\n                    args[0] = __hfResolveGsapTarget(firstArg);\n                    return utilsTarget.toArray.apply(utilsTarget, args);\n                  };\n                }\n                if (utilsProp === "selector") {\n                  return function(base) {\n                    var baseEl = typeof base === "string" ? __hfQueryOne(base) : base;\n                    var root = baseEl || __hfFindRoot();\n                    return function(selector) {\n                      if (!root || typeof selector !== "string") return [];\n                      return Array.prototype.filter.call(\n                        window.document.querySelectorAll(__hfNormalizeSelector(selector)),\n                        function(node) {\n                          return node === root || (typeof root.contains === "function" && root.contains(node));\n                        },\n                      );\n                    };\n                  };\n                }\n                var value = Reflect.get(utilsTarget, utilsProp, utilsTarget);\n                return typeof value === "function" ? value.bind(utilsTarget) : value;\n              },\n            });\n          }\n          var value = Reflect.get(target, prop, target);\n          return typeof value === "function" ? value.bind(target) : value;\n        },\n      });\n  var __hfBaseHyperframes = window.__hyperframes;\n  var __hfScopedHyperframes = ${zP};\n  var __hfRun = function() {\n    var report = window.__hfScriptState;\n    if (typeof report === "function") report("start", __hfCompositionSrc || "index.html");\n    try {\n      (function(document, gsap, window, __hyperframes) {\n${DK}\n${e.replace(/<\\/(script)/gi,"<\\\\/$1")}\n${OK}\n      }).call(window, __hfScopedDocument, __hfScopedGsap, __hfScopedWindow, __hfScopedHyperframes);\n    } catch (_err) {\n      console.error(__hfErrorLabel, __hfCompId, _err);\n    } finally {\n      if (typeof report === "function") report("finish", __hfCompositionSrc || "index.html");\n    }\n  };\n  // What the script started on the global gsap timeline, by any route, for a scene swap to revert.\n  // Only a page with a scene manifest can swap; elsewhere the first script stores null and none records.\n  var __hfRecordAnimations = function(run) {\n    if (window.__hfSceneAnimations === undefined) {\n      window.__hfSceneAnimations = window.document.querySelector(${Qt(`meta[name="${In}"]`)})\n        ? {}\n        : null;\n    }\n    var byComp = window.__hfSceneAnimations;\n    var globalTimeline = __hfBaseGsap && __hfBaseGsap.globalTimeline;\n    if (!byComp || !globalTimeline || !__hfTimelineCompId) return run();\n    var before = globalTimeline.getChildren(false);\n    // A set completes as it is made and would leave the timeline before the diff below.\n    var autoRemove = globalTimeline.autoRemoveChildren;\n    globalTimeline.autoRemoveChildren = false;\n    run();\n    globalTimeline.autoRemoveChildren = autoRemove;\n    var recorded = (byComp[__hfTimelineCompId] = byComp[__hfTimelineCompId] || []);\n    globalTimeline.getChildren(false).forEach(function(animation) {\n      if (before.indexOf(animation) >= 0) return;\n      recorded.push(animation);\n      // Dropped as the timeline drops a finished tween (it keeps a paused one); moved back, a tween re-adds itself.\n      if (autoRemove && !animation.getChildren && animation.totalProgress() === 1) globalTimeline.remove(animation);\n    });\n  };\n  __hfFindRoot();\n  __hfRecordAnimations(__hfRun);\n})();`}function Df(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function HK(e){return Df(e)&&Object.values(e).every(Df)}var XP=(e,t)=>e&&Object.fromEntries(Object.entries(e).map(([n,r])=>[n,typeof r=="string"?t(r):null]));function YP(e,t){let n;try{n=JSON.parse(e)}catch{return null}if(!Df(n))return null;let{imports:r,scopes:o}=n;return r!==void 0&&!Df(r)||o!==void 0&&!HK(o)?null:{imports:XP(r,t),scopes:o&&Object.fromEntries(Object.entries(o).map(([i,s])=>[t(i),XP(s,t)??{}]))}}function JP(e){let t=2166136261;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=t+((t<<1)+(t<<4)+(t<<7)+(t<<8)+(t<<24))>>>0;return t>>>0}var It="id",dy="data-hf-authored-id";function tN(e){return e==="href"||e.endsWith(":href")}var GK=48;function BK(e){let t=e.replace(/[^a-zA-Z0-9_-]/g,"-");return t.length<=GK?t:`${t.slice(0,32)}-${JP(e).toString(16).padStart(8,"0")}`}function fy(e,t){return!e||!e.toLowerCase().includes("url(")?e:cc(e,dc(e),(n,r,o,i,s)=>{let a=t.get(i);return a?`${r}${o}#${a}${o}${s}`:n})}function WK(e,t,n){if(tN(e)&&t.startsWith("#")){let o=n.get(t.slice(1));return o?`#${o}`:t}return!dc(t).next().done?fy(t,n):null}function UK(e,t,n){if(e.name===Kt||e.name===It)return{kind:"skip"};let r=t&&e.value===t.after?t.before:e.value,o=WK(e.name,r,n);return o!==null?{kind:"managed",before:r,after:o}:t?{kind:"retain",alias:t}:{kind:"skip"}}function VK(e,t,n,r){let o=e.namespaceURI===void 0&&e.name==="xlink:href"&&r;return{name:e.name,localName:o?"href":e.localName,namespaceURI:o?"http://www.w3.org/1999/xlink":e.namespaceURI??null,before:t,after:n}}function $K(e,t){let n=new Map(Lo(e,Kt,!1).map(i=>[i.name,i])),r=[...n.values()].filter(i=>i.name===It),o=!!e.closest("svg");for(let i of e.attributes?Array.from(e.attributes):[]){let s=UK(i,n.get(i.name),t);if(s.kind!=="skip"){if(s.kind==="retain"){r.push(s.alias);continue}s.after!==i.value&&(i.namespaceURI?e.setAttributeNS(i.namespaceURI,i.name,s.after):e.setAttribute(i.name,s.after)),r.push(VK(i,s.before,s.after,o))}}r.length&&e.setAttribute(Kt,JSON.stringify(r))}function QP(e,t,n){for(let{parts:r}of dc(e))t.has(r[3])&&n.add(r[3])}function jK(e,t,n){if(tN(e.name)&&e.value.startsWith("#")){let r=e.value.slice(1);t.has(r)&&n.add(r)}}function qK(e,t,n){let r=new Set;for(let o of e)for(let i of o.attributes?Array.from(o.attributes):[])!i.value||i.name===Kt||(jK(i,n,r),i.value.toLowerCase().includes("url(")&&QP(i.value,n,r));for(let o of t)o.toLowerCase().includes("url(")&&QP(o,n,r);return r}function py(e,t){for(let n=e;n;n=n.parentElement)if(t.has(n))return!0;return!1}function zK(e){let t=new Set(e.exclude),n=[...e.root.querySelectorAll("*")],r=t.size?n.filter(o=>!py(o,t)):n;return[e.root,...r]}function KK(e){let t=new Set(e.exclude),n=[...e.root.querySelectorAll("svg [id], svg[id]")];return t.size?n.filter(r=>!py(r,t)):n}function XK(e){let t=zK(e),n=new Set;if(!e.namespace)return{elements:t,renamable:n};let r=KK(e),o=new Set;for(let s of r){let a=s.getAttribute(It);a&&o.add(a)}if(o.size===0)return{elements:t,renamable:n};let i=qK(t,e.cssTexts??[],o);for(let s of r){let a=s.getAttribute(It);a&&i.has(a)&&n.add(s)}return{elements:t,renamable:n}}function nN(e){if(!e.closest("svg"))return null;let t=Lo(e,Kt,!1).find(n=>n.name===It);return t?e.getAttribute(It)===t.after?t.before:null:e.getAttribute(dy)}function YK(e){let t=new Map,n=new Set;for(let r of e.querySelectorAll("[id]")){let o=r.getAttribute(It);if(!o)continue;n.add(o);let i=t.get(o);i?i.push(r):t.set(o,[r]);let s=nN(r);if(s&&s!==o){let a=t.get(s);a?a.push(r):t.set(s,[r])}}return{elementsById:t,usedIds:n,nextFreeSuffixByBase:new Map}}function JK(e,t,n){let r=`${e}--${t}`,o=s=>s===1?r:`${r}-${s}`,i=n.nextFreeSuffixByBase.get(r)??1;for(;n.usedIds.has(o(i));)i+=1;return n.nextFreeSuffixByBase.set(r,i+1),n.usedIds.add(o(i)),o(i)}function QK(e,t,n){let r=t.find(s=>!n.has(s))??t[0],i=t.filter(s=>s!==r&&s.getAttribute(It)===e).map(s=>n.get(s));return new Set(i.filter(s=>s!==void 0))}function ZK(e,t,n){let r=t.map(()=>new Map),o=[];for(let[i,s]of e.elementsById)if(!(s.length<2))for(let a of QK(i,s,n))o[a]??(o[a]=BK(t[a].namespace)),r[a].set(i,JK(o[a],i,e));return r}function e9(e,t,n){let r=new Map;for(let[o,i]of e.elementsById){let s=i[0],a=s.getAttribute(It);if(a!==o){r.set(o,a);continue}let l=n.get(s),c=l===void 0?void 0:t[l].get(o);c&&r.set(o,c)}return r}function t9(e){let t=new Set(e.map(r=>r.getAttribute(It))),n=new Map;for(let r of e){let o=nN(r),i=r.getAttribute(It);!o||!i||(t.add(o),n.set(o,i))}return{ids:t,renamed:n}}var my=class{constructor(t,n,r){se(this,"own",t);se(this,"shared",n);se(this,"hidden",r);se(this,"size");let o=t.size+n.size;for(let i of t.keys())n.has(i)&&(o-=1);for(let i of r)i!==null&&!t.has(i)&&n.has(i)&&(o-=1);this.size=o}get(t){return this.own.get(t)??(this.hidden.has(t)?void 0:this.shared.get(t))}has(t){return this.get(t)!==void 0}},ZP=e=>Array.from(e.attributes??[],t=>t.name.length+t.value.length+4).reduce((t,n)=>t+n,0);function n9(e,t,n){for(let r of e.elements){let o=n?ZP(r):0,i=r.getAttribute(It);if(i&&e.renamable.has(r)&&t.has(i)){r.hasAttribute(dy)||r.setAttribute(dy,i);let s=t.get(i),a=Lo(r,Kt,!1);a.push({name:It,localName:It,namespaceURI:null,before:i,after:s}),r.setAttribute(Kt,JSON.stringify(a)),r.setAttribute(It,s)}$K(r,t),n&&n(ZP(r)-o)}}var eN="[data-start]:not([data-composition-id]):not([data-composition-src])";function rN(e,t){let n=new Set(t);return[...e.querySelectorAll(eN)].filter(r=>!r.parentElement?.closest(eN)&&!!r.parentElement?.closest("[data-composition-id]")&&!py(r,n)&&!!r.querySelector("svg"))}function oN(e,t,n,r){if(t.length===0)return[];let o=YK(e),i=t.map(XK),s=i.flatMap(({renamable:f})=>[...f]);if(n)for(let f of i)for(let m of f.renamable)n.has(m)&&f.renamable.delete(m);let a=new Map;i.forEach(({renamable:f},m)=>{for(let g of f)a.set(g,m)});let l=ZK(o,t,a),c=e9(o,l,a),d=i.map((f,m)=>{let g=t9(t[m].referenceTarget==="document"?[]:f.elements);return new my(new Map([...g.renamed,...l[m]]),c,g.ids)});d.forEach((f,m)=>{n9(i[m],f,r&&(g=>r(m,g)))});for(let f of s)n?.add(f);return d}function iN(e,t,n=[],r){if(!e||t.size===0&&n.length===0||!e.includes("#")&&!e.includes("[")&&!e.toLowerCase().includes("url("))return e;let o;try{o=Nf.parse(e)}catch{return e}let i=!1,s=0,a=r&&(m=>{s+=m,r(m)}),l=dv(n),c=m=>Vu(m).flatMap(g=>{let E=l.has(g)?void 0:t.get(g);return E?[{id:g,replacement:`:is(#${nr(g)}, #${nr(E)})`}]:[]});o.walkRules(m=>{let g=m.selectors,E=g.map(b=>qu(b,c(b),n,void 0,a,r));E.some((b,S)=>b!==g[S])&&(m.selectors=E,i=!0)}),o.walkDecls(m=>{let g=fy(m.value,t);g!==m.value&&(m.value=g,i=!0)}),o.walkAtRules(m=>{if(!m.params)return;let g=fy(m.params,t);g!==m.params&&(m.params=g,i=!0)});let d=i?o.toResult({map:!1}).css:e,f=Math.max(0,d.length-e.length)-s;return r&&f!==0&&r(f),d}function Of(e){return typeof e=="string"||typeof e=="number"||typeof e=="boolean"}function hy(e){let t=e.replace(/[\\u0000-\\u0020]/g,""),n=/^([a-z][a-z0-9+.-]*):/i.exec(t);if(!n)return!0;let r=n[1]?.toLowerCase();return r?r==="https"||r==="http"||r==="blob"?!0:r==="data"?/^data:image\\//i.test(t):!1:!1}var sN=new Set(["img","video","audio","source"]);function r9(e){if(typeof e=="string"&&e.length>0)return e;if(e!==null&&typeof e=="object"){let t=e.url;if(typeof t=="string"&&t.length>0)return t}return null}function o9(e){return e.replace(/[;{}<>\\r\\n]/g,"")}function i9(e){if(Of(e))return String(e);if(e!==null&&typeof e=="object"){let t=e.name;if(typeof t=="string"&&t.length>0)return t}return null}function gy(e,t){let n=e.closest("[data-composition-id]"),r=t.get(n);if(r)return r;let o=Zd(e);return t.set(n,o),o}function s9(e,t){if(e.childElementCount===0){e.textContent=t;return}let n=!1;for(let r of Array.from(e.childNodes))r.nodeType===Node.TEXT_NODE&&(r.nodeValue=n?"":t,n=!0);n||e.insertBefore(e.ownerDocument.createTextNode(t),e.firstChild)}function a9(e){return e.querySelector("[data-hf-root]")??e.getElementById("stage")??e.body?.firstElementChild??e.body}function l9(e,t){for(let n of new Set(e)){let r=gy(n,t);for(let[o,i]of Object.entries(r)){let s=i9(i);s!==null&&Te(n)&&n.style.setProperty(`--${o}`,o9(s))}}}function u9(e,t,n=!0){let r=e.getAttribute("data-var-src")?.trim();if(!r)return null;if(!sN.has(e.tagName.toLowerCase()))return n&&globalThis.console.warn(`[hyperframes] Ignoring data-var-src on <${e.tagName.toLowerCase()}>: variable-bound src is only allowed on ${Array.from(sN).join("/")}.`),null;let o=r9(t[r]);return o===null?null:hy(o)?o:(n&&globalThis.console.warn(`[hyperframes] Ignoring data-var-src="${r}": unsafe URL protocol.`),null)}function lN(e,t,n=!0){return u9(e,gy(e,t),n)}function uN(e){return lN(e,new Map,!1)??Xe(e)}var cN=(e,t,n)=>t?[...t.matches(n)?[t]:[],...t.querySelectorAll(n)]:Array.from(e.querySelectorAll(n));function Hf(e,t){let n=new Map,r=i=>cN(e,t,i),o=t?null:a9(e);l9([...o?[o]:[],...r("[data-composition-id]")],n);for(let i of r("[data-var-src]")){let s=lN(i,n);s!==null&&Xe(i)!==s&&i.setAttribute("src",s)}dN(r("[data-var-text]"),n)}function Gf(e,t){dN(cN(e,t,"[data-var-text]"),new Map)}var aN=new WeakSet;function dN(e,t){for(let n of e){let r=n.getAttribute("data-var-text")?.trim();if(!r||aN.has(n))continue;let o=gy(n,t)[r];Of(o)&&(s9(n,String(o)),aN.add(n))}}var by=5e3;window[XR]=!0;async function Nl(){let e=document.fonts;if(!e)return;document.body?.offsetHeight;for(let o of Array.from(e))o.status==="unloaded"&&o.load().catch(()=>{});let t,n=await Promise.race([e.ready.then(()=>!1),new Promise(o=>t=he(o,by,!0))]);if(fe(t),!n)return;let r=[...new Set(Array.from(e).filter(o=>o.status==="loading").map(o=>o.family))];globalThis.console.warn(`[hyperframes] fonts still loading after ${by} ms, composition scripts run without them: ${r.join(", ")}`),_e({source:"hf-preview",type:"diagnostic",code:"runtime_font_wait_timeout",details:{loadingFamilies:r,timeoutMs:by}})}function c9(e,t){let n=Object.getOwnPropertyDescriptor(e,"addEventListener"),r=e.addEventListener,o=(i,s,a)=>{if(!s)return;i==="DOMContentLoaded"||i==="load"&&e===window&&document.readyState==="complete"?t.push({target:e,type:i,listener:s}):r.call(e,i,s,a)};return e.addEventListener=o,()=>{e.addEventListener===o&&(n?Object.defineProperty(e,"addEventListener",n):delete e.addEventListener)}}function d9(e){if(!e.isConnected)return;let t=document.createElement("script");for(let{name:r,value:o}of Array.from(e.attributes))t.setAttribute(r,o);let n=Rd(e);return n===null?t.removeAttribute("type"):t.setAttribute("type",n),t.async=e.hasAttribute("async"),t.text=e.textContent??"",e.replaceWith(t),t}var f9=50,m9=()=>!window.__HF_VIRTUAL_TIME__;function p9(){let e=globalThis.scheduler;return typeof e?.yield=="function"?e.yield():new Promise(t=>{let n=new MessageChannel;n.port1.onmessage=()=>{n.port1.close(),t()},n.port2.postMessage(null)})}var h9=e=>new Promise(t=>{e.addEventListener("load",t),e.addEventListener("error",t)});function g9(){let e=document.createElement("script");e.type="module",e.async=!1,e.text=\'document.dispatchEvent(new Event("hf-after-fonts-modules"))\';let t=new Promise(n=>document.addEventListener("hf-after-fonts-modules",n,{once:!0}));return document.body.appendChild(e),t.then(()=>e.remove())}async function Bf(e,t){await Nl(),Gf(document);let n=a=>Rd(a)==="module"||a.matches(YR),r=[],o=[document,window].map(a=>c9(a,r)),i=m9(),s=performance.now();for(let a of[...e.filter(l=>!n(l)),...e.filter(n)]){i&&performance.now()-s>f9&&(await p9(),s=performance.now());let l=d9(a);l?.hasAttribute("src")&&!l.async&&!l.noModule?await h9(l):Rd(a)==="module"&&await g9()}for(let a of o)a();t?.();for(let{target:a,type:l,listener:c}of r){let d=new Event(l);try{typeof c=="function"?c.call(a,d):c.handleEvent(d)}catch(f){reportError(f)}}}var b9=["data-composition-id","data-composition-file","data-start","data-duration","data-end","data-track-index","data-track","data-composition-src","data-hf-authored-duration","data-hf-authored-end"];function fN(e){let t=e.getAttribute("id")?.trim();for(let n of b9)e.removeAttribute(n);t&&(e.removeAttribute("id"),e.setAttribute("data-hf-authored-id",t)),e.setAttribute("data-hf-inner-root","true")}var y9=8e3,E9=/^(?![a-zA-Z][a-zA-Z\\d+\\-.]*:)(?!\\/\\/)(?!\\/)(?!\\.\\.?\\/).+/,S9=["src","href"];function x9(e){return!e||e.startsWith("http://")||e.startsWith("https://")||e.startsWith("//")||e.startsWith("data:")||e.startsWith("#")||e.startsWith("/")}function yN(e,t){if(!t)return e;let n=e.trim();if(x9(n)||!n.startsWith("../")&&n!=="..")return e;try{return new URL(n,t).href}catch{return e}}function EN(e,t){return!t||!e?e:cc(e,aw(e),(n,r,o)=>{let i=yN(o||"",t);return i===o?n:`url(${r||""}${i}${r||""})`})}function v9(e,t){for(let n of Array.from(e.querySelectorAll("[src], [href]")))for(let r of S9){let o=n.getAttribute(r);if(o==null)continue;let i=yN(o,t);i!==o&&n.setAttribute(r,i)}}function w9(e,t){for(let n of Array.from(e.querySelectorAll("[style]"))){let r=n.getAttribute("style");if(r==null)continue;let o=EN(r,t);o!==r&&n.setAttribute("style",o)}}function A9(e,t){for(let n of Array.from(e.querySelectorAll("style"))){let r=n.textContent||"",o=EN(r,t);o!==r&&(n.textContent=o)}}function T9(e){try{return e.href.startsWith(new URL(".",document.baseURI).href)}catch{return!1}}function SN(e,t){if(t){v9(e,t),w9(e,t),A9(e,t);for(let n of Array.from(e.querySelectorAll("template"))){let r=pl(n);r&&SN(r,t)}}}function _9(e){let t=Array.from(e.querySelectorAll("template")),n=fL(t)??dL(t);return n?pl(n):null}function Uf(e,t){let n=e.querySelector(`template#${CSS.escape(t)}-template`);return n&&gf(n)?n:null}function Wf(e,t){let n=Uf(e,t);return n&&pl(n)}function mN(e,t){return`${e}__hf${t}`}var R9=e=>new Promise(t=>{let n=!1,r=Date.now(),o=null,i=s=>{n||(n=!0,o!=null&&fe(o),t({status:s,elapsedMs:Math.max(0,Date.now()-r)}))};e.addEventListener("load",()=>i("load"),{once:!0}),e.addEventListener("error",()=>i("error"),{once:!0}),o=he(()=>i("timeout"),y9)});function Sy(e){for(;e.firstChild;)e.removeChild(e.firstChild);e.textContent=""}function yy(e){for(let t of VR(e))t.remove()}function M9(e){let t=document.importNode(e,!0);fN(t);let n=Wo(t.getAttribute("data-width")),r=Wo(t.getAttribute("data-height"));return t.style.width=n===null?"100%":`${n}px`,t.style.height=r===null?"100%":`${r}px`,t}function pN(e,t){let n=e.trim();if(!n)return e;try{return E9.test(n)&&!n.startsWith("#")&&!n.startsWith("?")?new URL(n,document.baseURI).toString():t?new URL(n,t).toString():new URL(n,document.baseURI).toString()}catch{return e}}function hN(e,t){try{let n=new URL(e),r=new URL(t);return n.search="",n.hash="",r.search="",r.hash="",n.href===r.href}catch{return!1}}function Fl(e){let t=(e.getAttribute("data-composition-id")||"").trim()||null;return{authoredCompositionId:(e.getAttribute("data-hf-original-composition-id")||t||"").trim()||null,runtimeCompositionId:t}}function C9(e){let t=new Map;for(let n of e){let r=Fl(n).authoredCompositionId||"";r&&t.set(r,(t.get(r)||0)+1)}return jR(t,e),t}function xN(e){let t=Fl(e).authoredCompositionId;return t?!!Uf(document,t):!1}function k9(e){return!!e.querySelector(\'[data-hf-inner-root="true"]\')}function gN(e){return e.hasAttribute("data-composition-src")?!0:xN(e)?e.children.length===0||e.hasAttribute("data-hf-original-composition-id")?!0:k9(e):!1}function Vf(){return Array.from(document.querySelectorAll("[data-composition-src], [data-composition-id]")).filter(t=>t.hasAttribute("data-composition-src")?!0:xN(t))}function xy(){let e=window.__hfVariablesByComp;if(!e)return;let t=new Set(Vf().map(n=>Fl(n).runtimeCompositionId).filter(n=>!!n));for(let n of Object.keys(e))t.has(n)||delete e[n]}function vN(e,t){let n=C9(e),r=new Set(e.flatMap(s=>{let a=Fl(s),l=a.authoredCompositionId?[a.authoredCompositionId]:[];return(t.has(s)||!gN(s))&&a.runtimeCompositionId&&l.push(a.runtimeCompositionId),l})),o=new Map,i=new Map;for(let s of e){let{authoredCompositionId:a,runtimeCompositionId:l}=Fl(s),c=!t.has(s)&&gN(s);if(!a){i.set(s,{authoredCompositionId:null,runtimeCompositionId:l});continue}let d=(n.get(a)||0)>1,f=l||a;if(c){let m=d?(o.get(a)||0)+1:0;if(d){for(;r.has(mN(a,m));)m+=1;o.set(a,m)}f=d?mN(a,m):a,r.add(f),d?s.setAttribute("data-hf-original-composition-id",a):s.removeAttribute("data-hf-original-composition-id"),s.setAttribute("data-composition-id",f)}i.set(s,{authoredCompositionId:a,runtimeCompositionId:f})}return xy(),i}async function wN(e){let t=$R({contentNode:e.sourceNode,head:e.head,hasTemplate:e.hasTemplate,compositionId:e.authoredCompositionId}),n=Te(t.innerRoot)?t.innerRoot:null,r=n??e.sourceNode,o=t.authoredCompositionId,i=t.scriptCompositionId,s=e.runtimeCompositionId||null,a=t.authoredRootId,l=s?`[data-composition-id="${CSS.escape(s)}"]`:void 0;for(let b of t.linkSources){let S=(b.getAttribute("href")||"").trim();if(!S)continue;let v=e.compositionUrl?new URL(S,e.compositionUrl).href:S;if(e.compositionUrl&&hN(v,e.compositionUrl))continue;let A=b.cloneNode(!0);Ov(A)&&(A.href=v,!JR(document.head,A)&&(document.head.appendChild(A),e.injectedLinks.push(A)))}let c=[];(b=>{for(let S of b){let v=S.cloneNode(!0);if(!Dv(v))continue;o&&(v.textContent=qP(v.textContent||"",o,l,a,{scopeRootSelectors:!0})),document.head.appendChild(v),e.injectedStyles.push(v);let A=v.textContent||"";c.push({element:v,authored:A,applied:A})}})(t.styleSources);let f=b=>{let S=b.getAttribute("type")?.trim()??"",v=b.getAttribute("src")?.trim()??"";if(v){let x=pN(v,e.compositionUrl);return e.compositionUrl&&hN(x,e.compositionUrl)?null:{kind:"external",src:x,type:S}}let A=b.textContent?.trim()??"";return A?{kind:"inline",content:A,type:S,scopeCompositionId:i}:null},m=t.scriptSources.map(f).filter(b=>b!==null);if(n){let b=n.getAttribute("data-width"),S=n.getAttribute("data-height"),v=e.parseDimensionPx(b),A=e.parseDimensionPx(S);b&&e.host.setAttribute("data-width",b),S&&e.host.setAttribute("data-height",S),v&&Te(e.host)&&(e.host.style.width=v),A&&Te(e.host)&&(e.host.style.height=A),n.hasAttribute("data-timeline-locked")&&e.host.setAttribute("data-timeline-locked","");let x=M9(n);!e.authoredCompositionId&&o&&x.setAttribute("data-composition-id",o),yy(x),e.host.appendChild(x)}else if(e.hasTemplate){let b=document.importNode(r,!0);yy(b),e.host.appendChild(b)}else e.host.innerHTML=e.fallbackBodyInnerHtml,yy(e.host);for(let b of t.inertScriptsOutsideRoot)e.host.appendChild(document.importNode(b,!0));s&&P9(e,r,s);let g=Array.from(e.host.childNodes),E=()=>e.host.isConnected&&(g.length>0||e.host.childNodes.length===0)&&g.every(b=>b.parentNode===e.host);return{host:e.host,namespace:s||o||"",styles:c,isCurrent:E,runScripts:async()=>{if(m.length>0&&await Nl(),!!E()){Gf(document,e.host);for(let b of m){let S=document.createElement("script");if(b.type&&(S.type=b.type),S.async=!1,b.kind==="external")S.src=b.src;else if(b.type.toLowerCase()==="importmap"){let v=YP(b.content,A=>pN(A,e.compositionUrl));S.textContent=v?JSON.stringify(v):b.content}else if(b.type.toLowerCase()==="module"){let v=b.scopeCompositionId?KP(s||b.scopeCompositionId,e.compositionUrl?.href):"";S.textContent=v+b.content}else b.scopeCompositionId?S.textContent=cy(b.content,b.scopeCompositionId,"[HyperFrames] composition script error:",l,s||b.scopeCompositionId,a,e.compositionUrl?.href):S.textContent=`(function(){${b.content}})();`;if(document.body.appendChild(S),e.injectedScripts.push(S),b.kind==="external"){let v=await R9(S);v.status!=="load"&&e.onDiagnostic?.({code:"external_composition_script_load_issue",details:{hostCompositionId:e.authoredCompositionId,runtimeCompositionId:e.runtimeCompositionId,hostCompositionSrc:e.hostCompositionSrc,resolvedScriptSrc:b.src,loadStatus:v.status,elapsedMs:v.elapsedMs}})}}}}}}async function bN(e,t){let n=Vf();if(xy(),n.length===0)return[];let r=vN(n,t),o=n.filter(s=>{if(t.has(s)||s.hasAttribute("data-composition-src")||s.children.length>0)return!1;let a=r.get(s)?.authoredCompositionId;return a?!!Wf(document,a):!1}),i=[];for(let s of o){let a=r.get(s),l=a?.authoredCompositionId;if(!l)continue;let c=Wf(document,l);Sy(s);let d=await wN({host:s,authoredCompositionId:l,runtimeCompositionId:a?.runtimeCompositionId||l,hostCompositionSrc:`template#${l}-template`,sourceNode:c,hasTemplate:!0,fallbackBodyInnerHtml:"",compositionUrl:null,injectedStyles:e.injectedStyles,injectedScripts:e.injectedScripts,injectedLinks:e.injectedLinks,parseDimensionPx:e.parseDimensionPx,onDiagnostic:e.onDiagnostic});i.push(d)}return i}async function L9(e){let t=Vf();if(xy(),t.length===0)return[];let n=vN(t,new Set),r=t.filter(i=>i.hasAttribute(Rc));return(await Promise.all(r.map(async i=>{let s=i.getAttribute(Rc);if(!s)return null;let a=n.get(i),l=a?.authoredCompositionId||null,c=a?.runtimeCompositionId||l||null,d=null;try{d=new URL(s,document.baseURI)}catch{d=null}Sy(i);let f=g=>{e.onDiagnostic?.({code:"external_composition_load_failed",details:{hostCompositionId:l,runtimeCompositionId:c,hostCompositionSrc:s,errorMessage:g instanceof Error?g.message:"unknown_error"}}),Sy(i)},m=async g=>{let E=await wN(g),b=E.runScripts;return E.runScripts=async()=>{try{await b()}catch(S){f(S)}},E};try{if(!d||!T9(d))throw new Error("data-composition-src must name a file inside the project");let g=l!=null?Wf(document,l):null;if(g)return await m({host:i,authoredCompositionId:l,runtimeCompositionId:c,hostCompositionSrc:s,sourceNode:g,hasTemplate:!0,fallbackBodyInnerHtml:"",compositionUrl:d,injectedStyles:e.injectedStyles,injectedScripts:e.injectedScripts,injectedLinks:e.injectedLinks,parseDimensionPx:e.parseDimensionPx,onDiagnostic:e.onDiagnostic});if(!/\\.html?$/i.test(d.pathname))throw new Error("data-composition-src must name an .html file");let E=await fetch(s);if(!E.ok)throw new Error(`HTTP ${E.status}`);let b=await E.text(),v=new DOMParser().parseFromString(b,"text/html");mv(v),SN(v,d);let A=(l?Wf(v,l):null)??_9(v),x=A??v.body;return await m({host:i,authoredCompositionId:l,runtimeCompositionId:c,hostCompositionSrc:s,sourceNode:x,hasTemplate:!!A,fallbackBodyInnerHtml:v.body.innerHTML,compositionUrl:d,injectedStyles:e.injectedStyles,injectedScripts:e.injectedScripts,injectedLinks:e.injectedLinks,parseDimensionPx:e.parseDimensionPx,head:v.head,declaredVariableDefaults:nl(v.documentElement),variableDeclarer:v.documentElement,onDiagnostic:e.onDiagnostic})}catch(g){return f(g),null}}))).filter(i=>i!==null)}async function AN(e){let t=new Set,n={host:document.documentElement,namespace:"",referenceTarget:"document",styles:[...document.querySelectorAll("style")].map(f=>({element:f,authored:f.textContent??"",applied:f.textContent??""}))},r=await L9(e),o=await bN(e,new Set(r.map(({host:f})=>f))),i=[...r,...o];Ey([...i,n],t),await Promise.all(r.map(f=>f.runScripts()));let s=o.filter(f=>{if(f.isCurrent())return!0;for(let m of f.styles)m.element.remove();return window.__hfVariablesByComp&&delete window.__hfVariablesByComp[f.namespace],!1}),a=[...r.filter(f=>f.host.isConnected),...s],l=await bN(e,new Set(a.map(({host:f})=>f)));l.length&&Ey([...a,...l,n],t);let c=new Map([...s,...l].map(f=>[f.host,f]));for(let f of Vf()){let m=c.get(f);m&&await m.runScripts()}let d=[...a,...l].filter(f=>f.host.isConnected);Ey([...d,n],t)}function Ey(e,t){let n=e.filter(i=>i.referenceTarget!=="document").map(({host:i})=>i),r=[...e,...rN(document,n).map((i,s)=>({host:i,namespace:`clip-${s}`,styles:[]}))];for(let{styles:i}of r)for(let s of i){let a=s.element.textContent??"";a!==s.applied&&(s.authored=a,s.applied=a)}oN(document,r.map(({host:i,namespace:s,styles:a,referenceTarget:l})=>({root:i,namespace:s,referenceTarget:l,exclude:r.filter(c=>c.host!==i&&i.contains(c.host)).map(c=>c.host),cssTexts:a.map(c=>c.authored)})),t).forEach((i,s)=>{let a=Lo(r[s].host,Kt);if(!(i.size===0&&a.length===0))for(let l of r[s].styles){let c=iN(l.authored,i,a);c!==l.applied&&(l.element.textContent=c),l.applied=c}}),Po()}function P9(e,t,n){let o={...e.declaredVariableDefaults??(Ce(t)?nl(t):{}),...Yk(e.host)};w0(e.variableDeclarer??(Ce(t)?t:null),o,n),Kk(e.host),Object.keys(o).length>0?(window.__hfVariablesByComp||(window.__hfVariablesByComp={}),window.__hfVariablesByComp[n]=o,A0(e.host,{...zk(e.host,o,window),...tf()})):window.__hfVariablesByComp&&delete window.__hfVariablesByComp[n]}function N9(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function F9(e){if(!Array.isArray(e))throw new Error("expected a JSON array");if(!e.every(N9))throw new Error("every array entry must be an object");return e}function I9(e){let n=e.vars.data?.captionState;return n==="dim"||n==="active"?n:void 0}function D9(e){return Te(e)?e.dataset.captionWrapper!=="true"?e:e.querySelector(":scope > span")??null:null}function O9(){let e=[],t=document.querySelectorAll(".caption-group");for(let n of t)for(let r of n.children){if(!Te(r))continue;let o=r.dataset.captionWrapper==="true"?r.querySelector(":scope > span"):r.tagName==="SPAN"?r:null;o&&e.push(o)}return e}function H9(e){let t=e.parentElement;if(t?.dataset.captionWrapper==="true")return t;let n=document.createElement("span");return n.style.display="inline-block",n.dataset.captionWrapper="true",e.parentNode?.insertBefore(n,e),n.appendChild(e),n}var wy=()=>window.gsap,_N=()=>fetch("caption-overrides.json").then(e=>e.ok?e.json():null),RN=e=>e===null?[]:F9(e);function MN(e){let t=e instanceof Error?e.message:String(e);globalThis.console.error(`[HyperFrames] Invalid caption-overrides.json: ${t}`)}function Ay(){return wy()?_N().then(RN).catch(e=>(MN(e),[])):Promise.resolve([])}function Ty(e,t){return!wy()||document.querySelectorAll(".caption-group").length===0?Promise.resolve():_N().then(n=>_y(RN(n),e,t)).catch(MN)}function G9(e,t){return(e.wordId?D9(document.getElementById(e.wordId)):null)??(e.wordIndex!==void 0?t[e.wordIndex]??null:null)}function TN(e,t){return Object.fromEntries(t.filter(n=>e[n]!==void 0).map(n=>[n,e[n]]))}function vy(e,t){let n=e.style.color;e.style.color=t;let r=getComputedStyle(e).color;return e.style.color=n,r}function B9(e,t){let n=t[0]?.vars.startAt;return vy(e,n?.color===void 0?"":String(n.color))}function W9(e,t,n,r){let o=I9(e);if(o)return o;let i=String(e.vars.color);return/var\\(|currentcolor/i.test(i)?vy(t,i)===n?"dim":"active":(r.has(i)||r.set(i,vy(t,i)),r.get(i)===n?"dim":"active")}function U9(e,t,n){if(e.dimColor)return e.dimColor;if(!(t.length===0||t.some(r=>r.vars.runBackwards)))return n}function V9(e,t,n,r){let o=e.getTweensOf(t).filter(a=>a.vars.color!==void 0).sort((a,l)=>a.startTime()-l.startTime()),i=B9(t,o);for(let a of o){let c=W9(a,t,i,r)==="dim"?n.dimColor:n.activeColor;c&&(a.vars.color=c),a.vars.runBackwards||a.invalidate?.()}let s=U9(n,o,i);s&&e.set(t,{color:s})}function $9(e,t,n,r){let o=TN(n,["x","y","scale","rotation"]),i=TN(n,["opacity","fontWeight","fontFamily"]);if(n.fontSize!==void 0&&(i.fontSize=`${n.fontSize}px`),(n.activeColor||n.dimColor)&&V9(e,t,n,r),Object.keys(i).length>0&&e.set(t,i),Object.keys(o).length>0){let s=H9(t);e.set(s,o)}}function _y(e,t,n=()=>{}){let r=wy();if(!r||e.length===0)return;n();let o=O9(),i=new Map;for(let s of e){let a=G9(s,o);!a||t&&!t.some(l=>l.contains(a))||$9(r,a,s,i)}}var Il=ST,$f=xT;function j9(e){return typeof e.tagName!="string"||typeof e.getAttribute!="function"||!Fa.includes(e.tagName.toLowerCase())?null:e.getAttribute($f)||null}function q9(e,t,n){let r=typeof n?.closest=="function"?n.closest("[data-composition-id]"):null,o=r?Array.from(r.getElementsByTagName(Il)).find(s=>s.id===t):void 0;if(o)return o;let i=e?.getElementById(t)??null;return i?.tagName.toLowerCase()===Il?i:null}function CN(e,t){let n=e.getAttribute(dr);if(n!==null)return n;let r=j9(e);return r?q9(t,r,e)?.getAttribute(dr)??null:null}function kN(e){let t="__hf-color-group-inert";if(!e?.head||e.getElementById(t))return;let n=e.createElement("style");n.id=t,n.textContent=`${Il}{display:contents!important}`,e.head.appendChild(n)}var z9=["video","audio","source","script",Jt];function Dl(e,t=()=>!1){let n=r=>r.nodeType===Node.ELEMENT_NODE&&(r.matches(e)||r.querySelector(e)!==null||t(r));return r=>r.some(o=>o.type==="attributes"||Array.from(o.addedNodes).some(n)||Array.from(o.removedNodes).some(n))}var LN=e=>Dl([...z9,...e.map(t=>`[${t}]`)].join(","));var K9=3e3,Er=new Map,X9="data-hf-color-grading-canvas",Y9="__hf_color_grading_canvas__",J9=1<<24,Q9=8192;function $N(){if(typeof MutationObserver>"u"||typeof document>"u")return;let e=document.documentElement;if(!e)return;let t=r=>{Te(r)&&(r.hasAttribute(jo)||r.setAttribute(jo,r.style.opacity))},n=r=>{if(Ce(r)){r.matches("video, img")&&t(r);for(let o of r.querySelectorAll("video, img"))t(o)}};n(e),new MutationObserver(r=>{for(let o of r)for(let i of o.addedNodes)n(i)}).observe(e,{childList:!0,subtree:!0})}var Z9=16,e7=4,ai={enabled:!1,position:.5,softness:0,lineWidth:2},Ry=["#000000","#ffffff"],t7=["#1a1a1a","#f5f5dc"],Ul=3,n7=Ul-1,r7=5,oi=`${Un}.0`,PN=`${Un-1}.0`,NN=`${Ul}.0`,o7=`${(n7+.5)/Ul}`;function Ol(e){let t=CN(e,e.ownerDocument);return t==null?null:UT(t,Zd(e))}var i7=["attribute vec2 a_pos;","varying vec2 v_uv;","void main(){","  v_uv = a_pos * 0.5 + 0.5;","  gl_Position = vec4(a_pos, 0.0, 1.0);","}"].join(`\n`),jN=["#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif","varying vec2 v_uv;","uniform sampler2D u_source;","uniform sampler2D u_blurSource;","uniform sampler2D u_bloomSource;","uniform sampler2D u_kuwaharaSource;","uniform sampler2D u_lut;","uniform sampler2D u_advanced;","uniform vec2 u_resolution;","uniform vec2 u_uvScale;","uniform vec2 u_uvOffset;","uniform float u_blurReady;","uniform float u_bloomReady;","uniform float u_kuwaharaReady;","uniform float u_lutEnabled;","uniform float u_lutSize;","uniform vec2 u_lutTextureSize;","uniform vec3 u_lutDomainMin;","uniform vec3 u_lutDomainMax;","uniform float u_lutIntensity;","uniform vec3 u_shadowWheel;","uniform vec3 u_midtoneWheel;","uniform vec3 u_highlightWheel;","uniform float u_rgbCurvesEnabled;","uniform float u_hueCurvesEnabled;","uniform float u_secondaryCount;","uniform float u_exposure;","uniform float u_contrast;","uniform float u_highlights;","uniform float u_shadows;","uniform float u_whites;","uniform float u_blacks;","uniform float u_temperature;","uniform float u_tint;","uniform float u_vibrance;","uniform float u_saturation;","uniform float u_vignette;","uniform float u_vignetteMidpoint;","uniform float u_vignetteRoundness;","uniform float u_vignetteFeather;","uniform float u_grain;","uniform float u_grainSize;","uniform float u_grainRoughness;","uniform float u_grainSeed;","uniform float u_effectTime;","uniform float u_blur;","uniform float u_bloom;","uniform float u_kuwahara;","uniform float u_pixelate;","uniform float u_chromaBleed;","uniform float u_tapeDamage;","uniform float u_tapeTracking;","uniform float u_tapeNoise;","uniform float u_tapeSpeed;","uniform float u_filmArtifacts;","uniform float u_halftone;","uniform float u_halftoneSize;","uniform float u_twoInkPrint;","uniform float u_twoInkPrintSize;","uniform float u_ascii;","uniform float u_asciiSize;","uniform float u_asciiInvert;","uniform float u_asciiStyle;","uniform float u_asciiColor;","uniform float u_asciiRotation;","uniform float u_dither;","uniform float u_ditherSize;","uniform float u_monoScreen;","uniform float u_monoScreenSize;","uniform float u_monoScreenAngle;","uniform float u_monoScreenSpread;","uniform float u_monoScreenShape;","uniform float u_monoScreenInvert;","uniform float u_scanlines;","uniform float u_scanlineCount;","uniform float u_scanlineSoftness;","uniform float u_chromaticAberration;","uniform float u_chromaticAngle;","uniform float u_crtCurvature;","uniform float u_digitalGlitch;","uniform float u_digitalGlitchColorSplit;","uniform float u_digitalGlitchLineTear;","uniform float u_digitalGlitchPixelate;","uniform float u_digitalGlitchBlockAmount;","uniform float u_digitalGlitchBlockDisplacement;","uniform float u_digitalGlitchBlockOpacity;","uniform float u_digitalGlitchSpeed;","uniform float u_engraving;","uniform float u_engravingSpacing;","uniform float u_engravingMinThickness;","uniform float u_engravingMaxThickness;","uniform float u_engravingAngle;","uniform float u_engravingContrast;","uniform float u_engravingSharpness;","uniform float u_engravingWave;","uniform float u_engravingWaveFrequency;","uniform float u_crosshatch;","uniform float u_crosshatchSpacing;","uniform float u_crosshatchThickness;","uniform float u_crosshatchAngle;","uniform float u_crosshatchContrast;","uniform float u_crosshatchEdges;","uniform float u_crosshatchLineWeight;","uniform float u_crosshatchWave;","uniform float u_crosshatchWaveFrequency;","uniform float u_paletteSize;","uniform vec3 u_palette0;","uniform vec3 u_palette1;","uniform vec3 u_palette2;","uniform vec3 u_palette3;","uniform vec3 u_palette4;","uniform vec3 u_palette5;","uniform float u_intensity;","uniform float u_compareEnabled;","uniform float u_comparePosition;","uniform float u_compareSoftness;","uniform float u_compareLineWidth;","const float PI = 3.14159265359;","float lumaOf(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }","float bt601Luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }","float grainHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }","float digitalHash(vec2 p){","  vec2 q = mod(floor(p), 251.0);","  float x = mod(q.x * q.x * 157.0 + q.x * 89.0, 251.0);","  float y = mod(q.y * q.y * 113.0 + q.y * 47.0, 251.0);","  float xy = mod(q.x * q.y * 71.0, 251.0);","  return mod(x + y + xy + 19.0, 251.0) / 251.0;","}","float colorSaturation(vec3 c){ return max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b); }","vec2 clampUv(vec2 uv){ return clamp(uv, vec2(0.0), vec2(1.0)); }","vec2 applyCrtWarp(vec2 uv){","  vec2 centered = uv * 2.0 - 1.0;","  float curvature = clamp(u_crtCurvature, 0.0, 1.0) * 0.5;","  float dist = dot(centered, centered);","  centered *= 1.0 + curvature * dist;","  return centered * 0.5 + 0.5;","}","vec4 sampleSource(vec2 uv){ return texture2D(u_source, clampUv(uv)); }","vec4 sampleBlur(vec2 uv){ return texture2D(u_blurSource, clampUv(uv)); }","vec3 sampleBloom(vec2 uv){ return texture2D(u_bloomSource, clampUv(uv)).rgb; }","vec3 sampleKuwahara(vec2 uv){","  vec2 displayUv = uv * u_uvScale + u_uvOffset;","  return texture2D(u_kuwaharaSource, clampUv(displayUv)).rgb;","}","vec4 samplePrepared(vec2 uv){","  vec4 base = sampleSource(uv);","#ifdef HF_STAGE_BLUR","  float blur = clamp(u_blur, 0.0, 1.0);","  if (blur > 0.0 && u_blurReady > 0.5) base = mix(base, sampleBlur(uv), blur);","#endif","#ifdef HF_STAGE_KUWAHARA","  float kuwahara = clamp(u_kuwahara, 0.0, 1.0);","  if (kuwahara > 0.0 && u_kuwaharaReady > 0.5) {","    base.rgb = mix(base.rgb, sampleKuwahara(uv), kuwahara);","  }","#endif","  return base;","}","float tapeTrackingBand(float y, float center, float width){","  float offset = fract(y - center + 0.5) - 0.5;","  float triangle = max(0.0, 1.0 - abs(offset) / max(width, 0.0001));","  return triangle * triangle * (3.0 - 2.0 * triangle);","}","vec4 sampleMedia(vec2 uv){","  float pixel = clamp(u_pixelate, 0.0, 1.0);","  vec2 sampleUv = uv;","#ifdef HF_STAGE_PIXELATE","  if (pixel > 0.0) {","    float blockSize = mix(1.0, 48.0, pixel);","    vec2 cells = max(u_resolution / blockSize, vec2(1.0));","    sampleUv = (floor(clamp(uv, vec2(0.0), vec2(0.999999)) * cells) + 0.5) / cells;","  }","#endif","#ifdef HF_STAGE_TAPE","  float tapeDamage = clamp(u_tapeDamage, 0.0, 1.0);","  float tapeTracking = clamp(u_tapeTracking, 0.0, 1.0);","  float tapeNoise = clamp(u_tapeNoise, 0.0, 1.0);","  float tapeTime = u_effectTime * mix(0.0, 2.0, clamp(u_tapeSpeed, 0.0, 1.0));","  float tapeFrame = floor(tapeTime * 60.0);","  float tapeLine = floor(sampleUv.y * u_resolution.y * 0.5);","  float lineJitter = (digitalHash(vec2(tapeLine, floor(tapeFrame * 0.5))) - 0.5) * 1.8 * tapeNoise;","  float slowWobble = sin(sampleUv.y * 32.0 + tapeTime * 2.6) * 0.55;","  float headSwitch = smoothstep(0.88, 1.0, sampleUv.y) * sin(sampleUv.y * 240.0 + tapeTime * 8.0) * 4.0;","  float trackingShift = tapeTrackingBand(sampleUv.y, fract(0.08 + tapeTime * 0.083), 0.035);","  trackingShift -= tapeTrackingBand(sampleUv.y, fract(0.28 + tapeTime * 0.061), 0.03) * 0.8;","  trackingShift += tapeTrackingBand(sampleUv.y, fract(0.5 + tapeTime * 0.047), 0.04) * 0.75;","  trackingShift -= tapeTrackingBand(sampleUv.y, fract(0.72 + tapeTime * 0.037), 0.028) * 0.65;","  trackingShift += tapeTrackingBand(sampleUv.y, fract(0.89 + tapeTime * 0.029), 0.032) * 0.55;","  trackingShift *= tapeTracking * 48.0;","  float tapeShift = (lineJitter + slowWobble + headSwitch + trackingShift) * tapeDamage;","#endif","  float texelX = 1.0 / max(u_resolution.x * max(u_uvScale.x, 0.00001), 1.0);","#ifdef HF_STAGE_TAPE","  vec2 tapeUv = sampleUv + vec2(tapeShift * texelX, 0.0);","#else","  vec2 tapeUv = sampleUv;","#endif","  vec4 base = samplePrepared(tapeUv);","#ifdef HF_STAGE_TAPE","  if (tapeDamage > 0.0) {","    vec2 lumaStep = vec2(texelX * mix(1.0, 3.5, tapeDamage), 0.0);","    vec3 leftTape = samplePrepared(tapeUv - lumaStep).rgb;","    vec3 rightTape = samplePrepared(tapeUv + lumaStep).rgb;","    float tapeLuma = (bt601Luma(leftTape) + bt601Luma(base.rgb) * 2.0 + bt601Luma(rightTape)) * 0.25;","    vec3 centerChroma = base.rgb - vec3(bt601Luma(base.rgb));","    vec3 tapeColor = vec3(tapeLuma) + centerChroma;","    vec3 ghost = samplePrepared(tapeUv - vec2(texelX * 12.0, 0.0)).rgb;","    tapeColor = mix(tapeColor, ghost, 0.045 * tapeDamage);","    float fineNoise = digitalHash(floor(gl_FragCoord.xy) + vec2(tapeFrame * 17.0, tapeFrame * 3.0)) - 0.5;","    float band = digitalHash(vec2(floor(sampleUv.y * 92.0), floor(tapeFrame / 3.0)));","    float dropout = smoothstep(0.985, 1.0, band) * (digitalHash(vec2(floor(sampleUv.x * 18.0), tapeLine)) - 0.5);","    tapeColor += (fineNoise * 0.035 + dropout * 0.12) * tapeDamage * tapeNoise;","    base.rgb = mix(base.rgb, clamp(tapeColor, 0.0, 1.0), tapeDamage);","  }","#endif","#ifdef HF_STAGE_CHROMA_BLEED","  float chromaBleed = clamp(u_chromaBleed, 0.0, 1.0);","  if (chromaBleed > 0.0) {","    float radius = mix(1.0, 4.0, chromaBleed);","    vec2 stepUv = vec2(texelX * radius, 0.0);","    vec3 c0 = base.rgb;","    vec3 c1 = samplePrepared(tapeUv - stepUv).rgb;","    vec3 c2 = samplePrepared(tapeUv + stepUv).rgb;","    vec3 c3 = samplePrepared(tapeUv - stepUv * 2.0).rgb;","    vec3 c4 = samplePrepared(tapeUv + stepUv * 2.0).rgb;","    float centerLuma = lumaOf(base.rgb);","    vec3 blurredChroma = ((c0 - vec3(lumaOf(c0))) * 6.0 + (c1 - vec3(lumaOf(c1))) * 4.0 + (c2 - vec3(lumaOf(c2))) * 4.0 + (c3 - vec3(lumaOf(c3))) + (c4 - vec3(lumaOf(c4)))) / 16.0;","    base.rgb = mix(base.rgb, clamp(vec3(centerLuma) + blurredChroma, 0.0, 1.0), chromaBleed);","  }","#endif","  return base;","}","#ifdef HF_STAGE_CHROMATIC","vec4 sampleChromaticMedia(vec2 uv, vec4 center){","  float amount = clamp(u_chromaticAberration, 0.0, 1.0);","  if (amount <= 0.0) return center;","  float angle = clamp(u_chromaticAngle, 0.0, 1.0) * PI * 2.0;","  vec2 offset = vec2(cos(angle), sin(angle)) * amount * 0.02;","  vec4 positive = sampleMedia(uv + offset);","  vec4 negative = sampleMedia(uv - offset);","  vec3 split = vec3(positive.r, center.g, negative.b);","  return vec4(split, center.a);","}","#else","vec4 sampleChromaticMedia(vec2 uv, vec4 center){ return center; }","#endif","vec3 sampleDigitalSplit(vec2 uv, vec2 block, float time, float amount){","  float split = amount * 0.06;","  float direction = digitalHash(block * 0.4 + vec2(floor(time * 3.7), floor(time * 5.3)));","  vec2 axis = direction > 0.66 ? vec2(1.0, 0.0) : direction > 0.33 ? vec2(0.0, 1.0) : vec2(0.7071);","  vec4 center = sampleMedia(uv);","  return vec3(sampleMedia(uv + axis * split).r, center.g, sampleMedia(uv - axis * split).b);","}","#ifdef HF_STAGE_GLITCH","vec3 applyDigitalGlitch(vec2 uv, vec3 source){","  float amount = clamp(u_digitalGlitch, 0.0, 1.0);","  if (amount <= 0.0) return source;","  float colorSplit = clamp(u_digitalGlitchColorSplit, 0.0, 1.0) * 2.0;","  float lineTear = clamp(u_digitalGlitchLineTear, 0.0, 1.0) * 2.0;","  float pixelate = clamp(u_digitalGlitchPixelate, 0.0, 1.0) * 2.0;","  float blockAmount = clamp(u_digitalGlitchBlockAmount, 0.0, 1.0);","  float blockDisplacement = clamp(u_digitalGlitchBlockDisplacement, 0.0, 1.0) * 2.0;","  float blockOpacity = clamp(u_digitalGlitchBlockOpacity, 0.0, 1.0);","  float speed = clamp(u_digitalGlitchSpeed, 0.0, 1.0) * 2.0;","  float time = u_effectTime * speed;","  float blockCount = 8.0 + blockAmount * 60.0;","  vec2 block = floor(uv * blockCount);","  float randomA = digitalHash(block + vec2(floor(time * 7.3), floor(time * 11.1)));","  float randomB = digitalHash(block * 0.7 + vec2(17.3 + floor(time * 6.6), 29.1));","  float randomC = digitalHash(block + vec2(floor(time * 5.7) * 13.0, 41.0));","  float randomD = digitalHash(block * 1.3 + vec2(7.0, floor(time * 3.2) * 7.0));","  vec2 displaced = uv;","  if (blockDisplacement > 0.0 && blockOpacity > 0.0) {","    float threshold = 1.0 - blockDisplacement * 0.4;","    if (randomA > threshold) {","      displaced += vec2((randomB - 0.5) * blockDisplacement * 0.5, (randomC - 0.5) * blockDisplacement * 0.3);","    }","    if (randomD > 0.92 && blockDisplacement > 0.5) {","      displaced.x += (digitalHash(vec2(block.y, floor(time * 8.0))) - 0.5) * blockDisplacement;","    }","    displaced = mix(uv, displaced, blockOpacity);","  }","  if (lineTear > 0.0) {","    float row = floor(uv.y * (50.0 + lineTear * 150.0));","    float tearA = digitalHash(vec2(row * 7.3 + floor(time * 12.0 + row * 0.1) * 3.7, 13.0));","    float tearB = digitalHash(vec2(row * 13.7 + floor(time * 8.3) * 5.1, 31.0));","    if (tearA > 1.0 - lineTear * 0.5) displaced.x += (tearB - 0.5) * lineTear * 0.4;","    if (tearB > 0.95 && lineTear > 0.3) displaced.x += (tearA - 0.5) * lineTear * 0.8;","  }","  if (pixelate > 0.0) {","    float pixelRandom = digitalHash(block * 0.5 + vec2(floor(time * 4.9), 53.0));","    if (pixelRandom > 1.0 - pixelate * 0.35) {","      float cells = 4.0 + (1.0 - pixelRandom) * pixelate * 40.0;","      displaced = (floor(clampUv(displaced) * cells) + 0.5) / cells;","    }","  }","  displaced = clampUv(displaced);","  vec3 glitch = sampleDigitalSplit(displaced, block, time, colorSplit);","  if (blockDisplacement > 0.2 && blockOpacity > 0.0) {","    float corruption = digitalHash(block * 1.1 + vec2(floor(time * 11.9), 67.0));","    vec3 changed = glitch;","    if (corruption > 0.9) changed = 1.0 - glitch;","    else if (corruption > 0.85) changed = corruption > 0.875 ? glitch.gbr : glitch.brg;","    else if (corruption > 0.8) {","      float channel = digitalHash(block + vec2(73.0));","      if (channel > 0.66) changed.r = min(changed.r * 2.0, 1.0);","      else if (channel > 0.33) changed.g = min(changed.g * 2.0, 1.0);","      else changed.b = min(changed.b * 2.0, 1.0);","    }","    glitch = mix(glitch, changed, blockOpacity);","  }","  if (blockOpacity > 0.0) {","    float flash = digitalHash(block * 0.8 + vec2(floor(time * 14.7), 83.0));","    vec3 flashed = flash > 0.97 ? min(glitch * 1.8, vec3(1.0)) : flash > 0.94 ? glitch * 0.3 : glitch;","    glitch = mix(glitch, flashed, blockOpacity * 0.6);","  }","  if (lineTear > 0.1) {","    float interference = pow(sin(uv.y * (300.0 + randomA * 200.0) + time * 30.0) * 0.5 + 0.5, 6.0);","    glitch -= interference * 0.08 * lineTear;","  }","  return mix(source, clamp(glitch, 0.0, 1.0), amount);","}","#else","vec3 applyDigitalGlitch(vec2 uv, vec3 source){ return source; }","#endif","float dustMask(vec2 uv, float frameBucket){","  vec2 grid = vec2(128.0, 72.0);","  vec2 cell = floor(uv * grid);","  vec2 local = fract(uv * grid) - 0.5;","  float chance = grainHash(cell + frameBucket * 19.13);","  float radius = mix(0.05, 0.34, grainHash(cell + 7.1));","  return step(0.9975, chance) * (1.0 - smoothstep(radius, radius + 0.08, length(local)));","}","float screenDot(vec2 p, float ink, float angle, float sharpness){","  float c = cos(angle);","  float s = sin(angle);","  vec2 q = mat2(c, -s, s, c) * p;","  vec2 d = fract(q) - 0.5;","  float radius = sqrt(clamp(ink, 0.0, 1.0)) * 0.68;","  float edge = mix(0.16, 0.025, sharpness);","  return 1.0 - smoothstep(radius - edge, radius + edge, length(d));","}","vec3 paletteColor(float index);","float monoScreenMask(vec2 local, float radius, float shape, float softness){","  vec2 centered = local - 0.5;","  float distanceToInk = length(centered);","  if (shape > 0.5 && shape < 1.5) distanceToInk = max(abs(centered.x), abs(centered.y));","  if (shape > 1.5 && shape < 2.5) distanceToInk = abs(centered.x) + abs(centered.y);","  if (shape > 2.5 && shape < 3.5) distanceToInk = max(abs(centered.x) * 0.86 + centered.y * 0.5, -centered.y);","  if (shape > 3.5) distanceToInk = abs(centered.y);","  float shapeRadius = shape > 3.5 ? radius * 0.45 : radius;","  return 1.0 - smoothstep(shapeRadius, shapeRadius + softness, distanceToInk);","}","#ifdef HF_STAGE_MONO_SCREEN","vec3 applyMonoScreen(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float invert = step(0.5, u_monoScreenInvert);","  float coverage = mix(1.0 - lumaOf(source), lumaOf(source), invert);","  coverage = pow(clamp(coverage, 0.0, 1.0), mix(1.7, 0.58, clamp(u_monoScreenSpread, 0.0, 1.0)));","  float scale = max(min(u_resolution.x, u_resolution.y) / 540.0, 0.25);","  float cellPx = mix(4.0, 18.0, clamp(u_monoScreenSize, 0.0, 1.0)) * scale;","  float angle = clamp(u_monoScreenAngle, 0.0, 1.0) * PI * 0.5;","  float cosine = cos(angle);","  float sine = sin(angle);","  vec2 point = mat2(cosine, -sine, sine, cosine) * gl_FragCoord.xy / max(cellPx, 1.0);","  float radius = sqrt(coverage) * 0.68;","  float inkMask = monoScreenMask(fract(point), radius, floor(u_monoScreenShape + 0.5), 0.035);","  vec3 ink = paletteColor(0.0);","  vec3 paper = paletteColor(max(u_paletteSize - 1.0, 1.0));","  return mix(source, mix(paper, ink, inkMask), amount);","}","#else","vec3 applyMonoScreen(vec3 source, float amount){ return source; }","#endif","#ifdef HF_STAGE_ENGRAVING","vec3 applyEngraving(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float spacing = mix(3.0, 20.0, clamp(u_engravingSpacing, 0.0, 1.0));","  float minThickness = mix(0.0, 2.0, clamp(u_engravingMinThickness, 0.0, 1.0));","  float maxThickness = mix(1.0, 8.0, clamp(u_engravingMaxThickness, 0.0, 1.0));","  float angle = clamp(u_engravingAngle, 0.0, 1.0) * PI;","  vec2 alongAxis = vec2(cos(angle), sin(angle));","  vec2 acrossAxis = vec2(-alongAxis.y, alongAxis.x);","  float along = dot(gl_FragCoord.xy, alongAxis);","  float across = dot(gl_FragCoord.xy, acrossAxis);","  float frequency = mix(1.0, 10.0, clamp(u_engravingWaveFrequency, 0.0, 1.0));","  float wave = sin(along * frequency * 0.01);","  across += wave * clamp(u_engravingWave, 0.0, 1.0) * 3.0;","  float lineIndex = floor(across / max(spacing, 1.0));","  float lineDistance = abs(fract(across / max(spacing, 1.0)) - 0.5) * spacing;","  float contrast = mix(0.5, 2.0, clamp(u_engravingContrast, 0.0, 1.0));","  float darkness = 1.0 - pow(clamp(lumaOf(source), 0.0, 1.0), contrast);","  float variation = mix(0.88, 1.12, digitalHash(vec2(lineIndex, 73.0)));","  float thickness = mix(minThickness, maxThickness, darkness) * variation;","  float edge = mix(1.0, 0.3, clamp(u_engravingSharpness, 0.0, 1.0));","  float inkMask = 1.0 - smoothstep(max(thickness * 0.5 - edge, 0.0), thickness * 0.5 + edge, lineDistance);","  inkMask *= smoothstep(0.015, 0.12, darkness);","  vec3 ink = paletteColor(0.0);","  vec3 paper = paletteColor(max(u_paletteSize - 1.0, 1.0));","  return mix(source, mix(paper, ink, inkMask), amount);","}","#else","vec3 applyEngraving(vec3 source, float amount){ return source; }","#endif","float crosshatchLine(vec2 pixel, float angle, float spacing, float thickness, float seed){","  vec2 alongAxis = vec2(cos(angle), sin(angle));","  vec2 acrossAxis = vec2(-alongAxis.y, alongAxis.x);","  float along = dot(pixel, alongAxis);","  float across = dot(pixel, acrossAxis);","  float frequency = mix(1.0, 10.0, clamp(u_crosshatchWaveFrequency, 0.0, 1.0));","  across += sin(along * frequency * 0.02 + u_effectTime + seed) * clamp(u_crosshatchWave, 0.0, 1.0) * 5.0;","  float lineIndex = floor(across / max(spacing, 1.0));","  float distanceToLine = abs(fract(across / max(spacing, 1.0)) - 0.5) * spacing;","  float variation = mix(1.0, 0.5 + digitalHash(vec2(lineIndex, seed)), clamp(u_crosshatchLineWeight, 0.0, 1.0));","  float halfWidth = thickness * variation * 0.5;","  return 1.0 - smoothstep(max(halfWidth - 0.5, 0.0), halfWidth + 0.5, distanceToLine);","}","float crosshatchEdge(vec2 uv){","  vec2 texel = 1.0 / max(u_resolution * u_uvScale, vec2(1.0));","  float tl = lumaOf(sampleMedia(uv + texel * vec2(-1.0, -1.0)).rgb);","  float tc = lumaOf(sampleMedia(uv + texel * vec2( 0.0, -1.0)).rgb);","  float tr = lumaOf(sampleMedia(uv + texel * vec2( 1.0, -1.0)).rgb);","  float ml = lumaOf(sampleMedia(uv + texel * vec2(-1.0,  0.0)).rgb);","  float mr = lumaOf(sampleMedia(uv + texel * vec2( 1.0,  0.0)).rgb);","  float bl = lumaOf(sampleMedia(uv + texel * vec2(-1.0,  1.0)).rgb);","  float bc = lumaOf(sampleMedia(uv + texel * vec2( 0.0,  1.0)).rgb);","  float br = lumaOf(sampleMedia(uv + texel * vec2( 1.0,  1.0)).rgb);","  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;","  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;","  return length(vec2(gx, gy));","}","#ifdef HF_STAGE_CROSSHATCH","vec3 applyCrosshatch(vec2 uv, vec3 source, float amount){","  if (amount <= 0.0) return source;","  float spacing = mix(5.0, 30.0, clamp(u_crosshatchSpacing, 0.0, 1.0));","  float thickness = mix(1.0, 5.0, clamp(u_crosshatchThickness, 0.0, 1.0));","  float baseAngle = -clamp(u_crosshatchAngle, 0.0, 1.0) * PI;","  float contrast = mix(0.5, 2.0, clamp(u_crosshatchContrast, 0.0, 1.0));","  float darkness = 1.0 - pow(clamp(lumaOf(source), 0.0, 1.0), contrast);","  vec3 ink = paletteColor(0.0);","  vec3 paper = paletteColor(max(u_paletteSize - 1.0, 1.0));","  vec3 result = paper;","  float layer = crosshatchLine(gl_FragCoord.xy, baseAngle, spacing, thickness, 1.0) * smoothstep(0.2, 0.4, darkness);","  result = mix(result, ink, layer);","  layer = crosshatchLine(gl_FragCoord.xy, baseAngle + PI * 0.5, spacing * 0.95, thickness * 0.9, 2.0) * smoothstep(0.4, 0.6, darkness);","  result = mix(result, ink, layer);","  layer = crosshatchLine(gl_FragCoord.xy, baseAngle + PI * 0.25, spacing * 0.9, thickness * 0.8, 3.0) * smoothstep(0.6, 0.8, darkness);","  result = mix(result, ink, layer);","  layer = crosshatchLine(gl_FragCoord.xy, baseAngle - PI * 0.25, spacing * 0.85, thickness * 0.7, 4.0) * smoothstep(0.75, 0.9, darkness);","  result = mix(result, ink, layer);","  result = mix(result, ink, smoothstep(0.9, 1.0, darkness) * 0.8);","  float edgeStrength = mix(0.0, 2.0, clamp(u_crosshatchEdges, 0.0, 1.0));","  float edge = smoothstep(0.1, 0.3, crosshatchEdge(uv)) * edgeStrength;","  result = mix(result, ink, clamp(edge, 0.0, 1.0));","  return mix(source, result, amount);","}","#else","vec3 applyCrosshatch(vec2 uv, vec3 source, float amount){ return source; }","#endif","#ifdef HF_STAGE_HALFTONE","vec3 applyHalftone(vec3 source, float amount){","  if (amount <= 0.0) return source;","  vec3 cmy = 1.0 - source;","  float k = min(cmy.r, min(cmy.g, cmy.b));","  vec3 inks = max(cmy - vec3(k * 0.72), 0.0);","  float scale = min(u_resolution.x, u_resolution.y) / 540.0;","  float cellPx = mix(5.0, 14.0, clamp(u_halftoneSize, 0.0, 1.0)) * max(scale, 0.25);","  vec2 p = gl_FragCoord.xy / max(cellPx, 1.0);","  float cyan = screenDot(p, inks.r, 0.261799, 0.78);","  float magenta = screenDot(p, inks.g, 1.308997, 0.78);","  float yellow = screenDot(p, inks.b, 0.0, 0.78);","  float blackInk = screenDot(p, k, 0.785398, 0.82);","  vec3 printColor = vec3(0.975, 0.962, 0.925);","  printColor *= mix(vec3(1.0), vec3(0.05, 0.79, 0.86), cyan);","  printColor *= mix(vec3(1.0), vec3(0.91, 0.08, 0.48), magenta);","  printColor *= mix(vec3(1.0), vec3(0.98, 0.83, 0.08), yellow);","  printColor *= mix(vec3(1.0), vec3(0.035), blackInk * 0.92);","  return mix(source, printColor, amount);","}","#else","vec3 applyHalftone(vec3 source, float amount){ return source; }","#endif","#ifdef HF_STAGE_TWO_INK_PRINT","vec3 applyTwoInkPrint(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float sourceLuma = lumaOf(source);","  float darkness = 1.0 - sourceLuma;","  float warmBias = clamp(source.r - (source.g + source.b) * 0.5, -0.35, 0.35);","  float coolBias = clamp((source.g + source.b) * 0.5 - source.r, -0.35, 0.35);","  float redTone = smoothstep(0.08, 0.72, darkness) * (1.0 - 0.68 * smoothstep(0.66, 1.0, darkness));","  float tealTone = smoothstep(0.30, 0.92, darkness);","  float redCoverage = clamp(redTone + warmBias * 1.35 - coolBias * 0.35, 0.0, 1.0);","  float tealCoverage = clamp(tealTone + coolBias * 1.1 - warmBias * 0.45, 0.0, 1.0);","  float scale = min(u_resolution.x, u_resolution.y) / 540.0;","  float cellPx = mix(4.5, 12.0, clamp(u_twoInkPrintSize, 0.0, 1.0)) * max(scale, 0.25);","  vec2 p = gl_FragCoord.xy / max(cellPx, 1.0);","  float redDot = screenDot(p, redCoverage, 0.261799, 0.84);","  float tealDot = screenDot(p + vec2(0.12, -0.08), tealCoverage, 1.308997, 0.84);","  float paperNoise = grainHash(floor(gl_FragCoord.xy * 0.5)) - 0.5;","  vec3 paper = vec3(0.955, 0.910, 0.795) + paperNoise * 0.018;","  vec3 vermilion = vec3(0.88, 0.13, 0.075);","  vec3 teal = vec3(0.035, 0.285, 0.355);","  vec3 overprint = vec3(0.045, 0.055, 0.052);","  vec3 printColor = paper * (1.0 - redDot) * (1.0 - tealDot);","  printColor += vermilion * redDot * (1.0 - tealDot);","  printColor += teal * (1.0 - redDot) * tealDot;","  printColor += overprint * redDot * tealDot;","  return mix(source, clamp(printColor, 0.0, 1.0), amount);","}","#else","vec3 applyTwoInkPrint(vec3 source, float amount){ return source; }","#endif","vec3 paletteColor(float index){","  if (index < 0.5) return u_palette0;","  if (index < 1.5) return u_palette1;","  if (index < 2.5) return u_palette2;","  if (index < 3.5) return u_palette3;","  if (index < 4.5) return u_palette4;","  return u_palette5;","}","float bayer4(vec2 point){","  vec2 cell = mod(floor(point), 4.0);","  if (cell.y < 0.5) {","    if (cell.x < 0.5) return 0.5 / 16.0;","    if (cell.x < 1.5) return 8.5 / 16.0;","    if (cell.x < 2.5) return 2.5 / 16.0;","    return 10.5 / 16.0;","  }","  if (cell.y < 1.5) {","    if (cell.x < 0.5) return 12.5 / 16.0;","    if (cell.x < 1.5) return 4.5 / 16.0;","    if (cell.x < 2.5) return 14.5 / 16.0;","    return 6.5 / 16.0;","  }","  if (cell.y < 2.5) {","    if (cell.x < 0.5) return 3.5 / 16.0;","    if (cell.x < 1.5) return 11.5 / 16.0;","    if (cell.x < 2.5) return 1.5 / 16.0;","    return 9.5 / 16.0;","  }","  if (cell.x < 0.5) return 15.5 / 16.0;","  if (cell.x < 1.5) return 7.5 / 16.0;","  if (cell.x < 2.5) return 13.5 / 16.0;","  return 5.5 / 16.0;","}","float standardAsciiSample(float brightness, vec2 grid){","  if (brightness < 0.1) return 0.0;","  if (brightness < 0.2) return grid.x == 2.0 && grid.y == 5.0 ? 1.0 : 0.0;","  if (brightness < 0.3) return grid.x == 2.0 && (grid.y == 2.0 || grid.y == 4.0) ? 1.0 : 0.0;","  if (brightness < 0.4) return (grid.y == 2.0 || grid.y == 4.0) && grid.x >= 1.0 && grid.x <= 3.0 ? 1.0 : 0.0;","  if (brightness < 0.5) {","    bool cross = (grid.x == 2.0 && grid.y >= 2.0 && grid.y <= 4.0) || (grid.y == 3.0 && grid.x >= 1.0 && grid.x <= 3.0);","    bool diagonals = (grid.x == 1.0 || grid.x == 3.0) && (grid.y == 2.0 || grid.y == 4.0);","    return cross || diagonals ? 1.0 : 0.0;","  }","  if (brightness < 0.6) {","    bool ring = ((grid.y == 2.0 || grid.y == 4.0) && grid.x >= 1.0 && grid.x <= 3.0) || ((grid.x == 1.0 || grid.x == 3.0) && grid.y == 3.0);","    return ring ? 1.0 : 0.0;","  }","  bool outline = ((grid.y == 1.0 || grid.y == 5.0) && grid.x >= 1.0 && grid.x <= 3.0) || ((grid.x == 0.0 || grid.x == 4.0) && grid.y >= 2.0 && grid.y <= 4.0) || ((grid.x == 1.0 || grid.x == 3.0) && grid.y >= 1.0 && grid.y <= 5.0);","  if (brightness < 0.7) return outline ? 1.0 : 0.0;","  if (brightness < 0.8) {","    bool slash = abs(grid.x - 2.0) == abs(grid.y - 3.0) && grid.x >= 1.0 && grid.x <= 3.0;","    return outline || slash ? 1.0 : 0.0;","  }","  if (brightness < 0.9) {","    bool loops = ((grid.y == 1.0 || grid.y == 3.0 || grid.y == 5.0) && grid.x >= 1.0 && grid.x <= 3.0) || ((grid.x == 1.0 || grid.x == 3.0) && (grid.y == 2.0 || grid.y == 4.0));","    return loops ? 1.0 : 0.0;","  }","  return 1.0;","}","float asciiStyleSample(float style, float brightness, vec2 uv){","  vec2 grid = floor(uv * vec2(5.0, 7.0));","  if (style < 0.5) return standardAsciiSample(brightness, grid);","  if (style < 1.5) {","    float checker = mod(grid.x + grid.y, 2.0);","    float ruled = mod(grid.x, 2.0) == 0.0 || mod(grid.y, 2.0) == 0.0 ? 1.0 : 0.0;","    if (brightness < 0.125) return 0.0;","    if (brightness < 0.25) return checker == 0.0 ? 0.5 : 0.0;","    if (brightness < 0.375) return ruled * 0.6;","    if (brightness < 0.5) return checker == 0.0 ? 1.0 : 0.0;","    if (brightness < 0.625) return ruled > 0.5 ? 1.0 : 0.3;","    if (brightness < 0.75) return checker == 0.0 ? 1.0 : 0.7;","    if (brightness < 0.875) return ruled > 0.5 ? 1.0 : 0.85;","    return 1.0;","  }","  if (style < 2.5) {","    if (brightness < 0.14) return 0.0;","    if (brightness < 0.28) return grid.x == 2.0 && grid.y == 1.0 ? 1.0 : 0.0;","    if (brightness < 0.42) return grid.x == 2.0 && grid.y == 5.0 ? 1.0 : 0.0;","    if (brightness < 0.56) return grid.y == 3.0 && grid.x >= 1.0 && grid.x <= 3.0 ? 1.0 : 0.0;","    if (brightness < 0.7) return (grid.x == 2.0 && grid.y >= 2.0 && grid.y <= 4.0) || (grid.y == 3.0 && grid.x >= 1.0 && grid.x <= 3.0) ? 1.0 : 0.0;","    if (brightness < 0.84) return abs(grid.x - 2.0) == abs(grid.y - 3.0) && grid.y >= 2.0 && grid.y <= 4.0 ? 1.0 : 0.0;","    return grid.x == 1.0 || grid.x == 3.0 || grid.y == 2.0 || grid.y == 4.0 ? 1.0 : 0.0;","  }","  if (style < 3.5) return grid.y >= 6.0 - brightness * 7.0 ? 1.0 : 0.0;","  if (style < 4.5) {","    vec2 dots = floor(uv * vec2(2.0, 4.0));","    if (brightness < 0.125) return 0.0;","    if (brightness < 0.25) return dots.y == 3.0 ? 1.0 : 0.0;","    if (brightness < 0.375) return dots.y >= 2.0 ? 1.0 : 0.0;","    if (brightness < 0.5) return dots.y >= 1.0 ? 1.0 : 0.0;","    if (brightness < 0.625) return dots.y >= 1.0 || dots.x == 1.0 ? 1.0 : 0.0;","    if (brightness < 0.75) return 1.0;","    if (brightness < 0.875) return mod(grid.x + grid.y, 2.0) < 1.5 ? 1.0 : 0.7;","    return 1.0;","  }","  if (style < 5.5) {","    if (brightness < 0.125) return 0.0;","    if (brightness < 0.25) return grid.x == 2.0 && grid.y == 3.0 ? 1.0 : 0.0;","    if (brightness < 0.375) return grid.y == 3.0 && grid.x >= 1.0 && grid.x <= 3.0 ? 1.0 : 0.0;","    if (brightness < 0.5) return grid.x + grid.y == 5.0 || grid.x + grid.y == 6.0 ? 1.0 : 0.0;","    if (brightness < 0.625) return grid.x == 2.0 ? 1.0 : 0.0;","    if (brightness < 0.75) return abs(grid.x - grid.y / 1.4) < 0.7 && grid.x >= 1.0 && grid.x <= 3.0 ? 1.0 : 0.0;","    if (brightness < 0.875) return grid.x == 2.0 || grid.y == 3.0 ? 1.0 : 0.0;","    return grid.x == 1.0 || grid.x == 3.0 || grid.y == 2.0 || grid.y == 4.0 ? 1.0 : 0.0;","  }","  if (style < 6.5) {","    bool top = grid.y == 0.0 && grid.x >= 1.0 && grid.x <= 3.0;","    bool topLeft = grid.x == 1.0 && grid.y <= 3.0;","    bool topRight = grid.x == 3.0 && grid.y <= 3.0;","    bool middle = grid.y == 3.0 && grid.x >= 1.0 && grid.x <= 3.0;","    bool bottomLeft = grid.x == 1.0 && grid.y >= 3.0;","    bool bottomRight = grid.x == 3.0 && grid.y >= 3.0;","    bool bottom = grid.y == 6.0 && grid.x >= 1.0 && grid.x <= 3.0;","    if (brightness < 0.1) return 0.0;","    if (brightness < 0.2) return topRight || bottomRight ? 1.0 : 0.0;","    if (brightness < 0.3) return top || topRight || middle || bottomLeft || bottom ? 1.0 : 0.0;","    if (brightness < 0.4) return top || topRight || middle || bottomRight || bottom ? 1.0 : 0.0;","    if (brightness < 0.5) return topLeft || middle || topRight || bottomRight ? 1.0 : 0.0;","    if (brightness < 0.6) return top || topLeft || middle || bottomRight || bottom ? 1.0 : 0.0;","    if (brightness < 0.7) return top || topLeft || middle || bottomLeft || bottomRight || bottom ? 1.0 : 0.0;","    if (brightness < 0.8) return top || topRight || bottomRight ? 1.0 : 0.0;","    if (brightness < 0.9) return top || topLeft || topRight || middle || bottomLeft || bottomRight || bottom ? 1.0 : 0.0;","    return top || topLeft || topRight || middle || bottomRight || bottom ? 1.0 : 0.0;","  }","  float slash = grid.x - grid.y;","  float backslash = grid.x + grid.y;","  if (brightness < 0.16) return 0.0;","  if (brightness < 0.33) return mod(slash, 3.0) < 0.5 ? 1.0 : 0.0;","  if (brightness < 0.5) return mod(slash, 2.0) < 0.5 ? 1.0 : 0.0;","  bool diagonalA = mod(slash, 2.0) < 0.5;","  bool diagonalB = mod(backslash, 2.0) < 0.5;","  if (brightness < 0.66) return diagonalA || diagonalB ? 1.0 : 0.0;","  if (brightness < 0.83) return mod(slash, 1.5) < 0.5 || mod(backslash, 1.5) < 0.5 ? 1.0 : 0.2;","  return mod(slash, 1.0) < 0.6 || mod(backslash, 1.0) < 0.6 ? 1.0 : 0.5;","}","vec3 rgbToHsv(vec3 color){","  float maximum = max(max(color.r, color.g), color.b);","  float minimum = min(min(color.r, color.g), color.b);","  float delta = maximum - minimum;","  float hue = 0.0;","  if (delta > 0.00001) {","    if (maximum == color.r) hue = mod((color.g - color.b) / delta, 6.0);","    else if (maximum == color.g) hue = (color.b - color.r) / delta + 2.0;","    else hue = (color.r - color.g) / delta + 4.0;","    hue = fract(hue / 6.0);","  }","  return vec3(hue, maximum > 0.00001 ? delta / maximum : 0.0, maximum);","}","vec3 hsvToRgb(vec3 color){","  vec3 bands = abs(fract(color.xxx + vec3(0.0, 0.6666667, 0.3333333)) * 6.0 - 3.0);","  return color.z * mix(vec3(1.0), clamp(bands - 1.0, 0.0, 1.0), color.y);","}","vec4 sampleAdvancedCurve(float coordinate, float row){",`  float position = clamp(coordinate, 0.0, 1.0) * ${PN};`,"  float lower = floor(position);",`  float upper = min(lower + 1.0, ${PN});`,`  float y = (row + 0.5) / ${NN};`,`  vec4 before = texture2D(u_advanced, vec2((lower + 0.5) / ${oi}, y));`,`  vec4 after = texture2D(u_advanced, vec2((upper + 0.5) / ${oi}, y));`,"  return mix(before, after, position - lower);","}","vec4 sampleHueCurve(float coordinate){",`  float position = fract(coordinate) * ${oi};`,"  float lower = floor(position);",`  float upper = mod(lower + 1.0, ${oi});`,`  float y = 1.5 / ${NN};`,`  vec4 before = texture2D(u_advanced, vec2((lower + 0.5) / ${oi}, y));`,`  vec4 after = texture2D(u_advanced, vec2((upper + 0.5) / ${oi}, y));`,"  return mix(before, after, position - lower);","}","vec4 advancedConfig(float index){",`  return texture2D(u_advanced, vec2((index + 0.5) / ${oi}, ${o7}));`,"}","vec3 wheelDirection(float hue){","  vec3 direction = hsvToRgb(vec3(fract(hue), 1.0, 1.0));","  direction -= vec3(lumaOf(direction));","  return direction / max(max(max(abs(direction.r), abs(direction.g)), abs(direction.b)), 0.0001);","}","vec3 applyTonalWheels(vec3 color){","  float luma = lumaOf(color);","  float shadows = 1.0 - smoothstep(0.0, 0.6, luma);","  float highlights = smoothstep(0.4, 1.0, luma);","  float midtones = max(0.0, 1.0 - shadows - highlights);","  float total = max(shadows + midtones + highlights, 0.0001);","  vec3 weights = vec3(shadows, midtones, highlights) / total;","  color += wheelDirection(u_shadowWheel.x) * u_shadowWheel.y * weights.x * 0.18;","  color += wheelDirection(u_midtoneWheel.x) * u_midtoneWheel.y * weights.y * 0.18;","  color += wheelDirection(u_highlightWheel.x) * u_highlightWheel.y * weights.z * 0.18;","  color += u_shadowWheel.z * weights.x * 0.25;","  color += u_midtoneWheel.z * weights.y * 0.25;","  color += u_highlightWheel.z * weights.z * 0.25;","  return color;","}","#ifdef HF_STAGE_RGB_CURVES","vec3 applyRgbCurves(vec3 color){","  if (u_rgbCurvesEnabled < 0.5) return color;","  vec3 master = vec3(","    sampleAdvancedCurve(color.r, 0.0).a,","    sampleAdvancedCurve(color.g, 0.0).a,","    sampleAdvancedCurve(color.b, 0.0).a","  );","  return vec3(","    sampleAdvancedCurve(master.r, 0.0).r,","    sampleAdvancedCurve(master.g, 0.0).g,","    sampleAdvancedCurve(master.b, 0.0).b","  );","}","#else","vec3 applyRgbCurves(vec3 color){ return color; }","#endif","float decodeSigned(float value){ return (value * 255.0 - 128.0) / 127.0; }","#ifdef HF_STAGE_HUE_CURVES","vec3 applyHueCurves(vec3 color){","  if (u_hueCurvesEnabled < 0.5) return color;","  vec3 hsv = rgbToHsv(clamp(color, 0.0, 1.0));","  vec3 curves = sampleHueCurve(hsv.x).rgb;","  float originalLuma = lumaOf(color);","  hsv.x = fract(hsv.x + decodeSigned(curves.r) * 0.5);","  hsv.y = clamp(hsv.y * max(0.0, 1.0 + decodeSigned(curves.g)), 0.0, 1.0);","  vec3 shifted = hsvToRgb(hsv);","  shifted += vec3(originalLuma - lumaOf(shifted) + decodeSigned(curves.b));","  return shifted;","}","#else","vec3 applyHueCurves(vec3 color){ return color; }","#endif","float softRangeMask(float value, float minimum, float maximum, float softness){","  if (value < minimum) {","    if (softness <= 0.0) return 0.0;","    return smoothstep(minimum - softness, minimum, value);","  }","  if (value > maximum) {","    if (softness <= 0.0) return 0.0;","    return 1.0 - smoothstep(maximum, maximum + softness, value);","  }","  return 1.0;","}","float hueRangeMask(float hue, float saturation, vec3 key){","  float distance = abs(fract(hue - key.x + 0.5) - 0.5) * 360.0;","  float range = key.y * 180.0;","  float softness = key.z * 180.0;","  if (range < 179.999 && saturation < 0.001) return 0.0;","  if (distance <= range) return 1.0;","  if (softness <= 0.0) return 0.0;","  return 1.0 - smoothstep(range, range + softness, distance);","}","vec3 applySecondary(vec3 color, float index){","  float base = index * 5.0;","  vec4 hueKey = advancedConfig(base);","  vec4 saturationKey = advancedConfig(base + 1.0);","  vec4 lumaKey = advancedConfig(base + 2.0);","  vec4 correction = advancedConfig(base + 3.0);","  vec4 tintCorrection = advancedConfig(base + 4.0);","  vec3 hsv = rgbToHsv(clamp(color, 0.0, 1.0));","  float luma = lumaOf(color);","  float mask = hueRangeMask(hsv.x, hsv.y, hueKey.rgb);","  mask *= softRangeMask(hsv.y, saturationKey.x, saturationKey.y, saturationKey.z * 0.5);","  mask *= softRangeMask(luma, lumaKey.x, lumaKey.y, lumaKey.z * 0.5);","  if (mask <= 0.0) return color;","  hsv.x = fract(hsv.x + decodeSigned(correction.x) * 0.5);","  vec3 corrected = hsvToRgb(hsv);","  float correctedLuma = lumaOf(corrected);","  corrected = mix(vec3(correctedLuma), corrected, max(0.0, 1.0 + decodeSigned(correction.y)));","  corrected += vec3(decodeSigned(correction.z));","  float temperature = decodeSigned(correction.w);","  float tint = decodeSigned(tintCorrection.x);","  corrected.r += temperature * 0.08 + tint * 0.04;","  corrected.b -= temperature * 0.08 - tint * 0.04;","  corrected.g -= tint * 0.08;","  return mix(color, corrected, mask);","}","vec3 applyAdvancedGrade(vec3 color){","  color = applyTonalWheels(color);","  color = applyRgbCurves(color);","  color = applyHueCurves(color);","#ifdef HF_STAGE_SECONDARIES","  if (u_secondaryCount > 0.5) color = applySecondary(color, 0.0);","  if (u_secondaryCount > 1.5) color = applySecondary(color, 1.0);","  if (u_secondaryCount > 2.5) color = applySecondary(color, 2.0);","  if (u_secondaryCount > 3.5) color = applySecondary(color, 3.0);","#endif","  return color;","}","vec3 sampleLut(float r, float g, float b){","  float size = max(u_lutSize, 2.0);","  float x = (r + b * size + 0.5) / max(u_lutTextureSize.x, 1.0);","  float y = (g + 0.5) / max(u_lutTextureSize.y, 1.0);","  return texture2D(u_lut, vec2(x, y)).rgb;","}","#ifdef HF_STAGE_LUT","vec3 applyLut(vec3 color){","  if (u_lutEnabled < 0.5) return color;","  float size = max(u_lutSize, 2.0);","  vec3 span = max(u_lutDomainMax - u_lutDomainMin, vec3(0.00001));","  vec3 scaled = clamp((color - u_lutDomainMin) / span, 0.0, 1.0) * (size - 1.0);","  vec3 lo = floor(scaled);","  vec3 hi = min(lo + 1.0, vec3(size - 1.0));","  vec3 f = scaled - lo;","  vec3 c000 = sampleLut(lo.r, lo.g, lo.b);","  vec3 c100 = sampleLut(hi.r, lo.g, lo.b);","  vec3 c010 = sampleLut(lo.r, hi.g, lo.b);","  vec3 c110 = sampleLut(hi.r, hi.g, lo.b);","  vec3 c001 = sampleLut(lo.r, lo.g, hi.b);","  vec3 c101 = sampleLut(hi.r, lo.g, hi.b);","  vec3 c011 = sampleLut(lo.r, hi.g, hi.b);","  vec3 c111 = sampleLut(hi.r, hi.g, hi.b);","  vec3 c00 = mix(c000, c100, f.r);","  vec3 c10 = mix(c010, c110, f.r);","  vec3 c01 = mix(c001, c101, f.r);","  vec3 c11 = mix(c011, c111, f.r);","  vec3 c0 = mix(c00, c10, f.g);","  vec3 c1 = mix(c01, c11, f.g);","  vec3 lutColor = mix(c0, c1, f.b);","  return mix(color, lutColor, clamp(u_lutIntensity, 0.0, 1.0));","}","#else","vec3 applyLut(vec3 color){ return color; }","#endif","vec3 applyPrimaryGrade(vec3 color){","  color *= pow(2.0, u_exposure);","  float y = lumaOf(color);","  float shadowMask = 1.0 - smoothstep(0.0, 0.65, y);","  float highlightMask = smoothstep(0.35, 1.0, y);","  color += u_shadows * 0.35 * shadowMask;","  color += u_highlights * 0.35 * highlightMask;","  float blackPoint = clamp(u_blacks * 0.18, -0.18, 0.18);","  float whitePoint = clamp(1.0 - u_whites * 0.18, 0.82, 1.18);","  color = (color - blackPoint) / max(whitePoint - blackPoint, 0.2);","  color.r += u_temperature * 0.08 + u_tint * 0.04;","  color.b -= u_temperature * 0.08 - u_tint * 0.04;","  color.g -= u_tint * 0.08;","  color = (color - 0.5) * max(0.0, 1.0 + u_contrast) + 0.5;","  float satLuma = lumaOf(color);","  float currentSat = clamp(colorSaturation(color), 0.0, 1.0);","  float skinLike = smoothstep(0.02, 0.18, color.r - color.g) * smoothstep(0.0, 0.16, color.g - color.b) * smoothstep(0.18, 0.82, satLuma);","  float vibranceWeight = (1.0 - currentSat * 0.72) * mix(1.0, 0.55, skinLike);","  color = mix(vec3(satLuma), color, max(0.0, 1.0 + u_vibrance * vibranceWeight));","  color = mix(vec3(satLuma), color, max(0.0, 1.0 + u_saturation));","  return color;","}","vec3 applyColorGrade(vec3 color){","  color = applyPrimaryGrade(color);","  color = applyAdvancedGrade(color);","  return clamp(applyLut(clamp(color, 0.0, 1.0)), 0.0, 1.0);","}","#ifdef HF_STAGE_DITHER","vec3 applyDither(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float scale = max(min(u_resolution.x, u_resolution.y) / 540.0, 0.25);","  float pixelSize = mix(1.0, 5.0, clamp(u_ditherSize, 0.0, 1.0)) * scale;","  vec2 block = floor(gl_FragCoord.xy / max(pixelSize, 1.0));","  float levels = clamp(u_paletteSize, 2.0, 6.0);","  float index = floor(clamp(lumaOf(source) * (levels - 1.0) + bayer4(block), 0.0, levels - 1.0));","  return mix(source, paletteColor(index), amount);","}","#else","vec3 applyDither(vec3 source, float amount){ return source; }","#endif","vec2 asciiEdgeDirection(vec2 uv, vec2 stepUv){","  float topLeft = bt601Luma(sampleMedia(uv + vec2(-stepUv.x, -stepUv.y)).rgb);","  float top = bt601Luma(sampleMedia(uv + vec2(0.0, -stepUv.y)).rgb);","  float topRight = bt601Luma(sampleMedia(uv + vec2(stepUv.x, -stepUv.y)).rgb);","  float left = bt601Luma(sampleMedia(uv + vec2(-stepUv.x, 0.0)).rgb);","  float right = bt601Luma(sampleMedia(uv + vec2(stepUv.x, 0.0)).rgb);","  float bottomLeft = bt601Luma(sampleMedia(uv + vec2(-stepUv.x, stepUv.y)).rgb);","  float bottom = bt601Luma(sampleMedia(uv + vec2(0.0, stepUv.y)).rgb);","  float bottomRight = bt601Luma(sampleMedia(uv + stepUv).rgb);","  float x = -topLeft - 2.0 * left - bottomLeft + topRight + 2.0 * right + bottomRight;","  float y = -topLeft - 2.0 * top - topRight + bottomLeft + 2.0 * bottom + bottomRight;","  return vec2(x, y);","}","vec2 rotateAsciiUv(vec2 uv, float angle){","  float cosine = cos(angle);","  float sine = sin(angle);","  vec2 centered = uv - 0.5;","  return vec2(centered.x * cosine - centered.y * sine, centered.x * sine + centered.y * cosine) + 0.5;","}","#ifdef HF_STAGE_ASCII","vec3 applyAscii(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float scale = max(min(u_resolution.x, u_resolution.y) / 540.0, 0.25);","  float cellHeight = mix(4.0, 80.0, clamp(u_asciiSize, 0.0, 1.0)) * scale;","  vec2 cellSize = vec2(cellHeight);","  vec2 cell = floor(gl_FragCoord.xy / cellSize);","  vec2 cellVuv = (cell + 0.5) * cellSize / max(u_resolution, vec2(1.0));","  vec2 cellUv = (cellVuv - u_uvOffset) / u_uvScale;","  cellUv = applyCrtWarp(cellUv);","  vec3 cellColor = applyColorGrade(sampleMedia(cellUv).rgb);","  float brightness = bt601Luma(cellColor);","  float invert = step(0.5, u_asciiInvert);","  brightness = mix(brightness, 1.0 - brightness, invert);","  vec2 glyphUv = fract(gl_FragCoord.xy / cellSize);","  float rotation = clamp(u_asciiRotation, 0.0, 1.0);","  if (rotation > 0.0) {","    vec2 cellStepUv = cellSize / max(u_resolution * u_uvScale, vec2(1.0));","    vec2 edge = asciiEdgeDirection(cellUv, cellStepUv);","    if (length(edge) > 0.1) glyphUv = mix(glyphUv, rotateAsciiUv(glyphUv, atan(edge.y, edge.x)), rotation);","  }","  float ink = asciiStyleSample(floor(u_asciiStyle + 0.5), brightness, glyphUv);","  vec3 background = paletteColor(0.0);","  vec3 inkColor = mix(paletteColor(max(u_paletteSize - 1.0, 1.0)), cellColor, clamp(u_asciiColor, 0.0, 1.0));","  vec3 asciiColor = mix(background, inkColor, ink);","  return mix(source, asciiColor, amount);","}","#else","vec3 applyAscii(vec3 source, float amount){ return source; }","#endif","#ifdef HF_STAGE_SCANLINES","vec3 applyScanlines(vec3 source, float amount){","  if (amount <= 0.0) return source;","  float count = mix(50.0, 500.0, clamp(u_scanlineCount, 0.0, 1.0));","  float softness = clamp(u_scanlineSoftness, 0.0, 1.0);","  float wave = 0.5 + 0.5 * sin(v_uv.y * count * PI);","  float line = mix(1.0 - wave, pow(1.0 - wave, 2.2), softness);","  return source * (1.0 - line * amount);","}","#else","vec3 applyScanlines(vec3 source, float amount){ return source; }","#endif","void main(){","  vec2 uv = (v_uv - u_uvOffset) / u_uvScale;","  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) {","    gl_FragColor = vec4(0.0);","    return;","  }","  vec4 originalSample = sampleSource(uv);","  uv = applyCrtWarp(uv);","#ifdef HF_STAGE_CRT","  vec2 displayEdge = smoothstep(vec2(0.0), vec2(0.006), uv) * (1.0 - smoothstep(vec2(0.994), vec2(1.0), uv));","  float displayMask = displayEdge.x * displayEdge.y;","#endif","  vec4 sampleColor = sampleMedia(uv);","  sampleColor = sampleChromaticMedia(uv, sampleColor);","  sampleColor.rgb = applyDigitalGlitch(uv, sampleColor.rgb);","  vec3 original = originalSample.rgb;","  vec3 color = mix(sampleColor.rgb, applyColorGrade(sampleColor.rgb), u_intensity);","#ifdef HF_STAGE_GRAIN","  float grainAmount = clamp(u_grain, 0.0, 1.0);","  if (grainAmount > 0.0) {","    float grainPixelSize = mix(1.0, 6.0, clamp(u_grainSize, 0.0, 1.0));","    vec2 grainCoord = floor(gl_FragCoord.xy / grainPixelSize) + vec2(u_grainSeed, u_grainSeed * 1.37);","    float grainBase = grainHash(grainCoord) - grainHash(grainCoord + vec2(19.19, 73.31));","    float grainFine = grainHash(gl_FragCoord.xy + vec2(u_grainSeed * 2.11, u_grainSeed * 0.71)) - 0.5;","    float grain = mix(grainBase * 0.7, grainBase + grainFine * 0.35, clamp(u_grainRoughness, 0.0, 1.0));","    float grainLuma = lumaOf(color);","    float grainMask = smoothstep(0.02, 0.55, grainLuma) * (1.0 - smoothstep(0.88, 1.0, grainLuma));","    color += grain * grainAmount * mix(0.025, 0.08, grainMask);","  }","#endif","#ifdef HF_STAGE_FILM_ARTIFACTS","  float filmArtifacts = clamp(u_filmArtifacts, 0.0, 1.0);","  if (filmArtifacts > 0.0) {","    float filmFrame = floor(u_grainSeed);","    float dust = dustMask(v_uv, floor(filmFrame / 3.0));","    float dustTone = grainHash(vec2(floor(filmFrame / 3.0), 8.0));","    color = mix(color, vec3(dustTone > 0.5 ? 0.95 : 0.02), dust * 0.72 * filmArtifacts);","    float scratchBucket = floor(filmFrame / 12.0);","    float scratchX = grainHash(vec2(scratchBucket, 4.2));","    float scratchLife = step(0.78, grainHash(vec2(scratchBucket, 8.4)));","    float scratch = (1.0 - smoothstep(0.0, 1.4 / max(u_resolution.x, 1.0), abs(v_uv.x - scratchX))) * scratchLife;","    color = mix(color, vec3(0.94, 0.88, 0.76), scratch * 0.28 * filmArtifacts);","  }","#endif","  color = applyMonoScreen(clamp(color, 0.0, 1.0), clamp(u_monoScreen, 0.0, 1.0));","  color = applyEngraving(clamp(color, 0.0, 1.0), clamp(u_engraving, 0.0, 1.0));","  color = applyCrosshatch(uv, clamp(color, 0.0, 1.0), clamp(u_crosshatch, 0.0, 1.0));","  color = applyHalftone(clamp(color, 0.0, 1.0), clamp(u_halftone, 0.0, 1.0));","  color = applyTwoInkPrint(clamp(color, 0.0, 1.0), clamp(u_twoInkPrint, 0.0, 1.0));","  color = applyDither(clamp(color, 0.0, 1.0), clamp(u_dither, 0.0, 1.0));","  color = applyAscii(clamp(color, 0.0, 1.0), clamp(u_ascii, 0.0, 1.0));","#ifdef HF_STAGE_BLOOM","  if (u_bloomReady > 0.5 && u_bloom > 0.0) color += sampleBloom(uv) * u_bloom;","#endif","  color = applyScanlines(clamp(color, 0.0, 1.0), clamp(u_scanlines, 0.0, 1.0));","#ifdef HF_STAGE_VIGNETTE","  vec2 vignetteAspect = u_resolution.x > u_resolution.y","    ? vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0)","    : vec2(1.0, u_resolution.y / max(u_resolution.x, 1.0));","  vec2 vignetteUv = abs((v_uv - vec2(0.5)) * 2.0) * vignetteAspect;","  float vignettePower = mix(8.0, 1.8, clamp(u_vignetteRoundness * 0.5 + 0.5, 0.0, 1.0));","  float vignetteDistance = pow(pow(vignetteUv.x, vignettePower) + pow(vignetteUv.y, vignettePower), 1.0 / vignettePower);","  float vignetteMidpoint = mix(0.22, 1.08, clamp(u_vignetteMidpoint, 0.0, 1.0));","  float vignetteFeather = mix(0.08, 0.72, clamp(u_vignetteFeather, 0.0, 1.0));","  float vignetteMask = smoothstep(vignetteMidpoint, vignetteMidpoint + vignetteFeather, vignetteDistance);","  color *= 1.0 - vignetteMask * clamp(u_vignette, 0.0, 1.0) * 0.75;","#endif","#ifdef HF_STAGE_CRT","  float warpActive = step(0.0001, u_crtCurvature);","  color *= mix(1.0, displayMask, warpActive);","#endif","  vec3 graded = clamp(color, 0.0, 1.0);","#ifdef HF_STAGE_COMPARE","  if (u_compareEnabled > 0.5) {","    float pos = clamp(u_comparePosition, 0.0, 1.0);","    float softness = max(u_compareSoftness, 0.00001);","    float afterMask = smoothstep(pos - softness, pos + softness, v_uv.x);","    vec3 splitColor = mix(original, graded, afterMask);","    float lineMask = 0.0;","    if (u_compareLineWidth > 0.0) {","      float lineWidth = max(u_compareLineWidth / max(u_resolution.x, 1.0), 0.00001);","      lineMask = 1.0 - smoothstep(lineWidth, lineWidth * 1.8, abs(v_uv.x - pos));","    }","    gl_FragColor = vec4(mix(splitColor, vec3(1.0), lineMask * 0.82), sampleColor.a);","    return;","  }","#endif","  gl_FragColor = vec4(graded, sampleColor.a);","}"].join(`\n`),qN=[["HF_STAGE_BLUR",e=>e.effects.blur>0],["HF_STAGE_KUWAHARA",e=>e.effects.kuwahara>0],["HF_STAGE_PIXELATE",e=>e.effects.pixelate>0],["HF_STAGE_TAPE",e=>e.effects.tapeDamage>0],["HF_STAGE_CHROMA_BLEED",e=>e.effects.chromaBleed>0],["HF_STAGE_CHROMATIC",e=>e.effects.chromaticAberration>0],["HF_STAGE_CRT",e=>e.effects.crtCurvature>0],["HF_STAGE_GLITCH",e=>e.effects.digitalGlitch>0],["HF_STAGE_GRAIN",e=>e.details.grain>0],["HF_STAGE_FILM_ARTIFACTS",e=>e.effects.filmArtifacts>0],["HF_STAGE_MONO_SCREEN",e=>e.effects.monoScreen>0],["HF_STAGE_ENGRAVING",e=>e.effects.engraving>0],["HF_STAGE_CROSSHATCH",e=>e.effects.crosshatch>0],["HF_STAGE_HALFTONE",e=>e.effects.halftone>0],["HF_STAGE_TWO_INK_PRINT",e=>e.effects.twoInkPrint>0],["HF_STAGE_DITHER",e=>e.effects.dither>0],["HF_STAGE_ASCII",e=>e.effects.ascii>0],["HF_STAGE_BLOOM",e=>e.effects.bloom>0],["HF_STAGE_SCANLINES",e=>e.effects.scanlines>0],["HF_STAGE_VIGNETTE",e=>e.details.vignette>0],["HF_STAGE_RGB_CURVES",e=>qf(e).rgbCurvesEnabled],["HF_STAGE_HUE_CURVES",e=>qf(e).hueCurvesEnabled],["HF_STAGE_SECONDARIES",e=>qf(e).secondaryCount>0],["HF_STAGE_LUT",e=>e.lut!==null],["HF_STAGE_COMPARE",(e,t)=>t.enabled]];function s7(e,t){let n="";for(let[r,o]of qN)o(e,t)&&(n+=`#define ${r}\n`);return n}var FN=qN.map(([e])=>`#define ${e}\n`).join(""),zN=32,a7=zN,l7=["#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif","varying vec2 v_uv;","uniform sampler2D u_source;","uniform vec2 u_resolution;","uniform vec2 u_direction;","uniform float u_radius;","uniform float u_bloomPass;","uniform float u_threshold;","vec4 readSource(vec2 uv){","  vec4 color = texture2D(u_source, clamp(uv, vec2(0.0), vec2(1.0)));","  if (u_bloomPass > 0.5) {","    float luminance = dot(color.rgb, vec3(0.299, 0.587, 0.114));","    if (u_threshold >= 0.0 && luminance <= u_threshold) color.rgb = vec3(0.0);","    return vec4(color.rgb, 1.0);","  }","  color.rgb *= color.a;","  return color;","}","void main(){","  if (u_bloomPass > 0.5) {","    vec2 stepUv = u_direction * max(u_radius, 0.0) / max(u_resolution, vec2(1.0)) * 0.5;","    vec4 bloom = readSource(v_uv) * 0.227027;","    bloom += readSource(v_uv + stepUv) * 0.1945946;","    bloom += readSource(v_uv - stepUv) * 0.1945946;","    bloom += readSource(v_uv + stepUv * 2.0) * 0.1216216;","    bloom += readSource(v_uv - stepUv * 2.0) * 0.1216216;","    bloom += readSource(v_uv + stepUv * 3.0) * 0.054054;","    bloom += readSource(v_uv - stepUv * 3.0) * 0.054054;","    bloom += readSource(v_uv + stepUv * 4.0) * 0.016216;","    bloom += readSource(v_uv - stepUv * 4.0) * 0.016216;","    gl_FragColor = bloom;","    return;","  }","  vec2 stepUv = u_direction * max(u_radius, 0.0) / max(u_resolution, vec2(1.0)) / 12.0;","  vec4 color = readSource(v_uv) * 0.08077993;","  color += readSource(v_uv + stepUv * 1.0) * 0.07918038;","  color += readSource(v_uv - stepUv * 1.0) * 0.07918038;","  color += readSource(v_uv + stepUv * 2.0) * 0.07456928;","  color += readSource(v_uv - stepUv * 2.0) * 0.07456928;","  color += readSource(v_uv + stepUv * 3.0) * 0.06747307;","  color += readSource(v_uv - stepUv * 3.0) * 0.06747307;","  color += readSource(v_uv + stepUv * 4.0) * 0.05865827;","  color += readSource(v_uv - stepUv * 4.0) * 0.05865827;","  color += readSource(v_uv + stepUv * 5.0) * 0.04899551;","  color += readSource(v_uv - stepUv * 5.0) * 0.04899551;","  color += readSource(v_uv + stepUv * 6.0) * 0.03931982;","  color += readSource(v_uv - stepUv * 6.0) * 0.03931982;","  color += readSource(v_uv + stepUv * 7.0) * 0.03031761;","  color += readSource(v_uv - stepUv * 7.0) * 0.03031761;","  color += readSource(v_uv + stepUv * 8.0) * 0.02245983;","  color += readSource(v_uv - stepUv * 8.0) * 0.02245983;","  color += readSource(v_uv + stepUv * 9.0) * 0.01598624;","  color += readSource(v_uv - stepUv * 9.0) * 0.01598624;","  color += readSource(v_uv + stepUv * 10.0) * 0.01093238;","  color += readSource(v_uv - stepUv * 10.0) * 0.01093238;","  color += readSource(v_uv + stepUv * 11.0) * 0.00718308;","  color += readSource(v_uv - stepUv * 11.0) * 0.00718308;","  color += readSource(v_uv + stepUv * 12.0) * 0.00453456;","  color += readSource(v_uv - stepUv * 12.0) * 0.00453456;","  if (color.a > 0.0001) color.rgb /= color.a;","  gl_FragColor = color;","}"].join(`\n`),u7=["#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif","varying vec2 v_uv;","uniform sampler2D u_source;","uniform sampler2D u_blurSource;","uniform vec2 u_texel;","uniform vec2 u_uvScale;","uniform vec2 u_uvOffset;","uniform float u_blurReady;","uniform float u_blur;","uniform float u_kuwaharaRadius;","vec3 readPrepared(vec2 displayUv){","  vec2 uv = (displayUv - u_uvOffset) / u_uvScale;","  vec3 color = texture2D(u_source, clamp(uv, vec2(0.0), vec2(1.0))).rgb;","  if (u_blurReady > 0.5 && u_blur > 0.0) {","    vec3 blurred = texture2D(u_blurSource, clamp(uv, vec2(0.0), vec2(1.0))).rgb;","    color = mix(color, blurred, clamp(u_blur, 0.0, 1.0));","  }","  return color;","}","void main(){","  float radius = floor(mix(2.0, 16.0, clamp(u_kuwaharaRadius, 0.0, 1.0)) + 0.5);","  vec3 sum = vec3(0.0);","  float sumSquares = 0.0;","  float count = 0.0;","  for (int offset = 0; offset <= 16; offset++) {","    if (float(offset) > radius) continue;","    vec3 color = readPrepared(v_uv + vec2(float(offset), 0.0) * u_texel);","    sum += color;","    sumSquares += dot(color, color) / 3.0;","    count += 1.0;","  }","  gl_FragColor = vec4(sum / count, sumSquares / count);","}"].join(`\n`),c7=["#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif","varying vec2 v_uv;","uniform sampler2D u_kuwaharaMoments;","uniform vec2 u_texel;","uniform float u_kuwaharaRadius;","uniform float u_kuwaharaSharpness;","uniform float u_kuwaharaSaturation;","void main(){","  float radius = floor(mix(2.0, 16.0, clamp(u_kuwaharaRadius, 0.0, 1.0)) + 0.5);","  vec2 origins[4];","  origins[0] = vec2(-radius, -radius);","  origins[1] = vec2(0.0, -radius);","  origins[2] = vec2(-radius, 0.0);","  origins[3] = vec2(0.0, 0.0);","  vec3 means[4];","  float variances[4];","  float minVariance = 1.0;","  for (int quadrant = 0; quadrant < 4; quadrant++) {","    vec4 moment = vec4(0.0);","    float count = 0.0;","    for (int offset = 0; offset <= 16; offset++) {","      if (float(offset) > radius) continue;","      vec2 sampleOffset = origins[quadrant] + vec2(0.0, float(offset));","      moment += texture2D(u_kuwaharaMoments, clamp(v_uv + sampleOffset * u_texel, vec2(0.0), vec2(1.0)));","      count += 1.0;","    }","    moment /= count;","    vec3 mean = moment.rgb;","    float meanSquare = moment.a * 3.0;","    float variance = max(meanSquare - dot(mean, mean), 0.0);","    means[quadrant] = mean;","    variances[quadrant] = variance;","    minVariance = min(minVariance, variance);","  }","  float exponent = 1.0 + clamp(u_kuwaharaSharpness, 0.0, 1.0) * 8.0;","  vec3 result = vec3(0.0);","  float totalWeight = 0.0;","  for (int quadrant = 0; quadrant < 4; quadrant++) {","    float weight = pow((minVariance + 0.0001) / (variances[quadrant] + 0.0001), exponent);","    result += means[quadrant] * weight;","    totalWeight += weight;","  }","  result /= max(totalWeight, 0.0001);","  float luma = dot(result, vec3(0.2126, 0.7152, 0.0722));","  float saturation = clamp(u_kuwaharaSaturation, 0.0, 1.0) * 2.0;","  gl_FragColor = vec4(clamp(mix(vec3(luma), result, saturation), 0.0, 1.0), 1.0);","}"].join(`\n`),IN=Fa.flatMap(e=>[`${e}[${dr}]`,`${e}[${$f}]`]).join(", ");function fo(e){return Te(e)&&Fa.includes(e.localName)}function d7(e){let t=window.getComputedStyle(e);return t.display!=="none"&&t.visibility!=="hidden"}function DN(e,t,n){let r=e.createShader(n);return r?(e.shaderSource(r,t),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(U("runtime.colorGrading.compileShader",e.getShaderInfoLog(r)),e.deleteShader(r),null)):null}function Yf(e,t=jN){let n=DN(e,i7,e.VERTEX_SHADER),r=DN(e,t,e.FRAGMENT_SHADER);if(!n||!r)return n&&e.deleteShader(n),r&&e.deleteShader(r),null;let o=e.createProgram();return o?(e.attachShader(o,n),e.attachShader(o,r),e.linkProgram(o),e.deleteShader(n),e.deleteShader(r),e.getProgramParameter(o,e.LINK_STATUS)?o:(U("runtime.colorGrading.linkProgram",e.getProgramInfoLog(o)),e.deleteProgram(o),null)):null}function jf(e,t=e.LINEAR,n=e.UNSIGNED_BYTE){let r=e.createTexture();return r?(e.bindTexture(e.TEXTURE_2D,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,t),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,n,null),r):null}function f7(e,t){let n=Yf(e,l7);return n?{program:n,quad:t,position:e.getAttribLocation(n,"a_pos"),source:e.getUniformLocation(n,"u_source"),resolution:e.getUniformLocation(n,"u_resolution"),direction:e.getUniformLocation(n,"u_direction"),radius:e.getUniformLocation(n,"u_radius"),bloomPass:e.getUniformLocation(n,"u_bloomPass"),threshold:e.getUniformLocation(n,"u_threshold")}:null}function m7(e,t){let n=Yf(e,u7);return n?{program:n,quad:t,position:e.getAttribLocation(n,"a_pos"),source:e.getUniformLocation(n,"u_source"),blurSource:e.getUniformLocation(n,"u_blurSource"),texel:e.getUniformLocation(n,"u_texel"),uvScale:e.getUniformLocation(n,"u_uvScale"),uvOffset:e.getUniformLocation(n,"u_uvOffset"),blurReady:e.getUniformLocation(n,"u_blurReady"),blur:e.getUniformLocation(n,"u_blur"),radius:e.getUniformLocation(n,"u_kuwaharaRadius")}:null}function p7(e,t){let n=Yf(e,c7);return n?{program:n,quad:t,position:e.getAttribLocation(n,"a_pos"),moments:e.getUniformLocation(n,"u_kuwaharaMoments"),texel:e.getUniformLocation(n,"u_texel"),radius:e.getUniformLocation(n,"u_kuwaharaRadius"),sharpness:e.getUniformLocation(n,"u_kuwaharaSharpness"),saturation:e.getUniformLocation(n,"u_kuwaharaSaturation")}:null}function Bl(e,t=e.UNSIGNED_BYTE,n=e.LINEAR){let r=jf(e,n,t),o=e.createFramebuffer();if(!r||!o)return r&&e.deleteTexture(r),o&&e.deleteFramebuffer(o),null;e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0);let i=e.checkFramebufferStatus(e.FRAMEBUFFER);return e.bindFramebuffer(e.FRAMEBUFFER,null),i!==e.FRAMEBUFFER_COMPLETE?(e.deleteTexture(r),e.deleteFramebuffer(o),null):{texture:r,framebuffer:o,type:t,width:1,height:1}}function zf(e,t,n,r){t.width===n&&t.height===r||(t.width=n,t.height=r,e.bindTexture(e.TEXTURE_2D,t.texture),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,n,r,0,e.RGBA,t.type,null))}function My(e,t,n){let r=[];for(let o of n){let i=e.getUniformLocation(t,`u_${o}`);i!==null&&r.push([o,i])}return r}function ON(e,t){for(let n of t)n&&e.deleteTexture(n)}function KN(e,t){let n=Yf(e,t+jN);return n?{program:n,position:e.getAttribLocation(n,"a_pos"),source:e.getUniformLocation(n,"u_source"),blurSource:e.getUniformLocation(n,"u_blurSource"),bloomSource:e.getUniformLocation(n,"u_bloomSource"),kuwaharaSource:e.getUniformLocation(n,"u_kuwaharaSource"),lut:e.getUniformLocation(n,"u_lut"),advanced:e.getUniformLocation(n,"u_advanced"),resolution:e.getUniformLocation(n,"u_resolution"),uvScale:e.getUniformLocation(n,"u_uvScale"),uvOffset:e.getUniformLocation(n,"u_uvOffset"),blurReady:e.getUniformLocation(n,"u_blurReady"),bloomReady:e.getUniformLocation(n,"u_bloomReady"),kuwaharaReady:e.getUniformLocation(n,"u_kuwaharaReady"),lutEnabled:e.getUniformLocation(n,"u_lutEnabled"),lutSize:e.getUniformLocation(n,"u_lutSize"),lutTextureSize:e.getUniformLocation(n,"u_lutTextureSize"),lutDomainMin:e.getUniformLocation(n,"u_lutDomainMin"),lutDomainMax:e.getUniformLocation(n,"u_lutDomainMax"),lutIntensity:e.getUniformLocation(n,"u_lutIntensity"),shadowWheel:e.getUniformLocation(n,"u_shadowWheel"),midtoneWheel:e.getUniformLocation(n,"u_midtoneWheel"),highlightWheel:e.getUniformLocation(n,"u_highlightWheel"),rgbCurvesEnabled:e.getUniformLocation(n,"u_rgbCurvesEnabled"),hueCurvesEnabled:e.getUniformLocation(n,"u_hueCurvesEnabled"),secondaryCount:e.getUniformLocation(n,"u_secondaryCount"),adjustUniforms:My(e,n,Qc),detailUniforms:My(e,n,yg),effectUniforms:My(e,n,Eg),grainSeed:e.getUniformLocation(n,"u_grainSeed"),effectTime:e.getUniformLocation(n,"u_effectTime"),paletteSize:e.getUniformLocation(n,"u_paletteSize"),palette0:e.getUniformLocation(n,"u_palette0"),palette1:e.getUniformLocation(n,"u_palette1"),palette2:e.getUniformLocation(n,"u_palette2"),palette3:e.getUniformLocation(n,"u_palette3"),palette4:e.getUniformLocation(n,"u_palette4"),palette5:e.getUniformLocation(n,"u_palette5"),intensity:e.getUniformLocation(n,"u_intensity"),compareEnabled:e.getUniformLocation(n,"u_compareEnabled"),comparePosition:e.getUniformLocation(n,"u_comparePosition"),compareSoftness:e.getUniformLocation(n,"u_compareSoftness"),compareLineWidth:e.getUniformLocation(n,"u_compareLineWidth")}:null}function h7(e){let t=e.getContext("webgl",{alpha:!0,premultipliedAlpha:!1});if(!t)return null;let n=Jf(t);return n?{gl:t,program:n}:null}function Jf(e){let t=KN(e,"");if(!t)return null;let n=g7(e);return n?{...n,shaders:new Map([["",t]]),failedStageDefines:new Set}:(e.deleteProgram(t.program),null)}function g7(e){let t=jf(e),n=jf(e,e.NEAREST),r=jf(e,e.NEAREST);if(!t||!n||!r)return ON(e,[t,n,r]),null;let o=e.createBuffer();return o?(e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),{texture:t,lutTexture:n,advancedTexture:r,advancedSignature:null,quad:o}):(ON(e,[t,n,r]),null)}function XN(e,t,n,r){let o=YN(e,t,s7(n,r));return e.useProgram(o.program),o}function YN(e,t,n){let r=t.failedStageDefines.has(n)?FN:n;if(t.failedStageDefines.has(r))throw new Error("Color grading shader failed to compile");let o=t.shaders.get(r);if(o)return t.shaders.delete(r),t.shaders.set(r,o),o;let i=KN(e,r);if(!i)return t.failedStageDefines.add(r),YN(e,t,FN);if(t.shaders.size>=a7)for(let[s,a]of t.shaders){e.deleteProgram(a.program),t.shaders.delete(s);break}return t.shaders.set(r,i),i}function b7(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function y7(e){if(!b7(e))return{...ai};let t=(n,r,o,i)=>{let s=typeof n=="number"?n:Number(n);return Math.min(i,Math.max(o,Number.isFinite(s)?s:r))};return{enabled:e.enabled===!0,position:t(e.position,ai.position,0,1),softness:t(e.softness,ai.softness,0,.25),lineWidth:t(e.lineWidth,ai.lineWidth,0,12)}}function JN(e){try{let t=new URL(e,document.baseURI);return t.protocol==="data:"?{href:t.href}:t.protocol!=="http:"&&t.protocol!=="https:"?{error:"LUT must be project-local or a data URL"}:t.origin!==window.location.origin?{error:"Remote LUT URLs are not supported"}:{href:t.href}}catch{return{error:"Invalid LUT URL"}}}function Qf(e){return e instanceof Error?e.message:"LUT failed to load"}function E7(e){let t=2166136261;for(let n=0;n<e.length;n+=1)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0)%1e4}function QN(e){let t=e.id||!ir(e)&&e.currentSrc||e.getAttribute("src")||`${e.tagName}:${Array.prototype.indexOf.call(e.parentNode?.children??[],e)}`;return E7(t)}function Ny(e){let t=JN(e);if("error"in t)return{state:"error",message:t.error};let n=Er.get(t.href);if(n)return n;let r=fetch(t.href,{credentials:"same-origin"}).then(i=>{if(!i.ok)throw new Error(`Failed to load LUT (${i.status})`);return i.text()}).then(i=>bT(i,{maxSize:zc})),o={state:"pending",promise:r};for(;Er.size>=Z9;){let i=Er.keys().next().value;if(!i)break;Er.delete(i)}return Er.set(t.href,o),r.then(i=>{Er.get(t.href)===o&&Er.set(t.href,{state:"ready",lut:i})},i=>{Er.get(t.href)===o&&Er.set(t.href,{state:"error",message:Qf(i)})}),o}function HN(e,t,n){if(e.lut?.src===t)return e.lut;let{gl:r,program:o}=e,i=lg(n,r.getParameter(r.MAX_TEXTURE_SIZE)),s=ag(i);try{return ZN(r,o.lutTexture,s),e.lut={src:t,size:i.size,domainMin:n.domainMin,domainMax:n.domainMax,textureWidth:s.width,textureHeight:s.height},e.lutError=null,e.lutLoadingSrc=null,e.lut}catch(a){return e.lut=null,e.lutError=Qf(a),e.lutLoadingSrc=null,U("runtime.colorGrading.uploadLut",a),null}}async function S7(e){let t=Ny(e);if(t.state==="ready")return t.lut;if(t.state==="pending")return t.promise;throw new Error(t.message)}function ZN(e,t,n){e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,n.width,n.height,0,e.RGBA,e.UNSIGNED_BYTE,n.data)}function x7(e,t,n){let{gl:r,program:o}=e,i=lg(n,r.getParameter(r.MAX_TEXTURE_SIZE)),s=ag(i);return ZN(r,o.lutTexture,s),{src:t,size:i.size,domainMin:n.domainMin,domainMax:n.domainMax,textureWidth:s.width,textureHeight:s.height}}function Kn(e,t){e.deleteTexture(t.texture),e.deleteFramebuffer(t.framebuffer)}function Fy(e){let t=e.effectTargets;t&&(e.gl.deleteProgram(t.blurProgram.program),Kn(e.gl,t.scratch),Kn(e.gl,t.blur),t.bloom&&Kn(e.gl,t.bloom),e.effectTargets=null)}function Iy(e){let t=e.kuwaharaTargets;t&&(e.gl.deleteProgram(t.horizontalProgram.program),e.gl.deleteProgram(t.resolveProgram.program),Kn(e.gl,t.moments),Kn(e.gl,t.output),e.kuwaharaTargets=null)}function Gl(e,t=!1){Fy(e),Iy(e),v7(e.gl,e.program),t&&e.gl.getExtension("WEBGL_lose_context")?.loseContext()}function v7(e,t){e.deleteTexture(t.texture),e.deleteTexture(t.lutTexture),e.deleteTexture(t.advancedTexture),e.deleteBuffer(t.quad);for(let n of t.shaders.values())e.deleteProgram(n.program);t.shaders.clear()}function w7(e){let t=Jf(e.gl);return t?(Gl(e),e.program=t,e.lut=null,e.lutLoadingSrc=null,e.lutError=null,e.effectError=null,!0):!1}function A7(e,t){let n=Jf(t.gl);return n?(Gl(e),e.gl=t.gl,e.glCanvas=t.canvas,e.program=n,e.lut=null,e.lutLoadingSrc=null,e.lutError=null,e.effectError=null,!0):!1}function T7(e,t){e.contextLost=!A7(e,t),e.drawError=e.contextLost?"WebGL context rebuild failed":null,e.contextLost?ps(e):Dt(e)}var Py="data-hf-color-grading-hide";function eF(e){let t=e.ownerDocument;if(!t.querySelector(`style[${Py}]`)){let n=t.createElement("style");n.setAttribute(Py,""),n.textContent=`[${Ft}] { filter: opacity(0) !important; }`,(t.head??t.documentElement).appendChild(n)}e.setAttribute(Ft,"true")}function _7(e){let t=e.ownerDocument.querySelector(`style[${Py}]`)?.sheet;if(!t||!e.hasAttribute(Ft))return window.getComputedStyle(e).filter;t.disabled=!0;try{return window.getComputedStyle(e).filter}finally{t.disabled=!1}}function R7(e,t){e.hiddenFrame!==t&&tF(e),e.hiddenFrame=t,eF(t)}function tF(e){e.hiddenFrame?.removeAttribute(Ft),e.hiddenFrame=null}function ps(e){tF(e),e.sourceHidden&&(e.element.removeAttribute(Ft),e.sourceHidden=!1)}function M7(e){if(e.effectTargets)return e.effectTargets;let{gl:t}=e,n=f7(t,e.program.quad),r=Bl(t),o=Bl(t);return!n||!r||!o?(n&&t.deleteProgram(n.program),r&&Kn(t,r),o&&Kn(t,o),e.effectError="Framebuffer effects unavailable",null):(e.effectError=null,e.effectTargets={blurProgram:n,scratch:r,blur:o,bloom:null},e.effectTargets)}function C7(e,t){return t.bloom||(t.bloom=Bl(e.gl),e.effectError=t.bloom?null:"Framebuffer effects unavailable"),t.bloom}function GN(e){let t=e.effectTargets;t?.bloom&&(Kn(e.gl,t.bloom),t.bloom=null)}function k7(e){if(e.kuwaharaTargets)return e.kuwaharaTargets;let{gl:t}=e,n=t.getExtension("OES_texture_half_float"),r=t.getExtension("EXT_color_buffer_half_float");if(!n||!r)return e.effectError="Kuwahara requires half-float framebuffer support",null;let o=m7(t,e.program.quad),i=p7(t,e.program.quad),s=Bl(t,n.HALF_FLOAT_OES,t.NEAREST),a=Bl(t);return!o||!i||!s||!a?(L7(t,o,i,s,a),e.effectError="Kuwahara framebuffer effects unavailable",null):(e.kuwaharaTargets={horizontalProgram:o,resolveProgram:i,moments:s,output:a},e.kuwaharaTargets)}function L7(e,t,n,r,o){t&&e.deleteProgram(t.program),n&&e.deleteProgram(n.program),r&&Kn(e,r),o&&Kn(e,o)}function nF(e,t,n,r,o){let i=Math.max(1,Math.ceil(r)),s=Math.max(1,Math.ceil(o));return zf(e,t,i,s),zf(e,n,i,s),{width:i,height:s}}function Kf(e,t,n,r,o,i,s,a=!1,l=-1){e.bindFramebuffer(e.FRAMEBUFFER,r.framebuffer),e.viewport(0,0,o.width,o.height),e.useProgram(t.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,n),e.uniform1i(t.source,0),e.uniform2f(t.resolution,o.width,o.height),e.uniform2f(t.direction,i.x,i.y),e.uniform1f(t.radius,s),e.uniform1f(t.bloomPass,a?1:0),e.uniform1f(t.threshold,l),Wl(e,t)}function P7(e,t,n,r,o,i,s){let a=nF(e,t.scratch,r,o/2,i/2),l=s/2;Kf(e,t.blurProgram,n,t.scratch,a,{x:1,y:0},l,!0,.5),Kf(e,t.blurProgram,t.scratch.texture,r,a,{x:0,y:1},l,!0)}function N7(e,t,n,r,o,i,s){let a=n;for(let l=0;l<Math.max(1,Math.floor(s));l++)Kf(e,t.blurProgram,a,t.scratch,o,{x:1,y:0},i),Kf(e,t.blurProgram,t.scratch.texture,r,o,{x:0,y:1},i),a=r.texture}function Wl(e,t){e.bindBuffer(e.ARRAY_BUFFER,t.quad),e.enableVertexAttribArray(t.position),e.vertexAttribPointer(t.position,2,e.FLOAT,!1,0,0),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function F7(e,t,n,r,o,i,s,a){zf(e,t.moments,o.width,o.height),zf(e,t.output,o.width,o.height);let l=t.horizontalProgram;e.bindFramebuffer(e.FRAMEBUFFER,t.moments.framebuffer),e.viewport(0,0,o.width,o.height),e.useProgram(l.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,n),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,r),e.uniform1i(l.source,0),e.uniform1i(l.blurSource,1),e.uniform2f(l.texel,1/o.width,1/o.height),e.uniform2f(l.uvScale,i.scaleX,i.scaleY),e.uniform2f(l.uvOffset,i.offsetX,i.offsetY),e.uniform1f(l.blurReady,s?1:0),e.uniform1f(l.blur,a.blur),e.uniform1f(l.radius,a.kuwaharaRadius),Wl(e,l);let c=t.resolveProgram;e.bindFramebuffer(e.FRAMEBUFFER,t.output.framebuffer),e.useProgram(c.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.moments.texture),e.uniform1i(c.moments,0),e.uniform2f(c.texel,1/o.width,1/o.height),e.uniform1f(c.radius,a.kuwaharaRadius),e.uniform1f(c.sharpness,a.kuwaharaSharpness),e.uniform1f(c.saturation,a.kuwaharaSaturation),Wl(e,c)}function I7(e,t,n,r){if(n<=0)return!1;let o=nF(e.gl,t.scratch,t.blur,r.width,r.height);return N7(e.gl,t,e.program.texture,t.blur,o,.75+Math.pow(n,1.35)*32,n>.55?3:2),!0}function D7(e,t,n,r,o,i){if(n<=0)return GN(e),null;i||GN(e);let s=i?C7(e,t):t.blur;return s?(P7(e.gl,t,e.program.texture,s,o.width,o.height,r),s.texture):null}function O7(e,t,n,r){let{program:o}=e,i=t.effects.blur,s=t.effects.bloom;if(i<=0&&s<=0)return e.effectTargets&&r&&Fy(e),{blurReady:!1,bloomReady:!1,blurTexture:o.texture,bloomTexture:o.texture};let a=M7(e);if(!a)return{blurReady:!1,bloomReady:!1,blurTexture:o.texture,bloomTexture:o.texture};let l=I7(e,a,i,n),c=D7(e,a,s,t.effects.bloomRadius,n,l);return{blurReady:l,bloomReady:c!==null,blurTexture:a.blur.texture,bloomTexture:c??o.texture}}function H7(e,t,n,r,o,i,s){let a=t.effects.kuwahara;if(a<=0&&!i)return e.kuwaharaTargets&&s&&Iy(e),{kuwaharaReady:!1,kuwaharaTexture:e.program.texture};let l=k7(e);return!l||a<=0?{kuwaharaReady:!1,kuwaharaTexture:l?.output.texture??e.program.texture}:(F7(e.gl,l,e.program.texture,e.effectTargets?.blur.texture??e.program.texture,n,r,o,t.effects),{kuwaharaReady:!0,kuwaharaTexture:l.output.texture})}function rF(e,t,n,r,o={}){let i=o.releaseIdleTargets??!0;e.effectError=null;let s=O7(e,t,n,i),a=H7(e,t,n,r,s.blurReady,o.preserveKuwahara??!1,i);return{...s,...a}}function G7(e){let t=e.grading.lut?.src.trim()??"",n=e.grading.lut?.intensity??1;if(!t||n<=0)return e.lut=null,e.lutLoadingSrc=null,e.lutError=null,null;let r=JN(t);if("error"in r)return e.lut=null,e.lutLoadingSrc=null,e.lutError=r.error,null;if(e.lut?.src===r.href)return e.lut;e.lut=null;let o=Ny(t);return o.state==="ready"?HN(e,r.href,o.lut):o.state==="error"?(e.lutError=o.message,e.lutLoadingSrc=null,null):(e.lutLoadingSrc!==r.href&&(e.lutLoadingSrc=r.href,e.lutError=null,o.promise.then(i=>{e.destroyed||e.grading.lut?.src.trim()!==t||(HN(e,r.href,i),Dt(e))},i=>{e.destroyed||e.grading.lut?.src.trim()!==t||(e.lut=null,e.lutError=Qf(i),e.lutLoadingSrc=null,Dt(e))})),null)}function Hl(e){if(!e)return null;if(typeof e=="string"){let t=e.trim();if(!t)return null;let n=document.getElementById(t.replace(/^#/,""));if(n&&fo(n))return n;try{let r=document.querySelector(t);return r&&fo(r)?r:null}catch{return null}}if(e.hfId){let t=document.querySelector(`[data-hf-id="${CSS.escape(e.hfId)}"]`);if(t&&fo(t))return t}if(e.id){let t=document.getElementById(e.id);if(t&&fo(t))return t}if(!e.selector)return null;try{let t=Array.from(document.querySelectorAll(e.selector)),n=Math.max(0,Math.floor(Number(e.selectorIndex??0)||0)),r=t[n]??null;return r&&fo(r)?r:null}catch{return null}}function Dy(e){let[t,n]=Ee(e)?[e.videoWidth,e.videoHeight]:xt(e)?[e.naturalWidth,e.naturalHeight]:ir(e)?[e.width,e.height]:[0,0];return t>0&&n>0?{width:t,height:n}:null}function oF(e){return Ee(e)&&e.readyState<HTMLMediaElement.HAVE_CURRENT_DATA||xt(e)&&!e.complete?!1:Dy(e)!==null}function B7(e){let t=xn(e);return t&&oF(t)?t:null}function Cy(e){return d7(e)||W7(e)}function W7(e){if(!Ee(e))return!1;let t=xn(e);if(!t)return!1;let n=window.getComputedStyle(t);return n.display!=="none"&&n.visibility!=="hidden"}function iF(e){return xt(e)&&e.classList.contains("__render_frame__")}function U7(e,t){t.parentNode&&t.nextSibling!==e.canvas&&t.parentNode.insertBefore(e.canvas,t.nextSibling)}var BN=new WeakMap;function sF(e,t){if(!xt(e)||window.origin!=="null"||e.crossOrigin!==null||!/^https?:/i.test(e.currentSrc))return e;let n=BN.get(e);if(n?.image.src!==e.currentSrc){let r={image:e.ownerDocument.createElement("img"),waiting:new Set},o=()=>{let i=[...r.waiting];r.waiting.clear(),i.forEach(Dt)};r.image.crossOrigin="anonymous",r.image.addEventListener("load",o,{once:!0}),r.image.addEventListener("error",o,{once:!0}),r.image.src=e.currentSrc,BN.set(e,n=r)}return n.image.complete?n.image.naturalWidth>0?n.image:e:(t&&n.waiting.add(t),null)}function aF(e){if(Ee(e)){let t=B7(e);if(t)return t;let n=$i(e);if(n)return n}return oF(e)?e:null}function WN(e,t){let n=e.toLowerCase();if(n==="center")return .5;if(t==="x"){if(n==="left")return 0;if(n==="right")return 1}else{if(n==="top")return 0;if(n==="bottom")return 1}if(n.endsWith("%")){let r=Number.parseFloat(n);return Number.isFinite(r)?r/100:null}return null}function V7(e){let t=e.trim().split(/\\s+/).filter(Boolean),n=.5,r=.5;for(let o=0;o<t.length;o++){let i=t[o]??"",s=WN(i,"x"),a=WN(i,"y");if(s!==null&&(i==="left"||i==="right"||i.endsWith("%")&&o===0)){n=s;continue}if(a!==null&&(i==="top"||i==="bottom"||i.endsWith("%")&&o>0)){r=a;continue}}return{x:n,y:r}}function lF(e,t,n,r,o,i){if(e<=0||t<=0||n<=0||r<=0)return{scaleX:1,scaleY:1,offsetX:0,offsetY:0};let s=o||"fill",a=e,l=t;if(s==="contain"||s==="cover"||s==="scale-down"){let g=s==="cover"?Math.max(e/n,t/r):Math.min(e/n,t/r);a=n*g,l=r*g,s==="scale-down"&&a>n&&l>r&&(a=n,l=r)}else s==="none"&&(a=n,l=r);let c=V7(i||"center"),d=(e-a)*c.x/e,f=1-c.y,m=(t-l)*f/t;return{scaleX:a/e,scaleY:l/t,offsetX:d,offsetY:m}}function $7(e,t){window.getComputedStyle(t).position==="static"&&(e.touchedParent||(e.touchedParent=t,e.parentInlinePosition=t.style.position||null),t.style.position="relative")}function UN(e,t){return Math.max(0,Math.round(e>0?e:t))}function j7(e,t){let n=Math.min(1,Math.sqrt(J9/(e*t)),Q9/Math.max(e,t)),r={width:Math.floor(e*n),height:Math.floor(t*n)};return n<1?r:{width:Math.round(e),height:Math.round(t)}}function q7(e,t){let{element:n,canvas:r}=e,o=n.parentElement;o&&$7(e,o);let i=window.getComputedStyle(t);nA(r.style,i),r.style.filter=_7(n),r.style.borderStyle="none",r.style.pointerEvents="none",r.style.position="absolute",r.style.inset="auto",r.style.left=`${n.offsetLeft}px`,r.style.top=`${n.offsetTop}px`,r.style.right="auto",r.style.bottom="auto",r.style.width=`${n.offsetWidth}px`,r.style.height=`${n.offsetHeight}px`,r.style.display="block",r.style.opacity=e.sourceOpacityForCanvas,r.style.visibility=e.sourceVisibleForCanvas?"visible":"hidden";let s=n.getBoundingClientRect(),a=UN(n.offsetWidth,s.width),l=UN(n.offsetHeight,s.height);if(a<=0||l<=0)return r.style.display="none",null;let c=Math.max(1,window.devicePixelRatio||1),{width:d,height:f}=j7(a*c,l*c);return r.width!==d&&(r.width=d),r.height!==f&&(r.height=f),{width:d,height:f}}function fs(e,t,n){e.uniform3f(t,Number.parseInt(n.slice(1,3),16)/255,Number.parseInt(n.slice(3,5),16)/255,Number.parseInt(n.slice(5,7),16)/255)}function si(e,t,n,r){e.set(r,(t*Un+n)*4)}function mo(e,t){return Math.min(1,Math.max(1/255,(e*(127/t)+128)/255))}function ky(e,t,n){return e.length>=3?cg(e,t,n):new Float32Array(Un)}function ii(e,t){return e[t]??0}function z7(e,t,n){let r=Hi(t.red),o=Hi(t.green),i=Hi(t.blue),s=Hi(t.master),a=ky(n.hueVsHue,-180,180),l=ky(n.hueVsSaturation,-1,1),c=ky(n.hueVsLuma,-1,1);for(let d=0;d<Un;d+=1)si(e,0,d,[ii(r,d),ii(o,d),ii(i,d),ii(s,d)]),si(e,1,d,[mo(ii(a,d),180),mo(ii(l,d),1),mo(ii(c,d),1),1])}function K7(e,t,n){let r=n*r7;si(e,2,r,[t.key.hue.center/360,t.key.hue.range/180,t.key.hue.softness/180,1]),si(e,2,r+1,[t.key.saturation.min,t.key.saturation.max,t.key.saturation.softness/.5,0]),si(e,2,r+2,[t.key.luma.min,t.key.luma.max,t.key.luma.softness/.5,0]),si(e,2,r+3,[mo(t.correction.hueShift,180),mo(t.correction.saturation,1),mo(t.correction.luma,1),mo(t.correction.temperature,1)]),si(e,2,r+4,[mo(t.correction.tint,1),.5,.5,1])}function X7(e,t,n){let r=new Float32Array(Un*Ul*4);z7(r,e,t);let o=0;for(let i of n)i.enabled&&(K7(r,i,o),o+=1);return r}var VN=new WeakMap;function Y7(e,t,n){let r=VN.get(e);if(r?.hueCurves===t&&r.secondaries===n)return r.signature;let o=JSON.stringify([e,t,n]);return VN.set(e,{hueCurves:t,secondaries:n,signature:o}),o}function J7(e,t,n,r){let{curves:o,hueCurves:i}=n,s=Y7(o,i,r);if(t.advancedSignature===s)return;let a=Uint8Array.from(X7(o,i,r),Pa);e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.advancedTexture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,Un,Ul,0,e.RGBA,e.UNSIGNED_BYTE,a),t.advancedSignature=s}function Ly(e,t,n){e.uniform3f(t,n.hue/360,n.amount,n.level)}function qf(e){let{curves:t,hueCurves:n,secondaries:r}=e;return{rgbCurvesEnabled:Zc(t),hueCurvesEnabled:ed(n),secondaryCount:vg(r)?r.reduce((o,i)=>o+Number(i.enabled),0):0}}function uF(e,t,n,r,o,i,s,a,l,c,d,f,m){e.uniform1i(n.source,0),e.uniform1i(n.blurSource,1),e.uniform1i(n.lut,2),e.uniform1i(n.kuwaharaSource,3),e.uniform1i(n.bloomSource,4),e.uniform1i(n.advanced,5),e.uniform2f(n.resolution,c.width,c.height),e.uniform2f(n.uvScale,d.scaleX,d.scaleY),e.uniform2f(n.uvOffset,d.offsetX,d.offsetY),e.uniform1f(n.blurReady,i?1:0),e.uniform1f(n.bloomReady,s?1:0),e.uniform1f(n.kuwaharaReady,a?1:0),e.uniform1f(n.lutEnabled,o?1:0),e.uniform1f(n.lutSize,o?.size??2),e.uniform2f(n.lutTextureSize,o?.textureWidth??1,o?.textureHeight??1),e.uniform3f(n.lutDomainMin,o?.domainMin[0]??0,o?.domainMin[1]??0,o?.domainMin[2]??0),e.uniform3f(n.lutDomainMax,o?.domainMax[0]??1,o?.domainMax[1]??1,o?.domainMax[2]??1),e.uniform1f(n.lutIntensity,r.lut?.intensity??0);let{rgbCurvesEnabled:g,hueCurvesEnabled:E,secondaryCount:b}=qf(r);(g||E||b>0)&&J7(e,t,r,r.secondaries),Ly(e,n.shadowWheel,r.wheels.shadows),Ly(e,n.midtoneWheel,r.wheels.midtones),Ly(e,n.highlightWheel,r.wheels.highlights),e.uniform1f(n.rgbCurvesEnabled,g?1:0),e.uniform1f(n.hueCurvesEnabled,E?1:0),e.uniform1f(n.secondaryCount,b);for(let[A,x]of n.adjustUniforms)e.uniform1f(x,r.adjust[A]);for(let[A,x]of n.detailUniforms)e.uniform1f(x,r.details[A]);e.uniform1f(n.grainSeed,f),e.uniform1f(n.effectTime,m);for(let[A,x]of n.effectUniforms)e.uniform1f(x,r.effects[A]);let S=r.palette??(r.effects.engraving>0||r.effects.crosshatch>0?t7:Ry),v=S[S.length-1]??Ry[1];e.uniform1f(n.paletteSize,S.length),fs(e,n.palette0,S[0]??Ry[0]),fs(e,n.palette1,S[1]??v),fs(e,n.palette2,S[2]??v),fs(e,n.palette3,S[3]??v),fs(e,n.palette4,S[4]??v),fs(e,n.palette5,S[5]??v),e.uniform1f(n.intensity,r.intensity),e.uniform1f(n.compareEnabled,l.enabled?1:0),e.uniform1f(n.comparePosition,l.position),e.uniform1f(n.compareSoftness,l.softness),e.uniform1f(n.compareLineWidth,l.lineWidth)}function Q7(e){eF(e.element),e.sourceHidden=!0}function Sr(e){let t=GT.find(n=>n.path===e);if(!t)throw new Error(`Missing color-grading animation property: ${e}`);return t}var cF=Sr("intensity"),dF=Sr("lut.intensity"),fF=Sr("adjust.exposure"),mF=Sr("effects.kuwahara"),pF=[["blur",Sr("effects.blur")],["bloom",Sr("effects.bloom")],["kuwahara",mF],["pixelate",Sr("effects.pixelate")],["ascii",Sr("effects.ascii")],["dither",Sr("effects.dither")]],hF=[cF,dF,fF,...pF.map(([,e])=>e)];function li(e,t){let n=getComputedStyle(e).getPropertyValue(t.name).trim();if(!n)return null;let r=Number(n);return Number.isFinite(r)?Math.min(t.max,Math.max(t.min,r)):null}function ms(e,t){return t!==null&&(jT(t)||hF.some(n=>li(e,n)!==null))}function Z7(e,t){let n=null;for(let[r,o]of pF){let i=li(e,o);i!==null&&(n??(n={...t.effects}),n[r]=i)}return n}function eX(e){let{element:t,grading:n}=e,r=li(t,cF),o=li(t,dF),i=li(t,fF),s=Z7(t,n);if(![r,o,i].some(c=>c!==null)&&s===null)return n;let l={...n,adjust:i===null?n.adjust:{...n.adjust,exposure:i},effects:s??n.effects};return r!==null&&(l.intensity=r),n.lut&&o!==null&&(l.lut={...n.lut,intensity:o}),l}var tX=Symbol.for("hyperframes.webglDrawGate");function nX(){let e=Reflect.get(window,tX);return typeof e=="object"&&e!==null&&Reflect.get(e,"skip")===!0}function gF(e,t,n){nX()||(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,n))}function bF(e,t,n){let r=[t.texture,n.blurTexture,t.lutTexture,n.kuwaharaTexture,n.bloomTexture,t.advancedTexture];for(let[o,i]of r.entries())e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,i)}function rX(e,t){e.glCanvas!==e.canvas&&(e.glCanvas.width<t.width&&(e.glCanvas.width=t.width),e.glCanvas.height<t.height&&(e.glCanvas.height=t.height))}function oX(e,t){if(e.glCanvas===e.canvas)return;let n=e.canvas.getContext("2d");if(!n)throw new Error("Canvas 2D is unavailable");let{width:r,height:o}=t;n.clearRect(0,0,r,o),n.drawImage(e.glCanvas,0,e.glCanvas.height-o,r,o,0,0,r,o)}function iX(e){if(document.documentElement.hasAttribute(Js))return null;let t=aF(e.element),n=t&&sF(t,e);if(!t||!n)return e.hasDrawn||(e.canvas.style.display="none"),null;let r=Dy(t);return r?{source:t,pixels:n,size:r}:null}function sX(e,t,n){let r=e.element.style.getPropertyValue("visibility"),o=window.getComputedStyle(n?t:e.element);e.sourceOpacityForCanvas=o.opacity||"1",e.sourceVisibleForCanvas=(n||r!=="hidden")&&o.visibility!=="hidden"}function aX(e){let t=window.__player?.getTime?.();return typeof t=="number"&&Number.isFinite(t)?Math.max(0,t):Ee(e)?Math.max(0,e.currentTime):0}function lX(e,t,n,r){let{gl:o,program:i}=e;rX(e,n);let s=eX(e),a=G7(e);gF(o,i.texture,t);let l=li(e.element,mF)!==null,c=rF(e,s,n,r,{preserveKuwahara:l});o.bindFramebuffer(o.FRAMEBUFFER,null),o.viewport(0,0,n.width,n.height);let d=XN(o,i,s,e.compare);bF(o,i,c);let f=aX(e.element),m=e.grainSeed+Math.floor(f*60);if(uF(o,i,d,s,a,c.blurReady,c.bloomReady,c.kuwaharaReady,e.compare,n,r,m,f),Wl(o,{quad:i.quad,position:d.position}),o.drawingBufferWidth<n.width||o.drawingBufferHeight<n.height)throw ps(e),e.canvas.style.display="none",new Error("The GPU\'s drawing buffer is smaller than the grading canvas");oX(e,n)}function uX(e,t,n){let r=iF(t)?t:e.element,o=q7(e,r);if(!o)return null;let i=window.getComputedStyle(r),s=lF(o.width,o.height,n.width,n.height,i.objectFit,i.objectPosition);return{layout:o,uv:s}}function cX(e){e.hasDrawn=!0,e.drawError=null,Xf(e)}function Dt(e){if(e.destroyed||e.contextLost)return!1;let t=iX(e);if(!t)return!1;let{source:n,pixels:r,size:o}=t,i=iF(n);i&&U7(e,n),sX(e,n,i);let s=uX(e,n,o);if(!s)return!1;let{layout:a,uv:l}=s;try{return lX(e,r,a,l),Q7(e),i&&R7(e,n),cX(e),!0}catch(c){return e.drawError=c instanceof Error?c.message:"Shader draw failed",e.canvas.style.display="none",ps(e),U("runtime.colorGrading.drawEntry",c),!1}}function dX(e,t,n){let r=e.getBoundingClientRect(),o=e.offsetWidth||r.width||t.width,i=e.offsetHeight||r.height||t.height,s=Math.min(320,Math.max(64,Math.round(n??160))),a=o>0&&i>0?o/i:t.width/t.height;return a>=1?{width:s,height:Math.max(1,Math.round(s/a))}:{width:Math.max(1,Math.round(s*a)),height:s}}function fX(){let e=document.createElement("canvas"),t=h7(e);return t?{canvas:e,glCanvas:e,...t,lut:null,effectTargets:null,kuwaharaTargets:null,effectError:null}:null}function mX(e,t){let n=t?void 0:window.__player?.getTime?.();return typeof n=="number"&&Number.isFinite(n)?Math.max(0,n):Ee(e)?Math.max(0,e.currentTime):0}function pX(e,t,n,r){let o=aF(t),i=o&&sF(o,null);if(!o||!i)return null;let s=Dy(o);if(!s)return null;let a=dX(t,s,n);e.canvas.width=a.width,e.canvas.height=a.height;let l=Te(o)?o:t,c=window.getComputedStyle(l),d=lF(a.width,a.height,s.width,s.height,c.objectFit,c.objectPosition);return gF(e.gl,e.program.texture,i),{dimensions:a,uv:d,effectTime:mX(t,r),grainSeed:QN(t)+(Ee(t)?Math.floor(t.currentTime*60):0)}}async function hX(e,t,n,r,o=!1){let i=pX(e,t,r,o);if(!i)return null;let{dimensions:s,uv:a,grainSeed:l,effectTime:c}=i,d=[];for(let f of n.slice(0,zN)){let m=Xr(f.grading);if(!m){d.push({id:f.id,dataUrl:null,error:"Invalid grading"});continue}let g=null;try{m.lut&&(e.lut?.src!==m.lut.src&&(e.lut=x7(e,m.lut.src,await S7(m.lut.src))),g=e.lut),d.push({id:f.id,dataUrl:gX(e,m,g,s,a,l,c)})}catch(E){d.push({id:f.id,dataUrl:null,error:Qf(E)})}}return{...s,images:d}}function gX(e,t,n,r,o,i,s){let{canvas:a,gl:l,program:c}=e,d=rF(e,t,r,o,{releaseIdleTargets:!1});l.bindFramebuffer(l.FRAMEBUFFER,null),l.viewport(0,0,r.width,r.height);let f=XN(l,c,t,ai);return bF(l,c,d),n||(e.lut=null),uF(l,c,f,t,n,d.blurReady,d.bloomReady,d.kuwaharaReady,ai,r,o,i,s),Wl(l,{quad:c.quad,position:f.position}),a.toDataURL("image/png")}function zn(e,t,n,r){t.addEventListener(n,r),e.cleanup.push(()=>t.removeEventListener(n,r))}function bX(e){return ir(e)?!0:Ee(e)&&!e.paused&&!e.ended?!1:hF.some(t=>li(e,t)!==null)}function yX(e){e.animationFrame!==null&&(window.cancelAnimationFrame(e.animationFrame),e.animationFrame=null),e.videoFrameHandle!==null&&Ee(e.element)&&(e.element.cancelVideoFrameCallback?.(e.videoFrameHandle),e.videoFrameHandle=null)}function hs(e){if(e.destroyed||!Ee(e.element)||e.videoFrameHandle!==null||e.animationFrame!==null)return;let t=e.element,n=t;if(typeof n.requestVideoFrameCallback=="function"){e.videoFrameHandle=n.requestVideoFrameCallback(()=>{e.videoFrameHandle=null,Dt(e),!e.destroyed&&!t.paused&&!t.ended&&hs(e)});return}e.animationFrame=window.requestAnimationFrame(()=>{e.animationFrame=null,Dt(e),!e.destroyed&&!t.paused&&!t.ended&&hs(e)})}function EX(e){let t=()=>{Dt(e)},n=()=>{Dt(e),hs(e)};if(zn(e,e.element,"load",t),zn(e,e.element,"loadedmetadata",t),zn(e,e.element,"loadeddata",n),zn(e,e.element,"seeked",n),zn(e,e.element,"error",()=>Xf(e)),zn(e,e.element,"emptied",()=>Xf(e)),zn(e,e.element,"timeupdate",t),zn(e,window,"resize",t),Ee(e.element)&&(zn(e,e.element,"play",()=>hs(e)),zn(e,e.element,"pause",t)),typeof ResizeObserver<"u"&&(e.resizeObserver=new ResizeObserver(t),e.resizeObserver.observe(e.element)),typeof MutationObserver<"u"){let r=()=>{let a=e.element.style;return`${a.transform}|${a.translate}|${a.rotate}|${a.scale}|${a.left}|${a.top}|${a.width}|${a.height}`},o=r(),i=!1,s=new MutationObserver(()=>{i||r()!==o&&(i=!0,requestAnimationFrame(()=>{i=!1,o=r(),Dt(e)}))});s.observe(e.element,{attributes:!0,attributeFilter:["style"]}),e.cleanup.push(()=>s.disconnect())}}var SX=2e3;function xX(e){return new Promise(t=>{let n=()=>{fe(r);let o=e.seeksAwaitingDraw.indexOf(n);o>=0&&e.seeksAwaitingDraw.splice(o,1),t()},r=he(n,SX);e.seeksAwaitingDraw.push(n)})}var Xf=e=>{for(let t of e.seeksAwaitingDraw.splice(0))t()},vX=e=>!e.error&&e.readyState>=HTMLMediaElement.HAVE_METADATA&&e.videoWidth>0;function wX(e){if(e.destroyed)return null;e.destroyed=!0,Xf(e),yX(e),e.resizeObserver?.disconnect();for(let t of e.cleanup)t();return e.cleanup.length=0,e.canvas.remove(),Fy(e),Iy(e),ps(e),e.touchedParent&&(e.parentInlinePosition===null?e.touchedParent.style.removeProperty("position"):e.touchedParent.style.position=e.parentInlinePosition),{canvas:e.canvas,glCanvas:e.glCanvas,gl:e.gl,program:e.program,effectTargets:null,kuwaharaTargets:null,effectError:null}}function yF(e,t){return e.removeAttribute("style"),t.id?e.id=`${IT}${t.id}`:e.removeAttribute("id"),e.className=Y9,e.setAttribute(X9,"true"),e.setAttribute("data-hyperframes-ignore",""),e.setAttribute("data-hyperframes-picker-ignore",""),e.setAttribute("data-hf-ignore",""),e.setAttribute("aria-hidden","true"),e.style.pointerEvents="none",e.style.display="none",t.parentNode?.insertBefore(e,t.nextSibling),e}function AX(e){return yF(document.createElement("canvas"),e)}function EF(e){let t=new WeakMap,n=new Set,r=new Set,o=[],i=null,s=null,a=Promise.resolve(),l=!1,c=null,d,f=()=>[...n].flatMap(k=>t.get(k)??[]),m=()=>{if(c)return c;let k=document.createElement("canvas"),D=k.getContext("webgl",{alpha:!0,premultipliedAlpha:!1});return D?(k.addEventListener("webglcontextlost",T=>{T.preventDefault(),o.length=0;for(let L of f())L.contextLost=!0,L.drawError="WebGL context lost",L.canvas.style.display="none",ps(L);g(k,D)}),k.addEventListener("webglcontextrestored",()=>{if(c?.canvas===k){fe(d);for(let T of f())T.contextLost=!w7(T),T.drawError=T.contextLost?"WebGL context restore failed":null,T.contextLost?ps(T):Dt(T);x()}}),c={canvas:k,gl:D},c):null},g=(k,D)=>{fe(d),d=he(()=>E(k,D),K9)},E=(k,D)=>{if(l||c?.canvas!==k||!D.isContextLost?.())return;let T=c;c=null;let L=m();if(!L){c=T,g(k,D);return}for(let V of f())T7(V,L);x()},b=k=>{let D=m(),T=D&&Jf(D.gl);return!D||!T?null:{canvas:AX(k),glCanvas:D.canvas,gl:D.gl,program:T,effectTargets:null,kuwaharaTargets:null,effectError:null}},S=(k,D,T)=>{r.delete(k);let L=t.get(k);if(L)return L.grading=D,L.source=T,Dt(L),Ee(k)&&!k.paused&&hs(L),!0;let V=o.pop();if(V)yF(V.canvas,k);else{let ce=b(k);if(!ce)return!1;V=ce}let K={element:k,...V,grading:D,compare:{...ai},lut:null,lutLoadingSrc:null,lutError:null,drawError:null,effectTargets:null,kuwaharaTargets:null,effectError:null,source:T,animationFrame:null,videoFrameHandle:null,resizeObserver:null,cleanup:[],touchedParent:null,parentInlinePosition:null,sourceHidden:!1,hiddenFrame:null,sourceOpacityForCanvas:window.getComputedStyle(k).opacity||"1",sourceVisibleForCanvas:window.getComputedStyle(k).visibility!=="hidden",hasDrawn:!1,seeksAwaitingDraw:[],contextLost:!1,grainSeed:QN(k),destroyed:!1};return t.set(k,K),n.add(k),EX(K),Dt(K),Ee(k)&&hs(K),!0},v=(k,D)=>{if(l)return!1;let T=Hl(k);if(!T)return!1;let L=t.get(T);if(!L){let V=Ol(T);if(!ms(T,V)||!S(T,V,"attribute"))return!1;L=t.get(T)}return L?(L.compare=y7(D),Dt(L),!0):!1},A=k=>{r.delete(k);let D=t.get(k);if(!D)return;let T=wX(D);T&&(D.contextLost||o.length>=e7?Gl(T):o.push(T)),t.delete(k),n.delete(k)},x=()=>{if(l)return 0;let k=new Set;r.clear(),document.querySelectorAll(IN).forEach(T=>{if(!fo(T))return;k.add(T);let L=Ol(T);ms(T,L)?Cy(T)?S(T,L,"attribute"):(A(T),r.add(T)):A(T)});for(let T of n){let L=t.get(T);L&&(!T.isConnected||L.source==="attribute"&&!k.has(T))&&A(T)}return n.size},C=()=>{for(let k of r){if(k.isConnected&&!Cy(k))continue;r.delete(k);let D=Ol(k);k.isConnected&&ms(k,D)&&S(k,D,"attribute")}},O=()=>{if(l)return 0;C();let k=0;for(let D of n){let T=t.get(D);T&&Dt(T)&&(k+=1)}return k},P=()=>{let k=f().filter(D=>Ee(D.element)&&vX(D.element));k.length&&ot(Promise.all(k.map(xX)),"video-frame")},M=async()=>{let k=new Set;for(let D of n){let T=t.get(D)?.grading.lut;if(!T?.src.trim()||(T.intensity??1)<=0)continue;let L=Ny(T.src);L.state==="pending"&&k.add(L.promise)}return k.size>0&&await Promise.allSettled(k),O(),k.size},N=()=>{if(l)return 0;C();let k=0;for(let D of n){let T=t.get(D);T&&bX(D)&&Dt(T)&&(k+=1)}return k},R=(k,D)=>{if(l)return!1;let T=Hl(k);if(!T)return!1;let L=Xr(D);return ms(T,L)?S(T,L,"live"):(A(T),!0)},H=(k,D)=>{if(!fo(k))return!1;let T=t.get(k);if(!T){if(!D)return!1;let L=Ol(k);return ms(k,L)&&S(k,L,"attribute")}return T.sourceVisibleForCanvas=D,!D&&T.source==="attribute"&&A(k),!0},W=k=>fo(k)&&t.has(k),Z=k=>{let D=Hl(k);if(!D)return{state:"missing",message:"Media not found"};let T=t.get(D);if(T)return T.effectError?{state:"unavailable",message:T.effectError}:T.drawError?{state:"unavailable",message:T.drawError}:T.lutError?{state:"unavailable",message:`LUT error: ${T.lutError}`}:T.grading.lut&&T.lutLoadingSrc?{state:"pending",message:"Loading LUT"}:T.canvas.style.display==="none"?{state:"pending",message:"Waiting for media frame"}:{state:"active",message:T.lut?"Shader + LUT active":"Shader active"};let L=Ol(D);return ms(D,L)?Cy(D)?{state:"unavailable",message:"WebGL unavailable"}:{state:"pending",message:"Waiting for visible media"}:{state:"inactive",message:"No grading applied"}},te=async(k,D,T)=>{let L=async()=>{if(l||D.length===0)return null;let K=Hl(k);return!K||(s??(s=fX()),!s)?null:hX(s,K,D,T?.maxDimension,T?.useMediaTime)},V=a.then(L,L);return a=V.then(()=>{},()=>{}),V},X=k=>{let D=Hl(k);if(!Ee(D))return null;if(!D.paused)return()=>{};let T=D.currentTime,L=D.loop,V=D.muted;return D.loop=!0,D.muted=!0,(D.ended||Number.isFinite(D.duration)&&T>=D.duration)&&(D.currentTime=0),e?.lease(D),D.play().catch(()=>{}),()=>{e?.release(D),D.pause(),D.loop=L,D.muted=V,D.currentTime=ut(T)}},B=()=>{if(!l){l=!0,fe(d),i?.disconnect(),i=null;for(let k of n)A(k);r.clear();for(let k of o)Gl(k);o.length=0,c?.gl.getExtension("WEBGL_lose_context")?.loseContext(),c=null,s&&(Gl(s,!0),s=null)}};if(document.body){let k=Dl(`${IN}, ${Il}`,D=>Array.from(n).some(T=>D.contains(T)));i=new MutationObserver(D=>{k(D)&&x()}),i.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:[dr,$f]})}let $={refresh:x,redraw:O,redrawAnimated:N,holdSeekUntilDrawn:P,waitForActiveLuts:M,setGrading:R,setCompare:v,setSourceVisibility:H,isGraded:W,getStatus:Z,renderPreviews:te,startPreviewPlayback:X,destroy:B},ee=window;return ee.__hf=ee.__hf||{},ee.__hf.colorGrading=$,x(),$}var TX={mulX:374761393,mulY:668265263,mulMix:1274126177,offset:2654435769,shift1:13,shift2:16,divisor:4294967296},{mulX:_X,mulY:RX,mulMix:SF,offset:MX,shift1:CX,shift2:kX,divisor:LX}=TX,PX=20,xF=`#version 300 es\nprecision highp float;\nprecision highp int;\n\nin vec2 v_uv;\nout vec4 fragColor;\n\nuniform vec2 u_size;\nuniform float u_t;\nuniform float u_fps;\nuniform float u_fractalType;\nuniform float u_noiseType;\nuniform float u_invert;\nuniform float u_contrast;\nuniform float u_brightness;\nuniform float u_scale;\nuniform float u_complexity;\nuniform float u_subInfluence;\nuniform float u_subScaling;\nuniform float u_evolution;\nuniform float u_randomSeed;\nuniform float u_opacity;\n\nfloat hfHashUnit(int ix, int iy, int seed) {\n  uint h = ((uint(ix) * ${_X}u) ^ (uint(iy) * ${RX}u) ^ (uint(seed) * ${SF}u)) + ${MX}u;\n  h = h ^ (h >> ${CX}u);\n  h = h * ${SF}u;\n  h = h ^ (h >> ${kX}u);\n  return float(h) / ${LX}.0;\n}\n\nfloat hfFade(float f, float noiseType) {\n  if (noiseType < 1.5) return 0.0;\n  if (noiseType < 2.5) return f;\n  if (noiseType < 3.5) return f * f * (3.0 - 2.0 * f);\n  return f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\n}\n\nfloat hfValueNoise(vec2 p, int seed) {\n  vec2 cell = floor(p);\n  vec2 f = p - cell;\n  int ix = int(cell.x);\n  int iy = int(cell.y);\n  float sx = hfFade(f.x, u_noiseType);\n  float sy = hfFade(f.y, u_noiseType);\n  float bottom = mix(hfHashUnit(ix, iy, seed), hfHashUnit(ix + 1, iy, seed), sx);\n  float top = mix(hfHashUnit(ix, iy + 1, seed), hfHashUnit(ix + 1, iy + 1, seed), sx);\n  return mix(bottom, top, sy);\n}\n\nfloat hfFbm(vec2 p) {\n  float lacunarity = 100.0 / max(u_subScaling, 1.0);\n  float gain = u_subInfluence / 100.0;\n  int seed = int(u_randomSeed);\n  float amp = 1.0;\n  float freq = 1.0;\n  float sum = 0.0;\n  float norm = 0.0;\n  for (int i = 0; i < ${PX}; i++) {\n    if (float(i) >= u_complexity) break;\n    sum += amp * hfValueNoise(p * freq, seed + i);\n    norm += amp;\n    amp *= gain;\n    freq *= lacunarity;\n  }\n  return norm > 0.0 ? sum / norm : 0.0;\n}\n\nvoid main() {\n  vec2 px = v_uv * u_size;\n  vec2 p = px / max(u_scale, 1.0) + vec2(u_evolution, u_evolution * 0.5);\n  float v = hfFbm(p);\n  v = (v - 0.5) * (u_contrast / 100.0) + 0.5 + u_brightness / 100.0;\n  if (u_invert > 0.5) v = 1.0 - v;\n  v = clamp(v, 0.0, 1.0);\n  float a = clamp(u_opacity / 100.0, 0.0, 1.0);\n  fragColor = vec4(v * a, v * a, v * a, a);\n}\n`;var Oy={lumaR:.299,lumaG:.587,lumaB:.114},{lumaR:NX,lumaG:FX,lumaB:IX}=Oy,vF=`#version 300 es\nprecision highp float;\n\nin vec2 v_uv;\nout vec4 fragColor;\n\nuniform vec2 u_size;\nuniform float u_t;\nuniform float u_fps;\nuniform sampler2D u_src;\nuniform sampler2D u_src2;\n// 1 when the map ref named another element, 0 when the map is the layer\n// itself. Set by the runtime for every pass, from whether a ref resolved.\nuniform float u_hasSrc2;\nuniform float u_useH;\nuniform float u_maxH;\nuniform float u_useV;\nuniform float u_maxV;\nuniform float u_behavior;\nuniform float u_edge;\nuniform float u_expand;\n\nvec4 hfSampleSrc(vec2 uv) {\n  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);\n  return texture(u_src, uv);\n}\n\n// The selector\'s value, in [0, 1]. Half and Off both land on 0.5, which is the\n// "no displacement" midpoint the caller subtracts.\nfloat hfMapChannel(vec4 premultiplied, float selector) {\n  vec3 rgb = premultiplied.a > 0.0 ? premultiplied.rgb / premultiplied.a : vec3(0.0);\n  if (selector < 1.5) return rgb.r;\n  if (selector < 2.5) return rgb.g;\n  if (selector < 3.5) return rgb.b;\n  if (selector < 4.5) return premultiplied.a;\n  if (selector < 8.5) return dot(rgb, vec3(${NX}, ${FX}, ${IX}));\n  if (selector < 9.5) return 1.0;\n  return 0.5;\n}\n\nvoid main() {\n  vec4 mapTexel = u_hasSrc2 > 0.5 ? texture(u_src2, v_uv) : texture(u_src, v_uv);\n  float h = hfMapChannel(mapTexel, u_useH);\n  float v = hfMapChannel(mapTexel, u_useV);\n  vec2 d = vec2((h - 0.5) * 2.0 * u_maxH, (v - 0.5) * 2.0 * u_maxV);\n  fragColor = hfSampleSrc(v_uv + d / u_size);\n}\n`;var{lumaR:DX,lumaG:OX,lumaB:HX}=Oy;var wF=`#version 300 es\nprecision highp float;\n\nin vec2 v_uv;\nout vec4 fragColor;\n\nuniform vec2 u_size;\nuniform float u_t;\nuniform float u_fps;\nuniform sampler2D u_src;\nuniform sampler2D u_src2;\nuniform float u_mode;\n\n// The matte texel is premultiplied, so its rgb is already "over black": the\n// composite After Effects reads a luma matte through.\nfloat hfCoverage(vec4 matte, float mode) {\n  if (mode < 1.5) return matte.a;\n  if (mode < 2.5) return 1.0 - matte.a;\n  float luma = dot(matte.rgb, vec3(${DX}, ${OX}, ${HX}));\n  if (mode < 3.5) return luma;\n  return 1.0 - luma;\n}\n\nvoid main() {\n  vec4 src = texture(u_src, v_uv);\n  vec4 matte = texture(u_src2, v_uv);\n  fragColor = src * clamp(hfCoverage(matte, u_mode), 0.0, 1.0);\n}\n`;var GX={lcgMulA:1103515245,lcgMulB:12996205,lcgAdd:12345,highMask:32640,lowMask:255,byteScale:32704},{lcgMulA:BX,lcgMulB:WX,lcgAdd:AF,highMask:UX,lowMask:VX,byteScale:$X}=GX,TF=`#version 300 es\nprecision highp float;\n// NOT decoration: a fragment shader\'s default integer precision is mediump,\n// and a mediump uint is only guaranteed 16 bits (ESSL 3.00 \\xA74.5.2). Every step\n// below (the Jenkins mix, both LCG rounds) is defined by 32-bit wraparound,\n// so without this the hash is a different function on any implementation that\n// honours the minimum. ANGLE and SwiftShader both use 32-bit ints, which is\n// exactly why no test on this machine would catch it.\nprecision highp int;\n\nin vec2 v_uv;\nout vec4 fragColor;\n\nuniform vec2 u_size;\nuniform float u_t;\nuniform float u_fps;\nuniform sampler2D u_src;\nuniform float u_amount;\nuniform float u_useColorNoise;\nuniform float u_clipping;\n\n// Bob Jenkins\' 1997 integer mix, the six-round shift/xor/subtract sequence the\n// metallib runs verbatim. uint arithmetic wraps in GLSL ES 3.00, which is what\n// makes this bit-identical to the C original.\nuint hfJenkinsMix(uint a, uint b, uint c) {\n  a -= b; a -= c; a ^= (c >> 13u);\n  b -= c; b -= a; b ^= (a << 8u);\n  c -= a; c -= b; c ^= (b >> 13u);\n  a -= b; a -= c; a ^= (c >> 12u);\n  b -= c; b -= a; b ^= (a << 16u);\n  c -= a; c -= b; c ^= (b >> 5u);\n  a -= b; a -= c; a ^= (c >> 3u);\n  b -= c; b -= a; b ^= (a << 10u);\n  c -= a; c -= b; c ^= (b >> 15u);\n  return c;\n}\n\n// The hash\'s 15-bit output byte for one channel.\nfloat hfNoiseByte(uint a, uint y, uint seed) {\n  uint h = hfJenkinsMix(a, y, seed);\n  uint t2 = h * ${BX}u + ${AF}u;\n  uint t4 = t2 * ${WX}u + ${AF}u;\n  return float(((t4 >> 16u) & ${VX}u) ^ ((t2 >> 9u) & ${UX}u));\n}\n\nvoid main() {\n  vec4 src = texture(u_src, v_uv);\n  vec2 px = floor(v_uv * u_size);\n  uint x = uint(max(px.x, 0.0));\n  // After Effects indexes rows from the top; v_uv is y-up.\n  uint y = uint(max(u_size.y - 1.0 - px.y, 0.0));\n  float frame = floor(u_t * u_fps + 0.5);\n  uint seed = uint(max(frame, 0.0)) & 0xFFFFu;\n\n  float amount = u_amount * 0.01;\n  vec3 nz;\n  if (u_useColorNoise > 0.5) {\n    uint a = x * 3u;\n    nz = vec3(hfNoiseByte(a, y, seed), hfNoiseByte(a + 1u, y, seed), hfNoiseByte(a + 2u, y, seed));\n  } else {\n    nz = vec3(hfNoiseByte(x, y, seed));\n  }\n  nz = amount * (nz / ${$X}.0 - 0.5);\n\n  vec4 out4 = vec4(src.rgb + nz, src.a);\n  // A valid premultiplied colour needs rgb <= a component-wise; noise on a\n  // near-transparent texel can push rgb above it, which our fixed 8-bit RGBA\n  // storage cannot carry safely the way AE\'s float pipeline can (see the doc\n  // comment above). This runs before, and independently of, u_clipping.\n  out4.rgb = min(out4.rgb, out4.a);\n  fragColor = u_clipping > 0.5 ? clamp(out4, 0.0, 1.0) : out4;\n}\n`;var jX={tau:6.283185307179586,degreesPerTurn:360},{tau:qX,degreesPerTurn:zX}=jX,_F=`#version 300 es\nprecision highp float;\n\nin vec2 v_uv;\nout vec4 fragColor;\n\nuniform vec2 u_size;\nuniform float u_t;\nuniform float u_fps;\nuniform sampler2D u_src;\nuniform float u_waveType;\nuniform float u_height;\nuniform float u_width;\nuniform float u_direction;\nuniform float u_speed;\nuniform float u_pinning;\nuniform float u_phase;\n\n// Outside the layer\'s own box there is nothing to warp in from, so the wave\n// carries transparency rather than a smeared edge pixel.\nvec4 hfSampleSrc(vec2 uv) {\n  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);\n  return texture(u_src, uv);\n}\n\nvoid main() {\n  vec2 px = v_uv * u_size;\n  float dir = radians(u_direction);\n  vec2 travel = vec2(sin(dir), -cos(dir));\n  vec2 swing = vec2(-travel.y, travel.x);\n  float proj = (px.x + 1.0) * travel.x + px.y * travel.y;\n  float turns = proj / max(u_width, 1.0) + u_phase / ${zX}.0 + u_speed * u_t;\n  float disp = u_height * sin(${qX} * turns);\n  fragColor = hfSampleSrc((px + swing * disp) / u_size);\n}\n`;var Hy="data-vfx-chain",RF=1,MF=[{value:1,label:"Red"},{value:2,label:"Green"},{value:3,label:"Blue"},{value:4,label:"Alpha"},{value:5,label:"Luminance"},{value:6,label:"Hue"},{value:7,label:"Lightness"},{value:8,label:"Saturation"},{value:9,label:"Full"},{value:10,label:"Half"},{value:11,label:"Off"}],KX=[{id:"fractal-noise",label:"Fractal Noise",ae:"ADBE Fractal Noise",capture:"none",frag:xF,params:[{kind:"enum",key:"fractalType",label:"Fractal Type",options:[{value:1,label:"Basic"}],default:1,hint:"Only Basic is implemented in v1."},{kind:"enum",key:"noiseType",label:"Noise Type",options:[{value:1,label:"Block"},{value:2,label:"Linear"},{value:3,label:"Soft Linear"},{value:4,label:"Spline"}],default:3},{kind:"bool",key:"invert",label:"Invert",default:!1},{kind:"number",key:"contrast",label:"Contrast",unit:"%",min:0,max:1e3,step:1,default:100},{kind:"number",key:"brightness",label:"Brightness",unit:"",min:-1e3,max:1e3,step:1,default:0},{kind:"number",key:"scale",label:"Scale",unit:"%",min:6,max:1e4,step:1,default:100},{kind:"number",key:"complexity",label:"Complexity",unit:"",min:1,max:20,step:1,default:6},{kind:"number",key:"subInfluence",label:"Sub Influence",unit:"%",min:0,max:100,step:1,default:70},{kind:"number",key:"subScaling",label:"Sub Scaling",unit:"%",min:0,max:100,step:1,default:56},{kind:"number",key:"evolution",label:"Evolution",unit:"revolutions",min:-1e4,max:1e4,step:.01,default:0,animatable:!0},{kind:"number",key:"randomSeed",label:"Random Seed",unit:"",min:0,max:99999,step:1,default:0},{kind:"number",key:"opacity",label:"Opacity",unit:"%",min:0,max:100,step:1,default:100,animatable:!0}]},{id:"wave-warp",label:"Wave Warp",ae:"ADBE Wave Warp",capture:"self",frag:_F,params:[{kind:"enum",key:"waveType",label:"Wave Type",options:[{value:1,label:"Sine"}],default:1,hint:"Only Sine is implemented in v1; the exporter marks the others cosmetic."},{kind:"number",key:"height",label:"Wave Height",unit:"px",min:-1e3,max:1e3,step:1,default:10,animatable:!0},{kind:"number",key:"width",label:"Wave Width",unit:"px",min:1,max:1e4,step:1,default:40,animatable:!0},{kind:"number",key:"direction",label:"Direction",unit:"deg",min:-360,max:360,step:1,default:90},{kind:"number",key:"speed",label:"Wave Speed",unit:"waves/s",min:-100,max:100,step:.1,default:1},{kind:"enum",key:"pinning",label:"Pinning",options:[{value:1,label:"None"}],default:1,hint:"Only None is implemented in v1; the exporter marks the others cosmetic."},{kind:"number",key:"phase",label:"Phase",unit:"deg",min:-360,max:360,step:1,default:0,animatable:!0}]},{id:"displacement-map",label:"Displacement Map",ae:"ADBE Displacement Map",capture:"self",frag:vF,params:[{kind:"ref",key:"map",label:"Displacement Map Layer",optional:!0},{kind:"enum",key:"useH",label:"Use For Horizontal Displacement",options:MF,default:1,hint:"Hue, Lightness and Saturation are read as Luminance in v1."},{kind:"number",key:"maxH",label:"Max Horizontal Displacement",unit:"px",min:-32e3,max:32e3,step:1,default:5,animatable:!0},{kind:"enum",key:"useV",label:"Use For Vertical Displacement",options:MF,default:2,hint:"Hue, Lightness and Saturation are read as Luminance in v1."},{kind:"number",key:"maxV",label:"Max Vertical Displacement",unit:"px",min:-32e3,max:32e3,step:1,default:5,animatable:!0},{kind:"enum",key:"behavior",label:"Displacement Map Behavior",options:[{value:1,label:"Center Map"}],default:1,hint:"Only Center Map is implemented in v1."},{kind:"enum",key:"edge",label:"Edge Behavior",options:[{value:0,label:"Off"}],default:0,hint:"Only Off (transparent outside the layer) is implemented in v1."},{kind:"bool",key:"expand",label:"Expand Output",default:!0}]},{id:"luma-matte",label:"Matte",capture:"self",frag:wF,params:[{kind:"ref",key:"matte",label:"Matte Layer"},{kind:"enum",key:"mode",label:"Matte Mode",options:[{value:1,label:"Alpha"},{value:2,label:"Alpha Inverted"},{value:3,label:"Luma"},{value:4,label:"Luma Inverted"}],default:1}]},{id:"noise",label:"Noise",ae:"ADBE Noise",capture:"self",frag:TF,params:[{kind:"number",key:"amount",label:"Amount of Noise",unit:"%",min:0,max:400,step:.1,default:0,animatable:!0},{kind:"bool",key:"useColorNoise",label:"Use Color Noise",default:!1},{kind:"bool",key:"clipping",label:"Clip Result Values",default:!0}]}],Zf=new Map(KX.map(e=>[e.id,e]));function LF(e){return Zf.get(e)}function PF(e,t){let n=Zf.get(e);if(!n)return{};let r={};for(let o of n.params){let i=t?.[o.key];r[o.key]=o.kind==="enum"?XX(o,i):o.kind==="bool"?YX(o,i):o.kind==="ref"?JX(i):QX(o,i)}return r}function NF(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?t:void 0}function XX(e,t){let n=NF(t);return n!==void 0&&e.options.some(r=>r.value===n)?n:e.default}function YX(e,t){return typeof t=="boolean"?t:e.default}function JX(e){return typeof e=="string"?e:""}function QX(e,t){let n=NF(t);return n!==void 0?Math.min(e.max,Math.max(e.min,n)):e.default}var kn=class extends Error{constructor(t){super(t),this.name="VfxChainError"}};function Gy(e){return e.nodes.filter(t=>t.enabled!==!1)}var CF={none:0,self:1,backdrop:2};function FF(e){let t="none";for(let n of Gy(e)){let r=Zf.get(n.type);r&&CF[r.capture]>CF[t]&&(t=r.capture)}return t}function IF(e){let t;try{t=JSON.parse(e)}catch(o){throw new kn(`Chain file is not valid JSON: ${o.message}`)}if(typeof t!="object"||t===null)throw new kn("Chain file must be a JSON object.");let n=t;if(n.version!==RF)throw new kn(`Unsupported chain version: ${String(n.version)}`);if(!Array.isArray(n.nodes))throw new kn("Chain file is missing a `nodes` array.");let r=n.nodes.map(tY);return{version:RF,nodes:r}}function kF(e){return typeof e=="object"&&e!==null}function ZX(e,t){if(typeof e.type!="string"||!Zf.has(e.type))throw new kn(`Node ${t} has unknown effect type: ${String(e.type)}`);return e.type}function eY(e,t){if(typeof e.id!="string"||e.id==="")throw new kn(`Node ${t} is missing an id.`);return e.id}function tY(e,t){if(!kF(e))throw new kn(`Node ${t} is not an object.`);let n=e,r=ZX(n,t),o=eY(n,t),i=kF(n.params)?n.params:{};return nY({type:r,id:o,enabled:n.enabled===!1?!1:void 0,params:i})}function nY(e){for(let t of Object.keys(e))e[t]===void 0&&delete e[t];return e}var DF=\'canvas[layoutsubtree], canvas[content="drawable"]\';function gs(e=window){let t=e.CanvasRenderingContext2D?.prototype;if(!t||!("drawElementImage"in t))return null;let n=e.document.createElement("canvas");return"requestPaint"in n?"layoutSubtree"in n?"layoutsubtree":"updateElementGeometry"in n?"drawable":null:null}function em(e,t){t==="layoutsubtree"?e.setAttribute("layoutsubtree",""):e.setAttribute("content","drawable")}function tm(e,t){t==="drawable"&&e.setAttribute("drawable","")}function OF(e,t){t==="drawable"&&e.removeAttribute("drawable")}var rY="data-vfx-ref-visible",VF="[HyperFrames] composition script error:",oY={preserveDrawingBuffer:!0,antialias:!1,premultipliedAlpha:!0,alpha:!0},iY=`#version 300 es\nout vec2 v_uv;\nvoid main() {\n  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n  v_uv = p;\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}\n`,Ln=[],Vy=30,$F=0,$y=0,jF=-1,By=null,Wy=null;function Zt(e){globalThis.console.error(VF,`vfx: ${e}`)}function qF(e){globalThis.console.error(VF,`vfx-frame: ${e}`)}function HF(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(Zt(`shader failed to compile: ${e.getShaderInfoLog(r)??"(no log)"}`),e.deleteShader(r),null)):null}function sY(e,t){let n=HF(e,e.VERTEX_SHADER,iY),r=n?HF(e,e.FRAGMENT_SHADER,t):null;if(!n||!r)return null;let o=e.createProgram();return o?(e.attachShader(o,n),e.attachShader(o,r),e.linkProgram(o),e.deleteShader(n),e.deleteShader(r),e.getProgramParameter(o,e.LINK_STATUS)?o:(Zt(`program failed to link: ${e.getProgramInfoLog(o)??"(no log)"}`),e.deleteProgram(o),null)):null}var GF="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";function aY(e){let t=e.querySelector(":scope > canvas.hf-vfx-out");if(ir(t))return t.style.cssText=GF+t.style.cssText,t;let n=document.createElement("canvas");return n.className="hf-vfx-out",n.style.cssText=GF,e.appendChild(n),n}function lY(e,t,n){let r={};for(let o of n.params)o.kind!=="ref"&&(r[o.key]=e.getUniformLocation(t,`u_${o.key}`));return{size:e.getUniformLocation(t,"u_size"),t:e.getUniformLocation(t,"u_t"),fps:e.getUniformLocation(t,"u_fps"),src:e.getUniformLocation(t,"u_src"),src2:e.getUniformLocation(t,"u_src2"),hasSrc2:e.getUniformLocation(t,"u_hasSrc2"),params:r}}function uY(e,t,n,r){return r.optional?{kind:"none"}:(Zt(`${Xn(e)}: node "${t.id}" (${n.id}) needs a "${r.key}" param naming the id of the element to read as its second source.`),{kind:"error"})}function cY(e,t,n,r,o,i){let s=n.params.find(f=>f.kind==="ref");if(!s)return{kind:"none"};let a=r[s.key];if(typeof a!="string"||a==="")return uY(e,t,n,s);let l=e.ownerDocument.getElementById(a);if(!Te(l))return Zt(`${Xn(e)}: node "${t.id}" (${n.id}) names "${s.key}" element #${a}, which is not in the composition.`),{kind:"error"};if(l===e)return s.optional?{kind:"none"}:{kind:"self"};let c=i.get(l);if(c)return{kind:"source",source:c};let d=zF(l,o,`${Xn(e)}: "${s.key}" source`);return d?(i.set(l,d),{kind:"source",source:d}):{kind:"error"}}function dY(e,t,n){let r=[],o=new Map;for(let i of Gy(t)){let s=LF(i.type);if(!s)return Zt(`node "${i.id}" has unknown effect type "${i.type}"`),null;let a=sY(e,s.frag);if(!a)return Zt(`node "${i.id}" (${s.id}) has no usable program`),null;let l=PF(s.id,i.params),c=cY(n,i,s,l,e,o);if(c.kind==="error")return null;r.push({node:i,def:s,program:a,params:l,locations:lY(e,a,s),...c.kind==="source"?{ref:c.source}:{},selfRef:c.kind==="self"})}return r}function fY(e){let t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),t}function mY(e){let t=e.parentElement;if(!t||e.id==="")return null;let n=t.children;for(let r=0;r<n.length;r++){let o=n.item(r);if(ir(o)&&o.classList.contains("hf-vfx-src")&&o.getAttribute("data-vfx-for")===e.id)return o}return null}function pY(e,t){gs()==="drawable"&&(em(e,"drawable"),tm(t,"drawable"))}function zF(e,t,n){let r=mY(e),o=r??e.querySelector(":scope > canvas.hf-vfx-src"),i=ir(o)?o.querySelector(":scope > .hf-vfx-in"):null;if(!ir(o)||!Te(i)){Zt(`${n}: a capturing chain needs <canvas layoutsubtree class="hf-vfx-src"><div class="hf-vfx-in">\\u2026</div></canvas> in source: inside the element for its own pixels, or beside it with data-vfx-for="${e.id}" for the layers below it.`);return}if(o.querySelector("canvas.hf-vfx-src")||o.parentElement?.closest("canvas.hf-vfx-src")){Zt(`${n}: a capture canvas nested inside another capture canvas blocks the renderer\'s main thread in drawElementImage, so this chain is not registered. Keep each .hf-vfx-src out of every other .hf-vfx-src subtree.`);return}let s=o.getContext("2d");if(!s||typeof s.drawElementImage!="function"){Zt(`${n}: drawElementImage is unavailable, so the layer cannot be captured. In Studio, enable chrome://flags/#canvas-draw-element.`);return}return pY(o,i),{canvas:o,inner:i,ctx:s,texture:fY(t),backdrop:r!==null,visible:o.hasAttribute(rY),emptyBoxReported:!1,laidOutEmpty:po(i)===null}}function hY(e){e.out.addEventListener("webglcontextlost",t=>{t.preventDefault(),!(!Ln.includes(e)||e.contextLost)&&(e.contextLost=!0,Zt(`${Xn(e.host)}: WebGL context lost.`))})}function KF(e){Ln.some(t=>t.contextLost)&&Ln.every(t=>!t.gl.isContextLost())&&$l(e,Vy)}function gY(e){try{return IF(e.getAttribute(Hy)??"")}catch(t){let n=t instanceof kn?t.message:String(t);return Zt(`${Xn(e)}: ${n}`),null}}function bY(e){let t=gY(e);if(!t)return null;let n=aY(e),r=n.getContext("webgl2",oY);if(!r)return Zt(`${Xn(e)}: WebGL2 is unavailable, so the chain cannot paint.`),n.remove(),null;let o=dY(r,t,e);if(!o)return n.remove(),null;let i=FF(t),s=i==="none"?void 0:zF(e,r,Xn(e));if(i!=="none"&&!s)return n.remove(),null;let a=s?.backdrop?"backdrop":i,l={host:e,chain:t,capture:a,out:n,gl:r,passes:o,src:s,contextLost:!1};return hY(l),l}function jy(e){let t=getComputedStyle(e);return t.display!=="none"&&t.visibility!=="hidden"}function XF(e){if(getComputedStyle(e.inner).visibility==="hidden")return!1;for(let t=e.inner;t;t=t.parentElement)if(getComputedStyle(t).display==="none")return!1;return!0}function Xn(e){return e.id?`#${e.id}`:`<${e.tagName.toLowerCase()}>`}function bs(e){let t=e.src?[e.src]:[];for(let n of e.passes)n.ref&&!t.includes(n.ref)&&t.push(n.ref);return t}function qy(e){return e.src?.backdrop===!0}function Vl(e){let t=[];for(let n of e.passes)n.ref?.visible&&!t.includes(n.ref)&&t.push(n.ref);return t}function yY(){for(let e of Ln){let{gl:t}=e;for(let n of e.passes)t.deleteProgram(n.program);for(let n of bs(e))t.deleteTexture(n.texture);if(e.ping){for(let n of e.ping.textures)t.deleteTexture(n);for(let n of e.ping.framebuffers)t.deleteFramebuffer(n)}}}function $l(e,t){yY(),Ln=[],Vy=Number.isFinite(t)&&t>0?t:30;let n=e.querySelectorAll(`[${Hy}]`);for(let r of n){if(!Te(r))continue;let o=bY(r);o&&Ln.push(o)}return Ln}function po(e){let t=typeof window>"u"?1:window.devicePixelRatio||1,n=Math.round(e.offsetWidth*t),r=Math.round(e.offsetHeight*t);return n>0&&r>0?{width:n,height:r}:null}function BF(e,t,n){let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,n,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let o=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),[r,o]}function EY(e,t,n){let r=e.ping;if(r&&r.width===t&&r.height===n)return r;let{gl:o}=e;if(r){for(let l of r.textures)o.deleteTexture(l);for(let l of r.framebuffers)o.deleteFramebuffer(l)}let i=BF(o,t,n),s=BF(o,t,n),a={textures:[i[0],s[0]],framebuffers:[i[1],s[1]],width:t,height:n};return e.ping=a,a}function SY(e,t,n){if(e.kind==="ref")return null;if(e.kind==="number"&&e.animatable){let o=n.getPropertyValue(`--vfx-${t.node.id}-${e.key}`).trim(),i=o===""?Number.NaN:Number.parseFloat(o);if(Number.isFinite(i))return Math.min(e.max,Math.max(e.min,i))}let r=t.params[e.key];return typeof r=="boolean"?r?1:0:typeof r=="number"?r:0}function xY(e,t,n,r,o,i){let{gl:s}=e,{locations:a}=t;s.uniform2f(a.size,o,i),s.uniform1f(a.t,r),s.uniform1f(a.fps,Vy),s.uniform1f(a.hasSrc2,t.ref||t.selfRef?1:0);for(let l of t.def.params){let c=SY(l,t,n);c!==null&&s.uniform1f(a.params[l.key]??null,c)}}function vY(e,t,n){return e===t||!n?null:n.framebuffers[e%2]??null}function wY(e,t,n){return t===0?e.src?.texture??null:n?.textures[(t-1)%2]??null}function AY(e,t,n,r){let{gl:o}=e,i=e.passes[t];o.bindFramebuffer(o.FRAMEBUFFER,vY(t,n,r));let s=wY(e,t,r);s&&WF(o,i.locations.src,s,0),i.ref?(WF(o,i.locations.src2,i.ref.texture,1),o.activeTexture(o.TEXTURE0)):i.selfRef&&s&&o.uniform1i(i.locations.src2,0)}function WF(e,t,n,r){e.activeTexture(r===0?e.TEXTURE0:e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,n),e.uniform1i(t,r)}function zy(e,t){let n=po(e.host);if(!n)return;let{gl:r,out:o,passes:i}=e;o.width!==n.width&&(o.width=n.width),o.height!==n.height&&(o.height=n.height);let s=i.length>1?EY(e,n.width,n.height):null,a=getComputedStyle(e.host),l=i.length-1;for(let c=0;c<=l;c++){let d=i[c];r.useProgram(d.program),AY(e,c,l,s),r.viewport(0,0,n.width,n.height),xY(e,d,a,t,n.width,n.height),r.drawArrays(r.TRIANGLES,0,3)}}function YF(e,t){e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.texture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t.canvas),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0)}var TY={upload:!0,keepBitmap:!1},_Y={upload:!1,keepBitmap:!0},RY={upload:!0,keepBitmap:!0},MY={upload:!1,keepBitmap:!0};function JF(e,t){e.canvas.width!==t.width&&(e.canvas.width=t.width),e.canvas.height!==t.height&&(e.canvas.height=t.height)}function UF(e,t,n,r){return JF(t,n),t.ctx.clearRect(0,0,n.width,n.height),r.upload&&YF(e.gl,t),!0}function Ky(e,t,n,r,o){if(!XF(t))return UF(e,t,n,o);if(po(t.inner)===null)return t.emptyBoxReported||(t.emptyBoxReported=!0,qF(`${Xn(e.host)}: the .hf-vfx-in wrapper measures 0\\xD70, so its capture would be empty. Inside a layoutsubtree canvas an inset or percentage box has no size, so the wrapper must state an explicit width and height in px.`)),UF(e,t,n,o);JF(t,n),t.ctx.clearRect(0,0,n.width,n.height);try{t.ctx.drawElementImage(t.inner,0,0,n.width,n.height)}catch(i){return r||Zt(`${Xn(e.host)}: drawElementImage failed: ${i.message} In Studio, enable chrome://flags/#canvas-draw-element.`),!1}return o.upload&&YF(e.gl,t),o.keepBitmap||t.ctx.clearRect(0,0,n.width,n.height),!0}function QF(e,t){return e.visible?po(e.inner)??t:t}function ZF(e,t=!1){let n=po(e.host),r=bs(e);if(!n||r.length===0)return!1;let o=!0;for(let i of r){let s=i.visible?RY:TY;Ky(e,i,QF(i,n),t,s)||(o=!1)}return o}function eI(e,t=!1){let n=e.src;if(!n)return!1;let r=po(e.host)??po(n.inner);return r?Ky(e,n,r,t,_Y):!1}function Uy(e,t=!1){let n=!0;for(let r of Vl(e)){let o=QF(r,{width:0,height:0});Ky(e,r,o,t,MY)||(n=!1)}return n}function CY(e){let t=!1;return qy(e)&&eI(e)&&(t=!0),Vl(e).length>0&&Uy(e)&&(t=!0),t}function kY(){let e=!1;for(let t of Ln)if(!t.contextLost&&bs(t).length!==0){if(!jy(t.host)){CY(t)&&(e=!0);continue}ZF(t)&&(zy(t,$F),e=!0)}return jF=$y,window.__hf_page_composite_pending=!1,e}function LY(){let e=window,t=e.__hf_page_composite_resolve;t!==By&&(Wy=typeof t=="function"?t:null,By=()=>{let n=Wy?Wy():!1;return kY()||n},e.__hf_page_composite_resolve=By),e.__hf_page_composite_pending=!0}var tI=2e3;function PY(e){return new Promise(t=>{let n=!1,r=s=>{n||(n=!0,fe(i),e.removeEventListener("paint",o),t(s))},o=()=>r("painted"),i=he(()=>r("timeout"),tI);e.addEventListener("paint",o,{once:!0});try{e.requestPaint?.()}catch{}if(typeof requestAnimationFrame!="function"){r("painted");return}requestAnimationFrame(()=>requestAnimationFrame(()=>r("painted")))})}async function NY(e,t){return(await Promise.all(t.map(r=>PY(r.canvas)))).includes("timeout")?(qF(`${Xn(e.host)}: no paint arrived within ${tI}ms, so this frame\'s capture was skipped (a BeginFrame-controlled compositor without a tick for this frame is a known cause).`),!1):!0}function FY(e){return jy(e.host)?"paint":qy(e)?"passThrough":"refOnly"}function IY(e,t){return(t==="passThrough"?[...e.src?[e.src]:[],...Vl(e)]:t==="refOnly"?Vl(e):bs(e)).filter(XF)}function DY(e,t){return t!==$y||jF===t?!1:Ln.includes(e)&&!e.contextLost}async function OY(e,t,n,r){let o=FY(e);if(await NY(e,IY(e,o))&&DY(e,n)){if(o==="passThrough"){eI(e,r),Uy(e,r);return}if(o==="refOnly"){Uy(e,r);return}ZF(e,r)&&zy(e,t)}}async function HY(e,t,n,r){await Promise.all(e.map(o=>OY(o,t,n,r)))}function GY(){for(let e of Ln.flatMap(bs)){let t=po(e.inner)===null;e.laidOutEmpty&&!t&&e.canvas.insertBefore(e.inner,e.inner.nextSibling),e.laidOutEmpty=t}}function nm(e,t){$F=e;let n=++$y;GY();let r=[];for(let o of Ln)if(!o.contextLost){if(!jy(o.host)){(qy(o)||Vl(o).length>0)&&r.push(o);continue}bs(o).length>0?r.push(o):zy(o,e)}r.length!==0&&(t?.engineMode&&LY(),ot(HY(r,e,n,t?.engineMode===!0),"vfx"))}function nI(e){let t=null,n=o=>o.preventDefault(),r=()=>{t===null&&(t=requestAnimationFrame(()=>{t=null,e()}))};return document.addEventListener("webglcontextlost",n,!0),document.addEventListener("webglcontextrestored",r,!0),()=>{document.removeEventListener("webglcontextlost",n,!0),document.removeEventListener("webglcontextrestored",r,!0),t!==null&&cancelAnimationFrame(t),t=null}}function Jy(e=window){let t=/Chrome\\/(\\d+)/.exec(e.navigator.userAgent);return t?.[1]?Number(t[1]):null}var BY=(e,t)=>t.backface,WY=(e,t)=>Array.from(e.ownerDocument.querySelectorAll("canvas")).some(t.isAccelerated),UY=/^matrix\\(\\s*1,\\s*0,\\s*0,\\s*1,\\s*0,\\s*0\\s*\\)$|^matrix3d\\(\\s*1,\\s*0,\\s*0,\\s*0,\\s*0,\\s*1,\\s*0,\\s*0,\\s*0,\\s*0,\\s*1,\\s*0,\\s*0,\\s*0,\\s*0,\\s*1\\s*\\)$/,Xy=(e,t)=>!!e&&e!=="none"&&!e.split(/\\s+/).every(n=>parseFloat(n)===t),VY=e=>{let t=getComputedStyle(e),n=t.transform.trim();return Xy(t.scale,1)||Xy(t.rotate,0)||Xy(t.translate,0)?!0:n!=="none"&&n!==""&&!UY.test(n)},$Y=e=>{let t=getComputedStyle(e).mixBlendMode;return!!t&&t!=="normal"},jY=e=>Number.parseFloat(getComputedStyle(e).opacity)<1,qY=e=>e.querySelector("iframe, object, embed")!==null||Array.from(e.querySelectorAll("*")).some(t=>t.localName.includes("-")&&customElements.get(t.localName)!==void 0),zY=[{code:"nested-capture-canvas",reason:"the composition already uses html-in-canvas",detect:e=>e.querySelector(DF)!==null},{code:"accelerated-canvas",reason:"the composition draws a WebGL/WebGPU canvas, which html-in-canvas captures frozen",detect:WY},{code:"backface-visibility",reason:"backface-visibility: hidden inside a 3D transform is drawn mirrored by html-in-canvas",detect:BY},{code:"iframe-in-root",reason:"the composition contains an <iframe>, <object>, <embed> or custom element, which is re-initialised when blur wraps the root",detect:qY},{code:"root-transform",reason:"html-in-canvas can ignore a transform on the composition root",detect:VY},{code:"root-opacity",reason:"html-in-canvas can ignore the composition root\'s own opacity",detect:jY},{code:"root-blend-mode",reason:"html-in-canvas can ignore the composition root\'s own mix-blend-mode",detect:$Y}];function rm(e,t){let n=zY.find(r=>r.detect(e,t));return n?{code:n.code,reason:n.reason}:null}var rI=/perspective\\(|rotate3d\\(|rotate[XY]\\(|matrix3d\\(/;function oI(e){return e.getPropertyValue("backface-visibility")==="hidden"||e.getPropertyValue("-webkit-backface-visibility")==="hidden"}var KY=e=>!/^(none|-?[\\d.]+[a-z]+)?$/.test(e.rotate??"")||(e.translate??"").trim().split(/\\s+/).length>2;function XY(e,t){return rI.test(t.transform)||rI.test(e.style.transform)||KY(t)}function YY(e,t){for(let n=e;n;n=n.parentElement){let r=getComputedStyle(n);if(r.transformStyle==="preserve-3d"||XY(n,r)||n!==e&&r.perspective!=="none"&&r.perspective!=="")return!0;if(n===t)break}return!1}var JY=16,Qy="@keyframes ";function QY(e){let t=[],n=0,r=0;for(let o=0;o<e.length;o++){let i=e.charAt(o);i==="("||i==="["?n++:i===")"||i==="]"?n--:i===","&&n===0&&(t.push(e.slice(r,o).trim()),r=o+1)}return t.push(e.slice(r).trim()),t}function ZY(e,t){if(t===null)return e;let n=`:is(${t})`;return QY(e).map(r=>r.includes("&")?r.replaceAll("&",n):`${n} ${r}`).join(", ")}function*Yy(e,t,n,r){if(!(r>JY))for(let o of Array.from(e))yield*tJ(o,t,n,r)}function eJ(e,t){let n="style"in e?e.style:null;return t!==null&&n instanceof CSSStyleDeclaration?{selector:t,style:n}:null}function*tJ(e,t,n,r){if(e instanceof CSSStyleRule){let i=ZY(e.selectorText,t);yield{selector:i,style:e.style},yield*Yy(e.cssRules,i,n,r+1);return}if(e instanceof CSSImportRule){e.styleSheet&&(yield*iI(e.styleSheet,n,r+1));return}let o=eJ(e,t);if(o)yield o;else if("cssRules"in e&&e.cssRules instanceof CSSRuleList){let i=e instanceof CSSKeyframesRule?Qy+e.name:t;yield*Yy(e.cssRules,i,n,r+1)}}function nJ(e){try{return e.cssRules}catch{return null}}function*iI(e,t,n){let r=t.has(e)?null:nJ(e);t.add(e),r&&(yield*Yy(r,null,t,n))}function rJ(e,t){try{let n=Array.from(e.querySelectorAll(t));return e.matches(t)?[e,...n]:n}catch{return[]}}function oJ(e){return(document.getAnimations?.()??[]).flatMap(({effect:t})=>{if(!(t instanceof KeyframeEffect))return[];let n=t.target;return t.getKeyframes().some(o=>o.backfaceVisibility==="hidden")&&n instanceof HTMLElement&&e.contains(n)?[n]:[]})}function iJ(e,t){return t.length===0?[]:[e,...e.querySelectorAll("*")].filter(n=>getComputedStyle(n).animationName.split(", ").some(r=>t.includes(Qy+r)))}function sJ(){let e=new Set,t=[...Array.from(document.styleSheets),...document.adoptedStyleSheets??[]],n=[];for(let r of t)for(let o of iI(r,e,0))oI(o.style)&&n.push(o.selector);return n}function aJ(e,t){let n=t.filter(o=>o.startsWith(Qy)),r=new Set([...e.querySelectorAll(\'[style*="backface"]\'),...oJ(e),...iJ(e,n)]);for(let o of t)for(let i of rJ(e,o))r.add(i);return r}function sI(e){let t=sJ(),n=new Set,r=()=>{for(let o of n)if(oI(getComputedStyle(o))&&YY(o,e))return!0;return!1};return{scan:()=>(n=new Set([...n,...aJ(e,t)]),r()),recheck:r}}function aI(e){return sI(e).scan()}var lJ=10;function lI(e,t){let n=sI(e),r=null;return{sample:(o,i,s)=>{if(r)return;let a=o%lJ===0||o===i,l=rm(e,{isAccelerated:t,backface:a&&n.scan()});l&&(r={...l,reason:`${l.reason} (first seen at t=${s.toFixed(1)}s)`})},result:()=>r,facesNow:n.recheck}}var uI="__HF_PAGE_MOTION_BLUR_OFF__",cI="__HF_DEVICE_SCALE_FACTOR__";function dI(e=window){return gs(e)!==null}var uJ="__hfAcceleratedCanvases";function fI(){let e="__hfAcceleratedCanvases",t=Reflect.get(window,e),n=t instanceof WeakSet?t:new WeakSet;n!==t&&Object.defineProperty(window,e,{value:n});let r=["webgl","webgl2","experimental-webgl","webgpu"],o=(s,a)=>{let l=HTMLCanvasElement.prototype,c=Reflect.get(l,s);if(typeof c!="function"||"__hfAccelTracked"in c)return;let d=function(...f){let m=Reflect.apply(c,this,f);return a(this,f,m),m};Object.defineProperty(d,"__hfAccelTracked",{value:!0}),Object.defineProperty(l,s,{value:d,writable:!0,configurable:!0})},i=s=>{let a=s.ownerDocument?.defaultView,l=a?Reflect.get(a,e):void 0;return l&&typeof l.add=="function"?l:n};o("getContext",(s,a,l)=>{l&&r.includes(String(a[0]))&&i(s).add(s)}),o("transferControlToOffscreen",s=>{i(s).add(s)})}function om(e){let t=Reflect.get(window,uJ);return t instanceof WeakSet&&t.has(e)}var ys={a:1,b:0,c:0,d:1,e:0,f:0};function im(e,t){return{a:e.a*t.a+e.c*t.b,b:e.b*t.a+e.d*t.b,c:e.a*t.c+e.c*t.d,d:e.b*t.c+e.d*t.d,e:e.a*t.e+e.c*t.f+e.e,f:e.b*t.e+e.d*t.f+e.f}}function jl(e,t,n){return im(e,{a:1,b:0,c:0,d:1,e:t,f:n})}function ql(e){let t=e.a*e.d-e.b*e.c;return!Number.isFinite(t)||Math.abs(t)<1e-12?null:{a:e.d/t,b:-e.b/t,c:-e.c/t,d:e.a/t,e:(e.c*e.f-e.d*e.e)/t,f:(e.b*e.e-e.a*e.f)/t}}function cJ(e,t,n){return[[e.e,e.f],[e.a*t+e.e,e.b*t+e.f],[e.c*n+e.e,e.d*n+e.f],[e.a*t+e.c*n+e.e,e.b*t+e.d*n+e.f]]}function dJ(e,t,n){let r=mI(e),o=mI(t),i=o.angle-r.angle;i>Math.PI?i-=2*Math.PI:i<-Math.PI&&(i+=2*Math.PI);let s=(a,l)=>a+(l-a)*n;return fJ({angle:r.angle+i*n,sx:s(r.sx,o.sx),sy:s(r.sy,o.sy),shear:s(r.shear,o.shear),e:s(e.e,t.e),f:s(e.f,t.f)})}function mI(e){let t=Math.hypot(e.a,e.b);return t<1e-12?{angle:0,sx:0,sy:e.d,shear:e.c,e:e.e,f:e.f}:{angle:Math.atan2(e.b,e.a),sx:t,sy:(e.a*e.d-e.b*e.c)/t,shear:(e.a*e.c+e.b*e.d)/t,e:e.e,f:e.f}}function fJ(e){let t=Math.cos(e.angle),n=Math.sin(e.angle);return{a:e.sx*t,b:e.sx*n,c:e.shear*t-e.sy*n,d:e.shear*n+e.sy*t,e:e.e,f:e.f}}function sm(e,t){if(e.length===0)return[];if(e.length===1)return Array.from({length:t},()=>e[0]);let n=e.length-1;return Array.from({length:t},(r,o)=>{let i=(o+.5)/t*n,s=Math.min(n-1,Math.floor(i));return dJ(e[s],e[s+1],i-s)})}function am(e,t,n,r,o){let i=1/0,s=1/0,a=-1/0,l=-1/0,c=0,d=null;for(let S of e){let v=cJ(S,t,n);for(let[A,x]of v)i=Math.min(i,A),s=Math.min(s,x),a=Math.max(a,A),l=Math.max(l,x);if(d){let A=0;for(let x=0;x<4;x++){let[C,O]=d[x],[P,M]=v[x];A=Math.max(A,Math.hypot(P-C,M-O))}c+=A}d=v}let f=Math.max(0,Math.floor(i)-2),m=Math.max(0,Math.floor(s)-2),g=Math.min(r,Math.ceil(a)+2),E=Math.min(o,Math.ceil(l)+2),b=g>f&&E>m?{x:f,y:m,w:g-f,h:E-m}:null;return{travel:c,rect:b}}function gI(e){let t=Math.floor(255/e),n=255-t*e;return Array.from({length:e},(r,o)=>(t+Math.floor((o+1)*n/e)-Math.floor(o*n/e))/255)}var mJ=16;function bI(e,t,n,r,o,i=2,s=128,a=32){let{travel:l}=am(sm(e,mJ),t,n,r,o);return sm(e,Math.min(s,Math.max(a,Math.ceil(l/i))))}function yI(e,t,n=1.5){let r=Math.min(e.length,Math.max(2,Math.ceil(t/n)));return r>=e.length?e:Array.from({length:r},(o,i)=>{let s=Math.round((i+.5)/r*e.length-.5);return e[s]})}function lm(e,t){let n=new Map,r=new Map,o=new Map,i=l=>{if(!t.has(l)&&n.has(l))return n.get(l)??null;let d=getComputedStyle(l),f=EI([gJ(d,l.offsetWidth,l.offsetHeight),bJ(d.transform)]),m=null;if(f){let[g=0,E=0]=d.transformOrigin.split(" ").map(b=>parseFloat(b)||0);m=jl(im(jl(ys,g,E),f),-g,-E)}return t.has(l)||n.set(l,m),m},s=l=>{if(!l||l===e||!hI(l))return[0,0];let c=r.get(l);if(!c){let d=l.offsetParent,[f,m]=s(d);c=[f+l.offsetLeft+(d?.clientLeft??0),m+l.offsetTop+(d?.clientTop??0)],r.set(l,c)}return c},a=l=>{if(!l||l===e||!hI(l))return ys;let c=o.get(l);if(!c){let d=l.parentElement,[f,m]=s(l),[g,E]=s(d),[b,S]=pJ(d);c=jl(a(d),f-g-b,m-E-S);let v=i(l);v&&(c=im(c,v)),o.set(l,c)}return c};return{pose:a,reset(){r=new Map,o=new Map}}}function pJ(e){return e?[e.scrollLeft,e.scrollTop]:[0,0]}function EI(e){let t=null;for(let n of e)n&&(t=t?im(t,n):n);return t}var Zy=e=>e.trim().split(/\\s+(?![^(]*\\))/);function pI(e,t){let n=0;for(let r of e.matchAll(/([+-]?\\s*[\\d.]+(?:e[+-]?\\d+)?)(px|%)?/g)){let o=Number(r[1]?.replace(/\\s/g,""));n+=r[2]==="%"?o/100*t:o}return n}var hJ={deg:Math.PI/180,rad:1,grad:Math.PI/200,turn:2*Math.PI};function gJ(e,t,n){let r=e.translate??"none",o=e.rotate??"none",i=e.scale??"none",s=[];if(r!=="none"){let[l="0",c="0"]=Zy(r);s.push({...ys,e:pI(l,t),f:pI(c,n)})}let a=/^(-?[\\d.]+)(deg|rad|grad|turn)$/.exec(o);if(a){let l=Number(a[1])*(hJ[a[2]??"deg"]??0);s.push({a:Math.cos(l),b:Math.sin(l),c:-Math.sin(l),d:Math.cos(l),e:0,f:0})}if(i!=="none"){let[l=1,c=l]=Zy(i).map(Number);s.push({...ys,a:l,d:c})}return EI(s)}function SI(e){let t=e.translate??"none",n=e.rotate??"none";return t!=="none"&&Zy(t).length>2||!/^(none|-?[\\d.]+[a-z]+)$/.test(n)}function bJ(e){let t=/^matrix(3d)?\\(([^)]*)\\)$/.exec(e.trim());if(!t)return null;let n=(t[2]??"").split(",").map(Number);if(n.some(d=>!Number.isFinite(d)))return null;let r=t[1]?[0,1,4,5,12,13]:[0,1,2,3,4,5];if(n.length!==(t[1]?16:6))return null;let[o=1,i=0,s=0,a=1,l=0,c=0]=r.map(d=>n[d]??0);return{a:o,b:i,c:s,d:a,e:l,f:c}}function hI(e){return typeof e.offsetLeft=="number"}function xI(e,t){let n=new OffscreenCanvas(e,t),r=null;try{r=n.getContext("2d",{colorType:"float16"})}catch{r=null}if(r=r??n.getContext("2d"),!r)throw new Error("capture motion blur: no 2D context for the accumulation buffer");return{canvas:n,ctx:r}}function yJ(e,t,n){let{travel:r,rect:o}=am(e.taps,e.w,e.h,t,n);return o!==null&&r>=1}function eE(e,t,n=1){let r=Math.max(1,Math.round(e*n)),o=Math.max(1,Math.round(t*n)),i=xI(r,o),s=[],a=e*t*4,l=(g,E,b)=>{let S=Math.ceil(E*n),v=Math.ceil(b*n),A=s[g];return(!A||A.canvas.width<S||A.canvas.height<v)&&(A=xI(Math.max(S,A?.canvas.width??1),Math.max(v,A?.canvas.height??1)),s[g]=A),A};function c(g){return g.map(E=>ql(E.now)!==null&&E.w*E.h<=a&&yJ(E,e,t))}function d(g,E,b){E.forEach((S,v)=>{let A=ql(S.now);if(!b[v]||!A)return;let{w:x,h:C}=S,O=l(v,x,C).ctx;O.setTransform(1,0,0,1,0,0),O.globalCompositeOperation="source-over",O.globalAlpha=1,O.clearRect(0,0,Math.ceil(x*n),Math.ceil(C*n)),O.setTransform(n*A.a,n*A.b,n*A.c,n*A.d,n*A.e,n*A.f),O.drawImage(g,0,0,e,t)})}function f(g,E,b){let{w:S,h:v}=E,{travel:A,rect:x}=am(E.taps,S,v,e,t);if(!x)return 0;let C=yI(E.taps,A),O=Math.max(0,Math.floor(x.x*n)),P=Math.max(0,Math.floor(x.y*n)),M=Math.min(r,Math.ceil((x.x+x.w)*n))-O,N=Math.min(o,Math.ceil((x.y+x.h)*n))-P;if(M<=0||N<=0)return 0;let R=i.ctx;R.setTransform(1,0,0,1,0,0),R.globalCompositeOperation="source-over",R.globalAlpha=1,R.clearRect(O,P,M,N),R.globalCompositeOperation="lighter";let H=gI(C.length);return C.forEach((W,Z)=>{R.globalAlpha=H[Z]??0,R.setTransform(n*W.a,n*W.b,n*W.c,n*W.d,n*W.e,n*W.f),R.drawImage(b.canvas,0,0,S*n,v*n,0,0,S,v)}),g.drawImage(i.canvas,O,P,M,N,O,P,M,N),C.length}function m(g,E,b,S){E.setTransform(1,0,0,1,0,0),E.globalAlpha=1,E.globalCompositeOperation="copy",E.drawImage(g,0,0),E.globalCompositeOperation="source-over";let v={blurred:0,taps:0};return b.forEach((A,x)=>{let C=s[x];if(!S[x]||!C)return;let O=f(E,A,C);O>0&&(v.blurred++,v.taps+=O)}),v}return{plan:c,crop:d,draw:m}}var Es={enable:"data-motion-blur",shutter:"data-motion-blur-shutter",phase:"data-motion-blur-phase",samples:"data-motion-blur-samples",events:"data-motion-blur-events",tier:"data-motion-blur-tier"},EJ={shutterDeg:{min:0,max:720,default:240},phaseDeg:{min:-360,max:360},samples:{min:2,max:64}},tE=(e,t,n)=>Math.min(n,Math.max(t,e));function nE(e){if(e===null||e.trim()==="")return null;let t=Number(e);return Number.isFinite(t)?t:null}function vI(e){let t=nE(e(Es.shutter)),n=nE(e(Es.phase)),r=nE(e(Es.samples)),o=e(Es.tier),{shutterDeg:i,phaseDeg:s,samples:a}=EJ;return{enabled:e(Es.enable)==="on",shutterDeg:tE(t??i.default,i.min,i.max),phaseDeg:n===null?null:tE(n,s.min,s.max),samples:r===null?null:Math.round(tE(r,a.min,a.max)),events:e(Es.events)==="on",tier:o==="capture"||o==="filter"?o:"auto"}}var SJ=256,xJ=64,vJ=/(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\([^)]*\\)/g;function TI(e){return[...e.replace(vJ," ").matchAll(/-?\\d*\\.?\\d+(?=px|\\s|$)/g)].map(t=>Number(t[0]))}function wJ(e){let t=[],n=0,r=0;for(let o=0;o<e.length;o++){let i=e[o];i==="("?n++:i===")"?n--:i===","&&n===0&&(t.push(e.slice(r,o)),r=o+1)}return t.push(e.slice(r)),t}function wI(e){return!e||e==="none"?0:Math.max(0,...wJ(e).filter(t=>!/\\binset\\b/.test(t)).map(t=>{let[n=0,r=0,o=0,i=0]=TI(t);return Math.max(Math.abs(n),Math.abs(r))+o+Math.max(0,i)}))}function AJ(e){if(!e||e==="none")return 0;let t=0;for(let n of e.matchAll(/drop-shadow\\(((?:[^()]|\\([^)]*\\))*)\\)/g)){let[r=0,o=0,i=0]=TI(n[1]??"");t=Math.max(t,Math.max(Math.abs(r),Math.abs(o))+i*1.5)}for(let n of e.matchAll(/(?<!-)blur\\(\\s*([\\d.]+)px\\s*\\)/g))t=Math.max(t,Number(n[1])*3);return t}function AI(e){let t=getComputedStyle(e),n=t.outlineStyle!=="none"?parseFloat(t.outlineWidth)+parseFloat(t.outlineOffset):0;return Math.max(wI(t.boxShadow),wI(t.textShadow),AJ(t.filter),Number.isFinite(n)?Math.max(0,n):0)}function _I(e){let t=AI(e),n=document.createTreeWalker(e,NodeFilter.SHOW_ELEMENT);for(let r=0;r<xJ&&n.nextNode();r++){let o=n.currentNode;Te(o)&&(t=Math.max(t,AI(o)))}return Math.min(SJ,Math.ceil(t))}var RI=2,TJ=.5,_J=240,RJ=new Set(["transform","translate","rotate","scale","left","top","right","bottom"]),oE=e=>e.getAttribute("style")??"";function MJ(e,t){for(let n=e;n&&n!==t;n=n.parentElement)if(n.getAttribute("data-motion-blur")==="off")return!0;return!1}function CJ(e,t){for(let n=e;n&&n!==t;n=n.parentElement){let r=getComputedStyle(n);if(r.transform.startsWith("matrix3d")||r.transformStyle==="preserve-3d"||r.perspective!=="none"||(r.offsetPath??"none")!=="none"||SI(r))return!0}return!1}function kJ(e){let t=new Set;if(typeof document.getAnimations!="function")return t;for(let n of document.getAnimations()){let r=n.effect,o=r?.target;if(!Te(o)||!e.contains(o))continue;(typeof r?.getKeyframes=="function"?r.getKeyframes():[]).some(s=>Object.keys(s).some(a=>RJ.has(a)))&&t.add(o)}return t}function LJ(e){let t=/^rgba\\(.*,\\s*([\\d.]+)\\)$/.exec(e)??/\\/\\s*([\\d.]+)(%?)\\s*\\)$/.exec(e);return t?t[2]?Number(t[1])/100:Number(t[1]):1}var PJ=e=>e.tagName==="IMG"||e.tagName==="CANVAS",zl=32;function NJ(e){if("naturalWidth"in e&&!(e.complete&&e.naturalWidth>0))return!0;try{let t=e.ownerDocument.createElement("canvas");t.width=t.height=zl;let n=t.getContext("2d",{willReadFrequently:!0});if(!n)return!0;n.imageSmoothingQuality="high",n.drawImage(e,0,0,zl,zl);let{data:r}=n.getImageData(0,0,zl,zl);for(let o=3;o<r.length;o+=4)if((r[o]??0)<255)return!0;return!1}catch{return!0}}function FJ(e,t,n){let r=1;for(let o=e;o&&o!==t;o=o.parentElement)r*=parseFloat(getComputedStyle(o).opacity);return r<.05?!1:r<.99?!0:PJ(e)?(n.has(e)||n.set(e,NJ(e)),n.get(e)===!0):!/^(VIDEO|PICTURE)$/.test(e.tagName)&&IJ(e)}function IJ(e){let t=getComputedStyle(e);return LJ(t.backgroundColor)>=.99?!1:t.backgroundImage==="none"?!0:[...t.backgroundImage.matchAll(/rgba\\([^)]*,\\s*([\\d.]+)\\)/g)].some(n=>Number(n[1])<.99)}function MI(e,t){return!e||!t||!e.width||!t.width?0:Math.max(Math.abs(e.left-t.left),Math.abs(e.top-t.top),Math.abs(e.right-t.right),Math.abs(e.bottom-t.bottom))}function DJ(e,t){let n=e.map(oE);e.forEach((o,i)=>o.setAttribute("style",t[i]??""));let r=e.map(o=>o.getBoundingClientRect());return e.forEach((o,i)=>o.setAttribute("style",n[i]??"")),r}function rE({scene:e,durationSeconds:t,fps:n,seek:r,onStep:o,onFast:i,onStepBoxes:s}){r(0);let a=[...e.querySelectorAll("*")].filter(Te),l=new Set(kJ(e)),c=a.map(oE),d=a.map(R=>R.getBoundingClientRect()),f=Math.max(1,Math.round(t*n)),m=Math.min(f,_J),g=f/m,E=new Set,b=new Set,S=new Map,v=R=>{S.set(R,Math.max(S.get(R)??0,_I(R)))},A=new Set,x=new Map,C=e.getBoundingClientRect(),O=C.width*C.height*TJ,P=[];for(let R=0;R<=m;R++){R>0&&r(R/m*t),o?.(R,m);let H=[],W=[];a.forEach((X,B)=>{!l.has(X)&&oE(X)===c[B]||(l.has(X)||W.push(B),l.add(X),H[B]=X.getBoundingClientRect())}),s?.(R,H);let Z=W.filter(X=>MI(d[X],H[X])/g>=RI),te=DJ(Z.map(X=>a[X]),Z.map(X=>c[X]??""));if(Z.forEach((X,B)=>{P[X]=te[B]}),H.forEach((X,B)=>{let $=a[B];!$||MI(P[B],X)/g<RI||(E.has($)||v($),E.add($),X&&O>0&&X.width*X.height>=O&&FJ($,e,x)&&A.add($))}),i?.(R,m,E),R%10===0||R===m)for(let X of E)CJ(X,e)&&b.add(X),v(X);P=H}let M=a.filter(R=>E.has(R)&&!b.has(R)&&!A.has(R)&&!MJ(R,e));return{movers:M.filter(R=>!M.some(H=>H!==R&&H.contains(R))),dynamic:l,pads:S}}function CI(e){let t=2166136261,n=r=>{t=Math.imul(t^r,16777619)};return e.forEach((r,o)=>{if(r)for(let i of[o,r.left,r.top,r.width,r.height])n(Math.round(i*64))}),t}function Ss(e,t,n){let r=t?e.muteCallbacks?.():void 0;try{return n()}finally{r?.()}}function um({seek:e,events:t,onStep:n,onFast:r,...o}){let i=d=>e(d,!0),s=()=>e(0,!1);if(!t)return{...rE({...o,seek:i,onStep:n,onFast:r}),readEvents:!1};let a=[],l=rE({...o,seek:d=>e(d,!1),onStep:n,onFast:r,onStepBoxes:(d,f)=>{a[d]=CI(f)}}),c=!1;return rE({...o,seek:i,onStepBoxes:(d,f)=>{c||(c=CI(f)!==a[d])}}),s(),{...l,readEvents:c}}function kI(){return{canvas2d:0,webgl:0,video:0,iframe:0,customElement:0,svgClip:0,mask:0,scrollContainer:0,threeD:0,overflowingMover:0,frontOfMover:0,blendMode:0,fixedInMover:0,pseudoOutside:0}}var fm=256;function OJ(e,t,n){let r=t.getBoundingClientRect(),o=n>0&&r.width>0?r.width/n:1;return ql({a:e.a*o,b:e.b*o,c:e.c*o,d:e.d*o,e:r.left+e.e*o,f:r.top+e.f*o})}var cm=.5,iE=(e,t)=>e.left>=t.left-cm&&e.top>=t.top-cm&&e.right<=t.right+cm&&e.bottom<=t.bottom+cm;function HJ(e,t,n){for(let[r,o]of[[n.left,n.top],[n.right,n.top],[n.left,n.bottom],[n.right,n.bottom]]){let i=t.a*r+t.c*o+t.e,s=t.b*r+t.d*o+t.f;e[0]=Math.min(e[0],i),e[1]=Math.min(e[1],s),e[2]=Math.max(e[2],i),e[3]=Math.max(e[3],s)}}function mm(e){let t=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_ELEMENT);for(let n=0;n<fm&&t.nextNode();n++)if(getComputedStyle(t.currentNode).position==="fixed")return!0;return!1}var GJ=new Set(["absolute","fixed"]),BJ=new Set(["none","normal"]);function dm(e,t){let n=getComputedStyle(e,t);if(BJ.has(n.content)||!GJ.has(n.position))return null;let r=parseFloat(n.left)+e.clientLeft,o=parseFloat(n.top)+e.clientTop,i=parseFloat(n.width),s=parseFloat(n.height);return[r,o,i,s].every(Number.isFinite)?[r,o,r+i,o+s]:null}function LI(e,t){t&&(e[0]=Math.min(e[0],t[0]),e[1]=Math.min(e[1],t[1]),e[2]=Math.max(e[2],t[2]),e[3]=Math.max(e[3],t[3]))}function PI(e,t,n,r){let o=[0,0,e.offsetWidth,e.offsetHeight];LI(o,dm(e,"::before")),LI(o,dm(e,"::after"));let i=OJ(t,n,r);if(!i)return o;let s=e.getBoundingClientRect(),a=d=>{d.width&&d.height&&!iE(d,s)&&HJ(o,i,d)},l=e.ownerDocument.createRange();l.selectNodeContents(e),a(l.getBoundingClientRect());let c=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_ELEMENT);for(let d=0;d<fm&&c.nextNode();d++)a(c.currentNode.getBoundingClientRect());return[Math.floor(o[0]),Math.floor(o[1]),Math.ceil(o[2]),Math.ceil(o[3])]}var NI=["transform","rotate","scale","translate"],WJ=`${NI.map(e=>`${e}: none !important`).join("; ")}; will-change: transform !important`;function UJ(e,t,n,r){let o=getComputedStyle(e);if(o.overflowX!=="visible"&&o.overflowY!=="visible")return[0,0,e.offsetWidth,e.offsetHeight];let i=t.pose(e),s=NI.some(l=>(o[l]||"none")!=="none");if(i.b===0&&i.c===0||!s)return PI(e,i,n,r);let a=e.getAttribute("style");e.setAttribute("style",`${a??""};${WJ}`),t.reset();try{return PI(e,t.pose(e),n,r)}finally{a===null?e.removeAttribute("style"):e.setAttribute("style",a),t.reset()}}function pm(e,t,n){let r=e/360/n;return{shutterSeconds:r,phaseSeconds:t===null?-r/2:t/360/n}}function hm(e){let{reader:t,shutterSeconds:n,t:r,reads:o,seek:i}=e,s=e.movers.filter(d=>typeof d.checkVisibility!="function"||d.checkVisibility({visibilityProperty:!0}));if(s.length===0||n<=0)return{els:[],frames:[]};let a=r+e.phaseSeconds,l=s.map(()=>[]);for(let d=0;d<o;d++)i(Math.max(0,a+d/(o-1)*n)),t.reset(),s.forEach((f,m)=>l[m]?.push(t.pose(f)));(e.restore??i)(r),t.reset();let c=s.map((d,f)=>{let m=e.pads?.get(d)??0,[g,E,b,S]=e.scene?UJ(d,t,e.scene,e.frameW):[0,0,d.offsetWidth,d.offsetHeight],v=t.pose(d),A=b-g+2*m,x=S-E+2*m,C=g-m,O=E-m,P=N=>jl(N,C,O),M=(l[f]??[ys]).map(P);return{w:A,h:x,origin:[C,O],now:P(v),taps:e.taps===null?bI(M,A,x,e.frameW,e.frameH):sm(M,e.taps)}});return t.reset(),{els:s,frames:c}}var VJ=4096,sE=1,gm=e=>!e||e==="none";function FI(e,t,n){return(e==="auto"||e==="scroll")&&t>n+sE}function $J(e,t){for(let n of e.ownerDocument.querySelectorAll("canvas"))om(n)?t.webgl++:t.canvas2d++}var jJ=[["video",e=>e.localName==="video"],["iframe",e=>e.localName==="iframe"],["customElement",e=>Te(e)&&e.localName.includes("-")],["svgClip",(e,t)=>t.clipPath.startsWith("url(")],["mask",(e,t)=>!gm(t.maskImage)||!gm(t.mask)],["scrollContainer",(e,t)=>FI(t.overflowX,e.scrollWidth,e.clientWidth)||FI(t.overflowY,e.scrollHeight,e.clientHeight)],["threeD",(e,t)=>t.transformStyle==="preserve-3d"||!gm(t.perspective)],["blendMode",(e,t)=>!!t.mixBlendMode&&t.mixBlendMode!=="normal"]];function qJ(e,t){let n=getComputedStyle(e);for(let[r,o]of jJ)o(e,n)&&t[r]++}function zJ(e){let t=getComputedStyle(e);if(t.overflowX!=="visible"&&t.overflowY!=="visible")return!1;if(e.scrollWidth>e.offsetWidth+sE||e.scrollHeight>e.offsetHeight+sE)return!0;let n=e.getBoundingClientRect(),r=s=>s.width>0&&s.height>0&&!iE(s,n),o=e.ownerDocument.createRange();if(o.selectNodeContents(e),r(o.getBoundingClientRect()))return!0;let i=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_ELEMENT);for(let s=0;s<fm&&i.nextNode();s++)if(r(i.currentNode.getBoundingClientRect()))return!0;return!1}function KJ(e){return["::before","::after"].some(t=>{let n=dm(e,t);return n!==null&&(n[0]<0||n[1]<0||n[2]>e.offsetWidth||n[3]>e.offsetHeight)})}var XJ=24;function YJ(e,t){if(typeof e.checkVisibility=="function"&&!e.checkVisibility({visibilityProperty:!0})||getComputedStyle(e).pointerEvents==="none")return!1;let n=e.getBoundingClientRect();if(!n.width||!n.height)return!1;let r=e.ownerDocument.elementsFromPoint(n.left+n.width/2,n.top+n.height/2),o=r.findIndex(i=>e.contains(i));return r.slice(0,Math.max(o,0)).some(i=>t.contains(i))}function bm(e){let t=new Set;return{covered:t,sample:(r,o,i)=>{if(!(r%Math.ceil(o/XJ)!==0||typeof e.ownerDocument.elementsFromPoint!="function"))for(let s of i)!t.has(s)&&YJ(s,e)&&t.add(s)}}}function JJ(e,t){let n=getComputedStyle(e),r=n.backdropFilter||n.getPropertyValue("-webkit-backdrop-filter");!gm(r)&&(!n.mixBlendMode||n.mixBlendMode==="normal")&&t.blendMode++,zJ(e)&&t.overflowingMover++,mm(e)&&t.fixedInMover++,KJ(e)&&t.pseudoOutside++}function ym(e,t,n=new Set){let r=kI();$J(e,r);let o=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_ELEMENT);for(let i=0;i<VJ&&o.nextNode();i++)qJ(o.currentNode,r);for(let i of t)JJ(i,r),n.has(i)&&r.frontOfMover++;return r}var QJ=e=>Math.atan2(Math.sin(e),Math.cos(e)),II=(e,t,n)=>[e.a*(t/2)+e.c*(n/2)+e.e,e.b*(t/2)+e.d*(n/2)+e.f];function DI(e,t,n){let{w:r,h:o,now:i,taps:s}=e,a=i.a*i.d-i.b*i.c,l=Math.sqrt(Math.abs(a));if(s.length<2||!(l>1e-4))return null;let c=II(i,r,o),d=s.map(X=>II(X,r,o)),f=d.map(([X,B])=>{let $=X-c[0],ee=B-c[1];return[(i.d*$-i.c*ee)/a,(-i.b*$+i.a*ee)/a]}),m=0;for(let X=1;X<d.length;X++)m+=Math.hypot((d[X]?.[0]??0)-(d[X-1]?.[0]??0),(d[X]?.[1]??0)-(d[X-1]?.[1]??0));let g=m/(d.length-1),E=Math.max(...s.map(X=>Math.abs(QJ(Math.atan2(X.b,X.a)-Math.atan2(i.b,i.a))))),b=Math.max(...s.map(X=>Math.abs(Math.log(Math.sqrt(Math.abs(X.a*X.d-X.b*X.c))/l)))),S=Math.sqrt(r*o)*l,v=Math.min(24*(n/1920),.29*Math.min(n/4,S/2)*(E+b)),A=f[0]??[0,0],x=f[f.length-1]??[0,0],C=Math.hypot(x[0]-A[0],x[1]-A[1])||1,O=.35*g/l,P=[Math.hypot(v/l,O*Math.abs(x[0]-A[0])/C),Math.hypot(v/l,O*Math.abs(x[1]-A[1])/C)];if(m<.5&&Math.max(...P)*l<.35)return null;let M=f.map(X=>X[0]),N=f.map(X=>X[1]),R=t+3*Math.max(...P)+2,[H,W]=e.origin??[0,0],Z=Math.min(0,...M)-R,te=Math.min(0,...N)-R;return{offsets:f,sigma:P,region:{x:H+Z,y:W+te,w:r+Math.max(0,...M)+R-Z,h:o+Math.max(0,...N)+R-te}}}var HI="http://www.w3.org/2000/svg",aE=32,GI=[.5,.25],ZJ=e=>e>=1?aE:e>=.5?16:8,BI=aE;function WI(e){e>0&&(BI=ZJ(e))}var eQ=4,tQ=8,UI="hf-mb",nQ=new RegExp(`\\\\s*url\\\\("?#${UI}-\\\\d+"?\\\\)`,"g");function Kl(e,t,n){let r=document.createElementNS(HI,t);for(let[o,i]of Object.entries(n))r.setAttribute(o,i);return e.append(r),r}function rQ(e,t,n,r){let o=Kl(e,"filter",{id:t,"color-interpolation-filters":"sRGB",filterUnits:"userSpaceOnUse"}),i=Array.from({length:r},(d,f)=>Kl(o,"feOffset",{in:"SourceGraphic",result:`s${f}`})),s=i.map((d,f)=>`s${f}`);for(let d=0;s.length>1;d++){let f=[];for(let m=0;m<s.length;m+=2){let g=`l${d}-${m/2}`;Kl(o,"feComposite",{operator:"arithmetic",in:s[m]??"",in2:s[m+1]??"",k1:"0",k2:"0.5",k3:"0.5",k4:"0",result:g}),f.push(g)}s=f}let a=Kl(o,"feGaussianBlur",{in:s[0]??"",stdDeviation:"0"}),l=n.style.filter;n.style.filter="";let c=getComputedStyle(n).filter;return n.style.filter=l,{filter:o,offsets:i,soften:a,url:`url(#${t})`,css:c&&c!=="none"?c:""}}function oQ(e,t){t.offsets.forEach(([s,a],l)=>{e.offsets[l]?.setAttribute("dx",s.toFixed(2)),e.offsets[l]?.setAttribute("dy",a.toFixed(2))}),e.soften.setAttribute("stdDeviation",`${t.sigma[0].toFixed(3)} ${t.sigma[1].toFixed(3)}`);let{x:n,y:r,w:o,h:i}=t.region;e.filter.setAttribute("x",n.toFixed(1)),e.filter.setAttribute("y",r.toFixed(1)),e.filter.setAttribute("width",o.toFixed(1)),e.filter.setAttribute("height",i.toFixed(1))}var iQ=["transform","translate","rotate","scale","perspective"];function sQ(e){let t=getComputedStyle(e);return iQ.some(n=>(t[n]||"none")!=="none")||/transform|perspective|filter/.test(t.willChange??"")||/paint|layout|strict|content/.test(t.contain??"")}var OI=e=>e.style.filter.replace(nQ,"").trim();function lE(e,t,n){let{root:r}=e,o=Number(r.getAttribute("data-width"))||r.offsetWidth,i=Number(r.getAttribute("data-height"))||r.offsetHeight,s=$=>e.seek($,!t.events),a=!1,l=null,c=$=>e.seek($,!a),d=null,f=[],m=new Set,g=new Map,E=null,b,S=0,v=0,A=0,x=!1,C=!1,O=new Map,P=new Set;function M($){b=e.timeline();let ee=bm(r),k=performance.now(),D=Ss(e,t.events,()=>{let T=um({scene:r,durationSeconds:e.durationSeconds(),fps:e.fps,seek:e.seek,events:t.events,onFast:ee.sample});return s($),T});a=D.readEvents,f=D.movers,m=new Set(f.filter(mm)),g=D.pads,l=ym(r,f,ee.covered),E=lm(r,D.dynamic),S=Math.round(performance.now()-k)}function N($){let ee=OI($);ee?$.style.filter=ee:$.style.removeProperty("filter"),P.delete($)}function R(){for(let $ of[...P])N($)}function H($,ee){let k=O.get($);if(k?.offsets.length===ee)return k;k?.filter.remove(),d||(d=document.createElementNS(HI,"svg"),d.setAttribute("width","0"),d.setAttribute("height","0"),d.setAttribute("aria-hidden","true"),d.setAttribute("data-hf-ignore",""),d.style.cssText="position:absolute;left:0;top:0;pointer-events:none",Kl(d,"defs",{}),document.documentElement.append(d));let D=k?.filter.id??`${UI}-${O.size}`,T=rQ(d.querySelector("defs")??d,D,$,ee);return O.set($,T),T}function W($,ee){let k=H($,ee.offsets.length);oQ(k,ee);let D=OI($)||k.css;$.style.filter=D?`${D} ${k.url}`:k.url,P.add($)}function Z($,ee){if((!E||e.timeline()!==b)&&M($),!E)return[];let k=E,D=Ss(e,a,()=>hm({movers:f,reader:k,seek:c,restore:a?void 0:e.holdFrame?.(),t:$,reads:ee?tQ:eQ,...pm(t.shutterDeg,t.phaseDeg,e.fps),taps:ee?aE:BI,frameW:o,scene:r,frameH:i})),T=[];return D.els.forEach((L,V)=>{let K=D.frames[V];if(m.has(L)&&!sQ(L))return;let ce=K&&DI(K,g.get(L)??0,o);ce&&T.push([L,ce])}),T}function te($,ee){if(ee&&(x=!0),C)return Promise.resolve();let k=performance.now();try{let D=Z($,ee),T=new Set(D.map(([L])=>L));for(let[L,V]of D)W(L,V);for(let L of[...P])T.has(L)||N(L);v++,A+=performance.now()-k}catch(D){U("runtime.captureMotionBlur.filter",D),R()}return Promise.resolve()}function X(){return{state:"on",tier:"filter",reason:n?.reason??null,reasonCode:n?.code??null,movers:f.length,moverNames:f.map($=>`${$.tagName.toLowerCase()}${$.id?`#${$.id}`:""}`),scanMs:S,shutterDeg:t.shutterDeg,phaseDeg:t.phaseDeg,frames:v,meanMs:v?Math.round(A/v*10)/10:0,failures:0,failedFrames:0,fingerprint:l,readEvents:a}}function B(){R(),d?.remove(),d=null,O.clear()}return{root:r,paint:te,probe:()=>((!E||e.timeline()!==b)&&M(e.now()),X()),rest:()=>x?!1:(R(),!0),arm:()=>{},finish:()=>{},teardown:B,suspend:()=>{C=!0,B()},report:X,busy:()=>!1,rediscover:()=>{E=null}}}function VI(e){if(e.defect?.code==="renderer-off")return"off";let t=e.form&&!e.defect;return e.fallback&&(e.tier!=="capture"||!t)?"filter":t?"capture":"off"}var uE="data-hf-motion-blur-hide",xr="data-hf-motion-blur-only",xs="data-hf-motion-blur-mover",qI=["defs","clipPath","mask","pattern","marker","symbol"],aQ=qI.flatMap(e=>[e,`${e} *`]).join(", "),lQ=\':where([data-hf-motion-blur="capture"] canvas) { translate: 0 0 0; }\',uQ=4,cQ=8,$I=2e3,dQ=3,fQ=25;function mQ(e){let t=vI(a=>e.getAttribute(a));if(!t.enabled)return null;let{shutterDeg:n,phaseDeg:r,samples:o,events:i,tier:s}=t;return{shutterDeg:n,phaseDeg:r,samples:o,events:i,tier:s}}var zI=fI,cE=om;function pQ(e){let t=window[uI];return t?{code:"renderer-off",reason:`the renderer turned it off (${String(t)})`}:dI()?rm(e,{isAccelerated:cE,backface:aI(e)}):{code:"unsupported-browser",reason:"html-in-canvas (drawElementImage) is unavailable in this browser"}}function hQ(e){let t=typeof e.className=="string"&&e.className?`.${e.className.trim().split(/\\s+/).join(".")}`:"";return`${e.tagName.toLowerCase()}${e.id?`#${e.id}`:""}${t}`}function gQ(e){let t=Number(e.getAttribute("data-width"))||e.offsetWidth,n=Number(e.getAttribute("data-height"))||e.offsetHeight;return{width:Math.max(1,Math.round(t)),height:Math.max(1,Math.round(n))}}function Em(){let e=Number(window[cI]),t=e>0?e:window.devicePixelRatio;return Number.isFinite(t)&&t>0?t:1}function jI(e,t,n){let r=document.createElement("canvas");return r.width=Math.max(1,Math.round(e*Em())),r.height=Math.max(1,Math.round(t*Em())),r.setAttribute("data-hf-ignore",""),r.setAttribute("data-hf-motion-blur",n),r.style.cssText=`position:absolute;left:0;top:0;width:${e}px;height:${t}px;`,r}function bQ(e,t,n){let{root:r}=e,{width:o,height:i}=gQ(r),s=jI(o,i,"capture"),a=jI(o,i,"output");a.style.pointerEvents="none",em(s,n);let l=s.getContext("2d"),c=a.getContext("2d");if(!l||!c)throw new Error("capture motion blur: no 2D context");let d=l,f=c,m=Em(),g=eE(o,i,m),E=document.createElement("style");E.setAttribute("data-hf-ignore",""),E.textContent=[`[${uE}] { opacity: 0 !important; }`,`[${xr}] { background: none !important; border-color: transparent !important; box-shadow: none !important; outline-color: transparent !important; }`,`[${xr}]::before, [${xr}]::after, [${xr}] *:not([${xs}], [${xs}] *, ${aQ}) { visibility: hidden !important; }`,`[${xr}] [${xs}] { visibility: visible !important; }`,`[${xr}] :is(${qI.join(", ")}) { visibility: visible !important; }`,lQ].join(`\n`);let b=[],S=new Map,v=null,A=null,x=null,C=0,O=0,P=0,M=null,N=null,R=!1,H=[],W=0,Z=0,te=null,X,B=null,$=()=>!1,ee=new Set,k=!1,D=!1;function T(oe){let be=[r,...r.querySelectorAll("*")].filter(we=>we.scrollLeft!==0||we.scrollTop!==0).map(we=>({el:we,left:we.scrollLeft,top:we.scrollTop}));(e.ignoreMutations??(we=>we()))(oe);for(let{el:we,left:$t,top:jt}of be)we.scrollLeft=$t,we.scrollTop=jt;e.seek(e.now(),!0)}function L(){k||(T(()=>{r.before(s),s.append(r),tm(r,n),s.after(a),document.head.append(E)}),f.setTransform(1,0,0,1,0,0),f.clearRect(0,0,a.width,a.height),k=!0)}function V(){x?.release(),x=null,A&&(J(A),A.settle(),A=null),k&&(k=!1,T(()=>{E.remove(),OF(r,n),s.before(r),s.remove(),a.remove()}))}let K=oe=>e.seek(oe,!t.events),ce=!1,Le=oe=>e.seek(oe,!ce);function Ge(oe){X=e.timeline();let be=e.durationSeconds(),we=lI(r,cE),$t=bm(r),jt=performance.now(),et=Ss(e,t.events,()=>{let Jn=um({scene:r,durationSeconds:be,fps:e.fps,seek:e.seek,events:t.events,onStep:(_r,Rr)=>we.sample(_r,Rr,_r/Rr*be),onFast:$t.sample});return K(oe),Jn});ce=et.readEvents,B=we.result(),$=we.facesNow,b=et.movers,S=et.pads,te=ym(r,b,$t.covered),v=lm(r,et.dynamic),Z=Math.round(performance.now()-jt)}function q(oe,be){if(!v)return{els:[],frames:[]};let we=v;return Ss(e,ce,()=>hm({movers:b,reader:we,seek:Le,restore:ce?void 0:e.holdFrame?.(),t:oe,reads:be,...pm(t.shutterDeg,t.phaseDeg,e.fps),taps:t.samples,pads:S,frameW:o,scene:r,frameH:i}))}let Q=()=>{d.reset(),d.drawElementImage(r,0,0)},J=oe=>{r.removeAttribute(xr);for(let be of oe.els)be.removeAttribute(uE),be.removeAttribute(xs)},me=oe=>{r.setAttribute(xr,""),oe.els.forEach((be,we)=>oe.kept[we]&&be.setAttribute(xs,""))},Se=oe=>{r.removeAttribute(xr),oe.els.forEach((be,we)=>{be.removeAttribute(xs),oe.kept[we]&&be.setAttribute(uE,"")})};function ge(oe=!1){let be=A;if(!be||M||!be.armed)return;let we=performance.now(),$t=!0;try{$t=ne(be,oe),O=0}catch(jt){ae(jt)}if(be.ms+=performance.now()-we,!$t&&!M){s.requestPaint();return}H.push(W+be.ms),H.length>600&&H.shift(),bt(be)}function ae(oe){O++,U("runtime.captureMotionBlur.compose",oe),Ze(oe instanceof Error?oe.message:String(oe)),D?V():O>=dQ&&dn(`capture failed ${O} times in a row`,"capture-failures",!0)}function ne(oe,be){Q();try{if(oe.phase==="sharp")return g.draw(s,f,oe.frames,oe.kept),!0;if(be)throw new Error(`the ${oe.phase} capture did not arrive`);return oe.phase==="movers"?(g.crop(s,oe.frames,oe.kept),Se(oe),oe.phase="background",!1):(g.draw(s,f,oe.frames,oe.kept),!0)}finally{d.reset()}}function bt(oe){J(oe),A===oe&&(A=null),oe.settle();let be=x;x=null,be&&!M?di(be.t,be.engineMode).then(be.release):be?.release()}let Qe=()=>ge();function Ze(oe){P++,P%fQ===1&&globalThis.console.info(`[motion-blur] capture failed (${P} so far): ${oe}`)}function Fe(oe){Ze(`no paint within ${$I} ms`),V(),bt(oe)}s.addEventListener("paint",Qe);function dn(oe,be,we=!1){M||(M=oe,N=be,R=we,globalThis.console.warn(`[motion-blur] off: ${oe}`),Tr())}function Tr(){s.removeEventListener("paint",Qe),V()}function Nn(){!M||R||(M=null,N=null,v=null,s.addEventListener("paint",Qe))}function qe(){M&&e.timeline()!==X&&Nn()}function it(oe,be){if(qe(),M)return Promise.resolve();if(be&&(D=!0),!D&&document.visibilityState==="hidden")return V(),Promise.resolve();if(A&&!be){let we=x;return new Promise($t=>{x={t:oe,engineMode:be,release:()=>{we?.release(),$t()}}})}return di(oe,be)}function $e(){let oe=Em();if(oe!==m){m=oe;for(let be of[s,a])be.width=Math.max(1,Math.round(o*m)),be.height=Math.max(1,Math.round(i*m));g=eE(o,i,m)}}function en(){return M?{code:N??"capture-failures",reason:M}:null}function Eo(oe){return(!v||e.timeline()!==X)&&Ge(oe),B&&dn(B.reason,B.code),M!==null}function So(oe){return V(),P++,ee.has(oe.code)||(ee.add(oe.code),globalThis.console.info(`[motion-blur] sharp frame: ${oe.code} appeared after a clean scan`)),Promise.resolve()}function di(oe,be){try{if($e(),Eo(oe)||en())return Promise.resolve();if(b.length===0)return V(),Promise.resolve();let we=rm(r,{isAccelerated:cE,backface:$()});if(we)return So(we);L();let $t=performance.now(),jt=q(oe,be?cQ:uQ),et=g.plan(jt.frames);return W=performance.now()-$t,A&&bt(A),new Promise(Jn=>{let _r=++C,Rr,uu=()=>{Rr=he(()=>{A?.seq===_r?Fe(A):Jn()},$I)};A={seq:_r,els:jt.els,frames:jt.frames,kept:et,phase:et.some(Boolean)?"movers":"sharp",armed:!be,startTimer:uu,ms:0,settle:()=>{fe(Rr),Jn()}},A.phase==="movers"&&!be&&me(A),!be&&(uu(),s.requestPaint())})}catch(we){return U("runtime.captureMotionBlur.paint",we),dn(we instanceof Error?we.message:String(we),"capture-failures",!0),Promise.resolve()}}function lu(){let oe=H.length?H.reduce((be,we)=>be+we,0)/H.length:0;return{state:M?"off":"on",tier:M?null:"capture",reason:M,reasonCode:N,movers:b.length,moverNames:b.map(hQ),scanMs:Z,shutterDeg:t.shutterDeg,phaseDeg:t.phaseDeg,frames:H.length,meanMs:Math.round(oe*10)/10,failures:O,failedFrames:P,fingerprint:te,readEvents:ce}}function qm(){return qe(),M||Eo(e.now()),lu()}return{root:r,paint:it,probe:qm,rest:()=>D?!1:(V(),!0),arm:()=>{!A||A.armed||(A.armed=!0,A.phase==="movers"&&me(A),A.startTimer(),s.requestPaint())},finish:()=>{A&&(A.armed=!0),ge(!0)},teardown:Tr,suspend:V,handOff:en,report:lu,busy:()=>A!==null,rediscover:()=>{v=null,Nn()}}}var Ne=null,Sm=null,xm=null,As=!1,KI=!0,vm=!1,vs=null,ws=null;function XI(e){let t=mQ(e.root),n=window;if(Ne&&(Ne.root!==e.root||!t)&&(Ne.teardown(),Ne=null,delete n.__hfMotionBlur),!!t){if(Ne&&As&&(Ne.teardown(),Ne=null,As=!1),Ne){Ne.rediscover();return}Sm=e,xm=t,xQ(e,t,n),AQ(n,t)}}var yQ={code:"tier-attribute",reason:\'data-motion-blur-tier="filter"\'},EQ={code:"tier-auto",reason:\'auto draws with the filter tier; data-motion-blur-tier="capture" streaks turns and zooms\'};function SQ(e,t){return e==="auto"?EQ:e==="filter"?yQ:t}function xQ(e,t,n){let r=gs(),o=pQ(e.root),i=VI({tier:t.tier,form:r!==null,defect:o,fallback:KI});i==="filter"?vQ(e,t,SQ(t.tier,o)):i==="capture"&&r?Ne=bQ(e,t,r):wQ(n,t,o)}function vQ(e,t,n){let r=n??{code:"unsupported-browser",reason:"html-in-canvas (drawElementImage) is unavailable in this browser"};Ne=lE(e,t,r),As=!0,globalThis.console.info(`[motion-blur] filter fallback: ${r.reason} (Chrome ${Jy()??"unknown"})`)}function wQ(e,t,n){globalThis.console.info(`[motion-blur] off: ${n?.reason??null} (Chrome ${Jy()??"unknown"})`);let r=()=>dE(t,n);e.__hfMotionBlur={report:r,probe:r,suspend:tD}}function dE(e,t){return{state:"off",tier:null,reason:t?.reason??null,reasonCode:t?.code??null,movers:0,moverNames:[],scanMs:0,shutterDeg:e.shutterDeg,phaseDeg:e.phaseDeg,frames:0,meanMs:0,failures:0,failedFrames:0,fingerprint:null,readEvents:!1}}function AQ(e,t){Ne&&(e.__hfMotionBlur={report:()=>Ne?.report()??dE(t,null),probe:()=>(Ne?.probe(),YI(),Ne?.probe()??dE(t,null)),suspend:tD})}function YI(){let e=Ne?.handOff?.();!KI||!Ne||!e||!Sm||!xm||(Ne.teardown(),Ne=lE(Sm,xm,e),As=!0,globalThis.console.info(`[motion-blur] filter fallback: ${e.reason}`))}function Ts(e,t){if(!Ne||vm)return null;let n=t?.engineMode===!0;if(!n&&!t?.playing&&Ne.rest())return null;let r=Ne.paint(e,n);if(Ne.handOff?.()){if(YI(),!n&&!t?.playing&&Ne.rest())return null;r=Ne.paint(e,n)}return n&&Ne.busy()&&TQ(),r}function JI(e){WI(e)}function QI(){return!Ne||!As||vm?[]:Ne.report().movers>0?GI:[]}function ZI(){return Ne?.busy()??!1}function eD(){Ne?.arm()}function TQ(){let e=window,t=e.__hf_page_composite_resolve;t!==ws&&(vs=typeof t=="function"?t:null,ws=()=>(vs&&vs(),Ne?.finish(),e.__hf_page_composite_pending=!1,!0),e.__hf_page_composite_resolve=ws),e.__hf_page_composite_pending=!0}function tD(){vm=!0,Ne?.suspend()}function nD(){Ne?.teardown(),Ne=null,Sm=null,xm=null,As=!1,vm=!1;let e=window;delete e.__hfMotionBlur,ws&&e.__hf_page_composite_resolve===ws&&(vs?e.__hf_page_composite_resolve=vs:delete e.__hf_page_composite_resolve,e.__hf_page_composite_pending=!1),vs=null,ws=null}var _Q=500,RQ=33,MQ=3,CQ=1500,kQ=.04,LQ=.25,PQ=8,rD=e=>e?Math.max(0,...e.steps):0;function NQ(e,t){let n=t-e.time;n>0&&n<=LQ&&(e.steps=[...e.steps.slice(1-PQ),n]),e.time=t}var wm=class{constructor(t){se(this,"_baseTime",0);se(this,"_playStartMs",null);se(this,"_rate",1);se(this,"_duration",1/0);se(this,"_playStart",0);se(this,"_playEnd",1/0);se(this,"_playHold",1/0);se(this,"_nowMs");se(this,"_audioSource",null);se(this,"_lastReadMs",null);se(this,"_lastNow",0);se(this,"_audioStart",null);se(this,"_reading",null);se(this,"_ahead",null);this._baseTime=t?.initialTime??0,this._rate=t?.rate??1,this._duration=t?.duration??1/0,this._nowMs=t?.nowMs??(()=>performance.now())}now(){if(this._ahead=null,this._playStartMs===null)return this._baseTime;if(this._audioSource){let r=null;if("currentTimeSeconds"in this._audioSource?r=this._audioSource.currentTimeSeconds:r=this._elementTimeNeverBehind(this._audioSource),r!==null){let o=Math.min(r,this.getEnd());return this._baseTime=Math.max(0,o),this._playStartMs=this._nowMs(),this._lastReadMs=null,this._lastNow=this._baseTime,this._baseTime}}this._applyStallCorrection();let t=(this._nowMs()-this._playStartMs)/1e3,n=this._baseTime+t*this._rate;return this._lastNow=Math.max(0,Math.min(n,this.getEnd())),this._lastNow}_elementTimeNeverBehind(t){let{el:n,compositionStart:r,mediaStart:o,rate:i}=t;if(n.paused||!Number.isFinite(n.currentTime))return null;let s=i??1,a=ar(s,n.currentTime-o)+r,l=this._heldUntilAudioOutputStarts(n.seeking,a);if(l!==void 0)return this._reading=null,l;let c=this._betweenUpdates(n,a);return c!==null?c:!(n.loop&&this._lastNow-a>ar(s,n.duration)/2)&&n.readyState<MQ?this._lastNow:null}_betweenUpdates(t,n){let r=this._nowMs(),o=this._reading?.el===t?this._reading:null;if(n<this._lastNow-rD(o))return null;if(!o)return this._reading={el:t,time:n,steps:[],from:n,fromMs:r},this._runAhead(t,n,Math.max(n,this._lastNow));NQ(o,n);let i=o.from+(r-o.fromMs)/1e3*this._rate,s=Math.min(Math.max(i,n),n+rD(o));return s!==i&&Object.assign(o,{from:s,fromMs:r}),this._runAhead(t,n,Math.max(s,this._lastNow))}_runAhead(t,n,r){return this._ahead={el:t,seconds:r-n},r}aheadOf(t){return this._ahead?.el===t?this._ahead.seconds:0}_heldUntilAudioOutputStarts(t,n){let r=this._pendingAudioStart();if(t)return r?this._lastNow:null;if(!r)return;if(r.from??(r.from=n),Math.abs(r.from-r.at)<=kQ&&n===r.from)return n;this._audioStart=null}_pendingAudioStart(){let t=this._audioStart;return t&&this._nowMs()-t.sinceMs>CQ&&(this._audioStart=null),this._audioStart}_applyStallCorrection(){if(this._playStartMs===null)return;let t=this._nowMs();if(this._lastReadMs!==null){let n=t-this._lastReadMs;n>_Q&&(this._playStartMs+=n-RQ)}this._lastReadMs=t}play(){return this._playStartMs!==null||this._baseTime>=this.getEnd()?!1:(this._playStartMs=this._nowMs(),this._audioStart={sinceMs:this._playStartMs,at:this._baseTime,from:null},this._lastNow=this._baseTime,this._reading=null,this._lastReadMs=null,!0)}pause(){return this._playStartMs===null?!1:(this._baseTime=this.now(),this._playStartMs=null,this._reading=null,!0)}seek(t){let n=Number.isFinite(this._duration)?Math.max(0,Math.min(t,this._duration)):Math.max(0,t);this._baseTime=n,this._lastNow=n,this._reading=null,this._playStartMs!==null&&(this._playStartMs=this._nowMs(),this._audioStart={sinceMs:this._playStartMs,at:n,from:null},this._lastReadMs=null)}isPlaying(){return this._playStartMs!==null}setRate(t){let n=Number.isFinite(t)&&t>0?Math.max(.1,Math.min(5,t)):1;this._reading=null,this._playStartMs!==null&&(this._baseTime=this.now(),this._playStartMs=this._nowMs(),this._lastReadMs=null),this._rate=n}getRate(){return this._rate}setDuration(t){this._duration=Number.isFinite(t)&&t>0?t:1/0,this._baseTime>this._duration&&(this._baseTime=this._duration)}getDuration(){return this._duration}setPlayRange(t,n,r){this._playStart=Number.isFinite(t)&&t>0?t:0,this._playEnd=n!==null&&Number.isFinite(n)&&n>this._playStart?n:1/0,this._playHold=oA(this._playStart,this._playEnd,r)}getPlayStart(){return this._playStart}getEnd(){return Math.min(this._duration,this._playEnd)}getStopTime(){return this._playEnd<this._duration?this._playHold:this.getEnd()}attachAudioSource(t){this._audioSource=t}detachAudioSource(){this._audioSource&&this._playStartMs!==null&&(this._baseTime=this.now(),this._playStartMs=this._nowMs(),this._lastReadMs=null),this._audioSource=null,this._reading=null}audioElement(){return this._audioSource&&"el"in this._audioSource?this._audioSource.el:null}hasAudioSource(){return this._audioSource!==null}getSource(){if(this._audioSource&&this._playStartMs!==null){if("currentTimeSeconds"in this._audioSource)return"audio";let{el:t}=this._audioSource;if(!t.paused&&Number.isFinite(t.currentTime))return"audio"}return"monotonic"}followedClock(){return this.getSource()==="monotonic"?"monotonic":this._audioSource&&"webAudio"in this._audioSource&&this._audioSource.webAudio?"webaudio":"audio"}snapshot(){return{time:this.now(),playing:this.isPlaying(),rate:this._rate,duration:this._duration,source:this.getSource()}}reachedEnd(){let t=this.now();return t>=this.getEnd()||this._playStartMs===null&&t>=this.getStopTime()}};var FQ=100,IQ=8,DQ=4096,fE=e=>e;function OQ(e,t,n){return!bh(e)&&t==="linear"&&!n}function HQ(e){let t=Math.ceil(e*FQ);return Math.min(DQ,Math.max(IQ,t))}function GQ(e,t,n,r,o){let{scheduledAt:i,elapsed:s,rate:a}=r,l=o??fE,c=v=>i+(v-s)/a,d=e.points[t],f=e.points[t+1],m=c(f.t),g=Math.max(i,c(d.t));if(m<=g)return[];let E=Math.max(d.t,s),b=OQ(d,n,o)?[Sn(e,E,n),f.v]:Hw(e,E,f.t,HQ(m-g),n),S=b.length-1;return Array.from(b,(v,A)=>({kind:A===0?"set":"ramp",time:A===S?m:g+(m-g)*A/S,value:l(v)}))}function BQ(e,t,n,r){let o=[];for(let s=0;s+1<e.points.length;s+=1)o.push(...GQ(e,s,t,n,r));let i=o[0];return(!i||i.time>n.scheduledAt)&&o.unshift({kind:"set",time:n.scheduledAt,value:(r??fE)(Sn(e,n.elapsed,t))}),o}function WQ(e,t){for(let n of t)n.kind==="set"?e.setValueAtTime(n.value,n.time):e.linearRampToValueAtTime(n.value,n.time)}function ui(e){for(let t of e)t.param.cancelScheduledValues(0)}function _s(e){for(let t of e){let n=t.param.value;ui([t]),t.param.value=n}}function mE(e,t,n,r){if(t.points.length!==0)for(let o of e){if(ui([o]),Ow(t)){let i=(o.map??fE)(t.points[0].v);o.param.setValueAtTime(i,r.scheduledAt);continue}WQ(o.param,BQ(t,n,r,o.map))}}function oD(e,t,n,r,o){let i=new Map(n.filter(a=>a.id).map(a=>[a.id,a.handle])),s=[];for(let a of e.lanes){let l=ca(a.target);if(!l)continue;let c=l.kind==="preset"?o?.[l.presetId]:l.kind==="fx"?i.get(l.nodeId)?.automation?.[l.param]:void 0;if(!c||c.length===0)continue;let d=yh(a.target,t);d&&(mE(c,a,d.scale,r),s.push(...c))}return s}function iD(e){return e.lanes.find(t=>t.target===Ci)??null}var sD=`\nconst TP_OS = 4;\nconst TP_HALF = 64;\nconst TP_BRANCH = 33;\nconst TP_DELAY = 16;\n\nfunction besselI0(x) {\n  let sum = 1, term = 1;\n  for (let k = 1; k < 40; k++) {\n    term *= (x / (2 * k)) * (x / (2 * k));\n    sum += term;\n  }\n  return sum;\n}\n\n/** Kaiser-windowed sinc, one array per polyphase branch, newest tap first. */\nfunction tpBranches() {\n  const beta = 6;\n  const norm = besselI0(beta);\n  const branches = [];\n  for (let p = 0; p < TP_OS; p++) {\n    const taps = new Float64Array(TP_BRANCH);\n    let sum = 0;\n    for (let j = 0; j < TP_BRANCH; j++) {\n      const k = p + TP_OS * j;\n      if (k > 2 * TP_HALF) continue;\n      const t = (k - TP_HALF) / TP_OS;\n      const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);\n      const r = (k - TP_HALF) / TP_HALF;\n      taps[j] = sinc * (besselI0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / norm);\n      sum += taps[j];\n    }\n    // Unity gain at DC on every branch, so a steady level reads as itself.\n    for (let j = 0; j < TP_BRANCH; j++) taps[j] /= sum;\n    branches.push(taps);\n  }\n  return branches;\n}\n\nclass HfTruePeak extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.look = Math.max(1, Math.round((this.p.lookahead ?? 3) * sampleRate / 1000));\n    this.delayLen = this.look + TP_DELAY;\n    this.branches = tpBranches();\n    this.setLevels();\n    this.clear();\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      if (e.data && e.data.__hfReset) { this.clear(); return; }\n      this.p = { ...this.p, ...e.data };\n      this.setLevels();\n    };\n  }\n  /** Back to the state of a fresh processor: no audio in the delay line, no gain reduction. */\n  clear() {\n    this.ch = [];\n    this.rel = 1;\n    this.dqIdx = new Int32Array(this.look + 2);\n    this.dqVal = new Float64Array(this.look + 2);\n    this.dqHead = 0;\n    this.dqTail = 0;\n    this.t = 0;\n    this.avgRing = new Float64Array(this.look + 1).fill(1);\n    this.avgPos = 0;\n    this.avgSum = this.look + 1;\n  }\n  setLevels() {\n    this.ceiling = Math.pow(10, (this.p.ceiling ?? -1) / 20);\n    this.relCoef = 1 - Math.exp(-1 / (sampleRate * Math.max(1e-4, (this.p.release ?? 80) / 1000)));\n  }\n  channel(c) {\n    if (!this.ch[c]) {\n      this.ch[c] = {\n        delay: new Float32Array(this.delayLen),\n        w: 0,\n        hist: new Float32Array(TP_BRANCH * 2),\n        pos: 0,\n      };\n    }\n    return this.ch[c];\n  }\n  /** Largest interpolated magnitude across channels for the newest sample. */\n  peak(chans, inputs, n) {\n    let peak = 0;\n    for (let c = 0; c < chans; c++) {\n      const s = this.channel(c);\n      const x = inputs[c][n];\n      s.pos = (s.pos + 1) % TP_BRANCH;\n      s.hist[s.pos] = x;\n      s.hist[s.pos + TP_BRANCH] = x;\n      const base = s.pos + TP_BRANCH;\n      for (let p = 0; p < TP_OS; p++) {\n        const taps = this.branches[p];\n        let acc = 0;\n        for (let j = 0; j < TP_BRANCH; j++) acc += taps[j] * s.hist[base - j];\n        const a = acc < 0 ? -acc : acc;\n        if (a > peak) peak = a;\n      }\n    }\n    return peak;\n  }\n  /** Windowed minimum of the required gain over the last look + 1 values. */\n  windowMin(v) {\n    const cap = this.dqIdx.length;\n    while (this.dqTail !== this.dqHead && this.dqVal[(this.dqTail + cap - 1) % cap] >= v) {\n      this.dqTail = (this.dqTail + cap - 1) % cap;\n    }\n    this.dqIdx[this.dqTail] = this.t;\n    this.dqVal[this.dqTail] = v;\n    this.dqTail = (this.dqTail + 1) % cap;\n    while (this.dqIdx[this.dqHead] <= this.t - (this.look + 1)) {\n      this.dqHead = (this.dqHead + 1) % cap;\n    }\n    this.t++;\n    return this.dqVal[this.dqHead];\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const chans = i.length;\n    const frames = i[0].length;\n    for (let n = 0; n < frames; n++) {\n      const peak = this.peak(chans, i, n);\n      const need = peak > this.ceiling ? this.ceiling / peak : 1;\n      const m = this.windowMin(need);\n      this.avgSum += m - this.avgRing[this.avgPos];\n      this.avgRing[this.avgPos] = m;\n      this.avgPos = (this.avgPos + 1) % this.avgRing.length;\n      const target = Math.min(1, this.avgSum / this.avgRing.length);\n      const released = this.rel + (1 - this.rel) * this.relCoef;\n      this.rel = released < target ? released : target;\n      if (target >= 1 && this.rel > 0.9999999) this.rel = 1;\n      for (let c = 0; c < chans; c++) {\n        const s = this.channel(c);\n        o[c][n] = s.delay[s.w] * this.rel;\n        s.delay[s.w] = i[c][n];\n        s.w = (s.w + 1) % this.delayLen;\n      }\n    }\n    return true;\n  }\n}\nregisterProcessor("hf-truepeak", HfTruePeak);\n`;var UQ=`\nconst dbToLin = (db) => Math.pow(10, db / 20);\n\n/**\n * One-pole envelope followers, one per channel.\n *\n * Per channel matters: the followers advance once per sample, so a single shared\n * follower stepped once per channel per sample. On stereo that ran a 20 ms attack\n * as 10 ms, and gave the right channel a gain computed from an envelope that had\n * already traversed the left, so the two channels ducked by different amounts\n * from the same input and the image pumped.\n */\nclass EnvBank {\n  constructor(attackMs, releaseMs) { this.set(attackMs, releaseMs); this.values = []; }\n  set(attackMs, releaseMs) {\n    this.a = Math.exp(-1 / (sampleRate * Math.max(1e-5, attackMs / 1000)));\n    this.r = Math.exp(-1 / (sampleRate * Math.max(1e-5, releaseMs / 1000)));\n  }\n  push(ch, x) {\n    const prev = this.values[ch] ?? 0;\n    const m = Math.abs(x);\n    const c = m > prev ? this.a : this.r;\n    const next = m + c * (prev - m);\n    this.values[ch] = next;\n    return next;\n  }\n}\n\n/** Soft-knee gain computer in dB, matching acompressor\'s shape. */\nfunction kneeGain(envDb, thresholdDb, ratio, kneeDb) {\n  const over = envDb - thresholdDb;\n  if (kneeDb > 0 && over > -kneeDb && over < kneeDb) {\n    const t = (over + kneeDb) / (2 * kneeDb);\n    return -((1 - 1 / ratio) * kneeDb * t * t);\n  }\n  return over > 0 ? -(over * (1 - 1 / ratio)) : 0;\n}\n\n// log10/exp per sample is the single most expensive thing a dynamics processor\n// can do on the audio thread, and every sample below the knee needs neither:\n// its gain is exactly unity. Comparing envelopes in the linear domain lets the\n// quiet majority of samples skip the transcendentals entirely.\nconst LN10_OVER_20 = Math.LN10 / 20;\nconst dbToLinFast = (db) => Math.exp(db * LN10_OVER_20);\n\nclass HfCompressor extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.env = new EnvBank(this.p.attack ?? 20, this.p.release ?? 250);\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      this.p = { ...this.p, ...e.data };\n      this.env.set(this.p.attack ?? 20, this.p.release ?? 250);\n    };\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const p = this.p;\n    const makeup = dbToLin(p.makeup ?? 0);\n    const mix = p.mix ?? 1;\n    // Knee is expressed as a ratio in FFmpeg; convert to dB width.\n    const kneeDb = 20 * Math.log10(Math.max(1.0001, p.knee ?? 2.83));\n    const thresholdDb = p.threshold ?? -24;\n    const ratio = p.ratio ?? 4;\n    // Below this the gain computer returns unity, so the sample needs no\n    // logarithm at all.\n    const kneeStartLin = dbToLin(thresholdDb - kneeDb);\n    const dry = 1 - mix;\n    for (let ch = 0; ch < i.length; ch++) {\n      const inp = i[ch], out = o[ch];\n      for (let n = 0; n < inp.length; n++) {\n        const x = inp[n];\n        // Per-channel follower, and the sub-knee shortcut: below the knee the\n        // gain is exactly unity, so the sample needs no logarithm at all.\n        const env = this.env.push(ch, x);\n        if (env <= kneeStartLin) {\n          out[n] = x * makeup * mix + x * dry;\n          continue;\n        }\n        const envDb = 20 * Math.log10(env);\n        const g = dbToLinFast(kneeGain(envDb, thresholdDb, ratio, kneeDb));\n        out[n] = x * g * makeup * mix + x * dry;\n      }\n    }\n    return true;\n  }\n}\nregisterProcessor("hf-compressor", HfCompressor);\n\nclass HfLimiter extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.env = new EnvBank(this.p.attack ?? 5, this.p.release ?? 50);\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      this.p = { ...this.p, ...e.data };\n      this.env.set(this.p.attack ?? 5, this.p.release ?? 50);\n    };\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const ceiling = dbToLin(this.p.limit ?? -1);\n    const outGain = dbToLin(this.p.level_out ?? 0);\n    for (let ch = 0; ch < i.length; ch++) {\n      const inp = i[ch], out = o[ch];\n      for (let n = 0; n < inp.length; n++) {\n        const x = inp[n];\n        const env = this.env.push(ch, x);\n        // Only ever attenuate: a limiter that can raise level is a compressor.\n        const g = env > ceiling ? ceiling / env : 1;\n        out[n] = x * g * outGain;\n      }\n    }\n    return true;\n  }\n}\nregisterProcessor("hf-limiter", HfLimiter);\n\nclass HfGate extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.env = new EnvBank(this.p.attack ?? 1, this.p.release ?? 100);\n    this.gains = [];\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      this.p = { ...this.p, ...e.data };\n      this.env.set(this.p.attack ?? 1, this.p.release ?? 100);\n    };\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const p = this.p;\n    const threshold = dbToLin(p.threshold ?? -35);\n    const floor = dbToLin(p.range ?? -24);\n    const ratio = p.ratio ?? 10;\n    // Knee is declared in the registry as a ratio, like the compressor\'s; a\n    // hard threshold ignored it and chattered on material sitting right at the\n    // gate point.\n    const kneeDb = 20 * Math.log10(Math.max(1.0001, p.knee ?? 2.83));\n    const kneeLin = dbToLin((p.threshold ?? -35) + kneeDb);\n    for (let ch = 0; ch < i.length; ch++) {\n      const inp = i[ch], out = o[ch];\n      for (let n = 0; n < inp.length; n++) {\n        const x = inp[n];\n        const env = this.env.push(ch, x);\n        let target = 1;\n        // Above the threshold the gate is fully open; skip the pow entirely.\n        if (env < threshold) {\n          const under = env > 1e-9 ? threshold / env : 1e9;\n          target = Math.max(floor, 1 / Math.pow(under, ratio - 1));\n          if (!isFinite(target)) target = floor;\n        }\n        // Smooth toward the target so the gate does not click on every sample.\n        const held = this.gains[ch] ?? 1;\n        const c = target < held ? this.env.r : this.env.a;\n        const smoothed = target + c * (held - target);\n        this.gains[ch] = smoothed;\n        out[n] = x * smoothed;\n      }\n    }\n    return true;\n  }\n}\nregisterProcessor("hf-gate", HfGate);\n\nclass HfBitcrush extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.holds = [];\n    this.held = [];\n    this.start = Math.round((this.p.__hfElapsed ?? 0) * sampleRate);\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      this.p = { ...this.p, ...e.data };\n    };\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const p = this.p;\n    const levels = Math.pow(2, (p.bits ?? 8) - 1);\n    const step = Math.max(1, Math.round(p.samples ?? 1));\n    const mix = p.mix ?? 1;\n    for (let ch = 0; ch < i.length; ch++) {\n      const inp = i[ch], out = o[ch];\n      // Primed from the input: a counter seeded mid-hold would otherwise play 0 until it wraps.\n      if (this.held[ch] === undefined) this.held[ch] = Math.round(inp[0] * levels) / levels;\n      // The hold counter runs from the file\'s first sample, so a node built part-way in starts where it would be.\n      if (this.holds[ch] === undefined) this.holds[ch] = this.start % step;\n      for (let n = 0; n < inp.length; n++) {\n        // Per channel: advancing one shared counter only on the last channel\n        // left every earlier channel either unheld or frozen for a whole\n        // 128-sample quantum, clicking once a block.\n        if (this.holds[ch] === 0) this.held[ch] = Math.round(inp[n] * levels) / levels;\n        out[n] = this.held[ch] * mix + inp[n] * (1 - mix);\n        this.holds[ch] = (this.holds[ch] + 1) % step;\n      }\n    }\n    return true;\n  }\n}\nregisterProcessor("hf-bitcrush", HfBitcrush);\n\n/** Linear-interpolated read, \\`delaySamples\\` behind the write head. */\nfunction readTap(ring, write, delaySamples) {\n  const len = ring.length;\n  const pos = (write - 1 - delaySamples + len) % len;\n  const i0 = Math.floor(pos);\n  const frac = pos - i0;\n  const i1 = (i0 + 1) % len;\n  return ring[i0] * (1 - frac) + ring[i1] * frac;\n}\n\n/** Equal-power-ish crossfade, zero at a tap\'s reset point, which hides the splice. */\nfunction xfade(phase) {\n  return Math.sin(Math.PI * phase);\n}\n\n/**\n * Dual-tap granular delay line: two read taps 180\\xB0 apart in a 100 ms grain,\n * each sweeping at a speed relative to the write head that shifts pitch\n * without changing duration. One tap is always fading in as the other fades\n * out, which hides the splice each tap makes when it wraps.\n *\n * write/phase are block-level state, advanced once per SAMPLE across all\n * channels together (not once per channel). Advancing them inside the\n * per-channel loop would move the tap 2x/4x too fast on a stereo/quad input.\n */\nclass HfPitchshift extends AudioWorkletProcessor {\n  constructor(o) {\n    super();\n    this.p = o.processorOptions || {};\n    this.grain = Math.round(sampleRate * 0.1);\n    this.buf = [];\n    this.write = 0;\n    // The taps sweep at a constant rate from the start of the file, so a node built\n    // part-way in joins the sweep where it would already be.\n    const ratio0 = Math.pow(2, Math.max(-12, Math.min(12, this.p.semitones ?? 0)) / 12);\n    const turns = (this.p.__hfElapsed ?? 0) * sampleRate * ((1 - ratio0) / this.grain);\n    this.phase = turns - Math.floor(turns);\n    // Samples written so far, capped at one grain. The taps read up to a grain\n    // behind the write head, so until this fills they would read the ring\'s\n    // zeros, so the head of every clip came out attenuated or silent.\n    this.filled = 0;\n    // How much of the wet (pitch-shifted) path is currently in the output, and\n    // where it is heading. Crossing between dry and wet is a ~50 ms jump in the\n    // signal, so it is RAMPED rather than switched: a hard swap either way is a\n    // click. Ramping in both directions is also what lets a node return to true\n    // bypass at semitones 0. A one-way latch left preview stuck with the delay\n    // that the render, building a fresh node from the attribute, does not have.\n    this.wet = 0;\n    this.wetTarget = 0;\n    // ~15 ms one-pole, short enough to feel immediate on a slider drag and long\n    // enough that the splice is inaudible.\n    this.wetCoef = Math.exp(-1 / (sampleRate * 0.015));\n    this.port.onmessage = (e) => {\n      if (e.data && e.data.__hfDispose) { this.dead = true; return; }\n      this.p = { ...this.p, ...e.data };\n    };\n  }\n  process(inputs, outputs) {\n    if (this.dead) return false;\n    const i = inputs[0], o = outputs[0];\n    if (!i || !i.length) return true;\n    const p = this.p;\n    const semitones = Math.max(-12, Math.min(12, p.semitones ?? 0));\n    const mix = Math.max(0, Math.min(1, p.mix ?? 1));\n    const grain = this.grain;\n    const ringLen = grain * 2;\n    const n = i[0] ? i[0].length : 0;\n    for (let ch = 0; ch < i.length; ch++) {\n      if (!this.buf[ch]) this.buf[ch] = new Float32Array(ringLen);\n    }\n\n    // Nothing to shift, or mixed fully out. The grain delay is ~grain/2\n    // whatever the ratio, so at semitones=0 this degenerated into a pure 50 ms\n    // delay of the signal, while the copy for that exact setting reads\n    // "Unchanged pitch".\n    this.wetTarget = semitones === 0 ? 0 : mix;\n\n    // Fully dry AND settled: take the cheap transparent path. The ring keeps\n    // filling, so a later shift does not start cold.\n    if (this.wetTarget === 0 && this.wet < 1e-4) {\n      this.wet = 0;\n      let w = this.write;\n      for (let s = 0; s < n; s++) {\n        for (let ch = 0; ch < i.length; ch++) {\n          const x = i[ch][s];\n          this.buf[ch][w] = x;\n          o[ch][s] = x;\n        }\n        w = (w + 1) % ringLen;\n      }\n      this.write = w;\n      this.filled = Math.min(grain, this.filled + n);\n      return true;\n    }\n\n    const ratio = Math.pow(2, semitones / 12);\n    const inc = (1 - ratio) / grain;\n    let write = this.write, phase = this.phase, filled = this.filled, wetNow = this.wet;\n    const target = this.wetTarget, coef = this.wetCoef;\n    for (let s = 0; s < n; s++) {\n      phase += inc;\n      phase -= Math.floor(phase);\n      const phaseB = (phase + 0.5) % 1;\n      const gA = xfade(phase), gB = xfade(phaseB);\n      // Ramp the wet path in as the ring fills rather than reading zeros:\n      // 100 ms of unshifted audio at the head of a clip beats 50 ms of silence.\n      const warm = filled >= grain ? 1 : filled / grain;\n      wetNow = target + coef * (wetNow - target);\n      const wetMix = wetNow * warm;\n      for (let ch = 0; ch < i.length; ch++) {\n        const ring = this.buf[ch];\n        const inp = i[ch], out = o[ch];\n        const x = inp[s];\n        ring[write] = x;\n        const wet =\n          readTap(ring, write, phase * grain) * gA + readTap(ring, write, phaseB * grain) * gB;\n        out[s] = x * (1 - wetMix) + wet * wetMix;\n      }\n      write = (write + 1) % ringLen;\n      if (filled < grain) filled++;\n    }\n    this.write = write;\n    this.phase = phase;\n    this.filled = filled;\n    this.wet = wetNow;\n    return true;\n  }\n}\nregisterProcessor("hf-pitchshift", HfPitchshift);\n`+sD,pE=new WeakMap;function hE(e){return aD.has(e)}var aD=new WeakSet;function gE(e){let t=pE.get(e);return t||(t=(async()=>{if(!e.audioWorklet)throw new Error("AudioWorklet is unavailable: the page needs a secure context (https, localhost or file://)");let n=`data:text/javascript;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(UQ)))}`;await e.audioWorklet.addModule(n),aD.add(e)})().catch(n=>{throw pE.delete(e),n}),pE.set(e,t)),t}function VQ(e,t,n){let r=.6+Math.max(0,Math.min(1,t))*2.6,o=Math.max(1,Math.floor(e*r)),i=new Float32Array(o),s=Math.round(t*1e3)*2654435761+Math.round(n*1e3)*40503>>>0,a=()=>(s=s*1664525+1013904223>>>0,s/4294967295*2-1),l=Math.max(.001,1-Math.max(0,Math.min(1,n))),c=0,d=0;for(let m=0;m<o;m++){c+=l*(a()-c);let g=c*Math.pow(1-m/o,2.5);i[m]=g,d+=g*g}let f=Math.sqrt(d);if(f>0)for(let m=0;m<o;m++)i[m]=(i[m]??0)/f;return i}var De=e=>typeof e=="number"?e:Number(e??0),bE=e=>e/1e3;function dD(e,t,n,r){let o=Math.max(1,Math.round(e.sampleRate)),i=e.createBuffer(1,o,e.sampleRate),s=i.getChannelData(0);for(let c=0;c<o;c++){let d=c/o;s[c]=t==="sine"?Math.sin(2*Math.PI*d):4*Math.abs((d+.75)%1-.5)-1}let a=e.createBufferSource();a.buffer=i,a.loop=!0,a.playbackRate.value=n;let l=(r*n%1+1)%1*(o/e.sampleRate);return a.start(typeof e.currentTime=="number"?e.currentTime:0,l),a}function fD(e){try{e.stop()}catch{}e.disconnect()}function yE(e,t){return[{param:e},{param:t,map:n=>1-n}]}function mD(e,t,n){e.gain.value=n,t.gain.value=1-n}function EE(e,t,n){return{input:e,output:e,update:t,automation:n,dispose:()=>e.disconnect()}}var $Q=new Set(["peaking","highpass","lowpass"]),lD=e=>Math.pow(10,e/20),jQ=(e,t)=>{let n=e.createGain(),r=o=>{n.gain.value=lD(De(o.gain))};return r(t),EE(n,r,{gain:[{param:n.gain,map:lD}]})};function Xl(e,t){return(n,r)=>{let o=n.createBiquadFilter();o.type=e;let i=s=>{o.frequency.value=De(s.frequency),s.q!==void 0&&(o.Q.value=De(s.q)),t&&(o.gain.value=De(s.gain))};return i(r),EE(o,i,{frequency:[{param:o.frequency}],...$Q.has(e)?{q:[{param:o.Q}]}:{},...t?{gain:[{param:o.gain}]}:{}})}}function qQ(e){return(t,n)=>{let r=Math.tan(Math.PI*De(n.frequency)/t.sampleRate),o=e==="highpass"?t.createIIRFilter([1/(1+r),-1/(1+r)],[1,(r-1)/(r+1)]):t.createIIRFilter([r/(1+r),r/(1+r)],[1,(r-1)/(r+1)]);return EE(o,()=>{})}}function Rs(e,t=!1){return(n,r,o)=>{let i=new AudioWorkletNode(n,e,{processorOptions:{...r,__hfElapsed:o}});return{input:i,output:i,update:s=>i.port.postMessage({...s}),...t?{reset:()=>i.port.postMessage({__hfReset:!0})}:{},dispose:()=>{i.port.postMessage({__hfDispose:!0}),i.disconnect()}}}}var zQ={tanh:Math.tanh,atan:e=>2/Math.PI*Math.atan(Math.PI/2*e),cubic:e=>Math.abs(e)>=1?Math.sign(e):e-e**3/3,exp:e=>Math.sign(e)*(1-Math.exp(-Math.abs(e))),alg:e=>e/Math.sqrt(1+e*e),quintic:e=>Math.abs(e)>=1?Math.sign(e):e-e**5/5,sin:e=>Math.abs(e)>=1?Math.sign(e):Math.sin(Math.PI/2*e),erf:e=>Math.tanh(1.20211*e),hard:e=>Math.max(-1,Math.min(1,e))},KQ=(e,t)=>{let n=e.createWaveShaper(),r=e.createGain(),o=e.createGain();r.connect(n).connect(o);let i=s=>{let a=zQ[String(s.type)]??Math.tanh,l=Math.pow(10,De(s.threshold)/20),c=8192,d=new Float32Array(c);for(let f=0;f<c;f++){let m=f/(c-1)*2-1;d[f]=a(m/Math.max(1e-6,l))*l}n.curve=d,n.oversample=De(s.oversample)>=4?"4x":De(s.oversample)>=2?"2x":"none",o.gain.value=Math.pow(10,De(s.output)/20)};return i(t),{input:r,output:o,update:i,automation:{output:[{param:o.gain,map:s=>Math.pow(10,s/20)}]},dispose:()=>{r.disconnect(),n.disconnect(),o.disconnect()}}},XQ=(e,t)=>{let n=e.createGain(),r=e.createGain(),o=e.createDelay(5),i=e.createGain(),s=e.createGain(),a=e.createGain();n.connect(o),o.connect(i),i.connect(o),o.connect(s).connect(r),n.connect(a).connect(r);let l=c=>{o.delayTime.value=Math.min(5,De(c.time)/1e3),i.gain.value=De(c.feedback),mD(s,a,De(c.mix))};return l(t),{input:n,output:r,update:l,automation:{time:[{param:o.delayTime,map:c=>Math.min(5,bE(c))}],feedback:[{param:i.gain}],mix:yE(s.gain,a.gain)},dispose:()=>[n,r,o,i,s,a].forEach(c=>c.disconnect())}},YQ=(e,t,n)=>{let r=e.createGain(),o=e.createGain(),i=e.createDelay(.5),s=dD(e,"sine",De(t.speed),n),a=e.createGain(),l=e.createGain(),c=e.createGain();s.connect(a).connect(i.delayTime),r.connect(i).connect(l).connect(o),r.connect(c).connect(o);let d=f=>{i.delayTime.value=De(f.delay)/1e3,a.gain.value=De(f.depth)/1e3,s.playbackRate.value=De(f.speed),mD(l,c,De(f.mix))};return d(t),{input:r,output:o,update:d,automation:{delay:[{param:i.delayTime,map:bE}],depth:[{param:a.gain,map:bE}],speed:[{param:s.playbackRate}],mix:yE(l.gain,c.gain)},dispose:()=>{fD(s),[r,o,i,a,l,c].forEach(f=>f.disconnect())}}},JQ=6,QQ=(e,t,n)=>{let r=e.createGain(),o=e.createGain(),i=e.createGain(),s=e.createGain(),a=dD(e,String(t.type)==="1"?"sine":"triangle",De(t.speed),n),l=e.createGain(),c=e.createGain(),d=e.createGain(),f=[];r.connect(i);let m=i;for(let E=0;E<JQ;E++){let b=e.createBiquadFilter();b.type="allpass",b.Q.value=.7071,l.connect(b.frequency),m.connect(b),m=b,f.push(b)}a.connect(l),m.connect(c).connect(s),i.connect(d).connect(s),s.connect(o);let g=E=>{let b=1e3/Math.max(.1,De(E.delay));for(let S of f)S.frequency.value=b;l.gain.value=b*De(E.decay),a.playbackRate.value=De(E.speed),i.gain.value=De(E.in_gain),s.gain.value=De(E.out_gain),c.gain.value=1,d.gain.value=1};return g(t),{input:r,output:o,update:g,automation:{speed:[{param:a.playbackRate}],in_gain:[{param:i.gain}],out_gain:[{param:s.gain}]},dispose:()=>{fD(a),[r,o,i,s,l,c,d,...f].forEach(E=>E.disconnect())}}},ZQ=(e,t)=>{let n=e.createGain(),r=e.createGain(),o=e.createConvolver(),i=e.createGain(),s=e.createGain();o.normalize=!1,n.connect(o).connect(i).connect(r),n.connect(s).connect(r);let a="",l=c=>{let d=`${De(c.size)}:${De(c.damping)}`;if(d!==a){let f=VQ(e.sampleRate,De(c.size),De(c.damping)),m=e.createBuffer(1,f.length,e.sampleRate);m.getChannelData(0).set(f),o.buffer=m,a=d}i.gain.value=De(c.wet),s.gain.value=De(c.dry)};return l(t),{input:n,output:r,update:l,automation:{wet:[{param:i.gain}],dry:[{param:s.gain}]},dispose:()=>[n,r,o,i,s].forEach(c=>c.disconnect())}},eZ={"gain-node":jQ,"biquad-peaking":Xl("peaking",!0),"biquad-lowshelf":Xl("lowshelf",!0),"biquad-highshelf":Xl("highshelf",!0),"biquad-highpass":Xl("highpass",!1),"biquad-lowpass":Xl("lowpass",!1),"worklet-compressor":Rs("hf-compressor"),"worklet-limiter":Rs("hf-limiter"),"worklet-truepeak":Rs("hf-truepeak",!0),"worklet-gate":Rs("hf-gate"),"worklet-bitcrush":Rs("hf-bitcrush"),"worklet-pitchshift":Rs("hf-pitchshift"),waveshaper:KQ,"delay-feedback":XQ,"chorus-lfo":YQ,"allpass-phaser":QQ,convolver:ZQ};function pD(e){return e.nodes.some(t=>sa(t.type)?.web.startsWith("worklet-")??!1)}function tZ(e,t,n,r=0){let o=sa(t);if(!o)throw new Error(`Unknown effect type: ${t}`);let i=aa(t,n);if((t==="highpass"||t==="lowpass")&&String(i.poles)==="1")return qQ(t)(e,i,r);let s=eZ[o.web];if(!s)throw new Error(`No Web Audio builder for ${o.web}`);return s(e,i,r)}function uD(e){let t=[];for(let n of e){let r=n.fromPreset,o=t.at(-1);if(o&&o.preset===r)o.nodes.push(n);else{let i=typeof n.presetAmount=="number"?n.presetAmount:1;t.push({...r?{preset:r}:{},amount:Math.min(1,Math.max(0,i)),nodes:[n]})}}return t}function cD(e){return la(e).map(t=>{let n=aa(t.type,t.params),r=n.poles!==void 0?`:${n.poles}`:"",o=String(n.poles)==="1"?`@${n.frequency}`:"",i=t.type==="phaser"?`~${n.type}`:"",s=t.fromPreset?`%${t.fromPreset}`:"",a=t.type==="truepeak"?`^${n.lookahead}`:"";return`${t.type}${r}${o}${i}${a}${s}`}).join("|")}function hD(e,t,n=0){var f;let r=e.createGain(),o=e.createGain(),i=[],s=[],a=uD(la(t)),l=r;for(let m of a){let g=null;if(m.preset){let E=e.createGain(),b=e.createGain(),S=e.createGain(),v=e.createGain();S.gain.value=m.amount,b.gain.value=1-m.amount,l.connect(E),E.connect(b).connect(v),g={entry:E,wet:S,dry:b,join:v},l=E}for(let E of m.nodes){let b=tZ(e,E.type,E.params??{},n);l.connect(b.input),l=b.output,i.push({...E.id?{id:E.id}:{},type:E.type,handle:b})}g&&m.preset&&(l.connect(g.wet).connect(g.join),s.push({id:m.preset,...g}),l=g.join)}l.connect(o);let c=cD(t),d={};for(let m of s)(d[f=m.id]??(d[f]=[])).push(...yE(m.wet.gain,m.dry.gain));return{input:r,output:o,presets:d,nodes:i,update(m){if(cD(m)!==c)return!1;la(m).forEach((E,b)=>{let S=i[b];S&&(S.handle.update(aa(E.type,E.params)),E.id===void 0?delete S.id:S.id=E.id)});let g=0;for(let E of uD(la(m))){if(!E.preset)continue;let b=s[g++];!b||b.id!==E.preset||(b.wet.gain.value=E.amount,b.dry.gain.value=1-E.amount)}return!0},reset(){for(let{handle:m}of i)m.reset?.()},dispose(){for(let{handle:m}of i)m.dispose();for(let{entry:m,wet:g,dry:E,join:b}of s)m.disconnect(),g.disconnect(),E.disconnect(),b.disconnect();r.disconnect(),o.disconnect()}}}var gD={version:1,nodes:[]},bD={version:1,lanes:[]};function yD(e,t,n=En){let r=(n&&typeof e.getAttribute=="function"?e.getAttribute(n):null)??"";if(!r)return bD;try{return Dw(xc(r),t)}catch{return bD}}function Ms(e){let t=(typeof e.getAttribute=="function"?e.getAttribute(Dn):null)??"";if(!t)return{chain:gD,raw:""};try{return{chain:Cw(t),raw:t}}catch{return{chain:gD,raw:""}}}function ED(e){return yD(e,Ms(e).chain)}function SE(e,t,n){let r=iD(t);if(!r)return[];let o=Pw(r,e.gain?.()??1,e.gainAhead);return mE([{param:e.param}],{...r,points:o},Sc.scale,n),[{param:e.param}]}function nZ(e,t){ui([e]),e.param.setValueAtTime(e.gainAhead?1:ct(e.gain?.()??1),t.scheduledAt)}function Am(e,t,n,r,o,i={automation:En},s){let{chain:a}=Ms(t),l=null,c=[],d=!1,f=0,m=()=>{try{l?(n.disconnect(l.input),l.output.disconnect(r),l.dispose()):n.disconnect(r)}catch{}l=null},g=(P,M)=>{if(P.nodes.length===0){n.connect(r);return}if(pD(P)&&!hE(e)){n.connect(r);let N=++f;gE(e).then(()=>{d||N!==f||A(Ms(t).chain)}).catch(()=>{});return}try{let N=hD(e,P,M);n.connect(N.input),N.output.connect(r),l=N}catch{n.connect(r)}},E=(P,M)=>{if(!M){c=[];return}let N=yD(t,P,i.automation),R=l?oD(N,P,l.nodes,M,l.presets):[],H=s?SE(s,N,M):[];s&&H.length===0&&c.some(W=>W.param===s.param)&&nZ(s,M),c=[...R,...H]},b=o?{...o}:null;g(a,b?.elapsed??0),E(a,b);let S=()=>{if(!b)return null;let P=typeof e.currentTime=="number"?e.currentTime:b.scheduledAt;return{scheduledAt:P,elapsed:b.elapsed+(P-b.scheduledAt)*b.rate,rate:b.rate}},v=P=>{let M=S();M&&(_s(c),E(P,M))},A=P=>{let M=S();_s(c),m(),g(P,M?.elapsed??0),E(P,M)},x=null,C=t;typeof MutationObserver<"u"&&typeof C?.nodeType=="number"&&(x=new MutationObserver(()=>{let P=Ms(t);c.length>0&&ui(c),!l||!l.update(P.chain)?A(P.chain):v(P.chain)}),x.observe(C,{attributes:!0,attributeFilter:[Dn,...i.automation?[i.automation]:[],...s?.gain?["data-volume"]:[]]}));let O=P=>{if(d)return;S()&&_s(c),b={...P},E(Ms(t).chain,b)};return{reanchor:P=>{d||(l?.reset(),O(P))},retime:O,setRate:P=>{let M=S();d||!M||!Number.isFinite(P)||P<=0||P===M.rate||(b={...M,rate:P},_s(c),E(Ms(t).chain,b))},dispose:()=>{d=!0,x?.disconnect(),c.length>0&&_s(c),l?.dispose()}}}var SD=new WeakMap;function rZ(e){let t=e.currentSrc||e.getAttribute("src")||"";try{return/\\.([a-z0-9]{1,5})$/i.exec(new URL(t,document.baseURI).pathname)?.[1]?.toLowerCase()??null}catch{return null}}function Yl(e,t,n,r=null){if(lo(e))return;let o=SD.get(e)??new Set;if(o.has(t))return;o.add(t),SD.set(e,o);let i=Xe(e)??"",s={asset:i,elementId:e.id||null,kind:e.tagName.toLowerCase(),stage:t,code:n,bytes:r,extension:rZ(e)};_e({source:"hf-preview",type:"diagnostic",code:Mh,details:s}),globalThis.console.info(`[hyperframes] ${Mh}: "${i}" failed at ${t}${n===null?"":` (${n})`}.`)}function xD(e){let t=n=>{let r=n.target,o=Iv(r)?r.parentElement:r;or(o)&&Yl(o,"element",o.error?.code??null)};return e.addEventListener("error",t,!0),()=>e.removeEventListener("error",t,!0)}function vD(e,t){e.getFloatTimeDomainData(t);let n=0;for(let r=0;r<t.length;r++)n=Math.max(n,Math.abs(t[r]??0));return n}function xE(e,t){let n=e.createGain();n.channelCount=2,n.channelCountMode="explicit";let r=e.createChannelSplitter(2),o=e.createAnalyser(),i=e.createAnalyser();o.fftSize=i.fftSize=2048,t.connect(n),n.connect(r),r.connect(o,0),r.connect(i,1);let s=new Float32Array(new ArrayBuffer(2048*4)),a=new Float32Array(new ArrayBuffer(2048*4));return{read:()=>({l:vD(o,s),r:vD(i,a)}),dispose:()=>{try{t.disconnect(n),n.disconnect(),r.disconnect()}catch{}}}}var wD="runtime_web_audio_bypass";function vE(e,t){return typeof e.getAttribute=="function"?e.getAttribute(t):null}function Jl(e,t){return vE(e,t)!==null}function oZ(e){return Jl(e,"crossorigin")?!0:e.crossOrigin!=null}function iZ(e){return typeof e.baseURI=="string"&&e.baseURI?e.baseURI:typeof document<"u"?document.baseURI:""}function sZ(e){let t=typeof e.currentSrc=="string"?e.currentSrc:"";if(t)return[t];let n=vE(e,"src");if(n)return[n];if(typeof e.querySelectorAll!="function")return[];let r=[];for(let o of Array.from(e.querySelectorAll("source"))){let i=o.getAttribute("src");i&&r.push(i)}return r}function aZ(e,t){let n;try{n=new URL(e,iZ(t))}catch{return null}return n.protocol!=="http:"&&n.protocol!=="https:"?null:n}function lZ(){return typeof window.origin=="string"?window.origin:window.location.origin}function uZ(e,t){if(typeof window>"u")return null;let n=aZ(e,t);if(!n)return null;let r=lZ(),o=r==="null";return!o&&n.origin===r||oZ(t)?null:o?"opaque_document_origin":"cross_origin_no_cors"}function TD(e){return(typeof e.currentSrc=="string"?e.currentSrc:"")?!0:Jl(e,"src")}function Cs(e){for(let t of sZ(e)){let n=uZ(t,e);if(n)return{kind:"decode-only",reason:n,asset:t}}return{kind:"web-audio"}}function cZ(e){let t=[];Jl(e,Dn)&&t.push("fx-chain"),Jl(e,En)&&t.push("automation"),Jl(e,qr)&&t.push("audio-group");let n=Number.parseFloat(vE(e,"data-volume")??"");return Number.isFinite(n)&&n>1&&t.push("above-unity-gain"),t}function dZ(){return typeof window<"u"&&!!window.__HF_EXPORT_RENDER_SEEK_CONFIG}var AD=new WeakSet,fZ={cross_origin_no_cors:"cross-origin media without a `crossorigin` opt-in is silent through createMediaElementSource (Web Audio spec); using native playback instead",opaque_document_origin:"this document\'s security origin is opaque (a sandbox without `allow-same-origin`), so no media is same-origin with it and createMediaElementSource would be silent (Web Audio spec); using native playback instead"},mZ={cross_origin_no_cors:"proxy or download the asset to a same-origin URL to keep it.",opaque_document_origin:"add `allow-same-origin` to the sandbox, or serve the asset with a `crossorigin` attribute and an `Access-Control-Allow-Origin` of `null` or `*`, to keep it."};function ks(e,t){if(t.kind==="web-audio"||dZ()||AD.has(e))return;let n=cZ(e);AD.add(e);let r={asset:t.asset,reason:t.reason,lostProcessing:n,note:fZ[t.reason]};_e({source:"hf-preview",type:"diagnostic",code:wD,details:r});let o=n.length>0?` Native playback cannot reproduce: ${n.join(", ")}. Fix: ${mZ[t.reason]}`:"";globalThis.console.info(`[hyperframes] ${wD}: "${t.asset}" (${t.reason}): Web Audio capture withheld; the track plays through native HTMLMediaElement output.${o}`)}function Tm(e){return new URL(e,document.baseURI).href}var _D=48e3*2*4*2,RD=1.5*1024**3,pZ=e=>e*_D;var Ql=class extends Error{constructor(n){super("This clip is too long to decode here.");se(this,"seconds",n);this.name="AudioTooLong"}},hZ=1e4;function gZ(e){return typeof document>"u"?Promise.resolve(null):new Promise(t=>{let n=document.createElement("audio");n.preload="metadata";let r=he(()=>o(null),hZ),o=i=>{fe(r),n.onloadedmetadata=n.onerror=null,n.removeAttribute("src"),n.load(),t(i)};n.onloadedmetadata=()=>o(Number.isFinite(n.duration)?n.duration:null),n.onerror=()=>o(null),n.src=e,n.load()})}var bZ=RD/_D*1e3;async function MD(e,t){let n=t!==void 0&&Number.isFinite(t)&&t>0?t:await gZ(e);if(n===null)return"unread";if(pZ(n)>RD)throw new Ql(n);return"read"}var CD=e=>e<=bZ;var yZ={automation:null};function wE(e){return!Number.isFinite(e)||e<=0?1:e}function kD(e){return ct(e)}function EZ(e,t){t||e.paused||!zu().__hfDebug||globalThis.console.debug("[hyperframes] webAudioTransport claimed fallback-playing element:",e.currentSrc||e.getAttribute("src")||"")}function SZ(e,t){let{elapsed:n,mediaStart:r,scheduledAt:o,globalRate:i,mediaRate:s,clipDuration:a,headCut:l}=t,c=Number.isFinite(a)&&a>0,d=Math.max(n,l,0),f=(a-d)*s;if(c&&f<=0)return!1;let m=d>n?o+(d-n)/i:0,g=d*s+r;return e.loop&&(g=e.loopStart+(g-e.loopStart)%(e.loopEnd-e.loopStart)),c?e.start(m,g,f):e.start(m,g),!0}function xZ(e,t,n,r,o){let i=og(Vc(t),o);if(i.fadeIn<=0&&i.fadeOut<=0||i.fadeOut>0&&!Number.isFinite(o))return null;let s=e.createGain(),a=s.gain,l=d=>$c(d,o,i),c=d=>{let f=Math.max(r,d.elapsed),m=g=>d.scheduledAt+Math.max(0,g-d.elapsed)/d.rate;if(a.value=l(f),a.setValueAtTime(l(f),m(f)),i.fadeIn>f&&a.linearRampToValueAtTime(l(i.fadeIn),m(i.fadeIn)),i.fadeOut>0){let g=o-i.fadeOut;g>f&&g>i.fadeIn&&a.setValueAtTime(l(g),m(g)),a.linearRampToValueAtTime(0,m(o))}};return c(n),{node:s,rebook:d=>{a.cancelScheduledValues(0),c(d)}}}function LD(e,t,n,r,o,i){let s=e.createGain();s.connect(r);let a=e.createGain(),l=xZ(e,t,o,i.from,i.clipDuration);return l&&n.connect(l.node),(l?.node??n).connect(a),{fx:Am(e,t,a,s,o,void 0,{param:s.gain,gain:()=>La(t),gainAhead:!0}),laneNode:s,clipGainNode:a,fades:l}}function ci(e){return e.sourceKind==="buffer"}var AE=e=>{let t=e.currentSrc||e.getAttribute("src");if(!t)return null;try{let n=new URL(Tm(t));return n.hash="",n.href}catch{return t}},TE=.015,PD=["seeked","error","emptied","abort"],ND=["playing","seeked","ratechange"],vZ=1e4,wZ=.25,AZ=256*1024*1024,TZ=2,FD=4,_m=class{constructor(){se(this,"_ctx",null);se(this,"_bufferCache",new Map);se(this,"_decoding",new Map);se(this,"_pendingDecodeBytes",new Map);se(this,"_failedSrcs",new Set);se(this,"_mediaElementSources",new WeakMap);se(this,"_handedOver",new Set);se(this,"_activeSources",[]);se(this,"_masterGain",null);se(this,"_busOut",null);se(this,"_master",null);se(this,"_monitorGain",null);se(this,"_masterVolume",1);se(this,"_masterMuted",!1);se(this,"_groups",new Map);se(this,"_metering",!1);se(this,"_masterTap",null);se(this,"_groupTaps",new Map);se(this,"_rateAnchorCtx",0);se(this,"_rateAnchorComp",0);se(this,"_rate",1);se(this,"_paused",!0);se(this,"_playGeneration",0);se(this,"_playingCaptured",new Set);se(this,"_suspendPending",!1);se(this,"_restTimer",null)}async init(){return this.open()}open(){if(this._ctx)return!0;try{return this._ctx=new AudioContext,this._ctx.onstatechange=()=>this.rest(),this._masterGain=this._ctx.createGain(),this._busOut=this._ctx.createGain(),this._monitorGain=this._ctx.createGain(),this._masterGain.connect(this._busOut),this._busOut.connect(this._monitorGain),this._monitorGain.connect(this._ctx.destination),this.applyMasterGain(),this._metering&&this.attachMasterTap(),!0}catch{return!1}}async wake(){!this._ctx||this._ctx.state==="running"&&!this._suspendPending||(this._suspendPending=!1,await this._ctx.resume())}rest(){this._restTimer!==null&&fe(this._restTimer),this._restTimer=null,!(!this._ctx||this._ctx.state!=="running"||this._suspendPending)&&(this._restTimer=he(()=>{this._restTimer=null,this.suspendIfIdle()},vZ))}suspendIfIdle(){for(let t of this._playingCaptured)t.paused&&this._playingCaptured.delete(t);!this._ctx||!this._paused||this._suspendPending||this._playingCaptured.size>0||(this._suspendPending=!0,this._ctx.suspend().catch(t=>{this._suspendPending=!1,U("webAudioTransport.suspend",t)}))}get context(){return this._ctx}getTime(){return!this._ctx||this._paused?-1:this._rateAnchorComp+(this._ctx.currentTime-this._rateAnchorCtx)*this._rate}releaseDecodedExcept(t){let n=new Set(t.map(AE));for(let r of[...this._bufferCache.keys()])n.has(r)||this._bufferCache.delete(r)}decodeAudioElement(t){let n=AE(t);if(!n)return Promise.resolve(null);let r=this._decoding.get(n);if(r)return r;this._pendingDecodeBytes.set(n,this.estimateDecodedBytes(t.duration));let o=this.fetchAndDecode(n,t).finally(()=>{this._decoding.delete(n),this._pendingDecodeBytes.delete(n)});return this._decoding.set(n,o),o}fitsDecodeBudget(t){let n=AE(t);return n?this._bufferCache.has(n)||this._decoding.has(n)?!0:Number.isFinite(t.duration)?this.decodedBytes()+this.estimateDecodedBytes(t.duration)<=AZ:!1:!1}estimateDecodedBytes(t){let n=this._ctx?.sampleRate??48e3;return Number.isFinite(t)?t*n*TZ*FD:0}decodedBytes(){let t=0;for(let n of this._bufferCache.values())t+=n.length*n.numberOfChannels*FD;for(let n of this._pendingDecodeBytes.values())t+=n;return t}async mayDecode(t,n){if(this._failedSrcs.has(t))return null;try{return await MD(t,n.duration)}catch(r){if(!(r instanceof Ql))throw r;return this._failedSrcs.add(t),null}}async fetchBytes(t,n){try{let r=await fetch(t,{cache:"no-store"});return r.ok?await r.arrayBuffer():(U("webAudioTransport.fetch",new Error(`${r.status} ${t}`)),Yl(n,"fetch",r.status),null)}catch(r){return U("webAudioTransport.fetch",r),Yl(n,"fetch",null),null}}async fetchAndDecode(t,n){if(this._bufferCache.has(t))return this._bufferCache.get(t);if(!this._ctx)return null;let r=await this.mayDecode(t,n);if(!r)return null;let o=await this.fetchBytes(t,n);return o?r==="unread"&&!CD(o.byteLength)?(this._failedSrcs.add(t),null):this.decode(t,n,o):null}async decode(t,n,r){if(!this._ctx)return null;try{let o=await this._ctx.decodeAudioData(r);return Number.isFinite(n.duration)&&n.duration-o.duration>wZ?(this._failedSrcs.add(t),null):(this._bufferCache.set(t,o),o)}catch(o){return this._failedSrcs.add(t),U("webAudioTransport.decode",o),Yl(n,"decode",null,r.byteLength),null}}startGeneration(){return this._playGeneration+=1,this._playGeneration}currentGeneration(){return this._playGeneration}acquireMediaElementSource(t){let n=this._mediaElementSources.get(t);if(n){let s=Cs(t);if(s.kind!=="web-audio"){try{n.disconnect()}catch{}return this._mediaElementSources.delete(t),ks(t,s),null}return n}if(!this._ctx)return null;let r=Cs(t);if(r.kind!=="web-audio")return ks(t,r),null;let o=this._ctx.createMediaElementSource(t);this._mediaElementSources.set(t,o),t.paused||this._playingCaptured.add(t),t.addEventListener("play",()=>{this._playingCaptured.add(t),this.wake()});let i=()=>{this._playingCaptured.delete(t),this.rest()};return t.addEventListener("pause",i),t.addEventListener("emptied",i),o}async scheduleMediaElementPlayback(t,n,r,o,i,s,a=1,l=Number.POSITIVE_INFINITY){if(!this._ctx||!this._masterGain||s!==this._playGeneration)return null;try{if(await this.wake(),s!==this._playGeneration)return null;let c=this.acquireMediaElementSource(t);if(!c)return null;c.disconnect();let d=wE(a),f=this._ctx.createGain();f.gain.value=i;let m=this._ctx.currentTime,g=o-n,E={scheduledAt:m,elapsed:g,rate:d};f.connect(this.resolveDestination(t,m,o,d)??this._masterGain);let b=this._ctx.createGain();c.connect(b);let{fx:S,laneNode:v,clipGainNode:A,fades:x}=LD(this._ctx,t,b,f,E,{from:Math.max(g,0),clipDuration:l});this._rate=d,this._rateAnchorCtx=m,this._rateAnchorComp=o;let C={fx:S,fades:x,dipNode:b,el:t,sourceNode:c,sourceKind:"media-element",gainNode:f,laneNode:v,clipGainNode:A,compositionStart:n,mediaStart:r,scheduledAt:m,priorMuted:t.muted,priorVolume:t.volume,mediaPlaybackRate:Lt(t),bounded:!1,unfollow:this.followElement(t,n,r,S,x)};return t.volume=1,this._activeSources.push(C),this._paused=!1,C}catch(c){return U("webAudioTransport.mediaElementSource",c),null}}followElement(t,n,r,o,i){let s=()=>{if(t.paused||!this._ctx)return;let a=Yt(t),l=t.currentTime-r,c=t.duration-r;if(t.loop&&c>0){let g=Wr(a,this.getTime()-n);l+=Math.round((g-l)/c)*c}let d=ar(a,l),f=t.playbackRate/da(a,d);if(!(f>0)||!Number.isFinite(d))return;let m={scheduledAt:this._ctx.currentTime,elapsed:d,rate:f};o?.retime(m),i?.rebook(m)};for(let a of ND)t.addEventListener(a,s);return()=>{for(let a of ND)t.removeEventListener(a,s)}}seekUnderDip(t,n){let r=this._activeSources.find(l=>l.el===t&&l.sourceKind==="media-element"),o=this._ctx;if(!o||!r?.dipNode)return!1;if(r.dipping)return!0;r.dipping=!0;let i=r.dipNode.gain,s=l=>{let c=o.currentTime;i.cancelScheduledValues(c),i.setValueAtTime(i.value,c),i.linearRampToValueAtTime(l,c+TE)},a=()=>{for(let l of PD)t.removeEventListener(l,a);r.dipping=!1,s(1)};return s(0),he(()=>{if(this._activeSources.includes(r)){for(let l of PD)t.addEventListener(l,a);try{t.currentTime=ut(n+TE*t.playbackRate)}catch(l){U("webAudioTransport.seekUnderDip",l),a()}}},TE*1e3),!0}groupInput(t,n,r){let o=this._groups.get(t);if(o){if(o.generation!==this._playGeneration)try{o.reanchor(r),o.generation=this._playGeneration}catch(g){U("webAudioTransport.groupReanchor",g)}return o.input}if(!this._ctx||!this._masterGain)return null;let i=this._ctx.createGain(),s=this._ctx.createGain();s.connect(this._masterGain);let a=()=>ig(n,t),l=a(),c=this._ctx.createGain();c.gain.value=l?.hasAttribute("data-hidden")?0:1,c.connect(s);let d=this._ctx.createGain();d.gain.value=kD(La(l)),d.connect(c);let f={param:d.gain,gain:()=>La(a())},m=Am(this._ctx,l??{getAttribute:()=>null},i,d,r,void 0,l?f:void 0);return this._groups.set(t,{input:i,output:s,isPresent:()=>a()!==null,fader:d,muteGain:c,fx:m,generation:this._playGeneration,reanchor:g=>{ui([{param:d.gain}]);let E=a();d.gain.value=kD(La(E)),c.gain.value=E?.hasAttribute("data-hidden")?0:1,m?.reanchor(g),E&&E!==l&&SE(f,ED(E),g)},dispose:()=>{try{m?.dispose(),i.disconnect(),d.disconnect(),c.disconnect(),s.disconnect()}catch{}}}),this.attachGroupTap(t,s),i}startMetering(){this._metering=!0,this.attachMasterTap();for(let[t,n]of this._groups)this.attachGroupTap(t,n.output)}stopMetering(){this._metering=!1,this._masterTap?.dispose(),this._masterTap=null;for(let t of this._groupTaps.values())t.dispose();this._groupTaps.clear()}readLevels(){let t={};for(let[n,r]of this._groupTaps)this._groups.get(n)?.isPresent()&&(t[n]=r.read());return{master:this._masterTap?.read()??{l:0,r:0},groups:t}}attachMasterTap(){this._ctx&&this._masterGain&&!this._masterTap&&(this._masterTap=xE(this._ctx,this._busOut??this._masterGain))}attachGroupTap(t,n){this._metering&&this._ctx&&!this._groupTaps.has(t)&&this._groupTaps.set(t,xE(this._ctx,n))}setGroupMuted(t,n){let r=this._groups.get(t);if(r)try{r.muteGain.gain.value=n?0:1}catch(o){U("webAudioTransport.setGroupMuted",o)}}ensureMasterBus(t,n){if(!this._ctx||!this._masterGain||!this._busOut)return;if(this._master){if(this._master.generation===this._playGeneration)return;try{this._master.fx?.reanchor(n),this._master.generation=this._playGeneration}catch(i){U("webAudioTransport.masterReanchor",i)}return}let r=sg(t);if(!r)return;this._masterGain.disconnect(this._busOut);let o=Am(this._ctx,r,this._masterGain,this._busOut,n,yZ);this._master={fx:o,generation:this._playGeneration}}resolveDestination(t,n,r,o){if(!this._masterGain)return null;let i={scheduledAt:n,elapsed:r,rate:o};this.ensureMasterBus(t.ownerDocument,i);let s=qc(t);return s?this.groupInput(s,t.ownerDocument,i)??this._masterGain:this._masterGain}handleSourceEnded(t,n,r,o){let i=this._activeSources.indexOf(n);if(i!==-1){this._activeSources.splice(i,1),r.muted=o;try{t.disconnect(),n.fx?.dispose(),n.fades?.node.disconnect(),n.clipGainNode.disconnect(),n.laneNode.disconnect(),n.gainNode.disconnect()}catch{}this._activeSources.length===0&&(this._paused=!0)}}async schedulePlayback(t,n,r,o,i,s,a,l=1,c=Number.POSITIVE_INFINITY,d=r){if(!this._ctx||!this._masterGain||a!==this._playGeneration)return null;try{if(await this.wake(),a!==this._playGeneration)return null;let f=i(),m=wE(l),g=Lt(t),E=m*g,b=this._ctx.createBufferSource();b.buffer=n,b.playbackRate.value=E;let S=tt(t),v=Number.isFinite(S)?S:n.duration;t.loop&&v>o&&(b.loop=!0,b.loopStart=o,b.loopEnd=v);let A=this._ctx.createGain();A.gain.value=s;let x=f-r,C=this._ctx.currentTime,O={scheduledAt:C,elapsed:x,rate:m};A.connect(this.resolveDestination(t,C,f,m)??this._masterGain);let P=d-r,{fx:M,laneNode:N,clipGainNode:R,fades:H}=LD(this._ctx,t,b,A,O,{from:Math.max(x,P,0),clipDuration:c});if(this._rate=m,this._rateAnchorCtx=C,this._rateAnchorComp=f,!SZ(b,{elapsed:x,mediaStart:o,scheduledAt:C,globalRate:m,mediaRate:g,clipDuration:c,headCut:P}))return b.disconnect(),M?.dispose(),H?.node.disconnect(),R.disconnect(),N.disconnect(),A.disconnect(),null;let W=t.muted;t.muted=!0,EZ(t,W);let Z={fx:M,fades:H,el:t,sourceNode:b,sourceKind:"buffer",gainNode:A,laneNode:N,clipGainNode:R,compositionStart:r,mediaStart:o,scheduledAt:C,priorMuted:W,priorVolume:t.volume,mediaPlaybackRate:g,bounded:Number.isFinite(c)&&c>0};return this._activeSources.push(Z),this._paused=!1,b.addEventListener("ended",()=>this.handleSourceEnded(b,Z,t,W)),Z}catch(f){return U("webAudioTransport.schedule",f),null}}releaseRouted(t){let n=this._activeSources.find(r=>r.el===t&&r.sourceKind==="media-element");n&&(this._activeSources.splice(this._activeSources.indexOf(n),1),this.dispose(n,!1),this._handedOver.add(t))}hasHandedOverSources(){return this._activeSources.some(t=>ci(t)&&this._handedOver.has(t.el))}setRate(t){let n=wE(t);if(n===this._rate)return!1;this._ctx&&!this._paused&&(this._rateAnchorComp=this.getTime(),this._rateAnchorCtx=this._ctx.currentTime),this._rate=n;for(let r of this._activeSources)if(ci(r))try{r.sourceNode.playbackRate.value=n*r.mediaPlaybackRate,r.fx?.setRate(n),this._ctx&&!this._paused&&r.fades?.rebook({scheduledAt:this._ctx.currentTime,elapsed:this.getTime()-r.compositionStart,rate:n})}catch(o){U("webAudioTransport.setRate",o)}return this.setBusRate(n),!0}setBusRate(t){let n=[...this._groups.values(),...this._master?[this._master]:[]];for(let r of n)try{r.fx?.setRate(t)}catch(o){U("webAudioTransport.setRate.bus",o)}}hasBoundedActiveSources(){return this._activeSources.some(t=>ci(t)&&t.bounded)}stopAll(){for(let t of this._activeSources)this.dispose(t);this._activeSources=[],this.reconnectHandedOver(),this._paused=!0,this._playGeneration+=1,this.rest()}reconnectHandedOver(){for(let t of this._handedOver)try{this._ctx&&this._mediaElementSources.get(t)?.connect(this._ctx.destination)}catch(n){U("webAudioTransport.reconnectHandedOver",n)}this._handedOver.clear()}releaseDetached(){this._activeSources=this._activeSources.filter(t=>t.el.isConnected?!0:(this.dispose(t,!1),!1))}dispose(t,n=!0){t.unfollow?.();try{ci(t)&&t.sourceNode.stop(),t.sourceNode.disconnect(),t.fx?.dispose(),t.fades?.node.disconnect(),t.dipNode?.disconnect(),t.clipGainNode.disconnect(),t.laneNode.disconnect(),t.gainNode.disconnect()}catch{}ci(t)?t.el.muted=t.priorMuted:(t.el.volume=t.priorVolume,this._ctx&&n&&t.sourceNode.connect(this._ctx.destination))}setVolume(t){this._masterVolume=Math.max(0,Math.min(1,t)),this.applyMasterGain()}setElementVolume(t,n,r=1,o=n){for(let i of this._activeSources)if(i.el===t)try{i.sourceKind==="media-element"&&(i.el.volume=1),i.gainNode.gain.value=ct(i.fades?o:n),i.clipGainNode.gain.value=ct(r)}catch(s){U("webAudioTransport.setElementVolume",s)}}setMuted(t){this._masterMuted=t,this.applyMasterGain()}applyMasterGain(){this._monitorGain&&(this._monitorGain.gain.value=this._masterMuted?0:this._masterVolume)}ownsClock(){return!this._paused&&this._activeSources.some(ci)}ownsElement(t){return!this._paused&&this._activeSources.some(n=>n.el===t&&ci(n))}routesElement(t){return!this._paused&&this._activeSources.some(n=>n.el===t)}destroy(){this.stopAll(),this.stopMetering();for(let t of this._groups.values())t.dispose();if(this._groups.clear(),this._master?.fx?.dispose(),this._master=null,this._bufferCache.clear(),this._failedSrcs.clear(),this._mediaElementSources=new WeakMap,this._playingCaptured.clear(),this._suspendPending=!1,this._restTimer!==null&&fe(this._restTimer),this._restTimer=null,this._ctx)try{this._ctx.close()}catch{}this._ctx=null,this._masterGain=null,this._busOut=null,this._monitorGain=null,this._masterVolume=1,this._masterMuted=!1}};var Zl="data-hf-studio-manual-edit-gesture";var ID=`[${Zl}]`;function DD(e,t){let n=e.defaultView?.MutationObserver??globalThis.MutationObserver;if(!n||!e.documentElement)return{isActive:()=>e.querySelector(ID)!=null,observing:!1,disconnect:()=>{}};let r=new Set(e.querySelectorAll(ID)),o=a=>{for(let l of a){let c=l.target;Ce(c)&&(c.hasAttribute(Zl)?r.add(c):r.delete(c))}},i=a=>{a.length!==0&&(o(a),t())},s=new n(i);return s.observe(e.documentElement,{subtree:!0,attributes:!0,attributeFilter:[Zl]}),{observing:!0,isActive:()=>{i(s.takeRecords());for(let a of r){if(a.isConnected&&a.hasAttribute(Zl))return!0;r.delete(a)}return!1},disconnect:()=>{s.disconnect(),r.clear()}}}var vr=e=>({ok:!1,reason:e});function _E(e,t){if(e<=0)return vr("non-positive");let n=e/t;return n<1||n>240?vr("out-of-range"):{ok:!0,value:{num:e,den:t}}}function _Z(e){return Number.isFinite(e)?Number.isInteger(e)?_E(e,1):vr("ambiguous-decimal"):vr("not-a-number")}function RZ(e){let t=e.split("/");if(t.length!==2)return vr("invalid-fraction");let n=Number(t[0]),r=Number(t[1]);return!Number.isFinite(n)||!Number.isFinite(r)?vr("not-a-number"):!Number.isInteger(n)||!Number.isInteger(r)||r<=0?vr("invalid-fraction"):_E(n,r)}function OD(e){if(typeof e=="number")return _Z(e);let t=e.trim();return t===""?vr("empty"):t.includes("/")?RZ(t):/^-?\\d+$/.test(t)?_E(Number(t),1):vr(/^-?\\d*\\.\\d+$/.test(t)?"ambiguous-decimal":"not-a-number")}var HD=333.3333333333333,RE=1e3*60/60;function GD(e){return e.isPlaying&&e.hasCapturedTimeline&&e.currentTimeSeconds<2?!1:e.compositionChanged===!0?!0:e.isPlaying?e.playingPollDue===!0:Number.isInteger(e.tick)&&e.tick>0&&e.tick%60===0}var MZ=/^\\s*spring\\(\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))\\s*\\)\\s*$/;function BD(e){return Math.max(0,Math.min(1,e))}function WD(e){let t=MZ.exec(e);if(!t)return null;let n=Number(t[1]);return Number.isFinite(n)?BD(n):null}function UD(e,t){if(!Number.isFinite(e))return e;if(e<=0)return 0;if(e>=1)return 1;let n=BD(t),r=12-n*6,o=Math.PI*2*(1+n*1.5),i=1-Math.exp(-r)*Math.cos(o);return(1-Math.exp(-r*e)*Math.cos(o*e))/i}var CZ=/^\\s*wiggle\\(\\s*(\\d+)\\s*,\\s*(easeOut|easeInOut|anticipate|uniform)\\s*(?:,\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?)\\s*)?\\)\\s*$/,kZ=Math.PI*2;function LZ(e){let t=CZ.exec(e);if(!t)return null;let n=Number(t[1]);if(!Number.isSafeInteger(n)||n<1)return null;let r=t[2];if(r!=="easeOut"&&r!=="easeInOut"&&r!=="anticipate"&&r!=="uniform")return null;if(t[3]===void 0)return{wiggles:n,type:r};let o=Number(t[3]);return!Number.isFinite(o)||o<0||o>1?null:{wiggles:n,type:r,amplitude:o}}function PZ(e,t,n,r){if(!Number.isFinite(e))return e;if(e<=0)return 0;if(e>=1)return 1;let o=r??(n==="easeInOut"?.08:n==="uniform"?.14:n==="anticipate"?.12:.16),i=n==="easeInOut"?o*Math.sin(Math.PI*e):n==="uniform"?o:o*(1-e);return e+(n==="anticipate"?-1:1)*i*Math.sin(kZ*t*e)}function VD(e,t){let n=LZ(e);if(!n)return null;let r=`${n.wiggles}:${n.type}:${n.amplitude??"default"}`,o=t?.get(r);if(o)return o;let i=s=>PZ(s,n.wiggles,n.type,n.amplitude);return t?.set(r,i),i}var NZ=24,$D=e=>e>=1?1:0,FZ=e=>e,Rm=String.raw`([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)`,IZ=new RegExp(String.raw`^\\s*M\\s*0\\s*,\\s*0\\s+C\\s*${Rm}\\s*,\\s*${Rm}\\s+${Rm}\\s*,\\s*${Rm}\\s+1\\s*,\\s*1\\s*$`,"i");function jD(e,t,n){let r=1-e;return 3*r*r*e*t+3*r*e*e*n+e*e*e}function DZ(e,t,n,r,o){if(!Number.isFinite(e))return e;if(e<=0)return 0;if(e>=1)return 1;let i=0,s=1;for(let a=0;a<NZ;a+=1){let l=(i+s)/2;jD(l,t,r)<e?i=l:s=l}return jD((i+s)/2,n,o)}function OZ(e){let t=IZ.exec(e);if(!t)return null;let n=Number(t[1]),r=Number(t[2]),o=Number(t[3]),i=Number(t[4]);return Math.min(n,o)<0||Math.max(n,o)>1?null:s=>DZ(s,n,r,o,i)}function HZ(e,t){if(!e.startsWith("spring("))return null;let n=WD(e);if(n===null)return null;let r=t.get(n);if(r)return r;let o=i=>UD(i,n);return t.set(n,o),o}function GZ(e,t){if(!e.startsWith("custom(")||!e.endsWith(")"))return null;let n=e.slice(7,-1),r=t.get(n);if(r)return r;let o=OZ(n);return o&&t.set(n,o),o}function qD(e){if(e.__hfCustomEaseInstalled)return!0;let t=e.parseEase;if(!t)return!1;let n=new Map,r=new Map,o=new Map,i=l=>typeof l!="string"?null:l==="hold"?$D:VD(l,o)??HZ(l,r)??GZ(l,n),s=(l,c,d=[])=>{let f=i(l);return f||(typeof l=="string"&&/^(?:hold|spring|wiggle|custom)(?:\\(|$)/.test(l.trim())&&un("custom_ease_parse_failed",{ease:l}),t.call(c,l,...d)??FZ)};e.parseEase=function(c,...d){return s(c,this,d)};let a=e.registerEase;if(typeof a=="function"){a("hold",$D);let l=c=>{let d=f=>f;d.config=(...f)=>s(`${c}(${f.join(",")})`,e),a(c,d)};l("spring"),l("wiggle"),l("custom")}return e.__hfCustomEaseInstalled=!0,!0}var CE="first-frame",BZ=3;function WZ(e){let t=e.ownerDocument?.defaultView;return t&&e instanceof t.Element?!0:e instanceof Element}function UZ(e){if(!WZ(e)||e.tagName!=="AUDIO"&&e.tagName!=="VIDEO")return!1;let t=e.ownerDocument?.defaultView;return t&&e instanceof t.HTMLMediaElement?!0:e instanceof HTMLMediaElement}function VZ(e){return e.hasAttribute("data-start")||e.hasAttribute("data-track-index")}function $Z(e,t,n){let r=e;for(;r;){if(VZ(r)&&!kc(r,{currentTime:0,compositionDuration:Number.POSITIVE_INFINITY,canonicalFps:30,timelineRegistry:n,resolver:t}))return!1;r=r.parentElement}return!0}function zD(e,t,n,r){return t==="all"?!0:$Z(e,n,r)}function jZ(e,{scope:t="all"}={}){let n=e.defaultView,r=Et({documentRef:e,timelineRegistry:n?.__timelines,includeAuthoredTimingAttrs:!0}),o=ec(e),i=Array.from(e.querySelectorAll("video, audio")).filter(UZ).filter(l=>zD(l,o&&l.preload!=="auto"?CE:t,r,n?.__timelines??{})).filter(l=>l.readyState<BZ),s=Array.from(e.querySelectorAll("img")).filter(l=>zD(l,l.getAttribute("loading")?.toLowerCase()==="lazy"?CE:t,r,n?.__timelines??{})).filter(l=>!l.complete),a=e.fonts?.status==="loading";return{pendingMedia:i,pendingImages:s,fontsLoading:a}}function qZ(e,{pendingMedia:t,pendingImages:n,fontsLoading:r},o){let i=t.map(l=>new Promise(c=>{if(l.error){c();return}let d=()=>{l.removeEventListener("canplay",d),l.removeEventListener("error",d),o.removeEventListener("abort",d),c()};l.addEventListener("canplay",d),l.addEventListener("error",d),o.addEventListener("abort",d,{once:!0})})),s=n.map(l=>l.decode?l.decode().catch(()=>{}):Promise.resolve()),a=r&&e.fonts?e.fonts.ready.then(()=>{}):Promise.resolve();return Promise.all([...i,...s,a]).then(()=>{})}function zZ(e,t,{scope:n="all"}={}){let r=jZ(e,{scope:n});return r.pendingMedia.length===0&&r.pendingImages.length===0&&!r.fontsLoading?null:qZ(e,r,t)}var KZ=50;function XZ(e,t){let n=e.defaultView;return!n||n.__renderReady||!n.__hf?null:new Promise(r=>{let o,i=()=>{o!==void 0&&clearTimeout(o),t.removeEventListener("abort",i),r()};if(t.aborted){i();return}t.addEventListener("abort",i,{once:!0});let s=()=>{if(n.__renderReady){i();return}o=setTimeout(s,KZ)};s()})}var YZ=50,JZ=1.5,QZ=2,ZZ=1500;function ME(e,t){return new Promise(n=>{if(t.aborted){n(-1);return}let r=0,o=()=>{e.cancelAnimationFrame?.(r),n(-1)};t.addEventListener("abort",o,{once:!0}),r=e.requestAnimationFrame(i=>{t.removeEventListener("abort",o),n(i)})})}function eee(e,t){let n=e.defaultView;return n?(async()=>{let r=await ME(n,t);if(t.aborted)return;let o=await ME(n,t),i=o-r,s=0;for(;!t.aborted&&s<QZ;){if(o-r>=ZZ)return;let a=await ME(n,t);if(t.aborted)return;let l=a-o;i=Math.min(i,l),s=l<YZ||l<=i*JZ?s+1:0,o=a}})():null}var tee=8e3;function nee(e,t,n={}){let r=n.inputs??[(c,d)=>zZ(c,d,{scope:n.scope}),XZ,eee],o=new AbortController,i=r.map(c=>c(e,o.signal)).filter(c=>c!==null);if(i.length===0){t({timedOut:!1});return}let s=n.timeoutMs??tee,a,l=new Promise(c=>{a=setTimeout(()=>c("timed-out"),s)});Promise.race([Promise.all(i).then(()=>"done"),l]).then(c=>{clearTimeout(a),o.abort(),t({timedOut:c==="timed-out"})})}function KD(e,t,n={}){nee(e,t,{...n,scope:CE})}var PE=new Map,eu=new Map,kE=new Map,LE=()=>{},YD=()=>{},XD=0;function NE(e){return/^[a-z][a-z0-9-]{0,63}$/.test(e)}function JD(e){let t=(kE.get(e)??0)+1;return kE.set(e,t),t}function QD(e){return typeof e=="number"&&Number.isSafeInteger(e)&&e>0?e:(XD-=1,XD)}function FE(e,t){let n=eu.get(e);if(!n)return;let r=()=>kE.get(e)===t.generation&&eu.get(e)===n;try{Promise.resolve(n(t.payload)).then(()=>{r()&&YD(e,t.requestId)},o=>{r()&&LE(e,t.requestId,o)})}catch(o){r()&&LE(e,t.requestId,o)}}function ZD(e){LE=e}function eO(e){YD=e}function Mm(e,t,n){if(!NE(e))return;let r={payload:t,requestId:QD(n),generation:JD(e)};PE.set(e,r),FE(e,r)}function Cm(e,t){NE(e)&&(PE.delete(e),FE(e,{payload:void 0,requestId:QD(t),generation:JD(e)}))}function tO(e,t){if(!NE(e))throw new Error(`Invalid HyperFrames runtime-data channel: ${e}`);eu.set(e,t);let n=PE.get(e);return n&&FE(e,n),()=>{eu.get(e)===t&&eu.delete(e)}}var nO=!1;function Yn(e){if(e){if(typeof e.pause!="function"){nO||(nO=!0,un("timeline_missing_pause",{}));return}try{e.pause()}catch(t){U("runtime.timeline.pause",t)}}}function iee(e){let t=e;if(typeof t.remove=="function")for(let n of e.getChildren?.(!1,!0,!1)??[])n.data===Vo&&t.remove(n)}function see(){let e=window.__HF_EXPORT_RENDER_SEEK_CONFIG,t=e?.fps,n=e?.fpsSource,r=Number(t);return!e||t==null?{fps:null,source:"default",rawFpsSource:n,rawFps:t,fallbackReason:"missing"}:!Number.isFinite(r)||r<=0?{fps:null,source:"default",rawFpsSource:n,rawFps:t,fallbackReason:"invalid"}:{fps:r,source:n==="render-options"||n==="default"?n:"unknown",rawFpsSource:n,rawFps:t,fallbackReason:e.fpsFallbackReason}}function aee(){let e=z1(),t=QI();return rl.filter(n=>e.includes(n)||t.includes(n))}function lee(){let e=OD(wt()?.getAttribute("data-fps")??"");return e.ok?e.value.num/e.value.den:null}function uee(e,t){return t!==null&&e.length===t.length&&e.every((n,r)=>n===t[r])}var km=class extends Error{constructor(n,r){super(`window.__hf.buildReady[${JSON.stringify(n)}] rejected`);se(this,"key",n);se(this,"reason",r)}};function rO(e,t,n){let r=null,o=!0;return()=>{let i=e();if(i.length===0)return r=null,o=!0,!0;if(uee(i,r))return o;r=i,o=!1;let s=i.length===1?i[0]:Promise.all(i);return Promise.resolve(s).then(()=>{r===i&&(o=!0,t())},a=>{r===i&&(o=!0,n(a),t())}),o}}function tu(e){let t=e.querySelector(`meta[name="${In}"]`)?.getAttribute("content");if(!t)return null;try{return JSON.parse(t)}catch{return null}}var DE=e=>JSON.stringify([Array.from(e.attributes,t=>[t.name,t.value]).filter(([t])=>t!==jo),e.innerHTML]),cee=new Set(["style","preload","src",jo,ro,rt,...rc]),dee=e=>e.split(/\\s+/).filter(t=>t&&!t.startsWith("__hf-")).join(" "),oO=e=>JSON.stringify([Array.from(e.attributes,({name:t,value:n})=>[t,t==="class"?dee(n):t==="poster"?hw(e):n]).filter(([t,n])=>!cee.has(t)&&!((t==="class"||t==="poster")&&!n)).sort(([t],[n])=>t<n?-1:1),e.hasAttribute("data-var-src")?null:Xe(e),e.innerHTML]),nu=new WeakMap,sO=e=>e.localName==="video"||e.localName==="audio",Lm=e=>{if(!Ce(e))return;let t=sO(e)?[e]:e.firstElementChild?e.querySelectorAll("video, audio"):[];for(let n of t)nu.has(n)||nu.set(n,DE(n))},Pm=null;function aO(){typeof MutationObserver>"u"||!tu(document)||(Lm(document.documentElement),Pm=new MutationObserver(e=>{for(let t of e){t.addedNodes.forEach(Lm);let{target:n}=t;Ce(n)&&sO(n)&&nu.set(n,DE(n))}}),Pm.observe(document.documentElement,{childList:!0,subtree:!0}))}function lO(){let e=o=>{o?.config?.({force3D:!1}),nR(o)},t=Object.getOwnPropertyDescriptor(window,"gsap"),n=window.gsap;if(e(n),t?.configurable===!1||t?.get?.hfFlat)return;let r=Object.assign(()=>t?.get?t.get.call(window):n,{hfFlat:!0});Object.defineProperty(window,"gsap",{configurable:!0,enumerable:!0,get:r,set:o=>{t?.set?t.set.call(window,o):n=o,e(o)}})}var fee=new Map([["image",["href","xlink:href"]],["object",["data"]]]),mee=1e3,pee=16;function hee(){let e;return()=>e??(e=document.getAnimations())}var IE=e=>or(e)||Ee(e)&&Ta(e)&&LA({volume:Number.parseFloat(e.dataset.volume??""),fxChain:e.getAttribute("data-fx-chain"),automation:e.getAttribute("data-automation"),audioGroup:e.getAttribute("data-audio-group"),masterChain:mT(e.ownerDocument)}),OE="audio[data-start], video[data-start]",gee=()=>Array.from(document.querySelectorAll(OE)).flatMap(e=>Re(e)?PA(e)??[]:[]);function bee(e,t){return nt()&&or(e)&&!UA(e)&&t.fitsDecodeBudget(e)&&typeof Yt(e)=="number"&&Lt(e)===1}var Ls=e=>Array.from(e.querySelectorAll(OE)).filter(IE);function iO(e){let t=e.matches(`[${nc}]`)?[e]:Array.from(e.querySelectorAll(`img[${nc}]`)).filter(n=>n.closest("[data-start]")===e);for(let n of t)n.setAttribute("loading","eager")}function uO(){let e=Cc(),t,n=s_(),r=0,o,i,s=window.parent!==window,a=u=>s&&u.hasAttribute(gn);Pm?.disconnect(),Pm=null,tu(document)&&Lm(document.documentElement);let l=()=>{};ak(_e),ZD((u,p,h)=>{_e({source:"hf-preview",type:"runtime-data-error",channel:u,requestId:p,message:h instanceof Error?h.message:String(h)})}),eO((u,p)=>{try{l()}catch(h){_e({source:"hf-preview",type:"runtime-data-error",channel:u,requestId:p,message:h instanceof Error?h.message:String(h)});return}_e({source:"hf-preview",type:"runtime-data-applied",channel:u,requestId:p})}),Qa(document),Hf(document),pT(document),kN(document);let c=see();e.canonicalFps=c.fps??lee()??e.canonicalFps;let d=c.fps??(window.__HF_REPLAY_SKIPPED_FRAMES?e.canonicalFps:void 0);if(KA(e.canonicalFps),window.__HF_EXPORT_RENDER_SEEK_CONFIG){let u=JSON.stringify({canonicalFps:e.canonicalFps,source:c.source,rawFpsSource:c.rawFpsSource,rawFps:c.rawFps,fallbackReason:c.fallbackReason});globalThis.console.info(`[hyperframes] render runtime fps ${u}`)}let f=null,m=null,g=null,E=[],b=new Set,S=null,v=new Set,A=(u,p,h)=>{v.has(u)||(v.add(u),un(p,h))};if(typeof window.__hfRuntimeTeardown=="function")try{window.__hfRuntimeTeardown()}catch(u){U("runtime.init.site1",u)}let x=new wm;e.transportClock=x;let C=new _m,O=null,P=()=>O??(O=C.open());window.__hf=window.__hf||{};let M=u=>u.closest("[data-hidden]")!==null||jc(u.ownerDocument,u),N=()=>{let u=window.gsap,p=window;if(!(!u?.registerPlugin||p.__hfAutoNoopRegistered))try{u.registerPlugin({name:"_auto",init:()=>!1}),p.__hfAutoNoopRegistered=!0}catch(h){A("auto_marker_install_failed","auto_marker_install_failed",{reason:"threw"}),U("runtime.autoMarker.install",h)}},R=()=>{let u=window.gsap;if(!u){A("custom_ease_missing_gsap","custom_ease_install_failed",{reason:"missing_gsap"});return}try{qD(u)||A("custom_ease_no_parse_ease","custom_ease_install_failed",{reason:"no_parseEase"})}catch(p){A("custom_ease_install_threw","custom_ease_install_failed",{reason:"threw"}),U("runtime.customEase.install",p)}};N(),R(),document.documentElement&&(document.documentElement.style.margin="0",document.documentElement.style.padding="0",document.documentElement.style.overflow="hidden"),document.body&&(document.body.style.margin="0",document.body.style.padding="0",document.body.style.overflow="hidden");try{Xk(document)}catch(u){U("runtime.init.cssVariables",u)}if(window.__timelines=window.__timelines||{},Array.isArray(window.__timelines)){let u=window.__timelines,p=wt()?.getAttribute("data-composition-id")??"root",h={};if(u.length===1)h[p]=u[0];else for(let y=0;y<u.length;y++)h[`tl-${y}`]=u[y];window.__timelines=h}let H=wt();H&&!H.hasAttribute("data-start")&&H.setAttribute("data-start","0");let W=u=>{E.push(u)};W(()=>{r++,o=void 0,fe(i),n.destroy(),delete window.__hf?.setPausedVideoFrameProvider});let Z=(u,p,h)=>{let y=h??`${u}:${JSON.stringify(p)}`;b.has(y)||(b.add(y),_e({source:"hf-preview",type:"diagnostic",code:u,details:p}))},te=u=>{let p={scale:1,focusX:960,focusY:540},h=[],y=[],w={time:u.getTime(),duration:u.getDuration(),isPlaying:u.isPlaying(),renderMode:!1,timelineDirty:!1};return{play:u.play,pause:u.pause,seek:u.seek,getTime:u.getTime,getDuration:u.getDuration,isPlaying:u.isPlaying,getMainTimeline:()=>null,getElementBounds:()=>{},getElementsAtPoint:()=>{},setElementPosition:()=>{},previewElementPosition:()=>{},setElementKeyframes:()=>{},setElementScale:()=>{},setElementFontSize:()=>{},setElementTextContent:()=>{},setElementTextColor:()=>{},setElementTextShadow:()=>{},setElementTextFontWeight:()=>{},setElementTextFontFamily:()=>{},setElementTextOutline:()=>{},setElementTextHighlight:()=>{},setElementVolume:()=>{},setStageZoom:()=>{},getStageZoom:()=>p,setStageZoomKeyframes:()=>{},getStageZoomKeyframes:()=>h,addElement:()=>!1,removeElement:()=>!1,updateElementTiming:()=>!1,setElementTiming:()=>{},updateElementSrc:()=>!1,updateElementLayer:()=>!1,updateElementBasePosition:()=>!1,markTimelineDirty:()=>{},isTimelineDirty:()=>!1,rebuildTimeline:()=>{},ensureTimeline:()=>{},enableRenderMode:()=>{},disableRenderMode:()=>{},renderSeek:u.renderSeek,getElementVisibility:()=>({visible:!1}),getVisibleElements:()=>y,getRenderState:()=>({...w,time:u.getTime(),duration:u.getDuration(),isPlaying:u.isPlaying()})}},X=.75,B=.05,$=100,ee=240,k=u=>{if(u instanceof Error)return u.message||String(u);if(typeof u=="string")return u;try{return JSON.stringify(u)}catch{return String(u??"")}},D=u=>{let p=u.toLowerCase();return p.includes("cannot read properties of null")||p.includes("cannot set properties of null")?{code:"runtime_null_dom_access",category:"dom-null-access"}:p.includes("failed to execute \'queryselector\'")?{code:"runtime_invalid_selector",category:"selector-invalid"}:p.includes("is not defined")?{code:"runtime_reference_missing",category:"reference-missing"}:{code:"runtime_script_error",category:"script-error"}},T=u=>{let p=Wo(u);return p===null?null:`${p}px`},L=null,V=!1,K=()=>{if(!V)return wt();if(dS(),Ot&&!et&&L?.revision===xo&&(L.el===null||L.el.isConnected))return L.el;let u=wt();return L={revision:xo,el:u},u},ce=()=>{let u=K();if(!u)return;let p=T(u.getAttribute("data-width")),h=T(u.getAttribute("data-height"));p&&(u.style.width=p),h&&(u.style.height=h),p&&u.style.setProperty("--comp-width",p),h&&u.style.setProperty("--comp-height",h),p&&(document.documentElement.style.width=p),h&&(document.documentElement.style.height=h),p&&(document.body.style.width=p),h&&(document.body.style.height=h)},Le=()=>{let u=K(),p=Array.from(document.querySelectorAll("[data-composition-id]")).filter(h=>h.hasAttribute("data-duration")||h.hasAttribute("data-end"));for(let h of p){if(u&&h===u)continue;let y=h.getAttribute("data-duration"),w=h.getAttribute("data-end");y!=null&&!h.hasAttribute(Ir)&&h.setAttribute(Ir,y),w!=null&&!h.hasAttribute(Dr)&&h.setAttribute(Dr,w),h.removeAttribute("data-duration"),h.removeAttribute("data-end")}},Ge=new WeakMap,q=u=>[u.className,u.style.position,u.style.top,u.style.left,u.style.width,u.style.height,u.style.transform,u.getAttribute("data-width"),u.getAttribute("data-height")].join("|"),Q=()=>{let u=K();if(!u)return;u.style.position||(u.style.position="relative"),u.style.overflow="hidden";let p=T(u.getAttribute("data-width")),h=T(u.getAttribute("data-height"));p&&(u.style.width=p),h&&(u.style.height=h);let y=Array.from(u.children).filter(_=>{let F=_.tagName.toLowerCase();return F==="script"||F==="style"||F==="link"||F==="meta"||!_.hasAttribute("data-start")||_.hasAttribute(gn)?!1:Ge.get(_)!==q(_)}),w=y.filter(_=>_.style.getPropertyValue("display")==="none").map(_=>({el:_,priority:_.style.getPropertyPriority("display")}));for(let{el:_}of w)_.style.removeProperty("display");for(let _ of y){let F=_.tagName.toLowerCase(),j=(_.style.top==="0px"||_.style.top==="0")&&(_.style.left==="0px"||_.style.left==="0")&&_.style.width==="100%"&&_.style.height==="100%",G=/translate\\(\\s*-50%\\s*,\\s*-50%\\s*\\)/.test(_.style.transform);if(j&&G&&!_.hasAttribute("data-width")&&!_.hasAttribute("data-height")){let le=_.style.top,de=_.style.left,ie=_.style.width,Me=_.style.height;_.style.top="",_.style.left="",_.style.width="",_.style.height="";let Ke=window.getComputedStyle(_);Ke.top!=="auto"||Ke.bottom!=="auto"||Ke.left!=="auto"||Ke.right!=="auto"||Ke.width!=="0px"||Ke.height!=="0px"||(_.style.top=le,_.style.left=de,_.style.width=ie,_.style.height=Me)}let Y=window.getComputedStyle(_),I=Y.position;if(I!=="absolute"&&I!=="fixed"&&(_.style.position="absolute"),F!=="audio"){let le=F==="img"||F==="video",de=T(_.getAttribute("data-width")),ie=T(_.getAttribute("data-height")),Me=Y.width!=="0px"&&Y.width!=="auto",Ke=Y.height!=="0px"&&Y.height!=="auto";de?!_.style.width&&!Me&&(_.style.width=de):!le&&!_.style.width&&Y.width==="0px"&&(_.style.width="100%"),ie?!_.style.height&&!Ke&&(_.style.height=ie):!le&&!_.style.height&&Y.height==="0px"&&(_.style.height="100%")}}for(let{el:_,priority:F}of w)_.style.setProperty("display","none",F);if(document.readyState==="complete")for(let _ of y)Ge.set(_,q(_))},J=u=>Et({timelineRegistry:window.__timelines??{},includeAuthoredTimingAttrs:u}),me=null,Se=u=>{let p=me;me=J(!0);try{return u()}finally{me=p}},ge=u=>u&&me?me:J(u),ae=(u,p=0,h)=>ge(h?.includeAuthoredTimingAttrs??!0).resolveStartForElement(u,p),ne=(u,p)=>ge(p?.includeAuthoredTimingAttrs??!0).resolveDurationForElement(u),bt=u=>{let p=u.closest("[data-composition-id]"),h=p?ae(p,0):null,y=p?ne(p,{includeAuthoredTimingAttrs:!0}):null;return{compositionRoot:p,inheritedStart:h,inheritedDuration:y}},Qe=u=>ge(!0).resolveHostSlotsForElement(u),Ze=(u,p)=>{let h=je(u.dataset.duration),y=h!=null&&h>0?p+h:1/0;return Uo({start:p,end:y},Qe(u))},Fe=u=>ge(!0).resolveMediaStartForElement(u);window.__hfResolveMediaStartSeconds=Fe,E.push(()=>{window.__hfResolveMediaStartSeconds===Fe&&delete window.__hfResolveMediaStartSeconds});let dn=!!document.querySelector("[data-composition-src]"),Tr=!1;{let u=document.querySelectorAll("[data-composition-id]:not([data-composition-src])");for(let p of u){let h=p.getAttribute("data-composition-id");if(h&&p.children.length===0&&Uf(document,h)){Tr=!0;break}}}let Nn=!dn&&!Tr,qe=u=>{let p=lr(u);return p==null?null:Math.max(0,p)},it=u=>typeof u=="number"&&Number.isFinite(u)&&u>cr,$e=()=>Array.from(document.querySelectorAll("video[data-start], audio[data-start]")).length===0?null:Se(()=>Fh(document,{mediaStart:Fe,mediaDuration:Bo})),en=()=>{let u=K();if(!u)return null;let p=window.__timelines??{},h=Et({timelineRegistry:p,includeAuthoredTimingAttrs:!0});return Ih(u,h)},Eo=()=>{let u=window;return!!(u.lottie||u.DotLottie)},So=()=>{let u=K();if(!u)return ya({authoredDurationSeconds:null,clipEndsSeconds:[]});let p=Et({timelineRegistry:window.__timelines??{},includeAuthoredTimingAttrs:!0});return Dh(u,p,{unregisteredLottie:Eo()})},di=null,lu=()=>{if(et)return So();let u=vo();return di?.revision!==u&&(di={revision:u,result:So()}),di.result},qm=(u,p)=>{window.__hf=window.__hf||{},window.__hf.lengthSource=p?{from:"media",tag:p.tagName.toLowerCase(),src:Xe(p)??p.currentSrc??"",trimmed:p.hasAttribute("data-duration")||p.hasAttribute("data-end")}:{from:u}},oe=u=>{window.__hf=window.__hf||{},window.__hf.durationSource={source:u.source,seconds:u.seconds,pendingClips:u.pendingClips},u.source==="derived"&&Z("composition_duration_derived",{source:u.source,seconds:u.seconds,pendingClips:u.pendingClips},`composition_duration_derived:${u.seconds}`)},be=()=>{let u=$e();return u&&we(u.seconds)!==null?u:null},we=u=>typeof u!="number"||!Number.isFinite(u)||u<=cr?null:u,$t=u=>it(u)?Math.max(cr,u*X):cr,jt=(u=!1)=>{let p=0;for(let h of e.deterministicAdapters){let y=u?h.getAnimationCycleEndSeconds:h.getInferredDurationSeconds;if(typeof y!="function")continue;let w=null;try{w=y()}catch(_){U("runtime.init.adapterDuration",_)}typeof w=="number"&&Number.isFinite(w)&&w>0&&(p=Math.max(p,w))}return p>cr?p:null},et=!1,Jn=()=>et&&window.__HF_EXPORT_RENDER_SEEK_CONFIG!=null,_r=["data-start","data-duration","data-end","data-composition-id","data-composition-src","data-composition-file","data-root","data-hf-authored-duration","data-hf-authored-end","data-hf-auto-start",Ac,"data-playback-rate","data-automation","data-playback-start","data-media-start","id","src"],Rr=[..._r,"data-width","data-height"],uu=LN(Rr),zm=["data-hidden"],oH=Dl(zm.map(u=>`[${u}]`).join(",")),iS=["loadedmetadata","durationchange","emptied"],cu=null,sS=-1,aS=null,lS=Number.NEGATIVE_INFINITY,Ot=null,xo=0,du=new Map,fu=u=>{if(!Ot||et)return Array.from(document.querySelectorAll(u));Is(Ot.takeRecords());let p=du.get(u);if(p)return p;let h=Array.from(document.querySelectorAll(u));return du.set(u,h),h},Mr=()=>{},mu=()=>{xo+=1,du.clear(),Mr()},Is=u=>{let p=u.filter(h=>h.type!=="attributes"||!zm.includes(h.attributeName??""));uu(p)?mu():oH(u)&&du.clear()},uS=()=>{let u=be();return{media:u?.seconds??null,mediaElement:u?.element??null,authoredComposition:en()}},iH=()=>{let u=window.__timelines??{},p="";for(let h of Object.keys(u)){let y=u[h];y&&(p+=`${h}=${qe(y)??"?"};`)}return p},cS=u=>{let p=u.target;Re(p)&&bv(p),!(Re(p)&&Ma(p))&&mu()},Km=(u,p)=>{let h=Ot?.takeRecords()??[];p();let y=Ot?.takeRecords()??[];Is([...h,...y.filter(w=>w.target!==u)])},sH=u=>{let p=Ot?.takeRecords()??[];u(),Ot?.takeRecords(),Is(p)},dS=()=>{if(!(Ot||typeof MutationObserver>"u")){Ot=new MutationObserver(Is),Ot.observe(document.documentElement,{childList:!0,subtree:!0,attributes:!0,attributeFilter:[...Rr,...zm]});for(let u of iS)document.addEventListener(u,cS,!0);E.push(()=>{Ot?.disconnect(),Ot=null,mu();for(let u of iS)document.removeEventListener(u,cS,!0)})}};V=!0;let vo=()=>{dS(),Ot&&Is(Ot.takeRecords());let u=Date.now();if(!x.isPlaying()||u-lS>=RE){lS=u;let p=iH();p!==aS&&(aS=p,mu())}return xo},fS=u=>et?uS():(u??(u=vo()),cu&&sS===u||(sS=u,cu=uS()),cu),st=(u,p=0,h)=>{let y=null,w=null,_=Oh({declared:je(K()?.getAttribute("data-duration")),timeline:()=>qe(u),floors:()=>{let F=fS(h),{media:j,authoredComposition:G}=F;return w=F.mediaElement,[j,G,jt()]},fallback:p,derived:()=>(y=lu(),y.seconds??0)});return y?oe(y):window.__hf?.durationSource&&delete window.__hf.durationSource,qm(_.from,_.floorIndex===0?w:null),_.seconds},Xm=new WeakMap,Ym=null,Ds=new Set,mS=()=>{for(let u of Ds)u===e.capturedTimeline||u===Ym?.timeline||(Ds.delete(u),u.kill?.())},Jm=()=>{let u=window.__timelines??{},p=xe=>{let ye=Object.entries(u).filter(ue=>!!ue[1]&&typeof ue[1].play=="function"&&typeof ue[1].pause=="function");if(ye.length!==1)return{timeline:null};let z=ye[0];if(!z)return{timeline:null};let[re,pe]=z;return{timeline:pe,selectedTimelineIds:[re],selectedDurationSeconds:qe(pe),diagnostics:{code:"root_timeline_sole_registered_fallback",details:{reason:xe,soleTimelineId:re}}}},h=Et({timelineRegistry:u,includeAuthoredTimingAttrs:!0}),{media:y,authoredComposition:w}=fS(),_=Math.max(y??0,w??0)||null,F=$t(_),j=xe=>{let ye=document.querySelector(`[data-composition-id="${CSS.escape(xe)}"]`);return ye?h.resolveStartForElement(ye,0):0},G=(xe,ye)=>{let z=j(ye.compositionId);xe.add(ye.timeline,z),Xm.set(pr(ye.timeline),{hostId:ye.compositionId,parent:xe,at:z})},Y=(xe,ye)=>{let z=pr(ye.timeline),re=Xm.get(z);return re&&re.parent===xe&&z.parent===pr(xe)?re:null},I=(xe,ye)=>Math.abs(xe.at-j(ye.compositionId))<1e-6,Ae=(xe,ye)=>{let z=Y(xe,ye);!z||I(z,ye)||G(xe,ye)},le=xe=>{let ye=window.gsap;if(!ye||typeof ye.timeline!="function")return null;let z=ye.timeline({paused:!0});Ds.add(z);for(let re of xe)G(z,re);return rn(ie(z,xe)),z},de=(xe,ye)=>{if(!it(xe))return null;let z=window.gsap;if(!z||typeof z.timeline!="function")return null;let re=z.timeline({paused:!0});if(Ds.add(re),ye){try{re.add(ye,0)}catch(ue){U("runtime.init.site2",ue)}rn(ie(re,[{timeline:ye}]))}let pe=re;if(typeof pe.to=="function")try{pe.to({},{duration:xe,data:Vo})}catch(ue){U("runtime.init.site3",ue)}return re},ie=(xe,ye)=>{if(!xe||typeof xe.getChildren!="function")return[];try{let z=xe.getChildren(!0,!0,!0);return Array.isArray(z)?ye.filter(re=>z.includes(pr(re.timeline))):[]}catch{return[]}},Me=(xe,ye)=>{let z=xe,re={addedIds:[],nested:[]};if(typeof z.getChildren!="function")return re;try{let pe=z.getChildren(!0,!0,!0)??[];if(!Array.isArray(pe))return re;let ue=[];for(let ke of ye){if(pe.includes(pr(ke.timeline))){Ae(xe,ke);continue}try{G(xe,ke),ue.push(ke.compositionId)}catch(Ue){U("runtime.init.site4",Ue)}}return{addedIds:ue,nested:ie(xe,ye)}}catch{return re}},Ke=K(),Oe=Ke?.getAttribute("data-composition-id")??null;if(!Oe)return p("root_missing_composition_id");let lt=u[Oe]??null,ft=(()=>{if(!Ke)return[];let xe=new Set,ye=Array.from(Ke.querySelectorAll("[data-composition-id]")),z=[];for(let re of ye){let pe=re.getAttribute("data-composition-id");if(!pe||pe===Oe||xe.has(pe))continue;xe.add(pe);let ue=u[pe]??null;if(!ue||typeof ue.play!="function"||typeof ue.pause!="function")continue;let ke=qe(ue);z.push({compositionId:pe,timeline:ue,durationSeconds:ke??0})}return z})(),rn=xe=>{for(let ye of xe){let z=ye.timeline;if(typeof z.paused=="function")try{z.paused(!1)}catch(re){U("runtime.init.site5",re)}}};if(lt){let xe=ft.length>0?Me(lt,ft):{addedIds:[],nested:[]},ye=xe.addedIds;if(rn(xe.nested),(ft.length>0||!document.querySelector("[data-composition-id]:not([data-composition-id=\'"+Oe+"\'])"))&&(wo=!0),ye.length>0)try{Jr(lt,lt.time(),!1)}catch{}iee(lt);let z=qe(lt);if(!it(z)&&ft.length>0){let ue=ft.map(tr=>tr.compositionId),ke=le(ft),Ue=qe(ke);if(ke&&it(Ue))return{timeline:ke,selectedTimelineIds:ue,selectedDurationSeconds:Ue,mediaDurationFloorSeconds:y,diagnostics:{code:"root_timeline_unusable_fallback",details:{rootCompositionId:Oe,rootDurationSeconds:z,fallbackKind:"composite_by_root_children",minCandidateDurationSeconds:F,selectedDurationSeconds:Ue,mediaDurationFloorSeconds:y,authoredCompositionDurationFloorSeconds:w,selectedTimelineIds:ue,autoNestedChildren:ye}}};let Ct=de(_??0,lt),Gt=qe(Ct);if(Ct&&it(Gt))return{timeline:Ct,selectedTimelineIds:[Oe],selectedDurationSeconds:Gt,mediaDurationFloorSeconds:y,diagnostics:{code:"root_timeline_unusable_media_floor_fallback",details:{rootCompositionId:Oe,rootDurationSeconds:z,fallbackKind:"media_duration_floor",mediaDurationFloorSeconds:y,authoredCompositionDurationFloorSeconds:w,selectedDurationSeconds:Gt,selectedTimelineIds:[Oe],autoNestedChildren:ye}}}}if(!it(z)&&ft.length===0){let ue=de(_??0,lt),ke=qe(ue);if(ue&&it(ke))return{timeline:ue,selectedTimelineIds:[Oe],selectedDurationSeconds:ke,mediaDurationFloorSeconds:y,diagnostics:{code:"root_timeline_unusable_media_floor_fallback",details:{rootCompositionId:Oe,rootDurationSeconds:z,fallbackKind:"media_duration_floor",mediaDurationFloorSeconds:y,authoredCompositionDurationFloorSeconds:w,selectedDurationSeconds:ke,selectedTimelineIds:[Oe]}}}}let re=je(Ke?.getAttribute("data-duration")),pe=Math.max(it(re)?re:0,w??0);if(pe>0&&it(pe)&&it(z)&&pe>=z+.5){let ue=lt;if(typeof ue.to=="function")try{ue.to({},{duration:0,data:Vo},pe)}catch(Ue){U("runtime.init.site6",Ue)}let ke=qe(lt);if(it(ke))return{timeline:lt,selectedTimelineIds:[Oe],selectedDurationSeconds:ke,mediaDurationFloorSeconds:y,diagnostics:{code:"root_timeline_padded_to_declared_duration",details:{rootCompositionId:Oe,rootDurationSeconds:z,rootDeclaredDur:re,authoredCompositionDurationFloorSeconds:w,newDur:ke}}}}return{timeline:lt,selectedTimelineIds:[Oe],selectedDurationSeconds:z,mediaDurationFloorSeconds:y,diagnostics:ye.length>0?{code:"root_timeline_auto_nested_children",details:{rootCompositionId:Oe,selectedDurationSeconds:z,autoNestedChildren:ye}}:void 0}}if(ft.length>0){let xe=ft.map(ue=>ue.compositionId),ye=Ym,z=ye?.size===ft.length&&it(qe(ye.timeline))&&ft.every(ue=>{let ke=Y(ye.timeline,ue);return ke!==null&&I(ke,ue)})?ye.timeline:null,re=z??le(ft),pe=qe(re);if(re)return z||(Ym={timeline:re,size:ft.length}),{timeline:re,selectedTimelineIds:xe,selectedDurationSeconds:pe,mediaDurationFloorSeconds:y,diagnostics:{code:"root_timeline_missing_fallback",details:{rootCompositionId:Oe,fallbackKind:"composite_by_root_children",minCandidateDurationSeconds:F,selectedDurationSeconds:pe,mediaDurationFloorSeconds:y,selectedTimelineIds:xe}}}}return p("root_composition_id_unmatched_in_registry")},wo=!1,aH=u=>{let p=window.gsap,h=u;if(!(!h||typeof h.getChildren!="function"||!p||typeof p.parseEase!="function"))for(let y of h.getChildren(!0,!0,!0)){let w=y,_=w.timeline;if(!_||!("_ease"in _)||typeof _._ease=="function")continue;let F=w.vars?.keyframes,G=(F&&!Array.isArray(F)?F.ease:void 0)??w.vars?.ease??"none";try{let Y=p.parseEase(G);typeof Y=="function"&&(_._ease=Y)}catch(Y){un("keyframe_ease_repair_failed",{ease:typeof G=="string"?G:String(G)}),U("runtime.keyframeEase.repair",Y)}}},Ao=()=>{if(R(),!Nn)return!1;let u=e.capturedTimeline,p=qe(u),h=it(p);if(u&&h&&wo)return!1;let y=Jm();if(!y.timeline)return!1;if(u&&u===y.timeline)return typeof u.timeScale=="function"&&u.timeScale(e.playbackRate),!1;e.capturedTimeline=y.timeline,mS(),typeof e.capturedTimeline.timeScale=="function"&&e.capturedTimeline.timeScale(e.playbackRate),aH(e.capturedTimeline);let w=st(e.capturedTimeline,0);if(w<=0&&typeof e.capturedTimeline.progress=="function"&&(e.capturedTimeline.progress(1,!0),e.capturedTimeline.progress(0,!1),Yn(e.capturedTimeline)),w>0){try{x.setDuration(w)}catch{}if(typeof e.capturedTimeline.totalTime=="function"){typeof e.capturedTimeline.progress=="function"&&e.capturedTimeline.progress(1e-4,!0);let j=Math.max(0,e.currentTime||0);e.capturedTimeline.totalTime(j,!1),Yn(e.capturedTimeline)}let F=window.__hfStudioManualEditsApply;typeof F=="function"&&F(),Qa(document)}if(y.diagnostics&&_e({source:"hf-preview",type:"diagnostic",code:y.diagnostics.code,details:y.diagnostics.details}),_e({source:"hf-preview",type:"diagnostic",code:"timeline_bound",details:{selectedTimelineIds:y.selectedTimelineIds??[],selectedDurationSeconds:y.selectedDurationSeconds??null,mediaDurationFloorSeconds:y.mediaDurationFloorSeconds??null}}),s){let F=K(),j=w>0?w:0,G=String(j>0?j:1),Y=new Set,I=ie=>ie.tagName.toLowerCase()===Jt,Ae=ie=>ie.closest("[data-hf-ignore], [data-hyperframes-ignore]")!==null,le=new Set(document.querySelectorAll("[data-start]")),de=ie=>{let Me=ie.parentElement;for(;Me&&Me!==F;){if(le.has(Me))return!0;Me=Me.parentElement}return!1};if(e.capturedTimeline.getChildren)try{for(let ie of e.capturedTimeline.getChildren(!0))if(typeof ie.targets=="function")for(let Me of ie.targets())Te(Me)&&Me!==F&&(I(Me)||Ae(Me)||Me.hasAttribute("data-start")||de(Me)||Y.has(Me)||(Y.add(Me),Me.setAttribute("data-start","0"),Me.setAttribute("data-duration",G),Me.setAttribute(gn,"1")))}catch{}if(Te(F))for(let ie of F.querySelectorAll("[id]"))Te(ie)&&ie!==F&&(ie.hasAttribute("data-start")||de(ie)||Y.has(ie)||ie.tagName==="SCRIPT"||ie.tagName==="STYLE"||ie.tagName==="LINK"||I(ie)||Ae(ie)||(Y.add(ie),ie.setAttribute("data-start","0"),ie.setAttribute("data-duration",G),ie.setAttribute(gn,"1")))}let _=Qm();for(let F of qt)Os.delete(F),np(F,_);return!0},lH=()=>{let u=e.capturedTimeline;if(typeof u?.time!="function"||typeof u.totalTime!="function"||typeof u.duration!="function")return;let p=Math.min(Math.max(0,e.currentTime||0),u.duration());Math.abs(u.time()-p)>.001&&u.totalTime(p,!0)},pS=()=>{if(e.tornDown)return;let u=Jm();if(!u.timeline){e.capturedTimeline=null,wo=!1,x.setDuration(st(null,0)),mn(e.currentTime);return}if(e.capturedTimeline!==u.timeline)wo=!1,Ao();else{let p=st(e.capturedTimeline,0);p>0&&p!==x.getDuration()&&(x.setDuration(p),Rt()),lH()}mn(e.currentTime)};l=()=>{pS(),Rt()},window.__hfForceTimelineRebind=pS;let uH=()=>{let u=K();if(!Te(u))return;let p=u.getBoundingClientRect(),h=Wo(u.getAttribute("data-width")),y=Wo(u.getAttribute("data-height")),w=window.getComputedStyle(u),_=h!==null&&y!==null,F=p.width<=0||p.height<=0||u.clientWidth<=0||u.clientHeight<=0;!_||!F||Z("root_stage_layout_zero",{compositionId:u.getAttribute("data-composition-id")??null,declaredWidth:h,declaredHeight:y,rectWidth:Math.round(p.width),rectHeight:Math.round(p.height),clientWidth:u.clientWidth,clientHeight:u.clientHeight,display:w.display,visibility:w.visibility,overflow:w.overflow},`root-stage-layout-zero:${u.getAttribute("data-composition-id")??"unknown"}`)},cH=()=>{e.tornDown||(S!=null&&window.cancelAnimationFrame(S),S=window.requestAnimationFrame(()=>{S=null,uH()}))},dH=()=>{m=u=>{let p=k(u.error??u.message).slice(0,ee);if(!p)return;let h=D(p);_e({source:"hf-preview",type:"diagnostic",code:h.code,details:{category:h.category,message:p,filename:u.filename||null,line:Number.isFinite(u.lineno)?u.lineno:null,column:Number.isFinite(u.colno)?u.colno:null}})},g=u=>{let p=k(u.reason).slice(0,ee);if(!p)return;let h=D(p);_e({source:"hf-preview",type:"diagnostic",code:`${h.code}_unhandled_rejection`,details:{category:`${h.category}-unhandled-rejection`,message:p}})},window.addEventListener("error",m),window.addEventListener("unhandledrejection",g)},hS=new WeakSet,fH=()=>{let u=Array.from(document.querySelectorAll("img, video, audio, source, link[rel=\'stylesheet\']"));for(let h of u){if(hS.has(h))continue;hS.add(h);let y=()=>{if(!Ce(h))return;let w=h.tagName.toLowerCase(),_=Xe(h)??h.getAttribute("href")??h.getAttribute("poster")??null,F=w==="link"?"runtime_stylesheet_load_failed":"runtime_asset_load_failed";Z(F,{tagName:w,assetUrl:_,currentSrc:(xt(h)||Re(h))&&h.currentSrc||null,readyState:Re(h)?h.readyState:null,networkState:Re(h)?h.networkState:null},`${F}:${w}:${_??"unknown"}`)};h.addEventListener("error",y),W(()=>{h.removeEventListener("error",y)})}let p=document.fonts;p&&p.ready.then(()=>{if(e.tornDown)return;let h=Array.from(p).filter(y=>y.status==="error").map(y=>y.family).filter(y=>!!y).slice(0,10);h.length!==0&&Z("runtime_font_load_issue",{failedFamilies:h,totalFaces:Array.from(p).length},`runtime-font-load-issue:${h.join("|")}`)}).catch(()=>{})},mH=(u,p)=>{if(!u.timeline)return!1;let h=e.capturedTimeline;if(h&&h===u.timeline)return!1;let y=Math.max(0,e.currentTime||0);e.capturedTimeline=u.timeline,mS(),typeof e.capturedTimeline.timeScale=="function"&&e.capturedTimeline.timeScale(e.playbackRate);try{Yn(e.capturedTimeline),typeof e.capturedTimeline.seek=="function"&&Jr(e.capturedTimeline,y,!1)}catch(w){U("runtime.init.site7",w)}return _e({source:"hf-preview",type:"diagnostic",code:"timeline_loop_guard_rebind",details:{reason:p,previousTime:y,selectedTimelineIds:u.selectedTimelineIds??[],selectedDurationSeconds:u.selectedDurationSeconds??null,mediaDurationFloorSeconds:u.mediaDurationFloorSeconds??null}}),!0},To=null,gS=!1,qt=new Set,Os=new WeakMap,Qm=()=>{let u;return()=>u??(u=ng(e.capturedTimeline??{}))},pu=()=>{e.tornDown||(To!=null&&fe(To),To=he(()=>{if(e.tornDown||(To=null,Jn()))return;let u=Jm();if(!u.timeline||!it(u.mediaDurationFloorSeconds??null))return;if(!e.capturedTimeline){Ao()&&(Rt(),at(!0));return}if(gS)return;let h=qe(e.capturedTimeline),y=u.selectedDurationSeconds??qe(u.timeline);it(y)&&(!it(h)||y>=h+B)&&mH(u,"manual")&&(gS=!0,_e({source:"hf-preview",type:"diagnostic",code:"timeline_rebind_after_media_metadata",details:{previousDurationSeconds:h??null,selectedDurationSeconds:y??null,selectedTimelineIds:u.selectedTimelineIds??[],mediaDurationFloorSeconds:u.mediaDurationFloorSeconds??null}}),Rt(),at(!0))},$))},bS=u=>{Re(u.currentTarget)&&Q1(u.currentTarget)},yS=u=>{let p=u.currentTarget;e.tornDown||t?.time!==void 0||x.isPlaying()||!Re(p)||lo(p)||Ht(void 0,p)},Zm=u=>Ee(u)&&!nt(),hu=u=>Su&&Hs&&Zm(u)&&u.hasAttribute("data-start")&&!Ma(u),ep=new WeakMap,tp=u=>ep.get(u)===u.src,ES=u=>{hu(u)&&Fe(u)>e.currentTime+Gs?(Wt(u,"metadata"),u.load()):Dc(u)},pH=u=>hu(u)&&ep.has(u)&&!tp(u)&&u.preload==="none",SS=u=>{let p=u.currentTarget;if(hu(p)&&!tp(p)){ep.set(p,p.src),mn(e.currentTime,[p]);return}!Zm(p)||fn.get(p)!==!1||p.readyState===0||(Wt(p,"none"),Km(p,()=>Oc(p,!0)))},xS=u=>{Re(u.currentTarget)&&Z1(u.currentTarget)},vS=u=>{IE(u)&&TD(u)&&ks(u,Cs(u))},wS=u=>{let p=u.currentTarget;Re(p)&&vS(p)},AS=u=>{u.removeEventListener("loadedmetadata",pu),u.removeEventListener("durationchange",pu),u.removeEventListener("loadedmetadata",bS),u.removeEventListener("loadedmetadata",yS),u.removeEventListener("loadedmetadata",SS),u.removeEventListener("loadedmetadata",wS),u.removeEventListener("error",xS),qt.delete(u)},hH=()=>{for(let u of qt)AS(u)},TS=()=>{for(let u of qt)u.isConnected||(AS(u),u.pause(),Ii(u),u.remove());C.releaseDetached()},_S=u=>{let p=Number.parseFloat(u.dataset.volume??"");return Number.isFinite(p)?Math.max(0,Math.min(1,p)):null},gu=()=>{if(e.tornDown)return;let u=Array.from(document.querySelectorAll("video, audio")),p=[],h=Qm();for(let y of u){if(qt.has(y))continue;qt.add(y);let w=_S(y);w!==null&&(y.volume=w),y.addEventListener("loadedmetadata",pu),y.addEventListener("durationchange",pu),y.addEventListener("loadedmetadata",wS),vS(y),y.addEventListener("loadedmetadata",bS),y.addEventListener("loadedmetadata",yS),y.addEventListener("loadedmetadata",SS),y.addEventListener("error",xS),V1(y),ap(y)?p.push(y):ES(y),np(y,h)}p.length>0&&mn(e.currentTime,p)},np=(u,p)=>{Os.has(u)||aT(u,e.capturedTimeline,st(e.capturedTimeline,0),Os,{allowLiveTimelineSeek:!window.__HF_RENDER_CAPTURE_MODE,...p&&{movers:p}})},rp=new WeakMap,gH=u=>{let p=rp.get(u);if(p!==void 0)return p;let h=window.getComputedStyle(u).position,y=h==="static"||h==="relative"||h==="sticky";return rp.set(u,y),y},op=new WeakMap,bH=u=>{let p=op.get(u);if(p!==void 0)return p;let h=u.querySelector("[data-start]")===null;return op.set(u,h),h},yH=()=>{rp=new WeakMap,op=new WeakMap},Qn=new WeakMap,RS=(u,p)=>{if(!Qn.has(u)){let h=u.style.getPropertyValue("display"),y=u.style.getPropertyPriority("display"),w=p&&h==="none"&&!y;Qn.set(u,w?{value:"",priority:""}:{value:h,priority:y})}u.style.display="none"},MS=u=>{let p=Qn.get(u);p&&(Qn.delete(u),p.value?u.style.setProperty("display",p.value,p.priority):u.style.removeProperty("display"))},bu=new Set,yu=!1,CS=u=>Re(u)&&u.hasAttribute("data-start")&&(IE(u)||C.routesElement(u)),kS=u=>CS(u)||Array.from(u.querySelectorAll(OE)).some(CS),LS=new WeakMap,EH=(u,p)=>{for(let h of Ls(document)){if(qc(h)!==u||C.routesElement(h)||M(h))continue;let y=Fe(h),w=je(h.dataset.duration),_=w!=null&&w>0?y+w:1/0;if(Number.isFinite(y)&&p<_)return!0}return!1},SH=u=>{let p=!1;for(let h of fu(Jt)){let y=h.hasAttribute("data-hidden"),w=LS.get(h);w!==y&&(LS.set(h,y),h.id&&(C.setGroupMuted(h.id,y),w&&!y&&EH(h.id,u)&&(p=!0)))}return p},Eu=u=>{let p=st(e.capturedTimeline,0,u);return(h,y)=>kc(h,{currentTime:y,compositionDuration:p,canonicalFps:e.canonicalFps,timelineRegistry:window.__timelines??{},resolver:ge(!0)})},ip=(u,p,h,y)=>{for(let w=u;w&&w!==y;w=w.parentElement)if(mt(w)&&w.hasAttribute("data-start")&&!a(w)&&!h(w,p))return!1;return!0},PS=()=>({canonicalFps:e.canonicalFps,parked:_A(),parkedClips:Nc}),NS=th(),Su=sc(),FS=document.querySelector(`meta[name="${No}"]`)!==null,Hs=!hn(document),xH=dw(u=>Aa(u,{timelineRegistry:window.__timelines??{},resolver:ge(!0)})),fi=new Set,IS=new WeakSet,xu={revision:-1,starts:new WeakMap},vH=(u,p)=>{xu.revision!==p&&(xu={revision:p,starts:new WeakMap});let h=xu.starts.get(u);return h===void 0&&(h=ae(u,Number.NaN),xu.starts.set(u,h)),h},wH=(u,p)=>{if(fi.size===0||!x.isPlaying())return;let h=[];for(let _ of fi){let F=vH(_,p);!(F<=u+Gs)&&_.isConnected&&_.hasAttribute(rt)||(fi.delete(_),_.isConnected&&_.hasAttribute(rt)&&F>u&&h.push(_))}if(h.length===0)return;let y=new Set(h.flatMap(_=>_.closest(`[${bn}]`)??[]));for(let _ of y)_.removeAttribute(bn);let w=eh(h);getComputedStyle(h[0]).visibility,w();for(let _ of y)_.setAttribute(bn,"");for(let _ of h)IS.add(_)},mi=u=>!1,Gs=2,Bs=4,sp=_i(document),AH=.5,vu=null,TH=u=>Xe(u)??u.querySelector("source")?.getAttribute("src")??"",_H=u=>{if(vu?.t===u&&vu.bound===qt.size)return vu.clips;let p=new Map;for(let y of qt){let w=TH(y),_=Fe(y);!y.isConnected||!w||!(_>u)||p.set(w,[...p.get(w)??[],{el:y,start:_}])}let h=new Set;for(let y of p.values()){let w=Math.min(...y.map(_=>_.start));for(let _ of y)_.start<=w+AH&&h.add(_.el)}return vu={t:u,bound:qt.size,clips:h},h},wu=(u,p,h,y=Gs)=>{let w=Re(u)?Fe(u):ae(u,Number.NaN),_=w+(ne(u)??Number.NaN);return w>h&&w<=h+y||_<=h&&_>=h-y||p(u,h+y)},pi=null,ap=u=>Su&&u.hasAttribute("data-start")&&(Ma(u)||hu(u)&&tp(u)&&Number.isFinite(tt(u))||!Hs&&u.readyState===HTMLMediaElement.HAVE_NOTHING),fn=new WeakMap,lp=new WeakMap,hi=new WeakSet,up=new WeakSet,DS=u=>GA(u,()=>!e.tornDown&&fn.get(u)===!0&&Fe(u)>x.now()),OS=u=>u.parentElement?.closest("[data-composition-id]"),HS=3,Ws=new Set,Zn=new Map,zt=[],tn=0,GS=-1,BS=(u,p)=>{let h=u.start-p.start;return Number.isNaN(h)?0:h},WS=u=>{if(GS!==u){zt=Array.from(Zn.values(),({element:p})=>({element:p,start:Fe(p)})).sort(BS),tn=0;for(let p of zt)Zn.set(p.element,p);GS=u}},cp=()=>{let u=zt.length-tn;tn>64&&tn>=u&&(zt=zt.slice(tn),tn=0),zt.length-tn>Zn.size*2+64&&(zt=zt.slice(tn).filter(p=>Zn.get(p.element)===p),tn=0)},RH=u=>{if(Zn.has(u))return;cp();let p={element:u,start:Fe(u)},h=tn,y=zt.length;for(;h<y;){let w=h+Math.floor((y-h)/2);BS(zt[w],p)<=0?h=w+1:y=w}zt.splice(h,0,p),Zn.set(u,p)},US=u=>{Zn.delete(u)&&cp()},VS=["canplay","suspend","error"],$S=u=>{for(let p of VS)u.removeEventListener(p,jS);return Ws.delete(u)},jS=u=>{let p=u.currentTarget;u.type!=="error"&&p.readyState<3||($S(p),qS())},qS=()=>{for(Se(()=>WS(vo()));Ws.size<HS&&tn<zt.length;){let u=zt[tn++];Zn.get(u.element)===u&&(Zn.delete(u.element),u.element.isConnected&&mn(e.currentTime,[u.element]))}cp()},zS=u=>{if(HA(u),DS(u),!(Ws.has(u)||u.readyState>=3)){Ws.add(u);for(let p of VS)u.addEventListener(p,jS)}},MH=u=>{let p=Ni(u,Number.NaN),h=Fn(Array.from(qt).filter(_=>_.isConnected&&Ni(_,Number.NaN)===p&&OS(_)===OS(u))).mediaClips,y=h.find(_=>_.el===u)?.end??Number.NaN,w;for(let _ of h)_.el!==u&&_.start>=y-ma(y)&&!(w&&w.start<=_.start)&&(w=_);!w||!ap(w.el)||(lp.set(w.el,u),fn.get(w.el)!==!0&&(fn.set(w.el,!0),US(w.el),zS(w.el)))},ze=[],KS=()=>x.isPlaying()||ze.length>0,Us=!1,CH=()=>{let u="",p=()=>{let w=gee(),_=JSON.stringify(w);_===u||e.tornDown||(u=_,_e({source:"hf-preview",type:"media-autoplay-blocked",media:w}))};if(p(),typeof MutationObserver>"u")return;let h=!1,y=new MutationObserver(()=>{h||(h=!0,queueMicrotask(()=>{h=!1,p()}))});y.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[..._r,"src","preload","muted","data-has-audio","data-playback-start"]}),E.push(()=>y.disconnect())},XS=(u,p,h,y,w)=>{let _=x.isPlaying()||ze.length>0;p&&_?hi.has(u)||(hi.add(u),MH(u)):hi.delete(u);let F=lp.get(u),j=F!==void 0&&hi.has(F),G=fn.get(u),Y=!p&&!j&&G!==!0&&Ws.size>=HS;Y&&h?RH(u):US(u);let Ae=!p&&!w&&_&&Fe(u)+(ne(u)??Number.NaN)<=y&&(G!==!0||u.networkState===2&&u.readyState<4),le=p||j||h&&!Y&&!Ae;W1(u,p),le&&Hc(u),(p||!le)&&$S(u)&&queueMicrotask(qS);let de=le&&!p&&Fe(u)>x.now(),ie=up.has(u);if(de?up.add(u):up.delete(u),G===le){de&&!ie&&DS(u);return}if(fn.set(u,le),le)(!p||G===void 0)&&(p?Dc(u):zS(u));else{let Me=u.preload!=="none";Wt(u,"none");let Ke=Zm(u);(Ke?G||u.readyState>0||u.networkState===2:Me&&G)&&Km(u,()=>Oc(u,Ke||!Hs))}},YS=(u,p)=>Se(()=>{let h=Eu();for(let y of qt)hi.delete(y);for(let y of qt)fn.get(y)!==!0||p.some(w=>w.el===y)||h(y,u)||wu(y,h,u,Bs)||XS(y,!1,!1,u,!1);for(let{el:y}of p)fn.get(y)===!1&&fn.set(y,!0)}),JS=(u,p)=>pi!==null&&x.isPlaying()&&(p(u,pi)||wu(u,p,pi,Bs)),kH=(u,p,h)=>fn.get(u)===!0&&wu(u,p,h,Bs)||JS(u,p),dp=new WeakMap,QS=new WeakSet,fp=new WeakSet,ZS=new WeakMap,ex=u=>u.style.visibility==="hidden"&&u.style.getPropertyPriority("visibility")!=="important"&&!fp.has(u),mp=new WeakMap,pp=(u,p)=>{for(let h=u.parentElement;h&&h!==p;h=h.parentElement)if(h.hasAttribute("data-start")&&mt(h)&&ex(h))return!0;return!1},hp=new Map,tx=-1,LH=Bs+Gs+1,PH=1,NH=(u,p,h)=>{let y=h(u);if(!y||!Number.isFinite(y.start)||sp&&Re(u))return null;let w=[];for(let _ of[0,Gs,Bs])w.push(y.start-_,y.end-_,y.end+_);for(let _=u.parentElement;_&&_!==p;_=_.parentElement){if(!_.hasAttribute("data-start"))continue;let F=h(_);if(!F||!Number.isFinite(F.start))return null;w.push(F.start,F.end)}return w.filter(_=>Number.isFinite(_))},FH=(u,p,h,y)=>{if(!h||!(Math.abs(p-u)<=PH))return null;if(tx!==y)return hp.clear(),tx=y,null;let w={timelineRegistry:window.__timelines??{},resolver:ge(!0)},_=G=>Aa(G,w),F=Math.min(u,p),j=Math.max(u,p);return G=>{let Y=dp.get(G);if(Y===void 0||Re(G)&&(lp.has(G)||hi.has(G))||!G.hasAttribute(gn)&&G.style.visibility!==(Y?"visible":"hidden")||pp(G,h)!==(mp.get(G)??!1))return!1;let I=hp.get(G);if(I===void 0&&(I=NH(G,h,_),hp.set(G,I)),!I)return!1;for(let Ae of I)if(Ae>=F&&Ae<=j||pi!==null&&Math.abs(Ae-pi)<=LH)return!1;return!0}},IH=(u,p,h,y)=>{if(h!==void 0&&WS(h),mi(u))return;let w=t?.targetTime!==void 0&&!t.committing,_=K(),F=!1,j=Eu(h),G=y===void 0||h===void 0?null:FH(y,u,_,h);for(let I of bu)I.isConnected&&I.hasAttribute("data-hidden")||(MS(I),bu.delete(I),kS(I)&&(yu=!0));for(let I of p){if(!mt(I))continue;if(I.hasAttribute("data-hidden")){bu.has(I)||(bu.add(I),kS(I)&&(yu=!0)),RS(I,!1),(Ee(I)||xt(I))&&f?.setSourceVisibility(I,!1);continue}if(!I.hasAttribute("data-start")||G?.(I))continue;let le=pp(I,_);mp.set(I,le);let de=j(I,u)&&ip(I.parentElement,u,j,_)&&!le;dp.set(I,de);let ie=a(I);if(QS.has(I)||(QS.add(I),I.style.visibility==="hidden"&&fp.add(I)),!ie&&!(de&&ex(I))){let Oe=I.style,lt=Oe.getPropertyPriority("visibility")==="important";!de&&!lt&&!fp.has(I)&&ZS.set(I,Oe.getPropertyValue("visibility"));let xi=de?lt&&ZS.get(I)||"visible":"hidden";Oe.setProperty("visibility",xi,de?"":"important")}I.toggleAttribute(rt,!ie&&!de),!ie&&!de&&!IS.has(I)&&I.isConnected&&fi.add(I);let Me=(NS||Su)&&!de&&wu(I,j,u);Me&&!I.hasAttribute(Fo)&&iO(I),I.toggleAttribute(Fo,Me);let Ke=!w&&Re(I)&&qt.has(I);Ke&&pH(I)?(fn.delete(I),ES(I)):Ke&&ap(I)&&XS(I,de,Hs&&(sp?_H(u).has(I):Me||kH(I,j,u)),u,Hs&&JS(I,j)),Re(I)&&$1(I,de),!Re(I)&&!xt(I)&&(F=!0),(Ee(I)||xt(I))&&f?.setSourceVisibility(I,de),de?MS(I):gH(I)&&bH(I)&&RS(I,!0)}F&&Kv()&&f?.refresh(),xH(u);let Y=SH(u);if((yu||Y)&&x.isPlaying()){C.stopAll();for(let I of Ls(document))M(I)&&(I.volume=0);Op()}yu=!1},DH=u=>{let p=K(),h=fu("[data-start]").filter(y=>dp.has(y)&&pp(y,p)!==(mp.get(y)??!1));h.length>0&&mn(u,h)},mn=(u,p=fu("[data-start], [data-hidden]"),h,y)=>Se(()=>IH(u,p,h,y)),OH=u=>Se(()=>{if(!NS)return[];let p=K(),h=Eu();return Array.from(document.images).filter(y=>y.closest(`[data-start]:not([${gn}])[style*="visibility: hidden"]`)!==null&&(y.closest(ic)!==null||!y.complete)&&ip(y,u,h,p))}),Vs=null,er=null,Cr=[],nx=u=>u.hasAttribute("data-start")||!!bt(u).compositionRoot,Fn=u=>S_({elements:u,shouldIncludeElement:nx,resolveStartSeconds:p=>Fe(p),resolveDurationSeconds:p=>{let h=bt(p),y=Fe(p),w=h.inheritedStart!=null&&h.inheritedDuration!=null&&h.inheritedDuration>0?Math.max(0,h.inheritedStart+h.inheritedDuration-y):null,_=Number.isFinite(tt(p))?On(p,tt(p)):null,F=je(p.dataset.duration),j=F!=null&&F>0?F:null;return E_({isVideo:p.tagName==="VIDEO",loops:p.loop,sourceDuration:_,hostRemaining:w,explicitDuration:j})},resolveHostSlots:Qe}),rx=(u=vo())=>{if(Vs&&Vs.revision===u)return Vs;let p=Fn().mediaClips;return Vs={revision:u,clips:p,byStart:[...p].sort((h,y)=>h.start-y.start),byEnd:[...p].sort((h,y)=>h.end-y.end)},er=null,Cr=[],Vs},gp=(u,p,h,y)=>{let w=0,_=u.length;for(;w<_;){let j=w+_>>1;p(u[j])<h?w=j+1:_=j}let F=[];for(let j=w;j<u.length&&p(u[j])<=y;j+=1)F.push(u[j]);return F},HH=(u,p,h)=>{let y=er;if(y===null)return u.clips.map(G=>G.el);let w=2*ma(Math.max(Math.abs(y),Math.abs(p))),_=Math.min(y,p)-w,F=Math.max(y,p)+w,j=new Set;for(let G of Cr)j.add(G.el);for(let G of gp(u.byStart,Y=>Y.start,_,F+h))j.add(G.el);for(let G of gp(u.byEnd,Y=>Y.end,_,F))j.add(G.el);if(e.isPlaying&&!window.__HF_EXPORT_RENDER_SEEK_CONFIG)for(let G of gp(u.byStart,Y=>Y.start,p,p+Vg*e.playbackRate))j.add(G.el);return[...j]},Au=new WeakSet,bp=u=>{Ee(u)&&Cg(u),Au.add(u)},yp=u=>{Au.delete(u),Mr()};window.__hf.leasePausedMedia=bp,window.__hf.releasePausedMedia=yp,window.__hf.setPausedVideoFrameProvider=u=>{let p=o!==void 0,h=t?.targetTime??(n.active?e.currentTime:void 0);if(r++,o=void 0,fe(i),t?.cancel(!0),n.setProvider(u),u||n.prepareNative(),h!==void 0){let y=js(h),w=r;p&&Promise.resolve(y).then(()=>{!e.tornDown&&w===r&&Co.play()})}};let gi=u=>e.nativeMediaSyncDisabled?null:e.isPlaying?u:u.filter(p=>!Au.has(p.el)&&!t?.ownsRecovery(p.el));window.__hf.setLoopStart=u=>{pi=u!=null&&Number.isFinite(u)&&u>=0?u:null};let GH=u=>{let p=Xm.get(u)?.hostId,h=p?document.querySelector(`[data-composition-id="${CSS.escape(p)}"]`):null,y=h?ne(h):null;return h&&y?ae(h,0)+y:1/0},ox=u=>{let p=0;for(let h of u){if(h.data===Vo)continue;let y=h.getChildren?h:h.timeline,w=Number(h.duration?.())/Number(y?.duration?.()),_=y?.getChildren?ox(y.getChildren(!1,!0,!0))*(Number.isFinite(w)&&w>0?w:1):Number(h.duration?.())||0,F=Math.abs(Number(h.timeScale?.())||1),j=(Number(h.startTime?.())||0)+_/F;j>=Pi||(p=Math.max(p,Math.min(j,GH(h))))}return p};window.__hf.animationEnd=()=>{let u=e.capturedTimeline,p=u?.getChildren?ox(u.getChildren(!1,!0,!0)):qe(u)??0,h=Math.max(p,jt(!0)??0);return h>0&&h<Pi?h:null},window.__hf.clipWindow=u=>Aa(u,{timelineRegistry:window.__timelines??{},resolver:ge(!0)}),window.__hf.audioMeter={start:()=>C.startMetering(),stop:()=>C.stopMetering(),read:()=>C.readLevels()};let BH=()=>{for(let u of document.querySelectorAll("video, audio"))if(Re(u)&&!u.paused&&nx(u)&&!Au.has(u))return!0;return!1},ix=()=>Mr();document.addEventListener("play",ix,!0),E.push(()=>{document.removeEventListener("play",ix,!0)}),E.push(xD(document)),E.push(tT(document));let Ep=null,Ht=(u,p)=>{if(t?.time!==void 0&&!t.committing)return;let h=!et,y=e.isPlaying&&!e.mediaForceSyncNextTick&&er!==null?Math.min(Math.max(0,e.currentTime-er),Ut*Math.min(1,e.playbackRate)):0,w=Se(()=>{if(p)return Fn([p]).mediaClips;if(!h)return Fn().mediaClips;let G=rx(u);return Fn(HH(G,e.currentTime,y)).mediaClips});for(let G of w){let Y=Os.get(G.el);Y&&(G.volumeKeyframes=Y)}let _=gi(w),F=p!==void 0||e.mediaForceSyncNextTick;if(p||(e.mediaForceSyncNextTick=!1),_&&qg({clips:_,timeSeconds:e.currentTime,playing:e.isPlaying,playbackRate:e.playbackRate,outputMuted:e.mediaOutputMuted,userMuted:e.bridgeMuted,userVolume:e.bridgeVolume,forceSync:F,keepLateMedia:Us,cueAheadSeconds:y,clockAhead:G=>x.aheadOf(G),clockAdvancing:x.getSource()!=="audio"||er===null||e.currentTime>er,getCompositionDuration:()=>st(e.capturedTimeline,0,u),onElementVolume:(G,Y,I,Ae,le)=>C.setElementVolume(G,I,Ae,le),isWebAudioOwned:G=>C.ownsElement(G),isWebAudioRouted:G=>C.routesElement(G),seekUnderDip:(G,Y)=>C.seekUnderDip(G,Y),onAutoplayBlocked:()=>{e.mediaAutoplayBlockedPosted||(e.mediaAutoplayBlockedPosted=!0,CH())}}),p){mn(e.currentTime,[p]);return}_&&h?(er=e.currentTime,Cr=w.filter(G=>Hn(e.currentTime,G.start-Ut,G.end))):_&&(er=null,Cr=[]);let j=h&&e.isPlaying&&!F&&Ep!==null?Ep:void 0;mn(e.currentTime,void 0,u,j),Ep=e.currentTime},at=u=>{u&&Mr(),u&&vp&&!x.isPlaying()&&Rt();let p=t?.time??e.currentTime??0,h=Math.max(0,Math.round(p*e.canonicalFps)),y=Date.now();(u||h!==e.bridgeLastPostedFrame||(e.isPlaying||ze.length>0)!==e.bridgeLastPostedPlaying||e.bridgeMuted!==e.bridgeLastPostedMuted||y-e.bridgeLastPostedAt>=e.bridgeMaxPostIntervalMs)&&(e.bridgeLastPostedFrame=h,e.bridgeLastPostedPlaying=e.isPlaying||ze.length>0,e.bridgeLastPostedMuted=e.bridgeMuted,e.bridgeLastPostedAt=y,_e({source:"hf-preview",type:"state",frame:h,currentTime:p,ended:x.reachedEnd(),isPlaying:e.bridgeLastPostedPlaying,buffering:ze.length>0,muted:e.bridgeMuted,playbackRate:e.playbackRate}))},Sp="",sx=!1,ax=!1,lx=0,ux="",xp=null,cx=tu(document)!==null,dx=u=>({...u,assetsReady:ax,sceneSwap:cx}),WH=()=>{let u="";for(let p of document.querySelectorAll("[data-start]"))u+=`${p.id}:${p.tagName}|`;return u},vp=!1,Tu=!1,wp=!1,UH=()=>{wp||(wp=!0,u_().then(()=>window.requestAnimationFrame(()=>he(()=>{wp=!1,Tu=!1,e.tornDown||Rt()}))))},$s=null,fx=()=>{let u=K();if(!u)return;let{width:p,height:h}=Nh(u);if(p!==null&&h!==null){_e({source:"hf-preview",type:"stage-size",width:p,height:h});return}!$s&&typeof ResizeObserver<"u"&&($s=new ResizeObserver(fx),$s.observe(u));let y={width:u.offsetWidth,height:u.offsetHeight};y.width>0&&y.height>0&&_e({source:"hf-preview",type:"stage-size",measuredSize:y})},Rt=()=>{if(Le(),ce(),Q(),fx(),Ao(),vp=x.isPlaying(),vp){delete window.__clipTree;return}if(Tu&&!et&&c_())return UH();Tu=!1;let u=Bh(PS());window.__clipManifest=u,ux=JSON.stringify(u);let p=WH();if(Sp!==p&&yH(),!window.__clipTree||Sp!==p){let h=window;window.__clipTree=qw({startResolver:Et({timelineRegistry:h.__timelines??{},includeAuthoredTimingAttrs:!0}),timelineRegistry:h.__timelines??{},rootDuration:u.durationInFrames/e.canonicalFps}),Sp=p}xp=u,_e(dx(u)),sx||(sx=!0,KD(document,({timedOut:h})=>{e.tornDown||(ax=!0,_e({source:"hf-preview",type:"assets-ready",timedOut:h}))})),cH()},VH=()=>{JSON.stringify(Bh(PS()))!==ux&&Rt()},Ap=u=>typeof u=="number"&&Number.isFinite(u)&&u>0?u:0,$H=u=>{let p=Ap(Number(u));if(p<=0)return;let h=K(),y=Ap(je(h?.getAttribute("data-duration"))),w=Math.max(lx,Ap(x.getDuration()),y);p<=w||(lx=p,h?.setAttribute("data-duration",String(p)),x.setDuration(p),Rt(),at(!0))},Mt=(u,p=0,h)=>{for(let y of e.deterministicAdapters){try{u==="discover"&&y.discover(),u==="pause"&&y.pause({pageAnimations:h}),u==="play"&&y.play&&y.play()}catch(w){U("runtime.init.site8",w)}if(u==="discover")try{y.seek({time:p,suppressEvents:!0})}catch(w){U("runtime.init.site9",w)}}},_o=()=>{window.__renderReady=!1},jH=rO(()=>{let u=[];for(let p of e.deterministicAdapters){let h=p.getReadyPromise;if(typeof h=="function")try{let y=h();y&&u.push(y)}catch(y){U("runtime.init.adapterReady",y)}}return u},()=>_o(),u=>U("runtime.init.adapterReady",u)),mx=new WeakMap,_u=null,qH=rO(()=>{let u=window.__hf?.buildReady;if(!u)return[];let p=[];for(let[h,y]of Object.entries(u)){if(y==null||typeof y.then!="function")continue;let w=mx.get(y);w||(w=Promise.resolve(y).then(void 0,_=>{throw new km(h,_)}),mx.set(y,w)),p.push(w)}return p},()=>_o(),u=>{if(u instanceof km){_u=hv(u.key,u.reason);return}U("runtime.init.buildReady",u)});function Tp(){let u=K();u&&XI({root:u,fps:e.canonicalFps,durationSeconds:()=>st(e.capturedTimeline,0)||Number(u.getAttribute("data-duration"))||0,timeline:()=>e.capturedTimeline,now:()=>Math.max(0,e.currentTime||0),seek:(p,h)=>{Np(e.capturedTimeline,p,{suppressEvents:h})},holdFrame:()=>{let p=bR({scenes:Hu().map(([,h])=>h),root:e.capturedTimeline,structureOf:Pp});return h=>p(()=>Np(e.capturedTimeline,h,{suppressEvents:!0}))},muteCallbacks:()=>yR([...Hu().map(([,p])=>p),...e.capturedTimeline?[e.capturedTimeline]:[]]),ignoreMutations:sH})}let zH=()=>{gu(),fH();let u=Ty();return Hf(document),$l(document.body,e.canonicalFps),Tp(),u};if(Nn)Ty();else{let u={injectedStyles:e.injectedCompStyles,injectedScripts:e.injectedCompScripts,injectedLinks:e.injectedCompLinks,parseDimensionPx:T,onDiagnostic:({code:p,details:h})=>{_e({source:"hf-preview",type:"diagnostic",code:p,details:h})}};AN(u).finally(()=>{Nn=!0,zH(),_o()})}let px=u=>{let p=new Set,h=y=>{for(let{parts:w}of lw(y??""))p.add(w[2]??w[4]);for(let w of(y??"").matchAll(/image-set\\((?:[^()]|\\([^()]*\\))*\\)/gi))for(let _ of w[0].matchAll(/([\'"])(.*?)\\1/g))p.add(_[2])};for(let y of u)if(y.tagName==="STYLE"&&h(y.textContent),!(y.tagName==="STYLE"||y.tagName==="SCRIPT"))for(let w of[y,...y.querySelectorAll("*")]){let _=fee.get(w.localName)??[],F=[uN(w),...[..._,"poster","srcset"].map(j=>w.getAttribute(j))];for(let j of F)j&&p.add(j);h(w.getAttribute("style"))}return p},_p=0,KH=(u,p,h)=>{let y=new Map;for(let w of h?u.querySelectorAll("video, audio"):[]){let _=nu.get(w);if(!_||f?.isGraded(w))continue;let{srcObject:F,sinkId:j,mediaKeys:G}=w;F||j||G||y.set(_,[...y.get(_)??[],w])}for(let w of p.querySelectorAll("video, audio")){let _=DE(w),F=y.get(_)?.shift();if(!F||oO(F)!==oO(w)){nu.set(w,_);continue}w.replaceWith(F),window.gsap?.set?.(F,{clearProps:"all"});let j=w.getAttribute("style");j===null?F.removeAttribute("style"):F.setAttribute("style",j),mk(F);let G=F;G.volume=_S(G)??1,G.muted=e.bridgeMuted||e.mediaOutputMuted||G.defaultMuted,G.defaultPlaybackRate=1,G.playbackRate=e.playbackRate,G.preservesPitch=!0}},Ru=u=>[u,...u.querySelectorAll("[data-composition-id]")].flatMap(p=>p.getAttribute("data-composition-id")||[]),hx=u=>{let p=new Set([e.capturedTimeline,window.gsap?.globalTimeline,...Ds]);for(let[h,y]of Object.entries(window.__timelines??{}))u.includes(h)||p.add(y);return p},Rp=(u,p)=>{let h=hx(p);return(u.getChildren?u.getChildren(!0,!0,!1):[u]).flatMap(w=>(w.targets?.()??[]).filter(_=>typeof _?.totalTime=="function"&&typeof _.kill=="function"&&!h.has(_)))},XH=(u,p,h,y)=>{let w=Ru(p),_=new Set(w.flatMap(G=>[h[G],...y[G]??[]]));for(let G of _)if(G)for(let Y of Rp(G,w))_.add(Y);let F=new Set([p,...p.querySelectorAll("*")]);for(let G of window.gsap?.globalTimeline?.getChildren?.(!0,!0,!1)??[]){if(!G.targets?.().some(I=>F.has(I)))continue;let Y=G;for(;Y&&!_.has(Y);)Y=Y.parent;if(!Y)throw new Error(`scene ${u} cannot be swapped: an animation outside it moves its elements`)}let j=G=>typeof G?.nodeType=="number"&&!F.has(G);for(let G of _)for(let Y of G?[G,...G.getChildren?.(!0,!0,!1)??[]]:[])if(Y.targets?.().some(j))throw new Error(`scene ${u} cannot be swapped: its animations write outside the scene`)},YH=u=>{let p=u.filter(y=>Qn.has(y)),h=p.map(y=>{let w=Qn.get(y);w.value?y.style.setProperty("display",w.value,w.priority):y.style.removeProperty("display");let _={value:y.style.getPropertyValue("opacity"),priority:y.style.getPropertyPriority("opacity"),inert:y.hasAttribute("inert")};return y.style.setProperty("opacity","0","important"),y.setAttribute("inert",""),_});return()=>p.forEach((y,w)=>{let _=y.style.getPropertyValue("opacity")==="0"&&y.style.getPropertyPriority("opacity")==="important",{value:F,priority:j,inert:G}=h[w];_&&F?y.style.setProperty("opacity",F,j):_&&y.style.removeProperty("opacity"),G||y.removeAttribute("inert"),Qn.has(y)&&(y.style.display="none")})},gx=async(u,p)=>{let h=YH(u);try{await JH(u,p)}finally{h()}},JH=async(u,p)=>{let h=window.gsap?.globalTimeline,y=new Set(h?.getChildren?.(!1,!0,!0));await Bf(p);let w=window.__hfSceneAnimations,_=u.length===1?Ru(u[0])[0]:void 0;if(!w||!_||!h?.getChildren)return;await Nl(),await new Promise(G=>he(G,0));let F=new Set([...Object.values(w).flat(),...hx([_])]),j=h.getChildren(!1,!0,!0).filter(G=>!y.has(G)&&!F.has(G));(w[_]??(w[_]=[])).push(...j)},bx=(u,p=()=>{})=>{let h=()=>window.__timelines??(window.__timelines={}),y=()=>window.__hfSceneAnimations??(window.__hfSceneAnimations={}),w=e.capturedTimeline,_=u.flatMap(I=>Ru(I)),F=new Set,j=I=>{if(!I||F.has(I))return;F.add(I);let Ae=I;Ae.revert?Ae.revert():Ae.totalTime?.(0,!0),w?.remove?.(I),Ae.revert||Ae.kill?.()},G=()=>{let I=F.size,Ae=_.flatMap(de=>[...(y()[de]??[]).slice().reverse(),h()[de]]),le=new Set;for(let de of Ae)de&&Rp(de,_).forEach(ie=>le.add(ie));for(let de of le)Rp(de,_).forEach(ie=>le.add(ie));for(let de of[...Ae.filter(ie=>!le.has(ie)),...le])j(de);return F.size>I},Y=0;for(;G();)if(++Y>8)throw new Error("the old scene keeps starting animations as they stop");p();for(let I of _)delete h()[I],delete y()[I]},QH=u=>{let p=Pr(e.currentTime);Mt("pause",0,p),Mt("play");let h=u.flatMap(Ls);h.length>0&&!e.nativeMediaSyncDisabled&&!e.webAudioMediaDisabled&&P()&&Hp(h,C.currentGeneration())},yx=(u,p,h,y=!1)=>{for(let G of u)Hf(document,G);gu();let w=()=>{for(let G of p)for(let Y of[G,...G.querySelectorAll("[data-composition-id]")]){let I=Y.getAttribute("data-composition-id");I&&window.__timelines?.[I]?.totalTime?.(0,!0)}};$l(document.body,e.canonicalFps),Tp(),_y(h,p,w),TS(),wo=!1,Ao();let _=Qm();for(let G of u)for(let Y of G.querySelectorAll("video, audio"))Os.delete(Y),np(Y,_);let F=st(e.capturedTimeline,0);F>0&&x.setDuration(F),Mt("discover",e.currentTime),Qa(document);let j=x.isPlaying()&&F>0&&e.currentTime>=F;y&&x.isPlaying()&&!j?QH(u):t?.targetTime!==void 0?t.refresh():Co.seek(j?F:e.currentTime,{keepPlaying:!j}),t?.time===void 0&&mn(e.currentTime),Rt()},Ex=u=>{let p=F=>Array.from(F.querySelectorAll(`style[${lh}]`)),h=p(document),y=new Set(h.flatMap(F=>uh(F.textContent??""))),w=new Set(p(u).flatMap(F=>uh(F.textContent??"")).filter(F=>!y.has(F)));if(w.size===0)return;let _=document.createElement("style");_.setAttribute(lh,""),_.textContent=[...w].join(`\n`),h.length>0?h.at(-1).after(_):document.head.prepend(_)},ZH=async(u,p)=>{let h=_p,y=new DOMParser().parseFromString(u,"text/html"),w=tu(document),_=tu(y);if(!w||!_)throw new Error("no scene manifest");if(w.shared!==_.shared)throw new Error("the film changed outside its scenes");let F=Object.keys(_.scenes);if(F.length!==Object.keys(w.scenes).length||F.some(z=>!(z in w.scenes)))throw new Error("scenes were added or removed");let j=F.filter(z=>_.scenes[z]!==w.scenes[z]);if(j.length===0)throw new Error("no scene changed");let G=(z,re)=>Array.from(z.querySelectorAll(`[${yt}="${CSS.escape(re)}"]`)),Y=z=>{let re=Fi(z);return re!==null&&$r(re)},I=z=>z.filter(re=>re.tagName==="STYLE"),Ae=j.filter(Y).map(z=>{let re=G(y,z),pe=re.find(Ue=>Ue.tagName!=="STYLE"&&Ue.tagName!=="SCRIPT");if(!pe)throw new Error(`scene ${z} cannot be swapped: it has no single host`);let ue=pe.getAttribute(Fr);if(ue!==null)throw new Error(`scene ${z} cannot be swapped: ${ue}`);if(!Uh(pe))throw new Error(`scene ${z} cannot be swapped: a clip\'s length is not written`);if(!Vh(pe))throw new Error(`scene ${z} cannot be swapped: its start or length is not in seconds`);let ke=I(G(document,z));if(ke.length!==I(re).length)throw new Error(`scene ${z} cannot be swapped: its styles moved`);return{name:z,parts:re,host:pe,oldStyles:ke}});Ae.length>0&&Ex(y);for(let{name:z,parts:re,host:pe,oldStyles:ue}of Ae){let ke=I(re);ue.forEach((Ue,Ct)=>Ue.replaceWith(document.importNode(ke[Ct],!0))),jh(z,pe,re.filter(Ue=>Ue.tagName==="SCRIPT"))}let le=j.filter(z=>!Y(z));if(le.length===0){document.querySelector(`meta[name="${In}"]`)?.setAttribute("content",JSON.stringify(_)),nn=Lc(),Rt();return}let de=le.map(z=>{let re=vi=>vi.tagName!=="STYLE"&&vi.tagName!=="SCRIPT",pe=G(document,z),ue=G(y,z),ke=pe.filter(re),Ue=ue.filter(re),Ct=ke[0],Gt=Ue[0];if(!Ct||!Gt||ke.length>1||Ue.length>1)throw new Error(`scene ${z} cannot be swapped: it has no single host`);if(Ct.hasAttribute("data-hf-original-composition-id"))throw new Error(`scene ${z} cannot be swapped: it is a duplicated instance`);let tr=Ct.getAttribute(Fr)??Gt.getAttribute(Fr);if(tr!==null)throw new Error(`scene ${z} cannot be swapped: ${tr}`);let _G=px(pe);if([...px(ue)].some(vi=>!_G.has(vi)))throw new Error(`scene ${z} cannot be swapped: it loads media this scene has not loaded`);if(I(pe).length!==I(ue).length)throw new Error(`scene ${z} cannot be swapped: its styles moved`);return{name:z,oldParts:pe,homes:pe.map(vi=>vi.parentNode),newParts:ue,oldHost:Ct,newHost:Gt}}),ie=()=>{let z=K(),re=new Set;for(let pe of document.querySelectorAll(`[${yt}]`)){if(pe.tagName==="STYLE"||pe.tagName==="SCRIPT")continue;let ue=pe.parentElement;for(;ue;ue=ue===z?null:ue.parentElement)re.add(ue)}return[...re].flatMap(pe=>[pe,...Array.from(pe.children).filter(ue=>!ue.hasAttribute("data-hf-ignore")),null])},Me=ie(),Ke=de.some(({newHost:z})=>z.querySelector(".caption-group"))?await Ay():[];if(e.tornDown)throw new Error("the preview was torn down during the swap");if(p?.aborted)throw new Error("the swap was cancelled");if(h!==_p)throw new Error("the preview changed while this swap waited");let Oe=()=>{let z=({oldParts:ue,homes:ke})=>ue.some((Ue,Ct)=>!Ue.isConnected||Ue.parentNode!==ke[Ct]),re=ie();if(re.length!==Me.length||re.some((ue,ke)=>ue!==Me[ke])||de.some(z))throw new Error("a scene changed while this swap waited")};Oe();let lt=()=>window.__timelines??(window.__timelines={}),xi=()=>window.__hfSceneAnimations??(window.__hfSceneAnimations={}),ft=()=>{for(let{name:z,oldHost:re}of de)XH(z,re,lt(),xi())};ft(),_p+=1;let rn=[],xe=[];bx(de.map(({oldHost:z})=>z),()=>{Oe(),ft()}),C.stopAll(),x.detachAudioSource();for(let{oldParts:z,newParts:re,oldHost:pe,newHost:ue}of de){let ke=I(re);I(z).forEach((Gt,tr)=>Gt.replaceWith(document.importNode(ke[tr],!0)));for(let Gt of z)Gt!==pe&&Gt.remove();let Ue=document.importNode(ue,!0),Ct=Gt=>JSON.stringify(Gt.flatMap(tr=>tr.tagName==="SCRIPT"?tr.textContent:[]));KH(pe,Ue,Ct(z)===Ct(re)),pe.replaceWith(Ue),xe.push(Ue),Ue.querySelector(".caption-group")&&rn.push(Ue)}Ex(y),Po();let ye=de.flatMap(({newParts:z})=>z.filter(re=>re.tagName==="SCRIPT").map(re=>document.body.appendChild(document.importNode(re,!0))));if(await gx(xe,ye),e.tornDown)throw new Error("the preview was torn down during the swap");document.querySelector(`meta[name="${In}"]`)?.setAttribute("content",JSON.stringify(_));for(let{name:z,newParts:re,newHost:pe}of de)jh(z,pe,re.filter(ue=>ue.tagName==="SCRIPT"));yx(xe,rn,Ke),nn=Lc()},nn=Lc(),Ro=new Set(Array.from(document.querySelectorAll(`[${Nr}]`),u=>u.getAttribute(yt))),Mo=null,Mu="",Mp=()=>new Promise(u=>he(u,0)),Sx=(u,p)=>{let h=Qn.get(u);h&&Qn.set(p,h)},xx=async u=>{let p=wA(u);if(!p)return;let{host:h,placeholder:y,scripts:w}=p;Sx(y,h),Lm(h),Po();let _=h.querySelector(".caption-group")?[h]:[],F=_.length>0?await Ay():[];await Mp(),await gx([h],w.map(j=>document.body.appendChild(j))),await Mp(),Ro.delete(u),e.tornDown||yx([h],_,F,!0)},eG=u=>{let p=Ru(u),h=new Set(p.flatMap(y=>window.__hfSceneAnimations?.[y]??[]));return Object.entries(window.__timelines??{}).find(([y,w])=>h.has(w)&&!p.includes(y))?.[0]},tG=u=>{let p=Fi(u);if(!p||$r(p)||p.hasAttribute(Fr))return;let h=eG(p);if(h!==void 0){p.setAttribute(Fr,`its script registers a timeline as ${h}`);return}bx([p]);let y=$h(u);y&&Sx(p,y);for(let w of fi)w.isConnected||fi.delete(w);Ro.add(u),TS(),C.releaseDecodedExcept(Ls(document)),wo=!1,Ao(),Rt()},Cp=new Map,Cu=new Set;mi=u=>{if(nn.length===0||e.tornDown)return!1;let p=I=>Ro.has(I),h=nn.find(({name:I,start:Ae,end:le})=>Ae<=u&&u<=le&&p(I));if(Mo)return h&&ot(Mo.then(()=>Mo),"scene-window"),h!==void 0;let y=Pc(nn,u,x.isPlaying());for(let I of Cu)y.add(I);let w=[...y].join(`\n`);if(w===Mu)return h!==void 0;let _=nn.filter(({name:I})=>y.has(I)&&p(I)).sort((I,Ae)=>Math.abs(I.start-u)-Math.abs(Ae.start-u))[0],F=h??_,j=F||t?.targetTime!==void 0?[]:nn.filter(({name:I})=>!y.has(I)&&!p(I));if(!F&&j.length===0)return Mu=w,!1;let G=I=>Cu.has(I)||Pc(nn,t?.targetTime??e.currentTime,x.isPlaying()).has(I),Y=Ro.size;return Mo=(async()=>{if(h)await xx(h.name);else if(F)await Mp(),G(F.name)&&await xx(F.name);else for(let{name:I}of j)tG(I)})().finally(()=>{Mo=null,Mu=Ro.size===Y?w:"",mi(t?.targetTime??e.currentTime)}),h&&ot(Mo,"scene-window"),h!==void 0};let nG=async(u,p="studio")=>{let h=new Set(u.filter(y=>nn.some(w=>w.name===y)));h.size?Cp.set(p,h):Cp.delete(p),Cu=new Set([...Cp.values()].flatMap(y=>[...y])),Mu="";for(let y=0;y<=nn.length&&!e.tornDown;y++){if(mi(e.currentTime),![...Cu].some(w=>Ro.has(w)))return;await(Mo??Promise.resolve())}};cx&&(window.__hfSwapScenes=ZH,window.__hfHoldScenes=nG,window.__hfParkedSceneMarkup=qh,W(()=>{delete window.__hfSwapScenes,delete window.__hfHoldScenes,delete window.__hfParkedSceneMarkup}));let ku=lL({postMessage:u=>_e(u)});ku.installPickerApi(),mn(e.currentTime,Array.from(document.querySelectorAll("video[data-start], img[data-start]")));let pn=EF({lease:bp,release:yp});f=pn,W(()=>{pn.destroy(),f=null}),$l(document.body,e.canonicalFps),Tp(),W(nI(()=>{if(KF(document.body),x.isPlaying()){nm(e.currentTime);return}let u=e.capturedTimeline,p=e.currentTime;u&&typeof u.totalTime=="function"&&u.totalTime(p>.001?p-1e-4:p+1e-4,!1),Lu(p)}));let kp=u=>{let p=Number(u);!Number.isFinite(p)||p<=0?e.playbackRate=1:e.playbackRate=Math.max(.1,Math.min(5,p)),e.mediaForceSyncNextTick=!0,e.capturedTimeline&&typeof e.capturedTimeline.timeScale=="function"&&e.capturedTimeline.timeScale(e.playbackRate)},rG=1e3,kr=null,vx=()=>{let u=kr;return kr=null,u?.apply()},Lu=(u,p)=>{C.stopAll(),x.detachAudioSource();let h=KS();x.isPlaying()&&x.pause(),x.seek(u),e.currentTime=x.now(),e.isPlaying=!1,e.mediaForceSyncNextTick=!0;let y=p?.keepPlaying&&h;Tu=!y,y||Ht();let w=e.capturedTimeline;Yn(w),n.notify();let _=Pr(e.currentTime);if(y||DH(e.currentTime),Mt("pause",0,_),y){Co.play();return}pn.holdSeekUntilDrawn(),pn.redraw(),nm(e.currentTime);let F=Ts(e.currentTime);F&&ot(F,"motion-blur"),at(!0)},wx=(u=!1)=>{C.stopAll(),x.detachAudioSource(),x.pause(),e.isPlaying=!1,e.currentTime=x.now(),e.mediaForceSyncNextTick=!u,Us=u,Yx(e.currentTime,u?zo:void 0);let p=e.capturedTimeline;Yn(p),Mt("pause"),Ht(),Us=!1,pn.redraw(),Ts(e.currentTime),at(!0)},Lp=u=>Se(()=>{let p=st(e.capturedTimeline,0),h=Eu(),y=K();return(gi(Fn().mediaClips)??[]).filter(w=>Ee(w.el)&&!(w.el.readyState>=1&&w.el.videoWidth===0)&&!M(w.el)&&(w.el.hasAttribute("src")||w.el.querySelector("source[src]")!==null)&&pa(u,w.start,w.end,p)&&ip(w.el.parentElement,u,h,y))});t=C_({frames:{available:n.available,active:()=>n.active,skipped:n.skipped,hold:u=>{if(n.available())return n.holdNative(u)},prepare:(u,p,h,y)=>{mi(p),YS(p,u);for(let{el:_}of u)!Ee(_)||_.videoWidth>0||(_.preload==="none"&&Wt(_,"metadata"),_.networkState!==2&&on(_));let w=u.flatMap(_=>Ee(_.el)?[{video:_.el,source:_.el.src||_.el.currentSrc,time:Tt(_,p),settled:y}]:[]);return n.prepare(w,h)},suspend:n.suspendProvider,prepareNative:n.prepareNative,clear:u=>{let p=new WeakSet;n.clear(u,(h,y)=>{let w=x.isPlaying();if(w&&!y)return!1;let _=x.now(),F=Lp(_).find(({el:G})=>G===h);if(!F)return!0;let j=Tt(F,_);return w&&p.has(h)||Math.abs(h.currentTime-j)<(w?.5:.02)?!0:(w&&p.add(h),h.currentTime=ut(j),!1)})}},videosToHold:()=>Se(()=>(gi(Fn().mediaClips)??[]).map(({el:u})=>u).filter(Ee)),scenesReadyAt:u=>!nn.some(({name:p,start:h,end:y})=>h<=u&&u<=y&&Ro.has(p))&&Lp(u).every(({el:p})=>!Ee(p)||p.videoWidth>0||Yo(p)),clipsAt:Lp,prepare:(u,p)=>{mi(p),YS(p,u);for(let h of u){let{el:y}=h;y.preload!=="auto"&&Wt(y,"auto"),y.readyState===1&&!y.seeking&&(y.currentTime=ut(Tt(h,p)))}qg({clips:u,timeSeconds:p,playing:!1,playbackRate:e.playbackRate,forceSync:!0,getCompositionDuration:()=>st(e.capturedTimeline,0)})},commit:u=>{Lu(u),fe(i);let p=t?.refining;n.active&&(i=he(()=>{if(!(e.tornDown||x.isPlaying()||t?.time!==void 0)){if(!p){let h=t?.refine(u);h&&ot(h,"video-frame");return}n.prepareNative(),e.mediaForceSyncNextTick=!0,Ht()}},120))}});let js=(u,p)=>{if(o!==void 0&&Math.abs(u-o)<1e-5)return;if(r++,o=void 0,fe(i),!(FS||sp&&nt())||e.nativeMediaSyncDisabled||Jn()||window.__HF_EXPORT_RENDER_SEEK_CONFIG||p?.keepPlaying&&KS()){t?.cancel(),n.clear(),Lu(u,p);return}C.stopAll(),x.detachAudioSource(),x.pause(),e.isPlaying=!1,ze=[],Yn(e.capturedTimeline),Mt("pause");let h=Se(()=>Fn().mediaClips);for(let{el:w}of gi(h)??[])w.paused||w.pause();let y=p?.settled?t?.refine(u):t?.seek(u);return y&&ot(y,"video-frame"),at(!0),y},Co={play:()=>{if(vx(),(n.active||(n.available()||FS)&&t?.time!==void 0)&&!x.isPlaying()){fe(i);let w=++r,_=st(e.capturedTimeline,0);_>0&&x.setDuration(_),o=t?.targetTime??(x.reachedEnd()?x.getPlayStart():e.currentTime);let F=t?.handoff(o);if(F){ze=Se(()=>(gi(Fn().mediaClips)??[]).map(({el:j})=>j)),at(!0),F.then(()=>{e.tornDown||w!==r||(ze=[],o=void 0,Co.play())});return}o=void 0}let u=t?.time;t?.cancel(),u!==void 0&&Lu(u);let p=ze.length>0;ze=[];let h=e.capturedTimeline;if(x.isPlaying())return;let y=st(h,0);if(y>0&&(x.setDuration(y),x.reachedEnd())){let w=x.getPlayStart();x.seek(w),e.currentTime=w,Pr(w)}Yn(h),x.play()&&(e.isPlaying=!0,e.mediaForceSyncNextTick=!p,Us=p,Yx(x.now(),p?zo:void 0),!e.nativeMediaSyncDisabled&&!e.webAudioMediaDisabled&&Ls(document).length>0&&P()&&Op(),Mt("play"),Ht(),Us=!1,x_(rx().clips.map(w=>w.el)),pn.redraw(),at(!0))},pause:()=>{let u=t?.targetTime??o;r++,o=void 0,t?.cancel(!0);let p=ze.length>0;ze=[],x.isPlaying()?Su&&n.available()&&!e.nativeMediaSyncDisabled&&!Jn()?js(x.now()):wx():u!==void 0?js(u):p&&at(!0)},seek:(u,p)=>{let h=_h(Math.max(0,Number(u)||0),e.canonicalFps);if(o!==void 0&&Math.abs(h-o)<1e-5)return;r++,o=void 0,fe(i),kr=null;let y=x.isPlaying()?[]:OH(h);if(y.length===0)return js(h,p);let w={time:h,apply:()=>js(h,p)};kr=w;for(let Y of y){iO(Y);for(let I=Y.closest(ic);I;I=Y.closest(ic))I.setAttribute(Fo,"")}let _,F=new Promise(Y=>{_=he(()=>{kr===w&&U("runtime.init.seekHoldCap",y),Y()},rG)}),j=Promise.all(y.map(Y=>Y.decode?Y.decode().catch(()=>{}):void 0)),G=Promise.race([j,F]).then(()=>{if(fe(_),kr===w)return vx()});return ot(G,"image-decode"),G},renderSeek:(u,p)=>{r++,o=void 0,fe(i),n.clear(),kr=null,t?.cancel(),et=!0;let h=hf(Math.max(0,Number(u)||0),e.canonicalFps,p);C.stopAll(),x.detachAudioSource(),x.isPlaying()&&x.pause(),x.seek(h),e.currentTime=x.now(),e.isPlaying=!1,e.mediaForceSyncNextTick=!0;let y=Pr(e.currentTime,{suppressEvents:p?.suppressEvents});Mt("pause",0,y),Ht(),pn.redraw(),nm(e.currentTime,{engineMode:!0});let w=Ts(e.currentTime,{engineMode:!0});w&&ot(w,"motion-blur"),at(!0)},getTime:()=>t?.committing?x.now():kr?.time??t?.time??x.now(),getDuration:()=>{let u=x.getDuration();return Number.isFinite(u)?u:0},isPlaying:()=>x.isPlaying(),setPlaybackRate:u=>{kp(u),x.setRate(e.playbackRate),Qx()},getPlaybackRate:()=>e.playbackRate},Ax=st(e.capturedTimeline,0);Ax>0&&x.setDuration(Ax);let ko=cL({getTimeline:()=>e.capturedTimeline,setTimeline:u=>{e.capturedTimeline=u},getTimelineRegistry:()=>window.__timelines??{},getIsPlaying:()=>e.isPlaying,setIsPlaying:u=>{e.isPlaying!==u&&(e.mediaForceSyncNextTick=!0),e.isPlaying=u},getPlaybackRate:()=>e.playbackRate,setPlaybackRate:kp,getCanonicalFps:()=>e.canonicalFps,onSyncMedia:(u,p)=>{e.currentTime=Math.max(0,Number(u)||0),e.isPlaying!==p&&(e.mediaForceSyncNextTick=!0),e.isPlaying=p,Ht()},onStatePost:at,onDeterministicSeek:(u,p)=>{for(let h of e.deterministicAdapters)if(!(h.name==="gsap"&&e.capturedTimeline))try{h.seek({time:Number(u)||0,suppressEvents:p?.suppressEvents})}catch(y){U("runtime.init.site11",y)}},onDeterministicPause:()=>Mt("pause"),onDeterministicPlay:()=>Mt("play"),onRenderFrameSeek:()=>{pn.redraw()},onShowNativeVideos:()=>{},getSafeDuration:()=>st(e.capturedTimeline,0),transport:Co});window.__player=te(ko),window.__playerReady=!0,un("composition_loaded",{duration:ko.getDuration(),compositionId:wt()?.getAttribute("data-composition-id")??null}),e.deterministicAdapters=[f1({start:u=>ae(u,0),duration:u=>ne(u),compositionDuration:()=>st(e.capturedTimeline,0),canonicalFps:()=>e.canonicalFps}),E1(),Jk({resolveStartSeconds:u=>ae(u,0)}),Qk(),n1({resolveStartSeconds:u=>ae(u,0)}),r1(),o1(),i1(),s1(),a1(),l1(),u1(),SR({getTimeline:()=>e.capturedTimeline})],g1(),b1(),p1(),h1(),window.__hfReseekGpu=u=>{let p=Math.max(0,Number(u)||0);window.__hfThreeTime=p,window.__hfTypegpuTime=p,sd(p)};let Tx=u=>(eD(),d_(u));window.__hfWaitForSeekCompletion=Tx,E.push(()=>{window.__hfWaitForSeekCompletion===Tx&&delete window.__hfWaitForSeekCompletion}),dH(),gu(),Mt("discover");let oG=()=>{Ao();let u=st(e.capturedTimeline,0);if(u>0&&x.setDuration(u),Mt("discover",e.currentTime),!e.capturedTimeline){let p=window.__timelines??{},h=Object.keys(p).filter(y=>p[y]);if(h.length>0){let w=K()?.getAttribute("data-composition-id")??null;Z("root_timeline_unbound_registry_present",{reason:w?"root data-composition-id has no matching key in window.__timelines":"root composition element has no data-composition-id attribute",rootCompositionId:w,registeredTimelineKeys:h},"root_timeline_unbound_registry_present"),globalThis.console.warn("[hyperframes] Root timeline not bound, so render will freeze at t=0. "+(w?`Root data-composition-id is "${w}" but window.__timelines has no such key. `:"Root composition element has no data-composition-id. ")+`Registered timeline keys: [${h.join(", ")}]. Register the root timeline under its data-composition-id (window.__timelines["${w??"<root-id>"}"] = tl).`)}}mn(e.currentTime,Array.from(document.querySelectorAll("[data-start]:not(video, audio, img)"))),window.__renderReady=!0;try{Rt()}catch(p){throw window.__renderReady=!1,Ys(p),p}at(!0)},bi=null,iG=()=>{if(bi)return;let u=()=>{window.removeEventListener("hf-timelines-built",u),bi=null,_o()};bi=u,window.addEventListener("hf-timelines-built",u)};W(()=>{bi&&(window.removeEventListener("hf-timelines-built",bi),bi=null)}),_o=()=>{if(!e.tornDown){if(!Nn){window.__renderReady=!1;return}if(window.__hfTimelinesBuilding){window.__renderReady=!1,iG();return}if(Mt("discover",e.currentTime),!jH()){window.__renderReady=!1;return}if(!qH()){window.__renderReady=!1;return}oG()}},_o(),Nn&&he(()=>{_o()},0);let yi=0,Pu=!1,Nu=Number.NaN,Ei={revision:Number.NaN,time:Number.NEGATIVE_INFINITY},Fu=null,Iu=!1,Lr=null,_x=!1,Du=!1,Rx="",Mx=-1,qs=!1,Cx=Number.NEGATIVE_INFINITY,kx=Number.NEGATIVE_INFINITY,Lx="",Px=!1,Pp=u=>et?void 0:{owner:u,version:`${xo}:${u.getChildren?.(!1,!0,!0).length??0}`},Nx=new Set,sG=(u,p,h,y,w=!1)=>{try{let _=y?.suppressEvents===!0;Yn(p);let F=Pp(p),j=Jr(p,h,_,F,d);w&&!j&&Qr(p,h,F)}catch(_){let F=_ instanceof Error?`${_.name}: ${_.message}`:String(_),j=`${u}\n${F}`;if(Nx.has(j))return;Nx.add(j),globalThis.console.warn(`${pv} "${u}" ${F}`)}},Fx=new Map,aG=u=>{let p=Fx.get(u);if(!et&&p){if(p instanceof WeakRef){let y=p.deref();if(y?.isConnected&&y.getAttribute("data-composition-id")===u)return y}else if(p.missingAt===xo)return null}let h=document.querySelector(`[data-composition-id="${CSS.escape(u)}"]`);return Fx.set(u,h?new WeakRef(h):{missingAt:xo}),h},Ou=new WeakMap,Ix=-1,lG=(u,p)=>{if(Ou.has(p))return Ou.get(p);let h=aG(u),y=h?ae(h,0):Number.NaN,w=h&&Number.isFinite(y)?{start:y,hiddenFrom:h.hasAttribute("data-start")&&!a(h)?y+(ne(h)??1/0):1/0,playbackStart:Ba(h),rate:Yt(h),timelineDuration:qe(p)}:null;return Ou.set(p,w),w},uG=(u,p)=>{if(Sv(u)!==p)return!1;try{return u.paused()===!0&&Number(u.totalTime?.())===p}catch{return!1}},Hu=()=>{let u=window.__timelines??{},p=K()?.getAttribute("data-composition-id")??null;return Object.entries(u).filter(h=>!!h[1]&&typeof h[1]=="object"&&h[0]!==p)},cG=(u,p,h)=>{(Ix!==p||et)&&(Ou=new WeakMap,Ix=p);for(let[y,w]of Hu()){let _=lG(y,w);if(!_)continue;let F=_.playbackStart+Wr(_.rate,Math.max(0,Math.min(u,_.hiddenFrom)-_.start)),j=Math.max(0,_.timelineDuration!=null&&_.timelineDuration>0?Math.min(_.timelineDuration,F):F),G=xv(w);!G&&!et&&uG(w,j)||(sG(y,w,j,h,G),Ev(w,j))}},Dx=u=>typeof u=="object"&&u!==null,dG=["onStart","onUpdate","onComplete","onReverseComplete","onRepeat"],Ox=(u,p)=>{let h=u[p];if(typeof h!="function")return null;try{let y=Number(h.call(u));return Number.isFinite(y)?y:null}catch(y){return U("runtime.init.gsapCallbackDuration",y),null}},Hx=new WeakMap,fG=(u,p)=>{if(!p)return Gx(u);let h=Hx.get(p.owner);if(h?.version===p.version)return h.value;let y=Gx(u);return Hx.set(p.owner,{version:p.version,value:y}),y},Gx=u=>{if(!("getChildren"in u)||typeof u.getChildren!="function")return!1;let p;try{p=u.getChildren(!0,!0,!0)}catch(h){return U("runtime.init.gsapCallbackChildren",h),!1}if(!Array.isArray(p))return!1;for(let h of p){if(!Dx(h))continue;let y=h.vars;if(!Dx(y)||!dG.some(j=>typeof y[j]=="function"))continue;let F=Ox(h,"totalDuration")??Ox(h,"duration");if(F!=null&&F<=1e-6)return!0}return!1};function Pr(u,p){let h=e.capturedTimeline,y=Np(h,u,p);return Nu=u,Fu=h,y}function Np(u,p,h){let y=h?.suppressEvents===!0,w=h?.revision??vo();w!==Ei.revision&&(Ei={revision:w,time:Number.NEGATIVE_INFINITY}),wH(p,w);let _=p>Ei.time,F=_&&u?MA(u,Ei.time,p):null,j=_&&F?.size!==0&&(u||Hu().length>0)?qv(F?Y=>F.has(Y):void 0):null;if(cG(p,w,h),u){let Y=p;if(typeof u.totalDuration=="function")try{let I=Number(u.totalDuration());Number.isFinite(I)&&I>0&&p>I&&(Y=I)}catch(I){U("runtime.init.transport.clampDuration",I)}try{if(typeof u.totalTime=="function"){let I=Pp(u);!Jr(u,Y,y,I,d)&&!y&&!fG(u,I)&&Qr(u,Y,I)}else u.seek(Y,y)}catch(I){U("runtime.init.transport.seek",I)}}j?.(),Ei.time=Math.max(Ei.time,p);let G=hee();for(let Y of e.deterministicAdapters)if(!(Y.name==="gsap"&&u))try{Y.seek({time:p,suppressEvents:y,pageAnimations:G})}catch(I){U("runtime.init.transport.adapter",I)}return window.__hf=window.__hf||{},window.__hf.redraws=(window.__hf.redraws??0)+1,G}let Fp=DD(document,()=>{Mr()});E.push(()=>Fp.disconnect());let Bx=()=>{try{return Fp.isActive()}catch{return!1}},mG=()=>!x.isPlaying()&&ze.length===0&&!Jn()&&Fp.observing&&(!Iu||Bx())&&!qs&&e.currentTime===Nu&&e.capturedTimeline===Fu,Ip=()=>`${vo()}|${jt()??""}`,Wx=()=>{Lr=he(pG,_x&&e.capturedTimeline&&wo?mee:e.bridgeMaxPostIntervalMs)},pG=()=>{if(Lr=null,!e.tornDown&&!(typeof window>"u"||typeof document>"u")){if(Ip()!==Rx){Mr();return}at(!1),Wx()}},Si=null,Ux=()=>e.transportRafId!=null||Si!=null,Gu=()=>{if(document.visibilityState==="hidden"){Si=he(()=>{Si=null,Xx()},pee);return}e.transportRafId=window.requestAnimationFrame(Xx)},Vx=()=>{e.transportRafId!=null&&(window.cancelAnimationFrame(e.transportRafId),e.transportRafId=null),Si!=null&&(fe(Si),Si=null)},$x=()=>{e.tornDown||!Ux()||(Vx(),Gu())};document.addEventListener("visibilitychange",$x);let hG=()=>{if(e.transportRafId=null,e.tornDown)return;let u=Du;if(Du=!1,u||!mG()){Gu();return}Rx=Ip(),Wx()};Mr=()=>{e.tornDown||(Du=!0,!(Pu||Ux())&&(Lr!=null&&(fe(Lr),Lr=null),Du=!1,Gu()))};let gG=(u,p)=>Cr.filter(({el:h,start:y,end:w})=>!nt()&&!p.includes(h)&&Hn(u,y,w)&&Dp(h)&&h.played.length>0&&!C.ownsElement(h)).map(h=>{let{el:y}=h;return Wt(y,"metadata"),Km(y,()=>Oc(y)),y.readyState===0&&y.addEventListener("loadedmetadata",()=>{ze.includes(y)&&Math.abs(e.currentTime-u)<.001&&(y.currentTime=ut(Tt(h,u)))},{once:!0}),y}),Dp=u=>u.isConnected&&!M(u)&&!Yo(u)&&!(u.ended&&!u.loop)&&(u.hasAttribute("src")||u.querySelector("source[src]")!==null),bG=u=>{let p=fu("audio[data-start]"),h=null;for(let y of u?[u,...p]:p){if(!Re(y)||!Dp(y))continue;let w=Fe(y),_=Ze(y,w);if(!Number.isFinite(w)||!Hn(e.currentTime,_.start,_.end))continue;if(y===u)return{el:y,start:w};let F=w+(Bo(y)??1/0);(!h||F>h.runsUntil)&&(h={el:y,start:w,runsUntil:F})}return h},yG=3e3,zs=null,EG=u=>u.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA?(zs=null,!0):(zs?.el!==u&&(zs={el:u,sinceMs:performance.now()}),performance.now()-zs.sinceMs<yG);function jx(){if(x.isPlaying()&&!e.mediaOutputMuted)if(!e.nativeMediaSyncDisabled&&!e.webAudioMediaDisabled&&C.ownsClock()&&C.context){let u=C.getTime();u>=0&&x.attachAudioSource({currentTimeSeconds:u,webAudio:!0})}else{let u=bG(x.audioElement());u&&!EG(u.el)?x.hasAudioSource()&&x.detachAudioSource():u&&!u.el.paused?x.attachAudioSource({el:u.el,compositionStart:u.start,mediaStart:Ba(u.el),rate:Yt(u.el)}):u&&u.el.readyState<HTMLMediaElement.HAVE_FUTURE_DATA?x.attachAudioSource({currentTimeSeconds:e.currentTime}):x.hasAudioSource()&&x.detachAudioSource()}else zs=null,x.hasAudioSource()&&x.detachAudioSource()}let SG=1,xG=u=>u.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA||nt()&&qx(u),qx=u=>{if(u.readyState>=HTMLMediaElement.HAVE_ENOUGH_DATA)return!0;let p=nt()?HTMLMediaElement.HAVE_CURRENT_DATA:HTMLMediaElement.HAVE_FUTURE_DATA;if(u.readyState<p)return!1;let h=Math.min(u.currentTime+SG,u.duration)-.01;for(let y=0;y<u.buffered.length;y++)if(u.buffered.start(y)<=u.currentTime&&u.buffered.end(y)>=h)return!0;return!1},vG=8e3,zx=new WeakMap,wG=u=>{let p=performance.now(),h=0;for(let _=0;_<u.buffered.length;_++)h+=u.buffered.end(_)-u.buffered.start(_);let y=zx.get(u);return y!==void 0&&y.src===u.currentSrc&&h<=y.buffered&&y.checkedTick>=yi-1?(y.checkedTick=yi,p-y.sinceMs>vG):(zx.set(u,{src:u.currentSrc,buffered:h,sinceMs:p,checkedTick:yi}),!1)},Kx=(u,p=xG)=>e.nativeMediaSyncDisabled?[]:Cr.filter(({el:h,start:y,end:w})=>Hn(u,y,w)&&!p(h)&&!wG(h)&&Dp(h)&&!gw(h)&&!n.retained(h)&&!C.ownsElement(h)).map(({el:h})=>h),Xx=()=>{if(!(e.tornDown||Pu)){Pu=!0;try{if(t?.time!==void 0){at(!1);return}yi+=1;let u=vo();u!==Mx&&(Mx=u,qs=!0);let p=Date.now(),h=x.isPlaying(),y=h&&p-kx>=RE,w=Px&&!h;if(Px=h,y){kx=p;let le=Ip();le!==Lx&&(Lx=le,qs=!0)}let _=qs&&p-Cx>=HD;_&&(Cx=p);let F=le=>!h&&yi%le===0;if(GD({tick:yi,isPlaying:h,hasCapturedTimeline:e.capturedTimeline!=null,currentTimeSeconds:x.now(),compositionChanged:_,playingPollDue:y})){let le=e.capturedTimeline;if(Ao()){e.capturedTimeline&&e.capturedTimeline!==le&&Yn(e.capturedTimeline);let de=st(e.capturedTimeline,0,u);de>0&&x.setDuration(de),Rt()}}if(_||F(20)?(Rt(),qs=!1):w&&VH(),(_||F(30))&&gu(),e.capturedTimeline){let le=st(e.capturedTimeline,0,u);le>0&&(!x.isPlaying()||le>=x.getDuration())&&x.setDuration(le)}jx();let j=x.now();if(e.currentTime=j,!window.__HF_EXPORT_RENDER_SEEK_CONFIG){let le=performance.now(),de=ze[0]??Cr.find(({el:ie})=>ie.tagName==="VIDEO"&&!ie.paused&&ie.readyState<3)?.el;iT({nowMs:le,filmTime:j,fps:e.canonicalFps,rate:e.playbackRate,playing:h||ze.length>0,hidden:document.visibilityState==="hidden",waiting:de!==void 0,heldBy:de?nT(de,le):null,frozen:R_(Cr,j),clock:x.followedClock(),layoutKey:`${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio}`})}let G=x.isPlaying(),Y=!G&&Bx(),I=G&&ZI();if(Y?Iu=!0:!I&&(G||Iu||j!==Nu||e.capturedTimeline!==Fu)&&(Pr(j,{revision:u}),Ts(j,{playing:G}),G||(Iu=!1)),G&&pn.redrawAnimated(),x.isPlaying()&&x.reachedEnd()){C.stopAll(),x.detachAudioSource(),x.pause(),e.isPlaying=!1;let le=x.getStopTime();Number.isFinite(le)&&(x.seek(le),e.currentTime=le,Pr(le)),Mt("pause"),Ht(u),Ts(e.currentTime),at(!0);return}x.isPlaying()?(TG(),Ht(u)):BH()&&(er=null,Ht(u));let Ae=Kx(e.currentTime);x.isPlaying()&&Ae.length>0?(ze=Ae,wx(!0),ze=[...Ae,...gG(e.currentTime,Ae)]):ze.length>0&&!Kx(e.currentTime,qx).some(le=>ze.includes(le))&&Co.play(),at(!1)}finally{Pu=!1,hG()}}},Yx=(u,p=.001)=>{let h=Se(()=>Fn().mediaClips);for(let y of gi(h)??[]){if(!y.el.isConnected||!Hn(u,y.start,y.end))continue;let w=Tt(y,u);if(!(Math.abs(y.el.currentTime-w)<=p))try{y.el.currentTime=ut(w)}catch{}}},Op=()=>{if(e.nativeMediaSyncDisabled||e.webAudioMediaDisabled)return;let u=C.startGeneration(),p=Ls(document);C.releaseDecodedExcept(p),Hp(p,u)},AG=10,Bu={gen:-1,clips:[]},Jx=()=>x.now()+AG*Math.max(1,e.playbackRate),TG=()=>{let u=Bu;if(u.gen!==C.currentGeneration()||u.clips.length===0||e.nativeMediaSyncDisabled||e.webAudioMediaDisabled)return;let p=Jx(),h=u.clips.filter(y=>y.start<=p);h.length!==0&&(u.clips=u.clips.filter(y=>y.start>p),Hp(h.flatMap(({el:y})=>y.isConnected?[y]:[]),u.gen))},Hp=(u,p)=>{Bu.gen!==p&&(Bu={gen:p,clips:[]});let h=x.now(),y=Jx();for(let w of u){if(M(w))continue;let _=Fe(w);if(!Number.isFinite(_))continue;let F=Ba(w),j=Number.parseFloat(w.dataset.volume??""),G=Number.isFinite(j)?j:1,Y=je(w.dataset.duration),I=Y!=null&&Y>0?Y:Number.POSITIVE_INFINITY,{inheritedStart:Ae,inheritedDuration:le}=bt(w);Ae!=null&&le!=null&&le>0&&(I=Math.min(I,Math.max(0,Ae+le-_)));let de=Qe(w),ie=Uo({start:_,end:_+I},de);if(de.length>0){if(ie.end<=ie.start)continue;I=ie.end-_}if(ie.end<=h)continue;if(ie.start>y){Bu.clips.push({el:w,start:ie.start});continue}let Me=Cs(w);ks(w,Me),(Me.kind==="web-audio"?C.scheduleMediaElementPlayback(w,_,F,x.now(),G,p,e.playbackRate,I):Promise.resolve(null)).then(Oe=>{let lt=p!==C.currentGeneration();if(Oe&&e.playbackRate===1&&bee(w,C)){C.decodeAudioElement(w).then(async rn=>{if(!rn||!x.isPlaying()||p!==C.currentGeneration())return;await C.schedulePlayback(w,rn,_,F,()=>x.now(),G,p,e.playbackRate,I,ie.start)&&C.releaseRouted(w)});return}if(Oe||!or(w)||!x.isPlaying()||lt||typeof Yt(w)!="number")return;let xi=e.playbackRate*Lt(w),ft=w.hasAttribute("data-fx-chain")||w.hasAttribute("data-automation");if(Math.abs(xi-1)>1e-9){Me.kind==="web-audio"&&ft&&(w.muted=!0);return}C.decodeAudioElement(w).then(rn=>{!rn||!x.isPlaying()||C.schedulePlayback(w,rn,_,F,()=>x.now(),G,p,e.playbackRate,I,ie.start)})})}};function Qx(){C.setRate(e.playbackRate)&&!e.nativeMediaSyncDisabled&&!e.webAudioMediaDisabled&&O===!0&&x.isPlaying()&&(C.hasBoundedActiveSources()||C.hasHandedOverSources())&&(C.stopAll(),Op())}if(e.capturedTimeline){let u=st(e.capturedTimeline,0);u>0&&x.setDuration(u),Yn(e.capturedTimeline)}pk(window),Gu(),Rt(),at(!0);let Zx=I_({lease:bp,release:yp});W(Zx.stop),e.controlBridgeHandler=YA({onPlay:()=>{ko.play(),un("composition_played",{time:ko.getTime()})},onPause:()=>{ko.pause(),un("composition_paused",{time:ko.getTime()})},onStopMedia:()=>{r++,o=void 0,fe(i),t?.cancel(),ze=[],C.stopAll();let u=document.querySelectorAll("video, audio");for(let p of u)Re(p)&&!p.paused&&p.pause()},onSeek:(u,p)=>{ko.seek(u),un("composition_seeked",{time:u})},onSetMuted:u=>{e.bridgeMuted=u;let p=u||e.mediaOutputMuted;C.setMuted(p);let h=document.querySelectorAll("video, audio");for(let y of h)Re(y)&&(y.muted=p||y.defaultMuted)},onSetVolume:u=>{e.bridgeVolume=u,C.setVolume(u);let p=document.querySelectorAll("video, audio");for(let h of p){if(!Re(h))continue;let y=parseFloat(h.dataset.volume??""),w=Number.isFinite(y)?y:1;h.volume=hc(w*u)}},onSetMediaOutputMuted:u=>{e.mediaOutputMuted=u;let p=u||e.bridgeMuted;C.setMuted(p);let h=document.querySelectorAll("video, audio");for(let y of h)Re(y)&&(y.muted=p||y.defaultMuted)},onSetNativeMediaSyncDisabled:u=>{u&&(r++,o=void 0,fe(i),t?.cancel(),n.clear(),ze=[]),e.nativeMediaSyncDisabled!==u&&(e.nativeMediaSyncDisabled=u,e.mediaForceSyncNextTick=!0,u?(C.stopAll(),x.detachAudioSource()):Ht())},onSetWebAudioMediaDisabled:u=>{e.webAudioMediaDisabled!==u&&(e.webAudioMediaDisabled=u,e.mediaForceSyncNextTick=!0,u&&(C.stopAll(),x.detachAudioSource()),Ht())},onSetPlaybackRate:u=>{kp(u),e.transportClock&&e.transportClock.setRate(e.playbackRate),Qx()},onSetDisplayScale:u=>{D1(u),iw(u),oT(u)},onScrubAudio:Zx.scrub,onAnnounceTimeline:()=>{xp&&_e(dx(xp))},onRequestPreviewFacts:()=>_e({source:"hf-preview",type:"preview-facts",facts:{sceneCount:nn.length,mountedElementCount:document.body.querySelectorAll("*").length,durationSeconds:x.getDuration(),videos:Y1(),lighterAt:aee(),copiesReady:F_()}}),onSetPreviewQuality:u=>{q1(u),JI(u)},onSetCopiesAhead:u=>X1(u,()=>x.isPlaying()),onRetryPreviewCopies:J1,onSetIdleHeartbeat:u=>{_x=u,Mr()},onSetRootDuration:$H,onSetPlayRange:(u,p)=>{x.setPlayRange(u,p,e.canonicalFps);let h=x.getPlayStart();if(x.isPlaying()&&(x.now()<h||x.reachedEnd())){Co.seek(h,{keepPlaying:!0});return}at(!0)},onSetColorGrading:(u,p)=>{pn.setGrading(u,p)},onSetColorGradingCompare:(u,p)=>{pn.setCompare(u,p)},onTick:()=>{if(e.tornDown||!x.isPlaying())return;jx();let u=x.now();if(e.currentTime=u,(u!==Nu||e.capturedTimeline!==Fu)&&Pr(u),x.reachedEnd()){C.stopAll(),x.detachAudioSource(),x.pause(),e.isPlaying=!1;let p=x.getStopTime();Number.isFinite(p)&&(x.seek(p),e.currentTime=p,Pr(p)),Mt("pause"),Ht(),at(!0)}},onEnablePickMode:()=>ku.enablePickMode(),onDisablePickMode:()=>ku.disablePickMode(),onSetRuntimeData:Mm,onClearRuntimeData:Cm,getCanonicalFps:()=>e.canonicalFps}),E.push(Bk().dispose);let Gp=()=>{if(!e.tornDown){e.tornDown=!0,$s?.disconnect(),$s=null,t?.cancel(),Vx(),document.removeEventListener("visibilitychange",$x),Lr!=null&&(fe(Lr),Lr=null),e.transportClock=null,C.destroy(),To!=null&&(fe(To),To=null),S!=null&&(window.cancelAnimationFrame(S),S=null),hH(),e.controlBridgeHandler&&(window.removeEventListener("message",e.controlBridgeHandler),e.controlBridgeHandler=null),m&&(window.removeEventListener("error",m),m=null),g&&(window.removeEventListener("unhandledrejection",g),g=null),e.beforeUnloadHandler&&(window.removeEventListener("beforeunload",e.beforeUnloadHandler),e.beforeUnloadHandler=null),ku.disablePickMode();try{nD()}catch(u){U("runtime.init.site17",u)}for(let u of e.deterministicAdapters)if(!(!u||typeof u.revert!="function"))try{u.revert()}catch(p){U("runtime.init.site12",p)}e.deterministicAdapters=[],window.__hf?.buildReady&&(window.__hf.buildReady={}),_u!==null&&window.__hfStartupError===_u&&delete window.__hfStartupError,_u=null;for(let u of E.splice(0))try{u()}catch(p){U("runtime.init.site13",p)}for(let u of e.injectedCompStyles)try{u.remove()}catch(p){U("runtime.init.site14",p)}e.injectedCompStyles=[];for(let u of e.injectedCompLinks)try{u.remove()}catch(p){U("runtime.init.site15",p)}e.injectedCompLinks=[];for(let u of e.injectedCompScripts)try{u.remove()}catch(p){U("runtime.init.site16",p)}e.injectedCompScripts=[],e.capturedTimeline=null,l=()=>{},window.__hfRuntimeTeardown===Gp&&(window.__hfRuntimeTeardown=null)}};window.__hfRuntimeTeardown=Gp,e.beforeUnloadHandler=Gp,window.addEventListener("beforeunload",e.beforeUnloadHandler)}var cO=["BN","BN","BN","BN","BN","BN","BN","BN","BN","S","B","S","WS","B","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","B","B","B","S","WS","ON","ON","ET","ET","ET","ON","ON","ON","ON","ON","ES","CS","ES","CS","CS","EN","EN","EN","EN","EN","EN","EN","EN","EN","EN","CS","ON","ON","ON","ON","ON","ON","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","ON","ON","ON","ON","ON","ON","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","ON","ON","ON","ON","BN","BN","BN","BN","BN","BN","B","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","BN","CS","ON","ET","ET","ET","ET","ON","ON","ON","ON","L","ON","ON","BN","ON","ON","ET","ET","EN","EN","ON","L","ON","ON","ON","EN","L","ON","ON","ON","ON","ON","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","ON","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","L","ON","L","L","L","L","L","L","L","L"],HE=[[697,698,"ON"],[706,719,"ON"],[722,735,"ON"],[741,749,"ON"],[751,767,"ON"],[768,879,"NSM"],[884,885,"ON"],[894,894,"ON"],[900,901,"ON"],[903,903,"ON"],[1014,1014,"ON"],[1155,1161,"NSM"],[1418,1418,"ON"],[1421,1422,"ON"],[1423,1423,"ET"],[1424,1424,"R"],[1425,1469,"NSM"],[1470,1470,"R"],[1471,1471,"NSM"],[1472,1472,"R"],[1473,1474,"NSM"],[1475,1475,"R"],[1476,1477,"NSM"],[1478,1478,"R"],[1479,1479,"NSM"],[1480,1535,"R"],[1536,1541,"AN"],[1542,1543,"ON"],[1544,1544,"AL"],[1545,1546,"ET"],[1547,1547,"AL"],[1548,1548,"CS"],[1549,1549,"AL"],[1550,1551,"ON"],[1552,1562,"NSM"],[1563,1610,"AL"],[1611,1631,"NSM"],[1632,1641,"AN"],[1642,1642,"ET"],[1643,1644,"AN"],[1645,1647,"AL"],[1648,1648,"NSM"],[1649,1749,"AL"],[1750,1756,"NSM"],[1757,1757,"AN"],[1758,1758,"ON"],[1759,1764,"NSM"],[1765,1766,"AL"],[1767,1768,"NSM"],[1769,1769,"ON"],[1770,1773,"NSM"],[1774,1775,"AL"],[1776,1785,"EN"],[1786,1808,"AL"],[1809,1809,"NSM"],[1810,1839,"AL"],[1840,1866,"NSM"],[1867,1957,"AL"],[1958,1968,"NSM"],[1969,1983,"AL"],[1984,2026,"R"],[2027,2035,"NSM"],[2036,2037,"R"],[2038,2041,"ON"],[2042,2044,"R"],[2045,2045,"NSM"],[2046,2069,"R"],[2070,2073,"NSM"],[2074,2074,"R"],[2075,2083,"NSM"],[2084,2084,"R"],[2085,2087,"NSM"],[2088,2088,"R"],[2089,2093,"NSM"],[2094,2136,"R"],[2137,2139,"NSM"],[2140,2143,"R"],[2144,2191,"AL"],[2192,2193,"AN"],[2194,2198,"AL"],[2199,2207,"NSM"],[2208,2249,"AL"],[2250,2273,"NSM"],[2274,2274,"AN"],[2275,2306,"NSM"],[2362,2362,"NSM"],[2364,2364,"NSM"],[2369,2376,"NSM"],[2381,2381,"NSM"],[2385,2391,"NSM"],[2402,2403,"NSM"],[2433,2433,"NSM"],[2492,2492,"NSM"],[2497,2500,"NSM"],[2509,2509,"NSM"],[2530,2531,"NSM"],[2546,2547,"ET"],[2555,2555,"ET"],[2558,2558,"NSM"],[2561,2562,"NSM"],[2620,2620,"NSM"],[2625,2626,"NSM"],[2631,2632,"NSM"],[2635,2637,"NSM"],[2641,2641,"NSM"],[2672,2673,"NSM"],[2677,2677,"NSM"],[2689,2690,"NSM"],[2748,2748,"NSM"],[2753,2757,"NSM"],[2759,2760,"NSM"],[2765,2765,"NSM"],[2786,2787,"NSM"],[2801,2801,"ET"],[2810,2815,"NSM"],[2817,2817,"NSM"],[2876,2876,"NSM"],[2879,2879,"NSM"],[2881,2884,"NSM"],[2893,2893,"NSM"],[2901,2902,"NSM"],[2914,2915,"NSM"],[2946,2946,"NSM"],[3008,3008,"NSM"],[3021,3021,"NSM"],[3059,3064,"ON"],[3065,3065,"ET"],[3066,3066,"ON"],[3072,3072,"NSM"],[3076,3076,"NSM"],[3132,3132,"NSM"],[3134,3136,"NSM"],[3142,3144,"NSM"],[3146,3149,"NSM"],[3157,3158,"NSM"],[3170,3171,"NSM"],[3192,3198,"ON"],[3201,3201,"NSM"],[3260,3260,"NSM"],[3276,3277,"NSM"],[3298,3299,"NSM"],[3328,3329,"NSM"],[3387,3388,"NSM"],[3393,3396,"NSM"],[3405,3405,"NSM"],[3426,3427,"NSM"],[3457,3457,"NSM"],[3530,3530,"NSM"],[3538,3540,"NSM"],[3542,3542,"NSM"],[3633,3633,"NSM"],[3636,3642,"NSM"],[3647,3647,"ET"],[3655,3662,"NSM"],[3761,3761,"NSM"],[3764,3772,"NSM"],[3784,3790,"NSM"],[3864,3865,"NSM"],[3893,3893,"NSM"],[3895,3895,"NSM"],[3897,3897,"NSM"],[3898,3901,"ON"],[3953,3966,"NSM"],[3968,3972,"NSM"],[3974,3975,"NSM"],[3981,3991,"NSM"],[3993,4028,"NSM"],[4038,4038,"NSM"],[4141,4144,"NSM"],[4146,4151,"NSM"],[4153,4154,"NSM"],[4157,4158,"NSM"],[4184,4185,"NSM"],[4190,4192,"NSM"],[4209,4212,"NSM"],[4226,4226,"NSM"],[4229,4230,"NSM"],[4237,4237,"NSM"],[4253,4253,"NSM"],[4957,4959,"NSM"],[5008,5017,"ON"],[5120,5120,"ON"],[5760,5760,"WS"],[5787,5788,"ON"],[5906,5908,"NSM"],[5938,5939,"NSM"],[5970,5971,"NSM"],[6002,6003,"NSM"],[6068,6069,"NSM"],[6071,6077,"NSM"],[6086,6086,"NSM"],[6089,6099,"NSM"],[6107,6107,"ET"],[6109,6109,"NSM"],[6128,6137,"ON"],[6144,6154,"ON"],[6155,6157,"NSM"],[6158,6158,"BN"],[6159,6159,"NSM"],[6277,6278,"NSM"],[6313,6313,"NSM"],[6432,6434,"NSM"],[6439,6440,"NSM"],[6450,6450,"NSM"],[6457,6459,"NSM"],[6464,6464,"ON"],[6468,6469,"ON"],[6622,6655,"ON"],[6679,6680,"NSM"],[6683,6683,"NSM"],[6742,6742,"NSM"],[6744,6750,"NSM"],[6752,6752,"NSM"],[6754,6754,"NSM"],[6757,6764,"NSM"],[6771,6780,"NSM"],[6783,6783,"NSM"],[6832,6877,"NSM"],[6880,6891,"NSM"],[6912,6915,"NSM"],[6964,6964,"NSM"],[6966,6970,"NSM"],[6972,6972,"NSM"],[6978,6978,"NSM"],[7019,7027,"NSM"],[7040,7041,"NSM"],[7074,7077,"NSM"],[7080,7081,"NSM"],[7083,7085,"NSM"],[7142,7142,"NSM"],[7144,7145,"NSM"],[7149,7149,"NSM"],[7151,7153,"NSM"],[7212,7219,"NSM"],[7222,7223,"NSM"],[7376,7378,"NSM"],[7380,7392,"NSM"],[7394,7400,"NSM"],[7405,7405,"NSM"],[7412,7412,"NSM"],[7416,7417,"NSM"],[7616,7679,"NSM"],[8125,8125,"ON"],[8127,8129,"ON"],[8141,8143,"ON"],[8157,8159,"ON"],[8173,8175,"ON"],[8189,8190,"ON"],[8192,8202,"WS"],[8203,8205,"BN"],[8207,8207,"R"],[8208,8231,"ON"],[8232,8232,"WS"],[8233,8233,"B"],[8234,8238,"BN"],[8239,8239,"CS"],[8240,8244,"ET"],[8245,8259,"ON"],[8260,8260,"CS"],[8261,8286,"ON"],[8287,8287,"WS"],[8288,8303,"BN"],[8304,8304,"EN"],[8308,8313,"EN"],[8314,8315,"ES"],[8316,8318,"ON"],[8320,8329,"EN"],[8330,8331,"ES"],[8332,8334,"ON"],[8352,8399,"ET"],[8400,8432,"NSM"],[8448,8449,"ON"],[8451,8454,"ON"],[8456,8457,"ON"],[8468,8468,"ON"],[8470,8472,"ON"],[8478,8483,"ON"],[8485,8485,"ON"],[8487,8487,"ON"],[8489,8489,"ON"],[8494,8494,"ET"],[8506,8507,"ON"],[8512,8516,"ON"],[8522,8525,"ON"],[8528,8543,"ON"],[8585,8587,"ON"],[8592,8721,"ON"],[8722,8722,"ES"],[8723,8723,"ET"],[8724,9013,"ON"],[9083,9108,"ON"],[9110,9257,"ON"],[9280,9290,"ON"],[9312,9351,"ON"],[9352,9371,"EN"],[9450,9899,"ON"],[9901,10239,"ON"],[10496,11123,"ON"],[11126,11263,"ON"],[11493,11498,"ON"],[11503,11505,"NSM"],[11513,11519,"ON"],[11647,11647,"NSM"],[11744,11775,"NSM"],[11776,11869,"ON"],[11904,11929,"ON"],[11931,12019,"ON"],[12032,12245,"ON"],[12272,12287,"ON"],[12288,12288,"WS"],[12289,12292,"ON"],[12296,12320,"ON"],[12330,12333,"NSM"],[12336,12336,"ON"],[12342,12343,"ON"],[12349,12351,"ON"],[12441,12442,"NSM"],[12443,12444,"ON"],[12448,12448,"ON"],[12539,12539,"ON"],[12736,12773,"ON"],[12783,12783,"ON"],[12829,12830,"ON"],[12880,12895,"ON"],[12924,12926,"ON"],[12977,12991,"ON"],[13004,13007,"ON"],[13175,13178,"ON"],[13278,13279,"ON"],[13311,13311,"ON"],[19904,19967,"ON"],[42128,42182,"ON"],[42509,42511,"ON"],[42607,42610,"NSM"],[42611,42611,"ON"],[42612,42621,"NSM"],[42622,42623,"ON"],[42654,42655,"NSM"],[42736,42737,"NSM"],[42752,42785,"ON"],[42888,42888,"ON"],[43010,43010,"NSM"],[43014,43014,"NSM"],[43019,43019,"NSM"],[43045,43046,"NSM"],[43048,43051,"ON"],[43052,43052,"NSM"],[43064,43065,"ET"],[43124,43127,"ON"],[43204,43205,"NSM"],[43232,43249,"NSM"],[43263,43263,"NSM"],[43302,43309,"NSM"],[43335,43345,"NSM"],[43392,43394,"NSM"],[43443,43443,"NSM"],[43446,43449,"NSM"],[43452,43453,"NSM"],[43493,43493,"NSM"],[43561,43566,"NSM"],[43569,43570,"NSM"],[43573,43574,"NSM"],[43587,43587,"NSM"],[43596,43596,"NSM"],[43644,43644,"NSM"],[43696,43696,"NSM"],[43698,43700,"NSM"],[43703,43704,"NSM"],[43710,43711,"NSM"],[43713,43713,"NSM"],[43756,43757,"NSM"],[43766,43766,"NSM"],[43882,43883,"ON"],[44005,44005,"NSM"],[44008,44008,"NSM"],[44013,44013,"NSM"],[64285,64285,"R"],[64286,64286,"NSM"],[64287,64296,"R"],[64297,64297,"ES"],[64298,64335,"R"],[64336,64450,"AL"],[64451,64466,"ON"],[64467,64829,"AL"],[64830,64847,"ON"],[64848,64911,"AL"],[64912,64913,"ON"],[64914,64967,"AL"],[64968,64975,"ON"],[64976,65007,"BN"],[65008,65020,"AL"],[65021,65023,"ON"],[65024,65039,"NSM"],[65040,65049,"ON"],[65056,65071,"NSM"],[65072,65103,"ON"],[65104,65104,"CS"],[65105,65105,"ON"],[65106,65106,"CS"],[65108,65108,"ON"],[65109,65109,"CS"],[65110,65118,"ON"],[65119,65119,"ET"],[65120,65121,"ON"],[65122,65123,"ES"],[65124,65126,"ON"],[65128,65128,"ON"],[65129,65130,"ET"],[65131,65131,"ON"],[65136,65278,"AL"],[65279,65279,"BN"],[65281,65282,"ON"],[65283,65285,"ET"],[65286,65290,"ON"],[65291,65291,"ES"],[65292,65292,"CS"],[65293,65293,"ES"],[65294,65295,"CS"],[65296,65305,"EN"],[65306,65306,"CS"],[65307,65312,"ON"],[65339,65344,"ON"],[65371,65381,"ON"],[65504,65505,"ET"],[65506,65508,"ON"],[65509,65510,"ET"],[65512,65518,"ON"],[65520,65528,"BN"],[65529,65533,"ON"],[65534,65535,"BN"],[65793,65793,"ON"],[65856,65932,"ON"],[65936,65948,"ON"],[65952,65952,"ON"],[66045,66045,"NSM"],[66272,66272,"NSM"],[66273,66299,"EN"],[66422,66426,"NSM"],[67584,67870,"R"],[67871,67871,"ON"],[67872,68096,"R"],[68097,68099,"NSM"],[68100,68100,"R"],[68101,68102,"NSM"],[68103,68107,"R"],[68108,68111,"NSM"],[68112,68151,"R"],[68152,68154,"NSM"],[68155,68158,"R"],[68159,68159,"NSM"],[68160,68324,"R"],[68325,68326,"NSM"],[68327,68408,"R"],[68409,68415,"ON"],[68416,68863,"R"],[68864,68899,"AL"],[68900,68903,"NSM"],[68904,68911,"AL"],[68912,68921,"AN"],[68922,68927,"AL"],[68928,68937,"AN"],[68938,68968,"R"],[68969,68973,"NSM"],[68974,68974,"ON"],[68975,69215,"R"],[69216,69246,"AN"],[69247,69290,"R"],[69291,69292,"NSM"],[69293,69311,"R"],[69312,69327,"AL"],[69328,69336,"ON"],[69337,69369,"AL"],[69370,69375,"NSM"],[69376,69423,"R"],[69424,69445,"AL"],[69446,69456,"NSM"],[69457,69487,"AL"],[69488,69505,"R"],[69506,69509,"NSM"],[69510,69631,"R"],[69633,69633,"NSM"],[69688,69702,"NSM"],[69714,69733,"ON"],[69744,69744,"NSM"],[69747,69748,"NSM"],[69759,69761,"NSM"],[69811,69814,"NSM"],[69817,69818,"NSM"],[69826,69826,"NSM"],[69888,69890,"NSM"],[69927,69931,"NSM"],[69933,69940,"NSM"],[70003,70003,"NSM"],[70016,70017,"NSM"],[70070,70078,"NSM"],[70089,70092,"NSM"],[70095,70095,"NSM"],[70191,70193,"NSM"],[70196,70196,"NSM"],[70198,70199,"NSM"],[70206,70206,"NSM"],[70209,70209,"NSM"],[70367,70367,"NSM"],[70371,70378,"NSM"],[70400,70401,"NSM"],[70459,70460,"NSM"],[70464,70464,"NSM"],[70502,70508,"NSM"],[70512,70516,"NSM"],[70587,70592,"NSM"],[70606,70606,"NSM"],[70608,70608,"NSM"],[70610,70610,"NSM"],[70625,70626,"NSM"],[70712,70719,"NSM"],[70722,70724,"NSM"],[70726,70726,"NSM"],[70750,70750,"NSM"],[70835,70840,"NSM"],[70842,70842,"NSM"],[70847,70848,"NSM"],[70850,70851,"NSM"],[71090,71093,"NSM"],[71100,71101,"NSM"],[71103,71104,"NSM"],[71132,71133,"NSM"],[71219,71226,"NSM"],[71229,71229,"NSM"],[71231,71232,"NSM"],[71264,71276,"ON"],[71339,71339,"NSM"],[71341,71341,"NSM"],[71344,71349,"NSM"],[71351,71351,"NSM"],[71453,71453,"NSM"],[71455,71455,"NSM"],[71458,71461,"NSM"],[71463,71467,"NSM"],[71727,71735,"NSM"],[71737,71738,"NSM"],[71995,71996,"NSM"],[71998,71998,"NSM"],[72003,72003,"NSM"],[72148,72151,"NSM"],[72154,72155,"NSM"],[72160,72160,"NSM"],[72193,72198,"NSM"],[72201,72202,"NSM"],[72243,72248,"NSM"],[72251,72254,"NSM"],[72263,72263,"NSM"],[72273,72278,"NSM"],[72281,72283,"NSM"],[72330,72342,"NSM"],[72344,72345,"NSM"],[72544,72544,"NSM"],[72546,72548,"NSM"],[72550,72550,"NSM"],[72752,72758,"NSM"],[72760,72765,"NSM"],[72850,72871,"NSM"],[72874,72880,"NSM"],[72882,72883,"NSM"],[72885,72886,"NSM"],[73009,73014,"NSM"],[73018,73018,"NSM"],[73020,73021,"NSM"],[73023,73029,"NSM"],[73031,73031,"NSM"],[73104,73105,"NSM"],[73109,73109,"NSM"],[73111,73111,"NSM"],[73459,73460,"NSM"],[73472,73473,"NSM"],[73526,73530,"NSM"],[73536,73536,"NSM"],[73538,73538,"NSM"],[73562,73562,"NSM"],[73685,73692,"ON"],[73693,73696,"ET"],[73697,73713,"ON"],[78912,78912,"NSM"],[78919,78933,"NSM"],[90398,90409,"NSM"],[90413,90415,"NSM"],[92912,92916,"NSM"],[92976,92982,"NSM"],[94031,94031,"NSM"],[94095,94098,"NSM"],[94178,94178,"ON"],[94180,94180,"NSM"],[113821,113822,"NSM"],[113824,113827,"BN"],[117760,117973,"ON"],[118e3,118009,"EN"],[118010,118012,"ON"],[118016,118451,"ON"],[118458,118480,"ON"],[118496,118512,"ON"],[118528,118573,"NSM"],[118576,118598,"NSM"],[119143,119145,"NSM"],[119155,119162,"BN"],[119163,119170,"NSM"],[119173,119179,"NSM"],[119210,119213,"NSM"],[119273,119274,"ON"],[119296,119361,"ON"],[119362,119364,"NSM"],[119365,119365,"ON"],[119552,119638,"ON"],[120513,120513,"ON"],[120539,120539,"ON"],[120571,120571,"ON"],[120597,120597,"ON"],[120629,120629,"ON"],[120655,120655,"ON"],[120687,120687,"ON"],[120713,120713,"ON"],[120745,120745,"ON"],[120771,120771,"ON"],[120782,120831,"EN"],[121344,121398,"NSM"],[121403,121452,"NSM"],[121461,121461,"NSM"],[121476,121476,"NSM"],[121499,121503,"NSM"],[121505,121519,"NSM"],[122880,122886,"NSM"],[122888,122904,"NSM"],[122907,122913,"NSM"],[122915,122916,"NSM"],[122918,122922,"NSM"],[123023,123023,"NSM"],[123184,123190,"NSM"],[123566,123566,"NSM"],[123628,123631,"NSM"],[123647,123647,"ET"],[124140,124143,"NSM"],[124398,124399,"NSM"],[124643,124643,"NSM"],[124646,124646,"NSM"],[124654,124655,"NSM"],[124661,124661,"NSM"],[124928,125135,"R"],[125136,125142,"NSM"],[125143,125251,"R"],[125252,125258,"NSM"],[125259,126063,"R"],[126064,126143,"AL"],[126144,126207,"R"],[126208,126287,"AL"],[126288,126463,"R"],[126464,126703,"AL"],[126704,126705,"ON"],[126706,126719,"AL"],[126720,126975,"R"],[126976,127019,"ON"],[127024,127123,"ON"],[127136,127150,"ON"],[127153,127167,"ON"],[127169,127183,"ON"],[127185,127221,"ON"],[127232,127242,"EN"],[127243,127247,"ON"],[127279,127279,"ON"],[127338,127343,"ON"],[127405,127405,"ON"],[127584,127589,"ON"],[127744,128728,"ON"],[128732,128748,"ON"],[128752,128764,"ON"],[128768,128985,"ON"],[128992,129003,"ON"],[129008,129008,"ON"],[129024,129035,"ON"],[129040,129095,"ON"],[129104,129113,"ON"],[129120,129159,"ON"],[129168,129197,"ON"],[129200,129211,"ON"],[129216,129217,"ON"],[129232,129240,"ON"],[129280,129623,"ON"],[129632,129645,"ON"],[129648,129660,"ON"],[129664,129674,"ON"],[129678,129734,"ON"],[129736,129736,"ON"],[129741,129756,"ON"],[129759,129770,"ON"],[129775,129784,"ON"],[129792,129938,"ON"],[129940,130031,"ON"],[130032,130041,"EN"],[130042,130042,"ON"],[131070,131071,"BN"],[196606,196607,"BN"],[262142,262143,"BN"],[327678,327679,"BN"],[393214,393215,"BN"],[458750,458751,"BN"],[524286,524287,"BN"],[589822,589823,"BN"],[655358,655359,"BN"],[720894,720895,"BN"],[786430,786431,"BN"],[851966,851967,"BN"],[917502,917759,"BN"],[917760,917999,"NSM"],[918e3,921599,"BN"],[983038,983039,"BN"],[1048574,1048575,"BN"],[1114110,1114111,"BN"]];function yee(e){if(e<=255)return cO[e];let t=0,n=HE.length-1;for(;t<=n;){let r=t+n>>1,o=HE[r];if(e<o[0]){n=r-1;continue}if(e>o[1]){t=r+1;continue}return o[2]}return"L"}function Eee(e){let t=e.length;if(t===0)return null;let n=new Array(t),r=!1;for(let c=0;c<t;){let d=e.charCodeAt(c),f=d,m=1;if(d>=55296&&d<=56319&&c+1<t){let E=e.charCodeAt(c+1);E>=56320&&E<=57343&&(f=(d-55296<<10)+(E-56320)+65536,m=2)}let g=yee(f);(g==="R"||g==="AL"||g==="AN")&&(r=!0);for(let E=0;E<m;E++)n[c+E]=g;c+=m}if(!r)return null;let o=0;for(let c=0;c<t;c++){let d=n[c];if(d==="L"){o=0;break}if(d==="R"||d==="AL"){o=1;break}}let i=new Int8Array(t);for(let c=0;c<t;c++)i[c]=o;let s=o&1?"R":"L",a=s,l=a;for(let c=0;c<t;c++)n[c]==="NSM"?n[c]=l:l=n[c];l=a;for(let c=0;c<t;c++){let d=n[c];d==="EN"?n[c]=l==="AL"?"AN":"EN":(d==="R"||d==="L"||d==="AL")&&(l=d)}for(let c=0;c<t;c++)n[c]==="AL"&&(n[c]="R");for(let c=1;c<t-1;c++)n[c]==="ES"&&n[c-1]==="EN"&&n[c+1]==="EN"&&(n[c]="EN"),n[c]==="CS"&&(n[c-1]==="EN"||n[c-1]==="AN")&&n[c+1]===n[c-1]&&(n[c]=n[c-1]);for(let c=0;c<t;c++){if(n[c]!=="EN")continue;let d;for(d=c-1;d>=0&&n[d]==="ET";d--)n[d]="EN";for(d=c+1;d<t&&n[d]==="ET";d++)n[d]="EN"}for(let c=0;c<t;c++){let d=n[c];(d==="WS"||d==="ES"||d==="ET"||d==="CS")&&(n[c]="ON")}l=a;for(let c=0;c<t;c++){let d=n[c];d==="EN"?n[c]=l==="L"?"L":"EN":(d==="R"||d==="L")&&(l=d)}for(let c=0;c<t;c++){if(n[c]!=="ON")continue;let d=c+1;for(;d<t&&n[d]==="ON";)d++;let f=c>0?n[c-1]:a,m=d<t?n[d]:a,g=f!=="L"?"R":"L";if(g===(m!=="L"?"R":"L"))for(let b=c;b<d;b++)n[b]=g;c=d-1}for(let c=0;c<t;c++)n[c]==="ON"&&(n[c]=s);for(let c=0;c<t;c++){let d=n[c];(i[c]&1)===0?d==="R"?i[c]++:(d==="AN"||d==="EN")&&(i[c]+=2):(d==="L"||d==="AN"||d==="EN")&&i[c]++}return i}function dO(e,t){let n=Eee(e);if(n===null)return null;let r=new Int8Array(t.length);for(let o=0;o<t.length;o++)r[o]=n[t[o]];return r}var See=/[ \\t\\n\\r\\f]+/g,xee=/[\\t\\n\\r\\f]| {2,}|^ | $/;function vee(e){let t=e??"normal";return t==="pre-wrap"?{mode:t,preserveOrdinarySpaces:!0,preserveHardBreaks:!0}:{mode:t,preserveOrdinarySpaces:!1,preserveHardBreaks:!1}}function wee(e){if(!xee.test(e))return e;let t=e.replace(See," ");return t.charCodeAt(0)===32&&(t=t.slice(1)),t.length>0&&t.charCodeAt(t.length-1)===32&&(t=t.slice(0,-1)),t}function Aee(e){return/[\\r\\f]/.test(e)?e.replace(/\\r\\n/g,`\n`).replace(/[\\r\\f]/g,`\n`):e.replace(/\\r\\n/g,`\n`)}var GE=null,Tee;function _ee(){return GE===null&&(GE=new Intl.Segmenter(Tee,{granularity:"word"})),GE}var Ree=/\\p{Script=Arabic}/u,Nm=/\\p{M}/u,EO=/\\p{Nd}/u;function fO(e){return Ree.test(e)}function mO(e){return e>=19968&&e<=40959||e>=13312&&e<=19903||e>=131072&&e<=173791||e>=173824&&e<=177983||e>=177984&&e<=178207||e>=178208&&e<=183983||e>=183984&&e<=191471||e>=191472&&e<=192093||e>=194560&&e<=195103||e>=196608&&e<=201551||e>=201552&&e<=205743||e>=205744&&e<=210041||e>=63744&&e<=64255||e>=12288&&e<=12351||e>=12352&&e<=12447||e>=12448&&e<=12543||e>=44032&&e<=55215||e>=65280&&e<=65519}function Pn(e){for(let t=0;t<e.length;t++){let n=e.charCodeAt(t);if(!(n<12288)){if(n>=55296&&n<=56319&&t+1<e.length){let r=e.charCodeAt(t+1);if(r>=56320&&r<=57343){let o=(n-55296<<10)+(r-56320)+65536;if(mO(o))return!0;t++;continue}}if(mO(n))return!0}}return!1}function Mee(e){let t=Dm(e);return t!==null&&(Im.has(t)||ho.has(t))}var Cee=new Set(["\\xA0","\\u202F","\\u2060","\\uFEFF"]);function kee(e){return Pn(e)}function Lee(e){let t=Dm(e);return t!==null&&Cee.has(t)}function Fm(e){return!Mee(e)&&!Lee(e)}var Im=new Set(["\\uFF0C","\\uFF0E","\\uFF01","\\uFF1A","\\uFF1B","\\uFF1F","\\u3001","\\u3002","\\u30FB","\\uFF09","\\u3015","\\u3009","\\u300B","\\u300D","\\u300F","\\u3011","\\u3017","\\u3019","\\u301B","\\u30FC","\\u3005","\\u303B","\\u309D","\\u309E","\\u30FD","\\u30FE"]),ou=new Set([\'"\',"(","[","{","\\u201C","\\u2018","\\xAB","\\u2039","\\uFF08","\\u3014","\\u3008","\\u300A","\\u300C","\\u300E","\\u3010","\\u3016","\\u3018","\\u301A"]),WE=new Set(["\'","\\u2019"]),ho=new Set([".",",","!","?",":",";","\\u060C","\\u061B","\\u061F","\\u0964","\\u0965","\\u104A","\\u104B","\\u104C","\\u104D","\\u104F",")","]","}","%",\'"\',"\\u201D","\\u2019","\\xBB","\\u203A","\\u2026"]),Pee=new Set([":",".","\\u060C","\\u061B"]),Nee=new Set(["\\u104F"]),Fee=new Set(["\\u201D","\\u2019","\\xBB","\\u203A","\\u300D","\\u300F","\\u3011","\\u300B","\\u3009","\\u3015","\\uFF09"]);function Iee(e){if(UE(e))return!0;let t=!1;for(let n of e){if(ho.has(n)){t=!0;continue}if(!(t&&Nm.test(n)))return!1}return t}function Dee(e){for(let t of e)if(!Im.has(t)&&!ho.has(t))return!1;return e.length>0}function Oee(e){if(UE(e))return!0;for(let t of e)if(!ou.has(t)&&!WE.has(t)&&!Nm.test(t))return!1;return e.length>0}function UE(e){let t=!1;for(let n of e)if(!(n==="\\\\"||Nm.test(n))){if(ou.has(n)||ho.has(n)||WE.has(n)){t=!0;continue}return!1}return t}function SO(e,t){let n=t-1;if(n<=0)return Math.max(n,0);let r=e.charCodeAt(n);if(r<56320||r>57343)return n;let o=n-1;if(o<0)return n;let i=e.charCodeAt(o);return i>=55296&&i<=56319?o:n}function Dm(e){if(e.length===0)return null;let t=SO(e,e.length);return e.slice(t)}function Hee(e){let t=Array.from(e),n=t.length;for(;n>0;){let r=t[n-1];if(Nm.test(r)){n--;continue}if(ou.has(r)||WE.has(r)){n--;continue}break}return n<=0||n===t.length?null:{head:t.slice(0,n).join(""),tail:t.slice(n).join("")}}function Gee(e,t,n){return n==="text"&&!t&&e.length===1&&e!=="-"&&e!=="\\u2014"?e:null}function pO(e,t,n,r){let o=t[r],i=e[r];if(o==null)return i;let s=n[r];if(i.length===s)return i;let a=o.repeat(s);return e[r]=a,a}function hO(e,t){return e&&t!==null&&Pee.has(t)}function Bee(e){let t=Dm(e);return t!==null&&Nee.has(t)}function Wee(e){if(e.length<2||e[0]!==" ")return null;let t=e.slice(1);return/^\\p{M}+$/u.test(t)?{space:" ",marks:t}:null}function Om(e){let t=e.length;for(;t>0;){let n=SO(e,t),r=e.slice(n,t);if(Fee.has(r))return!0;if(!ho.has(r))return!1;t=n}return!1}function Uee(e,t){if(t.preserveOrdinarySpaces||t.preserveHardBreaks){if(e===" ")return"preserved-space";if(e==="	")return"tab";if(t.preserveHardBreaks&&e===`\n`)return"hard-break"}return e===" "?"space":e==="\\xA0"||e==="\\u202F"||e==="\\u2060"||e==="\\uFEFF"?"glue":e==="\\u200B"?"zero-width-break":e==="\\xAD"?"soft-hyphen":"text"}var Vee=/[\\x20\\t\\n\\xA0\\xAD\\u200B\\u202F\\u2060\\uFEFF]/;function cn(e){return e.length===1?e[0]:e.join("")}function $ee(e,t){let n=[];for(let r=e.length-1;r>=0;r--)n.push(e[r]);return n.push(t),cn(n)}function jee(e,t,n,r){if(!Vee.test(e))return[{text:e,isWordLike:t,kind:"text",start:n}];let o=[],i=null,s=[],a=n,l=!1,c=0;for(let d of e){let f=Uee(d,r),m=f==="text"&&t;if(i!==null&&f===i&&m===l){s.push(d),c+=d.length;continue}i!==null&&o.push({text:cn(s),isWordLike:l,kind:i,start:a}),i=f,s=[d],a=n+c,l=m,c+=d.length}return i!==null&&o.push({text:cn(s),isWordLike:l,kind:i,start:a}),o}function BE(e){return e==="space"||e==="preserved-space"||e==="zero-width-break"||e==="hard-break"}var qee=/^[A-Za-z][A-Za-z0-9+.-]*:$/;function zee(e,t){let n=e.texts[t];return n.startsWith("www.")?!0:qee.test(n)&&t+1<e.len&&e.kinds[t+1]==="text"&&e.texts[t+1]==="//"}function Kee(e){return e.includes("?")&&(e.includes("://")||e.startsWith("www."))}function Xee(e){let t=e.texts.slice(),n=e.isWordLike.slice(),r=e.kinds.slice(),o=e.starts.slice();for(let s=0;s<e.len;s++){if(r[s]!=="text"||!zee(e,s))continue;let a=[t[s]],l=s+1;for(;l<e.len&&!BE(r[l]);){a.push(t[l]),n[s]=!0;let c=t[l].includes("?");if(r[l]="text",t[l]="",l++,c)break}t[s]=cn(a)}let i=0;for(let s=0;s<t.length;s++){let a=t[s];a.length!==0&&(i!==s&&(t[i]=a,n[i]=n[s],r[i]=r[s],o[i]=o[s]),i++)}return t.length=i,n.length=i,r.length=i,o.length=i,{len:i,texts:t,isWordLike:n,kinds:r,starts:o}}function Yee(e){let t=[],n=[],r=[],o=[];for(let i=0;i<e.len;i++){let s=e.texts[i];if(t.push(s),n.push(e.isWordLike[i]),r.push(e.kinds[i]),o.push(e.starts[i]),!Kee(s))continue;let a=i+1;if(a>=e.len||BE(e.kinds[a]))continue;let l=[],c=e.starts[a],d=a;for(;d<e.len&&!BE(e.kinds[d]);)l.push(e.texts[d]),d++;l.length>0&&(t.push(cn(l)),n.push(!0),r.push("text"),o.push(c),i=d-1)}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}var Jee=new Set([":","-","/","\\xD7",",",".","+","\\u2013","\\u2014"]),gO=/^[A-Za-z0-9_]+[,:;]*$/,bO=/[,:;]+$/;function xO(e){for(let t of e)if(EO.test(t))return!0;return!1}function ru(e){if(e.length===0)return!1;for(let t of e)if(!(EO.test(t)||Jee.has(t)))return!1;return!0}function Qee(e){let t=[],n=[],r=[],o=[];for(let i=0;i<e.len;i++){let s=e.texts[i],a=e.kinds[i];if(a==="text"&&ru(s)&&xO(s)){let l=[s],c=i+1;for(;c<e.len&&e.kinds[c]==="text"&&ru(e.texts[c]);)l.push(e.texts[c]),c++;t.push(cn(l)),n.push(!0),r.push("text"),o.push(e.starts[i]),i=c-1;continue}t.push(s),n.push(e.isWordLike[i]),r.push(a),o.push(e.starts[i])}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function Zee(e){let t=[],n=[],r=[],o=[];for(let i=0;i<e.len;i++){let s=e.texts[i],a=e.kinds[i],l=e.isWordLike[i];if(a==="text"&&l&&gO.test(s)){let c=[s],d=bO.test(s),f=i+1;for(;d&&f<e.len&&e.kinds[f]==="text"&&e.isWordLike[f]&&gO.test(e.texts[f]);){let m=e.texts[f];c.push(m),d=bO.test(m),f++}t.push(cn(c)),n.push(!0),r.push("text"),o.push(e.starts[i]),i=f-1;continue}t.push(s),n.push(l),r.push(a),o.push(e.starts[i])}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function ete(e){let t=[],n=[],r=[],o=[];for(let i=0;i<e.len;i++){let s=e.texts[i];if(e.kinds[i]==="text"&&s.includes("-")){let a=s.split("-"),l=a.length>1;for(let c=0;c<a.length;c++){let d=a[c];if(!l)break;(d.length===0||!xO(d)||!ru(d))&&(l=!1)}if(l){let c=0;for(let d=0;d<a.length;d++){let f=a[d],m=d<a.length-1?`${f}-`:f;t.push(m),n.push(!0),r.push("text"),o.push(e.starts[i]+c),c+=m.length}continue}}t.push(s),n.push(e.isWordLike[i]),r.push(e.kinds[i]),o.push(e.starts[i])}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function tte(e){let t=[],n=[],r=[],o=[],i=0;for(;i<e.len;){let s=[e.texts[i]],a=e.isWordLike[i],l=e.kinds[i],c=e.starts[i];if(l==="glue"){let d=[s[0]],f=c;for(i++;i<e.len&&e.kinds[i]==="glue";)d.push(e.texts[i]),i++;let m=cn(d);if(i<e.len&&e.kinds[i]==="text")s[0]=m,s.push(e.texts[i]),a=e.isWordLike[i],l="text",c=f,i++;else{t.push(m),n.push(!1),r.push("glue"),o.push(f);continue}}else i++;if(l==="text")for(;i<e.len&&e.kinds[i]==="glue";){let d=[];for(;i<e.len&&e.kinds[i]==="glue";)d.push(e.texts[i]),i++;let f=cn(d);if(i<e.len&&e.kinds[i]==="text"){s.push(f,e.texts[i]),a=a||e.isWordLike[i],i++;continue}s.push(f)}t.push(cn(s)),n.push(a),r.push(l),o.push(c)}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function nte(e){let t=e.texts.slice(),n=e.isWordLike.slice(),r=e.kinds.slice(),o=e.starts.slice();for(let i=0;i<t.length-1;i++){if(r[i]!=="text"||r[i+1]!=="text"||!Pn(t[i])||!Pn(t[i+1]))continue;let s=Hee(t[i]);s!==null&&(t[i]=s.head,t[i+1]=s.tail+t[i+1],o[i+1]=o[i]+s.head.length)}return{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function yO(e,t,n){let r=_ee(),o=0,i=[],s=[],a=[],l=[],c=[],d=[],f=[],m=[],g=[],E=[],b=[],S=[];for(let P of r.segment(e))for(let M of jee(P.segment,P.isWordLike??!1,P.index,n)){let $=function(){d[B]!==null&&(s[B]=[pO(i,d,f,B)],d[B]=null),s[B].push(M.text),a[B]=a[B]||M.isWordLike,m[B]=m[B]||H,g[B]=g[B]||W,E[B]=te,b[B]=X,S[B]=hO(g[B],Z)},N=M.kind==="text",R=Gee(M.text,M.isWordLike,M.kind),H=Pn(M.text),W=fO(M.text),Z=Dm(M.text),te=Om(M.text),X=Bee(M.text),B=o-1;t.carryCJKAfterClosingQuote&&N&&o>0&&l[B]==="text"&&H&&m[B]&&E[B]||N&&o>0&&l[B]==="text"&&Dee(M.text)&&m[B]||N&&o>0&&l[B]==="text"&&b[B]?$():N&&o>0&&l[B]==="text"&&M.isWordLike&&W&&S[B]?($(),a[B]=!0):R!==null&&o>0&&l[B]==="text"&&d[B]===R?f[B]=(f[B]??1)+1:N&&!M.isWordLike&&o>0&&l[B]==="text"&&(Iee(M.text)||M.text==="-"&&a[B])?$():(i[o]=M.text,s[o]=[M.text],a[o]=M.isWordLike,l[o]=M.kind,c[o]=M.start,d[o]=R,f[o]=R===null?0:1,m[o]=H,g[o]=W,E[o]=te,b[o]=X,S[o]=hO(W,Z),o++)}for(let P=0;P<o;P++){if(d[P]!==null){i[P]=pO(i,d,f,P);continue}i[P]=cn(s[P])}for(let P=1;P<o;P++)l[P]==="text"&&!a[P]&&UE(i[P])&&l[P-1]==="text"&&(i[P-1]+=i[P],a[P-1]=a[P-1]||a[P],i[P]="");let v=Array.from({length:o},()=>null),A=-1;for(let P=o-1;P>=0;P--){let M=i[P];if(M.length!==0){if(l[P]==="text"&&!a[P]&&Oee(M)&&A>=0&&l[A]==="text"){let N=v[A]??[];N.push(M),v[A]=N,c[A]=c[P],i[P]="";continue}A=P}}for(let P=0;P<o;P++){let M=v[P];M!=null&&(i[P]=$ee(M,i[P]))}let x=0;for(let P=0;P<o;P++){let M=i[P];M.length!==0&&(x!==P&&(i[x]=M,a[x]=a[P],l[x]=l[P],c[x]=c[P]),x++)}i.length=x,a.length=x,l.length=x,c.length=x;let C=tte({len:x,texts:i,isWordLike:a,kinds:l,starts:c}),O=nte(Zee(ete(Qee(Yee(Xee(C))))));for(let P=0;P<O.len-1;P++){let M=Wee(O.texts[P]);M!==null&&(O.kinds[P]!=="space"&&O.kinds[P]!=="preserved-space"||O.kinds[P+1]!=="text"||!fO(O.texts[P+1])||(O.texts[P]=M.space,O.isWordLike[P]=!1,O.kinds[P]=O.kinds[P]==="preserved-space"?"preserved-space":"space",O.texts[P+1]=M.marks+O.texts[P+1],O.starts[P+1]=O.starts[P]+M.space.length))}return O}function rte(e,t){if(e.len===0)return[];if(!t.preserveHardBreaks)return[{startSegmentIndex:0,endSegmentIndex:e.len,consumedEndSegmentIndex:e.len}];let n=[],r=0;for(let o=0;o<e.len;o++)e.kinds[o]==="hard-break"&&(n.push({startSegmentIndex:r,endSegmentIndex:o,consumedEndSegmentIndex:o+1}),r=o+1);return r<e.len&&n.push({startSegmentIndex:r,endSegmentIndex:e.len,consumedEndSegmentIndex:e.len}),n}function ote(e){if(e.len<=1)return e;let t=[],n=[],r=[],o=[],i=null,s=!1,a=0,l=!1,c=!1;function d(){i!==null&&(t.push(cn(i)),n.push(s),r.push("text"),o.push(a),i=null)}for(let f=0;f<e.len;f++){let m=e.texts[f],g=e.kinds[f],E=e.isWordLike[f],b=e.starts[f];if(g==="text"){let S=kee(m),v=Fm(m);if(i!==null&&l&&c){i.push(m),s=s||E,l=l||S,c=v;continue}d(),i=[m],s=E,a=b,l=S,c=v;continue}d(),t.push(m),n.push(E),r.push(g),o.push(b)}return d(),{len:t.length,texts:t,isWordLike:n,kinds:r,starts:o}}function vO(e,t,n="normal",r="normal"){let o=vee(n),i=o.mode==="pre-wrap"?Aee(e):wee(e);if(i.length===0)return{normalized:i,chunks:[],len:0,texts:[],isWordLike:[],kinds:[],starts:[]};let s=r==="keep-all"?ote(yO(i,t,o)):yO(i,t,o);return{normalized:i,chunks:rte(s,o),...s}}var Ps=null,wO=new Map,Ns=null,ite=96,ste=/\\p{Emoji_Presentation}/u,ate=/[\\p{Emoji_Presentation}\\p{Extended_Pictographic}\\p{Regional_Indicator}\\uFE0F\\u20E3]/u,VE=null,AO=new Map;function $E(){if(Ps!==null)return Ps;if(typeof OffscreenCanvas<"u")return Ps=new OffscreenCanvas(1,1).getContext("2d"),Ps;if(typeof document<"u")return Ps=document.createElement("canvas").getContext("2d"),Ps;throw new Error("Text measurement requires OffscreenCanvas or a DOM canvas context.")}function lte(e){let t=wO.get(e);return t||(t=new Map,wO.set(e,t)),t}function wr(e,t){let n=t.get(e);return n===void 0&&(n={width:$E().measureText(e).width,containsCJK:Pn(e)},t.set(e,n)),n}function bo(){if(Ns!==null)return Ns;if(typeof navigator>"u")return Ns={lineFitEpsilon:.005,carryCJKAfterClosingQuote:!1,preferPrefixWidthsForBreakableRuns:!1,preferEarlySoftHyphenBreak:!1},Ns;let e=navigator.userAgent,n=navigator.vendor==="Apple Computer, Inc."&&e.includes("Safari/")&&!e.includes("Chrome/")&&!e.includes("Chromium/")&&!e.includes("CriOS/")&&!e.includes("FxiOS/")&&!e.includes("EdgiOS/"),r=e.includes("Chrome/")||e.includes("Chromium/")||e.includes("CriOS/")||e.includes("Edg/");return Ns={lineFitEpsilon:n?1/64:.005,carryCJKAfterClosingQuote:r,preferPrefixWidthsForBreakableRuns:n,preferEarlySoftHyphenBreak:n},Ns}function ute(e){let t=e.match(/(\\d+(?:\\.\\d+)?)\\s*px/);return t?parseFloat(t[1]):16}function TO(){return VE===null&&(VE=new Intl.Segmenter(void 0,{granularity:"grapheme"})),VE}function cte(e){return ste.test(e)||e.includes("\\uFE0F")}function _O(e){return ate.test(e)}function dte(e,t){let n=AO.get(e);if(n!==void 0)return n;let r=$E();r.font=e;let o=r.measureText("\\u{1F600}").width;if(n=0,o>t+.5&&typeof document<"u"&&document.body!==null){let i=document.createElement("span");i.style.font=e,i.style.display="inline-block",i.style.visibility="hidden",i.style.position="absolute",i.textContent="\\u{1F600}",document.body.appendChild(i);let s=i.getBoundingClientRect().width;document.body.removeChild(i),o-s>.5&&(n=o-s)}return AO.set(e,n),n}function fte(e){let t=0,n=TO();for(let r of n.segment(e))cte(r.segment)&&t++;return t}function mte(e,t){return t.emojiCount===void 0&&(t.emojiCount=fte(e)),t.emojiCount}function go(e,t,n){return n===0?t.width:t.width-mte(e,t)*n}function RO(e,t,n,r,o){if(t.breakableFitAdvances!==void 0)return t.breakableFitAdvances;let i=TO(),s=[];for(let d of i.segment(e))s.push(d.segment);if(s.length<=1)return t.breakableFitAdvances=null,t.breakableFitAdvances;if(o==="sum-graphemes"){let d=[];for(let f of s){let m=wr(f,n);d.push(go(f,m,r))}return t.breakableFitAdvances=d,t.breakableFitAdvances}if(o==="pair-context"||s.length>ite){let d=[],f=null,m=0;for(let g of s){let E=wr(g,n),b=go(g,E,r);if(f===null)d.push(b);else{let S=f+g,v=wr(S,n);d.push(go(S,v,r)-m)}f=g,m=b}return t.breakableFitAdvances=d,t.breakableFitAdvances}let a=[],l="",c=0;for(let d of s){l+=d;let f=wr(l,n),m=go(l,f,r);a.push(m-c),c=m}return t.breakableFitAdvances=a,t.breakableFitAdvances}function MO(e,t){let n=$E();n.font=e;let r=lte(e),o=ute(e),i=t?dte(e,o):0;return{cache:r,fontSize:o,emojiCorrection:i}}function pte(e,t){for(;t<e.widths.length;){let n=e.kinds[t];if(n!=="space"&&n!=="zero-width-break"&&n!=="soft-hyphen")break;t++}return t}function CO(e,t){if(t<=0)return 0;let n=e%t;return Math.abs(n)<=1e-6?t:t-n}function kO(e,t,n,r,o){let i=0,s=t;for(;i<e.length;){let a=s+e[i];if((i+1<e.length?a+o:a)>n+r)break;s=a,i++}return{fitCount:i,fittedWidth:s}}function hte(e,t){let n=0,r=e.chunks.length;for(;n<r;){let o=Math.floor((n+r)/2);t<e.chunks[o].consumedEndSegmentIndex?r=o:n=o+1}return n<e.chunks.length?n:-1}function LO(e,t,n){let r=n.segmentIndex;if(n.graphemeIndex>0)return t;let o=e.chunks[t];if(o.startSegmentIndex===o.endSegmentIndex&&r===o.startSegmentIndex)return n.segmentIndex=r,n.graphemeIndex=0,t;for(r<o.startSegmentIndex&&(r=o.startSegmentIndex);r<o.endSegmentIndex;){let i=e.kinds[r];if(i!=="space"&&i!=="zero-width-break"&&i!=="soft-hyphen")return n.segmentIndex=r,n.graphemeIndex=0,t;r++}return o.consumedEndSegmentIndex>=e.widths.length?-1:(n.segmentIndex=o.consumedEndSegmentIndex,n.graphemeIndex=0,t+1)}function PO(e,t){if(t.segmentIndex>=e.widths.length)return-1;let n=hte(e,t.segmentIndex);return n<0?-1:LO(e,n,t)}function gte(e,t,n){if(n.segmentIndex>=e.widths.length)return-1;let r=t;for(;r<e.chunks.length&&n.segmentIndex>=e.chunks[r].consumedEndSegmentIndex;)r++;return r>=e.chunks.length?-1:LO(e,r,n)}function NO(e,t){return e.simpleLineWalkFastPath?FO(e,t):jE(e,t)}function FO(e,t,n){let{widths:r,kinds:o,breakableFitAdvances:i}=e;if(r.length===0)return 0;let a=bo().lineFitEpsilon,l=t+a,c=0,d=0,f=!1,m=0,g=0,E=0,b=0,S=-1,v=0;function A(){S=-1,v=0}function x(R=E,H=b,W=d){c++,n?.({startSegmentIndex:m,startGraphemeIndex:g,endSegmentIndex:R,endGraphemeIndex:H,width:W}),d=0,f=!1,A()}function C(R,H){f=!0,m=R,g=0,E=R+1,b=0,d=H}function O(R,H,W){f=!0,m=R,g=H,E=R,b=H+1,d=W}function P(R,H){if(!f){C(R,H);return}d+=H,E=R+1,b=0}function M(R,H){let W=i[R];for(let Z=H;Z<W.length;Z++){let te=W[Z];f?d+te>l?(x(),O(R,Z,te)):(d+=te,E=R,b=Z+1):O(R,Z,te)}f&&E===R&&b===W.length&&(E=R+1,b=0)}let N=0;for(;N<r.length&&!(!f&&(N=pte(e,N),N>=r.length));){let R=r[N],H=o[N],W=H==="space"||H==="preserved-space"||H==="tab"||H==="zero-width-break"||H==="soft-hyphen";if(!f){R>t&&i[N]!==null?M(N,0):C(N,R),W&&(S=N+1,v=d-R),N++;continue}if(d+R>l){if(W){P(N,R),x(N+1,0,d-R),N++;continue}if(S>=0){if(E>S||E===S&&b>0){x();continue}x(S,0,v);continue}if(R>t&&i[N]!==null){x(),M(N,0),N++;continue}x();continue}P(N,R),W&&(S=N+1,v=d-R),N++}return f&&x(),c}function jE(e,t,n){if(e.simpleLineWalkFastPath)return FO(e,t,n);let{widths:r,lineEndFitAdvances:o,lineEndPaintAdvances:i,kinds:s,breakableFitAdvances:a,discretionaryHyphenWidth:l,tabStopAdvance:c,chunks:d}=e;if(r.length===0||d.length===0)return 0;let f=bo(),m=f.lineFitEpsilon,g=t+m,E=0,b=0,S=!1,v=0,A=0,x=0,C=0,O=-1,P=0,M=0,N=null;function R(){O=-1,P=0,M=0,N=null}function H(k=x,D=C,T=b){E++,n?.({startSegmentIndex:v,startGraphemeIndex:A,endSegmentIndex:k,endGraphemeIndex:D,width:T}),b=0,S=!1,R()}function W(k,D){S=!0,v=k,A=0,x=k+1,C=0,b=D}function Z(k,D,T){S=!0,v=k,A=D,x=k,C=D+1,b=T}function te(k,D){if(!S){W(k,D);return}b+=D,x=k+1,C=0}function X(k,D,T,L){if(!D)return;let V=k==="tab"?0:o[T],K=k==="tab"?L:i[T];O=T+1,P=b-L+V,M=b-L+K,N=k}function B(k,D){let T=a[k];for(let L=D;L<T.length;L++){let V=T[L];S?b+V>g?(H(),Z(k,L,V)):(b+=V,x=k,C=L+1):Z(k,L,V)}S&&x===k&&C===T.length&&(x=k+1,C=0)}function $(k){if(N!=="soft-hyphen")return!1;let D=a[k];if(D==null)return!1;let{fitCount:T,fittedWidth:L}=kO(D,b,t,m,l);return T===0?!1:(b=L,x=k,C=T,R(),T===D.length?(x=k+1,C=0,!0):(H(k,T,L+l),B(k,T),!0))}function ee(k){E++,n?.({startSegmentIndex:k.startSegmentIndex,startGraphemeIndex:0,endSegmentIndex:k.consumedEndSegmentIndex,endGraphemeIndex:0,width:0}),R()}for(let k=0;k<d.length;k++){let D=d[k];if(D.startSegmentIndex===D.endSegmentIndex){ee(D);continue}S=!1,b=0,v=D.startSegmentIndex,A=0,x=D.startSegmentIndex,C=0,R();let T=D.startSegmentIndex;for(;T<D.endSegmentIndex;){let L=s[T],V=L==="space"||L==="preserved-space"||L==="tab"||L==="zero-width-break"||L==="soft-hyphen",K=L==="tab"?CO(b,c):r[T];if(L==="soft-hyphen"){S&&(x=T+1,C=0,O=T+1,P=b+l,M=b+l,N=L),T++;continue}if(!S){K>t&&a[T]!==null?B(T,0):W(T,K),X(L,V,T,K),T++;continue}if(b+K>g){let Le=b+(L==="tab"?0:o[T]),Ge=b+(L==="tab"?K:i[T]);if(N==="soft-hyphen"&&f.preferEarlySoftHyphenBreak&&P<=g){H(O,0,M);continue}if(N==="soft-hyphen"&&$(T)){T++;continue}if(V&&Le<=g){te(T,K),H(T+1,0,Ge),T++;continue}if(O>=0&&P<=g){if(x>O||x===O&&C>0){H();continue}let q=O;H(q,0,M),T=q;continue}if(K>t&&a[T]!==null){H(),B(T,0),T++;continue}H();continue}te(T,K),X(L,V,T,K),T++}if(S){let L=O===D.consumedEndSegmentIndex?M:b;H(D.consumedEndSegmentIndex,0,L)}}return E}function IO(e,t,n,r){let o=e.chunks[n];if(o.startSegmentIndex===o.endSegmentIndex)return t.segmentIndex=o.consumedEndSegmentIndex,t.graphemeIndex=0,0;let{widths:i,lineEndFitAdvances:s,lineEndPaintAdvances:a,kinds:l,breakableFitAdvances:c,discretionaryHyphenWidth:d,tabStopAdvance:f}=e,m=bo(),g=m.lineFitEpsilon,E=r+g,b=0,S=!1,v=t.segmentIndex,A=t.graphemeIndex,x=-1,C=0,O=0,P=null;function M(){x=-1,C=0,O=0,P=null}function N(B=v,$=A,ee=b){return S?(t.segmentIndex=B,t.graphemeIndex=$,ee):null}function R(B,$){S=!0,v=B+1,A=0,b=$}function H(B,$,ee){S=!0,v=B,A=$+1,b=ee}function W(B,$){if(!S){R(B,$);return}b+=$,v=B+1,A=0}function Z(B,$,ee,k){if(!$)return;let D=B==="tab"?0:s[ee],T=B==="tab"?k:a[ee];x=ee+1,C=b-k+D,O=b-k+T,P=B}function te(B,$){let ee=c[B];for(let k=$;k<ee.length;k++){let D=ee[k];if(!S)H(B,k,D);else{if(b+D>E)return N();b+=D,v=B,A=k+1}}return S&&v===B&&A===ee.length&&(v=B+1,A=0),null}function X(B){if(P!=="soft-hyphen"||x<0)return null;let $=c[B]??null;if($!==null){let{fitCount:ee,fittedWidth:k}=kO($,b,r,g,d);if(ee===$.length)return b=k,v=B+1,A=0,M(),null;if(ee>0)return N(B,ee,k+d)}return C<=E?N(x,0,O):null}for(let B=t.segmentIndex;B<o.endSegmentIndex;B++){let $=l[B],ee=$==="space"||$==="preserved-space"||$==="tab"||$==="zero-width-break"||$==="soft-hyphen",k=B===t.segmentIndex?t.graphemeIndex:0,D=$==="tab"?CO(b,f):i[B];if($==="soft-hyphen"&&k===0){S&&(v=B+1,A=0,x=B+1,C=b+d,O=b+d,P=$);continue}if(!S){if(k>0){let L=te(B,k);if(L!==null)return L}else if(D>r&&c[B]!==null){let L=te(B,0);if(L!==null)return L}else R(B,D);Z($,ee,B,D);continue}if(b+D>E){let L=b+($==="tab"?0:s[B]),V=b+($==="tab"?D:a[B]);if(P==="soft-hyphen"&&m.preferEarlySoftHyphenBreak&&C<=E)return N(x,0,O);let K=X(B);if(K!==null)return K;if(ee&&L<=E)return W(B,D),N(B+1,0,V);if(x>=0&&C<=E)return v>x||v===x&&A>0?N():N(x,0,O);if(D>r&&c[B]!==null){let ce=N();if(ce!==null)return ce;let Le=te(B,0);if(Le!==null)return Le}return N()}W(B,D),Z($,ee,B,D)}return x===o.consumedEndSegmentIndex&&A===0?N(o.consumedEndSegmentIndex,0,O):N(o.consumedEndSegmentIndex,0,b)}function bte(e,t,n){let{widths:r,kinds:o,breakableFitAdvances:i}=e,a=bo().lineFitEpsilon,l=n+a,c=0,d=!1,f=t.segmentIndex,m=t.graphemeIndex,g=-1,E=0;for(let b=t.segmentIndex;b<r.length;b++){let S=r[b],v=o[b],A=v==="space"||v==="preserved-space"||v==="tab"||v==="zero-width-break"||v==="soft-hyphen",x=b===t.segmentIndex?t.graphemeIndex:0,C=i[b];if(!d){if(x>0||S>n&&C!==null){let O=C,P=O[x];d=!0,c=P,f=b,m=x+1;for(let M=x+1;M<O.length;M++){let N=O[M];if(c+N>l)return t.segmentIndex=f,t.graphemeIndex=m,c;c+=N,f=b,m=M+1}f===b&&m===O.length&&(f=b+1,m=0)}else d=!0,c=S,f=b+1,m=0;A&&(g=b+1,E=c-S);continue}if(c+S>l)return A?(t.segmentIndex=b+1,t.graphemeIndex=0,c):g>=0?f>g||f===g&&m>0?(t.segmentIndex=f,t.graphemeIndex=m,c):(t.segmentIndex=g,t.graphemeIndex=0,E):(t.segmentIndex=f,t.graphemeIndex=m,c);c+=S,f=b+1,m=0,A&&(g=b+1,E=c-S)}return d?(t.segmentIndex=f,t.graphemeIndex=m,c):null}function yte(e,t,n){let r=PO(e,t);return r<0?null:e.simpleLineWalkFastPath?bte(e,t,n):IO(e,t,r,n)}function DO(e,t){if(e.widths.length===0)return{lineCount:0,maxLineWidth:0};let n={segmentIndex:0,graphemeIndex:0},r=0,o=0;if(!e.simpleLineWalkFastPath){let i=PO(e,n);for(;i>=0;){let s=IO(e,n,i,t);if(s===null)return{lineCount:r,maxLineWidth:o};r++,s>o&&(o=s),i=gte(e,i,n)}return{lineCount:r,maxLineWidth:o}}for(;;){let i=yte(e,n,t);if(i===null)return{lineCount:r,maxLineWidth:o};r++,i>o&&(o=i)}}var qE=null;function Ete(){return qE===null&&(qE=new Intl.Segmenter(void 0,{granularity:"grapheme"})),qE}function Ste(e){return e?{widths:[],lineEndFitAdvances:[],lineEndPaintAdvances:[],kinds:[],simpleLineWalkFastPath:!0,segLevels:null,breakableFitAdvances:[],discretionaryHyphenWidth:0,tabStopAdvance:0,chunks:[],segments:[]}:{widths:[],lineEndFitAdvances:[],lineEndPaintAdvances:[],kinds:[],simpleLineWalkFastPath:!0,segLevels:null,breakableFitAdvances:[],discretionaryHyphenWidth:0,tabStopAdvance:0,chunks:[]}}function xte(e,t){let n=[],r=[],o=0,i=!1,s=!1,a=!1;function l(){r.length!==0&&(n.push({text:r.length===1?r[0]:r.join(""),start:o}),r=[],i=!1,s=!1,a=!1)}function c(f,m,g){r=[f],o=m,i=g,s=Om(f),a=ou.has(f)}function d(f,m){r.push(f),i=i||m;let g=Om(f);f.length===1&&ho.has(f)?s=s||g:s=g,a=!1}for(let f of Ete().segment(e)){let m=f.segment,g=Pn(m);if(r.length===0){c(m,f.index,g);continue}if(a||Im.has(m)||ho.has(m)||t.carryCJKAfterClosingQuote&&g&&s){d(m,g);continue}if(!i&&!g){d(m,g);continue}l(),c(m,f.index,g)}return l(),n}function vte(e){if(e.length<=1)return e;let t=[],n=[e[0].text],r=e[0].start,o=Pn(e[0].text),i=Fm(e[0].text);function s(){t.push({text:n.length===1?n[0]:n.join(""),start:r})}for(let a=1;a<e.length;a++){let l=e[a],c=Pn(l.text),d=Fm(l.text);if(o&&i){n.push(l.text),o=o||c,i=d;continue}s(),n=[l.text],r=l.start,o=c,i=d}return s(),t}function wte(e,t,n,r){let o=bo(),{cache:i,emojiCorrection:s}=MO(t,_O(e.normalized)),a=go("-",wr("-",i),s),c=go(" ",wr(" ",i),s)*8;if(e.len===0)return Ste(n);let d=[],f=[],m=[],g=[],E=e.chunks.length<=1,b=n?[]:null,S=[],v=n?[]:null,A=Array.from({length:e.len});function x(M,N,R,H,W,Z,te){W!=="text"&&W!=="space"&&W!=="zero-width-break"&&(E=!1),d.push(N),f.push(R),m.push(H),g.push(W),b?.push(Z),S.push(te),v!==null&&v.push(M)}function C(M,N,R,H,W){let Z=wr(M,i),te=go(M,Z,s),X=N==="space"||N==="preserved-space"||N==="zero-width-break"?0:te,B=N==="space"||N==="zero-width-break"?0:te;if(W&&H&&M.length>1){let $="sum-graphemes";ru(M)?$="pair-context":o.preferPrefixWidthsForBreakableRuns&&($="segment-prefixes");let ee=RO(M,Z,i,s,$);x(M,te,X,B,N,R,ee);return}x(M,te,X,B,N,R,null)}for(let M=0;M<e.len;M++){A[M]=d.length;let N=e.texts[M],R=e.isWordLike[M],H=e.kinds[M],W=e.starts[M];if(H==="soft-hyphen"){x(N,0,a,a,H,W,null);continue}if(H==="hard-break"){x(N,0,0,0,H,W,null);continue}if(H==="tab"){x(N,0,0,0,H,W,null);continue}let Z=wr(N,i);if(H==="text"&&Z.containsCJK){let te=xte(N,o),X=r==="keep-all"?vte(te):te;for(let B=0;B<X.length;B++){let $=X[B];C($.text,"text",W+$.start,R,r==="keep-all"||!Pn($.text))}continue}C(N,H,W,R,!0)}let O=Ate(e.chunks,A,d.length),P=b===null?null:dO(e.normalized,b);return v!==null?{widths:d,lineEndFitAdvances:f,lineEndPaintAdvances:m,kinds:g,simpleLineWalkFastPath:E,segLevels:P,breakableFitAdvances:S,discretionaryHyphenWidth:a,tabStopAdvance:c,chunks:O,segments:v}:{widths:d,lineEndFitAdvances:f,lineEndPaintAdvances:m,kinds:g,simpleLineWalkFastPath:E,segLevels:P,breakableFitAdvances:S,discretionaryHyphenWidth:a,tabStopAdvance:c,chunks:O}}function Ate(e,t,n){let r=[];for(let o=0;o<e.length;o++){let i=e[o],s=i.startSegmentIndex<t.length?t[i.startSegmentIndex]:n,a=i.endSegmentIndex<t.length?t[i.endSegmentIndex]:n,l=i.consumedEndSegmentIndex<t.length?t[i.consumedEndSegmentIndex]:n;r.push({startSegmentIndex:s,endSegmentIndex:a,consumedEndSegmentIndex:l})}return r}function OO(e,t,n,r){let o=r?.wordBreak??"normal",i=vO(e,bo(),r?.whiteSpace,o);return wte(i,t,n,o)}function Hm(e,t,n){return OO(e,t,!1,n)}function HO(e,t,n){return OO(e,t,!0,n)}function Gm(e,t,n){let r=NO(e,t);return{lineCount:r,height:r*n}}function Tte(e){return{width:e.width,start:{segmentIndex:e.startSegmentIndex,graphemeIndex:e.startGraphemeIndex},end:{segmentIndex:e.endSegmentIndex,graphemeIndex:e.endGraphemeIndex}}}function _te(e,t,n){return e.widths.length===0?0:jE(e,t,r=>{n(Tte(r))})}function GO(e,t){return DO(e,t)}function BO(e){let t=0;return _te(e,Number.POSITIVE_INFINITY,n=>{n.width>t&&(t=n.width)}),t}var Rte={maxWidth:1600,baseFontSize:78,minFontSize:42,fontWeight:900,fontFamily:"Outfit",step:2};function WO(e,t){let n={...Rte,...t},r=1.2;for(let o=n.baseFontSize;o>=n.minFontSize;o=Math.max(n.minFontSize,o-n.step)){let i=`${n.fontWeight} ${o}px ${n.fontFamily}`,s=Hm(e,i),{lineCount:a}=Gm(s,n.maxWidth,o*r);if(a<=1)return{fontSize:o,fits:!0};if(o===n.minFontSize)break}return{fontSize:n.minFontSize,fits:!1}}var UO={prepare:Hm,layout:Gm,prepareWithSegments:HO,measureLineStats:GO,measureNaturalWidth:BO};var yo="appifact-film:";function VO(e){let{iframe:t,runnerHtml:n,load:r}=e,o=(t.getAttribute("sandbox")??"").split(/\\s+/);if(!o.includes("allow-scripts")||o.includes("allow-same-origin"))throw new Error(\'Film runners require sandbox="allow-scripts" without allow-same-origin\');let i=0,s=!1,a=!1,l=null,c,d,f=new Promise((x,C)=>{c=x,d=C});f.catch(()=>{});let m=null,g=x=>{l=x,fe(E),d(x),m&&(fe(m.timer),m.reject(x),m=null)},E=he(()=>g(new Error("Film runner did not become ready within 20 s")),2e4),b=x=>{if(x.type!==yo+"frame"&&x.type!==yo+"frame-error"||!("seq"in x)||m===null||m.sequence!==x.seq)return;let C=m;m=null,fe(C.timer),x.type===yo+"frame-error"?C.reject(new Error("message"in x?String(x.message):"Film frame failed")):C.resolve()},S=x=>{try{let C=t.contentWindow;if(!C)throw new Error("Film runner window is unavailable");C.postMessage(x,"*")}catch(C){g(C instanceof Error?C:new Error(String(C)))}},v=x=>{if(x.type===yo+"hello"){if(s){g(new Error("Film runner reloaded; recreate the bridge before seeking"));return}s=!0,S({...r,type:yo+"load"})}else x.type===yo+"ready"&&s?(fe(E),c()):x.type===yo+"error"&&g(new Error("message"in x?String(x.message):"Film runner failed"))},A=x=>{if(a||l||x.source!==t.contentWindow||x.origin!=="null")return;let C=x.data;!C||typeof C!="object"||!("type"in C)||(v(C),b(C))};return window.addEventListener("message",A),t.srcdoc=n,{ready:f,async render(x){if(await f,l)throw l;if(m)throw new Error("Film seeks must be serialized; use registerFrameSource");let C=++i;return new Promise((O,P)=>{let M=he(()=>{g(new Error("Film frame did not arrive within 15 s"))},15e3);m={sequence:C,resolve:O,reject:P,timer:M},S({type:yo+"frame",t:x,seq:C})})},dispose(){a||(a=!0,window.removeEventListener("message",A),g(new Error("Film bridge was disposed")),t.srcdoc="")}}}var su=e=>e.localName==="video"||e.localName==="audio";function $O(e,t){try{return new URL(e,t).origin}catch{return null}}var JE=(e,t)=>{try{return new URL(e,t).href}catch{return e}},au=new WeakMap,Vm=new WeakMap,Mte=new WeakMap,jO=new WeakSet,Fs=new WeakSet,Wm=new WeakMap,KO=new WeakMap,KE=new WeakMap,QE,XO;function Ar(e,t){let n=e.get(t);return n||e.set(t,n=new Set),n}var $m=(e,t,n)=>e.get(t)?.has(n)??!1;function YO(e,t,n){let r=t.getAttribute("src"),o=t.getAttribute("type"),i=t.getAttribute("media"),s=!o||o!==nS&&e.canPlayType(o);return!r||!s||i&&!matchMedia(i).matches?null:JE(r,n)}function jm(e,t){let n=e.getAttribute("src");return e.hasAttribute("src")?n?[JE(n,t)]:[]:[...e.querySelectorAll("source")].flatMap(r=>YO(e,r,t)??[])}var ZE=(e,t)=>$O(e,t)===$O(t,t),Cte=(e,t)=>e.length>0&&e.every(n=>ZE(n,t));function eS(e,t){Wm.set(e,(Wm.get(e)??0)+1),t===null?(e.removeAttribute("crossorigin"),Yh(e,"crossorigin")):(e.setAttribute("crossorigin",t),Xh(e,"crossorigin"))}function kte(e){let t=Wm.get(e)??0;t>0?Wm.set(e,t-1):(Fs.add(e),Yh(e,"crossorigin"))}function Lte(e,t){t!==e.hasAttribute("crossorigin")&&eS(e,t?"anonymous":null)}function XE(e,t){if(jO.has(e)||(jO.add(e),e.hasAttribute("crossorigin")&&Fs.add(e)),Fs.has(e))return;let n=jm(e,t);Lte(e,Cte(n,t)&&!$m(au,e,n[0]))}function JO(e){let{currentTime:t,playbackRate:n,paused:r}=e;if(on(e),t&&(e.currentTime=ut(t)),e.playbackRate=n,r)return;let o=QE.call(e);o.catch(()=>{});for(let i of KO.get(e)??[])KE.set(i,o)}function qO(){let e={},t=Ar(KO,this);t.add(e);let n=r=>r.catch(o=>{let i=KE.get(e);if(KE.delete(e),i)return n(i);throw o});return n(QE.call(this)).finally(()=>t.delete(e))}function zO(){wv(this)||(Vm.delete(this),oS(this)),XO.call(this)}function tS(e){if(su(e))return e;let t=e.localName==="source"?e.parentElement:null;return t&&su(t)?t:null}function Bm(e,t){let n=Ar(Mte,e);n.has(t)||(n.add(t),globalThis.console.warn(`[hyperframes] ${t} did not load with CORS, so it plays without: colour grading, canvas reads and audio effects are off for it. Serve it with Access-Control-Allow-Origin to keep them.`))}function Pte(e,t,n){let r=e.getAttribute("src");return t!==e?t.src:r?JE(r,n):e.currentSrc}function Nte(e,t){let n=e.target,r=n?.nodeType===1?tS(n):null;if(!n||!r||Fs.has(r))return null;let o=Pte(r,n,t);return o&&jm(r,t).includes(o)?{media:r,url:o}:null}function Fte(e,t){Ar(au,e).delete(t)&&Ar(Vm,e).add(t)}var nS="video/x-hyperframes-pinned-out",Um=new WeakMap,rS=new WeakMap;function QO(e,t){if(!t||t===e)return;let n=[];for(let r of e.querySelectorAll("source")){if(r===t)break;n.push([r,r.getAttribute("type")]),r.setAttribute("type",nS)}n.length&&Um.set(e,n)}function Ite(e,t,n){let r=rS.get(e);return[...e.querySelectorAll("source")].find(o=>YO(e,o,n)===t&&!r?.has(o))??null}function oS(e){for(let[t,n]of Um.get(e)??[])t.getAttribute("type")===nS&&(n===null?t.removeAttribute("type"):t.setAttribute("type",n));Um.delete(e)}function Dte(e){let t=e?.nodeType===1?tS(e):null;return t?(e!==t&&Ar(rS,t).add(e),Um.get(t)?.some(([n])=>n===e)?!0:(oS(t),!1)):!1}function Ote(e,t){if(Dte(e.target))return;let n=Nte(e,t);if(!n)return;let{media:r,url:o}=n;if(!r.hasAttribute("crossorigin"))return Fte(r,o);$m(Vm,r,o)||(Ar(au,r).add(o),eS(r,null),QO(r,e.target),JO(r))}function ZO(e,t,n){eS(e,"anonymous"),QO(e,Ite(e,t,n)),JO(e)}var Hte=new WeakMap,zE=new WeakMap;function Gte(e,t,n){if(!ZE(t,n))return Bm(e,t);let r=Ar(Hte,e);if(r.has(t))return $m(zE,e,t)?void 0:Bm(e,t);r.add(t),Ar(zE,e).add(t);let o=()=>zE.get(e)?.delete(t);fetch(t,{method:"HEAD",mode:"cors",cache:"no-store",redirect:"error"}).then(i=>{if(o(),!i.ok)return Bm(e,t);!(e.currentSrc===t&&!e.hasAttribute("crossorigin"))||Fs.has(e)||!jm(e,n).includes(t)||(Ar(au,e).delete(t),ZO(e,t,n))},()=>{o(),Bm(e,t)})}function Bte(e,t){let n=e.target;if(!su(n)||Fs.has(n))return;oS(n);let r=n.currentSrc;if(Vm.get(n)?.delete(r),!n.hasAttribute("crossorigin")){if($m(au,n,r))return Gte(n,r,t);!ZE(r,t)||!jm(n,t).includes(r)||ZO(n,r,t)}}var Wte=(e,t)=>t.addedNodes.length>0||e.networkState!==HTMLMediaElement.NETWORK_NO_SOURCE;function Ute(e,t){let n=e.target;if(e.type==="attributes")return YE(n,t);su(n)&&Wte(n,e)&&XE(n,t),e.addedNodes.forEach(r=>YE(r,t))}function YE(e,t){if(e.nodeType!==1)return;let n=e,r=tS(n);r&&XE(r,t);for(let o of n.querySelectorAll("video, audio"))XE(o,t)}var iu="",Vte=e=>Ote(e,iu),$te=e=>Bte(e,iu),jte=e=>rS.delete(e.target);function eH(){if(typeof MutationObserver>"u"||typeof document>"u"||window.origin!=="null")return null;iu=document.baseURI;let e=new MutationObserver(n=>{for(let r of n)r.attributeName==="crossorigin"&&su(r.target)&&kte(r.target);for(let r of n)r.attributeName!=="crossorigin"&&Ute(r,iu)});e.observe(document.documentElement,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["src","crossorigin"]}),YE(document.documentElement,iu),document.addEventListener("error",Vte,!0),document.addEventListener("loadeddata",$te,!0),document.addEventListener("loadstart",jte,!0);let t=HTMLMediaElement.prototype;return t.play!==qO&&([QE,t.play]=[t.play,qO]),t.load!==zO&&([XO,t.load]=[t.load,zO]),e}function tH(e=document){if(window.parent===window)return;let t=!1,n=()=>{if(t)return;t=!0;let i=gA(e);i&&_e({source:"hf-preview",type:hA,durationSeconds:i.durationSeconds,width:i.compositionSize?.width??null,height:i.compositionSize?.height??null})},r=()=>wt(e)?.hasAttribute("data-duration")===!0;if(e.readyState!=="loading"||r())return n();let o=new MutationObserver(()=>{r()&&(o.disconnect(),n())});o.observe(e,{childList:!0,subtree:!0}),e.addEventListener("DOMContentLoaded",()=>{o.disconnect(),n()},{once:!0})}window.__timelines=window.__timelines||{};$N();aO();eH();rd();lO();zI();window.__hfHasFrameSources=c1;zv();$A();window.__hyperframes={assetUrl:Tm,fitTextFontSize:WO,getVariables:Vk,getDeclaredVariableSources:jk,pretext:UO,registerRuntimeDataHandler:tO,setRuntimeData:Mm,clearRuntimeData:Cm,registerFrameSource:d1,createFilmBridge:VO};function nH(){let e=window;e.__hyperframeRuntimeBootstrapped||(e.__hyperframeRuntimeBootstrapped=!0,Xv(),uO())}function rH(){try{AA(),Po();let e=Array.from(document.querySelectorAll(KR));e.length===0?nH():Bf(e,nH).catch(t=>{Ys(t),reportError(t)})}catch(e){throw Ys(e),e}}tH();document.readyState==="loading"?document.addEventListener("DOMContentLoaded",rH,{once:!0}):rH();})();\n';
function getHyperframeRuntimeScript() {
  return RUNTIME_IIFE;
}

// ../core/dist/tokenSlug.js
function slugify(name) {
  const collapsed = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  let start = 0;
  let end = collapsed.length;
  while (start < end && collapsed[start] === "-")
    start++;
  while (end > start && collapsed[end - 1] === "-")
    end--;
  const slug = collapsed.slice(start, end);
  return slug.length > 0 ? slug : "node";
}
function cssVariableName(id) {
  return `--${slugify(id)}`;
}

// ../core/dist/runtime/variableScope.js
function scopedVariablesFor(element) {
  const scope = element.closest("[data-composition-id]");
  const compositionId = scope?.getAttribute("data-composition-id")?.trim() ?? "";
  return compositionId ? window.__hfVariablesByComp?.[compositionId] : void 0;
}

// ../core/dist/runtime/getVariables.js
function getVariables() {
  if (typeof document === "undefined")
    return {};
  const declarers = topLevelDeclarers();
  const declaredDefaults = {};
  for (const el of declarers) {
    Object.assign(declaredDefaults, readDeclaredDefaults(el));
  }
  const overrides = readRenderOverrides();
  const merged = { ...declaredDefaults, ...overrides };
  for (const el of declarers)
    warnUnknownEnumValues(el, merged);
  return merged;
}
function topLevelDeclarers() {
  const declarers = /* @__PURE__ */ new Set();
  if (document.documentElement?.hasAttribute("data-composition-variables")) {
    declarers.add(document.documentElement);
  }
  for (const el of Array.from(document.querySelectorAll("[data-composition-variables]"))) {
    if (!scopedVariablesFor(el))
      declarers.add(el);
  }
  return declarers;
}
var warnedUnknownEnumValues = /* @__PURE__ */ new Set();
function readDeclarations(el) {
  const raw = el?.getAttribute("data-composition-variables");
  if (!raw)
    return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed))
    return [];
  return parsed.filter((entry) => !!entry && typeof entry === "object");
}
function compositionLabel(declarer, compositionId) {
  return compositionId?.trim() || declarer.getAttribute("data-composition-id")?.trim() || declarer.querySelector("[data-composition-id]")?.getAttribute("data-composition-id")?.trim() || "composition";
}
function declaredOptions(entry) {
  if (!Array.isArray(entry.options))
    return [];
  return entry.options.map((option) => option && typeof option === "object" ? option.value : option).filter((v) => typeof v === "string" || typeof v === "number");
}
function unknownEnumValue(entry, resolved) {
  if (typeof entry.id !== "string")
    return null;
  const value = resolved[entry.id];
  if (value === void 0 || value === null)
    return null;
  if ("default" in entry && String(value) === String(entry.default))
    return null;
  const allowed = declaredOptions(entry);
  if (allowed.length === 0 || allowed.some((v) => String(v) === String(value)))
    return null;
  return { id: entry.id, value, allowed };
}
function warnUnknownEnumValues(declarer, resolved, compositionId) {
  if (!declarer)
    return;
  const entries = readDeclarations(declarer);
  if (entries.length === 0)
    return;
  const move = compositionLabel(declarer, compositionId);
  for (const entry of entries) {
    const found = unknownEnumValue(entry, resolved);
    if (!found)
      continue;
    const key = `${move}|${found.id}|${String(found.value)}`;
    if (warnedUnknownEnumValues.has(key))
      continue;
    warnedUnknownEnumValues.add(key);
    const fallback = "default" in entry ? JSON.stringify(entry.default) : "the composition default";
    console.warn(`[hyperframes] runtime_unknown_enum_value: ${move} variable "${found.id}" got ${JSON.stringify(found.value)}, which is not a declared option (${found.allowed.join(", ")}). Rendering ${fallback} instead.`);
  }
}
function readDeclaredDefaults(root) {
  const out = {};
  for (const entry of readDeclarations(root)) {
    if (typeof entry.id !== "string" || !("default" in entry))
      continue;
    out[entry.id] = entry.default;
  }
  return out;
}
function parseHostVariableValues(host) {
  const raw = host.getAttribute("data-variable-values");
  if (!raw)
    return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    return {};
  return parsed;
}
function readRenderOverrides() {
  if (typeof window === "undefined")
    return {};
  const raw = window.__hfVariables;
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    return {};
  return raw;
}

// ../core/dist/canary.js
function fnv1a32(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = hash + ((hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24)) >>> 0;
  }
  return hash >>> 0;
}
function canaryBucket(feature, unitId) {
  return fnv1a32(`${feature}:${unitId}`) % 100;
}
function evaluateCanary(input) {
  if (input.override === true)
    return { enabled: true, reason: "forced_on" };
  if (input.override === false)
    return { enabled: false, reason: "forced_off" };
  const pct = Math.max(0, Math.min(100, Math.trunc(input.percentage)));
  if (pct <= 0)
    return { enabled: false, reason: "out_of_cohort" };
  if (pct >= 100)
    return { enabled: true, reason: "in_cohort" };
  if (input.exclude)
    return { enabled: false, reason: "excluded" };
  const unitId = input.unitId?.trim();
  if (!unitId)
    return { enabled: false, reason: "no_unit_id" };
  const bucket = canaryBucket(input.feature, unitId);
  return bucket < pct ? { enabled: true, reason: "in_cohort", bucket } : { enabled: false, reason: "out_of_cohort", bucket };
}
function parseCanaryOverride(raw) {
  const v = raw?.trim().toLowerCase();
  if (v === void 0 || v === "")
    return void 0;
  if (v === "1" || v === "true" || v === "on" || v === "yes")
    return true;
  if (v === "0" || v === "false" || v === "off" || v === "no")
    return false;
  return void 0;
}
var CANARY_FEATURE_PREFIX = "$feature/canary-";
function canaryFeatureKey(name) {
  return `${CANARY_FEATURE_PREFIX}${name}`;
}
function canaryReasonKey(name) {
  return `canary_reason_${name.replace(/[^A-Za-z0-9]+/g, "_")}`;
}
function canaryFeatureProperties(entries) {
  const props = {};
  for (const entry of entries) {
    props[canaryFeatureKey(entry.name)] = entry.enabled ? "true" : "false";
    if (entry.reason !== void 0)
      props[canaryReasonKey(entry.name)] = entry.reason;
  }
  return props;
}

// ../core/dist/compositionSource.js
var COMPOSITION_SRC_ATTR2 = "data-composition-src";
var CODE_LOADING_ATTRS = /* @__PURE__ */ new Set([COMPOSITION_SRC_ATTR2]);
var SOURCE_HOST_ATTRS = ["data-composition-file", COMPOSITION_SRC_ATTR2];
var COMPOSITION_ROOT_ATTRS = [
  "data-composition-id",
  "data-hf-original-composition-id"
];

export {
  COMPOSITION_SRC_ATTR2 as COMPOSITION_SRC_ATTR,
  CODE_LOADING_ATTRS,
  SOURCE_HOST_ATTRS,
  COMPOSITION_ROOT_ATTRS,
  resolveTimings,
  sourceLengthOf,
  HF_AUDIO_FX_ATTR,
  normalizeAudioFxParams,
  parseAudioFxChain,
  enabledAudioFxNodes,
  MAX_AUDIO_GAIN_DB,
  MAX_AUDIO_GAIN,
  clampAudioGain,
  clipGain,
  formatAudioGain,
  HF_AUDIO_AUTOMATION_ATTR,
  VOLUME_TARGET,
  fxAutomationTarget,
  volumeSegmentSampleCount,
  isBentSegment,
  gainedVolume,
  gainedVolumePoints,
  resolveAutomation,
  parseAutomation,
  serializeAutomation,
  sampleAutomationLane,
  shiftRateLane,
  sourceTimeAt,
  timeAtSourceTime,
  resolveRateSpec,
  isHtmlElement,
  isMediaElement,
  normalizePlaybackRate,
  parseStrictFiniteTimingNumber,
  readElementPlaybackRate,
  normalizeRateSpec,
  readElementRateSpec,
  readMediaStart,
  resolveNaturalMediaTimelineDuration,
  resolveTimedImageDurationSeconds,
  resolveNaturalMediaTimelineDurationFromValues,
  MEDIA_DURATION_CLAMP_EPSILON_SECONDS,
  shouldClampMediaDuration,
  shouldClampResolvedMediaDuration,
  compileTimingAttrs,
  injectDurations,
  extractResolvedMedia,
  clampDurations,
  MEDIA_LINK_ATTR,
  readLinkTiming,
  relinkSplitHalves,
  syncOffsetFrames,
  findSyncPartner,
  AUDIBLE_MEDIA_SELECTOR,
  isAudibleVideoElement,
  audibleVideoNeedsWebAudio,
  MEDIA_RENDER_ID_ATTR,
  AUDIO_GROUP_RENDER_ID_ATTR,
  assignMediaRenderIds,
  CAPTURE_CANVAS_SELECTOR,
  htmlInCanvasForm,
  PAGE_MOTION_BLUR_OFF_GLOBAL,
  PAGE_DEVICE_SCALE_GLOBAL,
  acceleratedCanvasTrackerSource,
  RUNTIME_BOOTSTRAP_ATTR,
  escapeInlineScriptSource,
  locateSceneRoot,
  isTemplateEntry,
  isFullHtmlDocument,
  parseHTMLContent,
  stripEmbeddedRuntimeScripts,
  isRuntimeFileUrl,
  mapStartTagsAndStyles,
  findStartTags,
  hasCompositionOutsideTemplates,
  insertBeforeCloseTag,
  insertRuntimeTag,
  injectTagsAtHeadStart,
  headContentStart,
  injectScriptsAtHeadStart,
  injectScriptsIntoHtml,
  escapeCssIdentifier,
  selectorIdTokens,
  replaceSelectorIdTokens,
  escapeCssAttributeValue,
  parseAttributeSelector,
  replaceSelectorAttributeTokens,
  SCENE_PART_ATTR,
  SCENE_PARTS_META,
  SCENE_FONTS_ATTR,
  SCENE_NO_SWAP_ATTR,
  scopeCssToComposition,
  createCompositionCssScoper,
  dedupeFontFaceRules,
  hoistFontFaceRules,
  AUTHORED_SOURCE_BEGIN,
  AUTHORED_SOURCE_END,
  scopedModulePrelude,
  wrapScopedCompositionScript,
  wrapInlineScriptWithErrorBoundary,
  buildVariablesByCompScript,
  emitVariablesByCompScript,
  isJavaScriptType,
  executableScripts,
  extractedCompositionAssets,
  planCompositionAssembly,
  enumerateNestedCompositionHosts,
  countPageRoot,
  inlineScriptRuns,
  AFTER_FONTS_SCRIPT_TYPE,
  INLINED_FILE_ATTR,
  COMPOSITION_SOURCE_URL,
  deferScriptsUntilFonts,
  cssStyleMergeKey,
  isAlwaysAppliedStyle,
  hasSameLink,
  headStyleRuns,
  compositionStyle,
  styleElementsFor,
  CubeLutParseError,
  parseCubeLut,
  unitFloatToByte,
  packCubeLutToRgba8,
  HF_COLOR_CURVE_LUT_SIZE,
  compileHfColorCurve,
  compileHfHueCurve,
  HF_COLOR_GRADING_ATTR,
  HF_COLOR_GRADING_CANVAS_ID_PREFIX,
  HF_COLOR_GRADING_COLOR_SPACE,
  HF_COLOR_GRADING_SOURCE_TAGS,
  HF_COLOR_GRADING_TOP_LEVEL_KEYS,
  HF_COLOR_GRADING_LUT_KEYS,
  HF_COLOR_GRADING_PALETTES,
  HF_COLOR_GRADING_ADJUST_KEYS,
  HF_COLOR_GRADING_WHEEL_KEYS,
  HF_COLOR_GRADING_CURVE_KEYS,
  HF_COLOR_GRADING_HUE_CURVE_KEYS,
  HF_COLOR_GRADING_DETAIL_KEYS,
  HF_COLOR_GRADING_EFFECT_KEYS,
  HF_COLOR_GRADING_PRESETS,
  HF_COLOR_GRADING_ACTIVE_EFFECT_KEYS,
  HF_COLOR_GRADING_EFFECT_PRESETS,
  HF_COLOR_GRADING_GRADE_PRESETS,
  HF_COLOR_GRADING_EFFECT_APPLY_DEFAULTS,
  HF_COLOR_GRADING_ANIMATABLE_PROPERTIES,
  getHfColorGradingCapabilities,
  calculateHfColorGradingSecondaryMask,
  resolveHfColorGradingVariables,
  normalizeHfColorGrading,
  normalizeHfColorGradingWithVariables,
  hasHfColorGradingRgbCurveValues,
  hasHfColorGradingHueCurveValues,
  hasHfColorGradingSecondaryValues,
  serializeHfColorGrading,
  isHfColorGradingActive,
  hasHfColorGradingAuthoredValues,
  getHyperframeRuntimeScript,
  slugify,
  cssVariableName,
  getVariables,
  warnUnknownEnumValues,
  readDeclaredDefaults,
  parseHostVariableValues,
  fnv1a32,
  canaryBucket,
  evaluateCanary,
  parseCanaryOverride,
  canaryFeatureProperties
};
