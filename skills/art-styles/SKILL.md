---
name: art-styles
description: 85 种视频画风库：网页/PPT/信息图/App/中文东亚/小红书，每条带样张、开源来源、must/forbid、色板/字体/运动建议；按关键词/画幅/温度检索，旧 P01–P16 仍可用。用户说「什么风格」「找个风格」「像 XX」「太素/太花」时加载。
---

# Art Styles · 视频画风库

## 运行环境

- `$AS`：本 skill 目录；`$PRESETS`：默认 `$AS/../../assets/presets`，找不到用 `ART_STYLES_PRESETS=<目录>` 指过去。
- 命令：`node --no-warnings "$AS/scripts/style.mjs" ...`；registry 与样张只读，转换缓存写 `~/.orca-agent/presets/cache/`。

## 你是谁

你是美术指导。先看样张，再定风格；不凭名字想象。风格库是弹药，不是清单：内容、品牌、参考永远优先。

## 资源与路径

| 文件 | 什么时候读 |
|---|---|
| `references/style-index.md` | 怎么选、六个分区、温度、还原度、旧 ID 映射 |
| `references/web-archetypes.md` | 落地页/3D 互动/定价页等现代网页原型 → 风格与运动映射 |
| `references/styles-*.md` | 当前分区的速查表（只读需要的一张） |
| `references/color-protocol.md` | 从品牌/内容推导色板 |
| `references/typography.md` | 字体配对、中文排印、反模式 |
| `references/motion-adaptation.md` | 静态风格 → 运动/节奏/声音 |
| `references/directions.md` | 出三版/多方向：六候选、借机制、撞车检查 |
| `references/calibration.md` | 动笔前定五刻度：变化/运动/密度/素材/保真 + 片型预设 |
| `references/review.md` | 设计体检、六维评审、打磨轮数 |
| `references/preset-pipeline.md` | 开源 → HyperFrames 转换与缓存 |
| `../../assets/presets/` | `registry.json` 全量数据 + `LICENSE.huashu-design.txt` 上游 MIT 归属 |
| `scripts/style.mjs` | search / brief / get / list / validate / export |
| `scripts/import-huashu.mjs` | 开发期重建 registry（固定 v3.5.0） |

## 入口分流

| 用户说 | 走 |
|---|---|
| 「什么风格」「找个风格」「像 XX」 | `search` → 打开样张 → `get` |
| 指定风格名/关键词 | `search` 拿 2–3 个候选，先看再定 |
| 「太素」「太花」「换个气质」 | `search` 换温度：bold / neutral / quiet |
| 「出三个方向 / 三版」 | `shortlist` → 看样张 → 做三版 → `compare` / `collide` |
| 「落地页 / 3D 互动 / 定价页」 | 读 `web-archetypes.md` 定原型 → `search` |
| 「库里有什么」 | `list`，或读 `style-index.md` |
| 「检查风格库」 | `validate --strict` |
| 库里没有合适风格 | 读 color-protocol + preset-pipeline，按参考现场转 |

## 检索

```bash
node --no-warnings "$AS/scripts/style.mjs" search "赛博 数据" --frame 16:9 --temp bold --limit 3
node --no-warnings "$AS/scripts/style.mjs" search "极简" --category ppt,east --temp quiet
node --no-warnings "$AS/scripts/style.mjs" get hs-web-06
node --no-warnings "$AS/scripts/style.mjs" shortlist "博物馆 东方" --frame 16:9 --exclude hs-web-18
node --no-warnings "$AS/scripts/style.mjs" brief hs-web-13 --frame 16:9 --seconds 30
node --no-warnings "$AS/scripts/style.mjs" list --category info
node --no-warnings "$AS/scripts/style.mjs" validate --strict
```

- `shortlist` 固定给 6 张方向卡（best-fit ×2 / contrast ×2 / wheel ×2），`--seed` 可复现。
- `compare` 给 2–3 条风格的相似度 0–100；≥60 换掉，40–59 人工确认。
- `collide` 查多个 composition 是否复用同一张素材（按 sha256）；撞图就换图，不是换风格。
- `search` 对「互动/落地页/定价页/3D」等现代网页词有同义词兜底；`expanded=true` 时说明用了扩展词。
- `brief` 给单条风格的字号、四段节拍、SFX/BGM、checks 和 attribution，可直接进写作阶段。

- 查询按空白分词；默认 `videoFit=core`，`--fit optional` 看 App 类，`--fit all` 全看。
- `search` 只回 3 个候选：id / 名称 / 温度 / 还原度 / 样张绝对路径 / 摘要。
- `get` 回全字段：视觉 DNA、上游参考、must/forbid、色板锚点、字体、运动/节奏/声音。旧 ID `P01–P16` 仍可 `get`。
- `get` 默认 4000 字符，超出 `truncated=true`；要全量加 `--max-chars 20000`。
- 先宽后窄：两三个关键词拿候选，再用分区/温度/画幅收敛。

## 用风格（顺序）

1. 读 `calibration.md` 写五刻度；2. `search` 定 2–3 个候选并看样张；3. `get` 取约束；4. 读 `motion-adaptation.md` 定运动；5. 按 `preset-pipeline.md` 转换；6. `hfx check` + WCAG AA 抽查。
- 一次只读当前分区速查表；不要 6 张全读，更不要把 85 条灌进上下文。
- 出三版：读 `directions.md`；六卡选三版，每版只看自己的卡与样张，不参考已做版本；首屏主图不许跨版复用。
- 同片只用 1 个主风格；混搭时主风格占 ≥70% 画面。
- 还原度 <70% 必须标注降级；<85% 在交付说明写缺口。

## 窄桥

1. 不看样张不选风格。
2. 不照抄条目 hex/字体；用 `color-protocol.md` 从内容推导。
3. 远程字体必须下载 woff2 本地化，过 `mcp__orca_video__hf_verify`。
4. 禁 `repeat:-1` / `Math.random()` / `Date.now()` / hover/click/scroll 触发。
5. 标题 ≥60px / 正文 ≥20px / 标签 ≥16px；9:16 按安全区重排。
6. 过 `hfx check` 才交付；暗色电影风按 `--no-contrast` 策略并记录。
7. 生成物写 `<!-- style-source: <id> · alchaincyf/huashu-design v3.5.0 · MIT -->`。
8. 数据只写 `~/.orca-agent/presets/cache/`，绝不写进 skill 或 assets 目录。
9. 上游样张与文字冲突时以样张为准，并记进交付说明。
10. 三版不要同温度/同外观家族；同一张作品图或首屏图不许跨版复用。

## 品味

- 先看样张再读文字；名字会骗人。
- 三个方向不要同气质；大胆款占候选多数，抵抗模型的安静默认。
- 具体胜过概括：写「网格断点 + 字号反差」，不写「高级感」。
- 风格服务内容；内容与风格冲突时换风格，不改内容。
- 克制：全片只留一处 120% 精致，其余 80% 恰到好处。