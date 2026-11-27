/* YieldForge 工枢 — Interactive 3D Multi-Physics Canvas, 2D Field Probe, and CVD-Safe SVG Charts */
(function (global) {
  "use strict";

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function palette() {
    return {
      s1: cssVar("--series-1", "#3987e5"),
      s2: cssVar("--series-2", "#d95926"),
      s3: cssVar("--series-3", "#199e70"),
      s4: cssVar("--series-4", "#c98500"),
      s5: cssVar("--series-5", "#9085e9"),
      pass: cssVar("--status-pass", "#199e70"),
      warn: cssVar("--status-warn", "#c98500"),
      fail: cssVar("--status-fail", "#e66767"),
      ink: cssVar("--ink-primary", "#edf2f7"),
      sub: cssVar("--ink-secondary", "#98a6b8"),
      muted: cssVar("--ink-muted", "#6c7b8f"),
      surface: cssVar("--bg-surface", "#141a22"),
      elevated: cssVar("--bg-elevated", "#1b232e"),
      inset: cssVar("--bg-inset", "#0e131a"),
      grid: cssVar("--grid-line", "rgba(148,168,194,0.12)"),
      border: cssVar("--border-strong", "rgba(148,168,194,0.28)")
    };
  }

  // Smooth perceptually legible thermal/stress color ramp (cobalt -> emerald -> amber -> molten)
  function fieldColor(t, shade = 1.0) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [41, 108, 214]],
      [0.34, [25, 158, 112]],
      [0.68, [209, 142, 16]],
      [1.00, [222, 82, 36]]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (x >= t0 && x <= t1) {
        const u = (x - t0) / (t1 - t0);
        const r = Math.min(255, Math.round((c0[0] + (c1[0] - c0[0]) * u) * shade));
        const g = Math.min(255, Math.round((c0[1] + (c1[1] - c0[1]) * u) * shade));
        const b = Math.min(255, Math.round((c0[2] + (c1[2] - c0[2]) * u) * shade));
        return `rgb(${r},${g},${b})`;
      }
    }
    return "rgb(222,82,36)";
  }

  function setupHiDPI(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || canvas.width));
    const h = Math.max(180, Math.round(rect.height || canvas.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // =========================================================================
  // 1. HERO INTERACTIVE 3D MULTI-PHYSICS CUTAWAY RENDERER
  // =========================================================================
  function renderHero3D(canvas, state) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const pal = palette();
    ctx.clearRect(0, 0, w, h);

    // Subtle technical grid backdrop
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = 28; x < w; x += 42) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 28; y < h; y += 42) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const yaw = state.yaw;
    const pitch = state.pitch;
    const sliceDeg = state.sliceDeg;
    const layer = state.layer;
    const domain = state.domain;

    function project(x, y, z) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const fov = 560;
      const dist = 420;
      const scale = fov / (dist + z2);
      return {
        sx: w * 0.49 + x1 * scale,
        sy: h * 0.53 - y2 * scale,
        z: z2,
        scale
      };
    }

    if (domain === "tire") {
      drawTire3DCutaway(ctx, project, sliceDeg, layer, state.activeHotspotId, pal);
    } else if (domain === "battery") {
      drawBatteryOven3D(ctx, project, sliceDeg, layer, state.time, pal);
    } else {
      drawAutoclave3D(ctx, project, sliceDeg, layer, state.time, pal);
    }
  }

  function drawTire3DCutaway(ctx, project, sliceDeg, layer, activeHotspot, pal) {
    const R = 98;
    const rTube = 42;
    const startPhi = 0.28;
    const endPhi = startPhi + (sliceDeg * Math.PI) / 180;
    const nPhi = 34;
    const nTheta = 22;
    const quads = [];

    function tireField(theta, phi) {
      // theta=0 outer tread crown, theta=+-0.85 shoulder, theta=+-1.7 sidewall, theta=PI inner bead
      const shoulderPeak = Math.exp(-Math.pow((Math.abs(theta) - 0.72) / 0.42, 2));
      const beltPeak = Math.exp(-Math.pow((Math.abs(theta) - 0.55) / 0.25, 2));
      const crownPeak = Math.exp(-Math.pow(theta / 0.55, 2));
      const ripple = 0.05 * Math.sin(phi * 5.0);
      if (layer === "thermal") {
        return Math.min(1, Math.max(0.08, 0.22 + 0.68 * shoulderPeak + 0.25 * crownPeak + ripple));
      }
      if (layer === "stress") {
        return Math.min(1, Math.max(0.08, 0.16 + 0.72 * beltPeak + 0.34 * Math.exp(-Math.pow((Math.abs(theta) - 2.4) / 0.45, 2)) + ripple));
      }
      return Math.min(1, Math.max(0.08, 0.12 + 0.82 * beltPeak + 0.18 * shoulderPeak));
    }

    function tirePoint(phi, theta, radialScale) {
      const rr = rTube * radialScale;
      // Slightly squared crown profile for realistic tire carcass
      const cx = Math.cos(theta) * (1 + 0.09 * Math.cos(2 * theta));
      const cy = Math.sin(theta) * 0.92;
      const rad = R + rr * cx;
      return {
        x: rad * Math.cos(phi),
        y: rad * Math.sin(phi),
        z: rr * cy
      };
    }

    for (let i = 0; i < nPhi; i++) {
      const phi0 = startPhi + (endPhi - startPhi) * (i / nPhi);
      const phi1 = startPhi + (endPhi - startPhi) * ((i + 1) / nPhi);
      for (let j = 0; j < nTheta; j++) {
        const th0 = -Math.PI * 0.84 + (Math.PI * 1.68) * (j / nTheta);
        const th1 = -Math.PI * 0.84 + (Math.PI * 1.68) * ((j + 1) / nTheta);
        const p00 = project(...Object.values(tirePoint(phi0, th0, 1)));
        const p10 = project(...Object.values(tirePoint(phi1, th0, 1)));
        const p11 = project(...Object.values(tirePoint(phi1, th1, 1)));
        const p01 = project(...Object.values(tirePoint(phi0, th1, 1)));
        const zAvg = (p00.z + p10.z + p11.z + p01.z) * 0.25;
        const val = tireField((th0 + th1) * 0.5, (phi0 + phi1) * 0.5);
        // Subtle tread groove shading
        const isGroove = Math.abs(th0) < 0.42 && (j % 4 === 1);
        quads.push({ pts: [p00, p10, p11, p01], z: zAvg, val, isGroove, cap: false });
      }
    }

    // Add internal cutaway cross-section end-caps at startPhi and endPhi!
    [startPhi, endPhi].forEach((phiCap) => {
      const rings = 5;
      for (let k = 0; k < rings; k++) {
        const rs0 = 0.52 + 0.48 * (k / rings);
        const rs1 = 0.52 + 0.48 * ((k + 1) / rings);
        for (let j = 0; j < nTheta; j++) {
          const th0 = -Math.PI * 0.84 + (Math.PI * 1.68) * (j / nTheta);
          const th1 = -Math.PI * 0.84 + (Math.PI * 1.68) * ((j + 1) / nTheta);
          const p00 = project(...Object.values(tirePoint(phiCap, th0, rs0)));
          const p10 = project(...Object.values(tirePoint(phiCap, th0, rs1)));
          const p11 = project(...Object.values(tirePoint(phiCap, th1, rs1)));
          const p01 = project(...Object.values(tirePoint(phiCap, th1, rs0)));
          const zAvg = (p00.z + p10.z + p11.z + p01.z) * 0.25 - 6;
          const coreBoost = k === 2 ? 0.16 : 0;
          const val = Math.min(1, tireField((th0 + th1) * 0.5, phiCap) + coreBoost);
          quads.push({ pts: [p00, p10, p11, p01], z: zAvg, val, cap: true, ring: k });
        }
      }
    });

    // Painter's sort back-to-front with directional 3D Lambertian lighting
    quads.sort((a, b) => b.z - a.z);

    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
      ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
      ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
      ctx.closePath();
      const depthShade = Math.max(0.68, Math.min(1.16, 0.98 - q.z / 340));
      ctx.fillStyle = q.isGroove ? "rgba(10,14,20,0.78)" : fieldColor(q.val, q.cap ? 1.08 : depthShade);
      ctx.fill();
      ctx.strokeStyle = q.cap
        ? (q.ring === 2 ? "rgba(255,255,255,0.48)" : "rgba(10,14,20,0.45)")
        : "rgba(10,14,20,0.26)";
      ctx.lineWidth = q.cap ? 0.9 : 0.6;
      ctx.stroke();
    }

    // Machined metallic rim hub & 5 spokes inside bore
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const p = project(54 * Math.cos(a), 54 * Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const hubCenter = project(0, 0, 0);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + 0.3;
      const pRim = project(52 * Math.cos(a), 52 * Math.sin(a), 0);
      ctx.beginPath();
      ctx.moveTo(hubCenter.sx, hubCenter.sy);
      ctx.lineTo(pRim.sx, pRim.sy);
      ctx.strokeStyle = "rgba(148,168,194,0.22)";
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Active zone label hint
    if (activeHotspot) {
      ctx.fillStyle = pal.sub;
      ctx.font = "11px monospace";
      ctx.fillText(`ACTIVE_ZONE: ${activeHotspot.toUpperCase()} · CALCULIX_3D_SHELL`, 14, 344);
    }
  }

  function drawBatteryOven3D(ctx, project, sliceDeg, layer, time, pal) {
    const chambers = 8;
    const xStart = -155, xEnd = 155;
    const step = (xEnd - xStart) / chambers;
    const openRatio = (sliceDeg - 110) / 210; // controls cutaway roof transparency
    const quads = [];

    // 8 Drying Oven Zones
    for (let c = 0; c < chambers; c++) {
      const x0 = xStart + c * step + 2;
      const x1 = x0 + step - 4;
      const norm = c / (chambers - 1);
      let val = 0.5;
      if (layer === "thermal") {
        val = [0.22, 0.40, 0.56, 0.80, 0.94, 0.96, 0.55, 0.16][c];
      } else if (layer === "stress") {
        val = [0.15, 0.35, 0.42, 0.48, 0.44, 0.32, 0.24, 0.18][c];
      } else {
        val = Math.max(0.06, 1.0 - norm * 0.92);
      }

      // Electrode web strip running through center (y = 0)
      const w0 = project(x0, 0, -44);
      const w1 = project(x1, 0, -44);
      const w2 = project(x1, 0, 44);
      const w3 = project(x0, 0, 44);
      quads.push({
        pts: [w0, w1, w2, w3],
        z: (w0.z + w1.z + w2.z + w3.z) * 0.25,
        fill: fieldColor(val),
        stroke: "rgba(255,255,255,0.28)",
        lw: 1
      });

      // Upper plenum chamber (sliced open based on sliceDeg)
      const hBox = 48;
      const topZ = openRatio > 0.45 ? 10 : 50;
      const u0 = project(x0, hBox, -50);
      const u1 = project(x1, hBox, -50);
      const u2 = project(x1, hBox, topZ);
      const u3 = project(x0, hBox, topZ);
      quads.push({
        pts: [u0, u1, u2, u3],
        z: (u0.z + u1.z + u2.z + u3.z) * 0.25,
        fill: "rgba(57,135,229,0.16)",
        stroke: pal.border,
        lw: 0.9
      });

      // Back wall of each thermal zone
      const b0 = project(x0, -28, -50);
      const b1 = project(x1, -28, -50);
      const b2 = project(x1, hBox, -50);
      const b3 = project(x0, hBox, -50);
      quads.push({
        pts: [b0, b1, b2, b3],
        z: (b0.z + b1.z + b2.z + b3.z) * 0.25,
        fill: "rgba(20,26,34,0.74)",
        stroke: pal.border,
        lw: 0.8
      });
    }

    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
      ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
      ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = q.lw;
      ctx.stroke();
    }

    // Animated NMP evaporation / airflow arrows
    for (let c = 0; c < chambers; c++) {
      const cx = xStart + (c + 0.5) * step;
      const bob = Math.sin(time * 0.003 + c) * 4;
      const pTop = project(cx, 38 + bob, 0);
      const pBot = project(cx, 12 + bob, 0);
      ctx.beginPath();
      ctx.moveTo(pTop.sx, pTop.sy);
      ctx.lineTo(pBot.sx, pBot.sy);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = pal.sub;
    ctx.font = "11px monospace";
    ctx.fillText("LITHIUM_COATING_8ZONE_OVEN · COUPLED MASS-HEAT TRANSFER", 14, 344);
  }

  function drawAutoclave3D(ctx, project, sliceDeg, layer, time, pal) {
    // Tapered 64-ply -> 16-ply carbon-fiber wing spar panel inside autoclave envelope
    const nx = 16, nz = 8;
    const quads = [];
    const sliceX = -140 + ((sliceDeg - 110) / 210) * 280;

    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const x0 = -140 + u0 * 280;
      const x1 = -140 + u1 * 280;
      // Thickness tapers from 42 (thick root) -> 12 (thin skin)
      const thick0 = u0 < 0.35 ? 42 : u0 < 0.65 ? 42 - ((u0 - 0.35) / 0.30) * 30 : 12;
      const thick1 = u1 < 0.35 ? 42 : u1 < 0.65 ? 42 - ((u1 - 0.35) / 0.30) * 30 : 12;
      const uMid = (u0 + u1) * 0.5;
      let val = 0.5;
      if (layer === "thermal") {
        val = Math.max(0.25, 0.96 - uMid * 0.58 + 0.04 * Math.sin(time * 0.002));
      } else if (layer === "stress") {
        // Peak residual shear at tapered ramp transition (u ~ 0.5)
        val = 0.25 + 0.72 * Math.exp(-Math.pow((uMid - 0.50) / 0.22, 2));
      } else {
        val = 0.75 + 0.22 * (1 - Math.abs(uMid - 0.3));
      }

      for (let j = 0; j < nz; j++) {
        const z0 = -64 + (j / nz) * 128;
        const z1 = -64 + ((j + 1) / nz) * 128;
        if (x0 > sliceX && j >= nz / 2) continue; // Interactive cutaway slice

        const p00 = project(x0, thick0 - 15, z0);
        const p10 = project(x1, thick1 - 15, z0);
        const p11 = project(x1, thick1 - 15, z1);
        const p01 = project(x0, thick0 - 15, z1);
        quads.push({
          pts: [p00, p10, p11, p01],
          z: (p00.z + p10.z + p11.z + p01.z) * 0.25,
          fill: fieldColor(val),
          stroke: "rgba(10,14,20,0.34)"
        });
      }
      // Front cutaway face showing carbon plies
      const f0 = project(x0, -15, 64);
      const f1 = project(x1, -15, 64);
      const f2 = project(x1, thick1 - 15, 64);
      const f3 = project(x0, thick0 - 15, 64);
      quads.push({
        pts: [f0, f1, f2, f3],
        z: (f0.z + f1.z + f2.z + f3.z) * 0.25 - 4,
        fill: fieldColor(Math.min(1, val + 0.08)),
        stroke: "rgba(255,255,255,0.32)"
      });
    }

    // Autoclave pressure cylinder wireframe rings
    for (let rx = -150; rx <= 150; rx += 75) {
      ctx.beginPath();
      for (let k = 0; k <= 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        const p = project(rx, 86 * Math.sin(a) + 8, 96 * Math.cos(a));
        if (k === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(148,168,194,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
      ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
      ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    ctx.fillStyle = pal.sub;
    ctx.font = "11px monospace";
    ctx.fillText("AUTOCLAVE_CFRP_64_TO_16_PLY · KAMAL-SOUROUR EXOTHERM FIELD", 14, 344);
  }

  // =========================================================================
  // 2. PROBEABLE 2D CROSS-SECTION FIELD CANVAS (SECTION 2)
  // =========================================================================
  function evaluate2DPoint(nx, ny, metrics, mode) {
    // nx in [-1, 1], ny in [0, 1] (0 = top tread crown, 1 = bottom bead)
    const ax = Math.abs(nx);
    let zone = "胎冠接地区 EL_TREAD";
    if (ny > 0.72) zone = "胎体锚固区 EL_CARCASS";
    else if (ax > 0.62 && ny > 0.36) zone = "胎侧曲挠区 EL_SIDEWALL";
    else if (ax > 0.44 && ny >= 0.16 && ny <= 0.44) zone = "胎肩核心热点 EL_SHOULDER";
    else if (ax <= 0.56 && ny >= 0.24 && ny <= 0.42) zone = "钢丝带束层 EL_BELT";

    const shoulderHeat = Math.exp(-Math.pow((ax - 0.56) / 0.25, 2) - Math.pow((ny - 0.28) / 0.20, 2));
    const beltStress = Math.exp(-Math.pow((ax - 0.52) / 0.18, 2) - Math.pow((ny - 0.34) / 0.14, 2));
    const crownHeat = Math.exp(-Math.pow(ax / 0.48, 2) - Math.pow((ny - 0.14) / 0.18, 2));

    const tBase = metrics.shoulder_temp_C || 74.8;
    const temp = 44.0 + (tBase - 44.0) * (0.28 + 0.72 * shoulderHeat + 0.24 * crownHeat);
    const maxVm = 2.6 + (metrics.belt_shear_pct || 4.1) * 0.28;
    const stress = 0.75 + (maxVm - 0.75) * (0.18 + 0.82 * beltStress + 0.25 * (ny > 0.7 ? 0.8 : 0));
    const rev = metrics.reversion_pct || 0.35;
    const cure = Math.min(0.992, Math.max(0.89, 0.968 - 0.042 * shoulderHeat - rev * 0.02 + 0.015 * (1 - ny)));

    let norm = 0.5;
    if (mode === "thermal") norm = (temp - 44) / 46;
    else if (mode === "stress") norm = (stress - 0.7) / 4.2;
    else norm = (cure - 0.89) / 0.105;

    return {
      zone,
      temp: Number(temp.toFixed(1)),
      stress: Number(stress.toFixed(2)),
      cure: Number(cure.toFixed(3)),
      norm: Math.max(0, Math.min(1, norm))
    };
  }

  function isInsideTireSection(nx, ny, shoulderScale) {
    // Symmetric tire cross-section mask
    const ax = Math.abs(nx);
    const outerW = ny < 0.22
      ? 0.66 + (ny / 0.22) * 0.18 * shoulderScale
      : ny < 0.65
        ? 0.84 * shoulderScale + Math.sin(((ny - 0.22) / 0.43) * Math.PI) * 0.08
        : 0.82 * shoulderScale - ((ny - 0.65) / 0.35) * 0.16;
    const innerW = ny < 0.26
      ? 0.42 + (ny / 0.26) * 0.20
      : ny < 0.75
        ? 0.62 + Math.sin(((ny - 0.26) / 0.49) * Math.PI) * 0.06
        : 0.62 - ((ny - 0.75) / 0.25) * 0.14;
    if (ny < 0.06 || ny > 0.94) return false;
    // Crown tread grooves
    if (ny < 0.14 && (Math.abs(ax - 0.16) < 0.035 || Math.abs(ax - 0.40) < 0.03)) return false;
    if (ny < 0.30) return ax <= outerW;
    return ax <= outerW && ax >= innerW;
  }

  function renderField2D(canvas, metrics, mode, probe, shoulderScale) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const pal = palette();
    ctx.clearRect(0, 0, w, h);

    // Technical grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = 20; x < w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 20; y < h; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const padX = 56, padY = 18;
    const gw = w - padX * 2;
    const gh = h - padY * 2;
    const cols = 64, rows = 42;
    const cw = gw / cols, ch = gh / rows;

    for (let r = 0; r < rows; r++) {
      const ny = (r + 0.5) / rows;
      for (let c = 0; c < cols; c++) {
        const nx = ((c + 0.5) / cols) * 2 - 1;
        if (!isInsideTireSection(nx, ny, shoulderScale || 0.92)) continue;
        const sample = evaluate2DPoint(nx, ny, metrics, mode);
        ctx.fillStyle = fieldColor(sample.norm);
        ctx.fillRect(padX + c * cw, padY + r * ch, cw + 0.6, ch + 0.6);
      }
    }

    // Structural belt ply line highlight
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padX + gw * 0.22, padY + gh * 0.25);
    ctx.quadraticCurveTo(padX + gw * 0.5, padY + gh * 0.21, padX + gw * 0.78, padY + gh * 0.25);
    ctx.stroke();
    ctx.setLineDash([]);

    // Zone callout tags (kept cleanly inside bounds)
    ctx.fillStyle = pal.sub;
    ctx.font = "11px sans-serif";
    ctx.fillText("胎冠 EL_TREAD", padX + gw * 0.39, padY + 12);
    ctx.fillText("胎肩核心", padX + gw * 0.70, padY + gh * 0.30);
    ctx.fillText("钢丝带束层", padX + gw * 0.38, padY + gh * 0.38);
    ctx.fillText("胎侧", padX + gw * 0.04, padY + gh * 0.60);
    ctx.fillText("胎圈", padX + gw * 0.14, padY + gh * 0.92);

    // Interactive probe crosshair
    const px = padX + ((probe.nx + 1) * 0.5) * gw;
    const py = padY + probe.ny * gh;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, padY); ctx.lineTo(px, padY + gh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padX, py); ctx.lineTo(padX + gw, py); ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = pal.s2;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    return evaluate2DPoint(probe.nx, probe.ny, metrics, mode);
  }

  // =========================================================================
  // 3. INTERACTIVE SINGLE-AXIS SVG LINE CHART (BANBURY MPC & CLONER)
  // =========================================================================
  function renderLineChart(container, config) {
    const pal = palette();
    const W = 560, H = 246;
    const pad = { l: 46, r: 84, t: 18, b: 34 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const xs = config.xValues;
    const xMin = xs[0], xMax = xs[xs.length - 1];
    const yMin = config.yMin, yMax = config.yMax;
    const sx = (v) => pad.l + ((v - xMin) / Math.max(1e-6, xMax - xMin)) * pw;
    const sy = (v) => pad.t + ph - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * ph;

    let gridSvg = "";
    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const val = yMin + (yMax - yMin) * (i / yTicks);
      const y = sy(val);
      gridSvg += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="${pal.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" fill="${pal.muted}" font-size="11" font-family="monospace">${config.yFmt ? config.yFmt(val) : Math.round(val)}</text>`;
    }

    // X ticks (5 evenly spaced)
    for (let i = 0; i <= 4; i++) {
      const idx = Math.round((xs.length - 1) * (i / 4));
      const x = sx(xs[idx]);
      gridSvg += `<text x="${x}" y="${H - 10}" text-anchor="middle" fill="${pal.muted}" font-size="11" font-family="monospace">${config.xFmt ? config.xFmt(xs[idx]) : xs[idx]}</text>`;
    }

    // Optional threshold redline (label positioned neatly inside top-left above line)
    let threshSvg = "";
    if (config.threshold != null) {
      const ty = sy(config.threshold.value);
      threshSvg = `
        <line x1="${pad.l}" y1="${ty}" x2="${W - pad.r}" y2="${ty}" stroke="${pal.fail}" stroke-width="1.3" stroke-dasharray="5 4"/>
        <text x="${pad.l + 8}" y="${ty - 5}" fill="${pal.fail}" font-size="11" font-weight="600">${config.threshold.label}</text>
      `;
    }

    // Optional active X marker (for batch k slider)
    let activeXSvg = "";
    if (config.activeIndex != null && xs[config.activeIndex] !== undefined) {
      const ax = sx(xs[config.activeIndex]);
      activeXSvg = `<line x1="${ax}" y1="${pad.t}" x2="${ax}" y2="${pad.t + ph}" stroke="${pal.s1}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    }

    // Series paths + selective direct end-labels (anti-overlap offset)
    let pathsSvg = "";
    const endPositions = [];
    config.series.forEach((ser) => {
      const d = ser.values.map((v, i) => `${i === 0 ? "M" : "L"}${sx(xs[i]).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      pathsSvg += `<path d="${d}" fill="none" stroke="${ser.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${ser.dashed ? 'stroke-dasharray="5 3"' : ""}/>`;

      // Highlight dot at activeIndex or final point
      const hiIdx = config.activeIndex != null ? config.activeIndex : ser.values.length - 1;
      const hx = sx(xs[hiIdx]);
      const hy = sy(ser.values[hiIdx]);
      pathsSvg += `<circle cx="${hx}" cy="${hy}" r="4.5" fill="${ser.color}" stroke="${pal.surface}" stroke-width="2"/>`;

      let ly = sy(ser.values[ser.values.length - 1]) + 4;
      endPositions.forEach((prevY) => {
        if (Math.abs(ly - prevY) < 14) ly = prevY + (ly >= prevY ? 14 : -14);
      });
      endPositions.push(ly);
      const lastVal = ser.values[ser.values.length - 1];
      pathsSvg += `<text x="${W - pad.r + 6}" y="${ly}" fill="${pal.ink}" font-size="11" font-family="monospace">${config.valFmt ? config.valFmt(lastVal) : lastVal}</text>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${config.ariaLabel || "趋势图"}">
        ${gridSvg}
        ${threshSvg}
        ${activeXSvg}
        ${pathsSvg}
        <line class="hover-line" x1="0" y1="${pad.t}" x2="0" y2="${pad.t + ph}" stroke="${pal.border}" stroke-width="1" visibility="hidden"/>
        <rect class="hit-area" x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="transparent" style="cursor:crosshair"/>
      </svg>
      <div class="chart-tooltip"></div>
    `;

    const svg = container.querySelector("svg");
    const hit = container.querySelector(".hit-area");
    const hoverLine = container.querySelector(".hover-line");
    const tip = container.querySelector(".chart-tooltip");

    hit.addEventListener("mousemove", (ev) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((ev.clientX - rect.left) / rect.width) * W;
      const t = Math.max(0, Math.min(1, (relX - pad.l) / pw));
      const idx = Math.round(t * (xs.length - 1));
      const cx = sx(xs[idx]);
      hoverLine.setAttribute("x1", cx);
      hoverLine.setAttribute("x2", cx);
      hoverLine.setAttribute("visibility", "visible");

      const lines = config.series.map((s) =>
        `<div><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${s.color};margin-right:6px"></span>${s.name}: <strong class="mono">${config.valFmt ? config.valFmt(s.values[idx]) : s.values[idx]}</strong></div>`
      ).join("");
      tip.innerHTML = `<div style="font-weight:700;margin-bottom:3px">${config.xTitle || "横轴"}: ${config.xFmt ? config.xFmt(xs[idx]) : xs[idx]}</div>${lines}`;
      const px = ev.clientX - rect.left;
      tip.style.left = (px > rect.width * 0.62 ? px - 185 : px + 14) + "px";
      tip.style.top = "14px";
      tip.classList.add("visible");
    });

    hit.addEventListener("mouseleave", () => {
      hoverLine.setAttribute("visibility", "hidden");
      tip.classList.remove("visible");
    });
  }

  // =========================================================================
  // 4. INTERACTIVE GLOBAL FACTORY TRANSFER ARC MAP (SECTION 5)
  // =========================================================================
  function renderTransferMap(container, clonerData, activeId, onSelect) {
    const pal = palette();
    const mother = clonerData.mother_plant;
    const W = 540, H = 300;
    const mx = (mother.x / 100) * W;
    const my = (mother.y / 100) * H;

    // Stylized clean world latitude/longitude grid + simplified continent silhouettes
    let grid = "";
    for (let x = 45; x < W; x += 55) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${pal.grid}"/>`;
    for (let y = 40; y < H; y += 50) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${pal.grid}"/>`;

    const continents = `
      <path d="M55,70 L145,58 L168,118 L120,160 L72,145 Z" fill="${pal.elevated}" stroke="${pal.border}" stroke-width="0.8"/>
      <path d="M180,68 L295,52 L395,70 L452,118 L430,185 L370,192 L322,150 L265,168 L225,215 L182,190 L195,120 Z" fill="${pal.elevated}" stroke="${pal.border}" stroke-width="0.8"/>
      <path d="M396,204 L468,200 L488,248 L432,262 Z" fill="${pal.elevated}" stroke="${pal.border}" stroke-width="0.8"/>
    `;

    let arcs = "";
    let nodes = "";
    clonerData.targets.forEach((t) => {
      const tx = (t.x / 100) * W;
      const ty = (t.y / 100) * H;
      const isAct = t.id === activeId;
      if (t.id !== "PLANT_1_QINGDAO") {
        const cx = (mx + tx) * 0.5;
        const cy = Math.min(my, ty) - 38;
        arcs += `<path d="M${mx},${my} Q${cx},${cy} ${tx},${ty}" fill="none" stroke="${isAct ? pal.s2 : pal.s1}" stroke-width="${isAct ? 2.6 : 1.4}" stroke-dasharray="${isAct ? "none" : "5 4"}" opacity="${isAct ? 1 : 0.65}"/>`;
      }
      nodes += `
        <g class="map-node" data-plant="${t.id}" style="cursor:pointer" tabindex="0" role="button" aria-label="${t.name}">
          <circle cx="${tx}" cy="${ty}" r="${isAct ? 13 : 9}" fill="${isAct ? pal.s2 : pal.s1}" opacity="0.22"/>
          <circle cx="${tx}" cy="${ty}" r="${isAct ? 6.5 : 5}" fill="${isAct ? pal.s2 : pal.s1}" stroke="${pal.surface}" stroke-width="2"/>
          <text x="${tx}" y="${ty - 11}" text-anchor="middle" fill="${pal.ink}" font-size="11.5" font-weight="${isAct ? "700" : "500"}">${t.short}</text>
          <text x="${tx}" y="${ty + 18}" text-anchor="middle" fill="${pal.sub}" font-size="10.5" font-family="monospace">${t.ours_feas}%</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="全球工厂物理先验迁移图">
        ${grid}
        ${continents}
        ${arcs}
        <circle cx="${mx}" cy="${my}" r="16" fill="${pal.s3}" opacity="0.18"/>
        ${nodes}
        <text x="14" y="${H - 12}" fill="${pal.muted}" font-size="11">点击任意基地节点对比“工枢热启动” vs “从零冷启动” 8 批可行率</text>
      </svg>
    `;

    container.querySelectorAll(".map-node").forEach((g) => {
      g.addEventListener("click", () => onSelect(g.getAttribute("data-plant")));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(g.getAttribute("data-plant"));
        }
      });
    });
  }

  // =========================================================================
  // 5. BENCHMARK SINGLE-AXIS BAR & QUADRANT CHARTS (SECTION 7)
  // =========================================================================
  function renderGroupedBars(container, config) {
    const pal = palette();
    const W = config.compact ? 470 : 780;
    const H = config.compact ? 252 : 290;
    const pad = { l: 48, r: 20, t: 26, b: 48 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const yMax = config.yMax;
    const sy = (v) => pad.t + ph - (v / yMax) * ph;

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const val = (yMax * i) / 4;
      const y = sy(val);
      grid += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="${pal.grid}"/>`;
      grid += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" fill="${pal.muted}" font-size="11" font-family="monospace">${config.yFmt ? config.yFmt(val) : Math.round(val)}</text>`;
    }

    const nGroups = config.categories.length;
    const nSeries = config.series.length;
    const groupW = pw / nGroups;
    const barGap = 4;
    const barW = Math.min(34, (groupW * 0.64 - barGap * (nSeries - 1)) / nSeries);

    let bars = "";
    config.categories.forEach((cat, gi) => {
      const gx = pad.l + gi * groupW + groupW * 0.5;
      const totalW = nSeries * barW + (nSeries - 1) * barGap;
      const startX = gx - totalW * 0.5;

      config.series.forEach((ser, si) => {
        const val = ser.values[gi];
        const x = startX + si * (barW + barGap);
        const y = sy(val);
        const bh = Math.max(2, pad.t + ph - y);
        // 4px top rounded bar anchored cleanly to baseline
        const r = Math.min(4, bh);
        const path = `M${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${pad.t + ph} L${x},${pad.t + ph} Z`;
        bars += `
          <g class="bar-hit" data-gi="${gi}" data-si="${si}" style="cursor:pointer">
            <path d="${path}" fill="${ser.color}"/>
            <text x="${x + barW * 0.5}" y="${y - 6}" text-anchor="middle" fill="${pal.ink}" font-size="11" font-family="monospace">${config.valFmt ? config.valFmt(val) : val}</text>
          </g>
        `;
      });

      bars += `<text x="${gx}" y="${H - 22}" text-anchor="middle" fill="${pal.sub}" font-size="12">${cat}</text>`;
    });

    container.innerHTML = `
      <div class="svg-chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${config.title}">
          ${grid}
          <line x1="${pad.l}" y1="${pad.t + ph}" x2="${W - pad.r}" y2="${pad.t + ph}" stroke="${pal.border}"/>
          ${bars}
        </svg>
        <div class="chart-tooltip"></div>
      </div>
    `;

    const svg = container.querySelector("svg");
    const tip = container.querySelector(".chart-tooltip");
    container.querySelectorAll(".bar-hit").forEach((g) => {
      g.addEventListener("mousemove", (ev) => {
        const gi = Number(g.getAttribute("data-gi"));
        const si = Number(g.getAttribute("data-si"));
        const ser = config.series[si];
        const rect = svg.getBoundingClientRect();
        tip.innerHTML = `
          <div style="font-weight:700;margin-bottom:3px">${config.categories[gi]}</div>
          <div>${ser.name}: <strong class="mono">${config.valFmt ? config.valFmt(ser.values[gi]) : ser.values[gi]}</strong></div>
          <div style="margin-top:4px;color:var(--ink-secondary)">${config.notes ? config.notes[gi] : ""}</div>
        `;
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;
        tip.style.left = (px > rect.width * 0.65 ? px - 220 : px + 14) + "px";
        tip.style.top = Math.max(8, py - 24) + "px";
        tip.classList.add("visible");
      });
      g.addEventListener("mouseleave", () => tip.classList.remove("visible"));
    });
  }

  function renderQuadrantChart(container, quadrantData, onPick) {
    const pal = palette();
    const W = 760, H = 330;
    const pad = { l: 56, r: 30, t: 24, b: 44 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const sx = (v) => pad.l + (v / 100) * pw;
    const sy = (v) => pad.t + ph - (v / 100) * ph;

    const midX = sx(55), midY = sy(55);
    const colorMap = { ours: pal.s2, llm: pal.s1, apc: pal.s3, cae: pal.s5, blackbox: pal.s4 };

    let ptsSvg = "";
    quadrantData.points.forEach((pt, idx) => {
      const cx = sx(pt.x), cy = sy(pt.y);
      const isOurs = pt.group === "ours";
      const col = colorMap[pt.group] || pal.s1;
      ptsSvg += `
        <g class="quad-pt" data-idx="${idx}" style="cursor:pointer" tabindex="0" role="button">
          ${isOurs ? `<circle cx="${cx}" cy="${cy}" r="18" fill="${col}" opacity="0.22"/>` : ""}
          <circle cx="${cx}" cy="${cy}" r="${isOurs ? 9 : 7}" fill="${col}" stroke="${pal.surface}" stroke-width="2"/>
          <text x="${cx + (pt.x > 72 ? -12 : 12)}" y="${cy + 4}" text-anchor="${pt.x > 72 ? "end" : "start"}" fill="${pal.ink}" font-size="${isOurs ? 13 : 12}" font-weight="${isOurs ? "700" : "500"}">${pt.name}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <div class="svg-chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${quadrantData.title}">
          <rect x="${midX}" y="${pad.t}" width="${W - pad.r - midX}" height="${midY - pad.t}" fill="${pal.s2}" opacity="0.06"/>
          <line x1="${midX}" y1="${pad.t}" x2="${midX}" y2="${pad.t + ph}" stroke="${pal.border}" stroke-dasharray="4 4"/>
          <line x1="${pad.l}" y1="${midY}" x2="${W - pad.r}" y2="${midY}" stroke="${pal.border}" stroke-dasharray="4 4"/>
          <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="none" stroke="${pal.border}"/>
          <text x="${W - pad.r - 8}" y="${pad.t + 18}" text-anchor="end" fill="${pal.sub}" font-size="11">物理原生 + 产线直达闭环区</text>
          <text x="${pad.l + pw * 0.5}" y="${H - 10}" text-anchor="middle" fill="${pal.sub}" font-size="12">物理原生成熟度（机理建模 · CAE 耦合 · 硬安全约束）</text>
          <text x="16" y="${pad.t + ph * 0.5}" text-anchor="middle" fill="${pal.sub}" font-size="12" transform="rotate(-90 16 ${pad.t + ph * 0.5})">产线闭环与组织协同能力</text>
          ${ptsSvg}
        </svg>
      </div>
      <div id="quadExplain" class="redline-explain" style="margin-top:10px;">点击任意产品圆点查看架构对比详情。</div>
    `;

    const exp = container.querySelector("#quadExplain");
    const show = (idx) => {
      const pt = quadrantData.points[idx];
      exp.innerHTML = `<strong>${pt.name}</strong>：${pt.desc}`;
      if (onPick) onPick(pt);
    };
    show(0);
    container.querySelectorAll(".quad-pt").forEach((g) => {
      g.addEventListener("click", () => show(Number(g.getAttribute("data-idx"))));
    });
  }

  global.YFCharts = {
    palette,
    renderHero3D,
    renderField2D,
    evaluate2DPoint,
    renderLineChart,
    renderTransferMap,
    renderGroupedBars,
    renderQuadrantChart
  };
})(window);
