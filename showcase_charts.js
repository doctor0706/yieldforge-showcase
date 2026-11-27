/* YieldForge 工枢 — Red Dot Metrology 3D Multi-Physics Canvas, 2D Field Probe, and CVD-Safe SVG Charts */
(function (global) {
  "use strict";

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function palette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      isDark,
      s1: cssVar("--series-1", isDark ? "#3e89e6" : "#1a5fb4"),
      s2: cssVar("--series-2", isDark ? "#dc4e32" : "#d9381e"),
      s3: cssVar("--series-3", isDark ? "#1f9e70" : "#157a58"),
      s4: cssVar("--series-4", isDark ? "#c48612" : "#b87500"),
      s5: cssVar("--series-5", isDark ? "#8b7ce6" : "#6246b8"),
      accent: cssVar("--accent-primary", isDark ? "#e8452a" : "#d9381e"),
      pass: cssVar("--status-pass", isDark ? "#23a877" : "#147553"),
      warn: cssVar("--status-warn", isDark ? "#d4961d" : "#9c6300"),
      fail: cssVar("--status-fail", isDark ? "#ee5c45" : "#c82b18"),
      ink: cssVar("--ink-primary", isDark ? "#f2f2ef" : "#111111"),
      sub: cssVar("--ink-secondary", isDark ? "#a2a29c" : "#4a4a46"),
      muted: cssVar("--ink-muted", isDark ? "#6f6f69" : "#787872"),
      voidBg: cssVar("--bg-void", isDark ? "#0d0d0e" : "#eaeae4"),
      surface: cssVar("--bg-surface", isDark ? "#151517" : "#f7f7f4"),
      elevated: cssVar("--bg-elevated", isDark ? "#1e1e21" : "#ffffff"),
      inset: cssVar("--bg-inset", isDark ? "#0a0a0b" : "#e2e2db"),
      grid: cssVar("--grid-line", isDark ? "rgba(242,242,239,0.065)" : "rgba(17,17,17,0.07)"),
      border: cssVar("--border-strong", isDark ? "rgba(242,242,239,0.22)" : "rgba(17,17,17,0.24)"),
      hairline: isDark ? "rgba(242,242,239,0.16)" : "rgba(17,17,17,0.16)"
    };
  }

  // Perceptually smooth industrial metrology color ramp (Blueprint Cobalt -> Emerald -> Ochre -> Signal Vermilion)
  function fieldColor(t, shade = 1.0) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [26, 95, 180]],
      [0.36, [21, 128, 92]],
      [0.68, [196, 134, 18]],
      [1.00, [217, 56, 30]]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (x >= t0 && x <= t1) {
        const u = (x - t0) / (t1 - t0);
        const r = Math.min(255, Math.max(0, Math.round((c0[0] + (c1[0] - c0[0]) * u) * shade)));
        const g = Math.min(255, Math.max(0, Math.round((c0[1] + (c1[1] - c0[1]) * u) * shade)));
        const b = Math.min(255, Math.max(0, Math.round((c0[2] + (c1[2] - c0[2]) * u) * shade)));
        return `rgb(${r},${g},${b})`;
      }
    }
    return "rgb(217,56,30)";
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

  // Calibrated Red Dot / Zeiss Optical Studio Chamber Backdrop
  function drawStudioBackdrop(ctx, w, h, pal, showPlinthShadow) {
    // Clean studio surface gradient (subtle top-light matte ceramic/obsidian)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (pal.isDark) {
      grad.addColorStop(0, "#121214");
      grad.addColorStop(1, "#0b0b0c");
    } else {
      grad.addColorStop(0, "#f2f2ed");
      grad.addColorStop(1, "#e5e5de");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Millimeter ruler calibration ticks along top and left edges
    ctx.strokeStyle = pal.hairline;
    ctx.lineWidth = 1;
    for (let x = 20; x < w - 16; x += 14) {
      const major = ((x - 20) % 70) === 0;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, major ? 8 : 4);
      ctx.stroke();
    }
    for (let y = 20; y < h - 16; y += 14) {
      const major = ((y - 20) % 70) === 0;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(major ? 8 : 4, y + 0.5);
      ctx.stroke();
    }

    // Precision optical registration crosshairs (+) at 70px intervals
    ctx.strokeStyle = pal.isDark ? "rgba(242,242,239,0.09)" : "rgba(17,17,17,0.09)";
    ctx.lineWidth = 1;
    for (let x = 90; x < w - 40; x += 70) {
      for (let y = 90; y < h - 40; y += 70) {
        ctx.beginPath();
        ctx.moveTo(x - 3.5, y + 0.5);
        ctx.lineTo(x + 4.5, y + 0.5);
        ctx.moveTo(x + 0.5, y - 3.5);
        ctx.lineTo(x + 0.5, y + 4.5);
        ctx.stroke();
      }
    }

    // Architectural studio contact shadow under specimen
    if (showPlinthShadow) {
      ctx.save();
      ctx.translate(w * 0.49, h * 0.84);
      ctx.scale(1, 0.22);
      const sg = ctx.createRadialGradient(0, 0, 12, 0, 0, 148);
      if (pal.isDark) {
        sg.addColorStop(0, "rgba(0,0,0,0.62)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        sg.addColorStop(0, "rgba(17,17,17,0.16)");
        sg.addColorStop(1, "rgba(17,17,17,0)");
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 148, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // =========================================================================
  // 1. HERO INTERACTIVE 3D MULTI-PHYSICS CUTAWAY RENDERER
  // =========================================================================
  function renderHero3D(canvas, state) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const pal = palette();
    drawStudioBackdrop(ctx, w, h, pal, true);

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
      const fov = 580;
      const dist = 425;
      const scale = fov / (dist + z2);
      return {
        sx: w * 0.485 + x1 * scale,
        sy: h * 0.50 - y2 * scale,
        z: z2,
        scale
      };
    }

    if (domain === "tire") {
      drawTire3DCutaway(ctx, w, h, project, sliceDeg, layer, state.activeHotspotId, pal);
    } else if (domain === "battery") {
      drawBatteryOven3D(ctx, w, h, project, sliceDeg, layer, state.time, pal);
    } else {
      drawAutoclave3D(ctx, w, h, project, sliceDeg, layer, state.time, pal);
    }
  }

  function drawTire3DCutaway(ctx, w, h, project, sliceDeg, layer, activeHotspot, pal) {
    const R = 102;
    const rTube = 44;
    const startPhi = 0.28;
    const endPhi = startPhi + (sliceDeg * Math.PI) / 180;
    const nPhi = 40;
    const nTheta = 26;
    const quads = [];

    function tireField(theta, phi) {
      const shoulderPeak = Math.exp(-Math.pow((Math.abs(theta) - 0.72) / 0.42, 2));
      const beltPeak = Math.exp(-Math.pow((Math.abs(theta) - 0.55) / 0.25, 2));
      const crownPeak = Math.exp(-Math.pow(theta / 0.55, 2));
      const ripple = 0.04 * Math.sin(phi * 5.0);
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
        const isGroove = Math.abs(th0) < 0.40 && (j % 4 === 1);
        quads.push({ pts: [p00, p10, p11, p01], z: zAvg, val, isGroove, cap: false });
      }
    }

    // Internal cutaway cross-section end-caps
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
          const coreBoost = k === 2 ? 0.14 : 0;
          const val = Math.min(1, tireField((th0 + th1) * 0.5, phiCap) + coreBoost);
          quads.push({ pts: [p00, p10, p11, p01], z: zAvg, val, cap: true, ring: k });
        }
      }
    });

    quads.sort((a, b) => b.z - a.z);

    // Draw machined rim hub behind/within bore first for clean layering
    const hubCenter = project(0, 0, 0);
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const p = project(56 * Math.cos(a), 56 * Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = pal.isDark ? "rgba(242,242,239,0.28)" : "rgba(17,17,17,0.34)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const p = project(20 * Math.cos(a), 20 * Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = pal.hairline;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + 0.3;
      const pInner = project(20 * Math.cos(a), 20 * Math.sin(a), 0);
      const pRim = project(55 * Math.cos(a), 55 * Math.sin(a), 0);
      ctx.beginPath();
      ctx.moveTo(pInner.sx, pInner.sy);
      ctx.lineTo(pRim.sx, pRim.sy);
      ctx.strokeStyle = pal.isDark ? "rgba(242,242,239,0.20)" : "rgba(17,17,17,0.22)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Render painter-sorted 3D shell elements
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
      ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
      ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
      ctx.closePath();
      const depthShade = Math.max(0.74, Math.min(1.12, 0.99 - q.z / 380));
      ctx.fillStyle = q.isGroove
        ? (pal.isDark ? "rgba(15,15,17,0.88)" : "rgba(28,28,31,0.82)")
        : fieldColor(q.val, q.cap ? 1.05 : depthShade);
      ctx.fill();
      ctx.strokeStyle = q.cap
        ? (q.ring === 2 ? "rgba(255,255,255,0.68)" : (pal.isDark ? "rgba(10,10,11,0.45)" : "rgba(17,17,17,0.24)"))
        : (pal.isDark ? "rgba(10,10,11,0.24)" : "rgba(17,17,17,0.16)");
      ctx.lineWidth = q.cap ? 0.85 : 0.45;
      ctx.stroke();
    }

    // Center hub red-dot datum marker
    ctx.beginPath();
    ctx.arc(hubCenter.sx, hubCenter.sy, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    // Clean technical specimen caption bottom-left
    ctx.fillStyle = pal.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    const zoneTag = activeHotspot ? ` · ZONE ${activeHotspot.toUpperCase()}` : "";
    ctx.fillText(`SPECIMEN 01 / CALCULIX C3D8R · CUT ${Math.round(sliceDeg)}°${zoneTag}`, 16, h - 14);
  }

  function drawBatteryOven3D(ctx, w, h, project, sliceDeg, layer, time, pal) {
    const chambers = 8;
    const xStart = -158, xEnd = 158;
    const step = (xEnd - xStart) / chambers;
    const openRatio = (sliceDeg - 110) / 210;
    const quads = [];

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

      const w0 = project(x0, 0, -44);
      const w1 = project(x1, 0, -44);
      const w2 = project(x1, 0, 44);
      const w3 = project(x0, 0, 44);
      quads.push({
        pts: [w0, w1, w2, w3],
        z: (w0.z + w1.z + w2.z + w3.z) * 0.25,
        fill: fieldColor(val),
        stroke: pal.isDark ? "rgba(255,255,255,0.28)" : "rgba(17,17,17,0.24)",
        lw: 0.9
      });

      const hBox = 48;
      const topZ = openRatio > 0.45 ? 10 : 50;
      const u0 = project(x0, hBox, -50);
      const u1 = project(x1, hBox, -50);
      const u2 = project(x1, hBox, topZ);
      const u3 = project(x0, hBox, topZ);
      quads.push({
        pts: [u0, u1, u2, u3],
        z: (u0.z + u1.z + u2.z + u3.z) * 0.25,
        fill: pal.isDark ? "rgba(242,242,239,0.08)" : "rgba(255,255,255,0.52)",
        stroke: pal.border,
        lw: 0.85
      });

      const b0 = project(x0, -28, -50);
      const b1 = project(x1, -28, -50);
      const b2 = project(x1, hBox, -50);
      const b3 = project(x0, hBox, -50);
      quads.push({
        pts: [b0, b1, b2, b3],
        z: (b0.z + b1.z + b2.z + b3.z) * 0.25,
        fill: pal.isDark ? "rgba(30,30,33,0.82)" : "rgba(218,218,210,0.78)",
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

    for (let c = 0; c < chambers; c++) {
      const cx = xStart + (c + 0.5) * step;
      const bob = Math.sin(time * 0.003 + c) * 3.5;
      const pTop = project(cx, 38 + bob, 0);
      const pBot = project(cx, 12 + bob, 0);
      ctx.beginPath();
      ctx.moveTo(pTop.sx, pTop.sy);
      ctx.lineTo(pBot.sx, pBot.sy);
      ctx.strokeStyle = pal.isDark ? "rgba(242,242,239,0.52)" : "rgba(17,17,17,0.48)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pBot.sx, pBot.sy, 2, 0, Math.PI * 2);
      ctx.fillStyle = pal.accent;
      ctx.fill();
    }
    ctx.fillStyle = pal.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.fillText("SPECIMEN 02 / 8-ZONE NMP COATING OVEN · MASS-HEAT COUPLED", 16, h - 14);
  }

  function drawAutoclave3D(ctx, w, h, project, sliceDeg, layer, time, pal) {
    const nx = 18, nz = 8;
    const quads = [];
    const sliceX = -140 + ((sliceDeg - 110) / 210) * 280;

    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const x0 = -140 + u0 * 280;
      const x1 = -140 + u1 * 280;
      const thick0 = u0 < 0.35 ? 42 : u0 < 0.65 ? 42 - ((u0 - 0.35) / 0.30) * 30 : 12;
      const thick1 = u1 < 0.35 ? 42 : u1 < 0.65 ? 42 - ((u1 - 0.35) / 0.30) * 30 : 12;
      const uMid = (u0 + u1) * 0.5;
      let val = 0.5;
      if (layer === "thermal") {
        val = Math.max(0.25, 0.96 - uMid * 0.58 + 0.03 * Math.sin(time * 0.002));
      } else if (layer === "stress") {
        val = 0.25 + 0.72 * Math.exp(-Math.pow((uMid - 0.50) / 0.22, 2));
      } else {
        val = 0.75 + 0.22 * (1 - Math.abs(uMid - 0.3));
      }

      for (let j = 0; j < nz; j++) {
        const z0 = -64 + (j / nz) * 128;
        const z1 = -64 + ((j + 1) / nz) * 128;
        if (x0 > sliceX && j >= nz / 2) continue;

        const p00 = project(x0, thick0 - 15, z0);
        const p10 = project(x1, thick1 - 15, z0);
        const p11 = project(x1, thick1 - 15, z1);
        const p01 = project(x0, thick0 - 15, z1);
        quads.push({
          pts: [p00, p10, p11, p01],
          z: (p00.z + p10.z + p11.z + p01.z) * 0.25,
          fill: fieldColor(val),
          stroke: pal.isDark ? "rgba(10,10,11,0.34)" : "rgba(17,17,17,0.22)"
        });
      }
      const f0 = project(x0, -15, 64);
      const f1 = project(x1, -15, 64);
      const f2 = project(x1, thick1 - 15, 64);
      const f3 = project(x0, thick0 - 15, 64);
      quads.push({
        pts: [f0, f1, f2, f3],
        z: (f0.z + f1.z + f2.z + f3.z) * 0.25 - 4,
        fill: fieldColor(Math.min(1, val + 0.07)),
        stroke: "rgba(255,255,255,0.42)"
      });
    }

    for (let rx = -150; rx <= 150; rx += 75) {
      ctx.beginPath();
      for (let k = 0; k <= 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        const p = project(rx, 86 * Math.sin(a) + 8, 96 * Math.cos(a));
        if (k === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = pal.hairline;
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
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }

    ctx.fillStyle = pal.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.fillText("SPECIMEN 03 / CFRP 64-TO-16 PLY SPAR · KAMAL-SOUROUR EXOTHERM", 16, h - 14);
  }

  // =========================================================================
  // 2. PROBEABLE 2D OPTICAL METROLOGY CROSS-SECTION CANVAS (SECTION 2)
  // =========================================================================
  function evaluate2DPoint(nx, ny, metrics, mode) {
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
    if (ny < 0.14 && (Math.abs(ax - 0.16) < 0.035 || Math.abs(ax - 0.40) < 0.03)) return false;
    if (ny < 0.30) return ax <= outerW;
    return ax <= outerW && ax >= innerW;
  }

  function renderField2D(canvas, metrics, mode, probe, shoulderScale) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const pal = palette();
    drawStudioBackdrop(ctx, w, h, pal, false);

    const padX = 52, padY = 30;
    const gw = w - padX * 2;
    const gh = h - padY * 2 - 6;

    // Symmetry centerline datum (CL)
    ctx.strokeStyle = pal.hairline;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padX + gw * 0.5, 14);
    ctx.lineTo(padX + gw * 0.5, h - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // High-resolution smooth field contour
    const cols = 92, rows = 60;
    const cw = gw / cols, ch = gh / rows;

    for (let r = 0; r < rows; r++) {
      const ny = (r + 0.5) / rows;
      for (let c = 0; c < cols; c++) {
        const nx = ((c + 0.5) / cols) * 2 - 1;
        if (!isInsideTireSection(nx, ny, shoulderScale || 0.92)) continue;
        const sample = evaluate2DPoint(nx, ny, metrics, mode);
        ctx.fillStyle = fieldColor(sample.norm);
        ctx.fillRect(padX + c * cw, padY + r * ch, cw + 0.75, ch + 0.75);
      }
    }

    // Steel belt structural ply line
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padX + gw * 0.22, padY + gh * 0.25);
    ctx.quadraticCurveTo(padX + gw * 0.5, padY + gh * 0.21, padX + gw * 0.78, padY + gh * 0.25);
    ctx.stroke();
    ctx.setLineDash([]);

    // Clean engraved zone callouts with crisp plate backing
    function drawZoneLabel(text, lx, ly) {
      ctx.font = "600 10.5px sans-serif";
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = pal.isDark ? "rgba(13,13,14,0.82)" : "rgba(255,255,255,0.86)";
      ctx.fillRect(lx - 4, ly - 10, tw + 8, 14);
      ctx.strokeStyle = pal.hairline;
      ctx.lineWidth = 0.75;
      ctx.strokeRect(lx - 4, ly - 10, tw + 8, 14);
      ctx.fillStyle = pal.ink;
      ctx.fillText(text, lx, ly + 1);
    }

    drawZoneLabel("胎冠 TREAD", padX + gw * 0.38, padY + 4);
    drawZoneLabel("胎肩核心", padX + gw * 0.74, padY + gh * 0.29);
    drawZoneLabel("钢丝带束层", padX + gw * 0.37, padY + gh * 0.43);
    drawZoneLabel("胎侧", padX - 24, padY + gh * 0.60);
    drawZoneLabel("胎圈", padX + gw * 0.14, padY + gh * 0.90);

    // Millimeter scale readout bottom-left (zero crowding with crown label)
    ctx.fillStyle = pal.muted;
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.fillText("SECTION 245/45 R19 · SCALE mm", 14, h - 10);

    // Zeiss optical crosshair reticle
    const px = padX + ((probe.nx + 1) * 0.5) * gw;
    const py = padY + probe.ny * gh;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, padY); ctx.lineTo(px, padY + gh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padX, py); ctx.lineTo(padX + gw, py); ctx.stroke();
    ctx.setLineDash([]);

    // Outer target ring + Red Dot center pinpoint
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    const mmX = Math.round(probe.nx * 122);
    const mmY = Math.round(probe.ny * 110);
    const tagX = px > w * 0.68 ? px - 86 : px + 12;
    const tagY = py < 46 ? py + 18 : py - 10;
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    const coordText = `X${mmX >= 0 ? "+" : ""}${mmX} Y${mmY}`;
    const ctw = ctx.measureText(coordText).width;
    ctx.fillStyle = pal.ink;
    ctx.fillRect(tagX - 4, tagY - 10, ctw + 8, 14);
    ctx.fillStyle = pal.elevated;
    ctx.fillText(coordText, tagX, tagY);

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
      gridSvg += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="${i === 0 ? pal.border : pal.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" fill="${pal.muted}" font-size="10.5" font-family="monospace">${config.yFmt ? config.yFmt(val) : Math.round(val)}</text>`;
    }

    for (let i = 0; i <= 4; i++) {
      const idx = Math.round((xs.length - 1) * (i / 4));
      const x = sx(xs[idx]);
      gridSvg += `<line x1="${x}" y1="${pad.t + ph}" x2="${x}" y2="${pad.t + ph + 4}" stroke="${pal.border}" stroke-width="1"/>`;
      gridSvg += `<text x="${x}" y="${H - 10}" text-anchor="middle" fill="${pal.muted}" font-size="10.5" font-family="monospace">${config.xFmt ? config.xFmt(xs[idx]) : xs[idx]}</text>`;
    }

    let threshSvg = "";
    if (config.threshold != null) {
      const ty = sy(config.threshold.value);
      threshSvg = `
        <line x1="${pad.l}" y1="${ty}" x2="${W - pad.r}" y2="${ty}" stroke="${pal.fail}" stroke-width="1.2" stroke-dasharray="4 3"/>
        <text x="${pad.l + 6}" y="${ty - 5}" fill="${pal.fail}" font-size="10.5" font-weight="600">${config.threshold.label}</text>
      `;
    }

    let activeXSvg = "";
    if (config.activeIndex != null && xs[config.activeIndex] !== undefined) {
      const ax = sx(xs[config.activeIndex]);
      activeXSvg = `<line x1="${ax}" y1="${pad.t}" x2="${ax}" y2="${pad.t + ph}" stroke="${pal.accent}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
    }

    let pathsSvg = "";
    const endPositions = [];
    config.series.forEach((ser) => {
      const d = ser.values.map((v, i) => `${i === 0 ? "M" : "L"}${sx(xs[i]).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      pathsSvg += `<path d="${d}" fill="none" stroke="${ser.color}" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" ${ser.dashed ? 'stroke-dasharray="5 3"' : ""}/>`;

      const hiIdx = config.activeIndex != null ? config.activeIndex : ser.values.length - 1;
      const hx = sx(xs[hiIdx]);
      const hy = sy(ser.values[hiIdx]);
      pathsSvg += `<circle cx="${hx}" cy="${hy}" r="4" fill="${ser.color}" stroke="${pal.elevated}" stroke-width="2"/>`;

      let ly = sy(ser.values[ser.values.length - 1]) + 4;
      endPositions.forEach((prevY) => {
        if (Math.abs(ly - prevY) < 14) ly = prevY + (ly >= prevY ? 14 : -14);
      });
      endPositions.push(ly);
      const lastVal = ser.values[ser.values.length - 1];
      pathsSvg += `<text x="${W - pad.r + 7}" y="${ly}" fill="${pal.ink}" font-size="10.8" font-weight="600" font-family="monospace">${config.valFmt ? config.valFmt(lastVal) : lastVal}</text>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${config.ariaLabel || "趋势图"}">
        ${gridSvg}
        ${threshSvg}
        ${activeXSvg}
        ${pathsSvg}
        <line class="hover-line" x1="0" y1="${pad.t}" x2="0" y2="${pad.t + ph}" stroke="${pal.ink}" stroke-width="1" stroke-dasharray="2 2" visibility="hidden"/>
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
        `<div><span style="display:inline-block;width:8px;height:8px;border-radius:1px;background:${s.color};margin-right:6px"></span>${s.name}: <strong class="mono">${config.valFmt ? config.valFmt(s.values[idx]) : s.values[idx]}</strong></div>`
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
  // 4. INTERACTIVE GLOBAL FACTORY TRANSFER ARC MAP (ARCHIVED CLONER MODULE)
  // =========================================================================
  function renderTransferMap(container, clonerData, activeId, onSelect) {
    const pal = palette();
    const mother = clonerData.mother_plant;
    const W = 540, H = 300;
    const mx = (mother.x / 100) * W;
    const my = (mother.y / 100) * H;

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
        arcs += `<path d="M${mx},${my} Q${cx},${cy} ${tx},${ty}" fill="none" stroke="${isAct ? pal.s2 : pal.s1}" stroke-width="${isAct ? 2.2 : 1.3}" stroke-dasharray="${isAct ? "none" : "5 4"}" opacity="${isAct ? 1 : 0.65}"/>`;
      }
      nodes += `
        <g class="map-node" data-plant="${t.id}" style="cursor:pointer" tabindex="0" role="button" aria-label="${t.name}">
          <circle cx="${tx}" cy="${ty}" r="${isAct ? 12 : 8}" fill="${isAct ? pal.s2 : pal.s1}" opacity="0.18"/>
          <circle cx="${tx}" cy="${ty}" r="${isAct ? 6 : 4.5}" fill="${isAct ? pal.s2 : pal.s1}" stroke="${pal.elevated}" stroke-width="2"/>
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
        <circle cx="${mx}" cy="${my}" r="14" fill="${pal.s3}" opacity="0.16"/>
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
  // 5. BENCHMARK SINGLE-AXIS BAR & QUADRANT CHARTS (SECTION 5/6)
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
      grid += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" fill="${pal.muted}" font-size="10.5" font-family="monospace">${config.yFmt ? config.yFmt(val) : Math.round(val)}</text>`;
    }

    const nGroups = config.categories.length;
    const nSeries = config.series.length;
    const groupW = pw / nGroups;
    const barGap = 4;
    const barW = Math.min(32, (groupW * 0.62 - barGap * (nSeries - 1)) / nSeries);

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
        // Precision CNC milled 1.5px top corner anchored flat to baseline
        const r = Math.min(1.5, bh);
        const path = `M${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${pad.t + ph} L${x},${pad.t + ph} Z`;
        bars += `
          <g class="bar-hit" data-gi="${gi}" data-si="${si}" style="cursor:pointer">
            <path d="${path}" fill="${ser.color}"/>
            <text x="${x + barW * 0.5}" y="${y - 6}" text-anchor="middle" fill="${pal.ink}" font-size="10.8" font-weight="600" font-family="monospace">${config.valFmt ? config.valFmt(val) : val}</text>
          </g>
        `;
      });

      bars += `<text x="${gx}" y="${H - 20}" text-anchor="middle" fill="${pal.sub}" font-size="11.8">${cat}</text>`;
    });

    container.innerHTML = `
      <div class="svg-chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${config.title}">
          ${grid}
          <line x1="${pad.l}" y1="${pad.t + ph}" x2="${W - pad.r}" y2="${pad.t + ph}" stroke="${pal.border}" stroke-width="1.2"/>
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
          <div style="margin-top:4px;opacity:0.78">${config.notes ? config.notes[gi] : ""}</div>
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
          ${isOurs ? `<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 2"/>` : ""}
          <circle cx="${cx}" cy="${cy}" r="${isOurs ? 8 : 6}" fill="${col}" stroke="${pal.elevated}" stroke-width="2"/>
          <text x="${cx + (pt.x > 72 ? -13 : 12)}" y="${cy + 4}" text-anchor="${pt.x > 72 ? "end" : "start"}" fill="${pal.ink}" font-size="${isOurs ? 12.8 : 11.8}" font-weight="${isOurs ? "700" : "500"}">${pt.name}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <div class="svg-chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${quadrantData.title}">
          <rect x="${midX}" y="${pad.t}" width="${W - pad.r - midX}" height="${midY - pad.t}" fill="${pal.s2}" opacity="0.05"/>
          <line x1="${midX}" y1="${pad.t}" x2="${midX}" y2="${pad.t + ph}" stroke="${pal.border}" stroke-dasharray="4 4"/>
          <line x1="${pad.l}" y1="${midY}" x2="${W - pad.r}" y2="${midY}" stroke="${pal.border}" stroke-dasharray="4 4"/>
          <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="none" stroke="${pal.border}" stroke-width="1.2"/>
          <text x="${W - pad.r - 8}" y="${pad.t + 18}" text-anchor="end" fill="${pal.sub}" font-size="11" font-weight="600">物理原生 + 产线直达闭环区</text>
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
