#!/usr/bin/env python3
"""
外部三维点云一键导入与高密度压缩转换脚本
支持输入格式：
  1. .ply (Binary Little-Endian / Binary Big-Endian / ASCII，支持含 RGB 顶点颜色或纯坐标)
  2. .pcd (Point Cloud Library ASCII / Binary xyz + rgb)
  3. .xyz / .pts / .txt (每行 x y z [r g b])
  4. .obj (Wavefront OBJ 网格顶点或三角面均匀密集采样点云)

输出格式：
  紧凑 10-Byte 二进制缓冲 (.bin)：[int16 x, int16 y, int16 z, uint8 r, uint8 g, uint8 b, uint8 lum]
  自动归一化居中至 [-1, 1] 空间，并更新 assets/pointclouds/manifest.json。

用法示例：
  python3 scripts/import_pointcloud.py /path/to/taihedian.ply --key taihedian --max-points 110000
"""
import argparse
import json
import math
import os
import random
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "pointclouds")
MANIFEST_PATH = os.path.join(OUT_DIR, "manifest.json")

PLY_TYPE_MAP = {
    "char": ("b", 1), "int8": ("b", 1),
    "uchar": ("B", 1), "uint8": ("B", 1),
    "short": ("h", 2), "int16": ("h", 2),
    "ushort": ("H", 2), "uint16": ("H", 2),
    "int": ("i", 4), "int32": ("i", 4),
    "uint": ("I", 4), "uint32": ("I", 4),
    "float": ("f", 4), "float32": ("f", 4),
    "double": ("d", 8), "float64": ("d", 8),
}


def parse_ply(path):
    with open(path, "rb") as f:
        fmt = "ascii"
        vertex_count = 0
        props = []
        in_vertex = False
        while True:
            line = f.readline()
            if not line:
                raise ValueError("Invalid PLY: missing end_header")
            s = line.decode("ascii", errors="ignore").strip()
            if s.startswith("format "):
                fmt = s.split()[1]
            elif s.startswith("element "):
                parts = s.split()
                in_vertex = parts[1] == "vertex"
                if in_vertex:
                    vertex_count = int(parts[2])
            elif s.startswith("property ") and in_vertex:
                parts = s.split()
                if parts[1] != "list":
                    props.append((parts[2], parts[1]))
            elif s == "end_header":
                break

        pts = []
        prop_names = [p[0] for p in props]
        ix = prop_names.index("x")
        iy = prop_names.index("y")
        iz = prop_names.index("z")
        ir = prop_names.index("red") if "red" in prop_names else (prop_names.index("r") if "r" in prop_names else -1)
        ig = prop_names.index("green") if "green" in prop_names else (prop_names.index("g") if "g" in prop_names else -1)
        ib = prop_names.index("blue") if "blue" in prop_names else (prop_names.index("b") if "b" in prop_names else -1)

        if fmt == "ascii":
            for _ in range(vertex_count):
                row = f.readline().decode("ascii", errors="ignore").split()
                if len(row) < 3:
                    continue
                x, y, z = float(row[ix]), float(row[iy]), float(row[iz])
                r = int(float(row[ir])) if ir >= 0 else 210
                g = int(float(row[ig])) if ig >= 0 else 175
                b = int(float(row[ib])) if ib >= 0 else 145
                pts.append((x, y, z, r, g, b))
        else:
            endian = "<" if "little" in fmt else ">"
            struct_fmt = endian + "".join(PLY_TYPE_MAP[p[1]][0] for p in props)
            stride = struct.calcsize(struct_fmt)
            raw = f.read(vertex_count * stride)
            unpacker = struct.Struct(struct_fmt).iter_unpack
            for vals in unpacker(raw):
                x, y, z = float(vals[ix]), float(vals[iy]), float(vals[iz])
                if not (math.isfinite(x) and math.isfinite(y) and math.isfinite(z)):
                    continue
                if ir >= 0:
                    rv, gv, bv = vals[ir], vals[ig], vals[ib]
                    if isinstance(rv, float) and rv <= 1.0:
                        r, g, b = int(rv * 255), int(gv * 255), int(bv * 255)
                    else:
                        r, g, b = int(rv), int(gv), int(bv)
                else:
                    r, g, b = 210, 175, 145
                pts.append((x, y, z, max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b))))
    return pts, vertex_count


def parse_xyz(path):
    pts = []
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith("#") or s.startswith("//"):
                continue
            parts = s.replace(",", " ").split()
            if len(parts) < 3:
                continue
            try:
                x, y, z = float(parts[0]), float(parts[1]), float(parts[2])
                if len(parts) >= 6:
                    r, g, b = float(parts[3]), float(parts[4]), float(parts[5])
                    if r <= 1.0 and g <= 1.0 and b <= 1.0:
                        r, g, b = r * 255, g * 255, b * 255
                else:
                    r, g, b = 210, 175, 145
                pts.append((x, y, z, int(r), int(g), int(b)))
            except ValueError:
                continue
    return pts, len(pts)


def parse_obj_sampled(path, target_points=110000):
    verts = []
    faces = []
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if line.startswith("v "):
                p = line.split()
                if len(p) >= 4:
                    x, y, z = float(p[1]), float(p[2]), float(p[3])
                    if len(p) >= 7:
                        r, g, b = int(float(p[4]) * 255), int(float(p[5]) * 255), int(float(p[6]) * 255)
                    else:
                        r, g, b = 212, 172, 140
                    verts.append((x, y, z, r, g, b))
            elif line.startswith("f "):
                tokens = line.split()[1:]
                idxs = [int(tok.split("/")[0]) - 1 for tok in tokens if tok.split("/")[0]]
                for k in range(1, len(idxs) - 1):
                    faces.append((idxs[0], idxs[k], idxs[k + 1]))

    if not faces or len(verts) >= target_points:
        return verts, len(verts)

    # Surface area-weighted triangle sampling for ultra-crisp architectural edges & roofs
    areas = []
    total_area = 0.0
    for i0, i1, i2 in faces:
        v0, v1, v2 = verts[i0], verts[i1], verts[i2]
        ax, ay, az = v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]
        bx, by, bz = v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]
        cx, cy, cz = ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx
        area = 0.5 * math.sqrt(cx * cx + cy * cy + cz * cz)
        total_area += area
        areas.append(total_area)

    import bisect
    rng = random.Random(42)
    pts = list(verts)
    need = max(0, target_points - len(pts))
    for _ in range(need):
        r_area = rng.random() * total_area
        f_idx = bisect.bisect_left(areas, r_area)
        if f_idx >= len(faces):
            f_idx = len(faces) - 1
        i0, i1, i2 = faces[f_idx]
        v0, v1, v2 = verts[i0], verts[i1], verts[i2]
        u, v = rng.random(), rng.random()
        if u + v > 1.0:
            u, v = 1.0 - u, 1.0 - v
        w = 1.0 - u - v
        x = w * v0[0] + u * v1[0] + v * v2[0]
        y = w * v0[1] + u * v1[1] + v * v2[1]
        z = w * v0[2] + u * v1[2] + v * v2[2]
        pts.append((x, y, z, v0[3], v0[4], v0[5]))
    return pts, len(verts)


def write_normalized_bin(pts, out_path, max_points, crop_quantile=0.003):
    rng = random.Random(2026)
    xs = sorted(p[0] for p in pts)
    ys = sorted(p[1] for p in pts)
    zs = sorted(p[2] for p in pts)
    n = len(pts)
    q0 = int(n * crop_quantile)
    q1 = max(q0 + 1, int(n * (1.0 - crop_quantile)) - 1)

    min_x, max_x = xs[q0], xs[q1]
    min_y, max_y = ys[q0], ys[q1]
    min_z, max_z = zs[q0], zs[q1]

    cx = 0.5 * (min_x + max_x)
    cy = 0.5 * (min_y + max_y)
    cz = 0.5 * (min_z + max_z)
    span = max(max_x - min_x, max_y - min_y, max_z - min_z, 1e-6)
    half = span * 0.515

    # Filter out extreme stray outlier points instead of clamping them onto cube walls
    clean_pts = []
    for p in pts:
        nx = (p[0] - cx) / half
        ny = (p[1] - cy) / half
        nz = (p[2] - cz) / half
        if -1.0 <= nx <= 1.0 and -1.0 <= ny <= 1.0 and -1.0 <= nz <= 1.0:
            clean_pts.append((nx, ny, nz, p[3], p[4], p[5]))

    if len(clean_pts) > max_points:
        clean_pts = rng.sample(clean_pts, max_points)
    else:
        rng.shuffle(clean_pts)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    buf = bytearray(len(clean_pts) * 10)
    off = 0
    for nx, ny, nz, r, g, b in clean_pts:
        lum = int(0.299 * r + 0.587 * g + 0.114 * b)
        struct.pack_into(
            "<hhhBBBB",
            buf,
            off,
            int(round(nx * 10000)),
            int(round(ny * 10000)),
            int(round(nz * 10000)),
            max(0, min(255, r)),
            max(0, min(255, g)),
            max(0, min(255, b)),
            max(0, min(255, lum)),
        )
        off += 10

    with open(out_path, "wb") as f:
        f.write(buf)
    return len(clean_pts), round(span, 3)


def convert_file(src_path, key, max_points=96000):
    ext = os.path.splitext(src_path)[1].lower()
    if ext == ".ply":
        pts, orig_count = parse_ply(src_path)
    elif ext == ".obj":
        pts, orig_count = parse_obj_sampled(src_path, target_points=max_points)
    elif ext in (".xyz", ".pts", ".txt", ".pcd"):
        pts, orig_count = parse_xyz(src_path)
    else:
        raise ValueError(f"Unsupported format: {ext}")

    out_bin = os.path.join(OUT_DIR, f"{key}.bin")
    sampled_count, span = write_normalized_bin(pts, out_bin, max_points=max_points)

    manifest = {}
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as mf:
            manifest = json.load(mf)

    manifest[key] = {
        "source": os.path.basename(src_path),
        "originalVertices": orig_count,
        "sampledVertices": sampled_count,
        "bytes": sampled_count * 10,
        "bboxSpan": span,
    }
    with open(MANIFEST_PATH, "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2, ensure_ascii=False)

    print(f"[OK] {key}: {orig_count:,} -> {sampled_count:,} pts ({sampled_count * 10 / 1024:.1f} KB) -> {out_bin}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import 3D point cloud (.ply / .obj / .xyz / .pts) into archive .bin")
    parser.add_argument("input", help="Path to source .ply / .obj / .xyz / .pts file")
    parser.add_argument("--key", required=True, help="Target model key (e.g. nantianmen, taihedian, tengwangge)")
    parser.add_argument("--max-points", type=int, default=96000, help="Target point count (default: 96000)")
    args = parser.parse_args()
    convert_file(args.input, args.key, args.max_points)
