/* VENOX · III — KIRILMA v5.0.0 Studio Configuration (100% Procedural Vector Visuals & Cutscenes) */
(function (root) {
  "use strict";

  var CONFIG = {
    STUDIO: "VENOX · III",
    VERSION: "5.0.0",
    TOTAL_LEVELS: 36,
    FREE_LEVEL_COUNT: 6, // Chapters 1 - 6 free; 7 - 36 full version

    COLORS: {
      bg: "#040508",
      surface: "#090B10",
      monoFill: "#0B0E16",
      monoFillSplit: "#0E0C17",
      ink: "#F4F4F6",
      white: "#FFFFFF",
      crimson: "#FF2E55",
      amber: "#FF7A3D",
      gold: "#FACC15",
      emerald: "#34D399",
      blue: "#38BDF8",
      indigo: "#6366F1",
      violet: "#A855F7",
      spectrum: [
        "#FF2E55",
        "#FF7A3D",
        "#FACC15",
        "#34D399",
        "#38BDF8",
        "#6366F1",
        "#A855F7"
      ],
      ROLE_SETS: {
        1: ["white"],
        2: ["crimson", "blue"],
        3: ["crimson", "emerald", "blue"],
        4: ["crimson", "gold", "blue", "violet"],
        5: ["crimson", "gold", "emerald", "blue", "violet"],
        7: ["crimson", "amber", "gold", "emerald", "blue", "indigo", "violet"]
      }
    },

    STORAGE: {
      SCARS: "kirilma_scars_v5",
      PROGRESS: "kirilma_progress_v5",
      LANG: "kirilma_lang_v5",
      MUTED: "kirilma_muted_v5",
      UNLOCKED: "kirilma_unlock_v5",
      HOOKS: "kirilma_hooks_v5",
      RESONANCE: "kirilma_resonance_v5",
      LEGACY_V4: {
        SCARS: "kirilma_scars_v4",
        PROGRESS: "kirilma_progress_v4",
        LANG: "kirilma_lang_v4",
        MUTED: "kirilma_muted_v4",
        UNLOCKED: "kirilma_unlock_v4",
        HOOKS: "kirilma_hooks_v4"
      }
    },

    PERFORMANCE: {
      MAX_DPR: 1.45,
      GLOW_SPRITE_SIZE: 64
    },

    AUDIO: {
      BGM_BASE_VOL: 0.48,
      BGM_DUCK_VOL: 0.06,
      VOICE_VOL: 1.0,
      MASTER_VOL: 0.85,
      TRACKS: {
        beam: "assets/audio/music/bgm_beam.mp3",
        prism: "assets/audio/music/bgm_prism.mp3",
        fracture: "assets/audio/music/bgm_fracture.mp3",
        white: "assets/audio/music/bgm_white.mp3"
      },
      VOICED_KEYS: [
        "hook1",
        "hook2",
        "cliff",
        "hook_act2",
        "hook_act3",
        "hook_act4",
        "ch01",
        "ch02",
        "ch03",
        "ch04",
        "ch05",
        "ch06",
        "ch07",
        "ch08",
        "ch12",
        "ch13",
        "ch19",
        "ch25",
        "ch31",
        "ch18"
      ]
    },

    // Duration (ms) of our 100% real-time coded 60fps Canvas cutscenes
    CUTSCENES: {
      boot: 3200,
      hook1: 6800,
      hook2: 6500,
      cliff: 7800,
      hook_act2: 6400,
      hook_act3: 6400,
      hook_act4: 6800
    },

    ACTS: [
      { id: 0, start: 0, end: 5, music: "beam" },
      { id: 1, start: 6, end: 11, music: "prism" },
      { id: 2, start: 12, end: 17, music: "fracture" },
      { id: 3, start: 18, end: 23, music: "prism" },
      { id: 4, start: 24, end: 29, music: "fracture" },
      { id: 5, start: 30, end: 35, music: "white" }
    ]
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CONFIG;
  }
  if (root) {
    root.KIRILMA_CONFIG = CONFIG;
  }
})(typeof window !== "undefined" ? window : null);
