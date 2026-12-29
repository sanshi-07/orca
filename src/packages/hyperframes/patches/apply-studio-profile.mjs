// Apply the lean Studio profile to the built bundle.
//
// `review` (default) is the only profile orca-agent ships:
//   panels     preview / timeline / compositions / inspector (`design`)
//   inspector  text / style / layout only
//   removed    variables / renders / assets / catalog / layers /
//              code / slideshow / motionBlur; every Studio export entry;
//              the "快捷键与工具" menu and its keydown listener;
//              gesture-recording entry points; panel close/toggle controls
//              (the 4-panel layout is fixed)
//   labels     shortcut hints render Ctrl / Alt / Shift (Windows), not ⌘ / ⌥
//
// `design` is the panel that hosts the element inspector, so it stays even
// though the tab is renamed to 检查器. Removing it would remove the right-side
// element micro-adjustment this profile exists for.
//
// `--profile edit` restores the wider panel set (assets / catalog / layers and
// the media/grade/effects/overlays inspector tabs) for debugging. It never
// restores variables / renders / export / shortcuts.
//
// This is a build-artifact patch: re-run after replacing `dist/` from a new
// upstream build, then run the Chinese display patch:
//
//   node patches/apply-studio-profile.mjs
//   node patches/apply-studio-cn.mjs
//
// Every edit is idempotent. A missing anchor fails loudly: that means upstream
// changed the registry/layout and the patch must be re-derived.
//
// `Vu` (panel metadata) is deliberately left intact: still-mounted
// <Panel id> nodes read `Vu[id].title` while rendering. Removing ids from `hp`
// is what removes tabs; the metadata map must keep every key.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(here, "..", "dist", "studio", "assets");

const profilePath = path.join(here, "studio-profile.json");
const profileDoc = JSON.parse(fs.readFileSync(profilePath, "utf8"));

const profileName = process.argv.includes("--profile")
  ? process.argv[process.argv.indexOf("--profile") + 1]
  : profileDoc.profile;

if (profileName !== "review" && profileName !== "edit") {
  throw new Error(`[studio-profile] unknown profile "${profileName}" (expected review|edit)`);
}

const profile = profileName === "edit" ? profileDoc.edit : profileDoc;

// Full and restricted inspector section gates (upstream `Tne`).
const TNE_FULL =
  'return{text:e.hasEditableText&&!e.isCompositionHost&&!e.isInsideLockedComposition,media:e.tag==="video"||e.tag==="audio"||e.tag==="img",audioFx:e.tag==="audio"||t||e.tag==="video"&&e.hasAudio===!0,colorGrading:omt.includes(e.tag),timing:!t&&(e.hasTimingStart||e.animationCount>0),animation:e.animationCount>0&&e.tag!=="audio"&&!t,layout:n,style:n}';
const TNE_RESTRICTED =
  'return{text:e.hasEditableText&&!e.isCompositionHost&&!e.isInsideLockedComposition,media:!1,audioFx:!1,colorGrading:!1,timing:!1,animation:!1,layout:n,style:n}';

// The flat inspector still adds its "motion" section when the element has
// animations, independently of the section gates above.
const MOTION_SECTION_ON = "Or=Un||si";
const MOTION_SECTION_OFF = "Or=!1/*studio-profile:motion-section-removed*/";

const EXPORT_BLOCK =
  ',y.jsx(kr,{label:v?"未安装 FFmpeg。打开渲染面板查看安装命令。":b?"正在渲染":"渲染并导出此合成",side:"bottom",children:y.jsx(ui,{variant:"primary","data-testid":"header-export",disabled:b,onClick:()=>{b||(m("renders"),g(!1),!v&&(l==null||l()))},children:b?"渲染中…":"导出"})})';
const EXPORT_MARKER = "/*studio-profile:export-removed*/";

const RENDER_CALLBACK =
  '$=f.useCallback(async W=>{if(h.ffmpegMissing){Zr.getState().activatePanel("renders");return}await p();const{format:z,quality:X,fps:Y,gpu:te}=yae();await h.startRender({composition:W,format:z,quality:X,fps:Y,gpu:te})},[h,p])';
const RENDER_CALLBACK_MARKER = "/*studio-profile:studio-render-removed*/";

const SHORTCUT_MOUNT = ",y.jsx(j6t,{disabled:r,onSeek:n,sections:o})";
const SHORTCUT_MOUNT_MARKER = "/*studio-profile:shortcuts-mount-removed*/";

const SHORTCUT_RETURN =
  "return y.jsx(F6t,{disabled:t,duration:r,inPoint:i,outPoint:s,setInPoint:o,setOutPoint:a,onSeek:n??l,sections:e})";
const SHORTCUT_RETURN_MARKER = "/*studio-profile:shortcuts-menu-removed*/";

// orca-agent runs on Windows: shortcut hints must read Ctrl / Alt / Shift, not
// the macOS glyphs. Behaviour already accepts ctrlKey (see gesture recording's
// `metaKey || ctrlKey`), so this is display-only.
const WINDOWS_KEYS_MARKER = "/*studio-profile:windows-keys*/";
const KEY_LABEL_MAC =
  'function d1t(e){return`${e.ctrl?"⌃":""}${e.alt?"⌥":""}${e.mod||e.meta?"⌘":""}${e.shift?"⇧":""}`+(o1t[e.key]??(e.named?e.key:e.key.toUpperCase()))}';
const KEY_LABEL_WINDOWS =
  'function d1t(e){return`${e.ctrl||e.mod||e.meta?"Ctrl+":""}${e.alt?"Alt+":""}${e.shift?"Shift+":""}`+(o1t[e.key]??(e.named?e.key:e.key.toUpperCase()))}' +
  WINDOWS_KEYS_MARKER;

// Literal hint labels outside the dynamic `d1t` formatter.
const WINDOWS_KEY_LITERALS = [
  ['{key:"⇧Click"', '{key:"Shift+Click"'],
  ['key:"⌥ Drag"', 'key:"Alt Drag"'],
  ['key:"⇧ Drag"', 'key:"Shift Drag"'],
  ['children:"⌘K"', 'children:"Ctrl+K"'],
  ['title:"Undo last slideshow edit (⌘Z)"', 'title:"Undo last slideshow edit (Ctrl+Z)"'],
  ['title:"Drag to move · ⌥-click to delete"', 'title:"Drag to move · Alt-click to delete"'],
];

// The review layout is fixed: 合成 / 预览 / 时间轴 / 检查器 must not be
// closable. Upstream lets each dock group be closed from its strip menu; once
// the group is gone, its menu goes with it. Remove the per-zone panel toggles
// and the "关闭分组" button, leaving maximize + 重置布局.
const PANEL_TOGGLES =
  "u.map(h=>y.jsx(vft,{checked:o.has(h),onCheckedChange:()=>a(h),children:Vu[h].title},h)),";
const PANEL_TOGGLES_MARKER = "/*studio-profile:panel-toggles-removed*/";
const CLOSE_GROUP =
  'y.jsx(V0,{size:"sm","aria-label":"关闭分组",icon:y.jsx(Aq,{size:16}),onClick:()=>e.close()})';
const CLOSE_GROUP_MARKER = "/*studio-profile:close-group-removed*/";

// Gesture recording is a macOS-leaning motion authoring tool. This profile is
// Windows-only review/edit: delete every visible entry point (inspector footer
// button, empty-state hint, shortcut-menu hints). The engine stays dead code.
const GESTURE_EDITS = [
  {
    label: "gesture recorder: remove the inspector footer button",
    find: 'pe&&y.jsx(Op,{section:"footer",children:y.jsx(XRn,{recordingState:we,recordingDuration:ge,onToggleRecording:pe})})',
    replace: "null/*studio-profile:gesture-recording-removed*/",
    applied: (text) => text.includes("studio-profile:gesture-recording-removed"),
  },
  {
    label: "gesture recorder: drop the footer record action",
    find: "y.jsx(UDn,{onAskAgent:F,recordingState:te,recordingDuration:ne,onToggleRecording:K})",
    replace: "y.jsx(UDn,{onAskAgent:F/*studio-profile:gesture-footer-removed*/})",
    applied: (text) => text.includes("studio-profile:gesture-footer-removed"),
  },
  {
    label: "gesture recorder: remove the empty-state hint",
    find: 'y.jsxs("span",{className:"flex items-center justify-between rounded-lg border border-panel-border bg-panel-bg px-3 py-2",children:[y.jsxs("span",{className:"flex items-center gap-2 text-[11px] text-panel-text-2",children:[y.jsx("span",{className:"text-danger-ink",children:"●"}),"录制手势"]}),y.jsx("span",{className:"rounded-sm border border-panel-border-input px-[5px] py-px font-mono text-[9px] text-panel-text-5",children:"R"})]}),',
    replace: "/*studio-profile:gesture-hint-removed*/",
    applied: (text) => text.includes("studio-profile:gesture-hint-removed"),
  },
  {
    label: "gesture recorder: remove the shortcut hint",
    find: ',{key:t("record"),label:"Record gesture"}',
    replace: "",
    applied: (text) => !text.includes('label:"Record gesture"'),
  },
  {
    label: "gesture recorder: remove the modifier cheat-sheet",
    find: /,\{title:"Gesture recording modifiers",hints:\[[^\]]*\]\}/,
    replace: "/*studio-profile:gesture-modifiers-removed*/",
    applied: (text) => !text.includes("Gesture recording modifiers"),
  },
  {
    label: "gesture recorder: remove the R shortcut",
    find: 'xn(e,"record")&&n.onToggleRecording&&(e.preventDefault(),n.onToggleRecording())',
    replace: "/*studio-profile:gesture-shortcut-removed*/",
    applied: (text) => text.includes("studio-profile:gesture-shortcut-removed"),
  },
];

const list = (ids) => `[${ids.map((id) => JSON.stringify(id)).join(",")}]`;
const panelOrder = `const hp=${list(profile.panels)}`;
const leftGroup = `M0n=${list(profile.leftZone)}`;
const rightGroup = `D0n=${list(profile.rightZone)}`;
const rightTabs = `const GZe=${list(profile.rightTabs ?? profile.rightZone)}`;

/** @type {{label:string, find:string|RegExp, replace:string, applied:(t:string)=>boolean}[]} */
const EDITS = [
  {
    label: "panel order (`hp`)",
    find: /const hp=\[[^\]]*\]/,
    replace: panelOrder,
    applied: (text) => text.includes(panelOrder),
  },
  {
    label: "left dock group (`M0n`)",
    find: /M0n=\[[^\]]*\]/,
    replace: leftGroup,
    applied: (text) => text.includes(leftGroup),
  },
  {
    label: "right dock group (`D0n`)",
    find: /D0n=\[[^\]]*\]/,
    replace: rightGroup,
    applied: (text) => text.includes(rightGroup),
  },
  {
    label: "restorable right tabs (`GZe`)",
    find: /const GZe=\[[^\]]*\]/,
    replace: rightTabs,
    applied: (text) => text.includes(rightTabs),
  },
  {
    label: "top bar: remove the export button",
    find: EXPORT_BLOCK,
    replace: EXPORT_MARKER,
    applied: (text) => text.includes(EXPORT_MARKER),
  },
  {
    label: "composition panel: remove the render callback",
    find: RENDER_CALLBACK,
    replace: `$=void 0${RENDER_CALLBACK_MARKER}`,
    applied: (text) => text.includes(RENDER_CALLBACK_MARKER),
  },
  {
    label: "timeline toolbar: remove the shortcuts menu mount",
    find: SHORTCUT_MOUNT,
    replace: SHORTCUT_MOUNT_MARKER,
    applied: (text) => text.includes(SHORTCUT_MOUNT_MARKER),
  },
  {
    label: "shortcuts menu: make the toolbar item inert",
    find: SHORTCUT_RETURN,
    replace: `return null${SHORTCUT_RETURN_MARKER}`,
    applied: (text) => text.includes(SHORTCUT_RETURN_MARKER),
  },
  {
    label: "shortcut hints: Windows modifier labels",
    find: KEY_LABEL_MAC,
    replace: KEY_LABEL_WINDOWS,
    applied: (text) => text.includes(WINDOWS_KEYS_MARKER),
  },
  {
    label: "inspector sections (`Tne`)",
    find: profileName === "edit" ? TNE_RESTRICTED : TNE_FULL,
    replace: profileName === "edit" ? TNE_FULL : TNE_RESTRICTED,
    applied: (text) =>
      text.includes(profileName === "edit" ? TNE_FULL : TNE_RESTRICTED),
  },
  {
    label: "inspector motion section",
    find: profileName === "edit" ? MOTION_SECTION_OFF : MOTION_SECTION_ON,
    replace: profileName === "edit" ? MOTION_SECTION_ON : MOTION_SECTION_OFF,
    applied: (text) =>
      text.includes(
        profileName === "edit" ? MOTION_SECTION_ON : MOTION_SECTION_OFF,
      ),
  },
  {
    label: "right panel tab title: 设计 -> 检查器",
    find: /design:\{title:"(?:Design|设计)"/,
    replace: 'design:{title:"检查器"',
    applied: (text) => text.includes('design:{title:"检查器"'),
  },
  {
    label: "dock menu: remove per-zone panel toggles",
    find: PANEL_TOGGLES,
    replace: PANEL_TOGGLES_MARKER,
    applied: (text) => text.includes(PANEL_TOGGLES_MARKER),
  },
  {
    label: "dock strip: remove the close-group button",
    find: CLOSE_GROUP,
    replace: CLOSE_GROUP_MARKER,
    applied: (text) => text.includes(CLOSE_GROUP_MARKER),
  },
];

function bundlePath() {
  const candidates = fs
    .readdirSync(assetsDir)
    .filter((name) => /^index-.*\.js$/.test(name))
    .map((name) => path.join(assetsDir, name));
  for (const candidate of candidates) {
    if (fs.readFileSync(candidate, "utf8").includes('const hp=["preview","timeline"')) {
      return candidate;
    }
  }
  throw new Error(`[studio-profile] no Studio bundle with a panel registry under ${assetsDir}`);
}

const file = bundlePath();
let text = fs.readFileSync(file, "utf8");
let changed = 0;

for (const edit of EDITS) {
  if (edit.applied(text)) {
    console.log(`[studio-profile] already applied: ${edit.label}`);
    continue;
  }
  if (typeof edit.find === "string") {
    if (!text.includes(edit.find)) {
      throw new Error(
        `[studio-profile] anchor not found (${edit.label}). Upstream layout changed; re-derive the patch.`,
      );
    }
    text = text.replace(edit.find, () => edit.replace);
  } else {
    if (!edit.find.test(text)) {
      throw new Error(
        `[studio-profile] anchor not found (${edit.label}). Upstream layout changed; re-derive the patch.`,
      );
    }
    text = text.replace(edit.find, () => edit.replace);
  }
  changed += 1;
}

for (const [from, to] of WINDOWS_KEY_LITERALS) {
  if (text.includes(from)) {
    text = text.split(from).join(to);
    changed += 1;
    continue;
  }
  if (!text.includes(to)) {
    throw new Error(
      `[studio-profile] anchor not found (Windows key label ${JSON.stringify(from)}). Upstream layout changed; re-derive the patch.`,
    );
  }
  console.log(`[studio-profile] already applied: Windows key label ${JSON.stringify(from)}`);
}

for (const edit of GESTURE_EDITS) {
  if (edit.applied(text)) {
    console.log(`[studio-profile] already applied: ${edit.label}`);
    continue;
  }
  if (typeof edit.find === "string") {
    if (!text.includes(edit.find)) {
      throw new Error(
        `[studio-profile] anchor not found (${edit.label}). Upstream layout changed; re-derive the patch.`,
      );
    }
    text = text.replace(edit.find, () => edit.replace);
  } else {
    if (!edit.find.test(text)) {
      throw new Error(
        `[studio-profile] anchor not found (${edit.label}). Upstream layout changed; re-derive the patch.`,
      );
    }
    text = text.replace(edit.find, () => edit.replace);
  }
  changed += 1;
}

// --- invariants -----------------------------------------------------------
const problems = [];

if (!text.includes('design:{title:"检查器"')) {
  problems.push("inspector panel (`design`) is not titled 检查器");
}
const removedInProfile = profileDoc.removedPanels.filter(
  (id) => !profile.panels.includes(id),
);
for (const id of profileDoc.removedPanels) {
  if (new RegExp(`\\b${id}:\\{title:`).test(text) === false) {
    problems.push(`Vu metadata key "${id}" is missing (Studio crashes reading Vu[id].title)`);
  }
}
for (const id of removedInProfile) {
  if (
    new RegExp(`const hp=\\[[^\\]]*"${id}"`).test(text) ||
    new RegExp(`M0n=\\[[^\\]]*"${id}"`).test(text) ||
    new RegExp(`D0n=\\[[^\\]]*"${id}"`).test(text)
  ) {
    problems.push(`removed panel "${id}" is still in hp / M0n / D0n`);
  }
}
if (text.includes('activatePanel("renders")')) {
  problems.push('activatePanel("renders") is still reachable');
}
if (text.includes('"data-testid":"header-export"')) {
  problems.push("Studio export button still exists");
}
if (!text.includes(SHORTCUT_MOUNT_MARKER) || !text.includes(SHORTCUT_RETURN_MARKER)) {
  problems.push("shortcuts menu is still mounted");
}
if (!text.includes(WINDOWS_KEYS_MARKER)) {
  problems.push("Windows shortcut labels are not applied");
}
if (/key:"[⌘⌥⇧⌃]/.test(text)) {
  problems.push("macOS modifier glyphs are still shown in shortcut hints");
}
if (
  !text.includes("studio-profile:gesture-recording-removed") ||
  !text.includes("studio-profile:gesture-footer-removed") ||
  !text.includes("studio-profile:gesture-hint-removed") ||
  !text.includes("studio-profile:gesture-shortcut-removed")
) {
  problems.push("gesture recording entry points are still present");
}
if (text.includes('"录制手势"') || text.includes('label:"Record gesture"')) {
  problems.push("gesture recording hint is still visible");
}
if (!text.includes(PANEL_TOGGLES_MARKER) || !text.includes(CLOSE_GROUP_MARKER)) {
  problems.push("dock groups can still be closed or hidden");
}
if (text.includes('"aria-label":"关闭分组"')) {
  problems.push("close-group button is still reachable");
}
if (
  profileName === "review" &&
  !text.includes("/*studio-profile:motion-section-removed*/")
) {
  problems.push("inspector motion section is still reachable");
}
if (problems.length > 0) {
  throw new Error(`[studio-profile] invariants failed:\n- ${problems.join("\n- ")}`);
}

if (changed > 0) fs.writeFileSync(file, text);
console.log(
  `[studio-profile] ${profileName}: ${changed} edit(s) applied -> ${path.relative(process.cwd(), file)}`,
);