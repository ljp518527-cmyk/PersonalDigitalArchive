// 沉浸式个人数字作品档案馆主控引擎 (Visual & Motion Redesign)
// 核心架构：Lenis 惯性滚动 ⇄ GSAP 3 + ScrollTrigger 独立双向时间轴 ⇄ Three.js 空间解构 ⇄ Canvas 预渲染图像序列

import { PROFILE, TECH_GLOSSARY } from './data/profile.js';
import { PROJECTS, PROJECT_CATEGORIES } from './data/projects.js';
import { EXPERIMENTS } from './data/experiments.js';
import { PerformanceManager } from './interactive/PerformanceManager.js';
import { HeroArchScene } from './interactive/HeroArchScene.js';
import { CanvasSequencePlayer } from './interactive/CanvasSequencePlayer.js';
import { renderProjectDetail, cleanupDetailInteractive } from './interactive/ProjectDetailView.js';
import { renderExperimentsLedger, focusExperimentById } from './interactive/ExperimentsLab.js';

const state = {
  activeCategory: 'all',
  activeProjectId: null,
  activeTechTag: null,
  neighborIds: { prevId: null, nextId: null },
  lastFocusedElement: null,
  lenis: null,
  hero3D: null,
  yunqiSeq: null,
  chengduSeq: null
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
// 1. 初始化 Lenis 平滑滚动并与 GSAP ScrollTrigger 单一时钟严格同步
// ==========================================================================
function setupScrollEngine(perf) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  if (perf.config.enableSmoothScroll && window.Lenis && gsap && ScrollTrigger) {
    const lenis = new window.Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false
    });
    state.lenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // 锚点跳转统一交由 Lenis 处理，避免多套滚动系统冲突
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#' || href.startsWith('#work/')) return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: -20 });
        }
      });
    });
  }
}

// ==========================================================================
// 2. 各章节独立 GSAP ScrollTrigger 双向时间轴编排 (支持反向精确回放)
// ==========================================================================
function setupChapterTimelines(perf) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;

  // 初始化《云起千拱》48 帧与《成都来电》36 帧预渲染图像序列播放器
  state.yunqiSeq = new CanvasSequencePlayer({
    canvas: document.getElementById('yunqi-seq-canvas'),
    frameCount: 48,
    pathBuilder: (n) => `assets/sequences/yunqi/f_${String(n).padStart(2, '0')}.jpg`,
    fallbackSrc: 'assets/images/yunqi/hero_clean.jpg',
    statusEl: document.getElementById('yunqi-seq-status'),
    perf
  });

  state.chengduSeq = new CanvasSequencePlayer({
    canvas: document.getElementById('chengdu-seq-canvas'),
    frameCount: 36,
    pathBuilder: (n) => `assets/sequences/chengdu/f_${String(n).padStart(2, '0')}.jpg`,
    fallbackSrc: 'assets/images/chengdu/shot_07_hello.jpg',
    statusEl: document.getElementById('chengdu-seq-status'),
    perf
  });

  if (!gsap || !ScrollTrigger || perf.reducedMotion) {
    return;
  }

  // --- Timeline A: 首屏三维古建结构推进、解构与粒子扩散时间轴 ---
  const heroProxy = state.hero3D ? state.hero3D.timelineState : { cameraAdvance: 0, deconstruct: 0, dispersion: 0, archRotate: 0 };
  const tlHero = gsap.timeline({
    scrollTrigger: {
      trigger: '#home',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.65,
      onLeave: () => state.hero3D?.setActive(false),
      onEnterBack: () => state.hero3D?.setActive(true)
    }
  });

  // 首屏文字与摄像机各自按独立曲线变化
  tlHero
    .to('#hero-intro-layer .hero-col-main', { y: -70, opacity: 0, duration: 0.34, ease: 'power2.in' }, 0)
    .to('#hero-intro-layer .hero-col-aside', { y: -42, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.04)
    .to('#hero-intro-layer .hero-bottom-bar', { opacity: 0, duration: 0.2 }, 0)
    .to(heroProxy, { cameraAdvance: 0.62, archRotate: 0.32, duration: 0.5, ease: 'none' }, 0)
    .to(heroProxy, { deconstruct: 1.0, cameraAdvance: 1.0, archRotate: 0.68, duration: 0.42, ease: 'power1.inOut' }, 0.32)
    .to('#hero-deconstruct-callout', { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, 0.38)
    .to('#hero-deconstruct-callout', { opacity: 0, y: -36, duration: 0.2, ease: 'power2.in' }, 0.76)
    .to(heroProxy, { dispersion: 1.0, duration: 0.28, ease: 'power2.in' }, 0.72);

  // --- Timeline B: 《云起千拱》48 帧古建点云营造序列与三段批注交错时间轴 ---
  const yunqiSeqProxy = { p: 0 };
  const tlYunqiSeq = gsap.timeline({
    scrollTrigger: {
      trigger: '#yunqi-sequence-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45
    }
  });

  tlYunqiSeq
    .to(
      yunqiSeqProxy,
      {
        p: 1,
        duration: 1,
        ease: 'none',
        onUpdate: () => state.yunqiSeq?.renderAtProgress(yunqiSeqProxy.p)
      },
      0
    )
    .to('#yunqi-note-1', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.05)
    .to('#yunqi-note-1', { opacity: 0, y: -24, duration: 0.1, ease: 'power2.in' }, 0.3)
    .to('#yunqi-note-2', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.36)
    .to('#yunqi-note-2', { opacity: 0, y: -24, duration: 0.1, ease: 'power2.in' }, 0.64)
    .to('#yunqi-note-3', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.7)
    .to('#yunqi-note-3', { opacity: 0, y: -20, duration: 0.1, ease: 'power2.in' }, 0.94);

  // --- Timeline C: 《云起千拱》4.2 Sticky Zoom-out 全屏视频平滑收缩归位 ---
  const zoomProxy = { t: 0 };
  const zoomFrame = document.getElementById('yunqi-zoom-frame');
  gsap.timeline({
    scrollTrigger: {
      trigger: '#yunqi-zoomout-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55
    }
  }).to(zoomProxy, {
    t: 1,
    ease: 'power2.inOut',
    onUpdate: () => {
      if (!zoomFrame) return;
      const p = zoomProxy.t;
      const scale = 1 - p * 0.16;
      const insetV = (p * 5.5).toFixed(2);
      const insetH = (p * 5.0).toFixed(2);
      const radius = Math.round(p * 14);
      zoomFrame.style.transform = `scale(${scale.toFixed(4)})`;
      zoomFrame.style.clipPath = `inset(${insetV}% ${insetH}% round ${radius}px)`;
    }
  });

  // --- Timeline D: 《四方祥瑞——法天象地》大幅摄影画幅开合与双联视差时间轴 ---
  const fatianProxy = { open: 0 };
  const fatianMask = document.getElementById('fatian-panorama-mask');
  const fatianImg = document.getElementById('fatian-panorama-img');

  gsap.timeline({
    scrollTrigger: {
      trigger: '#fatian-curtain-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6
    }
  }).to(fatianProxy, {
    open: 1,
    ease: 'power2.out',
    onUpdate: () => {
      const k = 1 - fatianProxy.open;
      if (fatianMask) {
        fatianMask.style.clipPath = `inset(${(k * 16).toFixed(2)}% ${(k * 22).toFixed(2)}% ${(k * 16).toFixed(2)}% ${(k * 22).toFixed(2)}%)`;
      }
      if (fatianImg) {
        fatianImg.style.transform = `scale(${(1 + k * 0.22).toFixed(4)})`;
      }
    }
  });

  gsap.fromTo(
    '#fatian-parallax-left',
    { y: 36 },
    {
      y: -28,
      ease: 'none',
      scrollTrigger: { trigger: '.fatian-diptych-row', start: 'top bottom', end: 'bottom top', scrub: true }
    }
  );
  gsap.fromTo(
    '#fatian-parallax-right',
    { y: 74 },
    {
      y: -48,
      ease: 'none',
      scrollTrigger: { trigger: '.fatian-diptych-row', start: 'top bottom', end: 'bottom top', scrub: true }
    }
  );

  // --- Timeline E: 《成都来电》36 帧宽银幕序列与分镜胶片横向视差轨 ---
  const chengduProxy = { p: 0 };
  const tlChengdu = gsap.timeline({
    scrollTrigger: {
      trigger: '#chengdu-sequence-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5
    }
  });

  tlChengdu
    .to(
      chengduProxy,
      {
        p: 1,
        duration: 1,
        ease: 'none',
        onUpdate: () => state.chengduSeq?.renderAtProgress(chengduProxy.p)
      },
      0
    )
    .fromTo('#chengdu-filmstrip-rail', { xPercent: 2 }, { xPercent: -34, duration: 1, ease: 'none' }, 0);
}

// ==========================================================================
// 3. 展厅各作品专属静态交互绑定（法天象地四神兽图集、Lumina 界面切换、标签挂载）
// ==========================================================================
function setupExhibitionModules() {
  // 注入四大作品可点击技术标签
  document.querySelectorAll('[data-project-tags]').forEach((holder) => {
    const proj = PROJECTS.find((p) => p.id === holder.dataset.projectTags);
    if (!proj) return;
    holder.innerHTML = proj.tags
      .map((tag) => `<button type="button" class="tech-chip" data-tech-tag="${tag}">${tag}</button>`)
      .join('');
  });

  // 第二章：《四方祥瑞——法天象地》纯真实摄影画幅四方切换（无视频）
  const fatianProj = PROJECTS.find((p) => p.id === 'fatian');
  const guardianNav = document.getElementById('fatian-guardian-nav');
  const galleryImg = document.getElementById('fatian-gallery-img');
  const mainPhotoBtn = document.getElementById('fatian-main-photo-btn');

  if (fatianProj && guardianNav && galleryImg) {
    const guardians = fatianProj.beasts.slice(1); // 青龙、朱雀、瑞狮、麒麟（长安全景已在上方巨幅呈现）
    guardianNav.innerHTML = guardians
      .map(
        (b, i) => `
      <button type="button" class="guardian-row-btn ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${
        i === 0
      }" data-home-beast="${b.id}">
        <small>${b.direction} · ${b.plyLabel.split(' · ')[0]}</small>
        <strong>${b.name}</strong>
        <p>${b.desc}</p>
      </button>`
      )
      .join('');

    guardianNav.querySelectorAll('[data-home-beast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = guardians.find((x) => x.id === btn.dataset.homeBeast);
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
        if (mainPhotoBtn) {
          mainPhotoBtn.dataset.lightboxSrc = b.image;
          mainPhotoBtn.dataset.lightboxCap = `${b.name} — ${b.desc}`;
        }
      });
    });
  }

  // 第四章：LuminaLite 明亮纸本章节真实产品界面切换
  const luminaProj = PROJECTS.find((p) => p.id === 'lumina');
  const luminaTabs = document.getElementById('lumina-home-tabs');
  const luminaScreen = document.getElementById('lumina-home-screen');
  const luminaCap = document.getElementById('lumina-home-caption');

  if (luminaProj && luminaTabs && luminaScreen) {
    const uiMods = luminaProj.productModules.filter((m) => !m.isArchitectureTab);
    luminaTabs.innerHTML = uiMods
      .map(
        (m, i) => `
      <button type="button" class="lumina-flow-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${
        i === 0
      }" data-home-lumina="${m.id}">
        <small>${m.badge}</small>
        <strong>${m.title}</strong>
        <p>${m.highlights[0]}</p>
      </button>`
      )
      .join('');

    luminaTabs.querySelectorAll('[data-home-lumina]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = uiMods.find((x) => x.id === btn.dataset.homeLumina);
        if (!m) return;
        luminaTabs.querySelectorAll('[data-home-lumina]').forEach((el) => {
          el.classList.toggle('active', el === btn);
          el.setAttribute('aria-selected', String(el === btn));
        });
        luminaScreen.src = m.image;
        luminaScreen.alt = m.title;
        luminaScreen.classList.remove('fade-swap-enter');
        void luminaScreen.offsetWidth;
        luminaScreen.classList.add('fade-swap-enter');
        if (luminaCap) luminaCap.textContent = m.highlights[1] || m.title;
      });
    });
  }
}

// ==========================================================================
// 4. 第五章：馆藏分类总目检索表 + 关于与联系方式（公网脱敏）
// ==========================================================================
function renderProjectFilters() {
  const wrap = document.getElementById('project-filters');
  if (!wrap) return;
  wrap.innerHTML = PROJECT_CATEGORIES.map((cat) => {
    const count = cat.id === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.category === cat.id).length;
    return `
      <button type="button" class="filter-btn ${cat.id === state.activeCategory ? 'active' : ''}" role="tab" aria-selected="${
        cat.id === state.activeCategory
      }" data-filter-cat="${cat.id}">
        ${cat.labelZh}<sup>0${count}</sup>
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
      <article class="catalog-row fade-swap-enter" data-project-card="${p.id}">
        <span class="catalog-idx">NO.${p.index}</span>
        <button type="button" class="catalog-name-btn" data-open-project="${p.id}">${p.title}</button>
        <span class="catalog-cat">${p.categoryZh} · ${p.period}</span>
        <div class="tag-list">
          ${p.tags.map((t) => `<button type="button" class="tech-chip" data-tech-tag="${t}">${t}</button>`).join('')}
        </div>
        <button type="button" class="mini-action-btn" data-open-project="${p.id}">调阅档案 ↗</button>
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
}

function renderAboutAndContact() {
  const aboutEl = document.getElementById('about-content');
  const focus = PROFILE.focusAreas;

  if (aboutEl) {
    aboutEl.innerHTML = `
      <div class="about-profile-card">
        <div class="abstract-monogram">
          <div>
            <span class="skill-group-eyebrow">CREATOR PROFILE</span>
            <h3 style="margin:6px 0 4px;font-size:26px;font-weight:500;">${PROFILE.name} <small style="font:400 12px var(--font-mono);color:var(--fg-muted);margin-left:8px;">${PROFILE.nameEn}</small></h3>
            <p style="margin:0;font-size:13px;color:var(--fg-secondary);">${PROFILE.role}</p>
          </div>
          <div class="monogram-glyph" aria-hidden="true">${PROFILE.monogram}</div>
        </div>

        <p style="margin:0 0 24px;color:var(--fg-secondary);">${PROFILE.shortBio}</p>

        <div class="edu-block">
          <span class="skill-group-eyebrow">专业方向与核心领域</span>
          <h3>${focus.discipline}</h3>
          <div class="course-pills">
            ${focus.coreDomains.map((c) => `<span class="course-pill">${c}</span>`).join('')}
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

      <div class="skills-matrix">
        ${PROFILE.skillMatrix
          .map(
            (group) => `
          <div class="skill-group">
            <span class="skill-group-eyebrow">${group.category.toUpperCase()}</span>
            <h3>${group.label}</h3>
            ${group.tiers
              .map(
                (tier) => `
              <div class="skill-tier">
                <span class="tier-label">${tier.level}</span>
                <div class="tag-list">
                  ${tier.items
                    .map((item) => {
                      const hasGlossary = Boolean(TECH_GLOSSARY[item]);
                      return hasGlossary
                        ? `<button type="button" class="tech-chip" data-tech-tag="${item}">${item} ↗</button>`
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

    aboutEl.querySelectorAll('[data-tech-tag]').forEach((chip) => {
      chip.addEventListener('click', () => openTechDrawer(chip.dataset.techTag));
    });
  }

  const contactEl = document.getElementById('contact-channels');
  if (contactEl) {
    contactEl.innerHTML = `
      <div class="channel-box">
        <div>
          <small>EMAIL · 电子邮箱</small>
          <div class="channel-value" style="margin-top:8px;">${PROFILE.contact.email}</div>
        </div>
        <div class="channel-actions">
          <button type="button" class="mini-action-btn" id="copy-email-btn">复制邮箱地址</button>
          <a class="mini-action-btn" href="mailto:${PROFILE.contact.email}">发送邮件 ↗</a>
        </div>
      </div>

      <div class="channel-box">
        <div>
          <small>GITHUB · 开源与工程仓库</small>
          <div class="channel-value" style="margin-top:8px;">${PROFILE.contact.githubHandle}</div>
        </div>
        <div class="channel-actions">
          <a class="mini-action-btn" href="${PROFILE.contact.github}" target="_blank" rel="noopener noreferrer">访问 GitHub 主页 ↗</a>
        </div>
      </div>

      <div class="channel-box">
        <div>
          <small>ARCHIVE NOTE · 公开访问说明</small>
          <div class="channel-value" style="margin-top:8px;font-family:var(--font-sans);font-size:14.5px;">李佳蓬 · 个人数字作品档案馆</div>
        </div>
        <div style="font-size:12px;color:var(--fg-muted);">面向公网访问已做隐私脱敏处理，仅保留创作者署名、公开作品展示与技术交流渠道。</div>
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
// 5. 项目详情档案弹窗（与 Lenis 暂停/恢复联动）、技术图谱抽屉、灯箱与 ⌘K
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

  const neighbors = renderProjectDetail(mount, projectId, {
    onSelectProject: (nextId) => openProjectModal(nextId, true),
    onClose: () => closeProjectModal(true),
    onInspectTech: (tag) => openTechDrawer(tag),
    onOpenLightbox: (src, cap) => openLightbox(src, cap)
  });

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
      <button type="button" class="archive-close-btn" id="close-tech-drawer" aria-label="关闭技术说明">✕</button>
    </div>
    <p>${info.summary}</p>
    <div style="font:400 10.5px var(--font-mono);color:var(--fg-muted);margin-bottom:8px;">关联作品与实验直达：</div>
    <div class="tech-related-links">
      ${relatedProjects
        .map(
          (p) => `<button type="button" class="mini-action-btn" data-drawer-project="${p.id}">作品：${p.title} ↗</button>`
        )
        .join('')}
      ${relatedExps
        .map(
          (e) =>
            `<button type="button" class="mini-action-btn" data-drawer-exp="${e.id}">实验：${e.code} ${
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
  PROJECTS.forEach((p) => {
    allItems.push({
      title: `展厅卷宗：${p.title} (${p.categoryZh})`,
      badge: `ROOM 0${p.index.slice(-1)}`,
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
      <button type="button" class="cmd-item ${idx === selectedIdx ? 'selected' : ''}" role="option" data-cmd-idx="${idx}">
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
// 6. 应用总装启动
// ==========================================================================
function init() {
  const perf = new PerformanceManager();
  const perfReadout = document.getElementById('perf-telemetry-readout');
  perf.onUpdate((snap) => {
    if (perfReadout) {
      const glStatus = snap.activeWebGL > 0 ? `WEBGL ACTIVE (${snap.activeScenes.join(',')})` : 'WEBGL HIBERNATED';
      perfReadout.textContent = `FPS ${snap.fps} · TIER ${snap.tier} · ${glStatus} · ASSETS ${snap.loadedAssets}`;
    }
  });

  // 启动首屏与《云起千拱》连续三维古建点云空间装置
  const heroCanvas = document.getElementById('hero-webgl-canvas');
  if (heroCanvas) {
    state.hero3D = new HeroArchScene(heroCanvas, perf);
  }

  setupExhibitionModules();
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
  setupScrollEngine(perf);
  setupChapterTimelines(perf);

  const cmdCtrl = setupCommandPalette();

  // 全局打开档案、技术标签与原图灯箱委托绑定
  document.querySelectorAll('main [data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
  document.querySelectorAll('main [data-tech-tag]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openTechDrawer(chip.dataset.techTag);
    });
  });
  document.querySelectorAll('main [data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => openLightbox(btn.dataset.lightboxSrc, btn.dataset.lightboxCap));
  });

  // 移动端导航菜单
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

  // 返回顶部
  const scrollToTop = () => {
    if (state.lenis) state.lenis.scrollTo(0);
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

  // 详情弹窗滚动进度与顶栏控制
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
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.querySelectorAll('[data-close-lightbox]').forEach((el) => el.addEventListener('click', closeLightbox));

  // 键盘无障碍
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

  // 章节导航高亮同步
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.dataset.section;
          document.querySelectorAll('.primary-nav a').forEach((a) => {
            a.classList.toggle('active', a.dataset.nav === id);
          });
        }
      });
    },
    { rootMargin: '-35% 0px -50% 0px' }
  );
  document.querySelectorAll('[data-section]').forEach((sec) => navObserver.observe(sec));

  // Hash 深度链接监听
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
