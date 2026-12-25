// 原生高性能 3D 点云渲染与粒子形变引擎（WebGL + Canvas 2D 自动降级兜底）
// 数据源：真实提取自《四方祥瑞——法天象地》工程目录的 CloudCompare 二进制 PLY 三维点云

const pointCloudCache = new Map();
let manifestCache = null;

function decodeBase64ToArrayBuffer(b64) {
  const binStr = atob(b64);
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
  return bytes.buffer;
}

async function loadManifest() {
  if (manifestCache) return manifestCache;
  if (typeof window !== 'undefined' && window.__PDA_PLY_MANIFEST__) {
    manifestCache = window.__PDA_PLY_MANIFEST__;
    return manifestCache;
  }
  const res = await fetch('assets/pointclouds/manifest.json');
  manifestCache = await res.json();
  return manifestCache;
}

async function loadPointCloudBuffer(modelKey) {
  if (pointCloudCache.has(modelKey)) return pointCloudCache.get(modelKey);
  let buf;
  if (typeof window !== 'undefined' && window.__PDA_PLY_B64__ && window.__PDA_PLY_B64__[modelKey]) {
    buf = decodeBase64ToArrayBuffer(window.__PDA_PLY_B64__[modelKey]);
  } else {
    const res = await fetch(`assets/pointclouds/${modelKey}.bin`);
    if (!res.ok) throw new Error(`Failed to load ${modelKey}.bin`);
    buf = await res.arrayBuffer();
  }
  const dv = new DataView(buf);
  const count = buf.byteLength / 10;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const off = i * 10;
    positions[i * 3] = dv.getInt16(off, true) / 10000.0;
    positions[i * 3 + 1] = dv.getInt16(off + 2, true) / 10000.0;
    positions[i * 3 + 2] = dv.getInt16(off + 4, true) / 10000.0;
    // 适度提亮暗部顶点以保证深色展馆舞台辨识度，同时保留源生 RGB 色相比例
    const r = dv.getUint8(off + 6) / 255.0;
    const g = dv.getUint8(off + 7) / 255.0;
    const b = dv.getUint8(off + 8) / 255.0;
    const boost = Math.max(r, g, b) < 0.22 ? 0.35 : 0.12;
    colors[i * 3] = Math.min(1.0, r * 1.18 + boost);
    colors[i * 3 + 1] = Math.min(1.0, g * 1.18 + boost);
    colors[i * 3 + 2] = Math.min(1.0, b * 1.18 + boost * 1.15);
  }

  const parsed = { count, positions, colors };
  pointCloudCache.set(modelKey, parsed);
  return parsed;
}

const MAX_POINTS = 72000;

export class PointCloudStage {
  constructor(mountEl, options = {}) {
    this.mountEl = mountEl;
    this.currentModel = options.initialModel || 'qinglong';
    this.threshold = options.threshold ?? 1.0; // 1.0 = 完全聚合, 0.15 = 高度消散
    this.turbulence = options.turbulence ?? 0.12; // Perlin 风格三维流体扰动强度
    this.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.yaw = 0.32;
    this.pitch = 0.12;
    this.distance = 2.45;
    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.morphProgress = 1.0;
    this.rafId = null;
    this.destroyed = false;
    this.isVisible = true;
    this.startTime = performance.now();

    this.srcPos = new Float32Array(MAX_POINTS * 3);
    this.dstPos = new Float32Array(MAX_POINTS * 3);
    this.srcCol = new Float32Array(MAX_POINTS * 3);
    this.dstCol = new Float32Array(MAX_POINTS * 3);
    this.seeds = new Float32Array(MAX_POINTS);
    for (let i = 0; i < MAX_POINTS; i++) {
      this.seeds[i] = (i * 0.61803398875) % 1.0;
    }
    this.activeCount = 65000;

    this.renderShell();
    this.initRenderer();
    this.bindEvents();
    this.setModel(this.currentModel, true);
    this.startLoop();
  }

  renderShell() {
    this.mountEl.innerHTML = `
      <div class="pointcloud-wrap">
        <canvas class="pointcloud-canvas" aria-label="三维源生点云实时交互检视画布，可拖拽旋转视角"></canvas>
        <div class="pc-hud-top">
          <span class="pc-badge" data-pc-stat>LOADING .PLY POINT CLOUD...</span>
          <span class="pc-badge">拖拽环绕 360° · 滚轮缩放</span>
        </div>
        <div class="pc-controls-bar">
          <label class="pc-slider-group">
            <span>Threshold 聚合度</span>
            <input type="range" min="15" max="100" value="${Math.round(this.threshold * 100)}" data-pc-threshold>
          </label>
          <label class="pc-slider-group">
            <span>Perlin 流体扰动</span>
            <input type="range" min="0" max="100" value="${Math.round(this.turbulence * 100)}" data-pc-noise>
          </label>
          <button type="button" class="mini-action-btn" data-pc-autorotate style="background:rgba(28,25,22,0.82);color:#f5f0e8;border-color:rgba(235,228,216,0.24);">
            ${this.autoRotate ? '暂停自转' : '开启自转'}
          </button>
        </div>
      </div>
    `;
    this.canvas = this.mountEl.querySelector('canvas');
    this.statEl = this.mountEl.querySelector('[data-pc-stat]');
  }

  initRenderer() {
    const gl = this.canvas.getContext('webgl', { antialias: true, alpha: false });
    this.gl = gl;
    if (!gl) {
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const vsSource = `
      attribute vec3 aPosA;
      attribute vec3 aPosB;
      attribute vec3 aColA;
      attribute vec3 aColB;
      attribute float aSeed;

      uniform mat4 uProj;
      uniform mat4 uView;
      uniform float uMorph;
      uniform float uTime;
      uniform float uThreshold;
      uniform float uNoise;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float t = smoothstep(0.0, 1.0, uMorph);
        vec3 basePos = mix(aPosA, aPosB, t);
        vec3 baseCol = mix(aColA, aColB, t);

        // 模拟简历所述：叠加多层连续噪声流体动力学 + 自定义高度耦合 Threshold 消散/聚合函数
        float heightNorm = clamp((basePos.y + 1.0) * 0.5, 0.0, 1.0);
        float revealGate = uThreshold * 1.25 - heightNorm * 0.35 - aSeed * 0.22;
        float dis = clamp(1.0 - smoothstep(-0.15, 0.25, revealGate), 0.0, 1.0);

        float n1 = sin(basePos.y * 5.2 + uTime * 1.6 + aSeed * 6.283);
        float n2 = cos(basePos.x * 4.7 - uTime * 1.3 + aSeed * 12.56);
        float n3 = sin(basePos.z * 5.5 + uTime * 1.1 + n1);
        vec3 curlOffset = vec3(n1 * n2, abs(n3) * 0.75 + dis * 0.65, n2 * n3);

        float amp = uNoise * 0.24 + dis * 0.85;
        vec3 finalPos = basePos + curlOffset * amp;

        vec4 mvPos = uView * vec4(finalPos, 1.0);
        gl_Position = uProj * mvPos;

        float dist = max(0.75, -mvPos.z);
        gl_PointSize = clamp((4.65 * uPixelRatio * (1.0 + dis * 0.36)) / dist, 2.1, 11.8);
        vColor = mix(baseCol, vec3(0.86, 0.52, 0.38), dis * 0.45);
        vAlpha = clamp(1.0 - dis * 0.42, 0.48, 0.98);
      }
    `;

    const fsSource = `
      precision mediump float;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r2 = dot(c, c);
        if (r2 > 0.25) discard;
        float glow = exp(-r2 * 10.0);
        gl_FragColor = vec4(vColor * (0.75 + 0.45 * glow), vAlpha * glow);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    this.program = prog;

    const makeBuf = (data) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      return b;
    };

    this.bufPosA = makeBuf(this.srcPos);
    this.bufPosB = makeBuf(this.dstPos);
    this.bufColA = makeBuf(this.srcCol);
    this.bufColB = makeBuf(this.dstCol);
    this.bufSeed = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSeed);
    gl.bufferData(gl.ARRAY_BUFFER, this.seeds, gl.STATIC_DRAW);

    this.locs = {
      aPosA: gl.getAttribLocation(prog, 'aPosA'),
      aPosB: gl.getAttribLocation(prog, 'aPosB'),
      aColA: gl.getAttribLocation(prog, 'aColA'),
      aColB: gl.getAttribLocation(prog, 'aColB'),
      aSeed: gl.getAttribLocation(prog, 'aSeed'),
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uView: gl.getUniformLocation(prog, 'uView'),
      uMorph: gl.getUniformLocation(prog, 'uMorph'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uThreshold: gl.getUniformLocation(prog, 'uThreshold'),
      uNoise: gl.getUniformLocation(prog, 'uNoise'),
      uPixelRatio: gl.getUniformLocation(prog, 'uPixelRatio')
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  }

  bindEvents() {
    const c = this.canvas;
    const onDown = (x, y) => {
      this.isDragging = true;
      this.lastX = x;
      this.lastY = y;
    };
    const onMove = (x, y) => {
      if (!this.isDragging) return;
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      this.lastX = x;
      this.lastY = y;
      this.yaw += dx * 0.008;
      this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch + dy * 0.008));
    };
    const onUp = () => {
      this.isDragging = false;
    };

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      onDown(e.clientX, e.clientY);
    });
    c.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY));
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);

    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.distance = Math.max(1.35, Math.min(4.2, this.distance + e.deltaY * 0.0018));
      },
      { passive: false }
    );

    const thSlider = this.mountEl.querySelector('[data-pc-threshold]');
    const nsSlider = this.mountEl.querySelector('[data-pc-noise]');
    const rotBtn = this.mountEl.querySelector('[data-pc-autorotate]');

    thSlider?.addEventListener('input', (e) => {
      this.threshold = Number(e.target.value) / 100;
    });
    nsSlider?.addEventListener('input', (e) => {
      this.turbulence = Number(e.target.value) / 100;
    });
    rotBtn?.addEventListener('click', () => {
      this.autoRotate = !this.autoRotate;
      rotBtn.textContent = this.autoRotate ? '暂停自转' : '开启自转';
    });

    this.observer = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    this.observer.observe(this.mountEl);
  }

  async setModel(modelKey, immediate = false) {
    this.currentModel = modelKey;
    try {
      const [manifest, cloud] = await Promise.all([loadManifest(), loadPointCloudBuffer(modelKey)]);
      if (this.destroyed) return;

      // 将当前插值位置快照为起点，实现神兽/古建切换时的丝滑三维粒子重组
      for (let i = 0; i < MAX_POINTS * 3; i++) {
        this.srcPos[i] = immediate
          ? cloud.positions[i % cloud.positions.length]
          : this.srcPos[i] + (this.dstPos[i] - this.srcPos[i]) * this.morphProgress;
        this.srcCol[i] = immediate
          ? cloud.colors[i % cloud.colors.length]
          : this.srcCol[i] + (this.dstCol[i] - this.srcCol[i]) * this.morphProgress;
      }

      for (let i = 0; i < MAX_POINTS; i++) {
        const srcIdx = (i % cloud.count) * 3;
        this.dstPos[i * 3] = cloud.positions[srcIdx];
        this.dstPos[i * 3 + 1] = cloud.positions[srcIdx + 1];
        this.dstPos[i * 3 + 2] = cloud.positions[srcIdx + 2];
        this.dstCol[i * 3] = cloud.colors[srcIdx];
        this.dstCol[i * 3 + 1] = cloud.colors[srcIdx + 1];
        this.dstCol[i * 3 + 2] = cloud.colors[srcIdx + 2];
      }

      this.activeCount = Math.min(MAX_POINTS, cloud.count);
      this.morphProgress = immediate ? 1.0 : 0.0;

      if (this.gl) {
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPosA);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.srcPos);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPosB);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dstPos);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColA);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.srcCol);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColB);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dstCol);
      }

      const meta = manifest[modelKey];
      if (this.statEl && meta) {
        const fileName = meta.source.split('/').pop();
        this.statEl.textContent = `SOURCE: ${fileName} · 源生顶点 ${meta.originalVertices.toLocaleString()} pts (实时采样 ${meta.sampledVertices.toLocaleString()})`;
      }
    } catch (err) {
      if (this.statEl) this.statEl.textContent = '点云资源需通过本地 HTTP 服务加载浏览';
    }
  }

  resizeIfNeeded() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(240, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return dpr;
  }

  buildMatrices(aspect) {
    const fov = (42 * Math.PI) / 180;
    const f = 1.0 / Math.tan(fov / 2);
    const near = 0.1;
    const far = 20.0;
    const nf = 1 / (near - far);

    const proj = new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);

    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const d = this.distance;

    // 先绕 Y 轴旋转 yaw，再绕 X 轴旋转 pitch，并沿 Z 负向推远相机 d
    const view = new Float32Array([
      cy, sy * sp, sy * cp, 0,
      0, cp, -sp, 0,
      -sy, cy * sp, cy * cp, 0,
      0, 0, -d, 1
    ]);

    return { proj, view };
  }

  renderFrame(now) {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame((t) => this.renderFrame(t));
    if (!this.isVisible) return;

    const dpr = this.resizeIfNeeded();
    if (this.autoRotate && !this.isDragging) {
      this.yaw += 0.0038;
    }
    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1.0, this.morphProgress + 0.032);
    }

    const elapsed = (now - this.startTime) * 0.001;

    if (this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0.09, 0.082, 0.074, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.program);
      const { proj, view } = this.buildMatrices(this.canvas.width / this.canvas.height);

      const bindAttr = (buf, loc, size) => {
        if (loc < 0) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };

      bindAttr(this.bufPosA, this.locs.aPosA, 3);
      bindAttr(this.bufPosB, this.locs.aPosB, 3);
      bindAttr(this.bufColA, this.locs.aColA, 3);
      bindAttr(this.bufColB, this.locs.aColB, 3);
      bindAttr(this.bufSeed, this.locs.aSeed, 1);

      gl.uniformMatrix4fv(this.locs.uProj, false, proj);
      gl.uniformMatrix4fv(this.locs.uView, false, view);
      gl.uniform1f(this.locs.uMorph, this.morphProgress);
      gl.uniform1f(this.locs.uTime, elapsed);
      gl.uniform1f(this.locs.uThreshold, this.threshold);
      gl.uniform1f(this.locs.uNoise, this.turbulence);
      gl.uniform1f(this.locs.uPixelRatio, dpr);

      gl.drawArrays(gl.POINTS, 0, this.activeCount);
    } else if (this.ctx2d) {
      // 2D Canvas 软件投影兜底，保证无 WebGL 环境同样可正常交互旋转
      const ctx = this.ctx2d;
      const W = this.canvas.width;
      const H = this.canvas.height;
      ctx.fillStyle = '#06080d';
      ctx.fillRect(0, 0, W, H);
      const cy = Math.cos(this.yaw);
      const sy = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch);
      const sp = Math.sin(this.pitch);
      const scale = Math.min(W, H) * 0.65;
      const step = 3; // 轻量步进保证 60fps
      for (let i = 0; i < this.activeCount; i += step) {
        const idx = i * 3;
        const x0 = this.dstPos[idx];
        const y0 = this.dstPos[idx + 1];
        const z0 = this.dstPos[idx + 2];
        const x1 = x0 * cy - z0 * sy;
        const z1 = x0 * sy + z0 * cy;
        const y2 = y0 * cp + z1 * sp;
        const z2 = -y0 * sp + z1 * cp + this.distance;
        if (z2 <= 0.2) continue;
        const sx = W * 0.5 + (x1 / z2) * scale;
        const syScreen = H * 0.5 - (y2 / z2) * scale;
        const r = Math.round(this.dstCol[idx] * 255);
        const g = Math.round(this.dstCol[idx + 1] * 255);
        const b = Math.round(this.dstCol[idx + 2] * 255);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(sx, syScreen, 2, 2);
      }
    }
  }

  startLoop() {
    this.rafId = requestAnimationFrame((t) => this.renderFrame(t));
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.observer) this.observer.disconnect();
  }
}
