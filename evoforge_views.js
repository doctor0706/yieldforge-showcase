/* YieldForge 工枢 — 2026-11-30 Verified Report & EvoRL Views Controller
 * Powers:
 *  - Channel 0 (Overview): 4 Verified Core Metrics + Plain-English Glossary + Dual-Column Portal + 6-Channel Quick Index
 *  - Channel 1 (专栏一 · 配方规格扩展): Source vs 3 Targets, Interactive 15D/19D 228-Round Trajectory Chart, 7,168-Element HiFi Contact Verification + Native Gmsh/CalculiX Gallery, 7 Base Design Cards (phr & 200kg BOM)
 *  - Channel 2 (专栏二 · 首件放行约束): Batch 6 38.4h Failure Timeline, 900-Replay Interactive Filter (Mould Stock x Window Days), 30-Order-Book Paired Win/Loss Chart, 30-Batch Ramp-up Control Table, 3-Team Trial Sheet Handoff
 *  - Channel 3 (EvoRL 自进化与基准): Stage 0->3 Evolution Rail, 32-Task 12-Method FA@1 Bar Chart, LLM Physics Evolution (MaxReg vs OOD), 960-Round Dual-Head Validation, 120-Run Plant Control (ISS & ρ), 720-Run Capacity & 36D EnKF-BOCPD Filter
 */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let REPORT = null;
  const st = {
    // Channel 1 state
    expDim: "19",
    expSpec: "SPEC_B_EV_20",
    hifiSpec: "ev20",
    hifiImgIdx: 0,
    cardIdx: 0,
    cardUnit: "phr", // 'phr' | 'kg_200'
    // Channel 2 state
    mouldStock: "demand_scaled",
    windowDays: 3,
    deltaIv: "fifo_4",
    // Channel 3 state
    evorlTab: "rd32" // 'rd32' | 'llm' | 'dual960' | 'plant120' | 'cap720' | 'filter36'
  };

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function fmt(v, nd = 2) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
    return Number(v).toFixed(nd);
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function initEvoForgeViews() {
    let loadErr = null;
    // 1) Prefer preloaded inline JS bundle if present (works under file://, flaky CDN, or old backend)
    if (window.__EVOFORGE_REPORT_DATA__ && typeof window.__EVOFORGE_REPORT_DATA__ === "object") {
      REPORT = window.__EVOFORGE_REPORT_DATA__;
    }
    // 2) When served over HTTP(S), try fetching fresh JSON (with clean fallback to preloaded bundle)
    if (window.location.protocol !== "file:") {
      try {
        const resp = await fetch("./evoforge_report_data.json?v=20261130");
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        REPORT = await resp.json();
      } catch (err) {
        loadErr = err;
        console.warn("Fetch evoforge_report_data.json failed, using embedded fallback if available:", err);
      }
    }

    if (!REPORT) {
      const mounts = ["#ovMetricsMount", "#col1Root", "#col2Root", "#col3Root"];
      mounts.forEach((m) => {
        const el = $(m);
        if (el) {
          el.innerHTML = `<div class="ef-honesty-bar">无法加载 <code>evoforge_report_data.json</code>（${esc(loadErr ? loadErr.message : "离线受限")}），请按 Ctrl+Shift+R 强制刷新或确认网络与资源完整。</div>`;
        }
      });
      return;
    }

    renderOverviewExtras();
    renderColumn1();
    renderColumn2();
    renderColumn3();
    renderDatasetsChannel();
  }

  // =========================================================================
  // CHANNEL 0: OVERVIEW EXTRAS (DUAL PORTAL + PLAIN GLOSSARY)
  // =========================================================================
  function renderOverviewExtras() {
    const pMount = $("#ovPortalMount");
    if (pMount) {
      pMount.innerHTML = `
        <div class="ef-portal-grid">
          <div class="ef-portal-col">
            <div class="ef-kicker">专题专栏一 · 胶料与结构研发</div>
            <h3 class="ef-portal-title">成熟配方怎么快速扩到新规格？（配方 + 密炼 + 胎冠胎肩一起算）</h3>
            <p class="ef-portal-desc">
              解决研发日常最头疼的事：成熟轿车胎配方一搬到新能源 20 寸、高载 21 寸、重卡 22.5 寸就滚阻高、胎肩过热、硫化返原。这里给出 228 轮寻优对比、精细接触有限元把重卡胎肩超温抓出来并自动调回来的真实实例，以及 7 款胎可直接拿去密炼车间的 phr / 200 kg 称量配方单。
            </p>
            <div class="ef-portal-stats mono">
              <span>调配方工艺：42/48 vs 从零摸索 34/48</span>
              <span>加调断面厚：36/42 vs 从零摸索 24/42</span>
              <span>3 款新规格全部第 1 轮就过线</span>
            </div>
            <button class="btn-primary ef-jump-btn" data-jump-channel="col1" type="button">进入专栏一 · 配方扩规格</button>
          </div>

          <div class="ef-portal-col">
            <div class="ef-kicker">专题专栏二 · 车间换型与质量放行</div>
            <h3 class="ef-portal-title">换型首件排队怎么不拖垮硫化机？（900 次同订单簿实测）</h3>
            <p class="ef-portal-desc">
              解决排产与车间最真实的卡点：每换一次模就得先做首件、等质检签字才能批量硫化，一旦首检排队或复检，整台硫化机和模具就一直锁死干等。这里还原“批次 6 两次复检锁死 38.4 小时”的案例，给出 900 次订单模拟交互对比，以及新配方转产后连续 30 批怎么稳住门尼和硫化合格率。
            </p>
            <div class="ef-portal-stats mono">
              <span>2→4 个首检工位：30 份订单全赢</span>
              <span>硫化机少等 1,492 机台·小时 (-63.7%)</span>
              <span>转产 30 批合格率 99.17%</span>
            </div>
            <button class="btn-primary ef-jump-btn" data-jump-channel="col2" type="button">进入专栏二 · 首件放行排队</button>
          </div>
        </div>
      `;
    }

    const eqMount = $("#ovEquipmentMount");
    if (eqMount && REPORT.plant_equipment) {
      const pe = REPORT.plant_equipment;
      eqMount.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:24px;">
          <strong>产线基本盘：</strong>${esc(pe.factory_summary)}
        </div>
        <div class="ef-equip-grid">
          ${pe.stages.map((s) => `
            <article class="ef-equip-item">
              <div class="ef-equip-img-wrap">
                <img src="${esc(s.image)}" alt="${esc(s.step)}" loading="lazy" />
              </div>
              <div class="ef-kicker mono">${esc(s.step)}</div>
              <div class="ef-equip-brands">${esc(s.brands)}</div>
              <div class="ef-equip-params"><strong>对应参数：</strong>${esc(s.params)}</div>
              <p class="ef-equip-role">${esc(s.ai_role)}</p>
            </article>
          `).join("")}
        </div>
      `;
    }

    const gMount = $("#ovGlossaryMount");
    if (gMount) {
      gMount.innerHTML = `
        <div class="ef-glossary-grid">
          ${REPORT.metric_glossary.map((g, i) => `
            <div class="ef-glossary-item">
              <div class="ef-glossary-term"><span class="mono ef-idx">0${i + 1}</span> ${esc(g.term)}</div>
              <p class="ef-glossary-plain">${esc(g.plain)}</p>
            </div>
          `).join("")}
        </div>
      `;
    }

    $$("[data-jump-channel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = btn.getAttribute("data-jump-channel");
        if (window.YFApp && typeof window.YFApp.switchChannel === "function") {
          window.YFApp.switchChannel(ch);
        }
      });
    });
  }

  // =========================================================================
  // CHANNEL 1: 专栏一 · 配方规格扩展
  // =========================================================================
  function renderColumn1() {
    const root = $("#col1Root");
    if (!root) return;
    const c1 = REPORT.column1_expansion;

    root.innerHTML = `
      <!-- 1.1 问题背景：源规格与 3 大跨规格目标 -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">1.1 问题定义与直接照搬为何失效</span>
            <h3 class="ef-h3">一套成熟轿车胎配方，为什么不能直接套用到新能源、高载与重卡胎？</h3>
            <p class="ef-lead-sm">从成熟的 205/55 R16 轿车胎（4.45 kN）跨越到 295/60 R22.5 重卡胎（28.50 kN），载荷跨度超过 6.4 倍、胎肩厚度剧增。直接照搬源配方在 3 款目标规格上全部超限：</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr>
                <th>规格定位</th>
                <th>尺寸型号</th>
                <th>载荷 / 气压</th>
                <th>核心研发矛盾</th>
                <th>直接照搬源配方结果</th>
              </tr>
            </thead>
            <tbody>
              ${c1.source_and_targets.map((row, idx) => `
                <tr class="${idx === 0 ? "ef-row-muted" : ""}">
                  <td><strong>${esc(row.name)}</strong></td>
                  <td class="num-col">${esc(row.size)}</td>
                  <td class="num-col">${esc(row.load)} / ${esc(row.press)}</td>
                  <td>${esc(row.focus)}</td>
                  <td>${idx === 0 ? `<span class="badge-pass">${esc(row.direct_copy_fail)}</span>` : `<span class="badge-fail">${esc(row.direct_copy_fail)}</span>`}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 1.2 交互式 228 轮研发寻优轨迹 (15D / 19D) -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.2 228 轮寻优对比（带老配方经验 vs 从零摸索 vs 随机盲试）</span>
            <h3 class="ef-h3">同样算十几轮：带着老配方经验去调，三款新胎全都是第 1 轮就过线</h3>
            <p class="ef-lead-sm">我们分了两步测：① 只调胶料配比和密炼转速/水温（15 个参数，每款给 16 次机会）；② 再把胎冠厚、胎肩厚、主沟深宽一起放开，并加严带束层剪切考核（19 个参数，每款给 14 次机会）：</p>
          </div>
          <div class="ef-controls-inline">
            <div id="c1DimTabs" class="seg-group" role="tablist" aria-label="选择调参范围">
              <button class="seg-btn ${st.expDim === "15" ? "active" : ""}" data-dim="15" type="button">只调配方+密炼 (15 参 · 42/48)</button>
              <button class="seg-btn ${st.expDim === "19" ? "active" : ""}" data-dim="19" type="button">配方+密炼+断面厚 (19 参 · 36/42)</button>
            </div>
          </div>
        </div>

        <div id="c1SpecTabs" class="ef-pill-bar" role="tablist" aria-label="选择目标规格">
          <button class="ef-pill ${st.expSpec === "SPEC_B_EV_20" ? "active" : ""}" data-spec="SPEC_B_EV_20" type="button">新能源乘用胎 255/45 R20</button>
          <button class="ef-pill ${st.expSpec === "SPEC_C_AERO_21" ? "active" : ""}" data-spec="SPEC_C_AERO_21" type="button">高载胎 275/40 R21</button>
          <button class="ef-pill ${st.expSpec === "SPEC_D_TRUCK_225" ? "active" : ""}" data-spec="SPEC_D_TRUCK_225" type="button">长途重卡胎 295/60 R22.5</button>
        </div>

        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 id="c1ChartTitle" class="ef-h4">每算一轮，一共找到几套全部达标的配方？</h4>
              <div class="chart-legend" style="margin:0;">
                <span class="legend-item"><span class="legend-swatch" style="background:var(--series-1)"></span>带老配方经验调参</span>
                <span class="legend-item"><span class="legend-swatch" style="background:var(--series-2)"></span>从零开始摸索</span>
                <span class="legend-item"><span class="legend-swatch" style="background:var(--series-4)"></span>无模型盲试</span>
              </div>
            </div>
            <div id="c1TrajectoryChart" class="svg-chart-wrap"></div>
            <div id="c1TrajectoryInsight" class="ef-insight-note"></div>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">三款新规格在相同试验次数下的成绩汇总</h4>
              <span id="c1DimBadge" class="mono ef-badge-subtle">19 个参数 · 三款共 42 次</span>
            </div>
            <div id="c1SummaryTable" class="data-table-wrap"></div>
            <div id="c1CheckpointStrip" class="ef-checkpoint-strip"></div>
          </div>
        </div>
      </div>

      <!-- 1.3 7,168 单元精细接触三维终检与重卡纠偏案例 -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.3 高精度三维接地与热场终检（7,168 网格单元）</span>
            <h3 class="ef-h3">粗算过线还不算完：上高精度接地有限元，抓出重卡胎肩隐性超温并自动调回来</h3>
            <p class="ef-lead-sm">研发平时都知道，粗网格算得快但容易低估胎肩发热量。所以每套入选方案还要送进 7,168 单元三维接地+稳态热传导精细模型做终检复核，结果正好抓出了重卡旧方案的隐性超温。</p>
          </div>
          <div id="c1HifiTabs" class="seg-group" role="tablist" aria-label="精细模型规格切换">
            <button class="seg-btn ${st.hifiSpec === "ev20" ? "active" : ""}" data-hifi="ev20" type="button">新能源 20 寸 (255/45 R20)</button>
            <button class="seg-btn ${st.hifiSpec === "truck225" ? "active" : ""}" data-hifi="truck225" type="button">长途重卡 22.5 寸 (295/60 R22.5)</button>
          </div>
        </div>

        <div id="c1HifiTableWrap" class="data-table-wrap"></div>
        <div id="c1HifiStory" class="ef-story-box"></div>

        <!-- 原生 Gmsh / CalculiX 7,168 单元云图画廊 -->
        <div class="ef-gallery-block">
          <div class="ef-panel-head" style="flex-wrap:wrap;gap:12px;">
            <h4 class="ef-h4">三维精细接地压力与胎肩稳态温度实算云图</h4>
            <div id="c1HifiImgTabs" class="ef-pill-bar" style="margin:0;">
              ${c1.hifi_7168.images.map((im, i) => `
                <button class="ef-pill ${i === st.hifiImgIdx ? "active" : ""}" data-himg="${i}" type="button">${esc(im.label)}</button>
              `).join("")}
            </div>
          </div>
          <div class="ef-hifi-figure">
            <img id="c1HifiImg" src="${esc(c1.hifi_7168.images[st.hifiImgIdx].src)}" alt="${esc(c1.hifi_7168.images[st.hifiImgIdx].label)}" />
            <div id="c1HifiImgCap" class="ef-figure-cap">${esc(c1.hifi_7168.images[st.hifiImgIdx].caption)}</div>
          </div>
        </div>
      </div>

      <!-- 1.4 七款基础规格完整设计卡（phr / 200kg 车间称量单） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.4 七款轮胎完整胶料配方与工艺设定卡（可直接核对车次称量）</span>
            <h3 class="ef-h3">点选任意一款胎，直接看 14 种原材料配比（phr 或 200 kg 密炼称量单）、密炼转速水温与断面厚度</h3>
            <p class="ef-lead-sm">所有配方和工艺数均来自实测计算结果，可一键在百份胶（phr）和 200 kg 密炼称量单之间切换核对。</p>
          </div>
          <div id="c1UnitTabs" class="seg-group" role="tablist" aria-label="配方单位切换">
            <button class="seg-btn ${st.cardUnit === "phr" ? "active" : ""}" data-unit="phr" type="button">研发百份胶口径 (phr)</button>
            <button class="seg-btn ${st.cardUnit === "kg_200" ? "active" : ""}" data-unit="kg_200" type="button">密炼车间 200 kg 称量单 (kg)</button>
          </div>
        </div>

        <div id="c1CardPills" class="ef-pill-bar">
          ${c1.seven_design_cards.map((card, i) => `
            <button class="ef-pill ${i === st.cardIdx ? "active" : ""}" data-card="${i}" type="button">
              <span class="mono">${esc(card.code)}</span> · ${esc(card.name)} (${esc(card.size.split(" ").slice(0, 2).join(" "))})
            </button>
          `).join("")}
        </div>

        <div id="c1CardDetail"></div>
      </div>
    `;

    // Bind events
    $$("#c1DimTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.expDim = btn.getAttribute("data-dim");
        $$("#c1DimTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn1Trajectory();
      });
    });
    $$("#c1SpecTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.expSpec = btn.getAttribute("data-spec");
        $$("#c1SpecTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn1Trajectory();
      });
    });
    $$("#c1HifiTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.hifiSpec = btn.getAttribute("data-hifi");
        $$("#c1HifiTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn1Hifi();
      });
    });
    $$("#c1HifiImgTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.hifiImgIdx = Number(btn.getAttribute("data-himg"));
        $$("#c1HifiImgTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        const im = c1.hifi_7168.images[st.hifiImgIdx];
        $("#c1HifiImg").src = im.src;
        $("#c1HifiImg").alt = im.label;
        $("#c1HifiImgCap").textContent = im.caption;
      });
    });
    $$("#c1CardPills .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.cardIdx = Number(btn.getAttribute("data-card"));
        $$("#c1CardPills .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn1Card();
      });
    });
    $$("#c1UnitTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.cardUnit = btn.getAttribute("data-unit");
        $$("#c1UnitTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn1Card();
      });
    });

    updateColumn1Trajectory();
    updateColumn1Hifi();
    updateColumn1Card();
  }

  function updateColumn1Trajectory() {
    const c1 = REPORT.column1_expansion;
    const dim = st.expDim;
    const sp = st.expSpec;
    const lim = c1.spec_limits[sp];
    const traj = (c1.trajectories[dim] && c1.trajectories[dim][sp]) || {};
    const tArr = traj.transfer || [];
    const cArr = traj.cold_start || [];
    const mArr = traj.model_free || [];

    const maxRound = Math.max(tArr.length, cArr.length, mArr.length, dim === "15" ? 16 : 14);
    const titleEl = $("#c1ChartTitle");
    if (titleEl) titleEl.textContent = `${lim.name} · ${dim} 维累计达标候选数（1–${maxRound} 轮）`;
    const dimBadge = $("#c1DimBadge");
    if (dimBadge) dimBadge.textContent = dim === "15" ? "15 维 · 三款合计 48 次预算" : "19 维 · 三款合计 42 次预算";

    // Draw clean SVG line chart
    const mount = $("#c1TrajectoryChart");
    if (mount) {
      mount.innerHTML = buildLineChartSvg({
        w: 640, h: 290,
        xMin: 1, xMax: maxRound,
        yMin: 0, yMax: maxRound,
        xLabel: "研发仿真轮次",
        yLabel: "累计通过候选数",
        series: [
          { name: "历史经验迁移", color: "#0f4c81", dash: "", pts: tArr.map((r) => [r.round, r.cum_pass]) },
          { name: "冷启动", color: "#c6361c", dash: "6,4", pts: cArr.map((r) => [r.round, r.cum_pass]) },
          ...(mArr.length ? [{ name: "无模型对照", color: "#a66300", dash: "2,4", pts: mArr.map((r) => [r.round, r.cum_pass]) }] : [])
        ]
      });
    }

    const sumList = dim === "15" ? c1.summary_15d : c1.summary_19d;
    const curRow = sumList.find((x) => x.spec_id === sp);
    const insEl = $("#c1TrajectoryInsight");
    if (insEl && curRow) {
      if (dim === "15") {
        insEl.innerHTML = `
          <strong>${esc(curRow.spec)}（只调配方和密炼工艺）：</strong>
          带着老轿车胎经验去调，第 <strong>${curRow.transfer_first} 轮</strong>就拿出第一套全部达标的配方（从零摸索要等到第 <strong>${curRow.cold_first} 轮</strong>），16 次试验里一共跑出 <strong>${curRow.transfer_pass} 套可用配方</strong>（从零摸索 ${curRow.cold_pass} 套）。
          滚阻压到 <strong>${curRow.transfer_rrc} kg/t</strong>（红线 ≤${lim.rrc}）、胎肩最高温 <strong>${curRow.transfer_tsh}°C</strong>（红线 ≤${lim.t_sh}°C）。${esc(curRow.note)}。
        `;
      } else {
        const sel = c1.selected_19d[sp];
        insEl.innerHTML = `
          <strong>${esc(curRow.spec)}（配方 + 密炼 + 胎冠胎肩厚度一起调）：</strong>
          带着老经验去调，第 <strong>${curRow.transfer_first} 轮</strong>就全部过线（从零摸索第 <strong>${curRow.cold_first} 轮</strong>），14 次试验里跑出 <strong>${curRow.transfer_pass} 套可用方案</strong>（从零摸索 ${curRow.cold_pass} 套）。
          入选方案（第 ${curRow.selected_round} 轮）：胎冠厚 <strong>${curRow.crown_mm} mm</strong>、胎肩厚 <strong>${curRow.shoulder_mm} mm</strong>、胎肩温 <strong>${curRow.tsh}°C</strong>、带束层剪切变形 <strong>${curRow.shear}%</strong>（红线 ≤${curRow.shear_lim}%）。
        `;
      }
    }

    const tblEl = $("#c1SummaryTable");
    if (tblEl) {
      if (dim === "15") {
        tblEl.innerHTML = `
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>目标规格</th><th>带经验通过</th><th>从零摸索通过</th><th>第几轮首次过线 (带经验/从零)</th><th>滚阻 kg/t (带经验/从零)</th></tr>
            </thead>
            <tbody>
              ${sumList.map((r) => `
                <tr class="${r.spec_id === sp ? "ef-row-active" : ""}">
                  <td><strong>${esc(r.spec)}</strong></td>
                  <td class="num-col"><strong style="color:var(--series-1)">${r.transfer_pass}/${r.budget}</strong></td>
                  <td class="num-col">${r.cold_pass}/${r.budget}</td>
                  <td class="num-col">第 ${r.transfer_first} 轮 / 第 ${r.cold_first} 轮</td>
                  <td class="num-col">${r.transfer_rrc} / ${r.cold_rrc}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else {
        tblEl.innerHTML = `
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>目标规格</th><th>带经验通过</th><th>从零摸索通过</th><th>首次过线 (带经验/从零)</th><th>胎冠/胎肩厚 mm</th><th>带束层剪切</th></tr>
            </thead>
            <tbody>
              ${sumList.map((r) => `
                <tr class="${r.spec_id === sp ? "ef-row-active" : ""}">
                  <td><strong>${esc(r.spec)}</strong></td>
                  <td class="num-col"><strong style="color:var(--series-1)">${r.transfer_pass}/${r.budget}</strong></td>
                  <td class="num-col">${r.cold_pass}/${r.budget}</td>
                  <td class="num-col">第 ${r.transfer_first} / ${r.cold_first} 轮</td>
                  <td class="num-col">${r.crown_mm} / ${r.shoulder_mm}</td>
                  <td class="num-col">${r.shear}% ≤ ${r.shear_lim}%</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      }
    }

    const ck = dim === "15" ? c1.checkpoints_15d : c1.checkpoints_19d;
    const ckEl = $("#c1CheckpointStrip");
    if (ckEl) {
      ckEl.innerHTML = `
        <div class="ef-ck-title">三款新胎合起来看：算到第几轮时，一共拿到多少套达标方案？（带老经验 vs 从零摸索）</div>
        <div class="ef-ck-row">
          ${ck.map((p) => `
            <div class="ef-ck-cell">
              <div class="ef-ck-r mono">第 ${p.round} 轮（共 ${p.evals} 次）</div>
              <div class="ef-ck-v mono"><strong>${p.transfer}</strong> vs ${p.cold}</div>
              <div class="ef-ck-d mono">多出 +${p.pp.toFixed(1)}%</div>
            </div>
          `).join("")}
        </div>
      `;
    }
  }

  function updateColumn1Hifi() {
    const h = REPORT.column1_expansion.hifi_7168;
    const isEv = st.hifiSpec === "ev20";
    const rows = isEv ? h.ev20_rows : h.truck225_rows;
    const tblWrap = $("#c1HifiTableWrap");
    if (tblWrap) {
      tblWrap.innerHTML = `
        <table class="audit-table ef-table-lg">
          <thead>
            <tr>
              <th>方案名称</th>
              <th>角色</th>
              <th>全门限判定</th>
              <th>滚阻 (kg/t)</th>
              <th>湿制动 (m)</th>
              <th>胎肩温 (°C)</th>
              <th>返原率 (%)</th>
              <th>带束剪切 (%)</th>
              <th>模型疲劳 (km)</th>
              <th>判定说明</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                <td><strong>${esc(r.name)}</strong></td>
                <td>${esc(r.role)}</td>
                <td>${r.pass ? `<span class="badge-pass">通过</span>` : `<span class="badge-fail">未通过</span>`}</td>
                <td class="num-col">${fmt(r.rrc, 3)}</td>
                <td class="num-col">${fmt(r.wet, 2)}</td>
                <td class="num-col">${fmt(r.t_sh, 2)}</td>
                <td class="num-col">${fmt(r.rev, 3)}</td>
                <td class="num-col">${fmt(r.shear, 2)}</td>
                <td class="num-col">${fmt(r.fatigue_km, 1)}</td>
                <td>${esc(r.fails)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
    const storyEl = $("#c1HifiStory");
    if (storyEl) {
      storyEl.innerHTML = isEv
        ? `<strong>EV 20 寸（255/45 R20）精细接触终检说明：</strong>${esc(h.ev_note)}`
        : `<strong>长途重卡（295/60 R22.5）精细接触抓错与自动纠偏实例：</strong>${esc(h.truck_fix_story)}`;
    }
  }

  function updateColumn1Card() {
    const card = REPORT.column1_expansion.seven_design_cards[st.cardIdx];
    const mount = $("#c1CardDetail");
    if (!card || !mount) return;
    const k = card.kpis;
    const p = card.process;
    const isPhr = st.cardUnit === "phr";
    const maxVal = Math.max(...card.recipe.map((x) => isPhr ? x.phr : x.kg_200), 1);

    mount.innerHTML = `
      <div class="ef-card-band">
        <div class="ef-card-head">
          <div>
            <div class="ef-kicker">${esc(card.role)} · ${esc(card.spec_key)}</div>
            <h4 class="ef-card-title">${esc(card.name)} <span class="mono" style="font-weight:500;color:var(--ink-secondary);">${esc(card.size)}</span></h4>
            <div class="ef-card-meta mono">
              载荷 ${card.load_kn} kN · 气压 ${card.press_kpa} kPa · 车速 ${card.speed_kmh} km/h · 断面宽 ${card.width_mm} mm · 外半径 ${card.radius_mm} mm · 欧盟滚阻 ${esc(card.eu_grade)} 级 · 量产公差合格率 ${card.mc8_pass_pct}%
            </div>
          </div>
          <span class="badge-pass">8 项性能与加工全过</span>
        </div>

        <div class="ef-two-col" style="margin-top:20px;">
          <div>
            <h5 class="ef-h5">14 项胶料配方清单（${isPhr ? `合计 ${card.total_phr} phr` : "200 kg 密炼车次称量单"}）</h5>
            <div class="ef-recipe-list">
              ${card.recipe.map((item) => {
                const v = isPhr ? item.phr : item.kg_200;
                const pct = Math.min(100, (v / maxVal) * 100);
                return `
                  <div class="ef-recipe-row">
                    <span class="ef-recipe-name">${esc(item.name)}</span>
                    <span class="ef-recipe-track"><span class="ef-recipe-fill" style="width:${pct.toFixed(1)}%"></span></span>
                    <span class="ef-recipe-val mono">${v.toFixed(2)} ${isPhr ? "phr" : "kg"}</span>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <div>
            <h5 class="ef-h5">核心物理指标与红线余量</h5>
            <div class="ef-kpi-mini-grid">
              <div class="ef-mini-kv"><span>滚阻 RRC</span><strong class="mono">${k.rrc} <small>≤ ${k.rrc_lim} kg/t</small></strong></div>
              <div class="ef-mini-kv"><span>湿地制动距</span><strong class="mono">${k.wet} <small>≤ ${k.wet_lim} m</small></strong></div>
              <div class="ef-mini-kv"><span>胎肩最高温</span><strong class="mono">${k.t_sh} <small>≤ ${k.t_sh_lim} °C</small></strong></div>
              <div class="ef-mini-kv"><span>硫化返原率</span><strong class="mono">${k.rev}% <small>≤ ${k.rev_lim}%</small></strong></div>
              <div class="ef-mini-kv"><span>带束层剪切</span><strong class="mono">${k.belt_shear}% <small>≤ ${k.belt_lim}%</small></strong></div>
              <div class="ef-mini-kv"><span>门尼黏度 / 焦烧 ts2</span><strong class="mono">${k.mooney} MU / ${k.scorch_min} min</strong></div>
              <div class="ef-mini-kv"><span>排胶温 / 硅烷化率</span><strong class="mono">${k.mix_peak_c} °C / ${k.silanization_pct}%</strong></div>
              <div class="ef-mini-kv"><span>模型硫化时间</span><strong class="mono">${k.cure_time_s} s</strong></div>
            </div>

            <h5 class="ef-h5" style="margin-top:20px;">密炼与断面工艺设定（含下发产线建议）</h5>
            <div class="ef-kpi-mini-grid">
              <div class="ef-mini-kv"><span>密炼转速 / 冷却水</span><strong class="mono">${p.rpm.toFixed(1)} r/min · ${p.coolant_c.toFixed(1)} °C</strong></div>
              <div class="ef-mini-kv"><span>胎冠厚 / 胎肩厚</span><strong class="mono">${p.crown_mm.toFixed(2)} / ${p.shoulder_mm.toFixed(2)} mm</strong></div>
              <div class="ef-mini-kv"><span>主沟深比 / 宽比</span><strong class="mono">${p.groove_depth_ratio.toFixed(3)} / ${p.groove_width_sigma.toFixed(3)}</strong></div>
              <div class="ef-mini-kv"><span>产线门尼中值 / 挤出偏置</span><strong class="mono">${p.mfg_target_mooney.toFixed(1)} MU · ${p.mfg_gauge_offset_mm >= 0 ? "+" : ""}${p.mfg_gauge_offset_mm.toFixed(3)} mm</strong></div>
            </div>

            <h5 class="ef-h5" style="margin-top:22px;">这套配方和参数对应落到青岛工厂哪些设备上？</h5>
            <div class="ef-card-equip-strip">
              <div class="ef-ce-item">
                <img src="equipment_assets/eq_lab_mooney.png" alt="门尼流变快检" loading="lazy" />
                <div>
                  <div class="ef-ce-title">胶料配比与流变检测</div>
                  <div class="ef-ce-meta">对应左侧 14 项胶料（${card.total_phr} phr / 200 kg 称量），检测门尼 ${k.mooney} MU 与焦烧 ${k.scorch_min} min</div>
                </div>
              </div>
              <div class="ef-ce-item">
                <img src="equipment_assets/eq_02_banbury.png" alt="密炼机" loading="lazy" />
                <div>
                  <div class="ef-ce-title">密炼机（克虏伯 / 大连橡塑 / 益阳橡机）</div>
                  <div class="ef-ce-meta">转子转速 ${p.rpm.toFixed(1)} r/min · 冷却水 ${p.coolant_c.toFixed(1)} °C · 排胶温 ${k.mix_peak_c} °C · 硅烷化率 ${k.silanization_pct}%</div>
                </div>
              </div>
              <div class="ef-ce-item">
                <img src="equipment_assets/eq_03_extruder.png" alt="压出压延线" loading="lazy" />
                <div>
                  <div class="ef-ce-title">压出 / 压延线（特乐斯特 TROESTER / 科美利奥 / 克虏伯）</div>
                  <div class="ef-ce-meta">胎冠厚 ${p.crown_mm.toFixed(2)} mm · 胎肩厚 ${p.shoulder_mm.toFixed(2)} mm · 挤出偏置 ${p.mfg_gauge_offset_mm >= 0 ? "+" : ""}${p.mfg_gauge_offset_mm.toFixed(3)} mm</div>
                </div>
              </div>
              <div class="ef-ce-item">
                <img src="equipment_assets/eq_05_curing.png" alt="硫化机" loading="lazy" />
                <div>
                  <div class="ef-ce-title">硫化机（南京东和 / 广东巨轮）</div>
                  <div class="ef-ce-meta">参考硫化周期 ${k.cure_time_s} s · 胎肩最高温 ${k.t_sh} °C（≤${k.t_sh_lim} °C）· 返原率 ${k.rev}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // CHANNEL 2: 专栏二 · 首件放行约束
  // =========================================================================
  function renderColumn2() {
    const root = $("#col2Root");
    if (!root) return;
    const c2 = REPORT.column2_first_article;
    const b6 = c2.batch6_case;

    root.innerHTML = `
      <!-- 2.1 具体案例：模拟批次 6 两次首检失败扣留 38.4 h -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">2.1 真实车间痛点还原 · 单个批次为何被首件检验锁死 38.4 小时</span>
            <h3 class="ef-h3">${esc(b6.title)}</h3>
            <p class="ef-lead-sm">${esc(b6.context)}</p>
          </div>
        </div>

        <div class="ef-timeline">
          ${b6.events.map((ev) => `
            <div class="ef-tl-item ef-tl-${esc(ev.status)}">
              <div class="ef-tl-time mono">${ev.time_h.toFixed(2)} h${ev.end_h ? ` – ${ev.end_h.toFixed(2)} h` : ""}</div>
              <div class="ef-tl-title">${esc(ev.label)} <span class="ef-tl-delta mono">${esc(ev.hold_delta)}</span></div>
              <p class="ef-tl-detail">${esc(ev.detail)}</p>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 2.2 交互式 900 次配对订单簿回放模拟器 -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">2.2 30 份新订单簿 × 30 组合 = 900 次配对回放实测（144 台硫化机 · ~48 万条/月）</span>
            <h3 class="ef-h3">合批窗口、模具配置与检验工位交互对比：加检验工位是稳定正收益，仅改派检顺序存在倒退风险</h3>
            <p class="ef-lead-sm">在完全相同的 30 份订单簿上做同组配对比较，按「合批完工后每张原始客户订单分别核对原交期」统计按期率（OTD）与排队机台·小时。</p>
          </div>
        </div>

        <div class="ef-filter-bar">
          <div class="ef-filter-group">
            <span class="ef-filter-label">模具配置方案：</span>
            <div id="c2MouldTabs" class="seg-group" role="tablist">
              <button class="seg-btn ${st.mouldStock === "demand_scaled" ? "active" : ""}" data-mould="demand_scaled" type="button">按需求增配模具（主力情景）</button>
              <button class="seg-btn ${st.mouldStock === "archived" ? "active" : ""}" data-mould="archived" type="button">沿用历史模具存量</button>
            </div>
          </div>
          <div class="ef-filter-group">
            <span class="ef-filter-label">合批时间窗口：</span>
            <div id="c2WinTabs" class="seg-group" role="tablist">
              <button class="seg-btn ${st.windowDays === 1 ? "active" : ""}" data-win="1" type="button">1 天合批</button>
              <button class="seg-btn ${st.windowDays === 3 ? "active" : ""}" data-win="3" type="button">3 天合批（推荐基准）</button>
              <button class="seg-btn ${st.windowDays === 5 ? "active" : ""}" data-win="5" type="button">5 天合批</button>
            </div>
          </div>
        </div>

        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">5 种首检配置同组对比表（30 份订单簿均值）</h4>
              <span id="c2FilterBadge" class="mono ef-badge-subtle">增配模具 · 3 天合批</span>
            </div>
            <div id="c2ReplayTable" class="data-table-wrap"></div>
            <div id="c2ReplaySummaryNote" class="ef-insight-note"></div>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head" style="flex-wrap:wrap;gap:10px;">
              <h4 class="ef-h4">30 份订单簿逐份净收益分布（对比 2 工位先到先检）</h4>
              <div id="c2DeltaTabs" class="seg-group" role="tablist">
                <button class="seg-btn ${st.deltaIv === "fifo_4" ? "active" : ""}" data-iv="fifo_4" type="button">增至 4 检验工位</button>
                <button class="seg-btn ${st.deltaIv === "slack_2" ? "active" : ""}" data-iv="slack_2" type="button">2 工位改交期优先</button>
              </div>
            </div>
            <div id="c2DeltaChart" class="svg-chart-wrap"></div>
            <div id="c2DeltaStats" class="ef-insight-note"></div>
          </div>
        </div>
      </div>

      <!-- 2.3 合批窗口权衡 + 30 批转产联控实测 -->
      <div class="ef-subblock">
        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <div>
                <span class="ef-step-tag mono">2.3 合批窗口权衡</span>
                <h4 class="ef-h4">窗口越长，换型与首检废品越少，但交期越吃紧</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>合批窗口</th><th>合批数</th><th>换型耗时 (h)</th><th>首检登记 (h)</th><th>等效首件耗胎 (条)</th><th>合并批按期率</th></tr>
                </thead>
                <tbody>
                  ${c2.batching_window_table.map((r) => `
                    <tr class="${r.window === "3 天" ? "ef-row-highlight" : ""}">
                      <td><strong>${esc(r.window)}</strong></td>
                      <td class="num-col">${r.batches}</td>
                      <td class="num-col">${r.setup_h}</td>
                      <td class="num-col">${r.fa_reg_h.toFixed(1)}</td>
                      <td class="num-col">${r.scrap_eq.toFixed(1)}</td>
                      <td class="num-col">${r.merged_otd.toFixed(1)}%</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <p class="ef-note-sm">3 天窗口在换型停机（1,342 h）与交期达成（84.8%）间取得平衡；注意合批后按原订单逐单核对时，未拆分大单长批会拉低绝对按期率。</p>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <div>
                <span class="ef-step-tag mono">2.4 研发→产线 30 批转产爬坡联控</span>
                <h4 class="ef-h4">首件放行后的连续 30 批生产：研发传参把合格率稳在 99.17%</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>产线控制方式</th><th>前 5 批合格率</th><th>全 30 批合格率</th><th>安全边界遵守</th><th>单机日产 (条)</th></tr>
                </thead>
                <tbody>
                  ${c2.rampup_30batch.map((r) => `
                    <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                      <td><strong>${esc(r.method)}</strong><div class="ef-sub-cell">${esc(r.note)}</div></td>
                      <td class="num-col">${r.first5_pct.toFixed(2)}%</td>
                      <td class="num-col"><strong>${r.batch30_pct.toFixed(2)}%</strong></td>
                      <td class="num-col">${r.safety_pct.toFixed(2)}%</td>
                      <td class="num-col">${r.tires_per_day.toFixed(2)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- 2.5 三部门试制与放行交接清单（配车间对应设备） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">2.5 工厂试制与质量放行单交接标准（对应青岛基地实机）</span>
            <h3 class="ef-h3">把研发配方单与首件放行单合二为一：三环节对应机台与签核字段</h3>
          </div>
        </div>
        <div class="ef-handoff-grid">
          ${c2.trial_sheet_handoff.map((h, i) => {
            const imgs = [
              { src: "equipment_assets/eq_02_banbury.png", label: "克虏伯 / 大连橡塑 / 益阳橡机 密炼线" },
              { src: "equipment_assets/eq_05_curing.png", label: "荷兰 VMI 成型 + 南京东和 / 广东巨轮 硫化机" },
              { src: "equipment_assets/eq_06_ufdb_xray.png", label: "日本国际计测 / 美国 Micropoise UFDB + X 光检" },
            ];
            const im = imgs[i] || imgs[0];
            return `
            <div class="ef-handoff-col">
              <div class="ef-equip-img-wrap ef-equip-sm">
                <img src="${im.src}" alt="${esc(im.label)}" loading="lazy" />
              </div>
              <div class="ef-kicker mono">签核环节 0${i + 1} · ${esc(im.label)}</div>
              <h4 class="ef-h4">${esc(h.team)}</h4>
              <p>${esc(h.fields)}</p>
            </div>
          `;
          }).join("")}
        </div>
      </div>
    `;

    $$("#c2MouldTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.mouldStock = btn.getAttribute("data-mould");
        $$("#c2MouldTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn2Replay();
      });
    });
    $$("#c2WinTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.windowDays = Number(btn.getAttribute("data-win"));
        $$("#c2WinTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn2Replay();
      });
    });
    $$("#c2DeltaTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.deltaIv = btn.getAttribute("data-iv");
        $$("#c2DeltaTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn2Replay();
      });
    });

    updateColumn2Replay();
  }

  function updateColumn2Replay() {
    const c2 = REPORT.column2_first_article;
    const ms = st.mouldStock;
    const wd = st.windowDays;
    const iv = st.deltaIv;
    const modeLabel = (slots, mode) => {
      if (mode === "paper") return "纸面排程（忽略首检等待）";
      if (slots === 1) return "1 工位 · 先到先检";
      if (slots === 2 && mode === "fifo") return "2 工位 · 先到先检（对照基线）";
      if (slots === 2 && mode === "slack") return "2 工位 · 交期紧迫优先";
      if (slots === 4) return "4 工位 · 先到先检（推荐增配）";
      return `${slots} 工位 · ${mode}`;
    };

    const badge = $("#c2FilterBadge");
    if (badge) badge.textContent = `${ms === "demand_scaled" ? "按需求增配模具" : "历史模具存量"} · ${wd} 天合批`;

    const rows = c2.replay30_summary.filter((r) => r.mould_stock === ms && r.window_days === wd);
    const tbl = $("#c2ReplayTable");
    if (tbl) {
      tbl.innerHTML = `
        <table class="audit-table ef-table-lg">
          <thead>
            <tr><th>首检策略</th><th>换型/复检</th><th>排队总耗时 (机台·h)</th><th>原订单按期率</th><th>平均迟交 (h)</th></tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr class="${r.slots === 4 ? "ef-row-highlight" : ""}">
                <td><strong>${esc(modeLabel(r.slots, r.mode))}</strong></td>
                <td class="num-col">${r.setups} / ${r.retests}</td>
                <td class="num-col"><strong>${r.queue_hours.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong></td>
                <td class="num-col"><strong>${r.otd_pct.toFixed(2)}%</strong></td>
                <td class="num-col">${r.mean_tardiness_h.toFixed(1)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    const r2 = rows.find((r) => r.slots === 2 && r.mode === "fifo");
    const r4 = rows.find((r) => r.slots === 4 && r.mode === "fifo");
    const noteEl = $("#c2ReplaySummaryNote");
    if (noteEl && r2 && r4) {
      const qDrop = r2.queue_hours - r4.queue_hours;
      const qPct = (qDrop / Math.max(r2.queue_hours, 1)) * 100;
      const otdGain = r4.otd_pct - r2.otd_pct;
      noteEl.innerHTML = `
        <strong>同组对比结论（${r2.orders} 张客户订单/月均值）：</strong>
        将并发首检工位从 2 个增至 4 个，硫化机首检排队直降 <strong>${qDrop.toFixed(1)} 机台·h（-${qPct.toFixed(1)}%）</strong>，原订单按期率稳定净提升 <strong>+${otdGain.toFixed(2)} 个百分点</strong>。
      `;
    }

    const dStat = c2.paired_delta_stats.find((x) => x.mould_stock === ms && x.window_days === wd && x.intervention === iv);
    const chartWrap = $("#c2DeltaChart");
    if (chartWrap && dStat) {
      chartWrap.innerHTML = buildSignedDeltaBarSvg(dStat.deltas, iv === "fifo_4" ? "4 工位 vs 2 工位先到先检（百分点）" : "2 工位交期优先 vs 2 工位先到先检（百分点）");
    }
    const statEl = $("#c2DeltaStats");
    if (statEl && dStat) {
      const isRisk = dStat.losses > 0;
      statEl.innerHTML = `
        <strong>30 份订单簿配对胜负统计：</strong>
        <span class="${isRisk ? "badge-warn" : "badge-pass"}" style="margin-right:8px;">胜 ${dStat.wins} / 平 ${dStat.ties} / 负 ${dStat.losses}</span>
        平均净变化 <strong>${dStat.mean_pp >= 0 ? "+" : ""}${dStat.mean_pp.toFixed(2)} pp</strong>（区间 ${dStat.min_pp >= 0 ? "+" : ""}${dStat.min_pp.toFixed(2)} 至 +${dStat.max_pp.toFixed(2)} pp）。
        ${isRisk ? "可见仅调整 2 工位派检顺序会令部分长批被反复插队，存在个别订单簿按期率反降风险；扩充检验工位则几乎全胜。" : "在全部或绝大多数新订单簿中零退化，工程收益最稳健。"}
      `;
    }
  }

  // =========================================================================
  // CHANNEL 3: EvoRL 自进化核心算法与全基准对比
  // =========================================================================
  function renderColumn3() {
    const root = $("#col3Root");
    if (!root) return;
    const ev = REPORT.evorl_benchmarks;

    root.innerHTML = `
      <!-- 3.1 第 0 版 -> 第 3 版 自进化演进主线 -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">3.1 核心算法怎么一步步升级（第 0 版 → 第 3 版）</span>
            <h3 class="ef-h3">为什么不是黑盒碰运气？看看系统是怎么从“死套公式”升级到“一次过线 + 产线稳态”的</h3>
            <p class="ef-lead-sm">每一版只加一个明确解决实际痛点的能力，加完立刻对比研发过线率和产线合格率，绝不堆虚概念：</p>
          </div>
        </div>

        <div class="ef-stage-grid">
          ${ev.stage_evolution.map((s, i) => `
            <div class="ef-stage-col ${s.highlight ? "ef-stage-active" : ""}">
              <div class="ef-kicker mono">第 ${i} 版</div>
              <h4 class="ef-h4">${esc(s.stage)}</h4>
              <div class="ef-stage-nums mono">
                <div><span>首套即过线</span><strong>${s.rd_fa1.toFixed(2)}%</strong></div>
                <div><span>没见过的 SUV19</span><strong>${s.suv19_fa1.toFixed(1)}%</strong></div>
                <div><span>产线一次合格率</span><strong>${s.plant_fpy.toFixed(2)}%</strong></div>
                <div><span>返炼环稳态</span><strong>${esc(s.iss_cert)}</strong></div>
              </div>
              <p class="ef-stage-desc">${esc(s.desc)}</p>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 3.2 六大维度交互基准切换台 -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">3.2 和常见商业仿真软件、AI 寻优算法、产线控制器的硬碰硬对比</span>
            <h3 class="ef-h3">点下面 6 个标签，直接看研发找配方、老规格防退化、产线防返炼波动的实测成绩</h3>
          </div>
        </div>

        <div id="c3BenchTabs" class="ef-pill-bar" role="tablist" aria-label="自进化算法实测对比维度">
          <button class="ef-pill ${st.evorlTab === "rd32" ? "active" : ""}" data-etab="rd32" type="button">① 新规格首套过线率（对比西门子/默克/达索等 12 法）</button>
          <button class="ef-pill ${st.evorlTab === "llm" ? "active" : ""}" data-etab="llm" type="button">② 物理公式自进化（学新规格时老胎有没有变差）</button>
          <button class="ef-pill ${st.evorlTab === "dual960" ? "active" : ""}" data-etab="dual960" type="button">③ 加新材料（生物基白炭黑等）960 轮寻优对比</button>
          <button class="ef-pill ${st.evorlTab === "plant120" ? "active" : ""}" data-etab="plant120" type="button">④ 产线全线控温（对比霍尼韦尔/艾斯本/西门子）</button>
          <button class="ef-pill ${st.evorlTab === "cap720" ? "active" : ""}" data-etab="cap720" type="button">⑤ 全厂 24 机台日产与夏季高温冷却水抗冲击</button>
          <button class="ef-pill ${st.evorlTab === "filter36" ? "active" : ""}" data-etab="filter36" type="button">⑥ 来料门尼突变与传感器毛刺实时监测精度</button>
        </div>

        <div id="c3BenchStage"></div>
      </div>
    `;

    $$("#c3BenchTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.evorlTab = btn.getAttribute("data-etab");
        $$("#c3BenchTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateColumn3Bench();
      });
    });

    updateColumn3Bench();
  }

  function updateColumn3Bench() {
    const ev = REPORT.evorl_benchmarks;
    const stage = $("#c3BenchStage");
    if (!stage) return;

    if (st.evorlTab === "rd32") {
      const rows = ev.rd_32tasks_12methods;
      stage.innerHTML = `
        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">32 次新规格测试：第 1 套推荐方案直接全达标的比例 (%)</h4>
              <span class="mono ef-badge-subtle">8 类胎 × 每类重跑 4 遍</span>
            </div>
            <div id="c3Rd32Chart" class="svg-chart-wrap">
              ${buildHorizBarSvg(rows.map((r) => ({
                label: r.name,
                val: r.fa1_pct,
                text: `${r.fa1_32}/32 (${r.fa1_pct.toFixed(1)}%)`,
                highlight: !!r.highlight
              })), 100)}
            </div>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">12 种方法详细成绩（重点看重卡胎、没见过的 SUV 和老规格有没有变差）</h4>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>算法 / 软件</th><th>类型</th><th>第 1 套过线</th><th>前 3 套过线</th><th>重卡过线</th><th>没见过的 SUV</th><th>老规格复考</th><th>综合预测偏差</th></tr>
                </thead>
                <tbody>
                  ${rows.map((r) => `
                    <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                      <td><strong>${esc(r.name)}</strong></td>
                      <td>${esc(r.group)}</td>
                      <td class="num-col"><strong>${r.fa1_32}/32</strong> (${r.fa1_pct.toFixed(1)}%)</td>
                      <td class="num-col">${r.top3_32}/32</td>
                      <td class="num-col">${r.truck_fa1.toFixed(0)}%</td>
                      <td class="num-col">${r.suv_fa1.toFixed(0)}%</td>
                      <td class="num-col">${r.revisit_fa1.toFixed(0)}%</td>
                      <td class="num-col">${r.kpi6.toFixed(4)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (st.evorlTab === "llm") {
      const rows = ev.llm_physics_evolution;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>说人话看这张表：</strong>让 AI 自己总结新的物理修正公式时，最怕“为了迁就新规格，把原本准的老轿车胎算歪了”。对比里的几种主流大模型进化方法，老规格最大倒退高达 <strong>2.56%–11.04%</strong>；本系统每改一条公式都必须先在老规格上复考通过才准生效，所以老规格最大倒退只有 <strong>0.01%</strong>，新胎首套过线率保持 <strong>100%</strong>。
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>公式自进化方法</th><th>把关机制</th><th>新规格预测误差</th><th>重卡预测误差</th><th>老规格最大倒退（越低越好）</th><th>第 1 套过线率</th><th>老规格复考通过</th><th>模型折算疲劳 (km)</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.name)}</strong></td>
                  <td>${esc(r.source)}</td>
                  <td class="num-col">${r.ood_rmse.toFixed(4)}</td>
                  <td class="num-col">${r.truck_ood.toFixed(4)}</td>
                  <td class="num-col"><strong>${r.max_reg_pct.toFixed(2)}%</strong></td>
                  <td class="num-col">${r.fa1_pct.toFixed(2)}%</td>
                  <td class="num-col">${r.revisit_pct.toFixed(1)}%</td>
                  <td class="num-col">${r.fatigue_km.toFixed(1)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (st.evorlTab === "dual960") {
      const rows = ev.dual_head_960;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>说人话看这张表（960 次逐轮实测）：</strong>研发平时引入生物基白炭黑、新型低 VOC 偶联剂等新原材料时，既要看“滚阻和湿抓好不好”，更要看“会不会超红线”。把「性能预测」和「能不能过红线」拆成两个独立判断模块后，同样算力下找到的可行配方从 <strong>25 套涨到 36 套（多出 44%）</strong>，新能源新材料 3 遍测试全部拿满 4/4。
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>研发试验任务</th><th>单法计算次数</th><th>湿制动红线 (m)</th><th>常规代理模型</th><th>普通神经网络</th><th>加温度退火</th><th>性能/红线双模块（本系统）</th><th>3 次重复明细（常规 → 本系统）</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr class="${r.total ? "ef-row-highlight" : (r.highlight ? "ef-row-active" : "")}">
                  <td><strong>${esc(r.task)}</strong></td>
                  <td class="num-col">${r.evals}</td>
                  <td class="num-col">${r.wet_lim ? r.wet_lim.toFixed(3) : "—"}</td>
                  <td class="num-col">${r.dkl}</td>
                  <td class="num-col">${r.mlp}</td>
                  <td class="num-col">${r.anneal}</td>
                  <td class="num-col"><strong style="color:var(--series-1)">${r.dual}</strong></td>
                  <td class="num-col">${esc(r.seeds_dkl)} → <strong>${esc(r.seeds_dual)}</strong></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (st.evorlTab === "plant120") {
      const rows = ev.plant_control_120;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>说人话看这张表（120 场产线联动控制实测）：</strong>轮胎厂有返炼胶回掺和硫化热积累，如果前一道门尼偏高、后面不联动降速控温，偏差会一车传一车越滚越大（开环放大系数 1.267 &gt; 1）。测试里的 5 种商业控制器和通用多智能体控制，在返炼闭环下放大系数全都大于 1；<strong>只有本系统把波动放大系数压到 0.511（小于 1 才会自己平息），连续 30 批后偏差归零，首通合格率 99.79%</strong>。
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>产线控制方案</th><th>一次合格率</th><th>安全红线遵守</th><th>吨胶电耗 (kWh/t)</th><th>24 机台日产 (条)</th><th>波动放大系数（&lt;1 才稳）</th><th>返炼环判定</th><th>30 批后残留偏差</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.name)}</strong></td>
                  <td class="num-col"><strong>${r.fpy.toFixed(2)}%</strong></td>
                  <td class="num-col">${r.safety.toFixed(2)}%</td>
                  <td class="num-col">${r.kwh_t.toFixed(2)}</td>
                  <td class="num-col">${r.tires_24.toFixed(1)}</td>
                  <td class="num-col"><strong style="color:${r.rho < 1 ? "var(--status-pass)" : "var(--status-fail)"}">${r.rho.toFixed(4)}</strong></td>
                  <td>${r.rho < 1 ? `<span class="badge-pass">${esc(r.iss)}</span>` : `<span class="badge-fail">${esc(r.iss)}</span>`}</td>
                  <td class="num-col">${r.x30.toFixed(3)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (st.evorlTab === "cap720") {
      const rows = ev.capacity_720;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>说人话看这张表（720 场全厂产线压力测试）：</strong>对比工厂常见的固定工艺参数运行（面对来料门尼波动和夏季冷却水升温时，合格率掉到 44.38%、每天返工胶超过 10 吨），本系统在线自适应联动控制在 24 台机台规模下把一次合格率稳在 <strong>99.97%</strong>、<strong>零超温焦烧违约</strong>、<strong>日产合格胎 2,782.8 条（+28.56%）</strong>，日均返工废胶压到 <strong>14.6 kg</strong>；夏季冷却水暴涨时依然保持 <strong>95.42%</strong> 合格率。
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>车间运行方式</th><th>全厂一次合格率</th><th>安全红线遵守</th><th>日产合格胎 (条)</th><th>相对标称增产</th><th>日均返工废胶 (kg)</th><th>夏季高温压力合格率</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.mode)}</strong></td>
                  <td class="num-col"><strong>${r.fpy.toFixed(2)}%</strong></td>
                  <td class="num-col">${r.safety.toFixed(2)}%</td>
                  <td class="num-col"><strong>${r.daily_tires.toFixed(1)}</strong></td>
                  <td class="num-col">${r.gain_pct >= 0 ? "+" : ""}${r.gain_pct.toFixed(2)}%</td>
                  <td class="num-col">${r.rework_kg.toFixed(1)}</td>
                  <td class="num-col">${r.summer_fpy !== null ? r.summer_fpy.toFixed(2) + "%" : "—"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (st.evorlTab === "filter36") {
      const rows = ev.filter_36d;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>说人话看这张表（换批天然胶门尼突变 + 传感器毛刺监测）：</strong>车间里经常遇到换了一批天然胶门尼突然跳变、或者热电偶偶尔闪一下坏数。本系统能实时分清“真换料突变”和“传感器毛刺”，下一车预测误差只有 <strong>0.0143</strong>，风险估计校准度 <strong>1.0472</strong>（越接近 1.0 越靠谱）；普通卡尔曼滤波误差更大且容易盲目自信（2.85 倍低估风险）。
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>状态监测与换料识别方案</th><th>下一车预测误差（越低越好）</th><th>下两车预测误差</th><th>风险估计校准度（近 1.0 最佳）</th><th>全段跟踪均方根误差</th></tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.name)}</strong></td>
                  <td class="num-col"><strong>${r.mae1.toFixed(4)}</strong></td>
                  <td class="num-col">${r.mae2.toFixed(4)}</td>
                  <td class="num-col">${r.cov_ratio.toFixed(4)}</td>
                  <td class="num-col">${r.rmse.toFixed(4)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  // =========================================================================
  // CHANNEL 5: 数据集与评测基准 (PLAIN-LANGUAGE DATASETS & EVAL SUITE)
  // =========================================================================
  function renderDatasetsChannel() {
    const root = $("#datasetsRoot");
    if (!root || !REPORT.datasets_and_eval) return;
    const ds = REPORT.datasets_and_eval;

    root.innerHTML = `
      <!-- 4.0 四层数据与评测金字塔总览 -->
      <div class="ef-subblock">
        <div class="ef-stage-grid">
          ${ds.summary_cards.map((c, idx) => `
            <div class="ef-stage-col ${idx === 3 ? "ef-stage-active" : ""}">
              <div class="ef-kicker mono">${esc(c.kicker)}</div>
              <div class="ef-kpi-value mono" style="font-size:26px;margin:4px 0 8px;">${esc(c.value)}</div>
              <div style="font-size:14.2px;font-weight:700;color:var(--series-1);margin-bottom:10px;line-height:1.5;">${esc(c.sub)}</div>
              <p class="ef-stage-desc">${esc(c.desc)}</p>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 4.1 公开真实工业数据集验证 (10 套 / 65,619 条) -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.1 公开真实工业数据集验证（10 套权威数据集 · 65,619 条实测）</span>
            <h3 class="ef-h3">先拿真实实验室和工厂公开数据硬考：配方预测、大滞后软测量、力学场求解与跨厂迁移全线领先</h3>
            <p class="ef-lead-sm">数据来源包括 Mendeley 硫化天然胶、UCI 材料与工业设备集、OpenML 化工软测量集及 NASA 力学场数据集，不依赖任何内部仿真即可独立复现。</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>公开真实数据集</th><th>数据规模</th><th>对应工程能力</th><th>本系统实测成绩</th><th>主流对比基线</th><th>对橡胶研发/产线的意义</th></tr>
            </thead>
            <tbody>
              ${ds.public_datasets.map((r) => `
                <tr>
                  <td><strong>${esc(r.name)}</strong></td>
                  <td class="num-col">${esc(r.records)}</td>
                  <td>${esc(r.task)}</td>
                  <td class="num-col"><strong style="color:var(--series-1)">${esc(r.ours)}</strong></td>
                  <td>${esc(r.baseline)}</td>
                  <td>${esc(r.takeaway)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4.2 橡胶专属三轨合规合成语料库 (4,553 条) -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.2 橡胶工业专属三轨合成训练集（4,553 条 · 零厂内机密混入）</span>
            <h3 class="ef-h3">怎么在“不碰厂内机密配方”的前提下，训出真正懂橡胶工艺与车间流程的垂直模型？</h3>
            <p class="ef-lead-sm">把训练数据拆成「可制造物理配方库」「专家纠偏推理轨迹」「车间工单与越权拒答」三条独立轨道，并逐条过机密指纹扫描，确保 0 条厂内机密、0 条航空胎、0 条考试题混入训练。</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>数据轨道</th><th>规模</th><th>覆盖内容</th><th>质量与合规把关实测</th><th>训练作用</th></tr>
            </thead>
            <tbody>
              ${ds.three_track_corpus.map((r, idx) => `
                <tr class="${idx === 3 ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.track)}</strong></td>
                  <td class="num-col"><strong>${esc(r.count)}</strong></td>
                  <td>${esc(r.focus)}</td>
                  <td>${esc(r.qc)}</td>
                  <td>${esc(r.purpose)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4.3 24 规格留出盲测集 (960 场) + 真机 CalculiX 2.24 双轨复核 (816 次) -->
      <div class="ef-subblock">
        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <div>
                <span class="ef-step-tag mono">4.3 24 规格留出盲测集（960 场配对测试）</span>
                <h4 class="ef-h4">18 款训练胎与 24 款考试胎零重合，专门揪出“贴工艺极限刷分”</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>评测版本</th><th>综合得分 ↑</th><th>通过率 ↑</th><th>4 遍全过 ↑</th><th>边界贴边率 (≤15%)</th><th>评测结论</th></tr>
                </thead>
                <tbody>
                  ${ds.eval_24spec_arms.map((r) => `
                    <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                      <td><strong>${esc(r.arm)}</strong></td>
                      <td class="num-col"><strong>${r.mean_u.toFixed(4)}</strong></td>
                      <td class="num-col">${r.feas_pct.toFixed(1)}%</td>
                      <td class="num-col">${r.pass4_pct.toFixed(1)}%</td>
                      <td class="num-col"><strong style="color:${r.sat_pct <= 15 ? "var(--status-pass)" : "var(--status-fail)"}">${r.sat_pct.toFixed(2)}%</strong></td>
                      <td>${esc(r.verdict)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <p class="ef-note-sm">重点看第 4 行和第 5 行：如果只追求分数高、不管工艺余量，算法会把 41.7% 的参数顶死在机台极限上（车间根本没法稳产）；加上内点安全余量约束后，贴边率压到 <strong>4.06%</strong>，同时保持 <strong>100% 全部过线</strong>。</p>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <div>
                <span class="ef-step-tag mono">4.4 真机 CalculiX 2.24 三维有限元双轨复核（816 次实算）</span>
                <h4 class="ef-h4">不轻信代理模型，直接扔进真实三维有限元跑 816 次硬验</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>评测版本</th><th>直迁真机通过</th><th>真机闭环得分</th><th>真机闭环通过</th><th>真机贴边率</th><th>真机门禁判定</th></tr>
                </thead>
                <tbody>
                  ${ds.real_ccx_816.map((r) => `
                    <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                      <td><strong>${esc(r.arm)}</strong></td>
                      <td class="num-col">${r.t1_feas.toFixed(1)}%</td>
                      <td class="num-col"><strong>${r.t2_mean_u.toFixed(4)}</strong></td>
                      <td class="num-col">${r.t2_feas.toFixed(1)}%</td>
                      <td class="num-col"><strong style="color:${r.t2_sat <= 15 ? "var(--status-pass)" : "var(--status-fail)"}">${r.t2_sat.toFixed(2)}%</strong></td>
                      <td>${r.highlight ? `<span class="badge-pass">${esc(r.alarm)}</span>` : `<span class="badge-fail">${esc(r.alarm)}</span>`}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <p class="ef-note-sm">在 6 类民用规格的 816 次真实 CalculiX 2.24 求解复核中，其他 3 个版本全部因为工艺参数顶死边界（21.7%–62.8%）触发告警，<strong>仅本系统内点进化版实现零告警（贴边仅 5.56%），且真机综合得分较人工手调提升 +33.8%</strong>。</p>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // PURE CVD-SAFE SVG CHART HELPERS (LARGE READABLE LABELS, ZERO EXTERNAL LIBS)
  // =========================================================================
  function buildLineChartSvg({ w, h, xMin, xMax, yMin, yMax, xLabel, yLabel, series }) {
    const pad = { l: 54, r: 22, t: 22, b: 44 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const sx = (x) => pad.l + ((x - xMin) / Math.max(1, xMax - xMin)) * pw;
    const sy = (y) => pad.t + ph - ((y - yMin) / Math.max(1, yMax - yMin)) * ph;

    const yTicks = 4;
    let grid = "";
    for (let i = 0; i <= yTicks; i++) {
      const val = Math.round(yMin + ((yMax - yMin) * i) / yTicks);
      const y = sy(val);
      grid += `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="rgba(15,23,42,0.09)" stroke-width="1"/>`;
      grid += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" font-size="12" fill="#475569" font-family="var(--font-mono)">${val}</text>`;
    }

    const xStep = xMax <= 14 ? 2 : 3;
    for (let x = xMin; x <= xMax; x += xStep) {
      const px = sx(x);
      grid += `<line x1="${px}" y1="${pad.t}" x2="${px}" y2="${h - pad.b}" stroke="rgba(15,23,42,0.05)" stroke-width="1"/>`;
      grid += `<text x="${px}" y="${h - pad.b + 18}" text-anchor="middle" font-size="12" fill="#475569" font-family="var(--font-mono)">R${x}</text>`;
    }
    if ((xMax - xMin) % xStep !== 0) {
      const px = sx(xMax);
      grid += `<text x="${px}" y="${h - pad.b + 18}" text-anchor="middle" font-size="12" fill="#475569" font-family="var(--font-mono)">R${xMax}</text>`;
    }

    const lines = series.map((s) => {
      if (!s.pts.length) return "";
      const d = s.pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
      const last = s.pts[s.pts.length - 1];
      const dots = s.pts.map(([x, y]) =>
        `<circle cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="3.4" fill="#ffffff" stroke="${s.color}" stroke-width="2"><title>${esc(s.name)} 第${x}轮：累计通过 ${y} 个</title></circle>`
      ).join("");
      return `
        <path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.6" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""}/>
        ${dots}
        <text x="${(sx(last[0]) - 4).toFixed(1)}" y="${(sy(last[1]) - 9).toFixed(1)}" text-anchor="end" font-size="12" font-weight="700" fill="${s.color}" font-family="var(--font-mono)">${last[1]}</text>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(yLabel)}">
        <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="#ffffff" stroke="rgba(15,23,42,0.12)" stroke-width="1"/>
        ${grid}
        ${lines}
        <text x="${pad.l + pw / 2}" y="${h - 8}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#334155">${esc(xLabel)}</text>
        <text x="16" y="${pad.t + ph / 2}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#334155" transform="rotate(-90 16 ${pad.t + ph / 2})">${esc(yLabel)}</text>
      </svg>
    `;
  }

  function buildSignedDeltaBarSvg(deltas, title) {
    const w = 640, h = 250;
    const pad = { l: 54, r: 18, t: 28, b: 36 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const maxAbs = Math.max(0.5, ...deltas.map((v) => Math.abs(v))) * 1.15;
    const hasNeg = deltas.some((v) => v < -1e-6);
    const yMin = hasNeg ? -maxAbs * 0.55 : 0;
    const yMax = maxAbs;
    const sy = (v) => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;
    const yZero = sy(0);
    const bw = pw / deltas.length;

    const bars = deltas.map((v, i) => {
      const x = pad.l + i * bw + 2;
      const barW = Math.max(4, bw - 4);
      const yTop = v >= 0 ? sy(v) : yZero;
      const barH = Math.max(1.5, Math.abs(sy(v) - yZero));
      const color = v > 1e-6 ? "#0f4c81" : (v < -1e-6 ? "#c6361c" : "#94a3b8");
      return `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" fill="${color}" rx="1"><title>订单簿 #${i + 1}：${v >= 0 ? "+" : ""}${v.toFixed(2)} pp</title></rect>`;
    }).join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
        <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="#ffffff" stroke="rgba(15,23,42,0.12)" stroke-width="1"/>
        <line x1="${pad.l}" y1="${yZero.toFixed(1)}" x2="${w - pad.r}" y2="${yZero.toFixed(1)}" stroke="#0f172a" stroke-width="1.2"/>
        <text x="${pad.l - 8}" y="${sy(yMax) + 4}" text-anchor="end" font-size="11.5" fill="#475569" font-family="var(--font-mono)">+${yMax.toFixed(2)}</text>
        <text x="${pad.l - 8}" y="${yZero + 4}" text-anchor="end" font-size="11.5" fill="#0f172a" font-family="var(--font-mono)">0.00</text>
        ${hasNeg ? `<text x="${pad.l - 8}" y="${sy(yMin) + 4}" text-anchor="end" font-size="11.5" fill="#c6361c" font-family="var(--font-mono)">${yMin.toFixed(2)}</text>` : ""}
        ${bars}
        <text x="${pad.l}" y="17" font-size="12.5" font-weight="600" fill="#334155">${esc(title)}</text>
        <text x="${pad.l + pw / 2}" y="${h - 8}" text-anchor="middle" font-size="12" fill="#475569">30 份独立合成订单簿（#1 – #30 · 蓝色=按期率提升 · 红色=按期率下降）</text>
      </svg>
    `;
  }

  function buildHorizBarSvg(items, maxV) {
    const rowH = 34;
    const pad = { l: 215, r: 95, t: 14, b: 14 };
    const w = 640;
    const h = pad.t + pad.b + items.length * rowH;
    const pw = w - pad.l - pad.r;

    const rows = items.map((it, i) => {
      const y = pad.t + i * rowH;
      const bw = (Math.max(0, it.val) / maxV) * pw;
      const fill = it.highlight ? "#0f4c81" : (i === 1 ? "#3b6ea5" : "#8fa3b8");
      const label = it.label.length > 22 ? it.label.slice(0, 21) + "…" : it.label;
      return `
        <text x="${pad.l - 10}" y="${y + 20}" text-anchor="end" font-size="12.5" font-weight="${it.highlight ? "700" : "500"}" fill="${it.highlight ? "#0f172a" : "#334155"}">${esc(label)}</text>
        <rect x="${pad.l}" y="${y + 8}" width="${pw}" height="16" fill="#eef3f8" rx="1"/>
        <rect x="${pad.l}" y="${y + 8}" width="${bw.toFixed(1)}" height="16" fill="${fill}" rx="1"/>
        <text x="${(pad.l + bw + 8).toFixed(1)}" y="${y + 20}" font-size="12" font-weight="${it.highlight ? "700" : "600"}" fill="${it.highlight ? "#0f4c81" : "#334155"}" font-family="var(--font-mono)">${esc(it.text)}</text>
      `;
    }).join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="12种方法首轮通过率柱状图">${rows}</svg>`;
  }

  document.addEventListener("DOMContentLoaded", initEvoForgeViews);
})();
