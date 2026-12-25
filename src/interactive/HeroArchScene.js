// 艺术序厅 120,000 点高密度三大古建三维点云形变、鼠标划过随机扰动散开与高阻尼滚动解构引擎 (Three.js + GLSL)
// 数据源：真实提取自《云起千拱》百万级 CloudCompare 点云（保留三大核心章目）：
//   1. tengwangge (ten.ply · 1,999,732 源生点 -> 120,000 实时法线受光粒子)
//   2. taihedian  (Taihe20.ply · 1,999,527 源生点 -> 110,000 实时法线受光粒子)
//   3. zhaozhou   (zhao.ply · 1,999,994 源生点 -> 110,000 实时法线受光粒子)
// 核心交互：
//   - 适度增大粒子颗粒度与矿物色彩对比度，古建轮廓与斗拱层次清晰饱满
//   - 8 节点屏幕射线尾迹随机扰动场 (Cursor Wake Turbulence)：鼠标划过点云时，沿途粒子受冲量与随机旋流影响如星砂般打乱散开，随后阻尼回聚成型

import * as THREE from '../vendor/three.module.min.js';

const heroCloudCache = new Map();
const WAKE_NODES = 8;

function decodeBase64Buffer(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr.buffer;
}

const THEME_MINERAL_PALETTES = {
  'claude-sand': {
    isDark: false,
    c1: [0.76, 0.34, 0.20],     // Claude Terracotta (#c25733)
    c2: [0.33, 0.45, 0.37],     // Morandi Pine Sage (#54735e)
    c3: [0.20, 0.17, 0.14],     // Deep Sumi Ink (#332b24)
    rgbMix: 0.38,
    opacity: 0.94
  },
  'morandi-sage': {
    isDark: false,
    c1: [0.22, 0.36, 0.28],     // Deep Celadon Pine (#385c47)
    c2: [0.61, 0.40, 0.31],     // Warm Terracotta Clay (#9c664f)
    c3: [0.19, 0.24, 0.22],     // Dark Pine Ink (#303d38)
    rgbMix: 0.36,
    opacity: 0.94
  },
  'morandi-clay': {
    isDark: false,
    c1: [0.56, 0.30, 0.26],     // Dusty Rose Clay (#8f4d42)
    c2: [0.38, 0.44, 0.35],     // Olive Stone (#617059)
    c3: [0.23, 0.18, 0.17],     // Espresso Umber (#3b2e2b)
    rgbMix: 0.36,
    opacity: 0.94
  },
  'claude-ink': {
    isDark: true,
    c1: [0.92, 0.53, 0.38],     // Luminous Terracotta (#eb8761)
    c2: [0.62, 0.74, 0.65],     // Celadon Mist (#9ebd9f)
    c3: [0.88, 0.75, 0.55],     // Warm Gold Ochre (#e0bf8c)
    rgbMix: 0.45,
    opacity: 0.90
  }
};

const MODEL_CAMERA_PRESETS = {
  tengwangge: { scale: 1.56, yOffset: -0.06, baseYaw: -0.26, pitchBias: 0.05 },
  taihedian:  { scale: 1.68, yOffset: -0.08, baseYaw: -0.34, pitchBias: 0.14 },
  zhaozhou:   { scale: 1.72, yOffset: -0.04, baseYaw: -0.22, pitchBias: 0.08 }
};

export class HeroArchScene {
  constructor(canvas, perf) {
    this.canvas = canvas;
    this.perf = perf;
    this.destroyed = false;
    this.isActive = true;
    this.rafId = null;

    this.currentModel = 'tengwangge';
    this.particleBudget = this.perf.config.heroParticles || 110000;
    this.morphProgress = 1.0;

    this.timelineState = {
      cameraAdvance: 0,
      deconstruct: 0,
      dispersion: 0,
      archRotate: 0
    };

    this.presetCurrent = { ...MODEL_CAMERA_PRESETS.tengwangge };
    this.presetTarget = { ...MODEL_CAMERA_PRESETS.tengwangge };

    this.mouseTarget = { x: 0, y: 0 };
    this.mouseCurrent = { x: 0, y: 0 };

    // 鼠标划过点云的 8 节点动态扰动尾迹环形队列
    this.wakePos = Array.from({ length: WAKE_NODES }, () => new THREE.Vector3(10, 10, 0)); // (ndcX, ndcY, strength)
    this.wakeVel = Array.from({ length: WAKE_NODES }, () => new THREE.Vector3(0, 0, 0));   // (velX, velY, radiusSeed)
    this.wakeCursor = 0;
    this.lastPointerNDC = null;
    this.lastSpawnNDC = { x: 99, y: 99 };

    this.clock = new THREE.Clock();

    if (!this.canvas || !this.perf.webglSupported) return;

    this.initScene();
    this.initPointBuffers();
    this.setArchitecture('tengwangge', true);
    this.bindEvents();
    this.setActive(true);
    this.animate();
  }

  initScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.perf.config.tier !== 'LOW',
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this.perf.config.maxDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 35);
    this.camera.position.set(0.14, 0.12, 3.25);

    this.rootGroup = new THREE.Group();
    this.rootGroup.position.set(0.36, -0.04, 0);
    this.scene.add(this.rootGroup);
  }

  initPointBuffers() {
    const N = this.particleBudget;
    this.posFrom = new Float32Array(N * 3);
    this.posTo = new Float32Array(N * 3);
    this.colFrom = new Float32Array(N * 4);
    this.colTo = new Float32Array(N * 4);
    const flows = new Float32Array(N * 3);
    // 每颗粒子独立的随机三维散射方向与灵敏度种子 (sx, sy, sz, randRadius)
    const scatterSeeds = new Float32Array(N * 4);

    for (let i = 0; i < N; i++) {
      const s1 = (i * 0.61803398875) % 1.0;
      const s2 = ((i * 0.38196601125) + 0.17) % 1.0;
      const s3 = ((i * 0.7548776662) + 0.31) % 1.0;
      const s4 = ((i * 0.5698402909) + 0.53) % 1.0;

      const angle = s1 * Math.PI * 2.0;
      const radial = 0.72 + s2 * 1.35;
      flows[i * 3] = Math.cos(angle) * radial - 0.18;
      flows[i * 3 + 1] = Math.sin(angle) * (radial * 0.72) + (s1 - 0.45) * 0.55;
      flows[i * 3 + 2] = (((i % 53) / 53) - 0.34) * 2.05;

      // 球面均匀伪随机散射向量：保证鼠标划过时粒子朝三维各向无规则炸散，没有生硬圆圈感
      const theta = s3 * Math.PI * 2.0;
      const cosPhi = s4 * 2.0 - 1.0;
      const sinPhi = Math.sqrt(Math.max(0.0, 1.0 - cosPhi * cosPhi));
      const mag = 0.45 + s1 * 0.95;
      scatterSeeds[i * 4] = sinPhi * Math.cos(theta) * mag;
      scatterSeeds[i * 4 + 1] = sinPhi * Math.sin(theta) * mag;
      scatterSeeds[i * 4 + 2] = cosPhi * mag;
      scatterSeeds[i * 4 + 3] = 0.55 + s2 * 0.9; // 个体扰动半径抖动系数
    }

    this.geometry = new THREE.BufferGeometry();
    this.attrPosFrom = new THREE.BufferAttribute(this.posFrom, 3);
    this.attrPosTo = new THREE.BufferAttribute(this.posTo, 3);
    this.attrColFrom = new THREE.BufferAttribute(this.colFrom, 4);
    this.attrColTo = new THREE.BufferAttribute(this.colTo, 4);

    this.geometry.setAttribute('position', this.attrPosTo);
    this.geometry.setAttribute('aPosFrom', this.attrPosFrom);
    this.geometry.setAttribute('aColFrom', this.attrColFrom);
    this.geometry.setAttribute('aColTo', this.attrColTo);
    this.geometry.setAttribute('aFlow', new THREE.BufferAttribute(flows, 3));
    this.geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatterSeeds, 4));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 4.5);

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'claude-sand';
    const pal = THEME_MINERAL_PALETTES[currentTheme] || THEME_MINERAL_PALETTES['claude-sand'];

    this.shaderUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 1.0 },
      uDeconstruct: { value: 0 },
      uDispersion: { value: 0 },
      uPixelRatio: { value: this.perf.config.maxDpr },
      uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
      uWakePos: { value: this.wakePos },
      uWakeVel: { value: this.wakeVel },
      uColor1: { value: new THREE.Vector3(...pal.c1) },
      uColor2: { value: new THREE.Vector3(...pal.c2) },
      uColor3: { value: new THREE.Vector3(...pal.c3) },
      uRgbMix: { value: pal.rgbMix },
      uBaseOpacity: { value: pal.opacity }
    };

    this.pointsMaterial = new THREE.ShaderMaterial({
      uniforms: this.shaderUniforms,
      transparent: true,
      depthWrite: false,
      blending: pal.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
        attribute vec3 aPosFrom;
        attribute vec4 aColFrom;
        attribute vec4 aColTo;
        attribute vec3 aFlow;
        attribute vec4 aScatter;

        uniform float uTime;
        uniform float uMorph;
        uniform float uDeconstruct;
        uniform float uDispersion;
        uniform float uPixelRatio;
        uniform float uAspect;
        uniform vec3 uWakePos[${WAKE_NODES}];
        uniform vec3 uWakeVel[${WAKE_NODES}];
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        uniform vec3 uColor3;
        uniform float uRgbMix;
        uniform float uBaseOpacity;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float m = smoothstep(0.0, 1.0, uMorph);
          vec3 basePos = mix(aPosFrom, position, m);
          vec4 rawCol = mix(aColFrom, aColTo, m);

          // 切换古建模型时的空间弧线旋流形变
          float morphArc = sin(m * 3.14159265);
          basePos += aFlow * (morphArc * 0.24);

          // 细微呼吸律动
          float wave = sin(uTime * 0.8 + basePos.x * 2.8 + basePos.z * 2.4) * 0.006;
          basePos.y += wave;

          // 高阻尼滚动解构
          float dec = smoothstep(0.0, 1.0, uDeconstruct);
          vec3 curl = vec3(
            sin(basePos.y * 3.2 + uTime * 0.9) * 0.22,
            cos(basePos.x * 2.9 + uTime * 0.75) * 0.19,
            sin(basePos.z * 2.5 - uTime * 0.85) * 0.26
          );

          vec3 pos = basePos + (aFlow * 1.36 + curl) * dec;
          pos.xy *= (1.0 + uDispersion * 0.92);
          pos.z += uDispersion * 0.95;

          // 预先投影至屏幕 NDC 空间，计算鼠标划过尾迹对三维粒子的随机打乱散开冲量
          vec4 preMv = modelViewMatrix * vec4(pos, 1.0);
          vec4 preClip = projectionMatrix * preMv;
          vec2 ndc = preClip.xy / max(0.001, preClip.w);

          vec3 mouseScatterOffset = vec3(0.0);
          float disturbEnergy = 0.0;

          for (int k = 0; k < ${WAKE_NODES}; k++) {
            float strength = uWakePos[k].z;
            if (strength > 0.005) {
              vec2 diff = ndc - uWakePos[k].xy;
              diff.x *= uAspect;
              float dist2D = length(diff);
              // 个体随机扰动半径，使被打乱的边缘呈自然碎散星砂状而非生硬圆孔
              float hitRadius = (0.19 + uWakeVel[k].z * 0.11) * aScatter.w;
              if (dist2D < hitRadius) {
                float falloff = smoothstep(hitRadius, 0.0, dist2D);
                float impulse = falloff * falloff * strength;

                vec2 pushDir = normalize(diff + aScatter.xy * 0.35 + vec2(0.0001));
                // 高频旋流湍流项
                vec3 highFreqTurb = vec3(
                  sin(uTime * 4.2 + basePos.y * 14.0 + aScatter.z * 9.0),
                  cos(uTime * 3.8 + basePos.x * 14.0 + aScatter.x * 9.0),
                  sin(uTime * 4.5 + basePos.z * 14.0 + aScatter.y * 9.0)
                ) * 0.16;

                // 组合：向外炸散斥力 + 鼠标挥动方向裹挟拖曳 + 个体三维随机乱序飞散
                mouseScatterOffset.xy += pushDir * (impulse * 0.36) + uWakeVel[k].xy * (impulse * 0.48);
                mouseScatterOffset += (aScatter.xyz * 0.44 + highFreqTurb) * impulse;
                disturbEnergy = max(disturbEnergy, impulse);
              }
            }
          }

          pos += mouseScatterOffset;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float dist = max(0.52, -mvPosition.z);
          // 适度增大粒子颗粒大小（基础系数提升至 5.15，最小 2.25px），被打乱飞散时微幅膨胀更具立体颗粒感
          float expand = 1.0 + dec * 0.52 + uDispersion * 0.28 + morphArc * 0.18 + disturbEnergy * 0.32;
          gl_PointSize = clamp((5.15 * uPixelRatio * expand) / dist, 2.25, 15.5);

          // 融合法线立体明暗 + 源生木石彩画色泽 + Claude/莫兰迪矿物色盘
          float heightNorm = clamp((basePos.y + 0.75) / 1.5, 0.0, 1.0);
          float shade = clamp(rawCol.w, 0.28, 1.0);
          vec3 mineral = mix(uColor3, uColor1, smoothstep(0.1, 0.88, heightNorm));
          mineral = mix(mineral, uColor2, (1.0 - shade) * 0.58);

          vec3 litMineral = mineral * (0.58 + 0.60 * shade);
          vec3 finalCol = mix(litMineral, rawCol.rgb * (0.52 + 0.62 * shade), uRgbMix);
          // 被鼠标打乱飞散的粒子微泛陶土暖金高光
          vColor = mix(finalCol, uColor1 * 1.18, clamp(disturbEnergy * 0.55, 0.0, 0.65));

          float endFade = 1.0 - smoothstep(0.76, 1.0, uDispersion);
          vAlpha = uBaseOpacity * (0.76 + 0.24 * shade) * endFade;
        }
      `,
      fragmentShader: `
        precision mediump float;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d2 = dot(uv, uv);
          if (d2 > 0.25) discard;
          // 更扎实清晰的颗粒核心，让点云建筑结构一目了然
          float mask = smoothstep(0.25, 0.07, d2);
          gl_FragColor = vec4(vColor, vAlpha * mask);
        }
      `
    });

    this.pointsMesh = new THREE.Points(this.geometry, this.pointsMaterial);
    this.rootGroup.add(this.pointsMesh);
  }

  async fetchCloudData(modelKey) {
    if (heroCloudCache.has(modelKey)) return heroCloudCache.get(modelKey);

    let buf;
    if (window.__PDA_PLY_B64__ && window.__PDA_PLY_B64__[modelKey]) {
      buf = decodeBase64Buffer(window.__PDA_PLY_B64__[modelKey]);
    } else {
      const res = await fetch(`assets/pointclouds/${modelKey}.bin`);
      if (!res.ok) throw new Error(`Failed to fetch ${modelKey}.bin`);
      buf = await res.arrayBuffer();
    }
    this.perf?.recordAssetLoaded();

    const dv = new DataView(buf);
    const count = Math.floor(buf.byteLength / 10);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      const off = i * 10;
      pos[i * 3] = dv.getInt16(off, true) / 10000.0;
      pos[i * 3 + 1] = dv.getInt16(off + 2, true) / 10000.0;
      pos[i * 3 + 2] = dv.getInt16(off + 4, true) / 10000.0;
      col[i * 4] = dv.getUint8(off + 6) / 255.0;
      col[i * 4 + 1] = dv.getUint8(off + 7) / 255.0;
      col[i * 4 + 2] = dv.getUint8(off + 8) / 255.0;
      col[i * 4 + 3] = dv.getUint8(off + 9) / 255.0;
    }

    const parsed = { count, pos, col };
    heroCloudCache.set(modelKey, parsed);
    return parsed;
  }

  async setArchitecture(modelKey, immediate = false) {
    if (!MODEL_CAMERA_PRESETS[modelKey]) modelKey = 'tengwangge';
    this.currentModel = modelKey;
    const preset = MODEL_CAMERA_PRESETS[modelKey];
    this.presetTarget = { ...preset };
    if (immediate) {
      this.presetCurrent = { ...preset };
    }

    try {
      const cloud = await this.fetchCloudData(modelKey);
      if (this.destroyed || !this.geometry) return;

      const N = this.particleBudget;
      const m = this.morphProgress;
      const sc = preset.scale;
      const yo = preset.yOffset;

      for (let i = 0; i < N; i++) {
        const i3 = i * 3;
        const i4 = i * 4;
        const srcIdx = i % cloud.count;
        const s3 = srcIdx * 3;
        const s4 = srcIdx * 4;

        const nx = cloud.pos[s3] * sc;
        const ny = cloud.pos[s3 + 1] * sc + yo;
        const nz = cloud.pos[s3 + 2] * sc;

        if (immediate) {
          this.posFrom[i3] = nx;
          this.posFrom[i3 + 1] = ny;
          this.posFrom[i3 + 2] = nz;
          this.colFrom[i4] = cloud.col[s4];
          this.colFrom[i4 + 1] = cloud.col[s4 + 1];
          this.colFrom[i4 + 2] = cloud.col[s4 + 2];
          this.colFrom[i4 + 3] = cloud.col[s4 + 3];
        } else {
          this.posFrom[i3] = this.posFrom[i3] + (this.posTo[i3] - this.posFrom[i3]) * m;
          this.posFrom[i3 + 1] = this.posFrom[i3 + 1] + (this.posTo[i3 + 1] - this.posFrom[i3 + 1]) * m;
          this.posFrom[i3 + 2] = this.posFrom[i3 + 2] + (this.posTo[i3 + 2] - this.posFrom[i3 + 2]) * m;
          for (let c = 0; c < 4; c++) {
            this.colFrom[i4 + c] = this.colFrom[i4 + c] + (this.colTo[i4 + c] - this.colFrom[i4 + c]) * m;
          }
        }

        this.posTo[i3] = nx;
        this.posTo[i3 + 1] = ny;
        this.posTo[i3 + 2] = nz;
        this.colTo[i4] = cloud.col[s4];
        this.colTo[i4 + 1] = cloud.col[s4 + 1];
        this.colTo[i4 + 2] = cloud.col[s4 + 2];
        this.colTo[i4 + 3] = cloud.col[s4 + 3];
      }

      this.morphProgress = immediate ? 1.0 : 0.0;
      if (this.shaderUniforms) {
        this.shaderUniforms.uMorph.value = this.morphProgress;
      }

      this.attrPosFrom.needsUpdate = true;
      this.attrPosTo.needsUpdate = true;
      this.attrColFrom.needsUpdate = true;
      this.attrColTo.needsUpdate = true;
    } catch {
      // 静默兜底
    }
  }

  applyThemePalette(themeKey) {
    const pal = THEME_MINERAL_PALETTES[themeKey] || THEME_MINERAL_PALETTES['claude-sand'];
    if (this.shaderUniforms && this.pointsMaterial) {
      this.shaderUniforms.uColor1.value.set(...pal.c1);
      this.shaderUniforms.uColor2.value.set(...pal.c2);
      this.shaderUniforms.uColor3.value.set(...pal.c3);
      this.shaderUniforms.uRgbMix.value = pal.rgbMix;
      this.shaderUniforms.uBaseOpacity.value = pal.opacity;
      this.pointsMaterial.blending = pal.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
      this.pointsMaterial.needsUpdate = true;
    }
  }

  spawnWakeImpulse(ndcX, ndcY, vx, vy, speed) {
    const idx = this.wakeCursor;
    this.wakeCursor = (this.wakeCursor + 1) % WAKE_NODES;
    // 冲量强度随鼠标划过速度动态增强，轻拂即有细腻拨动，快划则大幅炸散
    const strength = Math.min(1.35, 0.42 + speed * 9.5);
    this.wakePos[idx].set(ndcX, ndcY, strength);
    this.wakeVel[idx].set(
      Math.max(-0.9, Math.min(0.9, vx * 6.5)),
      Math.max(-0.9, Math.min(0.9, vy * 6.5)),
      Math.min(1.0, speed * 8.0)
    );
    this.lastSpawnNDC.x = ndcX;
    this.lastSpawnNDC.y = ndcY;
  }

  bindEvents() {
    this._onPointerMove = (e) => {
      if (this.perf.reducedMotion || !this.isActive) return;

      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const normX = (e.clientX - rect.left) / rect.width;
      const normY = (e.clientY - rect.top) / rect.height;

      this.mouseTarget.x = (normX - 0.5) * 2;
      this.mouseTarget.y = (normY - 0.5) * 2;

      // 鼠标位于导航栏或悬浮交互按钮上时不误打散背景点云
      if (e.target?.closest?.('.site-header, .hero-editorial-card, .hero-arch-switcher')) {
        this.lastPointerNDC = null;
        return;
      }

      if (normX < -0.05 || normX > 1.05 || normY < -0.05 || normY > 1.05) {
        this.lastPointerNDC = null;
        return;
      }

      const ndcX = normX * 2.0 - 1.0;
      const ndcY = -(normY * 2.0 - 1.0);

      if (this.lastPointerNDC) {
        const vx = ndcX - this.lastPointerNDC.x;
        const vy = ndcY - this.lastPointerNDC.y;
        const speed = Math.hypot(vx, vy);
        const distSinceSpawn = Math.hypot(ndcX - this.lastSpawnNDC.x, ndcY - this.lastSpawnNDC.y);

        if (speed > 0.002 && distSinceSpawn > 0.022) {
          this.spawnWakeImpulse(ndcX, ndcY, vx, vy, speed);
        }
      } else {
        this.spawnWakeImpulse(ndcX, ndcY, 0, 0, 0.02);
      }

      this.lastPointerNDC = { x: ndcX, y: ndcY };
    };

    this._onResize = () => {
      if (!this.renderer || !this.camera) return;
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      if (this.shaderUniforms) {
        this.shaderUniforms.uAspect.value = aspect;
      }
    };

    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('resize', this._onResize, { passive: true });
  }

  setActive(flag) {
    if (this.isActive === flag) return;
    this.isActive = flag;
    this.perf?.setWebGLState('HeroArch3D', flag);
  }

  animate() {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    if (!this.isActive || document.body.classList.contains('modal-locked')) return;

    const t = this.clock.getElapsedTime();
    const st = this.timelineState;

    this.mouseCurrent.x += (this.mouseTarget.x - this.mouseCurrent.x) * 0.032;
    this.mouseCurrent.y += (this.mouseTarget.y - this.mouseCurrent.y) * 0.032;
    this.presetCurrent.baseYaw += (this.presetTarget.baseYaw - this.presetCurrent.baseYaw) * 0.05;
    this.presetCurrent.pitchBias += (this.presetTarget.pitchBias - this.presetCurrent.pitchBias) * 0.05;

    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1.0, this.morphProgress + 0.024);
    }

    // 每帧衰减鼠标扰动尾迹能量，使被打散的粒子如弹性流体般柔顺归位聚合
    for (let k = 0; k < WAKE_NODES; k++) {
      if (this.wakePos[k].z > 0.001) {
        this.wakePos[k].z *= 0.942;
        this.wakeVel[k].x *= 0.93;
        this.wakeVel[k].y *= 0.93;
        if (this.wakePos[k].z < 0.004) this.wakePos[k].z = 0;
      }
    }

    const targetZ = 3.22 - st.cameraAdvance * 2.02;
    const targetX = 0.14 - st.cameraAdvance * 0.14 + this.mouseCurrent.x * 0.16;
    const targetY = 0.12 - st.cameraAdvance * 0.06 - this.mouseCurrent.y * 0.10;

    this.camera.position.set(targetX, targetY, targetZ);
    this.camera.lookAt(0.32 - st.cameraAdvance * 0.26, -0.04 + this.mouseCurrent.y * 0.04, 0);

    this.rootGroup.rotation.y =
      this.presetCurrent.baseYaw + st.archRotate + this.mouseCurrent.x * 0.08 + Math.sin(t * 0.2) * 0.03;
    this.rootGroup.rotation.x = this.presetCurrent.pitchBias + this.mouseCurrent.y * 0.035;

    if (this.shaderUniforms) {
      this.shaderUniforms.uTime.value = t;
      this.shaderUniforms.uMorph.value = this.morphProgress;
      this.shaderUniforms.uDeconstruct.value = st.deconstruct;
      this.shaderUniforms.uDispersion.value = st.dispersion;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.destroyed = true;
    this.setActive(false);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('resize', this._onResize);
    this.renderer?.dispose();
  }
}
