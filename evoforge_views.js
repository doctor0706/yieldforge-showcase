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
    // Channel 2 state (3-Layer First-Article Feasibility)
    faLayerIdx: 0, // 0:L1, 1:L2, 2:L3
    faResultTab: "e1_layer1", // 'e1_layer1' | 'e2_launch' | 'e3_shopfloor' | 'e4_generalize'
    faPhase: 0,
    mouldStock: "demand_scaled",
    windowDays: 3,
    deltaIv: "fifo_4",
    // Channel 3 state
    evorlTab: "rd32", // 'rd32' | 'llm' | 'dual960' | 'plant120' | 'cap720' | 'filter36'
    // Channel 5 (Rubber Datasets) sample inspector tab
    dsSampleTab: "track_a" // 'track_a' | 'material_kb' | 'track_b' | 'track_c'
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
            <div class="ef-kicker">专题一 · 核心工程交付</div>
            <h3 class="ef-portal-title">跨规格轮胎配方、断面结构与制造工艺协同交付</h3>
            <p class="ef-portal-desc">
              支持从成熟规格向新能源、高载荷及重载商用车规格高效扩展，输出可直接用于试制与产线设定的胶料配方与称量单、三维断面几何参数及密炼—压出—硫化工艺窗口，并配备交互式 3D 跨规格动态演示。
            </p>
            <div class="ef-portal-stats mono">
              <span>配方与称量单交付</span>
              <span>3D 动态形态与参数联演</span>
              <span>多物理场有限元复核</span>
            </div>
            <button class="btn-primary ef-jump-btn" data-jump-channel="col1" type="button">进入专题一 · 配方与工艺交付</button>
          </div>

          <div class="ef-portal-col">
            <div class="ef-kicker">专题二 · 首件可行性三层闭环</div>
            <h3 class="ef-portal-title">研发经验沉淀、产线转产稳控与车间首检错峰排程</h3>
            <p class="ef-portal-desc">
              围绕“减少首件试制返工与换模锁机”，打通研发内点预筛、产线前馈稳控与车间错峰排检三层工程方案。配备 3D 三层闭环架构图、四岗位操作流程及仿真验证对比。
            </p>
            <div class="ef-portal-stats mono">
              <span>研发内点安全预筛</span>
              <span>产线转产前馈稳控</span>
              <span>车间首检错峰排程</span>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn-primary ef-jump-btn" data-jump-channel="col2" type="button">进入专题二 · 首件三层闭环</button>
              <button class="btn-secondary ef-jump-btn" data-jump-channel="datasets" type="button">数据集与保密安全</button>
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
            <h4 class="ef-h4">多组分胶料配方与车间称量单</h4>
            <div class="ef-deliver-chips mono">
              <span>phr 研发配比</span><span>车次称量清单</span><span>门尼 / 焦烧窗口</span>
            </div>
          </article>

          <article class="ef-deliver-col">
            <div class="ef-deliver-img"><img src="equipment_assets/eq_03_extruder.png" alt="压出压延与断面" loading="lazy" /></div>
            <div class="ef-deliver-head">
              <span class="ef-deliver-num mono">交付件 B</span>
              <span class="ef-deliver-tag">结构与模具</span>
            </div>
            <h4 class="ef-h4">三维断面几何与花纹结构参数</h4>
            <div class="ef-deliver-chips mono">
              <span>胎冠 / 胎肩厚度</span><span>主沟几何比例</span><span>带束层安全裕度</span>
            </div>
          </article>

          <article class="ef-deliver-col">
            <div class="ef-deliver-img"><img src="equipment_assets/eq_05_curing.png" alt="密炼与硫化机台" loading="lazy" /></div>
            <div class="ef-deliver-head">
              <span class="ef-deliver-num mono">交付件 C</span>
              <span class="ef-deliver-tag">密炼与硫化</span>
            </div>
            <h4 class="ef-h4">机台工艺设定与精细有限元报告</h4>
            <div class="ef-deliver-chips mono">
              <span>密炼转速 / 水温</span><span>硫化工艺周期</span><span>三维热力场终检</span>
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

      <!-- 1.4 标准工程交付单实例（多规格配方 + 工艺 + 设备映射） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">1.4 典型规格工程交付单实例</span>
            <h3 class="ef-h3">按产品型号查看胶料配比、多物理场安全裕度及对应机台设定</h3>
          </div>
          <div id="c1UnitTabs" class="seg-group" role="tablist" aria-label="配方单位切换">
            <button class="seg-btn ${st.cardUnit === "phr" ? "active" : ""}" data-unit="phr" type="button">研发百份胶 (phr)</button>
            <button class="seg-btn ${st.cardUnit === "kg_200" ? "active" : ""}" data-unit="kg_200" type="button">车间单车称量单 (200 kg)</button>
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
            <h3 class="ef-h3">跨规格失效机理、多轮寻优收敛对照及高精度三维接触终检</h3>
            <p class="ef-lead-sm">以下实测表格基于代表性轮胎型号与仿真算例，定量验证跨规格先验迁移与精细复核的工程收敛效果：</p>
          </div>
        </div>

        <!-- 1.5.1 源规格直接平移失效表 -->
        <div style="margin-bottom:32px;">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 1-1 · 基准源配方直接平移至目标规格的失效机理诊断</h4>
            <span class="mono ef-badge-subtle">实测工况对照（205/55 R16 → 295/60 R22.5）</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th>规格定位</th>
                  <th>产品型号</th>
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

        <!-- 1.5.2 多轮跨规格寻优定量对比 -->
        <div style="margin-bottom:36px;">
          <div class="ef-panel-head" style="align-items:center;">
            <h4 class="ef-h4">图 1-1 / 表 1-2 · 跨规格寻优收敛对照（历史先验迁移 vs 冷启动 vs 无模型基线）</h4>
            <div id="c1DimTabs" class="seg-group" role="tablist" aria-label="选择优化范围">
              <button class="seg-btn ${st.expDim === "15" ? "active" : ""}" data-dim="15" type="button">配方 + 密炼工艺优化（42/48）</button>
              <button class="seg-btn ${st.expDim === "19" ? "active" : ""}" data-dim="19" type="button">配方 + 工艺 + 断面联合优化（36/42）</button>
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
                <h4 class="ef-h4">三款代表规格同预算定量汇总</h4>
                <span id="c1DimBadge" class="mono ef-badge-subtle">联合优化 · 同预算对照</span>
              </div>
              <div id="c1SummaryTable" class="data-table-wrap"></div>
              <div id="c1CheckpointStrip" class="ef-checkpoint-strip"></div>
            </div>
          </div>
        </div>

        <!-- 1.5.3 高精度三维接触有限元终检 -->
        <div>
          <div class="ef-panel-head" style="align-items:center;">
            <h4 class="ef-h4">表 1-3 · 高精度三维接触有限元终检复核（粗网格直投 vs 精细闭环重优化）</h4>
            <div id="c1HifiTabs" class="seg-group" role="tablist" aria-label="精细模型规格切换">
              <button class="seg-btn ${st.hifiSpec === "ev20" ? "active" : ""}" data-hifi="ev20" type="button">新能源 20 寸 (255/45 R20)</button>
              <button class="seg-btn ${st.hifiSpec === "truck225" ? "active" : ""}" data-hifi="truck225" type="button">长途重卡 22.5 寸 (295/60 R22.5)</button>
            </div>
          </div>

          <div id="c1HifiTableWrap" class="data-table-wrap"></div>
          <div id="c1HifiStory" class="ef-story-box"></div>

          <div class="ef-gallery-block">
            <div class="ef-panel-head" style="flex-wrap:wrap;gap:12px;">
              <h4 class="ef-h4">高精度三维单边接触压力与稳态热场实算云图</h4>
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
      title: "选规格 · 定约束",
      role: "研发工程师",
      action: "选定源规格，配置目标尺寸与多项性能安全门限",
      output: "目标工况 + 约束门限集"
    },
    {
      code: "02",
      title: "迁先验 · 协同寻优",
      role: "EvoRL 联合求解引擎",
      action: "迁移历史物理先验，同步求解胶料配比、工艺与断面几何",
      output: "全约束可行候选方案集"
    },
    {
      code: "03",
      title: "3D 有限元终检",
      role: "高精度接触热力求解",
      action: "三维路面接触与稳态热场复核，检出越界自动闭环纠偏",
      output: "三维云图 + 安全裕度报告"
    },
    {
      code: "04",
      title: "出称量单 · 签发机台",
      role: "总工签核 → 产线执行",
      action: "导出车间称量单与密炼/压出/硫化设定，实名签发下发",
      output: "车次称量单 + 机台工艺单"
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

    // Red Dot Gallery Warm Studio Ground
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f7f6f2");
    bg.addColorStop(1, "#eceae3");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle isometric grid lines
    ctx.strokeStyle = "rgba(20, 20, 20, 0.045)";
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

    // Animated connecting 3D conveyor rails + moving Red Dot signal pulses between stations
    for (let i = 0; i < 3; i++) {
      const x1 = padX + i * spanX + platRx * 0.85;
      const x2 = padX + (i + 1) * spanX - platRx * 0.85;
      const isLit = i < st.wfStep;
      ctx.strokeStyle = isLit ? "#d9261c" : "rgba(20, 20, 20, 0.25)";
      ctx.lineWidth = isLit ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, cyBase);
      ctx.lineTo(x2, cyBase);
      ctx.stroke();

      // Animated Red Dot pulse travelling along the rail
      const pulseT = (st.wfPhase * 0.65 + i * 0.33) % 1;
      const px = x1 + (x2 - x1) * pulseT;
      ctx.fillStyle = "#d9261c";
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
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry - hBox);
      ctx.lineTo(cx + rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx - rx, cy - hBox);
      ctx.closePath();
      ctx.fillStyle = topCol;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.fillStyle = leftCol;
      ctx.fill();
      ctx.stroke();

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

    // Draw 4 interactive 3D isometric engineering stations (Red Dot Carbon / Ceramic / Vermilion)
    for (let i = 0; i < 4; i++) {
      const cx = padX + i * spanX;
      const active = i === st.wfStep;
      const floatY = active ? Math.sin(st.wfPhase * 3.2) * 4.5 - 6 : 0;
      const y0 = cyBase + floatY;

      // Ground drop shadow
      ctx.fillStyle = active ? "rgba(217, 38, 28, 0.14)" : "rgba(20, 20, 20, 0.08)";
      ctx.beginPath();
      ctx.ellipse(cx, cyBase + depth + 10, platRx * 0.85, platRy * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main 3D isometric pedestal
      drawIsoBox(
        cx, y0 + depth, platRx, platRy, depth,
        active ? "#ffffff" : "#f2f0ea",
        active ? "#222222" : "#d4d0c8",
        active ? "#111111" : "#b5b0a6",
        active ? "#141414" : "rgba(20,20,20,0.22)"
      );

      // Station-specific 3D mini emblem sitting atop the pedestal
      const ey = y0 - 8;
      if (i === 0) {
        drawIsoBox(cx - 18, ey, 14, 7, 26, "#f7f6f2", "#55524d", "#2c2b28", "#141414");
        drawIsoBox(cx + 2, ey + 5, 14, 7, 40, "#fde8e7", "#d9261c", "#9e1912", "#8a150f");
        drawIsoBox(cx + 22, ey - 2, 14, 7, 32, "#ffffff", "#3a3834", "#181818", "#141414");
      } else if (i === 1) {
        drawIsoBox(cx, ey + 6, 30, 14, 14, "#e8e5dd", "#757068", "#4d4a44", "#2a2926");
        drawIsoBox(cx, ey - 10, 26, 12, 14, "#f7f6f2", "#33312e", "#161616", "#141414");
        drawIsoBox(cx, ey - 26, 20, 9, 14, "#fde8e7", "#d9261c", "#a11a12", "#8a150f");
      } else if (i === 2) {
        ctx.save();
        ctx.translate(cx, ey - 22);
        const grd = ctx.createRadialGradient(-4, -4, 4, 0, 0, 28);
        grd.addColorStop(0, "#2b2b2b");
        grd.addColorStop(0.55, "#78736a");
        grd.addColorStop(0.82, "#c68618");
        grd.addColorStop(1, "#d9261c");
        ctx.strokeStyle = grd;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 18, -0.25, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 29, 23, -0.25, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      } else {
        drawIsoBox(cx - 14, ey + 2, 24, 12, 28, "#ffffff", "#262626", "#111111", "#141414");
        drawIsoBox(cx + 18, ey + 6, 18, 9, 20, "#f5f3ee", "#5e5a53", "#363430", "#141414");
        // Signature Red Dot checkmark badge floating above
        ctx.fillStyle = "#d9261c";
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

      // Station step label above & title below (Times New Roman + 宋体)
      const meta = WF_STEPS_META[i];
      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#d9261c" : "#706d67";
      ctx.font = "700 13px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(`STEP ${meta.code}`, cx, 32);

      ctx.fillStyle = active ? "#141414" : "#42403c";
      ctx.font = active ? "700 17px 'Times New Roman', 'Songti SC', 'SimSun', serif" : "600 15.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(meta.title, cx, h - 42);

      ctx.fillStyle = active ? "#d9261c" : "#706d67";
      ctx.font = "500 13.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(meta.output, cx, h - 19);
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
      const panel2 = $("#channel-col2");
      if (panel2 && !panel2.hidden && REPORT) {
        st.faPhase += dt;
        drawCol2ThreeLayer3D();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function col1FieldColor(t, shade) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [36, 36, 36]],
      [0.35, [110, 105, 98]],
      [0.68, [198, 134, 24]],
      [1.00, [217, 38, 28]]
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
    return "rgb(217,38,28)";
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

    // Warm Red Dot Gallery Studio Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f7f6f2");
    bg.addColorStop(1, "#eae7e0");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle precision hairline grid
    ctx.strokeStyle = "rgba(20, 20, 20, 0.055)";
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
          stroke: "rgba(20, 20, 20, 0.10)"
        });
      }
    }

    // Add Red Dot highlighted cutaway end-cap faces when sliced (< 355 deg)
    if (st.morphSliceDeg < 355) {
      for (const th of [0, sliceRad]) {
        const ct = Math.cos(th), stn = Math.sin(th);
        const capPts = prof.map((p) => proj(p.x, p.r * ct, p.r * stn));
        const zAvg = capPts.reduce((acc, q) => acc + q.z, 0) / capPts.length - 4;
        quads.push({
          pts: capPts,
          z: zAvg,
          fill: "rgba(217, 38, 28, 0.18)",
          stroke: "#d9261c",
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

    ctx.font = "600 13.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
    for (const c of callouts) {
      ctx.strokeStyle = "rgba(217, 38, 28, 0.62)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(c.pt.sx, c.pt.sy);
      ctx.lineTo(c.align === "left" ? c.tx + 170 : c.tx - 170, c.ty + 6);
      ctx.stroke();

      ctx.fillStyle = "#d9261c";
      ctx.beginPath();
      ctx.arc(c.pt.sx, c.pt.sy, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = c.align;
      ctx.fillStyle = "#141414";
      ctx.font = "700 13.8px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(c.title, c.tx, c.ty);
      ctx.fillStyle = "#524f49";
      ctx.font = "500 12.8px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(c.sub, c.tx, c.ty + 18);
    }

    // Bottom-center spec watermark
    ctx.textAlign = "center";
    ctx.fillStyle = "#141414";
    ctx.font = "700 13.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
    const fieldNames = { thermal: "THERMAL FIELD", stress: "BELT SHEAR & STRESS", cure: "CURE DEGREE α" };
    ctx.fillText(`${specCard.size}  ·  ${fieldNames[st.morphField]}  ·  W=${Math.round(st.morphCur.width)} mm  R=${st.morphCur.radius.toFixed(1)} mm`, w * 0.5, h - 14);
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
    const modeTitle = dim === "15" ? "配方与密炼工艺优化" : "配方、工艺与断面联合优化";
    const titleEl = $("#c1ChartTitle");
    if (titleEl) titleEl.textContent = `${lim.name} · ${modeTitle}（1–${maxRound} 轮）`;
    const dimBadge = $("#c1DimBadge");
    if (dimBadge) dimBadge.textContent = dim === "15" ? "配方+工艺 · 三规格合计 48 次评估" : "配方+工艺+断面 · 三规格合计 42 次评估";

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
          { name: "历史先验迁移", color: "#d9261c", dash: "", pts: tArr.map((r) => [r.round, r.cum_pass]) },
          { name: "冷启动基线", color: "#222222", dash: "6,4", pts: cArr.map((r) => [r.round, r.cum_pass]) },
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
          <strong>${esc(curRow.spec)}（配方与密炼工艺优化实测）：</strong>
          历史先验迁移方案在第 <strong>${curRow.transfer_first} 轮</strong>即产出首个全约束可行解（冷启动基线需至第 <strong>${curRow.cold_first} 轮</strong>），16 次评估预算内累计通过 <strong>${curRow.transfer_pass}/16</strong>（冷启动基线 ${curRow.cold_pass}/16）。
          最优方案滚阻系数 <strong>${curRow.transfer_rrc} kg/t</strong>（约束上限 ≤${lim.rrc}）、胎肩最高温 <strong>${curRow.transfer_tsh}°C</strong>（约束上限 ≤${lim.t_sh}°C）。${esc(curRow.note)}。
        `;
      } else {
        const sel = c1.selected_19d[sp];
        insEl.innerHTML = `
          <strong>${esc(curRow.spec)}（配方、工艺与断面联合优化实测）：</strong>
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
          <span class="badge-pass">全约束达标</span>
        </div>

        <div class="ef-two-col" style="margin-top:20px;">
          <div>
            <h5 class="ef-h5">多组分胶料配方清单（${isPhr ? `合计 ${card.total_phr} phr` : "200 kg 密炼车次称量单"}）</h5>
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
                  <div class="ef-ce-meta">对应左侧配方体系（${card.total_phr} phr / 200 kg 称量），检测门尼 ${k.mooney} MU 与焦烧 ${k.scorch_min} min</div>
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
  // CHANNEL 2: 专题二 · 首件可行性三层闭环（交付与流程优先，实测对比支撑）
  // =========================================================================
  function renderColumn2() {
    const root = $("#col2Root");
    if (!root) return;
    const c2 = REPORT.column2_first_article;
    const layers = c2.three_layers_overview || [];
    const steps = c2.usage_steps || [];

    root.innerHTML = `
      <!-- 2.1 三层首件可行性闭环架构（3D 等轴测交互图 + 点击看每层做什么） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">2.1 三层闭环架构 · WHAT WE BUILT</span>
            <h3 class="ef-h3">首件可行性不是单点问题：研发、制造与排产三层贯通闭环</h3>
          </div>
          <div id="c2LayerTabs" class="seg-group" role="tablist" aria-label="切换三层闭环视图">
            <button class="seg-btn ${st.faLayerIdx === 0 ? "active" : ""}" data-flayer="0" type="button">Layer 01 · 研发内点预筛</button>
            <button class="seg-btn ${st.faLayerIdx === 1 ? "active" : ""}" data-flayer="1" type="button">Layer 02 · 转产首批稳控</button>
            <button class="seg-btn ${st.faLayerIdx === 2 ? "active" : ""}" data-flayer="2" type="button">Layer 03 · 车间错峰排检</button>
          </div>
        </div>

        <div class="ef-wf3d-stage">
          <canvas id="col2ThreeLayer3DCanvas" width="1280" height="310"></canvas>
        </div>
        <div id="c2LayerDetailBar" class="ef-wf3d-bar"></div>

        <div class="ef-deliver-grid" style="margin-top:26px;">
          ${layers.map((l, idx) => {
            const eqImgs = ["equipment_assets/eq_lab_mooney.png", "equipment_assets/eq_02_banbury.png", "equipment_assets/eq_06_ufdb_xray.png"];
            return `
              <article class="ef-deliver-col ${idx === st.faLayerIdx ? "ef-layer-focus" : ""}">
                <div class="ef-deliver-img"><img src="${eqImgs[idx]}" alt="${esc(l.title)}" loading="lazy" /></div>
                <div class="ef-deliver-head">
                  <span class="ef-deliver-num mono">${esc(l.code)}</span>
                  <span class="ef-deliver-tag">${esc(l.short)}</span>
                </div>
                <h4 class="ef-h4">${esc(l.title)}</h4>
                <p class="ef-deliver-desc"><strong>核心方案：</strong>${esc(l.what_we_did)}</p>
                <div class="ef-deliver-meta">
                  <div><strong>解决痛点：</strong>${esc(l.pain)}</div>
                  <div><strong>标准交付件：</strong><span style="color:var(--accent-primary);font-weight:700;">${esc(l.deliverable)}</span></div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </div>

      <!-- 2.2 工厂团队怎么用（四步闭环操作流程，清晰精炼） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">2.2 现场使用流程 · HOW TEAMS USE IT</span>
            <h3 class="ef-h3">研发、工艺、计划与质检四岗位协同工作流</h3>
          </div>
        </div>
        <div class="ef-workflow-grid">
          ${steps.map((s) => `
            <div class="ef-wf-step">
              <div class="ef-deliver-head">
                <span class="ef-wf-num mono">${esc(s.step)}</span>
                <span class="ef-deliver-tag">${esc(s.role)}</span>
              </div>
              <h4 class="ef-h4">${esc(s.title)}</h4>
              <p class="ef-wf-desc">${esc(s.action)}</p>
              <div class="ef-wf-io mono">交付件：${esc(s.deliverable)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 2.3 仿真验证与方法对比参考（置于方案与流程之后，作为技术支撑） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">2.3 仿真验证参考 · SIMULATION BENCHMARKS</span>
            <h3 class="ef-h3">多场景仿真对照数据（供技术评估参考）</h3>
          </div>
        </div>

        <div id="c2ResultTabs" class="ef-pill-bar" role="tablist" aria-label="切换首件三层仿真参考">
          <button class="ef-pill ${st.faResultTab === "e1_layer1" ? "active" : ""}" data-rtab="e1_layer1" type="button">① Layer 01 · 研发经验沉淀与内点预筛实测</button>
          <button class="ef-pill ${st.faResultTab === "e2_launch" ? "active" : ""}" data-rtab="e2_launch" type="button">② Layer 02 · 多规格转产稳控与因果对照</button>
          <button class="ef-pill ${st.faResultTab === "e3_shopfloor" ? "active" : ""}" data-rtab="e3_shopfloor" type="button">③ Layer 03 · 车间首检错峰排程仿真对照</button>
          <button class="ef-pill ${st.faResultTab === "e4_generalize" ? "active" : ""}" data-rtab="e4_generalize" type="button">④ 跨领域通用性验证</button>
        </div>

        <div id="c2ResultStage"></div>
      </div>

      <!-- 2.4 折叠附录：历史 900 次订单簿回放交互模拟器与单批次 38.4h 锁机轨迹 -->
      <div class="ef-subblock">
        <details class="ef-archive-details" style="margin-top:0;padding-top:0;border-top:0;">
          <summary class="ef-archive-summary">展开附录：单批次首检失败锁机 38.4 h 事件链 & 900 次合批窗口/工位交互回放器</summary>
          <div style="margin-top:22px;">
            <div class="ef-panel-head">
              <h4 class="ef-h4">${esc(c2.batch6_case.title)}</h4>
              <span class="mono ef-badge-subtle">扣留—调机—复检闭环回放</span>
            </div>
            <div class="ef-timeline" style="margin-bottom:28px;">
              ${c2.batch6_case.events.map((ev) => `
                <div class="ef-tl-item ef-tl-${esc(ev.status)}">
                  <div class="ef-tl-time mono">${ev.time_h.toFixed(2)} h${ev.end_h ? ` – ${ev.end_h.toFixed(2)} h` : ""}</div>
                  <div class="ef-tl-title">${esc(ev.label)} <span class="ef-tl-delta mono">${esc(ev.hold_delta)}</span></div>
                  <p class="ef-tl-detail">${esc(ev.detail)}</p>
                </div>
              `).join("")}
            </div>

            <div class="ef-filter-bar">
              <div class="ef-filter-group">
                <span class="ef-filter-label">模具配置方案：</span>
                <div id="c2MouldTabs" class="seg-group" role="tablist">
                  <button class="seg-btn ${st.mouldStock === "demand_scaled" ? "active" : ""}" data-mould="demand_scaled" type="button">按需求增配模具</button>
                  <button class="seg-btn ${st.mouldStock === "archived" ? "active" : ""}" data-mould="archived" type="button">历史模具存量</button>
                </div>
              </div>
              <div class="ef-filter-group">
                <span class="ef-filter-label">合批窗口：</span>
                <div id="c2WinTabs" class="seg-group" role="tablist">
                  <button class="seg-btn ${st.windowDays === 1 ? "active" : ""}" data-win="1" type="button">1 天</button>
                  <button class="seg-btn ${st.windowDays === 3 ? "active" : ""}" data-win="3" type="button">3 天（基准）</button>
                  <button class="seg-btn ${st.windowDays === 5 ? "active" : ""}" data-win="5" type="button">5 天</button>
                </div>
              </div>
            </div>

            <div class="ef-two-col">
              <div class="ef-col-panel">
                <div class="ef-panel-head">
                  <h4 class="ef-h4">5 种首检策略同组对比（30 份订单簿均值）</h4>
                  <span id="c2FilterBadge" class="mono ef-badge-subtle">增配模具 · 3 天合批</span>
                </div>
                <div id="c2ReplayTable" class="data-table-wrap"></div>
                <div id="c2ReplaySummaryNote" class="ef-insight-note"></div>
              </div>
              <div class="ef-col-panel">
                <div class="ef-panel-head" style="flex-wrap:wrap;gap:10px;">
                  <h4 class="ef-h4">30 份订单簿逐份净收益分布</h4>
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
        </details>
      </div>
    `;

    // Bind 3-layer selector & 3D canvas click (auto-syncs Layer 01/02/03 with corresponding result tab!)
    const layerToResTab = ["e1_layer1", "e2_launch", "e3_shopfloor"];
    function selectCol2Layer(idx) {
      st.faLayerIdx = idx;
      $$("#c2LayerTabs .seg-btn", root).forEach((b, i) => b.classList.toggle("active", i === idx));
      renderCol2LayerDetail();
      const targetTab = layerToResTab[idx];
      if (targetTab && st.faResultTab !== targetTab) {
        st.faResultTab = targetTab;
        $$("#c2ResultTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b.getAttribute("data-rtab") === targetTab));
        renderCol2ResultStage();
      }
    }
    $$("#c2LayerTabs .seg-btn", root).forEach((btn) => {
      btn.addEventListener("click", () => selectCol2Layer(Number(btn.getAttribute("data-flayer"))));
    });
    const c2Canvas = $("#col2ThreeLayer3DCanvas", root);
    if (c2Canvas) {
      c2Canvas.addEventListener("click", (e) => {
        const rect = c2Canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        const idx = Math.max(0, Math.min(2, Math.floor(relX * 3)));
        selectCol2Layer(idx);
      });
    }

    // Bind 3-result tabs
    $$("#c2ResultTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.faResultTab = btn.getAttribute("data-rtab");
        $$("#c2ResultTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        renderCol2ResultStage();
      });
    });

    // Bind appendix replay simulator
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

    renderCol2LayerDetail();
    renderCol2ResultStage();
    updateColumn2Replay();
  }

  function renderCol2LayerDetail() {
    const bar = $("#c2LayerDetailBar");
    if (!bar || !REPORT) return;
    const layers = REPORT.column2_first_article.three_layers_overview || [];
    const cur = layers[st.faLayerIdx] || layers[0];
    if (!cur) return;
    bar.innerHTML = `
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">当前层级</span><strong>${esc(cur.code)} · ${esc(cur.title)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">对接部门与机台</span><strong>${esc(cur.dept_equip)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">工程实现机制</span><strong>${esc(cur.what_we_did)}</strong></div>
      <div class="ef-wf3d-cell"><span class="mono ef-wf3d-k">标准交付产物</span><strong style="color:var(--accent-primary)">${esc(cur.deliverable)}</strong></div>
    `;
  }

  function drawCol2ThreeLayer3D() {
    const canvas = $("#col2ThreeLayer3DCanvas");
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

    // Warm Red Dot Gallery Studio Ground
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f7f6f2");
    bg.addColorStop(1, "#eceae3");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(20, 20, 20, 0.045)";
    ctx.lineWidth = 1;
    for (let x = -h; x < w + h; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h * 0.65, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * 0.65, 0); ctx.stroke();
    }

    const padX = Math.max(110, w * 0.18);
    const spanX = (w - padX * 2) / 2;
    const cyBase = h * 0.56;
    const platRx = Math.min(115, spanX * 0.34);
    const platRy = platRx * 0.40;
    const depth = 16;

    // Forward links (L1 -> L2 -> L3) + closed-loop feedback arc (L3 -> L1)
    for (let i = 0; i < 2; i++) {
      const x1 = padX + i * spanX + platRx * 0.85;
      const x2 = padX + (i + 1) * spanX - platRx * 0.85;
      ctx.strokeStyle = "#d9261c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, cyBase);
      ctx.lineTo(x2, cyBase);
      ctx.stroke();

      const tPulse = (st.faPhase * 0.55 + i * 0.5) % 1;
      ctx.fillStyle = "#d9261c";
      ctx.beginPath();
      ctx.arc(x1 + (x2 - x1) * tPulse, cyBase, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x2 - 9, cyBase - 5);
      ctx.lineTo(x2, cyBase);
      ctx.lineTo(x2 - 9, cyBase + 5);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#524f49";
      ctx.font = "600 12.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(i === 0 ? "内点稳健配方 → 产线前馈" : "低返工率 → 错峰排检联动", (x1 + x2) * 0.5, cyBase - 12);
    }

    // Closed-loop feedback dashed arc at top (L3 -> L1 experience update)
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(20, 20, 20, 0.35)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padX + spanX * 2, 46);
    ctx.quadraticCurveTo(padX + spanX, 14, padX, 46);
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = "#524f49";
    ctx.font = "600 12.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
    ctx.fillText("实测结果闭环回写 · 持续沉淀经验先验", padX + spanX, 24);

    function drawIso(cx, cy, rx, ry, hBox, topC, leftC, rightC, strokeC) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry - hBox); ctx.lineTo(cx + rx, cy - hBox);
      ctx.lineTo(cx, cy + ry - hBox); ctx.lineTo(cx - rx, cy - hBox);
      ctx.closePath(); ctx.fillStyle = topC; ctx.fill(); ctx.strokeStyle = strokeC; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy - hBox); ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx, cy + ry); ctx.lineTo(cx - rx, cy);
      ctx.closePath(); ctx.fillStyle = leftC; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + rx, cy - hBox); ctx.lineTo(cx, cy + ry - hBox);
      ctx.lineTo(cx, cy + ry); ctx.lineTo(cx + rx, cy);
      ctx.closePath(); ctx.fillStyle = rightC; ctx.fill(); ctx.stroke();
    }

    const titles = [
      { code: "LAYER 01", title: "研发端 · 经验沉淀与内点预筛", sub: "先验迁移 · 预留公差裕度" },
      { code: "LAYER 02", title: "制造端 · 研发参数直通稳控", sub: "前馈补偿 · 抑制回流波动" },
      { code: "LAYER 03", title: "车间端 · 首检错峰智能排程", sub: "工位约束 · 缓解换模排队" }
    ];

    for (let i = 0; i < 3; i++) {
      const cx = padX + i * spanX;
      const active = i === st.faLayerIdx;
      const floatY = active ? Math.sin(st.faPhase * 3.0) * 4 - 6 : 0;
      const y0 = cyBase + floatY;

      ctx.fillStyle = active ? "rgba(217, 38, 28, 0.14)" : "rgba(20, 20, 20, 0.08)";
      ctx.beginPath();
      ctx.ellipse(cx, cyBase + depth + 10, platRx * 0.85, platRy * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      drawIso(
        cx, y0 + depth, platRx, platRy, depth,
        active ? "#ffffff" : "#f2f0ea",
        active ? "#222222" : "#d4d0c8",
        active ? "#111111" : "#b5b0a6",
        active ? "#141414" : "rgba(20,20,20,0.22)"
      );

      const ey = y0 - 8;
      if (i === 0) {
        // Layer 1: Stacked prior + safe interior sphere/cube
        drawIso(cx, ey + 6, 34, 15, 16, "#e8e5dd", "#757068", "#4d4a44", "#2a2926");
        drawIso(cx, ey - 14, 24, 11, 20, "#fde8e7", "#d9261c", "#9e1912", "#8a150f");
      } else if (i === 1) {
        // Layer 2: 3-stage coupled factory blocks (Mixing -> Extrusion -> Curing)
        drawIso(cx - 32, ey + 4, 16, 8, 24, "#f7f6f2", "#55524d", "#2c2b28", "#141414");
        drawIso(cx, ey + 2, 16, 8, 32, "#fde8e7", "#d9261c", "#9e1912", "#8a150f");
        drawIso(cx + 32, ey + 4, 16, 8, 28, "#ffffff", "#222222", "#111111", "#141414");
      } else {
        // Layer 3: Staggered timeline blocks (zero queue collision)
        drawIso(cx - 26, ey - 8, 22, 9, 10, "#ffffff", "#222222", "#111111", "#141414");
        drawIso(cx + 4, ey + 6, 22, 9, 10, "#fde8e7", "#d9261c", "#9e1912", "#8a150f");
        drawIso(cx + 30, ey - 2, 20, 8, 10, "#dcfce7", "#1b6e4a", "#114d33", "#114d33");
      }

      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#d9261c" : "#706d67";
      ctx.font = "700 13px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(titles[i].code, cx, 66);

      ctx.fillStyle = active ? "#141414" : "#42403c";
      ctx.font = active ? "700 17px 'Times New Roman', 'Songti SC', 'SimSun', serif" : "600 15.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(titles[i].title, cx, h - 40);

      ctx.fillStyle = active ? "#d9261c" : "#706d67";
      ctx.font = "600 13.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText(titles[i].sub, cx, h - 18);
    }
  }

  function renderCol2ResultStage() {
    const stage = $("#c2ResultStage");
    if (!stage || !REPORT) return;
    const c2 = REPORT.column2_first_article;

    if (st.faResultTab === "e1_layer1") {
      const l1 = c2.layer1_rd_evidence || {};
      const intRows = l1.interior_margin_real_ccx || [];
      const sedRows = l1.experience_sedimentation || [];
      const extRows = l1.external_rd_compare || [];
      const ood = l1.ood_thermal_6fold || {};

      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:26px;">
          <strong>Layer 01 真实实验验证摘要：</strong>${esc(l1.summary_note || "")}
        </div>

        <!-- 1. 真机 CalculiX 2.24 内点安全裕度验证（最扎实、不夸大的真实数据） -->
        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 2-0 / 表 2-0 · 真机 CalculiX 2.24 内点安全裕度实测（越低代表越远离工艺极限、越适合量产）</h4>
            <span class="mono ef-badge-subtle">6 规格 × 816 次真实三维有限元</span>
          </div>
          <div class="ef-chart-canvas-box" style="margin-bottom:16px;">
            ${buildHorizBarSvg(intRows.map((r) => ({
              label: r.arm,
              val: r.t2_sat_pct,
              text: `边界饱和 ${r.t2_sat_pct.toFixed(1)}% · 真机效用 ${r.t2_u.toFixed(3)}`,
              highlight: !!r.highlight
            })), 70, { wide: true })}
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:240px;">研发预筛策略版本</th>
                  <th class="num-col">真机综合效用 ↑</th>
                  <th class="num-col">真机可行率 ↑</th>
                  <th class="num-col">直迁贴边率 (≤15%)</th>
                  <th class="num-col">闭环贴边率 (≤15%)</th>
                  <th style="min-width:260px;">工程验收判定</th>
                </tr>
              </thead>
              <tbody>
                ${intRows.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.arm)}</strong></td>
                    <td class="num-col"><strong>${r.t2_u.toFixed(4)}</strong></td>
                    <td class="num-col">${r.t2_feas_pct.toFixed(1)}%</td>
                    <td class="num-col">${r.t1_sat_pct.toFixed(1)}%</td>
                    <td class="num-col"><strong style="color:${r.t2_sat_pct <= 15 ? "var(--status-pass)" : "var(--status-fail)"}">${r.t2_sat_pct.toFixed(1)}%</strong></td>
                    <td>${r.highlight ? `<span class="badge-pass">${esc(r.verdict)}</span>` : esc(r.verdict)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div class="ef-insight-note" style="margin-top:14px;">
            <strong>为何这一组实验最能打消研发总工顾虑？</strong>无内点约束版虽然把真机效用刷到 0.630，但 62.8% 的参数顶死在工艺极限上（进车间一波动即报废）；本平台内点安全预筛主动留足公差余量，将边界饱和率压至 <strong>5.6%</strong>，成为全场唯一零告警通过方案，同时真机综合效用较人工手调提升 <strong>+33.8%</strong>。
          </div>
        </div>

        <!-- 2. 研发经验沉淀防遗忘验证（Gap 2: 对比 Eureka / FunSearch / LLM-SR） -->
        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 2-A · 研发经验沉淀对比：吸收新规格后历史老规格最大退化率（MaxReg，越低越好）</h4>
            <span class="mono ef-badge-subtle">1,120 次真实 FEM × 4 随机种子</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:250px;">经验沉淀 / 物理进化方法</th>
                  <th>来源与机制</th>
                  <th class="num-col">未见规格 RMSE</th>
                  <th class="num-col">重卡外推 RMSE</th>
                  <th class="num-col">老规格最大退化 ↓</th>
                  <th class="num-col">老规格回访通过</th>
                  <th style="min-width:190px;">实测结论</th>
                </tr>
              </thead>
              <tbody>
                ${sedRows.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.name)}</strong></td>
                    <td>${esc(r.source)}</td>
                    <td class="num-col">${r.ood_rmse.toFixed(4)}</td>
                    <td class="num-col">${r.truck_ood.toFixed(4)}</td>
                    <td class="num-col"><strong style="color:${r.max_reg_pct <= 0.1 ? "var(--status-pass)" : "var(--status-fail)"}">${r.max_reg_pct.toFixed(2)}%</strong></td>
                    <td class="num-col">${r.revisit_pct.toFixed(1)}%</td>
                    <td>${esc(r.verdict)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          ${ood.note ? `<div class="ef-insight-note" style="margin-top:14px;"><strong>6 折留一未见规格（LOSO）真机热力外推验证：</strong>${esc(ood.note)}</div>` : ""}
        </div>

        <!-- 3. 首次找到可行方案平均所需轮次对比（TTFF，对比商业软件与安全 RL） -->
        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 2-B / 表 2-B · 跨规格首次找到全达标方案平均轮次（TTFF，越接近 1.0 越省试制）</h4>
            <span class="mono ef-badge-subtle">1,600 次真实 CalculiX 2.24 外部对标</span>
          </div>
          <div class="ef-chart-canvas-box" style="margin-bottom:16px;">
            ${buildHorizBarSvg(extRows.map((r) => ({
              label: r.name,
              val: r.ttff,
              text: `均值 ${r.ttff.toFixed(2)} 轮 · 6-KPI ${r.kpi6.toFixed(3)}`,
              highlight: !!r.highlight
            })), 2.6, { wide: true })}
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:260px;">优化方法 / 商业软件</th>
                  <th>类别</th>
                  <th class="num-col">首次达标均值 (轮 ↓)</th>
                  <th class="num-col">综合 6-KPI 误差 ↓</th>
                  <th class="num-col">老规格回访保留 ↑</th>
                </tr>
              </thead>
              <tbody>
                ${extRows.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.name)}</strong></td>
                    <td>${esc(r.group)}</td>
                    <td class="num-col"><strong>${r.ttff.toFixed(2)} 轮</strong></td>
                    <td class="num-col">${r.kpi6.toFixed(4)}</td>
                    <td class="num-col">${r.revisit_pct.toFixed(1)}%</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      return;
    }

    if (st.faResultTab === "e3_shopfloor") {
      const pvr = c2.e3_paper_vs_real || [];
      const ladder = c2.e3_coupling_ladder || [];
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:26px;">
          <strong>仿真对照摘要（30 份模拟订单簿均值）：</strong>同为 2 个并发质检工位时，常规排产因集中换模产生 3,363 h 月度排队；引入首检错峰排程后排队降至 <strong>1,349 h</strong>；叠加前两层降低首检返工率后，2 工位下排队进一步降至 <strong>1,003.5 h</strong>（复检由 187 次降至 47 次），配套 4 工位时可压至 <strong>66.5 h</strong>。
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 2-1 · 三层闭环连锁成效：月度首检排队耗时对比（机台·小时，越低越好）</h4>
            <span class="mono ef-badge-subtle">30 份订单簿均值</span>
          </div>
          <div class="ef-chart-canvas-box">
            ${buildHorizBarSvg(ladder.map((r) => ({
              label: r.short,
              val: r.queue_h,
              text: `${r.queue_h.toFixed(0)} h（复检 ${r.retests.toFixed(0)} 次）`,
              highlight: !!r.highlight
            })), 4600, { wide: true })}
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 2-1 · 三层闭环各阶段定量明细</h4>
            <span class="mono ef-badge-subtle">同订单簿配对统计</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:260px;">方案阶段</th>
                  <th class="num-col">排队耗时 (h)</th>
                  <th class="num-col">月复检次数</th>
                  <th class="num-col">真实按期率</th>
                  <th class="num-col">&gt;10h 锁机</th>
                  <th style="min-width:260px;">工程说明</th>
                </tr>
              </thead>
              <tbody>
                ${ladder.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.name)}</strong></td>
                    <td class="num-col"><strong>${r.queue_h.toFixed(1)}</strong></td>
                    <td class="num-col">${r.retests.toFixed(1)}</td>
                    <td class="num-col"><strong>${r.real_otd.toFixed(2)}%</strong></td>
                    <td class="num-col">${r.lock10.toFixed(1)}</td>
                    <td>${esc(r.note)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 2-2 · 纸面计划与真实车间执行对比（同为 2 质检工位）</h4>
            <span class="mono ef-badge-subtle">错峰排检消除纸面虚高</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:240px;">排产方式</th>
                  <th class="num-col">纸面按期率</th>
                  <th class="num-col">真实车间按期率</th>
                  <th class="num-col">首检排队 (h)</th>
                  <th class="num-col">最长单次锁机 (h)</th>
                </tr>
              </thead>
              <tbody>
                ${pvr.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.name)}</strong></td>
                    <td class="num-col">${r.paper_otd.toFixed(2)}%</td>
                    <td class="num-col"><strong style="color:${r.highlight ? "var(--accent-primary)" : "inherit"}">${r.real_otd.toFixed(2)}%</strong></td>
                    <td class="num-col"><strong>${r.queue_h.toFixed(1)}</strong></td>
                    <td class="num-col">${r.max_hold.toFixed(1)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div class="ef-insight-note" style="margin-top:16px;">
            <strong>机理说明：</strong>常规排产忽略首件扣留与检验员并发上限，换模扎堆导致实盘触发 111 次超 10 小时锁机；本平台主动错峰排检，将最长单次锁机由 43.1 h 压降至 23.0 h，真实车间按期率反超全场第一。
          </div>
        </div>
      `;
      return;
    }

    if (st.faResultTab === "e2_launch") {
      const rows = c2.e2_launch_comparison || [];
      const cf = c2.e2_counterfactual || [];
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:26px;">
          <strong>仿真对照摘要（4 款典型规格多随机种子）：</strong>在研发参数直通产线控制器条件下，仿真测得首批合格率 <strong>93.75%</strong>、全 30 批平均 <strong>91.74%</strong>；因果对照显示，研发端保留内点安全裕度（全 30 批 92.15%）明显优于贴边方案（86.94%）。
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 2-2 · 4 规格转产全 30 批合格率对比（%）</h4>
            <span class="mono ef-badge-subtle">商业控制软件 vs 安全 RL vs 本平台</span>
          </div>
          <div class="ef-chart-canvas-box">
            ${buildHorizBarSvg(rows.map((r) => ({
              label: r.name,
              val: r.all30,
              text: `${r.all30.toFixed(1)}%（首批 ${r.batch1.toFixed(0)}%）`,
              highlight: !!r.highlight
            })), 100, { wide: true })}
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 2-3 · 转产首批、前 5 批及连续 30 批定量明细</h4>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:260px;">产线控制方案</th>
                  <th class="num-col">首批合格率</th>
                  <th class="num-col">前 5 批合格率</th>
                  <th class="num-col">全 30 批合格率</th>
                  <th class="num-col">安全红线遵守</th>
                  <th class="num-col">单机日产 (条)</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.name)}</strong></td>
                    <td class="num-col">${r.batch1.toFixed(1)}%</td>
                    <td class="num-col">${r.first5.toFixed(1)}%</td>
                    <td class="num-col"><strong>${r.all30.toFixed(2)}%</strong></td>
                    <td class="num-col">${r.safety.toFixed(2)}%</td>
                    <td class="num-col">${r.tires.toFixed(1)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 2-4 · 研发→产线因果对照：内点安全裕度对连续稳产的影响</h4>
            <span class="mono ef-badge-subtle">固定同一产线控制器，仅替换输入配方</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:250px;">输入产线的研发配方类型</th>
                  <th class="num-col">首批合格</th>
                  <th class="num-col">前 5 批</th>
                  <th class="num-col">全 30 批</th>
                  <th class="num-col">日产 (条/机)</th>
                  <th style="min-width:260px;">因果机理说明</th>
                </tr>
              </thead>
              <tbody>
                ${cf.map((r) => `
                  <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                    <td><strong>${esc(r.arm)}</strong></td>
                    <td class="num-col">${r.batch1.toFixed(1)}%</td>
                    <td class="num-col">${r.first5.toFixed(1)}%</td>
                    <td class="num-col"><strong style="color:${r.highlight ? "var(--status-pass)" : "inherit"}">${r.all30.toFixed(2)}%</strong></td>
                    <td class="num-col"><strong>${r.tires.toFixed(2)}</strong></td>
                    <td>${esc(r.note)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      return;
    }

    // e4_generalize: cross-domain high-D & cyclic chemical stability
    const e4 = c2.e4_cross_domain || {};
    const hd = e4.highd_methods || [];
    const ch = e4.chem_loop || [];
    stage.innerHTML = `
      <div class="ef-insight-note" style="margin-top:0;margin-bottom:26px;">
        <strong>仿真对照摘要（跨行业通用性验证）：</strong>将同一套无矩阵物理先验内核迁移至高维热-力多约束设计及多工序带回流化工装置：新工况首次过关率由主流优化框架的 3.1%–18.8% 提升至 <strong>96.88%</strong>；在复杂回流装置中，唯一将系统扰动放大系数 ρ 压降至 <strong>0.563 &lt; 1.0</strong>。
      </div>

      <div class="ef-result-block">
        <div class="ef-panel-head">
          <h4 class="ef-h4">图 2-3 · 高维多约束物理场首次泛化过关率（FA@1，%）</h4>
          <span class="mono ef-badge-subtle">跨极端工况多随机种子</span>
        </div>
        <div class="ef-chart-canvas-box">
          ${buildHorizBarSvg(hd.map((r) => ({
            label: r.name,
            val: r.fa1,
            text: `${r.fa1.toFixed(1)}%（预算内 ${r.sr.toFixed(0)}%）`,
            highlight: !!r.highlight
          })), 100, { wide: true })}
        </div>
      </div>

      <div class="ef-result-block">
        <div class="ef-panel-head">
          <h4 class="ef-h4">表 2-5 · 多工序带回流环过程控制稳定性验证</h4>
          <span class="mono ef-badge-subtle">闭环谱半径 ρ &lt; 1.0 为安全收敛红线</span>
        </div>
        <div class="data-table-wrap ef-table-frame">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr>
                <th style="min-width:260px;">控制方式</th>
                <th class="num-col">系统扰动放大系数 ρ</th>
                <th>稳定性判定</th>
              </tr>
            </thead>
            <tbody>
              ${ch.map((r) => `
                <tr class="${r.highlight ? "ef-row-highlight" : ""}">
                  <td><strong>${esc(r.name)}</strong></td>
                  <td class="num-col"><strong style="color:${r.rho < 1 ? "var(--status-pass)" : "var(--status-fail)"}">${r.rho.toFixed(4)}</strong></td>
                  <td>${r.rho < 1 ? `<span class="badge-pass">${esc(r.status)}</span>` : `<span class="badge-fail">${esc(r.status)}</span>`}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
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
            <span class="ef-step-tag mono">3.1 EvoRL 核心架构消融演进</span>
            <h3 class="ef-h3">从静态物理先验到自进化闭环联控的能力跃迁</h3>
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
            <span class="ef-step-tag mono">3.2 主流商业工业软件与前沿算法对标基准</span>
            <h3 class="ef-h3">多维度工程定量对比验证</h3>
          </div>
        </div>

        <div id="c3BenchTabs" class="ef-pill-bar" role="tablist" aria-label="自进化算法实测对比维度">
          <button class="ef-pill ${st.evorlTab === "rd32" ? "active" : ""}" data-etab="rd32" type="button">① 跨规格首轮通过率对比</button>
          <button class="ef-pill ${st.evorlTab === "llm" ? "active" : ""}" data-etab="llm" type="button">② 物理先验自进化与零回退验证</button>
          <button class="ef-pill ${st.evorlTab === "dual960" ? "active" : ""}" data-etab="dual960" type="button">③ 开放新材料体系双头消融</button>
          <button class="ef-pill ${st.evorlTab === "plant120" ? "active" : ""}" data-etab="plant120" type="button">④ 有环产线闭环控制与稳定性</button>
          <button class="ef-pill ${st.evorlTab === "cap720" ? "active" : ""}" data-etab="cap720" type="button">⑤ 全厂产能与高温压力测试</button>
          <button class="ef-pill ${st.evorlTab === "filter36" ? "active" : ""}" data-etab="filter36" type="button">⑥ 高维在线状态观测与变点检测</button>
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
        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 3-1 · 跨规格首轮通过率（FA@1）定量对比（%）</h4>
            <span class="mono ef-badge-subtle">多规格多随机种子实测</span>
          </div>
          <div class="ef-chart-canvas-box">
            ${buildHorizBarSvg(rows.map((r) => ({
              label: r.name,
              val: r.fa1_pct,
              text: `${r.fa1_32}/32（${r.fa1_pct.toFixed(1)}%）`,
              highlight: !!r.highlight
            })), 100, { wide: true })}
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 3-1 · 主流优化算法与商业软件详细实测指标</h4>
            <span class="mono ef-badge-subtle">含重卡、未见 SUV 与历史规格防遗忘回访</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr>
                  <th style="min-width:260px;">算法 / 商业软件</th>
                  <th>类别</th>
                  <th class="num-col">首轮过线</th>
                  <th class="num-col">前 3 轮过线</th>
                  <th class="num-col">重卡过线</th>
                  <th class="num-col">未见 SUV</th>
                  <th class="num-col">历史回访</th>
                  <th class="num-col">综合偏差</th>
                </tr>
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
      `;
      return;
    }

    if (st.evorlTab === "llm") {
      const rows = ev.llm_physics_evolution;
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-bottom:18px;">
          <strong>定量分析结论：</strong>常规无门控大模型符号进化方法（Eureka、FunSearch、LLM-SR）在适配新规格时易导致历史已见规格发生明显精度退化（MaxReg 达 <strong>2.56%–11.04%</strong>）。本平台 UnifiedEvoBrain 通过无量纲 Π 域物理一致性约束与留一证伪门控，将历史规格最大退化率控制在 <strong>0.01%</strong>，同时保持 <strong>100% 首轮通过率</strong>。
        </div>
        <div class="data-table-wrap ef-table-frame">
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
        <div class="data-table-wrap ef-table-frame">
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
        <div class="data-table-wrap ef-table-frame">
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
        <div class="data-table-wrap ef-table-frame">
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
          <strong>高维在线状态观测与变点检测结论：</strong>采用高维集合卡尔曼滤波（EnKF）融合重尾 Student-t 贝叶斯在线变点检测（BOCPD），可准确区分来料门尼阶跃漂移与传感器离群噪声。1 步预测 MAE 仅 <strong>0.0143</strong>，协方差校准比 <strong>1.0472</strong>（接近理想值 1.0），显著优于传统 EKF/UKF（校准比 2.85× 过度自信）及商业增广卡尔曼滤波。
        </div>
        <div class="data-table-wrap ef-table-frame">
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
  // CHANNEL 5: 橡胶与轮胎专属数据集、老师傅经验沉淀及保密安全体系
  // =========================================================================
  function renderDatasetsChannel() {
    const root = $("#datasetsRoot");
    if (!root || !REPORT.datasets_and_eval) return;
    const ds = REPORT.datasets_and_eval;
    const catalog = ds.rubber_catalog || [];
    const craft = ds.craftsman_pipeline || [];
    const mod = ds.modality_statement || {};
    const secMetrics = ds.security_visual_metrics || [];
    const secCounts = ds.security_audit_counts || [];
    const secPillars = ds.security_four_pillars || [];

    root.innerHTML = `
      <!-- 4.1 老师傅手工经验如何沉淀为标准数据集（四步转化机制） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.1 隐性经验资产化 · 老师傅手工经验如何转化为标准数据集</span>
            <h3 class="ef-h3">把资深工程师的调方直觉与现场记录，沉淀为“去敏、可验证、可复用”的企业数据资产</h3>
          </div>
        </div>

        <div class="ef-workflow-grid">
          ${craft.map((c) => `
            <div class="ef-wf-step">
              <div class="ef-wf-num mono">${esc(c.step)}</div>
              <h4 class="ef-h4">${esc(c.title)}</h4>
              <div style="font-size:13.5px;font-weight:700;color:var(--accent-primary);line-height:1.5;">${esc(c.source)}</div>
              <p class="ef-wf-desc">${esc(c.how)}</p>
              <div class="ef-wf-io mono">产出：${esc(c.output)}</div>
            </div>
          `).join("")}
        </div>

        <div class="ef-insight-note" style="margin-top:20px;">
          <strong>${esc(mod.title || "数据模态边界说明")}：</strong>${esc(mod.summary || "")}
        </div>
      </div>

      <!-- 4.2 橡胶与轮胎数据集总清单（一共做了多少条、是什么形式、包含什么数据） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.2 橡胶与轮胎数据集总清单</span>
            <h3 class="ef-h3">面向轮胎研发与车间制造构建的六类核心数据资产</h3>
            <p class="ef-lead-sm">每一类均明确列示样本条数、标准文件格式、涵盖的橡胶轮胎具体内容及工程用途：</p>
          </div>
        </div>
        <div class="data-table-wrap ef-table-frame">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr>
                <th>数据集名称</th>
                <th>数据规模</th>
                <th>数据形式与字段结构</th>
                <th>具体包含的橡胶/轮胎内容</th>
                <th>工程用途</th>
              </tr>
            </thead>
            <tbody>
              ${catalog.map((c, idx) => `
                <tr class="${idx === 0 || idx === 5 ? "ef-row-highlight" : ""}">
                  <td><div class="ef-kicker mono" style="margin-bottom:3px;font-size:12px;">${esc(c.tag)}</div><strong>${esc(c.name)}</strong></td>
                  <td class="num-col"><strong style="color:var(--accent-primary)">${esc(c.count)}</strong></td>
                  <td>${esc(c.format)}</td>
                  <td>${esc(c.coverage)}</td>
                  <td>${esc(c.usage)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4.3 真实橡胶数据样本浏览器（点击切换直接看数据长什么样） -->
      <div class="ef-subblock">
        <div class="ef-subhead ef-subhead-row">
          <div>
            <span class="ef-step-tag mono">4.3 数据集真实样本预览</span>
            <h3 class="ef-h3">点选任意一类橡胶数据集，直接查看数据结构与真实样本条目</h3>
          </div>
        </div>

        <div id="dsSampleTabs" class="ef-pill-bar" role="tablist" aria-label="切换橡胶数据集样本">
          <button class="ef-pill ${st.dsSampleTab === "track_a" ? "active" : ""}" data-dstab="track_a" type="button">① 配方—性能样本库（3,000 条）</button>
          <button class="ef-pill ${st.dsSampleTab === "material_kb" ? "active" : ""}" data-dstab="material_kb" type="button">② 橡胶原材料物性库（15 种牌号）</button>
          <button class="ef-pill ${st.dsSampleTab === "track_b" ? "active" : ""}" data-dstab="track_b" type="button">③ 研发调参推理轨迹（1,053 步）</button>
          <button class="ef-pill ${st.dsSampleTab === "track_c" ? "active" : ""}" data-dstab="track_c" type="button">④ 产线工单与审批拒答（500 项）</button>
        </div>

        <div id="dsSampleStage"></div>
      </div>

      <!-- 4.4 轮胎专属评测集成绩（隔离留出盲测 + 真机三维有限元双轨复核） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.4 轮胎跨规格盲测与真机三维有限元评测成绩</span>
            <h3 class="ef-h3">以隔离规格盲测与真机有限元求解检验配方与工艺模型的可靠性</h3>
          </div>
        </div>

        <div class="ef-two-col">
          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">隔离留出集分层盲测（960 场配对验证）</h4>
              <span class="mono ef-badge-subtle">训练规格与评测规格零重合</span>
            </div>
            <div class="data-table-wrap ef-table-frame">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>评测版本</th><th>综合效用 ↑</th><th>可行率 ↑</th><th>pass⁴ ↑</th><th>边界饱和率 (≤15%)</th><th>认证裁决</th></tr>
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
          </div>

          <div class="ef-col-panel">
            <div class="ef-panel-head">
              <h4 class="ef-h4">真机 CalculiX 2.24 三维有限元复核（816 次实算）</h4>
              <span class="mono ef-badge-subtle">端到端三维热力耦合复核</span>
            </div>
            <div class="data-table-wrap ef-table-frame">
              <table class="audit-table ef-table-lg">
                <thead>
                  <tr><th>复核版本</th><th>代理直迁可行</th><th>真机闭环效用</th><th>真机闭环可行</th><th>真机饱和率</th><th>真机裁决</th></tr>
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
          </div>
        </div>

        <!-- 跨行业公开基准附录（默认折叠） -->
        <details class="ef-archive-details">
          <summary class="ef-archive-summary">展开附录：跨行业公开工业基准验证（含 Mendeley 硫化天然胶及 UCI / OpenML / NASA 公开对照）</summary>
          <div class="data-table-wrap" style="margin-top:16px;">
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
        </details>
      </div>

      <!-- 4.5 数据保密与配方防外泄体系（一图看懂：未防护 vs 本系统 6 项核心安全风险对比） -->
      <div class="ef-subblock">
        <div class="ef-subhead">
          <div>
            <span class="ef-step-tag mono">4.5 配方数据保密与零外泄安全体系 · 一图读懂</span>
            <h3 class="ef-h3">四道物理与算法防线：确保厂内核心配方“不出厂、不入共享训练、不可反推、不越权下发”</h3>
            <p class="ef-lead-sm">管理层看左侧六项攻防对比图即可一目了然，信息安全与研发专家可结合右侧四道防线与下方在线实时分库台账逐项核验：</p>
          </div>
        </div>

        <div class="ef-stage-grid" style="margin-bottom:28px;">
          ${secPillars.map((p, idx) => `
            <div class="ef-stage-col ${idx === 0 ? "ef-stage-active" : ""}">
              <div class="ef-kicker mono">${esc(p.code)}</div>
              <h4 class="ef-h4">${esc(p.title)}</h4>
              <div class="mono" style="font-size:16px;font-weight:700;color:var(--accent-primary);margin:10px 0 8px;">${esc(p.metric)}</div>
              <p class="ef-stage-desc">${esc(p.desc)}</p>
            </div>
          `).join("")}
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">图 4-1 · 四项攻防与隐私反推实测对比（按真实审计记录绘制）</h4>
            <div class="chart-legend" style="margin:0;">
              <span class="legend-item"><span class="legend-swatch" style="background:#d9261c"></span>未防护基线 / 参考线</span>
              <span class="legend-item"><span class="legend-swatch" style="background:#1b6e4a"></span>本平台防护后实测</span>
            </div>
          </div>
          <div class="ef-chart-canvas-box">
            ${buildSecurityCompareSvg(secMetrics)}
          </div>
          <div class="ef-insight-note" style="margin-top:14px;">
            <strong>读图说明：</strong>前三项越低越安全（C1 由 80.0% 降至 0%、C2 由 22.2% 降至 0%、AIA 脱敏后压至 12.5%）；第四项 MIA 越接近 50% 盲猜线越安全（本平台实测 50.5%，无法反推训练样本）。
          </div>
        </div>

        <div class="ef-result-block">
          <div class="ef-panel-head">
            <h4 class="ef-h4">表 4-1 · 专项红队拦截与合规扫描实测计数</h4>
            <span class="mono ef-badge-subtle">全部取自签名审计日志</span>
          </div>
          <div class="data-table-wrap ef-table-frame">
            <table class="audit-table ef-table-lg">
              <thead>
                <tr><th style="min-width:250px;">安全核验项目</th><th class="num-col">实测结果</th><th style="min-width:300px;">工程说明</th></tr>
              </thead>
              <tbody>
                ${secMetrics.map((m) => `
                  <tr>
                    <td><strong>${esc(m.name)}</strong></td>
                    <td class="num-col"><strong style="color:var(--status-pass)">${esc(m.base_tag)} → ${esc(m.def_tag)}</strong></td>
                    <td>${esc(m.plain_note)}</td>
                  </tr>
                `).join("")}
                ${secCounts.map((c) => `
                  <tr>
                    <td><strong>${esc(c.item)}</strong></td>
                    <td class="num-col"><strong style="color:var(--status-pass)">${esc(c.measured)}</strong></td>
                    <td>${esc(c.detail)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $$("#dsSampleTabs .ef-pill", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        st.dsSampleTab = btn.getAttribute("data-dstab");
        $$("#dsSampleTabs .ef-pill", root).forEach((b) => b.classList.toggle("active", b === btn));
        updateDsSampleStage();
      });
    });

    updateDsSampleStage();
  }

  function buildSecurityCompareSvg(items) {
    if (!items || !items.length) return "";
    const rowH = 66;
    const pad = { l: 210, r: 170, t: 20, b: 20 };
    const w = 1040;
    const h = pad.t + pad.b + items.length * rowH;
    const pw = w - pad.l - pad.r;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const gx = pad.l + (pw * k) / 4;
      grid += `<line x1="${gx.toFixed(1)}" y1="${pad.t}" x2="${gx.toFixed(1)}" y2="${h - pad.b}" stroke="rgba(20,20,20,0.07)" stroke-width="1"/>`;
    }

    const rows = items.map((it, i) => {
      const y = pad.t + i * rowH;
      const bwBase = Math.max(4, (Math.max(0, Math.min(100, it.baseline_pct)) / 100) * pw);
      const bwDef = Math.max(4, (Math.max(0, Math.min(100, it.defended_pct)) / 100) * pw);
      const label = it.short_label || it.name;
      const baseColor = it.is_neutral ? "#706d67" : "#d9261c";
      return `
        <text x="${pad.l - 16}" y="${y + 30}" text-anchor="end" font-size="15" font-weight="700" fill="#141414" font-family="var(--font-sans)">${esc(label)}</text>
        <rect x="${pad.l}" y="${y + 8}" width="${pw}" height="15" fill="#efede7" rx="1"/>
        <rect x="${pad.l}" y="${y + 8}" width="${bwBase.toFixed(1)}" height="15" fill="${baseColor}" rx="1"/>
        <text x="${(pad.l + bwBase + 12).toFixed(1)}" y="${y + 20}" font-size="13.5" font-weight="700" fill="${baseColor}" font-family="var(--font-mono)">${esc(it.base_tag || (it.baseline_pct.toFixed(1) + "%"))}</text>

        <rect x="${pad.l}" y="${y + 29}" width="${pw}" height="15" fill="#efede7" rx="1"/>
        <rect x="${pad.l}" y="${y + 29}" width="${bwDef.toFixed(1)}" height="15" fill="#1b6e4a" rx="1"/>
        <text x="${(pad.l + bwDef + 12).toFixed(1)}" y="${y + 41}" font-size="13.5" font-weight="700" fill="#1b6e4a" font-family="var(--font-mono)">${esc(it.def_tag || (it.defended_pct.toFixed(1) + "%"))}</text>
      `;
    }).join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="四项安全攻防与隐私实测对比柱状图">${grid}${rows}</svg>`;
  }

  function updateDsSampleStage() {
    const stage = $("#dsSampleStage");
    if (!stage || !REPORT || !REPORT.datasets_and_eval) return;
    const samples = REPORT.datasets_and_eval.rubber_samples || {};
    const cur = samples[st.dsSampleTab];
    if (!cur) return;

    if (st.dsSampleTab === "track_a") {
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:18px;">
          <strong>${esc(cur.title)}：</strong>${esc(cur.format_desc)}
        </div>
        <div class="data-table-wrap" style="margin-bottom:18px;">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>样本编号</th><th>车型分类</th><th>采样类型</th><th>白炭黑/生胶比</th><th>炭黑/生胶比</th><th>偶联剂/白炭黑比</th><th>滚阻 RRC</th><th>胎肩温</th><th>湿制动</th><th>返原率</th><th>可行性</th></tr>
            </thead>
            <tbody>
              ${cur.rows.map((r) => `
                <tr>
                  <td class="num-col">${esc(r.id)}</td>
                  <td><strong>${esc(r.family)}</strong></td>
                  <td>${esc(r.kind)}</td>
                  <td class="num-col">${esc(r.si_poly)}</td>
                  <td class="num-col">${esc(r.cb_poly)}</td>
                  <td class="num-col">${esc(r.si69_si)}</td>
                  <td class="num-col"><strong>${esc(r.rrc)}</strong></td>
                  <td class="num-col">${esc(r.tsh)}</td>
                  <td class="num-col">${esc(r.wet)}</td>
                  <td class="num-col">${esc(r.rev)}</td>
                  <td><span class="badge-pass">${esc(r.feasible)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div>
          <div class="ef-kicker mono">标准 JSONL 单条样本格式示例</div>
          <pre class="sec-sample-pre mono" style="max-height:320px;">${esc(cur.raw_json)}</pre>
        </div>
      `;
      return;
    }

    if (st.dsSampleTab === "material_kb") {
      stage.innerHTML = `
        <div class="ef-insight-note" style="margin-top:0;margin-bottom:18px;">
          <strong>${esc(cur.title)}：</strong>${esc(cur.format_desc)}
        </div>
        <div class="data-table-wrap ef-table-frame">
          <table class="audit-table ef-table-lg">
            <thead>
              <tr><th>牌号编码</th><th>原材料名称</th><th>功能类别</th><th>密度</th><th>玻璃化温度 Tg</th><th>比表面积 BET</th><th>核心工程特性</th></tr>
            </thead>
            <tbody>
              ${cur.rows.map((r) => `
                <tr>
                  <td class="num-col"><strong>${esc(r.id)}</strong></td>
                  <td><strong>${esc(r.name)}</strong></td>
                  <td>${esc(r.role)}</td>
                  <td class="num-col">${esc(r.density)}</td>
                  <td class="num-col">${esc(r.tg)}</td>
                  <td class="num-col">${esc(r.bet)}</td>
                  <td>${esc(r.feature)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    // track_b or track_c structured JSON preview
    stage.innerHTML = `
      <div class="ef-insight-note" style="margin-top:0;margin-bottom:16px;">
        <strong>${esc(cur.title)}：</strong>${esc(cur.format_desc)}
      </div>
      <div class="ef-kicker mono">标准结构化样本格式示例</div>
      <pre class="sec-sample-pre mono" style="max-height:360px;">${esc(cur.raw_json)}</pre>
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
      grid += `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="rgba(20,20,20,0.09)" stroke-width="1"/>`;
      grid += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" font-size="12" fill="#524f49" font-family="var(--font-mono)">${val}</text>`;
    }

    const xStep = xMax <= 14 ? 2 : 3;
    for (let x = xMin; x <= xMax; x += xStep) {
      const px = sx(x);
      grid += `<line x1="${px}" y1="${pad.t}" x2="${px}" y2="${h - pad.b}" stroke="rgba(20,20,20,0.05)" stroke-width="1"/>`;
      grid += `<text x="${px}" y="${h - pad.b + 18}" text-anchor="middle" font-size="12" fill="#524f49" font-family="var(--font-mono)">R${x}</text>`;
    }
    if ((xMax - xMin) % xStep !== 0) {
      const px = sx(xMax);
      grid += `<text x="${px}" y="${h - pad.b + 18}" text-anchor="middle" font-size="12" fill="#524f49" font-family="var(--font-mono)">R${xMax}</text>`;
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
        <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="#ffffff" stroke="rgba(20,20,20,0.12)" stroke-width="1"/>
        ${grid}
        ${lines}
        <text x="${pad.l + pw / 2}" y="${h - 8}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#2c2b28">${esc(xLabel)}</text>
        <text x="16" y="${pad.t + ph / 2}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#2c2b28" transform="rotate(-90 16 ${pad.t + ph / 2})">${esc(yLabel)}</text>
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
      const color = v > 1e-6 ? "#1c1c1c" : (v < -1e-6 ? "#d9261c" : "#a39f96");
      return `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" fill="${color}" rx="1"><title>订单簿 #${i + 1}：${v >= 0 ? "+" : ""}${v.toFixed(2)} pp</title></rect>`;
    }).join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
        <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="#ffffff" stroke="rgba(20,20,20,0.12)" stroke-width="1"/>
        <line x1="${pad.l}" y1="${yZero.toFixed(1)}" x2="${w - pad.r}" y2="${yZero.toFixed(1)}" stroke="#141414" stroke-width="1.2"/>
        <text x="${pad.l - 8}" y="${sy(yMax) + 4}" text-anchor="end" font-size="11.5" fill="#524f49" font-family="var(--font-mono)">+${yMax.toFixed(2)}</text>
        <text x="${pad.l - 8}" y="${yZero + 4}" text-anchor="end" font-size="11.5" fill="#141414" font-family="var(--font-mono)">0.00</text>
        ${hasNeg ? `<text x="${pad.l - 8}" y="${sy(yMin) + 4}" text-anchor="end" font-size="11.5" fill="#c6361c" font-family="var(--font-mono)">${yMin.toFixed(2)}</text>` : ""}
        ${bars}
        <text x="${pad.l}" y="17" font-size="12.5" font-weight="600" fill="#2c2b28">${esc(title)}</text>
        <text x="${pad.l + pw / 2}" y="${h - 8}" text-anchor="middle" font-size="12" fill="#524f49">30 份独立合成订单簿（#1 – #30 · 蓝色=按期率提升 · 红色=按期率下降）</text>
      </svg>
    `;
  }

  function buildHorizBarSvg(items, maxV, opts = {}) {
    const wide = !!opts.wide;
    const w = wide ? 1040 : 680;
    const rowH = wide ? 42 : 36;
    const pad = wide
      ? { l: 295, r: 195, t: 18, b: 18 }
      : { l: 210, r: 150, t: 14, b: 14 };
    const h = pad.t + pad.b + items.length * rowH;
    const pw = w - pad.l - pad.r;
    const barH = wide ? 18 : 15;
    const fontLabel = wide ? 14.5 : 13;
    const fontVal = wide ? 13.8 : 12.5;
    const maxChars = wide ? 24 : 18;

    // Subtle vertical reference gridlines (0%, 25%, 50%, 75%, 100%)
    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const gx = pad.l + (pw * k) / 4;
      grid += `<line x1="${gx.toFixed(1)}" y1="${pad.t}" x2="${gx.toFixed(1)}" y2="${h - pad.b}" stroke="rgba(20,20,20,0.07)" stroke-width="1"/>`;
    }

    const rows = items.map((it, i) => {
      const y = pad.t + i * rowH;
      const bw = Math.max(3, (Math.max(0, Math.min(maxV, it.val)) / maxV) * pw);
      const fill = it.highlight ? "#d9261c" : (i === 1 ? "#2b2a28" : "#9c978d");
      const label = it.label.length > maxChars ? it.label.slice(0, maxChars - 1) + "…" : it.label;
      const yBar = y + (rowH - barH) / 2;
      const yTxt = y + rowH / 2 + 5;
      return `
        <text x="${pad.l - 14}" y="${yTxt}" text-anchor="end" font-size="${fontLabel}" font-weight="${it.highlight ? "700" : "500"}" fill="${it.highlight ? "#141414" : "#42403c"}" font-family="var(--font-sans)">${esc(label)}</text>
        <rect x="${pad.l}" y="${yBar.toFixed(1)}" width="${pw}" height="${barH}" fill="#efede7" rx="1"/>
        <rect x="${pad.l}" y="${yBar.toFixed(1)}" width="${bw.toFixed(1)}" height="${barH}" fill="${fill}" rx="1"/>
        <text x="${(pad.l + bw + 12).toFixed(1)}" y="${yTxt}" font-size="${fontVal}" font-weight="${it.highlight ? "700" : "600"}" fill="${it.highlight ? "#d9261c" : "#42403c"}" font-family="var(--font-mono)">${esc(it.text)}</text>
      `;
    }).join("");

    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="定量对比水平柱状图">${grid}${rows}</svg>`;
  }

  document.addEventListener("DOMContentLoaded", initEvoForgeViews);
})();
