// 首页 Hero → 《云起千拱》连续空间三维建筑与点云解构场景 (Three.js + GLSL Shader)
// 设计定位：将真实《云起千拱》古建点云资产 (nantianmen.ply) 与抽象金属/黑曜石斗拱挑梁结构融合为统一的三维装置
// 滚动叙事：初始空间构图 & 鼠标视差 → 镜头推进穿拱 → 斗拱梁架分离 & 三维点云解构为定向粒子流 → 粒子向四周扩散退场

import * as THREE from '../vendor/three.module.min.js';

function decodeBase64Buffer(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr.buffer;
}

export class HeroArchScene {
  constructor(canvas, perf) {
    this.canvas = canvas;
    this.perf = perf;
    this.destroyed = false;
    this.isActive = true;
    this.rafId = null;

    // 由外部 GSAP ScrollTrigger 时间轴精确驱动（支持正向与反向滚动）
    this.timelineState = {
      cameraAdvance: 0,   // 0..1 摄像机推进穿行距离
      deconstruct: 0,     // 0..1 建筑结构与点云解构程度
      dispersion: 0,      // 0..1 粒子向外扩散让出主视频画幅
      archRotate: 0       // 弧度微旋
    };

    this.mouseTarget = { x: 0, y: 0 };
    this.mouseCurrent = { x: 0, y: 0 };
    this.clock = new THREE.Clock();

    if (!this.canvas || !this.perf.webglSupported) return;

    this.initScene();
    this.buildArchitecturalApparatus();
    this.loadArchitecturalPointCloud();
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
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x08080a, 0.16);

    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 30);
    this.camera.position.set(0.18, 0.14, 3.65);

    // 真实展览空间灯光：暖铜斗拱轮廓主光 + 冷青天光补光 + 底部反射漫射光
    const ambient = new THREE.AmbientLight(0xd8d2c5, 0.42);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xf3d5a5, 2.2);
    this.keyLight.position.set(3.2, 4.0, 2.8);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x76a89c, 3.4, 10);
    this.rimLight.position.set(-2.6, 1.4, -1.8);
    this.scene.add(this.rimLight);

    this.coreGlow = new THREE.PointLight(0xd8a362, 2.6, 7);
    this.coreGlow.position.set(0, 0.25, 0.6);
    this.scene.add(this.coreGlow);

    this.rootGroup = new THREE.Group();
    // 略偏右侧与非对称文字形成空间对话，不遮挡左侧主标题
    this.rootGroup.position.set(0.32, -0.06, 0);
    this.scene.add(this.rootGroup);
  }

  buildArchitecturalApparatus() {
    // 1. 黑曜石镜面展台地面（呈现建筑结构与粒子的克制空间倒影）
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0b0e,
      roughness: 0.22,
      metalness: 0.82
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.96;
    this.rootGroup.add(floor);

    // 2. 抽象斗拱层叠金属/暗金挑梁结构（九踩出跳空间意象，随滚动沿轴向解构分离）
    this.beams = [];
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xc89b62,
      roughness: 0.28,
      metalness: 0.88
    });
    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x1e2026,
      roughness: 0.36,
      metalness: 0.72
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x9bb8b0,
      roughness: 0.12,
      metalness: 0.1,
      transmission: 0.68,
      transparent: true,
      opacity: 0.42
    });

    const tiers = this.perf.config.tier === 'LOW' ? 3 : 5;
    for (let t = 0; t < tiers; t++) {
      const y = -0.58 + t * 0.29;
      const span = 1.05 + t * 0.26; // 层层出跳（下窄上宽，呼应斗拱悬挑结构）
      const depth = 0.48 + t * 0.1;

      // 左右挑梁 (华拱 / 昂)
      for (const side of [-1, 1]) {
        const beamGeo = new THREE.BoxGeometry(0.46 + t * 0.08, 0.032, 0.042);
        const mesh = new THREE.Mesh(beamGeo, t % 2 === 0 ? bronzeMat : basaltMat);
        const basePos = new THREE.Vector3(side * (span * 0.52), y, (t % 2 === 0 ? 1 : -1) * depth * 0.35);
        mesh.position.copy(basePos);
        this.rootGroup.add(mesh);
        this.beams.push({
          mesh,
          basePos,
          explodeVec: new THREE.Vector3(side * (1.2 + t * 0.25), (t - 2) * 0.28, (t % 2 === 0 ? 0.6 : -0.6))
        });
      }

      // 横向额枋细梁
      const crossGeo = new THREE.BoxGeometry(span * 1.18, 0.018, 0.022);
      const crossMesh = new THREE.Mesh(crossGeo, t === tiers - 1 ? bronzeMat : basaltMat);
      const crossPos = new THREE.Vector3(0, y + 0.07, -0.18 + t * 0.06);
      crossMesh.position.copy(crossPos);
      this.rootGroup.add(crossMesh);
      this.beams.push({
        mesh: crossMesh,
        basePos: crossPos,
        explodeVec: new THREE.Vector3(0, 0.55 + t * 0.22, -0.9)
      });

      // 半透明建筑切片玻璃层（营造数字档案馆景深折射）
      if (t % 2 === 1) {
        const paneGeo = new THREE.PlaneGeometry(span * 0.9, 0.22);
        const pane = new THREE.Mesh(paneGeo, glassMat);
        const panePos = new THREE.Vector3(0, y, -0.26 - t * 0.05);
        pane.position.copy(panePos);
        this.rootGroup.add(pane);
        this.beams.push({
          mesh: pane,
          basePos: panePos,
          explodeVec: new THREE.Vector3(0, 0.4, -1.5)
        });
      }
    }

    // 两侧立柱基准轴线
    for (const side of [-1, 1]) {
      const colGeo = new THREE.BoxGeometry(0.028, 1.65, 0.028);
      const col = new THREE.Mesh(colGeo, basaltMat);
      const colPos = new THREE.Vector3(side * 0.72, -0.12, -0.05);
      col.position.copy(colPos);
      this.rootGroup.add(col);
      this.beams.push({
        mesh: col,
        basePos: colPos,
        explodeVec: new THREE.Vector3(side * 1.65, 0, 0.4)
      });
    }
  }

  async loadArchitecturalPointCloud() {
    try {
      let buf;
      if (window.__PDA_PLY_B64__ && window.__PDA_PLY_B64__.nantianmen) {
        buf = decodeBase64Buffer(window.__PDA_PLY_B64__.nantianmen);
      } else {
        const res = await fetch('assets/pointclouds/nantianmen.bin');
        buf = await res.arrayBuffer();
      }
      if (this.destroyed) return;
      this.perf?.recordAssetLoaded();

      const dv = new DataView(buf);
      const totalPts = buf.byteLength / 10;
      const budget = Math.min(totalPts, this.perf.config.heroParticles);
      const step = Math.max(1, Math.floor(totalPts / budget));
      const count = Math.floor(totalPts / step);

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const seeds = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const off = i * step * 10;
        const x = (dv.getInt16(off, true) / 10000.0) * 1.48;
        const y = (dv.getInt16(off + 2, true) / 10000.0) * 1.48 - 0.14;
        const z = (dv.getInt16(off + 4, true) / 10000.0) * 1.48;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        // 将源点云色相提炼为展览级暖金古建木色与青灰瓦色，避免杂乱荧光色
        const r = dv.getUint8(off + 6) / 255.0;
        const g = dv.getUint8(off + 7) / 255.0;
        const b = dv.getUint8(off + 8) / 255.0;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        colors[i * 3] = Math.min(1.0, 0.52 + lum * 0.62);
        colors[i * 3 + 1] = Math.min(1.0, 0.44 + lum * 0.52);
        colors[i * 3 + 2] = Math.min(1.0, 0.34 + b * 0.38 + lum * 0.26);

        // 定向空间解构矢量种子（具有从古建中心向拱门外侧流散的空间运动逻辑）
        const angle = Math.atan2(y + 0.15, x + 0.001);
        seeds[i * 3] = Math.cos(angle) * (0.7 + (i % 17) / 17);
        seeds[i * 3 + 1] = Math.sin(angle) * 0.65 + ((i % 23) / 23) * 0.55;
        seeds[i * 3 + 2] = ((i % 31) / 31 - 0.25) * 2.2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('aFlow', new THREE.BufferAttribute(seeds, 3));

      this.shaderUniforms = {
        uTime: { value: 0 },
        uDeconstruct: { value: 0 },
        uDispersion: { value: 0 },
        uPixelRatio: { value: this.perf.config.maxDpr }
      };

      const mat = new THREE.ShaderMaterial({
        uniforms: this.shaderUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 aColor;
          attribute vec3 aFlow;

          uniform float uTime;
          uniform float uDeconstruct;
          uniform float uDispersion;
          uniform float uPixelRatio;

          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vec3 pos = position;

            // 微幅建筑呼吸脉动
            float breath = sin(uTime * 0.9 + pos.x * 3.1 + pos.y * 2.4) * 0.008;
            pos.y += breath;

            // 滚动驱动：由严密古建筑点云逐步解构为具有空间方向性的流动粒子场
            float dec = smoothstep(0.0, 1.0, uDeconstruct);
            vec3 curl = vec3(
              sin(pos.y * 4.0 + uTime * 1.1) * 0.22,
              cos(pos.x * 3.5 + uTime * 0.85) * 0.18,
              sin(pos.x * 2.8 - uTime * 1.0) * 0.32
            );

            pos += (aFlow * 1.35 + curl) * dec;
            // 尾段粒子向镜头外围扩散退场，将视觉中心平滑移交给真实演示影像
            pos.xy *= (1.0 + uDispersion * 1.85);
            pos.z += uDispersion * 1.35;

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_Position = projectionMatrix * mvPosition;

            float dist = max(0.45, -mvPosition.z);
            // 模拟光学景深（Depth-of-Field Bokeh）：过近或过远的粒子尺寸散焦放大但透明度柔和衰减
            float focalDiff = abs(dist - 2.35);
            float bokeh = 1.0 + smoothstep(0.4, 2.2, focalDiff) * 0.85;

            gl_PointSize = clamp((4.2 * uPixelRatio * bokeh) / dist, 1.2, 11.0);

            vColor = mix(aColor, vec3(0.84, 0.68, 0.45), dec * 0.35);
            float fadeOut = 1.0 - smoothstep(0.2, 0.98, uDispersion);
            vAlpha = clamp((0.86 - focalDiff * 0.16) * fadeOut, 0.0, 0.92);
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
            float core = exp(-d2 * 13.0);
            gl_FragColor = vec4(vColor * (0.7 + 0.5 * core), vAlpha * core);
          }
        `
      });

      this.pointsMesh = new THREE.Points(geo, mat);
      this.rootGroup.add(this.pointsMesh);
    } catch {
      // 若点云加载异常，保留三维金属斗拱结构正常展示，不崩溃
    }
  }

  bindEvents() {
    this._onPointerMove = (e) => {
      if (this.perf.reducedMotion) return;
      this.mouseTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouseTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    this._onResize = () => {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);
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

    // 缓慢、连续、有惯性的空间阻尼插值 (满足第八章：大型空间主体缓慢、连续、有惯性)
    this.mouseCurrent.x += (this.mouseTarget.x - this.mouseCurrent.x) * 0.045;
    this.mouseCurrent.y += (this.mouseTarget.y - this.mouseCurrent.y) * 0.045;

    // 摄像机沿滚动时间轴推进并融合轻微鼠标视差
    const targetZ = 3.65 - st.cameraAdvance * 2.55;
    const targetX = 0.18 - st.cameraAdvance * 0.18 + this.mouseCurrent.x * 0.22;
    const targetY = 0.14 - st.cameraAdvance * 0.08 - this.mouseCurrent.y * 0.14;

    this.camera.position.set(targetX, targetY, targetZ);
    this.camera.lookAt(0.28 - st.cameraAdvance * 0.25, -0.04 + this.mouseCurrent.y * 0.05, 0);

    // 建筑主体整体惯性旋转
    this.rootGroup.rotation.y = -0.24 + st.archRotate + this.mouseCurrent.x * 0.11 + Math.sin(t * 0.22) * 0.03;
    this.rootGroup.rotation.x = this.mouseCurrent.y * 0.05;

    // 斗拱金属梁架随滚动解构与反向精确归位
    const dec = st.deconstruct;
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      b.mesh.position.x = b.basePos.x + b.explodeVec.x * dec;
      b.mesh.position.y = b.basePos.y + b.explodeVec.y * dec;
      b.mesh.position.z = b.basePos.z + b.explodeVec.z * dec;
      b.mesh.scale.setScalar(Math.max(0.01, 1 - st.dispersion * 0.85));
    }

    if (this.shaderUniforms) {
      this.shaderUniforms.uTime.value = t;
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
