/* ============================================================================
   Tab 7: RSI Self-Evolving Harness + 15D/19D Constrained RL Cross-Product
          Expansion & Material-Process-Structure (MPS) Live Co-Design Workbench
   ============================================================================ */

let RSI_MPS_SELECTED_PROD = "SPEC_C_AERO_21";

function renderSectionProfileSVG(profileData, width = 620, height = 225) {
  const padL = 48, padR = 24, padT = 22, padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const nom = profileData.nominal;
  const mor = profileData.morphed || profileData.mps_optimized;
  const xs = nom.x_mm;
  const maxX = Math.max(...xs, 1e-3);
  const maxY = Math.max(...nom.y_outer_mm, ...mor.y_outer_mm, 10.0) * 1.12;

  const xPos = (x) => padL + (x / maxX) * plotW;
  const yPos = (y) => padT + plotH - (y / maxY) * plotH;

  const buildClosedPoly = (prof) => {
    const topPts = prof.x_mm.map((x, i) => `${xPos(x).toFixed(1)},${yPos(prof.y_outer_mm[i]).toFixed(1)}`);
    const botPts = [];
    for (let i = prof.x_mm.length - 1; i >= 0; i--) {
      botPts.push(`${xPos(prof.x_mm[i]).toFixed(1)},${yPos(prof.y_inner_mm[i]).toFixed(1)}`);
    }
    return [...topPts, ...botPts].join(" ");
  };

  const nomTopPath = nom.x_mm.map((x, i) => `${i === 0 ? "M" : "L"}${xPos(x).toFixed(1)},${yPos(nom.y_outer_mm[i]).toFixed(1)}`).join(" ");
  const morTopPath = mor.x_mm.map((x, i) => `${i === 0 ? "M" : "L"}${xPos(x).toFixed(1)},${yPos(mor.y_outer_mm[i]).toFixed(1)}`).join(" ");
  const morBotPath = mor.x_mm.map((x, i) => `${i === 0 ? "M" : "L"}${xPos(x).toFixed(1)},${yPos(mor.y_inner_mm[i]).toFixed(1)}`).join(" ");

  let gridSvg = "";
  for (let k = 0; k <= 4; k++) {
    const yv = (maxY * k) / 4;
    const yp = yPos(yv);
    gridSvg += `<line x1="${padL}" y1="${yp.toFixed(1)}" x2="${width - padR}" y2="${yp.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
    gridSvg += `<text x="${padL - 6}" y="${(yp + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${yv.toFixed(0)}mm</text>`;
  }
  for (let k = 0; k <= 5; k++) {
    const xv = (maxX * k) / 5;
    const xp = xPos(xv);
    gridSvg += `<text x="${xp.toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${xv.toFixed(0)}mm</text>`;
  }

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}">
      ${gridSvg}
      <polygon points="${buildClosedPoly(nom)}" fill="#94a3b8" fill-opacity="0.24" />
      <path d="${nomTopPath}" fill="none" stroke="var(--text-muted)" stroke-width="1.8" stroke-dasharray="5,4" />
      <polygon points="${buildClosedPoly(mor)}" fill="var(--series-3)" fill-opacity="0.30" />
      <path d="${morTopPath}" fill="none" stroke="var(--series-3)" stroke-width="2.5" />
      <path d="${morBotPath}" fill="none" stroke="var(--series-1)" stroke-width="1.6" />
      <text x="${padL + 8}" y="${padT + 14}" font-size="11" font-weight="600" fill="var(--text-secondary)">虚线阴影：初始基准断面 | 实线填充：19D RSI-MPS 变形断面 (C2圆角沟槽 + 胎肩削峰)</text>
    </svg>
  `;
}

function buildRsiComparisonTableHtml(r15, r19) {
  const tags = ["SPEC_A_PCR_16", "SPEC_B_EV_20", "SPEC_C_AERO_21", "SPEC_D_TRUCK_225"];
  const labels = {
    SPEC_A_PCR_16: "Prod A · 205/55 R16 (源乘用车胎)",
    SPEC_B_EV_20: "Prod B · 255/45 R20 XL (新能源旗舰)",
    SPEC_C_AERO_21: "Prod C · 275/40 R21 HL (飞行汽车胎)",
    SPEC_D_TRUCK_225: "Prod D · 295/60 R22.5 (6.4×重卡胎)"
  };
  const dc = r15.methods.DirectCopy_From_ProductA;
  const mf = r15.methods.ModelFree_LagPPO;
  const rsi15 = r15.methods.RSI_Evolving_CMDP_MBSAC_Ours;
  const scr19 = r19.methods.Scratch_19D_MPS_NoRSI;
  const rsi19 = r19.methods.RSI_Evolving_19D_MPS_Ours;

  const rows = tags.map((t) => {
    const dcStr = t === "SPEC_A_PCR_16" ? "基准源规格" : `违约 (+${dc[t].total_violation.toFixed(3)})`;
    const mfStr = `${mf[t].feasible_rate_pct}% (${mf[t].first_feasible_step ? "Step " + mf[t].first_feasible_step : "未命中"})`;
    const o15 = rsi15[t];
    const s19 = scr19[t];
    const o19 = rsi19[t];
    const st = o19.best_morphed_structure;
    const sum19 = o19.best_summary;
    return `
      <tr class="highlight-row">
        <td><strong>${labels[t]}</strong></td>
        <td><span class="tag-warn">${dcStr}</span></td>
        <td>${mfStr}</td>
        <td><strong>${o15.feasible_rate_pct}%</strong> (Step ${o15.first_feasible_step}) · Obj=${o15.best_feasible_objective.toFixed(4)}</td>
        <td>${s19.feasible_rate_pct}% (Step ${s19.first_feasible_step}) · Obj=${s19.best_feasible_objective.toFixed(4)}</td>
        <td><span class="tag-good">${o19.feasible_rate_pct}% (Step ${o19.first_feasible_step}) · Obj=${o19.best_feasible_objective.toFixed(4)}</span></td>
        <td>冠 <strong>${st.crown_gauge_mm}mm</strong> (${st.crown_scale}×) / 肩 <strong>${st.shoulder_gauge_mm}mm</strong> (${st.shoulder_scale}×) / 沟宽σ=${st.groove_width_sigma}</td>
        <td>RRC <strong>${sum19.rrc_kgt.toFixed(2)}</strong> · 核温 <strong>${sum19.shoulder_core_temp_C}°C</strong> · 湿刹 <strong>${sum19.wet_braking_m}m</strong></td>
      </tr>
    `;
  }).join("");

  return `
    <div class="card" style="margin-top:16px;">
      <div class="card-header">
        <div>
          <div class="card-title">shortdrama-a6000 真实 10 阶段三维有限元 (OpenCASCADE .step + Gmsh + CalculiX 2.17 + CasADi) 全景对标总表</div>
          <div class="card-subtitle">严格对齐真实求解预算：验证「受约束模型 RL 底座坚实度」、「RSI 跨产品首模即中能力」与「19D 材-工-构协同突破」</div>
        </div>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>跨场景产品演进序列</th>
            <th>传统源配方照搬</th>
            <th>无模型 Lag-PPO</th>
            <th>15D RSI-RL (固定几何)</th>
            <th>19D 冷启动 MPS (无RSI)</th>
            <th>19D RSI-MPS (Ours)</th>
            <th>最优变形三维断面参数 (.step)</th>
            <th>最优 3D CAE 实测性能</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}


function renderRsiMpsTab() {
  const pane = document.getElementById("tab-rsi-mps");
  const r15 = BENCHMARK.rsi_15d_expansion;
  const r19 = BENCHMARK.rsi_19d_mps_codesign;
  if (!r15 || !r19) {
    pane.innerHTML = `<div class="card"><div class="card-title">正在加载 RSI-RL 跨产品扩展实测数据...</div></div>`;
    return;
  }

  const gepaRules = r19.mps_self_evolution_audit.compiled_gepa_mps_rules || [];
  const totalVcal = (r15.rsi_self_evolution_audit.total_vcal_gradient_projections || 0) + (r19.mps_self_evolution_audit.total_vcal_gradient_projections || 0);
  const prodNames = {
    SPEC_A_PCR_16: "Product A · 205/55 R16 乘用车基准胎",
    SPEC_B_EV_20: "Product B · 255/45 R20 新能源超低滚阻旗舰胎",
    SPEC_C_AERO_21: "Product C · 275/40 R21 小鹏汇天飞行汽车高载胎",
    SPEC_D_TRUCK_225: "Product D · 295/60 R22.5 电动重卡导向胎 (6.4×载荷)"
  };

  pane.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">跨四代产品首次命中可行解速度 (B/C/D)</div>
        <div class="kpi-val">Step 1 首模即中</div>
        <div class="kpi-delta"><span class="tag-good">研发提速 5×~7×</span> 冷启动需 5~7 轮；无模型 PPO 0/16</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">19D 材-工-构协同全红线合格率 (EV & 飞行汽车)</div>
        <div class="kpi-val">92.9% <span style="font-size:13px;color:var(--text-secondary)">(13/14 轮)</span></div>
        <div class="kpi-delta"><span class="tag-good">对比无 RSI 冷启动 50.0%</span> C2圆角沟槽排水 + 胎肩削峰</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">飞行汽车胎肩核温 & 滚阻突破 (275/40 R21)</div>
        <div class="kpi-val">76.3°C / 3.76 kg/t</div>
        <div class="kpi-delta"><span class="tag-good">较15D固定断面直降 -3.9°C</span> 目标值 0.7991 → 0.7374</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">RSI 自进化护栏蒸馏 & V-CAL 防遗忘</div>
        <div class="kpi-val">${gepaRules.length} 条规则 / ${totalVcal} 次投影</div>
        <div class="kpi-delta"><span class="tag-good">OpenCASCADE .step 已落盘</span> 源规格 A 零崩溃</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card" id="mps-controls-card"></div>
      <div>
        <div class="card" style="margin-bottom:14px;">
          <div class="card-header">
            <div>
              <div class="card-title">实时三维断面轮廓变形 (.step B-Rep 截面) 与 8 道工程门限校核</div>
              <div class="card-subtitle">调整左侧结构/配方/密炼滑块，观察胎肩热阻、带束层剪切与湿地排水制动耦合响应</div>
            </div>
            <span id="mps-live-badge" class="tag-good">8/8 红线全通过</span>
          </div>
          <div id="mps-live-kpis" class="kpi-grid" style="margin-bottom:12px;"></div>
          <div id="mps-section-svg-box" class="svg-wrap"></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">GEPA 跨产品自动蒸馏出的 5 条「化学—工艺—三维结构」符号物理护栏</div>
              <div class="card-subtitle">由 shortdrama-a6000 真实 10 阶段三维有限元轨迹反事实归纳生成</div>
            </div>
          </div>
          <div class="workflow-steps">
            ${gepaRules.map((r, idx) => `
              <div class="wf-step" style="border-left-color:${SERIES_COLORS[idx % SERIES_COLORS.length]}">
                <div class="wf-step-title">${r.rule_id} <span style="font-size:11px;color:var(--text-muted)">(n=${r.support_n})</span></div>
                <div class="wf-step-body" style="font-family:monospace;font-size:11.5px;color:var(--text-primary);margin-top:4px;">${r.predicate}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    </div>
    ${buildRsiComparisonTableHtml(r15, r19)}
  `;

  renderMpsControlsCard(prodNames);
  applyOptimalMpsPreset();
}

function renderMpsControlsCard(prodNames) {
  const box = document.getElementById("mps-controls-card");
  if (!box) return;
  box.innerHTML = `
    <div class="card-header">
      <div>
        <div class="card-title">19D「材料—工艺—三维断面结构」实时协同推演沙盘</div>
        <div class="card-subtitle">同步驱动 C2 圆角断面几何方程与开放集配方/密炼物理模型</div>
      </div>
    </div>
    <div class="control-group">
      <div class="control-label"><span>目标扩展产品谱系 (A → B → C → D)</span></div>
      <select id="mps-prod-select" onchange="onMpsProductChange()">
        ${Object.keys(prodNames).map((k) => `<option value="${k}" ${k === RSI_MPS_SELECTED_PROD ? "selected" : ""}>${prodNames[k]}</option>`).join("")}
      </select>
    </div>
    <div style="margin:8px 0 10px;display:flex;gap:8px;">
      <button class="btn btn-primary" style="flex:1;" onclick="applyOptimalMpsPreset()">一键加载 19D 最优解</button>
      <button class="btn" onclick="resetNominalMpsPreset()">还原初始断面</button>
    </div>
    <div style="font-size:12px;font-weight:700;color:var(--series-3);margin:8px 0 4px;">[结构维 4D] OpenCASCADE 三维断面几何变形参数</div>
    <div class="control-group">
      <div class="control-label"><span>胎冠厚度缩放系数 (Crown Scale)</span><strong id="lbl-mps-crown">1.10×</strong></div>
      <input type="range" id="sl-mps-crown" min="0.88" max="1.10" step="0.01" value="1.10" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>胎肩楔形厚度缩放 (Shoulder Biot Relief)</span><strong id="lbl-mps-shoulder">0.92×</strong></div>
      <input type="range" id="sl-mps-shoulder" min="0.84" max="1.10" step="0.01" value="0.92" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>C2圆角主沟槽深度比 (Groove Depth Ratio)</span><strong id="lbl-mps-gdepth">0.302</strong></div>
      <input type="range" id="sl-mps-gdepth" min="0.20" max="0.35" step="0.005" value="0.302" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>主沟槽排水宽度系数 (Groove Width σ)</span><strong id="lbl-mps-gwidth">0.061</strong></div>
      <input type="range" id="sl-mps-gwidth" min="0.034" max="0.064" step="0.002" value="0.061" oninput="runLiveMpsSim()" />
    </div>
    <div style="font-size:12px;font-weight:700;color:var(--series-1);margin:10px 0 4px;">[开放集材料 + 密炼工艺维] 核心协同控制量</div>
    <div class="control-group">
      <div class="control-label"><span>稻壳基生物白炭黑 w_biosilica_200</span><strong id="lbl-mps-biosil">46.0 phr</strong></div>
      <input type="range" id="sl-mps-biosil" min="30" max="82" step="1" value="46" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>封端硅烷 NXT (w_nxt_silane)</span><strong id="lbl-mps-nxt">4.2 phr</strong></div>
      <input type="range" id="sl-mps-nxt" min="1.5" max="7.5" step="0.2" value="4.2" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>抗返原剂 Duralink HTS (w_hts)</span><strong id="lbl-mps-hts">1.50 phr</strong></div>
      <input type="range" id="sl-mps-hts" min="0.2" max="2.4" step="0.05" value="1.50" oninput="runLiveMpsSim()" />
    </div>
    <div class="control-group">
      <div class="control-label"><span>密炼机转子转速 (Rotor RPM)</span><strong id="lbl-mps-rpm">53.5 RPM</strong></div>
      <input type="range" id="sl-mps-rpm" min="40" max="62" step="0.5" value="53.5" oninput="runLiveMpsSim()" />
    </div>
  `;
}

function onMpsProductChange() {
  const sel = document.getElementById("mps-prod-select");
  if (!sel) return;
  RSI_MPS_SELECTED_PROD = sel.value;
  applyOptimalMpsPreset();
}

function applyOptimalMpsPreset() {
  const r19 = BENCHMARK && BENCHMARK.rsi_19d_mps_codesign;
  if (!r19) return;
  const best = r19.methods.RSI_Evolving_19D_MPS_Ours[RSI_MPS_SELECTED_PROD];
  if (!best) return;
  const st = best.best_morphed_structure;
  const rec = best.best_recipe_phr;
  const pr = best.best_mixing_process;

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal("sl-mps-crown", st.crown_scale);
  setVal("sl-mps-shoulder", st.shoulder_scale);
  setVal("sl-mps-gdepth", st.groove_depth_ratio);
  setVal("sl-mps-gwidth", st.groove_width_sigma);
  setVal("sl-mps-biosil", Math.round((rec.w_biosilica_200 || 0) + (rec.w_silica || 0)));
  setVal("sl-mps-nxt", ((rec.w_nxt_silane || 0) + (rec.w_si69 || 0)).toFixed(1));
  setVal("sl-mps-hts", (rec.w_hts || 1.2).toFixed(2));
  setVal("sl-mps-rpm", pr.rotor_rpm);
  runLiveMpsSim();
}

function resetNominalMpsPreset() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal("sl-mps-crown", 1.00);
  setVal("sl-mps-shoulder", 1.00);
  setVal("sl-mps-gdepth", 0.28);
  setVal("sl-mps-gwidth", 0.045);
  runLiveMpsSim();
}

async function runLiveMpsSim() {
  const g = (id) => document.getElementById(id)?.value;
  const cr = +g("sl-mps-crown");
  const sh = +g("sl-mps-shoulder");
  const gd = +g("sl-mps-gdepth");
  const gw = +g("sl-mps-gwidth");
  const bio = +g("sl-mps-biosil");
  const nxt = +g("sl-mps-nxt");
  const hts = +g("sl-mps-hts");
  const rpm = +g("sl-mps-rpm");

  document.getElementById("lbl-mps-crown").textContent = `${cr.toFixed(2)}×`;
  document.getElementById("lbl-mps-shoulder").textContent = `${sh.toFixed(2)}×`;
  document.getElementById("lbl-mps-gdepth").textContent = gd.toFixed(3);
  document.getElementById("lbl-mps-gwidth").textContent = gw.toFixed(3);
  document.getElementById("lbl-mps-biosil").textContent = `${bio.toFixed(0)} phr`;
  document.getElementById("lbl-mps-nxt").textContent = `${nxt.toFixed(1)} phr`;
  document.getElementById("lbl-mps-hts").textContent = `${hts.toFixed(2)} phr`;
  document.getElementById("lbl-mps-rpm").textContent = `${rpm.toFixed(1)} RPM`;

  const qs = new URLSearchParams({
    product_tag: RSI_MPS_SELECTED_PROD,
    crown_scale: cr,
    shoulder_scale: sh,
    groove_depth_ratio: gd,
    groove_width_sigma: gw,
    biosilica_phr: bio,
    nxt_silane_phr: nxt,
    hts_phr: hts,
    rotor_rpm: rpm
  });

  const res = await fetch(`/api/simulate/mps?${qs.toString()}`);
  const d = await res.json();
  const m = d.metrics_mps;
  const gt = d.gates;
  const dl = d.delta_vs_unmorphed_geom;
  const st = d.morphed_structure;

  const badge = document.getElementById("mps-live-badge");
  if (m.all_8_gates_feasible) {
    badge.className = "tag-good";
    badge.textContent = "8/8 工程门限全通过";
  } else {
    badge.className = "tag-warn";
    badge.textContent = `超限违约 (+${m.total_violation.toFixed(3)})`;
  }

  document.getElementById("mps-live-kpis").innerHTML = `
    <div class="kpi-card" style="padding:10px 12px;">
      <div class="kpi-label">滚动阻力 RRC (≤${gt.target_rrc_kgt})</div>
      <div class="kpi-val" style="font-size:19px;">${m.rrc_kgt} kg/t</div>
      <div class="kpi-delta">结构贡献 ${dl.d_rrc_kgt >= 0 ? "+" : ""}${dl.d_rrc_kgt} kg/t</div>
    </div>
    <div class="kpi-card" style="padding:10px 12px;">
      <div class="kpi-label">胎肩核温 (≤${gt.max_shoulder_temp_C}°C)</div>
      <div class="kpi-val" style="font-size:19px;">${m.shoulder_temp_C}°C</div>
      <div class="kpi-delta">${st.nominal_shoulder_mm}→${st.morphed_shoulder_mm}mm (${dl.d_shoulder_temp_C >= 0 ? "+" : ""}${dl.d_shoulder_temp_C}°C)</div>
    </div>
    <div class="kpi-card" style="padding:10px 12px;">
      <div class="kpi-label">ABS 湿制动 (≤${gt.max_wet_braking_m}m)</div>
      <div class="kpi-val" style="font-size:19px;">${m.wet_braking_m} m</div>
      <div class="kpi-delta">排水沟槽贡献 ${dl.d_wet_braking_m >= 0 ? "+" : ""}${dl.d_wet_braking_m} m</div>
    </div>
    <div class="kpi-card" style="padding:10px 12px;">
      <div class="kpi-label">带束层剪切 / 返原率</div>
      <div class="kpi-val" style="font-size:19px;">${m.belt_shear_pct}% / ${m.reversion_pct}%</div>
      <div class="kpi-delta">剪切≤${gt.max_belt_shear_pct}% · ts2=${m.ts2_min}m</div>
    </div>
  `;

  document.getElementById("mps-section-svg-box").innerHTML = renderSectionProfileSVG(d.profiles);
}


