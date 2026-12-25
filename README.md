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

## 2. 空间叙事与视觉动效架构（V3 · Claude × 莫兰迪艺术家画廊定版）

- **全站艺术指导**：采用 **Claude / Anthropic × 莫兰迪艺术家纸本美学**（端正人文衬线标题 + 宣纸微颗粒质感 + 充沛呼吸留白），内置**克劳德暖砂（`#efe9de`）、莫兰迪雾青（`#e5eae2`）、莫兰迪烟粉（`#ece4df`）、克劳德夜墨（`#1a1816`）**四套调色盘二级菜单实时切换。
- **高阻尼物理惯性滚动**：`Lenis`（`lerp: 0.056`, `wheelMultiplier: 0.66`）联动 `GSAP ScrollTrigger`（`scrub: 1.85~2.1s` 粘滞阻尼跟随），即使快速滑动滚轮也能保持画廊运镜般的柔和惯性。
- **二级菜单与渐进式信息收纳**：顶栏设置“作品展厅”与“色系切换”二级浮层，各作品主界面仅保留核心视觉与一句话凝练导语，详细参数、架构与扩展视频全部收纳于按需展开的二级折叠抽屉及底部三页签扩展档案库中。
- **四大核心展品差异化高阻尼滑动缩放叙事**：
  - **序厅 & 《云起千拱》**：接入《云起千拱》真实千万级 CloudCompare 点云（滕王阁 `ten.ply` 200万点、太和殿 `Taihe20.ply` 200万点、赵州安济桥 `zhao.ply` 200万点、单孔古桥 `dukou.ply` 400万点），单场景 **120,000 法线受光粒子**支持点击实时三维弧线形变与高阻尼滚动穿拱解构；第一章配备全屏至双层装裱圆角画框 **Sticky Zoom-out** 缩放归位与详情页四古建点云交互台。（新增外部点云一键导入工具 `scripts/import_pointcloud.py`，支持 `.ply` / `.obj` / `.pcd` / `.xyz`）。
  - **《四方祥瑞——法天象地》**：Sticky 圆角光圈画幅滑动展开（Aperture Shutter Reveal）+ 前后景双层差速视差双联画框 + 二级方位胶囊切换（严格零视频、零人脸工程截图，详情页内置 7.2 万点高密 `.PLY` 神兽点云检视器）。
  - **《成都来电》**：Sticky 3D 透视宽银幕抬升舞台 + 滚动驱动高阻尼横向分镜胶片轨 + 六幕滚动分镜卷宗。
  - **`LuminaLite`**：3D 桌面透视抬升浏览器窗口，主舞台呈现知乎蒸馏、小红书谬误染色与 DeepSeek 追问接力三组真实动态 GIF 实况切换，二级抽屉收纳完整实录视频与 4-Byte 二进制 IPC 架构。

## 3. 版本回滚说明

重设计前基线已固化为 Git 标签 `v1.0-pre-redesign` 与备份分支 `backup/v1-pre-redesign`：

```bash
# 如需一键回滚至重设计前版本：
git checkout v1.0-pre-redesign
# 或将 main 重置回上一版基线：
git reset --hard v1.0-pre-redesign
```
