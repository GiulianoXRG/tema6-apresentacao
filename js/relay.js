/* Canal entre a apresentação e o celular, sem servidor próprio.
   Usa três caminhos ao mesmo tempo e ignora mensagens repetidas:
   1) BroadcastChannel: mesma máquina (janela de falas aberta no próprio notebook), funciona até offline;
   2) MQTT público (HiveMQ e EMQX, via WebSocket seguro): sem limite de mensagens;
   3) ntfy.sh (porta 443): reserva para redes que bloqueiam as portas do MQTT; só é usado
      quando o outro lado não está sendo ouvido pelo MQTT, para economizar a cota diária. */
(function () {
  'use strict';
  var BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  var NTFY = 'ntfy.sh';

  function rid(n) {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', s = '', b = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < n; i++) s += a[b[i] % a.length];
    return s;
  }

  function Relay(code, onMsg, onStatus) {
    this.code = code; this.sid = rid(8);
    this.onMsg = onMsg; this.onStatus = onStatus || function () {};
    this.seen = {}; this.seenQ = [];
    this.up = { bc: false, mqtt: 0, ntfy: false };
    this.heard = { bc: 0, mqtt: 0, ntfy: 0 };
    this.clients = [];
    this._bc(); this._mqtt(); this._ntfy();
    var self = this;
    this._hb = setInterval(function () { self.send({ t: 'ping' }, true); self._status(); }, 12000);
  }
  Relay.rid = rid;

  Relay.prototype._status = function () {
    var now = Date.now(), h = this.heard, peer = Math.max(h.bc, h.mqtt, h.ntfy);
    var via = now - h.bc < 40000 ? 'mesmo computador' : now - h.mqtt < 40000 ? 'MQTT' : now - h.ntfy < 90000 ? 'ntfy' : '';
    this.onStatus({ net: this.up.mqtt > 0 || this.up.ntfy, mqtt: this.up.mqtt, ntfy: this.up.ntfy,
                    peer: peer && now - peer < 45000, via: via });
  };

  Relay.prototype._in = function (raw, via) {
    var m;
    try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
    if (!m || !m.id || m.sid === this.sid) return;
    this.heard[via] = Date.now();
    if (this.seen[m.id]) return;
    this.seen[m.id] = 1; this.seenQ.push(m.id);
    if (this.seenQ.length > 300) delete this.seen[this.seenQ.shift()];
    this._status();
    if (m.t !== 'ping') this.onMsg(m, via);
  };

  /* 1) mesma máquina */
  Relay.prototype._bc = function () {
    if (!('BroadcastChannel' in window)) return;
    var self = this;
    try {
      this.bc = new BroadcastChannel('tema6-' + this.code);
      this.bc.onmessage = function (e) { self._in(e.data, 'bc'); };
      this.up.bc = true;
    } catch (e) {}
  };

  /* 2) MQTT */
  Relay.prototype._mqtt = function () {
    if (!window.mqtt) return;
    var self = this, topic = 'ufrn-atuaria/tema6/' + this.code;
    BROKERS.forEach(function (url) {
      var c, ok = false;
      try {
        c = window.mqtt.connect(url, { clientId: 't6' + self.sid + rid(4), keepalive: 30, reconnectPeriod: 4000,
                                       connectTimeout: 9000, clean: true });
      } catch (e) { return; }
      c.on('connect', function () { if (!ok) { ok = true; self.up.mqtt++; } c.subscribe(topic, { qos: 0 }); self._status(); if (self.onConnect) self.onConnect(); });
      c.on('close', function () { if (ok) { ok = false; self.up.mqtt--; self._status(); } });
      c.on('error', function () {});
      c.on('message', function (t, payload) { self._in(payload.toString(), 'mqtt'); });
      c._t6topic = topic;
      self.clients.push(c);
    });
  };

  /* 3) ntfy.sh */
  Relay.prototype._ntfy = function () {
    var self = this, topic = 'ufrn-atuaria-tema6-' + this.code, wait = 2000;
    this.ntfyTopic = topic;
    function open() {
      var ws;
      try { ws = new WebSocket('wss://' + NTFY + '/' + topic + '/ws'); } catch (e) { return; }
      ws.onopen = function () { self.up.ntfy = true; wait = 2000; self._status(); if (self.onConnect) self.onConnect(); };
      ws.onmessage = function (e) {
        try { var d = JSON.parse(e.data); if (d.event === 'message') self._in(d.message, 'ntfy'); } catch (er) {}
      };
      ws.onclose = function () {
        self.up.ntfy = false; self._status();
        setTimeout(open, wait); wait = Math.min(wait * 2, 30000);
      };
      ws.onerror = function () { try { ws.close(); } catch (e) {} };
      self.ws = ws;
    }
    open();
  };

  /* Envia por todos os caminhos úteis. light=true: nunca usa o ntfy (batimentos). */
  Relay.prototype.send = function (msg, light) {
    msg.id = rid(10); msg.sid = this.sid;
    var s = JSON.stringify(msg), now = Date.now();
    if (this.bc) try { this.bc.postMessage(s); } catch (e) {}
    this.clients.forEach(function (c) { if (c.connected) try { c.publish(c._t6topic, s, { qos: 0 }); } catch (e) {} });
    var peerNear = now - this.heard.bc < 40000 || (this.up.mqtt > 0 && now - this.heard.mqtt < 40000);
    var needNtfy = !light && this.up.ntfy && !peerNear;
    if (needNtfy) {
      fetch('https://' + NTFY + '/' + this.ntfyTopic, { method: 'POST', body: s }).catch(function () {});
    }
  };

  window.Tema6Relay = Relay;
})();
