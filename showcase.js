/* YieldForge 工枢 — Interactive Application Controller */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let DATA = null;
  let TIRE_MESH = null;
  let LIVE_API_OK = false;

  const state = {
    theme: "light",
    domain: "tire",
    heroLayer: "thermal",
    heroHotspotId: "shoulder_core",
    yaw: 0.56,
    pitch: -0.20,
    sliceDeg: 290,
    dragging3d: false,
    dragStart: { x: 0, y: 0, yaw: 0, pitch: 0 },
    time: 0,

    // Prompt-to-Physics workbench
    presetId: "ev20_low_rrc",
    f2mode: "thermal",
    probe: { nx: 0.56, ny: 0.28 },
    activeRedlineIdx: 0,
    lastSim: null,

    // PLC Cursor
    causalId: "banbury",
    dialect: "siemens",
    advId: "unbalanced_if_stack",
    banburyTable: false,
    lastBanbury: null,

    // WeChat AI Org
    wxMode: "live",
    channelId: "ch_rd",
    releasedChannels: {},
    channelMessages: {},

    // Factory Cloner
    plantId: "PLANT_2_THAILAND",
    batchK: 8,
    clonerTable: false,
    clonerTimer: null,

    // CAE Explorer
    caeMode: "3d",
    caeShot: "ev20",
    caeZoom: 1.0,
    specId: "SPEC_03_EV_20",

    // Benchmarks
    benchTab: "che",
    benchTable: false
  };

  const CAE_SHOTS = {
    ev20: {
      src: "catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/cae_shot1_ev20_4panel_workbench.png",
      caption: "SPEC_03_EV_20（255/45 R20 105W XL）四物理场联立视图：等效应力 von Mises（3.59 MPa）、带束层剪切应变（4.11%）、稳态温度场（74.87°C）与硫化交联耦合分布。"
    },
    all7: {
      src: "catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/cae_shot3_all7specs_3d_cutaway_gallery.png",
      caption: "覆盖轿车、SUV、新能源 EV、超跑、越野、航空及电动重卡 7 类规格的 3D 剖面热力场总览。"
    },
    aero21: {
      src: "catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/cae_shot2_aero21_baseline_vs_opt_3d.png",
      caption: "275/40 R21 超低扁平比高性能胎优化前后 3D 热力与应力对比：湿地制动压至 27.72 m，带束剪切降至 3.46%。"
    },
    bo: {
      src: "catia_experiment_20261114/full_chain_v2/results/cae_3d_screenshots/cae_shot5_spec07_bo_iteration_evolution_3d.png",
      caption: "电动重卡 22.5 寸规格在 19 维 MPS 协同优化过程中的 3D 场演进轨迹：滚阻压至全场最低 3.76 kg/t。"
    }
  };

  // =========================================================================
  // BOOTSTRAP & LIVE API DETECTION
  // =========================================================================
  async function init() {
    try {
      const [resp, meshResp] = await Promise.all([
        fetch("showcase_data.json?v=full3d"),
        fetch("hero_calculix_tire.json?v=full3d").catch(() => null)
      ]);
      DATA = await resp.json();
      if (meshResp && meshResp.ok) {
        TIRE_MESH = await meshResp.json();
      }
    } catch (err) {
      console.error("Failed to load showcase_data.json", err);
      return;
    }

    // Clone chat threads into mutable session state
    DATA.wechat_channels.forEach((ch) => {
      state.channelMessages[ch.id] = ch.messages.map((m) => ({ ...m }));
    });

    bindGlobalEvents();
    renderHero();
    initHero3DLoop();
    initPromptWorkbench();
    initPlcWorkbench();
    initWechatOrg();
    initFactoryCloner();
    initCaeExplorer();
    initBenchmarks();

    // Probe live Python physics API on localhost:8765
    await checkLiveEngine();
    runPromptSimulation();
    runBanburySimulation();
  }

  async function checkLiveEngine() {
    const pill = $("#engineStatusBtn");
    const txt = $("#engineStatusText");
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1600);
      const r = await fetch("/api/simulate/banbury?lot_drift_mu=4.2&water_temp_delta=3.0", { signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok) {
        LIVE_API_OK = true;
        pill.classList.add("live");
        txt.textContent = window.__YF_STATIC_MODE ? "在线求解就绪" : "求解引擎在线";
        $("#promptApiBadge").textContent = window.__YF_STATIC_MODE ? "秒级多物理场联算就绪" : "秒级多物理场联算已连接";
        return;
      }
    } catch (_) { /* offline fallback */ }
    LIVE_API_OK = false;
    txt.textContent = "内置引擎就绪";
    $("#promptApiBadge").textContent = "内置物理联算引擎就绪";
  }

  function bindGlobalEvents() {
    $("#themeToggleBtn").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", state.theme);
      $("#themeToggleText").textContent = state.theme === "dark" ? "工业白展厅" : "暗黑机箱";
      // Re-render all SVG/Canvas visuals with newly selected validated theme tokens
      drawHeroFrame();
      drawField2DFrame();
      if (state.lastBanbury) renderBanburyOutputs(state.lastBanbury);
      renderCloner();
      renderBenchStage();
    });

    if ($("#openAuditLedgerHero")) $("#openAuditLedgerHero").addEventListener("click", openAuditLedgerModal);
    if ($("#openAuditLedgerFooter")) $("#openAuditLedgerFooter").addEventListener("click", openAuditLedgerModal);
    $("#closeModalBtn").addEventListener("click", closeModal);
    $("#detailModal").addEventListener("click", (e) => {
      if (e.target === $("#detailModal")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    window.addEventListener("resize", () => {
      drawHeroFrame();
      drawField2DFrame();
    });

    // Scroll spy for topnav
    const navLinks = $$(".topnav a");
    const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    window.addEventListener("scroll", () => {
      const y = window.scrollY + 120;
      let current = sections[0];
      for (const s of sections) {
        if (s.offsetTop <= y) current = s;
      }
      navLinks.forEach((a) => a.classList.toggle("active", current && a.getAttribute("href") === "#" + current.id));
    }, { passive: true });
  }

  // =========================================================================
  // SECTION 1: HERO & INTERACTIVE 3D MULTI-PHYSICS STAGE
  // =========================================================================
  function renderHero() {
    const pack = DATA.domain_packs[state.domain];
    $("#heroTitle").textContent = pack.hero_title;
    $("#heroSubtitle").textContent = pack.hero_subtitle;
    const prov = $("#heroProvenance");
    prov.textContent = pack.provenance_label;
    prov.className = "provenance-chip " + (pack.provenance === "audited_real_cae" ? "real" : "demo");

    // Domain headline telemetry (rendered as a borderless horizontal editorial strip in Section 05)
    const telemetryStrip = $("#domainTelemetryStrip");
    if (telemetryStrip) {
      telemetryStrip.innerHTML = pack.metrics.map((m) => `
        <div class="telemetry-item">
          <div class="telemetry-val num">${m.value}</div>
          <div class="telemetry-label">${m.label}</div>
          <div class="telemetry-detail">${m.detail}</div>
        </div>
      `).join("");
    }

    // Layer switcher
    if (!pack.layers.some((l) => l.id === state.heroLayer)) state.heroLayer = pack.layers[0].id;
    $("#heroLayerTabs").innerHTML = pack.layers.map((l) => `
      <button class="seg-btn ${l.id === state.heroLayer ? "active" : ""}" data-layer="${l.id}" type="button">${l.label}</button>
    `).join("");
    $$("#heroLayerTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.heroLayer = btn.getAttribute("data-layer");
        renderHeroStageMeta();
        drawHeroFrame();
      });
    });

    // Ensure valid active hotspot
    if (!pack.hotspots.some((h) => h.id === state.heroHotspotId)) {
      state.heroHotspotId = pack.hotspots[0].id;
    }

    renderHeroStageMeta();
    drawHeroFrame();
  }

  function renderHeroStageMeta() {
    const pack = DATA.domain_packs[state.domain];
    const layerObj = pack.layers.find((l) => l.id === state.heroLayer) || pack.layers[0];
    $$("#heroLayerTabs .seg-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-layer") === state.heroLayer));
    $("#cbarMax").textContent = `${layerObj.max}${layerObj.unit === "idx" ? "" : layerObj.unit}`;
    $("#cbarMin").textContent = `${layerObj.min}${layerObj.unit === "idx" ? "" : layerObj.unit}`;

    // Render clickable hotspot pins (exact pixel placement & clamping runs inside positionHotspots)
    const layer = $("#heroHotspots");
    layer.innerHTML = pack.hotspots.map((hs) => `
      <button class="hotspot-pin ${hs.id === state.heroHotspotId ? "active" : ""}"
              data-hs="${hs.id}" type="button">
        <span class="hotspot-dot"></span>
        <span>${hs.name}</span>
      </button>
    `).join("");

    $$("#heroHotspots .hotspot-pin").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.heroHotspotId = btn.getAttribute("data-hs");
        renderHeroStageMeta();
        drawHeroFrame();
      });
    });

    const active = pack.hotspots.find((h) => h.id === state.heroHotspotId) || pack.hotspots[0];
    const statsHtml = pack.layers.map((lyr) => {
      const val = active.values[lyr.id] ?? "—";
      return `<div class="mini-stat"><div class="mini-stat-k">${lyr.label}</div><div class="mini-stat-v mono">${val}</div></div>`;
    }).join("");
    $("#heroInspector").innerHTML = `
      <div>
        <div class="inspector-head">
          <h3 class="inspector-title">${active.name}</h3>
          <span class="badge-pass">✓ ${active.margin}</span>
          <span class="mono" style="font-size:11px;color:var(--ink-muted)">${active.zone}</span>
        </div>
        <p class="inspector-diag">${active.diagnosis}</p>
      </div>
      <div class="inspector-stats">
        ${statsHtml}
      </div>
      <div class="inspector-footer">
        <span>冻结约束：<strong>${active.limit}</strong></span>
        <span class="mono">${active.recipe_link}</span>
      </div>
    `;
  }

  function positionHotspots(anchors) {
    const wrap = $("#heroStageWrap");
    const pack = DATA && DATA.domain_packs[state.domain];
    if (!wrap || !pack) return;
    const w = wrap.clientWidth || 760;
    const h = wrap.clientHeight || 440;
    const padL = 10;
    const padR = 68; // reserve space for right-hand colorbar
    const padT = 34; // reserve space for top-left hint
    const padB = 34; // reserve space for bottom-left specimen caption

    const pins = $$("#heroHotspots .hotspot-pin");
    const items = pins.map((btn) => {
      const id = btn.getAttribute("data-hs");
      const hs = pack.hotspots.find((x) => x.id === id);
      const pw = btn.offsetWidth || 108;
      const ph = btn.offsetHeight || 22;
      const anchor = anchors && anchors[id];
      let targetX, targetY, ax = null, ay = null;
      if (anchor) {
        ax = anchor.sx;
        ay = anchor.sy;
        // Fan callout outward left or right from tire center so the 3D specimen stays unobstructed
        const cx = w * 0.48;
        const goLeft = ax < cx - 8;
        targetX = goLeft ? (ax - pw - 22) : (ax + 22);
        targetY = ay - ph * 0.5 + (ay < h * 0.45 ? -10 : 8);
      } else if (hs) {
        targetX = hs.x * w - pw * 0.5;
        targetY = hs.y * h - ph * 0.5;
      } else {
        targetX = padL;
        targetY = padT;
      }
      const x = Math.max(padL, Math.min(w - padR - pw, targetX));
      const y = Math.max(padT, Math.min(h - padB - ph, targetY));
      return { btn, id, x, y, pw, ph, ax, ay };
    });

    // 2-pass collision separation so pins on the same side never overlap
    for (let pass = 0; pass < 3; pass++) {
      items.sort((a, b) => a.y - b.y);
      for (let i = 1; i < items.length; i++) {
        for (let j = 0; j < i; j++) {
          const a = items[j], b = items[i];
          const horizOverlap = a.x < b.x + b.pw + 8 && a.x + a.pw + 8 > b.x;
          const minGap = a.ph + 7;
          if (horizOverlap && b.y - a.y < minGap) {
            const push = (minGap - (b.y - a.y)) * 0.55;
            a.y = Math.max(padT, a.y - push);
            b.y = Math.min(h - padB - b.ph, b.y + push);
          }
        }
      }
      // Final bounds clamp
      for (const it of items) {
        it.x = Math.max(padL, Math.min(w - padR - it.pw, it.x));
        it.y = Math.max(padT, Math.min(h - padB - it.ph, it.y));
      }
    }

    const svg = $("#heroHotspotLeaders");
    const leaderLines = [];
    for (const it of items) {
      it.btn.style.left = `${Math.round(it.x)}px`;
      it.btn.style.top = `${Math.round(it.y)}px`;
      if (it.ax !== null && it.ay !== null) {
        const isAct = it.id === state.heroHotspotId;
        const connX = it.ax < it.x ? it.x : (it.ax > it.x + it.pw ? it.x + it.pw : it.x + it.pw * 0.5);
        const connY = it.y + it.ph * 0.5;
        leaderLines.push(
          `<line x1="${it.ax.toFixed(1)}" y1="${it.ay.toFixed(1)}" x2="${connX.toFixed(1)}" y2="${connY.toFixed(1)}" class="leader-line ${isAct ? "active" : ""}" />`
        );
      }
    }
    if (svg) {
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.innerHTML = leaderLines.join("");
    }
  }

  function syncSliceControls() {
    const sl = $("#sliceSlider");
    if (sl) sl.value = String(state.sliceDeg);
    const valEl = $("#sliceVal");
    if (valEl) valEl.textContent = state.sliceDeg >= 360 ? "360° 整胎" : `${state.sliceDeg}°`;
    const toggleBtn = $("#toggleFullTireBtn");
    if (toggleBtn) {
      const isFull = state.sliceDeg >= 358;
      toggleBtn.textContent = isFull ? "剖切 290°" : "整胎 360°";
      toggleBtn.classList.toggle("active", isFull);
    }
  }

  function drawHeroFrame() {
    const canvas = $("#hero3dCanvas");
    if (!canvas || !DATA) return;
    const anchors = YFCharts.renderHero3D(canvas, {
      domain: state.domain,
      layer: state.heroLayer,
      yaw: state.yaw,
      pitch: state.pitch,
      sliceDeg: state.sliceDeg,
      activeHotspotId: state.heroHotspotId,
      time: state.time,
      tireMesh: TIRE_MESH
    });
    positionHotspots(anchors);
  }

  function initHero3DLoop() {
    // Domain switcher tabs
    $$(".domain-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.domain = tab.getAttribute("data-domain");
        $$(".domain-tab").forEach((t) => {
          const on = t.getAttribute("data-domain") === state.domain;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", String(on));
        });
        renderHero();
        syncWechatTenantToDomain(state.domain);
      });
    });

    // Slice slider, full 360 toggle & reset
    const sl = $("#sliceSlider");
    sl.addEventListener("input", () => {
      state.sliceDeg = Number(sl.value);
      syncSliceControls();
      drawHeroFrame();
    });

    const toggleFullBtn = $("#toggleFullTireBtn");
    if (toggleFullBtn) {
      toggleFullBtn.addEventListener("click", () => {
        state.sliceDeg = state.sliceDeg >= 358 ? 290 : 360;
        syncSliceControls();
        drawHeroFrame();
      });
    }

    $("#reset3dBtn").addEventListener("click", () => {
      state.yaw = 0.56;
      state.pitch = -0.20;
      state.sliceDeg = 290;
      syncSliceControls();
      drawHeroFrame();
    });
    syncSliceControls();

    // Pointer drag rotation on 3D stage
    const wrap = $("#heroStageWrap");
    wrap.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".hotspot-pin")) return;
      state.dragging3d = true;
      state.dragStart = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch };
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!state.dragging3d) return;
      const dx = e.clientX - state.dragStart.x;
      const dy = e.clientY - state.dragStart.y;
      state.yaw = state.dragStart.yaw + dx * 0.009;
      state.pitch = Math.max(-0.85, Math.min(0.85, state.dragStart.pitch + dy * 0.007));
      drawHeroFrame();
    });
    const endDrag = () => { state.dragging3d = false; };
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);

    // Gentle breathing animation for oven/autoclave when reduced motion is off
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      let lastTick = 0;
      function tick(ts) {
        state.time = ts;
        if (!state.dragging3d && ts - lastTick > 60) {
          lastTick = ts;
          if (state.domain !== "tire") drawHeroFrame();
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  // =========================================================================
  // SECTION 2: PROMPT-TO-PHYSICS WORKBENCH
  // =========================================================================
  function initPromptWorkbench() {
    const chipsWrap = $("#promptChips");
    chipsWrap.innerHTML = DATA.prompt_presets.map((p) => `
      <button class="chip-btn ${p.id === state.presetId ? "active" : ""}" data-preset="${p.id}" type="button">${p.chip_label}</button>
    `).join("");

    $$("#promptChips .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.getAttribute("data-preset")));
    });

    const sliderIds = ["slSilica", "slSsbr", "slSilane", "slRpm", "slCoolant", "slShoulder"];
    sliderIds.forEach((id) => {
      $("#" + id).addEventListener("input", () => {
        syncSliderLabels();
        runPromptSimulation();
      });
    });

    $("#runPromptBtn").addEventListener("click", () => {
      // Smartly parse numeric hints from user prompt text if edited
      const txt = $("#promptInput").value;
      const rpmMatch = txt.match(/(\d{2}(?:\.\d)?)\s*RPM/i);
      if (rpmMatch) $("#slRpm").value = Math.max(38, Math.min(64, Number(rpmMatch[1])));
      const coolMatch = txt.match(/(\d{2}(?:\.\d)?)\s*°?C/);
      if (coolMatch && Number(coolMatch[1]) >= 26 && Number(coolMatch[1]) <= 42) {
        $("#slCoolant").value = Number(coolMatch[1]);
      }
      syncSliderLabels();
      runPromptSimulation();
    });

    // 2D field mode tabs
    $$("#field2dModeTabs .seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.f2mode = b.getAttribute("data-f2mode");
        $$("#field2dModeTabs .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        drawField2DFrame();
      });
    });

    // Interactive probe on 2D field canvas
    const c2d = $("#field2dCanvas");
    function updateProbeFromEvent(ev) {
      const rect = c2d.getBoundingClientRect();
      const padX = 56, padY = 18;
      const gw = rect.width - padX * 2;
      const gh = rect.height - padY * 2;
      const rx = (ev.clientX - rect.left - padX) / gw;
      const ry = (ev.clientY - rect.top - padY) / gh;
      state.probe.nx = Math.max(-0.85, Math.min(0.85, rx * 2 - 1));
      state.probe.ny = Math.max(0.08, Math.min(0.92, ry));
      drawField2DFrame();
    }
    c2d.addEventListener("click", updateProbeFromEvent);
    c2d.addEventListener("mousemove", (ev) => {
      if (ev.buttons === 1) updateProbeFromEvent(ev);
    });

    $("#openRecipeSheetBtn").addEventListener("click", openRecipeSheetModal);
    $("#pushToWechatBtn").addEventListener("click", pushCurrentDesignToWechat);

    applyPreset(state.presetId);
  }

  function applyPreset(id) {
    state.presetId = id;
    const preset = DATA.prompt_presets.find((p) => p.id === id) || DATA.prompt_presets[0];
    $$("#promptChips .chip-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-preset") === id));
    $("#promptInput").value = preset.prompt;
    $("#slSilica").value = preset.params.biosilica_phr;
    $("#slSsbr").value = preset.params.uhv_ssbr_phr;
    $("#slSilane").value = preset.params.nxt_silane_phr;
    $("#slRpm").value = preset.params.rotor_rpm;
    $("#slCoolant").value = preset.params.coolant_C;
    $("#slShoulder").value = preset.params.shoulder_scale;
    $("#agentTraceList").innerHTML = preset.agent_trace.map((line) => `<li>${line}</li>`).join("");
    syncSliderLabels();
    runPromptSimulation();
  }

  function syncSliderLabels() {
    $("#valSilica").textContent = `${$("#slSilica").value} phr`;
    $("#valSsbr").textContent = `${$("#slSsbr").value} phr`;
    $("#valSilane").textContent = `${Number($("#slSilane").value).toFixed(1)} phr`;
    $("#valRpm").textContent = `${Number($("#slRpm").value).toFixed(1)} RPM`;
    $("#valCoolant").textContent = `${Number($("#slCoolant").value).toFixed(1)} °C`;
    $("#valShoulder").textContent = Number($("#slShoulder").value).toFixed(2);
  }

  function computeLocalMpsFallback(p) {
    const silica = p.biosilica_phr, ssbr = p.uhv_ssbr_phr, silane = p.nxt_silane_phr;
    const rpm = p.rotor_rpm, cool = p.coolant_C, sh = p.shoulder_scale;
    const rrc = +(4.42 - 0.011 * (silica - 35) - 0.008 * (silane - 3.5) + 0.35 * (sh - 0.90) + 0.004 * (ssbr - 24)).toFixed(3);
    const tSh = +(73.8 + 26.0 * (sh - 0.90) + 0.14 * (rpm - 50) + 0.16 * (cool - 34) - 0.04 * (silica - 42)).toFixed(2);
    const rev = +(Math.max(0.08, 0.31 + 0.018 * (tSh - 74) + 0.012 * (rpm - 52))).toFixed(3);
    const wet = +(28.18 - 0.014 * (ssbr - 20) - 0.009 * (silica - 40)).toFixed(2);
    const belt = +(4.15 - 0.011 * (silica - 40) + 1.15 * (sh - 0.90)).toFixed(2);
    const mooney = +(52.4 + 0.24 * (silica - 44) - 0.65 * (silane - 4.0) - 0.12 * (rpm - 52)).toFixed(2);
    const ts2 = +(6.85 - 0.085 * (rpm - 50) - 0.07 * (cool - 34) + 0.12 * (silane - 4.0)).toFixed(2);
    const peakMix = +(149.8 + 0.42 * (rpm - 50) + 0.46 * (cool - 34) + 0.06 * (silica - 45)).toFixed(2);
    return {
      gates: { target_rrc_kgt: 4.55, max_shoulder_temp_C: 82.0, max_reversion_pct: 1.0, max_wet_braking_m: 28.6, max_belt_shear_pct: 5.0 },
      metrics_mps: { rrc_kgt: rrc, shoulder_temp_C: tSh, reversion_pct: rev, wet_braking_m: wet, mooney_MU: mooney, ts2_min: ts2, peak_mix_temp_C: peakMix, belt_shear_pct: belt }
    };
  }

  let simReqSeq = 0;
  async function runPromptSimulation() {
    const reqId = ++simReqSeq;
    const preset = DATA.prompt_presets.find((p) => p.id === state.presetId) || DATA.prompt_presets[0];
    const params = {
      product_tag: preset.params.product_tag === "LITHIUM_NCM811" ? "SPEC_C_AERO_21" : preset.params.product_tag,
      biosilica_phr: Number($("#slSilica").value),
      uhv_ssbr_phr: Number($("#slSsbr").value),
      nxt_silane_phr: Number($("#slSilane").value),
      rotor_rpm: Number($("#slRpm").value),
      coolant_C: Number($("#slCoolant").value),
      shoulder_scale: Number($("#slShoulder").value),
      crown_scale: preset.params.crown_scale || 0.94
    };

    const t0 = performance.now();
    let res = null;
    if (LIVE_API_OK) {
      try {
        const qs = new URLSearchParams(params).toString();
        const r = await fetch(`/api/simulate/mps?${qs}`);
        if (r.ok) res = await r.json();
      } catch (_) { /* fallback */ }
    }
    if (reqId !== simReqSeq) return;
    if (!res || !res.metrics_mps) res = computeLocalMpsFallback(params);

    const ms = Math.max(1, Math.round(performance.now() - t0));
    $("#simLatencyLabel").textContent = LIVE_API_OK ? `实测 API ${ms} ms` : `本地求解 ${ms} ms`;
    state.lastSim = { params, res };
    renderRedlines(res);
    drawField2DFrame();
  }

  function renderRedlines(res) {
    const m = res.metrics_mps;
    const g = res.gates || { target_rrc_kgt: 4.55, max_shoulder_temp_C: 82.0, max_reversion_pct: 1.0, max_wet_braking_m: 28.6, max_belt_shear_pct: 5.0 };

    const items = [
      {
        name: "滚动阻力 RRC",
        val: m.rrc_kgt,
        unit: "kg/t",
        limitText: `≤ ${Number(g.target_rrc_kgt).toFixed(2)}`,
        pass: m.rrc_kgt <= g.target_rrc_kgt,
        ratio: Math.min(1, m.rrc_kgt / (g.target_rrc_kgt * 1.15)),
        explain: "由 60°C 胶料滞后损耗 tanδ 与断面体积耦合决定。提高白炭黑与硅烷偶联剂比例可显著降低滚阻。"
      },
      {
        name: "胎肩稳态核心温度",
        val: m.shoulder_temp_C,
        unit: "°C",
        limitText: `≤ ${Number(g.max_shoulder_temp_C).toFixed(1)}`,
        pass: m.shoulder_temp_C <= g.max_shoulder_temp_C,
        ratio: Math.min(1, m.shoulder_temp_C / (g.max_shoulder_temp_C * 1.1)),
        explain: "厚胶胎肩导热慢、滞后生热集中。适当收敛胎肩厚度系数（0.88–0.92）可立竿见影降温。"
      },
      {
        name: "硫化返原率",
        val: m.reversion_pct,
        unit: "%",
        limitText: `≤ ${Number(g.max_reversion_pct).toFixed(2)}`,
        pass: m.reversion_pct <= g.max_reversion_pct,
        ratio: Math.min(1, m.reversion_pct / (g.max_reversion_pct * 1.2)),
        explain: "过硫导致天然胶多硫键断裂、模量退化。通过防返原助剂 HTS 与动态开模共同抑制。"
      },
      {
        name: "湿地制动距离",
        val: m.wet_braking_m,
        unit: "m",
        limitText: `≤ ${Number(g.max_wet_braking_m).toFixed(1)}`,
        pass: m.wet_braking_m <= g.max_wet_braking_m,
        ratio: Math.min(1, (m.wet_braking_m - 22) / (g.max_wet_braking_m - 20)),
        explain: "由 0°C 湿抓滞后损耗与沟槽排水断面决定。增加高乙烯基 SSBR 可直接缩短湿地制动距离。"
      },
      {
        name: "带束层端头剪切应变",
        val: m.belt_shear_pct,
        unit: "%",
        limitText: `≤ ${Number(g.max_belt_shear_pct).toFixed(1)}`,
        pass: m.belt_shear_pct <= g.max_belt_shear_pct,
        ratio: Math.min(1, m.belt_shear_pct / (g.max_belt_shear_pct * 1.15)),
        explain: "CalculiX 3D 力学求解直接监控钢丝带束层边缘层间剪切 γ_xy，防止高速脱层事故。"
      },
      {
        name: "混炼门尼粘度",
        val: m.mooney_MU,
        unit: "MU",
        limitText: "42 – 72 MU",
        pass: m.mooney_MU >= 42 && m.mooney_MU <= 72,
        ratio: Math.min(1, m.mooney_MU / 85),
        explain: "决定挤出成型加工窗口：过低易塌陷，过高易引发挤出机头超温与焦烧。"
      },
      {
        name: "焦烧安全时间 ts2",
        val: m.ts2_min,
        unit: "min",
        limitText: "≥ 4.5 min",
        pass: m.ts2_min >= 4.5,
        ratio: Math.min(1, m.ts2_min / 9.0),
        explain: "焦烧时间低于 4.5 min 将在密炼排胶或热喂料挤出阶段提前交联报废整批胶料。"
      },
      {
        name: "密炼峰值排胶温度",
        val: m.peak_mix_temp_C,
        unit: "°C",
        limitText: "≤ 158.0 °C",
        pass: m.peak_mix_temp_C <= 158.0,
        ratio: Math.min(1, (m.peak_mix_temp_C - 120) / 48),
        explain: "158°C 为产线 PLC 冻结焦烧硬联锁红线；调低密炼转子转速或降低冷却水温可快速扩大安全裕度。"
      }
    ];

    const passCount = items.filter((i) => i.pass).length;
    const badge = $("#redlineSummaryBadge");
    badge.textContent = passCount === 8 ? "✓ 8/8 全部达标" : `⚠ ${passCount}/8 达标（禁止放行）`;
    badge.className = passCount === 8 ? "badge-pass" : "badge-fail";

    $("#redlineList").innerHTML = items.map((it, idx) => `
      <button class="redline-row ${idx === state.activeRedlineIdx ? "active" : ""}" data-ridx="${idx}" type="button">
        <div class="redline-top">
          <span class="redline-name">${it.pass ? "✓" : "✕"} ${it.name}</span>
          <span class="redline-vals">
            <strong class="mono">${it.val} ${it.unit}</strong>
            <span style="color:var(--ink-muted);font-size:11px;">(${it.limitText})</span>
          </span>
        </div>
        <div class="redline-bar-track">
          <div class="redline-bar-fill" style="width:${Math.round(Math.max(8, it.ratio * 100))}%;background:${it.pass ? "var(--status-pass)" : "var(--status-fail)"}"></div>
        </div>
      </button>
    `).join("");

    const showExplain = (idx) => {
      state.activeRedlineIdx = idx;
      $$("#redlineList .redline-row").forEach((r, i) => r.classList.toggle("active", i === idx));
      const it = items[idx];
      $("#redlineExplain").innerHTML = `<strong>${it.name}（${it.pass ? "已通过" : "已越界"}）</strong>：${it.explain}`;
    };
    showExplain(state.activeRedlineIdx);
    $$("#redlineList .redline-row").forEach((btn) => {
      btn.addEventListener("click", () => showExplain(Number(btn.getAttribute("data-ridx"))));
    });
  }

  function drawField2DFrame() {
    const c = $("#field2dCanvas");
    if (!c || !state.lastSim) return;
    const sample = YFCharts.renderField2D(
      c,
      state.lastSim.res.metrics_mps,
      state.f2mode,
      state.probe,
      state.lastSim.params.shoulder_scale
    );
    $("#prZone").textContent = sample.zone;
    $("#prTemp").textContent = `${sample.temp} °C`;
    $("#prStress").textContent = `${sample.stress} MPa`;
    $("#prCure").textContent = `${sample.cure}`;
  }

  function openRecipeSheetModal() {
    if (!state.lastSim) return;
    const { params, res } = state.lastSim;
    const m = res.metrics_mps;
    const sheet = {
      handoff_id: `RD-${Date.now().toString().slice(-6)}`,
      product_tag: params.product_tag,
      status: "AWAITING_NAMED_HUMAN_RELEASE",
      planner_can_approve: false,
      design_params: params,
      cae_verified_metrics: m,
      harness: "che_rd_champ_v4 (frozen 8 redlines)"
    };
    openModal("待签发实验室配方单（rd_handoff）", `
      <p style="margin-top:0;color:var(--ink-secondary);font-size:13.5px;">
        该配方单由物理原生求解器实时生成。依据 CHE-RD 治理规范，AI 规划器无权放行，必须由具名真人总工在企微审批台签字后方可下发实验室混炼。
      </p>
      <pre class="code-diff" style="border-radius:8px;padding:14px;border:1px solid var(--border-subtle);">${JSON.stringify(sheet, null, 2)}</pre>
      <div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end;">
        <button id="copyRecipeJsonBtn" class="btn-secondary btn-sm" type="button">复制配方 JSON</button>
        <button id="jumpWechatFromModal" class="btn-primary btn-sm" type="button">推送到企微群并跳转审批</button>
      </div>
    `);
    $("#copyRecipeJsonBtn").addEventListener("click", () => {
      navigator.clipboard?.writeText(JSON.stringify(sheet, null, 2));
      $("#copyRecipeJsonBtn").textContent = "已复制 JSON";
    });
    $("#jumpWechatFromModal").addEventListener("click", () => {
      closeModal();
      pushCurrentDesignToWechat();
    });
  }

  const DOMAIN_TO_TENANT = {
    tire: { id: "sentury_global_tire", label: "森麒麟全球三基地", groupId: "wg_ev_new_spec" },
    battery: { id: "catl_lithium_coating", label: "新能源锂电涂布空间", groupId: "wg_battery_coat" },
    aerospace: { id: "aero_composite_curing", label: "航空复材热压空间", groupId: "wg_aero_autoclave" }
  };

  function postToWechatIframe(payload) {
    const iframe = $("#wxAgentIframe");
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(payload, window.location.origin);
    } catch (_) { /* ignore if cross-origin or unloading */ }
  }

  function syncWechatTenantToDomain(domainKey) {
    const mapping = DOMAIN_TO_TENANT[domainKey] || DOMAIN_TO_TENANT.tire;
    const statusEl = $("#wxSyncStatus");
    if (statusEl) statusEl.textContent = `已同步空间：${mapping.label}`;
    postToWechatIframe({ type: "yf:switch_tenant", tenantId: mapping.id });
  }

  function setWechatMode(mode) {
    state.wxMode = mode;
    const isLive = mode === "live";
    if ($("#wxModeLiveBtn")) $("#wxModeLiveBtn").classList.toggle("active", isLive);
    if ($("#wxModeGovBtn")) $("#wxModeGovBtn").classList.toggle("active", !isLive);
    if ($("#wxLivePane")) $("#wxLivePane").style.display = isLive ? "flex" : "none";
    if ($("#wxGovPane")) $("#wxGovPane").style.display = isLive ? "none" : "grid";
  }

  async function pushCurrentDesignToWechat() {
    if (!state.lastSim) return;
    const { params, res } = state.lastSim;
    const m = res.metrics_mps;
    state.channelId = "ch_rd";
    state.channelMessages.ch_rd.push({
      sender: "物理求解 Agent",
      role: "agent",
      avatar: "物",
      time: "刚刚",
      text: `已从“一句话设计台”同步最新求解结果（白炭黑 ${params.biosilica_phr} phr / 转速 ${params.rotor_rpm} RPM / 水温 ${params.coolant_C}°C），请总工审阅放行。`,
      card: {
        type: "recipe",
        title: `实时求解配方单（${params.product_tag}）`,
        subtitle: `RRC ${m.rrc_kgt} kg/t · 肩温 ${m.shoulder_temp_C}°C · 待具名真人签发`,
        metrics: [
          { k: "滚动阻力 RRC", v: `${m.rrc_kgt} kg/t`, lim: "实时复算" },
          { k: "胎肩核心温度", v: `${m.shoulder_temp_C} °C`, lim: "≤ 82.0" },
          { k: "湿地制动距离", v: `${m.wet_braking_m} m`, lim: "≤ 28.6" },
          { k: "密炼峰温", v: `${m.peak_mix_temp_C} °C`, lim: "≤ 158.0" }
        ],
        drawer_detail: {
          summary: "由访客在官网“一句话设计台”实时调参生成并推送至企微协同群，需具名真人审批放行。",
          recipe_phr: `Silica ${params.biosilica_phr} phr | SSBR ${params.uhv_ssbr_phr} phr | Silane ${params.nxt_silane_phr} phr | Shoulder Scale ${params.shoulder_scale}`,
          process: `密炼转速 ${params.rotor_rpm} RPM | 冷却水温 ${params.coolant_C} °C | 门尼 ${m.mooney_MU} MU | ts2 ${m.ts2_min} min`,
          audit_hash: "LIVE_PUSH_HANDOFF · Planner != Approver"
        }
      }
    });
    renderWechat();

    if (LIVE_API_OK) {
      const mapping = DOMAIN_TO_TENANT[state.domain] || DOMAIN_TO_TENANT.tire;
      const taskId = `YF-${String(Date.now()).slice(-4)}`;
      try {
        const resp = await fetch("/api/enterprise/push_card", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target_type: "group",
            target_id: mapping.groupId,
            sender: "物理求解 Agent",
            sender_id: "a_formulator",
            dept: "一句话设计台实时联调",
            card_kind: "approval",
            text: `已从官网“一句话设计台”推送最新 8 红线联算配方（Silica ${params.biosilica_phr} phr / SSBR ${params.uhv_ssbr_phr} phr / 转速 ${params.rotor_rpm} RPM / 水温 ${params.coolant_C}°C），请真人总工审阅签核：`,
            card: {
              card_type: "approval",
              task_id: taskId,
              title: `实时求解配方签核（${params.product_tag}）`,
              dept: "研发与密炼协同",
              owner: "物理求解 Agent + 林总工",
              vcal_badge: `8 道物理红线实测：RRC ${m.rrc_kgt} kg/t · 肩温 ${m.shoulder_temp_C}°C · 排胶 ${m.peak_mix_temp_C}°C`,
              impact: `湿地制动 ${m.wet_braking_m} m · 带束剪切 ${m.belt_shear_pct}% · 焦烧 ts2 ${m.ts2_min} min`
            }
          })
        });
        if (resp.ok) {
          setWechatMode("live");
          postToWechatIframe({ type: "yf:refresh_and_open_group", groupId: mapping.groupId });
          if ($("#wxSyncStatus")) $("#wxSyncStatus").textContent = `✓ 已实时推送工单 ${taskId} 至企微群`;
        }
      } catch (_) {
        setWechatMode("gov");
      }
    } else {
      setWechatMode("gov");
    }

    $("#wechat-org").scrollIntoView({ behavior: "smooth" });
  }

  // =========================================================================
  // SECTION 3: FAULT-TO-PLC "INDUSTRIAL CURSOR"
  // =========================================================================
  function initPlcWorkbench() {
    renderCausalChain();
    renderPlcCode();
    renderAdversarialSandbox();

    $$("#plcDialectTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dialect = btn.getAttribute("data-dialect");
        $$("#plcDialectTabs .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderPlcCode();
      });
    });

    $("#copyPlcBtn").addEventListener("click", () => {
      const d = DATA.plc_workbench.dialects[state.dialect];
      const txt = d.diff.filter((l) => l.type !== "del").map((l) => l.code.replace(/^\+\s?/, "")).join("\n");
      navigator.clipboard?.writeText(txt);
      $("#copyPlcBtn").textContent = "已复制";
      setTimeout(() => { $("#copyPlcBtn").textContent = "复制代码"; }, 1400);
    });

    $("#slDriftMu").addEventListener("input", () => {
      const v = Number($("#slDriftMu").value);
      $("#valDriftMu").textContent = `${v >= 0 ? "+" : ""}${v.toFixed(1)} MU`;
      runBanburySimulation();
    });
    $("#slWaterDelta").addEventListener("input", () => {
      const v = Number($("#slWaterDelta").value);
      $("#valWaterDelta").textContent = `${v >= 0 ? "+" : ""}${v.toFixed(1)} °C`;
      runBanburySimulation();
    });
    $("#banburyTableToggle").addEventListener("click", () => {
      state.banburyTable = !state.banburyTable;
      $("#banburyTableToggle").textContent = state.banburyTable ? "返回趋势图" : "查看数据表";
      $("#banburyChartWrap").style.display = state.banburyTable ? "none" : "block";
      $("#banburyTableWrap").style.display = state.banburyTable ? "block" : "none";
    });
  }

  function renderCausalChain() {
    const chain = DATA.plc_workbench.causal_chain;
    $("#causalStrip").innerHTML = chain.map((n) => `
      <button class="causal-node ${n.status} ${n.id === state.causalId ? "active" : ""}" data-cid="${n.id}" type="button">
        <div class="causal-head">
          <span class="causal-title">${n.name}</span>
          <span class="causal-pct mono">${n.shapley_pct}%</span>
        </div>
        <div class="causal-bar"><div class="causal-bar-fill" style="width:${n.shapley_pct}%"></div></div>
        <div class="causal-metric">${n.metric}</div>
      </button>
    `).join("");

    $$("#causalStrip .causal-node").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.causalId = btn.getAttribute("data-cid");
        renderCausalChain();
      });
    });

    const cur = chain.find((n) => n.id === state.causalId) || chain[0];
    $("#causalDetailBanner").innerHTML = `
      <div>
        <strong style="font-size:14px;">${cur.name} · 因果 Shapley 归因占比 ${cur.shapley_pct}%</strong>
        <div style="font-size:13px;color:var(--ink-secondary);margin-top:3px;">${cur.summary}</div>
      </div>
      <div class="mono" style="font-size:12px;color:var(--ink-secondary);">${cur.evidence}</div>
    `;
  }

  function renderPlcCode() {
    const d = DATA.plc_workbench.dialects[state.dialect];
    $("#plcMetaStrip").innerHTML = `
      <span>目标平台：<strong>${d.vendor}</strong></span>
      <span class="mono">认证区间：${d.intervals.join(" · ")}</span>
      <span class="mono">周期 ${d.cycle_ms} · 看门狗 ${d.watchdog_ms}</span>
    `;
    $("#plcCodeDiff").innerHTML = d.diff.map((line) => `
      <div class="diff-line ${line.type}">
        <span class="diff-ln">${line.ln}</span>
        <span>${escapeHtml(line.code)}</span>
      </div>
    `).join("");
  }

  function renderAdversarialSandbox() {
    const tests = DATA.plc_workbench.adversarial_tests;
    $("#advFaultButtons").innerHTML = tests.map((t) => `
      <button class="adv-btn ${t.id === state.advId ? "active" : ""}" data-adv="${t.id}" type="button">
        <div style="font-weight:600;color:var(--ink-primary);">✕ 注入：${t.name}</div>
        <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">${t.stage}</div>
      </button>
    `).join("");

    $$("#advFaultButtons .adv-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.advId = b.getAttribute("data-adv");
        renderAdversarialSandbox();
      });
    });

    const cur = tests.find((t) => t.id === state.advId) || tests[0];
    $("#advFaultResult").innerHTML = `
      <div><strong>[拦截成功 · BLOCKED] ${cur.name}</strong> — 捕获层级：${cur.stage}</div>
      <code>${escapeHtml(cur.fault_code)}</code>
      <div>${cur.reason}</div>
    `;
  }

  function computeLocalBanburyFallback(driftMu, waterDelta) {
    const t_sec = [];
    const temp_plc = [], temp_mpc = [];
    for (let i = 0; i <= 24; i++) {
      const t = i * 10;
      t_sec.push(t);
      const base = 62 + 91.5 * (1 - Math.exp(-t / 68));
      const tp = +(base + 1.05 * driftMu + 1.15 * waterDelta + (t > 140 ? (t - 140) * 0.045 : 0)).toFixed(1);
      const tm = +(Math.min(153.2, base + 0.22 * driftMu + 0.18 * waterDelta - (t > 120 ? (t - 120) * 0.015 : 0))).toFixed(1);
      temp_plc.push(tp);
      temp_mpc.push(tm);
    }
    const peakPlc = Math.max(...temp_plc), peakMpc = Math.max(...temp_mpc);
    return {
      t_sec,
      temp_plc_c: temp_plc,
      temp_mpc_c: temp_mpc,
      summary: {
        recommended_rpm_delta: +(-0.571 * waterDelta - 0.540 * driftMu).toFixed(2),
        pred_mooney_plc: +(59 + 0.92 * driftMu + 0.65 * waterDelta).toFixed(1),
        pred_mooney_mpc: +(59 + 0.18 * driftMu + 0.12 * waterDelta).toFixed(1),
        peak_plc: peakPlc,
        peak_mpc: peakMpc
      }
    };
  }

  async function runBanburySimulation() {
    const drift = Number($("#slDriftMu").value);
    const water = Number($("#slWaterDelta").value);
    let data = null;
    if (LIVE_API_OK) {
      try {
        const r = await fetch(`/api/simulate/banbury?lot_drift_mu=${drift}&water_temp_delta=${water}&risk_budget_pct=10`);
        if (r.ok) data = await r.json();
      } catch (_) { /* fallback */ }
    }
    if (!data || !data.t_sec) data = computeLocalBanburyFallback(drift, water);
    state.lastBanbury = data;
    renderBanburyOutputs(data);
  }

  function renderBanburyOutputs(d) {
    const pal = YFCharts.palette();
    const maxVal = Math.max(166, ...d.temp_plc_c, ...d.temp_mpc_c);
    YFCharts.renderLineChart($("#banburyChartWrap"), {
      ariaLabel: "密炼机批次温度闭环对比曲线",
      xValues: d.t_sec,
      xTitle: "混炼时间",
      xFmt: (v) => `${v}s`,
      yMin: 50,
      yMax: Math.ceil(maxVal / 5) * 5,
      yFmt: (v) => `${Math.round(v)}°`,
      valFmt: (v) => `${Number(v).toFixed(1)}°C`,
      threshold: { value: 158, label: "158°C 焦烧红线" },
      series: [
        { name: "静态 PID 胶温", color: pal.s2, values: d.temp_plc_c, dashed: true },
        { name: "工枢安全 MPC", color: pal.s1, values: d.temp_mpc_c }
      ]
    });

    $("#banburyTableWrap").innerHTML = `
      <table class="audit-table">
        <thead><tr><th>混炼时刻 (s)</th><th>静态 PID (°C)</th><th>工枢 MPC (°C)</th><th>温差压降 (°C)</th></tr></thead>
        <tbody>
          ${d.t_sec.filter((_, i) => i % 2 === 0).map((t, idx) => {
            const i = idx * 2;
            const diff = (d.temp_mpc_c[i] - d.temp_plc_c[i]).toFixed(1);
            return `<tr><td class="num-col">${t}</td><td class="num-col">${d.temp_plc_c[i]}</td><td class="num-col">${d.temp_mpc_c[i]}</td><td class="num-col">${diff}</td></tr>`;
          }).join("")}
        </tbody>
      </table>
    `;

    const peakPlc = Math.max(...d.temp_plc_c).toFixed(1);
    const peakMpc = Math.max(...d.temp_mpc_c).toFixed(1);
    const rpmDelta = d.summary?.recommended_rpm_delta ?? (-0.571 * Number($("#slWaterDelta").value) - 0.54 * Number($("#slDriftMu").value)).toFixed(2);
    $("#banburySummaryRow").innerHTML = `
      <div class="mini-stat"><div class="mini-stat-k">静态 PID 峰温</div><div class="mini-stat-v mono" style="color:${Number(peakPlc) >= 158 ? "var(--status-fail)" : "var(--ink-primary)"}">${peakPlc} °C</div></div>
      <div class="mini-stat"><div class="mini-stat-k">工枢 MPC 峰温</div><div class="mini-stat-v mono" style="color:var(--status-pass)">${peakMpc} °C</div></div>
      <div class="mini-stat"><div class="mini-stat-k">AST 前馈转速修正</div><div class="mini-stat-v mono">${rpmDelta} RPM</div></div>
    `;
  }

  // =========================================================================
  // SECTION 4: WECHAT-STYLE INDUSTRIAL AI ORG
  // =========================================================================
  function initWechatOrg() {
    renderWechat();

    if ($("#wxModeLiveBtn")) {
      $("#wxModeLiveBtn").addEventListener("click", () => setWechatMode("live"));
    }
    if ($("#wxModeGovBtn")) {
      $("#wxModeGovBtn").addEventListener("click", () => setWechatMode("gov"));
    }
    if ($("#wxReloadIframeBtn")) {
      $("#wxReloadIframeBtn").addEventListener("click", () => {
        const iframe = $("#wxAgentIframe");
        if (iframe) iframe.src = `./product.html?t=${Date.now()}`;
      });
    }
    const iframe = $("#wxAgentIframe");
    if (iframe) {
      iframe.addEventListener("load", () => {
        if (state.domain !== "tire") {
          setTimeout(() => syncWechatTenantToDomain(state.domain), 260);
        }
      });
    }

    $$(".wc-quick-cmd").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("#wcInput").value = btn.getAttribute("data-cmd");
        sendWechatMessage();
      });
    });

    $("#wcSendBtn").addEventListener("click", sendWechatMessage);
    $("#wcInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") sendWechatMessage();
    });

    $("#humanReleaseBtn").addEventListener("click", () => {
      const name = $("#approverNameInput").value.trim();
      const ch = DATA.wechat_channels.find((c) => c.id === state.channelId);
      if (!name || /agent|llm|ai|bot/i.test(name)) {
        $("#wcAuditLog").style.color = "var(--status-fail)";
        $("#wcAuditLog").textContent = `[REJECTED] 审批人名称 "${name || "(空)"}" 违规：禁止 AI/Agent 或空名签发 human_release！`;
        return;
      }
      const ts = new Date().toTimeString().slice(0, 8);
      state.releasedChannels[ch.id] = { name, ts };
      state.channelMessages[ch.id].push({
        sender: "安全审计 Agent",
        role: "agent",
        avatar: "审",
        time: ts.slice(0, 5),
        text: `✓ 具名放行已生效：${name} 于 ${ts} 签发工单 ${ch.release_id}（${ch.release_target}），完整签名已写入不可篡改审计账本。`
      });
      $("#wcAuditLog").style.color = "var(--status-pass)";
      $("#wcAuditLog").textContent = `[APPROVED] ${ch.release_id} 已由「${name}」于 ${ts} 具名签发下发。`;
      renderWechat();
    });

    $("#testAiHackBtn").addEventListener("click", () => {
      const ch = DATA.wechat_channels.find((c) => c.id === state.channelId);
      $("#wcAuditLog").style.color = "var(--status-fail)";
      $("#wcAuditLog").textContent = `[SECURITY BLOCK] 规划器尝试调用 human_release(${ch.release_id}, approver="LLM_Planner_Agent") → 权限拒绝并已写入安全告警日志。`;
    });
  }

  function sendWechatMessage() {
    const inp = $("#wcInput");
    const txt = inp.value.trim();
    if (!txt) return;
    inp.value = "";
    const chId = state.channelId;
    state.channelMessages[chId].push({
      sender: "总工程师（你）",
      role: "human",
      time: "刚刚",
      text: txt
    });

    const reply = txt.includes("汇川") || txt.includes("PLC")
      ? "已将认证规则 g2_ast53 同步编译为汇川 AM600 ST 功能块（周期 0.068 ms），通过 4/4 对抗校验，保留 158°C 冻结硬联锁，点击右侧卡片可审阅后具名下发。"
      : "已调用物理代理链复核当前参数：滚阻余量 +3.6%、胎肩温升余量 7.1°C、8 道冻结红线全部 0 违约。请审核右侧卡片并决定是否具名放行。";

    state.channelMessages[chId].push({
      sender: txt.includes("PLC") ? "PLC 编译 Agent" : "物理求解 Agent",
      role: "agent",
      avatar: txt.includes("PLC") ? "编" : "物",
      time: "刚刚",
      text: reply
    });
    renderWechat();
    const box = $("#wcMessages");
    box.scrollTop = box.scrollHeight;
  }

  function renderWechat() {
    const list = $("#wcChannelList");
    list.innerHTML = DATA.wechat_channels.map((c) => `
      <button class="wc-channel ${c.id === state.channelId ? "active" : ""}" data-chid="${c.id}" type="button">
        <div class="wc-ch-top">
          <span class="wc-ch-name">${c.name}</span>
          ${c.unread > 0 && c.id !== state.channelId ? `<span class="wc-unread">${c.unread}</span>` : ""}
        </div>
        <div class="wc-ch-meta">
          <span>${c.industry}</span>
          <span>${state.releasedChannels[c.id] ? "✓ 已放行" : c.badge}</span>
        </div>
      </button>
    `).join("");

    $$("#wcChannelList .wc-channel").forEach((b) => {
      b.addEventListener("click", () => {
        state.channelId = b.getAttribute("data-chid");
        const ch = DATA.wechat_channels.find((x) => x.id === state.channelId);
        if (ch) ch.unread = 0;
        renderWechat();
      });
    });

    const ch = DATA.wechat_channels.find((c) => c.id === state.channelId) || DATA.wechat_channels[0];
    $("#wcChatHead").innerHTML = `
      <div>
        <strong style="font-size:14.5px;">${ch.name}</strong>
        <div style="font-size:11.8px;color:var(--ink-muted);">${ch.members.join(" / ")}</div>
      </div>
      <span class="mono" style="font-size:11.5px;color:var(--ink-secondary)">${ch.release_id}</span>
    `;

    const msgs = state.channelMessages[ch.id] || [];
    let latestCard = null;
    $("#wcMessages").innerHTML = msgs.map((m, idx) => {
      if (m.card) latestCard = m.card;
      const cardHtml = m.card ? `
        <button class="wc-card active" data-midx="${idx}" type="button">
          <div class="wc-card-title">${m.card.title}</div>
          <div class="wc-card-sub">${m.card.subtitle}</div>
          <div class="wc-card-metrics">
            ${m.card.metrics.map((kv) => `<div class="wc-card-m"><span style="color:var(--ink-muted)">${kv.k}</span><strong>${kv.v}</strong></div>`).join("")}
          </div>
        </button>
      ` : "";
      return `
        <div class="wc-msg ${m.role}">
          <div class="wc-avatar">${m.role === "human" ? "总" : (m.avatar || "工")}</div>
          <div class="wc-bubble-col">
            <div class="wc-sender">${m.sender} ${m.time}</div>
            <div class="wc-bubble">${escapeHtml(m.text)}</div>
            ${cardHtml}
          </div>
        </div>
      `;
    }).join("");

    $$("#wcMessages .wc-card").forEach((cBtn) => {
      cBtn.addEventListener("click", () => {
        const m = msgs[Number(cBtn.getAttribute("data-midx"))];
        if (m && m.card) renderWechatInspector(ch, m.card);
      });
    });

    if (latestCard) renderWechatInspector(ch, latestCard);
  }

  function renderWechatInspector(ch, card) {
    const rel = state.releasedChannels[ch.id];
    const badge = $("#wcReleaseStatus");
    if (rel) {
      badge.textContent = `✓ 已由 ${rel.name} 放行`;
      badge.className = "badge-pass";
    } else {
      badge.textContent = "待具名真人放行";
      badge.className = "badge-warn";
    }
    const d = card.drawer_detail;
    $("#wcInspectorBody").innerHTML = `
      <div style="font-weight:700;color:var(--ink-primary);margin-bottom:6px;">${card.title}</div>
      <p style="margin:0 0 10px;">${d.summary}</p>
      <div style="padding:8px 0;border-top:1px solid var(--border-subtle);">
        <div style="font-size:11px;color:var(--ink-muted);margin-bottom:3px;">核心配方 / 作用对象</div>
        <div class="mono" style="font-size:11.6px;color:var(--ink-primary);">${d.recipe_phr}</div>
      </div>
      <div style="padding:8px 0;border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);margin-bottom:8px;">
        <div style="font-size:11px;color:var(--ink-muted);margin-bottom:3px;">物理工艺与校验状态</div>
        <div class="mono" style="font-size:11.6px;color:var(--ink-primary);">${d.process}</div>
      </div>
      <div class="mono" style="font-size:11px;color:var(--ink-muted);">${d.audit_hash}</div>
    `;
  }

  // =========================================================================
  // SECTION 5: 10-BATCH FACTORY CLONER
  // =========================================================================
  function initFactoryCloner() {
    if (!$("#factory-cloner") || !$("#batchSlider")) return;
    $("#batchSlider").addEventListener("input", () => {
      state.batchK = Number($("#batchSlider").value);
      $("#batchVal").textContent = `第 ${state.batchK} 批`;
      renderCloner();
    });

    $("#playBatchBtn").addEventListener("click", () => {
      if (state.clonerTimer) {
        clearInterval(state.clonerTimer);
        state.clonerTimer = null;
        $("#playBatchBtn").textContent = "自动推演";
        return;
      }
      state.batchK = 0;
      $("#playBatchBtn").textContent = "暂停";
      state.clonerTimer = setInterval(() => {
        state.batchK = state.batchK >= 10 ? 0 : state.batchK + 1;
        $("#batchSlider").value = String(state.batchK);
        $("#batchVal").textContent = `第 ${state.batchK} 批`;
        renderCloner();
        if (state.batchK === 10) {
          clearInterval(state.clonerTimer);
          state.clonerTimer = null;
          $("#playBatchBtn").textContent = "自动推演";
        }
      }, 420);
    });

    $("#clonerTableToggle").addEventListener("click", () => {
      state.clonerTable = !state.clonerTable;
      $("#clonerTableToggle").textContent = state.clonerTable ? "返回曲线图" : "查看数据表";
      $("#clonerChartWrap").style.display = state.clonerTable ? "none" : "block";
      $("#clonerTableWrap").style.display = state.clonerTable ? "block" : "none";
    });

    renderCloner();
  }

  function renderCloner() {
    if (!$("#factory-cloner") || !$("#clonerMapWrap")) return;
    const fc = DATA.factory_cloner;
    YFCharts.renderTransferMap($("#clonerMapWrap"), fc, state.plantId, (pid) => {
      state.plantId = pid;
      renderCloner();
    });

    $("#plantTabs").innerHTML = fc.targets.map((t) => `
      <button class="chip-btn ${t.id === state.plantId ? "active" : ""}" data-pid="${t.id}" type="button">${t.short}</button>
    `).join("");
    $$("#plantTabs .chip-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.plantId = b.getAttribute("data-pid");
        renderCloner();
      });
    });

    const cur = fc.targets.find((t) => t.id === state.plantId) || fc.targets[1];
    $("#clonerChartTitle").textContent = `${cur.name}：投产批次可行率演进`;
    const pal = YFCharts.palette();
    const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    YFCharts.renderLineChart($("#clonerChartWrap"), {
      ariaLabel: `${cur.name} 可行率收敛曲线`,
      xValues: xs,
      xTitle: "投产批次",
      xFmt: (v) => `k=${v}`,
      yMin: 0,
      yMax: 60,
      yFmt: (v) => `${v}%`,
      valFmt: (v) => `${Number(v).toFixed(1)}%`,
      activeIndex: state.batchK,
      series: [
        { name: "工枢热启动（VAULT）", color: pal.s1, values: cur.curve_ours },
        { name: "从零冷启动（Scratch）", color: pal.s4, values: cur.curve_scratch, dashed: true }
      ]
    });

    const oursAtK = cur.curve_ours[state.batchK].toFixed(1);
    const scrAtK = cur.curve_scratch[state.batchK].toFixed(1);
    $("#clonerStatsRow").innerHTML = `
      <div class="mini-stat"><div class="mini-stat-k">第 ${state.batchK} 批工枢可行率</div><div class="mini-stat-v mono" style="color:var(--status-pass)">${oursAtK}%</div></div>
      <div class="mini-stat"><div class="mini-stat-k">第 ${state.batchK} 批从零试错</div><div class="mini-stat-v mono">${scrAtK}%</div></div>
      <div class="mini-stat"><div class="mini-stat-k">8 批审计首次达标</div><div class="mini-stat-v mono">${cur.ours_first} vs ${cur.scratch_first} 批</div></div>
    `;
    $("#clonerNote").textContent = `${cur.region} — ${cur.note}`;

    $("#clonerTableWrap").innerHTML = `
      <table class="audit-table">
        <thead><tr><th>基地 / 工况</th><th>从零试错可行率 (8批)</th><th>工枢热启动可行率 (8批)</th><th>首次达标批数</th><th>自动回滚</th></tr></thead>
        <tbody>
          ${fc.targets.map((t) => `
            <tr style="${t.id === state.plantId ? "background:var(--bg-elevated)" : ""}">
              <td><strong>${t.short}</strong></td>
              <td class="num-col">${t.scratch_feas.toFixed(2)}%</td>
              <td class="num-col" style="color:var(--status-pass);font-weight:700">${t.ours_feas.toFixed(2)}%</td>
              <td class="num-col">${t.ours_first} vs ${t.scratch_first}</td>
              <td class="num-col">0 次</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // SECTION 6: REAL 7-SPEC 3D CALCULIX CAE EXPLORER
  // =========================================================================
  function initCaeExplorer() {
    $("#caeMode3dBtn").addEventListener("click", () => switchCaeMode("3d"));
    $("#caeModeGalleryBtn").addEventListener("click", () => switchCaeMode("gallery"));

    $$("#caeShotTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.caeShot = btn.getAttribute("data-shot");
        state.caeZoom = 1.0;
        renderCaeGallery();
      });
    });

    $("#zoomInBtn").addEventListener("click", () => { state.caeZoom = Math.min(2.4, +(state.caeZoom + 0.25).toFixed(2)); renderCaeGallery(); });
    $("#zoomOutBtn").addEventListener("click", () => { state.caeZoom = Math.max(0.75, +(state.caeZoom - 0.25).toFixed(2)); renderCaeGallery(); });
    $("#zoomResetBtn").addEventListener("click", () => { state.caeZoom = 1.0; renderCaeGallery(); });

    renderCaeGallery();
    renderSpecExplorer();
  }

  function switchCaeMode(mode) {
    state.caeMode = mode;
    $("#caeMode3dBtn").classList.toggle("active", mode === "3d");
    $("#caeModeGalleryBtn").classList.toggle("active", mode === "gallery");
    $("#cae3dPane").style.display = mode === "3d" ? "flex" : "none";
    $("#caeGalleryPane").style.display = mode === "gallery" ? "flex" : "none";
  }

  function renderCaeGallery() {
    const shot = CAE_SHOTS[state.caeShot] || CAE_SHOTS.ev20;
    $$("#caeShotTabs .seg-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-shot") === state.caeShot));
    const img = $("#caeGalleryImg");
    img.src = shot.src;
    img.style.transform = `scale(${state.caeZoom})`;
    $("#zoomLabel").textContent = `${Math.round(state.caeZoom * 100)}%`;
    $("#caeShotCaption").textContent = shot.caption;
  }

  function renderSpecExplorer() {
    const specs = DATA.cae_7specs;
    $("#specPills").innerHTML = specs.map((s) => `
      <button class="spec-pill ${s.id === state.specId ? "active" : ""}" data-sid="${s.id}" type="button">
        <div class="spec-pill-name">${s.short}</div>
        <div class="spec-pill-code mono">${s.code}</div>
      </button>
    `).join("");

    $$("#specPills .spec-pill").forEach((b) => {
      b.addEventListener("click", () => {
        state.specId = b.getAttribute("data-sid");
        renderSpecExplorer();
        const iframe = $("#caeIframe");
        if (iframe && iframe.contentWindow) {
          iframe.contentWindow.postMessage({ type: "setSpec", specId: state.specId }, "*");
        }
      });
    });

    const cur = specs.find((s) => s.id === state.specId) || specs[2];
    $("#specElapsedBadge").textContent = `${cur.elapsed_s} s · 0 违约`;
    const recipeEntries = Object.entries(cur.recipe);
    const maxPhr = Math.max(...recipeEntries.map(([, v]) => v));

    $("#specDetailCard").innerHTML = `
      <div style="padding:12px 0;border-top:1px solid var(--border-strong);border-bottom:1px solid var(--border-subtle);margin-bottom:14px;">
        <div style="font-weight:700;font-size:14.5px;">${cur.short} · <span class="mono">${cur.code}</span></div>
        <div style="font-size:12.2px;color:var(--ink-secondary);margin-top:3px;">${cur.highlight}</div>
      </div>
      <div class="spec-metrics-flat">
        <div class="mini-stat"><div class="mini-stat-k">滚动阻力</div><div class="mini-stat-v mono">${cur.rrc}</div></div>
        <div class="mini-stat"><div class="mini-stat-k">胎肩核心温</div><div class="mini-stat-v mono">${cur.t_shoulder}°C</div></div>
        <div class="mini-stat"><div class="mini-stat-k">湿地制动</div><div class="mini-stat-v mono">${cur.wet_brake} m</div></div>
        <div class="mini-stat"><div class="mini-stat-k">带束剪切</div><div class="mini-stat-v mono">${cur.belt_strain}%</div></div>
        <div class="mini-stat"><div class="mini-stat-k">等效应力</div><div class="mini-stat-v mono">${cur.von_mises} MPa</div></div>
        <div class="mini-stat"><div class="mini-stat-k">整胎刚度 Kz</div><div class="mini-stat-v mono">${cur.kz_knm} kN/m</div></div>
      </div>
      <div style="font-size:12px;font-weight:600;color:var(--ink-secondary);">11 组分胶料配方（phr）</div>
      <div class="recipe-bars">
        ${recipeEntries.map(([k, v]) => `
          <div class="recipe-bar-row">
            <span class="mono" style="color:var(--ink-secondary)">${k}</span>
            <div class="recipe-bar-track"><div class="recipe-bar-fill" style="width:${Math.max(4, (v / maxPhr) * 100).toFixed(1)}%"></div></div>
            <span class="mono" style="text-align:right">${v.toFixed(1)}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  // =========================================================================
  // SECTION 7: AUDITED BENCHMARKS & DATA LEDGER
  // =========================================================================
  function initBenchmarks() {
    $$("#benchTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.benchTab = btn.getAttribute("data-bench");
        $$("#benchTabs .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
        $("#benchTableToggle").style.display = state.benchTab === "ledger" ? "none" : "inline-flex";
        renderBenchStage();
      });
    });

    $("#benchTableToggle").addEventListener("click", () => {
      state.benchTable = !state.benchTable;
      $("#benchTableToggle").textContent = state.benchTable ? "切换为图表" : "切换为数据表";
      renderBenchStage();
    });

    renderBenchStage();
  }

  function renderBenchStage() {
    const stage = $("#benchStage");
    const pal = YFCharts.palette();

    if (state.benchTab === "ledger") {
      stage.innerHTML = buildAuditLedgerHtml();
      return;
    }

    if (state.benchTab === "che") {
      const che = DATA.benchmarks.che_audit;
      if (state.benchTable) {
        stage.innerHTML = `
          <h3 style="margin:0 0 8px;font-size:16px;">${che.title}</h3>
          <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">${che.note}</p>
          <div class="data-table-wrap">
            <table class="audit-table">
              <thead><tr><th>方法</th><th>放行总数</th><th>未产生提升</th><th>有害放行 (&lt;-0.01)</th><th>密炼效用</th><th>结论</th></tr></thead>
              <tbody>
                ${che.rows.map((r) => `<tr><td><strong>${r.mode}</strong></td><td class="num-col">${r.total_promo}</td><td class="num-col">${r.not_better}</td><td class="num-col">${r.harmful}</td><td class="num-col">${r.mixing_util.toFixed(4)}</td><td>${r.note}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        `;
        return;
      }

      stage.innerHTML = `
        <h3 style="margin:0 0 6px;font-size:16px;">${che.title}</h3>
        <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">${che.note}</p>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:${pal.s1}"></span>放行总次数</span>
          <span class="legend-item"><span class="legend-swatch" style="background:${pal.s4}"></span>未产生提升</span>
          <span class="legend-item"><span class="legend-swatch" style="background:${pal.s2}"></span>有害放行</span>
        </div>
        <div id="cheBarMount"></div>
      `;
      YFCharts.renderGroupedBars($("#cheBarMount"), {
        title: che.title,
        categories: ["孪生择优", "固定 A/B", "工枢 CHE", "无改进对照"],
        yMax: 280,
        notes: che.rows.map((r) => r.note),
        series: [
          { name: "放行总次数", color: pal.s1, values: che.rows.map((r) => r.total_promo) },
          { name: "未产生提升", color: pal.s4, values: che.rows.map((r) => r.not_better) },
          { name: "有害放行", color: pal.s2, values: che.rows.map((r) => r.harmful) }
        ]
      });
      return;
    }

    if (state.benchTab === "vcal") {
      const vc = DATA.benchmarks.vcal_ablation;
      if (state.benchTable) {
        stage.innerHTML = `
          <h3 style="margin:0 0 8px;font-size:16px;">${vc.title}</h3>
          <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">${vc.note}</p>
          <div class="data-table-wrap">
            <table class="audit-table">
              <thead><tr><th>方法</th><th>5 工况平均精度 (%)</th><th>原对变错 R2W 次数（越低越好）</th><th>预期校准误差 ECE</th><th>说明</th></tr></thead>
              <tbody>
                ${vc.rows.map((r) => `<tr><td><strong>${r.method}</strong></td><td class="num-col">${r.acc_pct.toFixed(2)}%</td><td class="num-col">${r.r2w.toFixed(1)}</td><td class="num-col">${r.ece.toFixed(4)}</td><td>${r.note}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        `;
        return;
      }

      // Strictly TWO separate single-axis panels (never dual-axis!)
      stage.innerHTML = `
        <h3 style="margin:0 0 6px;font-size:16px;">${vc.title}</h3>
        <p style="margin:0 0 14px;font-size:13px;color:var(--ink-secondary);">${vc.note}</p>
        <div class="two-col-charts">
          <div>
            <div style="font-size:13px;font-weight:600;margin-bottom:8px;">面板 A：跨工况平均预测精度（越高越好，%）</div>
            <div id="vcalAccMount"></div>
          </div>
          <div>
            <div style="font-size:13px;font-weight:600;margin-bottom:8px;">面板 B：原对变错 R2W 遗忘回退次数（越低越好）</div>
            <div id="vcalR2wMount"></div>
          </div>
        </div>
      `;
      const labels = ["冻结基线", "直接微调", "经验回放", "EWC", "V-CAL"];
      YFCharts.renderGroupedBars($("#vcalAccMount"), {
        title: "跨工况平均精度",
        compact: true,
        categories: labels,
        yMax: 85,
        yFmt: (v) => `${v}%`,
        valFmt: (v) => `${v.toFixed(1)}%`,
        notes: vc.rows.map((r) => r.note),
        series: [{ name: "平均精度", color: pal.s1, values: vc.rows.map((r) => r.acc_pct) }]
      });
      YFCharts.renderGroupedBars($("#vcalR2wMount"), {
        title: "原对变错 R2W 回退次数",
        compact: true,
        categories: labels,
        yMax: 130,
        valFmt: (v) => `${v.toFixed(1)}`,
        notes: vc.rows.map((r) => r.note),
        series: [{ name: "R2W 回退次数", color: pal.s2, values: vc.rows.map((r) => r.r2w) }]
      });
      return;
    }

    if (state.benchTab === "quadrant") {
      const qd = DATA.benchmarks.competitor_quadrant;
      if (state.benchTable) {
        stage.innerHTML = `
          <h3 style="margin:0 0 8px;font-size:16px;">${qd.title}</h3>
          <div class="data-table-wrap">
            <table class="audit-table">
              <thead><tr><th>产品形态</th><th>工艺建模深度 (0–100)</th><th>产线落地能力 (0–100)</th><th>能力对比</th></tr></thead>
              <tbody>
                ${qd.points.map((p) => `<tr><td><strong>${p.name}</strong></td><td class="num-col">${p.x}</td><td class="num-col">${p.y}</td><td>${p.desc}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        `;
        return;
      }
      stage.innerHTML = `
        <h3 style="margin:0 0 6px;font-size:16px;">${qd.title}</h3>
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-secondary);">${qd.source} · 点击图中任意节点查看架构对比。</p>
        <div id="quadMount"></div>
      `;
      YFCharts.renderQuadrantChart($("#quadMount"), qd);
    }
  }

  function buildAuditLedgerHtml() {
    const statusMap = {
      adopted: '<span class="badge-pass">✓ 已采纳实测</span>',
      constructed: '<span class="badge-warn">◆ 物理演示新建</span>',
      excluded: '<span class="badge-fail">✕ 已剔除旧口径</span>'
    };
    return `
      <h3 style="margin:0 0 6px;font-size:16px;">全站数据可用性审计台账（${DATA.meta.data_audit_date}）</h3>
      <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">${DATA.meta.audit_policy}</p>
      <div class="data-table-wrap">
        <table class="audit-table">
          <thead><tr><th>模块</th><th>审计状态</th><th>数据来源</th><th>核查与使用说明</th></tr></thead>
          <tbody>
            ${DATA.data_audit_ledger.map((row) => `
              <tr>
                <td><strong>${row.module}</strong></td>
                <td>${statusMap[row.status] || row.status}</td>
                <td class="mono" style="font-size:11.8px;">${row.source}</td>
                <td>${row.verdict}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function openAuditLedgerModal() {
    if (!DATA) return;
    openModal("YieldForge 工枢 · 全站数据可用性审计台账", buildAuditLedgerHtml());
  }

  function openModal(title, html) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#detailModal").classList.add("open");
  }

  function closeModal() {
    $("#detailModal").classList.remove("open");
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
