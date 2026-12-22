// 设备性能分级与实时运行时 FPS / 资源状态监测系统
// 满足第十章要求：设备性能分级、像素比限制、粒子预算控制、prefers-reduced-motion 尊重与实时 FPS 采样

export class PerformanceManager {
  constructor() {
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.matchMedia('(max-width: 820px)').matches || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    this.cores = navigator.hardwareConcurrency || 4;
    this.memory = navigator.deviceMemory || 4;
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
    if (this.cores >= 8 && this.memory >= 8) return 'high';
    if (this.cores >= 4) return 'medium';
    return 'low';
  }

  buildTierConfig(tier) {
    if (tier === 'high') {
      return {
        tier: 'HIGH',
        maxDpr: Math.min(window.devicePixelRatio || 1, 1.85),
        heroParticles: 18000,
        beamCount: 28,
        sequenceStride: 1,
        enableSmoothScroll: !this.reducedMotion
      };
    }
    if (tier === 'medium') {
      return {
        tier: 'MEDIUM',
        maxDpr: Math.min(window.devicePixelRatio || 1, 1.4),
        heroParticles: 9000,
        beamCount: 18,
        sequenceStride: 1,
        enableSmoothScroll: !this.reducedMotion && !this.isMobile
      };
    }
    return {
      tier: 'LOW',
      maxDpr: 1.0,
      heroParticles: 4200,
      beamCount: 10,
      sequenceStride: 2,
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
