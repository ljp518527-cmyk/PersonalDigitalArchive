# 李佳蓬 · 个人数字作品档案馆 (Immersive Digital Archive)

面向数字艺术、空间三维点云、滚动叙事影像与跨进程 AI 认知工程的沉浸式个人数字作品档案馆。

## 0. 在线公网访问入口（腾讯云 CloudBase 静态托管）

- **公网主入口**：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/
- **线上卷宗直达**：
  - 《云起千拱》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/yunqi
  - 《四方祥瑞——法天象地》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/fatian
  - 《成都来电》：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/chengdu
  - `LuminaLite`：https://convenient-buzzard-d2cgte4778f0c-1572010506.tcloudbaseapp.com/pro/#work/lumina

## 1. 本地运行与静态部署（零构建依赖）

本项目保持纯静态相对路径架构，直接兼容腾讯云 CloudBase 子路径（如 `/pro/`）及本地 HTTP 服务：

```bash
cd PersonalDigitalArchive
python3 -m http.server 8000
```
访问 `http://localhost:8000` 即可浏览。

同时保留离线双击降级支持：在 Finder / 资源管理器直接双击 `index.html`（`file://` 协议）时会自动加载 `dist/standalone.bundle.js`。（若修改了 `src/` 模块，执行 `python3 scripts/pack_standalone.py` 即可同步更新离线包。）

## 2. 空间叙事与视觉动效架构

- **序厅 → 第一章《云起千拱》**：`Three.js` 金属/黑曜石斗拱挑梁装置 + 源生 `nantianmen.ply` 三维建筑点云 + GLSL 光学景深散焦着色器 → 滚动推进穿拱与定向粒子解构 → **48 帧预渲染 Canvas 图像序列**层层营造 → **全屏视频 Sticky Zoom-out** 平滑收缩归入作品卷宗。
- **第二章《四方祥瑞——法天象地》**：大幅实景舞台摄影画幅开合（Clip-path Shutter Reveal）、前后景双联视差与四方神兽实景切换画廊（纯真实图片展陈，详情页支持源生 `.PLY` 三维点云雕塑检视）。
- **第三章《成都来电》**：2.25:1 变形宽银幕构图 + **36 帧城市三维彩带滚动图像序列** + 横向滑行电影分镜胶片轨 + 宽屏成片影院。
- **第四章 `LuminaLite`**：Claude / Anthropic 风格明亮暖石纸本高对比度编辑空间，聚焦真实浏览器扩展 Retina 界面流程、4 字节二进制 IPC 架构与实机演示视频。
- **第五章 馆藏总目、算法实验与创作者志**：保留分类筛选、可点击技术知识图谱、7 项工程实验（含爱恩斯坦棋概率沙盒与 44.1 万词中文 Word2Vec 真实词向量余弦检索）、`⌘K` 索引面板以及底部实时 `FPS / 性能分级 / WebGL 休眠状态` 遥测。

## 3. 版本回滚说明

重设计前基线已固化为 Git 标签 `v1.0-pre-redesign` 与备份分支 `backup/v1-pre-redesign`：

```bash
# 如需一键回滚至重设计前版本：
git checkout v1.0-pre-redesign
# 或将 main 重置回上一版基线：
git reset --hard v1.0-pre-redesign
```
