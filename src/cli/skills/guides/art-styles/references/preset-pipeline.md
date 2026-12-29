# 画风预设管线（preset-pipeline）

`assets/presets/registry.json` 是纯索引：只存风格记录（关键词 / 简述 / 视频化约束 / 开源地址 / pin / license），**不存转换代码**。agent 按需拉开源库现场转换。本文定义转换规则。

风格选择入口是 `skills/art-styles/`：先用 `style.mjs search` 找 2–3 个候选、看 `assets/presets/specimens/*.jpg` 样张，再 `get` 取约束；旧 `P01–P16` 已作为别名并入。registry 由 `import-huashu.mjs` 从 huashu-design v3.5.0 生成，MIT。

## 何时用

- 用户点风格、或 composition 需要明确画风时：先 `style.mjs search`，再看样张。
- 匹配到记录 → 按其 `origin` / `source` 拉取参考 → 按 `constraints` 转换。
- 没匹配到 → 直接问用户要参考地址，转换规则同下，产物同样缓存。

## 转换流程

1. **提取**：从 `origin.path` / 样张 HTML 拉取参考（GitHub raw / jsdelivr / 站点 CSS）。主题库（daisyUI 等）直接抽 CSS 变量；组件库读关键组件的样式结构。`get` 返回的 `video` / `audio` 字段给出画幅、运动、节奏与 SFX 建议。
2. **降交互**：hover / click / scroll 触发一律删除，改为 `paused: true` 时间轴上的显式关键帧（`from()` 入场 / `to()` 出场）。`Math.random()` 换固定种子或预生成值。禁 `repeat: -1`。
3. **本地化**：远程字体下载 woff2 写本地 `@font-face`（远程字体过不了 `mcp__orca_video__hf_verify`）。字号换算到视频安全线：标题 60px+ / 正文 20px+ / 标签 16px+。满帧终态优先：先建满帧终态，再从终态回写入场。
4. **校验**：转换产物写进 composition 后必须过 `hfx check`；对比度按 WCAG AA 抽查主要前景/背景对。不过关不许交付。
5. **溯源**：composition 里用到的风格来源写成 HTML 注释 `<!-- style-source: Magic UI · https://github.com/magicuidesign/magicui · MIT -->`，紧跟在 `#root` 后。

## 缓存

首次转换成功（过了 check）后，把 `tokens.css` 与可复用场景片段缓存到：

```
~/.orca-agent/presets/cache/<source-hash>/
```

`<source-hash>` = url + ref 的短 hash。后续视频同风格直接复用缓存；上游 ref 变化时缓存失效重转。缓存只是加速，不是事实源——registry 才是。

## 约束优先级

registry 条目的 `constraints.must` / `constraints.forbid` **高于**开源库原始写法。开源库是视觉底稿，不是行为规范：它带 hover、带随机、带远程字体，全都要按本管线改掉。
