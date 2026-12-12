/* Lino Story — phase 3: adventure map, choose-your-path stories, 5 games.
   Self-contained: injects its own section after #play (or before <footer>).
   No ads, no tracking, no network calls. Progress lives only on this device
   in localStorage keys prefixed lino2_. Heavy game boards are built lazily,
   only when a game is opened. */
(function () {
  'use strict';
  if (window.__linoGamesInit) return;
  window.__linoGamesInit = true;

  /* ---------- helpers (fall back if main script helpers are absent) ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    if (typeof window.esc === 'function') return window.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arNum(n) {
    if (typeof window.arNum === 'function') return window.arNum(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function toast(msg) { if (typeof window.toast === 'function') window.toast(msg); }
  function books() { return Array.isArray(window.BOOKS) ? window.BOOKS : []; }
  function bookById(id) {
    if (typeof window.bookById === 'function') { var b = window.bookById(id); if (b) return b; }
    return books().filter(function (x) { return x.id === Number(id); })[0] || null;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function lsGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode / quota: play on without saving */ } }

  /* ---------- progress (device-only) ---------- */
  var PKEY = 'lino2_games_progress';
  var progress = lsGet(PKEY, null) || {};
  progress.read = progress.read || {};        // bookId -> true (opened from map / anywhere we can see)
  progress.missions = progress.missions || {}; // bookId -> true
  progress.endings = progress.endings || {};   // storyId:endNode -> true
  progress.games = progress.games || {};       // gameId -> wins count
  progress.awarded = progress.awarded || {};   // award key -> points (our own star ledger)
  progress.age = progress.age || '6-8';        // '3-5' | '6-8' | '9-12'
  progress.muted = !!progress.muted;
  function save() { lsSet(PKEY, progress); }
  function ownStars() {
    return Object.keys(progress.awarded).reduce(function (s, k) { return s + (progress.awarded[k] || 0); }, 0);
  }
  function domStars() {
    var el = document.getElementById('starsCount');
    if (!el) return ownStars();
    var n = parseInt(String(el.textContent).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
    return isNaN(n) ? ownStars() : Math.max(n, ownStars());
  }
  function count(obj) { return Object.keys(obj).length; }
  /* Adventure points: reading + missions + endings + game types won + stars.
     Capped per component so replaying one easy game cannot farm the map. */
  function points() {
    var gameTypes = Object.keys(progress.games).filter(function (k) { return progress.games[k] > 0; }).length;
    return count(progress.read) * 2 + count(progress.missions) * 2 +
           count(progress.endings) * 3 + Math.min(gameTypes, 5) * 2 + domStars();
  }
  function giveAward(key, pts, label) {
    if (!progress.awarded[key]) { progress.awarded[key] = pts; save(); }
    if (typeof window.award === 'function') window.award(key, pts, label);
    refreshMap();
  }

  /* ---------- gentle WebAudio sounds (created only after a tap) ---------- */
  var audioCtx = null;
  function beep(freq, at, dur) {
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(at); o.stop(at + dur + 0.05);
  }
  function sound(kind) {
    if (progress.muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime;
      if (kind === 'win') [523, 659, 784, 1047].forEach(function (f, i) { beep(f, t + i * 0.13, 0.28); });
      else if (kind === 'good') { beep(659, t, 0.18); beep(880, t + 0.11, 0.22); }
      else if (kind === 'soft') beep(392, t, 0.2);
      else beep(587, t, 0.14); /* tap */
    } catch (e) { /* sound is optional */ }
  }

  /* ---------- adventure map data ---------- */
  var ZONES = [
    { id: 'garden', ico: '🌻', name: 'حديقة البداية', color: '#f2b134', need: 0,
      desc: 'حيث تبدأ كل الحكايات. قصص قصيرة دافئة لأصغر الأبطال.', bookIds: [3, 5, 18] },
    { id: 'forest', ico: '🌲', name: 'غابة الحكايات المشهورة', color: '#0e7c6b', need: 8,
      desc: 'أميرات وأقزام وذئب يطرق الباب… حكايات يعرفها العالم كله.', bookIds: [11, 12, 14, 15] },
    { id: 'city', ico: '🗺️', name: 'مدينة الخرائط والأمانة', color: '#4a90c4', need: 20,
      desc: 'خرائط تُرسم وحدها، وأمانة تعود لصاحبها، وقط ذكي بحذاء.', bookIds: [2, 6, 13] },
    { id: 'sea', ico: '⛵', name: 'بحر المغامرات', color: '#e56b9f', need: 36,
      desc: 'مصباح عجيب وجزيرة غريبة وقطرة ندى تسافر حول العالم.', bookIds: [7, 9, 17] },
    { id: 'space', ico: '🚀', name: 'فضاء النجوم والكلمات', color: '#7c6bc4', need: 56,
      desc: 'رحلة إلى محطة القمر وحديقة تنمو فيها الكلمات.', bookIds: [4, 8] },
    { id: 'desert', ico: '🏜️', name: 'صحراء سفينة الرمال', color: '#e85d3f', need: 80,
      desc: 'رواية كاملة وسفينة مدفونة في الرمال وكنز علي بابا.', bookIds: [1, 10, 16] }
  ];
  function zoneUnlocked(z) { return points() >= z.need; }

  /* ---------- choose-your-path stories (original, branching) ---------- */
  var PATH_STORIES = [
    {
      id: 'seed', ico: '🌟', title: 'لينو وبذرة النجمة', age: '٤–٨ سنوات',
      intro: 'بذرة صغيرة سقطت من السماء… وأنت تقرر أين تزرعها لينو.',
      start: 'a1',
      nodes: {
        a1: { t: 'في ليلة صافية، وجدت لينو بذرة ذهبية تلمع على عتبة بيتها. همست البذرة: «ازرعيني قبل أن يطلع القمر، وسأهديك نورًا لا ينطفئ». أين تزرعها لينو؟',
          c: [['في حديقة البيت بين الورد 🌹', 'a2'], ['على سطح البيت قرب النجوم ✨', 'a3'], ['في جيب جاكيتها الوردي لترافقها 💗', 'a4']] },
        a2: { t: 'زرعت لينو البذرة في الحديقة وسقتها بكوب ماء صغير. اهتزت التربة وخرج برعم يلمع كأنه يضحك. لكن قط الجيران «مشمس» اقترب يشمّ البرعم بفضول. ماذا تفعل لينو؟',
          c: [['تضع حول البرعم سورًا من الحصى الملوّن 🪨', 'a5'], ['تدعو مشمس ليكون حارس البرعم 🐱', 'a6']] },
        a3: { t: 'على السطح، كانت البذرة أقرب إلى أخواتها النجوم. نبتت ساق فضية طويلة تتسلق نحو السماء، وظهرت عليها درجات صغيرة كالسلم. هل تصعد لينو؟',
          c: [['تصعد الدرجات بحذر خطوة خطوة 🪜', 'a7'], ['تنادي أمها لتشاهد معها أولًا 👩‍👧', 'a8']] },
        a4: { t: 'في الجيب الدافئ، نامت البذرة وحلمت. وفي الصباح وجدت لينو جيبها يلمع، وكلما مشت تركت خلفها خطوات من نور صغير. إلى أين تمشي أولًا؟',
          c: [['إلى المدرسة لتري صديقاتها النور 🏫', 'a9'], ['إلى الحديقة لتزرع النور في الأرض 🌻', 'a2']] },
        a5: { t: 'كبر البرعم داخل سور الحصى وصار شجرة صغيرة أوراقها نجوم. كل مساء يجلس أطفال الحي تحتها ويقرأون القصص على نورها. وفي أول ليلة قمر كامل، أهدت الشجرة لينو ثمرة ذهبية واحدة.',
          end: 'نهاية شجرة النجوم 🌳⭐' },
        a6: { t: 'صار مشمس حارسًا وفيًّا ينام بجانب البرعم كل ليلة. كبرت الشجرة، وصارت أوراقها تهمس بقصص النجوم، ومشمس يطارد ظلال النور وهو يضحك. صارت حديقة لينو أشهر حديقة في الحي!',
          end: 'نهاية الحارس مشمس 🐱⭐' },
        a7: { t: 'صعدت لينو حتى لمست سحابة ناعمة. هناك وجدت نجمة صغيرة تائهة تبكي لأنها أضاعت طريقها. أعطتها لينو من نور البذرة، فدلّتها النجمة على مكانها بين أخواتها، ورجعت لينو إلى سطحها تحمل غبار نجوم في شعرها.',
          end: 'نهاية صديقة النجوم ✨' },
        a8: { t: 'جاءت أم لينو بكوبي كاكاو دافئ، وجلستا معًا تشاهدان الساق الفضية تكبر. أزهرت في أعلاها زهرة قمرية تفتح كل ليلة وتغلق عند الفجر. صارت جلسة السطح موعدهما المفضل كل مساء.',
          end: 'نهاية زهرة القمر 🌙' },
        a9: { t: 'في المدرسة، رسمت خطوات لينو النورانية طريقًا لامعًا في الساحة. فرح الأطفال ولعبوا لعبة «اتبع النور»، وقررت المعلمة أن تزرع كل طفلة بذرة أمنية في حديقة المدرسة. ومن يومها صارت المدرسة تلمع من بعيد.',
          end: 'نهاية طريق النور 🏫⭐' }
      }
    },
    {
      id: 'library', ico: '🗝️', title: 'مفتاح المكتبة الصامتة', age: '٦–١٠ سنوات',
      intro: 'مكتبة لا تتكلم إلا همسًا… ومفتاح يختار صاحبه.',
      start: 'b1',
      nodes: {
        b1: { t: 'وجد سامي مفتاحًا نحاسيًا داخل كتاب قديم، وعليه ورقة: «للمكتبة الصامتة، بعد غروب الشمس». في المساء وقف أمام باب المكتبة الكبير. ماذا يفعل؟',
          c: [['يطرق الباب ثلاث طرقات مهذبة 🚪', 'b2'], ['يدير المفتاح بهدوء ويدخل 🔑', 'b3'], ['ينتظر ويراقب من النافذة أولًا 🪟', 'b4']] },
        b2: { t: 'فتح الباب وحده! وهمست الرفوف: «أخيرًا زائر يطرق بأدب». تقدّم كتاب طائر بجناحين من ورق وقال: «اختر رفًّا واحدًا الليلة: رف البحر أم رف الغابة؟»',
          c: [['رف البحر 🌊', 'b5'], ['رف الغابة 🌲', 'b6']] },
        b3: { t: 'دخل سامي على أطراف أصابعه. كانت الكتب نائمة وتتنفس بهدوء، وفوق كل كتاب حلم صغير يطفو كفقاعة. فقاعة ذهبية اقتربت منه وفيها سفينة. هل يلمسها؟',
          c: [['يلمس الفقاعة بإصبعه 🫧', 'b5'], ['يترك الأحلام نائمة ويقرأ على ضوء القمر 🌙', 'b7']] },
        b4: { t: 'من النافذة رأى سامي الكتب ترقص رقصة بطيئة على موسيقى لا تُسمع. لاحظته أمينة المكتبة العجوز وابتسمت: «من يراقب بصبر يرى ما لا يراه المستعجل. ادخل». وسألته: «ما أول كتاب ستفتحه؟»',
          c: [['كتاب الخرائط القديمة 🗺️', 'b8'], ['كتاب الحكايات التي لم تُكتب بعد ✍️', 'b7']] },
        b5: { t: 'ابتلعته موجة من ورق! وجد سامي نفسه قبطان سفينة من صفحات، والبحر حبر أزرق، والسمك حروف تسبح. طلب منه الحرف «س» أن يساعده ليصل إلى كلمة «سلام» في آخر الصفحة.',
          c: [['يبحر بالسفينة حتى كلمة سلام ⛵', 'b9'], ['يقفز مع الحروف ويسبح معها 🏊', 'b10']] },
        b6: { t: 'في رف الغابة، نمت الأشجار من بين الصفحات، وخرج ثعلب صغير يرتدي نظارة: «ضاعت نهاية حكايتي! هل تساعدني أكتبها؟»',
          c: [['يكتب نهاية سعيدة للثعلب 🦊', 'b11'], ['يسأل الثعلب ماذا يتمنى أولًا 💭', 'b12']] },
        b7: { t: 'قرأ سامي حتى امتلأ قلبه بالحكايات. عند الفجر، أعطته أمينة المكتبة بطاقة عضوية ذهبية: «أنت الآن حارس الهمس». ومن يومها، كلما فتح كتابًا سمع صوت صفحاته يرحب به.',
          end: 'نهاية حارس الهمس 📚' },
        b8: { t: 'في كتاب الخرائط وجد سامي خريطة لحيّه، وعليها علامة X فوق بيته! تحتها مكتوب: «الكنز: وقت تقضيه مع من تحب». رجع إلى البيت وقرأ لأخته الصغيرة حتى نامت، وفهم أن الخريطة كانت صادقة.',
          end: 'نهاية كنز الخريطة 🗺️💛' },
        b9: { t: 'وصلت السفينة إلى كلمة «سلام» فهدأ البحر وابتسمت الحروف. عاد سامي إلى المكتبة وجيبه مليء برذاذ حبر يلمع، وكتب في دفتره: «اليوم أبحرت في كتاب».',
          end: 'نهاية قبطان الصفحات ⛵' },
        b10: { t: 'سبح سامي مع الحروف وتعلم لغة السمك الحرفي: كل حرف له صوت وضحكة. حين استيقظ على كرسي المكتبة، وجد على يده حرف «س» صغيرًا يلمع ثم اختفى، لكنه ظل يسمع ضحكات الحروف كلما قرأ.',
          end: 'نهاية صديق الحروف 🔤' },
        b11: { t: 'كتب سامي للثعلب نهاية يفتح فيها مكتبة صغيرة للحيوانات. رقص الثعلب فرحًا وأهداه ريشة تكتب وحدها ما يفكر فيه. صار سامي يكتب حكاية جديدة كل أسبوع.',
          end: 'نهاية ريشة الحكايات 🪶' },
        b12: { t: 'قال الثعلب: «أتمنى صديقًا يقرأ معي». فجلس سامي وقرأ معه حتى طلع الصباح. صارت نهاية الحكاية أجمل مما تخيل، لأنها لم تُكتب… بل عيشت.',
          end: 'نهاية صديق القراءة 🦊📖' }
      }
    },
    {
      id: 'cloudtrain', ico: '🚂', title: 'قطار الغيوم إلى قرية الألوان', age: '٥–٩ سنوات',
      intro: 'قطار يمشي على الغيوم، وقرية فقدت ألوانها… والقرار لك.',
      start: 'c1',
      nodes: {
        c1: { t: 'في صباح ضبابي، توقف قطار صغير مصنوع من الغيوم أمام بيت نور. قال السائق، وهو عصفور بقبعة: «قرية الألوان فقدت ألوانها! هل تأتين معنا؟» ماذا تأخذ نور معها؟',
          c: [['علبة ألوانها الكبيرة 🎨', 'c2'], ['مزمارها الصغير 🎵', 'c3'], ['كيس بذور الورد 🌹', 'c4']] },
        c2: { t: 'وصلت نور إلى قرية رمادية حزينة: البيوت رمادية والشجر رمادي حتى القطط! مدّت علبة ألوانها، لكن الألوان خافت أن تخرج. كيف تشجعها؟',
          c: [['ترسم أولًا قلبًا أحمر كبيرًا على الحائط ❤️', 'c5'], ['توزع الألوان على أطفال القرية ليرسم كلٌّ بيته 🏠', 'c6']] },
        c3: { t: 'عزفت نور على المزمار لحنًا مرحًا، فبدأت الغيوم ترقص، وكل نغمة صارت قطرة لون تنزل على القرية. لكن اللحن يحتاج نهاية. أي نهاية تختار؟',
          c: [['نهاية سريعة فرحة كالضحك 😄', 'c7'], ['نهاية هادئة كأغنية قبل النوم 🌙', 'c8']] },
        c4: { t: 'زرعت نور بذور الورد في ساحة القرية وسقاها أهل القرية معًا. نبتت أول وردة… لكنها كانت رمادية! قالت عجوز القرية: «الورد يحتاج شيئًا آخر غير الماء». ما هو؟',
          c: [['يحتاج أن نغني له 🎶', 'c3'], ['يحتاج ضوء الشمس، فلنزح الغيمة الكبيرة ☀️', 'c9']] },
        c5: { t: 'حين رأت الألوان القلب الأحمر، خرجت واحدًا بعد الآخر وقفزت على البيوت والشجر والقطط. صارت القرية لوحة تمشي وتضحك، وعيّنها أهلها «رسامة القرية الأولى».',
          end: 'نهاية القلب الأحمر ❤️🎨' },
        c6: { t: 'رسم كل طفل بيته بلونه المفضل: بيت أزرق وبيت وردي وبيت أخضر كالتفاح. لم تعد القرية كما كانت، بل صارت أجمل، لأن كل بيت صار يشبه صاحبه.',
          end: 'نهاية بيوت الأطفال 🏠🌈' },
        c7: { t: 'انفجرت النغمات ألعابًا نارية من الألوان فوق القرية! رقص الجميع في الساحة، وصار مهرجان الألوان يُقام كل سنة، ونور تعزف أول لحن فيه.',
          end: 'نهاية مهرجان الألوان 🎉' },
        c8: { t: 'نزلت الألوان بهدوء كحلم جميل، وتلونت القرية بألوان الغروب الدافئة. نام الأطفال تلك الليلة وهم يبتسمون، وحلم كلٌّ منهم بلونه المفضل.',
          end: 'نهاية ألوان الغروب 🌇' },
        c9: { t: 'تعاون أهل القرية ونفخوا معًا حتى أزاحوا الغيمة الكبيرة، فانهمر ضوء الشمس وتلون الورد أحمر وورديًا وأصفر، وتبعه كل شيء في القرية. فهمت نور أن بعض الألوان تحتاج نورًا… وبعضها يحتاج أصدقاء.',
          end: 'نهاية ورد الشمس 🌹☀️' }
      }
    }
  ];

  /* ---------- section skeleton (light; games build on demand) ---------- */
  var root = null, panel = null, panelBody = null, panelTitle = null;
  var AGE_LABELS = { '3-5': '٣–٥ سنوات', '6-8': '٦–٨ سنوات', '9-12': '٩–١٢ سنة' };
  var GAMES = [
    { id: 'puzzle', ico: '🧩', title: 'تركيب صورة القصة', desc: 'ركّب غلاف قصة من قطع مخلوطة. المس قطعتين لتبديل مكانيهما.' },
    { id: 'order', ico: '🎬', title: 'رتّب أحداث القصة', desc: 'انظر إلى صور القصة والمسها بالترتيب الصحيح من البداية للنهاية.' },
    { id: 'words', ico: '🔤', title: 'كوّن الكلمة', desc: 'رتّب الحروف العربية لتكوّن الكلمة التي تدل عليها الصورة.' },
    { id: 'maze', ico: '🌀', title: 'متاهة لينو', desc: 'ساعد لينو تصل إلى النجمة. استخدم الأسهم الكبيرة أو مرّر بإصبعك.' },
    { id: 'diff', ico: '🔍', title: 'إيجاد الاختلافات', desc: 'صورتان متشابهتان… لكن في الثانية أشياء جديدة! المس كل اختلاف تجده.' }
  ];

  function buildSection() {
    if (document.getElementById('lino-games')) return;
    root = document.createElement('section');
    root.className = 'sec lg-sec';
    root.id = 'lino-games';
    root.setAttribute('aria-label', 'مغامرات وألعاب لينو');
    root.innerHTML =
      '<div class="lg-head"><h2><span class="bar"></span>🗺️ خريطة مغامرات لينو</h2>' +
      '<span class="lg-score" id="lgScore"></span></div>' +
      '<p class="lg-lead">اقرأ القصص وأنجز المهام والعب لتجمع نقاط المغامرة وتفتح مناطق جديدة في عالم لينو. لا وقت يضغط عليك، ولا خسارة هنا — فقط محاولات ونجوم ⭐</p>' +
      '<div class="lg-progress" aria-hidden="true"><i id="lgProgressBar"></i></div>' +
      '<div class="lg-toolbar" role="group" aria-label="اختر عمرك">' +
        '<strong>عمري:</strong><span class="lg-age" id="lgAge"></span>' +
        '<button type="button" class="lg-btn" id="lgMute" aria-pressed="false"></button>' +
      '</div>' +
      '<div class="lg-map" id="lgMap"></div>' +
      '<h3 class="lg-sub">📖 اختر طريقك — قصص أنت بطل قراراتها</h3>' +
      '<p class="lg-lead">كل قرار يغيّر الحكاية، ولكل قصة نهايات مختلفة. جرّب طرقًا جديدة لتجمع كل النهايات!</p>' +
      '<div class="lg-cards" id="lgPathCards"></div>' +
      '<h3 class="lg-sub">🎮 ألعاب لينو</h3>' +
      '<p class="lg-lead">خمس ألعاب تتدرج مع عمرك. العب على مهلك، وكل فوز يكسبك نجومًا.</p>' +
      '<div class="lg-cards" id="lgGameCards"></div>' +
      '<div class="lg-panel" id="lgPanel" hidden>' +
        '<div class="lg-panel-head"><h3 id="lgPanelTitle"></h3>' +
        '<button type="button" class="lg-btn" id="lgPanelClose">✖ إغلاق</button></div>' +
        '<div id="lgPanelBody"></div>' +
      '</div>';
    var play = document.getElementById('play');
    var footer = document.querySelector('footer');
    if (play && play.parentNode) play.parentNode.insertBefore(root, play.nextSibling);
    else if (footer && footer.parentNode) footer.parentNode.insertBefore(root, footer);
    else (document.querySelector('main') || document.body).appendChild(root);

    panel = $('#lgPanel', root); panelBody = $('#lgPanelBody', root); panelTitle = $('#lgPanelTitle', root);
    $('#lgPanelClose', root).addEventListener('click', closePanel);

    var ageBox = $('#lgAge', root);
    Object.keys(AGE_LABELS).forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lg-btn'; b.textContent = AGE_LABELS[k];
      b.setAttribute('aria-pressed', progress.age === k ? 'true' : 'false');
      b.addEventListener('click', function () {
        progress.age = k; save(); sound('tap');
        ageBox.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        toast('أهلاً ببطل ' + AGE_LABELS[k] + ' 🌈 ستتدرج الألعاب على مقاسك');
      });
      ageBox.appendChild(b);
    });
    var mute = $('#lgMute', root);
    function paintMute() {
      mute.textContent = progress.muted ? '🔇 الصوت مكتوم' : '🔊 الصوت يعمل';
      mute.setAttribute('aria-pressed', progress.muted ? 'true' : 'false');
    }
    mute.addEventListener('click', function () { progress.muted = !progress.muted; save(); paintMute(); if (!progress.muted) sound('good'); });
    paintMute();

    renderPathCards();
    renderGameCards();
    refreshMap();
  }

  function refreshMap() {
    if (!root) return;
    var pts = points();
    var score = $('#lgScore', root);
    if (score) score.textContent = '⭐ نقاط المغامرة: ' + arNum(pts) + ' — قصص قرأتها: ' + arNum(count(progress.read)) +
      ' — نهايات جمعتها: ' + arNum(count(progress.endings));
    var bar = $('#lgProgressBar', root);
    if (bar) bar.style.width = Math.min(100, Math.round(pts / 80 * 100)) + '%';
    var map = $('#lgMap', root);
    if (!map) return;
    map.innerHTML = ZONES.map(function (z) {
      var open = zoneUnlocked(z);
      var missions = z.bookIds.map(function (id) {
        var b = bookById(id);
        if (!b) return '';
        var done = !!progress.missions[id];
        var cover = b.cover ? '<img src="' + esc(b.cover) + '" alt="" loading="lazy">' : '<img alt="" aria-hidden="true">';
        return '<div class="lg-mission">' + cover + '<div><div class="lg-m-title">' + esc(b.title) + '</div>' +
          '<div class="lg-m-state">' + (done ? '✔ مهمة منجزة — أحسنت!' : 'مهمة: افتح القصة واقرأها أو اسمعها') + '</div>' +
          '<div class="lg-m-actions">' +
            '<button type="button" class="lg-btn lg-btn-primary" data-lg-read="' + id + '"' + (open ? '' : ' disabled') + '>📖 افتح القصة</button>' +
            '<button type="button" class="lg-btn" data-lg-listen="' + id + '"' + (open ? '' : ' disabled') + '>🎧 اسمعها</button>' +
          '</div></div></div>';
      }).join('');
      return '<article class="lg-zone' + (open ? '' : ' lg-zone-locked') + '" style="--lg-zone:' + z.color + '">' +
        '<div class="lg-zone-ico" aria-hidden="true">' + z.ico + '</div><h3>' + esc(z.name) + '</h3>' +
        '<p>' + esc(z.desc) + '</p>' +
        (open ? '' : '<span class="lg-lock">🔒 تُفتح عند ' + arNum(z.need) + ' نقطة — عندك الآن ' + arNum(pts) + '</span>') +
        missions + '</article>';
    }).join('');
    map.querySelectorAll('[data-lg-read]').forEach(function (btn) {
      btn.addEventListener('click', function () { startMission(Number(btn.dataset.lgRead), 'read'); });
    });
    map.querySelectorAll('[data-lg-listen]').forEach(function (btn) {
      btn.addEventListener('click', function () { startMission(Number(btn.dataset.lgListen), 'listen'); });
    });
    renderPathCards(); /* ending counters may have changed */
  }

  function startMission(id, how) {
    var b = bookById(id);
    if (!b) return;
    sound('tap');
    var firstTime = !progress.missions[id];
    progress.read[id] = true;
    progress.missions[id] = true;
    save();
    if (how === 'listen' && typeof window.playBook === 'function') window.playBook(b);
    else if (typeof window.openBook === 'function') window.openBook(b);
    else toast('افتح «' + b.title + '» من المكتبة 📚');
    if (firstTime) giveAward('lg-mission-' + id, 2, 'مهمة «' + b.title + '»');
    else refreshMap();
  }

  /* Notice books opened elsewhere on the page too (wrap, never replace behaviour). */
  function watchOpenBook() {
    ['openBook', 'playBook'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__lgWrapped) return;
      var wrapped = function (book) {
        try {
          if (book && book.id != null && !progress.read[book.id]) {
            progress.read[book.id] = true; save(); refreshMap();
          }
        } catch (e) { /* never break reading */ }
        return orig.apply(this, arguments);
      };
      wrapped.__lgWrapped = true;
      window[name] = wrapped;
    });
  }

  /* ---------- panel ---------- */
  function openPanel(title) {
    panelTitle.textContent = title;
    panel.hidden = false;
    panelBody.innerHTML = '';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return panelBody;
  }
  function closePanel() { panel.hidden = true; panelBody.innerHTML = ''; }
  function celebrate(box) {
    var burst = document.createElement('div');
    burst.className = 'lg-burst'; burst.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 22; i++) {
      var s = document.createElement('span');
      s.textContent = ['⭐', '🎉', '💛', '✨'][i % 4];
      s.style.left = (Math.random() * 96) + '%';
      s.style.animationDelay = (Math.random() * 0.7) + 's';
      burst.appendChild(s);
    }
    box.appendChild(burst);
    setTimeout(function () { burst.remove(); }, 3400);
  }
  function winGame(gameId, awardKey, pts, label, box, statusEl, msg) {
    progress.games[gameId] = (progress.games[gameId] || 0) + 1;
    save();
    sound('win');
    if (statusEl) { statusEl.textContent = msg; statusEl.classList.add('lg-status-win'); }
    if (box) celebrate(box);
    giveAward(awardKey, pts, label);
  }
  function statusBox(box, text) {
    var d = document.createElement('div');
    d.className = 'lg-status'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
    d.textContent = text; box.appendChild(d); return d;
  }
  function bookPicker(box, label, filterFn, onPick) {
    var row = document.createElement('div'); row.className = 'lg-row';
    var lab = document.createElement('label'); lab.textContent = label; lab.style.fontWeight = '900';
    var sel = document.createElement('select'); sel.className = 'lg-select';
    var list = books().filter(filterFn);
    list.forEach(function (b) {
      var o = document.createElement('option'); o.value = b.id; o.textContent = b.title; sel.appendChild(o);
    });
    if (list.length) sel.value = list[Math.floor(Math.random() * list.length)].id;
    sel.addEventListener('change', function () { onPick(bookById(sel.value)); });
    row.appendChild(lab); row.appendChild(sel); box.appendChild(row);
    return { sel: sel, current: function () { return bookById(sel.value); } };
  }
  function ageBooks(withCover) {
    var range = { '3-5': [3, 5], '6-8': [6, 8], '9-12': [9, 12] }[progress.age];
    var list = books().filter(function (b) {
      if (withCover && !b.cover) return false;
      return b.ageMin <= range[1] && b.ageMax >= range[0];
    });
    return list.length ? list : books().filter(function (b) { return !withCover || b.cover; });
  }

  /* ---------- choose-your-path player ---------- */
  function endingsOf(story) {
    return Object.keys(story.nodes).filter(function (k) { return story.nodes[k].end; });
  }
  function renderPathCards() {
    var box = root && $('#lgPathCards', root);
    if (!box) return;
    box.innerHTML = PATH_STORIES.map(function (s) {
      var total = endingsOf(s).length;
      var found = endingsOf(s).filter(function (k) { return progress.endings[s.id + ':' + k]; }).length;
      return '<article class="lg-card"><div class="lg-card-ico" aria-hidden="true">' + s.ico + '</div>' +
        '<h3>' + esc(s.title) + '</h3><p>' + esc(s.intro) + '</p>' +
        '<div class="lg-meta">العمر: ' + esc(s.age) + ' — جمعت ' + arNum(found) + ' من ' + arNum(total) + ' نهايات</div>' +
        '<button type="button" class="lg-btn lg-btn-primary" data-lg-path="' + s.id + '">▶ ابدأ المغامرة</button></article>';
    }).join('');
    box.querySelectorAll('[data-lg-path]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var story = PATH_STORIES.filter(function (s) { return s.id === btn.dataset.lgPath; })[0];
        if (story) playPath(story);
      });
    });
  }
  function playPath(story) {
    var box = openPanel(story.ico + ' ' + story.title);
    var trail = [];
    function render(nodeId) {
      var node = story.nodes[nodeId];
      if (!node) return;
      box.innerHTML = '';
      var dots = document.createElement('div'); dots.className = 'lg-dots'; dots.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < Math.max(trail.length + 1, 1); i++) {
        var d = document.createElement('span'); d.className = 'lg-dot lg-on'; dots.appendChild(d);
      }
      box.appendChild(dots);
      var text = document.createElement('div'); text.className = 'lg-story-text'; text.textContent = node.t;
      box.appendChild(text);
      if (node.end) {
        var key = story.id + ':' + nodeId;
        var isNew = !progress.endings[key];
        progress.endings[key] = true; save();
        var end = document.createElement('div'); end.className = 'lg-ending';
        var found = endingsOf(story).filter(function (k) { return progress.endings[story.id + ':' + k]; }).length;
        end.innerHTML = '<h3>🏁 ' + esc(node.end) + '</h3><p style="font-weight:800;margin:6px 0 0">' +
          (isNew ? 'نهاية جديدة في مجموعتك! ' : 'وصلت لهذه النهاية من قبل، وما زالت جميلة. ') +
          'جمعت ' + arNum(found) + ' من ' + arNum(endingsOf(story).length) + ' نهايات لهذه القصة.</p>';
        box.appendChild(end);
        sound('win'); celebrate(panel);
        giveAward('lg-ending-' + key, 3, 'نهاية «' + node.end + '»');
        var row = document.createElement('div'); row.className = 'lg-row';
        row.innerHTML = '<button type="button" class="lg-btn lg-btn-primary" data-act="again">🔀 جرّب طريقًا آخر</button>' +
          (trail.length ? '<button type="button" class="lg-btn" data-act="back">↩ ارجع خطوة</button>' : '');
        box.appendChild(row);
        row.querySelector('[data-act="again"]').addEventListener('click', function () { trail = []; render(story.start); });
        var back = row.querySelector('[data-act="back"]');
        if (back) back.addEventListener('click', function () { render(trail.pop()); });
        return;
      }
      var choices = document.createElement('div'); choices.className = 'lg-choices';
      node.c.forEach(function (choice) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'lg-btn lg-choice'; b.textContent = choice[0];
        b.addEventListener('click', function () { sound('tap'); trail.push(nodeId); render(choice[1]); });
        choices.appendChild(b);
      });
      box.appendChild(choices);
      if (trail.length) {
        var row2 = document.createElement('div'); row2.className = 'lg-row';
        row2.innerHTML = '<button type="button" class="lg-btn">↩ ارجع خطوة</button>' +
          '<button type="button" class="lg-btn">🔀 ابدأ من الأول</button>';
        var btns = row2.querySelectorAll('button');
        btns[0].addEventListener('click', function () { render(trail.pop()); });
        btns[1].addEventListener('click', function () { trail = []; render(story.start); });
        box.appendChild(row2);
      }
    }
    render(story.start);
  }

  /* ---------- games (built lazily on open) ---------- */
  function renderGameCards() {
    var box = $('#lgGameCards', root);
    box.innerHTML = GAMES.map(function (g) {
      var wins = progress.games[g.id] || 0;
      return '<article class="lg-card"><div class="lg-card-ico" aria-hidden="true">' + g.ico + '</div>' +
        '<h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p>' +
        '<div class="lg-meta">' + (wins ? 'فزت بها ' + arNum(wins) + ' مرة 🏆' : 'لم تلعبها بعد — جرّبها!') + '</div>' +
        '<button type="button" class="lg-btn lg-btn-primary" data-lg-game="' + g.id + '">▶ العب الآن</button></article>';
    }).join('');
    box.querySelectorAll('[data-lg-game]').forEach(function (btn) {
      btn.addEventListener('click', function () { openGame(btn.dataset.lgGame); });
    });
  }
  function openGame(id) {
    sound('tap');
    var g = GAMES.filter(function (x) { return x.id === id; })[0];
    var box = openPanel(g.ico + ' ' + g.title + ' — ' + AGE_LABELS[progress.age]);
    ({ puzzle: gamePuzzle, order: gameOrder, words: gameWords, maze: gameMaze, diff: gameDiff })[id](box);
  }
  function againRow(box, fn, label) {
    var row = document.createElement('div'); row.className = 'lg-row';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lg-btn lg-btn-primary'; b.textContent = label || '🔀 العب من جديد';
    b.addEventListener('click', fn); row.appendChild(b); box.appendChild(row); return b;
  }

  /* 1) Puzzle from real book covers. Tap two tiles to swap (no drag needed). */
  function gamePuzzle(box) {
    var n = progress.age === '3-5' ? 2 : progress.age === '6-8' ? 3 : 4;
    var picker = bookPicker(box, 'اختر قصة:', function (b) { return !!b.cover; }, function (b) { start(b); });
    var status = statusBox(box, '');
    var grid = document.createElement('div'); grid.className = 'lg-puzzle';
    grid.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
    box.appendChild(grid);
    var preview = document.createElement('img'); preview.className = 'lg-preview'; preview.alt = 'الصورة الكاملة للمساعدة';
    preview.hidden = true; box.appendChild(preview);
    var row = document.createElement('div'); row.className = 'lg-row';
    row.innerHTML = '<button type="button" class="lg-btn" data-a="peek">👀 أرني الصورة</button>' +
      '<button type="button" class="lg-btn" data-a="shuffle">🔀 اخلط من جديد</button>';
    box.appendChild(row);
    var tiles = [], picked = -1, moves = 0, book = null, won = false;
    function paint() {
      grid.innerHTML = '';
      tiles.forEach(function (home, pos) {
        var r = Math.floor(home / n), c = home % n;
        var t = document.createElement('button');
        t.type = 'button'; t.className = 'lg-tile' + (pos === picked ? ' lg-picked' : '');
        t.style.backgroundImage = 'url("' + book.cover + '")';
        t.style.backgroundSize = (n * 100) + '% ' + (n * 100) + '%';
        t.style.backgroundPosition = (n === 1 ? 0 : c / (n - 1) * 100) + '% ' + (r / (n - 1) * 100) + '%';
        t.setAttribute('aria-label', 'قطعة ' + arNum(pos + 1));
        t.addEventListener('click', function () { tap(pos); });
        grid.appendChild(t);
      });
    }
    function tap(pos) {
      if (won) return;
      if (picked === -1) { picked = pos; sound('tap'); paint(); return; }
      if (picked === pos) { picked = -1; paint(); return; }
      var tmp = tiles[picked]; tiles[picked] = tiles[pos]; tiles[pos] = tmp;
      picked = -1; moves++; sound('tap'); paint();
      if (tiles.every(function (v, i) { return v === i; })) {
        won = true; preview.hidden = false;
        winGame('puzzle', 'lg-puzzle-' + book.id + '-' + progress.age, 3, 'تركيب صورة «' + book.title + '»',
          panel, status, '🎉 ركّبت الصورة كاملة في ' + arNum(moves) + ' حركة! هذه قصة «' + book.title + '».');
        renderGameCards();
      } else {
        status.textContent = 'حركاتك: ' + arNum(moves) + ' — أكمل على مهلك، أنت تقترب 🧩';
      }
    }
    function start(b) {
      book = b || picker.current(); if (!book) return;
      won = false; moves = 0; picked = -1; preview.hidden = true; preview.src = book.cover;
      do { tiles = shuffle(Array.from({ length: n * n }, function (_, i) { return i; })); }
      while (tiles.every(function (v, i) { return v === i; }));
      status.textContent = 'ركّب غلاف «' + book.title + '» (' + arNum(n) + '×' + arNum(n) + '). المس قطعة ثم القطعة التي تريد تبديلها معها.';
      status.classList.remove('lg-status-win');
      paint();
    }
    row.querySelector('[data-a="peek"]').addEventListener('click', function () {
      preview.hidden = !preview.hidden; sound('tap');
      this.textContent = preview.hidden ? '👀 أرني الصورة' : '🙈 أخفِ الصورة';
    });
    row.querySelector('[data-a="shuffle"]').addEventListener('click', function () { start(book); });
    start(picker.current());
  }

  /* 2) Order the story events using the book's real page images. */
  function gameOrder(box) {
    var want = progress.age === '3-5' ? 3 : progress.age === '6-8' ? 4 : 6;
    var usable = function (b) { return b.id !== 15 && Array.isArray(b.imgs) && b.imgs.length >= 3; };
    var picker = bookPicker(box, 'اختر قصة:', usable, function (b) { start(b); });
    var status = statusBox(box, '');
    var grid = document.createElement('div'); grid.className = 'lg-order'; box.appendChild(grid);
    var next = 0, total = 0, book = null;
    function start(b) {
      book = b || picker.current(); if (!book) return;
      total = Math.min(want, book.imgs.length); next = 0;
      status.classList.remove('lg-status-win');
      status.textContent = 'هذه صور من «' + book.title + '». المس الصورة الأولى في القصة، ثم الثانية، وهكذا حتى النهاية 🎬';
      var order = shuffle(Array.from({ length: total }, function (_, i) { return i; }));
      if (order.every(function (v, i) { return v === i; })) order.reverse();
      grid.innerHTML = '';
      order.forEach(function (pageIdx) {
        var card = document.createElement('button');
        card.type = 'button'; card.className = 'lg-order-card';
        card.innerHTML = '<img src="' + esc(book.imgs[pageIdx]) + '" alt="مشهد من القصة" loading="lazy">' +
          '<span class="lg-badge"></span>';
        card.addEventListener('click', function () {
          if (card.classList.contains('lg-done')) return;
          if (pageIdx === next) {
            next++; sound('good');
            card.classList.add('lg-done', 'lg-pop');
            card.querySelector('.lg-badge').textContent = arNum(next);
            if (next === total) {
              winGame('order', 'lg-order-' + book.id + '-' + progress.age, 3, 'ترتيب أحداث «' + book.title + '»',
                panel, status, '🎉 رتّبت أحداث «' + book.title + '» كلها صح! تحب تقرأها كاملة؟ افتحها من الخريطة أو المكتبة 📖');
              renderGameCards();
            } else status.textContent = 'أحسنت! وجدت المشهد رقم ' + arNum(next) + '. أين المشهد التالي؟ 👀';
          } else {
            sound('soft');
            card.classList.remove('lg-shake'); void card.offsetWidth; card.classList.add('lg-shake');
            status.textContent = 'قريب! هذا المشهد يأتي لاحقًا في الحكاية. جرّب صورة أخرى 💪';
          }
        });
        grid.appendChild(card);
      });
    }
    againRow(box, function () { start(book); }, '🔀 اخلط الصور من جديد');
    start(picker.current());
  }

  /* 3) Build Arabic words from shuffled letters. */
  var WORDS = {
    '3-5': [
      { w: 'قمر', ico: '🌙', hint: 'يضيء السماء في الليل' }, { w: 'باب', ico: '🚪', hint: 'نفتحه لندخل البيت' },
      { w: 'بحر', ico: '🌊', hint: 'ماء كبير تبحر فيه السفن' }, { w: 'ورد', ico: '🌹', hint: 'زهرة حمراء جميلة' },
      { w: 'شمس', ico: '☀️', hint: 'تشرق كل صباح وتدفئنا' }, { w: 'قطة', ico: '🐱', hint: 'تقول: مياو!' }
    ],
    '6-8': [
      { w: 'مكتبة', ico: '📚', hint: 'بيت الكتب والقصص' }, { w: 'سفينة', ico: '⛵', hint: 'تسافر فوق الماء' },
      { w: 'حديقة', ico: '🌻', hint: 'فيها شجر وورد ولعب' }, { w: 'صديق', ico: '🤝', hint: 'يلعب معك ويقف بجانبك' },
      { w: 'خريطة', ico: '🗺️', hint: 'تدلّنا على الطريق والكنز' }, { w: 'نجمة', ico: '⭐', hint: 'تلمع في سماء الليل' }
    ],
    '9-12': [
      { w: 'مغامرة', ico: '🧭', hint: 'رحلة مليئة بالمفاجآت' }, { w: 'مكتبات', ico: '🏛️', hint: 'أماكن كثيرة تحفظ الكتب' },
      { w: 'استكشاف', ico: '🔭', hint: 'أن نبحث ونتعرف على الجديد' }, { w: 'مرصد', ico: '🌌', hint: 'منه نراقب النجوم والكواكب' },
      { w: 'إسطرلاب', ico: '✨', hint: 'أداة قديمة لمعرفة النجوم والاتجاهات' }, { w: 'حكايات', ico: '📖', hint: 'قصص تُروى قبل النوم' }
    ]
  };
  function gameWords(box) {
    var clue = document.createElement('div'); clue.className = 'lg-word-clue'; box.appendChild(clue);
    var status = statusBox(box, '');
    var slots = document.createElement('div'); slots.className = 'lg-word-slots'; box.appendChild(slots);
    var letters = document.createElement('div'); letters.className = 'lg-letters'; box.appendChild(letters);
    var row = document.createElement('div'); row.className = 'lg-row'; row.style.justifyContent = 'center';
    row.innerHTML = '<button type="button" class="lg-btn" data-a="undo">⌫ امسح حرفًا</button>' +
      '<button type="button" class="lg-btn" data-a="hint">💡 تلميح</button>' +
      '<button type="button" class="lg-btn lg-btn-primary" data-a="next">كلمة جديدة 🔀</button>';
    box.appendChild(row);
    var item = null, built = [], usedBtns = [], solved = 0;
    function paintSlots() {
      slots.innerHTML = '';
      item.w.split('').forEach(function (_, i) {
        var s = document.createElement('span');
        s.className = 'lg-slot' + (built[i] ? ' lg-filled' : '');
        s.textContent = built[i] || '؟';
        slots.appendChild(s);
      });
    }
    function start() {
      var bank = WORDS[progress.age];
      item = bank[Math.floor(Math.random() * bank.length)];
      built = []; usedBtns = [];
      clue.textContent = item.ico;
      status.classList.remove('lg-status-win');
      status.textContent = 'كوّن الكلمة التي تدل عليها الصورة، حرفًا حرفًا 🔤' +
        (solved ? ' — كوّنت حتى الآن ' + arNum(solved) + ' كلمة في هذه الجولة' : '');
      letters.innerHTML = '';
      shuffle(item.w.split('').map(function (ch, i) { return { ch: ch, i: i }; })).forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'lg-letter'; b.textContent = t.ch;
        b.setAttribute('aria-label', 'حرف ' + t.ch);
        b.addEventListener('click', function () {
          if (b.disabled || built.length >= item.w.length) return;
          b.disabled = true; built.push(t.ch); usedBtns.push(b); sound('tap'); paintSlots();
          if (built.length === item.w.length) {
            if (built.join('') === item.w) {
              solved++; sound('win'); celebrate(panel);
              status.textContent = '🎉 «' + item.w + '»! كوّنتها صح. ' + item.hint + '.';
              status.classList.add('lg-status-win');
              giveAward('lg-word-' + item.w, 2, 'تكوين كلمة «' + item.w + '»');
              progress.games.words = (progress.games.words || 0) + 1; save(); renderGameCards();
            } else {
              sound('soft');
              status.textContent = 'قريب جدًا! الحروف صحيحة لكن ترتيبها مختلف. امسح حرفًا وجرّب من جديد 💪';
            }
          }
        });
        letters.appendChild(b);
      });
      paintSlots();
    }
    row.querySelector('[data-a="undo"]').addEventListener('click', function () {
      if (!built.length) return;
      built.pop(); var b = usedBtns.pop(); if (b) b.disabled = false;
      sound('tap'); paintSlots();
    });
    row.querySelector('[data-a="hint"]').addEventListener('click', function () {
      status.textContent = '💡 تلميح: ' + item.hint + ' — وتبدأ بحرف «' + item.w[0] + '»';
      sound('tap');
    });
    row.querySelector('[data-a="next"]').addEventListener('click', start);
    start();
  }

  /* 4) Maze (generated fresh each round; arrows, swipe, or keyboard). */
  function genMaze(size) {
    /* size is odd; 1 = wall, 0 = path. Iterative DFS carving. */
    var grid = [], r, c;
    for (r = 0; r < size; r++) { grid.push([]); for (c = 0; c < size; c++) grid[r].push(1); }
    var stack = [[1, 1]]; grid[1][1] = 0;
    while (stack.length) {
      var cur = stack[stack.length - 1], cr = cur[0], cc = cur[1];
      var opts = [[cr - 2, cc], [cr + 2, cc], [cr, cc - 2], [cr, cc + 2]].filter(function (p) {
        return p[0] > 0 && p[0] < size - 1 && p[1] > 0 && p[1] < size - 1 && grid[p[0]][p[1]] === 1;
      });
      if (!opts.length) { stack.pop(); continue; }
      var nxt = opts[Math.floor(Math.random() * opts.length)];
      grid[(cr + nxt[0]) / 2][(cc + nxt[1]) / 2] = 0;
      grid[nxt[0]][nxt[1]] = 0;
      stack.push(nxt);
    }
    return grid;
  }
  function gameMaze(box) {
    var size = progress.age === '3-5' ? 7 : progress.age === '6-8' ? 11 : 15;
    var status = statusBox(box, 'ساعد لينو 💗 تصل إلى النجمة ⭐. لا وقت يضغط عليك — جرّب كل الطرق!');
    var wrap = document.createElement('div'); wrap.className = 'lg-maze-wrap'; box.appendChild(wrap);
    var canvas = document.createElement('canvas'); canvas.className = 'lg-maze';
    canvas.width = 600; canvas.height = 600;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'متاهة: حرّك لينو بالأسهم أسفل المتاهة حتى تصل إلى النجمة');
    wrap.appendChild(canvas);
    var pad = document.createElement('div'); pad.className = 'lg-pad';
    pad.innerHTML =
      '<button type="button" class="lg-pad-up" data-dir="up" aria-label="لأعلى">⬆️</button>' +
      '<button type="button" class="lg-pad-left" data-dir="left" aria-label="لليسار">⬅️</button>' +
      '<button type="button" class="lg-pad-mid" data-dir="reset" aria-label="ابدأ من جديد">💗</button>' +
      '<button type="button" class="lg-pad-right" data-dir="right" aria-label="لليمين">➡️</button>' +
      '<button type="button" class="lg-pad-down" data-dir="down" aria-label="لأسفل">⬇️</button>';
    box.appendChild(pad);
    var grid, pr, pc, steps, won;
    function draw() {
      var ctx = canvas.getContext('2d'), cell = canvas.width / size, r, c;
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (r = 0; r < size; r++) for (c = 0; c < size; c++) {
        if (grid[r][c] === 1) {
          ctx.fillStyle = '#7c6bc4';
          ctx.beginPath();
          var x = c * cell, y = r * cell, rad = Math.min(10, cell / 3);
          if (ctx.roundRect) ctx.roundRect(x + 1, y + 1, cell - 2, cell - 2, rad);
          else ctx.rect(x + 1, y + 1, cell - 2, cell - 2);
          ctx.fill();
        }
      }
      ctx.font = Math.floor(cell * 0.78) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', (size - 1.5) * cell, (size - 1.5) * cell + 2);
      ctx.fillText('💗', (pc + 0.5) * cell, (pr + 0.5) * cell + 2);
    }
    function move(dr, dc) {
      if (won) return;
      var nr = pr + dr, nc = pc + dc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size || grid[nr][nc] === 1) { sound('soft'); return; }
      pr = nr; pc = nc; steps++; sound('tap'); draw();
      if (pr === size - 2 && pc === size - 2) {
        won = true;
        winGame('maze', 'lg-maze-' + progress.age + '-' + size, 3, 'حل متاهة لينو',
          panel, status, '🎉 وصلت لينو إلى النجمة في ' + arNum(steps) + ' خطوة! متاهة جديدة تنتظرك إن أحببت.');
        renderGameCards();
      }
    }
    function start() {
      grid = genMaze(size); pr = 1; pc = 1; steps = 0; won = false;
      status.classList.remove('lg-status-win');
      status.textContent = 'ساعد لينو 💗 تصل إلى النجمة ⭐. لا وقت يضغط عليك — جرّب كل الطرق!';
      draw();
    }
    var DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
    pad.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.dir === 'reset') start();
        else move(DIRS[b.dataset.dir][0], DIRS[b.dataset.dir][1]);
      });
    });
    var touch = null;
    canvas.addEventListener('pointerdown', function (e) { touch = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', function (e) {
      if (!touch) return;
      var dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
      else move(dy > 0 ? 1 : -1, 0);
    });
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', function (e) {
      var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      if (map[e.key]) { e.preventDefault(); move(DIRS[map[e.key]][0], DIRS[map[e.key]][1]); }
    });
    againRow(box, start, '🌀 متاهة جديدة');
    start();
  }

  /* 5) Spot the differences on a real cover (added elements on copy B). */
  var DIFF_SPOTS = [
    { x: 16, y: 14, ico: '⭐' }, { x: 84, y: 16, ico: '💗' }, { x: 50, y: 10, ico: '🌈' },
    { x: 14, y: 84, ico: '🦋' }, { x: 86, y: 82, ico: '🌸' }, { x: 50, y: 90, ico: '🍓' },
    { x: 88, y: 50, ico: '🎈' }
  ];
  function gameDiff(box) {
    var total = progress.age === '3-5' ? 3 : progress.age === '6-8' ? 5 : 7;
    var picker = bookPicker(box, 'اختر قصة:', function (b) { return !!b.cover; }, function (b) { start(b); });
    var status = statusBox(box, '');
    var figs = document.createElement('div'); figs.className = 'lg-diff'; box.appendChild(figs);
    var spots = [], found = {}, book = null;
    function figure(label, isCopy) {
      var fig = document.createElement('figure'); fig.className = 'lg-diff-fig';
      var stage = document.createElement('div'); stage.className = 'lg-diff-stage';
      var img = document.createElement('img'); img.src = book.cover; img.alt = 'غلاف قصة ' + book.title;
      stage.appendChild(img);
      if (isCopy) {
        spots.forEach(function (s, i) {
          var add = document.createElement('span');
          add.className = 'lg-diff-add'; add.textContent = s.ico;
          add.style.left = s.x + '%'; add.style.top = s.y + '%';
          add.style.fontSize = 'clamp(28px,7vw,44px)';
          stage.appendChild(add);
          var hit = document.createElement('span');
          hit.className = 'lg-diff-hit'; hit.textContent = '✔'; hit.hidden = true;
          hit.style.left = s.x + '%'; hit.style.top = s.y + '%';
          hit.dataset.hit = i;
          stage.appendChild(hit);
        });
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'lg-diff-btn';
        btn.setAttribute('aria-label', 'المس مكان الاختلاف في الصورة الثانية');
        btn.addEventListener('click', function (e) {
          var rect = stage.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width * 100;
          var y = (e.clientY - rect.top) / rect.height * 100;
          var best = -1, bestDist = 1e9;
          spots.forEach(function (s, i) {
            if (found[i]) return;
            var d = Math.hypot(s.x - x, (s.y - y) * 1.25);
            if (d < bestDist) { bestDist = d; best = i; }
          });
          if (best >= 0 && bestDist <= 11) {
            found[best] = true; sound('good');
            var hit = stage.querySelector('[data-hit="' + best + '"]');
            if (hit) { hit.hidden = false; hit.classList.add('lg-pop'); }
            var n = Object.keys(found).length;
            if (n === spots.length) {
              winGame('diff', 'lg-diff-' + book.id + '-' + progress.age, 3, 'إيجاد اختلافات «' + book.title + '»',
                panel, status, '🎉 وجدت الاختلافات كلها (' + arNum(spots.length) + ')! عيناك عينا محقق قصص 🔍');
              renderGameCards();
            } else status.textContent = 'وجدت واحدًا! باقي ' + arNum(spots.length - n) + ' — انظر جيدًا في الأركان 👀';
          } else {
            sound('soft');
            status.textContent = 'ليس هنا… قارن الصورتين بهدوء، الاختلافات تختبئ في الأركان غالبًا 🔍';
          }
        });
        stage.appendChild(btn);
      }
      fig.appendChild(stage);
      var cap = document.createElement('figcaption'); cap.textContent = label; fig.appendChild(cap);
      return fig;
    }
    function start(b) {
      book = b || picker.current(); if (!book) return;
      spots = shuffle(DIFF_SPOTS).slice(0, total);
      found = {};
      status.classList.remove('lg-status-win');
      status.textContent = 'في الصورة الثانية ' + arNum(total) + ' أشياء جديدة ليست في الأولى. المس كل اختلاف تجده 🔍';
      figs.innerHTML = '';
      figs.appendChild(figure('الصورة الأصلية', false));
      figs.appendChild(figure('الصورة الثانية — المس الاختلافات هنا', true));
    }
    againRow(box, function () { start(book); }, '🔀 اختلافات جديدة');
    start(picker.current());
  }

  /* ---------- init ---------- */
  function init() { watchOpenBook(); buildSection(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* Small public surface for the parent app / future phases. */
  window.LinoGames = {
    zones: ZONES, pathStories: PATH_STORIES, games: GAMES,
    points: points, refresh: refreshMap,
    progress: function () { return JSON.parse(JSON.stringify(progress)); },
    _test: { genMaze: genMaze, shuffle: shuffle, endingsOf: endingsOf }
  };
})();
