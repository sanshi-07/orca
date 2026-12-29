import { createRequire as __hf_createRequire } from "node:module";
import { fileURLToPath as __hf_fileURLToPath } from "node:url";
import { dirname as __hf_dirname } from "node:path";
var require = __hf_createRequire(import.meta.url);
var __filename = __hf_fileURLToPath(import.meta.url);
var __dirname = __hf_dirname(__filename);
import {
  createProbeGate
} from "./chunk-KNRCU4GK.js";
import "./chunk-LLMSX6V6.js";
import {
  silence
} from "./chunk-HSIYPR7G.js";
import {
  decodeAudio
} from "./chunk-6YNE3LDM.js";
import {
  isRemoteMediaSrc,
  mediaPath
} from "./chunk-IB4OJZSV.js";
import {
  findingAtRoot
} from "./chunk-TQBQYO4L.js";
import {
  loadProducer
} from "./chunk-XM23FZUE.js";
import "./chunk-BMBZ7SDG.js";
import "./chunk-JCNPHRGX.js";
import "./chunk-CPHQTXP5.js";
import {
  extractAudioMetadata,
  extractMediaMetadata,
  probeMediaProfile
} from "./chunk-CV62TEED.js";
import "./chunk-Z5J67X44.js";
import "./chunk-HJQOAW5M.js";
import "./chunk-HKHAIAWB.js";
import "./chunk-QBXDU24O.js";
import "./chunk-53O2SZH3.js";
import "./chunk-VVTYSDA4.js";
import "./chunk-JS2VKPNY.js";
import "./chunk-5S7W3TUO.js";
import "./chunk-OAVYTY4A.js";
import "./chunk-VL7BLEA5.js";
import "./chunk-Z6GN3QZ3.js";
import "./chunk-LW33P24U.js";
import "./chunk-XT6MXC7A.js";
import "./chunk-ADJTWK3T.js";
import "./chunk-TQF4S2S5.js";
import "./chunk-VB45WH2L.js";
import "./chunk-Z4ZWVGVR.js";
import {
  normalizeRateSpec,
  sourceTimeAt
} from "./chunk-NH5B42KQ.js";
import "./chunk-RADFYYSJ.js";
import "./chunk-LEC4V7YB.js";
import "./chunk-FR7YBU3H.js";
import "./chunk-DZWAYZG2.js";
import {
  parseHTML2 as parseHTML
} from "./chunk-R5GEQYQY.js";
import "./chunk-6A42AIMO.js";
import "./chunk-WC4MTXGN.js";
import "./chunk-2CXND3TV.js";
import "./chunk-GN46B4SM.js";
import "./chunk-Z3JTZVMR.js";
import "./chunk-FLJUAHZW.js";
import "./chunk-RQVDTPGD.js";
import "./chunk-WFQJ6EJ6.js";
import "./chunk-7KDQAD2W.js";
import "./chunk-4NTCQF3L.js";
import "./chunk-QCTNUMPV.js";
import {
  findFfBinary,
  mediaInputArgs
} from "./chunk-OHXZRXE5.js";
import "./chunk-M2WBOQ2Q.js";

// src/utils/checkAudio.ts
import { existsSync } from "fs";
var SILENCE_SAMPLE_RATE = 8e3;
var EDGE_SECONDS = 0.02;
var SPOT_SECONDS = 1;
var SPOTS = 3;
var PROBE_CONCURRENCY = 4;
var DEFAULT_DEPENDENCIES = {
  async renderAccepts(path) {
    const profile = await probeMediaProfile(path).catch(() => null);
    if (!profile) return null;
    const { mediaProfileMatchesElementType } = await loadProducer();
    return mediaProfileMatchesElementType("audio", profile);
  },
  probeAudio: (path) => extractAudioMetadata(path),
  videoHasAudio: async (path) => (await extractMediaMetadata(path)).hasAudio,
  async isSilent(path, from, seconds, probed) {
    if (seconds > SPOT_SECONDS * SPOTS) {
      const step = (seconds - SPOT_SECONDS) / (SPOTS - 1);
      for (let spot = 0; spot < SPOTS; spot++)
        if (!await silentPart(path, from + spot * step, SPOT_SECONDS, probed)) return false;
    }
    return silentPart(path, from, seconds, probed);
  }
};
async function silentPart(path, from, seconds, probed) {
  const decoded = await decodeAudio(
    path,
    { from, seconds },
    {
      audioStream: probed.audioStream,
      sampleRate: probed.sampleRate,
      channels: probed.channels,
      duration: probed.durationSeconds,
      misstatedByteRate: probed.misstatedByteRate
    },
    {
      mono: true,
      sampleRate: SILENCE_SAMPLE_RATE,
      inputArgs: mediaInputArgs(findFfBinary("ffmpeg") ?? "ffmpeg", path, {
        playlists: true
      })
    }
  );
  const samples = decoded?.signal.channels[0]?.length ?? 0;
  if (!decoded || samples === 0) return true;
  const [quiet, ...rest] = silence(decoded.signal);
  return !!quiet && rest.length === 0 && quiet.start === 0 && quiet.end >= samples / SILENCE_SAMPLE_RATE - EDGE_SECONDS;
}
function oncePerFile(dependencies) {
  const accepted = /* @__PURE__ */ new Map();
  const probed = /* @__PURE__ */ new Map();
  const once = (cache, path, ask) => {
    const known = cache.get(path) ?? ask();
    cache.set(path, known);
    return known;
  };
  return {
    ...dependencies,
    renderAccepts: (path) => once(accepted, path, () => dependencies.renderAccepts(path)),
    probeAudio: (path) => once(probed, path, () => dependencies.probeAudio(path))
  };
}
async function inspectAudio(projectDir, sourceFile, media, suppliedDependencies = DEFAULT_DEPENDENCIES) {
  const dependencies = oncePerFile(suppliedDependencies);
  const withSlot = createProbeGate(PROBE_CONCURRENCY);
  let bundled;
  const fileOf = (id) => {
    bundled ??= parseHTML(media.html).document;
    const host = bundled.getElementById(id)?.closest("[data-composition-file]");
    return host?.getAttribute("data-composition-file") || sourceFile;
  };
  const findings = await Promise.all(
    media.audios.map((clip) => withSlot(() => inspectClip(projectDir, fileOf, clip, dependencies)))
  );
  if (media.audios.length === 0 && !await videoSoundsAutoDetected(projectDir, media, dependencies))
    return [
      findingAtRoot(
        "audio_none",
        "info",
        "The film has no sound: no clip in it plays audio.",
        sourceFile
      )
    ];
  return findings.flat();
}
async function videoSoundsAutoDetected(projectDir, media, dependencies) {
  for (const video of media.videos) {
    if (!video.hasAudio) continue;
    if (isRemoteMediaSrc(video.src)) return true;
    const path = mediaPath(video.src, projectDir);
    if (path && await dependencies.videoHasAudio(path).catch(() => false)) return true;
  }
  return false;
}
async function inspectClip(projectDir, fileOf, clip, dependencies) {
  const path = mediaPath(clip.src, projectDir);
  if (path === null || path === clip.src || !existsSync(path)) return [];
  const problem = await clipProblem(path, clip, dependencies);
  if (!problem) return [];
  const id = clip.type === "video" ? clip.id.replace(/-audio$/, "") : clip.id;
  const played = clip.end > clip.start ? { timeRange: [clip.start, clip.end] } : {};
  return [
    {
      ...findingAtRoot(problem.code, problem.severity, problem.message, fileOf(id)),
      selector: `#${id}`,
      time: clip.start,
      ...played,
      fixHint: problem.fixHint
    }
  ];
}
async function clipProblem(path, clip, dependencies) {
  if (await dependencies.renderAccepts(path) === false) return rejected(clip);
  let probed;
  try {
    probed = await dependencies.probeAudio(path);
  } catch (error) {
    return unreadable(clip, error);
  }
  const fileSeconds = probed.durationSeconds;
  if (clip.mediaStart >= fileSeconds) {
    return {
      code: "audio_starts_past_source_end",
      severity: "warning",
      message: `${clip.src} is ${round(fileSeconds)} s long but the clip starts ${round(clip.mediaStart)} s into it, so it plays nothing.`,
      fixHint: "Lower data-media-start below the file's length."
    };
  }
  const from = clip.mediaStart;
  const seconds = Math.min(playedSourceSeconds(clip), fileSeconds - from);
  if (!await dependencies.isSilent(path, from, seconds, probed)) return null;
  return {
    code: "audio_clip_silent",
    severity: "warning",
    message: `${clip.src} is silent for the whole part this clip plays (${round(from)}-${round(from + seconds)} s of the file).`,
    fixHint: "Check the file has sound there, or move data-media-start to where it does."
  };
}
function rejected(clip) {
  return {
    code: "audio_source_rejected",
    severity: "error",
    message: `${clip.src} has no audio track, so render stops before it starts.`,
    fixHint: fixSource(clip)
  };
}
function unreadable(clip, error) {
  return {
    code: "audio_source_unreadable",
    severity: "error",
    message: `${clip.src} cannot be read as audio (${error instanceof Error ? error.message : String(error)}), so the render's audio mix fails and the render stops.`,
    fixHint: fixSource(clip)
  };
}
function fixSource(clip) {
  return clip.type === "video" ? 'Remove data-has-audio="true" from the video, or point it at a file with an audio track.' : "Point src at a file with an audio track, or re-export this one.";
}
function playedSourceSeconds(clip) {
  if (clip.end <= clip.start) return Infinity;
  return sourceTimeAt(normalizeRateSpec(clip.playbackRate), clip.end - clip.start);
}
var round = (seconds) => Math.round(seconds * 100) / 100;
export {
  inspectAudio
};
