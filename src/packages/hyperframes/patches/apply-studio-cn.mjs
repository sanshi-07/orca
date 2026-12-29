// Statically localize the vendored Studio bundle + index.html.
//
// This replaces the old runtime translation layer (studio-zh.js + apply-zh.mjs).
// It only rewrites *display* literals (`children:`, `title:`, `label:`, `desc:`,
// `alt:`, `placeholder:`, `"aria-label":`) plus a small set of exact dynamic
// templates. Logic enums, class names, URLs, telemetry labels and user/content
// strings are deliberately left alone.
//
// Every display replacement is anchored on `key:"English"`; the script records
// how many hits it rewrote and refuses to guess. Dynamic template edits require
// an expected hit count and fail loudly if upstream changed. Re-running is a
// no-op: the English anchor is gone and the Chinese replacement is present.
//
// After replacing `dist/` from a new upstream build, run in this order:
//
//   node patches/apply-studio-profile.mjs
//   node patches/apply-studio-cn.mjs
//
// The profile patch removes the Studio export entry, so the few exact anchors
// that only existed inside it are marked `optional`: once the profile has run
// their English/Chinese literal is gone by design, not because upstream moved.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const assetsDir = path.join(root, "hyperframes", "dist", "studio", "assets");
const htmlPath = path.join(root, "hyperframes", "dist", "studio", "index.html");
const mapPath = path.join(here, "studio-cn-map.json");

const TEXT = JSON.parse(fs.readFileSync(mapPath, "utf8"));
const DISPLAY_KEYS = [
  "children",
  "title",
  "label",
  "desc",
  "alt",
  "placeholder",
  '"aria-label"',
];

function bundlePath() {
  const candidates = fs
    .readdirSync(assetsDir)
    .filter((name) => /^index-.*\.js$/.test(name))
    .map((name) => path.join(assetsDir, name));
  for (const candidate of candidates) {
    const text = fs.readFileSync(candidate, "utf8");
    if (text.includes('const hp=["preview","timeline"')) return candidate;
  }
  throw new Error(`no Studio bundle with a panel registry under ${assetsDir}`);
}

function count(text, needle) {
  let n = 0;
  let at = -1;
  while ((at = text.indexOf(needle, at + 1)) >= 0) n += 1;
  return n;
}

function replaceAll(text, find, replace) {
  return text.split(find).join(replace);
}

function quote(value) {
  return JSON.stringify(value);
}

const bundle = bundlePath();
let text = fs.readFileSync(bundle, "utf8");
let changed = 0;

// ---------------------------------------------------------------------------
// 1. Static display literals. Anchoring on a display key keeps us away from
//    logic enums such as `left` / `right` / `none` and from telemetry labels.
// ---------------------------------------------------------------------------
let displayLiterals = 0;
let displayHits = 0;
const displayMissing = [];

for (const [en, cn] of Object.entries(TEXT)) {
  let hit = 0;
  for (const key of DISPLAY_KEYS) {
    const find = `${key}:${quote(en)}`;
    const replace = `${key}:${quote(cn)}`;
    const n = count(text, find);
    if (n > 0) {
      text = replaceAll(text, find, replace);
      hit += n;
      changed += n;
    }
  }
  if (hit > 0) {
    displayLiterals += 1;
    displayHits += hit;
  } else {
    displayMissing.push(en);
  }
}

console.log(
  `[studio-cn] display literals: ${displayLiterals} entr(ies), ${displayHits} hit(s)`,
);

// ---------------------------------------------------------------------------
// 2. Exact dynamic templates / ternaries. These cannot be reached by a plain
//    `key:"..."` anchor, so each one is spelled out with an expected count.
// ---------------------------------------------------------------------------
const PROFILE_APPLIED = text.includes("studio-profile:");

function applyExact(label, find, replace, expected = 1, optional = false, already = null) {
  const n = count(text, find);
  if (n === 0) {
    if ((already && text.includes(already)) || text.includes(replace)) {
      console.log(`[studio-cn] already applied: ${label}`);
      return;
    }
    if (optional && PROFILE_APPLIED) {
      console.log(`[studio-cn] skipped (feature removed by profile): ${label}`);
      return;
    }
    throw new Error(
      `[studio-cn] anchor not found (${label}). Upstream layout changed; re-derive the patch.`,
    );
  }
  if (n !== expected) {
    if (optional && PROFILE_APPLIED && n > 0) {
      console.log(
        `[studio-cn] ${label}: ${n} anchor(s) after profile removal (expected ${expected}); applying remaining`,
      );
    } else {
      throw new Error(
        `[studio-cn] anchor count mismatch (${label}): expected ${expected}, found ${n}. Refusing to guess.`,
      );
    }
  }
  text = replaceAll(text, find, replace);
  changed += n;
  console.log(`[studio-cn] applied: ${label} (${n})`);
}

// Header: Export / Capture.
applyExact(
  "header export label",
  'children:b?"Rendering…":"Export"',
  'children:b?"渲染中…":"导出"',
  1,
  true,
);
applyExact(
  "renders panel export label",
  'children:t?"Rendering…":"Export"',
  'children:t?"渲染中…":"导出"',
);
applyExact(
  "header capture label",
  'children:s?"Capturing…":"Capture"',
  'children:s?"捕获中…":"捕获"',
);
applyExact(
  "header capture aria-label",
  '"aria-label":s?"Capturing frame":"Capture current frame"',
  '"aria-label":s?"正在捕获帧":"捕获当前帧"',
);
applyExact(
  "header capture tooltip",
  'label:s?"Capturing frame…":"Capture current frame"',
  'label:s?"正在捕获帧…":"捕获当前帧"',
);
applyExact(
  "header render/export tooltip status",
  '"A render is already in progress"',
  '"正在渲染"',
  3,
  true,
);
applyExact(
  "header render/export tooltip detail",
  '"Render and export this composition"',
  '"渲染并导出此合成"',
  1,
  true,
);
applyExact(
  "header FFmpeg tooltip",
  '"FFmpeg is not installed. Opens the Renders panel with the install command."',
  '"未安装 FFmpeg。打开渲染面板查看安装命令。"',
  1,
  true,
);

// Renders panel: title, count, resolution, progress, file actions.
applyExact(
  "renders panel title with count",
  "title:st.length>0?`Renders (${st.length})`:void 0",
  "title:st.length>0?`渲染 (${st.length})`:void 0",
);
applyExact(
  "renders count",
  'children:[t.length," render",t.length===1?"":"s"]',
  'children:[t.length," 个渲染"]',
);
applyExact(
  "resolution label Auto",
  'R6e={auto:"Auto"',
  'R6e={auto:"自动"',
);
applyExact(
  "resolution non-integer warning",
  "`${r} (not an integer scale of ${t.width}×${t.height})`",
  "`${r}（不是 ${t.width}×${t.height} 的整数倍）`",
);
applyExact(
  "render progress aria-label",
  '"aria-label":`Render progress: ${e.progress}%`',
  '"aria-label":`渲染进度：${e.progress}%`',
);
applyExact(
  "open rendered file aria-label",
  "`Open ${t.filename} in a new tab`",
  "`在新标签页打开 ${t.filename}`",
);
applyExact(
  "download rendered file aria-label",
  "`Download ${t.filename}`",
  "`下载 ${t.filename}`",
);
applyExact(
  "delete rendered file aria-label",
  "`Delete ${t.filename}`",
  "`删除 ${t.filename}`",
);
applyExact(
  "render stage fallback",
  'children:e.stage||"Rendering"',
  'children:e.stage||"渲染中"',
);
applyExact(
  "FFmpeg recheck",
  'children:n?"Checking…":"Recheck"',
  'children:n?"检查中…":"重新检查"',
);
applyExact(
  "FFmpeg not-found status",
  'children:o?"Still not found":""',
  'children:o?"仍未找到":""',
);
applyExact(
  "FFmpeg fallback title",
  '??"FFmpeg not found"',
  '??"未找到 FFmpeg"',
  2,
);
applyExact(
  "FFmpeg fallback detail",
  '??"FFmpeg is required to encode video."',
  '??"需要 FFmpeg 才能编码视频。"',
);
applyExact(
  "FFmpeg install error suffix",
  "`${t}. Install it with: ${n}`",
  "`${t}。请使用以下命令安装：${n}`",
);
applyExact(
  "FFmpeg install error suffix (no command)",
  "`${t}. Install FFmpeg to export.`",
  "`${t}。请安装 FFmpeg 后再导出。`",
);
applyExact(
  "API error fallback",
  "`Server error (${e.status}). Check the terminal for details.`",
  "`服务器错误（${e.status}）。请查看终端了解详情。`",
);

// Timeline clip accessibility + tooltips.
applyExact(
  "timeline clip aria-label",
  '"aria-label":`${N}, ${z} to ${X} seconds`',
  '"aria-label":`${N}，${z} 至 ${X} 秒`',
);
applyExact(
  "timeline clip title",
  "`${N} • ${z}s to ${X}s`",
  "`${N} • ${z}s 至 ${X}s`",
);
applyExact(
  "timeline composition clip title",
  "`${t.compositionSrc} • Double-click to open`",
  "`${t.compositionSrc} • 双击打开`",
);

// Keyframes / lanes / easing.
applyExact(
  "previous keyframe aria-label",
  "`Previous ${t} keyframe`",
  "`上一个关键帧`",
  2,
);
applyExact(
  "next keyframe aria-label",
  "`Next ${t} keyframe`",
  "`下一个关键帧`",
  2,
);
applyExact(
  "convert to keyframes tooltip",
  "`Convert ${t} to keyframes`",
  "`转换为关键帧`",
  2,
);
applyExact(
  "remove keyframe tooltip",
  "`Remove ${t} keyframe`",
  "`移除关键帧`",
  2,
);
applyExact(
  "add keyframe tooltip",
  "`Add ${t} keyframe`",
  "`添加关键帧`",
  2,
);
applyExact(
  "add/remove keyframe aria-label and title",
  '${p.currentKeyframe?"Remove":"Add"} ${m} keyframe',
  '${p.currentKeyframe?"移除":"添加"} 关键帧',
  2,
);
applyExact(
  "keyframe group aria-label",
  "`${E} keyframes`",
  "`关键帧`",
  1,
);
applyExact(
  "keyframe group accessible text",
  'm," keyframes, ",b," ease controls"',
  'm," 个关键帧，",b," 个缓动控制"',
);
applyExact(
  "property group keyframe aria-label",
  '`${ie.propertyGroup??"Motion"} keyframe at ${K7e(c,u,ie.percentage)}${Ae?` (${Ae} clip)`:""}`',
  "`关键帧：${K7e(c,u,ie.percentage)}`",
);
applyExact(
  "lane toggle aria-label",
  '`${t?"Hide":"Show"} ${e} lanes`',
  '`${t?"隐藏":"显示"} ${e} 轨道`',
);
applyExact(
  "lane toggle tooltip",
  'title:`${t?"Hide":"Show"} lanes`',
  'title:`${t?"隐藏":"显示"} 轨道`',
);
applyExact(
  "easing segment aria-label",
  "`Edit ${r} easing after ${a}`",
  "`编辑 ${r} 缓动（${a} 后）`",
  1,
  false,
  '"aria-label":`${r==="none"?"无缓动":`${r} 缓动`}（${a} 后）`',
);
applyExact(
  "easing segment tooltip",
  "title:`Edit ${r} easing`",
  "title:`编辑 ${r} 缓动`",
  1,
  false,
  'title:`${r==="none"?"无缓动":`${r} 缓动`}`',
);
applyExact(
  "clip group effects aria-label",
  "r?`Open ${e} effects`:`Select ${e}`",
  "r?`打开 ${e} 特效`:`选择 ${e}`",
);
applyExact(
  "clip group effects tooltip",
  'title:r?"Open effects":"Select group"',
  'title:r?"打开特效":"选择分组"',
);

// Timeline toolbar tooltips (dynamic suffix with a shortcut).
applyExact(
  "split tooltip",
  'label:ae?`Split at playhead (${r??Jr("split",u)})`:re?"Move the playhead inside the clip to split":"Select a clip to split"',
  'label:ae?`在播放头处分割（${r??Jr("split",u)}）`:re?"将播放头移到片段内再分割":"选择一个片段以分割"',
);
applyExact(
  "zoom selection tooltip",
  'label:F?`Zoom to selected clips (${Jr("zoomSelection",u)})`:"Select a clip to zoom the timeline"',
  'label:F?`缩放到所选片段（${Jr("zoomSelection",u)}）`:"选择一个片段以缩放时间轴"',
);
applyExact(
  "zoom selection aria-label",
  '"aria-label":F?"Zoom to selected clips":"Select a clip to zoom the timeline"',
  '"aria-label":F?"缩放到所选片段":"选择一个片段以缩放时间轴"',
);
applyExact(
  "thumbnail toggle tooltip",
  'label:C?"Hide thumbnails: labels only":"Show thumbnails: posters stay visible; richer previews appear on interaction"',
  'label:C?"隐藏缩略图：仅显示标签":"显示缩略图：海报保持可见，交互时显示更丰富的预览"',
);
applyExact(
  "thumbnail toggle aria-label",
  '"aria-label":C?"Hide thumbnails: labels only":"Show thumbnails: posters stay visible; richer previews appear on interaction"',
  '"aria-label":C?"隐藏缩略图：仅显示标签":"显示缩略图：海报保持可见，交互时显示更丰富的预览"',
);
applyExact(
  "snapping tooltip",
  'label:h?`Snapping on (${Jr("timelineSnap",u)})`:`Snapping off (${Jr("timelineSnap",u)})`',
  'label:h?`吸附已开启（${Jr("timelineSnap",u)}）`:`吸附已关闭（${Jr("timelineSnap",u)}）`',
);
applyExact(
  "ripple tooltip",
  'label:g?"Ripple on: keeps the main track gapless":"Ripple off: deleting a main-track clip leaves a gap"',
  'label:g?"波纹编辑开启：主轨道保持无缝":"波纹编辑关闭：删除主轨道片段会留下空隙"',
);
applyExact(
  "audio meter tooltip",
  'label:E?"Hide audio meters":"Show audio meters"',
  'label:E?"隐藏音频表":"显示音频表"',
);
applyExact(
  "auto-record tooltip",
  'label:b?"Auto-record manual edits as keyframes (click to turn off)":"Manual edits will not be recorded as keyframes (click to turn on)"',
  'label:b?"将手动编辑自动记录为关键帧（点击关闭）":"手动编辑不会记录为关键帧（点击开启）"',
);
applyExact(
  "timeline tool prefix",
  "`Timeline tool: ${s.label}`",
  "`时间轴工具：${s.label}`",
);
applyExact(
  "timeline tool label Select",
  'label:"Select"',
  'label:"选择"',
);
applyExact(
  "timeline tool label Split",
  'label:"Split"',
  'label:"分割"',
);
applyExact(
  "timeline tools aria-label",
  '"aria-label":"Timeline tools"',
  '"aria-label":"时间轴工具"',
);
applyExact(
  "add beat tooltip",
  'label:P?ee?"Add beat at playhead":"A beat already exists at the playhead":"Add a music track with beat analysis to place beats"',
  'label:P?ee?"在播放头处添加节拍":"播放头处已有节拍":"添加带节拍分析的音乐轨道以放置节拍"',
);
applyExact(
  "restore/maximize aria-label",
  '"aria-label":s?"Restore panel":"Maximize panel"',
  '"aria-label":s?"恢复面板":"最大化面板"',
);
applyExact(
  "context menu copy label",
  'b>1?`Copy ${b} clips`:"Copy"',
  'b>1?`复制 ${b} 个片段`:"复制"',
);

// Inspector-adjacent dynamic strings.
applyExact(
  "localize resize handle aria-label",
  '"aria-label",n==="horizontal"?"Resize columns":"Resize rows"',
  '"aria-label",n==="horizontal"?"调整列宽":"调整行高"',
);
applyExact(
  "lint status",
  't?"Linting…":"Lint"',
  't?"检查中…":"检查"',
);

// Compositions panel render button.
applyExact(
  "composition render tooltip/aria-label",
  "`Render ${k}`",
  "`渲染 ${k}`",
  2,
);

// Render job download tooltip + player controls.
applyExact(
  "render download tooltip",
  'label:m?"Download":"Available when the render finishes"',
  'label:m?"下载":"渲染完成后可用"',
);
applyExact(
  "play/pause label and aria-label",
  'a?"Pause":"Play"',
  'a?"暂停":"播放"',
  2,
);
applyExact(
  "mute/unmute label",
  'l=a?"Unmute audio":"Mute audio"',
  'l=a?"取消静音":"静音"',
);
applyExact(
  "loop playback aria-label",
  '"aria-label":t?"Disable loop playback":"Enable loop playback"',
  '"aria-label":t?"关闭循环播放":"启用循环播放"',
);
applyExact(
  "fullscreen aria-label",
  '"aria-label":t?"Exit fullscreen":"Enter fullscreen"',
  '"aria-label":t?"退出全屏":"进入全屏"',
);
applyExact(
  "fullscreen tooltip",
  "label:t?`Exit fullscreen (${r})`:`Enter fullscreen (${r})`",
  "label:t?`退出全屏（${r}）`:`进入全屏（${r}）`",
);
applyExact(
  "preview volume tooltip",
  "title:`Preview volume: ${o}%`",
  "title:`预览音量：${o}%`",
);
applyExact(
  "snap tooltip",
  'title:o.snapEnabled?`Snap enabled (${Jr("snap",t)})`:`Snap disabled (${Jr("snap",t)})`',
  'title:o.snapEnabled?`吸附已启用（${Jr("snap",t)}）`:`吸附已关闭（${Jr("snap",t)}）`',
);
applyExact(
  "grid tooltip",
  'title:o.gridVisible?`Grid visible (${Jr("grid",t)}). Right-click for spacing options`:`Grid hidden (${Jr("grid",t)}). Right-click for spacing options`',
  'title:o.gridVisible?`网格已显示（${Jr("grid",t)}），右键查看间距选项`:`网格已隐藏（${Jr("grid",t)}），右键查看间距选项`',
);
applyExact(
  "ruler/safe-margins labels",
  '[["rulerVisible","Ruler",ist],["safeMarginsVisible","Safe margins",rOe]]',
  '[["rulerVisible","标尺",ist],["safeMarginsVisible","安全边距",rOe]]',
);
applyExact(
  "ruler/safe-margins tooltip",
  'title:`${E} ${T?"on":"off"}`',
  'title:`${E}${T?"已开启":"已关闭"}`',
);
applyExact(
  "ruler/safe-margins aria-label",
  '"aria-label":`Toggle ${E.toLowerCase()}`',
  '"aria-label":`切换${E}`',
);
applyExact(
  "time/frame display tooltip",
  'label:w==="time"?"Switch to frame display":"Switch to time display"',
  'label:w==="time"?"切换到帧显示":"切换到时间显示"',
);
applyExact(
  "linked selection tooltip",
  'label:e?"Linked Selection on: a click selects both halves (⌥-click for one)":"Linked Selection off: a click selects one clip"',
  'label:e?"链接选择开启：单击同时选中两半（Alt 单击仅选一半）":"链接选择关闭：单击仅选一个片段"',
);
applyExact(
  "element visibility label",
  'Ce=_e?"Show element":"Hide element"',
  'Ce=_e?"显示元素":"隐藏元素"',
);
applyExact(
  "copy element info tooltip (AI agent)",
  'title:o?"Copied!":"Copy element info for any AI agent"',
  'title:o?"已复制！":"复制元素信息供任意 AI Agent 使用"',
);
applyExact(
  "copy element info tooltip (clipboard)",
  'title:t?"Copied!":"Copy element info to clipboard"',
  'title:t?"已复制！":"复制元素信息到剪贴板"',
);

// Keyframe / motion-path toolbar tooltips. These are ternaries with a
// shortcut suffix, so they need exact anchors rather than display keys.
applyExact(
  "motion path endpoints tooltip",
  '"Motion path endpoints cannot be removed"',
  '"无法移除运动路径端点"',
);
applyExact(
  "motion path endpoint aria-label",
  '"Motion path endpoint"',
  '"运动路径端点"',
);
applyExact(
  "remove motion path waypoint aria-label",
  '"Remove motion path waypoint"',
  '"移除运动路径点"',
);
applyExact(
  "extend motion path aria-label",
  '"Extend motion path to playhead"',
  '"延长运动路径到播放头"',
);
applyExact(
  "add motion path waypoint aria-label",
  '"Add motion path waypoint"',
  '"添加运动路径点"',
);
applyExact(
  "remove keyframe aria-label",
  '"Remove keyframe at playhead"',
  '"在播放头处移除关键帧"',
);
applyExact(
  "add keyframe aria-label",
  '"Add keyframe at playhead"',
  '"在播放头处添加关键帧"',
);
applyExact(
  "select animated element tooltip",
  '"Select an animated element to add keyframes"',
  '"选择一个已添加动画的元素以添加关键帧"',
);
applyExact(
  "extend motion path tooltip",
  "`Extend motion path to playhead (${d})`",
  "`延长运动路径到播放头（${d}）`",
);
applyExact(
  "remove waypoint tooltip",
  "`Remove waypoint from motion path (${d})`",
  "`从运动路径移除路径点（${d}）`",
);
applyExact(
  "add waypoint tooltip",
  "`Add waypoint to motion path (${d})`",
  "`向运动路径添加路径点（${d}）`",
);
applyExact(
  "remove keyframe tooltip",
  "`Remove keyframe at playhead (${d})`",
  "`在播放头处移除关键帧（${d}）`",
);
applyExact(
  "add keyframe extends tooltip",
  "`Add keyframe at playhead, extends animation (${d})`",
  "`在播放头处添加关键帧并延长动画（${d}）`",
);
applyExact(
  "add keyframe tooltip",
  "`Add keyframe at playhead (${d})`",
  "`在播放头处添加关键帧（${d}）`",
);
applyExact(
  "add keyframe generic tooltip",
  "`Add keyframe (${d})`",
  "`添加关键帧（${d}）`",
);

// Property-group labels, track toggles, zoom label, theme, undo/redo,
// composition actions, lint badge and live-region announcements.
applyExact(
  "property group label",
  'function KZt(e,t){var r,i;if(e==="visual"&&("opacity"in t||"autoAlpha"in t))return"Opacity";if(e!=="other")return`${((r=e[0])==null?void 0:r.toUpperCase())??""}${e.slice(1)}`;const n=Object.keys(t)[0];return n?`${((i=n[0])==null?void 0:i.toUpperCase())??""}${n.slice(1)}`:"Other"}',
  'function KZt(e,t){var r,i;if(e==="visual"&&("opacity"in t||"autoAlpha"in t))return"不透明度";if(e!=="other"){const a={visual:"视觉",position:"位置",scale:"缩放",size:"尺寸",rotation:"旋转"}[e];return a??`${((r=e[0])==null?void 0:r.toUpperCase())??""}${e.slice(1)}`}const n=Object.keys(t)[0];return n?`${((i=n[0])==null?void 0:i.toUpperCase())??""}${n.slice(1)}`:"其他"}',
);
applyExact(
  "property group sr-only rowheader",
  'role:"rowheader","aria-colindex":1,"aria-owns":VD(s,p.id,"header"),children:g})',
  'role:"rowheader","aria-colindex":1,"aria-owns":VD(s,p.id,"header"),children:g==="visual"?"视觉":g==="audio"?"音频":g})',
);
applyExact(
  "track hide/show verb",
  'function Fk(e,t){return e?t?"Unmute":"Mute":t?"Show":"Hide"}',
  'function Fk(e,t){return e?t?"取消静音":"静音":t?"显示":"隐藏"}',
);
applyExact(
  "track hide/show label",
  'const s=cL(n),o=`${Fk(r,e)} track${s}`',
  'const s=cL(n),o=`${Fk(r,e)}轨道${s}`',
);
applyExact(
  "keyframe after/before clip tooltip",
  'title:`${q9t(ie.percentage)}%${Ae?` · ${Ae} clip`:""}`',
  'title:`${q9t(ie.percentage)}%${Ae?` · ${Ae==="after"?"之后":"之前"}片段`:""}`',
);
applyExact(
  "canvas/timeline zoom Fit label",
  '?"Fit":',
  '?"适应":',
  3,
);
applyExact(
  "theme toggle label",
  't=`Switch to ${e?"light":"dark"} theme`',
  't=`切换到${e?"浅色":"深色"}主题`',
);
applyExact(
  "undo/redo label",
  'r=e==="undo"?"Undo":"Redo"',
  'r=e==="undo"?"撤销":"重做"',
);
applyExact(
  "open composition aria-label",
  "`Open composition ${k}`",
  "`打开合成 ${k}`",
);
applyExact(
  "add composition to timeline tooltip",
  "`Add ${k} to timeline at playhead`",
  "`在播放头处将 ${k} 添加到时间轴`",
  2,
);
applyExact(
  "lint badge sr-only text",
  'children:r?" lint findings, including errors":" lint findings, warnings only"',
  'children:r?" 个检查问题（含错误）":" 个检查问题（仅警告）"',
);
applyExact(
  "live region: panel opened",
  "panelOpened:e=>`${e} opened`",
  "panelOpened:e=>`${e} 已打开`",
);
applyExact(
  "live region: panel closed",
  "panelClosed:e=>`${e} closed`",
  "panelClosed:e=>`${e} 已关闭`",
);
applyExact(
  "live region: group maximized",
  "groupMaximized:e=>`${e} maximized`",
  "groupMaximized:e=>`${e} 已最大化`",
);
applyExact(
  "live region: group restored",
  "groupRestored:e=>`${e} restored`",
  "groupRestored:e=>`${e} 已恢复`",
);
applyExact(
  "live region: group floated",
  "groupFloated:e=>`${e} floated`",
  "groupFloated:e=>`${e} 已浮动`",
);
applyExact(
  "live region: group docked",
  "groupDocked:e=>`${e} docked`",
  "groupDocked:e=>`${e} 已停靠`",
);
applyExact(
  "live region: group popped out",
  "groupPoppedOut:e=>`${e} opened in a new window`",
  "groupPoppedOut:e=>`${e} 已在新窗口打开`",
);
applyExact(
  "live region: close tab",
  "closeTab:e=>`Close ${e}`",
  "closeTab:e=>`关闭 ${e}`",
);
applyExact(
  "live region: close tab plain",
  'closeTabPlain:()=>"Close"',
  'closeTabPlain:()=>"关闭"',
);
applyExact(
  "composition navigation aria-label",
  '"aria-label":"Composition navigation"',
  '"aria-label":"合成导航"',
);
applyExact(
  "easing name none (aria-label)",
  '"aria-label":`编辑 ${r} 缓动（${a} 后）`',
  '"aria-label":`${r==="none"?"无缓动":`${r} 缓动`}（${a} 后）`',
);
applyExact(
  "easing name none (tooltip)",
  "title:`编辑 ${r} 缓动`",
  "title:`${r===\"none\"?\"无缓动\":`${r} 缓动`}`",
);

// ---------------------------------------------------------------------------
// 3. Bare UI strings that are not behind a display key. Keep this list short
//    and explicit: every entry is checked for a single hit; anything repeated
//    is reported instead of blindly rewritten.
// ---------------------------------------------------------------------------
const BARE = [
  "Drop media here",
  "Record a gesture",
  "Describe a change to the agent",
  "No effects",
  "Scroll or use Arrow keys to adjust",
  "GIF loop count (0 = forever, max 65535)",
];

for (const en of BARE) {
  const cn = TEXT[en];
  if (!cn) throw new Error(`[studio-cn] missing map entry for bare string: ${en}`);
  const find = quote(en);
  const replace = quote(cn);
  const n = count(text, find);
  if (n === 1) {
    text = replaceAll(text, find, replace);
    changed += 1;
    console.log(`[studio-cn] applied bare: ${en}`);
  } else if (n === 0 && text.includes(replace)) {
    console.log(`[studio-cn] already applied bare: ${en}`);
  } else {
    console.warn(
      `[studio-cn] skipped bare (${n} hit(s), expected 1): ${en} — left as-is`,
    );
  }
}

if (changed > 0) fs.writeFileSync(bundle, text);

console.log(
  `[studio-cn] ${changed} replacement(s) -> ${path.relative(process.cwd(), bundle)}`,
);

// Map entries with no static anchor are usually runtime composites (e.g.
// `${n} lint findings`). Keep them visible in the log; the live scan decides
// whether they still need a template edit.
if (displayLiterals > 0 && displayMissing.length > 0) {
  console.log(
    `[studio-cn] no static display anchor (${displayMissing.length}): ${displayMissing.join(" | ")}`,
  );
}

// ---------------------------------------------------------------------------
// 4. index.html: remove the old runtime <script> injection and set lang/title
//    directly. No script is injected any more.
// ---------------------------------------------------------------------------
const originalHtml = fs.readFileSync(htmlPath, "utf8");
let html = originalHtml;
const START = "<!-- hyperframes-studio-zh -->";
const END = "<!-- /hyperframes-studio-zh -->";

if (html.includes(START)) {
  const start = html.indexOf(START);
  const end = html.indexOf(END, start);
  if (end < 0) {
    throw new Error("[studio-cn] index.html has the zh start marker but no end marker");
  }
  html = html.slice(0, start).trimEnd() + html.slice(end + END.length);
  console.log("[studio-cn] removed runtime zh <script> block");
}

if (!html.includes('<html lang="zh-CN">')) {
  if (count(html, "<html lang=") !== 1) {
    throw new Error("[studio-cn] index.html has no single <html lang> attribute");
  }
  html = html.replace(/<html lang="[^"]*">/, '<html lang="zh-CN">');
  console.log("[studio-cn] set <html lang=\"zh-CN\">");
}

if (!html.includes("<title>HyperFrames Studio 中文</title>")) {
  if (count(html, "<title>") !== 1 || count(html, "</title>") !== 1) {
    throw new Error("[studio-cn] index.html has no single <title> element");
  }
  html = html.replace(/<title>[^<]*<\/title>/, "<title>HyperFrames Studio 中文</title>");
  console.log("[studio-cn] set <title>HyperFrames Studio 中文</title>");
}

if (html !== originalHtml) {
  fs.writeFileSync(htmlPath, html);
  console.log(`[studio-cn] index.html -> ${path.relative(process.cwd(), htmlPath)}`);
} else {
  console.log("[studio-cn] index.html already applied");
}