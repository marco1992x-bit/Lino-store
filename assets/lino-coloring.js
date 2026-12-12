/* Lino Story — phase 4: coloring studio ENGINE.
   Plates come from lino-coloring-pack.js: the 124-page, 8-section original
   pack ported from the main Lino store (touch coloring, save image/PDF,
   download page/section/full pack as A4 PDF).
   We deliberately do NOT auto-trace story images into fake outlines and do
   NOT present primitive shapes as finished book plates. When real plates are
   drawn, drop the files in assets/coloring/ and set each plate's src
   (SVG/PNG/WebP, clean closed black lines on white/transparent) — the studio
   picks them up with no other code change. A clearly-labelled test plate is
   included only so the tools can be tried today.
   No ads/tracking/network. Autosave is localStorage only (lino2_ keys). */
(function () {
  'use strict';
  if (window.__linoColoringInit) return;
  window.__linoColoringInit = true;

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

  /* ---------- plate manifest (24 plates; src filled in when art arrives) ----------
     level 1 = ٣–٥ سنوات (مساحات كبيرة جدًا) · 2 = ٦–٨ · 3 = ٩–١٢ (تفاصيل دقيقة)
     Full illustrator briefs live in docs/games-coloring-notes.md */
  var DEFAULT_PLATES = [
    /* level 1 — big simple areas */
    { id: 'c01', level: 1, story: 'لينو', title: 'لينو تلوّح لك', src: null,
      desc: 'لينو بشعرها الداكن المفروق من المنتصف وجاكيتها الوردي المنتفخ، تلوّح بيد وتمسك كتابًا بالأخرى.' },
    { id: 'c02', level: 1, story: 'الأرنبة رورو والجزرة العملاقة', title: 'رورو والجزرة العملاقة', src: null,
      desc: 'الأرنبة رورو بجانب جزرة أطول منها، وأصدقاؤها يشدّونها معًا.' },
    { id: 'c03', level: 1, story: 'القمر الصغير يتعلم النوم', title: 'القمر الصغير ينام', src: null,
      desc: 'قمر صغير مبتسم بعينين ناعستين فوق سحابة، وحوله نجوم كبيرة.' },
    { id: 'c04', level: 1, story: 'الأرنب والسلحفاة', title: 'الأرنب والسلحفاة صديقان', src: null,
      desc: 'الأرنب والسلحفاة يتصافحان عند خط النهاية تحت شجرة.' },
    { id: 'c05', level: 1, story: 'ليلى والذئب', title: 'ليلى في طريق الغابة', src: null,
      desc: 'ليلى بسلتها تمشي بين أشجار كبيرة وزهور، من دون الذئب — مشهد آمن للصغار.' },
    { id: 'c06', level: 1, story: 'سندريلا', title: 'حذاء سندريلا الزجاجي', src: null,
      desc: 'الحذاء الزجاجي اللامع على وسادة، وحوله نجوم وعصا الجنية الطيبة.' },
    { id: 'c07', level: 1, story: 'لينو', title: 'لينو تقرأ قبل النوم', src: null,
      desc: 'لينو في سريرها تقرأ كتابًا كبيرًا، وهلال يطل من النافذة.' },
    { id: 'c08', level: 1, story: 'قطرة ندى تسافر حول العالم', title: 'قطرة ندى تبتسم', src: null,
      desc: 'قطرة ماء بوجه مبتسم تقفز فوق ورقة شجر كبيرة.' },
    /* level 2 — medium detail */
    { id: 'c09', level: 2, story: 'علاء الدين والمصباح العجيب', title: 'علاء الدين والمصباح', src: null,
      desc: 'علاء الدين يمسك المصباح الذهبي والدخان يتصاعد منه على شكل نجوم.' },
    { id: 'c10', level: 2, story: 'سندريلا', title: 'سندريلا والعربة اليقطينية', src: null,
      desc: 'عربة اليقطين الكبيرة بخيولها وسندريلا بفستان الحفلة تنزل الدرج.' },
    { id: 'c11', level: 2, story: 'القط ذو الحذاء', title: 'القط ذو الحذاء', src: null,
      desc: 'القط بحذائه الطويل وقبعته ذات الريشة ينحني باحترام.' },
    { id: 'c12', level: 2, story: 'جاك وشجرة الفاصوليا العملاقة', title: 'جاك يتسلق الشجرة', src: null,
      desc: 'جاك يتسلق ساق الفاصوليا العملاقة بين السحب والطيور.' },
    { id: 'c13', level: 2, story: 'الأميرة النائمة', title: 'قصر الأميرة النائمة', src: null,
      desc: 'القصر بأبراجه والورود المتسلقة حوله والأميرة في النافذة.' },
    { id: 'c14', level: 2, story: 'بياض الثلج والأقزام السبعة', title: 'بيت الأقزام السبعة', src: null,
      desc: 'الكوخ الصغير في الغابة والأقزام السبعة عائدون بفوانيسهم.' },
    { id: 'c15', level: 2, story: 'سليم والخريطة التي تُرسم وحدها', title: 'سليم والخريطة العجيبة', src: null,
      desc: 'سليم يفتح خريطة كبيرة ترسم نفسها بخطوط ونجوم وبوصلة.' },
    { id: 'c16', level: 2, story: 'ليلى تردّ الأمانة', title: 'ليلى تردّ الأمانة', src: null,
      desc: 'ليلى تعيد المحفظة لصاحبتها العجوز في السوق، ووجوه مبتسمة حولهما.' },
    /* level 3 — fine detail */
    { id: 'c17', level: 3, story: 'زينة وسفينة الرمال', title: 'سفينة الرمال', src: null,
      desc: 'مقدمة السفينة الخشبية العظيمة تبرز من الكثبان، وزينة وصقرها برق في المقدمة.' },
    { id: 'c18', level: 3, story: 'زينة وسفينة الرمال', title: 'زينة وإسطرلاب الجد سالم', src: null,
      desc: 'زينة والجد سالم تحت نجوم الصحراء يقرآن الإسطرلاب قرب النخيل.' },
    { id: 'c19', level: 3, story: 'فارس ورحلة إلى محطة القمر', title: 'فارس في محطة القمر', src: null,
      desc: 'فارس ببدلة الفضاء ينظر من نافذة المحطة إلى الأرض والقمر.' },
    { id: 'c20', level: 3, story: 'الحديقة التي تنمو فيها الكلمات', title: 'حديقة الكلمات', src: null,
      desc: 'أشجار أوراقها حروف وكلمات، وطفلة تسقيها من إبريق على شكل كتاب.' },
    { id: 'c21', level: 3, story: 'سندباد ورحلة الجزيرة العجيبة', title: 'سفينة سندباد', src: null,
      desc: 'سفينة سندباد بأشرعتها المزخرفة تقترب من جزيرة عجيبة الأشجار.' },
    { id: 'c22', level: 3, story: 'علي بابا والأربعون لصًّا', title: 'باب المغارة السري', src: null,
      desc: 'باب المغارة الصخري يفتح على كنوز وجرار ذهبية، وعلي بابا وحماره في الخارج.' },
    { id: 'c23', level: 3, story: 'قطرة ندى تسافر حول العالم', title: 'رحلة قطرة ندى حول العالم', src: null,
      desc: 'خريطة عالم مبسطة تتبعها قطرة ندى عبر السحاب والمطر والنهر والبحر.' },
    { id: 'c24', level: 3, story: 'لينو', title: 'لينو وكل الأصدقاء', src: null,
      desc: 'لوحة جماعية ختامية: لينو في المنتصف وحولها أبطال القصص كلهم في المكتبة.' }
  ];
  /* A parent page may pre-define window.LINO_COLORING_PLATES to inject real art. */
  var PLATES = (Array.isArray(window.LINO_COLORING_PLATES) && window.LINO_COLORING_PLATES.length)
    ? window.LINO_COLORING_PLATES : DEFAULT_PLATES;
  window.LINO_COLORING_PLATES = PLATES;
  var LEVEL_LABELS = { 1: 'المستوى ١ — ٣–٥ سنوات', 2: 'المستوى ٢ — ٦–٨ سنوات', 3: 'المستوى ٣ — ٩–١٢ سنة' };

  var PALETTE = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60',
    '#f8bbd0', '#ffccbc', '#fff9c4', '#c8e6c9', '#b2ebf2', '#bbdefb', '#d1c4e9', '#8d6e63',
    '#f06292', '#37474f']; /* 18 colours, as in the main-store pack (+ custom picker) */
  var GRADIENTS = [
    ['#f06292', '#7c6bc4'], ['#fdd835', '#fb8c00'], ['#4db6ac', '#1e88e5'],
    ['#aed581', '#00897b'], ['#ba68c8', '#f06292'], ['#4fc3f7', '#283593']
  ];
  var STICKERS = ['⭐', '💗', '🌸', '🦋', '🌈', '☀️', '🌙', '🍓', '🎈', '🐱', '🌻', '✨'];
  var W = 900, H = 1273; /* A4 ratio, big enough to print, light enough to fill */

  var root = null, studio = null, currentLevel = 0, currentSection = 'all', shownCount = 24;
  var state = {
    plate: null, tool: 'fill', color: '#f06292', gradient: GRADIENTS[0],
    sticker: '⭐', size: 26, scale: 1, tx: 0, ty: 0,
    undo: [], redo: [], drawing: false, last: null, gradStart: null
  };
  var baseCanvas, lineCanvas, stage, viewport, statusEl, saveEl;

  function buildSection() {
    if (document.getElementById('lino-coloring')) return;
    root = document.createElement('section');
    root.className = 'sec lc-sec';
    root.id = 'lino-coloring';
    root.setAttribute('aria-label', 'استوديو تلوين لينو');
    var ready = PLATES.filter(function (p) { return p.src; }).length;
    var pack = window.LINO_COLORING_PACK;
    var sections = pack ? pack.sections : [];
    root.innerHTML =
      '<h2><span class="bar"></span>🎨 حقيبة تلوين لينو ستوري</h2>' +
      '<p class="lc-lead">' + arNum(PLATES.length) + ' صفحة رسم وتلوين وأنشطة أصلية مستوحاة من قصص لينو، في ' +
      arNum(sections.length) + ' أقسام لأعمار ٣–١٢ سنة. لوّن باللمس بـ' + arNum(18) + ' لونًا، واحفظ رسمتك صورة أو PDF، ' +
      'أو نزّل صفحة أو قسمًا كاملًا أو الحقيبة كلها PDF بمقاس A4 جاهز للطباعة في البيت.</p>' +
      '<div class="lc-pack-actions">' +
        '<button type="button" class="lc-btn lc-btn-primary" id="lcDownloadPack">⬇️ تنزيل الحقيبة كاملة PDF (' + arNum(PLATES.length) + ' صفحة)</button>' +
        '<span class="lc-save-state" id="lcPackStatus" role="status"></span>' +
      '</div>' +
      '<div class="lc-filters" role="group" aria-label="أقسام الحقيبة">' +
        '<button type="button" class="lc-btn" data-lc-section="all" aria-pressed="true">كل الأقسام (' + arNum(PLATES.length) + ')</button>' +
        sections.map(function (sec) {
          return '<button type="button" class="lc-btn" data-lc-section="' + sec.id + '" aria-pressed="false">' +
            esc(sec.name) + ' (' + arNum(sec.count) + ')</button>';
        }).join('') +
      '</div>' +
      '<div class="lc-filters" role="group" aria-label="مستوى التفاصيل">' +
        '<button type="button" class="lc-btn" data-lc-level="0" aria-pressed="true">كل المستويات</button>' +
        [1, 2, 3].map(function (l) {
          return '<button type="button" class="lc-btn" data-lc-level="' + l + '" aria-pressed="false">' + LEVEL_LABELS[l] + '</button>';
        }).join('') +
      '</div>' +
      '<div class="lc-section-bar" id="lcSectionBar"></div>' +
      '<div class="lc-grid" id="lcGrid"></div>' +
      '<div class="lc-pack-actions"><button type="button" class="lc-btn" id="lcMore" hidden>عرض صفحات أكثر</button></div>' +
      '<div class="lc-studio" id="lcStudio" hidden></div>';
    var games = document.getElementById('lino-games');
    var play = document.getElementById('play');
    var footer = document.querySelector('footer');
    if (games && games.parentNode) games.parentNode.insertBefore(root, games.nextSibling);
    else if (play && play.parentNode) play.parentNode.insertBefore(root, play.nextSibling);
    else if (footer && footer.parentNode) footer.parentNode.insertBefore(root, footer);
    else (document.querySelector('main') || document.body).appendChild(root);
    studio = root.querySelector('#lcStudio');
    root.querySelectorAll('[data-lc-level]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentLevel = Number(btn.dataset.lcLevel);
        root.querySelectorAll('[data-lc-level]').forEach(function (x) {
          x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
        });
        renderGrid();
      });
    });
    root.querySelectorAll('[data-lc-section]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentSection = btn.dataset.lcSection; shownCount = 24;
        root.querySelectorAll('[data-lc-section]').forEach(function (x) {
          x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
        });
        renderGrid();
      });
    });
    root.querySelector('#lcMore').addEventListener('click', function () { shownCount += 24; renderGrid(); });
    root.querySelector('#lcDownloadPack').addEventListener('click', function () {
      downloadPages(PLATES, 'lino-coloring-pack-124.pdf', root.querySelector('#lcPackStatus'), this);
    });
    renderGrid();
  }

  function packPages(list) {
    var pack = window.LINO_COLORING_PACK;
    if (!pack) return [];
    var ids = {};
    list.forEach(function (p) { ids[p.id] = true; });
    return pack.pages.filter(function (p) { return ids[p.id]; });
  }
  function downloadPages(list, name, statusNode, btn) {
    var pack = window.LINO_COLORING_PACK;
    if (!pack || !list.length) return;
    if (btn) btn.disabled = true;
    pack.downloadPdf(packPages(list), name, function (done, total) {
      if (statusNode) statusNode.textContent = 'جارٍ تجهيز PDF… ' + arNum(done) + ' من ' + arNum(total);
    }).then(function (count) {
      if (statusNode) statusNode.textContent = '✔ نزّلنا ' + arNum(count) + ' صفحة PDF بمقاس A4';
      toast('نزّلنا ملف PDF 🎨');
    }).catch(function () {
      if (statusNode) statusNode.textContent = 'تعذّر تجهيز PDF على هذا الجهاز — جرّب تنزيل قسم واحد.';
    }).then(function () { if (btn) btn.disabled = false; });
  }

  function renderGrid() {
    if (!root) return;
    var grid = root.querySelector('#lcGrid');
    var list = PLATES.filter(function (p) { return (!currentLevel || p.level === currentLevel) && (currentSection === 'all' || p.section === currentSection); });
    var bar = root.querySelector('#lcSectionBar');
    var pack = window.LINO_COLORING_PACK;
    var sec = pack && currentSection !== 'all' ? pack.sections.filter(function (x) { return x.id === currentSection; })[0] : null;
    bar.innerHTML = sec
      ? '<strong>' + esc(sec.name) + ' — ' + arNum(list.length) + ' صفحة</strong>' +
        '<button type="button" class="lc-btn lc-btn-primary" id="lcDownloadSection">⬇️ تنزيل القسم كاملًا PDF</button>' +
        '<span class="lc-save-state" id="lcSectionStatus" role="status"></span>'
      : '<strong>كل أقسام الحقيبة — ' + arNum(list.length) + ' صفحة</strong>';
    var dlSec = bar.querySelector('#lcDownloadSection');
    if (dlSec) dlSec.addEventListener('click', function () {
      downloadPages(list, 'lino-coloring-' + sec.id + '.pdf', bar.querySelector('#lcSectionStatus'), dlSec);
    });
    var more = root.querySelector('#lcMore');
    if (more) { more.hidden = list.length <= shownCount; more.textContent = 'عرض صفحات أكثر (' + arNum(Math.min(shownCount, list.length)) + ' من ' + arNum(list.length) + ')'; }
    grid.innerHTML = list.slice(0, shownCount).map(function (p) {
      var saved = false;
      try { saved = !!localStorage.getItem('lino2_coloring_' + p.id); } catch (e) { /* ignore */ }
      return '<article class="lc-card">' +
        '<div class="lc-thumb">' + (p.src
          ? '<img src="' + esc(p.src) + '" alt="لوحة تلوين: ' + esc(p.title) + '" loading="lazy">'
          : '<span class="lc-thumb-ico" aria-hidden="true">🖌️</span><span>اللوحة قيد الرسم</span>') + '</div>' +
        '<h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p>' +
        '<div class="lc-meta">من قصة: ' + esc(p.story) + ' — ' + LEVEL_LABELS[p.level] + '</div>' +
        (p.src
          ? '<button type="button" class="lc-btn lc-btn-primary" data-lc-open="' + esc(p.id) + '">' +
            (saved ? '🎨 أكمل تلوينك المحفوظ' : '🎨 لوّن الآن') + '</button>' +
            '<button type="button" class="lc-btn" data-lc-pdf="' + esc(p.id) + '">⬇️ الصفحة PDF</button>'
          : '<span class="lc-soon">قيد الرسم — قريبًا بإذن الله</span>') +
        '</article>';
    }).join('');
    grid.querySelectorAll('[data-lc-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { openPlate(btn.dataset.lcOpen); });
    });
    grid.querySelectorAll('[data-lc-pdf]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var plate = PLATES.filter(function (p) { return p.id === btn.dataset.lcPdf; })[0];
        if (plate) downloadPages([plate], 'lino-coloring-' + plate.id + '.pdf', null, btn);
      });
    });
  }

  /* ---------- studio (built lazily on first open) ---------- */
  var TOOLS = [
    ['fill', '🪣', 'دلو تعبئة'], ['brush', '🖌️', 'فرشاة'], ['pencil', '✏️', 'قلم'],
    ['eraser', '🧽', 'ممحاة'], ['gradient', '🌈', 'تدرّج'], ['sticker', '⭐', 'ملصقات'],
    ['hand', '✋', 'تحريك']
  ];
  function buildStudio() {
    studio.innerHTML =
      '<div class="lc-studio-head"><h3 id="lcTitle"></h3>' +
      '<span class="lc-save-state" id="lcSaveState" role="status"></span>' +
      '<button type="button" class="lc-btn" id="lcClose">✖ إغلاق الاستوديو</button></div>' +
      '<div class="lc-tools" role="group" aria-label="أدوات التلوين">' +
        TOOLS.map(function (t) {
          return '<button type="button" class="lc-tool" data-lc-tool="' + t[0] + '" aria-pressed="' +
            (t[0] === state.tool) + '"><span class="lc-tool-ico" aria-hidden="true">' + t[1] + '</span>' + t[2] + '</button>';
        }).join('') +
      '</div>' +
      '<div class="lc-palette" id="lcPalette" aria-label="الألوان"></div>' +
      '<div class="lc-palette" id="lcGradients" aria-label="التدرجات"></div>' +
      '<div class="lc-stickers" id="lcStickers" aria-label="الملصقات" hidden></div>' +
      '<label class="lc-size">حجم الفرشاة والملصق ' +
        '<input type="range" id="lcSize" min="6" max="90" value="' + state.size + '" aria-label="حجم الفرشاة">' +
        '<span id="lcSizeVal"></span></label>' +
      '<div class="lc-viewport" id="lcViewport"><div class="lc-stage" id="lcStage">' +
        '<canvas id="lcBase" width="' + W + '" height="' + H + '"></canvas>' +
        '<canvas id="lcLine" class="lc-line-canvas" width="' + W + '" height="' + H + '" aria-hidden="true"></canvas>' +
      '</div></div>' +
      '<div class="lc-actions">' +
        '<button type="button" class="lc-btn" id="lcUndo">↩ تراجع</button>' +
        '<button type="button" class="lc-btn" id="lcRedo">↪ إعادة</button>' +
        '<button type="button" class="lc-btn" id="lcZoomOut" aria-label="تصغير">➖</button>' +
        '<button type="button" class="lc-btn" id="lcZoomReset">🔍 الحجم الطبيعي</button>' +
        '<button type="button" class="lc-btn" id="lcZoomIn" aria-label="تكبير">➕</button>' +
        '<button type="button" class="lc-btn" id="lcClear">🗑️ ابدأ من جديد</button>' +
        '<button type="button" class="lc-btn lc-btn-primary" id="lcDownload">⬇️ حفظ صورة PNG</button>' +
        '<button type="button" class="lc-btn lc-btn-primary" id="lcDownloadPdf">⬇️ حفظ رسمتي PDF</button>' +
        '<button type="button" class="lc-btn lc-btn-primary" id="lcPrint">🖨️ طباعة A4</button>' +
      '</div>' +
      '<div class="lc-status" id="lcStatus" role="status" aria-live="polite"></div>' +
      '<p class="lc-lead">تكبير بإصبعين على اللوحة، أو بأزرار ➕ و➖. تلوينك يُحفظ تلقائيًا على هذا الجهاز فقط.</p>';
    baseCanvas = studio.querySelector('#lcBase');
    lineCanvas = studio.querySelector('#lcLine');
    stage = studio.querySelector('#lcStage');
    viewport = studio.querySelector('#lcViewport');
    statusEl = studio.querySelector('#lcStatus');
    saveEl = studio.querySelector('#lcSaveState');

    var palette = studio.querySelector('#lcPalette');
    PALETTE.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lc-swatch'; b.style.background = c;
      b.setAttribute('aria-label', 'لون ' + c);
      b.setAttribute('aria-pressed', c === state.color ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.color = c;
        palette.querySelectorAll('.lc-swatch').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (state.tool === 'gradient' || state.tool === 'sticker' || state.tool === 'hand') setTool('fill');
      });
      palette.appendChild(b);
    });
    var custom = document.createElement('label');
    custom.className = 'lc-custom';
    custom.innerHTML = 'لونك الخاص <input type="color" value="' + state.color + '" aria-label="اختر لونًا خاصًا">';
    custom.querySelector('input').addEventListener('input', function (e) { state.color = e.target.value; });
    palette.appendChild(custom);

    var grads = studio.querySelector('#lcGradients');
    GRADIENTS.forEach(function (g, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lc-grad';
      b.style.background = 'linear-gradient(135deg,' + g[0] + ',' + g[1] + ')';
      b.setAttribute('aria-label', 'تدرج ' + arNum(i + 1));
      b.setAttribute('aria-pressed', g === state.gradient ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.gradient = g; setTool('gradient');
        grads.querySelectorAll('.lc-grad').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        setStatus('أداة التدرّج: اسحب بإصبعك داخل المنطقة التي تريد تلوينها بتدرّج 🌈');
      });
      grads.appendChild(b);
    });

    var stickers = studio.querySelector('#lcStickers');
    STICKERS.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lc-sticker'; b.textContent = s;
      b.setAttribute('aria-label', 'ملصق ' + s);
      b.setAttribute('aria-pressed', s === state.sticker ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.sticker = s;
        stickers.querySelectorAll('.lc-sticker').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      stickers.appendChild(b);
    });

    studio.querySelectorAll('[data-lc-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () { setTool(btn.dataset.lcTool); });
    });
    var sizeInput = studio.querySelector('#lcSize');
    var sizeVal = studio.querySelector('#lcSizeVal');
    function paintSize() { sizeVal.textContent = arNum(state.size); }
    sizeInput.addEventListener('input', function () { state.size = Number(sizeInput.value); paintSize(); });
    paintSize();

    studio.querySelector('#lcClose').addEventListener('click', function () {
      autosave(true); studio.hidden = true; renderGrid();
      root.scrollIntoView({ behavior: 'smooth' });
    });
    studio.querySelector('#lcUndo').addEventListener('click', undo);
    studio.querySelector('#lcRedo').addEventListener('click', redo);
    studio.querySelector('#lcZoomIn').addEventListener('click', function () { setZoom(state.scale * 1.3); });
    studio.querySelector('#lcZoomOut').addEventListener('click', function () { setZoom(state.scale / 1.3); });
    studio.querySelector('#lcZoomReset').addEventListener('click', function () { state.tx = 0; state.ty = 0; setZoom(1); });
    studio.querySelector('#lcClear').addEventListener('click', function () {
      if (!window.confirm('نبدأ اللوحة من جديد؟ سيختفي تلوينك الحالي لهذه اللوحة.')) return;
      pushUndo(); paintWhite(); autosave(true);
      setStatus('لوحة بيضاء جديدة جاهزة لألوانك 🎨');
    });
    studio.querySelector('#lcDownload').addEventListener('click', downloadPng);
    studio.querySelector('#lcDownloadPdf').addEventListener('click', downloadColoredPdf);
    studio.querySelector('#lcPrint').addEventListener('click', printA4);
    bindPointer();
  }
  function setTool(tool) {
    state.tool = tool;
    studio.querySelectorAll('[data-lc-tool]').forEach(function (x) {
      x.setAttribute('aria-pressed', x.dataset.lcTool === tool ? 'true' : 'false');
    });
    studio.querySelector('#lcStickers').hidden = tool !== 'sticker';
    var hints = {
      fill: 'دلو التعبئة: المس أي منطقة مغلقة لتلوينها كلها مرة واحدة 🪣',
      brush: 'الفرشاة: مرّر إصبعك لتلوين حر 🖌️',
      pencil: 'القلم: خط رفيع للتفاصيل الصغيرة ✏️',
      eraser: 'الممحاة: مرّرها فوق ما تريد مسحه 🧽',
      gradient: 'التدرّج: اسحب داخل المنطقة من لون إلى لون 🌈',
      sticker: 'الملصقات: اختر ملصقًا ثم المس مكانه على اللوحة ⭐',
      hand: 'التحريك: اسحب اللوحة المكبّرة بإصبعك ✋'
    };
    setStatus(hints[tool] || '');
  }
  function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }

  /* ---------- plate loading ---------- */
  function paintWhite() {
    var ctx = baseCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  }
  function openPlate(id) {
    if (!root) buildSection();
    if (!studio.querySelector('#lcBase')) buildStudio();
    var plate = id === '__test__'
      ? { id: '__test__', title: 'لوحة تجربة الأدوات (ليست من الكتاب النهائي)', src: null, test: true }
      : PLATES.filter(function (p) { return p.id === id; })[0];
    if (!plate) return;
    if (!plate.test && !plate.src) { toast('هذه اللوحة قيد الرسم 🖌️ جرّب لوحة تجربة الأدوات الآن'); return; }
    state.plate = plate; state.undo = []; state.redo = [];
    state.tx = 0; state.ty = 0; setZoom(1);
    studio.hidden = false;
    studio.querySelector('#lcTitle').textContent = '🎨 ' + plate.title;
    paintWhite();
    var lineCtx = lineCanvas.getContext('2d');
    lineCtx.clearRect(0, 0, W, H);
    setStatus('جارٍ تجهيز اللوحة…');
    var ready = function () {
      restoreSaved();
      setTool(state.tool);
      if (plate.test) setStatus('هذه لوحة تجربة أدوات فقط وليست من الكتاب النهائي. جرّب الدلو والفرشاة والتدرّج والملصقات 🧪');
      studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (plate.test) { drawTestPlate(lineCtx); ready(); return; }
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      var scale = Math.min(W / img.naturalWidth, H / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      lineCtx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      processLineArt(lineCtx);
      ready();
    };
    img.onerror = function () {
      setStatus('تعذّر تحميل ملف اللوحة. تأكد أن الملف موجود بجانب الموقع ثم حاول من جديد.');
    };
    img.src = plate.src;
  }
  /* Turn raster/SVG line art into a clean transparent overlay:
     near-white becomes transparent, dark pixels become the ink.
     The dark core (alpha > 110) is the flood-fill barrier, so colour
     cannot leak across a properly drawn closed line. */
  function processLineArt(ctx) {
    var data = ctx.getImageData(0, 0, W, H), d = data.data;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum > 240) { d[i + 3] = 0; continue; }
      d[i] = 20; d[i + 1] = 16; d[i + 2] = 28;
      d[i + 3] = Math.min(255, Math.round((240 - lum) * 1.7));
    }
    ctx.putImageData(data, 0, 0);
  }
  /* Test plate ONLY (labelled in UI + on the sheet). Simple closed outlines
     so every tool can be exercised before real plates are drawn. */
  function drawTestPlate(ctx) {
    ctx.strokeStyle = '#14101c'; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
    /* sun */
    circle(170, 190, 95);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(170 + Math.cos(a) * 120, 190 + Math.sin(a) * 120);
      ctx.lineTo(170 + Math.cos(a) * 165, 190 + Math.sin(a) * 165);
      ctx.stroke();
    }
    /* balloon */
    ctx.beginPath(); ctx.ellipse(660, 300, 150, 185, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(630, 478); ctx.lineTo(690, 478); ctx.lineTo(660, 530); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(660, 530); ctx.bezierCurveTo(600, 620, 720, 690, 660, 790); ctx.stroke();
    /* star */
    ctx.beginPath();
    for (var s = 0; s < 10; s++) {
      var ang = -Math.PI / 2 + s * Math.PI / 5, rad = s % 2 ? 70 : 155;
      var px = 240 + Math.cos(ang) * rad, py = 640 + Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    /* heart */
    ctx.beginPath();
    ctx.moveTo(660, 1010);
    ctx.bezierCurveTo(520, 880, 500, 720, 590, 700);
    ctx.bezierCurveTo(640, 690, 660, 730, 660, 760);
    ctx.bezierCurveTo(660, 730, 680, 690, 730, 700);
    ctx.bezierCurveTo(820, 720, 800, 880, 660, 1010);
    ctx.stroke();
    /* flower */
    for (var p = 0; p < 6; p++) {
      var pa = p * Math.PI / 3;
      circle(230 + Math.cos(pa) * 95, 1010 + Math.sin(pa) * 95, 72);
    }
    circle(230, 1010, 58);
    ctx.fillStyle = '#14101c';
    ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('لوحة تجربة الأدوات — ليست من الكتاب النهائي', W / 2, H - 42);
  }

  /* ---------- flood fill (scanline, barrier-aware, threshold) ---------- */
  function hexRgb(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function floodFill(sx, sy, colorAt, tolerance) {
    sx = Math.floor(sx); sy = Math.floor(sy);
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) return false;
    var bctx = baseCanvas.getContext('2d');
    var img = bctx.getImageData(0, 0, W, H), d = img.data;
    var line = lineCanvas.getContext('2d').getImageData(0, 0, W, H).data;
    function barrier(x, y) { return line[(y * W + x) * 4 + 3] > 110; }
    if (barrier(sx, sy)) return false;
    var si = (sy * W + sx) * 4;
    var tr = d[si], tg = d[si + 1], tb = d[si + 2];
    var tol2 = (tolerance || 52) * (tolerance || 52);
    var seen = new Uint8Array(W * H);
    function matches(x, y) {
      if (seen[y * W + x] || barrier(x, y)) return false;
      var i = (y * W + x) * 4;
      var dr = d[i] - tr, dg = d[i + 1] - tg, db = d[i + 2] - tb;
      return dr * dr + dg * dg + db * db <= tol2;
    }
    var stack = [[sx, sy]], filled = 0;
    while (stack.length) {
      var pt = stack.pop(), x = pt[0], y = pt[1];
      while (x >= 0 && matches(x, y)) x--;
      x++;
      var spanUp = false, spanDown = false;
      while (x < W && matches(x, y)) {
        seen[y * W + x] = 1; filled++;
        var i = (y * W + x) * 4, col = colorAt(x, y);
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        if (y > 0) {
          if (matches(x, y - 1)) { if (!spanUp) { stack.push([x, y - 1]); spanUp = true; } }
          else spanUp = false;
        }
        if (y < H - 1) {
          if (matches(x, y + 1)) { if (!spanDown) { stack.push([x, y + 1]); spanDown = true; } }
          else spanDown = false;
        }
        x++;
      }
    }
    if (filled) bctx.putImageData(img, 0, 0);
    return filled > 0;
  }

  /* ---------- pointer: draw, pinch-zoom, pan ---------- */
  function toCanvas(e) {
    var rect = baseCanvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * W,
      y: (e.clientY - rect.top) / rect.height * H
    };
  }
  function setZoom(scale) {
    state.scale = Math.max(1, Math.min(4, scale));
    if (state.scale === 1) { state.tx = 0; state.ty = 0; }
    clampPan(); applyTransform();
  }
  function clampPan() {
    if (!viewport) return;
    var vw = viewport.clientWidth, vh = viewport.clientHeight;
    state.tx = Math.max(vw * (1 - state.scale), Math.min(0, state.tx));
    state.ty = Math.max(vh * (1 - state.scale), Math.min(0, state.ty));
  }
  function applyTransform() {
    if (stage) stage.style.transform = 'translate(' + state.tx + 'px,' + state.ty + 'px) scale(' + state.scale + ')';
  }
  function strokeTo(pt) {
    var ctx = baseCanvas.getContext('2d');
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (state.tool === 'eraser') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = state.size * 1.5; ctx.globalAlpha = 1; }
    else if (state.tool === 'pencil') { ctx.strokeStyle = state.color; ctx.lineWidth = Math.max(2, state.size / 4); ctx.globalAlpha = 0.85; }
    else { ctx.strokeStyle = state.color; ctx.lineWidth = state.size; ctx.globalAlpha = 1; }
    ctx.beginPath();
    ctx.moveTo(state.last.x, state.last.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    state.last = pt;
  }
  function bindPointer() {
    var pointers = new Map(), pinch = null, panStart = null;
    viewport.addEventListener('pointerdown', function (e) {
      viewport.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        state.drawing = false; state.gradStart = null;
        var pts = Array.from(pointers.values());
        pinch = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2,
          scale: state.scale, tx: state.tx, ty: state.ty
        };
        return;
      }
      var pt = toCanvas(e);
      if (state.tool === 'hand') { panStart = { x: e.clientX, y: e.clientY, tx: state.tx, ty: state.ty }; return; }
      if (state.tool === 'fill') {
        pushUndo();
        var rgb = hexRgb(state.color);
        if (!floodFill(pt.x, pt.y, function () { return rgb; })) {
          state.undo.pop();
          setStatus('المس داخل منطقة بيضاء مغلقة، لا فوق الخط الأسود 🪣');
        } else autosave();
        return;
      }
      if (state.tool === 'gradient') { state.gradStart = pt; return; }
      if (state.tool === 'sticker') {
        pushUndo();
        var ctx = baseCanvas.getContext('2d');
        ctx.font = (state.size * 2.4) + 'px serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(state.sticker, pt.x, pt.y);
        autosave();
        return;
      }
      /* brush / pencil / eraser */
      pushUndo();
      state.drawing = true; state.last = pt;
      strokeTo({ x: pt.x + 0.01, y: pt.y + 0.01 });
    });
    viewport.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
        state.scale = Math.max(1, Math.min(4, pinch.scale * dist / Math.max(1, pinch.dist)));
        state.tx = pinch.tx + (cx - pinch.cx);
        state.ty = pinch.ty + (cy - pinch.cy);
        clampPan(); applyTransform();
        return;
      }
      if (panStart) {
        state.tx = panStart.tx + (e.clientX - panStart.x);
        state.ty = panStart.ty + (e.clientY - panStart.y);
        clampPan(); applyTransform();
        return;
      }
      if (state.drawing) strokeTo(toCanvas(e));
    });
    function endPointer(e) {
      var wasDrawing = state.drawing;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      panStart = null;
      state.drawing = false;
      if (state.gradStart && pointers.size === 0) {
        var start = state.gradStart, end = toCanvas(e);
        state.gradStart = null;
        var dx = end.x - start.x, dy = end.y - start.y;
        if (Math.hypot(dx, dy) < 30) { dx = 220; dy = 220; }
        var len2 = dx * dx + dy * dy;
        var c1 = hexRgb(state.gradient[0]), c2 = hexRgb(state.gradient[1]);
        pushUndo();
        var ok = floodFill(start.x, start.y, function (x, y) {
          var t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / len2));
          return [0, 1, 2].map(function (k) { return Math.round(c1[k] + (c2[k] - c1[k]) * t); });
        });
        if (!ok) { state.undo.pop(); setStatus('ابدأ السحب من داخل منطقة مغلقة 🌈'); }
        else autosave();
        return;
      }
      if (wasDrawing) autosave();
    }
    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
  }

  /* ---------- undo / redo / autosave (device-only) ---------- */
  function snapshot() { return baseCanvas.toDataURL('image/jpeg', 0.88); }
  function pushUndo() {
    state.undo.push(snapshot());
    if (state.undo.length > 15) state.undo.shift();
    state.redo = [];
  }
  function restore(dataUrl, done) {
    var img = new Image();
    img.onload = function () {
      paintWhite();
      baseCanvas.getContext('2d').drawImage(img, 0, 0, W, H);
      autosave(true);
      if (done) done();
    };
    img.src = dataUrl;
  }
  function undo() {
    if (!state.undo.length) { setStatus('لا يوجد شيء للتراجع عنه بعد ↩'); return; }
    state.redo.push(snapshot());
    restore(state.undo.pop());
    setStatus('تراجعنا خطوة ↩');
  }
  function redo() {
    if (!state.redo.length) { setStatus('لا يوجد شيء لإعادته ↪'); return; }
    state.undo.push(snapshot());
    restore(state.redo.pop());
    setStatus('أعدنا الخطوة ↪');
  }
  function saveKey() { return 'lino2_coloring_' + (state.plate.id === '__test__' ? 'test' : state.plate.id); }
  var saveTimer = null;
  function autosave(now) {
    if (!state.plate) return;
    clearTimeout(saveTimer);
    var write = function () {
      try {
        localStorage.setItem(saveKey(), JSON.stringify({ img: snapshot(), at: Date.now() }));
        if (saveEl) saveEl.textContent = '✔ محفوظ على جهازك';
      } catch (err) {
        if (saveEl) saveEl.textContent = '⚠️ مساحة الجهاز ممتلئة — نزّل لوحتك PNG لحفظها';
      }
    };
    if (now) write(); else saveTimer = setTimeout(write, 600);
  }
  function restoreSaved() {
    try {
      var raw = localStorage.getItem(saveKey());
      if (!raw) { if (saveEl) saveEl.textContent = ''; return; }
      var data = JSON.parse(raw);
      if (data && data.img) {
        restore(data.img, function () { setStatus('رجعنا تلوينك المحفوظ على هذا الجهاز 🎨 أكمل من حيث وقفت!'); });
      }
    } catch (e) { /* corrupted save: start white, never crash */ }
  }

  /* ---------- export: PNG download + A4 print ---------- */
  function composite() {
    var out = document.createElement('canvas');
    out.width = W; out.height = H;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.drawImage(lineCanvas, 0, 0);
    return out;
  }
  function maybeAward() {
    if (!state.plate || state.plate.test) return;
    try {
      var key = 'lino2_coloring_awarded';
      var done = JSON.parse(localStorage.getItem(key) || '{}');
      if (done[state.plate.id]) return;
      done[state.plate.id] = true;
      localStorage.setItem(key, JSON.stringify(done));
    } catch (e) { /* award anyway below */ }
    if (typeof window.award === 'function') window.award('lc-plate-' + state.plate.id, 2, 'تلوين «' + state.plate.title + '»');
  }
  function downloadPng() {
    autosave(true);
    var a = document.createElement('a');
    a.download = 'lino-coloring-' + state.plate.id.replace(/[^a-z0-9_-]/gi, '') + '.png';
    a.href = composite().toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove();
    maybeAward();
    setStatus('نزّلنا لوحتك PNG 🎉 شاركها مع من تحب!');
  }
  function downloadColoredPdf() {
    autosave(true);
    var pack = window.LINO_COLORING_PACK;
    if (!pack) { downloadPng(); return; }
    pack.canvasPdf(composite(), 'lino-coloring-' + state.plate.id.replace(/[^a-z0-9_-]/gi, '') + '.pdf')
      .then(function () { maybeAward(); setStatus('نزّلنا رسمتك PDF بمقاس A4 🎉'); });
  }
  function printA4() {
    autosave(true);
    var sheet = document.querySelector('.lc-print-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'lc-print-sheet';
      sheet.innerHTML = '<img alt="لوحة تلوين لينو للطباعة">';
      document.body.appendChild(sheet);
    }
    sheet.querySelector('img').src = composite().toDataURL('image/png');
    document.body.classList.add('lc-printing');
    maybeAward();
    setTimeout(function () {
      window.print();
      setTimeout(function () { document.body.classList.remove('lc-printing'); }, 400);
    }, 60);
  }

  function init() { buildSection(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.LinoColoring = {
    plates: PLATES, openPlate: openPlate, refresh: renderGrid,
    _test: { floodFill: floodFill, hexRgb: hexRgb, processLineArt: processLineArt }
  };
})();
