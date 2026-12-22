#!/usr/bin/env python3
"""
打包离线双击 (file://) 兼容单文件脚本 dist/standalone.bundle.js
使网站既保留清晰的 src/ ES6 模块化源码（用于本地 HTTP 服务与 Vercel 部署），
又支持评审教师在无服务器环境下直接双击 index.html 完整体验 WebGL 3D 点云与词向量交互。
"""
import base64
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODULES = [
    "src/data/profile.js",
    "src/data/projects.js",
    "src/data/experiments.js",
    "src/interactive/AmbientParticles.js",
    "src/interactive/PointCloudStage.js",
    "src/interactive/ProjectDetailView.js",
    "src/interactive/ExperimentsLab.js",
    "src/main.js",
]

out_lines = [
    "/* AUTO-GENERATED OFFLINE FILE:// BUNDLE — DO NOT EDIT DIRECTLY; EDIT src/ INSTEAD */",
    "(function () {",
    "  'use strict';",
]

# Embed manifest, word2vec sample, and base64 .ply binary buffers
manifest_path = os.path.join(ROOT, "assets/pointclouds/manifest.json")
w2v_path = os.path.join(ROOT, "assets/data/word2vec_sample.json")
with open(manifest_path, "r", encoding="utf-8") as f:
    out_lines.append("  window.__PDA_PLY_MANIFEST__ = " + f.read().strip() + ";")
with open(w2v_path, "r", encoding="utf-8") as f:
    out_lines.append("  window.__PDA_W2V_SAMPLE__ = " + f.read().strip() + ";")

ply_b64 = {}
for key in ["qinglong", "zhuque", "bahu_lion", "qilin", "palace", "nantianmen"]:
    bp = os.path.join(ROOT, "assets/pointclouds", f"{key}.bin")
    with open(bp, "rb") as bf:
        ply_b64[key] = base64.b64encode(bf.read()).decode("ascii")
out_lines.append("  window.__PDA_PLY_B64__ = " + json.dumps(ply_b64) + ";")

for rel in MODULES:
    full = os.path.join(ROOT, rel)
    with open(full, "r", encoding="utf-8") as mf:
        code = mf.read()
    # Strip ES module import lines and export keywords
    code = re.sub(r"^\s*import\s+[\s\S]*?from\s+['\"][^'\"]+['\"];?\s*$", "", code, flags=re.MULTILINE)
    code = re.sub(r"^\s*export\s+(async\s+function|function|const|let|class)\b", r"\1", code, flags=re.MULTILINE)
    out_lines.append(f"\n  // --- {rel} ---")
    out_lines.append(code)

out_lines.append("})();\n")

dist_dir = os.path.join(ROOT, "dist")
os.makedirs(dist_dir, exist_ok=True)
bundle_path = os.path.join(dist_dir, "standalone.bundle.js")
with open(bundle_path, "w", encoding="utf-8") as out_f:
    out_f.write("\n".join(out_lines))

print(f"Generated {bundle_path} ({os.path.getsize(bundle_path) / 1024:.1f} KB)")
