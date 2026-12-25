#!/usr/bin/env python3
"""
打包离线双击 (file://) 兼容单文件脚本 dist/standalone.bundle.js
自动将 Three.js ES Module 转换为局部 THREE 命名空间，并内嵌点云与词向量缓冲，
确保公网 HTTP/HTTPS (CloudBase) 与本地 file:// 双击环境均拥有一致的三维与滚动叙事体验。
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
    "src/interactive/PerformanceManager.js",
    "src/interactive/HeroArchScene.js",
    "src/interactive/PointCloudStage.js",
    "src/interactive/ProjectDetailView.js",
    "src/interactive/ExperimentsLab.js",
    "src/main.js",
]

out_lines = [
    "/* AUTO-GENERATED OFFLINE FILE:// BUNDLE — EDIT src/ MODULES INSTEAD */",
    "(function () {",
    "  'use strict';",
]

# 1. Convert three.module.min.js export{a as B,...} into const THREE = (function(){ ... return {B:a,...}; })();
three_path = os.path.join(ROOT, "src/vendor/three.module.min.js")
with open(three_path, "r", encoding="utf-8") as tf:
    three_src = tf.read()

exp_match = re.search(r"export\s*\{([^}]+)\}\s*;?\s*$", three_src)
if not exp_match:
    raise RuntimeError("Could not parse export block from three.module.min.js")

pairs = []
for token in exp_match.group(1).split(","):
    token = token.strip()
    if not token:
        continue
    if " as " in token:
        local_name, exported_name = [x.strip() for x in token.split(" as ", 1)]
        pairs.append(f"{exported_name}:{local_name}")
    else:
        pairs.append(f"{token}:{token}")

three_body = three_src[: exp_match.start()]
out_lines.append("  const THREE = (function () {")
out_lines.append(three_body)
out_lines.append("    return {" + ",".join(pairs) + "};")
out_lines.append("  })();")

# 2. Embed point cloud manifest, word2vec sample, and base64 .ply binary buffers
manifest_path = os.path.join(ROOT, "assets/pointclouds/manifest.json")
w2v_path = os.path.join(ROOT, "assets/data/word2vec_sample.json")
with open(manifest_path, "r", encoding="utf-8") as f:
    out_lines.append("  window.__PDA_PLY_MANIFEST__ = " + f.read().strip() + ";")
with open(w2v_path, "r", encoding="utf-8") as f:
    out_lines.append("  window.__PDA_W2V_SAMPLE__ = " + f.read().strip() + ";")

MAX_OFFLINE_PTS_BYTES = 38000 * 10
ply_b64 = {}
for key in [
    "tengwangge", "taihedian", "zhaozhou",
    "qinglong", "zhuque", "bahu_lion", "qilin", "palace", "nantianmen"
]:
    bp = os.path.join(ROOT, "assets/pointclouds", f"{key}.bin")
    with open(bp, "rb") as bf:
        raw_bytes = bf.read(MAX_OFFLINE_PTS_BYTES)
        ply_b64[key] = base64.b64encode(raw_bytes).decode("ascii")
out_lines.append("  window.__PDA_PLY_B64__ = " + json.dumps(ply_b64) + ";")

# 3. Concatenate ES modules in dependency order
for rel in MODULES:
    full = os.path.join(ROOT, rel)
    with open(full, "r", encoding="utf-8") as mf:
        code = mf.read()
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
