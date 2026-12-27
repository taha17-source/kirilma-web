/* VENOX · III — KIRILMA v5.0.0: 36 Architectural Chapters, 6 Acts, 1-7 Ray Newton Spectrum & Exact OBB/Lens/Shutter Physics */
(function (root) {
  "use strict";

  var PHYSICS = {
    X_MIN: 0.06,
    X_MAX: 0.94,
    CENTER_X: 0.50,
    TIP_Y_RATIO: 0.73,
    VX_RATIO: 0.80,
    PASSIVE_PULL_RATIO: 0.22,
    PASSIVE_RAMP_DIST: 0.07,
    SPLIT_GAP: 0.24,
    BEAM_RADIUS: 0.010,
    SPLIT_RAMP_DIST: 0.24,
    REWIND_DURATION: 0.44,
    MAX_SCARS_PER_LEVEL: 64,
    MIRROR_WARN_SEC: 1.15,
    NEAR_MISS_MIN_PX: 3,
    NEAR_MISS_MAX_PX: 11
  };

  var ROLE_SETS = {
    1: ["white"],
    2: ["crimson", "blue"],
    3: ["crimson", "emerald", "blue"],
    4: ["crimson", "gold", "blue", "violet"],
    5: ["crimson", "gold", "emerald", "blue", "violet"],
    7: ["crimson", "amber", "gold", "emerald", "blue", "indigo", "violet"]
  };

  // Sleek, super-controllable spreads keeping >52% stage width free even at full 7-ray rainbow
  var DEFAULT_SPREAD = {
    1: 0,
    2: 0.20,
    3: 0.22,
    4: 0.25,
    5: 0.27,
    7: 0.30
  };

  function roleSetRef(count) {
    if (ROLE_SETS[count]) return ROLE_SETS[count];
    if (count >= 7) return ROLE_SETS[7];
    if (count >= 5) return ROLE_SETS[5];
    if (count >= 4) return ROLE_SETS[4];
    if (count >= 3) return ROLE_SETS[3];
    if (count >= 2) return ROLE_SETS[2];
    return ROLE_SETS[1];
  }

  function getRoleList(count) {
    return roleSetRef(count).slice();
  }

  // Architectural standard thicknesses (in world units where 1.0 = stageW = ~360px)
  var SLAB_H = 0.050;
  var THIN_H = 0.044;
  var DIAG_W = 0.042;
  var SQ_SIZE = 0.105;
  var DIA_R = 0.068;
  var ROT_THICK = 0.036;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function smoothstep(u) {
    var t = clamp(u, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function posMod(v, m) {
    return ((v % m) + m) % m;
  }

  function getObsTime(level, y) {
    return level.speed > 0 ? y / level.speed : 0;
  }

  function getPassivePull(x, mirrored) {
    var dx = x - PHYSICS.CENTER_X;
    var adx = Math.abs(dx);
    if (adx < 0.004) return 0;
    var strength = Math.min(1, adx / PHYSICS.PASSIVE_RAMP_DIST);
    var pull = (dx < 0 ? -1 : 1) * PHYSICS.PASSIVE_PULL_RATIO * strength;
    return mirrored ? -pull : pull;
  }

  function getVelocityX(x, moveDir, speed, mirrored) {
    if (moveDir < 0) return (mirrored ? 1 : -1) * PHYSICS.VX_RATIO * speed;
    if (moveDir > 0) return (mirrored ? -1 : 1) * PHYSICS.VX_RATIO * speed;
    return getPassivePull(x, mirrored) * speed;
  }

  function halfGap(splitT) {
    return PHYSICS.SPLIT_GAP * 0.5 * clamp(splitT, 0, 1);
  }

  function getLensScaleAt(levelOrObjects, y) {
    var objs = Array.isArray(levelOrObjects)
      ? levelOrObjects
      : (levelOrObjects && levelOrObjects.objects ? levelOrObjects.objects : null);
    if (!objs) return 1.0;
    var mult = 1.0;
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.type !== "lens_zone") continue;
      if (y < o.y0 || y > o.y1) continue;
      var span = o.y1 - o.y0;
      if (span <= 0) continue;
      var ramp = o.ramp === undefined ? 0.28 : o.ramp;
      if (ramp > span * 0.5) ramp = span * 0.5;
      var k = 1.0;
      if (ramp > 0) {
        if (y < o.y0 + ramp) k = smoothstep((y - o.y0) / ramp);
        else if (y > o.y1 - ramp) k = smoothstep((o.y1 - y) / ramp);
      }
      var targetScale = o.scale === undefined ? 1.0 : o.scale;
      mult *= 1.0 + (targetScale - 1.0) * k;
    }
    return mult;
  }

  function getLensStatus(level, y) {
    var scale = getLensScaleAt(level, y);
    var mode = scale < 0.96 ? "focus" : (scale > 1.04 ? "wide" : null);
    return {
      active: mode !== null,
      scale: scale,
      mode: mode
    };
  }

  function getShutterAperture(obs, obsTime) {
    var freq = obs.freq === undefined ? 0.45 : obs.freq;
    var phase = obs.phase || 0;
    var s = 0.5 + 0.5 * Math.sin((obsTime || 0) * freq * Math.PI * 2 + phase);
    var gap = obs.minGap + (obs.maxGap - obs.minGap) * s;
    var leftEdge = clamp(obs.cx - gap * 0.5, PHYSICS.X_MIN, PHYSICS.X_MAX);
    var rightEdge = clamp(obs.cx + gap * 0.5, PHYSICS.X_MIN, PHYSICS.X_MAX);
    return {
      gap: gap,
      leftX: PHYSICS.X_MIN,
      leftW: leftEdge > PHYSICS.X_MIN ? leftEdge - PHYSICS.X_MIN : 0,
      rightX: rightEdge,
      rightW: PHYSICS.X_MAX > rightEdge ? PHYSICS.X_MAX - rightEdge : 0
    };
  }

  function clampBeamCenterSpan(x, halfSpan) {
    var hs = halfSpan > 0 ? halfSpan : 0;
    var lo = PHYSICS.X_MIN + PHYSICS.BEAM_RADIUS + hs;
    var hi = PHYSICS.X_MAX - PHYSICS.BEAM_RADIUS - hs;
    if (lo > hi) {
      return { x: (lo + hi) * 0.5, hitRail: 0 };
    }
    if (x < lo) return { x: lo, hitRail: -1 };
    if (x > hi) return { x: hi, hitRail: 1 };
    return { x: x, hitRail: 0 };
  }

  function clampBeamCenter(x, stateOrSplitT) {
    if (stateOrSplitT && typeof stateOrSplitT === "object" && typeof stateOrSplitT.halfSpan === "number") {
      return clampBeamCenterSpan(x, stateOrSplitT.halfSpan);
    }
    return clampBeamCenterSpan(x, halfGap(stateOrSplitT || 0));
  }

  function getBeamPositions(x, stateOrSplitT, countOpt) {
    var hs, cnt, roles;
    if (stateOrSplitT && typeof stateOrSplitT === "object") {
      hs = typeof stateOrSplitT.halfSpan === "number"
        ? stateOrSplitT.halfSpan
        : halfGap(stateOrSplitT.splitT || 0);
      cnt = stateOrSplitT.count || 1;
      roles = Array.isArray(stateOrSplitT.roles) ? stateOrSplitT.roles : roleSetRef(cnt);
    } else if (typeof countOpt === "number") {
      hs = stateOrSplitT > 0 ? stateOrSplitT : 0;
      cnt = countOpt;
      roles = roleSetRef(cnt);
    } else {
      // Exact v4 legacy numeric 2-ray halfGap(splitT) behavior
      var t = clamp(stateOrSplitT || 0, 0, 1);
      if (t <= 0.001) {
        return [{ x: x, role: "white" }];
      }
      var hg = halfGap(t);
      return [
        { x: x - hg, role: "crimson" },
        { x: x + hg, role: "blue" }
      ];
    }

    if (cnt <= 1 || hs <= 0.0005) {
      return [{ x: x, role: "white" }];
    }
    var out = new Array(cnt);
    var denom = cnt - 1;
    var startX = x - hs;
    var span = hs * 2;
    for (var i = 0; i < cnt; i++) {
      out[i] = {
        x: startX + span * (i / denom),
        role: roles[i] || "white"
      };
    }
    return out;
  }

  function isMirrorActive(y, objects) {
    for (var i = 0; i < objects.length; i++) {
      var o = objects[i];
      if (o.type === "mirror_zone" && y >= o.y0 && y <= o.y1) return true;
    }
    return false;
  }

  function getMirrorStatus(level, y) {
    var objs = level.objects;
    var leadDist = level.speed * PHYSICS.MIRROR_WARN_SEC;
    var active = false;
    var warning = false;
    var warnProgress = 0;
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.type !== "mirror_zone") continue;
      if (y >= o.y0 && y <= o.y1) {
        active = true;
      } else if (y < o.y0 && o.y0 - y <= leadDist) {
        warning = true;
        var p = 1 - (o.y0 - y) / Math.max(0.01, leadDist);
        if (p > warnProgress) warnProgress = p;
      }
    }
    return { active: active, warning: warning, warnProgress: warnProgress };
  }

  function getSpeedAt(level, y) {
    var mult = 1;
    var objs = level.objects;
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.type === "overdrive_zone" && y >= o.y0 && y <= o.y1) {
        if (o.mult > mult) mult = o.mult;
      }
    }
    return level.speed * mult;
  }

  function isOverdriveActive(y, objects) {
    for (var i = 0; i < objects.length; i++) {
      var o = objects[i];
      if (o.type === "overdrive_zone" && y >= o.y0 && y <= o.y1) return true;
    }
    return false;
  }

  function getMovingBlockX(obs, t) {
    var raw = obs.baseX + Math.sin(t * obs.freq * Math.PI * 2 + (obs.phase || 0)) * obs.amp;
    return clamp(raw, PHYSICS.X_MIN, PHYSICS.X_MAX - obs.w);
  }

  function getRotBarAngle(obs, t) {
    return (obs.angle0 || 0) + (obs.omega || 1.35) * t;
  }

  function getPhaseState(obs, t) {
    var period = obs.period || 2.0;
    var duty = obs.duty || 0.46;
    var cycle = posMod((t / period) + (obs.phase || 0), 1);
    var solid = cycle < duty;
    var warnStart = Math.max(duty, 1 - 0.22);
    var warning = !solid && cycle >= warnStart;
    var warnT = warning ? (cycle - warnStart) / Math.max(0.01, 1 - warnStart) : 0;
    var alpha = solid ? 1 : (warning ? 0.24 + 0.42 * warnT : 0.12);
    return { solid: solid, warning: warning, warnT: warnT, alpha: alpha, cycle: cycle };
  }

  // Zero-allocation deterministic dispersion state (transitions in LEVELS are ordered by y)
  function getSplitStateAt(level, y) {
    var objs = level && level.objects ? level.objects : null;
    var prevHalfSpan = 0;
    var targetHalfSpan = 0;
    var activeCount = 1;
    var lastTransitionY = -10;
    var splits = 0;
    var merges = 0;
    var sawFinale = false;
    var maxCount = 1;
    var invRamp = 1 / PHYSICS.SPLIT_RAMP_DIST;

    if (objs) {
      for (var i = 0; i < objs.length; i++) {
        var tr = objs[i];
        var type = tr.type;
        if (type !== "prism_split" && type !== "prism_merge") continue;
        if (tr.y > y) continue;
        var uPrev = (tr.y - lastTransitionY) * invRamp;
        if (uPrev < 0) uPrev = 0;
        else if (uPrev > 1) uPrev = 1;
        var currentBaseAtY = prevHalfSpan + (targetHalfSpan - prevHalfSpan) * uPrev;
        if (type === "prism_split") {
          var cnt = tr.count || 2;
          var sp = tr.spread || DEFAULT_SPREAD[cnt] || 0.24;
          if (targetHalfSpan === 0 || cnt !== activeCount) splits++;
          prevHalfSpan = currentBaseAtY;
          targetHalfSpan = sp * 0.5;
          activeCount = cnt;
          if (cnt > maxCount) maxCount = cnt;
          lastTransitionY = tr.y;
        } else {
          if (targetHalfSpan > 0) merges++;
          prevHalfSpan = currentBaseAtY;
          targetHalfSpan = 0;
          lastTransitionY = tr.y;
          if (tr.finale) sawFinale = true;
        }
      }
    }

    var u = (y - lastTransitionY) * invRamp;
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    var baseHalfSpan = prevHalfSpan + (targetHalfSpan - prevHalfSpan) * u;
    var lensScale = getLensScaleAt(level, y);
    var halfSpan = baseHalfSpan * lensScale;

    var count, splitT, roles;
    if (targetHalfSpan === 0 && baseHalfSpan <= 0.0005) {
      count = 1;
      baseHalfSpan = 0;
      halfSpan = 0;
      splitT = 0;
      roles = ROLE_SETS[1];
    } else {
      count = activeCount;
      splitT = targetHalfSpan > 0
        ? clamp(baseHalfSpan / targetHalfSpan, 0, 1)
        : (prevHalfSpan > 0 ? clamp(baseHalfSpan / prevHalfSpan, 0, 1) : 0);
      roles = roleSetRef(count);
    }

    return {
      splitT: splitT,
      count: count,
      baseHalfSpan: baseHalfSpan,
      halfSpan: halfSpan,
      roles: roles,
      target: targetHalfSpan > 0 ? 1 : 0,
      splits: splits,
      merges: merges,
      sawFinale: sawFinale,
      maxCount: maxCount
    };
  }

  function colorGateAllows(obs, role) {
    if (role === obs.passRole) return true;
    var list = obs.passRoles;
    if (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i] === role) return true;
      }
    }
    return false;
  }

  function hitRect(bx, by, x0, y0, w, h, r, obs) {
    if (by + r < y0 || by - r > y0 + h) return null;
    var x1 = x0 + w;
    if (bx + r > x0 && bx - r < x1) {
      var cx = clamp(bx, x0, x1);
      var cy = clamp(by, y0, y0 + h);
      var dL = Math.abs(bx - x0);
      var dR = Math.abs(x1 - bx);
      var dT = Math.abs(by - y0);
      var dB = Math.abs(y0 + h - by);
      var m = Math.min(dL, dR, dT, dB);
      var nx = 0, ny = 0;
      if (m === dT) { ny = -1; cy = y0; }
      else if (m === dB) { ny = 1; cy = y0 + h; }
      else if (m === dL) { nx = -1; cx = x0; }
      else { nx = 1; cx = x1; }
      return { ix: cx, iy: cy, nx: nx, ny: ny, obs: obs };
    }
    return null;
  }

  var SQRT3_2 = 0.8660254037844386;
  var HEX_K2 = 0.5773502691896257;

  // Exact IQ signed distance to pointy-top regular hexagon centered at (cx, cy) with circumradius R
  function hexSignedDist(px, py, cx, cy, R) {
    var a = R * SQRT3_2;
    var pxx = Math.abs(py - cy);
    var pyy = Math.abs(px - cx);
    var dot = -SQRT3_2 * pxx + 0.5 * pyy;
    if (dot < 0) {
      pxx -= 2.0 * dot * (-SQRT3_2);
      pyy -= 2.0 * dot * 0.5;
    }
    pxx -= clamp(pxx, -HEX_K2 * a, HEX_K2 * a);
    pyy -= a;
    var len = Math.sqrt(pxx * pxx + pyy * pyy);
    return pyy < 0 ? -len : len;
  }

  function pointToSegClosest(px, py, ax, ay, bx, by) {
    var abx = bx - ax;
    var aby = by - ay;
    var lenSq = abx * abx + aby * aby;
    var t = lenSq > 0 ? clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1) : 0;
    var qx = ax + abx * t;
    var qy = ay + aby * t;
    var dx = px - qx;
    var dy = py - qy;
    return { distSq: dx * dx + dy * dy, qx: qx, qy: qy };
  }

  // Exact signed distance & closest point to triangular chevron/wedge monolith
  function chevronSignedInfo(px, py, obs) {
    var dir = obs.dir || 1;
    var hw = (obs.w || 0.16) * 0.5;
    var hh = (obs.h || 0.11) * 0.5;
    var ax = obs.x, ay = obs.y - dir * hh;
    var bx = obs.x - hw, by = obs.y + dir * hh;
    var cx = obs.x + hw, cy = obs.y + dir * hh;

    var c0 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    var c1 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
    var c2 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
    var inside = (c0 >= 0 && c1 >= 0 && c2 >= 0) || (c0 <= 0 && c1 <= 0 && c2 <= 0);

    var s0 = pointToSegClosest(px, py, ax, ay, bx, by);
    var s1 = pointToSegClosest(px, py, bx, by, cx, cy);
    var s2 = pointToSegClosest(px, py, cx, cy, ax, ay);
    var best = s0;
    if (s1.distSq < best.distSq) best = s1;
    if (s2.distSq < best.distSq) best = s2;
    var d = Math.sqrt(best.distSq);
    return { dist: inside ? -d : d, qx: best.qx, qy: best.qy };
  }

  function hitRotBarAngle(bx, by, obs, r, ang) {
    var halfLen = obs.len * 0.5;
    var dx = bx - obs.x;
    var dy = by - obs.y;
    var c = Math.cos(-ang);
    var s = Math.sin(-ang);
    var lx = dx * c - dy * s;
    var ly = dx * s + dy * c;
    var hw = halfLen;
    var hh = obs.thick * 0.5;
    var qx = clamp(lx, -hw, hw);
    var qy = clamp(ly, -hh, hh);
    var ddx = lx - qx;
    var ddy = ly - qy;
    if (ddx * ddx + ddy * ddy <= r * r) {
      var wc = Math.cos(ang);
      var ws = Math.sin(ang);
      return {
        ix: obs.x + qx * wc - qy * ws,
        iy: obs.y + qx * ws + qy * wc,
        nx: -ws,
        ny: wc,
        obs: obs
      };
    }
    return null;
  }

  function hitRotBar(bx, by, obs, r, t) {
    var bound = obs.len * 0.5 + obs.thick + r;
    var dx = bx - obs.x;
    var dy = by - obs.y;
    if (dx > bound || dx < -bound || dy > bound || dy < -bound) return null;
    return hitRotBarAngle(bx, by, obs, r, getRotBarAngle(obs, t));
  }

  function hitRotCross(bx, by, obs, r, t) {
    var bound = obs.len * 0.5 + obs.thick + r;
    var dx = bx - obs.x;
    var dy = by - obs.y;
    if (dx > bound || dx < -bound || dy > bound || dy < -bound) return null;
    var ang = getRotBarAngle(obs, t);
    return hitRotBarAngle(bx, by, obs, r, ang) || hitRotBarAngle(bx, by, obs, r, ang + Math.PI * 0.5);
  }

  function hitObstacle(bx, by, role, obs, r, obsTime) {
    var type = obs.type;
    if (type === "block") {
      return hitRect(bx, by, obs.x, obs.y, obs.w, obs.h, r, obs);
    }
    if (type === "moving_block") {
      var mx = getMovingBlockX(obs, obsTime || 0);
      return hitRect(bx, by, mx, obs.y, obs.w, obs.h, r, obs);
    }
    if (type === "phase_block") {
      if (by + r < obs.y || by - r > obs.y + obs.h) return null;
      var ps = getPhaseState(obs, obsTime || 0);
      if (!ps.solid) return null;
      return hitRect(bx, by, obs.x, obs.y, obs.w, obs.h, r, obs);
    }
    if (type === "color_gate") {
      if (by + r < obs.y || by - r > obs.y + obs.h) return null;
      if (colorGateAllows(obs, role)) return null;
      return hitRect(bx, by, obs.x, obs.y, obs.w, obs.h, r, obs);
    }
    if (type === "shutter_gate") {
      if (by + r < obs.y || by - r > obs.y + obs.h) return null;
      var ap = getShutterAperture(obs, obsTime || 0);
      if (ap.leftW > 0) {
        var hL = hitRect(bx, by, ap.leftX, obs.y, ap.leftW, obs.h, r, obs);
        if (hL) return hL;
      }
      if (ap.rightW > 0) {
        var hR = hitRect(bx, by, ap.rightX, obs.y, ap.rightW, obs.h, r, obs);
        if (hR) return hR;
      }
      return null;
    }
    if (type === "rot_bar") {
      return hitRotBar(bx, by, obs, r, obsTime || 0);
    }
    if (type === "rot_cross") {
      return hitRotCross(bx, by, obs, r, obsTime || 0);
    }
    if (type === "hex") {
      var hr = obs.r || 0.068;
      var hdx = bx - obs.x;
      var hdy = by - obs.y;
      if (Math.abs(hdx) > hr + r || Math.abs(hdy) > hr + r) return null;
      var hsd = hexSignedDist(bx, by, obs.x, obs.y, hr);
      if (hsd <= r) {
        var hlen = Math.sqrt(hdx * hdx + hdy * hdy) || 1;
        return {
          ix: obs.x + (hdx / hlen) * hr * SQRT3_2,
          iy: obs.y + (hdy / hlen) * hr * SQRT3_2,
          nx: hdx / hlen,
          ny: hdy / hlen,
          obs: obs
        };
      }
      return null;
    }
    if (type === "chevron") {
      var chw = (obs.w || 0.16) * 0.5;
      var chh = (obs.h || 0.11) * 0.5;
      if (Math.abs(bx - obs.x) > chw + r || Math.abs(by - obs.y) > chh + r) return null;
      var ci = chevronSignedInfo(bx, by, obs);
      if (ci.dist <= r) {
        var ndx = bx - ci.qx;
        var ndy = by - ci.qy;
        var nlen = Math.sqrt(ndx * ndx + ndy * ndy);
        if (nlen < 1e-6) {
          ndx = bx >= obs.x ? 1 : -1;
          ndy = -(obs.dir || 1) * 0.5;
          nlen = Math.sqrt(ndx * ndx + ndy * ndy);
        }
        return {
          ix: ci.qx,
          iy: ci.qy,
          nx: ndx / nlen,
          ny: ndy / nlen,
          obs: obs
        };
      }
      return null;
    }
    if (type === "diag") {
      if (by + r < obs.y0 || by - r > obs.y1) return null;
      var span = obs.y1 - obs.y0;
      var u = span > 0 ? clamp((by - obs.y0) / span, 0, 1) : 0;
      var centerX = obs.x0 + (obs.x1 - obs.x0) * u;
      var hw = obs.w * 0.5;
      if (Math.abs(bx - centerX) < hw + r) {
        var side = bx < centerX ? -1 : 1;
        return { ix: centerX + side * hw, iy: by, nx: side, ny: 0, obs: obs };
      }
      return null;
    }
    if (type === "diamond") {
      var rx = obs.rx + r * 0.85;
      var ry = obs.ry + r * 0.85;
      var dy = by - obs.y;
      if (dy > ry || dy < -ry) return null;
      var dx = bx - obs.x;
      if (dx > rx || dx < -rx) return null;
      if (Math.abs(dx) / rx + Math.abs(dy) / ry < 1) {
        var sx = dx >= 0 ? 1 : -1;
        var sy = dy >= 0 ? 1 : -1;
        return {
          ix: obs.x + sx * obs.rx * 0.55,
          iy: obs.y + sy * obs.ry * 0.55,
          nx: sx * 0.707,
          ny: sy * 0.707,
          obs: obs
        };
      }
      return null;
    }
    return null;
  }

  function isSolidType(type) {
    return (
      type === "block" ||
      type === "moving_block" ||
      type === "phase_block" ||
      type === "color_gate" ||
      type === "shutter_gate" ||
      type === "rot_bar" ||
      type === "rot_cross" ||
      type === "hex" ||
      type === "chevron" ||
      type === "diag" ||
      type === "diamond"
    );
  }

  function checkCollisions(x, y, stateOrSplitT, obstacles, obsTime) {
    var hs, cnt, roles;
    if (stateOrSplitT && typeof stateOrSplitT === "object") {
      hs = typeof stateOrSplitT.halfSpan === "number" ? stateOrSplitT.halfSpan : halfGap(stateOrSplitT.splitT || 0);
      cnt = stateOrSplitT.count || 1;
      roles = Array.isArray(stateOrSplitT.roles) ? stateOrSplitT.roles : roleSetRef(cnt);
    } else {
      var t = clamp(stateOrSplitT || 0, 0, 1);
      if (t <= 0.001) {
        hs = 0; cnt = 1; roles = ROLE_SETS[1];
      } else {
        hs = halfGap(t); cnt = 2; roles = ROLE_SETS[2];
      }
    }

    var single = cnt <= 1 || hs <= 0.0005;
    var r = PHYSICS.BEAM_RADIUS;
    var startX = x - hs;
    var span = hs * 2;
    var denom = cnt > 1 ? cnt - 1 : 1;

    for (var i = 0; i < obstacles.length; i++) {
      var obs = obstacles[i];
      var type = obs.type;
      if (type === "block" || type === "moving_block" || type === "phase_block" || type === "color_gate" || type === "shutter_gate") {
        if (y + r < obs.y || y - r > obs.y + obs.h) continue;
      } else if (type === "diag") {
        if (y + r < obs.y0 || y - r > obs.y1) continue;
      } else if (type === "diamond") {
        if (Math.abs(y - obs.y) > obs.ry + r) continue;
      } else if (type === "rot_bar" || type === "rot_cross") {
        if (Math.abs(y - obs.y) > obs.len * 0.5 + obs.thick + r) continue;
      } else if (type === "hex") {
        if (Math.abs(y - obs.y) > (obs.r || 0.068) + r) continue;
      } else if (type === "chevron") {
        if (Math.abs(y - obs.y) > (obs.h || 0.11) * 0.5 + r) continue;
      } else {
        continue;
      }

      if (single) {
        var h0 = hitObstacle(x, y, "white", obs, r, obsTime);
        if (h0) {
          h0.role = "white";
          h0.beamX = x;
          return h0;
        }
      } else {
        for (var b = 0; b < cnt; b++) {
          var bx = startX + span * (b / denom);
          var role = roles[b] || "white";
          var hit = hitObstacle(bx, y, role, obs, r, obsTime);
          if (hit) {
            hit.role = role;
            hit.beamX = bx;
            return hit;
          }
        }
      }
    }
    return null;
  }

  function checkResonanceHit(x, y, stateOrSplitT, obs) {
    if (!obs || obs.type !== "resonance_node") return null;
    var hitR = (obs.r || 0.026) + PHYSICS.BEAM_RADIUS;
    if (Math.abs(y - obs.y) > hitR) return null;
    var beams = getBeamPositions(x, stateOrSplitT);
    for (var i = 0; i < beams.length; i++) {
      var b = beams[i];
      if (obs.role && b.role !== obs.role) continue;
      if (Math.hypot(b.x - obs.x, y - obs.y) <= hitR) {
        return { x: b.x, role: b.role };
      }
    }
    return null;
  }

  function getEdgeDistance(bx, by, role, obs, r, obsTime) {
    if (obs.type === "color_gate" && colorGateAllows(obs, role)) return Infinity;
    if (obs.type === "phase_block" && !getPhaseState(obs, obsTime || 0).solid) return Infinity;

    if (obs.type === "block" || obs.type === "moving_block" || obs.type === "phase_block" || obs.type === "color_gate") {
      var x0 = obs.type === "moving_block" ? getMovingBlockX(obs, obsTime || 0) : obs.x;
      var x1 = x0 + obs.w;
      var y0 = obs.y;
      var y1 = obs.y + obs.h;
      var dx = bx < x0 ? x0 - bx : (bx > x1 ? bx - x1 : 0);
      var dy = by < y0 ? y0 - by : (by > y1 ? by - y1 : 0);
      return Math.sqrt(dx * dx + dy * dy) - r;
    }
    if (obs.type === "shutter_gate") {
      var ap = getShutterAperture(obs, obsTime || 0);
      var y0s = obs.y;
      var y1s = obs.y + obs.h;
      var dyS = by < y0s ? y0s - by : (by > y1s ? by - y1s : 0);
      var best = Infinity;
      if (ap.leftW > 0) {
        var lx0 = ap.leftX;
        var lx1 = ap.leftX + ap.leftW;
        var dxL = bx < lx0 ? lx0 - bx : (bx > lx1 ? bx - lx1 : 0);
        best = Math.min(best, Math.sqrt(dxL * dxL + dyS * dyS) - r);
      }
      if (ap.rightW > 0) {
        var rx0 = ap.rightX;
        var rx1 = ap.rightX + ap.rightW;
        var dxR = bx < rx0 ? rx0 - bx : (bx > rx1 ? bx - rx1 : 0);
        best = Math.min(best, Math.sqrt(dxR * dxR + dyS * dyS) - r);
      }
      return best;
    }
    if (obs.type === "rot_bar") {
      var dxR2 = bx - obs.x;
      var dyR2 = by - obs.y;
      if (Math.abs(dxR2) > obs.len || Math.abs(dyR2) > obs.len) return Infinity;
      var ang = getRotBarAngle(obs, obsTime || 0);
      var c = Math.cos(-ang), s = Math.sin(-ang);
      var lx = dxR2 * c - dyR2 * s;
      var ly = dxR2 * s + dyR2 * c;
      var ex = Math.max(0, Math.abs(lx) - obs.len * 0.5);
      var ey = Math.max(0, Math.abs(ly) - obs.thick * 0.5);
      return Math.sqrt(ex * ex + ey * ey) - r;
    }
    if (obs.type === "rot_cross") {
      var dxC = bx - obs.x;
      var dyC = by - obs.y;
      if (Math.abs(dxC) > obs.len || Math.abs(dyC) > obs.len) return Infinity;
      var angC = getRotBarAngle(obs, obsTime || 0);
      var c1 = Math.cos(-angC), s1 = Math.sin(-angC);
      var lx1 = dxC * c1 - dyC * s1;
      var ly1 = dxC * s1 + dyC * c1;
      var ex1 = Math.max(0, Math.abs(lx1) - obs.len * 0.5);
      var ey1 = Math.max(0, Math.abs(ly1) - obs.thick * 0.5);
      var d1 = Math.sqrt(ex1 * ex1 + ey1 * ey1) - r;
      var ex2 = Math.max(0, Math.abs(ly1) - obs.len * 0.5);
      var ey2 = Math.max(0, Math.abs(-lx1) - obs.thick * 0.5);
      var d2 = Math.sqrt(ex2 * ex2 + ey2 * ey2) - r;
      return d1 < d2 ? d1 : d2;
    }
    if (obs.type === "hex") {
      var hr2 = obs.r || 0.068;
      if (Math.abs(bx - obs.x) > hr2 + 0.16 || Math.abs(by - obs.y) > hr2 + 0.16) return Infinity;
      return hexSignedDist(bx, by, obs.x, obs.y, hr2) - r;
    }
    if (obs.type === "chevron") {
      var chw2 = (obs.w || 0.16) * 0.5;
      var chh2 = (obs.h || 0.11) * 0.5;
      if (Math.abs(bx - obs.x) > chw2 + 0.16 || Math.abs(by - obs.y) > chh2 + 0.16) return Infinity;
      return chevronSignedInfo(bx, by, obs).dist - r;
    }
    if (obs.type === "diag") {
      if (by < obs.y0 - 0.14 || by > obs.y1 + 0.14) return Infinity;
      var span = obs.y1 - obs.y0;
      var u = span > 0 ? clamp((by - obs.y0) / span, 0, 1) : 0;
      var cx = obs.x0 + (obs.x1 - obs.x0) * u;
      var hw = obs.w * 0.5;
      var ddx = Math.max(0, Math.abs(bx - cx) - hw);
      var ddy = by < obs.y0 ? obs.y0 - by : (by > obs.y1 ? by - obs.y1 : 0);
      return Math.sqrt(ddx * ddx + ddy * ddy) - r;
    }
    if (obs.type === "diamond") {
      var dx2 = Math.abs(bx - obs.x);
      var dy2 = Math.abs(by - obs.y);
      var d = (dx2 / obs.rx + dy2 / obs.ry - 1) * Math.min(obs.rx, obs.ry);
      return d - r * 0.85;
    }
    return Infinity;
  }

  // =========================================================================
  // ARCHITECTURAL BLUEPRINT BUILDERS
  // =========================================================================
  function B(y, x, w, h, accent) {
    return { type: "block", y: y, h: h || SLAB_H, x: x, w: w, accent: accent || null };
  }
  function Sq(y, cx, size, accent) {
    var s = size || SQ_SIZE;
    return { type: "block", y: y - s * 0.5, h: s, x: cx - s * 0.5, w: s, accent: accent || null, isSquare: true };
  }
  function L(y, rightX, accent, h) {
    var x1 = clamp(rightX, 0.08, 0.94);
    return { type: "block", y: y, h: h || SLAB_H, x: 0.06, w: Math.max(0.02, x1 - 0.06), accent: accent || null };
  }
  function R(y, leftX, accent, h) {
    var x0 = clamp(leftX, 0.06, 0.92);
    return { type: "block", y: y, h: h || SLAB_H, x: x0, w: Math.max(0.02, 0.94 - x0), accent: accent || null };
  }
  function G(y, cx, gapW, accent) {
    var gL = cx - gapW * 0.5;
    var gR = cx + gapW * 0.5;
    var out = [];
    if (gL > 0.085) out.push(L(y, gL, accent, SLAB_H));
    if (gR < 0.915) out.push(R(y, gR, accent, SLAB_H));
    return out;
  }
  function SplitGate(y, cx, innerW, outerGap) {
    var iw = Math.min(innerW || 0.082, 0.076);
    var out = [B(y, cx - iw * 0.5, iw, SLAB_H, "split")];
    if (outerGap && outerGap > 0) {
      var og = Math.max(outerGap, 0.66);
      var oL = cx - og * 0.5;
      var oR = cx + og * 0.5;
      if (oL > 0.095) out.push(L(y, oL, "crimson", SLAB_H));
      if (oR < 0.905) out.push(R(y, oR, "blue", SLAB_H));
    }
    return out;
  }
  // Dual sleek pillars threading the 2 internal gaps of a 3-ray Triad (spread 0.26 -> step 0.13)
  function TriSplitGate(y, cx, pillarW, outerGap) {
    var out = [];
    // Place an active asymmetric monolith barrier forcing crisp left/right triad slalom with >=0.18 safe corridor
    if (cx < 0.48) {
      out.push(R(y, 0.64, "blue", SLAB_H));
      out.push(L(y, 0.14, "crimson", SLAB_H));
    } else if (cx > 0.52) {
      out.push(L(y, 0.36, "crimson", SLAB_H));
      out.push(R(y, 0.86, "blue", SLAB_H));
    } else {
      // Centered triad: sleek framing arch + offset diamond crystal
      out.push(L(y, 0.22, "crimson", SLAB_H));
      out.push(R(y, 0.78, "blue", SLAB_H));
    }
    return out;
  }
  function DiagChute(y0, y1, cx0, cx1, gapW, accent) {
    var hw = gapW * 0.5;
    var out = [];
    if (Math.min(cx0, cx1) - hw > 0.09) {
      out.push({ type: "diag", y0: y0, y1: y1, x0: cx0 - hw, x1: cx1 - hw, w: DIAG_W, accent: accent || null });
    }
    if (Math.max(cx0, cx1) + hw < 0.91) {
      out.push({ type: "diag", y0: y0, y1: y1, x0: cx0 + hw, x1: cx1 + hw, w: DIAG_W, accent: accent || null });
    }
    return out;
  }
  function D(y0, y1, x0, x1, accent) {
    return { type: "diag", y0: y0, y1: y1, x0: x0, x1: x1, w: DIAG_W, accent: accent || null };
  }
  function Dia(y, cx, r, accent) {
    var rad = r || DIA_R;
    return { type: "diamond", y: y, x: cx, rx: rad, ry: rad, accent: accent || null };
  }
  function Rot(y, cx, len, omega, angle0, accent) {
    return {
      type: "rot_bar",
      y: y,
      x: cx === undefined ? 0.50 : cx,
      len: len || 0.34,
      thick: ROT_THICK,
      omega: omega || 1.45,
      angle0: angle0 || 0,
      accent: accent || null
    };
  }
  function Cross(y, cx, len, omega, angle0, accent) {
    return {
      type: "rot_cross",
      y: y,
      x: cx === undefined ? 0.50 : cx,
      len: len || 0.30,
      thick: ROT_THICK,
      omega: omega || 1.25,
      angle0: angle0 || 0,
      accent: accent || null
    };
  }
  function Hex(y, cx, r, accent) {
    return {
      type: "hex",
      y: y,
      x: cx === undefined ? 0.50 : cx,
      r: r || 0.068,
      accent: accent || null
    };
  }
  function Wedge(y, cx, w, h, dir, accent) {
    return {
      type: "chevron",
      y: y,
      x: cx === undefined ? 0.50 : cx,
      w: w || 0.16,
      h: h || 0.11,
      dir: dir || 1,
      accent: accent || null
    };
  }
  function MB(y, baseX, w, amp, freq, phase, accent) {
    return { type: "moving_block", y: y, h: SLAB_H, baseX: baseX, w: w, amp: amp, freq: freq, phase: phase || 0, accent: accent || "violet" };
  }
  function PB(y, x, w, period, duty, phase, accent) {
    return { type: "phase_block", y: y, h: THIN_H, x: x, w: w, period: period || 2.0, duty: duty || 0.45, phase: phase || 0, accent: accent || "violet" };
  }
  function CG(y, x, w, passRole) {
    return { type: "color_gate", y: y, h: THIN_H, x: x, w: w, passRole: passRole, accent: passRole };
  }
  function CGMulti(y, x, w, passRoles, accent) {
    return {
      type: "color_gate",
      y: y,
      h: THIN_H,
      x: x,
      w: w,
      passRole: passRoles[0],
      passRoles: passRoles.slice(),
      accent: accent || passRoles[0]
    };
  }
  function DualColorWall(y, seamX) {
    var s = clamp(seamX, 0.24, 0.76);
    return [
      CG(y, 0.06, s - 0.06, "crimson"),
      CG(y, s, 0.94 - s, "blue")
    ];
  }
  function SpectrumWall(y, count, centerX, spread) {
    var cnt = count || 3;
    var cx = centerX === undefined ? 0.50 : centerX;
    var sp = spread === undefined ? (DEFAULT_SPREAD[cnt] || 0.26) : spread;
    var roles = roleSetRef(cnt);
    var step = cnt > 1 ? sp / (cnt - 1) : 0.24;
    var edgePad = cnt >= 7 ? 0.016 : 0.008;
    var bandStart = cx - sp * 0.5 - step * 0.5 - edgePad;
    var bandEnd = cx + sp * 0.5 + step * 0.5 + edgePad;
    var out = [];

    if (bandStart > PHYSICS.X_MIN + 0.02) {
      out.push(L(y, bandStart, roles[0], THIN_H));
    }
    for (var i = 0; i < cnt; i++) {
      var x0 = i === 0 ? bandStart : (cx - sp * 0.5 - step * 0.5 + i * step);
      var x1 = i === cnt - 1 ? bandEnd : (cx - sp * 0.5 - step * 0.5 + (i + 1) * step);
      x0 = Math.max(PHYSICS.X_MIN, x0);
      x1 = Math.min(PHYSICS.X_MAX, x1);
      if (x1 > x0 + 0.005) {
        out.push(CG(y, x0, x1 - x0, roles[i]));
      }
    }
    if (bandEnd < PHYSICS.X_MAX - 0.02) {
      out.push(R(y, bandEnd, roles[cnt - 1], THIN_H));
    }
    return out;
  }
  function WarmCoolWall(y, seamX) {
    var s = clamp(seamX === undefined ? 0.50 : seamX, 0.22, 0.78);
    return [
      CGMulti(y, PHYSICS.X_MIN, s - PHYSICS.X_MIN, ["crimson", "amber", "gold"], "amber"),
      CGMulti(y, s, PHYSICS.X_MAX - s, ["emerald", "blue", "indigo", "violet"], "blue")
    ];
  }
  function Lens(y0, y1, scale, ramp) {
    return { type: "lens_zone", y0: y0, y1: y1, scale: scale, ramp: ramp === undefined ? 0.28 : ramp };
  }
  function Shutter(y, cx, minGap, maxGap, freq, phase, accent) {
    return {
      type: "shutter_gate",
      y: y,
      h: SLAB_H,
      cx: cx === undefined ? 0.50 : cx,
      minGap: minGap,
      maxGap: maxGap,
      freq: freq === undefined ? 0.44 : freq,
      phase: phase || 0,
      accent: accent || "cyan"
    };
  }
  function Res(y, x, role) {
    return { type: "resonance_node", y: y, x: x, r: 0.028, role: role || "white" };
  }
  function Mirror(y0, y1) { return { type: "mirror_zone", y0: y0, y1: y1 }; }
  function Overdrive(y0, y1, mult) { return { type: "overdrive_zone", y0: y0, y1: y1, mult: mult || 1.16 }; }
  function Split(y, x, count, spread) {
    var cnt = count || 2;
    var obj = { type: "prism_split", y: y, x: x === undefined ? 0.50 : x, count: cnt };
    if (spread !== undefined) obj.spread = spread;
    return obj;
  }
  function Merge(y, x, finale) { return { type: "prism_merge", y: y, x: x === undefined ? 0.50 : x, finale: !!finale }; }
  function CP(y) { return { type: "checkpoint", y: y }; }

  function flatten() {
    var res = [];
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (Array.isArray(a)) {
        for (var j = 0; j < a.length; j++) res.push(a[j]);
      } else if (a) {
        res.push(a);
      }
    }
    return res;
  }

  // =========================================================================
  // 36 ARCHITECTURAL CHAPTERS · 6 ACTS (1 -> 2 -> 3 -> 4 -> 5 -> 7 RAYS)
  // =========================================================================
  var LEVELS = [
    // =======================================================================
    // ACT I · MASKE (I - VI · 1 -> 2 rays · FREE)
    // =======================================================================
    {
      index: 0, numeral: "1", act: 0, maxRays: 1, title: "Düz Çizgi",
      quote: "Yıllarca dümdüz gittim. Ne sağa saptım ne sola… ta ki ilk duvara kadar.",
      voiceKey: "ch01", music: "beam", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.58, length: 13.4, startX: 0.50, hasPrism: false,
      tutorialCues: [
        { y0: 0.30, y1: 1.75, key: "holdLeft", side: "left" },
        { y0: 1.85, y1: 2.90, key: "holdRight", side: "right" },
        { y0: 3.00, y1: 4.15, key: "resonanceCue", side: "center" },
        { y0: 4.25, y1: 5.85, key: "releasePull", side: "center" },
        { y0: 8.40, y1: 10.60, key: "nearMissCue", side: "center" }
      ],
      objects: flatten(
        G(1.85, 0.32, 0.30),
        G(2.95, 0.68, 0.30),
        Res(3.55, 0.68, "white"),
        L(4.05, 0.44),
        R(5.05, 0.56),
        Dia(6.10, 0.50, 0.072),
        DiagChute(7.00, 8.15, 0.40, 0.64, 0.32),
        G(9.05, 0.34, 0.28),
        G(10.05, 0.66, 0.28),
        Res(10.55, 0.50, "white"),
        Dia(11.05, 0.30, 0.064),
        Dia(11.05, 0.70, 0.064),
        G(12.20, 0.50, 0.30),
        Res(9.65, 0.5, "white")
      )
    },

    {
      index: 1, numeral: "2", act: 0, maxRays: 1, title: "Sapma",
      quote: "Kırılmak can yakmadı. Asıl zor olan hangi yöne çekildiğimi kabul etmekti.",
      voiceKey: "ch02", music: "beam", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.63, length: 15.6, startX: 0.50, hasPrism: false,
      tutorialCues: [
        { y0: 0.40, y1: 1.95, key: "holdRight", side: "right" },
        { y0: 2.05, y1: 3.15, key: "holdLeft", side: "left" },
        { y0: 5.50, y1: 7.05, key: "releasePull", side: "center" }
      ],
      objects: flatten(
        G(1.75, 0.68, 0.26),
        G(2.65, 0.32, 0.26),
        DiagChute(3.45, 4.75, 0.36, 0.66, 0.28),
        L(5.55, 0.52),
        R(6.45, 0.48),
        Res(7.05, 0.30, "white"),
        Rot(7.65, 0.50, 0.34, 1.35, 0.2),
        CP(8.60),
        Sq(9.45, 0.34),
        Sq(9.45, 0.66),
        G(10.40, 0.70, 0.24),
        G(11.30, 0.30, 0.24),
        DiagChute(12.10, 13.35, 0.34, 0.62, 0.28),
        Res(13.80, 0.62, "white"),
        Dia(14.25, 0.50, 0.072),
        G(14.95, 0.50, 0.28),
        Res(11.23, 0.5, "white")
      )
    },

    {
      index: 2, numeral: "3", act: 0, maxRays: 2, title: "Prizma",
      quote: "Ve camdan geçtim. Tek sandığım sesim bir anda iki ayrı yankıya bölündü.",
      voiceKey: "ch03", music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.62, length: 17.4, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 3.60, y1: 5.30, key: "prismSplit", side: "center" },
        { y0: 13.30, y1: 14.60, key: "prismMerge", side: "center" }
      ],
      objects: flatten(
        G(1.75, 0.34, 0.26),
        G(2.65, 0.66, 0.26),
        Dia(3.55, 0.50, 0.068),
        Split(4.45, 0.50, 2),
        SplitGate(5.55, 0.50, 0.10, 0.60),
        Res(6.10, 0.38, "crimson"),
        SplitGate(6.65, 0.38, 0.10, 0.58),
        SplitGate(7.75, 0.62, 0.10, 0.58),
        Dia(8.85, 0.50, 0.062, "split"),
        CP(9.75),
        SplitGate(10.65, 0.42, 0.105, 0.56),
        Res(11.20, 0.70, "blue"),
        SplitGate(11.75, 0.58, 0.105, 0.56),
        Sq(12.85, 0.50, 0.10, "split"),
        Merge(13.90, 0.50, false),
        Rot(15.00, 0.50, 0.34, -1.40, 0.5),
        G(16.05, 0.36, 0.24),
        G(16.80, 0.64, 0.24),
        Res(12.53, 0.62, "blue")
      )
    },

    {
      index: 3, numeral: "4", act: 0, maxRays: 2, title: "İki Yankı",
      quote: "Biri ateşti, biri buz. Biri kaçmak istedi, diğeri kalmak.",
      voiceKey: "ch04", music: "prism", hookBefore: "hook2", cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 19.2, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.34, 0.24),
        G(2.45, 0.66, 0.24),
        Rot(3.45, 0.50, 0.36, 1.50, 0.0),
        Split(4.50, 0.50, 2),
        SplitGate(5.55, 0.50, 0.105, 0.56),
        D(6.40, 7.65, 0.42, 0.60, "split"),
        Res(8.10, 0.26, "crimson"),
        SplitGate(8.55, 0.38, 0.105, 0.56),
        SplitGate(9.55, 0.62, 0.105, 0.56),
        CP(10.45),
        Dia(11.35, 0.44, 0.060, "split"),
        L(11.35 - SLAB_H * 0.5, 0.16, "crimson"),
        Dia(12.35, 0.56, 0.060, "split"),
        R(12.35 - SLAB_H * 0.5, 0.84, "blue"),
        D(13.25, 14.50, 0.58, 0.40, "split"),
        Res(14.95, 0.64, "blue"),
        SplitGate(15.40, 0.52, 0.105, 0.54),
        Merge(16.40, 0.50, false),
        Rot(17.45, 0.50, 0.36, -1.60, 0.9),
        G(18.45, 0.50, 0.24),
        Res(13.82, 0.62, "blue")
      )
    },

    {
      index: 4, numeral: "5", act: 0, maxRays: 2, title: "Daralma",
      quote: "Duvarlar üstüne gelmiyor. Sadece saklanacak yerin kalmadı.",
      voiceKey: "ch05", music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 20.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.30, 0.22),
        G(2.40, 0.70, 0.22),
        G(3.15, 0.36, 0.22),
        Rot(4.15, 0.38, 0.30, 1.65, 0.2),
        Rot(5.15, 0.62, 0.30, -1.65, 0.8),
        Split(6.15, 0.50, 2),
        SplitGate(7.20, 0.50, 0.11, 0.54),
        Res(7.70, 0.26, "crimson"),
        SplitGate(8.15, 0.38, 0.105, 0.54),
        SplitGate(9.10, 0.62, 0.105, 0.54),
        SplitGate(10.05, 0.42, 0.105, 0.54),
        CP(10.95),
        D(11.75, 13.05, 0.40, 0.60, "split"),
        Dia(13.95, 0.50, 0.056, "split"),
        L(13.95 - SLAB_H * 0.5, 0.13, "crimson"),
        R(13.95 - SLAB_H * 0.5, 0.87, "blue"),
        Res(14.45, 0.70, "blue"),
        SplitGate(14.95, 0.58, 0.11, 0.54),
        SplitGate(15.90, 0.40, 0.11, 0.54),
        Merge(16.90, 0.50, false),
        DiagChute(17.70, 18.85, 0.64, 0.34, 0.24),
        G(19.60, 0.68, 0.22),
        G(20.25, 0.36, 0.22),
        Res(15.39, 0.62, "blue")
      )
    },

    {
      index: 5, numeral: "6", act: 0, maxRays: 2, title: "Birleşme Eşiği",
      quote: "İki renk yeniden birbirine yaklaştı. Tam yeniden bütün olacaktım…",
      voiceKey: "ch06", music: "prism", hookBefore: null, cliffhangerAfter: true, isFinale: false,
      speed: 0.70, length: 22.4, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.68, 0.22),
        G(2.40, 0.32, 0.22),
        DiagChute(3.10, 4.30, 0.34, 0.64, 0.25),
        Rot(5.25, 0.50, 0.36, 1.70, 0.4),
        Split(6.25, 0.50, 2),
        SplitGate(7.30, 0.50, 0.11, 0.54),
        SplitGate(8.25, 0.60, 0.11, 0.54),
        Res(8.75, 0.28, "crimson"),
        SplitGate(9.20, 0.40, 0.11, 0.54),
        Dia(10.15, 0.50, 0.062, "split"),
        CP(11.05),
        Merge(11.65, 0.50, false),
        Rot(12.70, 0.36, 0.30, -1.75, 0.1),
        Rot(13.65, 0.64, 0.30, 1.75, 0.9),
        Split(14.65, 0.50, 2),
        SplitGate(15.70, 0.42, 0.11, 0.54),
        D(16.55, 17.85, 0.42, 0.60, "split"),
        Res(18.30, 0.68, "blue"),
        SplitGate(18.75, 0.56, 0.11, 0.54),
        SplitGate(19.70, 0.44, 0.11, 0.54),
        Merge(20.75, 0.50, false),
        G(21.65, 0.50, 0.24),
        Res(16.13, 0.62, "blue")
      )
    },

    // =======================================================================
    // ACT II · YANSIMA (VII - XII · 2 -> 3 rays)
    // =======================================================================
    {
      index: 6, numeral: "7", act: 1, maxRays: 1, title: "Ters Ayna",
      quote: "Kendine söylediğin yalanlar yönünü şaşırttı. Sola kaçmak isterken sağa düşüyorsun.",
      voiceKey: "ch07", music: "prism", hookBefore: "hook_act2", cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 22.0, startX: 0.50, hasPrism: false,
      tutorialCues: [
        { y0: 4.30, y1: 5.95, key: "mirrorWarn", side: "center" }
      ],
      objects: flatten(
        G(1.70, 0.34, 0.26),
        G(2.50, 0.66, 0.26),
        Rot(3.50, 0.50, 0.34, 1.55, 0.0),
        Mirror(5.25, 11.20),
        G(6.10, 0.36, 0.28, "violet"),
        Res(6.55, 0.64, "white"),
        G(7.05, 0.64, 0.28, "violet"),
        L(8.00, 0.44, "violet"),
        R(8.95, 0.56, "violet"),
        Dia(9.90, 0.48, 0.056, "violet"),
        G(10.80, 0.38, 0.28, "violet"),
        CP(11.80),
        G(12.65, 0.66, 0.24),
        G(13.45, 0.34, 0.24),
        Rot(14.45, 0.50, 0.36, -1.65, 0.6),
        Mirror(15.65, 20.90),
        G(16.50, 0.64, 0.26, "violet"),
        G(17.40, 0.36, 0.26, "violet"),
        DiagChute(18.20, 19.40, 0.38, 0.64, 0.28, "violet"),
        Res(19.85, 0.50, "white"),
        G(20.30, 0.50, 0.28, "violet"),
        Res(15.84, 0.5, "white")
      )
    },

    {
      index: 7, numeral: "8", act: 1, maxRays: 2, title: "Seçici Geçiş",
      quote: "Öfken maviden geçemez, mantığın ateşten. Her duygunu kendi kapısından geçirmeyi öğren.",
      voiceKey: "ch08", music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 22.8, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 3.60, y1: 5.75, key: "geoShapesCue", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        G(2.45, 0.66, 0.26),
        Split(3.35, 0.50, 2),
        Wedge(4.60, 0.50, 0.14, 0.12, 1, "split"),
        Res(5.15, 0.38, "crimson"),
        Hex(5.70, 0.33, 0.050, "crimson"),
        Hex(6.75, 0.67, 0.050, "blue"),
        SplitGate(7.80, 0.50, 0.105, 0.54),
        Wedge(8.85, 0.40, 0.14, 0.11, -1, "split"),
        R(8.85 - SLAB_H * 0.5, 0.80, "blue"),
        Wedge(9.90, 0.60, 0.14, 0.11, -1, "split"),
        L(9.90 - SLAB_H * 0.5, 0.20, "crimson"),
        CP(10.80),
        Hex(11.75, 0.42, 0.050, "split"),
        Hex(11.75, 0.14, 0.042, "crimson"),
        SplitGate(12.80, 0.58, 0.105, 0.54),
        Wedge(13.85, 0.56, 0.14, 0.12, 1, "split"),
        Res(14.45, 0.62, "blue"),
        Hex(14.95, 0.34, 0.050, "crimson"),
        Dia(16.00, 0.50, 0.060, "split"),
        Wedge(17.05, 0.50, 0.14, 0.12, 1, "split"),
        Hex(18.05, 0.36, 0.050, "crimson"),
        Hex(19.05, 0.64, 0.050, "blue"),
        Merge(20.05, 0.50, false),
        Rot(21.05, 0.50, 0.34, 1.65, 0.3),
        G(22.05, 0.50, 0.26),
        Res(16.50, 0.62, "blue")
      )
    },

    {
      index: 8, numeral: "9", act: 1, maxRays: 2, title: "Koridor",
      quote: "Keskin köşelerde yavaşlayamazsın, yalnızca doğru anda kırılırsın.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 23.6, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 1.70, y1: 3.45, key: "movingCue", side: "center" },
        { y0: 4.55, y1: 6.25, key: "crossCue", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.66, 0.24),
        MB(2.55, 0.38, 0.22, 0.18, 0.42, 0.0, "white"),
        DiagChute(3.40, 4.60, 0.64, 0.34, 0.26),
        Cross(5.55, 0.50, 0.32, -1.20, 0.2, "cyan"),
        Split(6.50, 0.50, 2),
        SplitGate(7.55, 0.50, 0.105, 0.54),
        MB(8.60, 0.45, 0.10, 0.14, 0.40, 0.6, "split"),
        Res(9.10, 0.26, "crimson"),
        Wedge(9.65, 0.38, 0.14, 0.11, 1, "split"),
        SplitGate(10.70, 0.60, 0.105, 0.54),
        CP(11.65),
        D(12.45, 13.75, 0.40, 0.60, "split"),
        Hex(14.70, 0.60, 0.056, "split"),
        Hex(14.70, 0.14, 0.044, "crimson"),
        MB(15.75, 0.45, 0.10, 0.14, 0.44, 1.4, "split"),
        Res(16.25, 0.54, "blue"),
        SplitGate(16.80, 0.42, 0.105, 0.54),
        Wedge(17.85, 0.48, 0.14, 0.11, -1, "split"),
        Merge(18.90, 0.50, false),
        Cross(19.95, 0.38, 0.28, 1.25, 0.0, "cyan"),
        Cross(20.95, 0.62, 0.28, -1.25, 0.7, "violet"),
        MB(21.95, 0.38, 0.22, 0.18, 0.45, 2.0, "white"),
        G(22.85, 0.50, 0.26),
        Res(17.46, 0.62, "blue")
      )
    },

    {
      index: 9, numeral: "10", act: 1, maxRays: 3, title: "Üçlü Işık",
      quote: "İki yarının ortasında üçüncü bir ses doğdu: ne kaçan, ne kalan, sadece gören.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 24.0, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 1.60, y1: 3.20, key: "phaseGate", side: "center" },
        { y0: 3.30, y1: 5.30, key: "prismTriad", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.50, 0.28),
        PB(2.65, 0.06, 0.42, 1.95, 0.42, 0.0),
        PB(2.65, 0.52, 0.42, 1.95, 0.42, 0.5),
        Split(3.75, 0.50, 3),
        TriSplitGate(4.95, 0.50, 0.042, 0.68),
        Res(5.55, 0.50, "emerald"),
        Hex(6.15, 0.16, 0.056, "crimson"),
        Hex(6.15, 0.84, 0.056, "blue"),
        TriSplitGate(7.35, 0.44, 0.040, 0.66),
        Wedge(8.55, 0.16, 0.14, 0.12, 1, "crimson"),
        Wedge(8.55, 0.84, 0.14, 0.12, -1, "blue"),
        TriSplitGate(9.75, 0.54, 0.040, 0.66),
        Res(10.35, 0.41, "crimson"),
        CP(10.85),
        Hex(11.90, 0.18, 0.058, "emerald"),
        Hex(11.90, 0.82, 0.058, "emerald"),
        TriSplitGate(13.10, 0.50, 0.042, 0.66),
        PB(14.30, 0.45, 0.10, 2.00, 0.42, 0.2, "emerald"),
        L(14.30, 0.18, "crimson", THIN_H),
        R(14.30, 0.82, "blue", THIN_H),
        Wedge(15.50, 0.20, 0.14, 0.12, 1, "cyan"),
        Res(16.10, 0.54, "emerald"),
        TriSplitGate(16.70, 0.46, 0.042, 0.66),
        Hex(17.90, 0.80, 0.058, "cyan"),
        Merge(19.15, 0.50, false),
        Cross(20.25, 0.50, 0.32, 1.25, 0.2, "emerald"),
        DiagChute(21.20, 22.35, 0.38, 0.62, 0.28),
        G(23.15, 0.50, 0.28)
      )
    },

    {
      index: 10, numeral: "11", act: 1, maxRays: 3, title: "Kör Işık",
      quote: "Yön duygumu kaybettiğimde üç rengin dengesine tutundum.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.70, length: 24.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        G(2.50, 0.66, 0.26),
        Split(3.45, 0.50, 3),
        Hex(4.65, 0.16, 0.056, "crimson"),
        Hex(4.65, 0.84, 0.056, "blue"),
        TriSplitGate(5.85, 0.56, 0.040, 0.66),
        Mirror(6.85, 12.60),
        TriSplitGate(7.75, 0.44, 0.040, 0.68),
        Res(8.35, 0.44, "emerald"),
        Wedge(8.95, 0.18, 0.14, 0.12, 1, "violet"),
        Wedge(8.95, 0.82, 0.14, 0.12, 1, "violet"),
        TriSplitGate(10.15, 0.50, 0.040, 0.68),
        Hex(11.35, 0.80, 0.058, "violet"),
        CP(13.10),
        MB(14.10, 0.46, 0.08, 0.14, 0.40, 0.3, "emerald"),
        L(14.10, 0.16, "crimson"),
        R(14.10, 0.84, "blue"),
        Wedge(15.30, 0.20, 0.15, 0.12, -1, "emerald"),
        TriSplitGate(16.50, 0.44, 0.042, 0.66),
        Res(17.10, 0.69, "blue"),
        Hex(17.70, 0.16, 0.056, "cyan"),
        Hex(17.70, 0.84, 0.056, "cyan"),
        TriSplitGate(18.90, 0.50, 0.042, 0.66),
        Merge(20.15, 0.50, false),
        Cross(21.25, 0.50, 0.32, -1.25, 0.5, "violet"),
        G(22.35, 0.64, 0.26),
        G(23.25, 0.36, 0.26),
        G(24.05, 0.50, 0.28),
        Res(18.35, 0.50, "emerald")
      )
    },

    {
      index: 11, numeral: "12", act: 1, maxRays: 3, title: "Yüzleşme",
      quote: "Karanlıktaki hiçbir duvar, kendi yarattığın kadar keskin değildi.",
      voiceKey: "ch12", music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.71, length: 25.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.66, 0.26),
        Cross(2.65, 0.36, 0.28, 1.30, 0.0, "cyan"),
        Cross(3.60, 0.64, 0.28, -1.30, 0.8, "violet"),
        Split(4.65, 0.50, 3),
        Wedge(5.85, 0.82, 0.14, 0.12, 1, "blue"),
        TriSplitGate(7.05, 0.56, 0.042, 0.66),
        Res(7.65, 0.56, "emerald"),
        PB(8.25, 0.45, 0.10, 1.85, 0.36, 0.68, "emerald"),
        Hex(9.45, 0.16, 0.056, "crimson"),
        Hex(9.45, 0.84, 0.056, "blue"),
        Merge(10.65, 0.50, false),
        CP(11.35),
        Mirror(12.20, 17.30),
        G(13.05, 0.66, 0.26, "violet"),
        PB(14.15, 0.06, 0.44, 1.90, 0.42, 0.0, "violet"),
        PB(14.15, 0.50, 0.44, 1.90, 0.42, 0.5, "violet"),
        G(15.25, 0.34, 0.26, "violet"),
        Cross(16.35, 0.50, 0.32, 1.25, 0.4, "violet"),
        Split(18.00, 0.50, 3),
        TriSplitGate(19.20, 0.44, 0.042, 0.66),
        Wedge(20.40, 0.18, 0.14, 0.12, -1, "emerald"),
        Res(21.00, 0.43, "crimson"),
        TriSplitGate(21.60, 0.50, 0.042, 0.66),
        Merge(22.80, 0.50, false),
        Hex(23.80, 0.64, 0.064, "cyan"),
        Wedge(24.75, 0.34, 0.18, 0.12, 1, "violet"),
        Res(18.58, 0.50, "emerald")
      )
    },

    // =======================================================================
    // ACT III · KIRINIM (XIII - XVIII · 3 -> 4 rays)
    // =======================================================================
    {
      index: 12, numeral: "13", act: 2, maxRays: 3, title: "İvme",
      quote: "Düşünmeyi bırak. Sen artık ışığın kendisisin.",
      voiceKey: "ch13", music: "fracture", hookBefore: "hook_act3", cliffhangerAfter: false, isFinale: false,
      speed: 0.72, length: 25.4, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 1.80, y1: 3.90, key: "overdrive", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        Overdrive(2.45, 7.80, 1.15),
        Wedge(3.15, 0.28, 0.20, 0.14, 1, "cyan"),
        DiagChute(4.15, 5.55, 0.62, 0.36, 0.28),
        Cross(6.65, 0.50, 0.32, 1.30, 0.2, "cyan"),
        Split(8.15, 0.50, 3),
        TriSplitGate(9.35, 0.50, 0.040, 0.66),
        Res(9.95, 0.50, "emerald"),
        Hex(10.55, 0.16, 0.056, "crimson"),
        Hex(10.55, 0.84, 0.056, "blue"),
        TriSplitGate(11.75, 0.56, 0.040, 0.66),
        CP(12.65),
        Wedge(13.65, 0.82, 0.14, 0.12, 1, "emerald"),
        TriSplitGate(14.85, 0.44, 0.040, 0.66),
        Res(15.45, 0.57, "blue"),
        Hex(16.05, 0.18, 0.058, "emerald"),
        Hex(16.05, 0.82, 0.058, "blue"),
        Merge(17.25, 0.50, false),
        Overdrive(18.00, 23.60, 1.16),
        Cross(19.00, 0.38, 0.28, -1.35, 0.1, "cyan"),
        Cross(20.15, 0.62, 0.28, 1.35, 0.8, "violet"),
        Wedge(21.30, 0.72, 0.18, 0.12, -1, "gold"),
        Hex(22.50, 0.28, 0.066, "cyan"),
        G(23.95, 0.50, 0.28),
        Res(18.29, 0.50, "white")
      )
    },

    {
      index: 13, numeral: "14", act: 2, maxRays: 3, title: "Çift Prizma",
      quote: "Ayrılmak ve birleşmek artık tek bir nefesin iki yarısı.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 26.2, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        Split(1.65, 0.50, 3),
        TriSplitGate(2.85, 0.44, 0.042, 0.66),
        Wedge(4.05, 0.18, 0.14, 0.12, 1, "crimson"),
        Res(4.65, 0.56, "emerald"),
        TriSplitGate(5.25, 0.50, 0.042, 0.66),
        Merge(6.40, 0.50, false),
        Cross(7.55, 0.50, 0.30, 1.25, 0.45, "cyan"),
        Hex(8.60, 0.68, 0.064, "violet"),
        Split(9.65, 0.50, 3),
        Hex(10.85, 0.18, 0.056, "crimson"),
        Hex(10.85, 0.82, 0.056, "blue"),
        MB(12.05, 0.46, 0.08, 0.14, 0.40, 0.6, "emerald"),
        L(12.05, 0.16, "crimson"),
        R(12.05, 0.84, "blue"),
        CP(12.95),
        TriSplitGate(13.95, 0.56, 0.042, 0.66),
        Wedge(15.15, 0.82, 0.14, 0.12, -1, "blue"),
        Merge(16.35, 0.50, false),
        DiagChute(17.35, 18.65, 0.34, 0.66, 0.28),
        Split(19.65, 0.50, 3),
        Res(20.25, 0.50, "emerald"),
        TriSplitGate(20.85, 0.46, 0.042, 0.66),
        Hex(22.05, 0.16, 0.058, "emerald"),
        Hex(22.05, 0.84, 0.058, "emerald"),
        Merge(23.25, 0.50, false),
        Cross(24.35, 0.50, 0.32, -1.35, 0.6, "gold"),
        G(25.35, 0.50, 0.28),
        Res(18.86, 0.50, "white")
      )
    },

    {
      index: 14, numeral: "15", act: 2, maxRays: 4, title: "Hız Işığı",
      quote: "Dört ayrı renk hızla akarken zaman düz bir cam gibi kırılıyor.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 26.8, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 7.40, y1: 9.60, key: "prismQuartet", side: "center" }
      ],
      objects: flatten(
        Overdrive(1.40, 7.60, 1.15),
        G(2.15, 0.64, 0.28),
        Hex(3.35, 0.50, 0.066, "cyan"),
        G(4.55, 0.36, 0.28),
        Cross(5.75, 0.38, 0.28, 1.35, 0.2, "cyan"),
        Cross(6.85, 0.62, 0.28, -1.35, 0.7, "violet"),
        Split(8.15, 0.50, 4),
        Wedge(9.45, 0.18, 0.16, 0.13, 1, "crimson"),
        Wedge(9.45, 0.82, 0.16, 0.13, 1, "violet"),
        Res(10.05, 0.45, "gold"),
        Hex(10.70, 0.20, 0.060, "gold"),
        Hex(11.90, 0.80, 0.060, "blue"),
        CP(12.80),
        Wedge(13.90, 0.18, 0.16, 0.13, -1, "crimson"),
        L(15.05, 0.15, "crimson"),
        R(15.05, 0.85, "violet"),
        Hex(16.25, 0.80, 0.062, "cyan"),
        Res(16.85, 0.57, "blue"),
        Cross(17.55, 0.18, 0.24, 1.25, 0.3, "gold"),
        Wedge(18.70, 0.82, 0.16, 0.13, 1, "violet"),
        Merge(19.95, 0.50, false),
        Overdrive(20.65, 25.40, 1.16),
        Wedge(21.45, 0.68, 0.20, 0.14, 1, "gold"),
        Dia(22.65, 0.50, 0.066),
        Hex(23.85, 0.32, 0.066, "cyan"),
        G(25.35, 0.50, 0.28),
        Res(19.30, 0.55, "blue")
      )
    },

    {
      index: 15, numeral: "16", act: 2, maxRays: 4, title: "Kristal Labirent",
      quote: "Binlerce yansımanın içinden dört rengin gerçek çizgisini seçtim.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 27.2, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        Cross(2.70, 0.50, 0.32, 1.30, 0.1, "cyan"),
        Mirror(3.75, 9.20),
        G(4.65, 0.64, 0.28, "violet"),
        PB(5.80, 0.06, 0.44, 1.95, 0.42, 0.1, "violet"),
        PB(5.80, 0.50, 0.44, 1.95, 0.42, 0.6, "violet"),
        Hex(7.00, 0.70, 0.066, "violet"),
        Wedge(8.15, 0.50, 0.18, 0.13, 1, "violet"),
        Split(9.65, 0.50, 4),
        Hex(10.95, 0.18, 0.060, "crimson"),
        Hex(10.95, 0.82, 0.060, "violet"),
        Res(11.55, 0.55, "blue"),
        Wedge(12.20, 0.82, 0.16, 0.12, 1, "blue"),
        CP(13.15),
        Hex(14.15, 0.18, 0.060, "gold"),
        Wedge(15.35, 0.82, 0.16, 0.12, -1, "violet"),
        MB(16.55, 0.48, 0.04, 0.05, 0.34, 0.4, "gold"),
        L(16.55, 0.15, "crimson"),
        R(16.55, 0.85, "violet"),
        Hex(17.75, 0.16, 0.060, "cyan"),
        Hex(17.75, 0.84, 0.060, "cyan"),
        Res(18.35, 0.47, "gold"),
        Wedge(18.95, 0.20, 0.16, 0.12, 1, "crimson"),
        Merge(20.20, 0.50, false),
        Mirror(21.05, 25.40),
        Cross(22.05, 0.50, 0.30, -1.20, 1.1, "violet"),
        Hex(23.20, 0.70, 0.064, "violet"),
        Wedge(24.35, 0.30, 0.18, 0.13, 1, "violet"),
        G(25.95, 0.50, 0.28),
        Res(19.58, 0.55, "blue")
      )
    },

    {
      index: 16, numeral: "17", act: 2, maxRays: 4, title: "Son Kırılma",
      quote: "İki renkten dörde sıçramak artık bir düşüş değil, bir uyanış.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 27.6, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.66, 0.26),
        Split(2.75, 0.50, 2),
        SplitGate(3.95, 0.44, 0.10, 0.56),
        Wedge(5.10, 0.54, 0.14, 0.12, 1, "split"),
        Split(6.25, 0.50, 4),
        Hex(7.50, 0.18, 0.058, "crimson"),
        Hex(7.50, 0.82, 0.058, "violet"),
        Res(8.10, 0.43, "gold"),
        Wedge(8.75, 0.80, 0.16, 0.13, 1, "gold"),
        PB(9.90, 0.46, 0.08, 1.90, 0.42, 0.2, "gold"),
        L(9.90, 0.12, "crimson"),
        R(9.90, 0.88, "violet"),
        Hex(11.10, 0.18, 0.060, "cyan"),
        CP(12.10),
        Overdrive(12.70, 17.50, 1.14),
        Wedge(13.65, 0.18, 0.16, 0.13, -1, "crimson"),
        Cross(14.90, 0.82, 0.24, -1.25, 0.4, "violet"),
        Hex(16.20, 0.20, 0.060, "gold"),
        Merge(17.75, 0.50, false),
        Mirror(18.55, 23.00),
        G(19.45, 0.64, 0.28, "violet"),
        PB(20.60, 0.06, 0.44, 1.95, 0.42, 0.1, "violet"),
        PB(20.60, 0.50, 0.44, 1.95, 0.42, 0.6, "violet"),
        Hex(21.75, 0.68, 0.066, "violet"),
        Split(23.45, 0.50, 4),
        Res(24.20, 0.55, "blue"),
        Hex(24.75, 0.18, 0.058, "crimson"),
        Hex(24.75, 0.82, 0.058, "violet"),
        Merge(25.95, 0.50, false),
        G(26.90, 0.50, 0.28),
        Res(19.87, 0.50, "white")
      )
    },

    {
      index: 17, numeral: "18", act: 2, maxRays: 4, title: "Eşik Ötesi",
      quote: "Dört renk de aynı hizaya geldiğinde perdenin ardındaki mercek görünür.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.74, length: 28.4, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        Cross(2.70, 0.50, 0.32, 1.30, 0.2, "cyan"),
        Split(3.90, 0.50, 3),
        TriSplitGate(5.10, 0.50, 0.042, 0.66),
        Split(6.25, 0.50, 4),
        Hex(7.50, 0.18, 0.060, "crimson"),
        Hex(7.50, 0.82, 0.060, "violet"),
        Wedge(8.75, 0.18, 0.16, 0.13, 1, "gold"),
        Res(9.35, 0.47, "gold"),
        Wedge(9.95, 0.82, 0.16, 0.13, -1, "blue"),
        Merge(11.15, 0.50, false),
        CP(12.00),
        Mirror(12.65, 17.50),
        G(13.55, 0.36, 0.28, "violet"),
        Cross(14.70, 0.50, 0.34, -1.30, 0.4, "violet"),
        G(15.85, 0.64, 0.28, "violet"),
        Overdrive(17.90, 23.60, 1.14),
        Split(18.25, 0.50, 4),
        Hex(19.55, 0.82, 0.062, "cyan"),
        Wedge(20.80, 0.18, 0.16, 0.13, 1, "gold"),
        Res(21.45, 0.55, "blue"),
        Hex(22.10, 0.18, 0.060, "crimson"),
        Hex(23.30, 0.82, 0.060, "violet"),
        Merge(24.75, 0.50, false),
        Cross(25.95, 0.50, 0.32, 1.35, 0.3, "gold"),
        G(27.25, 0.50, 0.28),
        Res(20.45, 0.55, "blue")
      )
    },

    // =======================================================================
    // ACT IV · MERCEK (XIX - XXIV · 4 -> 5 rays · Lenses & Breathing Shutters)
    // =======================================================================
    {
      index: 18, numeral: "19", act: 3, maxRays: 4, title: "Odak Noktası",
      quote: "Dağılmak kolaydı. Şimdi ışığını tek bir noktaya toplayıp darlıktan geç.",
      voiceKey: "ch19", music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.72, length: 26.8, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 4.10, y1: 6.30, key: "lensFocus", side: "center" },
        { y0: 8.55, y1: 10.35, key: "lensWide", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.50, 0.28),
        Split(2.80, 0.50, 4),
        Hex(4.10, 0.18, 0.060, "crimson"),
        Hex(4.10, 0.82, 0.060, "violet"),
        Lens(4.70, 8.80, 0.52, 0.28),
        G(5.85, 0.50, 0.36, "cyan"),
        Res(6.45, 0.40, "gold"),
        Wedge(7.05, 0.20, 0.18, 0.12, 1, "cyan"),
        Hex(8.20, 0.80, 0.064, "cyan"),
        Wedge(9.80, 0.18, 0.16, 0.12, -1, "gold"),
        Wedge(11.00, 0.82, 0.16, 0.12, -1, "blue"),
        CP(12.00),
        Lens(12.50, 16.60, 0.50, 0.28),
        G(13.65, 0.50, 0.34, "cyan"),
        Cross(14.85, 0.22, 0.24, 1.25, 0.2, "cyan"),
        G(16.00, 0.38, 0.34, "cyan"),
        Hex(17.70, 0.18, 0.060, "gold"),
        Res(18.30, 0.47, "gold"),
        Lens(18.80, 22.40, 0.52, 0.28),
        G(19.95, 0.50, 0.36, "cyan"),
        Wedge(21.25, 0.78, 0.18, 0.12, 1, "cyan"),
        Hex(23.25, 0.18, 0.060, "crimson"),
        Hex(23.25, 0.82, 0.060, "violet"),
        Merge(24.60, 0.50, false),
        G(25.75, 0.50, 0.28),
        Res(19.30, 0.526, "blue")
      )
    },

    {
      index: 19, numeral: "20", act: 3, maxRays: 4, title: "Diyafram",
      quote: "Açılıp kapanan kapılar seninle yarışmıyor; sadece ritmini ölçüyor.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.72, length: 27.2, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 1.40, y1: 3.40, key: "shutterGate", side: "center" }
      ],
      objects: flatten(
        Shutter(1.85, 0.50, 0.31, 0.48, 0.44, 0.0, "cyan"),
        Shutter(3.10, 0.42, 0.31, 0.48, 0.44, 1.1, "cyan"),
        Split(4.35, 0.50, 4),
        Shutter(5.65, 0.50, 0.44, 0.68, 0.42, 0.4, "cyan"),
        Wedge(6.90, 0.18, 0.16, 0.12, 1, "cyan"),
        Res(7.50, 0.53, "blue"),
        Shutter(8.15, 0.46, 0.44, 0.68, 0.42, 1.4, "cyan"),
        Hex(9.40, 0.82, 0.062, "cyan"),
        Shutter(10.65, 0.54, 0.44, 0.68, 0.42, 0.2, "cyan"),
        CP(11.65),
        Lens(12.20, 16.40, 0.52, 0.28),
        Shutter(13.40, 0.50, 0.37, 0.56, 0.42, 0.8, "cyan"),
        Shutter(14.65, 0.42, 0.37, 0.56, 0.42, 1.6, "cyan"),
        Res(15.25, 0.58, "gold"),
        Shutter(15.85, 0.58, 0.37, 0.56, 0.42, 2.2, "cyan"),
        Wedge(17.50, 0.82, 0.16, 0.12, -1, "violet"),
        Shutter(18.75, 0.50, 0.44, 0.68, 0.42, 0.6, "cyan"),
        Hex(20.00, 0.18, 0.060, "crimson"),
        Hex(20.00, 0.82, 0.060, "violet"),
        Wedge(21.25, 0.18, 0.16, 0.12, 1, "gold"),
        Merge(22.60, 0.50, false),
        Cross(23.85, 0.50, 0.32, 1.25, 0.0, "cyan"),
        Shutter(25.10, 0.50, 0.33, 0.50, 0.46, 1.3, "cyan"),
        G(26.25, 0.50, 0.28),
        Res(19.58, 0.55, "blue")
      )
    },

    {
      index: 20, numeral: "21", act: 3, maxRays: 5, title: "Beşinci Dalga",
      quote: "Merkezde zümrüt yeşili yeniden parladı; beş renk kusursuz bir yay çizdi.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.72, length: 27.6, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 2.30, y1: 4.50, key: "prismPentad", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.50, 0.28),
        Split(2.90, 0.50, 5),
        Hex(4.20, 0.16, 0.056, "crimson"),
        Hex(4.20, 0.84, 0.056, "violet"),
        Res(4.85, 0.50, "emerald"),
        Wedge(5.45, 0.16, 0.16, 0.13, 1, "gold"),
        L(6.70, 0.15, "crimson"),
        R(6.70, 0.85, "violet"),
        Wedge(7.95, 0.84, 0.16, 0.13, -1, "blue"),
        Hex(9.20, 0.18, 0.058, "emerald"),
        Shutter(10.50, 0.50, 0.46, 0.70, 0.42, 0.3, "cyan"),
        CP(11.55),
        Hex(12.60, 0.82, 0.060, "violet"),
        Res(13.25, 0.46, "gold"),
        Wedge(13.85, 0.16, 0.15, 0.12, 1, "crimson"),
        Lens(14.35, 18.00, 0.52, 0.28),
        G(15.50, 0.50, 0.36, "cyan"),
        Shutter(16.75, 0.50, 0.37, 0.56, 0.42, 1.0, "cyan"),
        Hex(18.85, 0.16, 0.056, "emerald"),
        Hex(18.85, 0.84, 0.056, "emerald"),
        Wedge(20.10, 0.84, 0.15, 0.12, 1, "blue"),
        Hex(21.35, 0.18, 0.056, "gold"),
        Merge(22.75, 0.50, false),
        Cross(23.95, 0.50, 0.26, 1.05, 0.15, "emerald"),
        Shutter(25.15, 0.50, 0.31, 0.48, 0.46, 0.5, "cyan"),
        G(26.45, 0.50, 0.28),
        Res(19.87, 0.50, "emerald")
      )
    },

    {
      index: 21, numeral: "22", act: 3, maxRays: 5, title: "Yakınsama",
      quote: "Daralan her odak aslında daha büyük bir açıklığın habercisiydi.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 28.0, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 4.00, y1: 6.10, key: "lensWide", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.36, 0.26),
        Split(2.85, 0.50, 5),
        Wedge(4.15, 0.16, 0.15, 0.12, 1, "crimson"),
        Wedge(4.15, 0.84, 0.15, 0.12, 1, "violet"),
        Lens(4.75, 8.95, 0.48, 0.28),
        G(5.95, 0.38, 0.36, "cyan"),
        Res(6.60, 0.50, "emerald"),
        Hex(7.20, 0.18, 0.062, "cyan"),
        G(8.35, 0.46, 0.36, "cyan"),
        Hex(9.95, 0.82, 0.060, "emerald"),
        Wedge(11.20, 0.18, 0.16, 0.12, -1, "gold"),
        CP(12.20),
        Lens(12.75, 16.95, 0.48, 0.28),
        Shutter(13.95, 0.50, 0.37, 0.56, 0.42, 0.2, "cyan"),
        Hex(15.15, 0.18, 0.056, "cyan"),
        Hex(15.15, 0.82, 0.056, "cyan"),
        G(16.35, 0.50, 0.34, "cyan"),
        Cross(18.00, 0.84, 0.22, 1.25, 0.2, "cyan"),
        Res(18.65, 0.50, "gold"),
        Lens(19.15, 22.85, 0.50, 0.28),
        G(20.35, 0.62, 0.36, "cyan"),
        Wedge(21.65, 0.80, 0.18, 0.13, 1, "cyan"),
        Hex(23.75, 0.16, 0.056, "crimson"),
        Hex(23.75, 0.84, 0.056, "violet"),
        Merge(25.15, 0.50, false),
        Cross(26.35, 0.50, 0.34, -1.30, 0.4, "cyan"),
        G(27.25, 0.50, 0.28),
        Res(20.16, 0.50, "emerald")
      )
    },

    {
      index: 22, numeral: "23", act: 3, maxRays: 5, title: "Ritmik Eşik",
      quote: "Beş renk aynı nefeste açılıp kapandığında korku sessizliğe dönüştü.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 28.4, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        Shutter(1.75, 0.50, 0.31, 0.48, 0.44, 0.0, "cyan"),
        Split(2.90, 0.50, 5),
        Shutter(4.20, 0.46, 0.46, 0.70, 0.42, 0.5, "cyan"),
        Hex(5.45, 0.16, 0.056, "crimson"),
        Res(6.10, 0.52, "emerald"),
        Shutter(6.75, 0.54, 0.46, 0.70, 0.42, 1.3, "cyan"),
        Wedge(8.00, 0.84, 0.15, 0.12, 1, "blue"),
        Shutter(9.25, 0.50, 0.46, 0.70, 0.42, 0.1, "cyan"),
        Hex(10.50, 0.16, 0.056, "gold"),
        CP(11.55),
        Mirror(12.20, 17.20),
        Shutter(13.20, 0.50, 0.46, 0.70, 0.42, 0.9, "violet"),
        Wedge(14.50, 0.16, 0.15, 0.12, -1, "violet"),
        Hex(15.75, 0.84, 0.058, "violet"),
        Lens(17.65, 21.65, 0.50, 0.28),
        Shutter(18.85, 0.44, 0.37, 0.56, 0.42, 0.4, "cyan"),
        Res(19.50, 0.52, "gold"),
        Shutter(20.15, 0.56, 0.37, 0.56, 0.42, 1.6, "cyan"),
        Hex(22.45, 0.16, 0.056, "emerald"),
        Hex(22.45, 0.84, 0.056, "emerald"),
        Wedge(23.70, 0.84, 0.15, 0.12, 1, "cyan"),
        Merge(25.10, 0.50, false),
        Cross(26.35, 0.50, 0.32, 1.30, 0.2, "cyan"),
        G(27.55, 0.50, 0.28),
        Res(20.45, 0.50, "emerald")
      )
    },

    {
      index: 23, numeral: "24", act: 3, maxRays: 5, title: "Bükülme",
      quote: "Mercekten geçtiğinde ışık eski haline dönmez; yedi renge hazır hale gelir.",
      voiceKey: null, music: "prism", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 28.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.64, 0.26),
        Cross(2.70, 0.50, 0.32, 1.30, 0.2, "cyan"),
        Split(3.90, 0.50, 5),
        Hex(5.20, 0.84, 0.058, "violet"),
        Wedge(6.45, 0.16, 0.16, 0.12, 1, "gold"),
        Res(7.10, 0.50, "emerald"),
        Lens(7.55, 11.45, 0.48, 0.28),
        Shutter(8.75, 0.50, 0.37, 0.56, 0.42, 0.3, "cyan"),
        G(10.00, 0.42, 0.36, "cyan"),
        CP(11.95),
        Overdrive(12.50, 17.50, 1.14),
        Hex(13.45, 0.16, 0.056, "crimson"),
        Hex(13.45, 0.84, 0.056, "violet"),
        Shutter(14.70, 0.50, 0.46, 0.70, 0.42, 1.1, "cyan"),
        Wedge(15.95, 0.84, 0.15, 0.12, -1, "blue"),
        Mirror(17.90, 22.80),
        Wedge(18.95, 0.16, 0.15, 0.12, 1, "violet"),
        Res(19.60, 0.50, "emerald"),
        Hex(20.20, 0.84, 0.056, "violet"),
        Wedge(21.45, 0.18, 0.16, 0.12, -1, "violet"),
        Hex(23.55, 0.16, 0.056, "cyan"),
        Hex(23.55, 0.84, 0.056, "cyan"),
        Merge(25.00, 0.50, false),
        Shutter(26.25, 0.50, 0.31, 0.48, 0.46, 0.6, "cyan"),
        Cross(27.35, 0.50, 0.25, -1.05, 0.15, "violet"),
        G(28.15, 0.50, 0.28),
        Res(20.74, 0.50, "emerald")
      )
    },

    // =======================================================================
    // ACT V · TAYF (XXV - XXX · 5 -> 7 FULL NEWTON RAINBOW)
    // =======================================================================
    {
      index: 24, numeral: "25", act: 4, maxRays: 7, title: "Yedi Dalga",
      quote: "Işık artık saklanmıyor. Yedi rengin tamamı aynı anda boşluğa dökülüyor.",
      voiceKey: "ch25", music: "fracture", hookBefore: "hook_act4", cliffhangerAfter: false, isFinale: false,
      speed: 0.72, length: 28.4, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 1.80, y1: 3.90, key: "prismRainbow", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.50, 0.28),
        Split(2.90, 0.50, 7),
        Wedge(4.35, 0.16, 0.16, 0.13, 1, "crimson"),
        Res(5.05, 0.51, "emerald"),
        Hex(5.70, 0.84, 0.056, "violet"),
        L(7.00, 0.15, "crimson"),
        R(7.00, 0.85, "violet"),
        Wedge(8.25, 0.84, 0.16, 0.13, -1, "blue"),
        Hex(9.55, 0.16, 0.056, "amber"),
        Hex(10.80, 0.84, 0.056, "indigo"),
        CP(11.85),
        Wedge(13.00, 0.16, 0.15, 0.12, 1, "gold"),
        Res(13.70, 0.40, "amber"),
        L(14.35, 0.26, "crimson"),
        R(14.35, 0.74, "violet"),
        Hex(15.65, 0.84, 0.056, "violet"),
        Cross(16.95, 0.16, 0.20, 1.20, 0.2, "amber"),
        Wedge(18.20, 0.84, 0.16, 0.13, 1, "blue"),
        Hex(19.50, 0.16, 0.056, "crimson"),
        Res(20.20, 0.62, "indigo"),
        L(20.85, 0.15, "crimson"),
        R(20.85, 0.85, "violet"),
        Wedge(22.15, 0.16, 0.15, 0.12, -1, "emerald"),
        Hex(23.45, 0.84, 0.056, "violet"),
        Merge(24.95, 0.50, false),
        Cross(26.15, 0.50, 0.34, 1.30, 0.3, "gold"),
        G(27.35, 0.50, 0.28)
      )
    },

    {
      index: 25, numeral: "26", act: 4, maxRays: 7, title: "Sıcak Soğuk",
      quote: "Ateşle buzun ortasından geçen çizgi, iki dünyayı birbirine bağladı.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 28.6, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.36, 0.28),
        Split(2.85, 0.50, 7),
        Wedge(4.25, 0.16, 0.18, 0.14, 1, "crimson"),
        Wedge(5.55, 0.84, 0.18, 0.14, 1, "blue"),
        Res(6.25, 0.45, "gold"),
        Hex(6.90, 0.16, 0.060, "amber"),
        L(8.20, 0.26, "crimson"),
        R(8.20, 0.74, "violet"),
        Wedge(9.50, 0.84, 0.18, 0.14, -1, "indigo"),
        Hex(10.80, 0.16, 0.060, "gold"),
        CP(11.85),
        DiagChute(12.60, 14.00, 0.56, 0.44, 0.56, "cyan"),
        Res(14.95, 0.50, "emerald"),
        Wedge(15.60, 0.16, 0.16, 0.13, 1, "crimson"),
        L(16.90, 0.15, "crimson"),
        R(16.90, 0.85, "violet"),
        Hex(18.20, 0.84, 0.060, "violet"),
        Wedge(19.50, 0.16, 0.16, 0.13, -1, "amber"),
        Hex(20.80, 0.84, 0.056, "blue"),
        Wedge(22.10, 0.16, 0.16, 0.13, 1, "gold"),
        Merge(23.60, 0.50, false),
        DiagChute(24.65, 25.95, 0.38, 0.62, 0.28),
        Cross(27.25, 0.50, 0.32, 1.30, 0.2, "cyan"),
        Res(20.59, 0.50, "emerald")
      )
    },

    {
      index: 26, numeral: "27", act: 4, maxRays: 7, title: "Spektrum Kilidi",
      quote: "Yedi renk kendi kapısına aynı anda oturduğunda karanlık sessizce açılır.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 28.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.64, 0.28),
        Split(2.85, 0.50, 7),
        Shutter(4.25, 0.50, 0.50, 0.72, 0.42, 0.0, "cyan"),
        Hex(5.55, 0.16, 0.056, "crimson"),
        Hex(5.55, 0.84, 0.056, "violet"),
        Res(6.25, 0.46, "emerald"),
        PB(6.85, 0.06, 0.16, 1.90, 0.42, 0.0, "amber"),
        PB(6.85, 0.78, 0.16, 1.90, 0.42, 0.5, "blue"),
        Wedge(8.15, 0.84, 0.16, 0.13, 1, "indigo"),
        Hex(9.45, 0.16, 0.058, "gold"),
        Shutter(10.75, 0.50, 0.48, 0.72, 0.42, 0.9, "cyan"),
        CP(11.80),
        Wedge(12.90, 0.16, 0.16, 0.13, -1, "crimson"),
        L(14.20, 0.26, "crimson"),
        R(14.20, 0.74, "violet"),
        Hex(15.50, 0.84, 0.056, "violet"),
        Res(16.20, 0.58, "blue"),
        Shutter(16.85, 0.50, 0.50, 0.72, 0.42, 0.4, "cyan"),
        Cross(18.15, 0.84, 0.20, -1.25, 0.3, "blue"),
        Hex(19.45, 0.16, 0.058, "emerald"),
        Wedge(20.75, 0.84, 0.16, 0.13, 1, "violet"),
        Hex(22.05, 0.16, 0.056, "gold"),
        Merge(23.55, 0.50, false),
        Cross(24.75, 0.50, 0.34, -1.35, 0.4, "violet"),
        Shutter(25.95, 0.50, 0.31, 0.48, 0.46, 0.2, "cyan"),
        G(27.45, 0.50, 0.28),
        Res(20.74, 0.50, "emerald")
      )
    },

    {
      index: 27, numeral: "28", act: 4, maxRays: 7, title: "Mercek Tayfı",
      quote: "Yedi dalgayı tek bir odak noktasında toplayıp yeniden gökyüzüne sal.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 29.2, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.38, 0.28),
        Split(2.85, 0.50, 7),
        Hex(4.20, 0.16, 0.056, "crimson"),
        Hex(4.20, 0.84, 0.056, "violet"),
        Lens(4.85, 9.10, 0.50, 0.28),
        G(6.05, 0.50, 0.36, "cyan"),
        Res(6.70, 0.42, "gold"),
        Wedge(7.30, 0.18, 0.18, 0.13, 1, "cyan"),
        Hex(8.50, 0.80, 0.064, "cyan"),
        Wedge(10.20, 0.84, 0.16, 0.13, -1, "blue"),
        Hex(11.50, 0.16, 0.056, "gold"),
        CP(12.50),
        Lens(13.00, 17.30, 0.48, 0.28),
        G(14.20, 0.50, 0.34, "cyan"),
        Hex(15.45, 0.18, 0.056, "cyan"),
        Hex(15.45, 0.82, 0.056, "cyan"),
        G(16.65, 0.48, 0.34, "cyan"),
        Wedge(18.40, 0.16, 0.16, 0.13, 1, "amber"),
        Res(19.10, 0.52, "emerald"),
        Lens(19.55, 23.45, 0.50, 0.28),
        Cross(20.80, 0.80, 0.24, 1.25, 0.2, "cyan"),
        G(22.10, 0.38, 0.36, "cyan"),
        Hex(24.35, 0.16, 0.056, "crimson"),
        Hex(24.35, 0.84, 0.056, "violet"),
        Merge(25.85, 0.50, false),
        Shutter(27.05, 0.50, 0.31, 0.48, 0.46, 0.2, "cyan"),
        G(28.25, 0.50, 0.28),
        Res(21.02, 0.50, "emerald")
      )
    },

    {
      index: 28, numeral: "29", act: 4, maxRays: 7, title: "Prizma Ayna",
      quote: "Ayna ters çevirse de spektrumun sırası hiç değişmedi.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 29.6, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.36, 0.26),
        Cross(2.70, 0.50, 0.32, 1.30, 0.4, "cyan"),
        Split(3.90, 0.50, 7),
        Hex(5.25, 0.16, 0.056, "crimson"),
        Hex(5.25, 0.84, 0.056, "violet"),
        Mirror(6.20, 12.00),
        Wedge(7.25, 0.16, 0.15, 0.12, 1, "violet"),
        Res(7.90, 0.51, "emerald"),
        Hex(8.55, 0.84, 0.056, "violet"),
        Wedge(9.85, 0.84, 0.15, 0.12, -1, "violet"),
        Hex(11.15, 0.16, 0.056, "violet"),
        CP(12.60),
        Lens(13.10, 16.80, 0.50, 0.28),
        G(14.30, 0.40, 0.38, "violet"),
        G(15.55, 0.60, 0.38, "violet"),
        Mirror(17.35, 22.85),
        Wedge(18.40, 0.16, 0.16, 0.12, 1, "violet"),
        Hex(19.70, 0.84, 0.056, "violet"),
        Res(20.40, 0.60, "blue"),
        Hex(21.05, 0.16, 0.056, "violet"),
        Wedge(22.35, 0.84, 0.16, 0.12, -1, "violet"),
        Hex(23.75, 0.16, 0.056, "gold"),
        Merge(25.25, 0.50, false),
        Cross(26.45, 0.38, 0.28, 1.35, 0.1, "cyan"),
        Cross(27.55, 0.62, 0.28, -1.35, 0.9, "violet"),
        G(28.65, 0.50, 0.28),
        Res(21.31, 0.50, "emerald")
      )
    },

    {
      index: 29, numeral: "30", act: 4, maxRays: 7, title: "Kromatik Fırtına",
      quote: "Hız, odak ve ritim birleştiğinde fırtına senin yönüne döner.",
      voiceKey: null, music: "fracture", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.74, length: 30.0, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.64, 0.26),
        Shutter(2.75, 0.50, 0.31, 0.48, 0.44, 0.0, "cyan"),
        Split(3.95, 0.50, 7),
        Wedge(5.30, 0.16, 0.16, 0.13, 1, "crimson"),
        Hex(6.60, 0.84, 0.056, "violet"),
        Res(7.30, 0.50, "emerald"),
        Overdrive(7.90, 13.00, 1.12),
        Shutter(8.90, 0.50, 0.48, 0.72, 0.42, 0.5, "cyan"),
        Hex(10.20, 0.16, 0.056, "amber"),
        Wedge(11.50, 0.84, 0.16, 0.13, -1, "blue"),
        CP(13.20),
        Lens(13.75, 18.00, 0.48, 0.28),
        Shutter(15.00, 0.50, 0.37, 0.56, 0.42, 0.8, "cyan"),
        G(16.25, 0.40, 0.36, "cyan"),
        G(17.45, 0.60, 0.36, "cyan"),
        Cross(19.15, 0.16, 0.20, 1.30, 0.2, "gold"),
        Res(19.85, 0.48, "gold"),
        Hex(20.50, 0.84, 0.056, "indigo"),
        Shutter(21.80, 0.50, 0.48, 0.72, 0.42, 0.2, "cyan"),
        Wedge(23.10, 0.16, 0.16, 0.13, 1, "emerald"),
        Hex(24.40, 0.84, 0.056, "violet"),
        Merge(25.95, 0.50, false),
        Overdrive(26.55, 29.00, 1.14),
        Cross(27.35, 0.50, 0.24, 0.95, 0.85, "gold"),
        G(28.65, 0.50, 0.28),
        Res(21.60, 0.50, "emerald")
      )
    },

    // =======================================================================
    // ACT VI · SAF IŞIK (XXXI - XXXVI · 7-Color Adrenaline Symphony & Finale)
    // =======================================================================
    {
      index: 30, numeral: "31", act: 5, maxRays: 7, title: "Şelale",
      quote: "Tekten ikiye, ikiden üçe, üçten beşe, beşten yediye… Her kırılma daha parlak.",
      voiceKey: "ch31", music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 30.2, startX: 0.50, hasPrism: true,
      tutorialCues: [
        { y0: 2.20, y1: 5.40, key: "cascadeCue", side: "center" }
      ],
      objects: flatten(
        G(1.65, 0.50, 0.28),
        Split(2.80, 0.50, 2),
        SplitGate(4.00, 0.50, 0.105, 0.56),
        Split(5.15, 0.50, 3),
        TriSplitGate(6.35, 0.50, 0.042, 0.66),
        Split(7.50, 0.50, 5),
        Hex(8.80, 0.16, 0.056, "crimson"),
        Hex(8.80, 0.84, 0.056, "violet"),
        Res(9.45, 0.50, "emerald"),
        Split(10.10, 0.50, 7),
        Wedge(11.45, 0.84, 0.16, 0.13, 1, "blue"),
        CP(12.50),
        Hex(13.55, 0.16, 0.056, "amber"),
        Wedge(14.85, 0.84, 0.16, 0.13, -1, "indigo"),
        Shutter(16.15, 0.50, 0.48, 0.72, 0.42, 0.4, "cyan"),
        Hex(17.45, 0.16, 0.056, "gold"),
        Lens(18.00, 21.85, 0.50, 0.28),
        G(19.20, 0.40, 0.36, "cyan"),
        Res(19.85, 0.50, "gold"),
        G(20.50, 0.60, 0.36, "cyan"),
        Wedge(22.95, 0.16, 0.16, 0.13, 1, "emerald"),
        Hex(24.25, 0.84, 0.056, "violet"),
        Merge(25.75, 0.50, false),
        Cross(27.00, 0.50, 0.34, 1.35, 0.2, "white"),
        G(28.35, 0.50, 0.28),
        Res(21.74, 0.50, "emerald")
      )
    },

    {
      index: 31, numeral: "32", act: 5, maxRays: 7, title: "Nefes Alan Kapı",
      quote: "Her diyafram senin hızına ayak uydurdu. Sen artık boşluğun ritmisin.",
      voiceKey: null, music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 30.2, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        Shutter(1.75, 0.50, 0.31, 0.48, 0.44, 0.0, "cyan"),
        Split(2.90, 0.50, 7),
        Shutter(4.25, 0.50, 0.48, 0.72, 0.42, 0.5, "cyan"),
        Hex(5.55, 0.16, 0.056, "crimson"),
        Res(6.25, 0.51, "emerald"),
        Shutter(6.85, 0.46, 0.48, 0.72, 0.42, 1.2, "cyan"),
        Wedge(8.15, 0.84, 0.16, 0.13, 1, "violet"),
        Overdrive(8.85, 13.80, 1.12),
        Shutter(9.85, 0.54, 0.48, 0.72, 0.42, 0.2, "cyan"),
        Hex(11.20, 0.16, 0.056, "gold"),
        CP(13.95),
        Lens(14.45, 18.70, 0.48, 0.28),
        Shutter(15.70, 0.50, 0.37, 0.56, 0.42, 0.9, "cyan"),
        Shutter(17.00, 0.42, 0.37, 0.56, 0.42, 1.8, "cyan"),
        Res(17.65, 0.50, "gold"),
        Shutter(18.15, 0.58, 0.37, 0.56, 0.42, 0.4, "cyan"),
        Wedge(19.90, 0.16, 0.16, 0.13, -1, "amber"),
        Shutter(21.20, 0.50, 0.48, 0.72, 0.42, 1.1, "cyan"),
        Hex(22.50, 0.84, 0.056, "blue"),
        Cross(23.80, 0.16, 0.20, -1.25, 0.3, "cyan"),
        Merge(25.35, 0.50, false),
        Shutter(26.60, 0.50, 0.31, 0.48, 0.46, 0.7, "cyan"),
        Cross(27.75, 0.50, 0.34, -1.35, 0.4, "white"),
        G(28.85, 0.50, 0.28),
        Res(21.74, 0.50, "emerald")
      )
    },

    {
      index: 32, numeral: "33", act: 5, maxRays: 7, title: "Ters Spektrum",
      quote: "Yönler tersine döndüğünde bile yedi renk aynı melodiyi çaldı.",
      voiceKey: null, music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.73, length: 30.6, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.36, 0.28),
        Split(2.85, 0.50, 7),
        Hex(4.20, 0.16, 0.056, "crimson"),
        Hex(4.20, 0.84, 0.056, "violet"),
        Mirror(5.20, 11.40),
        Wedge(6.25, 0.84, 0.16, 0.12, 1, "violet"),
        Res(6.95, 0.51, "emerald"),
        Hex(7.60, 0.16, 0.056, "violet"),
        Shutter(8.90, 0.50, 0.48, 0.72, 0.42, 0.4, "violet"),
        Wedge(10.20, 0.16, 0.16, 0.12, -1, "violet"),
        CP(12.00),
        Lens(12.50, 16.50, 0.48, 0.28),
        G(13.70, 0.40, 0.36, "cyan"),
        G(14.95, 0.60, 0.36, "cyan"),
        Overdrive(17.10, 22.80, 1.12),
        Mirror(17.30, 22.80),
        Hex(18.35, 0.16, 0.056, "violet"),
        Wedge(19.70, 0.84, 0.16, 0.12, 1, "violet"),
        Res(20.40, 0.60, "blue"),
        Hex(21.05, 0.16, 0.056, "violet"),
        Wedge(23.55, 0.84, 0.16, 0.12, -1, "cyan"),
        Hex(24.85, 0.16, 0.056, "gold"),
        Merge(26.35, 0.50, false),
        Cross(27.55, 0.38, 0.28, 1.35, 0.2, "cyan"),
        Cross(28.65, 0.62, 0.28, -1.35, 0.7, "violet"),
        G(29.55, 0.50, 0.28),
        Res(22.03, 0.50, "emerald")
      )
    },

    {
      index: 33, numeral: "34", act: 5, maxRays: 7, title: "İkinci Doğuş",
      quote: "Birleşip yeniden dağılmak… Işık kendi kalp atışını buldu.",
      voiceKey: null, music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.74, length: 30.8, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        Split(1.65, 0.50, 3),
        TriSplitGate(2.90, 0.50, 0.042, 0.66),
        Split(4.10, 0.50, 7),
        Wedge(5.45, 0.16, 0.16, 0.13, 1, "crimson"),
        Hex(6.75, 0.84, 0.056, "violet"),
        Res(7.45, 0.50, "emerald"),
        Merge(8.65, 0.50, false),
        Cross(9.85, 0.50, 0.34, 1.35, 0.1, "white"),
        Shutter(11.05, 0.50, 0.31, 0.48, 0.44, 0.5, "cyan"),
        CP(12.00),
        Split(12.65, 0.50, 4),
        Hex(13.95, 0.18, 0.060, "crimson"),
        Hex(13.95, 0.82, 0.060, "violet"),
        Split(15.15, 0.50, 7),
        Lens(15.75, 19.65, 0.48, 0.28),
        Shutter(16.95, 0.50, 0.37, 0.56, 0.42, 0.8, "cyan"),
        G(18.20, 0.42, 0.36, "cyan"),
        Res(18.85, 0.50, "gold"),
        Wedge(20.65, 0.84, 0.16, 0.13, -1, "blue"),
        Hex(21.95, 0.16, 0.056, "amber"),
        Wedge(23.25, 0.16, 0.16, 0.13, 1, "gold"),
        Hex(24.55, 0.84, 0.056, "indigo"),
        Merge(26.05, 0.50, false),
        Overdrive(26.65, 29.60, 1.14),
        Cross(27.60, 0.50, 0.34, -1.35, 0.5, "gold"),
        G(29.00, 0.50, 0.28),
        Res(22.18, 0.50, "emerald")
      )
    },

    {
      index: 34, numeral: "35", act: 5, maxRays: 7, title: "Son Tayf",
      quote: "Bütün duvarlar geride kaldı. Bir tek son prizma seni bekliyor.",
      voiceKey: null, music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: false,
      speed: 0.74, length: 31.4, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.64, 0.26),
        Shutter(2.75, 0.50, 0.31, 0.48, 0.46, 0.0, "cyan"),
        Split(3.95, 0.50, 5),
        Hex(5.25, 0.16, 0.056, "crimson"),
        Hex(5.25, 0.84, 0.056, "violet"),
        Split(6.45, 0.50, 7),
        Wedge(7.80, 0.16, 0.16, 0.13, 1, "amber"),
        Res(8.50, 0.50, "emerald"),
        Mirror(8.95, 14.00),
        Hex(10.00, 0.84, 0.056, "violet"),
        Wedge(11.30, 0.16, 0.16, 0.13, -1, "violet"),
        Hex(12.60, 0.84, 0.056, "violet"),
        CP(14.55),
        Overdrive(15.10, 20.40, 1.12),
        Lens(15.30, 19.30, 0.48, 0.28),
        Shutter(16.50, 0.50, 0.37, 0.56, 0.42, 0.5, "cyan"),
        G(17.75, 0.40, 0.36, "cyan"),
        G(18.95, 0.60, 0.36, "cyan"),
        Cross(20.95, 0.84, 0.20, 1.25, 0.2, "gold"),
        Res(21.65, 0.50, "gold"),
        Shutter(22.30, 0.50, 0.48, 0.72, 0.42, 1.1, "cyan"),
        Hex(23.60, 0.16, 0.056, "emerald"),
        Wedge(24.90, 0.84, 0.16, 0.13, 1, "blue"),
        Hex(26.20, 0.16, 0.056, "crimson"),
        Merge(27.70, 0.50, false),
        Cross(28.95, 0.50, 0.34, 1.35, 0.3, "white"),
        G(30.15, 0.50, 0.28),
        Res(22.61, 0.50, "emerald")
      )
    },

    // XXXVI. SAF BEYAZ — Grand 36-Chapter Symphony Finale -> 7-Ray Recombination into Pure White Pillar!
    {
      index: 35, numeral: "36", act: 5, maxRays: 7, title: "Saf Beyaz",
      quote: "Kusursuz olduğun için değil… bütün kırıklarını kucakladığın için bütünsün. Saf beyaz, bütün renklerin barışıdır.",
      voiceKey: "ch18", music: "white", hookBefore: null, cliffhangerAfter: false, isFinale: true,
      speed: 0.73, length: 32.0, startX: 0.50, hasPrism: true,
      tutorialCues: [],
      objects: flatten(
        G(1.65, 0.34, 0.26),
        Shutter(2.75, 0.50, 0.31, 0.48, 0.46, 0.0, "cyan"),
        Cross(3.85, 0.50, 0.34, 1.30, 0.2, "white"),
        Split(5.05, 0.50, 2),
        SplitGate(6.25, 0.50, 0.11, 0.56),
        Split(7.35, 0.50, 4),
        Hex(8.65, 0.18, 0.060, "crimson"),
        Hex(8.65, 0.82, 0.060, "violet"),
        Split(9.90, 0.50, 7),
        Wedge(11.25, 0.16, 0.16, 0.13, 1, "gold"),
        Res(11.95, 0.50, "emerald"),
        CP(12.60),
        Mirror(13.20, 18.20),
        Hex(14.30, 0.84, 0.056, "violet"),
        Wedge(15.65, 0.16, 0.16, 0.13, -1, "violet"),
        Hex(17.00, 0.84, 0.056, "violet"),
        Overdrive(18.70, 24.40, 1.12),
        Lens(18.90, 23.20, 0.48, 0.28),
        Shutter(20.15, 0.50, 0.37, 0.56, 0.42, 0.6, "cyan"),
        G(21.45, 0.40, 0.36, "cyan"),
        G(22.65, 0.60, 0.36, "cyan"),
        Res(24.05, 0.52, "gold"),
        Wedge(24.90, 0.16, 0.16, 0.13, 1, "amber"),
        Hex(26.25, 0.84, 0.056, "indigo"),
        Wedge(27.55, 0.16, 0.16, 0.13, -1, "crimson"),
        // Grand Finale 7-Color Rainbow Recombiner -> Pure White Pillar!
        Merge(29.15, 0.50, true),
        G(30.60, 0.50, 0.36),
        Res(23.04, 0.50, "emerald")
      )
    }
  ];

  var API = {
    PHYSICS: PHYSICS,
    ROLE_SETS: ROLE_SETS,
    DEFAULT_SPREAD: DEFAULT_SPREAD,
    LEVELS: LEVELS,
    clamp: clamp,
    posMod: posMod,
    getRoleList: getRoleList,
    getObsTime: getObsTime,
    getPassivePull: getPassivePull,
    getVelocityX: getVelocityX,
    halfGap: halfGap,
    getLensScaleAt: getLensScaleAt,
    getLensStatus: getLensStatus,
    getShutterAperture: getShutterAperture,
    clampBeamCenterSpan: clampBeamCenterSpan,
    clampBeamCenter: clampBeamCenter,
    getBeamPositions: getBeamPositions,
    isMirrorActive: isMirrorActive,
    getMirrorStatus: getMirrorStatus,
    getSpeedAt: getSpeedAt,
    isOverdriveActive: isOverdriveActive,
    getMovingBlockX: getMovingBlockX,
    getRotBarAngle: getRotBarAngle,
    getPhaseState: getPhaseState,
    getSplitStateAt: getSplitStateAt,
    hitObstacle: hitObstacle,
    isSolidType: isSolidType,
    checkCollisions: checkCollisions,
    checkResonanceHit: checkResonanceHit,
    getEdgeDistance: getEdgeDistance
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
  if (root) {
    root.KIRILMA_DATA = API;
  }
})(typeof window !== "undefined" ? window : null);
