#!/usr/bin/env node
/**
 * style.mjs — deterministic access to the video style registry.
 *
 * Commands: search / shortlist / compare / collide / brief / get / list / validate / export
 * stdout is one JSON document. Exit codes: 0 ok, 2 bad input, 1 runtime or
 * `validate --strict` finding problems. No network, no model calls.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRESETS_TRIED = [
  process.env.ART_STYLES_PRESETS && path.resolve(process.env.ART_STYLES_PRESETS),
  path.resolve(SKILL_DIR, "..", "..", "assets", "presets"),
].filter(Boolean);
const PRESETS_DIR = PRESETS_TRIED.find((dir) => fs.existsSync(path.join(dir, "registry.json")));
if (!PRESETS_DIR) {
  console.error(JSON.stringify({ ok: false, error: "presets_missing", tried: PRESETS_TRIED, hint: "set ART_STYLES_PRESETS to the folder holding registry.json" }));
  process.exit(1);
}
const PKG_ROOT = path.resolve(PRESETS_DIR, "..", "..");
const REGISTRY_PATH = path.join(PRESETS_DIR, "registry.json");
const LICENSE_PATH = path.join(PRESETS_DIR, "LICENSE.huashu-design.txt");
const MAX_DOC_CHARS = 4000;

class CliError extends Error {
  constructor(exitCode, code, message) {
    super(message);
    this.exitCode = exitCode;
    this.code = code;
  }
}
const fail = (exitCode, code, message) => { throw new CliError(exitCode, code, message); };

const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
const styles = registry.styles;

function parseArgs(argv) {
  const cmd = argv[0] ?? "help";
  const positional = [];
  const flags = {};
  const booleans = new Set(["strict", "help", "all", "json"]);
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") { positional.push(...argv.slice(i + 1)); break; }
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const eq = arg.indexOf("=");
    let key; let value;
    if (eq !== -1) { key = arg.slice(2, eq); value = arg.slice(eq + 1); }
    else { key = arg.slice(2); }
    if (value === undefined) {
      if (booleans.has(key)) value = true;
      else {
        value = argv[++i];
        if (value === undefined || value.startsWith("--")) fail(2, "missing_value", `--${key} 需要一个值`);
      }
    }
    flags[key] = value;
  }
  return { cmd, positional, flags };
}

function intArg(value, fallback, min, max) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) fail(2, "invalid_number", `需要数字，收到 ${value}`);
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function csv(value) {
  return value === undefined ? [] : String(value).split(",").map((s) => s.trim()).filter(Boolean);
}

function abs(rel) {
  return rel ? path.join(PKG_ROOT, rel) : null;
}

function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 只过滤分区键、分区标签和温度词；「极简 / 日式 / 中文」是真实的风格信号，
// 不能当作通用词，否则 compare 会低估同族风格的重合度。
const GENERIC_KEYWORDS = new Set([
  "web", "ppt", "info", "app", "east", "xhs",
  "网页", "ppt/演示", "信息图/数据", "app/移动端", "中文与东亚", "小红书/竖版",
  "bold", "neutral", "quiet", "大胆", "中性", "安静",
]);

// 现代网页/动效常用词不在上游 96 条的标题里。优先按字面检索；
// 字面没有命中或只有 body 级弱命中时，再用这组同义词兜底。
const QUERY_ALIASES = [
  { triggers: ["互动", "交互", "interactive", "interaction", "动效", "motion"], terms: ["3D", "游戏", "纯CSS", "界面", "卡片", "App"] },
  { triggers: ["落地页", "landing", "官网", "hero", "首屏", "主页"], terms: ["网页", "大字", "渐变", "Bento", "暗色"] },
  { triggers: ["产品页", "产品发布", "发布", "launch"], terms: ["网页", "PPT", "大字", "暗色", "Bento"] },
  { triggers: ["定价", "pricing", "价格", "套餐"], terms: ["卡片", "Bento", "网页", "数据", "金融"] },
  { triggers: ["作品集", "portfolio", "案例", "case study"], terms: ["网页", "编辑", "暗色", "画廊"] },
  { triggers: ["电商", "商店", "store", "购物", "shop"], terms: ["网页", "卡片", "糖果", "时尚"] },
  { triggers: ["3d", "三维", "立体"], terms: ["3D", "糖果", "游戏"] },
  { triggers: ["玻璃", "glass", "液态", "liquid"], terms: ["毛玻璃", "渐变", "App"] },
  { triggers: ["ai", "人工智能", "大模型", "智能体"], terms: ["科技", "赛博", "终端", "渐变"] },
  { triggers: ["saas", "软件", "工具", "platform"], terms: ["科技", "Bento", "终端"] },
  { triggers: ["金融", "fintech", "crypto", "加密", "web3"], terms: ["金融", "数据", "暗色"] },
  { triggers: ["时尚", "fashion", "luxury", "奢侈品"], terms: ["时尚", "大字", "编辑"] },
  { triggers: ["旅行", "酒店", "travel", "hotel"], terms: ["户外", "地图", "电影"] },
  { triggers: ["健康", "医疗", "health", "wellness"], terms: ["健康", "数据", "柔和"] },
  { triggers: ["餐饮", "食品", "food", "restaurant"], terms: ["糖果", "手绘", "暖色"] },
  { triggers: ["汽车", "工业", "auto", "automotive"], terms: ["硬件", "工业", "暗色"] },
];

function expandQuery(tokens) {
  const lower = tokens.map((token) => token.toLowerCase());
  const joined = lower.join(" ");
  const out = [];
  const seen = new Set(lower);
  for (const group of QUERY_ALIASES) {
    const hit = group.triggers.some((trigger) => {
      // 中文用包含匹配；英文单词必须整词，避免 detail / retail 误触发 ai。
      if (/[一-鿿]/.test(trigger)) return lower.some((token) => token.includes(trigger));
      if (trigger.includes(" ")) return joined.includes(trigger);
      return lower.includes(trigger);
    });
    if (!hit) continue;
    for (const term of group.terms) {
      const key = term.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(term);
    }
  }
  return out;
}

function keywordsOf(style) {
  return new Set((style.keywords || [])
    .map((k) => String(k).toLowerCase())
    .filter((k) => k && !GENERIC_KEYWORDS.has(k)));
}

function hexRgb(hex) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function colorDistance(a, b) {
  const ra = hexRgb(a);
  const rb = hexRgb(b);
  if (!ra || !rb) return Infinity;
  return Math.sqrt((ra[0] - rb[0]) ** 2 + (ra[1] - rb[1]) ** 2 + (ra[2] - rb[2]) ** 2);
}

function luminance([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function saturation([r, g, b]) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  return max === 0 ? 0 : (max - min) / max;
}

function visualTags(style) {
  const tags = new Set();
  const rgbs = (style.palette?.anchors || []).map(hexRgb).filter(Boolean);
  if (rgbs.length) {
    const lums = rgbs.map(luminance);
    const sats = rgbs.map(saturation);
    const avgLum = lums.reduce((a, b) => a + b, 0) / lums.length;
    const maxSat = Math.max(...sats);
    const chroma = Math.max(...rgbs.map((c) => Math.max(c) - Math.min(c)));
    if (avgLum < 0.35) tags.add("dark-ground");
    if (avgLum > 0.82) tags.add("light-ground");
    if (chroma < 16) tags.add("monochrome");
    if (maxSat > 0.62) tags.add("saturated");
  }
  const text = `${(style.keywords || []).join(" ")} ${style.source?.dna || ""}`.toLowerCase();
  const lexicon = [
    ["极简", "minimal"], ["留白", "minimal"], ["几何", "geometric"], ["网格", "geometric"],
    ["编辑", "editorial"], ["报纸", "editorial"], ["书籍", "editorial"], ["电影", "cinematic"],
    ["暗色", "dark-ground"], ["终端", "terminal"], ["复古", "retro"], ["手绘", "handmade"],
    ["渐变", "gradient"], ["玻璃", "glass"], ["粗野", "brutalist"], ["海报", "poster"],
    ["数据", "data"], ["摄影", "photography"], ["画廊", "gallery"], ["衬线", "serif"],
    ["粗体", "display-type"], ["大字", "display-type"], ["撞色", "color-block"],
  ];
  for (const [needle, tag] of lexicon) if (text.includes(needle)) tags.add(tag);
  return [...tags];
}

function intersectSets(a, b) {
  const out = [];
  for (const value of a) if (b.has(value)) out.push(value);
  return out;
}

function excludedSet(flags) {
  const out = new Set();
  for (const value of csv(flags.exclude)) {
    for (const style of findByLegacy(value)) out.add(style.id);
    const direct = findStyle(value);
    if (direct) out.add(direct.id);
  }
  return out;
}

function findStyle(id) {
  const key = String(id).toLowerCase();
  return styles.find((s) => s.id.toLowerCase() === key) || null;
}

function findByLegacy(alias) {
  const key = String(alias).toUpperCase();
  return styles.filter((s) => (s.legacy || []).map((a) => a.toUpperCase()).includes(key));
}

function summary(style, score) {
  return {
    id: style.id,
    name: { zh: style.name?.zh || "", en: style.name?.en || "" },
    category: style.category,
    temperature: style.temperature,
    fidelity: style.fidelity,
    videoFit: style.videoFit,
    keywords: (style.keywords || []).slice(0, 8),
    specimen: {
      preview: abs(style.specimen?.preview),
      html: abs(style.specimen?.html),
      relative_preview: style.specimen?.preview ?? null,
    },
    summary: String(style.source?.dna || "").slice(0, 120),
    must: (style.constraints?.must || []).slice(0, 2),
    forbid: (style.constraints?.forbid || []).slice(0, 2),
    ...(score === undefined ? {} : { score }),
  };
}

function matchesToken(text, token) {
  if (!/[a-z0-9]/i.test(token)) return text.includes(token);
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
}

function scoreStyle(style, tokens) {
  if (!tokens.length) return 0;
  const keywords = (style.keywords || []).map((k) => k.toLowerCase());
  const zh = String(style.name?.zh || "");
  const en = String(style.name?.en || "").toLowerCase();
  const body = `${style.source?.dna || ""} ${style.source?.fit || ""}`.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    const t = token.toLowerCase();
    let hit = 0;
    keywords.forEach((keyword, index) => {
      // importer 把标题/名称词放在前面，正文词追加在后面。
      // 同一个词在标题区命中时权重更高，避免「科技/金融」这类正文词把弱相关条目顶上来。
      if (keyword === t) hit = Math.max(hit, index < 8 ? 6 : 3);
      else if (matchesToken(keyword, t)) hit = Math.max(hit, index < 8 ? 2 : 1);
    });
    if (zh.includes(token) || matchesToken(en, t)) hit = Math.max(hit, 4);
    if (matchesToken(body, t)) hit = Math.max(hit, 1);
    score += hit;
  }
  return score;
}

function applyFilters(list, flags) {
  const categories = csv(flags.category);
  const temps = csv(flags.temp);
  const fit = flags.all ? null : String(flags.fit || "core");
  const frame = flags.frame ? String(flags.frame) : null;
  for (const value of temps) {
    if (!["bold", "neutral", "quiet"].includes(value)) fail(2, "invalid_temp", "--temp 只能是 bold / neutral / quiet");
  }
  return list.filter((style) => {
    if (categories.length && !categories.includes(style.category)) return false;
    if (temps.length && !temps.includes(style.temperature)) return false;
    if (fit && fit !== "all" && style.videoFit !== fit) return false;
    if (frame && !(style.video?.frames || []).includes(frame)) return false;
    return true;
  });
}

function cmdSearch(positional, flags) {
  const query = positional.join(" ").trim();
  const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
  if (!tokens.length) fail(2, "missing_query", "search 需要查询词");
  const limit = intArg(flags.limit, 3, 1, 20);
  const pool = applyFilters(styles, flags);
  const raw = pool.map((style) => ({ style, score: scoreStyle(style, tokens) }));
  const rawMax = raw.reduce((max, item) => Math.max(max, item.score), 0);
  const expansion = rawMax <= 1 ? expandQuery(tokens) : [];
  const usedTokens = expansion.length ? [...tokens, ...expansion] : tokens;
  const scored = (expansion.length
    ? pool.map((style) => ({ style, score: scoreStyle(style, usedTokens) }))
    : raw)
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.style.fidelity - a.style.fidelity || a.style.id.localeCompare(b.style.id))
    .slice(0, limit);
  return {
    ok: true,
    command: "search",
    query,
    filters: {
      category: csv(flags.category),
      temp: csv(flags.temp),
      frame: flags.frame || null,
      fit: flags.all ? null : (flags.fit || "core"),
    },
    expanded: expansion.length > 0,
    expansion_terms: expansion,
    count: scored.length,
    results: scored.map((item) => summary(item.style, item.score)),
  };
}

function rankPool(pool, tokens) {
  return pool
    .map((style) => ({ style, score: scoreStyle(style, tokens) }))
    .sort((a, b) => b.score - a.score || b.style.fidelity - a.style.fidelity || a.style.id.localeCompare(b.style.id));
}

function cmdShortlist(positional, flags) {
  const query = positional.join(" ").trim();
  if (!query) fail(2, "missing_query", "shortlist 需要主题词");
  const tokens = query.split(/\s+/).filter(Boolean);
  const excluded = excludedSet(flags);
  const pool = applyFilters(styles, flags).filter((style) => !excluded.has(style.id));
  if (pool.length < 3) fail(2, "not_enough_styles", "过滤后不足 3 条风格，放宽 --category / --temp / --frame");

  const ranked = rankPool(pool, tokens);
  const used = new Set();
  const cards = [];
  const take = (style, slot, reason) => {
    used.add(style.id);
    cards.push({ slot, reason, ...summary(style, scoreStyle(style, tokens)) });
  };

  for (const item of ranked.slice(0, 2)) take(item.style, `best-fit-${cards.length + 1}`, "主题词匹配度最高");

  const contrastPool = pool
    .filter((style) => !used.has(style.id))
    .sort((a, b) => scoreStyle(b, tokens) - scoreStyle(a, tokens) || b.fidelity - a.fidelity);
  const bestTemps = new Set(cards.map((card) => card.temperature));
  const firstContrast = contrastPool.find((style) => !bestTemps.has(style.temperature)) || contrastPool[0];
  if (firstContrast) take(firstContrast, "contrast-1", `换温度：${firstContrast.temperature}`);
  const secondContrast = contrastPool.find((style) =>
    !used.has(style.id) && (style.category !== firstContrast?.category || style.temperature !== firstContrast?.temperature));
  if (secondContrast) take(secondContrast, "contrast-2", `换分区：${secondContrast.category}`);

  const seedInput = flags.seed !== undefined
    ? String(flags.seed)
    : `${query}|${csv(flags.category).join(",")}|${csv(flags.temp).join(",")}|${flags.frame || ""}`;
  const seed = hashSeed(seedInput);
  const wheelPool = pool.filter((style) => !used.has(style.id));
  let cursor = wheelPool.length ? seed % wheelPool.length : 0;
  for (let i = 0; i < 2 && wheelPool.length; i++) {
    for (let step = 0; step < wheelPool.length; step++) {
      const style = wheelPool[(cursor + step) % wheelPool.length];
      if (used.has(style.id)) continue;
      take(style, `wheel-${i + 1}`, `轮盘 #${(cursor + step) % wheelPool.length}（seed ${seed}）`);
      cursor = (cursor + step + 7) % wheelPool.length;
      break;
    }
  }

  return {
    ok: true,
    command: "shortlist",
    query,
    seed,
    filters: {
      category: csv(flags.category),
      temp: csv(flags.temp),
      frame: flags.frame || null,
      fit: flags.all ? null : (flags.fit || "core"),
      exclude: [...excluded],
    },
    count: cards.length,
    cards,
  };
}

function comparePair(a, b) {
  const ka = keywordsOf(a);
  const kb = keywordsOf(b);
  const sharedKeywords = intersectSets(ka, kb);
  const union = new Set([...ka, ...kb]);
  const keywordJaccard = union.size ? sharedKeywords.length / union.size : 0;

  const sharedPalette = [];
  for (const ca of a.palette?.anchors || []) {
    for (const cb of b.palette?.anchors || []) {
      if (colorDistance(ca, cb) < 24) sharedPalette.push([ca, cb]);
    }
  }
  if (sharedPalette.length > 6) sharedPalette.length = 6;

  const sharedType = intersectSets(new Set((a.type?.families || []).map((f) => f.toLowerCase())),
    new Set((b.type?.families || []).map((f) => f.toLowerCase())));
  const sharedMotion = intersectSets(new Set(a.video?.motion || []), new Set(b.video?.motion || []));
  const sharedEasing = intersectSets(new Set(a.video?.easing || []), new Set(b.video?.easing || []));
  const sharedSfx = intersectSets(new Set(a.audio?.sfx || []), new Set(b.audio?.sfx || []));
  const sharedTags = intersectSets(new Set(visualTags(a)), new Set(visualTags(b)));
  const sameCategory = a.category === b.category;
  const sameTemperature = a.temperature === b.temperature;

  const similarity = Math.min(100, Math.round(
    keywordJaccard * 55
    + Math.min(sharedPalette.length, 3) * 7
    + Math.min(sharedTags.length, 3) * 5
    + (sameCategory ? 10 : 0)
    + (sameTemperature ? 5 : 0)
  ));
  const reasons = [];
  if (sharedKeywords.length) reasons.push(`关键词重合 ${sharedKeywords.length} 个（Jaccard ${keywordJaccard.toFixed(2)}）`);
  if (sharedPalette.length) reasons.push(`色板锚点接近 ${sharedPalette.length} 对`);
  if (sharedTags.length) reasons.push(`外观标签重合：${sharedTags.join("/")}`);
  if (sameCategory) reasons.push("同分区");
  if (sameTemperature) reasons.push(`同温度：${a.temperature}`);
  let verdict = "ok";
  if (similarity >= 60) verdict = "collision";
  else if (similarity >= 40) verdict = "watch";

  return {
    a: a.id,
    b: b.id,
    verdict,
    similarity,
    reasons,
    same_category: sameCategory,
    same_temperature: sameTemperature,
    keyword_jaccard: Number(keywordJaccard.toFixed(3)),
    shared_keywords: sharedKeywords.slice(0, 10),
    shared_palette: sharedPalette,
    shared_type: sharedType,
    shared_motion: sharedMotion,
    shared_easing: sharedEasing,
    shared_sfx: sharedSfx.slice(0, 8),
    shared_tags: sharedTags,
  };
}

function cmdCompare(positional) {
  const ids = positional.filter(Boolean);
  if (ids.length < 2 || ids.length > 3) fail(2, "bad_ids", "compare 需要 2–3 个 style id");
  const picked = [];
  for (const id of ids) {
    const style = findStyle(id);
    if (!style) fail(2, "not_found", `没有 id 为 ${id} 的风格`);
    if (picked.some((s) => s.id === style.id)) fail(2, "duplicate_id", `重复的风格：${style.id}`);
    picked.push(style);
  }
  const pairs = [];
  for (let i = 0; i < picked.length; i++) {
    for (let j = i + 1; j < picked.length; j++) pairs.push(comparePair(picked[i], picked[j]));
  }
  const temps = new Set(picked.map((s) => s.temperature));
  const warnings = [];
  if (picked.length >= 3 && temps.size === 1) warnings.push({ code: "temperature_flat", message: `三个方向都是 ${picked[0].temperature}，换一个温度区间` });
  const collisions = pairs.filter((pair) => pair.verdict === "collision");
  return {
    ok: collisions.length === 0,
    command: "compare",
    ids: picked.map((s) => s.id),
    temperature_spread: temps.size,
    collision_count: collisions.length,
    pairs,
    warnings,
  };
}

function resolveComposition(dir) {
  const absolute = path.resolve(dir);
  if (fs.existsSync(path.join(absolute, "index.html"))) return absolute;
  const nested = path.join(absolute, "composition");
  if (fs.existsSync(path.join(nested, "index.html"))) return nested;
  fail(2, "composition_not_found", `${dir} 下没有 index.html 或 composition/index.html`);
}

function collectAssetRefs(html) {
  const refs = new Set();
  const media = /\.(png|jpe?g|webp|avif|gif|svg|mp4|webm|mov|m4v)([?#].*)?$/i;
  const patterns = [
    /<(?:img|video|source)\b[^>]*\b(?:src|poster)\s*=\s*["']([^"']+)["']/gi,
    /url\(\s*["']?([^"')]+)["']?\s*\)/gi,
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(html))) {
      const value = match[1].trim();
      if (!value || /^(data:|https?:|#)/i.test(value)) continue;
      if (!media.test(value)) continue;
      refs.add(value);
    }
  }
  return [...refs];
}

function sourceTags(html) {
  const ids = new Set();
  const re = /<!--\s*style-source:\s*([a-zA-Z0-9-]+)/g;
  let match;
  while ((match = re.exec(html))) ids.add(match[1].toLowerCase());
  return [...ids];
}

function creditTitles(compositionDir) {
  const file = path.join(compositionDir, "assets", "credits.json");
  if (!fs.existsSync(file)) return new Map();
  let data;
  try { data = JSON.parse(fs.readFileSync(file, "utf8")); } catch { return new Map(); }
  const list = Array.isArray(data) ? data : (data.assets || data.credits || []);
  const map = new Map();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const name = item.to || item.path || item.file;
    if (!name) continue;
    const title = item.title || item.note || item.from || item.url || "";
    map.set(String(name).replace(/\\/g, "/"), String(title));
  }
  return map;
}

function cmdCollide(positional) {
  const dirs = positional.filter(Boolean);
  if (dirs.length < 2 || dirs.length > 4) fail(2, "bad_dirs", "collide 需要 2–4 个 composition 目录");
  const versions = dirs.map((dir, index) => {
    const compositionDir = resolveComposition(dir);
    const html = fs.readFileSync(path.join(compositionDir, "index.html"), "utf8");
    return {
      key: `v${index + 1}`,
      dir,
      compositionDir,
      styleSources: sourceTags(html),
      refs: collectAssetRefs(html).map((ref) => {
        const file = path.resolve(compositionDir, ref.split("?")[0]);
        return { ref, name: path.basename(ref.split("?")[0]), file, sha256: fs.existsSync(file) ? sha256(file) : null };
      }),
      credits: creditTitles(compositionDir),
    };
  });

  const shared = [];
  const sameName = [];
  for (let i = 0; i < versions.length; i++) {
    for (let j = i + 1; j < versions.length; j++) {
      const a = versions[i];
      const b = versions[j];
      for (const ra of a.refs) {
        for (const rb of b.refs) {
          const sameSha = ra.sha256 && rb.sha256 && ra.sha256 === rb.sha256;
          const sameBase = ra.name.toLowerCase() === rb.name.toLowerCase();
          if (sameSha || (sameBase && ra.sha256 && rb.sha256)) {
            const key = ra.sha256 || ra.name;
            let entry = shared.find((item) => item.key === key);
            if (!entry) {
              entry = {
                key,
                name: ra.name,
                sha256: ra.sha256,
                versions: new Set(),
                refs: new Set(),
                credits: new Set(),
              };
              shared.push(entry);
            }
            entry.versions.add(`${a.key}:${ra.compositionDir}`);
            entry.versions.add(`${b.key}:${rb.compositionDir}`);
            entry.refs.add(ra.ref);
            entry.refs.add(rb.ref);
            for (const [name, title] of [...a.credits, ...b.credits]) {
              if (name.includes(ra.name) || (ra.file && name.includes(path.basename(ra.file)))) entry.credits.add(title);
            }
          } else if (sameBase) {
            sameName.push({ name: ra.name, a: a.key, b: b.key });
          }
        }
      }
    }
  }

  const sharedStyles = [];
  for (const style of styles) {
    const hits = versions.filter((version) => version.styleSources.includes(style.id));
    if (hits.length >= 2) sharedStyles.push({ id: style.id, name: style.name?.zh || "", versions: hits.map((v) => v.key) });
  }

  const collisions = shared.map((entry) => ({
    name: entry.name,
    sha256: entry.sha256,
    versions: [...entry.versions],
    refs: [...entry.refs],
    credits: [...entry.credits].filter(Boolean),
  }));

  return {
    ok: collisions.length === 0,
    command: "collide",
    versions: versions.map((v) => ({
      key: v.key,
      dir: v.dir,
      composition_dir: v.compositionDir,
      style_sources: v.styleSources,
      asset_count: v.refs.length,
    })),
    collision_count: collisions.length,
    collisions,
    same_name_different_content: sameName,
    shared_style_sources: sharedStyles,
    warnings: [
      ...(sharedStyles.length ? [{ code: "same_style_reused", message: "多个版本引用同一 style-source，确认这是有意的系列统一，而不是撞版" }] : []),
      ...(sameName.length ? [{ code: "same_name_different_content", message: "同名素材但内容不同，确认不是同一作品的不同裁切" }] : []),
    ],
  };
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function truncateRecord(style, maxChars) {
  if (JSON.stringify(style).length <= maxChars) return { item: style, truncated: false };
  const clone = JSON.parse(JSON.stringify(style));
  const limits = [
    { dna: 500, html: 400, fit: 300, reference: 300 },
    { dna: 240, html: 200, fit: 160, reference: 160 },
    { dna: 120, html: 100, fit: 90, reference: 90 },
  ];
  for (const lim of limits) {
    for (const [key, value] of Object.entries(lim)) {
      if (clone.source && typeof clone.source[key] === "string") clone.source[key] = clone.source[key].slice(0, value);
    }
    const json = JSON.stringify(clone);
    if (json.length <= maxChars) return { item: clone, truncated: true, json };
  }
  return { item: clone, truncated: true, json: JSON.stringify(clone) };
}

function cmdGet(positional, flags) {
  const id = String(positional[0] || "").trim();
  if (!id) fail(2, "missing_id", "get 需要 style id 或旧别名 P01–P16");
  const maxChars = intArg(flags["max-chars"], 4000, 500, 20000);
  let style = findStyle(id);
  let alias = null;
  let alternatives = [];
  if (!style) {
    const matches = findByLegacy(id);
    if (!matches.length) fail(2, "not_found", `没有 id 或别名为 ${id} 的风格`);
    style = matches[0];
    alias = id.toUpperCase();
    alternatives = matches.map((s) => summary(s));
  }
  const { item, truncated } = truncateRecord(style, maxChars);
  item.specimen = {
    ...item.specimen,
    preview: abs(item.specimen?.preview),
    html: abs(item.specimen?.html),
  };
  return {
    ok: true,
    command: "get",
    id: style.id,
    legacy_alias: alias,
    alternatives: alternatives.filter((s) => s.id !== style.id),
    truncated,
    item,
  };
}

const FRAME_SCALE = {
  "16:9": { title: 72, body: 24, label: 18 },
  "9:16": { title: 64, body: 22, label: 17 },
  "3:4": { title: 64, body: 42, label: 32 },
  "1:1": { title: 72, body: 24, label: 18 },
};

const BEAT_RANGES = [
  { name: "slow", intent: "建空间", from: 0, to: 0.2 },
  { name: "fast", intent: "信息加速", from: 0.2, to: 0.6 },
  { name: "boom", intent: "只给一个视觉事件", from: 0.6, to: 0.8 },
  { name: "stop", intent: "关键结果前 hold", from: 0.8, to: 1 },
];

function roundSec(value) {
  return Math.round(value * 10) / 10;
}

function cmdBrief(positional, flags) {
  const id = String(positional[0] || "").trim();
  if (!id) fail(2, "missing_id", "brief 需要 style id 或旧别名 P01–P16");
  let style = findStyle(id);
  let legacyAlias = null;
  if (!style) {
    const matches = findByLegacy(id);
    if (!matches.length) fail(2, "not_found", `没有 id 或别名为 ${id} 的风格`);
    style = matches[0];
    legacyAlias = id.toUpperCase();
  }

  const supported = style.video?.frames || ["16:9"];
  const frame = String(flags.frame || supported[0]);
  if (!FRAME_SCALE[frame]) fail(2, "bad_frame", `--frame 只能是 ${Object.keys(FRAME_SCALE).join(" / ")}`);
  if (!supported.includes(frame)) {
    fail(2, "frame_not_supported", `${style.id} 只支持 ${supported.join(" / ")}`);
  }

  const seconds = intArg(flags.seconds, 30, 6, 300);
  const scale = FRAME_SCALE[frame];
  const motion = style.video?.motion || [];
  const easing = style.video?.easing || ["power2.out"];
  const beatView = {
    slow: ["slow fade", "hold"],
    fast: motion.slice(0, 3),
    boom: [...new Set([motion[motion.length - 1] || "scale push", "hard cut"])],
    stop: ["hold"],
  };
  const beatEasing = {
    slow: style.temperature === "quiet" ? "sine.inOut" : easing[0],
    fast: easing[0],
    boom: "expo.out",
    stop: "sine.inOut",
  };
  const beats = BEAT_RANGES.map((beat) => ({
    name: beat.name,
    intent: beat.intent,
    start: roundSec(seconds * beat.from),
    end: roundSec(seconds * beat.to),
    motion: beatView[beat.name],
    easing: beatEasing[beat.name],
  }));

  const checks = [
    `标题 ${scale.title}px ≥ 60px`,
    `正文 ${scale.body}px ≥ 20px`,
    `标签 ${scale.label}px ≥ 16px`,
    "正文对比度 ≥ 4.5:1，大字 ≥ 3:1（WCAG AA）",
    "字体本地 woff2；远程字体先下载并过 mcp__orca_video__hf_verify",
    "动效确定性：无 repeat:-1 / Math.random() / Date.now() / hover 触发",
    `安全区 ${Math.round((style.video?.safeArea || 0.9) * 100)}%；单行 ≤ ${style.video?.maxCharsPerFrame || 26} 字`,
  ];
  if (style.fidelity < 85) checks.push(`还原度 ${style.fidelity}%：交付说明写清降级处`);
  if (style.fidelity < 70) checks.push("材质/光影按纯色块降级，不假装原版质感");

  const huashu = style.origin?.repo === "alchaincyf/huashu-design";
  const attribution = huashu
    ? `<!-- style-source: ${style.id} · alchaincyf/huashu-design v${style.origin.version} · ${style.origin.license} -->`
    : `<!-- style-source: ${style.id} · ${style.origin?.repo || "orca-agent/art-styles"} · ${style.origin?.license || "internal"} -->`;

  return {
    ok: true,
    command: "brief",
    id: style.id,
    legacy_alias: legacyAlias,
    frame,
    seconds,
    style: {
      id: style.id,
      name: style.name,
      category: style.category,
      temperature: style.temperature,
      fidelity: style.fidelity,
      videoFit: style.videoFit,
    },
    palette: {
      anchors: style.palette?.anchors || [],
      protocol: style.palette?.protocol || "derive-oklch",
      note: "anchors 只作参考；按 color-protocol.md 从内容重新推导",
    },
    type: {
      families: style.type?.families || [],
      scale,
      lineHeight: { title: 1.15, body: 1.7 },
      maxCharsPerFrame: style.video?.maxCharsPerFrame || 26,
      safeArea: style.video?.safeArea || 0.9,
    },
    motion: {
      beats,
      cutEverySec: style.video?.cutEverySec || 2.5,
      estimatedShots: Math.max(4, Math.round(seconds / (style.video?.cutEverySec || 2.5))),
      easing,
      sfx: style.audio?.sfx || [],
      bgm: style.audio?.bgm || "steady",
      rules: [
        "Slow–Fast–Boom–Stop；不要均匀节奏",
        "每镜一个事件；连续三镜只有标题+框就重做",
        "关键结果前 pause ≥ 300ms；结尾 hold，不 fade to black",
      ],
    },
    constraints: style.constraints,
    checks,
    attribution,
    specimen: {
      preview: abs(style.specimen?.preview),
      html: abs(style.specimen?.html),
    },
  };
}

function cmdList(flags) {
  const pool = applyFilters(styles, flags);
  return {
    ok: true,
    command: "list",
    count: pool.length,
    styles: pool.map((style) => summary(style)),
  };
}

function cmdValidate(flags) {
  const errors = [];
  const warnings = [];
  const push = (list, item) => { if (list.length < 100) list.push(item); };
  const ids = new Set();
  const legacySeen = new Set();
  const allowedCategories = new Set((registry.categories || []).map((category) => category.key));
  const allowedFrames = new Set(Object.keys(FRAME_SCALE));

  if (registry.schema !== 1) push(errors, { code: "schema", message: "registry.schema 必须是 1" });
  if (!Array.isArray(registry.categories) || !registry.categories.length) {
    push(errors, { code: "categories_missing", message: "registry.categories 必须是非空数组" });
  }
  for (const key of ["repo", "version", "license"]) {
    if (!registry.source?.[key]) push(errors, { code: "source_missing", field: key });
  }
  if (!fs.existsSync(LICENSE_PATH)) push(errors, { code: "license_missing", path: "assets/presets/LICENSE.huashu-design.txt" });

  for (const style of styles) {
    const where = style.id || "(missing id)";
    if (!style.id) push(errors, { code: "id_missing", style: where });
    if (ids.has(style.id)) push(errors, { code: "id_duplicate", style: where });
    ids.add(style.id);
    if (!style.name?.zh && !style.name?.en) push(errors, { code: "name_missing", style: where });
    if (!allowedCategories.has(style.category)) push(errors, { code: "category_unknown", style: where, category: style.category });
    if (!["core", "optional"].includes(style.videoFit)) push(errors, { code: "video_fit", style: where, videoFit: style.videoFit });
    if (!["bold", "neutral", "quiet"].includes(style.temperature)) push(errors, { code: "temperature", style: where });
    if (!Number.isFinite(style.fidelity) || style.fidelity < 0 || style.fidelity > 100) {
      push(errors, { code: "fidelity", style: where });
    }
    if (!Array.isArray(style.keywords) || !style.keywords.length) push(errors, { code: "keywords", style: where });
    if (!style.origin?.license || !style.origin?.version) push(errors, { code: "origin", style: where });
    if (!Array.isArray(style.constraints?.must) || !style.constraints.must.length) push(errors, { code: "must", style: where });
    if (!Array.isArray(style.constraints?.forbid) || !style.constraints.forbid.length) push(errors, { code: "forbid", style: where });
    if (!Array.isArray(style.video?.frames) || !style.video.frames.length) push(errors, { code: "video_frames", style: where });
    for (const frame of style.video?.frames || []) {
      if (!allowedFrames.has(frame)) push(errors, { code: "video_frame_unknown", style: where, frame });
    }
    if (!Array.isArray(style.palette?.anchors)) push(errors, { code: "palette_anchors", style: where });
    if (!Array.isArray(style.type?.families)) push(errors, { code: "type_families", style: where });
    if (!Array.isArray(style.audio?.sfx) || !style.audio.sfx.length) push(errors, { code: "audio_sfx", style: where });

    if (style.specimen?.preview) {
      if (!fs.existsSync(abs(style.specimen.preview))) push(errors, { code: "specimen_missing", style: where, path: style.specimen.preview });
    } else {
      push(errors, { code: "specimen_missing", style: where });
    }
    if (style.specimen?.html && !fs.existsSync(abs(style.specimen.html))) {
      push(errors, { code: "specimen_html_missing", style: where, path: style.specimen.html });
    }
    for (const legacy of style.legacy || []) {
      if (!/^P\d{2}$/.test(legacy)) push(errors, { code: "legacy_format", style: where, legacy });
      legacySeen.add(legacy);
    }
  }
  for (const category of registry.categories || []) {
    const where = category.key || "(missing key)";
    if (!category.key || !category.label) push(errors, { code: "category_meta", category: where });
    if (!["core", "optional"].includes(category.videoFit)) {
      push(errors, { code: "category_video_fit", category: where, videoFit: category.videoFit });
    }
    const actual = styles.filter((style) => style.category === category.key).length;
    if (actual !== category.count) {
      push(errors, { code: "category_count", category: where, declared: category.count, actual });
    }
    if (category.table && !fs.existsSync(path.join(SKILL_DIR, category.table))) {
      push(errors, { code: "category_table_missing", category: where, path: category.table });
    }
    if (category.sheet && !fs.existsSync(abs(category.sheet))) {
      push(errors, { code: "category_sheet_missing", category: where, path: category.sheet });
    }
  }

  for (let i = 1; i <= 16; i++) {
    const alias = `P${String(i).padStart(2, "0")}`;
    if (!legacySeen.has(alias)) push(warnings, { code: "legacy_unmapped", alias });
  }

  const docs = [];
  const refsDir = path.join(SKILL_DIR, "references");
  for (const file of fs.readdirSync(refsDir).filter((f) => f.endsWith(".md"))) {
    docs.push({ file: path.join("references", file), absolute: path.join(refsDir, file) });
  }
  docs.unshift({ file: "SKILL.md", absolute: path.join(SKILL_DIR, "SKILL.md") });
  for (const doc of docs) {
    if (!fs.existsSync(doc.absolute)) { push(errors, { code: "doc_missing", file: doc.file }); continue; }
    const text = fs.readFileSync(doc.absolute, "utf8");
    if (text.length >= MAX_DOC_CHARS) push(errors, { code: "doc_too_long", file: doc.file, chars: text.length, limit: MAX_DOC_CHARS });
    for (const link of markdownLinks(text)) {
      if (/^(https?:|mailto:|#)/i.test(link)) continue;
      const target = path.resolve(path.dirname(doc.absolute), link.split("#")[0]);
      if (!fs.existsSync(target)) push(errors, { code: "link_missing", file: doc.file, link });
    }
  }

  const ok = errors.length === 0;
  const strict = Boolean(flags.strict);
  const exitCode = strict && (errors.length || warnings.length) ? 1 : 0;
  return {
    ok,
    command: "validate",
    counts: { styles: styles.length, docs: docs.length, legacy: legacySeen.size },
    errors,
    warnings,
    error_count: errors.length,
    warning_count: warnings.length,
    strict,
    _exitCode: exitCode,
  };
}

function markdownLinks(text) {
  const out = [];
  const re = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = re.exec(text))) out.push(match[1].trim());
  return out;
}

function cmdExport(positional, flags) {
  const id = String(positional[0] || "").trim();
  if (!id) fail(2, "missing_id", "export 需要 style id");
  const style = findStyle(id);
  if (!style) fail(2, "not_found", `没有 id 为 ${id} 的风格`);
  const anchors = style.palette?.anchors || [];
  const lines = [
    `/* ${style.id} · ${[style.name?.zh, style.name?.en].filter(Boolean).join(" / ")}`,
    ` * source: ${style.origin?.repo} ${style.origin?.version} · ${style.origin?.license}`,
    " * anchors are examples; derive content colors per color-protocol.md. */",
    ":root {",
    ...anchors.map((hex, index) => `  --style-color-${index + 1}: ${hex};`),
    `  --style-font-display: ${style.type?.families?.[0] || "inherit"};`,
    `  --style-font-body: ${style.type?.families?.[1] || style.type?.families?.[0] || "inherit"};`,
    "}",
    "",
  ];
  const css = lines.join("\n");
  const out = flags.out ? path.resolve(String(flags.out)) : null;
  if (out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, css, "utf8");
  }
  return {
    ok: true,
    command: "export",
    id: style.id,
    color_count: anchors.length,
    out,
    chars: css.length,
    ...(out ? {} : { css }),
  };
}

function printHelp(cmd) {
  return {
    ok: true,
    command: cmd,
    usage: [
      "style.mjs search \"词\" [--category web,ppt] [--temp bold] [--frame 16:9] [--fit core|optional|all] [--limit 3]",
      "style.mjs shortlist \"主题\" [--category] [--temp] [--frame] [--exclude id,id] [--seed 42]",
      "style.mjs compare <id> <id> [<id>]",
      "style.mjs collide <dir> <dir> [<dir>]",
      "style.mjs brief <id> [--frame 16:9] [--seconds 30]",
      "style.mjs get <id|P01> [--max-chars 4000]",
      "style.mjs list [--category] [--temp] [--fit]",
      "style.mjs validate [--strict]",
      "style.mjs export <id> [--out tokens.css]",
    ],
    registry: path.relative(PKG_ROOT, REGISTRY_PATH),
  };
}

function main() {
  const { cmd, positional, flags } = parseArgs(process.argv.slice(2));
  if (cmd === "help" || flags.help) {
    console.log(JSON.stringify(printHelp(cmd)));
    return 0;
  }
  if (!["search", "shortlist", "compare", "collide", "brief", "get", "list", "validate", "export"].includes(cmd)) {
    fail(2, "unknown_command", `未知命令：${cmd}`);
  }
  let output;
  if (cmd === "search") output = cmdSearch(positional, flags);
  else if (cmd === "shortlist") output = cmdShortlist(positional, flags);
  else if (cmd === "compare") output = cmdCompare(positional);
  else if (cmd === "collide") output = cmdCollide(positional);
  else if (cmd === "brief") output = cmdBrief(positional, flags);
  else if (cmd === "get") output = cmdGet(positional, flags);
  else if (cmd === "list") output = cmdList(flags);
  else if (cmd === "validate") output = cmdValidate(flags);
  else output = cmdExport(positional, flags);
  const exitCode = output._exitCode ?? 0;
  delete output._exitCode;
  console.log(JSON.stringify(output));
  return exitCode;
}

try {
  process.exitCode = main();
} catch (error) {
  const cmd = process.argv[2] ?? "unknown";
  const exitCode = error instanceof CliError ? error.exitCode : 1;
  const code = error instanceof CliError ? error.code : "runtime_error";
  console.log(JSON.stringify({ ok: false, command: cmd, error: { code, message: error?.message ?? String(error) } }));
  process.exitCode = exitCode;
}