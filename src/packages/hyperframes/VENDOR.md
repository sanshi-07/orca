# HyperFrames（vendored）

这是 HyperFrames **0.9.94** 的 vendored 构建产物，作为独立 workspace 包 `src/packages/hyperframes/` 维护（自带 `package.json` 和运行时依赖，不依赖 orca-agent）。`pnpm run build:hyperframes` 会把 `bin/`、`dist/` 与完整依赖闭包输出到 `out/agents/hyperframes/`；产物可脱离仓库独立运行，外部 agent / 脚本也可直接调用，见 `README.md`。

## 平台实际使用

| 入口 | 用途 |
|---|---|
| `bin/hyperframes.mjs` | 唯一 CLI 入口；orca-agent 的 `hf.ts` / `hfx` 通过 `VIDEO_OPS_HYPERFRAMES_BIN`、`ORCA_HYPERFRAMES_DIR` 或同级 `agents/hyperframes` 定位 |
| `dist/cli.js` | 命令分发与渲染/预览实现 |
| `dist/studio/` | Studio 静态资源（preview 服务） |

保留命令：`preview` / `render` / `lint` / `check` / `validate` / `timeline` / `doctor`。
其余上游命令（add / capture / open / audio / beats / inspect / keyframes / layout / snapshot / info / compositions / normalize-audio）已从命令表和帮助中移除。

## 补丁（换 `dist/` 后必须按顺序重跑）

```bash
cd src/packages/hyperframes && npm run patch:hyperframes
# 等价于 pnpm --filter hyperframes run patch:hyperframes
```

等价于依次执行 `apply-cli-profile.mjs` → `apply-runtime-fallbacks.mjs` → `apply-studio-profile.mjs` → `apply-studio-cn.mjs`。

- `apply-cli-profile.mjs`：把 CLI 命令面收敛到上表 7 个命令。
- `apply-runtime-fallbacks.mjs`：把 `stripJsCommentsParserSafe` 的可选 `esbuild` 动态 import 移进已有的 try/catch，缺少 esbuild 时回退为原脚本。
- `apply-studio-profile.mjs`：四面板固定布局、检查器只留文本/样式/布局、移除导出/快捷键/手势入口；`Vu` 面板元数据必须保留，否则渲染崩溃。
- `apply-studio-cn.mjs`：中文显示层，词表见 `patches/studio-cn-map.json`。

补丁均为幂等构建产物修改；锚点缺失会直接报错，说明上游布局变了，需要重新推导补丁。

## 已移除的上游能力

登录 / 云 / 部署 / 发布 / 分享 / 计费 / 遥测 / 技能安装 / Figma / TTS / 语音 / 转写 / 素材市场 / 媒体处理等模块，以及 Studio 的 variables / renders / assets / catalog / layers / code / slideshow 面板。