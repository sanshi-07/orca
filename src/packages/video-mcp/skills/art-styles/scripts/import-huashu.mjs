#!/usr/bin/env node
/**
 * import-huashu.mjs — build the orca-agent art-styles registry from a local
 * huashu-design checkout (pinned v3.5.0).
 *
 * Dev-time only. It reads references/design-styles.md, copies/compresses the
 * style specimens, and writes:
 *   <pkg>/assets/presets/registry.json
 *   <pkg>/assets/presets/specimens/<category>/<id>.{html,jpg}
 *   <pkg>/assets/presets/LICENSE.huashu-design.txt
 *   <pkg>/skills/art-styles/references/styles-<category>.md
 *
 * Usage:
 *   node import-huashu.mjs --src /path/to/huashu-design [--no-images] [--force]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PKG_ROOT = path.resolve(SKILL_DIR, "..", "..");
const PRESETS = path.join(PKG_ROOT, "assets", "presets");
const SPECIMENS = path.join(PRESETS, "specimens");
const REFERENCES = path.join(SKILL_DIR, "references");

const UPSTREAM = {
  repo: "alchaincyf/huashu-design",
  version: "3.5.0",
  license: "MIT",
  designStyles: "references/design-styles.md",
  specimens: "assets/style-specimens",
};

const CATEGORIES = [
  { key: "web", heading: "网页风格库", label: "网页", videoFit: "core" },
  { key: "ppt", heading: "PPT风格库", label: "PPT/演示", videoFit: "core" },
  { key: "info", heading: "信息图风格库", label: "信息图/数据", videoFit: "core" },
  { key: "app", heading: "App风格库", label: "App/移动端", videoFit: "optional" },
  { key: "east", heading: "中文与东亚设计", label: "中文与东亚", videoFit: "core" },
  { key: "xhs", heading: "小红书图文", label: "小红书/竖版", videoFit: "core" },
];

const TEMP_LABEL = { bold: "大胆", neutral: "中性", quiet: "安静" };
const EXTRA_KEYWORDS = {
  "hs-web-02": ["撞色", "潮流", "信息流"],
  "hs-web-07": ["赛博", "太空", "未来"],
  "hs-web-08": ["赛博", "音乐", "暗色"],
  "hs-web-13": ["赛博", "科技", "发光"],
  "hs-web-16": ["赛博", "科技", "终端"],
  "hs-ppt-10": ["赛博", "暗色", "终端"],
  "hs-app-01": ["赛博", "硬件", "工业"],
  "hs-info-13": ["赛博", "思辨", "科技"],
  "hs-east-08": ["东方", "信息图", "曼荼罗"],
};
// 已淘汰的风格：上游仍会导出，但不再进入 registry（删了就不要再被 re-import 复活）
const DROPPED = {
  "hs-web-05": "hs-web-10",
  "hs-web-09": "hs-web-04",
  "hs-web-11": "hs-web-13",
  "hs-web-14": "hs-ppt-04",
  "hs-app-08": "hs-app-05",
  "hs-ppt-10": "hs-web-16",
  "hs-ppt-01": "hs-web-06",
};
const LEGACY = {
  P01: ["hs-web-19", "hs-ppt-16"],
  P02: ["hs-web-13", "hs-web-16"],
  P03: ["hs-web-12", "hs-ppt-17"],
  P04: ["hs-web-01", "hs-web-02", "hs-web-17"],
  P05: ["hs-web-08"],
  P06: ["hs-info-09", "hs-ppt-19", "hs-info-20"],
  P07: ["hs-web-04"],
  P08: ["hs-web-16"],
  P09: ["hs-web-19"],
  P10: ["hs-web-16"],
  P11: ["hs-web-13", "hs-app-02"],
  P12: ["hs-ppt-18"],
  P13: ["hs-info-02", "hs-info-06"],
  P14: ["hs-web-04", "hs-app-03"],
  P15: ["hs-info-05", "hs-info-13"],
  P16: ["hs-ppt-09", "hs-web-13"],
};

const LEXICON = [
  ["极简", ["极简", "简约", "留白", "minimal", "swiss", "monochrome", "clean"]],
  ["瑞士", ["瑞士", "swiss", "grid", "网格"]],
  ["粗野", ["粗野", "brutal", "brutalism"]],
  ["赛博", ["赛博", "cyber", "neon", "霓虹", "futur"]],
  ["暗色", ["暗色", "dark", "深色", "black", "黑底"]],
  ["数据", ["数据", "data", "chart", "图表", "统计", "metric", "kpi"]],
  ["信息图", ["信息图", "infographic", "图解"]],
  ["复古", ["复古", "retro", "vintage", "怀旧", "y2k", "80s", "90s"]],
  ["像素", ["像素", "pixel", "8bit", "8-bit", "scanline"]],
  ["终端", ["终端", "terminal", "tui", "命令行", "mono", "等宽"]],
  ["毛玻璃", ["毛玻璃", "玻璃", "glass", "blur", "frosted"]],
  ["手绘", ["手绘", "sketch", "draw", "涂鸦", "doodle", "hand"]],
  ["蓝图", ["蓝图", "blueprint", "工程", "technical", "schema"]],
  ["Bento", ["bento", "便当", "网格卡片"]],
  ["大字", ["大字", "巨字", "headline", "big-type", "billboard", "type-as-hero"]],
  ["渐变", ["渐变", "gradient", "fluid"]],
  ["3D", ["3d", "立体", "inflated", "clay"]],
  ["糖果", ["糖果", "candy", "playful", "可爱", "cute", "friendly"]],
  ["编辑", ["编辑", "editorial", "杂志", "magazine", "报纸", "newspaper"]],
  ["电影", ["电影", "cinematic", "film", "颗粒", "grain"]],
  ["地图", ["地图", "map", "cartograph", "transit"]],
  ["科学", ["科学", "scientific", "期刊", "journal", "图版"]],
  ["中文", ["中文", "汉字", "hanzi", "chinese", "宋体", "宋刻", "民国"]],
  ["日式", ["日式", "japan", "japanese", "和风", "原研哉", "kenya hara", "杉浦", "田中"]],
  ["小红书", ["小红书", "xhs", "封面", "竖图"]],
  ["App", ["app", "ios", "mobile", "移动端"]],
  ["PPT", ["ppt", "deck", "幻灯片", "演示", "slide"]],
  ["科技", ["科技", "tech", "ai", "saas", "startup", "developer"]],
  ["金融", ["金融", "fintech", "finance", "财报", "研报"]],
  ["时尚", ["时尚", "fashion", "luxury", "时装"]],
  ["建筑", ["建筑", "architecture", "bauhaus", "包豪斯"]],
  ["东方", ["国潮", "东方", "east", "传统"]],
  ["音乐", ["音乐", "sound", "audio", "声波", "music"]],
  ["游戏", ["游戏", "game", "gaming", "arcade"]],
  ["学术", ["学术", "academic", "research", "论文"]],
  ["极繁", ["极繁", "maximal", "maximalism", "拼贴", "collage", "memphis", "孟菲斯"]],
  ["街头", ["街头", "street", "hk", "香港"]],
  ["印刷", ["印刷", "print", "printmaking", "油墨", "riso"]],
  ["健康", ["健康", "health", "medical", "医疗"]],
  ["户外", ["户外", "outdoor", "topo", "地形"]],
  ["相机", ["相机", "camera", "photo"]],
  ["线性", ["linear", "vercel", "geist"]],
  ["书籍", ["书籍", "书装", "bookcraft", "book design", "书衣"]],
  ["海报", ["海报", "poster"]],
  ["年报", ["年报", "annual report"]],
  ["卡片", ["卡片", "card", "集换"]],
  ["排版", ["排印", "排版", "typography"]],
];

const args = parseArgs(process.argv.slice(2));
if (!args.src) {
  console.error("usage: node import-huashu.mjs --src <huashu-design dir> [--no-images] [--force]");
  process.exit(2);
}
const SRC = path.resolve(args.src);
const noImages = Boolean(args["no-images"]);
const force = Boolean(args.force);

const stylesMdPath = path.join(SRC, UPSTREAM.designStyles);
if (!fs.existsSync(stylesMdPath)) {
  console.error(`missing ${stylesMdPath}`);
  process.exit(2);
}
const stylesMd = fs.readFileSync(stylesMdPath, "utf8");

const entries = parseStyles(stylesMd);
if (entries.length !== 92) {
  console.error(`expected 92 styles, parsed ${entries.length}`);
  process.exit(1);
}

fs.mkdirSync(PRESETS, { recursive: true });
fs.mkdirSync(SPECIMENS, { recursive: true });
fs.mkdirSync(REFERENCES, { recursive: true });

copyLicense();
const compiled = entries.map((entry) => compileStyle(entry)).filter((s) => !DROPPED[s.id]);
const local = localStyles();
const all = [...compiled, ...local];

for (const style of all) {
  if (style.legacy.length) continue;
  for (const [alias, ids] of Object.entries(LEGACY)) {
    if (ids.includes(style.id)) style.legacy.push(alias);
  }
}
for (const style of compiled) {
  materializeSpecimen(style);
}

const registry = {
  schema: 1,
  generated_by: "skills/art-styles/scripts/import-huashu.mjs",
  source: {
    repo: UPSTREAM.repo,
    version: UPSTREAM.version,
    license: UPSTREAM.license,
    imported_at: new Date().toISOString().slice(0, 10),
    upstream_file: UPSTREAM.designStyles,
    upstream_sha256: crypto.createHash("sha256").update(stylesMd).digest("hex"),
  },
  categories: CATEGORIES.map((c) => ({
    key: c.key,
    label: c.label,
    videoFit: c.videoFit,
    count: all.filter((s) => s.category === c.key).length,
    table: tablePath(c.key),
    sheet: `assets/presets/specimens/sheet-${c.key}.jpg`,
  })),
  styles: all,
};
fs.writeFileSync(path.join(PRESETS, "registry.json"), JSON.stringify(registry, null, 2) + "\n", "utf8");
writeTables(all);
copySheets();
console.log(`registry: ${all.length} styles (${compiled.length} upstream + ${local.length} local)`);
console.log(`specimens: ${SPECIMENS}`);
console.log(`tables: ${REFERENCES}`);

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

function parseStyles(markdown) {
  const out = [];
  let category = null;
  let current = null;
  let lastField = null;
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (line.startsWith("## ")) {
      if (current) out.push(current);
      const match = CATEGORIES.find((c) => line.includes(c.heading));
      category = match ? match.key : null;
      current = null;
      lastField = null;
      continue;
    }
    if (!category) continue;
    const entryMatch = /^\*\*(.+?)\*\*\s*`([^`]+)`/.exec(line);
    if (entryMatch) {
      if (current) out.push(current);
      current = { category, title: entryMatch[1].trim(), rating: entryMatch[2].trim(), fields: {} };
      lastField = null;
      continue;
    }
    if (!current) continue;
    const fieldMatch = /^[-*]\s*([^:：]{1,12})[:：]\s*(.*)$/.exec(line);
    if (fieldMatch) {
      const key = fieldMatch[1].trim();
      current.fields[key] = fieldMatch[2].trim();
      lastField = key;
      continue;
    }
    if (line && lastField && !/^#|^>|^---|^\|/.test(line)) {
      current.fields[lastField] += ` ${line.trim()}`;
    }
  }
  if (current) out.push(current);
  return out;
}

function compileStyle(entry) {
  const preview = String(entry.fields["样张"] || "").trim();
  const fileName = path.basename(preview, path.extname(preview));
  const seq = (fileName.match(/^(\d+)/) || [])[1] || "00";
  const id = `hs-${entry.category}-${seq}`;
  const name = splitName(entry.title);
  const temperature = /大胆/.test(entry.rating) ? "bold" : /安静/.test(entry.rating) ? "quiet" : "neutral";
  const fidelity = Number((entry.rating.match(/还原\s*(\d+)%/) || [])[1] || 0);
  const dna = entry.fields["视觉DNA"] || "";
  const fit = entry.fields["适配"] || "";
  const html = entry.fields["HTML实现"] || "";
  const reference = entry.fields["参考"] || "";
  const typeRaw = entry.fields["字体"] || "";
  const text = `${entry.title} ${reference} ${fit} ${dna} ${html} ${typeRaw}`;
  // HTML 实现说明常拿别的风格作对比（“与暗色画廊区分在… 白”），
  // 不作为关键词来源，避免把对立风格的词吸进来。
  const keywordText = `${entry.title} ${reference} ${fit} ${dna} ${typeRaw}`;

  return {
    id,
    legacy: [],
    name,
    category: entry.category,
    temperature,
    fidelity,
    keywords: keywordsFor(name, entry.title, keywordText, entry.category, temperature, id),
    videoFit: CATEGORIES.find((c) => c.key === entry.category)?.videoFit ?? "optional",
    origin: {
      repo: UPSTREAM.repo,
      version: UPSTREAM.version,
      license: UPSTREAM.license,
      path: `${UPSTREAM.specimens}/${entry.category}/${fileName}.html`,
    },
    specimen: {
      preview: `assets/presets/specimens/${entry.category}/${id}.jpg`,
      html: `assets/presets/specimens/${entry.category}/${id}.html`,
      source_preview: preview,
    },
    constraints: constraintsFor(entry.category, temperature, fidelity, text),
    palette: { anchors: paletteFor(text), protocol: "derive-oklch" },
    type: { raw: typeRaw, families: familiesFor(typeRaw) },
    video: videoFor(entry.category, temperature),
    audio: audioFor(entry.category, temperature, text),
    render: renderFor(fidelity),
    source: {
      reference,
      fit,
      dna,
      html,
      note: entry.fields["注意"] || "",
      rating: entry.rating,
    },
  };
}

function splitName(title) {
  const raw = title.trim();
  let text = raw;
  let desc = "";
  const paren = /^(.*?)[（(]\s*([^（）()]+)\s*[）)]\s*$/.exec(text);
  if (paren && /[一-鿿]/.test(paren[2]) && paren[1].trim()) {
    desc = paren[2].trim();
    text = paren[1].trim();
  }
  if (/\s+\/\s+/.test(text)) {
    const [zh, ...rest] = text.split(/\s+\/\s+/);
    return { zh: zh.trim(), en: rest.join(" / ").trim(), desc, raw };
  }
  const mixed = /^([\s\S]*?[一-鿿][\s\S]*?)\s+([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ0-9&'’.\-: ]+)$/.exec(text);
  if (mixed && !/[一-鿿]/.test(mixed[2])) {
    return { zh: mixed[1].trim(), en: mixed[2].trim(), desc, raw };
  }
  if (!/[一-鿿]/.test(text)) return { zh: "", en: text, desc, raw };
  return { zh: text, en: "", desc, raw };
}

function containsTerm(text, term) {
  if (/[A-Za-z]/.test(term)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
  }
  return text.includes(term);
}

function keywordsFor(name, titleText, bodyText, category, temperature, id) {
  const matchKeys = (text) => {
    const keys = new Set();
    for (const [key, terms] of LEXICON) {
      if (terms.some((term) => containsTerm(text, term))) keys.add(key);
    }
    return keys;
  };
  const titleKeys = matchKeys(titleText);
  const bodyKeys = matchKeys(bodyText);
  const cat = CATEGORIES.find((c) => c.key === category);
  if (cat) {
    titleKeys.add(cat.label);
    titleKeys.add(category);
  }
  titleKeys.add(temperature === "bold" ? "大胆" : temperature === "quiet" ? "安静" : "中性");
  if (name.zh) titleKeys.add(name.zh);
  if (name.en) {
    for (const word of name.en.toLowerCase().split(/[^a-z0-9]+/)) {
      if (word.length >= 3) titleKeys.add(word);
    }
  }
  for (const extra of EXTRA_KEYWORDS[id] || []) titleKeys.add(extra);
  return [...titleKeys, ...[...bodyKeys].filter((key) => !titleKeys.has(key))]
    .filter(Boolean)
    .slice(0, 24);
}

function constraintsFor(category, temperature, fidelity, text) {
  const must = new Set([
    "标题≥60px / 正文≥20px / 标签≥16px",
    "字体本地 woff2；远程字体先下载，过 mcp__orca_video__hf_verify",
    "动效确定性：禁 repeat:-1 / Math.random() / hover 触发",
  ]);
  const forbid = new Set([
    "hover / click / scroll 触发",
    "远程字体 / 远程图片",
    "Math.random() / Date.now()",
    "repeat:-1",
  ]);
  if (fidelity < 85) must.add(`还原度 ${fidelity}%：降级处必须在交付说明中标注`);
  if (fidelity < 70) must.add("材质/光影按纯色块降级，不假装原版质感");
  if (category === "info") must.add("图表不依赖 hover/tooltip；关键数值直接标注");
  if (category === "xhs") must.add("3:4 竖版；正文≥42px / 标签≥32px；封面首图独立成立");
  if (category === "east") must.add("中文排印优先：思源宋/黑本地化，竖排与断行按内容决定");
  if (category === "app") must.add("移动端安全区；9:16 优先，控件不贴边");
  if (temperature === "bold") must.add("大胆款：一个画面只保留一处 120% 精致，其余克制");
  if (temperature === "quiet") must.add("安静款：留白与 hold 是主体，不要用动效填满");
  if (/像素|pixel|8bit/.test(text)) must.add("像素风：缓动改 steps()，点阵字体本地内嵌");
  if (/终端|terminal|命令行/.test(text)) must.add("终端风：等宽字体；日志逐行 stagger");
  return { must: [...must], forbid: [...forbid] };
}

function paletteFor(text) {
  const found = String(text).match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  const valid = found.filter((hex) => [4, 5, 7, 9].includes(hex.length));
  return [...new Set(valid.map((hex) => hex.toUpperCase()))].slice(0, 8);
}

function familiesFor(raw) {
  const cleaned = String(raw).replace(/[（(][^）)]*[）)]/g, " ");
  const parts = cleaned.split(/[+＋、，,/／；;|]/).map((part) => part.trim());
  const out = [];
  for (let part of parts) {
    part = part.split("替代")[0].trim();
    if (!part) continue;
    if (/[A-Za-zÀ-ÿ]/.test(part)) {
      const latin = part.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 .&'’\-]*/g) || [];
      part = latin.join(" ").replace(/\s+/g, " ").trim();
    }
    if (!part || part.length > 40) continue;
    if (!out.includes(part)) out.push(part);
  }
  return out.slice(0, 6);
}

function videoFor(category, temperature) {
  const base = {
    bold: {
      motion: ["mask wipe", "scale push", "hard cut"],
      easing: ["power3.out", "expo.out"],
      cutEverySec: 1.8,
      maxCharsPerFrame: 18,
    },
    neutral: {
      motion: ["slide reveal", "stagger fade", "subtle parallax"],
      easing: ["power2.out"],
      cutEverySec: 2.8,
      maxCharsPerFrame: 26,
    },
    quiet: {
      motion: ["slow fade", "hold", "drift"],
      easing: ["sine.inOut"],
      cutEverySec: 4.0,
      maxCharsPerFrame: 34,
    },
  }[temperature];
  const motion = [...base.motion];
  if (category === "info") motion.unshift("chart grow", "line draw", "counter roll");
  if (category === "east") motion.unshift("ink wipe", "vertical type reveal");
  if (category === "xhs") motion.unshift("card slide", "cover hold");
  const frames = category === "xhs"
    ? ["9:16", "3:4"]
    : category === "app"
      ? ["9:16", "16:9"]
      : ["16:9", "9:16"];
  return {
    frames,
    safeArea: 0.9,
    maxCharsPerFrame: base.maxCharsPerFrame,
    motion: [...new Set(motion)].slice(0, 5),
    easing: base.easing,
    cutEverySec: base.cutEverySec,
    captions: "bottom-safe",
  };
}

function audioFor(category, temperature, text) {
  const sfx = [];
  const add = (...names) => names.forEach((name) => { if (!sfx.includes(name)) sfx.push(name); });
  if (temperature === "bold") add("impact-bass-1", "whoosh-short", "riser");
  else if (temperature === "quiet") add("click-soft", "chime");
  else add("whoosh", "pop", "click-soft");
  if (category === "info") add("ping");
  if (/终端|terminal|命令行|等宽/.test(text)) add("key-press", "typing");
  if (/像素|游戏|game|pixel/.test(text)) add("glitch-1", "pop");
  if (/玻璃|glass|neon|光/.test(text)) add("sparkle");
  return {
    sfx,
    bgm: temperature === "bold" ? "propulsive" : temperature === "quiet" ? "ambient" : "steady",
  };
}

function renderFor(fidelity) {
  if (fidelity >= 90) return { risk: "low", notes: [] };
  if (fidelity >= 75) return { risk: "medium", notes: [`上游还原度 ${fidelity}%，个别细节需降级`] };
  return { risk: "high", notes: [`上游还原度 ${fidelity}%，纯色块/简化实现，必须在交付中标注`] };
}

function localStyles() {
  // local 分区（胶片电影 / 怀旧桌面 / 经典 Mac / 新拟态）已于 2026-12 淘汰，不再注入。
  return [];
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

function materializeSpecimen(style) {
  const srcBase = path.join(SRC, "assets", "style-specimens", style.category,
    path.basename(style.specimen.source_preview, ".jpg"));
  const destDir = path.join(SPECIMENS, style.category);
  fs.mkdirSync(destDir, { recursive: true });
  const srcHtml = `${srcBase}.html`;
  const destHtml = path.join(PKG_ROOT, style.specimen.html);
  if (fs.existsSync(srcHtml)) fs.copyFileSync(srcHtml, destHtml);
  else if (force) console.warn("missing html:", srcHtml);

  const srcJpg = `${srcBase}.jpg`;
  const destJpg = path.join(PKG_ROOT, style.specimen.preview);
  if (noImages) return;
  if (!fs.existsSync(srcJpg)) {
    if (force) console.warn("missing jpg:", srcJpg);
    return;
  }
  if (!force && fs.existsSync(destJpg) && fs.statSync(destJpg).size > 0) return;
  const ok = compressImage(srcJpg, destJpg);
  if (!ok) fs.copyFileSync(srcJpg, destJpg);
}

function compressImage(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const result = spawnSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", src,
    "-vf", "scale=800:800:force_original_aspect_ratio=decrease:flags=lanczos",
    "-q:v", "5", dest,
  ], { stdio: "ignore" });
  return result.status === 0 && fs.existsSync(dest);
}

function copySheets() {
  const srcDir = path.join(SRC, "assets", "style-specimens");
  if (!fs.existsSync(srcDir)) return;
  for (const file of fs.readdirSync(srcDir)) {
    if (!/^sheet-.*\.jpg$/.test(file) || file === "sheet-paradigm.jpg") continue;
    const dest = path.join(SPECIMENS, file);
    if (!noImages && compressImage(path.join(srcDir, file), dest)) continue;
    fs.copyFileSync(path.join(srcDir, file), dest);
  }
  const kit = path.join(srcDir, "xhs", "_kit");
  if (fs.existsSync(kit)) {
    fs.cpSync(kit, path.join(SPECIMENS, "xhs", "_kit"), { recursive: true, force: true });
  }
}

function copyLicense() {
  const license = fs.readFileSync(path.join(SRC, "LICENSE"), "utf8");
  const text = [
    "huashu-design — https://github.com/alchaincyf/huashu-design",
    `Pinned version: ${UPSTREAM.version}`,
    "Used as upstream content for the orca-agent art-styles style library.",
    "Each registry entry records its origin path; specimen HTML/JPG files are",
    "copied and resized (JPG long edge 960).",
    "",
    license,
  ].join("\n");
  fs.writeFileSync(path.join(PRESETS, "LICENSE.huashu-design.txt"), text, "utf8");
}

function tablePath(category) {
  return `references/styles-${category}.md`;
}

function writeTables(styles) {
  for (const category of CATEGORIES.map((c) => c.key)) {
    const list = styles.filter((s) => s.category === category);
    if (!list.length) continue;
    const label = category === "local" ? "自定义保留" : CATEGORIES.find((c) => c.key === category).label;
    const lines = [
      `# ${label}风格（${list.length}）`,
      "",
      "> 先看样张再动手；完整字段用 `node --no-warnings \"$AS/scripts/style.mjs\" get <id>`。",
      "",
      "| ID | 名称 | 关键词 | 温度 | 还原 | 样张 |",
      "|---|---|---|---|---|---|",
    ];
    for (const style of list) {
      const name = [style.name.zh, style.name.en].filter(Boolean).join(" / ").slice(0, 52);
      const keys = style.keywords.slice(0, 4).join("·");
      const preview = style.specimen.preview
        ? `[图](../../../${style.specimen.preview})`
        : "—";
      lines.push(`| ${style.id} | ${name} | ${keys} | ${TEMP_LABEL[style.temperature]} | ${style.fidelity}% | ${preview} |`);
    }
    lines.push("");
    const file = path.join(REFERENCES, `styles-${category}.md`);
    fs.writeFileSync(file, lines.join("\n"), "utf8");
    const size = fs.statSync(file).size;
    console.log(`table ${path.relative(PKG_ROOT, file)}: ${fs.readFileSync(file, "utf8").length} chars`);
    if (size > 20000) console.warn("  (large)");
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    if (key === "no-images" || key === "force") out[key] = true;
    else out[key] = argv[++i];
  }
  return out;
}