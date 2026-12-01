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
    cardIdx: 1, // Default to EV20 flagship target spec
    cardUnit: "phr", // 'phr' | 'kg_200'
    // Interactive 3D morphing showcase state
    morphSpecIdx: 1, // 0:A, 1:B, 2:C, 3:D
    morphField: "thermal", // 'thermal' | 'stress' | 'cure'
    morphSliceDeg: 265,
    morphAutoPlay: true,
    morphYaw: 0.58,
    morphPitch: -0.22,
    morphDragging: false,
    morphDragStart: { x: 0, y: 0, yaw: 0, pitch: 0 },
    morphCur: { radius: 368.75, width: 255, shoulder: 27.6, crown: 16.1, tsh: 85.1, shear: 3.72, rrc: 4.89 },
    morphLoopStarted: false,
    morphTimer: 0,
    wfStep: 0, // 0..3 active step in 3D workflow pipeline
    wfPhase: 0,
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
  // CHANNEL 0: OVERVIEW EXTRAS (FORMAL DELIVERY PORTAL + EQUIPMENT + GLOSSARY)
  // =========================================================================
  function renderOverviewExtras() {
    const pMount = $("#ovPortalMount");
    if (pMount) {
      pMount.innerHTML = `
        <div class="ef-portal-grid">
          <div class="ef-portal-col">
            <div class="ef-kicker">专题一 · 核心工程交付模块</div>
            <h3 class="ef-portal-title">跨规格轮胎配方、断面结构与制造工艺协同交付</h3>
            <p class="ef-portal-desc">
              围绕成熟规格向新能源、高载荷及重载商用车规格扩展的研发流程，直接交付可直接用于试制与量产设定的 14 组分胶料配方单（phr / 200 kg 称量）、三维断面几何参数及密炼—压出—硫化工艺设定，内置交互式 3D 跨规格动态仿真演示与 4 步工程应用指南。
            </p>
            <div class="ef-portal-stats mono">
              <span>三大标准工程交付件</span>
              <span>3D 动态形态与参数联演</span>
              <span>15D 42/48 · 19D 36/42 实测验证</span>
            </div>
            <button class="btn-primary ef-jump-btn" data-jump-channel="col1" type="button">进入专题一 · 配方与工艺交付</button>
          </div>

          <div class="ef-portal-col">
            <div class="ef-kicker">核心算法与评测体系 · 技术底座</div>
            <h3 class="ef-portal-title">EvoRL 物理自进化架构与多源数据集分级评测</h3>
            <p class="ef-portal-desc">
              系统展示 EvoRL Stage 0–3 演进机制及与 Siemens HEEDS、Merck BayBE、Dassault Isight、Honeywell QMPC 等主流商业软件的定量对标；同时公开 10 套 65,619 条真实工业数据集、4,553 条零机密三轨语料、960 场留出盲测与 816 次真实 CalculiX 2.24 有限元复核结果。
            </p>
            <div class="ef-portal-stats mono">
              <span>首轮通过率 FA@1 32/32 (100%)</span>
              <span>历史规格退化 MaxReg 0.01%</span>
              <span>816 次真机三维有限元复核</span>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn-primary ef-jump-btn" data-jump-channel="evorl" type="button">查看 EvoRL 算法基准</button>
              <button class="btn-secondary ef-jump-btn" data-jump-channel="datasets" type="button">查看数据集与评测体系</button>
            </div>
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
  // CHANNEL 1: 专题一 · 跨规格配方、断面与工艺协同交付体系
  // =========================================================================
  function renderColumn1() {
    const root = $("#col1Root");
    if (!root) return;
    const c1 = REPORT.column1_expansion;
    const cards = c1.seven_design_cards || [];

    root.innerHTML = `
      <!-- 1.1 核心工程交付清单（高度精炼 + 实机配图） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">1.1 核心交付产物 · WHAT WE DELIVER</span>
            <h3 class="ef-h3">面向材料、结构与工艺部门的三类标准交付件</h3>
          </div>
        </div>

        <div class="ef-deliver-grid">
          <article class="ef-deliver-col">
            <div class="ef-deliver-img"><img src="equipment_assets/eq_01_dosing.png" alt="自动称量与流变检" loading="lazy" /></div>
            <div class="ef-deliver-head">
              <span class="ef-deliver-num mono">交付件 A</span>
              <span class="ef-deliver-tag">材料与混炼</span>
            </div>
            <h4 class="ef-h4">14 组分胶料配方 & 200 kg 称量单</h4>
            <div class="ef-deliver-chips mono">
              <span>phr 研发配比</span><span>200 kg 单车称量</span><span>门尼 / ts2 窗口</span>
            </div>
          </article>

          <article class="ef-deliver-col">
            <div class="ef-deliver-img"><img src="equipment_assets/eq_03_extruder.png" alt="压出压延与断面" loading="lazy" /></div>
            <div class="ef-deliver-head">
              <span class="ef-deliver-num mono">交付件 B</span>
              <span class="ef-deliver-tag">结构与模具</span>
            </div>
            <h4 class="ef-h4">三维断面几何与沟槽参数</h4>
            <div class="ef-deliver-chips mono">
              <span>胎冠 / 胎肩厚</span><span>主沟深宽比</span><span>带束剪切余量</span>
            </div>
          </article>

          <article class="ef-deliver-col">
            <div class="ef-deliver-img"><img src="equipment_assets/eq_05_curing.png" alt="密炼与硫化机台" loading="lazy" /></div>
            <div class="ef-deliver-head">
              <span class="ef-deliver-num mono">交付件 C</span>
              <span class="ef-deliver-tag">密炼与硫化</span>
            </div>
            <h4 class="ef-h4">机台工艺设定与三维有限元报告</h4>
            <div class="ef-deliver-chips mono">
              <span>密炼转速 / 水温</span><span>硫化周期 (s)</span><span>7,168 单元终检</span>
            </div>
          </article>
        </div>
      </div>

      <!-- 1.2 交互式 3D 跨规格动态可视化交付演示 -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.2 3D 动态跨规格交付演示</span>
            <h3 class="ef-h3">切换目标规格，实时查看三维断面变形与交付参数联动</h3>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button id="c1MorphPlayBtn" class="btn-primary btn-sm" type="button">暂停自动演进</button>
            <button id="c1MorphSliceBtn" class="btn-secondary btn-sm" type="button">切换整胎 360°</button>
          </div>
        </div>

        <div id="c1MorphSpecTabs" class="ef-pill-bar" role="tablist" aria-label="切换 3D 演进规格">
          ${cards.slice(0, 4).map((card, i) => `
            <button class="ef-pill ${i === st.morphSpecIdx ? "active" : ""}" data-mspec="${i}" type="button">
              <span class="mono">${esc(card.code)}</span> · ${esc(card.name)} (${esc(card.size.split(" ").slice(0, 2).join(" "))})
            </button>
          `).join("")}
        </div>

        <div class="ef-morph-grid">
          <!-- Left: Real-time 3D Morphing Cutaway Canvas -->
          <div class="ef-morph-stage-col">
            <div class="ef-morph-toolbar">
              <div id="c1MorphFieldTabs" class="seg-group" role="tablist" aria-label="物理场模式">
                <button class="seg-btn active" data-mfield="thermal" type="button">稳态温度场 (°C)</button>
                <button class="seg-btn" data-mfield="stress" type="button">带束剪切与应力场</button>
                <button class="seg-btn" data-mfield="cure" type="button">硫化交联度分布</button>
              </div>
              <span id="c1MorphMetaBadge" class="mono ef-badge-subtle">拖拽旋转 3D 剖面 · 实时联动</span>
            </div>
            <div class="ef-morph-canvas-wrap">
              <canvas id="col1MorphCanvas" width="760" height="470"></canvas>
            </div>
            <div id="c1MorphFlowBar" class="ef-morph-flow-bar">
              <span><strong>① 胶料配比</strong></span>
              <span>→</span>
              <span><strong>② 断面几何</strong></span>
              <span>→</span>
              <span><strong>③ 3D 热力复核</strong></span>
              <span>→</span>
              <span><strong>④ 机台工艺设定</strong></span>
            </div>
          </div>

          <!-- Right: Live Synchronized Deliverable Parameter Dashboard -->
          <div id="c1MorphReadout" class="ef-morph-readout"></div>
        </div>
      </div>

      <!-- 1.3 交互式 3D 四步工程使用流程图（替代长段文字，直观展示怎么用） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.3 3D 工程操作全流程 · HOW TO USE</span>
            <h3 class="ef-h3">四步完成跨规格配方与工艺下发（点击节点查看操作与产出）</h3>
          </div>
          <div id="c1WfTabs" class="seg-group" role="tablist" aria-label="切换工程操作步骤">
            <button class="seg-btn active" data-wf="0" type="button">01 选规格定门限</button>
            <button class="seg-btn" data-wf="1" type="button">02 联算配方断面</button>
            <button class="seg-btn" data-wf="2" type="button">03 三维有限元终检</button>
            <button class="seg-btn" data-wf="3" type="button">04 导出称量单下发</button>
          </div>
        </div>

        <div class="ef-wf3d-stage">
          <canvas id="col1Workflow3DCanvas" width="1280" height="310"></canvas>
        </div>
        <div id="c1WfDetailBar" class="ef-wf3d-bar"></div>
      </div>

      <!-- 1.4 七款规格完整工程交付单（phr / 200kg 称量单 + 设备映射） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.4 标准工程交付单实例 · 七款轮胎配方与机台参数</span>
            <h3 class="ef-h3">点选规格查看 14 组分胶料配比、8 项指标裕度及对应设备设定</h3>
          </div>
          <div id="c1UnitTabs" class="seg-group" role="tablist" aria-label="配方单位切换">
            <button class="seg-btn ${st.cardUnit === "phr" ? "active" : ""}" data-unit="phr" type="button">研发百份胶 (phr)</button>
            <button class="seg-btn ${st.cardUnit === "kg_200" ? "active" : ""}" data-unit="kg_200" type="button">车间 200 kg 称量单 (kg)</button>
          </div>
        </div>

        <div id="c1CardPills" class="ef-pill-bar">
          ${cards.map((card, i) => `
            <button class="ef-pill ${i === st.cardIdx ? "active" : ""}" data-card="${i}" type="button">
              <span class="mono">${esc(card.code)}</span> · ${esc(card.name)} (${esc(card.size.split(" ").slice(0, 2).join(" "))})
            </button>
          `).join("")}
        </div>

        <div id="c1CardDetail"></div>
      </div>

      <!-- 1.5 实验验证与定量对标数据（Supporting Verification Evidence） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">1.5 实验验证与定量对标 · EXPERIMENTAL VERIFICATION</span>
            <h3 class="ef-h3">跨规格失效诊断、228 轮寻优轨迹对照及 7,168 单元精细接触终检结果</h3>
            <p class="ef-lead-sm">以下数据用于从工程统计学与有限元仿真层面验证上述交付方法的收敛速度与可靠性：</p>
          </div>
        </div>

        <!-- 1.5.1 源规格直接平移失效表 -->
        <div style="margin-bottom:32px;">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 1-1 · 基准轿车胎源配方直接平移至三大目标规格的失效机理诊断</h4>
            <span class="mono ef-badge-subtle">载荷跨度 4.45 kN → 28.50 kN (6.4×)</span>
          </div>
          <div class="data-table-wrap">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th>规格定位</th>
                  <th>尺寸型号</th>
                  <th>载荷 / 气压</th>
                  <th>核心多物理场耦合矛盾</th>
                  <th>源配方直接平移判定结果</th>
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

        <!-- 1.5.2 228 轮研发寻优对比 -->
        <div style="margin-bottom:36px;">
          <div class="ef-panel-head" style="align-items:center;">
            <h4 class="ef-h4">图 1-1 / 表 1-2 · 228 轮跨规格寻优定量对比（历史先验迁移 vs 冷启动 vs 无模型基线）</h4>
            <div id="c1DimTabs" class="seg-group" role="tablist" aria-label="选择优化维度">
              <button class="seg-btn ${st.expDim === "15" ? "active" : ""}" data-dim="15" type="button">15 维配方+工艺 (42/48)</button>
              <button class="seg-btn ${st.expDim === "19" ? "active" : ""}" data-dim="19" type="button">19 维配方+断面联算 (36/42)</button>
            </div>
          </div>

          <div id="c1SpecTabs" class="ef-pill-bar" role="tablist" aria-label="选择目标规格">
            <button class="ef-pill ${st.expSpec === "SPEC_B_EV_20" ? "active" : ""}" data-spec="SPEC_B_EV_20" type="button">新能源乘用胎 255/45 R20</button>
            <button class="ef-pill ${st.expSpec === "SPEC_C_AERO_21" ? "active" : ""}" data-spec="SPEC_C_AERO_21" type="button">高载陆用胎 275/40 R21</button>
            <button class="ef-pill ${st.expSpec === "SPEC_D_TRUCK_225" ? "active" : ""}" data-spec="SPEC_D_TRUCK_225" type="button">长途重卡胎 295/60 R22.5</button>
          </div>

          <div class="ef-two-col">
            <div class="ef-col-panel">
              <div class="ef-panel-head">
                <h4 id="c1ChartTitle" class="ef-h4">累计可行候选方案收敛轨迹</h4>
                <div class="chart-legend" style="margin:0;">
                  <span class="legend-item"><span class="legend-swatch" style="background:var(--series-1)"></span>历史先验迁移</span>
                  <span class="legend-item"><span class="legend-swatch" style="background:var(--series-2)"></span>冷启动基线</span>
                  <span class="legend-item"><span class="legend-swatch" style="background:var(--series-4)"></span>无模型随机对照</span>
                </div>
              </div>
              <div id="c1TrajectoryChart" class="svg-chart-wrap"></div>
              <div id="c1TrajectoryInsight" class="ef-insight-note"></div>
            </div>

            <div class="ef-col-panel">
              <div class="ef-panel-head">
                <h4 class="ef-h4">三款目标规格同预算定量汇总</h4>
                <span id="c1DimBadge" class="mono ef-badge-subtle">19 维 · 三款合计 42 次评估</span>
              </div>
              <div id="c1SummaryTable" class="data-table-wrap"></div>
              <div id="c1CheckpointStrip" class="ef-checkpoint-strip"></div>
            </div>
          </div>
        </div>

        <!-- 1.5.3 7,168 单元精细单边接触三维有限元终检 -->
        <div>
          <div class="ef-panel-head" style="align-items:center;">
            <h4 class="ef-h4">表 1-3 · 7,168 单元精细接触三维有限元终检复核（粗网格直投 vs 精细闭环重优化）</h4>
            <div id="c1HifiTabs" class="seg-group" role="tablist" aria-label="精细模型规格切换">
              <button class="seg-btn ${st.hifiSpec === "ev20" ? "active" : ""}" data-hifi="ev20" type="button">新能源 20 寸 (255/45 R20)</button>
              <button class="seg-btn ${st.hifiSpec === "truck225" ? "active" : ""}" data-hifi="truck225" type="button">长途重卡 22.5 寸 (295/60 R22.5)</button>
            </div>
          </div>

          <div id="c1HifiTableWrap" class="data-table-wrap"></div>
          <div id="c1HifiStory" class="ef-story-box"></div>

          <div class="ef-gallery-block">
            <div class="ef-panel-head" style="flex-wrap:wrap;gap:12px;">
              <h4 class="ef-h4">原生 Gmsh / CalculiX 7,168 单元单边接触压力与稳态热场云图</h4>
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
      </div>
    `;

    // Bind 3D Morphing Showcase controls
    $$("#c1MorphSpecTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.morphSpecIdx = Number(btn.getAttribute("data-mspec"));
        st.morphAutoPlay = false;
        const pBtn = $("#c1MorphPlayBtn");
        if (pBtn) pBtn.textContent = "开启自动演进";
        $$("#c1MorphSpecTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        renderMorphReadout();
      });
    });
    $$("#c1MorphFieldTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.morphField = btn.getAttribute("data-mfield");
        $$("#c1MorphFieldTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    const playBtn = $("#c1MorphPlayBtn", root);
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        st.morphAutoPlay = !st.morphAutoPlay;
        playBtn.textContent = st.morphAutoPlay ? "暂停自动演进" : "开启自动演进";
      });
    }
    const sliceBtn = $("#c1MorphSliceBtn", root);
    if (sliceBtn) {
      sliceBtn.addEventListener("click", () => {
        st.morphSliceDeg = st.morphSliceDeg >= 355 ? 265 : 360;
        sliceBtn.textContent = st.morphSliceDeg >= 355 ? "切换 265° 剖切视图" : "切换整胎 360°";
      });
    }
    const mCanvas = $("#col1MorphCanvas", root);
    if (mCanvas) {
      mCanvas.addEventListener("pointerdown", (e) => {
        st.morphDragging = true;
        st.morphDragStart = { x: e.clientX, y: e.clientY, yaw: st.morphYaw, pitch: st.morphPitch };
        mCanvas.setPointerCapture(e.pointerId);
      });
      mCanvas.addEventListener("pointermove", (e) => {
        if (!st.morphDragging) return;
        st.morphYaw = st.morphDragStart.yaw + (e.clientX - st.morphDragStart.x) * 0.008;
        st.morphPitch = Math.max(-0.75, Math.min(0.45, st.morphDragStart.pitch + (e.clientY - st.morphDragStart.y) * 0.006));
      });
      const stopDrag = () => { st.morphDragging = false; };
      mCanvas.addEventListener("pointerup", stopDrag);
      mCanvas.addEventListener("pointercancel", stopDrag);
    }

    // Bind 3D Workflow Pipeline controls
    $$("#c1WfTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.wfStep = Number(btn.getAttribute("data-wf"));
        $$("#c1WfTabs .seg-btn", root).forEach((b) => b.classList.toggle("active", b === btn));
        renderWfDetailBar();
      });
    });
    const wfCanvas = $("#col1Workflow3DCanvas", root);
    if (wfCanvas) {
      wfCanvas.addEventListener("click", (e) => {
        const rect = wfCanvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        const idx = Math.max(0, Math.min(3, Math.floor(relX * 4)));
        st.wfStep = idx;
        $$("#c1WfTabs .seg-btn", root).forEach((b, i) => b.classList.toggle("active", i === idx));
        renderWfDetailBar();
      });
    }

    // Bind verification & design card events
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

    renderMorphReadout();
    renderWfDetailBar();
    startCol1MorphLoop();
    updateColumn1Trajectory();
    updateColumn1Hifi();
    updateColumn1Card();
  }

  const WF_STEPS_META = [
    {
      code: "01",
      title: "选规格 · 定红线",
      role: "研发工程师",
      action: "选定源规格，勾选目标尺寸与 8 项性能上限",
      output: "工况条件 + 8 项红线门限"
    },
    {
      code: "02",
      title: "迁先验 · 联算 19 维",
      role: "EvoRL 求解引擎",
      action: "自动迁移历史物理先验，同步求解胶料配比与断面尺寸",
      output: "第 1 轮即达标 · 候选方案集"
    },
    {
      code: "03",
      title: "3D 有限元终检",
      role: "7,168 单元精细求解",
      action: "刚性路面接触 + 稳态热场终检，超温自动纠偏",
      output: "热力云图 + 安全裕度校验表"
    },
    {
      code: "04",
      title: "出称量单 · 签发机台",
      role: "总工签核 → 车间执行",
      action: "导出 200 kg 称量单与密炼/压出/硫化设定，实名下发",
      output: "200 kg 称量单 + 机台工艺单"
    }
  ];

  function renderWfDetailBar() {
    const bar = $("#c1WfDetailBar");
    if (!bar) return;
    const cur = WF_STEPS_META[st.wfStep] || WF_STEPS_META[0];
    bar.innerHTML = `
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">当前步骤</span><strong>STEP ${cur.code} · ${esc(cur.title)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">执行角色</span><strong>${esc(cur.role)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">操作内容</span><strong>${esc(cur.action)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">交付输出</span><strong style="color:var(--accent-primary)">${esc(cur.output)}</strong></div>
    `;
  }

  function drawCol1Workflow3D() {
    const canvas = $("#col1Workflow3DCanvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(480, Math.round(rect.width || 1180));
    const h = Math.max(250, Math.round(rect.height || 300));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Architectural studio ground
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f7f9fc");
    bg.addColorStop(1, "#eaf0f7");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle isometric grid lines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.045)";
    ctx.lineWidth = 1;
    for (let x = -h; x < w + h; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h * 0.65, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * 0.65, 0); ctx.stroke();
    }

    const padX = Math.max(64, w * 0.11);
    const spanX = (w - padX * 2) / 3;
    const cyBase = h * 0.54;
    const platRx = Math.min(92, spanX * 0.34);
    const platRy = platRx * 0.44;
    const depth = 16;

    // Animated connecting 3D conveyor rails + moving data pulses between stations
    for (let i = 0; i < 3; i++) {
      const x1 = padX + i * spanX + platRx * 0.85;
      const x2 = padX + (i + 1) * spanX - platRx * 0.85;
      const isLit = i < st.wfStep;
      ctx.strokeStyle = isLit ? "#0f4c81" : "rgba(15, 76, 129, 0.28)";
      ctx.lineWidth = isLit ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x1, cyBase);
      ctx.lineTo(x2, cyBase);
      ctx.stroke();

      // Animated data packet dot travelling along the rail
      const pulseT = (st.wfPhase * 0.65 + i * 0.33) % 1;
      const px = x1 + (x2 - x1) * pulseT;
      ctx.fillStyle = "#0f4c81";
      ctx.beginPath();
      ctx.arc(px, cyBase, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(x2 - 8, cyBase - 5);
      ctx.lineTo(x2, cyBase);
      ctx.lineTo(x2 - 8, cyBase + 5);
      ctx.stroke();
    }

    function drawIsoBox(cx, cy, rx, ry, hBox, topCol, leftCol, rightCol, strokeCol) {
      // Top diamond face
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry - hBox);
      ctx.lineTo(cx + rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx - rx, cy - hBox);
      ctx.closePath();
      ctx.fillStyle = topCol;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.fillStyle = leftCol;
      ctx.fill();
      ctx.stroke();

      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx + rx, cy);
      ctx.closePath();
      ctx.fillStyle = rightCol;
      ctx.fill();
      ctx.stroke();
    }

    // Draw 4 interactive 3D isometric engineering stations
    for (let i = 0; i < 4; i++) {
      const cx = padX + i * spanX;
      const active = i === st.wfStep;
      const floatY = active ? Math.sin(st.wfPhase * 3.2) * 4.5 - 6 : 0;
      const y0 = cyBase + floatY;

      // Ground drop shadow
      ctx.fillStyle = active ? "rgba(15, 76, 129, 0.16)" : "rgba(15, 23, 42, 0.08)";
      ctx.beginPath();
      ctx.ellipse(cx, cyBase + depth + 10, platRx * 0.85, platRy * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main 3D isometric pedestal
      drawIsoBox(
        cx, y0 + depth, platRx, platRy, depth,
        active ? "#ffffff" : "#f1f5f9",
        active ? "#0f4c81" : "#cbd5e1",
        active ? "#0a345a" : "#94a3b8",
        active ? "#0f4c81" : "rgba(15,23,42,0.22)"
      );

      // Station-specific 3D mini emblem sitting atop the pedestal
      const ey = y0 - 8;
      if (i === 0) {
        // 3D Target Spec Sliders / Control Console
        drawIsoBox(cx - 18, ey, 14, 7, 26, "#dbeafe", "#1d64b8", "#0f4c81", "#0f4c81");
        drawIsoBox(cx + 2, ey + 5, 14, 7, 40, "#bfdbfe", "#0f4c81", "#0a345a", "#0f4c81");
        drawIsoBox(cx + 22, ey - 2, 14, 7, 32, "#e0f2fe", "#13734e", "#0d5237", "#0d5237");
      } else if (i === 1) {
        // 3D Stacked EvoRL Prior + 19D Coupled Optimization Cubes
        drawIsoBox(cx, ey + 6, 30, 14, 14, "#e2e8f0", "#64748b", "#475569", "#334155");
        drawIsoBox(cx, ey - 10, 26, 12, 14, "#bfdbfe", "#1a5fb4", "#0f4c81", "#0f4c81");
        drawIsoBox(cx, ey - 26, 20, 9, 14, "#ffffff", "#13734e", "#0d5237", "#0d5237");
      } else if (i === 2) {
        // 3D FEM Thermal Tire Ring + Mesh Highlight
        ctx.save();
        ctx.translate(cx, ey - 22);
        const grd = ctx.createRadialGradient(-4, -4, 4, 0, 0, 28);
        grd.addColorStop(0, "#1658a8");
        grd.addColorStop(0.55, "#13825e");
        grd.addColorStop(0.85, "#ca8812");
        grd.addColorStop(1, "#ce341c");
        ctx.strokeStyle = grd;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 18, -0.25, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 29, 23, -0.25, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      } else {
        // 3D Factory Equipment + 200 kg Signed Batch Sheet
        drawIsoBox(cx - 14, ey + 2, 24, 12, 28, "#ffffff", "#0f4c81", "#0a345a", "#0f4c81");
        drawIsoBox(cx + 18, ey + 6, 18, 9, 20, "#dcfce7", "#13734e", "#0d5237", "#0d5237");
        // Checkmark badge floating above
        ctx.fillStyle = "#13734e";
        ctx.beginPath();
        ctx.arc(cx + 18, ey - 22, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + 14, ey - 22);
        ctx.lineTo(cx + 17, ey - 19);
        ctx.lineTo(cx + 22, ey - 25);
        ctx.stroke();
      }

      // Station step label above & title below
      const meta = WF_STEPS_META[i];
      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#0f4c81" : "#64748b";
      ctx.font = "700 12.5px 'JetBrains Mono', monospace";
      ctx.fillText(`STEP ${meta.code}`, cx, 32);

      ctx.fillStyle = active ? "#0f172a" : "#334155";
      ctx.font = active ? "700 16px 'Inter', 'Microsoft YaHei', sans-serif" : "600 15px 'Inter', 'Microsoft YaHei', sans-serif";
      ctx.fillText(meta.title, cx, h - 42);

      ctx.fillStyle = active ? "#0f4c81" : "#64748b";
      ctx.font = "500 13px 'Inter', 'Microsoft YaHei', sans-serif";
      ctx.fillText(meta.output, cx, h - 20);
    }
  }

  function renderMorphReadout() {
    const mount = $("#c1MorphReadout");
    if (!mount || !REPORT) return;
    const cards = REPORT.column1_expansion.seven_design_cards || [];
    const card = cards[st.morphSpecIdx] || cards[0];
    if (!card) return;
    const k = card.kpis;
    const p = card.process;
    const findRec = (key) => {
      const it = (card.recipe || []).find((x) => x.key === key);
      return it ? it.phr : 0;
    };
    const ssbrTot = findRec("w_ssbr") + findRec("w_ssbr_uhv");
    const silicaTot = findRec("w_silica") + findRec("w_biosilica_200");
    const nrVal = findRec("w_nr");
    const silaneTot = findRec("w_si69") + findRec("w_nxt_silane");

    mount.innerHTML = `
      <div class="ef-mr-header">
        <div class="ef-kicker mono">当前演进规格 · ${esc(card.role)}</div>
        <div class="ef-mr-title">${esc(card.name)} <span class="mono">${esc(card.size)}</span></div>
        <div class="ef-mr-sub mono">载荷 ${card.load_kn} kN · 气压 ${card.press_kpa} kPa · 车速 ${card.speed_kmh} km/h · 欧盟滚阻 ${esc(card.eu_grade)} 级</div>
      </div>

      <div class="ef-mr-group">
        <div class="ef-mr-ghead">交付件 A · 核心胶料主干配比（总计 ${card.total_phr} phr）</div>
        <div class="ef-mr-bars">
          <div class="ef-mr-bar-row"><span>溶聚丁苯 (SSBR/UHV)</span><span class="ef-mr-track"><span style="width:${Math.min(100, ssbrTot).toFixed(1)}%"></span></span><strong class="mono">${ssbrTot.toFixed(1)} phr</strong></div>
          <div class="ef-mr-bar-row"><span>白炭黑体系 (Silica/Bio)</span><span class="ef-mr-track"><span style="width:${Math.min(100, silicaTot * 1.15).toFixed(1)}%"></span></span><strong class="mono">${silicaTot.toFixed(1)} phr</strong></div>
          <div class="ef-mr-bar-row"><span>天然橡胶 (NR)</span><span class="ef-mr-track"><span style="width:${Math.min(100, nrVal).toFixed(1)}%"></span></span><strong class="mono">${nrVal.toFixed(1)} phr</strong></div>
          <div class="ef-mr-bar-row"><span>硅烷偶联剂 (Si69/NXT)</span><span class="ef-mr-track"><span style="width:${Math.min(100, silaneTot * 12).toFixed(1)}%"></span></span><strong class="mono">${silaneTot.toFixed(2)} phr</strong></div>
        </div>
      </div>

      <div class="ef-mr-group">
        <div class="ef-mr-ghead">交付件 B · 三维断面几何参数</div>
        <div class="ef-mr-kv-grid">
          <div><span>断面宽 / 外半径</span><strong class="mono">${card.width_mm} / ${card.radius_mm} mm</strong></div>
          <div><span>胎冠厚 / 胎肩厚</span><strong class="mono">${p.crown_mm.toFixed(2)} / ${p.shoulder_mm.toFixed(2)} mm</strong></div>
          <div><span>主沟深比 / 宽比</span><strong class="mono">${p.groove_depth_ratio.toFixed(3)} / ${p.groove_width_sigma.toFixed(3)}</strong></div>
          <div><span>带束层剪切余量</span><strong class="mono">${k.belt_shear}% ≤ ${k.belt_lim}%</strong></div>
        </div>
      </div>

      <div class="ef-mr-group">
        <div class="ef-mr-ghead">交付件 C · 产线机台工艺设定</div>
        <div class="ef-mr-kv-grid">
          <div><span>密炼转速 / 冷却水</span><strong class="mono">${p.rpm.toFixed(1)} rpm · ${p.coolant_c.toFixed(1)} °C</strong></div>
          <div><span>排胶峰温 / 硅烷化率</span><strong class="mono">${k.mix_peak_c} °C · ${k.silanization_pct}%</strong></div>
          <div><span>硫化周期 / 胎肩峰温</span><strong class="mono">${k.cure_time_s} s · ${k.t_sh} °C</strong></div>
          <div><span>滚阻 RRC / 湿制动</span><strong class="mono">${k.rrc} kg/t · ${k.wet} m</strong></div>
        </div>
      </div>

      <div style="margin-top:12px;">
        <button id="c1MorphSyncCardBtn" class="btn-secondary btn-sm" type="button">在下方展开该规格完整 200 kg 称量单 →</button>
      </div>
    `;

    const syncBtn = $("#c1MorphSyncCardBtn", mount);
    if (syncBtn) {
      syncBtn.addEventListener("click", () => {
        st.cardIdx = st.morphSpecIdx;
        $$("#c1CardPills .ef-pill").forEach((b, i) => b.classList.toggle("active", i === st.cardIdx));
        updateColumn1Card();
        const detail = $("#c1CardDetail");
        if (detail) detail.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function startCol1MorphLoop() {
    if (st.morphLoopStarted) return;
    st.morphLoopStarted = true;
    let lastTs = performance.now();

    function tick(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const panel = $("#channel-col1");
      if (panel && !panel.hidden && REPORT) {
        st.wfPhase += dt;
        drawCol1Workflow3D();
        const cards = REPORT.column1_expansion.seven_design_cards || [];
        if (st.morphAutoPlay && !st.morphDragging && cards.length >= 4) {
          st.morphYaw += dt * 0.36;
          st.morphTimer += dt;
          if (st.morphTimer >= 4.8) {
            st.morphTimer = 0;
            st.morphSpecIdx = (st.morphSpecIdx + 1) % 4;
            $$("#c1MorphSpecTabs .ef-pill").forEach((b, i) => b.classList.toggle("active", i === st.morphSpecIdx));
            renderMorphReadout();
          }
        }
        const target = cards[st.morphSpecIdx] || cards[0];
        if (target) {
          const lerp = Math.min(1, dt * 6.0);
          st.morphCur.radius += (target.radius_mm - st.morphCur.radius) * lerp;
          st.morphCur.width += (target.width_mm - st.morphCur.width) * lerp;
          st.morphCur.shoulder += (target.process.shoulder_mm - st.morphCur.shoulder) * lerp;
          st.morphCur.crown += (target.process.crown_mm - st.morphCur.crown) * lerp;
          st.morphCur.tsh += (target.kpis.t_sh - st.morphCur.tsh) * lerp;
          st.morphCur.shear += (target.kpis.belt_shear - st.morphCur.shear) * lerp;
          st.morphCur.rrc += (target.kpis.rrc - st.morphCur.rrc) * lerp;
          drawCol1Morph3D(target);
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function col1FieldColor(t, shade) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [22, 88, 168]],
      [0.35, [19, 130, 94]],
      [0.68, [202, 136, 18]],
      [1.00, [206, 52, 28]]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (x >= t0 && x <= t1) {
        const u = (x - t0) / (t1 - t0);
        const r = Math.round(Math.min(255, Math.max(0, (c0[0] + (c1[0] - c0[0]) * u) * shade)));
        const g = Math.round(Math.min(255, Math.max(0, (c0[1] + (c1[1] - c0[1]) * u) * shade)));
        const b = Math.round(Math.min(255, Math.max(0, (c0[2] + (c1[2] - c0[2]) * u) * shade)));
        return `rgb(${r},${g},${b})`;
      }
    }
    return "rgb(206,52,28)";
  }

  function drawCol1Morph3D(specCard) {
    const canvas = $("#col1MorphCanvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 720));
    const h = Math.max(320, Math.round(rect.height || 450));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clean precision engineering backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f5f7fb");
    bg.addColorStop(1, "#e8eef6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle metrology crosshair grid
    ctx.strokeStyle = "rgba(15, 23, 42, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 32; y < h; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Morph-normalized geometric dimensions
    const R_out = 96 + ((st.morphCur.radius - 315) / 150) * 34; // ~96..130 px
    const R_rim = R_out * (0.56 + (st.morphCur.radius > 410 ? 0.03 : 0));
    const W_half = 34 + ((st.morphCur.width - 205) / 90) * 18; // ~34..52 px
    const shScale = 0.85 + ((st.morphCur.shoulder - 24) / 14) * 0.28;

    const yaw = st.morphYaw;
    const pitch = st.morphPitch;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    function proj(x, y, z) {
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const scale = 560 / (420 + z2);
      return { sx: w * 0.49 + x1 * scale, sy: h * 0.52 - y2 * scale, z: z2, scale };
    }

    // Generate parametric tire cross-section profile (u in 0..1 around section outer->sidewall->bead->inner)
    const nProf = 26;
    const prof = [];
    for (let j = 0; j <= nProf; j++) {
      const a = (j / nProf) * Math.PI * 2;
      // Outer tread flat crown + bulging shoulder + sidewall + inner cavity
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const treadFlat = cosA > 0.25 ? Math.pow(cosA, 0.72) : cosA;
      const rMid = (R_out + R_rim) * 0.5;
      const rRad = (R_out - R_rim) * 0.5;
      let rr = rMid + rRad * treadFlat;
      let xx = W_half * sinA * (1 + 0.14 * (cosA > 0 ? shScale * Math.sin(Math.abs(a)) : 0));
      // Add subtle main grooves on outer tread
      if (cosA > 0.75 && (Math.abs(Math.abs(sinA) - 0.28) < 0.07 || Math.abs(Math.abs(sinA) - 0.56) < 0.06)) {
        rr -= 3.2;
      }
      // Compute physical scalar intensity (0..1) depending on field mode
      let val = 0.2;
      const isShoulder = cosA > 0.2 && Math.abs(sinA) > 0.48;
      const isCrown = cosA > 0.65 && Math.abs(sinA) <= 0.48;
      if (st.morphField === "thermal") {
        const tempNorm = Math.min(1, Math.max(0.15, (st.morphCur.tsh - 55) / 42));
        val = isShoulder ? Math.min(1, tempNorm * 1.05) : (isCrown ? tempNorm * 0.78 : tempNorm * 0.36);
      } else if (st.morphField === "stress") {
        const shNorm = Math.min(1, Math.max(0.2, (st.morphCur.shear - 2.4) / 2.8));
        val = isShoulder ? Math.min(1, shNorm * 1.08) : (isCrown ? shNorm * 0.7 : shNorm * 0.35);
      } else {
        // Cure degree alpha: core slightly lower, surface near 0.96
        val = isShoulder ? 0.62 : (isCrown ? 0.86 : 0.94);
      }
      prof.push({ r: rr, x: xx, val, cosA, sinA });
    }

    const sliceRad = (st.morphSliceDeg * Math.PI) / 180;
    const nSeg = 34;
    const quads = [];

    for (let i = 0; i < nSeg; i++) {
      const th0 = (i / nSeg) * sliceRad;
      const th1 = ((i + 1) / nSeg) * sliceRad;
      const c0 = Math.cos(th0), s0 = Math.sin(th0);
      const c1 = Math.cos(th1), s1 = Math.sin(th1);
      for (let j = 0; j < nProf; j++) {
        const p0 = prof[j], p1 = prof[j + 1];
        const v00 = proj(p0.x, p0.r * c0, p0.r * s0);
        const v10 = proj(p0.x, p0.r * c1, p0.r * s1);
        const v11 = proj(p1.x, p1.r * c1, p1.r * s1);
        const v01 = proj(p1.x, p1.r * c0, p1.r * s0);
        const zAvg = (v00.z + v10.z + v11.z + v01.z) * 0.25;
        // Simple directional shading
        const shade = 0.74 + 0.26 * Math.max(0, (c0 * 0.65 + s0 * 0.45 + 0.5) / 1.5);
        const valAvg = (p0.val + p1.val) * 0.5;
        quads.push({
          pts: [v00, v10, v11, v01],
          z: zAvg,
          fill: col1FieldColor(valAvg, shade),
          stroke: "rgba(15, 23, 42, 0.08)"
        });
      }
    }

    // Add glowing cutaway end-cap faces when sliced (< 355 deg)
    if (st.morphSliceDeg < 355) {
      for (const th of [0, sliceRad]) {
        const ct = Math.cos(th), stn = Math.sin(th);
        const capPts = prof.map((p) => proj(p.x, p.r * ct, p.r * stn));
        const zAvg = capPts.reduce((acc, q) => acc + q.z, 0) / capPts.length - 4;
        quads.push({
          pts: capPts,
          z: zAvg,
          fill: "rgba(15, 76, 129, 0.22)",
          stroke: "#0f4c81",
          isCap: true
        });
      }
    }

    // Painter's algorithm back-to-front sort
    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      for (let k = 1; k < q.pts.length; k++) ctx.lineTo(q.pts[k].sx, q.pts[k].sy);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = q.isCap ? 1.8 : 0.5;
      ctx.stroke();
    }

    // Engineering Callout Annotations (linking 3D zones to concrete deliverables)
    const callouts = [
      {
        pt: proj(0, R_out, 0),
        tx: 22, ty: 52, align: "left",
        title: `胎冠胶料 · 胎冠厚 ${st.morphCur.crown.toFixed(1)} mm`,
        sub: `RRC ${st.morphCur.rrc.toFixed(2)} kg/t · 湿制动 ${specCard.kpis.wet} m`
      },
      {
        pt: proj(W_half * 0.85, R_out * 0.92, 0),
        tx: w - 22, ty: 58, align: "right",
        title: `胎肩蓄热核 · 胎肩厚 ${st.morphCur.shoulder.toFixed(1)} mm`,
        sub: `稳态峰温 ${st.morphCur.tsh.toFixed(1)}°C · 返原 ${specCard.kpis.rev}%`
      },
      {
        pt: proj(-W_half * 0.72, (R_out + R_rim) * 0.55, 0),
        tx: 22, ty: h - 54, align: "left",
        title: `带束层与密炼工艺`,
        sub: `剪切 ${st.morphCur.shear.toFixed(2)}% · 转速 ${specCard.process.rpm.toFixed(1)} rpm`
      },
      {
        pt: proj(W_half * 0.4, R_rim, 0),
        tx: w - 22, ty: h - 54, align: "right",
        title: `硫化定型周期 · ${specCard.kpis.cure_time_s} s`,
        sub: `门尼 ${specCard.kpis.mooney} MU · 焦烧 ${specCard.kpis.scorch_min} min`
      }
    ];

    ctx.font = "600 13px 'Inter', 'Microsoft YaHei', sans-serif";
    for (const c of callouts) {
      ctx.strokeStyle = "rgba(15, 76, 129, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(c.pt.sx, c.pt.sy);
      ctx.lineTo(c.align === "left" ? c.tx + 170 : c.tx - 170, c.ty + 6);
      ctx.stroke();

      ctx.fillStyle = "#0f4c81";
      ctx.beginPath();
      ctx.arc(c.pt.sx, c.pt.sy, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = c.align;
      ctx.fillStyle = "#0f172a";
      ctx.font = "700 13px 'Inter', 'Microsoft YaHei', sans-serif";
      ctx.fillText(c.title, c.tx, c.ty);
      ctx.fillStyle = "#475569";
      ctx.font = "500 12px 'JetBrains Mono', 'Microsoft YaHei', monospace";
      ctx.fillText(c.sub, c.tx, c.ty + 17);
    }

    // Bottom-center spec watermark
    ctx.textAlign = "center";
    ctx.fillStyle = "#0f4c81";
    ctx.font = "700 13px 'JetBrains Mono', monospace";
    const fieldNames = { thermal: "THERMAL FIELD", stress: "BELT SHEAR & STRESS", cure: "CURE DEGREE α" };
    ctx.fillText(`${specCard.size}  ·  ${fieldNames[st.morphField]}  ·  W=${Math.round(st.morphCur.width)}mm  R=${st.morphCur.radius.toFixed(1)}mm`, w * 0.5, h - 14);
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
          <strong>${esc(curRow.spec)}（15 维配方与密炼工艺优化）：</strong>
          历史先验迁移方案在第 <strong>${curRow.transfer_first} 轮</strong>即产出首个全约束可行解（冷启动基线需至第 <strong>${curRow.cold_first} 轮</strong>），16 次评估预算内累计通过 <strong>${curRow.transfer_pass}/16</strong>（冷启动基线 ${curRow.cold_pass}/16）。
          最优方案滚阻系数 <strong>${curRow.transfer_rrc} kg/t</strong>（约束上限 ≤${lim.rrc}）、胎肩最高温 <strong>${curRow.transfer_tsh}°C</strong>（约束上限 ≤${lim.t_sh}°C）。${esc(curRow.note)}。
        `;
      } else {
        const sel = c1.selected_19d[sp];
        insEl.innerHTML = `
          <strong>${esc(curRow.spec)}（19 维配方、工艺与断面几何联合优化）：</strong>
          历史先验迁移方案在第 <strong>${curRow.transfer_first} 轮</strong>即进入全约束可行域（冷启动基线需至第 <strong>${curRow.cold_first} 轮</strong>），14 次评估预算内累计通过 <strong>${curRow.transfer_pass}/14</strong>（冷启动基线 ${curRow.cold_pass}/14）。
          优选交付方案（第 ${curRow.selected_round} 轮）：胎冠厚度 <strong>${curRow.crown_mm} mm</strong>、胎肩厚度 <strong>${curRow.shoulder_mm} mm</strong>、胎肩峰温 <strong>${curRow.tsh}°C</strong>、带束层剪切应变 <strong>${curRow.shear}%</strong>（约束上限 ≤${curRow.shear_lim}%）${sel ? `，综合目标函数值 <strong>${sel.best_feasible_objective.toFixed(4)}</strong>` : ""}。
        `;
      }
    }

    const tblEl = $("#c1SummaryTable");
    if (tblEl) {
      if (dim === "15") {
        tblEl.innerHTML = `
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>目标规格</th><th>先验迁移通过</th><th>冷启动通过</th><th>首次达标轮次 (迁移/冷启动)</th><th>滚阻 kg/t (迁移/冷启动)</th></tr>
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
              <tr><th>目标规格</th><th>先验迁移通过</th><th>冷启动通过</th><th>首次达标 (迁移/冷启动)</th><th>胎冠/胎肩厚 (mm)</th><th>带束层剪切</th></tr>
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
        <div class="ef-ck-title">三款目标规格合并检查点：各阶段累计可行解产出对比（先验迁移 vs 冷启动）</div>
        <div class="ef-ck-row">
          ${ck.map((p) => `
            <div class="ef-ck-cell">
              <div class="ef-ck-r mono">第 ${p.round} 轮（累计 ${p.evals} 次）</div>
              <div class="ef-ck-v mono"><strong>${p.transfer}</strong> vs ${p.cold}</div>
              <div class="ef-ck-d mono">+${p.pp.toFixed(1)} pp</div>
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

            <h5 class="ef-h5" style="margin-top:22px;">对应产线执行装备与设定参数</h5>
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
            <span class="ef-step-tag mono">2.5 工厂试制与质量放行单交接标准（对应产线实机）</span>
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
      <!-- 3.1 Stage 0 -> Stage 3 自进化演进主线 -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">3.1 EvoRL 核心架构消融演进（Stage 0 → Stage 3）</span>
            <h3 class="ef-h3">从静态物理先验到自进化闭环联控的四阶段能力跃迁</h3>
            <p class="ef-lead-sm">每一阶段升级均经过独立消融实验验证，量化评估研发首轮通过率（FA@1）、未见规格泛化能力与制造端闭环稳定性（ISS）：</p>
          </div>
        </div>

        <div class="ef-stage-grid">
          ${ev.stage_evolution.map((s, i) => `
            <div class="ef-stage-col ${s.highlight ? "ef-stage-active" : ""}">
              <div class="ef-kicker mono">STAGE ${i}</div>
              <h4 class="ef-h4">${esc(s.stage)}</h4>
              <div class="ef-stage-nums mono">
                <div><span>首轮通过 FA@1</span><strong>${s.rd_fa1.toFixed(2)}%</strong></div>
                <div><span>未见 SUV19</span><strong>${s.suv19_fa1.toFixed(1)}%</strong></div>
                <div><span>产线一次合格率</span><strong>${s.plant_fpy.toFixed(2)}%</strong></div>
                <div><span>闭环稳定性</span><strong>${esc(s.iss_cert)}</strong></div>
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
            <span class="ef-step-tag mono">3.2 主流商业工业软件与前沿安全强化学习对标基准</span>
            <h3 class="ef-h3">跨 6 项核心工程维度开展定量对比验证</h3>
          </div>
        </div>

        <div id="c3BenchTabs" class="ef-pill-bar" role="tablist" aria-label="自进化算法实测对比维度">
          <button class="ef-pill ${st.evorlTab === "rd32" ? "active" : ""}" data-etab="rd32" type="button">① 研发 32 任务首轮通过率（12 法对标）</button>
          <button class="ef-pill ${st.evorlTab === "llm" ? "active" : ""}" data-etab="llm" type="button">② 物理先验自进化与零回退验证</button>
          <button class="ef-pill ${st.evorlTab === "dual960" ? "active" : ""}" data-etab="dual960" type="button">③ 开放新材料体系 960 轮双头消融</button>
          <button class="ef-pill ${st.evorlTab === "plant120" ? "active" : ""}" data-etab="plant120" type="button">④ 120 场有环产线闭环控制（ISS 认证）</button>
          <button class="ef-pill ${st.evorlTab === "cap720" ? "active" : ""}" data-etab="cap720" type="button">⑤ 720 场全厂产能与夏季高温压力测试</button>
          <button class="ef-pill ${st.evorlTab === "filter36" ? "active" : ""}" data-etab="filter36" type="button">⑥ 36 维 EnKF-BOCPD 状态观测精度</button>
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
          <strong>定量分析结论：</strong>常规无门控大模型符号进化方法（Eureka、FunSearch、LLM-SR）在适配新规格时易导致历史已见规格发生明显精度退化（MaxReg 达 <strong>2.56%–11.04%</strong>）。本平台 UnifiedEvoBrain 通过无量纲 Π 域物理一致性约束与留一证伪门控，将历史规格最大退化率控制在 <strong>0.01%</strong>，同时保持 <strong>100% 首轮通过率</strong>。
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
          <strong>960 轮多种子消融结论：</strong>在常规胶料及开放新材料体系（生物基白炭黑、低 VOC 偶联剂）四项研发任务中，将「目标性能回归」与「物理约束可行性判别」解耦为双头网络后，同等预算内累计可行解由 <strong>25 组提升至 36 组（+44%）</strong>，其中开放新材料新能源规格 3 个独立随机种子全部实现 4/4 通过。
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
          <strong>120 场有环产线闭环控制结论：</strong>轮胎制造流程存在返炼胶回掺与热回流正反馈环（开环谱半径 ρ = 1.267 &gt; 1）。对比的 5 种商业预测控制器与多智能体强化学习算法在有环耦合网络下闭环谱半径均大于 1；<strong>本平台 EvoRL Stage 3 将闭环谱半径收敛至 0.5110（满足小增益 ISS 稳定条件），30 步残留偏差归零，首通合格率达 99.79%</strong>。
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
          <strong>720 场全厂标定与夏季高温压力测试结论：</strong>相较传统开环标称工艺（首通率 44.38%、日均返工废胶 10,485.4 kg），本平台在线自适应协同控制在 24 台机台规模下实现 <strong>99.97% 首通合格率</strong>、<strong>100% 安全红线遵守</strong>及 <strong>2,782.8 条/日净产出（+28.56%）</strong>，日均返工废胶降至 <strong>14.6 kg</strong>；夏季冷却水温骤升工况下仍维持 <strong>95.42%</strong> 首通率。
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
          <strong>36 维在线状态观测与变点检测结论：</strong>采用 36 维集合卡尔曼滤波（EnKF）融合重尾 Student-t 贝叶斯在线变点检测（BOCPD），可准确区分来料门尼阶跃漂移与传感器离群噪声。1 步预测 MAE 仅 <strong>0.0143</strong>，协方差校准比 <strong>1.0472</strong>（接近理想值 1.0），显著优于传统 EKF/UKF（校准比 2.85× 过度自信）及商业增广卡尔曼滤波。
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
            <span class="ef-step-tag mono">4.1 公开工业实测数据集基准验证（10 套公开集 · 65,619 条记录）</span>
            <h3 class="ef-h3">面向公开真实工业与材料数据集的跨领域泛化精度验证</h3>
            <p class="ef-lead-sm">涵盖 Mendeley 硫化天然胶、UCI 多组分材料与设备监测集、OpenML 强滞后化工软测量集及 NASA 连续物理场数据集，所有对比指标均可在公开数据集上独立复现。</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>公开实测数据集</th><th>样本规模</th><th>对应工程任务</th><th>本平台实测性能</th><th>主流对比基线</th><th>工程迁移价值</th></tr>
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
            <span class="ef-step-tag mono">4.2 轮胎橡胶垂直领域三轨合规语料库（4,553 条 · 零机密入训）</span>
            <h3 class="ef-h3">零机密数据接触下的多轨物理筛选与安全对齐语料体系</h3>
            <p class="ef-lead-sm">将垂直领域训练语料解耦为可制造物理配方轨、专家纠偏推理轨与工单流程越权拒答轨，并经全库机密指纹审计，确保零厂内机密、零航空配方及零评测集泄露。</p>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>数据轨道</th><th>规模</th><th>覆盖范围</th><th>质量与合规审计指标</th><th>建模作用</th></tr>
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
                <span class="ef-step-tag mono">4.3 24 规格冻结留出集评测（960 场配对仿真）</span>
                <h4 class="ef-h4">训练池与评测集零重合，严格抑制边界饱和投机</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>评测臂</th><th>综合效用 Mean U ↑</th><th>可行率 ↑</th><th>pass⁴ ↑</th><th>边界饱和率 (≤15%)</th><th>认证裁决</th></tr>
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
            <p class="ef-note-sm">无内点约束演化臂虽达到高表观效用，但边界饱和率高达 41.67%（触发 Goodhart 门禁拦截）；引入内点工艺裕度约束后，边界饱和率收敛至 <strong>4.06%</strong>，同时保持 <strong>100% 跨规格可行率</strong>。</p>
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <div>
                <span class="ef-step-tag mono">4.4 真实 CalculiX 2.24 三维有限元双轨独立复核（816 次实算）</span>
                <h4 class="ef-h4">直连三维非线性求解器进行端到端真机闭环验证</h4>
              </div>
            </div>
            <div class="data-table-wrap">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>复核臂</th><th>Track 1 直迁可行率</th><th>Track 2 真机 Mean U</th><th>Track 2 真机可行率</th><th>真机边界饱和率</th><th>真机门禁裁决</th></tr>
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
            <p class="ef-note-sm">在 6 类民用规格的 816 次真实 CalculiX 2.24 求解复核中，其余对比臂均因参数边界饱和（21.67%–62.78%）触发告警，<strong>仅本平台内点演化臂实现零告警通过（饱和率 5.56%），真机综合效用较人工基准提升 +33.8%</strong>。</p>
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
