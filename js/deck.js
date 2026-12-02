/* Tema 6 – gráficos gerados a partir de data.js, contagens animadas e inicialização do Reveal. */
(function () {
  'use strict';
  var D = window.TEMA6;
  var PRINT = /print-pdf/i.test(location.search);
  var REDUCED = false; // animações sempre ligadas, mesmo com 'efeitos de animação' desligado no Windows
  var ANIM = !PRINT && !REDUCED;
  var root = document.documentElement;
  if (ANIM) root.classList.add('anim');
  if (REDUCED) root.classList.add('reduced');

  var COL = { price: '#2F6FDE', sac: '#E0662F', amer: '#1E9E6A', gold: '#E8B547', ink: '#14213D', soft: '#4A5568', line: '#D9D6CC', mist: '#BFCBE0' };
  var NS = 'http://www.w3.org/2000/svg';
  function fmt(v, dec) { dec = dec || 0; return v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function sign(v, dec) { return (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), dec); }

  /* ---------- Slide 5: diagrama e mini-barras ---------- */
  (function () {
    var g = document.getElementById('pays');
    for (var j = 0; j < 9; j++) {
      var x = 1150 - j * 76;
      var r = el('rect', { x: x, y: 68, width: 44, height: 20, rx: 5, fill: COL.gold, class: 'pay' }, g);
      r.style.setProperty('--d', (1.0 + j * 0.09).toFixed(2) + 's');
    }
    var W = 466, H = 96, n = 20, step = W / n, bw = step - 6, top = 4944.47, hmax = 74;
    function bars(id, values, color, giantLast) {
      var svg = document.getElementById(id);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
      el('line', { x1: 0, x2: W, y1: H - 0.75, y2: H - 0.75, stroke: COL.line, 'stroke-width': 1.5 }, svg);
      values.forEach(function (v, i) {
        var h = giantLast && i === n - 1 ? H - 2 : v / top * hmax;
        var r = el('rect', { x: i * step + 3, y: H - h, width: bw, height: h, rx: 3, fill: color }, svg);
        r.style.setProperty('--i', i);
      });
      if (giantLast) el('text', { x: W - step - 6, y: 22, 'text-anchor': 'end', fill: COL.ink }, svg, 'R$ 600 mil no fim →');
    }
    var flat = function (v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; };
    bars('mini-price', flat(D.price.pmt), COL.price);
    bars('mini-sac', D.sacAnual, COL.sac);
    bars('mini-amer', flat(D.amer.juros), COL.amer, true);
  })();

  /* ---------- Slide 6: gráfico das prestações ---------- */
  (function () {
    var svg = document.getElementById('chart');
    var x0 = 120, x1 = 1330, yb = 590, k = 520 / 5000;
    var X = function (age) { return x0 + (age - 60) / 20 * (x1 - x0); };
    var Y = function (v) { return yb - v * k; };
    var g = el('g', { 'font-family': 'Inter, Arial, sans-serif', 'font-size': 24, fill: COL.soft }, svg);
    for (var v = 0; v <= 5000; v += 1000) {
      el('line', { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: v === 0 ? COL.ink : COL.line, 'stroke-width': v === 0 ? 2.5 : 1.5 }, g);
      el('text', { x: x0 - 18, y: Y(v) + 8, 'text-anchor': 'end' }, g, fmt(v));
    }
    el('text', { x: x0 - 18, y: 30, 'text-anchor': 'start', fill: COL.soft }, g, 'R$ por mês (reais de hoje)');
    [60, 65, 70, 75, 80].forEach(function (a) { el('text', { x: X(a), y: 630, 'text-anchor': 'middle' }, g, a === 80 ? '80 anos' : a); });

    var i = D.iMensal, pts = [];
    for (var m = 1; m <= D.n; m++) {
      var p = D.sac.amort + (D.saldo - D.sac.amort * (m - 1)) * i;
      pts.push(X(60 + m / 12).toFixed(1) + ',' + Y(p).toFixed(1));
    }
    var xs = X(60 + 1 / 12), yP = Y(D.price.pmt), yA = Y(D.amer.juros);
    var pSac = Y(D.sac.primeira), pSacEnd = Y(D.sac.ultima);

    el('path', { class: 'ln ln-price', pathLength: 1, d: 'M' + xs + ' ' + yP + ' H' + x1, stroke: COL.price }, svg);
    el('path', { class: 'ln ln-sac', pathLength: 1, d: 'M' + pts.join(' L'), stroke: COL.sac }, svg);
    el('path', { class: 'ln ln-amer', pathLength: 1, d: 'M' + xs + ' ' + yA + ' H' + x1, stroke: COL.amer }, svg);

    var L = { 'font-family': 'Space Grotesk, Arial, sans-serif', 'font-size': 30, 'font-weight': 700 };
    function lab(cls, x, y, txt, fill) { var t = el('text', Object.assign({ class: 'lbl ' + cls, x: x, y: y, fill: fill }, L), svg, txt); return t; }
    lab('lb-price', 1352, yP + 10, 'Price 3.923', COL.price);
    lab('lb-sac', 1352, pSacEnd - 22, 'SAC 2.510', COL.sac);
    lab('lb-sac', xs + 40, pSac - 18, 'SAC começa em 4.944', COL.sac);
    lab('lb-amer', 1352, yA + 38, 'Americano 2.444', COL.amer);

    // Cruzamento (mês 102 = 68,5 anos)
    var cx = X(D.cruzamento.idade), c = el('g', { class: 'cross' }, svg);
    el('line', { x1: cx, x2: cx, y1: yP, y2: yb, stroke: COL.ink, 'stroke-width': 2, 'stroke-dasharray': '6 8' }, c);
    el('rect', { x: cx + 22, y: 418, width: 590, height: 92, rx: 14, fill: '#FFFFFF', stroke: COL.ink, 'stroke-width': 2 }, c);
    el('text', { x: cx + 44, y: 455, 'font-family': 'Space Grotesk, Arial, sans-serif', 'font-size': 28, 'font-weight': 700, fill: COL.ink }, c, '68,5 anos (mês 102)');
    el('text', { x: cx + 44, y: 491, 'font-family': 'Inter, Arial, sans-serif', 'font-size': 24, fill: COL.soft }, c, 'daqui em diante o SAC paga menos que o Price');
    el('circle', { class: 'pt', cx: cx, cy: yP, r: 13, fill: '#FFFFFF', stroke: COL.ink, 'stroke-width': 5 }, c);

    // Americano: devolução do principal no mês 240
    var a = el('g', { class: 'note-amer' }, svg);
    el('path', { class: 'spike', pathLength: 1, d: 'M' + x1 + ' ' + yA + ' V 62', stroke: COL.amer, 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, svg);
    el('path', { d: 'M' + (x1 - 16) + ' 80 L' + x1 + ' 58 L' + (x1 + 16) + ' 80', stroke: COL.amer, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, a);
    el('text', { x: x1 - 30, y: 104, 'text-anchor': 'end', 'font-family': 'Space Grotesk, Arial, sans-serif', 'font-size': 30, 'font-weight': 700, fill: COL.ink }, a, 'Americano: devolve os R$ 600 mil aos 80');
    el('text', { x: x1 - 30, y: 138, 'text-anchor': 'end', 'font-family': 'Inter, Arial, sans-serif', 'font-size': 24, fill: COL.soft }, a, 'última prestação: R$ 602.444,47 (fora da escala)');
  })();

  /* ---------- Slide 10: risco de juros (barras + simulador) ---------- */
  var setRate = (function () {
    var grid = document.getElementById('jgrid');
    var MIN = -22, MAX = 31, Z = -MIN / (MAX - MIN) * 100;
    var rows = [
      { key: 'sac', nome: 'SAC', dkey: 'ds' },
      { key: 'price', nome: 'Price', dkey: 'dp' },
      { key: 'amer', nome: 'Americano', dkey: 'da' }
    ];
    var head = document.createElement('div');
    head.className = 'jr';
    head.innerHTML = '<span></span><div style="position:relative;height:28px;font-size:24px;color:#4A5568">' +
      '<span style="position:absolute;right:' + (100 - Z + 1.5) + '%">← passivo cai</span>' +
      '<span style="position:absolute;left:' + (Z + 1.5) + '%">passivo sobe →</span></div><span></span>';
    grid.appendChild(head);
    rows.forEach(function (r, i) {
      var d = document.createElement('div');
      d.className = 'jr';
      d.innerHTML = '<div class="nm">' + r.nome + '<small>duration ' + fmt(D.duration[r.key], 2) + ' anos</small></div>' +
        '<div class="track" style="--z:' + Z + '%"><span class="zero" style="left:calc(' + Z + '% - 1.5px)"></span>' +
        '<span class="bar" style="background:' + COL[r.key] + ';--d:' + (0.15 + i * 0.18) + 's"></span></div>' +
        '<div class="val"><span class="pct"></span><span class="vp"></span></div>';
      grid.appendChild(d);
      r.bar = d.querySelector('.bar'); r.pct = d.querySelector('.pct'); r.vp = d.querySelector('.vp');
    });
    var btns = document.querySelectorAll('#juros .sim button');
    function set(rate) {
      var s = D.sens[rate];
      rows.forEach(function (r) {
        var dv = s[r.dkey], w = Math.abs(dv) / (MAX - MIN) * 100;
        r.bar.style.width = w + '%';
        r.bar.style.left = (dv >= 0 ? Z : Z - w) + '%';
        r.pct.textContent = dv === 0 ? '0,0%' : sign(dv, 1) + '%';
        var diff = Math.round((s[r.key] - D.saldo) / 1000);
        r.vp.textContent = 'VP R$ ' + fmt(s[r.key]) + (diff ? ' · ' + (diff > 0 ? '+' : '−') + 'R$ ' + fmt(Math.abs(diff)) + ' mil' : '');
      });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.r === rate)); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(+b.dataset.r); b.blur(); }); });
    set(3);
    return set;
  })();

  /* ---------- Slide 11: sobrevivência ---------- */
  (function () {
    var svg = document.getElementById('surv');
    var base = 330, hmax = 270, x0 = 130, step = 230, bw = 124;
    el('line', { x1: 30, x2: 1634, y1: base, y2: base, stroke: COL.ink, 'stroke-width': 2.5 }, svg);
    D.sobrev.forEach(function (p, i) {
      var x = x0 + i * step, h = p[1] / 100 * hmax, is80 = p[0] === 80;
      var r = el('rect', { class: 'sb' + (is80 ? ' k80' : ''), x: x - bw / 2, y: base - h, width: bw, height: h, rx: 8, fill: COL.mist }, svg);
      r.style.setProperty('--i', i);
      var t = el('text', { class: 'pl', x: x, y: base - h - 16, 'text-anchor': 'middle', 'font-family': 'Space Grotesk, Arial, sans-serif', 'font-size': 32, 'font-weight': 700, fill: COL.ink }, svg, fmt(p[1], 1) + '%');
      t.style.setProperty('--i', i);
      el('text', { x: x, y: 370, 'text-anchor': 'middle', 'font-family': 'Inter, Arial, sans-serif', 'font-size': 26, fill: is80 ? COL.ink : COL.soft, 'font-weight': is80 ? 700 : 400 }, svg, p[0] === 100 ? '100 anos' : p[0]);
      if (is80) el('text', { class: 'endline', x: x, y: 402, 'text-anchor': 'middle', 'font-family': 'Space Grotesk, Arial, sans-serif', 'font-size': 26, 'font-weight': 700, fill: COL.ink }, svg, 'fim da renda de 20 anos');
    });
    el('text', { x: 1634, y: 40, 'text-anchor': 'end', 'font-family': 'Inter, Arial, sans-serif', 'font-size': 26, fill: COL.soft }, svg, 'Expectativa de vida aos 60: +' + fmt(D.expVida, 1) + ' anos (≈ 89)');
  })();

  /* ---------- Apêndices ---------- */
  (function () {
    var t = document.getElementById('tab-sens');
    var h = '<thead><tr><th>Taxa real de mercado</th><th class="num">Price</th><th class="num">SAC</th><th class="num">Americano</th></tr></thead><tbody>';
    [3, 4, 5, 6, 7].forEach(function (r) {
      var s = D.sens[r];
      function cell(v, d) { return '<td class="num' + (d > 0 ? ' neg' : d < 0 ? ' pos' : '') + '">R$ ' + fmt(v) + (d ? ' <span style="font-size:24px">(' + sign(d, 1) + '%)</span>' : '') + '</td>'; }
      h += '<tr' + (r === 5 ? ' style="font-weight:650"' : '') + '><td>' + r + '%' + (r === 5 ? ' (contratada)' : '') + '</td>' + cell(s.price, s.dp) + cell(s.sac, s.ds) + cell(s.amer, s.da) + '</tr>';
    });
    t.innerHTML = h + '</tbody>';
    var v = document.getElementById('tab-var');
    var hv = '<thead><tr><th>Variante (24 meses de carência)</th><th class="num">1ª prest. c/ amortização</th><th class="num">1º mês</th><th class="num">Prazo</th><th class="num">Total recebido</th><th class="num">Duration</th></tr></thead><tbody>';
    D.variantes.forEach(function (x) {
      hv += '<tr><td>' + x.nome + '</td><td class="num">R$ ' + fmt(x.prest, 2) + '</td><td class="num">' + (x.mes1 ? 'R$ ' + fmt(x.mes1, 2) : '—') + '</td><td class="num">' + x.prazo + ' meses</td><td class="num">R$ ' + fmt(x.total) + '</td><td class="num">' + fmt(x.dur, 2) + '</td></tr>';
    });
    v.innerHTML = hv + '</tbody>';
  })();

  /* ---------- Contagens animadas ---------- */
  function setC(e, v) { e.textContent = (e.dataset.prefix || (e.dataset.suffix ? '' : 'R$ ')) + fmt(v, +(e.dataset.dec || 0)) + (e.dataset.suffix || ''); }
  function trigOf(e) { return e.dataset.frag ? document.getElementById(e.dataset.frag) : e.closest('.fragment'); }
  function from(e) { return +(e.dataset.from || 0); }
  function run(e) {
    var to = +e.dataset.to;
    if (e._raf) cancelAnimationFrame(e._raf);
    clearTimeout(e._to);
    if (!ANIM) { setC(e, to); return; }
    var a = from(e), dur = +(e.dataset.dur || 900);
    setC(e, a);
    e._to = setTimeout(function () {
      var t0 = performance.now();
      (function tick(now) {
        var t = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - t, 3);
        setC(e, a + (to - a) * k);
        if (t < 1) e._raf = requestAnimationFrame(tick);
      })(t0);
    }, +(e.dataset.delay || 150));
  }
  function reset(e) { if (e._raf) cancelAnimationFrame(e._raf); clearTimeout(e._to); setC(e, from(e)); }
  function enterSlide(slide) {
    if (!slide) return;
    slide.querySelectorAll('.count').forEach(function (e) {
      var tr = trigOf(e);
      if (!tr || tr.classList.contains('visible')) run(e); else reset(e);
    });
  }
  function countersFor(frag) {
    var list = Array.prototype.slice.call(frag.querySelectorAll('.count'));
    if (frag.id) list = list.concat(Array.prototype.slice.call(document.querySelectorAll('.count[data-frag="' + frag.id + '"]')));
    return list;
  }

  /* ---------- Reveal ---------- */
  Reveal.initialize({
    width: 1920, height: 1080, margin: 0, minScale: 0.1, maxScale: 3,
    center: false, hash: true, history: false, respondToHashChanges: true,
    controls: true, controlsTutorial: false, progress: true, slideNumber: false,
    transition: REDUCED ? 'none' : 'fade', backgroundTransition: REDUCED ? 'none' : 'fade', transitionSpeed: 'default',
    autoAnimate: !REDUCED, autoAnimateDuration: 0.8, autoAnimateEasing: 'cubic-bezier(.22,.61,.36,1)',
    pdfSeparateFragments: false, pdfMaxPagesPerSlide: 1,
    showNotes: false, plugins: [RevealNotes]
  }).then(function () {
    if (PRINT) { document.querySelectorAll('.count').forEach(function (e) { setC(e, +e.dataset.to); }); return; }
    enterSlide(Reveal.getCurrentSlide());
    Reveal.on('slidechanged', function (ev) {
      enterSlide(ev.currentSlide);
      if (ev.currentSlide.id === 'juros') setRate(3);
    });
    Reveal.on('fragmentshown', function (ev) { (ev.fragments || [ev.fragment]).forEach(function (f) { countersFor(f).forEach(run); }); });
    Reveal.on('fragmenthidden', function (ev) { (ev.fragments || [ev.fragment]).forEach(function (f) { countersFor(f).forEach(reset); }); });
    window.__deckReady = true;
  });
})();
