# 字体与排印

> 先定内容类型与语言，再定字体；不要跳到「选个好看的字体」。

## 决策顺序

1. 内容类型：长文 / 数据 / 营销大字 / UI → 决定音阶比例。
2. 语言构成：纯中文 / 中西混排 / 纯西文 → 决定 fallback 链。
3. 温度：大胆 / 中性 / 安静 → 决定对比度来源。
4. 最后才选字体名。

## 字号音阶（按比例推）

| 比例 | 性格 | 适用 |
|---|---|---|
| 1.2 | 平缓 | 数据密集、UI、文档 |
| 1.25 | 通用 | 大多数页面/视频信息层 |
| 1.333 | 标题明显跳出 | 编辑长文、报告 |
| 1.5 | 戏剧性 | 大字报、hero 一屏一句 |

视频安全线：**标题 ≥60px / 正文 ≥20px / 标签 ≥16px**；9:16 竖版按同比例重排，不要直接缩 16:9。层级 ≤5 档；display 巨字用 `clamp()` 或 `vw` 推导。

## 十组开源配对（选摘）

| 配对 | 逻辑 | 温度 |
|---|---|---|
| Newsreader + Geist | 形式对比；Fraunces 平替 | 安静 |
| Source Serif 4 + Source Sans 3 | 同族咬合，报告零翻车 | 安静 |
| EB Garamond + IBM Plex Sans | 时代对比（差 400 年） | 安静文气 |
| Lora + Hanken Grotesk | 屏显衬线 + Söhne 气质 | 中性 |
| Schibsted Grotesk + Source Serif 4 | grotesque 当 display，媒体感 | 中性 |
| Bricolage Grotesque + Newsreader | 粗野 × 文雅 | 大胆 |
| Archivo Black + Inter | 大字报结构；Inter 只当正文 | 大胆 |
| Cormorant Garamond + Work Sans | 高反差奢侈；Cormorant ≥40px 才成立 | 大胆 |
| Geist Mono + Geist | 等宽当标签/编号，不当正文 | 中性技术 |

**已被用烂**：Fraunces display、Inter display、Space Grotesk、Playfair Display。换 Newsreader / Archivo / Schibsted / Cormorant。

## 中文排印

- **fallback 顺序**：西文在前，中文在后，系统中文兜底：
  `font-family: "Geist", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;`
- **正文只在宋/黑/楷里选**；得意黑/老宋只做 display。
- **中文字体最多两个家族/页**；单文件 5–15MB，视频要本地 woff2。
- **禁合成**：`font-synthesis: none;` 中文没有真斜体，合成斜体会扭曲。
- **强调替代**：换字重、荧光笔下划线、换楷体、着重号 `text-emphasis: dot`；不要 faux italic。
- **标点**：直角引号「」『』；`line-break: strict;` 避头尾。
- **行长**：中文 22–38 字/行，最佳 28–32；`max-width: 36em`。
- **行高**：中文比西文高约 0.2；短行 1.6–1.7，长行 1.8–2.0；display 1.1–1.25。
- **字距**：正文 0–0.05em；标题 0；display 巨字 -0.02em–0；中文不要照搬西文 -0.05em。
- **数字**：走西文字体；表格加 `font-variant-numeric: tabular-nums`。

## 每镜字数预算（跟信息密度走）

密度刻度见 [calibration.md](./calibration.md)。保留比例 = 原文有多少话能进片：

| 密度 | 保留 | 一屏/一镜文字 | 做法 |
|---|---|---|---|
| 1–3 | 20–40% | ≤1 句，标题外不再加正文 | 一镜一意，字少到能记住 |
| 4–6 | 50–70% | ≤3 行、共 30 字内 | 一镜一论点，细节扬声器说 |
| 7–8 | 80–90% | 分组，分 2–3 次揭示 | 数据/对比需分组、递进出现 |
| 9–10 | 100% | 拆成几个镜头 | 不要在一帧里塞完 |

9:16 竖版 1080 宽：主标每行 ≤9 字，正文每行 ≤14 字，字幕每行 ≤14 字、最多 2 行。超出就断行或拆镜，不缩字号。

写 `plan.md` 时列两栏：**必须原样保留**（数据、专名、引语）/ **可删可压**（修饰、重复、铺垫）。没有这两栏就是还没想完。

## 反模式

- ❌ 全场 Inter 一把梭（AI 生成页头号指纹）。
- ❌ 中文交给系统 `sans-serif`。
- ❌ faux italic / faux bold。
- ❌ 大标题字距过松。
- ❌ 行长失控、字号档位 >6。
- ❌ 只有 400/700 两档字重。
- ❌ 中文正文用 display 字体整段排。
- ❌ 中文字体放在 fallback 链最前（西文字符被中文字体的难看拉丁吃掉）。

## 视频落地

1. 从风格条目的 `type.families` 取候选，换开源替代。
2. 下载 woff2 到 `composition/assets/fonts/`，写本地 `@font-face`；远程字体过不了 `mcp__orca_video__hf_verify`。
3. 9:16 竖版：标题按字重与断行制造层次，不靠缩小字号。
4. 字幕单独一套：与主风格同族或等宽，保证底部安全区内可读。