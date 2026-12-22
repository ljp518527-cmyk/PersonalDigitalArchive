// 个人数字作品档案全局主控逻辑（Apple × Google Vibe Coding 升级版）
// 涵盖：环境交互粒子场、圆角 Bento 动态视频联屏轮播、卡片悬停视频预览与 3D 追光微倾、柔焦淡入淡出转场、双主题与 ⌘K 面板
import { PROFILE, TECH_GLOSSARY } from './data/profile.js';
import { PROJECTS, PROJECT_CATEGORIES } from './data/projects.js';
import { EXPERIMENTS } from './data/experiments.js';
import { AmbientParticles } from './interactive/AmbientParticles.js';
import { renderProjectDetail, cleanupDetailInteractive } from './interactive/ProjectDetailView.js';
import { renderExperimentsLedger, focusExperimentById } from './interactive/ExperimentsLab.js';

function safeGetTheme() {
  try {
    return localStorage.getItem('pda_v2_theme') || 'light';
  } catch {
    return 'light';
  }
}

function safeSetTheme(theme) {
  try {
    localStorage.setItem('pda_v2_theme', theme);
  } catch {
    // file:// 或隐私模式下安全忽略
  }
}

const state = {
  heroWorkId: 'yunqi',
  activeCategory: 'all',
  activeProjectId: null,
  activeTechTag: null,
  neighborIds: { prevId: null, nextId: null },
  theme: safeGetTheme(),
  lastFocusedElement: null,
  heroPaused: false
};

// ==========================================================================
// 1. 清透白昼 (Google Porcelain) ⇄ 深空暗夜 (Apple Space Dark) 主题切换
// ==========================================================================
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  safeSetTheme(theme);
  const label = document.getElementById('theme-label');
  if (label) label.textContent = theme === 'light' ? '清透浅色' : '深空暗色';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#f7f9fc' : '#060913');
}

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
// 2. 卡片鼠标追光 (Radial Spotlight) & 3D 微倾弹簧反馈 & 磁吸胶囊按钮
// ==========================================================================
function bindSpotlightAndTilt(container = document, enableTilt = false) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = container.querySelectorAll('.spotlight-card, .project-card, .pillar-cell');
  cards.forEach((card) => {
    if (card.dataset.spotBound) return;
    card.dataset.spotBound = '1';
    card.classList.add('spotlight-card');

    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x.toFixed(1)}px`);
      card.style.setProperty('--my', `${y.toFixed(1)}px`);

      if (enableTilt || card.classList.contains('project-card')) {
        const nx = (x / rect.width - 0.5) * 2;
        const ny = (y / rect.height - 0.5) * 2;
        card.style.setProperty('--rx', `${(-ny * 2.1).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(nx * 2.4).toFixed(2)}deg`);
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
}

function bindMagneticButtons(root = document) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.magnetic-btn').forEach((btn) => {
    if (btn.dataset.magBound) return;
    btn.dataset.magBound = '1';
    btn.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

// ==========================================================================
// 3. HOME 首屏动态视频 Bento 联屏展台（带平滑柔焦转场与自动播放进度条）
// ==========================================================================
function renderHeroShowcase() {
  const featured = PROJECTS.filter((p) => p.featuredHome);
  const stageMedia = document.getElementById('hero-stage-media');
  const stageCaption = document.getElementById('hero-stage-caption');
  const rail = document.getElementById('hero-triptych-rail');
  const pillars = document.getElementById('hero-pillars');
  const showcase = document.getElementById('hero-showcase');

  let cycleProgress = 0;

  const updateHeroStage = (workId) => {
    state.heroWorkId = workId;
    cycleProgress = 0;
    const p = featured.find((w) => w.id === workId) || featured[0];

    stageMedia.innerHTML = `
      <span class="hero-live-pill">
        <span class="hero-live-dot" aria-hidden="true"></span>
        <span>${p.heroPriority ? '代表作 01 · 实时点云交互实录' : `代表作 ${p.index} · 动态预览`} · ${p.categoryZh}</span>
      </span>
      <video
        class="hero-stage-video fade-swap-enter"
        src="${p.previewLoop}"
        poster="${p.cover}"
        autoplay
        muted
        loop
        playsinline
      ></video>
    `;

    const vid = stageMedia.querySelector('video');
    vid?.play?.().catch(() => {});

    if (stageCaption) {
      stageCaption.innerHTML = `
        <div class="hero-caption-text fade-swap-enter">
          <small>${p.award}</small>
          <h2>${p.title}</h2>
          <p>${p.oneLiner}</p>
        </div>
        <button type="button" class="hero-enter-btn magnetic-btn" data-open-project="${p.id}">
          <span>打开完整档案</span>
          <span aria-hidden="true">↗</span>
        </button>
      `;
      stageCaption.querySelector('[data-open-project]')?.addEventListener('click', () => openProjectModal(p.id));
      bindMagneticButtons(stageCaption);
    }

    rail.querySelectorAll('.triptych-item').forEach((btn) => {
      const active = btn.dataset.heroSelect === p.id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      const bar = btn.querySelector('.triptych-progress');
      if (bar) bar.style.width = '0%';
    });
  };

  rail.innerHTML = featured
    .map(
      (p) => `
    <button type="button" class="triptych-item ${p.id === state.heroWorkId ? 'active' : ''}" role="tab" aria-selected="${
      p.id === state.heroWorkId
    }" data-hero-select="${p.id}">
      <div class="triptych-thumb">
        <img src="${p.cover}" alt="${p.title} 缩略封面">
      </div>
      <div class="triptych-meta">
        <small>NO.${p.index} · ${p.categoryZh}</small>
        <strong>${p.title}</strong>
        <span>${p.metrics[0].value} · ${p.metrics[1].value}</span>
      </div>
      <span class="triptych-progress" aria-hidden="true"></span>
    </button>`
    )
    .join('');

  rail.querySelectorAll('[data-hero-select]').forEach((btn) => {
    btn.addEventListener('click', () => updateHeroStage(btn.dataset.heroSelect));
    btn.addEventListener('dblclick', () => openProjectModal(btn.dataset.heroSelect));
  });

  updateHeroStage(state.heroWorkId);

  // 自动轮播进度条（悬停展台或打开详情弹窗时自动暂停）
  showcase?.addEventListener('pointerenter', () => {
    state.heroPaused = true;
  });
  showcase?.addEventListener('pointerleave', () => {
    state.heroPaused = false;
  });

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => {
      if (state.heroPaused || state.activeProjectId) return;
      cycleProgress += 1.6;
      const activeBar = rail.querySelector('.triptych-item.active .triptych-progress');
      if (activeBar) activeBar.style.width = `${Math.min(100, cycleProgress)}%`;
      if (cycleProgress >= 100) {
        const idx = featured.findIndex((f) => f.id === state.heroWorkId);
        const next = featured[(idx + 1) % featured.length];
        updateHeroStage(next.id);
      }
    }, 120);
  }

  // 首屏画面轻柔视差响应
  const parallaxStage = document.getElementById('hero-parallax-stage');
  if (parallaxStage && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    parallaxStage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = parallaxStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      parallaxStage.style.setProperty('--px', `${(-nx * 8).toFixed(2)}px`);
      parallaxStage.style.setProperty('--py', `${(-ny * 6).toFixed(2)}px`);
    });
    parallaxStage.addEventListener('pointerleave', () => {
      parallaxStage.style.setProperty('--px', '0px');
      parallaxStage.style.setProperty('--py', '0px');
    });
  }

  pillars.innerHTML = PROFILE.creativeDirections
    .map(
      (d, idx) => `
    <div class="pillar-cell spotlight-card reveal-item" style="--stagger: ${idx * 90}ms;">
      <span class="pillar-code">方向 ${d.code}</span>
      <h3>${d.title}</h3>
      <p>${d.desc}</p>
    </div>`
    )
    .join('');
}

// ==========================================================================
// 4. PROJECTS 圆角胶囊分段筛选 + 悬停实时视频预览 Bento 卡片
// ==========================================================================
function renderProjectFilters() {
  const wrap = document.getElementById('project-filters');
  wrap.innerHTML = PROJECT_CATEGORIES.map((cat) => {
    const count = cat.id === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.category === cat.id).length;
    return `
      <button type="button" class="filter-btn ${cat.id === state.activeCategory ? 'active' : ''}" role="tab" aria-selected="${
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
      renderProjectsGrid(true);
    });
  });
}

function renderProjectsGrid(animateSwap = false) {
  const grid = document.getElementById('projects-grid');
  const filtered =
    state.activeCategory === 'all'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === state.activeCategory);

  grid.innerHTML = filtered
    .map((p, idx) => {
      const isFeatured = state.activeCategory === 'all' && p.id === 'yunqi';
      const animClass = animateSwap ? 'fade-swap-enter' : 'reveal-item';
      return `
        <article class="project-card spotlight-card ${isFeatured ? 'is-featured' : ''} ${animClass}" style="--stagger: ${
          idx * 85
        }ms;" data-project-card="${p.id}">
          <button type="button" class="card-media-trigger" data-open-project="${p.id}" aria-label="查看 ${p.title} 完整作品档案">
            <span class="card-index-badge">0${idx + 1} · ${p.categoryZh}</span>
            <img src="${p.cover}" alt="${p.title} 真实作品画面" loading="${idx < 2 ? 'eager' : 'lazy'}">
            <video class="card-preview-video" src="${p.previewLoop}" muted loop playsinline preload="none"></video>
            <span class="card-hover-cta">查看交互档案 ↗</span>
          </button>

          <div class="card-body">
            <div>
              <div class="card-category-row">
                <span>${p.categoryLabel}</span>
                <span class="card-period">${p.period}</span>
              </div>
              <button type="button" class="card-title-btn" data-open-project="${p.id}">
                <h3>${p.title}</h3>
              </button>
              <p class="card-award">${p.award}</p>
              <p class="card-desc">${p.oneLiner}</p>
            </div>

            <div class="card-footer">
              <div class="tag-list">
                ${p.tags
                  .map(
                    (tag) =>
                      `<button type="button" class="tech-chip ${
                        state.activeTechTag === tag ? 'active' : ''
                      }" data-tech-tag="${tag}">${tag}</button>`
                  )
                  .join('')}
              </div>
              <button type="button" class="card-open-link" data-open-project="${p.id}">
                <span>进入档案</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  // 悬停自动淡入播放高清动态片段预览，移开即暂停归位
  grid.querySelectorAll('.project-card').forEach((card) => {
    const vid = card.querySelector('.card-preview-video');
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || !vid) return;
      card.classList.add('is-previewing');
      vid.play?.().catch(() => {});
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-previewing');
      vid?.pause?.();
    });
  });

  grid.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });

  grid.querySelectorAll('[data-tech-tag]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openTechDrawer(chip.dataset.techTag);
    });
  });

  bindSpotlightAndTilt(grid, true);
  observeReveals(grid);
}

// ==========================================================================
// 5. ABOUT & CONTACT 真实资料圆角 Bento 渲染
// ==========================================================================
function renderAboutAndContact() {
  const aboutEl = document.getElementById('about-content');
  const focus = PROFILE.focusAreas;

  aboutEl.innerHTML = `
    <div class="about-profile-card spotlight-card reveal-item">
      <div class="abstract-monogram">
        <div>
          <span class="section-pill-tag" style="margin-bottom:6px;">Creator Profile</span>
          <h3 style="margin:0;font-size:26px;font-weight:700;">${PROFILE.name} <small style="font-weight:500;font-size:13px;color:var(--fg-muted);margin-left:6px;">${PROFILE.nameEn}</small></h3>
          <p style="margin:6px 0 0;font-size:13px;color:var(--fg-secondary);">${PROFILE.role}</p>
        </div>
        <div class="monogram-glyph" aria-hidden="true">${PROFILE.monogram}</div>
      </div>

      <p style="margin:0 0 22px;font-size:14.2px;line-height:1.82;color:var(--fg-secondary);">${PROFILE.shortBio}</p>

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
          (group, idx) => `
        <div class="skill-group spotlight-card reveal-item" style="--stagger: ${idx * 80}ms;">
          <span class="skill-group-eyebrow">${group.category}</span>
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

  const contactEl = document.getElementById('contact-channels');
  contactEl.innerHTML = `
    <div class="channel-box spotlight-card">
      <div>
        <small>EMAIL · 电子邮箱</small>
        <div class="channel-value" style="margin-top:8px;">${PROFILE.contact.email}</div>
      </div>
      <div class="channel-actions">
        <button type="button" class="mini-action-btn" id="copy-email-btn">一键复制邮箱</button>
        <a class="mini-action-btn" href="mailto:${PROFILE.contact.email}">发送邮件 ↗</a>
      </div>
    </div>

    <div class="channel-box spotlight-card">
      <div>
        <small>GITHUB · 开源与工程仓库</small>
        <div class="channel-value" style="margin-top:8px;">${PROFILE.contact.githubHandle}</div>
      </div>
      <div class="channel-actions">
        <a class="mini-action-btn" href="${PROFILE.contact.github}" target="_blank" rel="noopener noreferrer">访问 GitHub 主页 ↗</a>
      </div>
    </div>

    <div class="channel-box spotlight-card">
      <div>
        <small>ARCHIVE NOTE · 公开访问说明</small>
        <div class="channel-value" style="margin-top:8px;font-family:var(--font-sans);font-size:15px;">李佳蓬 · 个人数字作品档案</div>
      </div>
      <div style="font-size:12.5px;color:var(--fg-muted);">面向公网访问已做隐私脱敏处理，仅保留创作者署名、公开作品展示与技术交流渠道。</div>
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

// ==========================================================================
// 6. 丝滑圆角项目详情弹窗打开与退出过渡 & URL Hash 路由同步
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

  if (updateHash && location.hash.startsWith('#work/')) {
    history.pushState(null, '', '#projects');
  }

  clearTimeout(closeModalTimer);
  closeModalTimer = setTimeout(() => {
    if (!state.activeProjectId) {
      modal.hidden = true;
    }
  }, 310);

  state.lastFocusedElement?.focus?.({ preventScroll: true });
}

// ==========================================================================
// 7. 技术标签毛玻璃浮卡 (#tech-drawer)
// ==========================================================================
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
        <span class="detail-eyebrow" style="margin-bottom:4px;">${info.category}</span>
        <h3>${info.title}</h3>
      </div>
      <button type="button" class="archive-close-btn" id="close-tech-drawer" aria-label="关闭技术说明">✕</button>
    </div>
    <p>${info.summary}</p>
    <div style="font-size:11.5px;font-weight:600;color:var(--fg-muted);margin-bottom:8px;">关联作品与实验直达：</div>
    <div class="tech-related-links">
      ${relatedProjects
        .map(
          (p) =>
            `<button type="button" class="mini-action-btn" data-drawer-project="${p.id}">作品：${p.title} ↗</button>`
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

// ==========================================================================
// 8. 高清原图灯箱 & 快速检索命令面板 (⌘K / /)
// ==========================================================================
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

function buildCommandItems() {
  const items = [];
  PROJECTS.forEach((p) => {
    items.push({
      title: `${p.title} (${p.categoryZh})`,
      badge: `作品 ${p.index}`,
      keywords: `${p.title} ${p.titleEn} ${p.tags.join(' ')} ${p.oneLiner}`,
      run: () => openProjectModal(p.id)
    });
  });
  EXPERIMENTS.forEach((e) => {
    items.push({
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
    items.push({
      title: `技术图谱：${key} — ${val.title}`,
      badge: 'TECH',
      keywords: `${key} ${val.title} ${val.summary}`,
      run: () => openTechDrawer(key)
    });
  });
  items.push({
    title: '切换清透白昼 / 深空暗夜主题',
    badge: 'THEME',
    keywords: 'theme dark light 主题 暗色 浅色 白天 夜间',
    run: () => applyTheme(state.theme === 'dark' ? 'light' : 'dark')
  });
  return items;
}

function setupCommandPalette() {
  const modal = document.getElementById('cmd-modal');
  const input = document.getElementById('cmd-input');
  const results = document.getElementById('cmd-results');
  const allItems = buildCommandItems();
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
    filtered = q
      ? allItems.filter((it) => `${it.title} ${it.keywords}`.toLowerCase().includes(q))
      : allItems;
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

let globalRevealObserver = null;

function observeReveals(root = document) {
  if (!globalRevealObserver) {
    globalRevealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            globalRevealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
    );
  }
  root.querySelectorAll('.reveal-item:not(.is-visible)').forEach((el) => {
    globalRevealObserver.observe(el);
  });
}

// ==========================================================================
// 9. 应用启动初始化
// ==========================================================================
function init() {
  applyTheme(state.theme);

  // 启动全屏柔和反重力环境交互粒子场
  const particleCanvas = document.getElementById('ambient-particles');
  if (particleCanvas) {
    new AmbientParticles(particleCanvas);
  }

  renderHeroShowcase();
  renderProjectFilters();
  renderProjectsGrid(false);

  const expMount = document.getElementById('experiments-ledger');
  renderExperimentsLedger(expMount, {
    onInspectTech: (tag) => openTechDrawer(tag),
    onOpenLightbox: (src, cap) => openLightbox(src, cap)
  });

  renderAboutAndContact();
  bindSpotlightAndTilt(document, false);
  bindMagneticButtons(document);

  const cmdCtrl = setupCommandPalette();

  document.querySelectorAll('.hero-cta-row [data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // 移动端胶囊菜单折叠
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

  // 顶部全局滚动流光进度条 + 浮动回到顶部按钮
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('back-to-top')?.addEventListener('click', scrollToTop);
  const floatTopBtn = document.getElementById('floating-top-btn');
  const pageScrollBar = document.getElementById('page-scroll-progress');
  floatTopBtn?.addEventListener('click', scrollToTop);

  window.addEventListener(
    'scroll',
    () => {
      if (floatTopBtn) floatTopBtn.hidden = window.scrollY < 520;
      if (pageScrollBar) {
        const docMax = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docMax > 0 ? (window.scrollY / docMax) * 100 : 0;
        pageScrollBar.style.width = `${Math.min(100, pct)}%`;
      }
    },
    { passive: true }
  );

  // 详情弹窗内部滚动进度条与章节快速跳转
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

  // 全局键盘无障碍支持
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
      if (!document.getElementById('lightbox').hidden) {
        closeLightbox();
      } else if (cmdCtrl.isCmdOpen()) {
        cmdCtrl.closeCmd();
      } else if (!document.getElementById('tech-drawer').hidden) {
        closeTechDrawer();
      } else if (state.activeProjectId) {
        closeProjectModal(true);
      }
      return;
    }
    if (state.activeProjectId && !isInput && !cmdCtrl.isCmdOpen() && document.getElementById('lightbox').hidden) {
      if (e.key === 'ArrowLeft' && state.neighborIds.prevId) {
        openProjectModal(state.neighborIds.prevId, true);
      } else if (e.key === 'ArrowRight' && state.neighborIds.nextId) {
        openProjectModal(state.neighborIds.nextId, true);
      }
    }
  });

  // 视口柔焦渐入观察器 (Apple/Google Staggered Blur-Fade Reveal)
  observeReveals(document);

  // 悬浮胶囊导航滚动区段同步高亮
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
