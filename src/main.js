// 个人数字作品档案馆主控引擎 (V3.2 — 120k 多古建三维点云 + 全套高阻尼滑动缩放叙事 + 机械微动触觉反馈)
// 核心体验：
// 1. 保留 Claude & 莫兰迪四套艺术家色系与三级二级菜单收纳体系
// 2. 120,000 点真实《云起千拱》四大古建点云（滕王阁 / 太和殿 / 赵州安济桥 / 古石拱桥）实时三维形变与穿拱解构
// 3. 全面恢复并升级 Sticky Zoom-out、圆角光圈画幅展开、3D 透视影院抬升与前后景差速视差（均配 1.75s~2.0s 粘滞阻尼）
// 4. 机械微动按钮点击手感引擎（瞬时下压阻尼 + 触点径向压力波纹 + 弹簧过冲回弹 + 轻柔木质微动声学反馈）

import { PROFILE, TECH_GLOSSARY } from './data/profile.js';
import { PROJECTS, PROJECT_CATEGORIES } from './data/projects.js';
import { EXPERIMENTS } from './data/experiments.js';
import { PerformanceManager } from './interactive/PerformanceManager.js';
import { HeroArchScene } from './interactive/HeroArchScene.js';
import { renderProjectDetail, cleanupDetailInteractive } from './interactive/ProjectDetailView.js';
import { renderExperimentsLedger, focusExperimentById } from './interactive/ExperimentsLab.js';

const THEME_STORAGE_KEY = 'pda_v3_artist_palette';

const PALETTES = {
  'claude-sand': { label: '克劳德暖砂', metaColor: '#efe9de' },
  'morandi-sage': { label: '莫兰迪雾青', metaColor: '#e4eae1' },
  'morandi-clay': { label: '莫兰迪烟粉', metaColor: '#ece3de' },
  'claude-ink': { label: '克劳德夜墨', metaColor: '#191715' }
};

const HERO_ARCH_NAMES = {
  tengwangge: '滕王阁 (ten.ply · 200万源生点)',
  taihedian: '紫禁城太和殿 (Taihe20.ply · 200万源生点)',
  zhaozhou: '赵州安济桥 (zhao.ply · 200万源生点)'
};

const state = {
  theme: 'claude-sand',
  activeCategory: 'all',
  activeVaultTab: 'tab-experiments',
  activeProjectId: null,
  activeTechTag: null,
  neighborIds: { prevId: null, nextId: null },
  lastFocusedElement: null,
  perf: null,
  lenis: null,
  detailLenis: null,
  hero3D: null,
  audioCtx: null
};

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

// ==========================================================================
// 0. 机械微动按钮点击手感引擎（径向压力波纹 + 弹簧回弹 + 4ms 轻柔微动触感音）
// ==========================================================================
function playTactileMicroTick() {
  if (state.perf?.reducedMotion) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    const ctx = state.audioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.018);

    gain.gain.setValueAtTime(0.016, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  } catch {
    // 无音频上下文环境静默跳过
  }
}

const TACTILE_SELECTOR =
  'button, .tactile-btn, .pill-btn, .submenu-pill-btn, .filter-btn, .secondary-drawer-toggle, .tech-chip, .mini-action-btn';

function setupGlobalTactileFeedback() {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const btn = e.target?.closest?.(TACTILE_SELECTOR);
      if (!btn) return;

      btn.classList.remove('tactile-rebound');
      btn.classList.add('tactile-pressing');
      playTactileMicroTick();

      if (!state.perf?.reducedMotion) {
        const rect = btn.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ripple = document.createElement('span');
          ripple.className = 'tactile-ripple';
          const size = Math.max(rect.width, rect.height) * 1.15;
          const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
          const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
          ripple.style.width = `${size.toFixed(0)}px`;
          ripple.style.height = `${size.toFixed(0)}px`;
          ripple.style.left = `${x.toFixed(1)}px`;
          ripple.style.top = `${y.toFixed(1)}px`;
          btn.appendChild(ripple);
          setTimeout(() => {
            if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
          }, 540);
        }
      }
    },
    { passive: true }
  );

  const releaseTactile = () => {
    document.querySelectorAll('.tactile-pressing').forEach((btn) => {
      btn.classList.remove('tactile-pressing');
      if (!state.perf?.reducedMotion) {
        btn.classList.remove('tactile-rebound');
        void btn.offsetWidth;
        btn.classList.add('tactile-rebound');
      }
    });
  };

  document.addEventListener('pointerup', releaseTactile, { passive: true });
  document.addEventListener('pointercancel', releaseTactile, { passive: true });
}

// ==========================================================================
// 1. Claude × 莫兰迪四色盘引擎与顶栏二级下拉菜单
// ==========================================================================
function safeGetStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && PALETTES[saved]) return saved;
  } catch {
    // 忽略存储沙箱限制
  }
  return 'claude-sand';
}

function safeSetStoredTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 忽略存储沙箱限制
  }
}

function applyTheme(themeKey, persist = false) {
  const next = PALETTES[themeKey] ? themeKey : 'claude-sand';
  state.theme = next;
  document.documentElement.setAttribute('data-theme', next);

  const info = PALETTES[next];
  const labelEl = document.getElementById('theme-label');
  if (labelEl) labelEl.textContent = info.label;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', info.metaColor);

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setTheme === next);
  });

  state.hero3D?.applyThemePalette(next);

  if (persist) {
    safeSetStoredTheme(next);
  }
}

function setupHeaderSecondaryMenus() {
  const paletteBtn = document.getElementById('theme-toggle');
  const palettePopover = document.getElementById('palette-popover');
  const paletteWrap = document.getElementById('palette-menu-wrap');

  const worksBtn = document.getElementById('works-dropdown-btn');
  const worksMenu = document.getElementById('works-dropdown-menu');
  const worksWrap = document.getElementById('works-dropdown-wrap');

  const closeAllHeaderMenus = () => {
    if (palettePopover) palettePopover.hidden = true;
    if (paletteBtn) paletteBtn.setAttribute('aria-expanded', 'false');
    if (worksMenu) worksMenu.hidden = true;
    if (worksBtn) worksBtn.setAttribute('aria-expanded', 'false');
  };

  paletteBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = palettePopover ? palettePopover.hidden : false;
    closeAllHeaderMenus();
    if (palettePopover && willOpen) {
      palettePopover.hidden = false;
      paletteBtn.setAttribute('aria-expanded', 'true');
    }
  });

  document.querySelectorAll('[data-set-theme]').forEach((opt) => {
    opt.addEventListener('click', () => {
      const key = opt.dataset.setTheme;
      applyTheme(key, true);
      closeAllHeaderMenus();
      showToast(`已切换色系：${PALETTES[key]?.label || key}`);
    });
  });

  worksBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = worksMenu ? worksMenu.hidden : false;
    closeAllHeaderMenus();
    if (worksMenu && willOpen) {
      worksMenu.hidden = false;
      worksBtn.setAttribute('aria-expanded', 'true');
    }
  });

  worksMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeAllHeaderMenus());
  });

  document.addEventListener('click', (e) => {
    if (paletteWrap && !paletteWrap.contains(e.target) && worksWrap && !worksWrap.contains(e.target)) {
      closeAllHeaderMenus();
    } else if (paletteWrap && !paletteWrap.contains(e.target) && palettePopover && !palettePopover.hidden) {
      palettePopover.hidden = true;
      paletteBtn?.setAttribute('aria-expanded', 'false');
    } else if (worksWrap && !worksWrap.contains(e.target) && worksMenu && !worksMenu.hidden) {
      worksMenu.hidden = true;
      worksBtn?.setAttribute('aria-expanded', 'false');
    }
  });

  return { closeAllHeaderMenus };
}

// ==========================================================================
// 1.5 首屏四大古建百万级源生点云实时粒子形变切换
// ==========================================================================
function switchHeroArchitecture(archKey, notify = false) {
  if (!HERO_ARCH_NAMES[archKey]) return;
  document.querySelectorAll('[data-hero-arch]').forEach((btn) => {
    const active = btn.dataset.heroArch === archKey;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  state.hero3D?.setArchitecture(archKey, false);
  if (notify) {
    showToast(`三维点云重组：${HERO_ARCH_NAMES[archKey]}`);
  }
}

function setupHeroArchSwitcher() {
  document.querySelectorAll('[data-hero-arch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchHeroArchitecture(btn.dataset.heroArch, true);
    });
  });
}

// ==========================================================================
// 2. 二级折叠抽屉与扩展档案二级标签页
// ==========================================================================
function setupSecondaryDrawersAndTabs() {
  document.querySelectorAll('[data-toggle-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = document.getElementById(btn.dataset.toggleDrawer);
      if (!panel) return;
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      const vid = panel.querySelector('video');
      if (vid) {
        if (willOpen && vid.dataset.drawerAutoplay === '1') {
          vid.muted = true;
          vid.play().catch(() => {});
        } else if (!willOpen) {
          vid.pause();
        }
      }
      window.ScrollTrigger?.refresh();
    });
  });

  document.querySelectorAll('[data-vault-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      activateVaultTab(tabBtn.dataset.vaultTab);
    });
  });
}

function activateVaultTab(tabId) {
  state.activeVaultTab = tabId;
  document.querySelectorAll('[data-vault-tab]').forEach((btn) => {
    const active = btn.dataset.vaultTab === tabId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  ['tab-experiments', 'tab-creator', 'tab-skills'].forEach((id) => {
    const pane = document.getElementById(id);
    if (pane) pane.hidden = id !== tabId;
  });
  window.ScrollTrigger?.refresh();
}

// ==========================================================================
// 3. 光标柔光追随 (Spotlight) + Bento 3D 微倾 + 磁吸胶囊
// ==========================================================================
function bindSpotlightAndTilt(root, reducedMotion = false) {
  if (!root) return;
  root.querySelectorAll('.spotlight-card').forEach((card) => {
    if (card.dataset.spotBound === '1') return;
    card.dataset.spotBound = '1';
    const isTiltCard = card.classList.contains('project-card') && !reducedMotion;

    card.addEventListener(
      'pointermove',
      (e) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x.toFixed(1)}px`);
        card.style.setProperty('--my', `${y.toFixed(1)}px`);

        if (isTiltCard) {
          const nx = x / rect.width - 0.5;
          const ny = y / rect.height - 0.5;
          card.style.setProperty('--rx', `${(-ny * 4.4).toFixed(2)}deg`);
          card.style.setProperty('--ry', `${(nx * 4.8).toFixed(2)}deg`);
        }
      },
      { passive: true }
    );

    if (isTiltCard) {
      card.addEventListener(
        'pointerleave',
        () => {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        },
        { passive: true }
      );
    }
  });
}

function bindMagneticButtons(root, reducedMotion = false) {
  if (!root || reducedMotion) return;
  root.querySelectorAll('.magnetic-btn').forEach((btn) => {
    if (btn.dataset.magBound === '1') return;
    btn.dataset.magBound = '1';

    btn.addEventListener(
      'pointermove',
      (e) => {
        if (btn.classList.contains('tactile-pressing')) return;
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.15;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      },
      { passive: true }
    );

    btn.addEventListener(
      'pointerleave',
      () => {
        btn.style.transform = '';
      },
      { passive: true }
    );
  });
}

// ==========================================================================
// 4. 高阻尼平滑滚动系统（保留丝滑粘滞阻尼感）
// ==========================================================================
function setupScrollEngine(perf) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  if (perf.config.enableSmoothScroll && window.Lenis && gsap && ScrollTrigger) {
    const lenis = new window.Lenis({
      lerp: 0.058,
      wheelMultiplier: 0.68,
      touchMultiplier: 1.0,
      smoothWheel: true,
      syncTouch: false,
      prevent: (node) => Boolean(node?.closest?.('#project-modal, #cmd-modal, #tech-drawer'))
    });
    state.lenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      const ms = time * 1000;
      lenis.raf(ms);
      state.detailLenis?.raf(ms);
    });
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#' || href.startsWith('#work/')) return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: -24, duration: 1.45 });
        }
      });
    });
  }
}

// ==========================================================================
// 5. 全套高阻尼滑动缩放与空间层次时间轴编排 (支持正向与反向滚动精确还原)
// ==========================================================================
function setupChengduGalleryController(perf) {
  const chengduTrack = document.getElementById('chengdu-sticky-track');
  const chengduDeck = document.getElementById('chengdu-gallery-deck');
  const chengduSlides = Array.from(document.querySelectorAll('[data-chengdu-slide]'));
  const chengduCards = Array.from(document.querySelectorAll('[data-chengdu-card]'));
  const chengduRail = document.getElementById('chengdu-filmstrip-rail');
  const chengduWrap = document.getElementById('chengdu-filmstrip-wrap');
  const chengduPill = document.getElementById('chengdu-scene-pill');
  const chengduVideoBtn = document.getElementById('chengdu-toggle-video-btn');
  const chengduInlineVideo = document.getElementById('chengdu-inline-video');
  const chengduAperture = chengduInlineVideo?.closest('.chengdu-gallery-aperture') || chengduDeck?.closest('.chengdu-gallery-aperture');
  const chengduProgFill = document.getElementById('chengdu-deck-progress-fill');

  let activeChengduIdx = 0;
  let lastProgress = 0;
  let videoAnchorProgress = 0;
  let isChengduVideoMode = false;

  const exitChengduVideoMode = () => {
    if (!isChengduVideoMode) return;
    isChengduVideoMode = false;
    chengduAperture?.classList.remove('is-video-mode');
    if (chengduDeck) {
      chengduDeck.hidden = false;
    }
    if (chengduInlineVideo) {
      chengduInlineVideo.pause();
      chengduInlineVideo.hidden = true;
    }
    chengduVideoBtn?.classList.remove('is-playing');
    const card = chengduCards[activeChengduIdx];
    if (chengduVideoBtn && card) {
      chengduVideoBtn.textContent = `▶ 播放此镜动态成片 (${card.dataset.time})`;
    }
    renderChengduDeckAt(lastProgress);
  };

  const renderChengduDeckAt = (progress) => {
    const total = chengduSlides.length;
    if (!total) return;
    const clamped = Math.max(0, Math.min(1, progress));
    lastProgress = clamped;
    const f = clamped * (total - 1);
    const baseIdx = Math.floor(f);
    const frac = f - baseIdx;
    const nearestIdx = Math.round(f);

    chengduSlides.forEach((slide, idx) => {
      if (idx < baseIdx) {
        slide.style.opacity = '0';
        slide.style.zIndex = String(idx + 1);
      } else if (idx === baseIdx) {
        const shiftX = (-frac * 8.5).toFixed(2);
        const sc = (1 + frac * 0.03).toFixed(4);
        slide.style.opacity = '1';
        slide.style.zIndex = String(idx + 1);
        slide.style.transform = `translate3d(${shiftX}%, 0, 0) scale(${sc})`;
      } else if (idx === baseIdx + 1) {
        const easeFrac = frac * frac * (3 - 2 * frac);
        const enterX = ((1 - easeFrac) * 16).toFixed(2);
        const sc = (1.05 - easeFrac * 0.05).toFixed(4);
        slide.style.opacity = easeFrac.toFixed(3);
        slide.style.zIndex = String(idx + 2);
        slide.style.transform = `translate3d(${enterX}%, 0, 0) scale(${sc})`;
      } else {
        slide.style.opacity = '0';
        slide.style.zIndex = '0';
      }
    });

    if (chengduProgFill) {
      const pct = ((1 + f) / total) * 100;
      chengduProgFill.style.width = `${pct.toFixed(2)}%`;
    }

    if (chengduRail && chengduWrap) {
      const maxShift = Math.max(0, chengduRail.scrollWidth - chengduWrap.clientWidth);
      const shiftPx = -clamped * maxShift;
      chengduRail.style.transform = `translate3d(${shiftPx.toFixed(1)}px, 0, 0)`;
    }

    if (nearestIdx !== activeChengduIdx) {
      activeChengduIdx = nearestIdx;
      chengduCards.forEach((c, i) => c.classList.toggle('active', i === nearestIdx));
      const curCard = chengduCards[nearestIdx];
      if (curCard) {
        const num = String(nearestIdx + 1).padStart(2, '0');
        if (chengduPill) {
          chengduPill.textContent = `${num} / 0${total} · ${curCard.dataset.time} · ${curCard.dataset.title}`;
        }
        if (chengduVideoBtn && !isChengduVideoMode) {
          chengduVideoBtn.textContent = `▶ 播放此镜动态成片 (${curCard.dataset.time})`;
        }
      }
    }
  };

  renderChengduDeckAt(0);

  chengduCards.forEach((card, idx) => {
    card.addEventListener('click', () => {
      const ratio = chengduCards.length > 1 ? idx / (chengduCards.length - 1) : 0;
      if (isChengduVideoMode && chengduInlineVideo) {
        videoAnchorProgress = ratio;
        chengduInlineVideo.currentTime = Number(card.dataset.seek || 0);
        chengduInlineVideo.play().catch(() => {});
      }
      if (!perf.reducedMotion && chengduTrack) {
        const scrollable = Math.max(1, chengduTrack.offsetHeight - window.innerHeight);
        const targetY = chengduTrack.getBoundingClientRect().top + window.scrollY + ratio * scrollable;
        if (state.lenis) {
          state.lenis.scrollTo(targetY, { duration: 1.05 });
        } else {
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
      }
      renderChengduDeckAt(ratio);
    });
  });

  chengduVideoBtn?.addEventListener('click', () => {
    if (!chengduInlineVideo) return;
    if (isChengduVideoMode) {
      exitChengduVideoMode();
    } else {
      isChengduVideoMode = true;
      videoAnchorProgress = lastProgress;
      const curCard = chengduCards[activeChengduIdx];
      const seekSec = Number(curCard?.dataset.seek || 0);
      chengduAperture?.classList.add('is-video-mode');
      if (chengduDeck) {
        chengduDeck.hidden = true;
      }
      chengduInlineVideo.hidden = false;
      chengduInlineVideo.muted = true;
      chengduVideoBtn.classList.add('is-playing');
      chengduVideoBtn.textContent = '← 返回滑动分镜画廊';
      const doPlay = () => {
        chengduInlineVideo.currentTime = seekSec;
        chengduInlineVideo.play().catch(() => {});
      };
      if (chengduInlineVideo.readyState >= 1) {
        doPlay();
      } else {
        chengduInlineVideo.addEventListener('loadedmetadata', doPlay, { once: true });
        chengduInlineVideo.load();
      }
    }
  });

  return {
    renderChengduDeckAt,
    exitChengduVideoMode,
    onScrollScrub: (p) => {
      if (isChengduVideoMode && Math.abs(p - videoAnchorProgress) > 0.14) {
        exitChengduVideoMode();
      }
      renderChengduDeckAt(p);
    }
  };
}

function setupChapterTimelines(perf) {
  const chengduCtrl = setupChengduGalleryController(perf);
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || perf.reducedMotion) return;

  // --- Timeline A: 首屏 12万点古建三维穿拱推进、粒子解构与序章浮雕卡过渡 ---
  const heroProxy = state.hero3D
    ? state.hero3D.timelineState
    : { cameraAdvance: 0, deconstruct: 0, dispersion: 0, archRotate: 0 };

  gsap
    .timeline({
      scrollTrigger: {
        trigger: '#home',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.75,
        onLeave: () => state.hero3D?.setActive(false),
        onEnterBack: () => state.hero3D?.setActive(true)
      }
    })
    .to('#hero-intro-layer .hero-col-main', { y: -76, opacity: 0, duration: 0.34, ease: 'power2.in' }, 0)
    .to('#hero-intro-layer .hero-col-aside', { y: -48, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.04)
    .to('#hero-intro-layer .hero-bottom-pills', { y: 18, opacity: 0, duration: 0.24 }, 0)
    .to(heroProxy, { cameraAdvance: 0.6, archRotate: 0.34, duration: 0.48, ease: 'none' }, 0)
    .to(
      heroProxy,
      { deconstruct: 1.0, cameraAdvance: 1.0, archRotate: 0.72, duration: 0.42, ease: 'power1.inOut' },
      0.32
    )
    .to('#hero-deconstruct-callout', { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power2.out' }, 0.38)
    .to('#hero-deconstruct-callout', { opacity: 0, y: -32, scale: 0.97, duration: 0.2, ease: 'power2.in' }, 0.76)
    .to(heroProxy, { dispersion: 1.0, duration: 0.28, ease: 'power2.in' }, 0.72);

  // --- Timeline B: 《云起千拱》Sticky Zoom-out 全屏视频平滑收缩至双层立体装裱画框 ---
  const zoomProxy = { p: 0 };
  const zoomFrame = document.getElementById('yunqi-zoom-frame');
  const matBackdrop = document.getElementById('yunqi-mat-backdrop');

  gsap
    .timeline({
      scrollTrigger: {
        trigger: '#yunqi-zoomout-track',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.75
      }
    })
    .to(zoomProxy, {
      p: 1,
      ease: 'power2.inOut',
      onUpdate: () => {
        const p = zoomProxy.p;
        if (zoomFrame) {
          const scale = 1 - p * 0.16;
          const insetV = (p * 5.8).toFixed(2);
          const insetH = (p * 5.2).toFixed(2);
          const radius = Math.round(p * 30);
          zoomFrame.style.transform = `scale(${scale.toFixed(4)})`;
          zoomFrame.style.clipPath = `inset(${insetV}% ${insetH}% round ${radius}px)`;
        }
        if (matBackdrop) {
          const matAlpha = Math.max(0, (p - 0.35) / 0.65);
          matBackdrop.style.opacity = matAlpha.toFixed(3);
          matBackdrop.style.transform = `scale(${(0.94 + matAlpha * 0.06).toFixed(4)})`;
        }
      }
    });

  // --- Timeline C: 《四方祥瑞——法天象地》Sticky 圆角光圈画幅展开 + 前后景双联差速视差 ---
  const fatianProxy = { open: 0 };
  const fatianMask = document.getElementById('fatian-panorama-mask');
  const fatianImg = document.getElementById('fatian-gallery-img');

  gsap
    .timeline({
      scrollTrigger: {
        trigger: '#fatian-curtain-track',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.8
      }
    })
    .to(fatianProxy, {
      open: 1,
      ease: 'power2.out',
      onUpdate: () => {
        const k = 1 - fatianProxy.open;
        if (fatianMask) {
          const iv = (k * 15).toFixed(2);
          const ih = (k * 20).toFixed(2);
          const rad = Math.round(30 + k * 6);
          fatianMask.style.clipPath = `inset(${iv}% ${ih}% ${iv}% ${ih}% round ${rad}px)`;
        }
        if (fatianImg) {
          fatianImg.style.transform = `scale(${(1 + k * 0.18).toFixed(4)})`;
        }
      }
    });

  gsap.fromTo(
    '#fatian-parallax-left',
    { y: 44 },
    {
      y: -34,
      ease: 'none',
      scrollTrigger: {
        trigger: '.fatian-diptych-row',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.65
      }
    }
  );

  gsap.fromTo(
    '#fatian-parallax-right',
    { y: 88 },
    {
      y: -58,
      ease: 'none',
      scrollTrigger: {
        trigger: '.fatian-diptych-row',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.65
      }
    }
  );

  // --- Timeline D: 《成都来电》Sticky 七幕滑动画廊卡片切换 + 底部跟焦高亮分镜轨 ---
  const chengduDeckProxy = { p: 0 };
  gsap
    .timeline({
      scrollTrigger: {
        trigger: '#chengdu-sticky-track',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
        onLeave: chengduCtrl.exitChengduVideoMode,
        onLeaveBack: chengduCtrl.exitChengduVideoMode
      }
    })
    .fromTo(
      '#chengdu-cinema-card',
      { scale: 0.92, rotateX: 5, transformPerspective: 1400 },
      { scale: 1, rotateX: 0, transformPerspective: 1400, duration: 0.14, ease: 'power2.out' },
      0
    )
    .to(
      chengduDeckProxy,
      {
        p: 1,
        duration: 1,
        ease: 'none',
        onUpdate: () => chengduCtrl.onScrollScrub(chengduDeckProxy.p)
      },
      0
    );

  // --- Timeline E: LuminaLite 3D 桌面透视抬升缩放 ---
  gsap.fromTo(
    '#lumina-perspective-stage',
    { y: 54, scale: 0.91, rotateX: 9, transformPerspective: 1400, opacity: 0.8 },
    {
      y: 0,
      scale: 1,
      rotateX: 0,
      transformPerspective: 1400,
      opacity: 1,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '#lumina-perspective-stage',
        start: 'top 92%',
        end: 'top 32%',
        scrub: 1.7
      }
    }
  );

  // --- Timeline F: 各章节标题错层视差浮现（增强纵向空间层次） ---
  document.querySelectorAll('.depth-reveal-head').forEach((headEl) => {
    gsap.fromTo(
      headEl,
      { y: 36, opacity: 0.35 },
      {
        y: 0,
        opacity: 1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: headEl,
          start: 'top 90%',
          end: 'top 52%',
          scrub: 1.4
        }
      }
    );
  });
}

// ==========================================================================
// 6. 各展厅二级场景胶囊交互（四方祥瑞纯净摄影切换 + LuminaLite 动态 GIF 切换）
// ==========================================================================
function setupExhibitionModules() {
  document.querySelectorAll('[data-project-tags]').forEach((holder) => {
    const proj = PROJECTS.find((p) => p.id === holder.dataset.projectTags);
    if (!proj) return;
    holder.innerHTML = proj.tags
      .map((tag) => `<button type="button" class="tech-chip tactile-btn" data-tech-tag="${tag}">${tag}</button>`)
      .join('');
  });

  const fatianProj = PROJECTS.find((p) => p.id === 'fatian');
  const guardianNav = document.getElementById('fatian-guardian-nav');
  const galleryImg = document.getElementById('fatian-gallery-img');
  const activeCap = document.getElementById('fatian-active-caption');
  const mainPhotoBtn = document.getElementById('fatian-main-photo-btn');

  if (fatianProj && guardianNav && galleryImg) {
    const views = fatianProj.beasts;
    guardianNav.innerHTML = views
      .map(
        (b, i) => `
      <button type="button" class="submenu-pill-btn tactile-btn ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${
          i === 0
        }" data-home-beast="${b.id}">
        ${b.direction} · ${b.name.split(' · ')[0]}
      </button>`
      )
      .join('');

    guardianNav.querySelectorAll('[data-home-beast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = views.find((x) => x.id === btn.dataset.homeBeast);
        if (!b) return;
        guardianNav.querySelectorAll('[data-home-beast]').forEach((el) => {
          el.classList.toggle('active', el === btn);
          el.setAttribute('aria-selected', String(el === btn));
        });
        galleryImg.src = b.image;
        galleryImg.alt = b.name;
        galleryImg.classList.remove('fade-swap-enter');
        void galleryImg.offsetWidth;
        galleryImg.classList.add('fade-swap-enter');
        if (activeCap) activeCap.textContent = `${b.name} — ${b.desc}`;
        if (mainPhotoBtn) {
          mainPhotoBtn.dataset.lightboxSrc = b.image;
          mainPhotoBtn.dataset.lightboxCap = `${b.name} — ${b.desc}`;
        }
      });
    });
  }

  const luminaProj = PROJECTS.find((p) => p.id === 'lumina');
  const luminaTabs = document.getElementById('lumina-home-tabs');
  const luminaScreen = document.getElementById('lumina-home-screen');
  const luminaCap = document.getElementById('lumina-home-caption');
  const luminaUrl = document.getElementById('lumina-chrome-url');

  if (luminaProj && luminaTabs && luminaScreen) {
    const gifMods = luminaProj.productModules.filter((m) => !m.isArchitectureTab);
    luminaTabs.innerHTML = gifMods
      .map(
        (m, i) => `
      <button type="button" class="submenu-pill-btn tactile-btn ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${
          i === 0
        }" data-home-lumina="${m.id}">
        ${m.badge}
      </button>`
      )
      .join('');

    luminaTabs.querySelectorAll('[data-home-lumina]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = gifMods.find((x) => x.id === btn.dataset.homeLumina);
        if (!m) return;
        luminaTabs.querySelectorAll('[data-home-lumina]').forEach((el) => {
          el.classList.toggle('active', el === btn);
          el.setAttribute('aria-selected', String(el === btn));
        });
        luminaScreen.src = m.gif || m.image;
        luminaScreen.alt = m.title;
        luminaScreen.classList.remove('fade-swap-enter');
        void luminaScreen.offsetWidth;
        luminaScreen.classList.add('fade-swap-enter');
        if (luminaCap) luminaCap.textContent = m.highlights[1] || m.title;
        if (luminaUrl) luminaUrl.textContent = `lumina://${m.id} · Live GIF Preview`;
      });
    });
  }
}

// ==========================================================================
// 6.5 主页视频视口自动静音播放控制（进入视口自动静音播放，滑出或打开详情弹窗时自动暂停省电）
// ==========================================================================
function setupStageAutoplayVideos() {
  const videos = Array.from(document.querySelectorAll('main video[data-stage-autoplay="1"]'));
  if (!videos.length) return;

  videos.forEach((vid) => {
    vid.muted = true;
    vid.defaultMuted = true;
    vid.addEventListener('pause', () => {
      if (vid.dataset.autoPausing === '1') {
        vid.dataset.autoPausing = '0';
      } else {
        vid.dataset.userPaused = '1';
      }
    });
    vid.addEventListener('play', () => {
      vid.dataset.userPaused = '0';
    });
  });

  const videoObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const vid = entry.target;
        if (entry.isIntersecting && !document.body.classList.contains('modal-locked')) {
          if (vid.dataset.userPaused !== '1') {
            vid.muted = true;
            vid.play().catch(() => {});
          }
        } else if (!vid.paused) {
          vid.dataset.autoPausing = '1';
          vid.pause();
        }
      });
    },
    { threshold: 0.2 }
  );

  videos.forEach((vid) => videoObserver.observe(vid));
}

// ==========================================================================
// 7. 第五章：双层立体 Bento 作品总览卡片 + 二级扩展页签
// ==========================================================================
function renderProjectFilters() {
  const wrap = document.getElementById('project-filters');
  if (!wrap) return;
  wrap.innerHTML = PROJECT_CATEGORIES.map((cat) => {
    const count = cat.id === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.category === cat.id).length;
    return `
      <button type="button" class="filter-btn tactile-btn ${cat.id === state.activeCategory ? 'active' : ''}" role="tab" aria-selected="${
      cat.id === state.activeCategory
    }" data-filter-cat="${cat.id}">
        ${cat.labelZh}<sup>${count}</sup>
      </button>
    `;
  }).join('');

  wrap.querySelectorAll('[data-filter-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.activeCategory === btn.dataset.filterCat) return;
      state.activeCategory = btn.dataset.filterCat;
      renderProjectFilters();
      renderProjectsCatalog();
    });
  });
}

function renderProjectsCatalog() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  const filtered =
    state.activeCategory === 'all'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === state.activeCategory);

  grid.innerHTML = filtered
    .map(
      (p) => `
      <article class="project-card spotlight-card fade-swap-enter" data-project-card="${p.id}">
        <button type="button" class="card-media-trigger tactile-btn" data-open-project="${p.id}" aria-label="打开 ${p.title} 数字档案">
          <img src="${p.id === 'lumina' ? 'assets/images/lumina/gif_zhihu_distill.gif' : p.cover}" alt="${p.title} 作品画面" loading="lazy">
          <span class="card-index-badge">NO.${p.index} · ${p.categoryZh}</span>
          <span class="card-hover-cta">调阅卷宗 ↗</span>
        </button>

        <div class="card-body">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--accent);">
              <span>${p.award}</span>
              <span style="color:var(--fg-muted);font-family:var(--font-mono);">${p.period}</span>
            </div>
            <button type="button" class="card-title-btn tactile-btn" data-open-project="${p.id}">
              <h3>${p.title}</h3>
            </button>
            <p class="card-desc">${p.oneLiner}</p>
          </div>

          <div class="card-footer">
            <div class="tag-list">
              ${p.tags.slice(0, 3).map((t) => `<button type="button" class="tech-chip tactile-btn" data-tech-tag="${t}">${t}</button>`).join('')}
            </div>
            <button type="button" class="mini-action-btn tactile-btn" data-open-project="${p.id}">详情 ↗</button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
  grid.querySelectorAll('[data-tech-tag]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openTechDrawer(chip.dataset.techTag);
    });
  });

  bindSpotlightAndTilt(grid, state.perf?.reducedMotion);
}

function renderAboutAndContact() {
  const creatorPane = document.getElementById('about-creator-pane');
  const skillsPane = document.getElementById('about-skills-pane');
  const focus = PROFILE.focusAreas;

  if (creatorPane) {
    creatorPane.innerHTML = `
      <div class="about-profile-card spotlight-card">
        <div class="abstract-monogram">
          <div>
            <span class="skill-group-eyebrow">CREATOR PROFILE</span>
            <h3 style="margin:6px 0 4px;font-family:var(--font-serif);font-size:26px;font-weight:600;">${PROFILE.name} <small style="font:400 12px var(--font-mono);color:var(--fg-muted);margin-left:8px;">${PROFILE.nameEn}</small></h3>
            <p style="margin:0;font-size:13.5px;color:var(--fg-secondary);">${PROFILE.role}</p>
          </div>
          <div class="monogram-glyph" aria-hidden="true">${PROFILE.monogram}</div>
        </div>

        <div class="creator-split" style="position:relative;z-index:2;">
          <div>
            <p style="margin:0 0 22px;color:var(--fg-secondary);">${PROFILE.shortBio}</p>
            <div class="edu-block">
              <span class="skill-group-eyebrow">专业方向与核心领域</span>
              <h3>${focus.discipline}</h3>
              <div class="course-pills">
                ${focus.coreDomains.map((c) => `<span class="course-pill">${c}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="honors-list">
            <span class="skill-group-eyebrow">学科与专业竞赛</span>
            ${PROFILE.honors
              .map(
                (h) => `
              <div class="honor-row">
                <span class="honor-year">${h.year}</span>
                <div>
                  <strong>${h.title}</strong>
                  <span>${h.detail}</span>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
    bindSpotlightAndTilt(creatorPane, state.perf?.reducedMotion);
  }

  if (skillsPane) {
    skillsPane.innerHTML = `
      <div class="skills-matrix">
        ${PROFILE.skillMatrix
          .map(
            (group) => `
          <div class="skill-group spotlight-card">
            <span class="skill-group-eyebrow">${group.category.toUpperCase()}</span>
            <h3>${group.label}</h3>
            ${group.tiers
              .map(
                (tier) => `
              <div class="skill-tier" style="position:relative;z-index:2;">
                <span class="tier-label">${tier.level}</span>
                <div class="tag-list">
                  ${tier.items
                    .map((item) => {
                      const hasGlossary = Boolean(TECH_GLOSSARY[item]);
                      return hasGlossary
                        ? `<button type="button" class="tech-chip tactile-btn" data-tech-tag="${item}">${item} ↗</button>`
                        : `<span class="course-pill">${item}</span>`;
                    })
                    .join('')}
                </div>
              </div>`
              )
              .join('')}
          </div>`
          )
          .join('')}
      </div>
    `;

    skillsPane.querySelectorAll('[data-tech-tag]').forEach((chip) => {
      chip.addEventListener('click', () => openTechDrawer(chip.dataset.techTag));
    });
    bindSpotlightAndTilt(skillsPane, state.perf?.reducedMotion);
  }

  const contactEl = document.getElementById('contact-channels');
  if (contactEl) {
    contactEl.innerHTML = `
      <div class="channel-box">
        <div>
          <small>EMAIL</small>
          <div class="channel-value" style="margin-top:6px;">${PROFILE.contact.email}</div>
        </div>
        <div class="channel-actions">
          <button type="button" class="mini-action-btn tactile-btn" id="copy-email-btn">复制邮箱</button>
          <a class="mini-action-btn tactile-btn" href="mailto:${PROFILE.contact.email}">写信 ↗</a>
        </div>
      </div>

      <div class="channel-box">
        <div>
          <small>GITHUB</small>
          <div class="channel-value" style="margin-top:6px;">${PROFILE.contact.githubHandle}</div>
        </div>
        <div class="channel-actions">
          <a class="mini-action-btn tactile-btn" href="${PROFILE.contact.github}" target="_blank" rel="noopener noreferrer">访问仓库 ↗</a>
        </div>
      </div>
    `;

    document.getElementById('copy-email-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(PROFILE.contact.email);
        showToast(`已复制邮箱：${PROFILE.contact.email}`);
      } catch {
        showToast(`邮箱地址：${PROFILE.contact.email}`);
      }
    });
  }
}

// ==========================================================================
// 8. 项目详情档案弹窗、技术图谱抽屉、高清原图灯箱与 ⌘K 检索
// ==========================================================================
let closeModalTimer = null;

function openProjectModal(projectId, updateHash = true) {
  const modal = document.getElementById('project-modal');
  const mount = document.getElementById('project-detail-mount');
  const progressBar = document.getElementById('archive-scroll-progress');
  if (!modal || !mount) return;

  clearTimeout(closeModalTimer);
  if (modal.hidden) {
    state.lastFocusedElement = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => {
      modal.classList.add('is-active');
    });
  } else {
    modal.classList.add('is-active');
  }

  state.activeProjectId = projectId;
  document.body.classList.add('modal-locked');
  state.lenis?.stop();

  // 打开详情弹窗时自动暂停主页背景视频，释放解码资源
  document.querySelectorAll('main video').forEach((v) => {
    if (!v.paused) {
      v.dataset.autoPausing = '1';
      v.pause();
    }
  });

  if (state.detailLenis) {
    state.detailLenis.destroy();
    state.detailLenis = null;
  }

  const neighbors = renderProjectDetail(mount, projectId, {
    onSelectProject: (nextId) => openProjectModal(nextId, true),
    onClose: () => closeProjectModal(true),
    onInspectTech: (tag) => openTechDrawer(tag),
    onOpenLightbox: (src, cap) => openLightbox(src, cap)
  });

  // 为详情展示页挂载独立的丝滑阻尼滚动实例（完美支持滚轮/触控板滑动切换章节，同时避让三维点云画布滚轮缩放）
  const detailContent = mount.querySelector('#detail-scroll-content');
  if (detailContent && window.Lenis && state.perf?.config.enableSmoothScroll) {
    state.detailLenis = new window.Lenis({
      wrapper: mount,
      content: detailContent,
      eventsTarget: mount,
      lerp: 0.086,
      wheelMultiplier: 0.84,
      touchMultiplier: 1.0,
      smoothWheel: true,
      syncTouch: false,
      prevent: (node) => Boolean(node?.closest?.('.pointcloud-canvas'))
    });
  }

  state.neighborIds = neighbors;
  if (progressBar) progressBar.style.width = '0%';

  if (updateHash && location.hash !== `#work/${projectId}`) {
    history.pushState(null, '', `#work/${projectId}`);
  }
  mount.focus({ preventScroll: true });
}

function closeProjectModal(updateHash = true) {
  const modal = document.getElementById('project-modal');
  const mount = document.getElementById('project-detail-mount');
  if (!modal || modal.hidden) return;

  const vid = mount?.querySelector('video');
  if (vid) vid.pause();
  if (state.detailLenis) {
    state.detailLenis.destroy();
    state.detailLenis = null;
  }
  cleanupDetailInteractive();

  modal.classList.remove('is-active');
  state.activeProjectId = null;
  document.body.classList.remove('modal-locked');
  state.lenis?.start();

  if (updateHash && location.hash.startsWith('#work/')) {
    history.pushState(null, '', location.pathname + location.search);
  }

  clearTimeout(closeModalTimer);
  closeModalTimer = setTimeout(() => {
    if (!state.activeProjectId) {
      modal.hidden = true;
    }
  }, 300);

  state.lastFocusedElement?.focus?.({ preventScroll: true });
}

function openTechDrawer(tag) {
  const info = TECH_GLOSSARY[tag];
  const drawer = document.getElementById('tech-drawer');
  const content = document.getElementById('tech-drawer-content');
  if (!info || !drawer || !content) return;

  state.activeTechTag = tag;
  document.querySelectorAll('.tech-chip').forEach((c) => {
    c.classList.toggle('active', c.dataset.techTag === tag);
  });

  const relatedProjects = (info.projects || [])
    .map((pid) => PROJECTS.find((p) => p.id === pid))
    .filter(Boolean);
  const relatedExps = (info.experiments || [])
    .map((eid) => EXPERIMENTS.find((e) => e.id === eid))
    .filter(Boolean);

  content.innerHTML = `
    <div class="tech-drawer-head">
      <div>
        <span class="detail-eyebrow" style="margin-bottom:2px;">TECH GRAPH · ${info.category.toUpperCase()}</span>
        <h3>${info.title}</h3>
      </div>
      <button type="button" class="archive-close-btn tactile-btn" id="close-tech-drawer" aria-label="关闭技术说明">✕</button>
    </div>
    <p>${info.summary}</p>
    <div style="font:500 11px var(--font-mono);color:var(--fg-muted);margin-bottom:8px;">关联作品与实验直达：</div>
    <div class="tech-related-links">
      ${relatedProjects
        .map(
          (p) => `<button type="button" class="mini-action-btn tactile-btn" data-drawer-project="${p.id}">作品：${p.title} ↗</button>`
        )
        .join('')}
      ${relatedExps
        .map(
          (e) =>
            `<button type="button" class="mini-action-btn tactile-btn" data-drawer-exp="${e.id}">实验：${e.code} ${
              e.title.split(' ')[0]
            } ↓</button>`
        )
        .join('')}
    </div>
  `;

  drawer.hidden = false;
  content.querySelector('#close-tech-drawer')?.addEventListener('click', closeTechDrawer);
  content.querySelectorAll('[data-drawer-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeTechDrawer();
      openProjectModal(btn.dataset.drawerProject);
    });
  });
  content.querySelectorAll('[data-drawer-exp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eid = btn.dataset.drawerExp;
      closeTechDrawer();
      closeProjectModal(false);
      activateVaultTab('tab-experiments');
      focusExperimentById(eid);
    });
  });
}

function closeTechDrawer() {
  const drawer = document.getElementById('tech-drawer');
  if (drawer) drawer.hidden = true;
  state.activeTechTag = null;
  document.querySelectorAll('.tech-chip.active').forEach((c) => c.classList.remove('active'));
}

function openLightbox(src, caption = '') {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  if (!box || !img) return;
  img.src = src;
  img.alt = caption;
  if (cap) cap.textContent = caption;
  box.hidden = false;
}

function closeLightbox() {
  const box = document.getElementById('lightbox');
  if (box) box.hidden = true;
}

function setupCommandPalette() {
  const modal = document.getElementById('cmd-modal');
  const input = document.getElementById('cmd-input');
  const results = document.getElementById('cmd-results');
  if (!modal || !input || !results) return { openCmd() {}, closeCmd() {}, isCmdOpen: () => false };

  const allItems = [];

  Object.entries(HERO_ARCH_NAMES).forEach(([archKey, archLabel]) => {
    allItems.push({
      title: `首屏三维点云切换：${archLabel}`,
      badge: '3D PLY',
      keywords: `point cloud ply 点云 古建 ${archKey} ${archLabel}`,
      run: () => {
        closeProjectModal(false);
        state.lenis ? state.lenis.scrollTo(0, { duration: 1.2 }) : window.scrollTo({ top: 0 });
        switchHeroArchitecture(archKey, true);
      }
    });
  });

  Object.entries(PALETTES).forEach(([key, val]) => {
    allItems.push({
      title: `切换展厅色系：${val.label}`,
      badge: 'PALETTE',
      keywords: `palette theme color 色系 主题 莫兰迪 claude ${key} ${val.label}`,
      run: () => {
        applyTheme(key, true);
        showToast(`已切换色系：${val.label}`);
      }
    });
  });

  PROJECTS.forEach((p) => {
    allItems.push({
      title: `作品卷宗：${p.title} (${p.categoryZh})`,
      badge: `WORK ${p.index}`,
      keywords: `${p.title} ${p.titleEn} ${p.tags.join(' ')} ${p.oneLiner}`,
      run: () => openProjectModal(p.id)
    });
  });

  EXPERIMENTS.forEach((e) => {
    allItems.push({
      title: e.title,
      badge: e.code,
      keywords: `${e.title} ${e.category} ${e.tags.join(' ')} ${e.summary}`,
      run: () => {
        closeProjectModal(false);
        activateVaultTab('tab-experiments');
        focusExperimentById(e.id);
      }
    });
  });

  Object.entries(TECH_GLOSSARY).forEach(([key, val]) => {
    allItems.push({
      title: `技术图谱：${key} — ${val.title}`,
      badge: 'TECH',
      keywords: `${key} ${val.title} ${val.summary}`,
      run: () => openTechDrawer(key)
    });
  });

  let filtered = allItems;
  let selectedIdx = 0;

  const renderList = () => {
    results.innerHTML = filtered
      .slice(0, 12)
      .map(
        (item, idx) => `
      <button type="button" class="cmd-item tactile-btn ${idx === selectedIdx ? 'selected' : ''}" role="option" data-cmd-idx="${idx}">
        <span>${item.title}</span>
        <small>${item.badge}</small>
      </button>`
      )
      .join('');

    results.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = filtered[Number(btn.dataset.cmdIdx)];
        closeCmd();
        chosen?.run();
      });
    });
  };

  const openCmd = () => {
    modal.hidden = false;
    input.value = '';
    filtered = allItems;
    selectedIdx = 0;
    renderList();
    input.focus();
  };

  const closeCmd = () => {
    modal.hidden = true;
  };

  document.getElementById('cmd-trigger')?.addEventListener('click', openCmd);
  modal.querySelectorAll('[data-close-cmd]').forEach((el) => el.addEventListener('click', closeCmd));

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    filtered = q ? allItems.filter((it) => `${it.title} ${it.keywords}`.toLowerCase().includes(q)) : allItems;
    selectedIdx = 0;
    renderList();
  });

  input.addEventListener('keydown', (e) => {
    const max = Math.min(filtered.length, 12);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = max ? (selectedIdx + 1) % max : 0;
      renderList();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = max ? (selectedIdx - 1 + max) % max : 0;
      renderList();
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      const chosen = filtered[selectedIdx];
      closeCmd();
      chosen.run();
    }
  });

  return { openCmd, closeCmd, isCmdOpen: () => !modal.hidden };
}

// ==========================================================================
// 9. 应用启动总装
// ==========================================================================
function init() {
  const perf = new PerformanceManager();
  state.perf = perf;

  applyTheme(safeGetStoredTheme(), false);
  setupGlobalTactileFeedback();

  const perfReadout = document.getElementById('perf-telemetry-readout');
  perf.onUpdate((snap) => {
    if (perfReadout) {
      const glStatus = snap.activeWebGL > 0 ? '120K 3D ACTIVE' : '3D STANDBY';
      perfReadout.textContent = `FPS ${snap.fps} · ${snap.tier} · ${glStatus}`;
    }
  });

  const heroCanvas = document.getElementById('hero-webgl-canvas');
  if (heroCanvas) {
    state.hero3D = new HeroArchScene(heroCanvas, perf);
  }

  const headerMenus = setupHeaderSecondaryMenus();
  setupHeroArchSwitcher();
  setupSecondaryDrawersAndTabs();
  setupExhibitionModules();
  setupStageAutoplayVideos();
  renderProjectFilters();
  renderProjectsCatalog();

  const expMount = document.getElementById('experiments-ledger');
  if (expMount) {
    renderExperimentsLedger(expMount, {
      onInspectTech: (tag) => openTechDrawer(tag),
      onOpenLightbox: (src, cap) => openLightbox(src, cap)
    });
  }

  renderAboutAndContact();
  bindSpotlightAndTilt(document.body, perf.reducedMotion);
  bindMagneticButtons(document.body, perf.reducedMotion);

  setupScrollEngine(perf);
  setupChapterTimelines(perf);

  const cmdCtrl = setupCommandPalette();

  document.querySelectorAll('main [data-open-project]').forEach((btn) => {
    if (btn.closest('#projects-grid')) return;
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
  document.querySelectorAll('main [data-tech-tag]').forEach((chip) => {
    if (chip.closest('#projects-grid') || chip.closest('#about-skills-pane') || chip.closest('#experiments-ledger')) return;
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openTechDrawer(chip.dataset.techTag);
    });
  });
  document.querySelectorAll('main [data-lightbox-src]').forEach((btn) => {
    if (btn.closest('#experiments-ledger')) return;
    btn.addEventListener('click', () => openLightbox(btn.dataset.lightboxSrc, btn.dataset.lightboxCap));
  });

  const menuBtn = document.getElementById('mobile-menu-btn');
  const primaryNav = document.getElementById('primary-nav');
  menuBtn?.addEventListener('click', () => {
    const isOpen = primaryNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
  primaryNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      primaryNav.classList.remove('open');
      menuBtn?.setAttribute('aria-expanded', 'false');
    });
  });

  const scrollToTop = () => {
    if (state.lenis) state.lenis.scrollTo(0, { duration: 1.5 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.getElementById('back-to-top')?.addEventListener('click', scrollToTop);
  const floatTopBtn = document.getElementById('floating-top-btn');
  const pageScrollBar = document.getElementById('page-scroll-progress');
  floatTopBtn?.addEventListener('click', scrollToTop);

  window.addEventListener(
    'scroll',
    () => {
      if (floatTopBtn) floatTopBtn.hidden = window.scrollY < 640;
      if (pageScrollBar) {
        const docMax = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docMax > 0 ? (window.scrollY / docMax) * 100 : 0;
        pageScrollBar.style.width = `${Math.min(100, pct)}%`;
      }
    },
    { passive: true }
  );

  const detailMount = document.getElementById('project-detail-mount');
  const progressBar = document.getElementById('archive-scroll-progress');
  detailMount?.addEventListener(
    'scroll',
    () => {
      const max = detailMount.scrollHeight - detailMount.clientHeight;
      const pct = max > 0 ? (detailMount.scrollTop / max) * 100 : 0;
      if (progressBar) progressBar.style.width = `${Math.min(100, pct)}%`;
    },
    { passive: true }
  );

  document.querySelectorAll('#project-modal [data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeProjectModal(true));
  });
  document.getElementById('detail-prev-top')?.addEventListener('click', () => {
    if (state.neighborIds.prevId) openProjectModal(state.neighborIds.prevId, true);
  });
  document.getElementById('detail-next-top')?.addEventListener('click', () => {
    if (state.neighborIds.nextId) openProjectModal(state.neighborIds.nextId, true);
  });
  document.querySelectorAll('#archive-section-jumps [data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = detailMount?.querySelector(btn.dataset.jump);
      if (!target) return;
      if (state.detailLenis) {
        state.detailLenis.scrollTo(target, { offset: -12, duration: 1.05 });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  document.querySelectorAll('[data-close-lightbox]').forEach((el) => el.addEventListener('click', closeLightbox));

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isInput = tag === 'INPUT' || tag === 'TEXTAREA';

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdCtrl.isCmdOpen() ? cmdCtrl.closeCmd() : cmdCtrl.openCmd();
      return;
    }
    if (e.key === '/' && !isInput && !cmdCtrl.isCmdOpen()) {
      e.preventDefault();
      cmdCtrl.openCmd();
      return;
    }
    if (e.key === 'Escape') {
      headerMenus.closeAllHeaderMenus();
      if (!document.getElementById('lightbox').hidden) closeLightbox();
      else if (cmdCtrl.isCmdOpen()) cmdCtrl.closeCmd();
      else if (!document.getElementById('tech-drawer').hidden) closeTechDrawer();
      else if (state.activeProjectId) closeProjectModal(true);
      return;
    }
    if (state.activeProjectId && !isInput && !cmdCtrl.isCmdOpen() && document.getElementById('lightbox').hidden) {
      if (e.key === 'ArrowLeft' && state.neighborIds.prevId) openProjectModal(state.neighborIds.prevId, true);
      else if (e.key === 'ArrowRight' && state.neighborIds.nextId) openProjectModal(state.neighborIds.nextId, true);
    }
  });

  const workSections = new Set(['yunqi', 'fatian', 'chengdu', 'lumina']);
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.dataset.section;
          document.querySelectorAll('.primary-nav > a').forEach((a) => {
            a.classList.toggle('active', a.dataset.nav === id);
          });
          document.getElementById('works-dropdown-btn')?.classList.toggle('active', workSections.has(id));
        }
      });
    },
    { rootMargin: '-35% 0px -50% 0px' }
  );
  document.querySelectorAll('[data-section]').forEach((sec) => navObserver.observe(sec));

  const syncFromHash = () => {
    const h = location.hash;
    if (h.startsWith('#work/')) {
      const pid = h.replace('#work/', '').trim();
      if (PROJECTS.some((p) => p.id === pid) && state.activeProjectId !== pid) {
        openProjectModal(pid, false);
      }
    } else if (state.activeProjectId) {
      closeProjectModal(false);
    }
  };
  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();
}

init();
