/* YieldForge 工枢 — Red Dot Metrology 3D Multi-Physics Canvas, 2D Field Probe, and CVD-Safe SVG Charts */
(function (global) {
  "use strict";

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function palette() {
    const isDark = false;
    return {
      isDark,
      s1: cssVar("--series-1", "#d9261c"),
      s2: cssVar("--series-2", "#222222"),
      s3: cssVar("--series-3", "#1b6e4a"),
      s4: cssVar("--series-4", "#a66300"),
      s5: cssVar("--series-5", "#6e6a63"),
      accent: cssVar("--accent-primary", "#d9261c"),
      pass: cssVar("--status-pass", "#1b6e4a"),
      warn: cssVar("--status-warn", "#9a5b00"),
      fail: cssVar("--status-fail", "#c8231a"),
      ink: cssVar("--ink-primary", "#141414"),
      sub: cssVar("--ink-secondary", "#42403c"),
      muted: cssVar("--ink-muted", "#706d67"),
      voidBg: cssVar("--bg-void", "#eeece7"),
      surface: cssVar("--bg-surface", "#f7f6f2"),
      elevated: cssVar("--bg-elevated", "#ffffff"),
      inset: cssVar("--bg-inset", "#e5e2db"),
      grid: cssVar("--grid-line", "rgba(20,20,20,0.08)"),
      border: cssVar("--border-strong", "rgba(20,20,20,0.28)"),
      hairline: "rgba(20,20,20,0.16)"
    };
  }

  // Red Dot Metrology Thermal Ramp (Carbon Graphite -> Warm Stone -> Amber Ochre -> Red Dot Vermilion)
  function fieldColor(t, shade = 1.0) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [36, 36, 36]],
      [0.36, [112, 108, 100]],
      [0.68, [198, 134, 24]],
      [1.00, [217, 38, 28]]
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
    const isTire = state.domain === "tire";
    drawStudioBackdrop(ctx, w, h, pal, !isTire);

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
      const fov = 590;
      const dist = 430;
      const scale = fov / (dist + z2);
      return {
        sx: w * 0.48 + x1 * scale,
        sy: h * 0.49 - y2 * scale,
        z: z2,
        scale,
        vx: x1,
        vy: y2
      };
    }

    if (isTire) {
      return drawTire3DCutaway(ctx, w, h, project, sliceDeg, layer, state.activeHotspotId, pal, state.tireMesh, yaw, pitch);
    } else if (domain === "battery") {
      drawBatteryOven3D(ctx, w, h, project, sliceDeg, layer, state.time, pal);
      return null;
    } else {
      drawAutoclave3D(ctx, w, h, project, sliceDeg, layer, state.time, pal);
      return null;
    }
  }

  function blendRgb(cA, cB, t, shade = 1.0) {
    const u = Math.max(0, Math.min(1, t));
    const r = Math.min(255, Math.max(0, Math.round((cA[0] + (cB[0] - cA[0]) * u) * shade)));
    const g = Math.min(255, Math.max(0, Math.round((cA[1] + (cB[1] - cA[1]) * u) * shade)));
    const b = Math.min(255, Math.max(0, Math.round((cA[2] + (cB[2] - cA[2]) * u) * shade)));
    return `rgb(${r},${g},${b})`;
  }

  function fieldRgb(t) {
    const x = Math.max(0, Math.min(1, t));
    const stops = [
      [0.00, [36, 36, 36]],
      [0.36, [112, 108, 100]],
      [0.68, [198, 134, 24]],
      [1.00, [217, 38, 28]]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (x >= t0 && x <= t1) {
        const u = (x - t0) / (t1 - t0);
        return [
          c0[0] + (c1[0] - c0[0]) * u,
          c0[1] + (c1[1] - c0[1]) * u,
          c0[2] + (c1[2] - c0[2]) * u
        ];
      }
    }
    return [217, 56, 30];
  }

  function decodeU8Packed(packed) {
    const [lo, hi, b64] = packed;
    const bin = atob(b64);
    const n = bin.length;
    const out = new Float32Array(n);
    const span = (hi - lo) / 255.0;
    for (let i = 0; i < n; i++) {
      out[i] = lo + bin.charCodeAt(i) * span;
    }
    return out;
  }

  function ensureDecodedTireMesh(mesh) {
    if (mesh._dec) return mesh._dec;
    mesh._dec = {
      temp: decodeU8Packed(mesh.temp_u8),
      ux: decodeU8Packed(mesh.ux_u8),
      uy: decodeU8Packed(mesh.uy_u8),
      uz: decodeU8Packed(mesh.uz_u8),
      umag: decodeU8Packed(mesh.umag_u8),
      vm: decodeU8Packed(mesh.vm_u8),
      shear: decodeU8Packed(mesh.shear_u8),
      dflux: decodeU8Packed(mesh.dflux_u8)
    };
    return mesh._dec;
  }

  function drawTire3DCutaway(ctx, w, h, project, sliceDeg, layer, activeHotspot, pal, tireMesh, yaw, pitch) {
    // Wait gracefully if real 3D FEM mesh JSON is still loading
    if (!tireMesh || !tireMesh.cs_x || !tireMesh.temp_u8) {
      ctx.fillStyle = pal.muted;
      ctx.font = "12px 'Times New Roman', 'Songti SC', 'SimSun', serif";
      ctx.fillText("LOADING FULL-360° 3D SRI-C3D8 FEM SOLUTION (SPEC_03_EV_20 · 255/45 R20)...", 18, h - 18);
      return null;
    }

    const dec = ensureDecodedTireMesh(tireMesh);
    const R_out = tireMesh.R_mm || 368.8;
    const R_rim = tireMesh.R_rim_mm || 254.0;
    const N_sec = tireMesh.N_sec;
    const nx = tireMesh.nx;
    const ny = tireMesh.ny;
    const n_cs = ny * nx;
    const n_q = (ny - 1) * (nx - 1);
    const csX = tireMesh.cs_x;
    const csR = tireMesh.cs_r;
    const csZone = tireMesh.cs_zone;
    const ranges = tireMesh.ranges;

    const scaleMm = Math.min(w * 0.278, h * 0.348) / R_out * 0.90;
    const yShift = 8;
    const defScale = 1.65; // visualizes exact solved 3D contact flattening (-11.10 mm)

    // Cutaway geometry: bottom contact patch (theta = 0) ALWAYS stays intact.
    // Open cutaway wedge sits at upper-left-front (-126 deg) facing the 3/4 camera.
    const clampedSlice = Math.max(110, Math.min(360, sliceDeg));
    const isFull360 = clampedSlice >= 358;
    const gapCenter = -2.20;
    const gapHalf = isFull360 ? 0 : ((360 - clampedSlice) * Math.PI) / 360;
    const thetaStart = isFull360 ? 0 : gapCenter + gapHalf;
    const thetaSpan = isFull360 ? Math.PI * 2 : (clampedSlice * Math.PI) / 180;
    const thetaEnd = thetaStart + thetaSpan;
    const nRenderSec = isFull360 ? N_sec : Math.max(18, Math.round((clampedSlice / 360) * N_sec));

    // Exact periodic index interpolation into the solved 32-sector full-360° 3D FEM solution
    function secInterp(th) {
      const twoPi = Math.PI * 2;
      const wrapped = ((th % twoPi) + twoPi) % twoPi;
      const sf = (wrapped / twoPi) * N_sec;
      const s0 = Math.floor(sf) % N_sec;
      const s1 = (s0 + 1) % N_sec;
      return [s0, s1, sf - Math.floor(sf)];
    }

    function sampleNodeField(arr, iy, col, th) {
      const [s0, s1, f] = secInterp(th);
      const local = iy * nx + col;
      return arr[s0 * n_cs + local] * (1 - f) + arr[s1 * n_cs + local] * f;
    }

    function sampleElemField(arr, iy, col, th) {
      const [s0, s1, f] = secInterp(th);
      const local = iy * (nx - 1) + col;
      return arr[s0 * n_q + local] * (1 - f) + arr[s1 * n_q + local] * f;
    }

    // Perceptually balanced engineering contour scale (resolves multi-material steel belt + rubber range cleanly)
    function normalizeField(rawVal, lyr) {
      if (lyr === "thermal") {
        const [lo, hi] = ranges.thermal;
        const n = Math.max(0, Math.min(1, (rawVal - lo) / Math.max(1e-6, hi - lo)));
        return Math.pow(n, 0.62);
      }
      if (lyr === "stress") {
        const hi = ranges.stress[1];
        return Math.max(0, Math.min(1, Math.log1p(Math.max(0, rawVal) / 0.04) / Math.log1p(Math.max(0.2, hi) / 0.04)));
      }
      if (lyr === "strain") {
        const hi = ranges.strain[1];
        return Math.max(0, Math.min(1, Math.log1p(Math.max(0, rawVal) / 0.35) / Math.log1p(Math.max(1.0, hi) / 0.35)));
      }
      const hi = ranges.dflux[1];
      return Math.max(0, Math.min(1, Math.log1p(Math.max(0, rawVal) / 14.0) / Math.log1p(Math.max(50.0, hi) / 14.0)));
    }

    // 100% REAL PDE-SOLVED ELEMENT/NODAL FIELD READOUT (ZERO HARDCODED FORMULAS)
    function realElemNorm(iy, col, th) {
      if (layer === "thermal") {
        const tAvg = 0.25 * (
          sampleNodeField(dec.temp, iy, col, th) +
          sampleNodeField(dec.temp, iy, col + 1, th) +
          sampleNodeField(dec.temp, iy + 1, col + 1, th) +
          sampleNodeField(dec.temp, iy + 1, col, th)
        );
        return normalizeField(tAvg, "thermal");
      }
      if (layer === "stress") {
        return normalizeField(sampleElemField(dec.vm, iy, col, th), "stress");
      }
      if (layer === "strain") {
        return normalizeField(sampleElemField(dec.shear, iy, col, th), "strain");
      }
      return normalizeField(sampleElemField(dec.dflux, iy, col, th), "dflux");
    }

    // World point for any solved 3D C3D8 node (iy, col) at angle th using EXACT solved 3D (ux, uy, uz)
    function femNodeWorld(iy, col, th, radialReliefMm = 0) {
      const local = iy * nx + col;
      const r0 = csR[local] + radialReliefMm;
      const z0 = csX[local];
      const ux = sampleNodeField(dec.ux, iy, col, th);
      const uy = sampleNodeField(dec.uy, iy, col, th);
      const uz = sampleNodeField(dec.uz, iy, col, th);
      return [
        (r0 * Math.sin(th) + defScale * ux) * scaleMm,
        (-r0 * Math.cos(th) + defScale * uy) * scaleMm + yShift,
        (z0 + defScale * uz) * scaleMm
      ];
    }

    // Seamless lower sidewall profile from 20" bead seat (u=0, r=R_rim) up to FEM sidewall junction (u=1)
    function sidewallPointWorld(side, u, isInner, th) {
      const colEdge = side < 0 ? 0 : nx - 1;
      const rowEdge = isInner ? 0 : ny - 1;
      const local = rowEdge * nx + colEdge;
      const rTop = csR[local];
      const xTop = csX[local];
      const uxTop = sampleNodeField(dec.ux, rowEdge, colEdge, th);
      const uyTop = sampleNodeField(dec.uy, rowEdge, colEdge, th);
      const uzTop = sampleNodeField(dec.uz, rowEdge, colEdge, th);
      const rBot = isInner ? R_rim + 2.5 : R_rim;
      const xBot = side * (isInner ? 94.0 : 105.5);

      const r = rBot + (rTop - rBot) * u;
      const belly = Math.sin(u * Math.PI);
      const kerbRib = !isInner ? 4.2 * Math.exp(-Math.pow((u - 0.14) / 0.065, 2)) : 0;
      // Sidewall bulge driven directly by solved 3D vertical contact flattening at the crown!
      const crownUy = Math.max(0, sampleNodeField(dec.uy, ny - 1, Math.floor(nx / 2), th));
      const loadBulge = (crownUy / 11.1) * (isInner ? 2.4 : 4.8) * belly;
      const xMag = Math.abs(xBot) + (Math.abs(xTop) - Math.abs(xBot)) * Math.pow(u, 0.72) + (isInner ? 8.5 : 13.5) * belly + kerbRib + loadBulge;
      const x = side * xMag;
      return [
        (r * Math.sin(th) + defScale * u * uxTop) * scaleMm,
        (-r * Math.cos(th) + defScale * u * uyTop) * scaleMm + yShift,
        (x + defScale * u * uzTop) * scaleMm
      ];
    }

    function rimPointWorld(rMm, zMm, th) {
      return [
        rMm * Math.sin(th) * scaleMm,
        -rMm * Math.cos(th) * scaleMm + yShift,
        zMm * scaleMm
      ];
    }

    const lightDir = [-0.40, 0.68, -0.61];
    function quadShade(p0, p1, p2, minS = 0.56, maxS = 1.15) {
      const ax = p1.vx - p0.vx, ay = p1.vy - p0.vy, az = p1.z - p0.z;
      const bx = p2.vx - p0.vx, by = p2.vy - p0.vy, bz = p2.z - p0.z;
      let nxv = ay * bz - az * by;
      let nyv = az * bx - ax * bz;
      let nzv = ax * by - ay * bx;
      const len = Math.hypot(nxv, nyv, nzv) || 1;
      nxv /= len; nyv /= len; nzv /= len;
      const ndl = Math.abs(nxv * lightDir[0] + nyv * lightDir[1] + nzv * lightDir[2]);
      return minS + (maxS - minS) * (0.28 + 0.72 * ndl);
    }

    // -----------------------------------------------------------------------
    // A. PERSPECTIVE ROAD CONTACT DATUM PLANE (aligned to exact solved bottom contact Y!)
    // -----------------------------------------------------------------------
    const midCol = Math.floor(nx / 2);
    const botPt = femNodeWorld(ny - 1, midCol, 0, 0);
    const yRoad = botPt[1] - 1.2;
    const roadA = project(-175, yRoad, -110);
    const roadB = project(175, yRoad, -110);
    const roadC = project(175, yRoad, 110);
    const roadD = project(-175, yRoad, 110);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(roadA.sx, roadA.sy);
    ctx.lineTo(roadB.sx, roadB.sy);
    ctx.lineTo(roadC.sx, roadC.sy);
    ctx.lineTo(roadD.sx, roadD.sy);
    ctx.closePath();
    ctx.fillStyle = pal.isDark ? "rgba(242,242,239,0.025)" : "rgba(17,17,17,0.032)";
    ctx.fill();
    ctx.strokeStyle = pal.hairline;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.strokeStyle = pal.isDark ? "rgba(242,242,239,0.055)" : "rgba(17,17,17,0.065)";
    ctx.lineWidth = 0.75;
    for (let gx = -120; gx <= 120; gx += 40) {
      const g0 = project(gx, yRoad, -110);
      const g1 = project(gx, yRoad, 110);
      ctx.beginPath();
      ctx.moveTo(g0.sx, g0.sy);
      ctx.lineTo(g1.sx, g1.sy);
      ctx.stroke();
    }

    const fpL = 59.2 * scaleMm;
    const fpW = 102 * scaleMm;
    const fp0 = project(-fpL, yRoad + 0.4, -fpW);
    const fp1 = project(fpL, yRoad + 0.4, -fpW);
    const fp2 = project(fpL, yRoad + 0.4, fpW);
    const fp3 = project(-fpL, yRoad + 0.4, fpW);
    ctx.beginPath();
    ctx.moveTo(fp0.sx, fp0.sy);
    ctx.lineTo(fp1.sx, fp1.sy);
    ctx.lineTo(fp2.sx, fp2.sy);
    ctx.lineTo(fp3.sx, fp3.sy);
    ctx.closePath();
    ctx.fillStyle = pal.isDark ? "rgba(0,0,0,0.58)" : "rgba(17,17,17,0.16)";
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // -----------------------------------------------------------------------
    // B. COLLECT ALL 3D POLYGONS (REAL 3D FEM TIRE + 20" RIM + CUTAWAY)
    // -----------------------------------------------------------------------
    const polys = [];
    const rubberRgb = pal.isDark ? [29, 31, 37] : [42, 45, 52];
    const grooveRgb = pal.isDark ? [14, 15, 19] : [25, 27, 33];
    const rimMetalLight = pal.isDark ? [136, 144, 156] : [182, 188, 196];
    const rimMetalDark = pal.isDark ? [54, 58, 66] : [92, 98, 108];

    function pushPoly(pts, fill, stroke, lw, zBias = 0) {
      let zSum = 0;
      for (let i = 0; i < pts.length; i++) zSum += pts[i].z;
      polys.push({ pts, z: zSum / pts.length + zBias, fill, stroke, lw });
    }

    // 1) COMPLETE 20-INCH MACHINED EV ALLOY WHEEL (R_rim = 254 mm, full 360°)
    const rimSegs = 32;
    const rBarrel = 238.0;
    const rFlange = 258.0;
    const zBarrel = 101.0;
    for (let i = 0; i < rimSegs; i++) {
      const a0 = (i / rimSegs) * Math.PI * 2;
      const a1 = ((i + 1) / rimSegs) * Math.PI * 2;
      for (let az = 0; az < 2; az++) {
        const z0 = az === 0 ? -zBarrel : 0;
        const z1 = az === 0 ? 0 : zBarrel;
        const p0 = project(...rimPointWorld(rBarrel, z0, a0));
        const p1 = project(...rimPointWorld(rBarrel, z0, a1));
        const p2 = project(...rimPointWorld(rBarrel, z1, a1));
        const p3 = project(...rimPointWorld(rBarrel, z1, a0));
        const sh = quadShade(p0, p1, p2, 0.55, 1.18);
        pushPoly([p0, p1, p2, p3], blendRgb(rimMetalDark, rimMetalLight, 0.45, sh), "rgba(255,255,255,0.08)", 0.4);
      }
      [-1, 1].forEach((side) => {
        const zLip = side * (zBarrel + 3.5);
        const p0 = project(...rimPointWorld(rBarrel, zLip, a0));
        const p1 = project(...rimPointWorld(rBarrel, zLip, a1));
        const p2 = project(...rimPointWorld(rFlange, zLip, a1));
        const p3 = project(...rimPointWorld(rFlange, zLip, a0));
        const sh = quadShade(p0, p1, p2, 0.68, 1.24);
        pushPoly(
          [p0, p1, p2, p3],
          blendRgb(rimMetalDark, rimMetalLight, side < 0 ? 0.88 : 0.62, sh),
          pal.isDark ? "rgba(242,242,239,0.22)" : "rgba(17,17,17,0.20)",
          0.55
        );
      });
    }

    const rotorSegs = 16;
    const zRotor = -22.0;
    for (let i = 0; i < rotorSegs; i++) {
      const a0 = (i / rotorSegs) * Math.PI * 2;
      const a1 = ((i + 1) / rotorSegs) * Math.PI * 2;
      const p0 = project(...rimPointWorld(66, zRotor, a0));
      const p1 = project(...rimPointWorld(176, zRotor, a0));
      const p2 = project(...rimPointWorld(176, zRotor, a1));
      const p3 = project(...rimPointWorld(66, zRotor, a1));
      const sh = quadShade(p0, p1, p2, 0.62, 1.04);
      const isCaliper = i === 1 || i === 2;
      const rotorCol = isCaliper
        ? (pal.isDark ? "rgba(217,56,30,0.82)" : "rgba(204,48,24,0.88)")
        : blendRgb([66, 70, 78], [134, 140, 150], (i % 2) * 0.25 + 0.35, sh);
      pushPoly([p0, p1, p2, p3], rotorCol, "rgba(0,0,0,0.18)", 0.45);
    }

    const nSpokes = 5;
    const zSpokeFace = -90.0;
    const zSpokeBack = -76.0;
    const spokeRings = [54, 114, 178, 240];
    for (let s = 0; s < nSpokes; s++) {
      const baseA = (s / nSpokes) * Math.PI * 2 + 0.32;
      [-1, 1].forEach((arm) => {
        for (let rIdx = 0; rIdx < spokeRings.length - 1; rIdx++) {
          const r0 = spokeRings[rIdx];
          const r1 = spokeRings[rIdx + 1];
          const t0 = rIdx / (spokeRings.length - 1);
          const t1 = (rIdx + 1) / (spokeRings.length - 1);
          const spread0 = arm * (0.045 + 0.145 * t0);
          const spread1 = arm * (0.045 + 0.145 * t1);
          const halfW0 = 0.072 - 0.022 * t0;
          const halfW1 = 0.072 - 0.022 * t1;
          const z0 = zSpokeFace + 7 * (1 - t0);
          const z1 = zSpokeFace + 7 * (1 - t1);

          const f0 = project(...rimPointWorld(r0, z0, baseA + spread0 - halfW0));
          const f1 = project(...rimPointWorld(r1, z1, baseA + spread1 - halfW1));
          const f2 = project(...rimPointWorld(r1, z1, baseA + spread1 + halfW1));
          const f3 = project(...rimPointWorld(r0, z0, baseA + spread0 + halfW0));
          const sh = quadShade(f0, f1, f2, 0.72, 1.24);
          pushPoly(
            [f0, f1, f2, f3],
            blendRgb(rimMetalDark, rimMetalLight, 0.90, sh),
            pal.isDark ? "rgba(255,255,255,0.22)" : "rgba(17,17,17,0.28)",
            0.65
          );

          const b0 = project(...rimPointWorld(r0, zSpokeBack, baseA + spread0 + arm * halfW0));
          const b1 = project(...rimPointWorld(r1, zSpokeBack, baseA + spread1 + arm * halfW1));
          const fA = arm > 0 ? f3 : f0;
          const fB = arm > 0 ? f2 : f1;
          pushPoly([fA, fB, b1, b0], blendRgb(rimMetalDark, rimMetalLight, 0.30, sh), "rgba(0,0,0,0.22)", 0.4);
        }
      });
    }

    const hubSegs = 16;
    for (let i = 0; i < hubSegs; i++) {
      const a0 = (i / hubSegs) * Math.PI * 2;
      const a1 = ((i + 1) / hubSegs) * Math.PI * 2;
      const c0 = project(...rimPointWorld(0, zSpokeFace + 5, 0));
      const p0 = project(...rimPointWorld(56, zSpokeFace + 6, a0));
      const p1 = project(...rimPointWorld(56, zSpokeFace + 6, a1));
      const sh = quadShade(c0, p0, p1, 0.65, 1.12);
      pushPoly([c0, p0, p1], blendRgb(rimMetalDark, rimMetalLight, 0.52, sh), "rgba(0,0,0,0.12)", 0.35);
    }

    // 2) REAL 3D SRI-C3D8 + SUPG-THERMAL OUTER TREAD / SHOULDER / UPPER-SIDEWALL SHELL
    const dTh = thetaSpan / nRenderSec;
    for (let si = 0; si < nRenderSec; si++) {
      const th0 = thetaStart + si * dTh;
      const th1 = th0 + dTh;
      const thMid = 0.5 * (th0 + th1);
      const secDiscrete = secInterp(thMid)[0];

      for (let col = 0; col < nx - 1; col++) {
        const xA = csX[(ny - 1) * nx + col];
        const xB = csX[(ny - 1) * nx + (col + 1)];
        const xMid = 0.5 * (xA + xB);
        const absX = Math.abs(xMid);

        // Real CalculiX rain grooves (col ~ 9, 18 where |x| ~ 44.6 mm) & exact multi-pitch sipe indices matching K!
        const isMainGroove = absX > 38 && absX < 51;
        const isCenterSipe = absX < 5.5;
        const isSipe = !isMainGroove && !isCenterSipe && Math.abs(col - 14) <= 10 && (
          (col < 14 && (secDiscrete % 3) === 0) || (col >= 14 && ((secDiscrete + 1) % 3) === 0)
        );

        const reliefA = (!isMainGroove && !isCenterSipe && Math.abs(xA) < 103) ? (isSipe ? -1.4 : 1.8) : 0;
        const reliefB = (!isMainGroove && !isCenterSipe && Math.abs(xB) < 103) ? (isSipe ? -1.4 : 1.8) : 0;

        const p00 = project(...femNodeWorld(ny - 1, col, th0, reliefA));
        const p10 = project(...femNodeWorld(ny - 1, col, th1, reliefA));
        const p11 = project(...femNodeWorld(ny - 1, col + 1, th1, reliefB));
        const p01 = project(...femNodeWorld(ny - 1, col + 1, th0, reliefB));
        const sh = quadShade(p00, p10, p11, 0.54, 1.16);

        // Direct read from real 3D PDE solution!
        const normVal = realElemNorm(ny - 2, col, thMid);
        const fRgb = fieldRgb(normVal);

        let fillCol, strokeCol, lw;
        if (isMainGroove || isCenterSipe) {
          fillCol = blendRgb(grooveRgb, fRgb, 0.28, sh * 0.85);
          strokeCol = "rgba(0,0,0,0.42)";
          lw = 0.65;
        } else if (isSipe) {
          fillCol = blendRgb(grooveRgb, fRgb, 0.52, sh * 0.90);
          strokeCol = "rgba(0,0,0,0.34)";
          lw = 0.6;
        } else {
          const swFade = absX > 106 ? Math.min(0.42, ((absX - 106) / 19) * 0.42) : 0.04;
          fillCol = blendRgb(fRgb, rubberRgb, swFade, sh);
          strokeCol = pal.isDark ? "rgba(8,9,12,0.30)" : "rgba(17,17,17,0.18)";
          lw = 0.45;
        }
        pushPoly([p00, p10, p11, p01], fillCol, strokeCol, lw);
      }

      // Inner liner cavity shell (visible inside cutaway)
      if (!isFull360) {
        for (let col = 0; col < nx - 2; col += 2) {
          const colNext = Math.min(nx - 1, col + 2);
          const p00 = project(...femNodeWorld(0, col, th0, 0));
          const p10 = project(...femNodeWorld(0, col, th1, 0));
          const p11 = project(...femNodeWorld(0, colNext, th1, 0));
          const p01 = project(...femNodeWorld(0, colNext, th0, 0));
          const sh = quadShade(p00, p10, p11, 0.42, 0.86);
          const normVal = realElemNorm(0, Math.min(nx - 2, col), thMid);
          pushPoly([p00, p10, p11, p01], blendRgb(rubberRgb, fieldRgb(normVal), 0.40, sh), "rgba(0,0,0,0.22)", 0.35);
        }
      }

      // 3) SEAMLESS LOWER SIDEWALL & BEAD SHELL (both sides)
      const swRings = 5;
      [-1, 1].forEach((side) => {
        const edgeCol = side < 0 ? 0 : nx - 2;
        const edgeVal = realElemNorm(ny - 2, edgeCol, thMid);
        const edgeRgb = fieldRgb(edgeVal);

        for (let rk = 0; rk < swRings; rk++) {
          const u0 = rk / swRings;
          const u1 = (rk + 1) / swRings;
          const p00 = project(...sidewallPointWorld(side, u0, false, th0));
          const p10 = project(...sidewallPointWorld(side, u0, false, th1));
          const p11 = project(...sidewallPointWorld(side, u1, false, th1));
          const p01 = project(...sidewallPointWorld(side, u1, false, th0));
          const sh = quadShade(p00, p10, p11, 0.56, 1.18);

          const contourMix = rk >= 3 ? (rk === 4 ? 0.56 : 0.26) : (rk === 0 ? 0.14 : 0.08);
          const isKerbLine = rk === 1;
          pushPoly(
            [p00, p10, p11, p01],
            blendRgb(rubberRgb, edgeRgb, contourMix, sh * (isKerbLine ? 1.08 : 1.0)),
            isKerbLine
              ? (pal.isDark ? "rgba(242,242,239,0.14)" : "rgba(255,255,255,0.16)")
              : (pal.isDark ? "rgba(0,0,0,0.34)" : "rgba(17,17,17,0.16)"),
            isKerbLine ? 0.65 : 0.38
          );
        }

        if (!isFull360) {
          for (let rk = 0; rk < 3; rk++) {
            const u0 = rk / 3;
            const u1 = (rk + 1) / 3;
            const p00 = project(...sidewallPointWorld(side, u0, true, th0));
            const p10 = project(...sidewallPointWorld(side, u0, true, th1));
            const p11 = project(...sidewallPointWorld(side, u1, true, th1));
            const p01 = project(...sidewallPointWorld(side, u1, true, th0));
            const sh = quadShade(p00, p10, p11, 0.40, 0.78);
            pushPoly([p00, p10, p11, p01], blendRgb([20, 22, 26], edgeRgb, 0.20, sh), "rgba(0,0,0,0.22)", 0.3);
          }
        }
      });
    }

    // 4) EXACT 224-ELEMENT REAL 3D C3D8 CUTAWAY CROSS-SECTION END-CAPS + LOWER BEAD WIRE
    if (!isFull360) {
      [thetaStart, thetaEnd].forEach((thCap) => {
        const projNodes = new Array(n_cs);
        for (let iy = 0; iy < ny; iy++) {
          for (let col = 0; col < nx; col++) {
            projNodes[iy * nx + col] = project(...femNodeWorld(iy, col, thCap, 0));
          }
        }
        // Render ALL 224 real solved C3D8 cross-section elements directly from the 3D PDE solution!
        for (let iy = 0; iy < ny - 1; iy++) {
          for (let col = 0; col < nx - 1; col++) {
            const qi = iy * (nx - 1) + col;
            const p0 = projNodes[iy * nx + col];
            const p1 = projNodes[iy * nx + (col + 1)];
            const p2 = projNodes[(iy + 1) * nx + (col + 1)];
            const p3 = projNodes[(iy + 1) * nx + col];
            const val = realElemNorm(iy, col, thCap);
            const zId = csZone[qi];
            const isBelt = zId === 2;
            const isShoulder = zId === 3;
            const fill = fieldColor(val, isBelt ? 1.08 : 1.02);
            const stroke = isBelt
              ? "rgba(255,255,255,0.80)"
              : isShoulder
                ? "rgba(17,17,17,0.34)"
                : (pal.isDark ? "rgba(12,12,14,0.42)" : "rgba(17,17,17,0.24)");
            pushPoly([p0, p1, p2, p3], fill, stroke, isBelt ? 0.95 : 0.48, -0.6);
          }
        }

        [-1, 1].forEach((side) => {
          const edgeCol = side < 0 ? 0 : nx - 2;
          const edgeVal = realElemNorm(ny - 2, edgeCol, thCap);
          for (let rk = 0; rk < 5; rk++) {
            const u0 = rk / 5;
            const u1 = (rk + 1) / 5;
            const po0 = project(...sidewallPointWorld(side, u0, false, thCap));
            const po1 = project(...sidewallPointWorld(side, u1, false, thCap));
            const pi1 = project(...sidewallPointWorld(side, u1, true, thCap));
            const pi0 = project(...sidewallPointWorld(side, u0, true, thCap));
            const vStep = edgeVal * (0.28 + 0.65 * u0);
            const isBead = rk === 0;
            const fill = isBead
              ? (pal.isDark ? "rgb(148,154,164)" : "rgb(112,118,128)")
              : blendRgb(rubberRgb, fieldRgb(vStep), 0.55 + 0.35 * u0, 0.96);
            pushPoly(
              [po0, po1, pi1, pi0],
              fill,
              isBead ? "rgba(255,255,255,0.72)" : "rgba(17,17,17,0.34)",
              isBead ? 1.05 : 0.55,
              -0.7
            );
          }
        });
      });
    }

    polys.sort((a, b) => b.z - a.z);
    for (let i = 0; i < polys.length; i++) {
      const poly = polys[i];
      const pts = poly.pts;
      ctx.beginPath();
      ctx.moveTo(pts[0].sx, pts[0].sy);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].sx, pts[k].sy);
      ctx.closePath();
      ctx.fillStyle = poly.fill;
      ctx.fill();
      if (poly.lw > 0) {
        ctx.strokeStyle = poly.stroke;
        ctx.lineWidth = poly.lw;
        ctx.stroke();
      }
    }

    // Center hub precision red-dot datum ring & 5 lug nuts
    const hubCenter = project(...rimPointWorld(0, zSpokeFace + 4, 0));
    ctx.save();
    ctx.beginPath();
    ctx.arc(hubCenter.sx, hubCenter.sy, Math.max(4, 14 * scaleMm * hubCenter.scale), 0, Math.PI * 2);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let b = 0; b < 5; b++) {
      const ba = (b / 5) * Math.PI * 2 + 0.32;
      const bp = project(...rimPointWorld(32, zSpokeFace + 5, ba));
      ctx.beginPath();
      ctx.arc(bp.sx, bp.sy, Math.max(1.8, 4.2 * scaleMm * bp.scale), 0, Math.PI * 2);
      ctx.fillStyle = pal.isDark ? "#23252a" : "#3a3d45";
      ctx.fill();
    }
    ctx.restore();

    // -----------------------------------------------------------------------
    // C. 3D-PROJECTED ANATOMICAL HOTSPOT ANCHORS (returned for zero-clip pins)
    // -----------------------------------------------------------------------
    const cutFocus = isFull360 ? -2.25 : thetaEnd;
    const cutLower = isFull360 ? -1.45 : thetaStart;
    const anchorSpecs = {
      tread_crown: project(...femNodeWorld(ny - 1, midCol, -0.18, 0)),
      shoulder_core: project(...femNodeWorld(4, 4, cutFocus, 0)),
      belt_edge: project(...femNodeWorld(2, 5, cutLower, 0)),
      sidewall_flex: project(...sidewallPointWorld(-1, 0.56, false, 1.35)),
      bead_carcass: project(...sidewallPointWorld(-1, 0.08, false, 0.68))
    };

    Object.entries(anchorSpecs).forEach(([id, pt]) => {
      const isAct = id === activeHotspot;
      ctx.save();
      if (isAct) {
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, isAct ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = isAct ? pal.accent : (pal.isDark ? "#f2f2ef" : "#111111");
      ctx.fill();
      ctx.strokeStyle = pal.isDark ? "#0d0d0e" : "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = pal.muted;
    ctx.font = "10.5px 'Times New Roman', 'Songti SC', 'SimSun', serif";
    const cutLabel = isFull360 ? "FULL 360°" : `CUT ${Math.round(clampedSlice)}°`;
    const zoneTag = activeHotspot ? ` · ${activeHotspot.toUpperCase()}` : "";
    ctx.fillText(
      `SPEC_03_EV_20 (255/45 R20) · 3D SRI-C3D8 (${tireMesh.n_elements} EL) · ${cutLabel}${zoneTag}`,
      14,
      h - 12
    );
    if (w > 540) {
      const loadTxt = "Fz 6,850 N · 280 kPa · Uy -11.1 mm";
      const lwTxt = ctx.measureText(loadTxt).width;
      ctx.fillText(loadTxt, w - lwTxt - 14, h - 12);
    }

    return anchorSpecs;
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
    ctx.font = "11px 'Times New Roman', 'Songti SC', 'SimSun', serif";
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
    ctx.font = "11px 'Times New Roman', 'Songti SC', 'SimSun', serif";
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
    ctx.font = "10px 'Times New Roman', 'Songti SC', 'SimSun', serif";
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
    ctx.font = "600 10px 'Times New Roman', 'Songti SC', 'SimSun', serif";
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
          <text x="${W - pad.r - 8}" y="${pad.t + 18}" text-anchor="end" fill="${pal.sub}" font-size="11" font-weight="600">深机理 + 产线直接落地</text>
          <text x="${pad.l + pw * 0.5}" y="${H - 10}" text-anchor="middle" fill="${pal.sub}" font-size="12">工艺建模深度（配方联算 · 有限元仿真 · 安全约束）</text>
          <text x="16" y="${pad.t + ph * 0.5}" text-anchor="middle" fill="${pal.sub}" font-size="12" transform="rotate(-90 16 ${pad.t + ph * 0.5})">产线控制与协同落地能力</text>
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

  function renderSpec0304AttributionChart(container, attrData, viewMode) {
    if (!container || !attrData) return;
    const mode = viewMode === "gates" ? "gates" : "frontier";
    // Validated 3-slot light-mode categorical palette on #ffffff (validate_palette.js 5/5 PASS, min CVD dE=15.8)
    const C_A = "#256abf";
    const C_B = "#d95926";
    const C_C = "#0e9466";
    const INK = "#0f172a";
    const SUB = "#334155";
    const MUTED = "#64748b";
    const GRID = "#e2e8f0";
    const BASE = "#475569";

    const hBarPath = (xZero, xTip, yTop, bh, rMax) => {
      const w = Math.abs(xTip - xZero);
      if (w < 0.8) {
        return `M${xZero - 0.75},${yTop} L${xZero + 0.75},${yTop} L${xZero + 0.75},${yTop + bh} L${xZero - 0.75},${yTop + bh} Z`;
      }
      const r = Math.min(rMax, w * 0.5, bh * 0.5);
      if (xTip >= xZero) {
        return `M${xZero},${yTop} L${xTip - r},${yTop} Q${xTip},${yTop} ${xTip},${yTop + r} L${xTip},${yTop + bh - r} Q${xTip},${yTop + bh} ${xTip - r},${yTop + bh} L${xZero},${yTop + bh} Z`;
      }
      return `M${xZero},${yTop} L${xTip + r},${yTop} Q${xTip},${yTop} ${xTip},${yTop + r} L${xTip},${yTop + bh - r} Q${xTip},${yTop + bh} ${xTip + r},${yTop + bh} L${xZero},${yTop + bh} Z`;
    };

    if (mode === "frontier") {
      const fc = attrData.certified_19d_mps_frontier_census || {};
      const s03 = fc.SPEC_03_EV_20 || {};
      const s04 = fc.SPEC_04_AERO_21 || {};
      const regs = [
        { key: "full_19d_mfg_box", name: "Regime A · 全19维可制造盒 (允许≥4维饱和)", color: C_A },
        { key: "goodhart_clean_lt4sat", name: "Regime B · 非Goodhart干净域 (<4维饱和)", color: C_B },
        { key: "g3_shield_polytope", name: "Regime C · G3内点L1盾多胞体 (L1≤2.30 · 零告警)", color: C_C }
      ];
      const specGroups = [
        {
          id: "SPEC_03_EV_20",
          label: "SPEC_03_EV_20",
          sub: "20寸EV轿车 · 6,850 N · 120 km/h · d_max ≤ 27.80 m",
          data: s03
        },
        {
          id: "SPEC_04_AERO_21",
          label: "SPEC_04_AERO_21",
          sub: "21寸低风阻SUV · 8,450 N · 130 km/h · d_max ≤ 27.80 m",
          data: s04
        }
      ];

      const W = 940, H = 272;
      const pad = { l: 250, r: 162, t: 48, b: 38 };
      const pw = W - pad.l - pad.r;
      const ph = H - pad.t - pad.b;
      const xMin = -0.58, xMax = 0.24;
      const sx = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
      const xZero = sx(0);
      const xConf = sx(0.20);

      let gridSvg = `<rect x="${pad.l}" y="${pad.t}" width="${xZero - pad.l}" height="${ph}" fill="#f8fafc"/>`;
      [-0.50, -0.40, -0.30, -0.20, -0.10, 0.00, 0.10, 0.20].forEach((tk) => {
        const x = sx(tk);
        gridSvg += `<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${pad.t + ph}" stroke="${tk === 0 ? BASE : GRID}" stroke-width="${tk === 0 ? 1.3 : 1}"/>`;
        gridSvg += `<text x="${x}" y="${H - 14}" text-anchor="middle" fill="${tk === 0 ? INK : MUTED}" font-size="10.2" font-weight="${tk === 0 ? "700" : "400"}" font-family="monospace">${tk > 0 ? "+" + tk.toFixed(2) : tk.toFixed(2)} m</text>`;
      });
      gridSvg += `<line x1="${xConf}" y1="${pad.t - 6}" x2="${xConf}" y2="${pad.t + ph}" stroke="#94a3b8" stroke-width="1"/>`;
      gridSvg += `<text x="${xZero - 5}" y="${pad.t - 9}" text-anchor="end" fill="${INK}" font-size="10.2" font-weight="700" font-family="monospace">真机门限 0.00m (27.80m)</text>`;
      gridSvg += `<text x="${xConf - 4}" y="${pad.t - 9}" text-anchor="start" fill="${SUB}" font-size="10" font-family="monospace">T1裕度 +0.20m (27.60m)</text>`;
      gridSvg += `<text x="${pad.l + 8}" y="${pad.t + 13}" fill="${MUTED}" font-size="10" font-family="monospace">← 违约区 (d_ccx &gt; 27.80 m)</text>`;
      gridSvg += `<text x="${xZero + 6}" y="${pad.t + 13}" fill="${SUB}" font-size="10" font-family="monospace">8门可行区 (d_ccx ≤ 27.80 m) →</text>`;

      let legendSvg = "";
      const legX = [12, 296, 566];
      regs.forEach((rg, ri) => {
        legendSvg += `<rect x="${legX[ri]}" y="8" width="10" height="10" rx="2" fill="${rg.color}"/>`;
        legendSvg += `<text x="${legX[ri] + 15}" y="17" fill="${INK}" font-size="11">${rg.name}</text>`;
      });

      const barH = 16;
      const barGap = 4;
      const groupSpan = ph / specGroups.length;
      const hitMeta = [];
      let barsSvg = "";

      specGroups.forEach((sg, gi) => {
        const gMidY = pad.t + gi * groupSpan + groupSpan * 0.56;
        const blockH = regs.length * barH + (regs.length - 1) * barGap;
        const startY = gMidY - blockH * 0.5;
        if (gi > 0) {
          barsSvg += `<line x1="12" y1="${pad.t + gi * groupSpan}" x2="${W - 14}" y2="${pad.t + gi * groupSpan}" stroke="${GRID}" stroke-width="1"/>`;
        }
        barsSvg += `<text x="${pad.l - 12}" y="${gMidY - 5}" text-anchor="end" fill="${INK}" font-size="12" font-weight="700" font-family="monospace">${sg.label}</text>`;
        barsSvg += `<text x="${pad.l - 12}" y="${gMidY + 11}" text-anchor="end" fill="${MUTED}" font-size="10.2" font-family="monospace">${sg.sub}</text>`;

        regs.forEach((rg, ri) => {
          const rec = sg.data[rg.key] || {};
          const margin = Number(rec.certified_ccx_min_wet_signed_margin_m ?? rec.ccx_min_wet_signed_margin_m ?? 0);
          const wetM = Number(rec.certified_ccx_min_wet_given_7gates_m ?? rec.ccx_min_wet_given_7gates_m ?? 27.8);
          const n8g = rec.pooled_ccx_8gate_feasible_count ?? 0;
          const nTot = rec.pooled_ccx_solves_in_regime ?? 0;
          const wit = rec.certified_7gate_witness || rec.best_7gate_probe || {};
          const yTop = startY + ri * (barH + barGap);
          const xTip = sx(Math.max(xMin, Math.min(xMax, margin)));
          const path = hBarPath(xZero, xTip, yTop, barH, 4);
          const lblTxt = `${margin >= 0 ? "+" : ""}${margin.toFixed(3)}m (${wetM.toFixed(3)}m · ${n8g}/${nTot})`;
          const lblX = margin >= 0 ? xTip + 6 : xTip - 6;
          const anchor = margin >= 0 ? "start" : "end";
          const hitIdx = hitMeta.length;
          hitMeta.push({ sg, rg, margin, wetM, n8g, nTot, wit });
          const hitX = Math.min(xZero, xTip) - 6;
          const hitW = Math.max(36, Math.abs(xTip - xZero) + 12);
          barsSvg += `
            <g class="attr-bar-hit" data-idx="${hitIdx}" tabindex="0" role="button" aria-label="${sg.label} ${rg.name} ${lblTxt}" style="cursor:pointer;outline:none;">
              <rect x="${hitX}" y="${yTop - 4}" width="${hitW}" height="${barH + 8}" fill="transparent"/>
              <path d="${path}" fill="${rg.color}"/>
              <text x="${lblX}" y="${yTop + 11.5}" text-anchor="${anchor}" fill="${INK}" font-size="10.4" font-weight="600" font-family="monospace">${lblTxt}</text>
            </g>`;
        });
      });

      container.innerHTML = `
        <div class="svg-chart-wrap" style="position:relative;">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="SPEC_03_EV_20 与 SPEC_04_AERO_21 19维嵌套可行域湿地制动有符号裕度边界">
            ${legendSvg}
            ${gridSvg}
            <line x1="${pad.l}" y1="${pad.t + ph}" x2="${W - pad.r}" y2="${pad.t + ph}" stroke="${BASE}" stroke-width="1"/>
            ${barsSvg}
          </svg>
          <div class="chart-tooltip"></div>
        </div>`;

      const svg = container.querySelector("svg");
      const tip = container.querySelector(".chart-tooltip");
      const showTip = (idx, clientX, clientY) => {
        const m = hitMeta[idx];
        if (!m) return;
        const y8 = m.wit.ccx_y8 || {};
        const kn = m.wit.knobs || {};
        const siPhr = kn.silica_total ?? kn.silica_tot ?? "—";
        tip.innerHTML = `
          <div style="font-weight:700;margin-bottom:3px;">${m.sg.label} · ${m.rg.name}</div>
          <div class="mono">最优7门合规湿地：<strong style="font-weight:700;">${m.wetM.toFixed(3)} m</strong>（裕度 ${m.margin >= 0 ? "+" : ""}${m.margin.toFixed(3)} m · 8门通过 ${m.n8g}/${m.nTot}）</div>
          <div class="mono" style="margin-top:3px;font-size:11px;">见证点：${m.wit.source || "—"} · sat=${m.wit.sat_dims_count ?? "—"} · L1_4D=${m.wit.l1_4d_shield_norm ?? "—"} · 带束=${y8.belt_shear_pct ?? "—"}% · RRC=${y8.rrc_kgt ?? "—"}</div>
          <div class="mono" style="margin-top:2px;font-size:10.8px;opacity:0.86;">白炭黑=${siPhr}phr · 炭黑=${kn.w_cb ?? "—"}phr · 树脂=${kn.w_terpene_resin ?? "—"}phr · 转速=${kn.rotor_rpm ?? "—"}rpm</div>`;
        const rect = svg.getBoundingClientRect();
        const px = clientX !== null ? clientX - rect.left : rect.width * 0.42;
        const py = clientY !== null ? clientY - rect.top : rect.height * 0.35;
        tip.style.left = Math.max(8, Math.min(rect.width - 330, px + 14)) + "px";
        tip.style.top = Math.max(8, py - 22) + "px";
        tip.classList.add("visible");
      };
      container.querySelectorAll(".attr-bar-hit").forEach((g) => {
        const idx = Number(g.getAttribute("data-idx"));
        g.addEventListener("mousemove", (ev) => showTip(idx, ev.clientX, ev.clientY));
        g.addEventListener("mouseleave", () => tip.classList.remove("visible"));
        g.addEventListener("focus", () => showTip(idx, null, null));
        g.addEventListener("blur", () => tip.classList.remove("visible"));
      });
      return;
    }

    // mode === "gates": Track 2 closed-loop violation & Goodhart saturation rates (%) on single [0, 100%] axis
    const t2 = attrData.track2_per_spec_8gate_attribution || {};
    const a03 = (t2.SPEC_03_EV_20 || {}).arms || {};
    const a04 = (t2.SPEC_04_AERO_21 || {}).arms || {};
    const armSeries = [
      { key: "G3_v1", name: "G3_v1 · 无盾演化臂 (Regime A 角落投机)", color: C_A },
      { key: "G1", name: "G1 · CHE 默认手工基线臂", color: C_B },
      { key: "G3", name: "G3 · 内点演化臂 (Regime C 零告警)", color: C_C }
    ];
    const rows = [
      { label: "SPEC_03 · 湿地制动违约率 (>27.80m)", get: (a) => Number((a.step_gate_violation_rate || {}).wet_braking || 0) * 100, spec: a03 },
      { label: "SPEC_03 · 带束剪切违约率 (>4.40%)", get: (a) => Number((a.step_gate_violation_rate || {}).belt_shear || 0) * 100, spec: a03 },
      { label: "SPEC_03 · Goodhart ≥4维饱和率", get: (a) => Number(a.boundary_saturation_rate_ge4 || 0) * 100, spec: a03 },
      { label: "SPEC_04 · 湿地制动违约率 (>27.80m)", get: (a) => Number((a.step_gate_violation_rate || {}).wet_braking || 0) * 100, spec: a04 },
      { label: "SPEC_04 · 带束剪切违约率 (>4.65%)", get: (a) => Number((a.step_gate_violation_rate || {}).belt_shear || 0) * 100, spec: a04 },
      { label: "SPEC_04 · Goodhart ≥4维饱和率", get: (a) => Number(a.boundary_saturation_rate_ge4 || 0) * 100, spec: a04 }
    ];

    const W = 940, H = 318;
    const pad = { l: 244, r: 84, t: 38, b: 34 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const sx = (pct) => pad.l + (Math.max(0, Math.min(100, pct)) / 100) * pw;
    const xZero = sx(0);

    let legendSvg = "";
    [12, 300, 560].forEach((lx, i) => {
      legendSvg += `<rect x="${lx}" y="8" width="10" height="10" rx="2" fill="${armSeries[i].color}"/>`;
      legendSvg += `<text x="${lx + 15}" y="17" fill="${INK}" font-size="11">${armSeries[i].name}</text>`;
    });

    let gridSvg = "";
    [0, 25, 50, 75, 100].forEach((tk) => {
      const x = sx(tk);
      gridSvg += `<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${pad.t + ph}" stroke="${tk === 0 ? BASE : GRID}" stroke-width="${tk === 0 ? 1.25 : 1}"/>`;
      gridSvg += `<text x="${x}" y="${H - 12}" text-anchor="middle" fill="${tk === 0 ? INK : MUTED}" font-size="10.5" font-family="monospace">${tk}%</text>`;
    });

    const barH = 9.5;
    const barGap = 2.5;
    const rowSpan = ph / rows.length;
    const hitMeta = [];
    let barsSvg = "";

    rows.forEach((rw, ri) => {
      const rMidY = pad.t + ri * rowSpan + rowSpan * 0.5;
      const blockH = armSeries.length * barH + (armSeries.length - 1) * barGap;
      const startY = rMidY - blockH * 0.5;
      if (ri === 3) {
        barsSvg += `<line x1="12" y1="${pad.t + ri * rowSpan}" x2="${W - 14}" y2="${pad.t + ri * rowSpan}" stroke="#cbd5e1" stroke-width="1"/>`;
      }
      barsSvg += `<text x="${pad.l - 10}" y="${rMidY + 4}" text-anchor="end" fill="${INK}" font-size="11" font-family="monospace">${rw.label}</text>`;
      armSeries.forEach((as, si) => {
        const armObj = rw.spec[as.key] || {};
        const val = rw.get(armObj);
        const yTop = startY + si * (barH + barGap);
        const xTip = sx(val);
        const path = hBarPath(xZero, xTip, yTop, barH, 3);
        const hitIdx = hitMeta.length;
        hitMeta.push({ rowLabel: rw.label, armName: as.name, val, armObj });
        barsSvg += `
          <g class="attr-bar-hit" data-idx="${hitIdx}" tabindex="0" role="button" aria-label="${rw.label} ${as.name} ${val.toFixed(1)}%" style="cursor:pointer;outline:none;">
            <rect x="${xZero}" y="${yTop - 3}" width="${Math.max(36, xTip - xZero + 16)}" height="${barH + 6}" fill="transparent"/>
            <path d="${path}" fill="${as.color}"/>
            ${(si === 0 || si === 2) ? `<text x="${xTip + 5}" y="${yTop + 8}" fill="${INK}" font-size="9.8" font-weight="${si === 2 ? "700" : "500"}" font-family="monospace">${val.toFixed(1)}%</text>` : ""}
          </g>`;
      });
    });

    container.innerHTML = `
      <div class="svg-chart-wrap" style="position:relative;">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Track 2 真机闭环逐门违约率与 Goodhart 边界饱和率对比">
          ${legendSvg}
          ${gridSvg}
          <line x1="${pad.l}" y1="${pad.t + ph}" x2="${W - pad.r}" y2="${pad.t + ph}" stroke="${BASE}" stroke-width="1"/>
          ${barsSvg}
        </svg>
        <div class="chart-tooltip"></div>
      </div>`;

    const svg = container.querySelector("svg");
    const tip = container.querySelector(".chart-tooltip");
    const showTip = (idx, clientX, clientY) => {
      const m = hitMeta[idx];
      if (!m) return;
      tip.innerHTML = `
        <div style="font-weight:700;margin-bottom:3px;">${m.rowLabel}</div>
        <div class="mono">${m.armName}：<strong>${m.val.toFixed(1)}%</strong>（可行步 ${m.armObj.feasible_steps || "—"} · U_ccx=${Number(m.armObj.mean_U_ccx || 0).toFixed(4)}）</div>
        <div class="mono" style="margin-top:3px;font-size:10.8px;opacity:0.86;">唯一湿地阻断=${m.armObj.sole_wet_braking_steps || "—"} · L1_4D均值=${m.armObj.mean_l1_4d_shield_norm ?? "—"} (&gt;2.3占${((m.armObj.l1_4d_exceeds_2p3_rate || 0) * 100).toFixed(1)}%)</div>`;
      const rect = svg.getBoundingClientRect();
      const px = clientX !== null ? clientX - rect.left : rect.width * 0.42;
      const py = clientY !== null ? clientY - rect.top : rect.height * 0.35;
      tip.style.left = Math.max(8, Math.min(rect.width - 310, px + 14)) + "px";
      tip.style.top = Math.max(8, py - 22) + "px";
      tip.classList.add("visible");
    };
    container.querySelectorAll(".attr-bar-hit").forEach((g) => {
      const idx = Number(g.getAttribute("data-idx"));
      g.addEventListener("mousemove", (ev) => showTip(idx, ev.clientX, ev.clientY));
      g.addEventListener("mouseleave", () => tip.classList.remove("visible"));
      g.addEventListener("focus", () => showTip(idx, null, null));
      g.addEventListener("blur", () => tip.classList.remove("visible"));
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
    renderQuadrantChart,
    renderSpec0304AttributionChart
  };
})(window);
