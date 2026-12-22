// 预渲染图像序列滚动驱动 Canvas 播放器 (满足 4.3 图像序列动画规范)
// 特性：两阶段渐进预加载（关键跨步帧优先 + 全量后台填充）、高清 DPR 适配、快速滚动防闪烁最近已加载帧回退、失败静态图降级

export class CanvasSequencePlayer {
  constructor(options) {
    this.canvas = options.canvas;
    this.ctx = this.canvas?.getContext('2d', { alpha: false });
    this.frameCount = options.frameCount;
    this.pathBuilder = options.pathBuilder; // (index1Based) => string
    this.fallbackSrc = options.fallbackSrc;
    this.statusEl = options.statusEl || null;
    this.perf = options.perf;

    this.frames = new Array(this.frameCount).fill(null);
    this.loadedFlags = new Array(this.frameCount).fill(false);
    this.loadedCount = 0;
    this.failedCount = 0;

    this.currentProgress = 0;
    this.renderedFrameIdx = -1;
    this.fallbackImg = null;
    this.isInitialized = false;

    if (!this.canvas || !this.ctx) return;
    this.setupResize();
    this.loadFallbackAndKeyframes();
  }

  setupResize() {
    const updateSize = () => {
      if (!this.canvas) return;
      const dpr = this.perf ? this.perf.config.maxDpr : Math.min(window.devicePixelRatio || 1, 1.75);
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor((rect.width || 1280) * dpr));
      const h = Math.max(180, Math.floor((rect.height || 720) * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.renderedFrameIdx = -1;
        this.renderAtProgress(this.currentProgress);
      }
    };
    this._onResize = updateSize;
    window.addEventListener('resize', updateSize, { passive: true });
    requestAnimationFrame(updateSize);
  }

  loadSingleFrame(idx) {
    if (idx < 0 || idx >= this.frameCount || this.frames[idx]) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      this.frames[idx] = img;
      img.onload = () => {
        this.loadedFlags[idx] = true;
        this.loadedCount += 1;
        this.perf?.recordAssetLoaded();
        this.updateStatusText();
        if (this.renderedFrameIdx === -1 || Math.abs(this.progressToIndex(this.currentProgress) - idx) <= 2) {
          this.renderedFrameIdx = -1;
          this.renderAtProgress(this.currentProgress);
        }
        resolve();
      };
      img.onerror = () => {
        this.failedCount += 1;
        this.updateStatusText();
        resolve();
      };
      img.src = this.pathBuilder(idx + 1);
    });
  }

  async loadFallbackAndKeyframes() {
    // 静态降级底图先行保证首帧零黑屏
    if (this.fallbackSrc) {
      const fb = new Image();
      fb.onload = () => {
        this.fallbackImg = fb;
        if (this.renderedFrameIdx === -1) this.drawCoverImage(fb);
      };
      fb.src = this.fallbackSrc;
    }

    // 第一阶段：稀疏关键帧优先加载（每 6 帧抽 1 帧），保证用户立刻滚动也能获得连续动态画面
    const keyIndices = [];
    for (let i = 0; i < this.frameCount; i += 6) keyIndices.push(i);
    if (!keyIndices.includes(this.frameCount - 1)) keyIndices.push(this.frameCount - 1);

    await Promise.all(keyIndices.map((idx) => this.loadSingleFrame(idx)));
    this.isInitialized = true;
    this.renderAtProgress(this.currentProgress);

    // 第二阶段：根据设备性能步长在后台分批预加载其余序列帧，不阻塞主线程与视频资源
    const stride = this.perf?.config.sequenceStride || 1;
    const remaining = [];
    for (let i = 0; i < this.frameCount; i += stride) {
      if (!this.frames[i]) remaining.push(i);
    }

    const batchSize = 4;
    for (let b = 0; b < remaining.length; b += batchSize) {
      const slice = remaining.slice(b, b + batchSize);
      await Promise.all(slice.map((idx) => this.loadSingleFrame(idx)));
    }
  }

  updateStatusText() {
    if (!this.statusEl) return;
    if (this.failedCount >= this.frameCount) {
      this.statusEl.textContent = 'STATIC FALLBACK ACTIVE';
      return;
    }
    const targetTotal = Math.ceil(this.frameCount / (this.perf?.config.sequenceStride || 1));
    const pct = Math.min(100, Math.round((this.loadedCount / targetTotal) * 100));
    const cur = String(this.progressToIndex(this.currentProgress) + 1).padStart(2, '0');
    const tot = String(this.frameCount).padStart(2, '0');
    this.statusEl.textContent = pct >= 100 ? `FRAME ${cur} / ${tot}` : `BUFFERING ${pct}% · FRAME ${cur} / ${tot}`;
  }

  progressToIndex(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    return Math.min(this.frameCount - 1, Math.round(clamped * (this.frameCount - 1)));
  }

  findNearestLoadedImage(targetIdx) {
    if (this.loadedFlags[targetIdx]) return this.frames[targetIdx];
    for (let offset = 1; offset < this.frameCount; offset++) {
      const left = targetIdx - offset;
      const right = targetIdx + offset;
      if (left >= 0 && this.loadedFlags[left]) return this.frames[left];
      if (right < this.frameCount && this.loadedFlags[right]) return this.frames[right];
    }
    return this.fallbackImg;
  }

  drawCoverImage(img) {
    if (!img || !this.ctx || !this.canvas.width) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const iw = img.naturalWidth || 1280;
    const ih = img.naturalHeight || 720;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;
    this.ctx.drawImage(img, dx, dy, dw, dh);
  }

  renderAtProgress(progress) {
    this.currentProgress = Math.max(0, Math.min(1, progress));
    const idx = this.progressToIndex(this.currentProgress);
    this.updateStatusText();
    if (idx === this.renderedFrameIdx && this.loadedFlags[idx]) return;

    const img = this.findNearestLoadedImage(idx);
    if (img) {
      this.drawCoverImage(img);
      if (this.loadedFlags[idx]) {
        this.renderedFrameIdx = idx;
      }
    }
  }

  destroy() {
    if (this._onResize) window.removeEventListener('resize', this._onResize);
  }
}
