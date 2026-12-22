// 项目详情七段式数字档案视图 & 四大重点项目专属深度交互引擎
import { PROJECTS } from '../data/projects.js';
import { PointCloudStage } from './PointCloudStage.js';

let activePointCloudInstances = [];
let activeScrollyObserver = null;

export function cleanupDetailInteractive() {
  activePointCloudInstances.forEach((inst) => inst.destroy());
  activePointCloudInstances = [];
  if (activeScrollyObserver) {
    activeScrollyObserver.disconnect();
    activeScrollyObserver = null;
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
// 5.1 《云起千拱》专属交互：四幕场景切换 + 四模块技术拆解（含 24-Switch FSM 路由模拟 & 真机点云）
// ==========================================================================
function buildYunqiInteractiveHTML(project) {
  const s0 = project.scenes[0];
  const t0 = project.techBreakdown[0];
  return `
    <div class="yunqi-interactive-suite">
      <div class="subsection-intro">
        <span class="detail-eyebrow">INTERACTIVE MODULE A · 多场景交互展陈导览</span>
        <h3>点击古建章节切换实机画面、营造解读与手势映射逻辑</h3>
      </div>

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
              <small>TOUCHDESIGNER 原项目手势映射说明（实录视频左下角可见实拍操作）</small>
              <div id="yunqi-scene-gesture">${s0.gesture}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="subsection-intro" style="margin-top:42px;">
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
          <div class="exhibit-visual-pane" id="yunqi-tech-visual">
            <!-- 动态切换高清技术截图或南天门源生 3D 点云聚合沙盒 -->
          </div>
          <div class="exhibit-info-pane" id="yunqi-tech-info">
            <!-- 动态注入技术说明、工程指标或 24-Switch FSM 状态机交互路由面板 -->
          </div>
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

  // 技术拆解交互逻辑
  const techVisual = mountEl.querySelector('#yunqi-tech-visual');
  const techInfo = mountEl.querySelector('#yunqi-tech-info');
  let yunqiCloudStage = null;

  const fsmStates = [
    {
      name: '右手握拳 (Idle Lock)',
      route: 'Switch_Lock[0] → MUTE_TRIGGER | 状态锁存防误触（端到端检测 < 4ms）'
    },
    {
      name: '食指上指 (Next Chapter)',
      route: 'MediaPipe_IdxUp → Logic_Debounce → Switch_Scene[1..4] 跨章节无缝跃迁 (< 16ms)'
    },
    {
      name: '五指张开 (Step Forward)',
      route: 'Hand_Open(5) → Count_CHOP++ → Switch_SubStage[5..12] 推进斗拱力学拆解'
    },
    {
      name: '右手剪刀手 (Step Back)',
      route: 'Victory_Pose → Count_CHOP-- → Switch_SubStage 回退上一营造节点'
    },
    {
      name: '双手托举 (Build Aggregate)',
      route: 'DualHand_Y_Lift → Ramp_Threshold[0.15→1.0] → 驱动 100k PLY 点云自下而上层层聚合'
    },
    {
      name: '掌势起伏 (Water Level)',
      route: 'Palm_Elevation_Y → Perlin_Fluid_Level → 触发安济桥敞肩小拱粒子分流泄洪'
    }
  ];

  const renderTechTab = (tb) => {
    if (yunqiCloudStage) {
      yunqiCloudStage.destroy();
      yunqiCloudStage = null;
    }

    if (tb.livePointCloudModel) {
      techVisual.innerHTML = `
        <div id="yunqi-live-pc-host"></div>
        <div class="cinema-bar">
          <span style="font:400 11px var(--font-mono);color:var(--fg-secondary);">拖动上方 Threshold 滑块，可实时体验古建三维点云自下而上的层层聚合与消散算子</span>
          <button type="button" class="mini-action-btn" data-tech-seek="${tb.videoSeek}">▶ 观看视频点云营造</button>
        </div>
      `;
      const host = techVisual.querySelector('#yunqi-live-pc-host');
      yunqiCloudStage = new PointCloudStage(host, {
        initialModel: tb.livePointCloudModel,
        threshold: 0.92,
        turbulence: 0.1
      });
      activePointCloudInstances.push(yunqiCloudStage);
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
            <small style="font:500 10px var(--font-mono);color:var(--accent);">24-SWITCH 有限状态机信号路由图解（点击指令检视原项目节点拓扑）</small>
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
// 5.2 《四方祥瑞——法天象地》专属交互：四方神兽导航 + 4K 展演实录 ⇄ 源生 .ply 三维点云双模态舞台
// ==========================================================================
function buildFatianInteractiveHTML(project) {
  const b0 = project.beasts[0];
  return `
    <div class="fatian-interactive-suite">
      <div class="subsection-intro" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;">
        <div>
          <span class="detail-eyebrow">DIVINE GUARDIANS STAGE · 四方神兽视觉导航与源生点云检视</span>
          <h3 style="margin:4px 0 0;">点击神兽方位切换展演画面，或一键切入工程源生 .PLY 三维点云实时环视</h3>
        </div>
        <div class="chapter-pills" role="group" aria-label="视图模式切换">
          <button type="button" class="chapter-seek-btn active" data-fatian-mode="stage" style="border-color:var(--accent);">4K 展演实录视图</button>
          <button type="button" class="chapter-seek-btn" data-fatian-mode="pointcloud">源生 .PLY 三维点云检视器</button>
        </div>
      </div>

      <div class="exhibit-shell">
        <div class="exhibit-tabs" role="tablist" aria-label="四方神兽选择">
          ${project.beasts
            .map(
              (b, i) => `
            <button type="button" class="exhibit-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0}" data-beast-id="${b.id}">
              <small>${b.direction} · ${b.timestampLabel}</small>
              <span>${b.name.split(' · ')[0]}</span>
            </button>`
            )
            .join('')}
        </div>

        <div class="exhibit-stage-grid">
          <div class="exhibit-visual-pane">
            <div id="fatian-stage-photo-wrap" style="display:flex;flex-direction:column;height:100%;">
              <img id="fatian-beast-img" src="${b0.image}" alt="${b0.name}">
            </div>
            <div id="fatian-pc-host" hidden></div>
            <div class="cinema-bar" style="margin-top:auto;">
              <span id="fatian-ply-meta" style="font:400 11px var(--font-mono);color:var(--fg-secondary);">${b0.plyLabel}</span>
              <button type="button" class="mini-action-btn" id="fatian-beast-seek" data-seek="${b0.videoSeek}">
                ▶ 播放展演实录 ${b0.timestampLabel}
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
              <small>商业展演落地工程亮点</small>
              <ul class="exp-bullets" style="margin:6px 0 0;">
                ${project.techHighlights.map((th) => `<li><strong>${th.title}：</strong>${th.detail}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function mountFatianLogic(mountEl, project) {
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
  const seekBtn = mountEl.querySelector('#fatian-beast-seek');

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
        const active = b === mbtn;
        b.classList.toggle('active', active);
        b.style.borderColor = active ? 'var(--accent)' : '';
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
      seekBtn.dataset.seek = b.videoSeek;
      seekBtn.textContent = `▶ 播放展演实录 ${b.timestampLabel}`;
      if (mode === 'pointcloud' && pcStage) {
        pcStage.setModel(b.plyKey, false);
      }
    });
  });

  seekBtn?.addEventListener('click', () => {
    seekAndPlayMainVideo(mountEl, Number(seekBtn.dataset.seek));
  });
}

// ==========================================================================
// 5.3 《成都来电》专属交互：六幕滚动叙事（Scrollytelling）粘性视觉切换
// ==========================================================================
function buildChengduInteractiveHTML(project) {
  const c0 = project.scrollyChapters[0];
  return `
    <div class="chengdu-scrolly-suite">
      <div class="subsection-intro">
        <span class="detail-eyebrow">SCROLLYTELLING NARRATIVE · 六幕城市视觉滚动叙事</span>
        <h3>向下滚动（或点击任一分镜卡片），左侧画幅将随叙事节奏切换地标镜头与技术拆解</h3>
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
    { root: scrollRoot, rootMargin: '-28% 0px -45% 0px', threshold: 0.15 }
  );
  cards.forEach((c) => activeScrollyObserver.observe(c));

  stickySeek?.addEventListener('click', () => {
    seekAndPlayMainVideo(mountEl, Number(stickySeek.dataset.seek));
  });
}

// ==========================================================================
// 5.4 LuminaLite 专属交互：真实产品界面切换 + MV3 Native Messaging 4字节二进制 IPC 报文透视器
// ==========================================================================
function buildLuminaInteractiveHTML(project) {
  const m0 = project.productModules[0];
  return `
    <div class="lumina-product-suite">
      <div class="subsection-intro">
        <span class="detail-eyebrow">PRODUCT ARCHITECTURE & LIVE UI · 认知蒸馏产品模块检视</span>
        <h3>切换检视知乎长文蒸馏、小红书谬误着色、DeepSeek 自动接力与底层二进制 IPC 协议帧</h3>
      </div>

      <div class="exhibit-shell">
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

        <div class="exhibit-stage-grid">
          <div class="exhibit-visual-pane" id="lumina-visual-pane"></div>
          <div class="exhibit-info-pane" id="lumina-info-pane"></div>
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
          <div style="font-size:11px;color:#5ce1e6;">CHROME MV3 ⇄ PYTHON NATIVE HOST (stdin/stdout IPC)</div>
          <div class="ipc-hops">
            <div class="ipc-hop"><strong>1. content.js</strong>DOM 嗅探与青绿/橙/红原位边框着色</div>
            <div class="ipc-hop"><strong>2. background.js</strong>Service Worker connectNative 全双工管道</div>
            <div class="ipc-hop"><strong>3. host.py</strong>解析 4-Byte LE 帧头 + SSL/超时重试调度</div>
            <div class="ipc-hop"><strong>4. DeepSeek API</strong>JSON Mode 双轨输出逻辑纯度与认知杂质</div>
          </div>
          <label style="font-size:11px;color:#a1a7b5;margin-top:4px;">
            输入或修改模拟捕获文本，实时计算 Native Messaging 4 字节小端二进制长度前缀：
            <input type="text" id="ipc-live-input" value="人工智能给我大学四年的本科生活带来的撕裂感" style="width:100%;margin-top:6px;padding:8px 10px;background:#11151e;border:1px solid rgba(255,255,255,0.2);color:#f3f4f6;">
          </label>
          <div class="ipc-packet" id="ipc-packet-out">
            <div><span style="color:#d4f268;">[4-Byte uint32 LE Header]</span> ${hex} (${byteLen} bytes UTF-8)</div>
            <div style="margin-top:6px;word-break:break-all;color:#cbd5e1;">${samplePayload}</div>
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
          <div><span style="color:#d4f268;">[4-Byte uint32 LE Header]</span> ${info.hex} (${info.byteLen} bytes UTF-8)</div>
          <div style="margin-top:6px;word-break:break-all;color:#cbd5e1;">${json}</div>
        `;
      });
    } else {
      visualPane.innerHTML = `
        <img id="lumina-mod-img" src="${mod.image}" alt="${mod.title}">
        <div class="cinema-bar" style="margin-top:auto;">
          <div>
            ${
              mod.secondaryImage
                ? `<button type="button" class="chapter-seek-btn" id="lumina-sub-img-btn">切换报告详情 / 评论区着色视图</button>`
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
        img.src = subToggle ? mod.secondaryImage : mod.image;
        e.currentTarget.textContent = subToggle ? '返回逻辑纯度仪表视图' : '切换报告详情 / 评论区着色视图';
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

// ==========================================================================
// 组装完整七段式项目数字档案页面
// ==========================================================================
function buildChapterSeekButtons(project) {
  let chapters = [];
  if (project.scenes) {
    chapters = project.scenes.map((s) => ({ label: `${s.timestampLabel} ${s.title.split(' · ')[0]}`, time: s.timestamp }));
  } else if (project.beasts) {
    chapters = project.beasts.map((b) => ({ label: `${b.timestampLabel} ${b.direction}`, time: b.videoSeek }));
  } else if (project.scrollyChapters) {
    chapters = project.scrollyChapters.map((c) => ({ label: `${c.timestampLabel} ${c.title.split(' · ')[0]}`, time: c.timestamp }));
  } else if (project.productModules) {
    chapters = project.productModules.map((m) => ({ label: `${m.timestampLabel} ${m.badge.split(' · ')[1]}`, time: m.videoSeek }));
  }
  return chapters
    .map((ch) => `<button type="button" class="chapter-seek-btn" data-video-chapter="${ch.time}">${ch.label}</button>`)
    .join('');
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
    <article class="detail-wrap">
      <!-- 第一部分：项目主视觉 -->
      <section class="detail-block" id="detail-hero">
        <div class="detail-hero-head">
          <div>
            <span class="detail-eyebrow">ARCHIVE NO.${project.index} · ${project.categoryLabel.toUpperCase()} · ${project.period}</span>
            <h1 id="detail-project-title">${project.title}</h1>
            <p class="detail-en-sub">${project.titleEn} — ${project.award}</p>
          </div>
          <div>
            <p class="detail-hero-summary">${project.oneLiner}</p>
            <div class="tag-list">${renderTagChips(project.tags)}</div>
          </div>
        </div>

        <div class="detail-hero-visual">
          <img src="${project.heroFrame}" alt="${project.title} 主视觉画面">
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

      <!-- 第三部分：核心成果（真实演示视频与章节直达） -->
      <section class="detail-block" id="detail-showcase">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:18px;flex-wrap:wrap;">
          <div>
            <span class="detail-eyebrow">03 / CORE DELIVERABLE · 真实项目演示实录</span>
            <h2 style="margin:0;font-size:26px;font-weight:500;">原始演示影像与关键节点索引</h2>
          </div>
          <span style="font:400 11px var(--font-mono);color:var(--fg-muted);">${project.videoSpec} · 时长 ${project.videoDuration}</span>
        </div>

        <div class="cinema-box">
          <video id="detail-main-video" controls playsinline preload="metadata" poster="${project.cover}">
            <source src="${project.video}" type="video/mp4">
            当前浏览器暂不支持 HTML5 视频播放。
          </video>
          <div class="cinema-bar">
            <span style="font:500 10.5px var(--font-mono);color:var(--accent);">章节快速定位：</span>
            <div class="chapter-pills">${buildChapterSeekButtons(project)}</div>
          </div>
        </div>
      </section>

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
          <span style="font:400 11px var(--font-mono);color:var(--fg-muted);">严格核对自个人真实项目履历</span>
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
        <button type="button" class="btn-ghost" data-close-modal>
          <span>返回全部作品</span>
        </button>
        <button type="button" class="neighbor-btn next" data-goto-project="${nextProject.id}">
          <small>NEXT ARCHIVE · ${nextProject.index} →</small>
          <strong>${nextProject.title}</strong>
        </button>
      </nav>
    </article>
  `;

  // 挂载章节定位按钮
  mountEl.querySelectorAll('[data-video-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      seekAndPlayMainVideo(mountEl, Number(btn.dataset.videoChapter));
    });
  });

  // 挂载四大项目各自的专属交互逻辑
  if (project.id === 'yunqi') mountYunqiLogic(mountEl, project);
  else if (project.id === 'fatian') mountFatianLogic(mountEl, project);
  else if (project.id === 'chengdu') mountChengduLogic(mountEl, project);
  else if (project.id === 'lumina') mountLuminaLogic(mountEl, project);

  // 挂载相邻项目切换、技术标签与大图灯箱事件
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
  return { prevId: prevProject.id, nextId: nextProject.id };
}
