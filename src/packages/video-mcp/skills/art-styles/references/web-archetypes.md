# 现代网页原型 → 风格与运动

> 原型是检索入口，不是风格。先定页面要解决的问题，再从 85 条里找机制；
> 不抄具体作品、提示词、文案或素材。参考公开画廊时只借结构关系，不借表达；
> 商用按对方许可单独取得授权。

## 16 类原型

| 原型 | 首选（先看样张） | 备选 | 运动母题 |
|---|---|---|---|
| Agency / 创意工作室 | hs-web-01 编辑粗野 | hs-web-03 孟菲斯、hs-web-06 时装大字 | 大字硬切、作品全幅推近 |
| AI 产品 | hs-web-13 玻璃 Bento | hs-web-16 终端软未来、hs-ppt-09 Bento | 日志逐行、光带扫过、Bento stagger |
| SaaS / 工具 | hs-web-15 彩虹文档 | hs-web-13、hs-ppt-09 Bento | 卡片 stagger、图表生长 |
| 3D / 互动 | hs-web-04 糖果 3D | hs-app-03 玩味材质、hs-ppt-08 Y2K 大字 | scale push、分层视差；真 3D 降级为 2.5D |
| 作品集 / Portfolio | hs-web-18 深色画廊 | hs-web-12 暖色出版、hs-web-20 日式留白 | 画廊揭示、慢 drift |
| 落地页 / Landing | hs-ppt-04 全幅渐变 | hs-web-06 时装大字、hs-web-02 撞色 | hero mask wipe、分区吸附 |
| Hero / 首屏 | hs-web-06 时装大字 | hs-web-19 Swiss 极致黑白、hs-ppt-02 黑底巨型数字 | 3 秒内说清主题；一处 120% |
| 定价 / Pricing | hs-web-15 | hs-ppt-09、hs-app-04 友好金融 | 价格卡 stagger、数字 roll |
| 商店 / 时尚 | hs-web-06 | hs-east-05 汉字海报、hs-web-03 孟菲斯 | 编辑式裁切、产品硬切 |
| 地产 / 建筑 | hs-web-18 | hs-web-20 日式留白、hs-app-06 地形 | 慢摇、平面图线稿生长 |
| 餐饮 / 食品 | hs-ppt-06 玩味手绘 | hs-web-12、hs-xhs-02 贴纸本 | 微距静帧、手绘 pop |
| 旅行 / 酒店 | hs-app-06 | hs-ppt-04、hs-info-08 地图主角 | 路线 draw、地图推近 |
| 健康 / 身心 | hs-app-09 健康色码 | hs-app-11 柔和鼓励、hs-info-17 白之留白 | 呼吸式 fade、环形数据生长 |
| 金融 / Crypto | hs-app-04 | hs-web-16、hs-info-09 新闻图表 | ticker stagger、折线 draw |
| 汽车 / 工业 | hs-app-01 硬件面板 | hs-web-08 声波暗色、hs-ppt-02 巨型数字 | 机械遮罩、参数逐条点亮 |
| Sections / 通用区块 | hs-ppt-09 | hs-web-13、hs-info-20 瑞士网格 | 一屏一个观点；区块间只变一个变量 |

## 选型顺序

1. 写一句「这个页面替谁解决什么问题」，不要先写风格名。
2. 按原型选 2–3 个候选；`style.mjs search` 对 `互动 / 落地页 / 定价页 / 3D` 等词有同义词兜底。
3. 打开 `specimen.preview` 看样张；再用 `get` 读 must/forbid。
4. `brief <id> --frame 16:9 --seconds 30` 拿字号、节拍、音效和自检清单。
5. 按 `motion-adaptation.md` 落地；`hfx check` + WCAG AA。

## 页面叙事

| 段落 | 占比 | 任务 |
|---|---|---|
| Hero | 0–15% | 3 秒说清是谁、做什么、为什么现在看 |
| Context | 15–40% | 给出问题/旧方案，不堆功能 |
| Mechanism | 40–65% | 用界面/数据/流程证明怎么做到 |
| Proof | 65–85% | 一个关键数字或真实案例 |
| Close | 85–100% | 一句行动指令 + hold |

- 一个页面只留一个 hero 视觉事件；其余段落服务它。
- 每 10 秒至少一次信息层级变化；连续三屏「标题 + 三卡」= 退回重做。
- 页面原型是结构，不是配色；配色仍按 `color-protocol.md` 从品牌/内容推导。

## 反抄袭边界

- 只借机制：信息顺序、网格关系、数据形状、交互节奏。
- 不借表达：具体配色、字体、插画、文案、动效曲线、作品图。
- 不复制画廊里的提示词/源码/截图；不使用未授权的作品做首屏。
- 参考站点的作品本身有版权；商用按 paid license 或单独授权，不抓取、不转售、不共享账号。