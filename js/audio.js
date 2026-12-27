/* VENOX · III — KIRILMA v5.0.0 Crystal Audio Engine (48kHz BGM + Pure Studio Voice Ducking + 7-Wavelength Crystal Web Audio SFX) */
(function () {
  "use strict";

  var CFG = window.KIRILMA_CONFIG || {};
  var AUDIO_CFG = CFG.AUDIO || {};
  var STORAGE = CFG.STORAGE || {};
  var MUTE_KEY = STORAGE.MUTED || "kirilma_muted_v5";

  var BGM_BASE_VOL = typeof AUDIO_CFG.BGM_BASE_VOL === "number" ? AUDIO_CFG.BGM_BASE_VOL : 0.48;
  var BGM_DUCK_VOL = 0.06;
  var VOICE_VOL = typeof AUDIO_CFG.VOICE_VOL === "number" ? Math.max(1.0, AUDIO_CFG.VOICE_VOL) : 1.0;
  var MASTER_VOL = typeof AUDIO_CFG.MASTER_VOL === "number" ? AUDIO_CFG.MASTER_VOL : 0.85;

  var TRACKS = AUDIO_CFG.TRACKS || {
    beam: "assets/audio/music/bgm_beam.mp3",
    prism: "assets/audio/music/bgm_prism.mp3",
    fracture: "assets/audio/music/bgm_fracture.mp3",
    white: "assets/audio/music/bgm_white.mp3"
  };

  var VOICED_LIST = AUDIO_CFG.VOICED_KEYS || [
    "hook1", "hook2", "cliff", "hook_act2", "hook_act3", "hook_act4",
    "ch01", "ch02", "ch03", "ch04", "ch05", "ch06", "ch07", "ch08",
    "ch12", "ch13", "ch19", "ch25", "ch31", "ch18"
  ];
  var VOICED_SET = {};
  for (var v = 0; v < VOICED_LIST.length; v++) {
    VOICED_SET[VOICED_LIST[v]] = true;
  }

  function loadMute() {
    try {
      var cur = localStorage.getItem(MUTE_KEY);
      if (cur === null && MUTE_KEY !== "kirilma_muted_v4") {
        var legacy = localStorage.getItem("kirilma_muted_v4");
        if (legacy === "1" || legacy === "0") {
          localStorage.setItem(MUTE_KEY, legacy);
          return legacy === "1";
        }
      }
      return cur === "1";
    } catch (_) {
      return false;
    }
  }

  function saveMute(val) {
    try {
      localStorage.setItem(MUTE_KEY, val ? "1" : "0");
    } catch (_) {}
  }

  // Web Audio synthesis state
  var ctx = null;
  var master = null;
  var noiseBuffer = null;
  var muted = loadMute();
  var lastTickAt = 0;
  var lastRailAt = 0;
  var lastGrazeAt = 0;
  var lastColorAt = 0;

  // BGM HTMLAudio state with smooth ducking & crossfade
  var bgmEl = null;
  var currentTrackKey = null;
  var bgmTargetVol = BGM_BASE_VOL;
  var bgmCurrentVol = 0;
  var bgmDucking = false;
  var bgmRampTimer = null;
  var bgmUnlocked = false;
  var pageHidden = false;

  // Voiceover HTMLAudio state
  var voiceEl = null;
  var voiceToken = 0;
  var voicePlaying = false;
  var voiceEndCallback = null;

  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : MASTER_VOL;
        master.connect(ctx.destination);
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function getNoiseBuffer(c) {
    if (noiseBuffer) return noiseBuffer;
    var len = Math.floor(c.sampleRate * 0.35);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.09));
    }
    noiseBuffer = buf;
    return buf;
  }

  function updateBgmTarget() {
    if (muted || pageHidden) {
      bgmTargetVol = 0;
    } else if (bgmDucking) {
      bgmTargetVol = BGM_DUCK_VOL;
    } else {
      bgmTargetVol = BGM_BASE_VOL;
    }
    startBgmRamp();
  }

  function startBgmRamp() {
    if (bgmRampTimer) return;
    bgmRampTimer = window.setInterval(function () {
      if (!bgmEl) {
        window.clearInterval(bgmRampTimer);
        bgmRampTimer = null;
        return;
      }
      var diff = bgmTargetVol - bgmCurrentVol;
      if (Math.abs(diff) < 0.008) {
        bgmCurrentVol = bgmTargetVol;
        try { bgmEl.volume = clamp01(bgmCurrentVol); } catch (_) {}
        window.clearInterval(bgmRampTimer);
        bgmRampTimer = null;
        return;
      }
      var rate = diff < 0 ? 0.24 : 0.09;
      bgmCurrentVol += diff * rate;
      try { bgmEl.volume = clamp01(bgmCurrentVol); } catch (_) {}
    }, 30);
  }

  function clamp01(x) {
    return x < 0 ? 0 : (x > 1 ? 1 : x);
  }

  function playMusic(trackKey) {
    var key = TRACKS[trackKey] ? trackKey : "beam";
    bgmUnlocked = true;
    if (currentTrackKey === key && bgmEl) {
      updateBgmTarget();
      if (!muted && !pageHidden && bgmEl.paused) {
        try {
          var pSame = bgmEl.play();
          if (pSame && typeof pSame.catch === "function") pSame.catch(function () {});
        } catch (_) {}
      }
      return;
    }

    currentTrackKey = key;
    if (!bgmEl) {
      bgmEl = new Audio();
      bgmEl.loop = true;
      bgmEl.preload = "auto";
      bgmEl.volume = 0;
      bgmCurrentVol = 0;
    } else {
      try { bgmEl.pause(); } catch (_) {}
      bgmCurrentVol = 0;
      bgmEl.volume = 0;
    }

    bgmEl.src = TRACKS[key];
    bgmEl.load();
    updateBgmTarget();

    if (!muted && !pageHidden) {
      try {
        var p = bgmEl.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (_) {}
    }
  }

  function stopVoice() {
    voiceToken++;
    voicePlaying = false;
    voiceEndCallback = null;
    if (voiceEl) {
      try {
        voiceEl.onended = null;
        voiceEl.onerror = null;
        voiceEl.pause();
        voiceEl.removeAttribute("src");
        voiceEl.load();
      } catch (_) {}
    }
    bgmDucking = false;
    updateBgmTarget();
    updateHarmonyTargets();
  }

  function playVoice(voiceKey, lang, onFinish) {
    stopVoice();
    var cb = typeof onFinish === "function" ? onFinish : null;

    if (!voiceKey || !VOICED_SET[voiceKey]) {
      crystalChord(voiceKey ? 0 : 1);
      if (cb) cb(false);
      return false;
    }

    var safeLang = lang === "en" ? "en" : "tr";
    var url = "assets/audio/voice_v3/" + safeLang + "_" + voiceKey + ".mp3";
    var myToken = ++voiceToken;
    voiceEndCallback = cb;

    if (muted) {
      if (cb) cb(false);
      return false;
    }

    try {
      voiceEl = voiceEl || new Audio();
      voiceEl.preload = "auto";
      voiceEl.volume = VOICE_VOL;
      bgmDucking = true;
      voicePlaying = true;
      updateBgmTarget();
      updateHarmonyTargets();

      voiceEl.onended = function () {
        if (myToken !== voiceToken) return;
        voicePlaying = false;
        bgmDucking = false;
        updateBgmTarget();
        var done = voiceEndCallback;
        voiceEndCallback = null;
        if (done) done(true);
      };

      voiceEl.onerror = function () {
        if (myToken !== voiceToken) return;
        voicePlaying = false;
        bgmDucking = false;
        updateBgmTarget();
        crystalChord(0);
        var done = voiceEndCallback;
        voiceEndCallback = null;
        if (done) done(false);
      };

      voiceEl.src = url;
      voiceEl.load();
      var pr = voiceEl.play();
      if (pr && typeof pr.catch === "function") {
        pr.catch(function () {
          if (myToken !== voiceToken) return;
          voicePlaying = false;
          bgmDucking = false;
          updateBgmTarget();
          crystalChord(0);
          var done = voiceEndCallback;
          voiceEndCallback = null;
          if (done) done(false);
        });
      }
      return true;
    } catch (_) {
      voicePlaying = false;
      bgmDucking = false;
      updateBgmTarget();
      crystalChord(0);
      if (cb) cb(false);
      return false;
    }
  }

  function unlock() {
    ensureContext();
    if (!currentTrackKey) {
      playMusic("beam");
    } else if (bgmEl && bgmEl.paused && !muted && !pageHidden) {
      try {
        var p = bgmEl.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (_) {}
    }
  }

  function setMood(isPlaying, isSplit, trackKey) {
    if (trackKey && trackKey !== currentTrackKey && bgmUnlocked) {
      playMusic(trackKey);
    }
  }

  // =========================================================================
  // PROCEDURAL CRYSTAL / PRISM WEB AUDIO SFX
  // =========================================================================
  function playTone(freq, endFreq, dur, peak, type, delay) {
    var c = ensureContext();
    if (!c || muted) return;
    try {
      var t = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch (_) {}
  }

  function bootResonance() {
    var c = ensureContext();
    if (!c || muted) return;
    playTone(146.83, 293.66, 0.95, 0.075, "triangle", 0);
    [587.33, 880.0, 1174.66, 1479.98, 1760.0].forEach(function (n, i) {
      playTone(n, n * 1.004, 1.15, 0.055 - i * 0.007, "sine", 0.12 + i * 0.045);
    });
  }

  function crystalShatter() {
    var c = ensureContext();
    if (!c || muted) return;
    // Deep obsidian blade impact
    playTone(135, 36, 0.42, 0.22, "triangle", 0);
    // High-frequency crystalline glass burst
    try {
      var t = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = getNoiseBuffer(c);
      var bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(4200, t);
      bp.Q.setValueAtTime(1.4, t);
      var g = c.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + 0.26);
    } catch (_) {}
    // Cascading 24-shard glass chimes floating in slow motion!
    var shards = [2349.32, 1975.53, 2637.02, 1760.0, 1479.98, 2093.0, 1318.51];
    shards.forEach(function (freq, idx) {
      playTone(freq, freq * 0.992, 0.55 + idx * 0.08, 0.052 - idx * 0.005, "sine", 0.02 + idx * 0.055);
    });
  }

  function levelIgnite() {
    if (!ctx || muted) return;
    playTone(293.66, 587.33, 0.22, 0.042, "sine", 0);
    playTone(880.0, 1174.66, 0.18, 0.024, "sine", 0.04);
  }

  function victorySurge() {
    ensureContext();
    if (muted) return;
    playTone(440.0, 880.0, 0.38, 0.06, "triangle", 0);
    [587.33, 739.99, 880.0, 1174.66].forEach(function (n, i) {
      playTone(n, n * 1.01, 0.65, 0.052 - i * 0.006, "sine", 0.05 + i * 0.04);
    });
  }

  function crystalChord(variant) {
    ensureContext();
    if (muted) return;
    var chords = [
      [587.33, 880.0, 1174.66, 1318.51],
      [523.25, 783.99, 1046.50, 1479.98]
    ];
    var notes = chords[(variant || 0) % chords.length];
    notes.forEach(function (n, idx) {
      playTone(n, n * 1.003, 0.95, 0.042 - idx * 0.006, "sine", idx * 0.045);
    });
  }

  function uiClick() {
    ensureContext();
    if (muted) return;
    playTone(740, 880, 0.045, 0.032, "sine", 0);
  }

  function shift(dir) {
    if (!ctx || muted) return;
    var nowMs = Date.now();
    if (nowMs - lastTickAt < 38) return;
    lastTickAt = nowMs;
    if (dir === 0) {
      playTone(587.33, 554.37, 0.032, 0.018, "sine", 0);
      return;
    }
    var toRight = dir > 0;
    var f0 = toRight ? 660 : 520;
    var f1 = toRight ? 880 : 420;
    playTone(f0, f1, 0.052, 0.048, "triangle", 0);
    playTone(toRight ? 1320 : 1040, null, 0.03, 0.015, "sine", 0);
  }

  var SPLIT_SCALE = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1479.98];
  function prismSplit(count) {
    ensureContext();
    if (muted) return;
    var n = Math.max(2, Math.min(7, typeof count === "number" ? Math.round(count) : 2));
    for (var i = 0; i < n; i++) {
      var f = SPLIT_SCALE[i];
      playTone(f, f * 1.008, 0.58 + i * 0.04, Math.max(0.032, 0.078 - i * 0.007), "sine", i * 0.025);
    }
    playTone(293.66, 440.0, 0.42, 0.055, "triangle", 0);
  }

  function prismMerge(isFinale) {
    ensureContext();
    if (muted) return;
    playTone(880.0, 587.33, 0.45, 0.075, "sine", 0);
    playTone(392.0, 587.33, 0.45, 0.075, "sine", 0);
    if (isFinale) {
      [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66, 1479.98].forEach(function (n, i) {
        playTone(n, n, 2.0, 0.068 - i * 0.006, "sine", 0.07 + i * 0.045);
      });
    } else {
      playTone(587.33, 587.33, 0.85, 0.085, "triangle", 0.09);
      playTone(1174.66, 1174.66, 0.72, 0.045, "sine", 0.12);
    }
  }

  var GRAZE_SCALE = [1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32];
  function nearMiss(combo) {
    if (!ctx || muted) return;
    var nowMs = Date.now();
    if (nowMs - lastGrazeAt < 90) return;
    lastGrazeAt = nowMs;
    var idx = Math.max(0, Math.min(GRAZE_SCALE.length - 1, (combo || 1) - 1));
    var f = GRAZE_SCALE[idx];
    playTone(f, f * 1.25, 0.18, 0.040, "sine", 0);
    playTone(f * 1.5, f * 1.48, 0.14, 0.020, "sine", 0.015);
  }

  var ROLE_FREQS = {
    crimson: 523.25,
    amber: 587.33,
    gold: 659.25,
    emerald: 739.99,
    blue: 880.0,
    indigo: 987.77,
    violet: 1174.66
  };
  function colorGatePass(roleOrBool) {
    if (!ctx || muted) return;
    var nowMs = Date.now();
    if (nowMs - lastColorAt < 180) return;
    lastColorAt = nowMs;
    var role = typeof roleOrBool === "boolean" ? (roleOrBool ? "blue" : "crimson") : String(roleOrBool || "blue");
    var base = ROLE_FREQS[role] || 880.0;
    playTone(base, base * 1.12, 0.16, 0.028, "sine", 0);
  }

  function lensFocus(isConverging) {
    if (!ctx || muted) return;
    var f0 = isConverging ? 660 : 880;
    var f1 = isConverging ? 990 : 587;
    playTone(f0, f1, 0.24, 0.036, "sine", 0);
    playTone(f0 * 1.5, f1 * 1.5, 0.18, 0.014, "sine", 0.02);
  }

  var RESONANCE_BELL = [1046.5, 1318.5, 1568.0, 2093.0];
  function resonanceChime(combo) {
    ensureContext();
    if (muted) return;
    var step = Math.max(0, Math.min(12, (combo || 1) - 1));
    var ratio = Math.pow(2, step / 12);
    for (var i = 0; i < RESONANCE_BELL.length; i++) {
      var freq = RESONANCE_BELL[i] * ratio;
      playTone(freq, freq * 1.003, 0.42 + i * 0.06, Math.max(0.018, 0.044 - i * 0.008), "sine", i * 0.022);
    }
  }

  var SPECTRUM_CHORD = [293.66, 440.0, 587.33, 659.25, 739.99, 880.0, 1174.66];
  function spectrumHarmonic() {
    ensureContext();
    if (muted) return;
    for (var i = 0; i < SPECTRUM_CHORD.length; i++) {
      var freq = SPECTRUM_CHORD[i];
      playTone(freq, freq * 1.004, 1.55 + i * 0.08, Math.max(0.024, 0.056 - i * 0.005), "sine", i * 0.048);
    }
  }

  function mirrorWarn() {
    if (!ctx || muted) return;
    playTone(440.0, 293.66, 0.24, 0.055, "triangle", 0);
    playTone(659.25, 440.0, 0.28, 0.035, "sine", 0.09);
  }

  function mirrorExit() {
    if (!ctx || muted) return;
    playTone(329.63, 493.88, 0.20, 0.042, "sine", 0);
    playTone(659.25, 880.0, 0.22, 0.028, "sine", 0.05);
  }

  function crash() {
    ensureContext();
    if (muted) return;
    playTone(155, 50, 0.26, 0.17, "triangle", 0);
    playTone(460, 185, 0.2, 0.055, "sine", 0.02);
    try {
      var c = ctx;
      var t = c.currentTime + 0.07;
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(196, t);
      osc.frequency.exponentialRampToValueAtTime(587.33, t + 0.34);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.31);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.37);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.39);
    } catch (_) {}
  }

  function railScrape() {
    if (!ctx || muted) return;
    var nowMs = Date.now();
    if (nowMs - lastRailAt < 140) return;
    lastRailAt = nowMs;
    playTone(1240, 980, 0.03, 0.018, "sine", 0);
  }

  function polarityFlip(toRight) {
    if (!ctx || muted) return;
    var f = toRight ? 392.0 : 329.63;
    playTone(f, f * 1.12, 0.06, 0.025, "sine", 0);
  }

  function checkpoint() {
    if (!ctx || muted) return;
    playTone(587.33, 587.33, 0.32, 0.045, "sine", 0);
    playTone(880.0, 880.0, 0.42, 0.038, "sine", 0.07);
  }

  function levelComplete() {
    ensureContext();
    if (muted) return;
    [293.66, 369.99, 440.0, 587.33, 739.99].forEach(function (n, i) {
      playTone(n, n, 1.35, 0.068 - i * 0.007, "sine", i * 0.06);
    });
  }

  // Dynamic D-Lydian crystalline harmonic shimmer state (scales softly with active ray count 1..7)
  var HARMONY_NOTES = [293.66, 440.0, 587.33, 739.99, 830.61, 880.0, 1174.66];
  var harmonyVoices = null;
  var harmonyRayCount = 0;
  var harmonyActive = false;

  function ensureHarmonyVoices() {
    if (harmonyVoices) return harmonyVoices;
    if (!ctx || !master) return null;
    try {
      harmonyVoices = HARMONY_NOTES.map(function (freq, idx) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        g.gain.value = 0.0;
        osc.connect(g);
        g.connect(master);
        osc.start();
        return g;
      });
    } catch (_) {
      harmonyVoices = null;
    }
    return harmonyVoices;
  }

  function updateHarmonyTargets() {
    if (!harmonyVoices || !ctx) return;
    var allow = harmonyActive && !muted && !pageHidden && !voicePlaying && harmonyRayCount >= 1;
    var activeCount = allow ? Math.max(0, Math.min(HARMONY_NOTES.length, Math.round(harmonyRayCount))) : 0;
    var now = ctx.currentTime;
    for (var i = 0; i < harmonyVoices.length; i++) {
      var target = 0;
      if (i < activeCount) {
        target = i === 0 && activeCount === 1 ? 0.006 : Math.min(0.018, Math.max(0.006, 0.014 - i * 0.0012));
      }
      try {
        harmonyVoices[i].gain.setTargetAtTime(target, now, allow ? 0.45 : 0.20);
      } catch (_) {}
    }
  }

  function setSpectrumHarmony(rayCount, isPlaying) {
    harmonyRayCount = typeof rayCount === "number" ? rayCount : 0;
    harmonyActive = !!isPlaying;
    if (harmonyActive && harmonyRayCount >= 1 && !muted && !pageHidden && ctx) {
      ensureHarmonyVoices();
    }
    updateHarmonyTargets();
  }

  function shieldReady() {
    ensureContext();
    if (muted) return;
    [880.0, 1174.66, 1760.0].forEach(function (n, i) {
      playTone(n, n * 1.005, 0.52 + i * 0.06, Math.max(0.022, 0.048 - i * 0.009), "sine", i * 0.032);
    });
  }

  function shieldBreak() {
    var c = ensureContext();
    if (!c || muted) return;
    // Soft heroic punch
    playTone(180, 62, 0.26, 0.14, "triangle", 0);
    // Crisp crystalline shatter burst
    try {
      var t = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = getNoiseBuffer(c);
      var bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(5200, t);
      bp.Q.setValueAtTime(1.6, t);
      var g = c.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + 0.21);
    } catch (_) {}
    // Rising heroic D-major shimmer
    [587.33, 880.0, 1174.66, 1479.98].forEach(function (n, i) {
      playTone(n, n * 1.04, 0.42 + i * 0.05, Math.max(0.022, 0.052 - i * 0.008), "sine", 0.02 + i * 0.028);
    });
  }

  function isVoicePlaying() {
    return !!voicePlaying;
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    saveMute(muted);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : MASTER_VOL, ctx.currentTime, 0.05);
    }
    if (voiceEl) {
      try { voiceEl.volume = muted ? 0 : VOICE_VOL; } catch (_) {}
    }
    if (muted && bgmEl) {
      try { bgmEl.volume = 0; } catch (_) {}
    } else if (!muted && bgmEl && bgmUnlocked && !pageHidden) {
      try {
        var p = bgmEl.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (_) {}
    }
    updateBgmTarget();
    updateHarmonyTargets();
    return muted;
  }

  function handleVisibility() {
    pageHidden = document.hidden;
    if (pageHidden) {
      if (bgmEl) try { bgmEl.pause(); } catch (_) {}
      if (voiceEl && voicePlaying) try { voiceEl.pause(); } catch (_) {}
    } else if (!muted) {
      if (bgmEl && bgmUnlocked) {
        try {
          var p = bgmEl.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (_) {}
      }
      if (voiceEl && voicePlaying) {
        try {
          var pv = voiceEl.play();
          if (pv && typeof pv.catch === "function") pv.catch(function () {});
        } catch (_) {}
      }
    }
    updateBgmTarget();
    updateHarmonyTargets();
  }

  document.addEventListener("visibilitychange", handleVisibility);

  function vibrate(ms) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
        window.AndroidBridge.vibrate(ms);
        return;
      }
      if (navigator && typeof navigator.vibrate === "function") {
        navigator.vibrate(ms);
      }
    } catch (_) {}
  }

  window.KirilmaAudio = {
    unlock: unlock,
    playMusic: playMusic,
    playVoice: playVoice,
    stopVoice: stopVoice,
    isVoicePlaying: isVoicePlaying,
    setMood: setMood,
    bootResonance: bootResonance,
    crystalShatter: crystalShatter,
    levelIgnite: levelIgnite,
    victorySurge: victorySurge,
    crystalChord: crystalChord,
    uiClick: uiClick,
    shift: shift,
    prismSplit: prismSplit,
    prismMerge: prismMerge,
    nearMiss: nearMiss,
    colorGatePass: colorGatePass,
    lensFocus: lensFocus,
    resonanceChime: resonanceChime,
    spectrumHarmonic: spectrumHarmonic,
    setSpectrumHarmony: setSpectrumHarmony,
    shieldReady: shieldReady,
    shieldBreak: shieldBreak,
    mirrorWarn: mirrorWarn,
    mirrorExit: mirrorExit,
    crash: crash,
    railScrape: railScrape,
    polarityFlip: polarityFlip,
    checkpoint: checkpoint,
    levelComplete: levelComplete,
    isMuted: isMuted,
    toggleMute: toggleMute,
    vibrate: vibrate
  };
})();
