// 设备性能分级与实时运行时 FPS / 资源状态监测系统
// V3.2 升级：修正桌面端 deviceMemory 识别（避免桌面 Mac 误入低粒子档），将单次合批 WebGL 点云预算提升至 110,000 顶点级

export class PerformanceManager {
  constructor() {
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile =
      window.matchMedia('(max-width: 820px)').matches || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    this.cores = navigator.hardwareConcurrency || 8;
    // Safari / 非 HTTPS 环境不暴露 deviceMemory 时，桌面端默认按 8GB 现代设备评估
    this.memory = navigator.deviceMemory || (this.isMobile ? 4 : 8);
    this.webglSupported = this.detectWebGL();

    this.tier = this.computeTier();
    this.config = this.buildTierConfig(this.tier);

    this.fps = 60;
    this.minFps = 60;
    this.frameCount = 0;
    this.lastSampleTime = performance.now();
    this.activeWebGLScenes = new Set();
    this.loadedAssetsCount = 0;
    this.listeners = new Set();

    this.startFpsSampler();
    window.__PDA_PERF__ = this;
  }

  detectWebGL() {
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  }

  computeTier() {
    if (this.reducedMotion || !this.webglSupported) return 'low';
    if (this.isMobile) {
      return this.cores >= 6 ? 'medium' : 'low';
    }
    if (this.cores >= 6 && this.memory >= 8) return 'high';
    if (this.cores >= 4) return 'medium';
    return 'low';
  }

  buildTierConfig(tier) {
    if (tier === 'high') {
      return {
        tier: 'HIGH',
        maxDpr: Math.min(window.devicePixelRatio || 1, 2.0),
        heroParticles: 110000,
        detailParticles: 65000,
        enableSmoothScroll: !this.reducedMotion
      };
    }
    if (tier === 'medium') {
      return {
        tier: 'MEDIUM',
        maxDpr: Math.min(window.devicePixelRatio || 1, 1.65),
        heroParticles: 68000,
        detailParticles: 42000,
        enableSmoothScroll: !this.reducedMotion && !this.isMobile
      };
    }
    return {
      tier: 'LOW',
      maxDpr: 1.25,
      heroParticles: 24000,
      detailParticles: 18000,
      enableSmoothScroll: false
    };
  }

  setWebGLState(sceneName, isActive) {
    if (isActive) this.activeWebGLScenes.add(sceneName);
    else this.activeWebGLScenes.delete(sceneName);
    this.notify();
  }

  recordAssetLoaded() {
    this.loadedAssetsCount += 1;
  }

  onUpdate(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  getSnapshot() {
    return {
      fps: this.fps,
      minFps: this.minFps,
      tier: this.config.tier,
      dpr: this.config.maxDpr,
      reducedMotion: this.reducedMotion,
      activeWebGL: this.activeWebGLScenes.size,
      activeScenes: Array.from(this.activeWebGLScenes),
      loadedAssets: this.loadedAssetsCount
    };
  }

  startFpsSampler() {
    const tick = (now) => {
      this.frameCount += 1;
      const elapsed = now - this.lastSampleTime;
      if (elapsed >= 900) {
        this.fps = Math.min(120, Math.round((this.frameCount * 1000) / elapsed));
        if (this.fps > 10) this.minFps = Math.min(this.minFps, this.fps);
        this.frameCount = 0;
        this.lastSampleTime = now;
        this.notify();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
