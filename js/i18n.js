/* VENOX · III — KIRILMA / REFRACT v5.0: Duet-Grade Psychological Second-Person Story (TR & EN) */
(function (root) {
  "use strict";

  var UI = {
    tr: {
      gameTitle: "KIRILMA",
      gameSubtitle: "KUSURSUZLUK YANILSAMASI",
      play: "BAŞLA",
      continuePlay: "DEVAM ET",
      chapters: "BÖLÜMLER",
      pause: "DURAKLAT",
      paused: "DURAKLATILDI",
      resume: "DEVAM",
      restart: "BAŞTAN",
      menu: "MENÜ",
      mainMenu: "ANA MENÜ",
      next: "SONRAKİ",
      replay: "TEKRAR",
      skip: "GEÇ",
      enter: "BAŞLA",
      back: "GERİ",
      attempts: "DENEME",
      scars: "İZ",
      totalScars: "TOPLAM İZ",
      nearMiss: "TEĞET",
      resonance: "REZONANS",
      time: "SÜRE",
      chapter: "BÖLÜM",
      chaptersTotal: "36 / 36",
      freeTag: "ÜCRETSİZ",
      fullTag: "TAM SÜRÜM",
      devUnlock: "GELİŞTİRİCİ ÖNİZLEME KİLİDİ",
      devLockStateOpen: "ÖNİZLEME: AÇIK",
      devLockStateClosed: "ÖNİZLEME: KİLİTLİ",
      devToggleLock: "KİLİTLE",
      devToggleUnlock: "AÇ",
      clearScars: "İZLERİ TEMİZLE",
      backToStart: "BAŞA DÖN",
      footerHint: "SOL / SAĞ YARIYA BASILI TUT · BIRAKINCA KENARA ÇEKER",
      soundOnAria: "Sesi kapat",
      soundOffAria: "Sesi aç",
      paywallTitle: "PERDE 1 TAMAMLANDI",
      paywallPrice: "49,99 ₺",
      paywallBadge: "TEK SEFERLİK · REKLAMSIZ",
      paywallFeatures: [
        "PERDE 2 · YANSIMA (7 – 12) · TERS AYNA, DÖNER HAÇ & ÜÇLÜ PRİZMA",
        "PERDE 3–4 · KIRINIM & MERCEK (13 – 24) · GEOMETRİK HEYKELLER, MERCEK & DİYAFRAM",
        "PERDE 5–6 · TAYF & SAF IŞIK (25 – 36) · 7 RENKLİ GÖKKUŞAĞI PRİZMASI & FİNAL",
        "30 YENİ MİMARİ BÖLÜM · 6 PERDE · SIFIR GÜRÜLTÜLÜ STÜDYO SESİ"
      ],
      paywallUnlock: "TAM SÜRÜMÜ AÇ",
      paywallRestore: "SATIN ALIMI GERİ YÜKLE",
      paywallBack: "BÖLÜMLERE DÖN",
      paywallNotice: "Mağaza bağlantısı olmadığında geliştirici önizleme kilidini kullanabilirsin.",
      restoredOk: "Önizleme kilidi zaten açık.",
      restoredNone: "Yerel kayıtlı satın alım bulunamadı.",
      acts: [
        { name: "PERDE 1 · MASKE", meta: "1 – 6 · ÜCRETSİZ" },
        { name: "PERDE 2 · YANSIMA", meta: "7 – 12 · TAM SÜRÜM" },
        { name: "PERDE 3 · KIRINIM", meta: "13 – 18 · USTALIK" },
        { name: "PERDE 4 · MERCEK", meta: "19 – 24 · ODAK" },
        { name: "PERDE 5 · TAYF", meta: "25 – 30 · TAM SPEKTRUM" },
        { name: "PERDE 6 · SAF IŞIK", meta: "31 – 36 · FİNAL" }
      ],
      finaleLabel: "36 / 36",
      finaleTitle: "Saf Beyaz",
      cues: {
        holdRight: "SAĞA BASILI TUT: SAĞA KIRIL",
        holdLeft: "SOLA BASILI TUT: SOLA KIRIL",
        releasePull: "BIRAK: KENARA YUMUŞAK ÇEKİM",
        prismSplit: "PRİZMA: İKİ PARÇAYA BÖLÜN",
        prismTriad: "ÜÇLÜ PRİZMA: KIZIL · ZÜMRÜT · MAVİ",
        prismQuartet: "DÖRTLÜ PRİZMA: 4 RENK",
        prismPentad: "BEŞLİ PRİZMA: BEŞ DALGA BOYU",
        prismRainbow: "TAM TAYF: YEDİ RENK AÇILIR",
        cascadeCue: "ZİNCİR PRİZMA: KADEMELİ KIRILMA",
        prismMerge: "BİRLEŞME: TEK ÇİZGİYE DÖN",
        mirrorWarn: "TERS AYNA · YÖNLER TERSİNE DÖNER",
        mirrorActive: "TERS AYNA",
        lensFocus: "ODAK MERCEĞİ · IŞINLAR TOPLANIR",
        lensWide: "GENİŞ MERCEK · TAYF AÇILIR",
        shutterGate: "DİYAFRAM: NEFES ARALIĞINI İZLE",
        movingCue: "KAYAN BLOK: BOŞLUĞU OKU",
        geoShapesCue: "KRİSTAL MONOLİTLER: BOŞLUĞU OKU",
        crossCue: "DÖNER HAÇ: RİTMİ YAKALA",
        nearMissCue: "ENGELE TEĞET GEÇ: YAVAŞ ÇEKİM",
        resonanceCue: "3 ELMAS TOPLA: KIRILMA KALKANI",
        shieldReady: "KALKAN HAZIR",
        shieldBroken: "KIRILDI",
        warmCoolCue: "SICAK SOLDA · SOĞUK SAĞDA",
        colorGate: "KIZIL KIZILDAN · MAVİ MAVİDEN",
        phaseGate: "FAZLI KAPI: RİTMİ İZLE",
        overdrive: "IŞIK HIZI"
      },
      hooks: {
        hook1: {
          tag: "PERDE 1 · MASKE",
          text: "Hayatın boyunca tek ve düz bir çizgide yürümeye çalıştın. Kırılmaktan korktun… çünkü kırılırsan içinden ne çıkacağını bilmiyordun."
        },
        hook2: {
          tag: "BÖLÜM 4 · İKİ YABANCI",
          text: "Biri mantığındı, soğuk ve mavi. Diğeri öfkendi, kor gibi kızıl. Artık tek bir yoldan geçemezsin; ikisini de hayatta tutmak zorundasın."
        },
        cliff: {
          tag: "PERDE 1 · KIRILMA NOKTASI",
          text: "Kimse kırıldığı yerden eskisi gibi birleşmez. Masken tuzla buz oldu. Gerçek yüzünle tanışmaya cesaretin varsa… karanlığın diğer tarafına geç."
        },
        hook_act2: {
          tag: "PERDE 2 · YANSIMA",
          text: "İnkâr bitti. Şimdi aynanın arkasına geçiyorsun. Burada bildiğin her doğru, seni yanlış duvara çarpar."
        },
        hook_act3: {
          tag: "PERDE 3 · KIRINIM",
          text: "Kabul etmek vazgeçmek değildir. Parçalarınla savaşmayı bıraktığın an… hız artık seni korkutmaz."
        },
        hook_act4: {
          tag: "PERDE 5 · TAYF",
          text: "Bunca zaman yalnızca iki rengin olduğunu sandın. Oysa kırıldığında içinden yedi ayrı ışık aktı… şimdi bütün tayfı tek bir nefeste taşıma vakti."
        }
      }
    },

    en: {
      gameTitle: "REFRACT",
      gameSubtitle: "ILLUSION OF PERFECTION",
      play: "PLAY",
      continuePlay: "CONTINUE",
      chapters: "CHAPTERS",
      pause: "PAUSE",
      paused: "PAUSED",
      resume: "RESUME",
      restart: "RESTART",
      menu: "MENU",
      mainMenu: "MAIN MENU",
      next: "NEXT",
      replay: "REPLAY",
      skip: "SKIP",
      enter: "BEGIN",
      back: "BACK",
      attempts: "ATTEMPTS",
      scars: "SCARS",
      totalScars: "TOTAL SCARS",
      nearMiss: "GRAZE",
      resonance: "RESONANCE",
      time: "TIME",
      chapter: "CHAPTER",
      chaptersTotal: "36 / 36",
      freeTag: "FREE",
      fullTag: "FULL VERSION",
      devUnlock: "DEV PREVIEW UNLOCK",
      devLockStateOpen: "PREVIEW: OPEN",
      devLockStateClosed: "PREVIEW: LOCKED",
      devToggleLock: "LOCK",
      devToggleUnlock: "UNLOCK",
      clearScars: "CLEAR SCARS",
      backToStart: "RETURN",
      footerHint: "HOLD LEFT / RIGHT HALF · RELEASE DRIFTS TO EDGE",
      soundOnAria: "Mute audio",
      soundOffAria: "Unmute audio",
      paywallTitle: "ACT 1 COMPLETE",
      paywallPrice: "$2.99",
      paywallBadge: "ONE-TIME · NO ADS",
      paywallFeatures: [
        "ACT 2 · REFLECTION (7 – 12) · INVERTED MIRRORS, CROSS-MILLS & TRIAD PRISMS",
        "ACT 3–4 · DIFFRACTION & LENS (13 – 24) · GEOMETRIC SCULPTURES, LENSES & SHUTTERS",
        "ACT 5–6 · SPECTRUM & PURE LIGHT (25 – 36) · 7-COLOR RAINBOW PRISMS & FINALE",
        "30 NEW ARCHITECTURAL CHAPTERS · 6 ACTS · STUDIO NARRATION"
      ],
      paywallUnlock: "UNLOCK FULL VERSION",
      paywallRestore: "RESTORE PURCHASE",
      paywallBack: "BACK TO CHAPTERS",
      paywallNotice: "Use the dev preview lock below while store billing is offline.",
      restoredOk: "Preview unlock is already active.",
      restoredNone: "No local purchase record found.",
      acts: [
        { name: "ACT 1 · THE MASK", meta: "1 – 6 · FREE" },
        { name: "ACT 2 · REFLECTION", meta: "7 – 12 · FULL VERSION" },
        { name: "ACT 3 · DIFFRACTION", meta: "13 – 18 · MASTERY" },
        { name: "ACT 4 · LENS", meta: "19 – 24 · FOCUS" },
        { name: "ACT 5 · SPECTRUM", meta: "25 – 30 · FULL SPECTRUM" },
        { name: "ACT 6 · PURE LIGHT", meta: "31 – 36 · FINALE" }
      ],
      finaleLabel: "36 / 36",
      finaleTitle: "Pure White",
      cues: {
        holdRight: "HOLD RIGHT: REFRACT RIGHT",
        holdLeft: "HOLD LEFT: REFRACT LEFT",
        releasePull: "RELEASE: GENTLE EDGE PULL",
        prismSplit: "PRISM: SPLIT INTO TWO SELVES",
        prismTriad: "TRIAD PRISM: CRIMSON · EMERALD · BLUE",
        prismQuartet: "QUARTET PRISM: 4 COLORS",
        prismPentad: "PENTAD PRISM: FIVE WAVELENGTHS",
        prismRainbow: "FULL SPECTRUM: SEVEN RAYS UNFOLD",
        cascadeCue: "CASCADE PRISM: STEPPED SPLIT",
        prismMerge: "MERGE: RETURN TO ONE LINE",
        mirrorWarn: "INVERTED MIRROR · CONTROLS FLIP",
        mirrorActive: "MIRROR INVERTED",
        lensFocus: "FOCUS LENS · RAYS CONVERGE",
        lensWide: "WIDE LENS · SPECTRUM EXPANDS",
        shutterGate: "APERTURE: WATCH THE BREATHING GAP",
        movingCue: "MOVING BLOCK: READ THE GAP",
        geoShapesCue: "CRYSTAL MONOLITHS: READ THE SPACE",
        crossCue: "ROTATING CROSS: CATCH THE RHYTHM",
        nearMissCue: "GRAZE AN EDGE: SLOW-MO",
        resonanceCue: "COLLECT 3 DIAMONDS: SHIELD",
        shieldReady: "SHIELD READY",
        shieldBroken: "SHATTERED",
        warmCoolCue: "WARM LEFT · COOL RIGHT",
        colorGate: "CRIMSON THROUGH CRIMSON · BLUE THROUGH BLUE",
        phaseGate: "PHASE GATE: WATCH THE RHYTHM",
        overdrive: "LIGHT SPEED"
      },
      hooks: {
        hook1: {
          tag: "ACT 1 · THE MASK",
          text: "All your life you tried to walk a single, unbroken line. You feared shattering… because you never knew what lived inside you."
        },
        hook2: {
          tag: "CHAPTER 4 · TWO STRANGERS",
          text: "One was your reason, cold and blue. The other your anger, burning red. One path is no longer enough; you must keep both alive."
        },
        cliff: {
          tag: "ACT 1 · BREAKING POINT",
          text: "No one ever merges back the way they were before they broke. Your mask is shattered. If you dare to meet who you truly are… cross to the other side."
        },
        hook_act2: {
          tag: "ACT 2 · REFLECTION",
          text: "Denial is over. Now you step behind the mirror, where every instinct you trust drives you into the wrong wall."
        },
        hook_act3: {
          tag: "ACT 3 · DIFFRACTION",
          text: "Acceptance is never surrender. The moment you stop fighting your own fragments… speed can no longer frighten you."
        },
        hook_act4: {
          tag: "ACT 5 · SPECTRUM",
          text: "All this time you believed you carried only two colors. Yet when you broke open, seven wavelengths poured out… now hold the full spectrum in a single breath."
        }
      }
    }
  };

  var CHAPTERS = [
    // ACT 1 · THE MASK (1 - 6)
    {
      tr: { title: "Tek Çizgi", quote: "Herkes seni sakin ve kusursuz sandı. Oysa sen sadece duvarlara çarpmamayı öğrenmiştin." },
      en: { title: "Single Line", quote: "Everyone mistook your silence for perfection. You had simply learned how not to hit the walls." }
    },
    {
      tr: { title: "Çekim", quote: "Kontrolü her bıraktığında kenara çekiliyorsun. İnsan en çok kaçtığı duvara yaklaşır." },
      en: { title: "Undertow", quote: "Every time you let go of control, the edge pulls you in. You always drift toward the wall you fear most." }
    },
    {
      tr: { title: "İlk Çatlak", quote: "Ve sonunda cama çarptın. Tek sandığın ruhun, birbirine zıt iki renge bölündü." },
      en: { title: "First Crack", quote: "And then you struck the glass. The soul you thought was one split into two opposing colors." }
    },
    {
      tr: { title: "İki Yabancı", quote: "Kendi içindeki kavgayı bitirmeden hiçbir dar geçitten sağ çıkamazsın." },
      en: { title: "Two Strangers", quote: "Until you end the war inside yourself, no narrow passage will ever let you through." }
    },
    {
      tr: { title: "Daralma", quote: "Duvarlar üstüne gelmiyor. Sadece saklanacak yerin kalmadı." },
      en: { title: "Constriction", quote: "The walls are not closing in. You simply ran out of places to hide." }
    },
    {
      tr: { title: "Sahte Huzur", quote: "İki parçan yeniden yaklaşıyor. Her şeyin eskisi gibi olacağını sandın… değil mi?" },
      en: { title: "False Peace", quote: "Your two halves are drawing close again. You really believed everything would go back to how it was… didn't you?" }
    },
    // ACT 2 · REFLECTION (7 - 12)
    {
      tr: { title: "Ters Ayna", quote: "Kendine söylediğin yalanlar yönünü şaşırttı. Sola kaçmak isterken sağa düşüyorsun." },
      en: { title: "Inverted Mirror", quote: "The lies you told yourself inverted your compass. Reaching left only hurls you right." }
    },
    {
      tr: { title: "Seçici Geçiş", quote: "Öfken maviden geçemez, mantığın ateşten. Her duygunu kendi kapısından geçirmeyi öğren." },
      en: { title: "Selective Truth", quote: "Your anger cannot pass through ice, nor your reason through fire. Guide each truth through its own gate." }
    },
    {
      tr: { title: "Sarkaç", quote: "Acı sabit durmaz; önünde sürekli yer değiştirir. Bekleme, hareketin boşluğunu oku." },
      en: { title: "Pendulum", quote: "Pain never stands still; it shifts across your path. Do not wait—read the space it leaves behind." }
    },
    {
      tr: { title: "Tereddüt", quote: "Bazı engeller yalnızca sen tereddüt ettiğinde katılaşır." },
      en: { title: "Hesitation", quote: "Certain barriers only turn solid in the moment you hesitate." }
    },
    {
      tr: { title: "Kör Nokta", quote: "Aynada bölünmüşken yönünü değil, yalnızca ritmini dinle." },
      en: { title: "Blind Spot", quote: "Split inside a mirror, stop trusting direction—trust only your rhythm." }
    },
    {
      tr: { title: "Yüzleşme", quote: "Karanlıktaki hiçbir duvar, kendi yarattığın kadar keskin değildi." },
      en: { title: "Confrontation", quote: "No wall in the dark was ever as sharp as the ones you built yourself." }
    },
    // ACT 3 · DIFFRACTION (13 - 18)
    {
      tr: { title: "İvme", quote: "Düşünmeyi bırak. Sen artık ışığın kendisisin." },
      en: { title: "Acceleration", quote: "Stop overthinking. You are no longer chasing the light—you are the light." }
    },
    {
      tr: { title: "İki Nefes", quote: "Ayrılmak da birleşmek de artık canını yakmıyor." },
      en: { title: "Two Breaths", quote: "Neither splitting apart nor coming together hurts you anymore." }
    },
    {
      tr: { title: "Işık Hızı", quote: "Fırtına hızlandıkça zihnin daha da sessizleşiyor." },
      en: { title: "Light Speed", quote: "The faster the storm rushes past, the quieter your mind becomes." }
    },
    {
      tr: { title: "Bin Yansıma", quote: "Binlerce ihtimalin içinden tereddütsüz kendi çizgini seçtin." },
      en: { title: "Thousand Mirrors", quote: "Out of a thousand reflections, you chose your own line without flinching." }
    },
    {
      tr: { title: "Son Eşik", quote: "Son bir kapı kaldı. Bütün renklerini yanına al." },
      en: { title: "Final Threshold", quote: "One threshold remains. Bring every color you carry." }
    },
    {
      tr: { title: "Eşik Ötesi", quote: "Karanlık artık bir duvar değil; beş renginin birlikte nefes aldığı bir geçit." },
      en: { title: "Beyond the Threshold", quote: "Darkness is no longer a wall; it is a passage where five colors breathe as one." }
    },
    // ACT 4 · LENS (19 - 24)
    {
      tr: { title: "Bükülen Cam", quote: "Yönünü yalnızca duvarlar değil, içinden geçtiğin camın eğimi de belirler." },
      en: { title: "Curved Glass", quote: "Not only the walls steer you—the curve of the glass you pass through reshapes every path." }
    },
    {
      tr: { title: "Odak Noktası", quote: "Dağılmak zayıflık değildir; doğru mercekten geçtiğinde en dağınık ışık bile camı keser." },
      en: { title: "Focal Point", quote: "Dispersion is not weakness; through the right lens, even scattered light cuts glass." }
    },
    {
      tr: { title: "Diyafram", quote: "Nefes alan her kapının bir ritmi vardır. Acele etme; aralığın seni çağırdığı anı bekle." },
      en: { title: "Aperture", quote: "Every breathing gate keeps a rhythm. Do not rush; wait for the instant the opening calls your name." }
    },
    {
      tr: { title: "Beşinci Dalga", quote: "İki uçtan beş ayrı renge açıldın. Ortadaki boşluk artık senin sığınağın." },
      en: { title: "Fifth Wave", quote: "From two extremes you opened into five distinct colors. The space between them is your sanctuary now." }
    },
    {
      tr: { title: "Genişleyen Açı", quote: "Kendine yer açtığın kadar dünyan büyür. Dar geçitler sadece cesaretini ölçer." },
      en: { title: "Widening Angle", quote: "Your world expands as far as you allow yourself room. Narrow corridors only measure your nerve." }
    },
    {
      tr: { title: "İçbükey Eşik", quote: "Beş rengini tek bir odak noktasında topladın… şimdi arkasındaki uçuruma bak." },
      en: { title: "Concave Threshold", quote: "You gathered five colors into a single focal point… now gaze into the expanse beyond it." }
    },
    // ACT 5 · SPECTRUM (25 - 30)
    {
      tr: { title: "Yedi Dalga", quote: "Tek sandığın ışığın içinde yedi ayrı fırtına uyuyordu. Şimdi hepsi aynı anda uyanıyor." },
      en: { title: "Seven Waves", quote: "Inside the light you called one, seven separate storms slept. Now every one of them wakes." }
    },
    {
      tr: { title: "Sıcak ve Soğuk", quote: "Kızılın öfkesi ile mavinin sükuneti aynı nefeste yan yana akmayı öğrendi." },
      en: { title: "Warm and Cold", quote: "The fire of crimson and the stillness of blue learned to flow side by side in a single breath." }
    },
    {
      tr: { title: "Kromatik Kilit", quote: "Her renk yalnızca kendi kapısını açar. Hiçbir parçanı dışarıda bırakma." },
      en: { title: "Chromatic Lock", quote: "Every color unlocks only its own gate. Leave not a single fragment behind." }
    },
    {
      tr: { title: "Prizma Ayna", quote: "Tersine dönen bir dünyada yönünü kaybedebilirsin; ama tayfın asla yalan söylemez." },
      en: { title: "Prism Mirror", quote: "In an inverted world you may lose your compass; yet the spectrum never lies." }
    },
    {
      tr: { title: "Tayf Geçidi", quote: "Yedi çizginin hiçbiri diğerini gölgelemeye çalışmıyor. Gerçek denge sessiz bir akıştır." },
      en: { title: "Spectrum Passage", quote: "None of the seven lines tries to outshine the others. True balance is a quiet current." }
    },
    {
      tr: { title: "Kromatik Fırtına", quote: "Birken iki, ikiden dört, dörtten yedi oldun. Hız arttıkça kırıkların kusursuz bir geometriye dönüşüyor." },
      en: { title: "Chromatic Storm", quote: "One became two, two became four, four became seven. As speed climbs, your fractures lock into pure geometry." }
    },
    // ACT 6 · PURE LIGHT (31 - 36)
    {
      tr: { title: "Şelale Prizma", quote: "Her kırılış seni eksiltmedi; her seferinde içinde yeni bir renk daha keşfettin." },
      en: { title: "Cascade Prism", quote: "Every fracture never made you less; each time you shattered, you uncovered a brighter color inside." }
    },
    {
      tr: { title: "Güneş Çekirdeği", quote: "Karanlık artık seni içine çeken bir kuyu değil; ışığını parlatan bir tuval." },
      en: { title: "Solar Core", quote: "Darkness is no longer a pit pulling you under; it is the canvas that makes your light blaze." }
    },
    {
      tr: { title: "Yedi Ritim", quote: "Nabzın, diyaframlar ve tayfın aynı anda vurduğunda zaman yavaşlar." },
      en: { title: "Seven Rhythms", quote: "When your pulse, the apertures, and the spectrum beat as one, time slows to a hush." }
    },
    {
      tr: { title: "Sonsuz Kırılım", quote: "Bir kapı kapanırken yedi yeni açı doğuyor. Artık yolunu korkuyla değil, akışla seçiyorsun." },
      en: { title: "Infinite Refraction", quote: "As one gate closes, seven new angles open. You no longer choose from fear—you choose from flow." }
    },
    {
      tr: { title: "Altın Oran", quote: "Son bir nefes, son bir uyum. Bütün renklerin tek bir çizgide buluşmaya hazır." },
      en: { title: "Golden Ratio", quote: "One final breath, one final harmony. Every color you carry is ready to meet on a single line." }
    },
    {
      tr: { title: "Saf Beyaz", quote: "Kusursuz olduğun için değil… bütün kırıklarını kucakladığın için bütünsün. Saf beyaz, bütün renklerin barışıdır." },
      en: { title: "Pure White", quote: "You are whole not because you are flawless… but because you embraced every fracture. Pure white is all your colors at peace." }
    }
  ];

  function getPack(lang) {
    return lang === "en" ? UI.en : UI.tr;
  }

  function getChapter(lang, idx) {
    var entry = CHAPTERS[idx] || CHAPTERS[0];
    return lang === "en" ? entry.en : entry.tr;
  }

  var API = { UI: UI, CHAPTERS: CHAPTERS, getPack: getPack, getChapter: getChapter };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.KIRILMA_I18N = API;
})(typeof window !== "undefined" ? window : null);
