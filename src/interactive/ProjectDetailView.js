// 项目详情七段式数字档案视图（含详情页 Sticky Zoom-out 首屏叙事、章节时间轴追踪、以及严格遵循任务书第六章的无视频图片展陈规则）
import { PROJECTS } from '../data/projects.js';
import { PointCloudStage } from './PointCloudStage.js';

let activePointCloudInstances = [];
let activeScrollyObserver = null;
let activeDetailCleanup = null;

export function cleanupDetailInteractive() {
  activePointCloudInstances.forEach((inst) => inst.destroy());
  activePointCloudInstances = [];
  if (activeScrollyObserver) {
    activeScrollyObserver.disconnect();
    activeScrollyObserver = null;
  }
  if (activeDetailCleanup) {
    activeDetailCleanup();
    activeDetailCleanup = null;
  }
}

function triggerSwapAnim(el) {
  if (!el) return;
  el.classList.remove('fade-swap-enter');
  void el.offsetWidth;
  el.classList.add('fade-swap-enter');
}

function renderTagChips(tags) {
  return tags
    .map((t) => `<button type="button" class="tech-chip" data-tech-tag="${t}">${t}</button>`)
    .join('');
}

function seekAndPlayMainVideo(mountEl, seconds) {
  const video = mountEl.querySelector('#detail-main-video');
  const cinema = mountEl.querySelector('#detail-showcase');
  if (!video) return;
  cinema?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const doSeek = () => {
    video.currentTime = seconds;
    video.play().catch(() => {});
  };
  if (video.readyState >= 1) {
    doSeek();
  } else {
    video.addEventListener('loadedmetadata', doSeek, { once: true });
    video.load();
  }
}

// ==========================================================================
// 6.1 《云起千拱》专属交互：四幕场景切换 + 四模块技术拆解
// ==========================================================================
function buildYunqiInteractiveHTML(project) {
  const s0 = project.scenes[0];
  return `
    <div class="yunqi-interactive-suite">
      <div class="subsection-intro" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div>
          <span class="detail-eyebrow">INTERACTIVE MODULE A · 多场景交互展陈导览</span>
          <h3 style="margin:4px 0 0;">继续向下滑动即可依次切换四幕古建场景（亦可直接点击页签）</h3>
        </div>
        <span class="exhibit-scroll-hint">↕ 随滑动自动切换场景</span>
      </div>

      <div class="detail-scrolly-shell-track" id="yunqi-scrolly-track">
        <div class="exhibit-shell" id="yunqi-scene-shell">
          <div class="exhibit-tabs" role="tablist" aria-label="云起千拱场景切换">
            ${project.scenes
              .map(
                (sc, i) => `
              <button type="button" class="exhibit-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0}" data-yunqi-scene="${sc.id}">
                <small>${sc.code} · ${sc.timestampLabel}</small>
                <span>${sc.title}</span>
              </button>`
              )
              .join('')}
          </div>
          <div class="exhibit-scroll-progress" aria-hidden="true"><span id="yunqi-scrolly-bar"></span></div>
          <div class="exhibit-stage-grid">
            <div class="exhibit-visual-pane">
              <img id="yunqi-scene-img" src="${s0.image}" alt="${s0.title}">
              <div class="cinema-bar" style="margin-top:auto;">
                <div class="chapter-pills">
                  <button type="button" class="chapter-seek-btn" id="yunqi-toggle-subframe">切换过程/解构副视角</button>
                </div>
                <button type="button" class="mini-action-btn" id="yunqi-scene-seek" data-seek="${s0.timestamp}">
                  ▶ 跳转演示视频 ${s0.timestampLabel} 播放
                </button>
              </div>
            </div>
            <div class="exhibit-info-pane">
              <div>
                <span class="detail-eyebrow" id="yunqi-scene-code">${s0.code}</span>
                <h3 id="yunqi-scene-title">${s0.title}</h3>
                <p id="yunqi-scene-desc">${s0.desc}</p>
              </div>
              <div class="gesture-callout">
                <small>TOUCHDESIGNER 原项目手势映射逻辑</small>
                <div id="yunqi-scene-gesture">${s0.gesture}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="subsection-intro" style="margin-top:44px;">
        <span class="detail-eyebrow">INTERACTIVE MODULE B · 实时图形与手势状态机技术拆解</span>
        <h3>深入检视点云聚合、流体粒子、24-Switch 状态机与 H.265 无损编码管线</h3>
      </div>

      <div class="exhibit-shell" id="yunqi-tech-shell">
        <div class="exhibit-tabs" role="tablist" aria-label="云起千拱技术拆解">
          ${project.techBreakdown
            .map(
              (tb, i) => `
            <button type="button" class="exhibit-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0}" data-yunqi-tech="${tb.id}">
              <small>TECH 0${i + 1}</small>
              <span>${tb.tag}</span>
            </button>`
            )
            .join('')}
        </div>
        <div class="exhibit-stage-grid">
          <div class="exhibit-visual-pane" id="yunqi-tech-visual"></div>
          <div class="exhibit-info-pane" id="yunqi-tech-info"></div>
        </div>
      </div>
    </div>
  `;
}

function mountYunqiLogic(mountEl, project) {
  let currentScene = project.scenes[0];
  let showingSecondary = false;

  const sceneImg = mountEl.querySelector('#yunqi-scene-img');
  const sceneCode = mountEl.querySelector('#yunqi-scene-code');
  const sceneTitle = mountEl.querySelector('#yunqi-scene-title');
  const sceneDesc = mountEl.querySelector('#yunqi-scene-desc');
  const sceneGesture = mountEl.querySelector('#yunqi-scene-gesture');
  const sceneSeekBtn = mountEl.querySelector('#yunqi-scene-seek');
  const toggleSubBtn = mountEl.querySelector('#yunqi-toggle-subframe');

  mountEl.querySelectorAll('[data-yunqi-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sc = project.scenes.find((s) => s.id === btn.dataset.yunqiScene);
      if (!sc) return;
      currentScene = sc;
      showingSecondary = false;
      mountEl.querySelectorAll('[data-yunqi-scene]').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      sceneImg.src = sc.image;
      sceneImg.alt = sc.title;
      triggerSwapAnim(sceneImg);
      sceneCode.textContent = `${sc.code} · ${sc.subtitle}`;
      sceneTitle.textContent = sc.title;
      sceneDesc.textContent = sc.desc;
      sceneGesture.textContent = sc.gesture;
      triggerSwapAnim(sceneTitle.parentElement);
      sceneSeekBtn.dataset.seek = sc.timestamp;
      sceneSeekBtn.textContent = `▶ 跳转演示视频 ${sc.timestampLabel} 播放`;
    });
  });

  toggleSubBtn?.addEventListener('click', () => {
    showingSecondary = !showingSecondary;
    sceneImg.src = showingSecondary ? currentScene.secondaryImage : currentScene.image;
    toggleSubBtn.textContent = showingSecondary ? '返回章节主画面' : '切换过程/解构副视角';
    triggerSwapAnim(sceneImg);
  });

  sceneSeekBtn?.addEventListener('click', () => {
    seekAndPlayMainVideo(mountEl, Number(sceneSeekBtn.dataset.seek));
  });

  const techVisual = mountEl.querySelector('#yunqi-tech-visual');
  const techInfo = mountEl.querySelector('#yunqi-tech-info');
  let yunqiCloudStage = null;

  const fsmStates = [
    { name: '右手握拳 (Idle Lock)', route: 'Switch_Lock[0] → MUTE_TRIGGER | 状态锁存防误触 (< 4ms)' },
    { name: '食指上指 (Next Chapter)', route: 'MediaPipe_IdxUp → Logic_Debounce → Switch_Scene[1..4] 跨章节无缝跃迁 (< 16ms)' },
    { name: '五指张开 (Step Forward)', route: 'Hand_Open(5) → Count_CHOP++ → Switch_SubStage[5..12] 推进斗拱力学拆解' },
    { name: '右手剪刀手 (Step Back)', route: 'Victory_Pose → Count_CHOP-- → Switch_SubStage 回退上一营造节点' },
    { name: '双手托举 (Build Aggregate)', route: 'DualHand_Y_Lift → Ramp_Threshold[0.15→1.0] → 驱动 100k PLY 点云自下而上聚合' },
    { name: '掌势起伏 (Water Level)', route: 'Palm_Elevation_Y → Perlin_Fluid_Level → 触发安济桥敞肩小拱粒子分流泄洪' }
  ];

  const renderTechTab = (tb) => {
    if (yunqiCloudStage) {
      yunqiCloudStage.destroy();
      yunqiCloudStage = null;
    }

    if (tb.livePointCloudModel) {
      const modelSwitchHTML = tb.archModels
        ? `<div class="chapter-pills">${tb.archModels
            .map(
              (m, idx) =>
                `<button type="button" class="chapter-seek-btn ${idx === 0 ? 'active' : ''}" data-yunqi-ply="${m.key}">${m.label}</button>`
            )
            .join('')}</div>`
        : `<span style="font:400 11.5px var(--font-mono);color:var(--fg-secondary);">拖动滑块体验古建三维点云层层聚合与消散</span>`;

      techVisual.innerHTML = `
        <div id="yunqi-live-pc-host"></div>
        <div class="cinema-bar">
          ${modelSwitchHTML}
          <button type="button" class="mini-action-btn" data-tech-seek="${tb.videoSeek}">▶ 观看视频点云营造</button>
        </div>
      `;
      const host = techVisual.querySelector('#yunqi-live-pc-host');
      yunqiCloudStage = new PointCloudStage(host, {
        initialModel: tb.livePointCloudModel,
        threshold: 0.96,
        turbulence: 0.06
      });
      activePointCloudInstances.push(yunqiCloudStage);

      techVisual.querySelectorAll('[data-yunqi-ply]').forEach((mbtn) => {
        mbtn.addEventListener('click', () => {
          techVisual.querySelectorAll('[data-yunqi-ply]').forEach((b) => b.classList.toggle('active', b === mbtn));
          yunqiCloudStage?.setModel(mbtn.dataset.yunqiPly, false);
        });
      });
    } else {
      techVisual.innerHTML = `
        <img src="${tb.image}" alt="${tb.title}">
        <div class="cinema-bar" style="margin-top:auto;">
          <span style="font:400 11px var(--font-mono);color:var(--fg-muted);">REAL EXHIBITION CAPTURE · TOUCHDESIGNER 2024</span>
          <button type="button" class="mini-action-btn" data-tech-seek="${tb.videoSeek}">▶ 观看对应视频片段</button>
        </div>
      `;
    }

    techInfo.innerHTML = `
      <div>
        <span class="detail-eyebrow">TECHNICAL DECONSTRUCTION · ${tb.tag.toUpperCase()}</span>
        <h3>${tb.title}</h3>
        <p>${tb.summary}</p>
        <ul class="exp-bullets" style="margin-top:14px;">
          ${tb.specs.map((s) => `<li>${s}</li>`).join('')}
        </ul>
        ${
          tb.hasFsmSimulator
            ? `
          <div class="fsm-simulator">
            <small style="font:500 10.5px var(--font-mono);color:var(--accent);">24-SWITCH 有限状态机信号路由图解（点击指令检视节点拓扑）</small>
            <div class="fsm-gestures">
              ${fsmStates
                .map(
                  (st, idx) =>
                    `<button type="button" class="fsm-btn ${idx === 4 ? 'active' : ''}" data-fsm-idx="${idx}">${st.name}</button>`
                )
                .join('')}
            </div>
            <div class="fsm-readout" id="fsm-readout">${fsmStates[4].route}</div>
          </div>`
            : ''
        }
      </div>
    `;

    techVisual.querySelector('[data-tech-seek]')?.addEventListener('click', (e) => {
      seekAndPlayMainVideo(mountEl, Number(e.currentTarget.dataset.techSeek));
    });
    triggerSwapAnim(techVisual);
    triggerSwapAnim(techInfo);

    techInfo.querySelectorAll('[data-fsm-idx]').forEach((fbtn) => {
      fbtn.addEventListener('click', () => {
        const st = fsmStates[Number(fbtn.dataset.fsmIdx)];
        techInfo.querySelectorAll('[data-fsm-idx]').forEach((b) => b.classList.toggle('active', b === fbtn));
        const out = techInfo.querySelector('#fsm-readout');
        if (out && st) out.textContent = st.route;
      });
    });
  };

  mountEl.querySelectorAll('[data-yunqi-tech]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tb = project.techBreakdown.find((t) => t.id === btn.dataset.yunqiTech);
      if (!tb) return;
      mountEl.querySelectorAll('[data-yunqi-tech]').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      renderTechTab(tb);
    });
  });

  renderTechTab(project.techBreakdown[0]);
}

// ==========================================================================
// 6.2 《四方祥瑞——法天象地》专属交互：严格仅使用现有真实图片 + 源生 .PLY 三维点云空间检视（无任何视频！）
// ==========================================================================
function buildFatianInteractiveHTML(project) {
  const b0 = project.beasts[0];
  return `
    <div class="fatian-interactive-suite">
      <div class="subsection-intro" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;">
        <div>
          <span class="detail-eyebrow">DIVINE GUARDIANS GALLERY · 四方神兽大幅视觉图集与源生三维点云</span>
          <h3 style="margin:4px 0 0;">向下滑动自动切换五组神兽方位（或切入源生 .PLY 点云雕塑实时三维重组）</h3>
        </div>
        <div class="chapter-pills" role="group" aria-label="视图模式切换">
          <button type="button" class="chapter-seek-btn active" data-fatian-mode="stage">大幅实景图像视图</button>
          <button type="button" class="chapter-seek-btn" data-fatian-mode="pointcloud">源生 .PLY 三维点云雕塑</button>
        </div>
      </div>

      <div class="detail-scrolly-shell-track" id="fatian-scrolly-track">
        <div class="exhibit-shell" id="fatian-guardian-shell">
          <div class="exhibit-tabs" role="tablist" aria-label="四方神兽选择">
            ${project.beasts
              .map(
                (b, i) => `
              <button type="button" class="exhibit-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0}" data-beast-id="${b.id}">
                <small>${b.direction}</small>
                <span>${b.name.split(' · ')[0]}</span>
              </button>`
              )
              .join('')}
          </div>
          <div class="exhibit-scroll-progress" aria-hidden="true"><span id="fatian-scrolly-bar"></span></div>

          <div class="exhibit-stage-grid">
            <div class="exhibit-visual-pane">
              <div id="fatian-stage-photo-wrap" style="display:flex;flex-direction:column;height:100%;">
                <img id="fatian-beast-img" src="${b0.image}" alt="${b0.name}">
              </div>
              <div id="fatian-pc-host" hidden></div>
              <div class="cinema-bar" style="margin-top:auto;">
                <span id="fatian-ply-meta" style="font:400 11.5px var(--font-mono);color:var(--fg-secondary);">${b0.plyLabel}</span>
                <button type="button" class="mini-action-btn" id="fatian-zoom-photo" data-src="${b0.image}" data-cap="${b0.name} — ${b0.desc}">
                  放大检视高清原图 ↗
                </button>
              </div>
            </div>

            <div class="exhibit-info-pane">
              <div>
                <span class="detail-eyebrow" id="fatian-beast-dir">${b0.direction}</span>
                <h3 id="fatian-beast-name">${b0.name}</h3>
                <p id="fatian-beast-desc">${b0.desc}</p>
              </div>
              <div class="gesture-callout">
                <small>4K 商业现场落地与热插拔容灾架构</small>
                <ul class="exp-bullets" style="margin:6px 0 0;">
                  ${project.techHighlights.map((th) => `<li><strong>${th.title}：</strong>${th.detail}</li>`).join('')}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function mountFatianLogic(mountEl, project, handlers) {
  let currentBeast = project.beasts[0];
  let mode = 'stage';
  let pcStage = null;

  const photoWrap = mountEl.querySelector('#fatian-stage-photo-wrap');
  const pcHost = mountEl.querySelector('#fatian-pc-host');
  const beastImg = mountEl.querySelector('#fatian-beast-img');
  const beastDir = mountEl.querySelector('#fatian-beast-dir');
  const beastName = mountEl.querySelector('#fatian-beast-name');
  const beastDesc = mountEl.querySelector('#fatian-beast-desc');
  const plyMeta = mountEl.querySelector('#fatian-ply-meta');
  const zoomBtn = mountEl.querySelector('#fatian-zoom-photo');

  const ensurePointCloud = () => {
    if (!pcStage) {
      pcStage = new PointCloudStage(pcHost, {
        initialModel: currentBeast.plyKey,
        threshold: 1.0,
        turbulence: 0.14
      });
      activePointCloudInstances.push(pcStage);
    } else {
      pcStage.setModel(currentBeast.plyKey, false);
    }
  };

  mountEl.querySelectorAll('[data-fatian-mode]').forEach((mbtn) => {
    mbtn.addEventListener('click', () => {
      mode = mbtn.dataset.fatianMode;
      mountEl.querySelectorAll('[data-fatian-mode]').forEach((b) => {
        b.classList.toggle('active', b === mbtn);
      });
      if (mode === 'pointcloud') {
        photoWrap.hidden = true;
        pcHost.hidden = false;
        ensurePointCloud();
      } else {
        pcHost.hidden = true;
        photoWrap.hidden = false;
      }
    });
  });

  mountEl.querySelectorAll('[data-beast-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = project.beasts.find((x) => x.id === btn.dataset.beastId);
      if (!b) return;
      currentBeast = b;
      mountEl.querySelectorAll('[data-beast-id]').forEach((el) => {
        el.classList.toggle('active', el === btn);
        el.setAttribute('aria-selected', String(el === btn));
      });
      beastImg.src = b.image;
      beastImg.alt = b.name;
      triggerSwapAnim(beastImg);
      beastDir.textContent = b.direction;
      beastName.textContent = b.name;
      beastDesc.textContent = b.desc;
      triggerSwapAnim(beastName.parentElement);
      plyMeta.textContent = b.plyLabel;
      if (zoomBtn) {
        zoomBtn.dataset.src = b.image;
        zoomBtn.dataset.cap = `${b.name} — ${b.desc}`;
      }
      if (mode === 'pointcloud' && pcStage) {
        pcStage.setModel(b.plyKey, false);
      }
    });
  });

  zoomBtn?.addEventListener('click', () => {
    handlers?.onOpenLightbox?.(zoomBtn.dataset.src, zoomBtn.dataset.cap);
  });
}

// ==========================================================================
// 6.3 《成都来电》专属交互：电影宽画幅六幕滚动叙事（Scrollytelling）
// ==========================================================================
function buildChengduInteractiveHTML(project) {
  const c0 = project.scrollyChapters[0];
  return `
    <div class="chengdu-scrolly-suite">
      <div class="subsection-intro">
        <span class="detail-eyebrow">SCROLLYTELLING NARRATIVE · 宽画幅六幕城市视觉滚动叙事</span>
        <h3>向下滚动（或点击分镜卡），左侧粘性画幅将同步切换地标构图与后期管线解析</h3>
      </div>

      <div class="scrolly-container">
        <div class="scrolly-sticky-stage">
          <div class="scrolly-frame-box">
            <img id="chengdu-sticky-img" src="${c0.image}" alt="${c0.title}">
          </div>
          <div class="scrolly-stage-meta">
            <span id="chengdu-sticky-label">${c0.step} · ${c0.timestampLabel}</span>
            <button type="button" class="mini-action-btn" id="chengdu-sticky-seek" data-seek="${c0.timestamp}">
              ▶ 在成片中定位此镜头 (${c0.timestampLabel})
            </button>
          </div>
        </div>

        <div class="scrolly-steps-col">
          ${project.scrollyChapters
            .map(
              (ch, idx) => `
            <article class="scrolly-step-card ${idx === 0 ? 'active' : ''}" data-scrolly-idx="${idx}" tabindex="0">
              <small>${ch.step} · TIMECODE ${ch.timestampLabel}</small>
              <h4>${ch.title}</h4>
              <p>${ch.narrative}</p>
              <div class="scrolly-tech-foot">管线要点：${ch.techNote}</div>
            </article>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function mountChengduLogic(mountEl, project) {
  const stickyImg = mountEl.querySelector('#chengdu-sticky-img');
  const stickyLabel = mountEl.querySelector('#chengdu-sticky-label');
  const stickySeek = mountEl.querySelector('#chengdu-sticky-seek');
  const cards = Array.from(mountEl.querySelectorAll('[data-scrolly-idx]'));

  const activateChapter = (idx) => {
    const ch = project.scrollyChapters[idx];
    if (!ch) return;
    cards.forEach((c, i) => c.classList.toggle('active', i === idx));
    if (stickyImg.getAttribute('src') !== ch.image) {
      stickyImg.style.opacity = '0.35';
      setTimeout(() => {
        stickyImg.src = ch.image;
        stickyImg.alt = ch.title;
        stickyImg.style.opacity = '1';
      }, 90);
    }
    stickyLabel.textContent = `${ch.step} · ${ch.timestampLabel}`;
    stickySeek.dataset.seek = ch.timestamp;
    stickySeek.textContent = `▶ 在成片中定位此镜头 (${ch.timestampLabel})`;
  };

  cards.forEach((card, idx) => {
    card.addEventListener('click', () => activateChapter(idx));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateChapter(idx);
      }
    });
  });

  const scrollRoot = document.querySelector('#project-detail-mount');
  activeScrollyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activateChapter(Number(entry.target.dataset.scrollyIdx));
        }
      });
    },
    { root: scrollRoot, rootMargin: '-25% 0px -45% 0px', threshold: 0.15 }
  );
  cards.forEach((c) => activeScrollyObserver.observe(c));

  stickySeek?.addEventListener('click', () => {
    seekAndPlayMainVideo(mountEl, Number(stickySeek.dataset.seek));
  });
}

// ==========================================================================
// 6.4 LuminaLite 专属交互：真实产品界面流程 + 4字节二进制 IPC 报文透视
// ==========================================================================
function buildLuminaInteractiveHTML(project) {
  return `
    <div class="lumina-product-suite">
      <div class="subsection-intro" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div>
          <span class="detail-eyebrow">PRODUCT FLOW & IPC PROTOCOL · 真实产品界面与跨进程交互逻辑</span>
          <h3 style="margin:4px 0 0;">向下滑动依次切换知乎蒸馏、小红书审查、DeepSeek 接力与底层 IPC 协议帧</h3>
        </div>
        <span class="exhibit-scroll-hint">↕ 随滑动自动切换模块</span>
      </div>

      <div class="detail-scrolly-shell-track" id="lumina-scrolly-track">
        <div class="exhibit-shell" id="lumina-module-shell">
          <div class="exhibit-tabs" role="tablist" aria-label="LuminaLite 模块切换">
            ${project.productModules
              .map(
                (m, i) => `
              <button type="button" class="exhibit-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0}" data-lumina-mod="${m.id}">
                <small>${m.badge}</small>
                <span>${m.title.split('（')[0]}</span>
              </button>`
              )
              .join('')}
          </div>
          <div class="exhibit-scroll-progress" aria-hidden="true"><span id="lumina-scrolly-bar"></span></div>

          <div class="exhibit-stage-grid">
            <div class="exhibit-visual-pane" id="lumina-visual-pane"></div>
            <div class="exhibit-info-pane" id="lumina-info-pane"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function encodeNativeMessagingHeaderHex(jsonStr) {
  const byteLen = new TextEncoder().encode(jsonStr).length;
  const b0 = (byteLen & 0xff).toString(16).padStart(2, '0').toUpperCase();
  const b1 = ((byteLen >> 8) & 0xff).toString(16).padStart(2, '0').toUpperCase();
  const b2 = ((byteLen >> 16) & 0xff).toString(16).padStart(2, '0').toUpperCase();
  const b3 = ((byteLen >> 24) & 0xff).toString(16).padStart(2, '0').toUpperCase();
  return { byteLen, hex: `${b0} ${b1} ${b2} ${b3}` };
}

function mountLuminaLogic(mountEl, project) {
  const visualPane = mountEl.querySelector('#lumina-visual-pane');
  const infoPane = mountEl.querySelector('#lumina-info-pane');
  let subToggle = false;

  const renderModule = (mod) => {
    subToggle = false;
    if (mod.isArchitectureTab) {
      const samplePayload = JSON.stringify({
        action: 'DISTILL_BATCH',
        platform: 'zhihu',
        nodes: [{ id: 'lumina_8a2f1c', type: 'article', text: '人工智能给我大学四年的本科生活带来的撕裂感...' }]
      });
      const { byteLen, hex } = encodeNativeMessagingHeaderHex(samplePayload);

      visualPane.innerHTML = `
        <div class="ipc-diagram">
          <div style="font-size:11px;color:var(--accent);">CHROME MV3 ⇄ PYTHON NATIVE HOST (stdin/stdout IPC)</div>
          <div class="ipc-hops">
            <div class="ipc-hop"><strong>1. content.js</strong>DOM 嗅探与青绿/橙/红原位边框着色</div>
            <div class="ipc-hop"><strong>2. background.js</strong>Service Worker connectNative 全双工管道</div>
            <div class="ipc-hop"><strong>3. host.py</strong>解析 4-Byte LE 帧头 + SSL/超时重试调度</div>
            <div class="ipc-hop"><strong>4. DeepSeek API</strong>JSON Mode 双轨输出逻辑纯度与认知杂质</div>
          </div>
          <label style="font-size:11.5px;color:#b8b0a4;margin-top:4px;">
            输入或修改模拟捕获文本，实时计算 Native Messaging 4 字节小端二进制长度前缀：
            <input type="text" id="ipc-live-input" value="人工智能给我大学四年的本科生活带来的撕裂感" style="width:100%;margin-top:6px;padding:9px 12px;border-radius:10px;background:#1c1a17;border:1px solid rgba(235,228,216,0.22);color:#f5f0e8;">
          </label>
          <div class="ipc-packet" id="ipc-packet-out">
            <div><span style="color:#d97757;">[4-Byte uint32 LE Header]</span> ${hex} (${byteLen} bytes UTF-8)</div>
            <div style="margin-top:6px;word-break:break-all;color:#d6d0c4;">${samplePayload}</div>
          </div>
        </div>
      `;

      const inp = visualPane.querySelector('#ipc-live-input');
      const out = visualPane.querySelector('#ipc-packet-out');
      inp?.addEventListener('input', () => {
        const json = JSON.stringify({
          action: 'DISTILL_BATCH',
          platform: 'zhihu',
          nodes: [{ id: 'lumina_8a2f1c', type: 'article', text: inp.value }]
        });
        const info = encodeNativeMessagingHeaderHex(json);
        out.innerHTML = `
          <div><span style="color:#d97757;">[4-Byte uint32 LE Header]</span> ${info.hex} (${info.byteLen} bytes UTF-8)</div>
          <div style="margin-top:6px;word-break:break-all;color:#d6d0c4;">${json}</div>
        `;
      });
    } else {
      const defaultSrc = mod.gif || mod.image;
      visualPane.innerHTML = `
        <img id="lumina-mod-img" src="${defaultSrc}" alt="${mod.title}">
        <div class="cinema-bar" style="margin-top:auto;">
          <div>
            ${
              mod.gif
                ? `<button type="button" class="chapter-seek-btn" id="lumina-sub-img-btn">切换静态高清截图 / 动态 GIF</button>`
                : `<span style="font:400 11px var(--font-mono);color:var(--fg-muted);">RETINA LIVE RECORDING</span>`
            }
          </div>
          <button type="button" class="mini-action-btn" data-lumina-seek="${mod.videoSeek}">
            ▶ 观看实机录屏 ${mod.timestampLabel}
          </button>
        </div>
      `;

      visualPane.querySelector('#lumina-sub-img-btn')?.addEventListener('click', (e) => {
        subToggle = !subToggle;
        const img = visualPane.querySelector('#lumina-mod-img');
        img.src = subToggle ? mod.image : (mod.gif || mod.image);
        e.currentTarget.textContent = subToggle ? '返回动态 GIF 演示' : '检视静态高清原图';
        triggerSwapAnim(img);
      });

      visualPane.querySelector('[data-lumina-seek]')?.addEventListener('click', (e) => {
        seekAndPlayMainVideo(mountEl, Number(e.currentTarget.dataset.luminaSeek));
      });
    }
    triggerSwapAnim(visualPane);

    infoPane.innerHTML = `
      <div>
        <span class="detail-eyebrow">${mod.badge}</span>
        <h3>${mod.title}</h3>
        <ul class="exp-bullets" style="margin-top:14px;">
          ${mod.highlights.map((h) => `<li>${h}</li>`).join('')}
        </ul>
      </div>
      <div class="gesture-callout">
        <small>产品交互闭环</small>
        <div>打开文章或点击右下角悬浮蒸馏胶囊 → 本地 Python 宿主并发请求双轨 JSON 诊断 → 页面节点原位染色并弹出蒸馏报告 → 一键接力至 DeepSeek 追问。</div>
      </div>
    `;
  };

  mountEl.querySelectorAll('[data-lumina-mod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mod = project.productModules.find((m) => m.id === btn.dataset.luminaMod);
      if (!mod) return;
      mountEl.querySelectorAll('[data-lumina-mod]').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      renderModule(mod);
    });
  });

  renderModule(project.productModules[0]);
}

function buildChapterSeekButtons(project) {
  let chapters = [];
  if (project.scenes) {
    chapters = project.scenes.map((s) => ({ label: `${s.timestampLabel} ${s.title.split(' · ')[0]}`, time: s.timestamp }));
  } else if (project.scrollyChapters) {
    chapters = project.scrollyChapters.map((c) => ({ label: `${c.timestampLabel} ${c.title.split(' · ')[0]}`, time: c.timestamp }));
  } else if (project.productModules) {
    chapters = project.productModules.map((m) => ({ label: `${m.timestampLabel} ${m.badge.split(' · ')[1]}`, time: m.videoSeek }));
  }
  return chapters
    .map((ch) => `<button type="button" class="chapter-seek-btn" data-video-chapter="${ch.time}">${ch.label}</button>`)
    .join('');
}

// 第三部分：根据项目是否提供视频，区分渲染“真实视频影院”或“大幅展演实景影像图集”（严格遵守 6.2 规范）
function buildCoreDeliverableSection(project) {
  if (!project.hasVideo) {
    return `
      <section class="detail-block" id="detail-showcase">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:22px;flex-wrap:wrap;">
          <div>
            <span class="detail-eyebrow">03 / EXHIBITION PHOTOGRAPHY · 大幅实景展演视觉档案</span>
            <h2 style="margin:0;font-size:26px;font-weight:500;">古都长安夜空四象显化与南天门全息视角（点击任一画幅可全屏检视）</h2>
          </div>
          <span style="font:400 11.5px var(--font-mono);color:var(--fg-muted);">${project.videoSpec}</span>
        </div>

        <div class="fatian-detail-triptych">
          <button type="button" class="fatian-plate-main" data-lightbox-src="assets/images/fatian/panorama_four.jpg" data-lightbox-cap="《四方祥瑞——法天象地》主舞台全景：四方神兽粒子悬浮于古都长安屋脊与焰火上空">
            <img src="assets/images/fatian/panorama_four.jpg" alt="四方神兽位于古都长安上空全景">
            <span>PLATE 01 · 古都长安主舞台四象齐聚全景 ↗</span>
          </button>
          <div class="fatian-plate-side">
            <button type="button" class="fatian-plate-sub" data-lightbox-src="assets/images/fatian/resume_stage_close.jpg" data-lightbox-cap="南天门仰视全息机位：高密度瑞兽粒子与天宫古殿空间对望">
              <img src="assets/images/fatian/resume_stage_close.jpg" alt="南天门仰视神兽与古殿">
              <span>PLATE 02 · 南天门仰视天宫全息机位 ↗</span>
            </button>
            <button type="button" class="fatian-plate-sub" data-lightbox-src="assets/images/fatian/beast_qilin.jpg" data-lightbox-cap="高密三维点云麒麟显化于长安城垣夜空">
              <img src="assets/images/fatian/beast_qilin.jpg" alt="麒麟高密三维点云显化实景">
              <span>PLATE 03 · 麒麟 22.3 万源生点云显化实景 ↗</span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  return `
    <section class="detail-block" id="detail-showcase">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:18px;flex-wrap:wrap;">
        <div>
          <span class="detail-eyebrow">03 / CORE DELIVERABLE · 真实项目演示实录</span>
          <h2 style="margin:0;font-size:26px;font-weight:500;">原始演示影像与关键时间轴节点索引</h2>
        </div>
        <span style="font:400 11.5px var(--font-mono);color:var(--fg-muted);">${project.videoSpec} · 时长 ${project.videoDuration}</span>
      </div>

      <div class="cinema-box">
        <video id="detail-main-video" controls playsinline preload="metadata" poster="${project.cover}">
          <source src="${project.video}" type="video/mp4">
          当前浏览器暂不支持 HTML5 视频播放。
        </video>
        <div class="cinema-bar">
          <span style="font:500 11px var(--font-mono);color:var(--accent);">章节时间轴直达：</span>
          <div class="chapter-pills">${buildChapterSeekButtons(project)}</div>
        </div>
      </div>
    </section>
  `;
}

export function renderProjectDetail(mountEl, projectId, handlers) {
  cleanupDetailInteractive();
  const idx = PROJECTS.findIndex((p) => p.id === projectId);
  const project = PROJECTS[idx] || PROJECTS[0];
  const prevProject = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const nextProject = PROJECTS[(idx + 1) % PROJECTS.length];

  let signatureHTML = '';
  if (project.id === 'yunqi') signatureHTML = buildYunqiInteractiveHTML(project);
  else if (project.id === 'fatian') signatureHTML = buildFatianInteractiveHTML(project);
  else if (project.id === 'chengdu') signatureHTML = buildChengduInteractiveHTML(project);
  else if (project.id === 'lumina') signatureHTML = buildLuminaInteractiveHTML(project);

  mountEl.innerHTML = `
    <div class="detail-scroll-content" id="detail-scroll-content">
    <!-- 详情页 Sticky Zoom-out 全屏开场场景（随内部滚动平滑缩放裁切归入档案正文，支持反向精确回放） -->
    <section class="detail-sticky-zoom-track" id="detail-hero">
      <div class="detail-sticky-viewport">
        <div class="detail-zoom-frame" id="detail-zoom-frame">
          <img src="${project.heroFrame}" alt="${project.title} 主视觉画面">
          <div class="detail-zoom-veil"></div>
          <div class="detail-zoom-caption" id="detail-zoom-caption">
            <span class="detail-eyebrow">ARCHIVE NO.${project.index} · ${project.categoryLabel.toUpperCase()} · ${project.period}</span>
            <h1 id="detail-project-title">${project.title}</h1>
            <p class="detail-en-sub">${project.titleEn} — ${project.award}</p>
          </div>
        </div>
      </div>
    </section>

    <article class="detail-wrap">
      <!-- 作品题记与核心量化指标 -->
      <section class="detail-block" style="padding-top:18px;">
        <div class="detail-hero-head">
          <div>
            <p class="detail-hero-summary">${project.oneLiner}</p>
          </div>
          <div class="tag-list" style="justify-content:flex-end;">${renderTagChips(project.tags)}</div>
        </div>
        <div class="metrics-strip">
          ${project.metrics
            .map(
              (m) => `
            <div class="metric-cell">
              <small>${m.label}</small>
              <strong>${m.value}</strong>
              <span>${m.note}</span>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <!-- 第二部分：项目背景 -->
      <section class="detail-block" id="detail-background">
        <span class="detail-eyebrow">02 / PROJECT CONTEXT · 项目背景与目标</span>
        <div class="bg-two-col">
          <div class="bg-panel">
            <h3>问题语境与发起动因</h3>
            <p>${project.background.why}</p>
          </div>
          <div class="bg-panel">
            <h3>核心视觉与系统目标</h3>
            <p>${project.background.goal}</p>
          </div>
        </div>
      </section>

      <!-- 第三部分：核心成果（按是否有视频智能呈现影院或大幅摄影图集） -->
      ${buildCoreDeliverableSection(project)}

      <!-- 第四部分：专属交互与技术实现 -->
      <section class="detail-block" id="detail-interactive">
        <span class="detail-eyebrow">04 / INTERACTIVE DECONSTRUCTION · 专属交互与技术实现</span>
        ${signatureHTML}
      </section>

      <!-- 第五部分：制作过程 -->
      <section class="detail-block" id="detail-process">
        <span class="detail-eyebrow">05 / MAKING PROCESS · 关键制作过程与工程画面</span>
        <h2 style="margin:0;font-size:24px;font-weight:500;">从资产构建、底层排障到最终交付（点击图片可放大检视）</h2>
        <div class="process-grid">
          ${project.processSteps
            .map(
              (ps) => `
            <div class="process-card">
              <button type="button" data-lightbox-src="${ps.image}" data-lightbox-cap="${project.title} — ${ps.title}：${ps.detail}">
                <img src="${ps.image}" alt="${ps.title}" loading="lazy">
              </button>
              <div class="process-card-body">
                <small>PROCESS ${ps.step}</small>
                <h4>${ps.title}</h4>
                <p>${ps.detail}</p>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <!-- 第六部分：个人贡献 -->
      <section class="detail-block" id="detail-contribution">
        <span class="detail-eyebrow">06 / PERSONAL CONTRIBUTION · 个人角色与实际工作</span>
        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:12px;">
          <h2 style="margin:0;font-size:24px;font-weight:500;">本人承担职责：${project.role}</h2>
        </div>
        <ul class="contrib-list">
          ${project.contribution.map((item) => `<li><span>${item}</span></li>`).join('')}
        </ul>
      </section>

      <!-- 第七部分：相关作品导航 -->
      <nav class="detail-nav-footer" id="detail-neighbors" aria-label="相邻作品档案切换">
        <button type="button" class="neighbor-btn prev" data-goto-project="${prevProject.id}">
          <small>← PREVIOUS ARCHIVE · ${prevProject.index}</small>
          <strong>${prevProject.title}</strong>
        </button>
        <button type="button" class="pill-btn ghost" data-close-modal>
          <span>返回展览空间</span>
        </button>
        <button type="button" class="neighbor-btn next" data-goto-project="${nextProject.id}">
          <small>NEXT ARCHIVE · ${nextProject.index} →</small>
          <strong>${nextProject.title}</strong>
        </button>
      </nav>
    </article>
    </div>
  `;

  // 详情页内部 Sticky Zoom-out + 章节聚焦浮现 + 专属交互 Sticky 滑动自动切页签 + 顶栏时间轴同步
  const zoomTrack = mountEl.querySelector('#detail-hero');
  const zoomFrame = mountEl.querySelector('#detail-zoom-frame');
  const zoomCap = mountEl.querySelector('#detail-zoom-caption');
  const jumpBtns = Array.from(document.querySelectorAll('#archive-section-jumps [data-jump]'));
  const sectionTargets = ['#detail-hero', '#detail-background', '#detail-showcase', '#detail-interactive', '#detail-process', '#detail-contribution']
    .map((sel) => ({ sel, el: mountEl.querySelector(sel) }))
    .filter((x) => x.el);
  const detailBlocks = Array.from(mountEl.querySelectorAll('.detail-block'));

  // 收集当前详情页内的 Sticky 滑动切页签轨道（云起千拱四幕 / 四方祥瑞五神兽 / Lumina 四模块）
  const scrollyTracks = [
    { track: mountEl.querySelector('#yunqi-scrolly-track'), tabSel: '[data-yunqi-scene]', bar: mountEl.querySelector('#yunqi-scrolly-bar') },
    { track: mountEl.querySelector('#fatian-scrolly-track'), tabSel: '[data-beast-id]', bar: mountEl.querySelector('#fatian-scrolly-bar') },
    { track: mountEl.querySelector('#lumina-scrolly-track'), tabSel: '[data-lumina-mod]', bar: mountEl.querySelector('#lumina-scrolly-bar') }
  ]
    .filter((item) => item.track)
    .map((item) => ({
      ...item,
      tabs: Array.from(item.track.querySelectorAll(item.tabSel)),
      activeIdx: 0,
      suppressUntil: 0
    }));

  // 支持直接点击页签时同步将滚动条平滑对齐到对应页签区间，防止继续微滑时跳回
  scrollyTracks.forEach((stItem) => {
    stItem.tabs.forEach((tabBtn, idx) => {
      tabBtn.addEventListener('click', (e) => {
        stItem.activeIdx = idx;
        if (e && e.isTrusted) {
          stItem.suppressUntil = Date.now() + 650;
        }
        const count = stItem.tabs.length;
        if (stItem.bar && count > 0) {
          stItem.bar.style.width = `${(((idx + 1) / count) * 100).toFixed(1)}%`;
        }
      });
    });
  });

  const getOffsetTopInMount = (el) => {
    let top = 0;
    let cur = el;
    while (cur && cur !== mountEl) {
      top += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    return top;
  };

  const onDetailScroll = () => {
    const st = mountEl.scrollTop;
    const vh = Math.max(1, mountEl.clientHeight);

    if (zoomTrack && zoomFrame) {
      const trackH = Math.max(1, zoomTrack.offsetHeight - vh * 0.32);
      const p = Math.max(0, Math.min(1, st / trackH));
      const scale = 1 - p * 0.12;
      const radius = Math.round(p * 26);
      const insetX = (p * 4.2).toFixed(2);
      const insetY = (p * 3.2).toFixed(2);
      zoomFrame.style.transform = `scale(${scale.toFixed(4)})`;
      zoomFrame.style.clipPath = `inset(${insetY}% ${insetX}% round ${radius}px)`;
      if (zoomCap) {
        zoomCap.style.transform = `translate3d(0, ${(-p * 26).toFixed(1)}px, 0)`;
      }
    }

    // 各章节随滚动从容浮现聚焦
    for (const blk of detailBlocks) {
      const bTop = getOffsetTopInMount(blk);
      const enterProgress = Math.max(0, Math.min(1, (st + vh * 0.92 - bTop) / (vh * 0.42)));
      const liftY = ((1 - enterProgress) * 24).toFixed(1);
      const sc = (0.976 + enterProgress * 0.024).toFixed(4);
      blk.style.opacity = (0.38 + enterProgress * 0.62).toFixed(3);
      blk.style.transform = `translate3d(0, ${liftY}px, 0) scale(${sc})`;
    }

    // 专属交互区 Sticky 轨道随滑动自动切换页签（正反向均可逆）
    const now = Date.now();
    for (const stItem of scrollyTracks) {
      const count = stItem.tabs.length;
      if (count < 2) continue;
      const trackTop = getOffsetTopInMount(stItem.track);
      const scrollable = Math.max(1, stItem.track.offsetHeight - vh * 0.78);
      const rawP = (st - (trackTop - vh * 0.12)) / scrollable;
      if (rawP >= -0.02 && rawP <= 1.05) {
        const clampedP = Math.max(0, Math.min(0.999, rawP));
        const targetIdx = Math.min(count - 1, Math.floor(clampedP * count));
        if (stItem.bar) {
          const pct = Math.max(100 / count, Math.min(100, ((clampedP * count + 0.25) / count) * 100));
          stItem.bar.style.width = `${pct.toFixed(1)}%`;
        }
        if (targetIdx !== stItem.activeIdx && now > stItem.suppressUntil) {
          stItem.activeIdx = targetIdx;
          stItem.tabs[targetIdx]?.click();
        }
      }
    }

    // 同步顶栏章节胶囊时间轴高亮
    let activeSel = '#detail-hero';
    const thresholdY = st + vh * 0.36;
    for (const item of sectionTargets) {
      if (getOffsetTopInMount(item.el) <= thresholdY) {
        activeSel = item.sel;
      }
    }
    jumpBtns.forEach((b) => b.classList.toggle('active', b.dataset.jump === activeSel));
  };

  mountEl.addEventListener('scroll', onDetailScroll, { passive: true });
  activeDetailCleanup = () => mountEl.removeEventListener('scroll', onDetailScroll);

  mountEl.querySelectorAll('[data-video-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      seekAndPlayMainVideo(mountEl, Number(btn.dataset.videoChapter));
    });
  });

  if (project.id === 'yunqi') mountYunqiLogic(mountEl, project);
  else if (project.id === 'fatian') mountFatianLogic(mountEl, project, handlers);
  else if (project.id === 'chengdu') mountChengduLogic(mountEl, project);
  else if (project.id === 'lumina') mountLuminaLogic(mountEl, project);

  mountEl.querySelectorAll('[data-goto-project]').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onSelectProject(btn.dataset.gotoProject));
  });
  mountEl.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onClose());
  });
  mountEl.querySelectorAll('[data-tech-tag]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      handlers.onInspectTech(chip.dataset.techTag);
    });
  });
  mountEl.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.onOpenLightbox(btn.dataset.lightboxSrc, btn.dataset.lightboxCap);
    });
  });

  mountEl.scrollTop = 0;
  onDetailScroll();
  return { prevId: prevProject.id, nextId: nextProject.id };
}
