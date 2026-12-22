# 个人数字作品档案（Personal Digital Archive）
## 全量真实素材清单与实施方案报告

> 严格依据《任务书.txt》第十一章与第十六章编制。所有项目资料、截图、视频、三维点云与词向量数据均提取自工作目录真实工程素材，已对个人敏感信息（电话号码、出生年月、政治面貌、证件照）执行脱敏保护。

---

## 一、全量真实素材盘点清单

### 1.1 演示视频素材
| 源文件路径 | Web 档案路径 | 分辨率 / 帧率 | 时长 | 对应项目与用途 |
| :--- | :--- | :--- | :--- | :--- |
| `云起千拱演示视频.mp4` | `assets/yunqi.mp4` | 1920×1080 · 60fps (H.264 Web) | 03:40 (220.8s) | 《云起千拱》核心成果展映与四章节时间戳定位播放 |
| `法天象地/四方祥瑞——法天象地 展示视频.mp4` | `assets/fatian.mp4` | 2560×1600 母带 → 1280×800 · 60fps | 01:03 (63.5s) | 《四方祥瑞——法天象地》舞台展演实录与手势切景验证 |
| `最终作品——成都来电.mp4` | `assets/chengdu.mp4` | 2958×1664 母带 → 1280×720 · 60fps | 00:41 (41.3s) | 《成都来电》成片展映与六幕滚动叙事分镜联动 |
| `LuminaLite/演示视频.mp4` | `assets/lumina.mp4` | 2216×1440 母带 → 1280×832 · 30fps | 03:15 (195.7s) | `LuminaLite` 知乎/小红书/DeepSeek 全链路实机录屏 |

### 1.2 真实项目高清关键帧与简历内嵌原图（共 37 张）
| 档案资源目录 | 文件列表 | 来源说明 | 用途 |
| :--- | :--- | :--- | :--- |
| `assets/images/yunqi/` | `scene_taihedian.jpg`, `scene_tengwangge.jpg`, `scene_anjibridge.jpg`, `scene_archtour.jpg`, `tech_dougong.jpg`, `process_aggregate.jpg`, `tech_fluid_flood.jpg`, `scroll_transition.jpg`, `tech_gesture_guide.jpg`, `tech_particles.jpg` | 从 `云起千拱演示视频.mp4` 原始 1080p 母带按章节抽取 | 首页主视觉、四场景切换器、技术拆解与制作过程 |
| `assets/images/fatian/` | `panorama_four.jpg`, `beast_qinglong.jpg`, `beast_zhuque.jpg`, `beast_lion.jpg`, `beast_qilin.jpg`, `beast_qilin_palace.jpg`, `td_gesture_live.jpg`, `resume_stage_close.jpg`, `resume_td_editor.jpg` | 2560×1600 视频母带抽取 + `李佳蓬-个人简历2.pdf` 第 3 页 2.5K 原图无损提取 | 四方神兽方位切换、TouchDesigner 手势节点网络过程展示 |
| `assets/images/chengdu/` | `shot_01_logo.jpg` 至 `shot_07_hello.jpg`, `resume_ring_clean.jpg`, `resume_hello_clean.jpg` | 2958×1664 视频母带抽取 + 简历第 4 页 2.5K 原图无损提取 | 《成都来电》六幕滚动叙事粘性画幅与制作过程 |
| `assets/images/lumina/` | `ui_zhihu_score.jpg`, `ui_zhihu_summary.jpg`, `ui_xhs_score.jpg`, `ui_xhs_comments.jpg`, `ui_deepseek_relay.jpg` | 2216×1440 Retina 演示母带抽取 | `LuminaLite` 产品模块切换与原位评论染色展示 |
| `assets/images/experiments/` | `port_scanner.jpg`, `unity_parkour.jpg`, `word2vec_loss.png`, `word2vec_pca.png` | 简历第 4–5 页内嵌原图提取 + `Word2Vec/` 目录实验图表 | 技术实验区真实界面与收敛曲线灯箱检视 |

### 1.3 工程源生三维点云与算法数据资产
| 源工程文件 | Web 量化缓冲文件 | 源生规模 | 交互用途 |
| :--- | :--- | :--- | :--- |
| `法天象地/TD/long.ply` | `assets/pointclouds/qinglong.bin` | 42,600 RGB 顶点 | 东方青龙 WebGL 三维点云实时环视与粒子重组 |
| `法天象地/TD/Bird.ply` | `assets/pointclouds/zhuque.bin` | 15,519 RGB 顶点 | 南方朱雀 WebGL 三维点云实时环视与粒子重组 |
| `法天象地/TD/Lion .ply` | `assets/pointclouds/bahu_lion.bin` | 16,213 RGB 顶点 | 西方瑞狮 WebGL 三维点云实时环视与粒子重组 |
| `法天象地/TD/Qilin.ply` | `assets/pointclouds/qilin.bin` | 223,930 RGB 顶点 | 祥瑞麒麟 WebGL 三维点云实时环视与粒子重组 |
| `法天象地/TD/palace.ply` | `assets/pointclouds/palace.bin` | 14,653 RGB 顶点 | 古殿天宫 WebGL 三维点云实时环视 |
| `法天象地/TD/nantianmen.ply` | `assets/pointclouds/nantianmen.bin` | 317,148 RGB 顶点 | 古建南天门 `Threshold` 自下而上层层聚合算子交互演示 |
| `Word2Vec/word_vectors.csv` | `assets/data/word2vec_sample.json` | 74 词 × 50 维导出样本 | 技术实验区真实中文词向量余弦相似度实时检索 |

---

## 二、技术选型与架构实施方案

1. **技术选型**：采用原生 HTML5 + CSS3 设计令牌系统 + 模块化 ES6 (`type="module"`) + 原生 WebGL Shader 点云管线（含 2D Canvas 降级兜底）。针对本机无 Node 构建工具链环境及校园离线演示场景优化，零外部 CDN 阻塞，开箱即运行、可直接静态部署至 Vercel。
2. **页面与模块结构**：
   - `index.html` / `styles.css`：单页五段主体（`HOME` / `PROJECTS` / `EXPERIMENTS` / `ABOUT` / `CONTACT`）+ Hash 路由同步的七段式沉浸详情视图（`#work/:id`）+ 技术标签抽屉 + `⌘K` 检索面板 + 原图灯箱。
   - `src/data/{profile,projects,experiments}.js`：视图与数据完全解耦。
   - `src/interactive/{PointCloudStage,ProjectDetailView,ExperimentsLab}.js`：按需挂载与销毁交互实例，后台零空转粒子消耗。
3. **五天开发任务闭环对照**：
   - **Day 1（素材盘点与架构）**：全量提取简历文本/内嵌截图、四部视频分镜与 `.ply` 点云缓冲，确立展馆暗色/纸本浅色视觉规范。（已完成）
   - **Day 2（主体页面与真实资料）**：完成首屏三大代表作联屏、四分类筛选、关于页分级技术栈与隐私脱敏联系方式。（已完成）
   - **Day 3（七段式详情与专属交互）**：完成《云起千拱》场景切换与技术拆解、《法天象地》神兽导航与源生点云检视、《成都来电》六幕滚动叙事、`LuminaLite` 产品模块与 IPC 协议帧透视。（已完成）
   - **Day 4（技术实验沙盒与响应式调优）**：完成 7 项技术实验档案抽屉、桌面/平板/移动端响应式适配与无障碍键盘交互。（已完成）
   - **Day 5（静态部署与校验）**：配置 `vercel.json` 缓存头，完成本地 HTTP 服务全链路资源加载与零报错验收。（已完成）
