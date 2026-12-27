/* VENOX · III — KIRILMA v5.0.0: 100% Procedural 60 FPS Vector Cutscene & Boot Intro Director
   Replaces all external MP4 videos & static WebP images with razor-sharp real-time
   Canvas geometry: Cold-Open Boot Intro, Act I-IV Transitions, Shattered Prism & Finale.
*/
(function (root) {
  "use strict";

  var COLORS = {
    white: "#FFFFFF",
    crimson: "#FF2E55",
    amber: "#FF7A3D",
    gold: "#FACC15",
    emerald: "#34D399",
    blue: "#38BDF8",
    indigo: "#6366F1",
    violet: "#A855F7",
    mono: "#0B0E16",
    spectrum: ["#FF2E55", "#FF7A3D", "#FACC15", "#34D399", "#38BDF8", "#6366F1", "#A855F7"]
  };
  var SPECTRUM_KEYS = ["crimson", "amber", "gold", "emerald", "blue", "indigo", "violet"];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function easeOutCubic(t) { var u = clamp(t, 0, 1); return 1 - Math.pow(1 - u, 3); }
  function easeInCubic(t) { var u = clamp(t, 0, 1); return u * u * u; }
  function easeInOutCubic(t) {
    var u = clamp(t, 0, 1);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  // Deterministic 24 triangular glass shards for the Shattered Prism cliffhanger & paywall
  var SHARDS = [];
  (function initShards() {
    for (var i = 0; i < 24; i++) {
      var ang = (i / 24) * Math.PI * 2 + (i % 3) * 0.19;
      var spd = 0.14 + ((i * 7) % 11) * 0.026;
      var sz = 0.022 + ((i * 5) % 7) * 0.007;
      var hue = i % 3 === 0 ? COLORS.crimson : (i % 3 === 1 ? COLORS.blue : COLORS.white);
      SHARDS.push({
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.04,
        rot0: (i * 1.3) % 6.28,
        vrot: (i % 2 === 0 ? 1 : -1) * (1.1 + (i % 5) * 0.45),
        sz: sz,
        aspect: 0.55 + (i % 4) * 0.18,
        hue: hue
      });
    }
  })();

  function drawLaserPolyline(ctx, pts, color, widthCore, widthGlow, alpha) {
    if (pts.length < 2 || alpha <= 0.005) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "miter";
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);

    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.24 * alpha;
    ctx.lineWidth = widthGlow;
    ctx.stroke();

    ctx.globalAlpha = 0.92 * alpha;
    ctx.lineWidth = widthCore;
    ctx.stroke();

    ctx.strokeStyle = "#FFFFFF";
    ctx.globalAlpha = 0.78 * alpha;
    ctx.lineWidth = Math.max(1.1, widthCore * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  function drawSleekSlab(ctx, x, y, w, h, borderCol, rimBoost) {
    ctx.save();
    ctx.fillStyle = COLORS.mono;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = borderCol || "rgba(255,255,255,0.52)";
    ctx.lineWidth = 1.3 + (rimBoost || 0) * 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));
    ctx.strokeStyle = "#FFFFFF";
    ctx.globalAlpha = 0.65 + (rimBoost || 0) * 0.35;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlassPrism(ctx, cx, cy, size, alpha, invertDir) {
    if (alpha <= 0.005) return null;
    var dir = invertDir ? -1 : 1;
    var topX = cx, topY = cy - size * 1.05 * dir;
    var leftX = cx - size * 1.15, leftY = cy + size * 0.72 * dir;
    var rightX = cx + size * 1.15, rightY = cy + size * 0.72 * dir;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(rightX, rightY);
    ctx.lineTo(leftX, leftY);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.042)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner optical facet lines
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(cx, cy + size * 0.72 * dir);
    ctx.moveTo(leftX, leftY);
    ctx.lineTo(cx, cy);
    ctx.moveTo(rightX, rightY);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.restore();

    return { topX: topX, topY: topY, leftX: leftX, leftY: leftY, rightX: rightX, rightY: rightY };
  }

  // SCENE 0: AAA STUDIO COLD-OPEN BOOT INTRO (3.2s -> Seamless Morph into 7-Ray Title Prism!)
  function renderBootIntro(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;
    var cy = H * 0.35;
    var size = Math.min(W * 0.165, 66);
    var calibEnd = 0.45;
    var hitT = 1.05;

    var topX = cx, topY = cy - size * 1.05;
    var leftX = cx - size * 1.15, leftY = cy + size * 0.72;
    var rightX = cx + size * 1.15, rightY = cy + size * 0.72;
    var inX = (topX + leftX) * 0.52;
    var inY = (topY + leftY) * 0.52;

    // Subtle obsidian calibration crosshairs & architectural corner brackets (0.0 - 0.45s lock-in, gentle fade after impact)
    var lockIn = easeOutCubic(clamp(t / calibEnd, 0, 1));
    var calibFade = t < hitT ? 1 : Math.max(0, 1 - (t - hitT) / 1.45);
    if (lockIn > 0.01 && calibFade > 0.01) {
      var pad = Math.min(W, H) * (0.11 - lockIn * 0.04);
      var br = 18;
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.globalAlpha = lockIn * calibFade * 0.75;
      ctx.lineWidth = 1;

      // 4 crisp corner L-brackets locking inward
      ctx.beginPath();
      ctx.moveTo(pad, pad + br); ctx.lineTo(pad, pad); ctx.lineTo(pad + br, pad);
      ctx.moveTo(W - pad - br, pad); ctx.lineTo(W - pad, pad); ctx.lineTo(W - pad, pad + br);
      ctx.moveTo(pad, H - pad - br); ctx.lineTo(pad, H - pad); ctx.lineTo(pad + br, H - pad);
      ctx.moveTo(W - pad - br, H - pad); ctx.lineTo(W - pad, H - pad); ctx.lineTo(W - pad, H - pad - br);
      ctx.stroke();

      // Ultra-fine optical crosshairs centered on the prism
      var crossLen = size * (0.55 + lockIn * 1.35);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.moveTo(cx - crossLen, cy); ctx.lineTo(cx - size * 0.28, cy);
      ctx.moveTo(cx + size * 0.28, cy); ctx.lineTo(cx + crossLen, cy);
      ctx.moveTo(cx, cy - crossLen * 0.85); ctx.lineTo(cx, cy - size * 0.28);
      ctx.moveTo(cx, cy + size * 0.28); ctx.lineTo(cx, cy + crossLen * 0.85);
      ctx.stroke();
      ctx.restore();
    }

    if (t < calibEnd) {
      // Phase 0 (0.0 - 0.45s): Quiet obsidian chamber, awaiting crystal prism silhouette breathes into focus
      drawGlassPrism(ctx, cx, cy, size, lockIn * 0.22, false);
      return;
    }

    if (t < hitT) {
      // Phase 1 (0.45 - 1.05s): Pure white photon accelerates upward from the abyss toward the dark prism
      var p = easeInCubic((t - calibEnd) / (hitT - calibEnd));
      var startY = H + 20;
      var curY = startY + (cy + size * 0.45 - startY) * p;
      var tailY = Math.min(H + 30, curY + H * (0.14 + p * 0.24));
      drawLaserPolyline(ctx, [[cx, tailY], [cx, curY]], COLORS.white, 2.4, 11, 0.96);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      stampGlow("white", cx, curY, 26, 0.95);
      ctx.restore();
      drawGlassPrism(ctx, cx, cy, size, 0.22 + p * 0.20, false);
      return;
    }

    var post = t - hitT;
    var settle = easeInOutCubic(clamp((post - 0.30) / 1.45, 0, 1));

    // Micro camera tremor right on photon impact (1.05s)
    ctx.save();
    if (post < 0.32) {
      var shake = (1 - post / 0.32) * 7.5;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // 7-Band Newton Chromatic Shockwave Rings expanding across void
    if (post < 1.55) {
      var sp = easeOutCubic(post / 1.55);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var c = 0; c < COLORS.spectrum.length; c++) {
        var r = W * (0.04 + sp * (0.74 + c * 0.045));
        ctx.strokeStyle = COLORS.spectrum[c];
        ctx.globalAlpha = (1 - sp) * 0.62;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Morphing incoming white beam from vertical bottom -> Title Screen left diagonal entry!
    var inSrcX = cx * (1 - settle) + (-10) * settle;
    var inSrcY = (H + 10) * (1 - settle) + (inY + W * 0.28) * settle;
    var entryX = cx * (1 - settle) + inX * settle;
    var entryY = (cy + size * 0.45) * (1 - settle) + inY * settle;
    drawLaserPolyline(ctx, [[inSrcX, inSrcY], [entryX, entryY]], COLORS.white, 2.0, 8.5, 0.95);

    // Internal + Outgoing Refracted ALL 7 Newton Spectrum rays igniting seamlessly into Title Screen!
    var rayReach = easeOutCubic(clamp(post / 0.85, 0, 1));
    var specCount = COLORS.spectrum.length;
    for (var ri = 0; ri < specCount; ri++) {
      var rf = ri / (specCount - 1);
      var edgeT = 0.34 + rf * 0.40;
      var outX = topX + (rightX - topX) * edgeT;
      var outY = topY + (rightY - topY) * edgeT;
      var endX = outX + (W + 14 - outX) * rayReach;
      var spreadOffset = (-0.28 + rf * 0.54) * W * rayReach;
      var endY = outY + spreadOffset;
      var isEdge = (ri === 0 || ri === 3 || ri === 6);

      drawLaserPolyline(ctx, [[entryX, entryY], [outX, outY]], COLORS.spectrum[ri], isEdge ? 1.45 : 1.15, isEdge ? 4.8 : 3.6, 0.72);
      drawLaserPolyline(ctx, [[outX, outY], [endX, endY]], COLORS.spectrum[ri], isEdge ? 1.85 : 1.45, isEdge ? 8.2 : 6.4, isEdge ? 0.92 : 0.80);
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("white", entryX, entryY, 28, 0.9);
    stampGlow("crimson", topX + (rightX - topX) * 0.36, topY + (rightY - topY) * 0.36, 17, 0.55);
    stampGlow("gold", topX + (rightX - topX) * 0.47, topY + (rightY - topY) * 0.47, 15, 0.42);
    stampGlow("emerald", topX + (rightX - topX) * 0.54, topY + (rightY - topY) * 0.54, 15, 0.42);
    stampGlow("blue", topX + (rightX - topX) * 0.61, topY + (rightY - topY) * 0.61, 16, 0.48);
    stampGlow("violet", topX + (rightX - topX) * 0.72, topY + (rightY - topY) * 0.72, 17, 0.52);
    ctx.restore();

    drawGlassPrism(ctx, cx, cy, size, 0.95, false);

    // Minimalist Studio Calibration Stamp ("VENOX · III") breathing in & fading cleanly into Title UI
    var stampAlpha = Math.sin(clamp(post / 2.05, 0, 1) * Math.PI);
    if (stampAlpha > 0.02) {
      var lineW = W * (0.12 + easeOutCubic(clamp(post / 1.25, 0, 1)) * 0.28);
      ctx.save();
      ctx.globalAlpha = stampAlpha * 0.86;
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - lineW * 0.5, H * 0.64);
      ctx.lineTo(cx + lineW * 0.5, H * 0.64);
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "500 11px Inter, 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("V E N O X   ·   I I I", cx, H * 0.62);
      ctx.restore();
    }

    if (post < 0.22) {
      ctx.fillStyle = "rgba(255,255,255," + ((1 - post / 0.22) * 0.42).toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // SCENE 1: HOOK 1 — First Refraction & Spectrum Awakening (6.8s)
  function renderHook1(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.048)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, H * 0.42, W * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    var rise = easeOutCubic(t / 1.5);
    var deflect = easeInOutCubic((t - 1.55) / 0.85);
    var prismReveal = easeInOutCubic((t - 2.75) / 1.1);
    var spectrumOpen = easeOutCubic((t - 3.45) / 1.6);

    var slabY = H * (0.20 + easeOutCubic(clamp(t / 2.2, 0, 1)) * 0.30);
    var slabW = W * 0.44;
    var slabH = W * 0.048;
    var slabX = cx - W * 0.06;
    drawSleekSlab(ctx, slabX, slabY, slabW, slabH, "rgba(255,255,255,0.55)", deflect * 0.8);

    var kneeX = cx;
    var kneeY = H * 0.88 - rise * (H * 0.88 - (slabY + slabH + W * 0.07));
    var pts = [[cx, H + 10], [kneeX, kneeY]];

    var prismX = cx - W * 0.13;
    var prismY = H * 0.34;
    var prismSize = W * 0.125;

    if (deflect > 0.01) {
      var targetX = prismX;
      var targetY = prismY + prismSize * 0.35;
      var curX = kneeX + (targetX - kneeX) * deflect;
      var curY = kneeY + (targetY - kneeY) * deflect;
      pts.push([curX, curY]);

      if (t > 1.6 && t < 2.8) {
        var rp = (t - 1.6) / 1.2;
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255," + ((1 - rp) * 0.65).toFixed(3) + ")";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(slabX, slabY + slabH, W * (0.02 + rp * 0.16), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawLaserPolyline(ctx, pts, COLORS.white, 2.5, 10, 1);
    var tip = pts[pts.length - 1];
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("white", tip[0], tip[1], 24, 0.9);
    ctx.restore();

    if (prismReveal > 0.01) {
      if (spectrumOpen > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (var s = 0; s < COLORS.spectrum.length; s++) {
          var u = (s / (COLORS.spectrum.length - 1)) - 0.5;
          var ang = -Math.PI * 0.5 + u * 0.82 + 0.20;
          var len = W * 0.82 * spectrumOpen;
          var ex = prismX + Math.cos(ang) * len;
          var ey = prismY + Math.sin(ang) * len;
          drawLaserPolyline(ctx, [[prismX, prismY], [ex, ey]], COLORS.spectrum[s], 2.05, 7.6, prismReveal * 0.92);
          stampGlow(SPECTRUM_KEYS[s], prismX + Math.cos(ang) * (prismSize * 0.52), prismY + Math.sin(ang) * (prismSize * 0.52), 18, spectrumOpen * 0.48);
        }
        ctx.restore();
      }
      drawGlassPrism(ctx, prismX, prismY, prismSize, prismReveal, false);
    }
  }

  // SCENE 2: HOOK 2 — Two Echoes Synchronized Dual-Beam Slalom (6.5s)
  function renderHook2(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;
    var prismY = H * 0.76;
    var prismSize = W * 0.095;

    drawLaserPolyline(ctx, [[cx, H + 10], [cx, prismY + prismSize * 0.5]], COLORS.white, 2.4, 9, 1);

    var halfGap = W * 0.125;
    var tipY = H * (0.72 - easeOutCubic(clamp(t / 1.4, 0, 1)) * 0.44);

    var steps = 22;
    var crimPts = [[cx, prismY]];
    var bluePts = [[cx, prismY]];
    for (var i = 1; i <= steps; i++) {
      var k = i / steps;
      var py = prismY - (prismY - tipY) * k;
      var histT = Math.max(0, t - (1 - k) * 0.95);
      var off = Math.sin(Math.max(0, histT - 0.7) * 2.15) * W * 0.14 * easeOutCubic(clamp((histT - 0.5) / 1.0, 0, 1));
      var spread = halfGap * easeOutCubic(clamp(k * 2.4, 0, 1));
      crimPts.push([cx + off - spread, py]);
      bluePts.push([cx + off + spread, py]);
    }

    var scroll = t * W * 0.36;
    var obsList = [0.22, 0.56, 0.92, 1.28];
    for (var j = 0; j < obsList.length; j++) {
      var oy = -W * 0.3 + ((scroll - obsList[j] * W * 0.72 + W * 2.4) % (W * 1.9));
      var ox = cx + Math.sin(j * 2.1) * W * 0.08;
      if (j % 2 === 0) {
        drawSleekSlab(ctx, ox - W * 0.055, oy, W * 0.11, W * 0.048, "rgba(240,244,255,0.7)", 0.5);
      } else {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(t * 1.6 + j);
        drawSleekSlab(ctx, -W * 0.14, -W * 0.018, W * 0.28, W * 0.036, "rgba(168,85,247,0.78)", 0.4);
        ctx.restore();
      }
    }

    drawLaserPolyline(ctx, crimPts, COLORS.crimson, 2.4, 9, 1);
    drawLaserPolyline(ctx, bluePts, COLORS.blue, 2.4, 9, 1);

    var cTip = crimPts[crimPts.length - 1];
    var bTip = bluePts[bluePts.length - 1];
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("crimson", cTip[0], cTip[1], 22, 0.92);
    stampGlow("blue", bTip[0], bTip[1], 22, 0.92);
    ctx.restore();

    drawGlassPrism(ctx, cx, prismY, prismSize, 1, false);
  }

  // SCENE 3: CLIFFHANGER — Shattered Prism at Millimeter of Reunion (7.8s) + Paywall Live Background
  function renderCliffhanger(ctx, W, H, stampGlow, t, isLoopingPaywall, onShatterTrigger) {
    var cx = W * 0.5;
    var prismY = H * 0.38;
    var prismSize = W * 0.125;
    var impactTime = 2.95;

    var shattered = isLoopingPaywall || t >= impactTime;
    var postT = isLoopingPaywall ? 2.35 : Math.max(0, t - impactTime);

    if (!isLoopingPaywall && t >= impactTime && onShatterTrigger) {
      onShatterTrigger();
    }

    ctx.save();
    if (!isLoopingPaywall && postT > 0 && postT < 0.55) {
      var mag = (1 - postT / 0.55) * 11;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    if (!shattered) {
      var conv = easeInOutCubic(t / impactTime);
      var startGap = W * 0.30;
      var curGap = startGap * (1 - conv * 0.93);
      var reachY = H * 0.85 - conv * (H * 0.85 - (prismY + prismSize * 0.62));

      drawLaserPolyline(ctx, [[cx - startGap, H + 10], [cx - curGap, reachY]], COLORS.crimson, 2.5, 10, 1);
      drawLaserPolyline(ctx, [[cx + startGap, H + 10], [cx + curGap, reachY]], COLORS.blue, 2.5, 10, 1);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      stampGlow("crimson", cx - curGap, reachY, 24, 0.9);
      stampGlow("blue", cx + curGap, reachY, 24, 0.9);
      stampGlow("white", cx, prismY, 28 + conv * 38, 0.35 + conv * 0.55);
      ctx.restore();

      drawGlassPrism(ctx, cx, prismY, prismSize, 1, true);

      if (t > impactTime - 0.45) {
        var bladeP = easeInOutCubic((t - (impactTime - 0.45)) / 0.45);
        var bladeBottom = -20 + bladeP * (prismY + 12);
        drawSleekSlab(ctx, cx - W * 0.045, bladeBottom - H * 0.45, W * 0.09, H * 0.45, "rgba(255,46,85,0.8)", 1);
      }
    } else {
      var slowT = isLoopingPaywall ? 2.30 : (0.18 + Math.pow(postT, 0.62) * 0.85);

      var deflectX = W * (0.20 + Math.min(0.28, slowT * 0.12)) + (isLoopingPaywall ? Math.sin(t * 0.7) * W * 0.025 : 0);
      drawLaserPolyline(ctx, [[cx - W * 0.24, H + 10], [cx - W * 0.055, prismY + 18], [cx - deflectX - W * 0.18, prismY - W * 0.28]], COLORS.crimson, 2.2, 8.5, isLoopingPaywall ? 0.58 : 0.92);
      drawLaserPolyline(ctx, [[cx + W * 0.24, H + 10], [cx + W * 0.055, prismY + 18], [cx + deflectX + W * 0.18, prismY - W * 0.24]], COLORS.blue, 2.2, 8.5, isLoopingPaywall ? 0.58 : 0.92);

      drawSleekSlab(ctx, cx - W * 0.042, -10, W * 0.084, prismY + W * 0.14, "rgba(255,255,255,0.32)", 0.2);

      if (!isLoopingPaywall && postT < 1.35) {
        var sp = postT / 1.35;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(255,255,255," + ((1 - sp) * 0.78).toFixed(3) + ")";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, prismY, W * (0.04 + sp * 0.62), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 24 Rotating Triangular Glass Shards floating in smooth continuous zero-gravity bullet-time!
      for (var i = 0; i < SHARDS.length; i++) {
        var sh = SHARDS[i];
        var floatX = isLoopingPaywall ? Math.sin(t * 0.52 + i * 1.17) * W * 0.045 : 0;
        var floatY = isLoopingPaywall ? Math.cos(t * 0.44 + i * 0.89) * W * 0.042 : 0;
        var sx = cx + sh.vx * W * slowT + floatX;
        var sy = prismY + sh.vy * W * slowT + floatY;
        var rot = sh.rot0 + sh.vrot * (isLoopingPaywall ? (2.3 + t * 0.34) : slowT);
        var rad = sh.sz * W;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.globalAlpha = isLoopingPaywall ? 0.56 : 0.88;
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.lineTo(rad * sh.aspect, rad * 0.75);
        ctx.lineTo(-rad * sh.aspect, rad * 0.55);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fill();
        ctx.strokeStyle = sh.hue;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
      }

      if (!isLoopingPaywall && postT < 0.28) {
        ctx.fillStyle = "rgba(255,255,255," + ((1 - postT / 0.28) * 0.45).toFixed(3) + ")";
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();
  }

  // SCENE 4: HOOK ACT II — Stepping Behind the Mirror (180° Optical Space Inversion, 6.4s)
  function renderHookAct2(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;
    var cy = H * 0.44;
    var mirrorDrop = easeOutCubic(clamp(t / 1.3, 0, 1));
    var flipPhase = easeInOutCubic(clamp((t - 1.55) / 2.1, 0, 1));
    var scaleX = Math.cos(flipPhase * Math.PI); // +1 -> 0 -> -1 (True 3D mirror flip!)

    // Violet atmospheric glow along center mirror axis
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("violet", cx, cy, W * 0.46, 0.24 + Math.sin(flipPhase * Math.PI) * 0.35);
    ctx.restore();

    // Rotating 3D optical stage frame flipping across the central mirror plane!
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(Math.abs(scaleX) < 0.025 ? 0.025 : scaleX, 1);

    // Architectural side rails & asymmetric gates so the 180° inversion is unmistakable
    var railOff = W * 0.38;
    ctx.strokeStyle = flipPhase > 0.5 ? "rgba(168,85,247,0.55)" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-railOff, H * 0.14);
    ctx.lineTo(-railOff, H * 0.80);
    ctx.moveTo(railOff, H * 0.14);
    ctx.lineTo(railOff, H * 0.80);
    ctx.stroke();

    drawSleekSlab(ctx, -railOff, H * 0.28, W * 0.42, W * 0.046, "rgba(168,85,247,0.72)", 0.4);
    drawSleekSlab(ctx, -W * 0.04, H * 0.48, railOff + W * 0.04, W * 0.046, "rgba(56,189,248,0.68)", 0.4);

    // Zig-zagging laser beam whose path visibly inverts left-to-right as the world flips!
    var weave = Math.sin(t * 1.4) * W * 0.04;
    var beamPts = [
      [-W * 0.14, H * 0.82],
      [-W * 0.24 + weave, H * 0.56],
      [W * 0.18 + weave, H * 0.36],
      [W * 0.08, H * 0.18]
    ];
    drawLaserPolyline(ctx, beamPts, flipPhase > 0.5 ? COLORS.violet : COLORS.white, 2.5, 10, 0.95);

    // Ghost mirrored twin ray on opposite side
    var ghostAlpha = easeOutCubic(clamp((t - 2.4) / 1.4, 0, 1)) * 0.55;
    if (ghostAlpha > 0.02) {
      var ghostPts = [
        [W * 0.14, H * 0.82],
        [W * 0.24 - weave, H * 0.56],
        [-W * 0.18 - weave, H * 0.36],
        [-W * 0.08, H * 0.18]
      ];
      drawLaserPolyline(ctx, ghostPts, COLORS.crimson, 1.8, 7, ghostAlpha);
    }
    ctx.restore();

    // Central descending razor Violet Mirror Plane slicing the screen
    var mY1 = H * 0.08 + (H * 0.78) * mirrorDrop;
    drawLaserPolyline(ctx, [[cx, H * 0.08], [cx, mY1]], COLORS.violet, 2.2, 12, 0.92);
  }

  // SCENE 5: HOOK ACT III — Light-Speed Perspective Prism Warp Tunnel (6.4s)
  function renderHookAct3(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;
    var vy = H * 0.37; // Vanishing horizon point
    var accel = 1 + easeInCubic(clamp(t / 5.5, 0, 1)) * 2.2;

    // 9 Perspective Triangular Prism Frames rushing past the camera from the horizon!
    var ringCount = 9;
    for (var i = 0; i < ringCount; i++) {
      var depth = ((i / ringCount) + t * 0.34 * accel) % 1;
      var scale = Math.pow(depth, 2.35);
      var r = W * (0.03 + scale * 0.88);
      var alpha = Math.sin(depth * Math.PI) * 0.72;
      var col = i % 3 === 0 ? COLORS.crimson : (i % 3 === 1 ? COLORS.blue : COLORS.violet);

      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.0 + scale * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, vy - r * 1.04);
      ctx.lineTo(cx + r * 1.14, vy + r * 0.74);
      ctx.lineTo(cx - r * 1.14, vy + r * 0.74);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Converging Crimson, Violet & Electric Blue laser rails locking onto the single horizon!
    var converge = easeOutCubic(clamp(t / 1.8, 0, 1));
    drawLaserPolyline(ctx, [[-10, H * 0.92], [cx, vy]], COLORS.crimson, 2.5, 10, converge);
    drawLaserPolyline(ctx, [[cx, H + 10], [cx, vy]], COLORS.white, 2.8, 12, converge);
    drawLaserPolyline(ctx, [[W + 10, H * 0.92], [cx, vy]], COLORS.blue, 2.5, 10, converge);
    drawLaserPolyline(ctx, [[cx, -10], [cx, vy]], COLORS.violet, 1.8, 8, converge * 0.75);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var pulse = 0.85 + Math.sin(t * 6.0) * 0.15;
    stampGlow("white", cx, vy, 46 * pulse, 0.95);
    stampGlow("violet", cx, vy, 74 * pulse, 0.45);
    ctx.restore();
  }

  // SCENE 6: HOOK ACT IV — FULL SPECTRUM (6.8s — 1 -> 2 -> 3 -> 7 Newton Prism Symphony)
  function renderHookAct4(ctx, W, H, stampGlow, t) {
    var cx = W * 0.5;
    var r1Y = H * 0.22;
    var r2Y = H * 0.35;
    var r3Y = H * 0.48;
    var slitY = H * 0.73;

    var intro = easeOutCubic(clamp(t / 0.9, 0, 1));
    var beam1 = easeOutCubic(clamp(t / 1.0, 0, 1));
    var split2 = easeOutCubic(clamp((t - 0.95) / 0.9, 0, 1));
    var split3 = easeOutCubic(clamp((t - 1.95) / 0.9, 0, 1));
    var split7 = easeOutCubic(clamp((t - 2.95) / 1.25, 0, 1));
    var lockPierce = easeOutCubic(clamp((t - 4.15) / 1.15, 0, 1));
    var pulse = 0.90 + Math.sin(t * 3.6) * 0.10;

    // Subtle Swiss architectural calibration rings & vertical axis
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, H * 0.06);
    ctx.lineTo(cx, H * 0.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, r3Y, W * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Three nested rotating crystal prism rings descending along the optical axis
    var rings = [
      { y: r1Y, rad: Math.min(W * 0.10, 40), speed: 0.72, dir: 1, col: "rgba(255,255,255,0.68)" },
      { y: r2Y, rad: Math.min(W * 0.145, 58), speed: -0.54, dir: -1, col: "rgba(56,189,248,0.58)" },
      { y: r3Y, rad: Math.min(W * 0.195, 78), speed: 0.42, dir: 1, col: "rgba(168,85,247,0.64)" }
    ];
    for (var k = 0; k < rings.length; k++) {
      var rg = rings[k];
      var rAlpha = intro * (0.55 + (k === 2 ? split7 * 0.42 : 0.25));
      ctx.save();
      ctx.translate(cx, rg.y);
      ctx.rotate(t * rg.speed + k * 0.55);
      ctx.globalAlpha = rAlpha;

      // Outer hairline ring
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, rg.rad * 1.12, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating triangular crystal prism frame
      ctx.strokeStyle = rg.col;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      for (var p = 0; p < 3; p++) {
        var ang = (p * Math.PI * 2) / 3 - Math.PI * 0.5;
        var px = Math.cos(ang) * rg.rad;
        var py = Math.sin(ang) * rg.rad;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(255,255,255,0.025)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 1) Pure White Laser descending into Ring 1
    var wEndY = -10 + (r1Y + 10) * beam1;
    drawLaserPolyline(ctx, [[cx, -10], [cx, wEndY]], COLORS.white, 2.5, 11, 0.96);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("white", cx, r1Y, 26 * beam1, 0.72 * beam1);
    ctx.restore();

    // 2) Cascade 1 -> 2 rays (Crimson & Electric Blue) between Ring 1 and Ring 2
    if (split2 > 0.01) {
      var off2 = W * 0.11;
      var y2 = r1Y + (r2Y - r1Y) * split2;
      drawLaserPolyline(ctx, [[cx, r1Y], [cx - off2 * split2, y2]], COLORS.crimson, 2.0, 8, 0.92);
      drawLaserPolyline(ctx, [[cx, r1Y], [cx + off2 * split2, y2]], COLORS.blue, 2.0, 8, 0.92);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      stampGlow("crimson", cx - off2 * split2, y2, 16, 0.52 * split2);
      stampGlow("blue", cx + off2 * split2, y2, 16, 0.52 * split2);
      ctx.restore();
    }

    // 3) Cascade 2 -> 3 rays (Crimson, Emerald, Blue) between Ring 2 and Ring 3
    if (split3 > 0.01) {
      var off2b = W * 0.11;
      var off3 = W * 0.19;
      var y3 = r2Y + (r3Y - r2Y) * split3;
      drawLaserPolyline(ctx, [[cx - off2b, r2Y], [cx - off3 * split3, y3]], COLORS.crimson, 1.9, 7.5, 0.9);
      drawLaserPolyline(ctx, [[cx, r2Y], [cx, y3]], COLORS.emerald, 1.9, 7.5, 0.9);
      drawLaserPolyline(ctx, [[cx + off2b, r2Y], [cx + off3 * split3, y3]], COLORS.blue, 1.9, 7.5, 0.9);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      stampGlow("emerald", cx, y3, 18, 0.52 * split3);
      ctx.restore();
    }

    // 4) Cascade 3 -> 7 Newton Spectrum rays fanning into 7 Hairline Optical Aperture Slits!
    var spanW = W * 0.78;
    var leftEdge = cx - spanW * 0.5;
    var slitHalfH = Math.max(10, W * 0.036);

    for (var s = 0; s < 7; s++) {
      var frac = s / 6;
      var sx = leftEdge + spanW * frac;
      var norm = frac - 0.5;
      var srcX = cx + norm * W * 0.10;
      var col = COLORS.spectrum[s];
      var key = SPECTRUM_KEYS[s];

      // Draw aperture slit brackets first (fade in smoothly as t advances)
      var slitAlpha = easeOutCubic(clamp((t - 2.35 - Math.abs(norm) * 0.45) / 0.85, 0, 1));
      if (slitAlpha > 0.01) {
        var locked = lockPierce > 0.08 ? lockPierce : 0;
        ctx.save();
        ctx.strokeStyle = locked > 0.25 ? col : "rgba(255,255,255,0.42)";
        ctx.globalAlpha = slitAlpha * (0.45 + locked * 0.50);
        ctx.lineWidth = 1.25;
        // Left & right hairline jaws of the optical slit
        ctx.beginPath();
        ctx.moveTo(sx - 6.5, slitY - slitHalfH);
        ctx.lineTo(sx - 6.5, slitY + slitHalfH);
        ctx.moveTo(sx + 6.5, slitY - slitHalfH);
        ctx.lineTo(sx + 6.5, slitY + slitHalfH);
        ctx.stroke();

        // Top & bottom architectural tick caps
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 11, slitY - slitHalfH);
        ctx.lineTo(sx + 11, slitY - slitHalfH);
        ctx.moveTo(sx - 11, slitY + slitHalfH);
        ctx.lineTo(sx + 11, slitY + slitHalfH);
        ctx.stroke();
        ctx.restore();
      }

      if (split7 > 0.01) {
        var tx = srcX + (sx - srcX) * split7;
        var ty = r3Y + (slitY - r3Y) * split7;
        drawLaserPolyline(ctx, [[srcX, r3Y], [tx, ty]], col, 1.95 * pulse, 7.2 * pulse, 0.92);

        if (lockPierce > 0.01) {
          var py = slitY + (H + 14 - slitY) * lockPierce;
          drawLaserPolyline(ctx, [[sx, slitY], [sx, py]], col, 2.05 * pulse, 8.0 * pulse, 0.94);
        }

        // Cached chromatic glows only for 60 FPS lock
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        if (s === 0 || s === 2 || s === 3 || s === 4 || s === 6) {
          stampGlow(key, tx, ty, 20 * pulse, 0.56 * split7);
        } else {
          stampGlow(key, tx, ty, 15 * pulse, 0.36 * split7);
        }
        ctx.restore();
      }
    }

    // Subtle horizontal Swiss rail tying the 7 aperture slits together
    if (t > 2.3) {
      var railP = easeOutCubic(clamp((t - 2.3) / 1.0, 0, 1));
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      var hw = spanW * 0.55 * railP;
      ctx.beginPath();
      ctx.moveTo(cx - hw, slitY);
      ctx.lineTo(cx + hw, slitY);
      ctx.stroke();
      ctx.restore();
    }
  }

  // SCENE 7: FINALE LIVE BACKGROUND — 7-Ray Rainbow Recombination into Pure White Pillar
  function renderFinaleLive(ctx, W, H, stampGlow, simClock) {
    var cx = W * 0.5;
    var cy = H * 0.56;
    var sz = W * 0.12;
    var pulse = 0.88 + Math.sin(simClock * 1.6) * 0.12;

    // Gentle 7-color crown halo behind prism
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var c = 0; c < COLORS.spectrum.length; c++) {
      ctx.strokeStyle = COLORS.spectrum[c];
      ctx.globalAlpha = 0.11 + Math.sin(simClock * 1.2 + c) * 0.04;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, sz * (1.35 + c * 0.22), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // All 7 rainbow beams ascending symmetrically from the bottom into the central glass prism
    for (var b = 0; b < COLORS.spectrum.length; b++) {
      var norm = (b - 3) / 3;
      var startX = cx + norm * W * 0.40;
      var enterX = cx + norm * sz * 0.72;
      var enterY = cy + sz * 0.58 - Math.abs(norm) * sz * 0.08;
      drawLaserPolyline(ctx, [[startX, H + 10], [enterX, enterY]], COLORS.spectrum[b], 2.0, 7.6, 0.84);
    }

    // Ascending unbreakable Pure White Pillar!
    drawLaserPolyline(ctx, [[cx, cy - sz * 0.4], [cx, -20]], COLORS.white, 4.6 * pulse, 21 * pulse, 0.96);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    stampGlow("white", cx, cy - sz * 0.2, 56 * pulse, 0.68);
    stampGlow("crimson", cx - sz * 0.68, cy + sz * 0.48, 16, 0.42);
    stampGlow("emerald", cx, cy + sz * 0.58, 16, 0.40);
    stampGlow("blue", cx + sz * 0.34, cy + sz * 0.54, 15, 0.38);
    stampGlow("violet", cx + sz * 0.68, cy + sz * 0.48, 16, 0.42);
    ctx.restore();

    drawGlassPrism(ctx, cx, cy, sz, 0.92, false);
  }

  function renderScene(ctx, W, H, bgCache, stampGlow, sceneKey, elapsedSec, simClock, onShatterTrigger) {
    ctx.drawImage(bgCache, 0, 0, W, H);
    if (sceneKey === "boot") {
      renderBootIntro(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "hook1") {
      renderHook1(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "hook2") {
      renderHook2(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "cliff") {
      renderCliffhanger(ctx, W, H, stampGlow, elapsedSec, false, onShatterTrigger);
    } else if (sceneKey === "hook_act2") {
      renderHookAct2(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "hook_act3") {
      renderHookAct3(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "hook_act4") {
      renderHookAct4(ctx, W, H, stampGlow, elapsedSec);
    } else if (sceneKey === "paywall") {
      renderCliffhanger(ctx, W, H, stampGlow, simClock, true, null);
    } else if (sceneKey === "finale") {
      renderFinaleLive(ctx, W, H, stampGlow, simClock);
    }
  }

  var API = { renderScene: renderScene };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.KirilmaCutscenes = API;
})(typeof window !== "undefined" ? window : null);
