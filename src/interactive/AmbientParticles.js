// Apple / Google Antigravity 风格环境交互粒子场引擎
// 特性：柔和多色微粒漂浮、鼠标反重力漩涡力场、近距星座连线微光、点击涟漪脉冲、深浅主题自适应色彩

export class AmbientParticles {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext('2d');
    if (!this.canvas || !this.ctx) return;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.particles = [];
    this.ripples = [];
    this.pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.rafId = null;

    this.resize();
    this.initParticles();
    this.bindEvents();

    if (this.reducedMotion) {
      this.renderStatic();
    } else {
      this.loop();
    }
  }

  getPalette() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      // Google Material / Antigravity 清透浅色系微粒（钴蓝、靛紫、青碧、柔灰蓝）
      return {
        isLight: true,
        colors: [
          [26, 115, 232],  // Google Blue
          [99, 102, 241],  // Indigo
          [14, 165, 233],  // Sky Cyan
          [139, 92, 246],  // Soft Violet
          [71, 85, 105]    // Slate
        ],
        lineRgb: '37, 99, 235',
        baseAlpha: 0.48
      };
    }
    // Apple Pro / DeepMind 太空暗色系微粒（星光蓝、极光青、钛白、星云紫）
    return {
      isLight: false,
      colors: [
        [96, 165, 250],   // Electric Blue
        [56, 189, 248],   // Cyan Glow
        [167, 139, 250],  // Nebula Violet
        [226, 232, 240],  // Titanium Pearl
        [52, 211, 153]    // Mint Signal
      ],
      lineRgb: '96, 165, 250',
      baseAlpha: 0.62
    };
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  initParticles() {
    const area = this.width * this.height;
    const count = Math.max(52, Math.min(115, Math.floor(area / 14500)));
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.36,
        vy: (Math.random() - 0.5) * 0.36 - 0.08,
        ox: 0,
        oy: 0,
        radius: 1.2 + Math.random() * 2.4,
        colorIdx: i % 5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.014
      });
    }
  }

  bindEvents() {
    window.addEventListener(
      'resize',
      () => {
        this.resize();
        this.initParticles();
        if (this.reducedMotion) this.renderStatic();
      },
      { passive: true }
    );

    window.addEventListener(
      'pointermove',
      (e) => {
        this.pointer.vx = e.clientX - this.pointer.x;
        this.pointer.vy = e.clientY - this.pointer.y;
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        this.pointer.active = true;
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerleave',
      () => {
        this.pointer.active = false;
        this.pointer.x = -9999;
        this.pointer.y = -9999;
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (this.reducedMotion) return;
        this.ripples.push({
          x: e.clientX,
          y: e.clientY,
          radius: 8,
          maxRadius: 210,
          alpha: 0.42
        });
        if (this.ripples.length > 4) this.ripples.shift();
      },
      { passive: true }
    );
  }

  renderStatic() {
    const pal = this.getPalette();
    this.ctx.clearRect(0, 0, this.width, this.height);
    for (const p of this.particles) {
      const [r, g, b] = pal.colors[p.colorIdx];
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${pal.baseAlpha * 0.6})`;
      this.ctx.fill();
    }
  }

  loop() {
    this.rafId = requestAnimationFrame(() => this.loop());
    // 当全屏项目详情弹窗打开锁定背景时，暂停背景粒子绘制以把 100% GPU 让给详情页视频与 3D 点云
    if (document.body.classList.contains('modal-locked')) return;

    const ctx = this.ctx;
    const pal = this.getPalette();
    ctx.clearRect(0, 0, this.width, this.height);

    const influenceRadius = 175;
    const influenceSq = influenceRadius * influenceRadius;

    // 更新并绘制点击脉冲涟漪
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += 5.2;
      rp.alpha *= 0.94;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${pal.lineRgb}, ${rp.alpha * 0.55})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (rp.radius >= rp.maxRadius || rp.alpha < 0.02) {
        this.ripples.splice(i, 1);
      }
    }

    // 更新微粒物理位置与鼠标反重力涡旋响应
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.phase += p.speed;

      const driftX = Math.sin(p.phase) * 0.18;
      const driftY = Math.cos(p.phase * 0.85) * 0.15;

      if (this.pointer.active) {
        const dx = p.x - this.pointer.x;
        const dy = p.y - this.pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < influenceSq && d2 > 1) {
          const dist = Math.sqrt(d2);
          const force = (1 - dist / influenceRadius) * 1.65;
          // 径向柔和推开 + 微弱切向涡流（Google Antigravity 悬浮呼吸感）
          const nx = dx / dist;
          const ny = dy / dist;
          p.ox += (nx * force - ny * force * 0.35) * 0.9;
          p.oy += (ny * force + nx * force * 0.35) * 0.9;
        }
      }

      // 涟漪脉冲推力
      for (const rp of this.ripples) {
        const dx = p.x - rp.x;
        const dy = p.y - rp.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(dist - rp.radius) < 26 && dist > 1) {
          p.ox += (dx / dist) * rp.alpha * 3.2;
          p.oy += (dy / dist) * rp.alpha * 3.2;
        }
      }

      p.ox *= 0.91;
      p.oy *= 0.91;
      p.x += p.vx + driftX + p.ox * 0.24;
      p.y += p.vy + driftY + p.oy * 0.24;

      if (p.x < -20) p.x = this.width + 20;
      else if (p.x > this.width + 20) p.x = -20;
      if (p.y < -20) p.y = this.height + 20;
      else if (p.y > this.height + 20) p.y = -20;

      const [r, g, b] = pal.colors[p.colorIdx];
      const twinkle = 0.65 + 0.35 * Math.sin(p.phase * 1.7);
      const alpha = pal.baseAlpha * twinkle;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fill();

      // 仅在鼠标焦点附近生成精致轻盈的粒子引力连线，保持界面清爽高级
      if (this.pointer.active) {
        const pdx = p.x - this.pointer.x;
        const pdy = p.y - this.pointer.y;
        if (pdx * pdx + pdy * pdy < 210 * 210) {
          for (let j = i + 1; j < this.particles.length; j++) {
            const q = this.particles[j];
            const lx = p.x - q.x;
            const ly = p.y - q.y;
            const ld2 = lx * lx + ly * ly;
            if (ld2 < 115 * 115) {
              const lineAlpha = (1 - Math.sqrt(ld2) / 115) * (pal.isLight ? 0.16 : 0.22);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(${pal.lineRgb}, ${lineAlpha.toFixed(3)})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
      }
    }
  }
}
