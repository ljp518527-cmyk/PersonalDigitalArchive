# 李佳蓬 · 个人数字作品档案 (Personal Digital Archive)

面向数字艺术、实时交互展陈、三维城市影像与 AI 认知工程的综合型个人数字作品档案平台。

## 0. 在线公网访问入口

- **公网主入口（腾讯云静态托管）**：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/
- **线上直达示例**：
  - 《云起千拱》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/yunqi
  - 《四方祥瑞——法天象地》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/fatian
  - 《成都来电》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/chengdu
  - `LuminaLite`：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/lumina

## 1. 本地运行方式（支持双击即用与本地服务双模式）

本项目采用自适应双加载架构：
- **方式 A（推荐 · 本地 HTTP 服务 / 线上部署）**：直接加载 `src/` 下的原生 ES6 模块化源码，支持完整的视频流拖动与异步资源加载：
  ```bash
  cd PersonalDigitalArchive
  python3 -m http.server 8000
  ```
  随后在浏览器访问：`http://localhost:8000`
- **方式 B（零配置离线双击浏览）**：直接在 Finder / 资源管理器双击 `index.html`（`file://` 协议），页面将自动切换至内嵌点云与词向量缓冲的 `dist/standalone.bundle.js`，无需启动服务器即可完整体验 WebGL 三维点云旋转、词向量检索与所有项目交互。（若后续修改了 `src/` 下的配置数据，运行 `python3 scripts/pack_standalone.py` 即可同步更新离线包。）

### 深度路由直达示例
- 《云起千拱》展陈档案：`http://localhost:8000/#work/yunqi`
- 《四方祥瑞——法天象地》展演与三维点云档案：`http://localhost:8000/#work/fatian`
- 《成都来电》滚动叙事档案：`http://localhost:8000/#work/chengdu`
- `LuminaLite` 认知蒸馏系统档案：`http://localhost:8000/#work/lumina`

## 2. 核心交互特性一览

1. **首屏三大代表作联屏展台 (`HOME`)**：优先突出展示《云起千拱》，联动《四方祥瑞——法天象地》与《成都来电》，支持轻微鼠标视差与一键入档。
2. **多维分类筛选与技术知识图谱 (`PROJECTS`)**：支持 `All` / `Interactive Experiences` / `Digital Art & Visuals` / `Software & AI` 实时筛选；全站所有技术标签均可点击，弹出真实技术用途说明并支持反查关联作品与实验。
3. **四大核心作品七段式档案与专属深度交互**：
   - **《云起千拱》**：四幕古建场景切换（太和殿/滕王阁/安济桥/千拱巡礼）+ 视频章节时间戳同步播放 + 四模块技术拆解（含源生南天门三维点云 `Threshold` 层层聚合 WebGL 沙盒 + 24-Switch 6 态有限状态机信号路由模拟）。
   - **《四方祥瑞——法天象地》**：四方神兽方位切换 + **4K 现场展演画面 ⇄ 工程源生 `.ply` 三维点云实时环视检视器**（支持青龙、朱雀、瑞狮、麒麟、古殿天宫三维粒子丝滑重组形变、360° 拖拽环绕与 Perlin 湍流调节）。
   - **《成都来电》**：六幕粘性画幅滚动叙事（Scrollytelling）+ 分镜时间戳一键定位播放 + 3× 多设备协同分层渲染管线解析。
   - **LuminaLite**：知乎（78 分）、小红书（40 分）、DeepSeek 自动追问接力真实 Retina 界面切换 + **MV3 Native Messaging 4 字节小端二进制 IPC 长度帧头实时编码检视器**。
4. **紧凑档案式技术实验台 (`EXPERIMENTS`)**：收纳 7 项算法与工程实验，内置**爱恩斯坦棋掷骰命中概率跃迁推演器**与基于真实 `word_vectors.csv` 的**中文 Word2Vec 余弦近邻语义检索器**。
5. **全局体验**：支持 `⌘K`（或 `/`）快速档案索引面板、**暗夜展馆 / 纸本浅色双主题切换**、高清过程原图灯箱、键盘无障碍（`Esc`、`←`、`→`）与 `prefers-reduced-motion` 动态减弱适配。

## 3. 静态部署

项目根目录已配置 `vercel.json`，可直接将 `PersonalDigitalArchive` 目录部署至 Vercel、Cloudflare Pages 或 GitHub Pages，无需额外构建命令。
