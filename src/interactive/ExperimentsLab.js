// 技术实验档案台（紧凑档案列表 + 展开式真实算法沙盒：爱恩斯坦棋概率博弈计算器 & 中文 Word2Vec 真实词向量检索器）
import { EXPERIMENTS } from '../data/experiments.js';

let word2vecCache = null;

async function fetchWord2VecSample() {
  if (word2vecCache) return word2vecCache;
  if (typeof window !== 'undefined' && window.__PDA_W2V_SAMPLE__) {
    word2vecCache = window.__PDA_W2V_SAMPLE__;
    return word2vecCache;
  }
  const res = await fetch('assets/data/word2vec_sample.json');
  word2vecCache = await res.json();
  return word2vecCache;
}

// 计算爱恩斯坦棋各存活棋子在掷骰 1..6 下的真实可动触发率
// 规则：若掷出点数 d 恰好存活，则仅棋子 d 可移动；若 d 已阵亡，则小于 d 的最大存活棋子与大于 d 的最小存活棋子均可由棋手择优移动
function computeEinsteinTriggerRates(aliveSet) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  if (aliveSet.size === 0) return counts;

  for (let dice = 1; dice <= 6; dice++) {
    if (aliveSet.has(dice)) {
      counts[dice] += 1;
    } else {
      let lower = null;
      let higher = null;
      for (let p = dice - 1; p >= 1; p--) {
        if (aliveSet.has(p)) {
          lower = p;
          break;
        }
      }
      for (let p = dice + 1; p <= 6; p++) {
        if (aliveSet.has(p)) {
          higher = p;
          break;
        }
      }
      if (lower !== null) counts[lower] += 1;
      if (higher !== null) counts[higher] += 1;
    }
  }
  return counts;
}

function buildRightPaneHTML(exp) {
  if (exp.interactiveType === 'einstein-prob') {
    return `
      <div class="sandbox-box" data-einstein-sandbox>
        <div class="sandbox-head">
          <span>INTERACTIVE SANDBOX · 掷骰命中概率跃迁推演</span>
          <span>点击棋子切换存活/阵亡</span>
        </div>
        <p style="margin:0 0 12px;font-size:12px;color:var(--fg-secondary);">
          爱恩斯坦棋核心策略反直觉点：己方部分棋子被吃后，剩余关键棋子承接相邻骰子点数的触发率反而大幅跃升。点击下方 1–6 号棋子模拟战损：
        </p>
        <div class="einstein-pieces" data-piece-grid></div>
        <div class="prob-bars" data-prob-bars></div>
      </div>
    `;
  }

  if (exp.interactiveType === 'word2vec-explorer') {
    return `
      <div class="sandbox-box" data-w2v-sandbox>
        <div class="sandbox-head">
          <span>REAL VECTOR EXPLORER · 真实导出词向量余弦近邻检索</span>
          <span>44.1 万词表样本</span>
        </div>
        <div class="w2v-controls" data-w2v-buttons>
          <span style="font-size:12px;color:var(--fg-muted);">正在加载 word_vectors.csv 语义样本...</span>
        </div>
        <div class="w2v-result-panel" data-w2v-output></div>
      </div>
      <div class="exp-gallery" style="margin-top:14px;">
        ${(exp.images || [])
          .map(
            (img) => `
          <button type="button" class="exp-thumb-btn" data-lightbox-src="${img.src}" data-lightbox-cap="${img.caption}">
            <img src="${img.src}" alt="${img.caption}" loading="lazy">
            <span>${img.caption} ↗</span>
          </button>`
          )
          .join('')}
      </div>
    `;
  }

  if (exp.interactiveType === 'pipeline-diagram' && exp.pipelineStages) {
    return `
      <div class="sandbox-box">
        <div class="sandbox-head">
          <span>SEGMENTATION & FUSION PIPELINE · 多策略容错融合流水线</span>
          <span>OpenCV + Tkinter</span>
        </div>
        <div class="pipeline-steps">
          ${exp.pipelineStages
            .map(
              (st, idx) => `
            <div class="pipeline-node">
              <span>STAGE 0${idx + 1}</span>
              <div>${st}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  if (exp.benchmarks) {
    return `
      <div class="sandbox-box">
        <div class="sandbox-head">
          <span>QUANTITATIVE BENCHMARK · 多噪声算子 PSNR / SSIM 评测结论</span>
          <span>11 项手写算子</span>
        </div>
        <table class="bench-table">
          <thead>
            <tr>
              <th>噪声/退化模型</th>
              <th>最优表现算子</th>
              <th>定量分析结论</th>
            </tr>
          </thead>
          <tbody>
            ${exp.benchmarks
              .map(
                (b) => `
              <tr>
                <td>${b.noise}</td>
                <td><strong>${b.bestOp}</strong></td>
                <td>${b.reason}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  if (exp.images && exp.images.length > 0) {
    return `
      <div class="exp-gallery">
        ${exp.images
          .map(
            (img) => `
          <button type="button" class="exp-thumb-btn" data-lightbox-src="${img.src}" data-lightbox-cap="${img.caption}">
            <img src="${img.src}" alt="${img.caption}" loading="lazy">
            <span>${img.caption}（点击放大检视） ↗</span>
          </button>`
          )
          .join('')}
      </div>
    `;
  }

  if (exp.codeSnippet) {
    return `<pre class="code-block"><code>${exp.codeSnippet.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
  }

  return '';
}

function hydrateEinsteinSandbox(box) {
  if (!box || box.dataset.hydrated) return;
  box.dataset.hydrated = '1';
  const alive = new Set([1, 2, 4, 6]); // 默认演示中局吃子后的非均匀高概率状态
  const grid = box.querySelector('[data-piece-grid]');
  const bars = box.querySelector('[data-prob-bars]');

  const update = () => {
    const counts = computeEinsteinTriggerRates(alive);
    grid.innerHTML = [1, 2, 3, 4, 5, 6]
      .map((n) => {
        const isAlive = alive.has(n);
        return `
          <button type="button" class="piece-toggle ${isAlive ? 'alive' : 'captured'}" data-piece="${n}">
            <strong>#${n}</strong>
            <small>${isAlive ? `${counts[n]}/6 可动` : '已阵亡'}</small>
          </button>`;
      })
      .join('');

    bars.innerHTML = [1, 2, 3, 4, 5, 6]
      .filter((n) => alive.has(n))
      .map((n) => {
        const pct = Math.round((counts[n] / 6) * 100);
        return `
          <div class="prob-row">
            <span>棋子 #${n}</span>
            <div class="prob-track"><div class="prob-fill" style="width:${pct}%"></div></div>
            <span>${counts[n]}/6 (${pct}%)</span>
          </div>`;
      })
      .join('');

    grid.querySelectorAll('[data-piece]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = Number(btn.dataset.piece);
        if (alive.has(num) && alive.size > 1) alive.delete(num);
        else alive.add(num);
        update();
      });
    });
  };

  update();
}

async function hydrateWord2VecSandbox(box) {
  if (!box || box.dataset.hydrated) return;
  box.dataset.hydrated = '1';
  const btnWrap = box.querySelector('[data-w2v-buttons]');
  const outWrap = box.querySelector('[data-w2v-output]');

  try {
    const data = await fetchWord2VecSample();
    const featuredWords = ['人工智能', '自然语言', '词向量', '知识', '图谱', '算法', '计算机科学', '北京大学', '语料库', '神经网络', '语义', '数据分析'];
    const available = data.words.filter((item) => featuredWords.includes(item.word));
    const list = available.length >= 6 ? available : data.words.slice(0, 12);

    const selectWord = (entry) => {
      btnWrap.querySelectorAll('.w2v-word-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.word === entry.word);
      });
      outWrap.innerHTML = `
        <div style="font:400 11px var(--font-mono);color:var(--fg-muted);">
          查询词：<strong style="color:var(--fg-primary);">${entry.word}</strong> · 归一化向量前 6 维：[${entry.preview.slice(0, 6).join(', ')}]
        </div>
        <div class="w2v-sim-grid">
          ${entry.topSimilar
            .map(
              (sim) => `
            <div class="w2v-sim-item">
              <span>${sim.word}</span>
              <code>cos = ${sim.score.toFixed(4)}</code>
            </div>`
            )
            .join('')}
        </div>
      `;
    };

    btnWrap.innerHTML = list
      .map((item) => `<button type="button" class="w2v-word-btn" data-word="${item.word}">${item.word}</button>`)
      .join('');

    btnWrap.querySelectorAll('.w2v-word-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = data.words.find((w) => w.word === btn.dataset.word);
        if (found) selectWord(found);
      });
    });

    if (list[0]) selectWord(list[0]);
  } catch (e) {
    btnWrap.innerHTML = `<span style="font-size:12px;color:var(--fg-muted);">请通过本地 HTTP 服务运行以加载 word2vec_sample.json 向量表。</span>`;
  }
}

export function renderExperimentsLedger(containerEl, handlers) {
  containerEl.innerHTML = EXPERIMENTS.map((exp, index) => {
    const isFirst = index === 0;
    return `
      <article class="exp-item reveal-item ${isFirst ? 'is-open' : ''}" style="--stagger: ${Math.min(index * 55, 260)}ms;" id="exp-${exp.id}" data-exp-id="${exp.id}">
        <button type="button" class="exp-row-header" aria-expanded="${isFirst}" data-exp-toggle="${exp.id}">
          <span class="exp-code">${exp.code}</span>
          <span class="exp-title-cell">
            <strong>${exp.title}</strong>
            <small>${exp.period} · ${exp.role}</small>
          </span>
          <span class="exp-domain">${exp.category}</span>
          <span class="exp-honor">${exp.honor}</span>
          <span class="exp-toggle-icon" aria-hidden="true">⌄</span>
        </button>

        <div class="exp-drawer-body" ${isFirst ? '' : 'hidden'}>
          <div class="tag-list">
            ${exp.tags.map((t) => `<button type="button" class="tech-chip" data-tech-tag="${t}">${t}</button>`).join('')}
          </div>
          <div class="exp-detail-grid">
            <div>
              <p class="exp-summary">${exp.summary}</p>
              <ul class="exp-bullets">
                ${exp.highlights.map((h) => `<li>${h}</li>`).join('')}
              </ul>
              ${
                exp.codeSnippet && exp.interactiveType
                  ? `<pre class="code-block"><code>${exp.codeSnippet.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`
                  : ''
              }
            </div>
            <div>
              ${buildRightPaneHTML(exp)}
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  const openAndHydrate = (itemEl) => {
    hydrateEinsteinSandbox(itemEl.querySelector('[data-einstein-sandbox]'));
    hydrateWord2VecSandbox(itemEl.querySelector('[data-w2v-sandbox]'));
  };

  // 初始化默认展开的第一项
  const firstItem = containerEl.querySelector('.exp-item.is-open');
  if (firstItem) openAndHydrate(firstItem);

  containerEl.querySelectorAll('[data-exp-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.exp-item');
      const body = item.querySelector('.exp-drawer-body');
      const icon = item.querySelector('.exp-toggle-icon');
      const willOpen = body.hidden;

      body.hidden = !willOpen;
      item.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));

      if (willOpen) openAndHydrate(item);
    });
  });

  containerEl.querySelectorAll('[data-tech-tag]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      handlers.onInspectTech(chip.dataset.techTag);
    });
  });

  containerEl.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.onOpenLightbox(btn.dataset.lightboxSrc, btn.dataset.lightboxCap);
    });
  });
}

export function focusExperimentById(expId) {
  const item = document.getElementById(`exp-${expId}`);
  if (!item) return;
  const body = item.querySelector('.exp-drawer-body');
  const btn = item.querySelector('[data-exp-toggle]');
  const icon = item.querySelector('.exp-toggle-icon');
  if (body && body.hidden) {
    body.hidden = false;
    item.classList.add('is-open');
    btn?.setAttribute('aria-expanded', 'true');
    hydrateEinsteinSandbox(item.querySelector('[data-einstein-sandbox]'));
    hydrateWord2VecSandbox(item.querySelector('[data-w2v-sandbox]'));
  }
  item.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
