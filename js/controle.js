/* Página do celular: mostra a fala do slide atual e controla a apresentação. */
(function () {
  'use strict';
  var S = window.TEMA6_FALAS || [];
  var $ = function (id) { return document.getElementById(id); };
  var COLORS = { GIULIANO: '#E8B547', GABRIEL: '#7FB2FF', ARTHUR: '#FF9B6A', PEDRO: '#5DD39E', PATRICK: '#D7A6FF' };
  var fr = S.map(function (s) { return s.frags; });
  var st = { h: 0, f: -1, paused: false }, synced = false, rate = 3, relay, syncT;

  /* ---------- código da sessão ---------- */
  var q = new URLSearchParams(location.search), code = (q.get('s') || '').toLowerCase();
  if (!/^[a-z0-9]{4,12}$/.test(code)) {
    $('gate').classList.add('on');
    $('go').onclick = function () {
      var c = $('code').value.trim().toLowerCase();
      if (/^[a-z0-9]{4,12}$/.test(c)) location.search = '?s=' + c;
    };
    return;
  }

  /* ---------- tela ---------- */
  function render() {
    var s = S[st.h] || {}, n = fr[st.h] || 0;
    var who = (s.who || '').toUpperCase();
    $('who').textContent = who || '—';
    $('who').style.background = COLORS[who] || '#BFCBE0';
    $('num').textContent = (s.num ? s.num + ' · ' : '') + (st.h + 1) + ' de ' + S.length;
    $('title').textContent = s.title || '';
    var fh = '';
    if (n) {
      for (var i = 0; i < n; i++) fh += '<i class="' + (i <= st.f ? 'on' : '') + '"></i>';
      fh += '<span>' + (st.f + 1) + ' de ' + n + ' cliques</span>';
    }
    $('frags').innerHTML = fh;
    $('notes').innerHTML = s.notes || '';
    var nx = S[st.h + 1];
    $('next').innerHTML = st.f < n - 1 ? 'Próximo clique neste slide.' + (nx ? ' Depois: <b>' + esc(nx.title) + '</b>' : '')
                                     : (nx ? 'Próximo slide: <b>' + esc(nx.title) + '</b>' + (nx.who && nx.who !== s.who ? ' (' + esc(nx.who) + ')' : '') : 'Último slide.');
    $('rates').classList.toggle('on', s.id === 'juros');
    $('prev').disabled = st.h === 0 && st.f < 0;
    $('nextb').disabled = st.h === S.length - 1 && st.f >= n - 1;
    $('black').classList.toggle('on', !!st.paused);
    $('jump').value = String(st.h);
    document.querySelector('main').scrollTop = 0;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  $('jump').innerHTML = S.map(function (s, i) {
    return '<option value="' + i + '">' + (s.num || i + 1) + ' · ' + esc(s.title).slice(0, 42) + '</option>';
  }).join('');

  /* ---------- navegação ---------- */
  function go(h, f) {
    if (!synced) return nudge();
    st.h = h; st.f = f; st.paused = false;
    if (S[h] && S[h].id === 'juros') setRate(3, true);
    render(); buzz();
    relay.send({ t: 'go', h: h, f: f });
    startTimer();
  }
  function next() {
    var n = fr[st.h] || 0;
    if (st.f < n - 1) go(st.h, st.f + 1);
    else if (st.h < S.length - 1) go(st.h + 1, -1);
  }
  function prev() {
    if (st.f > -1) go(st.h, st.f - 1);
    else if (st.h > 0) go(st.h - 1, (fr[st.h - 1] || 0) - 1);
  }
  function nudge() { $('sync').classList.add('on'); relay && relay.send({ t: 'hello' }); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }

  $('nextb').onclick = next; $('prev').onclick = prev;
  $('jump').onchange = function () { go(+this.value, -1); };
  $('black').onclick = function () { if (!synced) return nudge(); st.paused = !st.paused; render(); relay.send({ t: 'pause', on: st.paused }); };
  $('force').onclick = function () { synced = true; $('sync').classList.remove('on'); relay.send({ t: 'go', h: st.h, f: st.f }); };
  function setRate(r, quiet) {
    rate = r;
    Array.prototype.forEach.call(document.querySelectorAll('#rates button'), function (b) { b.classList.toggle('on', +b.dataset.r === r); });
    if (!quiet) { relay.send({ t: 'rate', r: r }); buzz(); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('#rates button'), function (b) { b.onclick = function () { setRate(+b.dataset.r); }; });

  /* teclado (passador de slides ou o notebook com esta janela em foco) */
  document.addEventListener('keydown', function (e) {
    if (/INPUT|SELECT/.test(e.target.tagName)) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n'].indexOf(e.key) >= 0) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p'].indexOf(e.key) >= 0) { e.preventDefault(); prev(); }
    else if (e.key === 'b' || e.key === '.') $('black').click();
  });
  /* deslizar o dedo na área do texto */
  var x0 = null, y0 = 0;
  document.querySelector('main').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.querySelector('main').addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) { if (dx < 0) next(); else prev(); }
  }, { passive: true });

  /* tamanho da letra */
  var fs = 19; try { fs = +localStorage.getItem('tema6-fs') || 19; } catch (e) {}
  function setFs(v) { fs = Math.max(14, Math.min(30, v)); document.documentElement.style.setProperty('--fs', fs + 'px'); try { localStorage.setItem('tema6-fs', fs); } catch (e) {} }
  setFs(fs); $('fsm').onclick = function () { setFs(fs - 2); }; $('fsp').onclick = function () { setFs(fs + 2); };

  /* ---------- cronômetro (meta: 15 min) ---------- */
  var t0 = null, acc = 0, run = false, hold;
  function startTimer() { if (!run && t0 === null && acc === 0) { t0 = Date.now(); run = true; } }
  function tick() {
    var ms = acc + (run ? Date.now() - t0 : 0), s = Math.floor(ms / 1000);
    var el = $('timer'); el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    el.className = s >= 900 ? 'late' : s >= 780 ? 'warn' : '';
  }
  setInterval(tick, 500);
  $('timer').addEventListener('click', function () {
    if (run) { acc += Date.now() - t0; run = false; } else { t0 = Date.now(); run = true; }
  });
  $('timer').addEventListener('pointerdown', function () { hold = setTimeout(function () { acc = 0; t0 = null; run = false; tick(); buzz(); }, 900); });
  ['pointerup', 'pointerleave'].forEach(function (ev) { $('timer').addEventListener(ev, function () { clearTimeout(hold); }); });

  /* tela do celular sempre acesa */
  var lock = null;
  function wake() { if ('wakeLock' in navigator && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {}); }
  document.addEventListener('click', wake);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { wake(); relay && relay.send({ t: 'hello' }); } });

  /* ---------- conexão ---------- */
  relay = new Tema6Relay(code, function (m) {
    if (m.t === 'state') {
      if (m.fr && m.fr.length === S.length) fr = m.fr;
      st.h = m.h; st.f = m.f; st.paused = !!m.paused;
      if (!synced) { synced = true; $('sync').classList.remove('on'); clearTimeout(syncT); }
      render();
    }
  }, function (s) {
    $('dot').classList.toggle('ok', !!s.peer);
    $('st').textContent = s.peer ? 'Conectado · ' + s.via : s.net ? 'Procurando a apresentação… (código ' + code + ')' : 'Sem internet';
  });
  var lastHello = 0;
  function hello() { if (Date.now() - lastHello > 3000) { lastHello = Date.now(); relay.send({ t: 'hello' }); } }
  relay.send({ t: 'hello' }, true);          // mesma máquina (BroadcastChannel)
  relay.onConnect = hello;
  syncT = setTimeout(function () { if (!synced) $('sync').classList.add('on'); }, 8000);
  render();
})();
