# 风格库索引（85 种）

> 先看样张再读文字。风格库是「没思路时翻的弹药」，不是必选清单；内容与品牌永远优先。
> 数据源：huashu-design v3.5.0（MIT），每条都记录上游路径与许可。

## 怎么选（按顺序）

1. **先定产出形态**：16:9 成片 / 9:16 竖版 / 3:4 图文 / 1:1 信息卡。
2. **再定分区**：见下表；判据是形态不是题材。
3. **定温度**：大胆 / 中性 / 安静；三个方向不要同气质。
4. **定还原度**：≥90% 可闭眼做；70–89% 主体可做；<70% 必须标注降级。
5. **最后才定风格名**：用 `style.mjs search` 拿 2–3 个候选，打开样张确认。

## 分区（六个）

| 分区 | 数量 | 适合 | 速查表 | 总览样张 |
|---|---|---|---|---|
| 网页 | 16 | 官网、落地页、Dashboard、产品叙事 | [styles-web.md](styles-web.md) | [sheet](../../../assets/presets/specimens/sheet-web.jpg) |
| PPT/演示 | 18 | 16:9 成片、发布会、路演、知识讲解 | [styles-ppt.md](styles-ppt.md) | [sheet](../../../assets/presets/specimens/sheet-ppt.jpg) |
| 信息图/数据 | 20 | 数据可视化、榜单、解释性画面 | [styles-info.md](styles-info.md) | [sheet](../../../assets/presets/specimens/sheet-info.jpg) |
| App/移动端 | 11 | 9:16 产品演示、界面特写 | [styles-app.md](styles-app.md) | [sheet](../../../assets/presets/specimens/sheet-app.jpg) |
| 中文与东亚 | 12 | 中文内容、书籍/海报/东方气质 | [styles-east.md](styles-east.md) | [sheet](../../../assets/presets/specimens/sheet-east.jpg) |
| 小红书/竖版 | 8 | 9:16 / 3:4 图文、封面、轮播 | [styles-xhs.md](styles-xhs.md) | [sheet](../../../assets/presets/specimens/sheet-xhs.jpg) |

## 温度

| 温度 | 性格 | 用法 |
|---|---|---|
| 大胆 bold | 高对比、大字、撞色、硬切 | 开场、宣言、发布、需要记忆点 |
| 中性 neutral | 秩序、编辑感、可读性优先 | 讲解、产品、信息密度高的段落 |
| 安静 quiet | 留白、低对比、慢节奏 | 收尾、品牌、情绪段落 |

## 还原度

| 区间 | 判断 | 做法 |
|---|---|---|
| ≥90% | 纯 HTML/CSS 可还原 | 直接做，过 hf check |
| 70–89% | 主体成立，个别细节降级 | 交付说明写缺口 |
| <70% | 材质/光影/生成艺术做不了 | 纯色块降级并明确标注，不假装 |

## 检索

命令样例见 [../SKILL.md](../SKILL.md) 的「检索」一节，这里只记语义：

- 默认只返回 3 个候选，`videoFit=core`；`--fit optional` 看 App 类，`--fit all` 全看。
- 现代网页词（互动/落地页/定价页/3D）字面弱命中时会自动加同义词，结果里 `expanded=true`。
- `get` 返回视觉 DNA、上游参考、must/forbid、色板锚点、字体、运动/节奏/声音建议；`brief` 再给字号、节拍和自检。
- 旧 ID `P01–P16` 仍可 `get`；一个别名映射多条时返回 `alternatives`。

## 旧 ID 映射

| 旧 | 新 |
|---|---|
| P01 | hs-web-19 / hs-ppt-16 |
| P02 | hs-web-13 / hs-web-16 |
| P03 | hs-web-12 / hs-ppt-17 |
| P04 | hs-web-01 / hs-web-02 / hs-web-17 |
| P05 | hs-web-08 |
| P06 | hs-info-09 / hs-ppt-19 / hs-info-20 |
| P07 | hs-web-04 |
| P08 | hs-web-16 |
| P09 | hs-web-19 |
| P10 | hs-web-16 |
| P11 | hs-web-13 / hs-app-02 |
| P12 | hs-ppt-18 |
| P13 | hs-info-02 / hs-info-06 |
| P14 | hs-web-04 / hs-app-03 |
| P15 | hs-info-05 / hs-info-13 |
| P16 | hs-ppt-09 / hs-web-13 |

## 配套

| 文件 | 什么时候读 |
|---|---|
| [web-archetypes.md](web-archetypes.md) | 落地页/3D 互动/定价页等 16 类现代网页原型 → 风格与运动 |
| [color-protocol.md](color-protocol.md) | 定色板：采样 → oklch 收敛 → 论证 |
| [typography.md](typography.md) | 字体配对、中文排印、反模式 |
| [motion-adaptation.md](motion-adaptation.md) | 静态风格 → 运动、节奏、声音 |
| [directions.md](directions.md) | 六候选 → 三方向；借机制不借表达；撞车检查 |
| [calibration.md](calibration.md) | 动笔前的五刻度与片型预设 |
| [review.md](review.md) | 六维评审、八问打磨、常见十问 |
| [../SKILL.md](../SKILL.md) | 主流程与窄桥 |
| [preset-pipeline.md](preset-pipeline.md) | 开源 → HyperFrames 转换规则 |

## 纪律

- 一次只读当前分区的速查表；不要 6 张全读。
- 条目里的 hex / 字体是示例锚点，不是配方；必须走 color-protocol 重新推导。
- 生成物写 `<!-- style-source: <id> · alchaincyf/huashu-design v3.5.0 · MIT -->`。