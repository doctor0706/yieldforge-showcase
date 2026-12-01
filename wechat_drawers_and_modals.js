/* =========================================================================
   YieldForge™ Industrial Agent OS v4.2 — Engineering Drawers, Lightbox & Modals
   ========================================================================= */

let WX_LAST_PLC_DATA = null;
let WX_LAST_RL_DATA = null;
let WX_LAST_EDGE_DATA = null;

function wxOpenDrawer(mode, memberId) {
  if (memberId) WX_DRAWER_MEMBER_ID = memberId;
  WX_DRAWER_MODE = (WX_DRAWER_MODE === mode && !memberId) ? null : mode;
  renderEnterpriseOsTab();
}

function wxRenderSimDrawerBody(m, sim) {
  const shotUrl = WX_SHOT_SLOT === "primary" ? sim.primary_shot : sim.secondary_shot;
  const cap = (WX_SHOT_SLOT === "primary" ? sim.primary_caption : sim.secondary_caption).replace(/'/g, "");
  return `
    <div style="font-size:12px;color:#555;margin-bottom:8px;">当前工位：<strong>${m.name}</strong> (${m.dept_name}) · <code>${sim.server_node}</code></div>
    <div style="display:flex;gap:6px;margin-bottom:8px;">
      <button class="wx-tool-btn" style="${WX_SHOT_SLOT === "primary" ? "border-color:#0f4c81;background:#e6f0fb;color:#0f4c81;font-weight:700;" : ""}" onclick="WX_SHOT_SLOT='primary';renderEnterpriseOsTab();">主仿真窗口</button>
      <button class="wx-tool-btn" style="${WX_SHOT_SLOT === "secondary" ? "border-color:#0f4c81;background:#e6f0fb;color:#0f4c81;font-weight:700;" : ""}" onclick="WX_SHOT_SLOT='secondary';renderEnterpriseOsTab();">副验证窗口</button>
      <a class="wx-tool-btn" href="/catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/sentury_3d_cae_interactive_viewer.html" target="_blank" style="text-decoration:none;margin-left:auto;">🌐 3D检视器</a>
    </div>
    <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:4px;padding:8px;cursor:zoom-in;" onclick="wxOpenImageViewer('${sim.primary_shot}','${sim.secondary_shot}','${cap}','${sim.software_name.replace(/'/g, "")}')">
      <img src="${shotUrl}" style="width:100%;max-height:275px;object-fit:contain;display:block;border-radius:3px;" />
      <div style="color:#475569;font-size:11px;margin-top:6px;">🔍 ${cap}（点击打开工业看图器滚轮缩放）</div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;">${(sim.key_readouts || []).map((k) => `<span class="tag-good">${k}</span>`).join("")}</div>
    <div style="background:#f3f4f6;padding:7px 10px;border-radius:6px;font-family:monospace;font-size:11px;color:#1f2937;margin-bottom:10px;">$ ${sim.exec_cmd}</div>
    <button class="wx-send-btn" style="width:100%;" onclick="wxPushCardToCurrentChat('cae')">📤 将当前仿真结果图卡发送至当前微信会话</button>
  `;
}

function wxRenderEngineeringDrawer() {
  const m = (ENT_STATE.members && ENT_STATE.members[WX_DRAWER_MEMBER_ID]) || Object.values(ENT_STATE.members)[0];
  const tabs = [
    { key: "sim", label: "🖥 仿真桌面" },
    { key: "plc", label: "⚡ PLC编程" },
    { key: "rl", label: "🎯 Safe-RL" },
    { key: "edge", label: "📦 混合精度边缘" },
    { key: "group_info", label: "👥 详情" },
  ];
  let bodyHtml = "";
  if (WX_DRAWER_MODE === "sim") bodyHtml = wxRenderSimDrawerBody(m, m.sim_software);
  else if (WX_DRAWER_MODE === "plc") bodyHtml = wxRenderPlcDrawerBody();
  else if (WX_DRAWER_MODE === "rl") bodyHtml = wxRenderRlDrawerBody();
  else if (WX_DRAWER_MODE === "edge") bodyHtml = wxRenderEdgeDrawerBody();
  else bodyHtml = wxRenderGroupInfoDrawerBody();

  return `
    <aside class="wx-eng-drawer">
      <div style="padding:10px 12px;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center;background:#fafafa;gap:6px;">
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          ${tabs.map((t) => `<button class="wx-tool-btn" style="${WX_DRAWER_MODE === t.key ? "background:#0f4c81;color:#fff;border-color:#0f4c81;font-weight:600;" : ""}" onclick="WX_DRAWER_MODE='${t.key}';renderEnterpriseOsTab();">${t.label}</button>`).join("")}
        </div>
        <button class="wx-tool-btn" onclick="WX_DRAWER_MODE=null;renderEnterpriseOsTab();">✕</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:14px;user-select:text;">${bodyHtml}</div>
    </aside>
  `;
}


function wxRenderPlcDrawerBody() {
  const defPlc = (ENT_STATE.active_tenant && ENT_STATE.active_tenant.plc_default) || "siemens_s7_1500";
  return `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:12px;">
      <label>PLC品牌方言 (通用外放适配)
        <select id="drw-plc-vendor" onchange="wxRefreshPlcDrawer()" style="width:100%;padding:5px;margin-top:3px;border:1px solid #d1d5db;border-radius:4px;">
          <option value="siemens_s7_1500" ${defPlc === "siemens_s7_1500" ? "selected" : ""}>西门子 S7-1500 (SCL)</option>
          <option value="inovance_am600" ${defPlc === "inovance_am600" ? "selected" : ""}>汇川 AM600/AC800 (IEC ST)</option>
          <option value="rockwell_controllogix" ${defPlc === "rockwell_controllogix" ? "selected" : ""}>罗克韦尔 ControlLogix (ST)</option>
        </select>
      </label>
      <label>受控主机设备
        <select id="drw-plc-equip" onchange="wxRefreshPlcDrawer()" style="width:100%;padding:5px;margin-top:3px;border:1px solid #d1d5db;border-radius:4px;">
          <option value="banbury_270l">270L 密炼机 / 前道主机</option>
          <option value="curing_press">双模硫化机 / 多温区热工</option>
        </select>
      </label>
      <label>冷却水温 (°C): <span id="lbl-coolant">33.5</span>
        <input type="range" id="drw-plc-coolant" min="18" max="38" step="0.5" value="33.5" oninput="document.getElementById('lbl-coolant').textContent=this.value;wxRefreshPlcDrawer();" style="width:100%;" />
      </label>
      <label>原料活性偏移 (%): <span id="lbl-scorch">-6.2</span>
        <input type="range" id="drw-plc-scorch" min="-12" max="4" step="0.4" value="-6.2" oninput="document.getElementById('lbl-scorch').textContent=this.value;wxRefreshPlcDrawer();" style="width:100%;" />
      </label>
    </div>
    <div id="drw-plc-meta" style="margin-bottom:8px;"></div>
    <pre id="drw-plc-code" style="background:#f4f7fb;color:#0f172a;border:1px solid #cbd5e1;border-left:3px solid #0f4c81;padding:10px;border-radius:4px;font-size:11px;max-height:225px;overflow:auto;line-height:1.45;margin-bottom:10px;">正在编译 IEC 61131-3 安全控制代码...</pre>
    <button class="wx-send-btn" style="width:100%;" onclick="wxPushCardToCurrentChat('plc')">📤 将此 PLC 安全代码草案卡推送至当前会话</button>
  `;
}

function wxRenderRlDrawerBody() {
  return `
    <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px;margin-bottom:8px;font-size:12px;">
      <label>受约束强化学习任务
        <select id="drw-rl-task" onchange="wxRefreshRlDrawer()" style="width:100%;padding:5px;margin-top:3px;border:1px solid #d1d5db;border-radius:4px;">
          <option value="banbury_mpc_rl">前道/密炼在线抗扰 CEM-MPC</option>
          <option value="curing_cutoff_rl">热工/硫化动态提前开模 Safe-RL</option>
          <option value="rd_19d_codesign">研发 19D 材-工-构协同寻优</option>
        </select>
      </label>
      <label>安全屏障 λ: <span id="lbl-rl-lam">3.2</span>
        <input type="range" id="drw-rl-lam" min="0.5" max="6.0" step="0.3" value="3.2" oninput="document.getElementById('lbl-rl-lam').textContent=this.value;wxRefreshRlDrawer();" style="width:100%;" />
      </label>
    </div>
    <div id="drw-rl-summary" style="margin-bottom:8px;"></div>
    <div id="drw-rl-chart1" style="margin-bottom:8px;"></div>
    <div id="drw-rl-chart2" style="margin-bottom:10px;"></div>
    <button class="wx-send-btn" style="width:100%;" onclick="wxPushCardToCurrentChat('rl')">📤 将 Safe-RL 寻优卡片推送至当前会话</button>
  `;
}

function wxRenderEdgeDrawerBody() {
  return `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:12px;">
      <label>边缘硬件目标
        <select id="drw-eq-hw" onchange="wxRefreshEdgeDrawer()" style="width:100%;padding:5px;margin-top:3px;border:1px solid #d1d5db;border-radius:4px;">
          <option value="siemens_tm_npu">Siemens S7-1500 TM-NPU (512KB)</option>
          <option value="jetson_orin_nano">NVIDIA Jetson Orin Nano</option>
          <option value="advantech_arm_ipc">研华 MIC-711 无风扇IPC</option>
        </select>
      </label>
      <label>跨厂标定样本数 k
        <select id="drw-eq-k" onchange="wxRefreshEdgeDrawer()" style="width:100%;padding:5px;margin-top:3px;border:1px solid #d1d5db;border-radius:4px;">
          <option value="0">k = 0 (零样本)</option>
          <option value="5">k = 5 批次</option>
          <option value="10" selected>k = 10 批次 (推荐)</option>
          <option value="25">k = 25 批次</option>
        </select>
      </label>
    </div>
    <div id="drw-eq-box" style="margin-bottom:8px;"></div>
    <div id="drw-eq-table" style="margin-bottom:10px;"></div>
    <button class="wx-send-btn" style="width:100%;" onclick="wxPushCardToCurrentChat('edge')">📤 将混合精度边缘部署包推送至当前会话</button>
  `;
}
function wxRenderGroupInfoDrawerBody() {
  if (WX_ACTIVE_SESSION.type === "group") {
    const wg = (ENT_STATE.workgroups || []).find((g) => g.group_id === WX_ACTIVE_SESSION.id) || ENT_STATE.workgroups[0];
    const mids = wg.member_ids || Object.keys(ENT_STATE.members).slice(0, 8);
    return `
      <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${wg.name}</div>
      <div style="font-size:11.5px;color:#666;margin-bottom:10px;">协同部门：${(wg.departments || []).join(" · ")}</div>
      <div style="font-size:12px;font-weight:600;margin-bottom:6px;">群内人机成员 (${mids.length}人 · 点击查看桌面或单聊)</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">
        ${mids.map((id) => {
          const m = ENT_STATE.members[id];
          if (!m) return "";
          return `<div onclick="wxOpenSession('member','${m.id}')" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border-radius:6px;background:#f8f9fa;cursor:pointer;">
            ${wxRenderSingleAvatar(m.name, m.kind === "ai")}
            <div style="font-size:11px;font-weight:600;text-align:center;line-height:1.2;">${m.name}</div>
          </div>`;
        }).join("")}
      </div>
      <div style="font-size:12px;font-weight:600;margin-bottom:6px;">本群关联 DAG 工单 (${(wg.tasks || []).length})</div>
      ${(wg.tasks || []).map((t) => `
        <div style="padding:8px 10px;border:1px solid #e5e7eb;border-radius:6px;margin-bottom:6px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;font-weight:700;">
            <span>${t.task_id} · ${t.title}</span>
            <span class="${t.status === "completed" ? "tag-good" : "tag-warn"}">${t.status === "completed" ? "已签核" : "待签核"}</span>
          </div>
          <div style="color:#666;margin-top:3px;">${t.dept} | ${t.metric}</div>
        </div>
      `).join("")}
    `;
  }
  const m = ENT_STATE.members[WX_ACTIVE_SESSION.id] || Object.values(ENT_STATE.members)[0];
  return wxRenderSimDrawerBody(m, m.sim_software);
}

function wxHydrateDrawerData() {
  if (WX_DRAWER_MODE === "plc") wxRefreshPlcDrawer();
  else if (WX_DRAWER_MODE === "rl") wxRefreshRlDrawer();
  else if (WX_DRAWER_MODE === "edge") wxRefreshEdgeDrawer();
}

async function wxRefreshPlcDrawer() {
  const vendorEl = document.getElementById("drw-plc-vendor");
  if (!vendorEl) return;
  const qs = new URLSearchParams({
    plc_vendor: vendorEl.value,
    equipment: document.getElementById("drw-plc-equip").value,
    coolant_c: document.getElementById("drw-plc-coolant").value,
    scorch_shift_pct: document.getElementById("drw-plc-scorch").value,
    plant: "thailand_rayong",
  });
  const res = await fetch(`/api/enterprise/evolve_plc?${qs.toString()}`);
  const d = await res.json();
  WX_LAST_PLC_DATA = d;
  const metaEl = document.getElementById("drw-plc-meta");
  const codeEl = document.getElementById("drw-plc-code");
  if (metaEl) {
    const checks = (d.safety_verification && d.safety_verification.checks) || [];
    const passedCnt = checks.filter((c) => c.passed).length;
    const intervals = ((d.safety_verification && d.safety_verification.verified_intervals) || []).join(", ") || "无";
    const astTag = (d.opc_ua_bindings || []).find((t) => (t.dir || "").includes("AST"));
    metaEl.innerHTML = `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:8px 10px;font-size:11.5px;">
        <div style="display:flex;justify-content:space-between;font-weight:700;color:#166534;">
          <span>✓ ${d.plc_vendor_label || "IEC 61131-3"}</span>
          <span>AST形式化校验 ${d.safety_verification.all_passed ? `${passedCnt}/${checks.length || 4} 通过` : "告警"}</span>
        </div>
        <div style="color:#374151;margin-top:3px;">签名: <code>${d.code_signature}</code> · 良率提升: <strong>${d.efficiency_impact.quality_after}</strong></div>
        <div style="color:#475569;margin-top:3px;">LIMIT 认证安全区间: <code>${intervals}</code>${astTag ? ` · AST控制律: <code>${astTag.val}</code>` : ""}</div>
      </div>`;
  }
  if (codeEl) codeEl.textContent = d.dialect_code || d.scl_code;
}

async function wxRefreshRlDrawer() {
  const tEl = document.getElementById("drw-rl-task");
  if (!tEl) return;
  const qs = new URLSearchParams({
    task: tEl.value,
    safety_lambda: document.getElementById("drw-rl-lam").value,
    iterations: 22,
  });
  const res = await fetch(`/api/enterprise/run_rl?${qs.toString()}`);
  const d = await res.json();
  WX_LAST_RL_DATA = d;
  const s = d.summary;
  const sumEl = document.getElementById("drw-rl-summary");
  if (sumEl) {
    sumEl.innerHTML = `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #07c160;border-radius:6px;padding:8px 10px;font-size:11.5px;">
      <div style="font-weight:700;">${s.task_title} · <span style="color:#059669;">${s.speedup_factor}</span></div>
      <div style="color:#475569;margin-top:2px;">收敛结果：<strong>${s.best_kpi}</strong></div>
    </div>`;
  }
  const c1 = document.getElementById("drw-rl-chart1");
  if (c1 && typeof renderMultiLineSVG === "function") {
    c1.innerHTML = renderMultiLineSVG({
      width: 440, height: 185,
      xValues: d.iterations.map((x) => `R${x}`),
      xLabel: "交互寻优轮次", yLabel: "产线综合得分 ↑", yMin: 40, yMax: 100,
      series: [
        { name: "Ours Safe-RL", shortLabel: "Ours", values: d.curves.ours_safe_rl_score, color: "#059669" },
        { name: "无约束 PPO", shortLabel: "PPO", values: d.curves.unconstrained_ppo_score, color: "#2563eb", dashed: true },
        { name: "人工/PID", shortLabel: "PID", values: d.curves.manual_pid_score, color: "#d97706", dashed: true },
      ],
    });
  }
  const c2 = document.getElementById("drw-rl-chart2");
  if (c2 && typeof renderMultiLineSVG === "function") {
    c2.innerHTML = renderMultiLineSVG({
      width: 440, height: 165,
      xValues: d.iterations.map((x) => `R${x}`),
      xLabel: "交互寻优轮次", yLabel: "安全红线违约率(%) ↓", yMin: 0, yMax: 42,
      series: [
        { name: "Ours 保形屏障 (→0%)", shortLabel: "Ours违约", values: d.curves.ours_violation_rate.map((v) => +(v * 100).toFixed(2)), color: "#059669" },
        { name: "无约束 PPO", shortLabel: "PPO违约", values: d.curves.unconstrained_ppo_violation_rate.map((v) => +(v * 100).toFixed(2)), color: "#dc2626", dashed: true },
      ],
    });
  }
}

async function wxRefreshEdgeDrawer() {
  const hwEl = document.getElementById("drw-eq-hw");
  if (!hwEl) return;
  const qs = new URLSearchParams({
    hardware: hwEl.value,
    anchor_k: document.getElementById("drw-eq-k").value,
    scheme: "ours_hessian_mixed",
  });
  const res = await fetch(`/api/enterprise/quantize?${qs.toString()}`);
  const d = await res.json();
  WX_LAST_EDGE_DATA = d;
  const m = d.selected_scheme;
  const box = document.getElementById("drw-eq-box");
  if (box) {
    box.innerHTML = `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:11.5px;">
      <div style="display:flex;justify-content:space-between;font-weight:700;">
        <span>位宽: ${m.bits} bit (${m.size_kb} KB / ${m.comp}×)</span>
        <span class="${d.fits_on_chip_sram ? "tag-good" : "tag-warn"}">${d.fits_on_chip_sram ? "100%装入SRAM" : "需外置RAM"}</span>
      </div>
      <div style="color:#475569;margin-top:3px;">CPU实测延迟: <strong>${d.adjusted_latency_ms} ms</strong>${d.sram_roofline_latency_ms != null ? ` · SRAM屋顶线: <strong>${d.sram_roofline_latency_ms} ms</strong>` : ""} · k=${d.cross_plant_anchor_k}车 MAE: <strong>${d.cross_plant_mooney_mae_mu} MU</strong><br/>OTA包: <code>${d.ota_package.artifact_name}</code></div>
    </div>`;
  }
  const tbl = document.getElementById("drw-eq-table");
  if (tbl) {
    tbl.innerHTML = `<table class="data-table"><thead><tr><th>网络层</th><th>Hessian迹</th><th>混合位宽分配</th></tr></thead><tbody>
      ${d.layer_allocation.map((r) => `<tr><td>${r.layer}</td><td>${r.hessian_trace}</td><td><strong>${r.bitwidth}</strong></td></tr>`).join("")}
    </tbody></table>`;
  }
}

async function wxPushCardToCurrentChat(kind) {
  const me = wxGetCurrentIdentity();
  const m = (ENT_STATE.members && ENT_STATE.members[WX_DRAWER_MEMBER_ID]) || Object.values(ENT_STATE.members)[0];
  let card = {}, text = "";
  if (kind === "cae") {
    const s = m.sim_software;
    text = `已同步 ${m.name} 工位的实时多物理场仿真图卡：`;
    card = { card_type: "cae", software: s.software_name, cmd: s.exec_cmd, primary_shot: s.primary_shot, secondary_shot: s.secondary_shot, caption: s.primary_caption, readouts: s.key_readouts };
  } else if (kind === "plc") {
    if (!WX_LAST_PLC_DATA) {
      const r = await fetch("/api/enterprise/evolve_plc?plc_vendor=siemens_s7_1500&equipment=banbury_270l");
      WX_LAST_PLC_DATA = await r.json();
    }
    const d = WX_LAST_PLC_DATA;
    text = `已生成并通过静态 AST 安全验证的【${d.plc_vendor_label || "IEC 61131-3"}】控制功能块：`;
    card = { card_type: "plc", title: d.plc_vendor_label || "PLC 安全代码草案块", signature: d.code_signature, quality: d.efficiency_impact.quality_after, snippet: (d.dialect_code || d.scl_code).split("\n").slice(0, 6).join("\n") };
  } else if (kind === "rl") {
    if (!WX_LAST_RL_DATA) {
      const r = await fetch("/api/enterprise/run_rl?task=banbury_mpc_rl&safety_lambda=3.2&iterations=20");
      WX_LAST_RL_DATA = await r.json();
    }
    const s = WX_LAST_RL_DATA.summary;
    text = `已执行物理先验受约束 Safe-RL 在线寻优：`;
    card = { card_type: "rl", title: s.task_title, speedup: s.speedup_factor, kpi: s.best_kpi, space: s.state_action_space };
  } else {
    if (!WX_LAST_EDGE_DATA) {
      const r = await fetch("/api/enterprise/quantize?hardware=siemens_tm_npu&scheme=ours_hessian_mixed&anchor_k=10");
      WX_LAST_EDGE_DATA = await r.json();
    }
    const e = WX_LAST_EDGE_DATA;
    text = `已编译 ${e.selected_scheme.bits}-Bit 边缘混合精度部署包（支持 2ms 看门狗回退）：`;
    const latStr = e.sram_roofline_latency_ms != null ? `${e.adjusted_latency_ms} ms (SRAM屋顶线 ${e.sram_roofline_latency_ms} ms)` : `${e.adjusted_latency_ms} ms`;
    card = { card_type: "edge", title: e.hardware.name, artifact: e.ota_package.artifact_name, bits: `${e.selected_scheme.bits} bit (${e.selected_scheme.comp}×)`, sram_fit: `${e.selected_scheme.size_kb} KB / ${e.hardware.sram_kb} KB`, latency: latStr, few_shot: `k=${e.cross_plant_anchor_k} 车 MAE=${e.cross_plant_mooney_mae_mu} MU` };
  }

  await fetch("/api/enterprise/push_card", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target_type: WX_ACTIVE_SESSION.type,
      target_id: WX_ACTIVE_SESSION.id,
      sender: me.name,
      sender_id: me.id,
      dept: me.role,
      card_kind: kind,
      text,
      card,
    }),
  });
  const stRes = await fetch("/api/enterprise/state");
  ENT_STATE = await stRes.json();
  WX_NAV_TAB = "chats";
  renderEnterpriseOsTab();
}

function wxOpenImageViewer(primaryUrl, secondaryUrl, caption, software) {
  let zoom = 1.0;
  let slot = "primary";
  const portal = document.getElementById("wx-modal-portal");
  if (!portal) return;
  const draw = () => {
    const url = slot === "primary" ? primaryUrl : (secondaryUrl || primaryUrl);
    portal.innerHTML = `
      <div class="wx-modal-mask" onclick="document.getElementById('wx-modal-portal').innerHTML=''">
        <div onclick="event.stopPropagation()" style="background:#ffffff;color:#0f172a;border-radius:6px;width:min(1080px,94vw);max-height:90vh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 18px 48px rgba(15,23,42,0.18);">
          <div style="padding:10px 16px;background:#f4f7fb;border-bottom:1px solid #d4dde8;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="font-size:13px;font-weight:700;color:#0f172a;">🖥 工业仿真看图器 · ${software || "A6000 原生仿真窗口"}</div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="wx-tool-btn" onclick="window._wxImgSlot('primary')">主仿真图</button>
              ${secondaryUrl ? `<button class="wx-tool-btn" onclick="window._wxImgSlot('secondary')">副对比图</button>` : ""}
              <button class="wx-tool-btn" onclick="window._wxImgZoom(-0.25)">➖ 缩小</button>
              <button class="wx-tool-btn" onclick="window._wxImgZoom(0)">1:1 (${Math.round(zoom * 100)}%)</button>
              <button class="wx-tool-btn" onclick="window._wxImgZoom(0.25)">➕ 放大</button>
              <a class="wx-tool-btn" href="${url}" download style="text-decoration:none;">⬇ 下载原图</a>
              <a class="wx-tool-btn" href="/catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/sentury_3d_cae_interactive_viewer.html" target="_blank" style="text-decoration:none;">🌐 3D检视</a>
              <button class="wx-tool-btn" style="background:#c62828;color:#fff;border:none;" onclick="document.getElementById('wx-modal-portal').innerHTML=''">✕</button>
            </div>
          </div>
          <div onwheel="event.preventDefault();window._wxImgZoom(event.deltaY<0?0.15:-0.15);" style="flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;padding:18px;min-height:460px;background:#eef2f6;">
            <img src="${url}" style="max-width:100%;max-height:72vh;transform:scale(${zoom});transform-origin:center center;transition:transform 0.1s;" />
          </div>
          <div style="padding:8px 16px;background:#f4f7fb;border-top:1px solid #d4dde8;font-size:12px;color:#475569;">${caption || ""}（支持鼠标滚轮无级缩放）</div>
        </div>
      </div>`;
  };
  window._wxImgZoom = (d) => { zoom = d === 0 ? 1.0 : Math.max(0.5, Math.min(3.0, +(zoom + d).toFixed(2))); draw(); };
  window._wxImgSlot = (s) => { slot = s; zoom = 1.0; draw(); };
  draw();
}

function wxShowMemberCardModal(memberId) {
  const m = ENT_STATE.members && ENT_STATE.members[memberId];
  const portal = document.getElementById("wx-modal-portal");
  if (!m || !portal) return;
  const s = m.sim_software;
  portal.innerHTML = `
    <div class="wx-modal-mask" onclick="document.getElementById('wx-modal-portal').innerHTML=''">
      <div onclick="event.stopPropagation()" style="background:#fff;border-radius:10px;width:390px;max-width:92vw;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,0.28);color:#111;">
        <div style="padding:18px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #f0f0f0;">
          ${wxRenderSingleAvatar(m.name, m.kind === "ai")}
          <div style="flex:1;min-width:0;">
            <div style="font-size:16px;font-weight:700;">${m.name}</div>
            <div style="font-size:12px;color:#666;margin-top:2px;">${m.dept_name} · ${m.role}</div>
          </div>
        </div>
        <div style="padding:14px 18px;font-size:12px;color:#444;">
          <div style="margin-bottom:8px;"><strong>当前任务：</strong>${m.current_work}</div>
          <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:4px;padding:6px;margin-bottom:8px;">
            <img src="${s.primary_shot}" style="width:100%;max-height:135px;object-fit:contain;display:block;" />
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px;">
            ${(s.key_readouts || []).map((k) => `<span class="tag-good">${k}</span>`).join("")}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="wx-send-btn" onclick="document.getElementById('wx-modal-portal').innerHTML='';wxOpenSession('member','${m.id}');">💬 发消息</button>
            <button class="wx-tool-btn" style="font-weight:600;" onclick="document.getElementById('wx-modal-portal').innerHTML='';wxOpenDrawer('sim','${m.id}');">🖥 查看仿真桌面</button>
          </div>
        </div>
      </div>
    </div>`;
}

function wxOpenCreateGroupModal() {
  const portal = document.getElementById("wx-modal-portal");
  if (!portal) return;
  const members = Object.values(ENT_STATE.members || {});
  portal.innerHTML = `
    <div class="wx-modal-mask" onclick="document.getElementById('wx-modal-portal').innerHTML=''">
      <div onclick="event.stopPropagation()" style="background:#fff;border-radius:10px;width:480px;max-width:94vw;padding:18px;color:#111;">
        <div style="font-size:15px;font-weight:700;margin-bottom:10px;">➕ 发起新跨部门人机协同工作群</div>
        <label style="font-size:12px;display:block;margin-bottom:10px;">工作群名称
          <input id="wx-new-grp-name" value="【专项攻坚】跨工序良率提升与PLC自动闭环群" style="width:100%;padding:7px 10px;margin-top:4px;border:1px solid #d1d5db;border-radius:5px;font-size:13px;" />
        </label>
        <div style="font-size:12px;font-weight:600;margin-bottom:6px;">勾选拉入群聊的真人专家与工程智能副驾驶：</div>
        <div style="max-height:200px;overflow-y:auto;border:1px solid #e5e7eb;border-radius:6px;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;">
          ${members.map((m, idx) => `
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;">
              <input type="checkbox" class="wx-grp-chk" value="${m.id}" ${idx < 6 ? "checked" : ""} />
              <span>${m.kind === "ai" ? "🤖" : "👤"} ${m.name}</span>
            </label>`).join("")}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button class="wx-tool-btn" onclick="document.getElementById('wx-modal-portal').innerHTML=''">取消</button>
          <button class="wx-send-btn" onclick="wxSubmitCreateGroup()">立即建群并拉起 Agent</button>
        </div>
      </div>
    </div>`;
}

async function wxSubmitCreateGroup() {
  const name = document.getElementById("wx-new-grp-name").value;
  const member_ids = Array.from(document.querySelectorAll(".wx-grp-chk:checked")).map((el) => el.value);
  const res = await fetch("/api/enterprise/create_group", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, member_ids }),
  });
  const d = await res.json();
  if (d.ok) {
    ENT_STATE = d.state;
    WX_NAV_TAB = "chats";
    WX_ACTIVE_SESSION = { type: "group", id: d.group.group_id };
    document.getElementById("wx-modal-portal").innerHTML = "";
    renderEnterpriseOsTab();
  }
}

function wxOpenNewTenantModal() {
  const portal = document.getElementById("wx-modal-portal");
  if (!portal) return;
  portal.innerHTML = `
    <div class="wx-modal-mask" onclick="document.getElementById('wx-modal-portal').innerHTML=''">
      <div onclick="event.stopPropagation()" style="background:#fff;border-radius:10px;width:490px;max-width:94vw;padding:18px;color:#111;">
        <div style="font-size:15px;font-weight:700;margin-bottom:4px;">🚀 72h 外部新客户工厂标准化开箱接入向导</div>
        <div style="font-size:12px;color:#666;margin-bottom:12px;">验证「1个通用自进化内核 + N个可插拔行业机理包」对外规模化商业交付能力</div>
        <div style="display:grid;gap:10px;font-size:12px;margin-bottom:14px;">
          <label>外部客户企业名称<input id="nt-brand" value="精细化工企业 · 聚氨酯反应智造" style="width:100%;padding:7px;margin-top:3px;border:1px solid #d1d5db;border-radius:5px;" /></label>
          <label>首期上线车间 / 多基地<input id="nt-site" value="示范基地 D · #2 连续聚合车间" style="width:100%;padding:7px;margin-top:3px;border:1px solid #d1d5db;border-radius:5px;" /></label>
          <label>挂载可插拔行业机理包 (Domain Pack)
            <select id="nt-pack" style="width:100%;padding:7px;margin-top:3px;border:1px solid #d1d5db;border-radius:5px;">
              <option value="精细化工聚合反应热流耦合与粘度闭环包 v3.0">精细化工 · 聚合反应釜PINN与粘度闭环包</option>
              <option value="精密注塑多段保压冷却与零翘曲寻优包 v2.4">汽车部件 · 精密注塑保压与热流道寻优包</option>
              <option value="锂电双螺杆匀浆与多温区涂布包 v2.1">新能源 · 锂电极片匀浆与涂布干燥包</option>
              <option value="轮胎与高性能橡胶智造包 v4.2">橡胶轮胎 · 密炼硅烷化与硫化PINN包</option>
            </select>
          </label>
          <label>产线底层 PLC 协议与安全代码辅助方言
            <select id="nt-plc" style="width:100%;padding:7px;margin-top:3px;border:1px solid #d1d5db;border-radius:5px;">
              <option value="siemens_s7_1500">西门子 Siemens S7-1500 (SCL + OPC-UA)</option>
              <option value="inovance_am600">汇川 Inovance AM600/AC800 (IEC ST)</option>
              <option value="rockwell_controllogix">罗克韦尔 Rockwell ControlLogix (Studio 5000 ST)</option>
            </select>
          </label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button class="wx-tool-btn" onclick="document.getElementById('wx-modal-portal').innerHTML=''">取消</button>
          <button class="wx-send-btn" onclick="wxSubmitNewTenant()">⚡ 一键生成新企业AI组织并进入工作空间</button>
        </div>
      </div>
    </div>`;
}

async function wxSubmitNewTenant() {
  const payload = {
    brand_name: document.getElementById("nt-brand").value,
    site_name: document.getElementById("nt-site").value,
    industry_pack: document.getElementById("nt-pack").value,
    plc_default: document.getElementById("nt-plc").value,
    industry_tag: "外放新客户 · k=10就绪",
  };
  const res = await fetch("/api/enterprise/create_tenant", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const d = await res.json();
  if (d.ok) {
    ENT_STATE = d.state;
    WX_NAV_TAB = "chats";
    WX_ACTIVE_SESSION = { type: "group", id: "wg_thailand_rescue" };
    document.getElementById("wx-modal-portal").innerHTML = "";
    renderEnterpriseOsTab();
  }
}


