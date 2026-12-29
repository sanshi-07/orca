# 静态风格 → 视频运动

> 风格条目描述的是静态版面。视频要补：画幅、运动、节奏、声音、字幕。
> 一切运动必须确定性：禁 `repeat:-1`、`Math.random()`、`Date.now()`、hover/click/scroll 触发。
> 单条风格的字号、四段节拍和 checks 可用 `style.mjs brief <id> --frame 16:9 --seconds 30` 生成；现代网页原型见 `web-archetypes.md`。

## 画幅与安全区

| 画幅 | 用法 | 文字 |
|---|---|---|
| 16:9 | 默认成片、发布会、讲解 | 标题 ≥60px；单行 ≤24 字；安全区 90% |
| 9:16 | 短视频、竖版叙事 | 标题 ≥56px；单行 ≤14 字；上下留 12% 给字幕/UI |
| 3:4 | 小红书图文/封面 | 正文 ≥42px；标签 ≥32px；首图独立成立 |
| 1:1 | 信息卡、封面 | 标题 ≥64px；信息层级 ≤3 |

## 按温度定运动

| 温度 | 入场 | 转场 | 节奏 | easing |
|---|---|---|---|---|
| 大胆 bold | mask wipe、scale push、硬切 | 硬切、白闪、位移撞入 | 1.5–2.2s/镜 | power3.out / expo.out |
| 中性 neutral | slide reveal、stagger fade、轻视差 | 滑动、遮罩 | 2.5–3.5s/镜 | power2.out |
| 安静 quiet | 慢 fade、hold、drift | 溶解、留白切换 | 3.5–5s/镜 | sine.inOut |

## 叙事节奏：Slow–Fast–Boom–Stop

1. **Slow**：开场慢，给观众建空间（1.5–3s）。
2. **Fast**：信息加速，切点变密（0.5–1.2s/镜）。
3. **Boom**：高潮只给一个视觉事件（大字/大图/关键数字）。
4. **Stop**：关键结果前停 0.3–0.5s；结尾 hold，不 fade to black。

均匀节奏是技术演示；有节奏才是叙事。

## 分区专属

| 分区 | 运动母题 | 注意 |
|---|---|---|
| PPT/演示 | 大字入场、图表生长、章节切换 | 一镜一个观点；不要整页 fade |
| 信息图 | chart grow、line draw、counter roll | 关键数值直接标注；不依赖 hover |
| 网页 | 版式平移、卡片 stagger、视差 | 保留版面结构，不要逐元素乱飞 |
| App | 设备框、界面推近、状态切换 | 9:16 安全区；控件不贴边 |
| 中文/东亚 | 竖排字揭示、墨迹、书页翻动 | 断行与留白是主角；慢 |
| 小红书 | 卡片滑入、封面 hold、条目错位 | 首图 1.5s 内说清主题 |

## 节奏参数

- stagger：30–50ms；超过 80ms 会显得拖。
- 关键结果前 pause：≥300ms。
- 同一元素跨镜持续：选 1–2 个 hero element 贯穿，scene 之间 morph，不整页切换。
- 视觉密度：每 10s 至少 2 个信息层级变化；连续 3 镜只有文字+框 = 退回重做。

## 声音（默认带）

| 温度/场景 | SFX（orca-agent 自带） | BGM |
|---|---|---|
| bold | impact-bass-1、whoosh-short、riser | propulsive |
| neutral | whoosh、pop、click-soft | steady |
| quiet | click-soft、chime | ambient |
| 数据 | ping | steady |
| 终端 | key-press、typing | steady |
| 像素/游戏 | glitch-1、pop | propulsive |

发布 hero 约 6 个 SFX/10s；工具演示 0–2 个/10s。用户说「不要音频」才跳过。

## 自检（交付前）

1. 每镜结束是否「落」得稳，而不是停住？
2. 关键结果前是否有 ≥300ms pause？
3. 转场是否只服务叙事，不是炫技？
4. 字幕是否在安全区、与主字体协调？
5. 是否有 `repeat:-1` / 随机 / 远程字体 / hover 残留？
6. 过 `hfx check`；WCAG AA 抽查主要前景/背景。