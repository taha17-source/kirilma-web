/* VENOX · III — KIRILMA v5.0.0 Core Spectrum Engine (60 FPS Locked, 1-7 Ray Dispersion, Zero per-frame radial gradients) */
(function () {
  "use strict";

  var CFG = window.KIRILMA_CONFIG;
  var I18N = window.KIRILMA_I18N;
  var DATA = window.KIRILMA_DATA;
  var CUTSCENES = window.KirilmaCutscenes;
  var AUDIO = window.KirilmaAudio;
  var PHYSICS = DATA.PHYSICS;
  var LEVELS = DATA.LEVELS;
  var COLORS = CFG.COLORS;
  var STORAGE = CFG.STORAGE;

  // DOM References
  var canvas = document.getElementById("game-canvas");
  var ctx = canvas.getContext("2d", { alpha: false });

  var hud = document.getElementById("hud");
  var progressFill = document.getElementById("progress-fill");
  var progressFillSplit = document.getElementById("progress-fill-split");
  var hudNumeral = document.getElementById("hud-numeral");
  var hudTitle = document.getElementById("hud-title");
  var hudRays = document.getElementById("hud-rays");
  var hudShield = document.getElementById("hud-shield");
  var hudShieldText = document.getElementById("hud-shield-text");
  var hudRes = document.getElementById("hud-res");
  var hudResVal = document.getElementById("hud-res-val");
  var hudNearMissVal = document.getElementById("hud-nearmiss-val");
  var hudScarsVal = document.getElementById("hud-scars-val");

  var mirrorBanner = document.getElementById("mirror-banner");
  var mirrorBannerText = document.getElementById("mirror-banner-text");
  var mirrorBannerFill = document.getElementById("mirror-banner-fill");

  var lensBanner = document.getElementById("lens-banner");
  var lensBannerText = document.getElementById("lens-banner-text");
  var lensBannerFill = document.getElementById("lens-banner-fill");

  var quoteBanner = document.getElementById("quote-banner");
  var quoteNumeral = document.getElementById("quote-numeral");
  var quoteText = document.getElementById("quote-text");

  var tutorialCue = document.getElementById("tutorial-cue");
  var tutorialCueText = document.getElementById("tutorial-cue-text");
  var cueChevronL = document.getElementById("cue-chevron-l");
  var cueChevronR = document.getElementById("cue-chevron-r");

  var titleScreen = document.getElementById("title-screen");
  var gameTitleEl = document.getElementById("game-title");
  var gameSubtitleEl = document.getElementById("game-subtitle");
  var btnPlay = document.getElementById("btn-play");
  var btnOpenChapters = document.getElementById("btn-open-chapters");
  var footerHintEl = document.getElementById("footer-hint");
  var btnLangTr = document.getElementById("btn-lang-tr");
  var btnLangEn = document.getElementById("btn-lang-en");

  var hookScreen = document.getElementById("screen-hook");
  var hookTag = document.getElementById("hook-tag");
  var hookSubtitle = document.getElementById("hook-subtitle");
  var hookProgressFill = document.getElementById("hook-progress-fill");
  var btnHookSkip = document.getElementById("btn-hook-skip");

  var chaptersScreen = document.getElementById("chapters-screen");
  var chaptersHeading = document.getElementById("chapters-heading");
  var actsContainer = document.getElementById("acts-container");
  var btnDevChip = document.getElementById("btn-dev-chip");

  var pauseScreen = document.getElementById("pause-screen");
  var pauseNumeral = document.getElementById("pause-numeral");
  var pauseHeading = document.getElementById("pause-heading");
  var btnResume = document.getElementById("btn-resume");
  var btnPauseRestart = document.getElementById("btn-pause-restart");
  var btnPauseChapters = document.getElementById("btn-pause-chapters");
  var btnPauseMenu = document.getElementById("btn-pause-menu");

  var completeScreen = document.getElementById("complete-screen");
  var completeNumeral = document.getElementById("complete-numeral");
  var completeTitle = document.getElementById("complete-title");
  var completeQuote = document.getElementById("complete-quote");
  var lblAttempts = document.getElementById("lbl-attempts");
  var lblScars = document.getElementById("lbl-scars");
  var lblNearMiss = document.getElementById("lbl-nearmiss");
  var lblTime = document.getElementById("lbl-time");
  var statAttempts = document.getElementById("stat-attempts");
  var statScars = document.getElementById("stat-scars");
  var statNearMiss = document.getElementById("stat-nearmiss");
  var statTime = document.getElementById("stat-time");
  var btnNext = document.getElementById("btn-next");
  var btnReplay = document.getElementById("btn-replay");
  var btnMenu = document.getElementById("btn-menu");

  var paywallScreen = document.getElementById("paywall-screen");
  var paywallTag = document.getElementById("paywall-tag");
  var paywallTitle = document.getElementById("paywall-title");
  var paywallQuote = document.getElementById("paywall-quote");
  var paywallPrice = document.getElementById("paywall-price");
  var paywallBadge = document.getElementById("paywall-badge");
  var paywallFeatures = document.getElementById("paywall-features");
  var paywallNotice = document.getElementById("paywall-notice");
  var btnPaywallUnlock = document.getElementById("btn-paywall-unlock");
  var btnPaywallRestore = document.getElementById("btn-paywall-restore");
  var btnPaywallDev = document.getElementById("btn-paywall-dev");
  var btnPaywallBack = document.getElementById("btn-paywall-back");

  var finaleScreen = document.getElementById("finale-screen");
  var finaleLabel = document.getElementById("finale-label");
  var finaleTitle = document.getElementById("finale-title");
  var finaleQuote = document.getElementById("finale-quote");
  var lblFinaleScars = document.getElementById("lbl-finale-scars");
  var lblFinaleGraze = document.getElementById("lbl-finale-graze");
  var lblFinaleRes = document.getElementById("lbl-finale-res");
  var lblFinaleChapters = document.getElementById("lbl-finale-chapters");
  var finaleScars = document.getElementById("finale-scars");
  var finaleGraze = document.getElementById("finale-graze");
  var finaleRes = document.getElementById("finale-res");
  var finaleChapters = document.getElementById("finale-chapters");
  var btnFinaleMenu = document.getElementById("btn-finale-menu");
  var btnFinaleClear = document.getElementById("btn-finale-clear");

  var iconSoundOn = document.getElementById("icon-sound-on");
  var iconSoundOff = document.getElementById("icon-sound-off");
  var titleSoundOn = document.getElementById("title-sound-on");
  var titleSoundOff = document.getElementById("title-sound-off");

  // Layout metrics
  var stageW = 360;
  var stageH = 640;
  var dpr = 1;

  // Offscreen caches (60 FPS locked: ZERO per-frame radial gradient calls)
  var bgCache = document.createElement("canvas");
  var bgCacheCtx = bgCache.getContext("2d", { alpha: false });
  var glowSprites = {};

  function createGlowSprite(innerRgba, midRgba) {
    var sz = CFG.PERFORMANCE.GLOW_SPRITE_SIZE || 64;
    var c = document.createElement("canvas");
    c.width = sz;
    c.height = sz;
    var gctx = c.getContext("2d");
    var half = sz * 0.5;
    var grad = gctx.createRadialGradient(half, half, 1, half, half, half);
    grad.addColorStop(0, "rgba(255,255,255,0.96)");
    grad.addColorStop(0.22, innerRgba);
    grad.addColorStop(0.55, midRgba);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, sz, sz);
    return c;
  }

  glowSprites.white = createGlowSprite("rgba(255,255,255,0.58)", "rgba(255,255,255,0.14)");
  glowSprites.crimson = createGlowSprite("rgba(255,46,85,0.72)", "rgba(255,46,85,0.18)");
  glowSprites.amber = createGlowSprite("rgba(255,122,61,0.72)", "rgba(255,122,61,0.18)");
  glowSprites.gold = createGlowSprite("rgba(250,204,21,0.72)", "rgba(250,204,21,0.18)");
  glowSprites.emerald = createGlowSprite("rgba(52,211,153,0.72)", "rgba(52,211,153,0.18)");
  glowSprites.blue = createGlowSprite("rgba(56,189,248,0.72)", "rgba(56,189,248,0.18)");
  glowSprites.indigo = createGlowSprite("rgba(99,102,241,0.72)", "rgba(99,102,241,0.18)");
  glowSprites.violet = createGlowSprite("rgba(168,85,247,0.68)", "rgba(168,85,247,0.16)");

  var ROLE_RGB_MAP = {
    white: "255,255,255",
    crimson: "255,46,85",
    amber: "255,122,61",
    gold: "250,204,21",
    emerald: "52,211,153",
    blue: "56,189,248",
    indigo: "99,102,241",
    violet: "168,85,247",
    split: "240,244,255"
  };

  var ROLE_CORE_MAP = {
    white: "#FFFFFF",
    crimson: "#FFE4EA",
    amber: "#FFEDD5",
    gold: "#FEF9C3",
    emerald: "#D1FAE5",
    blue: "#E0F2FE",
    indigo: "#E0E7FF",
    violet: "#F3E8FF"
  };

  function roleColor(role) {
    if (role && COLORS[role]) return COLORS[role];
    return COLORS.white;
  }

  function roleCoreColor(role) {
    return ROLE_CORE_MAP[role] || "#FFFFFF";
  }

  function roleRgb(role) {
    return ROLE_RGB_MAP[role] || "255,255,255";
  }

  function rayTierClass(count) {
    if (count >= 7) return "rays-7";
    if (count >= 5) return "rays-5";
    if (count === 4) return "rays-4";
    if (count === 3) return "rays-3";
    return "rays-2";
  }

  function isRoleAllowedByGate(obs, role) {
    if (Array.isArray(obs.passRoles) && obs.passRoles.length > 0) {
      return obs.passRoles.indexOf(role) !== -1;
    }
    return role === obs.passRole;
  }

  function buildBgCache() {
    var w = Math.max(1, Math.round(stageW));
    var h = Math.max(1, Math.round(stageH));
    bgCache.width = w;
    bgCache.height = h;
    var g = bgCacheCtx;
    g.fillStyle = COLORS.bg;
    g.fillRect(0, 0, w, h);

    // Architectural vertical depth tone (baked once!)
    var vg = g.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, "rgba(22, 26, 40, 0.30)");
    vg.addColorStop(0.48, "rgba(4, 5, 8, 0)");
    vg.addColorStop(1, "rgba(18, 20, 32, 0.34)");
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);

    // Subtle hairline architectural column guides
    g.strokeStyle = "rgba(255,255,255,0.024)";
    g.lineWidth = 1;
    var cols = [0.18, 0.34, 0.66, 0.82];
    g.beginPath();
    for (var i = 0; i < cols.length; i++) {
      var cx = Math.round(w * cols[i]) + 0.5;
      g.moveTo(cx, 0);
      g.lineTo(cx, h);
    }
    g.stroke();
  }

  // Persistent Storage Helpers
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function emptyScarsArray() {
    var arr = [];
    for (var i = 0; i < LEVELS.length; i++) arr.push([]);
    return arr;
  }

  function emptyClearedArray() {
    var arr = [];
    for (var i = 0; i < LEVELS.length; i++) arr.push(false);
    return arr;
  }

  function emptyResonanceArray() {
    var arr = [];
    for (var i = 0; i < LEVELS.length; i++) arr.push(0);
    return arr;
  }

  function padArray(arr, len, makeFallback) {
    var out = Array.isArray(arr) ? arr.slice(0, len) : [];
    while (out.length < len) out.push(makeFallback());
    return out;
  }

  function hasStorageKey(key) {
    try {
      return localStorage.getItem(key) !== null;
    } catch (_) {
      return false;
    }
  }

  // Migrate v4 persistent storage to v5 keys once if v5 keys are empty
  function migrateV4Storage() {
    var legacy = STORAGE.LEGACY_V4;
    if (!legacy) return;
    try {
      if (!hasStorageKey(STORAGE.LANG) && hasStorageKey(legacy.LANG)) {
        localStorage.setItem(STORAGE.LANG, localStorage.getItem(legacy.LANG));
      }
      if (!hasStorageKey(STORAGE.MUTED) && hasStorageKey(legacy.MUTED)) {
        localStorage.setItem(STORAGE.MUTED, localStorage.getItem(legacy.MUTED));
      }
      if (!hasStorageKey(STORAGE.UNLOCKED) && hasStorageKey(legacy.UNLOCKED)) {
        localStorage.setItem(STORAGE.UNLOCKED, localStorage.getItem(legacy.UNLOCKED));
      }
      if (!hasStorageKey(STORAGE.HOOKS) && hasStorageKey(legacy.HOOKS)) {
        var oldHooks = loadJSON(legacy.HOOKS, null);
        if (oldHooks && typeof oldHooks === "object") {
          saveJSON(STORAGE.HOOKS, oldHooks);
        }
      }
      if (!hasStorageKey(STORAGE.PROGRESS) && hasStorageKey(legacy.PROGRESS)) {
        var oldProg = loadJSON(legacy.PROGRESS, null);
        if (oldProg && typeof oldProg === "object") {
          oldProg.cleared = padArray(oldProg.cleared, LEVELS.length, function () { return false; });
          if (typeof oldProg.totalGraze !== "number") oldProg.totalGraze = 0;
          saveJSON(STORAGE.PROGRESS, oldProg);
        }
      }
      if (!hasStorageKey(STORAGE.SCARS) && hasStorageKey(legacy.SCARS)) {
        var oldScars = loadJSON(legacy.SCARS, null);
        if (Array.isArray(oldScars)) {
          saveJSON(STORAGE.SCARS, padArray(oldScars, LEVELS.length, function () { return []; }));
        }
      }
    } catch (_) {}
  }

  migrateV4Storage();

  var lang = loadJSON(STORAGE.LANG, "tr");
  if (lang !== "en") lang = "tr";

  var fullUnlocked = loadJSON(STORAGE.UNLOCKED, false) === true;
  var hooksSeen = loadJSON(STORAGE.HOOKS, {
    hook1: false,
    hook2: false,
    cliff: false,
    hook_act2: false,
    hook_act3: false,
    hook_act4: false
  });
  if (!hooksSeen || typeof hooksSeen !== "object") {
    hooksSeen = { hook1: false, hook2: false, cliff: false, hook_act2: false, hook_act3: false, hook_act4: false };
  }

  var scarsByLevel = padArray(loadJSON(STORAGE.SCARS, emptyScarsArray()), LEVELS.length, function () { return []; });

  var progress = loadJSON(STORAGE.PROGRESS, { cleared: emptyClearedArray(), totalGraze: 0 });
  if (!progress || typeof progress !== "object") {
    progress = { cleared: emptyClearedArray(), totalGraze: 0 };
  }
  progress.cleared = padArray(progress.cleared, LEVELS.length, function () { return false; });
  if (typeof progress.totalGraze !== "number") progress.totalGraze = 0;

  var resonanceByLevel = padArray(
    loadJSON(STORAGE.RESONANCE || "kirilma_resonance_v5", emptyResonanceArray()),
    LEVELS.length,
    function () { return 0; }
  );

  // Runtime state
  var mode = "boot"; // "boot" | "title" | "chapters" | "hook" | "playing" | "paused" | "rewinding" | "complete" | "paywall" | "finale"
  var bootStartAt = performance.now();
  var selectedLevelIdx = 0;
  var currentLevel = LEVELS[0];
  var beamX = 0.50;
  var worldY = 0;
  var moveDir = 0;
  var prevMoveDir = 0;
  var currentSlope = 0;
  var activePointers = [];
  var keysLeft = false;
  var keysRight = false;
  var levelElapsed = 0;
  var attempts = 1;
  var nearMissRun = 0;
  var resonanceRun = 0;
  var resonanceCharge = 0;
  var levelTotalResonance = 0;
  var shieldActive = false;
  var shieldInvuln = 0;
  var slowMoTimer = 0;
  var quoteFadeStart = null;
  var voiceBannerAlpha = 0;
  var lastFrameAt = 0;
  var simClock = 0;
  var titleTiltX = 0;

  // Deterministic 1-7 Ray Dispersion / Prism / Checkpoint state
  var dispState = { splitT: 0, count: 1, baseHalfSpan: 0, halfSpan: 0, roles: ["white"] };
  var triggeredPrisms = {};
  var triggeredCheckpoints = {};
  var checkpointY = 0;
  var grazedObstacles = {};
  var collectedResonance = {};
  var colorPassedFlags = {};
  var warnedMirrors = {};
  var wasMirrored = false;
  var prevLensMode = null;

  // Trail & VFX
  var trail = [];
  var particles = [];
  var pulses = [];
  var shakeMag = 0;
  var flashAlpha = 0;
  var flashColor = "#FFFFFF";
  var leftRailGlow = 0;
  var rightRailGlow = 0;
  var centerCrossGlow = 0;
  var prevPullSide = 0;
  var finaleBloom = 0;

  // Rewind state
  var rewindTimer = 0;
  var rewindStartY = 0;
  var rewindStartX = 0;
  var rewindTargetY = 0;
  var rewindTargetX = 0.50;

  // Real-time Coded Cutscene state
  var hookDoneCb = null;
  var hookTimerId = null;
  var hookProgressRaf = 0;
  var hookStartAt = 0;
  var hookDurationMs = 6800;
  var hookActive = false;
  var currentHookKey = "hook1";
  var hookShatterPlayed = false;

  // Ambient dust motes
  var motes = [];
  for (var m = 0; m < 28; m++) {
    motes.push({
      x: Math.random(),
      y: Math.random() * 1.8,
      speed: 0.035 + Math.random() * 0.085,
      size: 0.9 + Math.random() * 1.1,
      alpha: 0.08 + Math.random() * 0.16
    });
  }

  // Resize & DPR Lock (maxDpr = 1.35)
  function resize() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    if (vw / vh > 0.75) {
      stageH = vh;
      stageW = Math.round(vh * (9 / 16));
    } else {
      stageW = vw;
      stageH = vh;
    }
    dpr = Math.min(CFG.PERFORMANCE.MAX_DPR || 1.35, window.devicePixelRatio || 1);
    canvas.style.width = stageW + "px";
    canvas.style.height = stageH + "px";
    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));
    document.documentElement.style.setProperty("--stage-w", stageW + "px");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildBgCache();
  }

  function toScreenX(wx) {
    return wx * stageW;
  }
  function toScreenY(wy) {
    return stageH * PHYSICS.TIP_Y_RATIO - (wy - worldY) * stageW;
  }
  function toScreenYWithRef(wy, refY) {
    return stageH * PHYSICS.TIP_Y_RATIO - (wy - refY) * stageW;
  }

  // Lock helper
  function isLevelLocked(idx) {
    return idx >= CFG.FREE_LEVEL_COUNT && !fullUnlocked;
  }

  // Localization refresh
  function applyLang() {
    var P = I18N.getPack(lang);
    document.documentElement.lang = lang;
    btnLangTr.classList.toggle("active", lang === "tr");
    btnLangEn.classList.toggle("active", lang === "en");

    gameTitleEl.textContent = P.gameTitle;
    gameSubtitleEl.textContent = P.gameSubtitle;

    var hasAnyClear = progress.cleared.some(Boolean);
    btnPlay.textContent = hasAnyClear ? P.continuePlay : P.play;
    btnOpenChapters.textContent = P.chapters;
    footerHintEl.textContent = P.footerHint;

    chaptersHeading.textContent = P.chapters;
    btnDevChip.textContent = fullUnlocked ? P.devToggleLock : P.devToggleUnlock;
    btnDevChip.classList.toggle("unlocked", fullUnlocked);

    btnHookSkip.textContent = P.skip;

    pauseHeading.textContent = P.paused;
    btnResume.textContent = P.resume;
    btnPauseRestart.textContent = P.restart;
    btnPauseChapters.textContent = P.chapters;
    btnPauseMenu.textContent = P.mainMenu;

    lblAttempts.textContent = P.attempts;
    lblScars.textContent = P.scars;
    lblNearMiss.textContent = P.nearMiss;
    lblTime.textContent = P.time;
    btnNext.textContent = P.next;
    btnReplay.textContent = P.replay;
    btnMenu.textContent = P.chapters;

    paywallTag.textContent = P.paywallTitle;
    paywallTitle.textContent = P.gameTitle;
    paywallQuote.textContent = "“" + P.hooks.cliff.text + "”";
    paywallPrice.textContent = P.paywallPrice;
    paywallBadge.textContent = P.paywallBadge;
    paywallFeatures.innerHTML = "";
    P.paywallFeatures.forEach(function (line) {
      var li = document.createElement("li");
      li.textContent = line;
      paywallFeatures.appendChild(li);
    });
    btnPaywallUnlock.textContent = P.paywallUnlock;
    btnPaywallRestore.textContent = P.paywallRestore;
    btnPaywallDev.textContent = P.devUnlock + " (" + (fullUnlocked ? P.devLockStateOpen : P.devLockStateClosed) + ")";
    btnPaywallBack.textContent = P.paywallBack;
    paywallNotice.textContent = P.paywallNotice;

    finaleLabel.textContent = P.finaleLabel;
    finaleTitle.textContent = P.finaleTitle;
    finaleQuote.textContent = "“" + I18N.getChapter(lang, LEVELS.length - 1).quote + "”";
    lblFinaleScars.textContent = P.totalScars;
    lblFinaleGraze.textContent = P.nearMiss;
    if (lblFinaleRes) lblFinaleRes.textContent = P.resonance || "REZONANS";
    lblFinaleChapters.textContent = P.chapter;
    if (finaleChapters) finaleChapters.textContent = P.chaptersTotal || (LEVELS.length + " / " + LEVELS.length);
    btnFinaleMenu.textContent = P.backToStart;
    btnFinaleClear.textContent = P.clearScars;

    if (currentLevel) {
      var ch = I18N.getChapter(lang, currentLevel.index);
      hudTitle.textContent = ch.title;
      quoteNumeral.textContent = currentLevel.numeral + " · " + ch.title.toUpperCase();
      quoteText.textContent = "“" + ch.quote + "”";
    }
    if (hudShieldText && P.cues && P.cues.shieldReady) {
      hudShieldText.textContent = P.cues.shieldReady;
    }

    syncMuteUI();
    buildChaptersGrid();
  }

  function syncMuteUI() {
    var muted = AUDIO.isMuted();
    var P = I18N.getPack(lang);
    iconSoundOn.classList.toggle("hidden", muted);
    iconSoundOff.classList.toggle("hidden", !muted);
    titleSoundOn.classList.toggle("hidden", muted);
    titleSoundOff.classList.toggle("hidden", !muted);
    var label = muted ? P.soundOffAria : P.soundOnAria;
    document.getElementById("btn-mute").setAttribute("aria-label", label);
    document.getElementById("title-mute").setAttribute("aria-label", label);
  }

  // Minimal 1.3px SVG lock icon (ZERO emojis!)
  function createLockSvg() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "10");
    svg.setAttribute("height", "10");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.3");
    svg.setAttribute("class", "chapter-cell-lock");
    var rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "3.5");
    rect.setAttribute("y", "7.5");
    rect.setAttribute("width", "9");
    rect.setAttribute("height", "6.5");
    rect.setAttribute("rx", "1");
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M5.5 7.5V5.2a2.5 2.5 0 0 1 5 0v2.3");
    svg.appendChild(rect);
    svg.appendChild(path);
    return svg;
  }

  function buildChaptersGrid() {
    var P = I18N.getPack(lang);
    actsContainer.innerHTML = "";
    CFG.ACTS.forEach(function (act) {
      var actText = P.acts[act.id];
      var group = document.createElement("div");
      group.className = "act-group";

      var header = document.createElement("div");
      header.className = "act-header";
      var nameSpan = document.createElement("span");
      nameSpan.className = "act-name";
      nameSpan.textContent = actText.name;
      var metaSpan = document.createElement("span");
      metaSpan.className = "act-meta";
      metaSpan.textContent = actText.meta;
      header.appendChild(nameSpan);
      header.appendChild(metaSpan);
      group.appendChild(header);

      var grid = document.createElement("div");
      grid.className = "act-grid";
      for (var i = act.start; i <= act.end; i++) {
        (function (idx) {
          var lvl = LEVELS[idx];
          var ch = I18N.getChapter(lang, idx);
          var locked = isLevelLocked(idx);
          var cell = document.createElement("button");
          cell.type = "button";
          cell.className = "chapter-cell" +
            (locked ? " locked" : "") +
            (idx === selectedLevelIdx ? " selected" : "") +
            (progress.cleared[idx] ? " cleared" : "");

          var numEl = document.createElement("span");
          numEl.className = "chapter-cell-num";
          numEl.textContent = lvl.numeral;
          cell.appendChild(numEl);

          var titleEl = document.createElement("span");
          titleEl.className = "chapter-cell-title";
          titleEl.textContent = ch.title;
          cell.appendChild(titleEl);

          var scarsCount = (scarsByLevel[idx] || []).length;
          if (scarsCount > 0) {
            var sc = document.createElement("span");
            sc.className = "chapter-cell-scars";
            sc.textContent = String(scarsCount);
            cell.appendChild(sc);
          }

          if (locked) {
            cell.appendChild(createLockSvg());
          } else if (progress.cleared[idx]) {
            var dot = document.createElement("span");
            dot.className = "chapter-cell-done";
            cell.appendChild(dot);
          }

          if ((resonanceByLevel[idx] || 0) > 0) {
            var resDot = document.createElement("span");
            resDot.className = "chapter-cell-res";
            cell.appendChild(resDot);
          }

          if (lvl.hasPrism || (lvl.maxRays && lvl.maxRays > 1)) {
            var bar = document.createElement("span");
            bar.className = "chapter-cell-bar " + rayTierClass(lvl.maxRays || 2);
            cell.appendChild(bar);
          }

          cell.addEventListener("click", function () {
            AUDIO.unlock();
            AUDIO.uiClick();
            if (isLevelLocked(idx)) {
              openPaywall();
              return;
            }
            launchLevelWithHookCheck(idx);
          });
          grid.appendChild(cell);
        })(i);
      }
      group.appendChild(grid);
      actsContainer.appendChild(group);
    });
  }

  // Screen Management Helpers
  function hideAllScreens() {
    titleScreen.classList.add("hidden");
    chaptersScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    completeScreen.classList.add("hidden");
    paywallScreen.classList.add("hidden");
    finaleScreen.classList.add("hidden");
    hookScreen.classList.add("hidden");
    hud.classList.add("hidden");
    quoteBanner.classList.add("hidden");
    mirrorBanner.classList.add("hidden");
    if (lensBanner) lensBanner.classList.add("hidden");
    tutorialCue.classList.add("hidden");
  }

  function clearInputs() {
    activePointers = [];
    keysLeft = false;
    keysRight = false;
    moveDir = 0;
    prevMoveDir = 0;
    currentSlope = 0;
    prevPullSide = 0;
    centerCrossGlow = 0;
  }

  function computeMoveDir() {
    if (activePointers.length > 0) {
      return activePointers[activePointers.length - 1].dir;
    }
    if (keysLeft && !keysRight) return -1;
    if (keysRight && !keysLeft) return 1;
    return 0;
  }

  function showTitle() {
    cleanupHookVideo();
    AUDIO.stopVoice();
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    mode = "title";
    clearInputs();
    hideAllScreens();
    titleScreen.classList.remove("hidden");
    applyLang();
    AUDIO.playMusic("beam");
  }

  function openChapters() {
    cleanupHookVideo();
    AUDIO.stopVoice();
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    mode = "chapters";
    clearInputs();
    hideAllScreens();
    buildChaptersGrid();
    btnDevChip.textContent = fullUnlocked ? I18N.getPack(lang).devToggleLock : I18N.getPack(lang).devToggleUnlock;
    btnDevChip.classList.toggle("unlocked", fullUnlocked);
    chaptersScreen.classList.remove("hidden");
  }

  function openPaywall() {
    cleanupHookVideo();
    AUDIO.stopVoice();
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    mode = "paywall";
    clearInputs();
    hideAllScreens();
    applyLang();
    paywallScreen.classList.remove("hidden");
    AUDIO.playMusic("fracture");
  }

  function pauseGame() {
    if (mode !== "playing" && mode !== "rewinding") return;
    mode = "paused";
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    clearInputs();
    pauseNumeral.textContent = currentLevel.numeral;
    pauseScreen.classList.remove("hidden");
    AUDIO.uiClick();
  }

  function resumeGame() {
    if (mode !== "paused") return;
    pauseScreen.classList.add("hidden");
    mode = "playing";
    lastFrameAt = 0;
    AUDIO.uiClick();
  }

  // 100% Procedural Coded 60 FPS Cutscene Player (Zero MP4, Zero Grey Play Icon)
  function cleanupHookVideo() {
    hookActive = false;
    if (hookTimerId) {
      window.clearTimeout(hookTimerId);
      hookTimerId = null;
    }
    if (hookProgressRaf) {
      window.cancelAnimationFrame(hookProgressRaf);
      hookProgressRaf = 0;
    }
  }

  function finishHook() {
    var cb = hookDoneCb;
    hookDoneCb = null;
    cleanupHookVideo();
    AUDIO.stopVoice();
    hookScreen.classList.add("hidden");
    if (cb) cb();
  }

  function playHook(hookKey, onDone) {
    cleanupHookVideo();
    AUDIO.stopVoice();
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    var P = I18N.getPack(lang);
    var copy = P.hooks[hookKey] || P.hooks.hook1;
    hookDoneCb = typeof onDone === "function" ? onDone : showTitle;
    hookActive = true;
    currentHookKey = hookKey;
    hookShatterPlayed = false;
    mode = "hook";
    clearInputs();
    hideAllScreens();

    hooksSeen[hookKey] = true;
    saveJSON(STORAGE.HOOKS, hooksSeen);

    hookTag.textContent = copy.tag;
    hookSubtitle.textContent = "“" + copy.text + "”";
    hookProgressFill.style.width = "0%";
    hookScreen.classList.remove("hidden");

    AUDIO.playMusic(hookKey === "cliff" ? "fracture" : "prism");

    var voiceFinished = false;
    hookStartAt = performance.now();
    hookDurationMs = (CFG.CUTSCENES && CFG.CUTSCENES[hookKey]) ? CFG.CUTSCENES[hookKey] : 6600;

    AUDIO.playVoice(hookKey, lang, function () {
      voiceFinished = true;
      var elapsed = performance.now() - hookStartAt;
      if (hookActive && elapsed >= hookDurationMs) {
        finishHook();
      }
    });

    function tickCutsceneBar() {
      if (!hookActive) return;
      var el = performance.now() - hookStartAt;
      var pct = DATA.clamp((el / hookDurationMs) * 100, 0, 100);
      hookProgressFill.style.width = pct.toFixed(1) + "%";
      if (el >= hookDurationMs && (voiceFinished || el >= hookDurationMs + 2200)) {
        finishHook();
        return;
      }
      hookProgressRaf = window.requestAnimationFrame(tickCutsceneBar);
    }
    hookProgressRaf = window.requestAnimationFrame(tickCutsceneBar);

    hookTimerId = window.setTimeout(function () {
      if (hookActive) finishHook();
    }, hookDurationMs + 3200);
  }

  function launchLevelWithHookCheck(idx) {
    if (isLevelLocked(idx)) {
      openPaywall();
      return;
    }
    var lvl = LEVELS[idx];
    if (idx === 0 && !hooksSeen.hook1) {
      playHook("hook1", function () { startLevel(0); });
      return;
    }
    if (lvl && lvl.hookBefore && !hooksSeen[lvl.hookBefore]) {
      playHook(lvl.hookBefore, function () { startLevel(idx); });
      return;
    }
    startLevel(idx);
  }

  function getFirstPlayableLevel() {
    for (var i = 0; i < LEVELS.length; i++) {
      if (!isLevelLocked(i) && !progress.cleared[i]) return i;
    }
    return 0;
  }

  function startLevel(idx, keepAttempts) {
    cleanupHookVideo();
    selectedLevelIdx = idx;
    currentLevel = LEVELS[idx];
    mode = "playing";
    beamX = currentLevel.startX;
    worldY = 0;
    clearInputs();
    levelElapsed = 0;
    nearMissRun = 0;
    resonanceRun = 0;
    resonanceCharge = 0;
    shieldActive = false;
    shieldInvuln = 0;
    slowMoTimer = 0;
    quoteFadeStart = null;
    voiceBannerAlpha = 0;
    if (!keepAttempts) attempts = 1;

    dispState = DATA.getSplitStateAt(currentLevel, 0);
    triggeredPrisms = {};
    triggeredCheckpoints = {};
    checkpointY = 0;
    grazedObstacles = {};
    collectedResonance = {};
    colorPassedFlags = {};
    warnedMirrors = {};
    wasMirrored = false;
    prevLensMode = null;

    levelTotalResonance = 0;
    for (var rc = 0; rc < currentLevel.objects.length; rc++) {
      if (currentLevel.objects[rc].type === "resonance") levelTotalResonance++;
    }

    trail = [{ y: 0, x: beamX, halfSpan: dispState.halfSpan, count: dispState.count }];
    particles = [];
    pulses = [];
    shakeMag = 0;
    flashAlpha = 0;
    finaleBloom = 0;
    lastFrameAt = 0;

    var ch = I18N.getChapter(lang, idx);
    hudNumeral.textContent = currentLevel.numeral;
    hudTitle.textContent = ch.title;
    hudScarsVal.textContent = String((scarsByLevel[idx] || []).length);
    hudNearMissVal.textContent = "0";
    if (hudRes && hudResVal) {
      hudResVal.textContent = "0";
      hudRes.classList.toggle("hidden", levelTotalResonance === 0);
    }
    if (hudRays) {
      hudRays.className = "hud-rays hidden";
    }
    if (hudShield) {
      hudShield.classList.add("hidden");
    }
    quoteNumeral.textContent = currentLevel.numeral + " · " + ch.title.toUpperCase();
    quoteText.textContent = "“" + ch.quote + "”";

    hideAllScreens();
    hud.classList.remove("hidden");
    quoteBanner.classList.remove("hidden");
    quoteBanner.style.opacity = "0";
    quoteBanner.style.transform = "translate(-50%, 6px)";
    progressFill.style.width = "0%";
    progressFillSplit.style.width = "0%";
    progressFillSplit.className = "progress-fill-split hidden";

    AUDIO.unlock();
    AUDIO.playMusic(currentLevel.music || "beam");
    AUDIO.playVoice(currentLevel.voiceKey, lang);
  }

  // Persistent 6-branch Crystal Scars
  function addScar(x, y, nx, ny, role) {
    var list = scarsByLevel[currentLevel.index];
    if (!list) {
      list = [];
      scarsByLevel[currentLevel.index] = list;
    }
    var color = roleColor(role);
    list.push({
      x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000,
      nx: nx,
      ny: ny,
      color: color,
      seed: Math.random() * 6.283
    });
    if (list.length > PHYSICS.MAX_SCARS_PER_LEVEL) {
      list.splice(0, list.length - PHYSICS.MAX_SCARS_PER_LEVEL);
    }
    saveJSON(STORAGE.SCARS, scarsByLevel);
    hudScarsVal.textContent = String(list.length);
  }

  function spawnFracture(wx, wy, color, count) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 0.28 + Math.random() * 0.92;
      particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(ang) * spd * 0.36,
        vy: Math.sin(ang) * spd * 0.44,
        life: 0,
        maxLife: 0.30 + Math.random() * 0.32,
        size: 1.4 + Math.random() * 2.0,
        color: color,
        streak: true
      });
    }
  }

  function triggerNearMiss(bx, by, role) {
    nearMissRun++;
    hudNearMissVal.textContent = String(nearMissRun);
    slowMoTimer = Math.max(slowMoTimer, 0.13);
    var col = roleColor(role);
    pulses.push({
      x: bx,
      y: by,
      r: 0.012,
      maxR: 0.14,
      life: 0,
      maxLife: 0.34,
      color: col,
      isFan: false
    });
    spawnFracture(bx, by, col, 4);
    spawnFracture(bx, by, "#FFFFFF", 5);
    AUDIO.nearMiss(nearMissRun);
    AUDIO.vibrate(8);
  }

  function triggerRewind(hit) {
    mode = "rewinding";
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    slowMoTimer = 0;
    shieldActive = false;
    shieldInvuln = 0;
    resonanceCharge = 0;
    if (hudShield) hudShield.classList.add("hidden");
    rewindTimer = 0;
    rewindStartY = worldY;
    rewindStartX = beamX;
    rewindTargetY = checkpointY;
    rewindTargetX = currentLevel.startX;

    var scarColor = roleColor(hit.role);
    addScar(hit.ix, hit.iy, hit.nx, hit.ny, hit.role);
    spawnFracture(hit.ix, hit.iy, scarColor, 18);
    if (hit.role && hit.role !== "white") {
      spawnFracture(hit.ix, hit.iy, COLORS.white, 8);
    }

    pulses.push({
      x: hit.ix,
      y: hit.iy,
      r: 0.012,
      maxR: 0.24,
      life: 0,
      maxLife: 0.42,
      color: scarColor,
      isFan: false
    });

    shakeMag = 8.5;
    flashAlpha = 0.34;
    flashColor = scarColor;
    attempts++;

    AUDIO.crash();
    AUDIO.vibrate(34);
  }

  function completeCurrentLevel() {
    clearInputs();
    AUDIO.stopVoice();
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(0, false);
    slowMoTimer = 0;
    shieldActive = false;
    shieldInvuln = 0;
    if (hudShield) hudShield.classList.add("hidden");
    progress.cleared[currentLevel.index] = true;
    progress.totalGraze = (progress.totalGraze || 0) + nearMissRun;
    saveJSON(STORAGE.PROGRESS, progress);

    if (resonanceRun > (resonanceByLevel[currentLevel.index] || 0)) {
      resonanceByLevel[currentLevel.index] = resonanceRun;
      saveJSON(STORAGE.RESONANCE || "kirilma_resonance_v5", resonanceByLevel);
    }

    AUDIO.levelComplete();
    AUDIO.vibrate(28);
    hideAllScreens();

    // Chapter VI cliffhanger triggers dramatic hook video -> full-screen Monolith paywall!
    if (currentLevel.cliffhangerAfter && !fullUnlocked) {
      playHook("cliff", openPaywall);
      return;
    }

    if (currentLevel.isFinale || currentLevel.index === LEVELS.length - 1) {
      var total = 0;
      var totalRes = 0;
      for (var i = 0; i < scarsByLevel.length; i++) {
        total += (scarsByLevel[i] || []).length;
        totalRes += (resonanceByLevel[i] || 0);
      }
      finaleScars.textContent = String(total);
      finaleGraze.textContent = String(progress.totalGraze || 0);
      if (finaleRes) finaleRes.textContent = String(totalRes);
      if (finaleChapters) finaleChapters.textContent = LEVELS.length + " / " + LEVELS.length;
      mode = "finale";
      finaleScreen.classList.remove("hidden");
      AUDIO.playMusic("white");
      return;
    }

    var ch = I18N.getChapter(lang, currentLevel.index);
    completeNumeral.textContent = currentLevel.numeral;
    completeTitle.textContent = ch.title;
    completeQuote.textContent = "“" + ch.quote + "”";
    statAttempts.textContent = String(attempts);
    statScars.textContent = String((scarsByLevel[currentLevel.index] || []).length);
    statNearMiss.textContent = String(nearMissRun);
    statTime.textContent = levelElapsed.toFixed(1) + "s";
    mode = "complete";
    completeScreen.classList.remove("hidden");
  }

  // =========================================================================
  // GAMEPLAY SIMULATION STEP
  // =========================================================================
  function stepPlaying(dt) {
    levelElapsed += dt;

    var objs = currentLevel.objects;
    var mirrorStatus = DATA.getMirrorStatus(currentLevel, worldY);
    var mirrored = mirrorStatus.active;
    var P = I18N.getPack(lang);

    if (mirrorStatus.warning) {
      var warnKey = Math.floor(worldY * 2);
      if (!warnedMirrors[currentLevel.index + "_" + warnKey] && mirrorStatus.warnProgress < 0.25) {
        warnedMirrors[currentLevel.index + "_" + warnKey] = true;
        AUDIO.mirrorWarn();
        AUDIO.vibrate(14);
      }
      mirrorBanner.classList.remove("hidden");
      mirrorBannerText.textContent = P.cues.mirrorWarn;
      mirrorBannerFill.style.width = (mirrorStatus.warnProgress * 100).toFixed(1) + "%";
    } else if (mirrored) {
      mirrorBanner.classList.remove("hidden");
      mirrorBannerText.textContent = P.cues.mirrorActive;
      mirrorBannerFill.style.width = "100%";
    } else {
      mirrorBanner.classList.add("hidden");
    }

    if (mirrored && !wasMirrored) {
      flashAlpha = 0.16;
      flashColor = COLORS.violet;
      AUDIO.vibrate(12);
    } else if (!mirrored && wasMirrored) {
      flashAlpha = 0.10;
      flashColor = "#FFFFFF";
      AUDIO.mirrorExit();
    }
    wasMirrored = mirrored;

    moveDir = computeMoveDir();
    if (moveDir !== prevMoveDir) {
      if (levelElapsed > 0.04) AUDIO.shift(mirrored ? -moveDir : moveDir);
      prevMoveDir = moveDir;
    }

    var vy = DATA.getSpeedAt(currentLevel, worldY);
    var vx = DATA.getVelocityX(beamX, moveDir, vy, mirrored);
    currentSlope = vy > 0 ? vx / vy : 0;

    worldY += vy * dt;
    var obsTime = DATA.getObsTime(currentLevel, worldY);

    // Deterministic 1..7 ray dispersion + optical lens scaling (100% synced with levels.js)
    dispState = DATA.getSplitStateAt(currentLevel, worldY);
    var splitActive = dispState.count > 1 && dispState.halfSpan > 0.004;
    if (AUDIO.setSpectrumHarmony) AUDIO.setSpectrumHarmony(dispState.count, true);
    if (shieldInvuln > 0) shieldInvuln = Math.max(0, shieldInvuln - dt);

    // Optical Lens Zone banner & entry SFX
    var lensStatus = DATA.getLensStatus ? DATA.getLensStatus(currentLevel, worldY) : { active: false, scale: 1, mode: null };
    if (lensStatus.active) {
      if (lensStatus.mode !== prevLensMode) {
        if (AUDIO.lensFocus) AUDIO.lensFocus(lensStatus.mode === "focus");
        AUDIO.vibrate(10);
      }
      prevLensMode = lensStatus.mode;
      if (lensBanner) {
        lensBanner.classList.remove("hidden", "mode-focus", "mode-wide");
        lensBanner.classList.add(lensStatus.mode === "focus" ? "mode-focus" : "mode-wide");
        if (lensBannerText) {
          lensBannerText.textContent = lensStatus.mode === "focus"
            ? (P.cues.lensFocus || "ODAK MERCEĞİ")
            : (P.cues.lensWide || "GENİŞ MERCEK");
        }
        if (lensBannerFill) {
          var lensPct = 100;
          for (var lz = 0; lz < objs.length; lz++) {
            var lo = objs[lz];
            if (lo.type === "lens_zone" && worldY >= lo.y0 && worldY <= lo.y1) {
              lensPct = DATA.clamp((worldY - lo.y0) / Math.max(0.01, lo.y1 - lo.y0), 0, 1) * 100;
              break;
            }
          }
          lensBannerFill.style.width = lensPct.toFixed(1) + "%";
        }
      }
    } else {
      prevLensMode = null;
      if (lensBanner) lensBanner.classList.add("hidden");
    }

    var clamped = DATA.clampBeamCenter(beamX + vx * dt, dispState);
    beamX = clamped.x;

    // Crossing magnetic center ridge
    var pullSide = Math.abs(beamX - PHYSICS.CENTER_X) < 0.012 ? 0 : (beamX < PHYSICS.CENTER_X ? -1 : 1);
    if (pullSide !== 0 && prevPullSide !== 0 && pullSide !== prevPullSide) {
      centerCrossGlow = 1;
      AUDIO.polarityFlip(pullSide > 0);
      AUDIO.vibrate(7);
    }
    if (pullSide !== 0) prevPullSide = pullSide;

    // Rail contact sparks
    var leftRoleColor = splitActive ? roleColor(dispState.roles[0]) : COLORS.white;
    var rightRoleColor = splitActive ? roleColor(dispState.roles[dispState.roles.length - 1]) : COLORS.white;
    if (clamped.hitRail < 0) {
      leftRailGlow = 1;
      if (Math.random() < 0.4) {
        particles.push({
          x: PHYSICS.X_MIN,
          y: worldY,
          vx: 0.08 + Math.random() * 0.14,
          vy: (Math.random() - 0.5) * 0.12,
          life: 0,
          maxLife: 0.18,
          size: 1.4,
          color: mirrored ? COLORS.violet : leftRoleColor,
          streak: false
        });
      }
      AUDIO.railScrape();
    } else if (clamped.hitRail > 0) {
      rightRailGlow = 1;
      if (Math.random() < 0.4) {
        particles.push({
          x: PHYSICS.X_MAX,
          y: worldY,
          vx: -(0.08 + Math.random() * 0.14),
          vy: (Math.random() - 0.5) * 0.12,
          life: 0,
          maxLife: 0.18,
          size: 1.4,
          color: mirrored ? COLORS.violet : rightRoleColor,
          streak: false
        });
      }
      AUDIO.railScrape();
    }

    // Record angular trail point with generalized dispersion state
    trail.push({ y: worldY, x: beamX, halfSpan: dispState.halfSpan, count: dispState.count });
    var minTrailY = worldY - 1.35;
    while (trail.length > 2 && trail[0].y < minTrailY) {
      trail.shift();
    }

    // Trigger prisms & checkpoints (SFX & VFX)
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.type === "prism_split" && !triggeredPrisms[i] && worldY >= o.y) {
        triggeredPrisms[i] = true;
        var pCount = o.count || 2;
        var pRoles = DATA.getRoleList(pCount);
        AUDIO.prismSplit(pCount);
        if (pCount >= 7 && AUDIO.spectrumHarmonic) AUDIO.spectrumHarmonic();
        AUDIO.vibrate(pCount >= 5 ? 20 : 15);
        pulses.push({
          x: beamX,
          y: o.y,
          r: 0.02,
          maxR: pCount >= 5 ? 0.58 : 0.48,
          life: 0,
          maxLife: pCount >= 5 ? 0.72 : 0.62,
          color: roleColor(pRoles[pRoles.length - 1]),
          isFan: pCount >= 5,
          dual: pCount < 5
        });
        var perRoleCount = pCount >= 5 ? 4 : (pCount >= 3 ? 6 : 10);
        for (var pr = 0; pr < pRoles.length; pr++) {
          spawnFracture(beamX, o.y, roleColor(pRoles[pr]), perRoleCount);
        }
        flashAlpha = pCount >= 5 ? 0.24 : 0.2;
        flashColor = "#FFFFFF";
      } else if (o.type === "prism_merge" && !triggeredPrisms[i] && worldY >= o.y) {
        triggeredPrisms[i] = true;
        AUDIO.prismMerge(o.finale);
        AUDIO.vibrate(o.finale ? 28 : 18);
        pulses.push({
          x: beamX,
          y: o.y,
          r: 0.02,
          maxR: o.finale ? 0.95 : 0.46,
          life: 0,
          maxLife: o.finale ? 1.5 : 0.58,
          color: COLORS.white,
          isFan: !!o.finale
        });
        spawnFracture(beamX, o.y, COLORS.white, o.finale ? 26 : 14);
        flashAlpha = o.finale ? 0.42 : 0.22;
        flashColor = "#FFFFFF";
        if (o.finale) finaleBloom = 1;
      } else if (o.type === "checkpoint" && !triggeredCheckpoints[i] && worldY >= o.y) {
        triggeredCheckpoints[i] = true;
        checkpointY = o.y;
        AUDIO.checkpoint();
        pulses.push({
          x: 0.50,
          y: o.y,
          r: 0.04,
          maxR: 0.50,
          life: 0,
          maxLife: 0.48,
          color: COLORS.white,
          isFan: false
        });
      }
    }

    // Collision check (with Resonance Overcharge Shield absorption)
    var hit = shieldInvuln > 0 ? null : DATA.checkCollisions(beamX, worldY, dispState, objs, obsTime);
    if (hit) {
      if (shieldActive) {
        shieldActive = false;
        shieldInvuln = 0.40;
        slowMoTimer = Math.max(slowMoTimer, 0.15);
        shakeMag = 7;
        flashAlpha = 0.30;
        flashColor = "#FFFFFF";
        if (hudShield) hudShield.classList.add("hidden");
        spawnFracture(hit.ix, hit.iy, "#FFFFFF", 18);
        pulses.push({
          x: hit.ix,
          y: hit.iy,
          r: 0.015,
          maxR: 0.34,
          life: 0,
          maxLife: 0.46,
          color: "#FFFFFF",
          isFan: false
        });
        if (AUDIO.shieldBreak) AUDIO.shieldBreak();
        AUDIO.vibrate(24);
      } else {
        triggerRewind(hit);
        return;
      }
    }

    // Resonance node collection & Overcharge Shield (3 nodes -> Pure White Shield)
    if (DATA.checkResonanceHit) {
      for (var ri = 0; ri < objs.length; ri++) {
        var rObs = objs[ri];
        if (rObs.type !== "resonance" || collectedResonance[ri]) continue;
        var resHit = DATA.checkResonanceHit(beamX, worldY, dispState, rObs);
        if (resHit) {
          collectedResonance[ri] = true;
          resonanceRun++;
          if (hudResVal) hudResVal.textContent = String(resonanceRun);
          var rCol = roleColor(rObs.role || resHit.role);
          if (AUDIO.resonanceChime) AUDIO.resonanceChime(resonanceRun);
          AUDIO.vibrate(9);
          pulses.push({
            x: rObs.x,
            y: rObs.y,
            r: 0.012,
            maxR: 0.18,
            life: 0,
            maxLife: 0.38,
            color: rCol,
            isFan: false
          });
          spawnFracture(rObs.x, rObs.y, rCol, 8);

          if (!shieldActive) {
            resonanceCharge++;
            if (resonanceCharge >= 3) {
              resonanceCharge = 0;
              shieldActive = true;
              if (hudShield) hudShield.classList.remove("hidden");
              if (hudShieldText && P.cues && P.cues.shieldReady) {
                hudShieldText.textContent = P.cues.shieldReady;
              }
              if (AUDIO.shieldReady) AUDIO.shieldReady();
              flashAlpha = 0.16;
              flashColor = "#FFFFFF";
              pulses.push({
                x: beamX,
                y: worldY,
                r: 0.02,
                maxR: 0.36,
                life: 0,
                maxLife: 0.50,
                color: "#FFFFFF",
                isFan: false
              });
            }
          }
        }
      }
    }

    // Near-Miss (3-10px graze!) & Color Gate Pass Feedback
    var beams = DATA.getBeamPositions(beamX, dispState);
    var minGrazePx = PHYSICS.NEAR_MISS_MIN_PX;
    var maxGrazePx = PHYSICS.NEAR_MISS_MAX_PX;
    for (var j = 0; j < objs.length; j++) {
      var obs = objs[j];
      if (!DATA.isSolidType(obs.type)) continue;
      if (obs.type === "color_gate") {
        if (worldY >= obs.y && worldY <= obs.y + obs.h) {
          for (var cb = 0; cb < beams.length; cb++) {
            var bm = beams[cb];
            if (isRoleAllowedByGate(obs, bm.role) && bm.x >= obs.x && bm.x <= obs.x + obs.w) {
              var passKey = j + "_" + bm.role;
              if (!colorPassedFlags[passKey]) {
                colorPassedFlags[passKey] = true;
                AUDIO.colorGatePass(bm.role);
                spawnFracture(bm.x, worldY, roleColor(bm.role), 6);
              }
            }
          }
        }
        continue;
      }
      if (grazedObstacles[j]) continue;
      var withinY = (obs.type === "diag" && worldY >= obs.y0 && worldY <= obs.y1) ||
                    (obs.type === "diamond" && Math.abs(worldY - obs.y) <= obs.ry * 0.85) ||
                    ((obs.type === "rot_bar" || obs.type === "rot_cross") && Math.abs(worldY - obs.y) <= obs.len * 0.55) ||
                    (obs.type === "hex" && Math.abs(worldY - obs.y) <= obs.r * 0.95) ||
                    (obs.type === "chevron" && Math.abs(worldY - obs.y) <= obs.h * 0.55) ||
                    ((obs.type === "block" || obs.type === "moving_block" || obs.type === "phase_block" || obs.type === "shutter_gate") && worldY >= obs.y && worldY <= obs.y + obs.h);
      if (!withinY) continue;
      for (var gb = 0; gb < beams.length; gb++) {
        var edgeDistWorld = DATA.getEdgeDistance(beams[gb].x, worldY, beams[gb].role, obs, PHYSICS.BEAM_RADIUS, obsTime);
        var edgePx = edgeDistWorld * stageW;
        if (edgePx >= minGrazePx && edgePx <= maxGrazePx) {
          grazedObstacles[j] = true;
          triggerNearMiss(beams[gb].x, worldY, beams[gb].role);
          break;
        }
      }
    }

    // Update top progress bar & HUD ray count badge
    var pct = DATA.clamp(worldY / currentLevel.length, 0, 1) * 100;
    progressFill.style.width = pct.toFixed(2) + "%";
    progressFillSplit.style.width = pct.toFixed(2) + "%";
    if (splitActive) {
      var tierCls = rayTierClass(dispState.count);
      progressFillSplit.className = "progress-fill-split " + tierCls;
      if (hudRays) {
        hudRays.textContent = "\u00D7" + dispState.count;
        hudRays.className = "hud-rays " + tierCls;
      }
    } else {
      progressFillSplit.className = "progress-fill-split hidden";
      if (hudRays) hudRays.className = "hud-rays hidden";
    }

    // Quote banner lifecycle (illuminated for entire voiceover + 0.85s graceful fade after voice finishes)
    var voiceActive = !!(AUDIO.isVoicePlaying && AUDIO.isVoicePlaying());
    if (voiceActive) {
      quoteFadeStart = null;
      voiceBannerAlpha = Math.min(1, voiceBannerAlpha + dt * 3.5);
      var qAlphaV = levelElapsed < 0.42 ? (levelElapsed / 0.42) : 1;
      quoteBanner.classList.remove("hidden");
      quoteBanner.style.opacity = qAlphaV.toFixed(3);
      var gentleFloat = -Math.min(8, levelElapsed * 2.2) + Math.sin(simClock * 1.4) * 1.6;
      quoteBanner.style.transform = "translate(-50%, " + gentleFloat.toFixed(1) + "px)";
    } else {
      voiceBannerAlpha = Math.max(0, voiceBannerAlpha - dt * 1.8);
      if (levelElapsed < 2.85) {
        var qAlpha = 1;
        if (levelElapsed < 0.42) qAlpha = levelElapsed / 0.42;
        else if (levelElapsed > 2.0) qAlpha = Math.max(0, 1 - (levelElapsed - 2.0) / 0.85);
        quoteBanner.style.opacity = qAlpha.toFixed(3);
        quoteBanner.style.transform = "translate(-50%, " + (-(levelElapsed * 4.5)).toFixed(1) + "px)";
      } else {
        if (quoteFadeStart === null && !quoteBanner.classList.contains("hidden")) {
          quoteFadeStart = levelElapsed;
        }
        if (quoteFadeStart !== null) {
          var fadeEl = levelElapsed - quoteFadeStart;
          if (fadeEl < 0.85) {
            var fAlpha = Math.max(0, 1 - fadeEl / 0.85);
            quoteBanner.style.opacity = fAlpha.toFixed(3);
            quoteBanner.style.transform = "translate(-50%, " + (-8 - fadeEl * 8).toFixed(1) + "px)";
          } else {
            quoteBanner.classList.add("hidden");
            quoteFadeStart = null;
          }
        } else {
          quoteBanner.classList.add("hidden");
        }
      }
    }

    // Interactive Tutorial Cues
    var activeCue = null;
    var cues = currentLevel.tutorialCues || [];
    for (var tc = 0; tc < cues.length; tc++) {
      if (worldY >= cues[tc].y0 && worldY <= cues[tc].y1) {
        activeCue = cues[tc];
        break;
      }
    }
    if (activeCue) {
      tutorialCue.classList.remove("hidden", "side-left", "side-right");
      if (activeCue.side === "left") tutorialCue.classList.add("side-left");
      else if (activeCue.side === "right") tutorialCue.classList.add("side-right");
      cueChevronL.classList.toggle("hidden", activeCue.side !== "left");
      cueChevronR.classList.toggle("hidden", activeCue.side !== "right");
      tutorialCueText.textContent = P.cues[activeCue.key] || "";
    } else {
      tutorialCue.classList.add("hidden");
    }

    if (worldY >= currentLevel.length) {
      completeCurrentLevel();
    }
  }

  function stepRewind(dt) {
    rewindTimer += dt;
    var p = DATA.clamp(rewindTimer / PHYSICS.REWIND_DURATION, 0, 1);
    var e = 1 - Math.pow(1 - p, 3);
    worldY = rewindStartY + (rewindTargetY - rewindStartY) * e;
    beamX = rewindStartX + (rewindTargetX - rewindStartX) * e;
    dispState = DATA.getSplitStateAt(currentLevel, worldY);

    while (trail.length > 0 && trail[trail.length - 1].y > worldY) {
      trail.pop();
    }

    var pct = DATA.clamp(worldY / currentLevel.length, 0, 1) * 100;
    progressFill.style.width = pct.toFixed(2) + "%";
    progressFillSplit.style.width = pct.toFixed(2) + "%";

    if (p >= 1) {
      worldY = rewindTargetY;
      beamX = rewindTargetX;
      dispState = DATA.getSplitStateAt(currentLevel, worldY);
      trail = [{ y: worldY, x: beamX, halfSpan: dispState.halfSpan, count: dispState.count }];
      var allRoles = ["white", "crimson", "amber", "gold", "emerald", "blue", "indigo", "violet"];
      for (var i = 0; i < currentLevel.objects.length; i++) {
        var ro = currentLevel.objects[i];
        var objY = ro.y !== undefined ? ro.y : ro.y0;
        if (objY > rewindTargetY + 0.001) {
          delete triggeredPrisms[i];
          delete grazedObstacles[i];
          delete collectedResonance[i];
          for (var r = 0; r < allRoles.length; r++) {
            delete colorPassedFlags[i + "_" + allRoles[r]];
          }
        }
      }
      var keptRes = 0;
      for (var rk in collectedResonance) {
        if (Object.prototype.hasOwnProperty.call(collectedResonance, rk) && collectedResonance[rk]) keptRes++;
      }
      resonanceRun = keptRes;
      if (hudResVal) hudResVal.textContent = String(resonanceRun);
      warnedMirrors = {};
      wasMirrored = DATA.isMirrorActive(worldY, currentLevel.objects);
      prevLensMode = null;
      if (lensBanner) lensBanner.classList.add("hidden");
      mode = "playing";
      moveDir = computeMoveDir();
      prevMoveDir = moveDir;
    }
  }

  function stepFX(dt) {
    shakeMag = Math.max(0, shakeMag - dt * 28);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.45);
    leftRailGlow = Math.max(0, leftRailGlow - dt * 3.8);
    rightRailGlow = Math.max(0, rightRailGlow - dt * 3.8);
    centerCrossGlow = Math.max(0, centerCrossGlow - dt * 2.8);
    finaleBloom = Math.max(0, finaleBloom - dt * 0.52);

    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
      }
    }

    for (var j = pulses.length - 1; j >= 0; j--) {
      var pl = pulses[j];
      pl.life += dt;
      if (pl.life >= pl.maxLife) {
        pulses.splice(j, 1);
      } else {
        var u = pl.life / pl.maxLife;
        pl.r = pl.maxR * (1 - Math.pow(1 - u, 2.5));
      }
    }

    for (var m = 0; m < motes.length; m++) {
      var mt = motes[m];
      mt.y += mt.speed * dt;
      if (mt.y > 1.85) {
        mt.y = -0.05;
        mt.x = Math.random();
      }
    }
  }

  // =========================================================================
  // RENDERING (ZERO per-frame radial gradients — uses cached glowSprites!)
  // =========================================================================
  function stampGlow(spriteKey, sx, sy, radius, alpha) {
    var sp = glowSprites[spriteKey] || glowSprites.white;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sp, sx - radius, sy - radius, radius * 2, radius * 2);
  }

  function accentStroke(accent, alpha) {
    return "rgba(" + roleRgb(accent) + "," + alpha + ")";
  }

  function drawCathedralBackdrop(refY, actIdx, isSplit, mirrored, overdrive) {
    // 60 FPS Parallax Swiss Monolith Cathedral megastructures (0.36x scroll depth, zero blur/gradients)
    var pY = refY * 0.36;
    var step = 0.88;
    var first = Math.floor((pY - 1.2) / step) * step;
    var last = pY + 2.2;
    var cx = stageW * 0.5;
    var spec = COLORS.spectrum || ["#FF2E55", "#FF7A3D", "#FACC15", "#34D399", "#38BDF8", "#6366F1", "#A855F7"];

    ctx.save();
    ctx.lineWidth = 1;
    var idx = Math.floor(first / step);
    for (var gy = first; gy <= last; gy += step, idx++) {
      var sy = stageH * PHYSICS.TIP_Y_RATIO - (gy - pY) * stageW;
      if (sy < -stageW * 0.6 || sy > stageH + stageW * 0.6) continue;

      if (actIdx === 0) {
        var r1 = stageW * 0.34;
        ctx.strokeStyle = "rgba(255,255,255,0.044)";
        ctx.beginPath();
        ctx.moveTo(cx, sy - r1 * 0.88);
        ctx.lineTo(cx + r1, sy + r1 * 0.62);
        ctx.lineTo(cx - r1, sy + r1 * 0.62);
        ctx.closePath();
        ctx.stroke();
      } else if (actIdx === 1) {
        var r2 = stageW * 0.30;
        ctx.strokeStyle = mirrored ? "rgba(168,85,247,0.08)" : "rgba(168,85,247,0.05)";
        ctx.beginPath();
        ctx.moveTo(cx, sy - r2);
        ctx.lineTo(cx + r2 * 0.85, sy);
        ctx.lineTo(cx, sy + r2);
        ctx.lineTo(cx - r2 * 0.85, sy);
        ctx.closePath();
        ctx.stroke();
      } else if (actIdx === 2) {
        var w3 = stageW * 0.42;
        ctx.strokeStyle = "rgba(56,189,248,0.055)";
        ctx.beginPath();
        ctx.moveTo(cx - w3, sy + w3 * 0.38);
        ctx.lineTo(cx, sy - w3 * 0.32);
        ctx.lineTo(cx + w3, sy + w3 * 0.38);
        ctx.stroke();
      } else if (actIdx === 3) {
        var r4 = stageW * 0.36;
        ctx.strokeStyle = (idx % 2 === 0) ? "rgba(56,189,248,0.055)" : "rgba(250,204,21,0.05)";
        ctx.beginPath();
        ctx.arc(cx, sy, r4, -Math.PI * 0.28, Math.PI * 0.28);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, sy, r4, Math.PI * 0.72, Math.PI * 1.28);
        ctx.stroke();
      } else if (actIdx === 4) {
        var col5 = spec[((idx % spec.length) + spec.length) % spec.length];
        ctx.strokeStyle = col5;
        ctx.globalAlpha = 0.072;
        ctx.beginPath();
        ctx.moveTo(stageW * 0.09, sy);
        ctx.lineTo(stageW * 0.34, sy - stageW * 0.14);
        ctx.moveTo(stageW * 0.91, sy);
        ctx.lineTo(stageW * 0.66, sy - stageW * 0.14);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        var r6 = stageW * 0.35;
        var col6 = spec[((idx % spec.length) + spec.length) % spec.length];
        ctx.strokeStyle = "rgba(255,255,255,0.058)";
        ctx.beginPath();
        ctx.moveTo(cx, sy - r6 * 0.85);
        ctx.lineTo(cx + r6 * 0.95, sy + r6 * 0.55);
        ctx.lineTo(cx - r6 * 0.95, sy + r6 * 0.55);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = col6;
        ctx.globalAlpha = 0.068;
        ctx.beginPath();
        ctx.moveTo(stageW * 0.12, sy);
        ctx.lineTo(stageW * 0.88, sy);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    if (overdrive || nearMissRun >= 2) {
      var streakAlpha = overdrive ? 0.24 : Math.min(0.18, 0.06 + nearMissRun * 0.025);
      ctx.strokeStyle = overdrive ? "rgba(255,46,85," + streakAlpha.toFixed(3) + ")" : "rgba(255,255,255," + streakAlpha.toFixed(3) + ")";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var frac = ((simClock * (overdrive ? 2.6 : 1.5) + k * 0.17) % 1);
        var ky = frac * (stageH + 60) - 30;
        var len = overdrive ? 34 : 18;
        ctx.moveTo(stageW * 0.025, ky);
        ctx.lineTo(stageW * 0.025, ky + len);
        ctx.moveTo(stageW * 0.975, (ky + stageH * 0.5) % stageH);
        ctx.lineTo(stageW * 0.975, ((ky + stageH * 0.5) % stageH) + len);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackground(refY, isSplit, mirrored, overdrive) {
    ctx.drawImage(bgCache, 0, 0, stageW, stageH);

    // Subtle mirror / overdrive atmosphere wash
    if (mirrored) {
      ctx.fillStyle = "rgba(168,85,247,0.065)";
      ctx.fillRect(0, 0, stageW, stageH);
    } else if (overdrive) {
      ctx.fillStyle = "rgba(255,46,85,0.055)";
      ctx.fillRect(0, 0, stageW, stageH);
    }

    drawCathedralBackdrop(refY, currentLevel ? (currentLevel.act || 0) : 0, isSplit, mirrored, overdrive);

    // Floating dust motes (fast fillRect)
    for (var i = 0; i < motes.length; i++) {
      var mt = motes[i];
      ctx.fillStyle = "rgba(255,255,255," + mt.alpha.toFixed(3) + ")";
      ctx.fillRect(mt.x * stageW, (mt.y / 1.8) * stageH, mt.size, mt.size + (overdrive ? 6 : 0));
    }

    // Depth ticks scrolling down rails
    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    var tickSpacing = 0.50;
    var firstTick = Math.floor((refY - 0.8) / tickSpacing) * tickSpacing;
    var lastTick = refY + 1.65;
    ctx.strokeStyle = overdrive ? "rgba(255,46,85,0.12)" : "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var ty = firstTick; ty <= lastTick; ty += tickSpacing) {
      var sy = toScreenYWithRef(ty, refY);
      if (sy < -10 || sy > stageH + 10) continue;
      ctx.moveTo(lpx, sy);
      ctx.lineTo(lpx + (overdrive ? 12 : 7), sy);
      ctx.moveTo(rpx - (overdrive ? 12 : 7), sy);
      ctx.lineTo(rpx, sy);
    }
    ctx.stroke();

    // Magnetic center equilibrium ridge (x = 0.50)
    var centerX = stageW * 0.5;
    var nearCenter = mode === "playing" && Math.abs(beamX - PHYSICS.CENTER_X) < 0.025;
    var centerAlpha = 0.065 + centerCrossGlow * 0.30 + (nearCenter ? 0.08 : 0);
    ctx.save();
    ctx.strokeStyle = mirrored
      ? "rgba(168,85,247," + Math.min(0.55, centerAlpha + 0.1).toFixed(3) + ")"
      : "rgba(255,255,255," + Math.min(0.48, centerAlpha).toFixed(3) + ")";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 12]);
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, stageH);
    ctx.stroke();
    ctx.setLineDash([]);

    if (mode === "playing") {
      var tipMarkerY = stageH * PHYSICS.TIP_Y_RATIO;
      ctx.fillStyle = mirrored ? COLORS.violet : "rgba(255,255,255," + (0.18 + centerCrossGlow * 0.36).toFixed(3) + ")";
      ctx.translate(centerX, tipMarkerY);
      ctx.rotate(Math.PI / 4);
      var dm = 2.0 + centerCrossGlow * 1.1;
      ctx.fillRect(-dm, -dm, dm * 2, dm * 2);
    }
    ctx.restore();

    // Sharp vertical rails
    var activePullVal = mode === "playing" ? DATA.getPassivePull(beamX, mirrored) : 0;
    var pullStrength = Math.abs(activePullVal) / Math.max(0.01, PHYSICS.PASSIVE_PULL_RATIO);
    var leftPress = mode === "playing" && ((mirrored ? moveDir > 0 : moveDir < 0) ? 0.28 : (activePullVal < -0.01 ? 0.10 * pullStrength + 0.04 : 0));
    var rightPress = mode === "playing" && ((mirrored ? moveDir < 0 : moveDir > 0) ? 0.28 : (activePullVal > 0.01 ? 0.10 * pullStrength + 0.04 : 0));
    var lGlow = Math.max(leftRailGlow, leftPress);
    var rGlow = Math.max(rightRailGlow, rightPress);

    var leftRgb = isSplit ? roleRgb(dispState.roles[0]) : "255,255,255";
    var rightRgb = isSplit ? roleRgb(dispState.roles[dispState.roles.length - 1]) : "255,255,255";

    ctx.lineWidth = 1.2 + lGlow * 1.4;
    ctx.strokeStyle = mirrored
      ? "rgba(168,85,247," + (0.35 + lGlow * 0.6).toFixed(3) + ")"
      : "rgba(" + leftRgb + "," + ((isSplit ? 0.24 : 0.18) + lGlow * 0.72).toFixed(3) + ")";
    ctx.beginPath();
    ctx.moveTo(lpx, 0);
    ctx.lineTo(lpx, stageH);
    ctx.stroke();

    ctx.lineWidth = 1.2 + rGlow * 1.4;
    ctx.strokeStyle = mirrored
      ? "rgba(168,85,247," + (0.35 + rGlow * 0.6).toFixed(3) + ")"
      : "rgba(" + rightRgb + "," + ((isSplit ? 0.24 : 0.18) + rGlow * 0.72).toFixed(3) + ")";
    ctx.beginPath();
    ctx.moveTo(rpx, 0);
    ctx.lineTo(rpx, stageH);
    ctx.stroke();
  }

  function getProximityBoost(obs, obsTime, beams) {
    var best = 0;
    var bestRole = "white";
    for (var b = 0; b < beams.length; b++) {
      var d = DATA.getEdgeDistance(beams[b].x, worldY, beams[b].role, obs, PHYSICS.BEAM_RADIUS, obsTime);
      if (d < 0.14) {
        var k = 1 - Math.max(0, d) / 0.14;
        if (k > best) {
          best = k;
          bestRole = beams[b].role;
        }
      }
    }
    return { amt: best, role: bestRole };
  }

  function drawZoneBand(obs, isMirror) {
    var yTop = toScreenY(obs.y1);
    var yBot = toScreenY(obs.y0);
    if (yTop > stageH + 40 || yBot < -40) return;
    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    ctx.fillStyle = isMirror ? "rgba(168,85,247,0.065)" : "rgba(255,46,85,0.055)";
    ctx.fillRect(lpx, yTop, rpx - lpx, yBot - yTop);
    ctx.strokeStyle = isMirror ? "rgba(168,85,247,0.52)" : "rgba(255,46,85,0.46)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(lpx, yBot);
    ctx.lineTo(rpx, yBot);
    ctx.moveTo(lpx, yTop);
    ctx.lineTo(rpx, yTop);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawMonolithRect(x, yTop, w, h, accent, prox, phaseAlpha, isGhost) {
    var x0 = toScreenX(x);
    var pw = w * stageW;
    var y0 = toScreenY(yTop + h);
    var ph = h * stageW;
    if (y0 > stageH + 40 || y0 + ph < -40) return;

    ctx.save();
    if (typeof phaseAlpha === "number" && phaseAlpha < 0.99) {
      ctx.globalAlpha = phaseAlpha;
    }

    if (isGhost) {
      ctx.strokeStyle = accentStroke(accent, 0.72);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, pw - 1), Math.max(1, ph - 1));
      ctx.restore();
      return;
    }

    ctx.fillStyle = accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.fillRect(x0, y0, pw, ph);

    // Machined obsidian top bevel sheen & subtle architectural inner inset frame
    if (pw > 10 && ph > 8) {
      ctx.fillStyle = "rgba(255,255,255,0.032)";
      ctx.fillRect(x0 + 1, y0 + 1, pw - 2, Math.min(4, ph * 0.28));
      ctx.strokeStyle = "rgba(255,255,255,0.075)";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x0 + 3.5, y0 + 3.5, Math.max(1, pw - 7), Math.max(1, ph - 7));
    }

    // Subtle crisp border + proximity rim-light
    var rimAmt = prox ? prox.amt : 0;
    var rimColor = rimAmt > 0.05
      ? accentStroke((prox.role && prox.role !== "white") ? prox.role : (accent || "white"), Math.min(1, 0.58 + rimAmt * 0.42))
      : accentStroke(accent, accent ? 0.66 : 0.48);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = rimAmt > 0.05 ? 1.3 + rimAmt * 1.4 : 1.25;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, pw - 1), Math.max(1, ph - 1));

    // Leading approaching bottom face highlight + crisp precision corner ticks
    ctx.strokeStyle = rimAmt > 0.05 ? "#FFFFFF" : accentStroke(accent, accent ? 0.94 : 0.82);
    ctx.lineWidth = 1.9 + rimAmt * 1.1;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + ph);
    ctx.lineTo(x0 + pw, y0 + ph);
    if (pw > 14 && ph > 10) {
      var tk = Math.min(5, ph * 0.35);
      ctx.moveTo(x0 + 0.5, y0 + ph - tk);
      ctx.lineTo(x0 + 0.5, y0 + ph);
      ctx.moveTo(x0 + pw - 0.5, y0 + ph - tk);
      ctx.lineTo(x0 + pw - 0.5, y0 + ph);
    }
    ctx.stroke();

    if (accent === "split") {
      ctx.strokeStyle = COLORS.crimson;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, y0);
      ctx.lineTo(x0 + 0.5, y0 + ph);
      ctx.stroke();

      ctx.strokeStyle = COLORS.blue;
      ctx.beginPath();
      ctx.moveTo(x0 + pw - 0.5, y0);
      ctx.lineTo(x0 + pw - 0.5, y0 + ph);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMovingBlock(obs, obsTime, prox) {
    var mx = DATA.getMovingBlockX(obs, obsTime);
    var yMid = toScreenY(obs.y + obs.h * 0.5);
    if (yMid > stageH + 60 || yMid < -60) return;

    // Subtle track showing full sweep travel so motion reads fairly
    var minX = Math.max(PHYSICS.X_MIN, obs.baseX - obs.amp);
    var maxX = Math.min(PHYSICS.X_MAX, obs.baseX + obs.amp + obs.w);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toScreenX(minX), yMid);
    ctx.lineTo(toScreenX(maxX), yMid);
    ctx.stroke();

    drawMonolithRect(mx, obs.y, obs.w, obs.h, obs.accent, prox, 1, false);
  }

  function drawLensZone(obs) {
    var yTop = toScreenY(obs.y1);
    var yBot = toScreenY(obs.y0);
    if (yTop > stageH + 40 || yBot < -40) return;

    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    var isFocus = (obs.scale || 1) < 1;
    var rgb = isFocus ? "56,189,248" : "250,204,21";
    var midY = (yTop + yBot) * 0.5;
    var bow = isFocus ? 16 : -14;

    ctx.save();
    ctx.fillStyle = "rgba(" + rgb + ",0.045)";
    ctx.fillRect(lpx, yTop, rpx - lpx, yBot - yTop);

    // Entry & exit optical plane hairlines
    ctx.strokeStyle = "rgba(" + rgb + ",0.46)";
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(lpx, yBot);
    ctx.lineTo(rpx, yBot);
    ctx.moveTo(lpx, yTop);
    ctx.lineTo(rpx, yTop);
    ctx.stroke();
    ctx.setLineDash([]);

    // Curved meniscus lens brackets on left and right rails
    ctx.strokeStyle = "rgba(" + rgb + ",0.78)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lpx + 2, yBot);
    ctx.quadraticCurveTo(lpx + 2 + bow, midY, lpx + 2, yTop);
    ctx.moveTo(rpx - 2, yBot);
    ctx.quadraticCurveTo(rpx - 2 - bow, midY, rpx - 2, yTop);
    ctx.stroke();

    // Subtle horizontal focal ticks inside the lens zone
    var zoneH = yBot - yTop;
    if (zoneH > 32) {
      ctx.strokeStyle = "rgba(" + rgb + ",0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      var steps = Math.min(8, Math.max(2, Math.floor(zoneH / 44)));
      for (var t = 1; t <= steps; t++) {
        var ty = yTop + (zoneH * t) / (steps + 1);
        var tickDir = isFocus ? 1 : -1;
        ctx.moveTo(lpx + 4, ty);
        ctx.lineTo(lpx + 4 + (isFocus ? 10 : 6), ty);
        ctx.moveTo(lpx + 9 + (isFocus ? 5 : 1), ty);
        ctx.lineTo(lpx + 9 + (isFocus ? 5 : 1) - tickDir * 3, ty - 2.5);
        ctx.moveTo(lpx + 9 + (isFocus ? 5 : 1), ty);
        ctx.lineTo(lpx + 9 + (isFocus ? 5 : 1) - tickDir * 3, ty + 2.5);

        ctx.moveTo(rpx - 4, ty);
        ctx.lineTo(rpx - 4 - (isFocus ? 10 : 6), ty);
        ctx.moveTo(rpx - 9 - (isFocus ? 5 : 1), ty);
        ctx.lineTo(rpx - 9 - (isFocus ? 5 : 1) + tickDir * 3, ty - 2.5);
        ctx.moveTo(rpx - 9 - (isFocus ? 5 : 1), ty);
        ctx.lineTo(rpx - 9 - (isFocus ? 5 : 1) + tickDir * 3, ty + 2.5);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShutterGate(obs, obsTime, prox) {
    if (!DATA.getShutterAperture) return;
    var ap = DATA.getShutterAperture(obs, obsTime);
    var yMid = toScreenY(obs.y + obs.h * 0.5);
    if (yMid > stageH + 60 || yMid < -60) return;

    // Subtle horizontal hairline track showing breathing iris motion
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toScreenX(PHYSICS.X_MIN), yMid);
    ctx.lineTo(toScreenX(PHYSICS.X_MAX), yMid);
    ctx.stroke();

    // Inner aperture edge ticks
    var leftEdgePx = toScreenX(ap.leftX + ap.leftW);
    var rightEdgePx = toScreenX(ap.rightX);
    ctx.strokeStyle = "rgba(255,255,255,0.52)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(leftEdgePx + 3, yMid - 4);
    ctx.lineTo(leftEdgePx + 3, yMid + 4);
    ctx.moveTo(rightEdgePx - 3, yMid - 4);
    ctx.lineTo(rightEdgePx - 3, yMid + 4);
    ctx.stroke();
    ctx.restore();

    if (ap.leftW > 0.002) {
      drawMonolithRect(ap.leftX, obs.y, ap.leftW, obs.h, obs.accent || "white", prox, 1, false);
    }
    if (ap.rightW > 0.002) {
      drawMonolithRect(ap.rightX, obs.y, ap.rightW, obs.h, obs.accent || "white", prox, 1, false);
    }
  }

  function drawResonanceNode(obs, collected) {
    var cx = toScreenX(obs.x);
    var cy = toScreenY(obs.y);
    if (cy > stageH + 30 || cy < -30) return;

    var role = obs.role || "white";
    var col = roleColor(role);
    var radius = collected ? 5.5 : 8.5 + Math.sin(simClock * 3.4 + obs.y * 2) * 1.1;

    ctx.save();
    if (!collected) {
      ctx.globalCompositeOperation = "lighter";
      stampGlow(role, cx, cy, 16, 0.44);
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.16;
    }

    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4 + simClock * 1.1);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-radius * 0.72, -radius * 0.72, radius * 1.44, radius * 1.44);

    if (!collected) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(-1.5, -1.5, 3, 3);
    }
    ctx.restore();
  }

  function drawColorGate(obs, prox) {
    var x0 = toScreenX(obs.x);
    var pw = obs.w * stageW;
    var y0 = toScreenY(obs.y + obs.h);
    var ph = obs.h * stageW;
    if (y0 > stageH + 40 || y0 + ph < -40) return;

    var roles = (Array.isArray(obs.passRoles) && obs.passRoles.length > 0)
      ? obs.passRoles
      : [obs.passRole || "crimson"];

    ctx.save();
    if (roles.length === 1) {
      var r0 = roles[0];
      var col0 = roleColor(r0);
      var rgb0 = roleRgb(r0);
      ctx.fillStyle = "rgba(" + rgb0 + ",0.16)";
      ctx.fillRect(x0, y0, pw, ph);

      ctx.strokeStyle = "rgba(" + rgb0 + ",0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var yy = y0 + 6; yy < y0 + ph - 2; yy += 8) {
        ctx.moveTo(x0, yy);
        ctx.lineTo(x0 + pw, yy);
      }
      ctx.stroke();

      ctx.strokeStyle = col0;
      ctx.lineWidth = (prox && prox.amt > 0.05) ? 2.2 : 1.4;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, pw - 1), Math.max(1, ph - 1));

      var cx = x0 + pw * 0.5;
      var cy = y0 + ph * 0.5;
      ctx.fillStyle = col0;
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
    } else {
      // Multi-role spectrum gate: split subtle tinted bands + alternating internal laser bars + key diamonds
      var bandW = pw / roles.length;
      for (var bi = 0; bi < roles.length; bi++) {
        ctx.fillStyle = "rgba(" + roleRgb(roles[bi]) + ",0.15)";
        ctx.fillRect(x0 + bi * bandW, y0, bandW + 0.5, ph);
      }

      ctx.lineWidth = 1;
      var barIdx = 0;
      for (var my = y0 + 6; my < y0 + ph - 2; my += 8) {
        var rBar = roles[barIdx % roles.length];
        ctx.strokeStyle = "rgba(" + roleRgb(rBar) + ",0.48)";
        ctx.beginPath();
        ctx.moveTo(x0, my);
        ctx.lineTo(x0 + pw, my);
        ctx.stroke();
        barIdx++;
      }

      // Crisp border with left/right hue accents
      ctx.strokeStyle = "rgba(255,255,255,0.64)";
      ctx.lineWidth = (prox && prox.amt > 0.05) ? 2.1 : 1.3;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, pw - 1), Math.max(1, ph - 1));

      // Row of geometric diamond key notches for each allowed hue
      var mcy = y0 + ph * 0.5;
      var notchStep = Math.min(11, Math.max(6, (pw - 8) / roles.length));
      var startNx = x0 + pw * 0.5 - ((roles.length - 1) * notchStep) * 0.5;
      for (var ni = 0; ni < roles.length; ni++) {
        ctx.save();
        ctx.fillStyle = roleColor(roles[ni]);
        ctx.translate(startNx + ni * notchStep, mcy);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawDiagSlab(obs, prox) {
    var yBot = toScreenY(obs.y0);
    var yTop = toScreenY(obs.y1);
    if (yTop > stageH + 40 || yBot < -40) return;

    var hw = obs.w * 0.5;
    var p0L = toScreenX(obs.x0 - hw);
    var p0R = toScreenX(obs.x0 + hw);
    var p1L = toScreenX(obs.x1 - hw);
    var p1R = toScreenX(obs.x1 + hw);

    ctx.beginPath();
    ctx.moveTo(p0L, yBot);
    ctx.lineTo(p0R, yBot);
    ctx.lineTo(p1R, yTop);
    ctx.lineTo(p1L, yTop);
    ctx.closePath();

    ctx.fillStyle = obs.accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.fill();

    var rimAmt = prox ? prox.amt : 0;
    ctx.strokeStyle = rimAmt > 0.05 ? "#FFFFFF" : accentStroke(obs.accent, obs.accent ? 0.65 : 0.48);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt * 1.1 : 1.25;
    ctx.stroke();

    if (obs.accent === "split") {
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = COLORS.crimson;
      ctx.beginPath();
      ctx.moveTo(p0L, yBot);
      ctx.lineTo(p1L, yTop);
      ctx.stroke();

      ctx.strokeStyle = COLORS.blue;
      ctx.beginPath();
      ctx.moveTo(p0R, yBot);
      ctx.lineTo(p1R, yTop);
      ctx.stroke();
    }
  }

  function drawDiamond(obs, prox) {
    var cx = toScreenX(obs.x);
    var cy = toScreenY(obs.y);
    var rx = obs.rx * stageW;
    var ry = obs.ry * stageW;
    if (cy - ry > stageH + 30 || cy + ry < -30) return;

    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();

    ctx.fillStyle = obs.accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.fill();
    var rimAmt = prox ? prox.amt : 0;
    ctx.strokeStyle = rimAmt > 0.05 ? "#FFFFFF" : accentStroke(obs.accent, obs.accent ? 0.72 : 0.56);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt : 1.3;
    ctx.stroke();

    ctx.strokeStyle = accentStroke(obs.accent, 0.22);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry * 0.6);
    ctx.lineTo(cx, cy + ry * 0.6);
    ctx.moveTo(cx - rx * 0.6, cy);
    ctx.lineTo(cx + rx * 0.6, cy);
    ctx.stroke();

    if (obs.accent === "split") {
      ctx.strokeStyle = COLORS.crimson;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.lineTo(cx, cy - ry);
      ctx.stroke();

      ctx.strokeStyle = COLORS.blue;
      ctx.beginPath();
      ctx.moveTo(cx, cy + ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy - ry);
      ctx.stroke();
    }
  }

  function drawRotBar(obs, obsTime, prox) {
    var cx = toScreenX(obs.x);
    var cy = toScreenY(obs.y);
    var plen = obs.len * stageW;
    var pthick = obs.thick * stageW;
    if (cy - plen > stageH + 40 || cy + plen < -40) return;

    var ang = DATA.getRotBarAngle(obs, obsTime);
    var rimAmt = prox ? prox.amt : 0;

    ctx.save();
    ctx.translate(cx, cy);

    // Dashed orbital sweep ring so player reads the rotating radius cleanly!
    ctx.strokeStyle = "rgba(255,255,255,0.11)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, plen * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-ang); // world Y grows upward while screen Y grows downward
    ctx.fillStyle = COLORS.monoFill;
    ctx.fillRect(-plen * 0.5, -pthick * 0.5, plen, pthick);

    ctx.strokeStyle = rimAmt > 0.05
      ? "#FFFFFF"
      : accentStroke(obs.accent, obs.accent ? 0.72 : 0.58);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt * 1.1 : 1.25;
    ctx.strokeRect(-plen * 0.5 + 0.5, -pthick * 0.5 + 0.5, plen - 1, pthick - 1);

    // Precision center pivot diamond
    ctx.fillStyle = rimAmt > 0.05 ? "#FFFFFF" : "rgba(255,255,255,0.75)";
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2.4, -2.4, 4.8, 4.8);
    ctx.restore();
  }

  function drawRotCross(obs, obsTime, prox) {
    var cx = toScreenX(obs.x);
    var cy = toScreenY(obs.y);
    var plen = obs.len * stageW;
    var pthick = (obs.thick || 0.036) * stageW;
    if (cy - plen > stageH + 40 || cy + plen < -40) return;

    var ang = DATA.getRotBarAngle(obs, obsTime);
    var rimAmt = prox ? prox.amt : 0;
    var hl = plen * 0.5;
    var ht = pthick * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // Dashed orbital sweep ring
    ctx.strokeStyle = "rgba(255,255,255,0.11)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, hl, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-ang); // world Y grows upward while screen Y grows downward

    // Both perpendicular sleek monolith bars with clean unified perimeter
    ctx.fillStyle = obs.accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.strokeStyle = rimAmt > 0.05
      ? ((prox.role && prox.role !== "white")
          ? accentStroke(prox.role, Math.min(1, 0.65 + rimAmt * 0.35))
          : "#FFFFFF")
      : accentStroke(obs.accent, obs.accent ? 0.72 : 0.58);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt * 1.1 : 1.25;

    if (ht < hl) {
      ctx.beginPath();
      ctx.moveTo(-ht, -hl);
      ctx.lineTo(ht, -hl);
      ctx.lineTo(ht, -ht);
      ctx.lineTo(hl, -ht);
      ctx.lineTo(hl, ht);
      ctx.lineTo(ht, ht);
      ctx.lineTo(ht, hl);
      ctx.lineTo(-ht, hl);
      ctx.lineTo(-ht, ht);
      ctx.lineTo(-hl, ht);
      ctx.lineTo(-hl, -ht);
      ctx.lineTo(-ht, -ht);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(-hl, -ht, plen, pthick);
      ctx.fillRect(-ht, -hl, pthick, plen);
      ctx.strokeRect(-hl + 0.5, -ht + 0.5, plen - 1, pthick - 1);
      ctx.strokeRect(-ht + 0.5, -hl + 0.5, pthick - 1, plen - 1);
    }

    // Precision center diamond pivot
    ctx.fillStyle = rimAmt > 0.05 ? "#FFFFFF" : "rgba(255,255,255,0.78)";
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
    ctx.restore();
  }

  function drawHex(obs, prox) {
    var cx = toScreenX(obs.x);
    var cy = toScreenY(obs.y);
    var pr = obs.r * stageW;
    if (cy - pr > stageH + 30 || cy + pr < -30) return;

    var vx = new Array(6);
    var vy = new Array(6);
    for (var k = 0; k < 6; k++) {
      var a = -Math.PI * 0.5 + k * (Math.PI / 3);
      vx[k] = cx + Math.cos(a) * pr;
      vy[k] = cy + Math.sin(a) * pr;
    }

    ctx.beginPath();
    ctx.moveTo(vx[0], vy[0]);
    for (var i = 1; i < 6; i++) {
      ctx.lineTo(vx[i], vy[i]);
    }
    ctx.closePath();

    ctx.fillStyle = obs.accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.fill();

    var rimAmt = prox ? prox.amt : 0;
    ctx.strokeStyle = rimAmt > 0.05
      ? ((prox.role && prox.role !== "white")
          ? accentStroke(prox.role, Math.min(1, 0.65 + rimAmt * 0.35))
          : "#FFFFFF")
      : accentStroke(obs.accent, obs.accent ? 0.72 : 0.56);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt : 1.3;
    ctx.stroke();

    // Delicate 3-axis inner crystal facet hairlines connecting opposite vertices
    ctx.strokeStyle = accentStroke(obs.accent, 0.18);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(vx[0], vy[0]);
    ctx.lineTo(vx[3], vy[3]);
    ctx.moveTo(vx[1], vy[1]);
    ctx.lineTo(vx[4], vy[4]);
    ctx.moveTo(vx[2], vy[2]);
    ctx.lineTo(vx[5], vy[5]);
    ctx.stroke();
  }

  function drawChevron(obs, prox) {
    var dir = obs.dir || 1;
    var apexX = toScreenX(obs.x);
    var apexY = toScreenY(obs.y - dir * obs.h * 0.5);
    var baseY = toScreenY(obs.y + dir * obs.h * 0.5);
    var leftX = toScreenX(obs.x - obs.w * 0.5);
    var rightX = toScreenX(obs.x + obs.w * 0.5);

    var minY = apexY < baseY ? apexY : baseY;
    var maxY = apexY > baseY ? apexY : baseY;
    if (minY > stageH + 30 || maxY < -30) return;

    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(rightX, baseY);
    ctx.lineTo(leftX, baseY);
    ctx.closePath();

    ctx.fillStyle = obs.accent === "split" ? COLORS.monoFillSplit : COLORS.monoFill;
    ctx.fill();

    var rimAmt = prox ? prox.amt : 0;
    ctx.strokeStyle = rimAmt > 0.05
      ? ((prox.role && prox.role !== "white")
          ? accentStroke(prox.role, Math.min(1, 0.65 + rimAmt * 0.35))
          : "#FFFFFF")
      : accentStroke(obs.accent, obs.accent ? 0.72 : 0.56);
    ctx.lineWidth = rimAmt > 0.05 ? 1.5 + rimAmt : 1.3;
    ctx.stroke();

    // Delicate inner vertical center spine line from apex to base midpoint
    ctx.strokeStyle = accentStroke(obs.accent, 0.22);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX, baseY);
    ctx.stroke();
  }

  function drawPrismGate(obs, isTriggered) {
    var cy = toScreenY(obs.y);
    if (cy > stageH + 60 || cy < -60) return;

    var isSplit = obs.type === "prism_split";
    var cx = toScreenX(obs.x);
    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    var size = Math.min(34, stageW * 0.086);

    // Delicate dashed alignment wings (never cutting clumsily through the prism)
    ctx.save();
    ctx.strokeStyle = obs.finale ? "rgba(255,255,255,0.65)" : (isTriggered ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.26)");
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(lpx, cy);
    ctx.lineTo(cx - size * 1.35, cy);
    ctx.moveTo(cx + size * 1.35, cy);
    ctx.lineTo(rpx, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(cx, cy);
    var dir = isSplit ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.96 * dir);
    ctx.lineTo(size * 0.98, size * 0.68 * dir);
    ctx.lineTo(-size * 0.98, size * 0.68 * dir);
    ctx.closePath();

    ctx.fillStyle = isTriggered ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.09)";
    ctx.fill();
    ctx.strokeStyle = isTriggered ? "rgba(255,255,255,0.34)" : "#FFFFFF";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner crystal facets & spectrum edge strokes proportional to obs.count (2, 3, 4, 5, 7)
    var pCount = obs.count || (obs.finale ? 7 : 2);
    var pRoles = DATA.getRoleList(pCount);
    var apexY = -size * 0.96 * dir;
    var baseY = size * 0.68 * dir;
    var baseHalf = size * 0.98;

    ctx.lineWidth = 1.05;
    for (var f = 0; f < pRoles.length; f++) {
      var u = pRoles.length <= 1 ? 0 : (-1 + (2 * f) / (pRoles.length - 1));
      var bx = u * baseHalf;
      ctx.strokeStyle = roleColor(pRoles[f]);
      ctx.globalAlpha = (f === 0 || f === pRoles.length - 1) ? 0.95 : (isTriggered ? 0.35 : 0.68);
      ctx.beginPath();
      ctx.moveTo(0, apexY);
      ctx.lineTo(bx, baseY);
      ctx.stroke();
    }

    // Spectrum hairline along prism base when count >= 3
    if (pRoles.length >= 3) {
      var segW = (baseHalf * 2) / pRoles.length;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = isTriggered ? 0.35 : 0.88;
      for (var sb = 0; sb < pRoles.length; sb++) {
        ctx.strokeStyle = roleColor(pRoles[sb]);
        ctx.beginPath();
        ctx.moveTo(-baseHalf + sb * segW, baseY);
        ctx.lineTo(-baseHalf + (sb + 1) * segW, baseY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCheckpoint(obs, reached) {
    var cy = toScreenY(obs.y);
    if (cy > stageH + 20 || cy < -20) return;
    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    ctx.save();
    ctx.strokeStyle = reached ? "rgba(255,255,255,0.48)" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.moveTo(lpx, cy);
    ctx.lineTo(rpx, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = reached ? "#FFFFFF" : "rgba(255,255,255,0.38)";
    ctx.translate(stageW * 0.5, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  function drawFinishLine() {
    var cy = toScreenY(currentLevel.length);
    if (cy > stageH + 40 || cy < -40) return;
    var lpx = toScreenX(PHYSICS.X_MIN);
    var rpx = toScreenX(PHYSICS.X_MAX);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(lpx, cy);
    ctx.lineTo(rpx, cy);
    ctx.stroke();

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lpx, cy);
    ctx.lineTo(rpx, cy);
    ctx.stroke();
  }

  // 6-branch permanent crystal fracture scars!
  function drawScars() {
    var list = scarsByLevel[currentLevel.index];
    if (!list || list.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < list.length; i++) {
      var sc = list[i];
      var sx = toScreenX(sc.x);
      var sy = toScreenY(sc.y);
      if (sy < -30 || sy > stageH + 30) continue;

      ctx.strokeStyle = sc.color;
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var ang = sc.seed + k * 1.0472 + Math.sin(sc.seed + k * 1.7) * 0.22;
        var len = 7 + ((k * 5 + Math.floor(sc.seed * 10)) % 9);
        var ex = sx + Math.cos(ang) * len;
        var ey = sy + Math.sin(ang) * len;
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        // Tiny crystalline sub-fork on alternating branches
        if (k % 2 === 0) {
          var fk = ang + (k % 4 === 0 ? 0.45 : -0.45);
          ctx.moveTo(sx + Math.cos(ang) * len * 0.55, sy + Math.sin(ang) * len * 0.55);
          ctx.lineTo(sx + Math.cos(ang) * len * 0.55 + Math.cos(fk) * 4.5, sy + Math.sin(ang) * len * 0.55 + Math.sin(fk) * 4.5);
        }
      }
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.globalAlpha = 0.9;
      ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
    }
    ctx.restore();
  }

  function drawBeamTrailSegment(pts, color, coreColor, widthMain, widthGlow) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineJoin = "miter";
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "lighter";

    // Render in 5 alpha bands instead of per-segment state flushes (super fast 60 FPS!)
    var bands = 5;
    var n = pts.length - 1;
    for (var b = 0; b < bands; b++) {
      var i0 = Math.floor((b / bands) * n);
      var i1 = Math.floor(((b + 1) / bands) * n);
      if (i1 <= i0) continue;
      var t = (b + 1) / bands;
      var a = Math.pow(t, 1.45);

      ctx.beginPath();
      ctx.moveTo(pts[i0].sx, pts[i0].sy);
      for (var i = i0 + 1; i <= i1; i++) {
        ctx.lineTo(pts[i].sx, pts[i].sy);
      }

      ctx.strokeStyle = color;
      ctx.globalAlpha = a * 0.28;
      ctx.lineWidth = widthGlow;
      ctx.stroke();

      ctx.globalAlpha = a * 0.92;
      ctx.lineWidth = widthMain;
      ctx.stroke();

      ctx.strokeStyle = coreColor;
      ctx.globalAlpha = a * 0.72;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEmitterTip(sx, sy, spriteKey, angle, scale) {
    var sc = scale || 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = "lighter";
    stampGlow(spriteKey, 0, 0, 22 * sc, 0.92);

    ctx.globalAlpha = 1;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(0, -8.5 * sc);
    ctx.lineTo(4.4 * sc, 2.5 * sc);
    ctx.lineTo(0, 0.3 * sc);
    ctx.lineTo(-4.4 * sc, 2.5 * sc);
    ctx.closePath();
    ctx.fill();
    if (shieldActive || shieldInvuln > 0) {
      var haloAlpha = shieldInvuln > 0 ? 0.85 : (0.48 + Math.sin(simClock * 7.2) * 0.24);
      var haloR = (12.5 + Math.sin(simClock * 7.2) * 1.3) * sc;
      ctx.strokeStyle = "rgba(255,255,255," + haloAlpha.toFixed(3) + ")";
      ctx.lineWidth = shieldInvuln > 0 ? 1.8 : 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMagneticPullCues(isSplit, mirrored) {
    if (mode !== "playing") return;
    var pull = DATA.getPassivePull(beamX, mirrored);
    var strength = Math.abs(pull) / Math.max(0.01, PHYSICS.PASSIVE_PULL_RATIO);
    if (strength < 0.04) return;

    var dir = pull < 0 ? -1 : 1;
    var tipY = stageH * PHYSICS.TIP_Y_RATIO;
    var hg = dispState.halfSpan || 0;
    var anchorX = toScreenX(dir < 0 ? beamX - hg : beamX + hg);
    var targetRailX = toScreenX(dir < 0 ? PHYSICS.X_MIN : PHYSICS.X_MAX);
    var outerRole = dir < 0 ? dispState.roles[0] : dispState.roles[dispState.roles.length - 1];
    var rgb = mirrored ? "168,85,247" : (isSplit ? roleRgb(outerRole) : "255,255,255");

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (Math.abs(targetRailX - anchorX) > 10) {
      ctx.strokeStyle = "rgba(" + rgb + "," + (0.14 * strength).toFixed(3) + ")";
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.moveTo(anchorX, tipY);
      ctx.lineTo(targetRailX, tipY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "rgba(" + rgb + "," + (0.40 * strength).toFixed(3) + ")";
      ctx.lineWidth = 1.1;
      for (var c = 0; c < 2; c++) {
        var phase = ((simClock * (0.78 + strength * 0.35)) + c * 0.5) % 1;
        var cx = anchorX + (targetRailX - anchorX) * phase;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * (0.35 + 0.35 * strength);
        ctx.beginPath();
        ctx.moveTo(cx - dir * 3, tipY - 3);
        ctx.lineTo(cx + dir * 1.4, tipY);
        ctx.lineTo(cx - dir * 3, tipY + 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = "rgba(" + rgb + ",0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(targetRailX, tipY - 10);
    ctx.lineTo(targetRailX, tipY + 10);
    ctx.stroke();
    ctx.restore();
  }

  function flushMultiRayRun(runPts, count) {
    if (runPts.length < 2 || count <= 1) return;
    var roles = DATA.getRoleList(count);
    var widthMain = count >= 7 ? 1.9 : (count >= 5 ? 2.0 : (count >= 3 ? 2.15 : 2.3));
    var widthGlow = count >= 7 ? 6.8 : (count >= 5 ? 7.4 : (count >= 3 ? 8.0 : 8.5));
    for (var k = 0; k < count; k++) {
      var frac = -1 + (2 * k) / (count - 1);
      var pts = [];
      for (var i = 0; i < runPts.length; i++) {
        var tp = runPts[i];
        pts.push({
          sx: toScreenX(tp.x + frac * tp.halfSpan),
          sy: toScreenY(tp.y)
        });
      }
      var role = roles[k] || "white";
      drawBeamTrailSegment(pts, roleColor(role), roleCoreColor(role), widthMain, widthGlow);
    }
  }

  function drawBeams() {
    var tipY = stageH * PHYSICS.TIP_Y_RATIO;
    var headingAngle = Math.atan(currentSlope);

    if (trail.length >= 2) {
      var whitePts = [];
      var multiRun = [];
      var multiCount = 0;
      for (var i = 0; i < trail.length; i++) {
        var tp = trail[i];
        var isMulti = tp.count > 1 && tp.halfSpan > 0.001;
        if (!isMulti) {
          if (multiRun.length > 0) {
            flushMultiRayRun(multiRun, multiCount);
            multiRun = [];
            multiCount = 0;
          }
          whitePts.push({ sx: toScreenX(tp.x), sy: toScreenY(tp.y) });
        } else {
          if (whitePts.length > 0) {
            if (whitePts.length > 1) drawBeamTrailSegment(whitePts, COLORS.white, "#FFFFFF", 2.5, 9);
            whitePts = [];
          }
          if (multiCount !== 0 && multiCount !== tp.count) {
            flushMultiRayRun(multiRun, multiCount);
            multiRun = [];
          }
          multiCount = tp.count;
          multiRun.push(tp);
        }
      }
      if (whitePts.length > 1) drawBeamTrailSegment(whitePts, COLORS.white, "#FFFFFF", 2.5, 9);
      if (multiRun.length > 1) flushMultiRayRun(multiRun, multiCount);
    }

    var beams = DATA.getBeamPositions(beamX, dispState);
    if (beams.length <= 1) {
      drawEmitterTip(toScreenX(beamX), tipY, "white", headingAngle, 1);
    } else {
      var lx = toScreenX(beams[0].x);
      var rx = toScreenX(beams[beams.length - 1].x);
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(lx, tipY);
      ctx.lineTo(rx, tipY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      var tipScale = beams.length >= 7 ? 0.80 : (beams.length >= 5 ? 0.88 : (beams.length >= 3 ? 0.94 : 1));
      for (var b = 0; b < beams.length; b++) {
        drawEmitterTip(toScreenX(beams[b].x), tipY, beams[b].role, headingAngle, tipScale);
      }
    }
  }

  function drawPulsesAndParticles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (var j = 0; j < pulses.length; j++) {
      var pl = pulses[j];
      var u = pl.life / pl.maxLife;
      var a = 1 - u;
      var cx = toScreenX(pl.x);
      var cy = toScreenY(pl.y);
      var pr = pl.r * stageW;

      if (pl.isFan) {
        for (var b = 0; b < COLORS.spectrum.length; b++) {
          ctx.strokeStyle = COLORS.spectrum[b];
          ctx.globalAlpha = a * 0.52;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, pr * (0.72 + b * 0.06), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (pl.dual) {
        ctx.strokeStyle = COLORS.crimson;
        ctx.globalAlpha = a * 0.68;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx - pr * 0.14, cy, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = COLORS.blue;
        ctx.beginPath();
        ctx.arc(cx + pr * 0.14, cy, pr, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = pl.color;
        ctx.globalAlpha = a * 0.74;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      var pa = 1 - pt.life / pt.maxLife;
      var px = toScreenX(pt.x);
      var py = toScreenY(pt.y);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = pt.color;
      ctx.globalAlpha = pa * 0.92;
      if (pt.streak) {
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - pt.vx * stageW * 0.07, py + pt.vy * stageW * 0.07);
        ctx.stroke();
      } else {
        ctx.fillRect(px - pt.size * 0.5, py - pt.size * 0.5, pt.size, pt.size);
      }
    }
    ctx.restore();
  }

  // Live 60 FPS Title Screen 7-Ray Newton Spectrum Triangular Glass Prism Simulation!
  function renderTitleDemo() {
    ctx.drawImage(bgCache, 0, 0, stageW, stageH);

    // Subtle floating dust motes
    for (var i = 0; i < motes.length; i++) {
      var mt = motes[i];
      ctx.fillStyle = "rgba(255,255,255," + mt.alpha.toFixed(3) + ")";
      ctx.fillRect(mt.x * stageW, (mt.y / 1.8) * stageH, mt.size, mt.size);
    }

    var cx = stageW * 0.5 + titleTiltX * 7;
    var cy = stageH * 0.35;
    var size = Math.min(stageW * 0.165, 66);
    var breathe = Math.sin(simClock * 0.85) * 0.06 + titleTiltX * 0.08;

    // Prism triangle vertices
    var topX = cx, topY = cy - size * 1.05;
    var leftX = cx - size * 1.15, leftY = cy + size * 0.72;
    var rightX = cx + size * 1.15, rightY = cy + size * 0.72;

    // Entry point on left face
    var inX = (topX + leftX) * 0.52;
    var inY = (topY + leftY) * 0.52;
    var inSrcY = inY + stageW * (0.28 + breathe * 0.6);

    var specRoles = ["crimson", "amber", "gold", "emerald", "blue", "indigo", "violet"];
    var sway = Math.sin(simClock * 1.05) * stageW * 0.036 + titleTiltX * stageW * 0.03;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Incoming razor white laser beam
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(-10, inSrcY);
    ctx.lineTo(inX, inY);
    ctx.stroke();

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // All 7 Newton Spectrum Rays fanning cleanly across the right void
    for (var r = 0; r < 7; r++) {
      var frac = r / 6; // 0 (crimson) -> 1 (violet)
      var tExit = 0.34 + frac * 0.44;
      var outX = topX + (rightX - topX) * tExit;
      var outY = topY + (rightY - topY) * tExit;
      var rayRole = specRoles[r];
      var rayCol = COLORS.spectrum[r] || roleColor(rayRole);
      var rayRgb = roleRgb(rayRole);
      var endY = outY + stageW * (-0.30 + frac * 0.56) + sway * (0.75 + frac * 0.45);

      // Internal glass dispersion path
      ctx.strokeStyle = "rgba(" + rayRgb + ",0.46)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(inX, inY);
      ctx.lineTo(outX, outY);
      ctx.stroke();

      // Soft outer glow beam
      ctx.strokeStyle = "rgba(" + rayRgb + ",0.20)";
      ctx.lineWidth = 7.2;
      ctx.beginPath();
      ctx.moveTo(outX, outY);
      ctx.lineTo(stageW + 12, endY);
      ctx.stroke();

      // Razor chromatic core
      ctx.strokeStyle = rayCol;
      ctx.lineWidth = 1.55;
      ctx.stroke();

      // Cached vertex refraction bloom
      stampGlow(rayRole, outX, outY, 13, 0.56);
    }

    // Entry refraction glow
    stampGlow("white", inX, inY, 28, 0.90);
    ctx.restore();

    // Sharp architectural glass prism silhouette
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(rightX, rightY);
    ctx.lineTo(leftX, leftY);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle internal facet highlight
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(cx, cy + size * 0.72);
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    if (mode === "boot" && CUTSCENES) {
      var bootElapsed = Math.max(0, (performance.now() - bootStartAt) / 1000);
      CUTSCENES.renderScene(ctx, stageW, stageH, bgCache, stampGlow, "boot", bootElapsed, simClock, null);
      return;
    }
    if (mode === "hook" && CUTSCENES) {
      var elapsedSec = Math.max(0, (performance.now() - hookStartAt) / 1000);
      CUTSCENES.renderScene(ctx, stageW, stageH, bgCache, stampGlow, currentHookKey, elapsedSec, simClock, function () {
        if (!hookShatterPlayed) {
          hookShatterPlayed = true;
          AUDIO.crystalShatter();
          AUDIO.vibrate(38);
        }
      });
      return;
    }
    if (mode === "paywall" && CUTSCENES) {
      CUTSCENES.renderScene(ctx, stageW, stageH, bgCache, stampGlow, "paywall", 0, simClock, null);
      return;
    }
    if (mode === "finale" && CUTSCENES) {
      CUTSCENES.renderScene(ctx, stageW, stageH, bgCache, stampGlow, "finale", 0, simClock, null);
      return;
    }
    if (mode === "title" || mode === "chapters") {
      renderTitleDemo();
      return;
    }

    ctx.save();
    if (shakeMag > 0.1) {
      ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    }

    var objs = currentLevel.objects;
    var mirrored = DATA.isMirrorActive(worldY, objs);
    var overdrive = DATA.isOverdriveActive(worldY, objs);
    var obsTime = DATA.getObsTime(currentLevel, worldY);
    var beams = DATA.getBeamPositions(beamX, dispState);
    var isSplit = dispState.count > 1 && dispState.halfSpan > 0.004;

    drawBackground(worldY, isSplit, mirrored, overdrive);

    // Zone fills first (mirror / overdrive / optical lens)
    for (var z = 0; z < objs.length; z++) {
      var zo = objs[z];
      if (zo.type === "mirror_zone") drawZoneBand(zo, true);
      else if (zo.type === "overdrive_zone") drawZoneBand(zo, false);
      else if (zo.type === "lens_zone") drawLensZone(zo);
    }

    // Obstacles, gates & resonance nodes with Proximity Rim-Light
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.type === "block") {
        drawMonolithRect(o.x, o.y, o.w, o.h, o.accent, getProximityBoost(o, obsTime, beams), 1, false);
      } else if (o.type === "moving_block") {
        drawMovingBlock(o, obsTime, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "phase_block") {
        var ps = DATA.getPhaseState(o, obsTime);
        drawMonolithRect(o.x, o.y, o.w, o.h, o.accent, ps.solid ? getProximityBoost(o, obsTime, beams) : null, ps.alpha, !ps.solid && !ps.warning);
      } else if (o.type === "shutter_gate") {
        drawShutterGate(o, obsTime, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "color_gate") {
        drawColorGate(o, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "diag") {
        drawDiagSlab(o, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "diamond") {
        drawDiamond(o, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "rot_bar") {
        drawRotBar(o, obsTime, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "rot_cross") {
        drawRotCross(o, obsTime, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "hex") {
        drawHex(o, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "chevron") {
        drawChevron(o, getProximityBoost(o, obsTime, beams));
      } else if (o.type === "resonance") {
        drawResonanceNode(o, !!collectedResonance[i]);
      } else if (o.type === "checkpoint") {
        drawCheckpoint(o, !!triggeredCheckpoints[i]);
      } else if (o.type === "prism_split" || o.type === "prism_merge") {
        drawPrismGate(o, !!triggeredPrisms[i]);
      }
    }

    drawFinishLine();
    drawScars();
    drawMagneticPullCues(isSplit, mirrored);
    drawBeams();
    drawPulsesAndParticles();

    if (voiceBannerAlpha > 0.01) {
      var vigH = stageH * 0.28;
      var vg = ctx.createLinearGradient(0, 0, 0, vigH);
      vg.addColorStop(0, "rgba(4,5,8," + (0.16 * voiceBannerAlpha).toFixed(3) + ")");
      vg.addColorStop(0.68, "rgba(4,5,8," + (0.12 * voiceBannerAlpha).toFixed(3) + ")");
      vg.addColorStop(1, "rgba(4,5,8,0)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, stageW, vigH);
    }

    if (mode === "rewinding") {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      var scanY = (simClock * 1100) % stageH;
      ctx.fillRect(0, scanY, stageW, 2);
      ctx.fillStyle = "rgba(56,189,248,0.06)";
      ctx.fillRect(0, (scanY + 140) % stageH, stageW, 1.5);
    }

    if (flashAlpha > 0.01) {
      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, stageW, stageH);
      ctx.globalAlpha = 1;
    }

    if (finaleBloom > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      stampGlow("white", stageW * 0.5, stageH * 0.5, stageH * 0.58, finaleBloom * 0.35);
      ctx.restore();
    }

    ctx.restore();
  }

  function frame(ts) {
    if (!lastFrameAt) lastFrameAt = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameAt) / 1000));
    lastFrameAt = ts;
    simClock += dt;

    if (mode === "boot") {
      var bootDur = (CFG.CUTSCENES && CFG.CUTSCENES.boot) ? CFG.CUTSCENES.boot : 2800;
      if (performance.now() - bootStartAt >= bootDur) {
        showTitle();
      }
    } else if (mode === "playing") {
      var simDt = dt;
      if (slowMoTimer > 0) {
        var smU = Math.min(1, slowMoTimer / 0.13);
        var dtScale = 1 - 0.42 * smU;
        simDt = dt * dtScale;
        slowMoTimer = Math.max(0, slowMoTimer - dt);
      }
      stepPlaying(simDt);
    } else if (mode === "rewinding") {
      stepRewind(dt);
    }
    stepFX(dt);
    render();

    window.requestAnimationFrame(frame);
  }

  // =========================================================================
  // INPUT & ANDROID BRIDGE
  // =========================================================================
  function pointerDirFromEvent(e) {
    var rect = canvas.getBoundingClientRect();
    var relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    return relX < 0.5 ? -1 : 1;
  }

  function removePointer(id) {
    for (var i = activePointers.length - 1; i >= 0; i--) {
      if (activePointers[i].id === id) activePointers.splice(i, 1);
    }
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (mode === "boot") {
      if (e && e.cancelable) e.preventDefault();
      AUDIO.unlock();
      showTitle();
      return;
    }
    if (mode !== "playing" && mode !== "rewinding") return;
    if (e && e.target && e.target.closest && e.target.closest("button")) return;
    if (e && e.cancelable) e.preventDefault();
    AUDIO.unlock();
    removePointer(e.pointerId);
    activePointers.push({ id: e.pointerId, dir: pointerDirFromEvent(e) });
    moveDir = computeMoveDir();
  }, { passive: false });

  canvas.addEventListener("pointermove", function (e) {
    if (mode === "title") {
      var rect = canvas.getBoundingClientRect();
      titleTiltX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      return;
    }
    if (activePointers.length === 0) return;
    for (var i = 0; i < activePointers.length; i++) {
      if (activePointers[i].id === e.pointerId) {
        activePointers[i].dir = pointerDirFromEvent(e);
        moveDir = computeMoveDir();
        break;
      }
    }
  }, { passive: true });

  function onPointerEnd(e) {
    if (e && typeof e.pointerId === "number") removePointer(e.pointerId);
    else activePointers = [];
    moveDir = computeMoveDir();
  }

  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  window.addEventListener("blur", clearInputs);

  window.addEventListener("keydown", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      if (mode === "playing" || mode === "rewinding") {
        e.preventDefault();
        AUDIO.unlock();
        keysLeft = true;
        moveDir = computeMoveDir();
      }
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      if (mode === "playing" || mode === "rewinding") {
        e.preventDefault();
        AUDIO.unlock();
        keysRight = true;
        moveDir = computeMoveDir();
      }
    } else if (e.code === "Space" || e.code === "Enter") {
      if (mode === "boot") {
        e.preventDefault();
        AUDIO.unlock();
        showTitle();
      } else if (mode === "title") {
        e.preventDefault();
        AUDIO.unlock();
        launchLevelWithHookCheck(getFirstPlayableLevel());
      } else if (mode === "paused") {
        e.preventDefault();
        resumeGame();
      } else if (mode === "hook") {
        e.preventDefault();
        finishHook();
      }
    } else if (e.code === "KeyR" && (mode === "playing" || mode === "rewinding" || mode === "paused")) {
      startLevel(selectedLevelIdx);
    } else if (e.code === "KeyP" && (mode === "playing" || mode === "rewinding")) {
      pauseGame();
    } else if (e.code === "Escape") {
      if (mode === "boot") {
        AUDIO.unlock();
        showTitle();
      } else {
        window.onAndroidBack();
      }
    }
  });

  window.addEventListener("keyup", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      keysLeft = false;
      moveDir = computeMoveDir();
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      keysRight = false;
      moveDir = computeMoveDir();
    }
  });

  // UI Button Wiring
  btnPlay.addEventListener("click", function () {
    AUDIO.unlock();
    AUDIO.uiClick();
    launchLevelWithHookCheck(getFirstPlayableLevel());
  });
  btnOpenChapters.addEventListener("click", function () {
    AUDIO.unlock();
    AUDIO.uiClick();
    openChapters();
  });
  btnLangTr.addEventListener("click", function () {
    lang = "tr";
    saveJSON(STORAGE.LANG, lang);
    AUDIO.uiClick();
    applyLang();
  });
  btnLangEn.addEventListener("click", function () {
    lang = "en";
    saveJSON(STORAGE.LANG, lang);
    AUDIO.uiClick();
    applyLang();
  });

  document.getElementById("title-mute").addEventListener("click", function () {
    AUDIO.unlock();
    AUDIO.toggleMute();
    syncMuteUI();
  });
  document.getElementById("btn-mute").addEventListener("click", function () {
    AUDIO.unlock();
    AUDIO.toggleMute();
    syncMuteUI();
  });
  document.getElementById("btn-pause").addEventListener("click", pauseGame);
  document.getElementById("btn-chapters-back").addEventListener("click", function () {
    AUDIO.uiClick();
    showTitle();
  });
  btnDevChip.addEventListener("click", function () {
    fullUnlocked = !fullUnlocked;
    saveJSON(STORAGE.UNLOCKED, fullUnlocked);
    AUDIO.uiClick();
    applyLang();
  });
  btnHookSkip.addEventListener("click", function () {
    AUDIO.uiClick();
    finishHook();
  });
  btnResume.addEventListener("click", resumeGame);
  btnPauseRestart.addEventListener("click", function () {
    AUDIO.uiClick();
    startLevel(selectedLevelIdx);
  });
  btnPauseChapters.addEventListener("click", function () {
    AUDIO.uiClick();
    openChapters();
  });
  btnPauseMenu.addEventListener("click", function () {
    AUDIO.uiClick();
    showTitle();
  });

  btnNext.addEventListener("click", function () {
    AUDIO.uiClick();
    var nextIdx = Math.min(LEVELS.length - 1, currentLevel.index + 1);
    launchLevelWithHookCheck(nextIdx);
  });
  btnReplay.addEventListener("click", function () {
    AUDIO.uiClick();
    startLevel(currentLevel.index);
  });
  btnMenu.addEventListener("click", function () {
    AUDIO.uiClick();
    openChapters();
  });

  btnPaywallUnlock.addEventListener("click", function () {
    AUDIO.uiClick();
    if (window.AndroidBridge && typeof window.AndroidBridge.purchaseFull === "function") {
      try { window.AndroidBridge.purchaseFull(); return; } catch (_) {}
    }
    fullUnlocked = true;
    saveJSON(STORAGE.UNLOCKED, true);
    applyLang();
    launchLevelWithHookCheck(CFG.FREE_LEVEL_COUNT);
  });
  btnPaywallRestore.addEventListener("click", function () {
    AUDIO.uiClick();
    var P = I18N.getPack(lang);
    paywallNotice.textContent = fullUnlocked ? P.restoredOk : P.restoredNone;
  });
  btnPaywallDev.addEventListener("click", function () {
    fullUnlocked = !fullUnlocked;
    saveJSON(STORAGE.UNLOCKED, fullUnlocked);
    AUDIO.uiClick();
    applyLang();
    if (fullUnlocked) {
      openChapters();
    }
  });
  btnPaywallBack.addEventListener("click", function () {
    AUDIO.uiClick();
    openChapters();
  });

  btnFinaleMenu.addEventListener("click", function () {
    AUDIO.uiClick();
    selectedLevelIdx = 0;
    showTitle();
  });
  btnFinaleClear.addEventListener("click", function () {
    scarsByLevel = emptyScarsArray();
    saveJSON(STORAGE.SCARS, scarsByLevel);
    finaleScars.textContent = "0";
    AUDIO.uiClick();
  });

  // Back Button Stack
  window.onAndroidBack = function () {
    if (mode === "boot") { showTitle(); return "handled"; }
    if (mode === "hook") { finishHook(); return "handled"; }
    if (mode === "paused") { resumeGame(); return "handled"; }
    if (mode === "playing" || mode === "rewinding") { pauseGame(); return "handled"; }
    if (mode === "chapters" || mode === "complete" || mode === "finale" || mode === "paywall") {
      showTitle();
      return "handled";
    }
    return "exit";
  };

  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  window.addEventListener("resize", resize);
  resize();
  applyLang();
  hideAllScreens();
  mode = "boot";
  bootStartAt = performance.now();
  if (AUDIO && typeof AUDIO.bootResonance === "function") {
    AUDIO.bootResonance();
  }
  window.requestAnimationFrame(frame);
})();
