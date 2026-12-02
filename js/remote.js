/* Lado da apresentação: tecla S abre o painel com QR code do controle pelo celular,
   recebe os comandos do celular e avisa o celular quando o slide muda pelo teclado/mouse. */
(function () {
  'use strict';
  if (/print-pdf/i.test(location.search) || !window.Tema6Relay) return;
  var KEY = 'tema6-codigo-controle';
  var q = new URLSearchParams(location.search);
  var code = q.get('s');
  try { code = code || localStorage.getItem(KEY); } catch (e) {}
  if (!code || !/^[a-z0-9]{4,12}$/.test(code)) code = Tema6Relay.rid(6);
  try { localStorage.setItem(KEY, code); } catch (e) {}

  var relay, panel, lastGo = null, lastSent = '', sendTimer = null, status = {}, toastT;

  function fragCounts() {
    return Reveal.getSlides().map(function (s) {
      var m = -1;
      s.querySelectorAll('.fragment').forEach(function (f) {
        var i = parseInt(f.getAttribute('data-fragment-index'), 10);
        if (!isNaN(i) && i > m) m = i;
      });
      return m + 1;
    });
  }
  function cur() {
    var i = Reveal.getIndices();
    return { h: i.h, f: i.f === undefined ? -1 : i.f, paused: Reveal.isPaused ? Reveal.isPaused() : false };
  }
  function key(s) { return s.h + ':' + s.f + ':' + (s.paused ? 1 : 0); }
  function sendState(full) {
    var s = cur(); s.t = 'state';
    if (full) s.fr = fragCounts();
    lastSent = key(s);
    relay.send(s);
  }
  function onLocalChange() {
    clearTimeout(sendTimer);
    sendTimer = setTimeout(function () {
      var s = cur(), k = key(s);
      if (lastGo && lastGo.k === k && Date.now() - lastGo.at < 4000) { lastSent = k; return; } // o celular já sabe
      if (k !== lastSent) sendState(false);
    }, 160);
  }

  function onMsg(m) {
    if (m.t === 'hello') { sendState(true); toast('Celular conectado'); }
    else if (m.t === 'go' && typeof m.h === 'number') {
      var f = typeof m.f === 'number' ? m.f : -1;
      if (Reveal.isPaused && Reveal.isPaused()) Reveal.togglePause(false);
      lastGo = { k: m.h + ':' + f + ':0', at: Date.now() };
      Reveal.slide(m.h, 0, f);
    }
    else if (m.t === 'pause') { Reveal.togglePause(!!m.on); lastGo = { k: key(cur()), at: Date.now() }; }
    else if (m.t === 'rate') {
      var b = document.querySelector('#juros .sim button[data-r="' + m.r + '"]');
      if (b) b.click();
    }
  }

  /* ---------- painel (tecla S) ---------- */
  function ctrlURL() {
    var u = new URL('controle.html', location.href);
    u.search = '?s=' + code; u.hash = '';
    return u.href;
  }
  function qrSVG(text) {
    var qr = qrcode(0, 'M'); qr.addData(text); qr.make();
    return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }
  function statusText() {
    var parts = [];
    if (status.peer) parts.push('<b class="ok">● Celular conectado</b> (' + status.via + ')');
    else parts.push('<b class="wait">● Aguardando o celular</b>');
    parts.push(status.mqtt ? 'MQTT ok' : 'MQTT —');
    parts.push(status.ntfy ? 'ntfy ok' : 'ntfy —');
    return parts.join(' · ');
  }
  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'rc-panel';
    panel.innerHTML =
      '<div class="rc-box" role="dialog" aria-label="Controle pelo celular">' +
      '<div class="rc-qr"></div>' +
      '<div class="rc-side">' +
      '<h3>Falas e controle no celular</h3>' +
      '<p>Aponte a câmera do celular para o QR code. A página mostra a fala de cada slide e tem os botões de avançar e voltar.</p>' +
      '<p class="rc-url"></p><p class="rc-code">Código da sessão: <b></b></p>' +
      '<p class="rc-st"></p>' +
      '<div class="rc-btns">' +
      '<button data-a="local">Abrir falas nesta tela</button>' +
      '<button data-a="classic">Visão do apresentador (antiga)</button>' +
      '<button data-a="new">Gerar novo código</button>' +
      '<button data-a="close" class="pri">Fechar (Esc)</button>' +
      '</div></div></div>';
    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      if (e.target === panel) return hide();
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'close') hide();
      else if (a === 'local') window.open(ctrlURL(), 'tema6falas', 'width=560,height=900');
      else if (a === 'classic') { hide(); if (window.RevealNotes) Reveal.getPlugin('notes').open(); }
      else if (a === 'new') {
        if (!confirmNew()) return;
        code = Tema6Relay.rid(6); try { localStorage.setItem(KEY, code); } catch (er) {}
        location.reload();
      }
    });
  }
  function confirmNew() { return true; }
  function fill() {
    panel.querySelector('.rc-qr').innerHTML = qrSVG(ctrlURL());
    panel.querySelector('.rc-url').textContent = ctrlURL();
    panel.querySelector('.rc-code b').textContent = code;
    panel.querySelector('.rc-st').innerHTML = statusText();
  }
  function show() { if (!panel) buildPanel(); fill(); panel.classList.add('on'); }
  function hide() { if (panel) panel.classList.remove('on'); }
  function toggle() { if (panel && panel.classList.contains('on')) hide(); else show(); }
  document.addEventListener('keydown', function (e) {
    if (!panel || !panel.classList.contains('on')) return;
    if (e.key === 'Escape' || e.key === 's' || e.key === 'S') { e.preventDefault(); e.stopImmediatePropagation(); hide(); }
    else e.stopImmediatePropagation();
  }, true);

  function toast(t) {
    var d = document.getElementById('rc-toast');
    if (!d) { d = document.createElement('div'); d.id = 'rc-toast'; document.body.appendChild(d); }
    d.textContent = '📱 ' + t; d.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { d.classList.remove('on'); }, 2200);
  }

  function start() {
    relay = new Tema6Relay(code, onMsg, function (s) {
      status = s;
      if (panel && panel.classList.contains('on')) panel.querySelector('.rc-st').innerHTML = statusText();
    });
    relay.onConnect = function () { var s = cur(); s.t = 'state'; s.fr = fragCounts(); relay.send(s, true); };
    Reveal.addKeyBinding({ keyCode: 83, key: 'S', description: 'Falas e controle no celular' }, toggle);
    ['slidechanged', 'fragmentshown', 'fragmenthidden', 'paused', 'resumed'].forEach(function (ev) { Reveal.on(ev, onLocalChange); });
    window.__remote = { code: code, relay: relay, show: show };
  }
  if (Reveal.isReady()) start(); else Reveal.on('ready', start);
})();
