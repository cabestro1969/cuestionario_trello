/* IES Comuneros de Castilla - Departamento de Tecnología
   Laboratorio virtual: interfaz, polímetro, osciloscopio, cuaderno de medidas, barridos y calculadoras. */
(function () {
  'use strict';
  var F = window.LABFMT, E = window.ESQUEMAS, CIR = window.CIRCUITOS, ORD = window.CIRCUITOS_ORDEN;
  var nf = F.nf, fmtV = F.fmtV, fmtI = F.fmtI;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (html != null) e.innerHTML = html; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  var def, p, x, sim, hist, running = true, speed = 1, simAdv = 0, lastTs = 0, red = null, black = null;
  var meterMode = 'V', meterEl = null, meterAC = 'cc', done = [], thr = null, thrTimer = null;
  var sc = { ch: ['', ''], vdiv: [1, 1], pos: [0, 0], tdiv: 0.005, frozen: false };
  var notebook = [];

  /* ---------- Histórico ---------- */
  function Hist(cap, nodes, mids) {
    this.cap = cap; this.nodes = nodes; this.mids = mids; this.nn = nodes.length; this.w = nodes.length + mids.length;
    this.a = new Float32Array(cap * Math.max(1, this.w)); this.t = new Float64Array(cap); this.head = 0; this.count = 0; this.ni = {};
    var self = this; nodes.forEach(function (n, i) { self.ni[n] = i; });
  }
  Hist.prototype.push = function (s) {
    var o = this.head * this.w, i;
    for (i = 0; i < this.nn; i++) this.a[o + i] = s.v(this.nodes[i]);
    for (i = 0; i < this.mids.length; i++) this.a[o + this.nn + i] = s.i(this.mids[i]);
    this.t[this.head] = s.t; this.head = (this.head + 1) % this.cap; this.count = Math.min(this.count + 1, this.cap);
  };
  Hist.prototype.pos = function (k) { return (this.head - this.count + k + this.cap) % this.cap; };
  Hist.prototype.nv = function (name, pos) { return name === '0' ? 0 : (this.ni[name] === undefined ? 0 : this.a[pos * this.w + this.ni[name]]); };
  Hist.prototype.pv = function (pr, pos) { return this.nv(pr.p, pos) - this.nv(pr.n, pos); };
  Hist.prototype.clear = function () { this.head = 0; this.count = 0; };
  Hist.prototype.tAt = function (k) { return this.t[this.pos(k)]; };

  function probeById(id) { return def.probes.filter(function (q) { return q.id === id; })[0]; }
  function per() { return typeof def.period === 'function' ? def.period(p) : def.period; }
  function defWindow() { return def.period ? 4 * per() : 0.2; }
  function stat(pr, sec, kind) {
    if (!hist || !hist.count) return 0;
    sec = sec || defWindow();
    var tn = hist.tAt(hist.count - 1), mx = -Infinity, mn = Infinity, sum = 0, sq = 0, n = 0;
    for (var k = hist.count - 1; k >= 0; k--) {
      if (hist.tAt(k) < tn - sec) break;
      var v = hist.pv(pr, hist.pos(k)); if (v > mx) mx = v; if (v < mn) mn = v; sum += v; sq += v * v; n++;
    }
    if (!n) return 0;
    return kind === 'max' ? mx : kind === 'min' ? mn : kind === 'mean' ? sum / n : Math.sqrt(sq / n);
  }
  var H = {
    max: function (id, s) { return stat(probeById(id), s, 'max'); }, min: function (id, s) { return stat(probeById(id), s, 'min'); },
    mean: function (id, s) { return stat(probeById(id), s, 'mean'); }, n: function () { return hist ? hist.count : 0; }
  };

  /* ---------- Carga de un circuito ---------- */
  function loadCircuit(id) {
    if (!CIR[id]) id = 'divisor';
    def = CIR[id]; p = {}; x = {}; def.params.forEach(function (q) { if (q.type !== 'action') p[q.id] = q.value; });
    done = def.retos.map(function () { return false; });
    sim = new Sim(def.build(p, x)); if (def.stat) for (var i = 0; i < 20; i++) sim.step(0.01);
    var mids = (def.meters || []).map(function (m) { return m.id; });
    hist = new Hist(30000, sim.nodes, mids);
    red = null; black = null; meterMode = 'V'; thr = null;
    var pr = def.probes; sc.ch = [def.scope[0], def.scope[1]]; sc.vdiv = [1, 1]; sc.pos = [0, 0];
    speed = def.speed || 1; simAdv = 0; sc.tdiv = def.tdiv || (def.autoT ? def.autoT(p) : 0.1); sc.frozen = false; sc.tMark = null;
    chooseDefaultVdiv();
    if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    notebook = store('lab-cuaderno-' + id) || [];
    buildUI(); updateSchem(); computeThreshold(); renderNotebook(); renderSweepEmpty();
    document.title = def.titulo + ' · Laboratorio virtual · IES Comuneros de Castilla';
  }
  function chooseDefaultVdiv() {
    var tops = { divisor: 2, led: 2, diodo: 2, mediaonda: 5, puente: 5, rc: 2, transistor: 2, darlington: 2, temporizador: 2, oscuridad: 2, rele: 5, temperatura: 1 };
    sc.vdiv = [tops[def.id] || 2, def.id === 'temperatura' ? 0.5 : (tops[def.id] || 2)];
    sc.pos = def.period ? [1.5, -1.5] : [-3, -3];
  }
  function rebuild() { sim.setNetlist(def.build(p, x)); }

  /* ---------- UI: chips, parámetros, instrumentos ---------- */
  function buildChips() {
    var nav = $('#chips'); nav.innerHTML = '';
    ORD.forEach(function (id) {
      var c = CIR[id], b = el('button', { type: 'button', 'data-id': id, 'aria-pressed': 'false' }, '<b>' + c.practica.split(' ')[0] + '</b> ' + c.titulo.split(':')[0].replace(' con tres resistencias', '').replace(' con condensador y transistor', '').replace(' con resistencia limitadora', '').replace(' de alta temperatura con TMP36', ' de temperatura'));
      b.addEventListener('click', function () { loadCircuit(id); });
      nav.appendChild(b);
    });
  }
  function buildUI() {
    $$('#chips button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-id') === def.id ? 'true' : 'false'); });
    $('#ctitle').textContent = def.titulo; $('#cdesc').innerHTML = def.desc;
    $('#csim').textContent = 'Práctica ' + def.practica + ' · en ' + def.sim; $('#csim').className = 'tag ' + (def.sim === 'Crocodile' ? 'croco' : 'tink');
    var pid = def.practica.split(' ')[0].toLowerCase(); $('#cprac').setAttribute('href', 'practicas.html#' + pid);
    $('#schem').innerHTML = E.get(def.id);
    $$('#schem .tp').forEach(function (g) {
      function pick() { pickNode(g.getAttribute('data-node')); }
      g.addEventListener('click', pick); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    buildParams(); buildMeter(); buildScopeControls(); buildSpeed(); buildRetos(); buildSweepBtn();
    $('#nodelist').innerHTML = Object.keys(def.nodes).map(function (k) { return '<li><b>' + k + '</b> · ' + def.nodes[k] + '</li>'; }).join('');
  }
  function buildParams() {
    var box = $('#params'); box.innerHTML = '';
    def.params.forEach(function (q) {
      var row = el('div', { class: 'prm' });
      if (q.type === 'range') {
        var id = 'prm-' + q.id, out = el('output', { for: id });
        var inp = el('input', { type: 'range', id: id, min: q.min, max: q.max, step: q.step, value: p[q.id] });
        var lab = el('label', { for: id }, q.label);
        var show = function () { out.textContent = nf(p[q.id], q.step < 1 ? 2 : 0).replace(/,00$/, '') + (q.unit ? ' ' + q.unit : ''); };
        inp.addEventListener('input', function () { p[q.id] = parseFloat(inp.value); show(); onParam(q.id); });
        show(); row.appendChild(lab); row.appendChild(el('div', { class: 'rng' })); row.lastChild.appendChild(inp); row.lastChild.appendChild(out);
      } else if (q.type === 'select') {
        var sid = 'prm-' + q.id, sel = el('select', { id: sid });
        q.opts.forEach(function (o, i) { var op = el('option', { value: i }, o[1]); if (o[0] === p[q.id]) op.selected = true; sel.appendChild(op); });
        sel.addEventListener('change', function () { p[q.id] = q.opts[sel.value][0]; onParam(q.id); });
        row.appendChild(el('label', { for: sid }, q.label)); row.appendChild(sel);
      } else if (q.type === 'action') {
        var ab = el('button', { type: 'button', class: 'btn sec' }, q.label);
        ab.addEventListener('click', function () { q.run(p, x, sim); rebuild(); hist.clear(); updateSchem(); computeThreshold(); });
        row.appendChild(ab);
      } else if (q.type === 'hold') {
        row.appendChild(el('span', { class: 'lbl' }, q.label));
        var hb = el('button', { type: 'button', class: 'btn acc hold' }, q.label2 || 'Mantener pulsado');
        var set = function (v) { p[q.id] = v; hb.classList.toggle('on', v === 1); onParam(q.id); };
        hb.addEventListener('pointerdown', function (e) { hb.setPointerCapture && hb.setPointerCapture(e.pointerId); set(1); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { hb.addEventListener(ev, function () { if (p[q.id] === 1) set(0); }); });
        hb.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(1); } });
        hb.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') set(0); });
        var bb = el('button', { type: 'button', class: 'btn sec' }, 'Pulso breve (' + String(q.brief).replace('.', ',') + ' s)');
        bb.addEventListener('click', function () { set(1); setTimeout(function () { set(0); }, q.brief * 1000); });
        var wrap = el('div', { class: 'holdrow' }); wrap.appendChild(hb); wrap.appendChild(bb); row.appendChild(wrap);
      }
      box.appendChild(row);
    });
  }
  function onParam(id) {
    if (!def.stat && !def.period && hist && hist.count) sc.tMark = sim.t;
    rebuild(); updateSchem();
    if (id === 'f' && def.autoT) { sc.tdiv = nearestT(def.autoT(p)); $('#tdiv').value = String(sc.tdiv); }
    scheduleThreshold();
  }
  function buildSpeed() {
    var sel = $('#speed'); sel.innerHTML = '';
    var list = def.speeds || [1];
    list.forEach(function (s) { var o = el('option', { value: s }, '× ' + String(s).replace('.', ',')); if (s === speed) o.selected = true; sel.appendChild(o); });
    sel.disabled = !def.speeds; $('#speedrow').style.display = def.speeds ? '' : 'none';
  }
  function pickNode(n) {
    if (meterMode !== 'V') setMeterMode('V');
    if (!red || (red && black)) { red = n; black = null; } else { black = n; }
    syncMeterSel();
  }

  /* ---------- Polímetro ---------- */
  function buildMeter() {
    var opts = Object.keys(def.nodes).map(function (k) { return '<option value="' + k + '">' + k + ' – ' + def.nodes[k] + '</option>'; }).join('');
    $('#mred').innerHTML = '<option value="">—</option>' + opts; $('#mblack').innerHTML = '<option value="">—</option>' + opts;
    var ms = (def.meters || []).filter(function (m) { return sim.els.some(function (e) { return e.id === m.id || m.id.indexOf(e.id + '.') === 0; }); });
    $('#mamp').innerHTML = ms.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('');
    meterEl = ms.length ? ms[0].id : null;
    $('#mac').style.display = def.period ? '' : 'none'; meterAC = 'cc'; $('#macsel').value = 'cc';
    red = Object.keys(def.nodes)[0]; black = '0'; if (def.probes[1]) { red = def.probes[1].p; black = def.probes[1].n; }
    setMeterMode('V'); syncMeterSel();
  }
  function setMeterMode(m) {
    meterMode = m; $$('#mmode button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === m ? 'true' : 'false'); });
    $('#mvrow').style.display = m === 'V' ? '' : 'none'; $('#marow').style.display = m === 'A' ? '' : 'none';
  }
  function syncMeterSel() { $('#mred').value = red || ''; $('#mblack').value = black || ''; markProbes(); }
  function markProbes() {
    $$('#schem .tp').forEach(function (g) { var n = g.getAttribute('data-node'); g.classList.toggle('pr', n === red); g.classList.toggle('pb', n === black && n !== red); });
  }
  function meterReading() {
    if (meterMode === 'V') {
      if (red == null || black == null || red === '' || black === '') return { txt: '— — —', unit: '', val: null, label: '' };
      var lab = 'V(' + red + '−' + black + ')', v;
      if (def.period && hist.count) {
        var pr = { p: red, n: black }; v = meterAC === 'cc' ? stat(pr, null, 'mean') : stat(pr, null, 'rms'); lab += meterAC === 'cc' ? ' cc' : ' ef';
      } else v = sim.vd(red, black);
      return { val: v, label: lab, txt: fmtV(v), ac: meterAC };
    }
    if (!meterEl) return { txt: '— — —', val: null, label: '' };
    var i = sim.i(meterEl);
    if (def.period && hist.count) { var j = hist.mids.indexOf(meterEl), s = 0, n = 0, tn = hist.tAt(hist.count - 1); for (var k = hist.count - 1; k >= 0; k--) { if (hist.tAt(k) < tn - defWindow()) break; s += hist.a[hist.pos(k) * hist.w + hist.nn + j]; n++; } if (n) i = s / n; }
    return { val: i, label: 'I(' + meterEl + ')', txt: fmtI(i) };
  }

  /* ---------- Osciloscopio ---------- */
  var TDIVS = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
  var VDIVS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
  function fT(t) { return t >= 1 ? nf(t, 0) + ' s' : t >= 0.001 ? nf(t * 1000, t * 1000 < 1 ? 1 : 0).replace(/,0$/, '').replace(',0', '') + ' ms' : nf(t * 1e6, 0) + ' µs'; }
  function fV(v) { return v >= 1 ? nf(v, 0) + ' V' : nf(v * 1000, 0) + ' mV'; }
  function nearestT(t) { var b = TDIVS[0]; TDIVS.forEach(function (v) { if (Math.abs(Math.log(v / t)) < Math.abs(Math.log(b / t))) b = v; }); return b; }
  function buildScopeControls() {
    var po = '<option value="">Apagado</option>' + def.probes.map(function (q) { return '<option value="' + q.id + '">' + q.label + '</option>'; }).join('');
    [0, 1].forEach(function (c) {
      var s = $('#sch' + c); s.innerHTML = po; s.value = sc.ch[c];
      var v = $('#svd' + c); v.innerHTML = VDIVS.map(function (d) { return '<option value="' + d + '">' + fV(d) + '/div</option>'; }).join(''); v.value = String(sc.vdiv[c]);
      $('#spos' + c).value = sc.pos[c];
    });
    $('#tdiv').innerHTML = TDIVS.map(function (d) { return '<option value="' + d + '">' + fT(d) + '/div</option>'; }).join(''); sc.tdiv = nearestT(sc.tdiv); $('#tdiv').value = String(sc.tdiv);
    $('#freeze').checked = false;
  }
  var canvas, ctx;
  function drawScope() {
    if (!canvas || sc.frozen) return;
    var dpr = window.devicePixelRatio || 1, cw = canvas.clientWidth, chh = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(chh * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var W = cw, Hh = chh;
    ctx.fillStyle = '#06140c'; ctx.fillRect(0, 0, W, Hh);
    ctx.strokeStyle = 'rgba(120,255,160,.18)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var i = 0; i <= 10; i++) { var gx = Math.round(i * W / 10) + .5; ctx.moveTo(gx, 0); ctx.lineTo(gx, Hh); }
    for (i = 0; i <= 8; i++) { var gy = Math.round(i * Hh / 8) + .5; ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
    ctx.stroke(); ctx.strokeStyle = 'rgba(120,255,160,.4)'; ctx.beginPath(); ctx.moveTo(0, Hh / 2 + .5); ctx.lineTo(W, Hh / 2 + .5); ctx.moveTo(W / 2 + .5, 0); ctx.lineTo(W / 2 + .5, Hh); ctx.stroke();
    if (!hist.count) return;
    var T = sc.tdiv * 10, tn = hist.tAt(hist.count - 1), t0 = tn - T, t1 = hist.tAt(0);
    var cols = ['#ffd23f', '#4fd6ff'], pr = [probeById(sc.ch[0]), probeById(sc.ch[1])];
    if (def.period && T < 1 && pr[0]) {
      var lvl = 0, found = -1, prev = null;
      for (var k = hist.count - 1; k > 0; k--) {
        var tk = hist.tAt(k); if (tk + T > tn) continue; if (tk < tn - 3 * T - 0.05) break;
        var va = hist.pv(pr[0], hist.pos(k - 1)), vb = hist.pv(pr[0], hist.pos(k));
        if (va < lvl && vb >= lvl) { found = k; break; }
      }
      if (found >= 0) t0 = hist.tAt(found);
    }
    if (tn < T) t0 = t1;
    else if (!def.period && sc.tMark != null) t0 = Math.max(t1, sc.tMark - 0.04 * T);
    [1, 0].forEach(function (c) {
      var q = pr[c]; if (!q) return;
      ctx.strokeStyle = cols[c]; ctx.lineWidth = 1.8; ctx.beginPath(); var first = true;
      for (var k2 = 0; k2 < hist.count; k2++) {
        var tt = hist.tAt(k2); if (tt < t0 - T * 0.02) continue; if (tt > t0 + T) break;
        var v = hist.pv(q, hist.pos(k2)), px = (tt - t0) / T * W, py = Hh / 2 - (v / sc.vdiv[c] + sc.pos[c]) * Hh / 8;
        if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = cols[c]; var gy0 = Hh / 2 - sc.pos[c] * Hh / 8; ctx.beginPath(); ctx.moveTo(0, gy0); ctx.lineTo(10, gy0 - 5); ctx.lineTo(10, gy0 + 5); ctx.fill();
    });
    var m = [0, 1].map(function (c) {
      var q = pr[c]; if (!q) return '<span class="off">CH' + (c + 1) + ' apagado</span>';
      var mx = -Infinity, mn = Infinity, s = 0, n = 0, cross = [];
      for (var k3 = 0; k3 < hist.count; k3++) {
        var tt = hist.tAt(k3); if (tt < t0) continue; if (tt > t0 + T) break;
        var v = hist.pv(q, hist.pos(k3)); mx = Math.max(mx, v); mn = Math.min(mn, v); s += v; n++;
      }
      if (!n) return '';
      var mid = (mx + mn) / 2, prevv = null, prevt = null;
      for (var k4 = 0; k4 < hist.count; k4++) { var t4 = hist.tAt(k4); if (t4 < t0) continue; if (t4 > t0 + T) break; var v4 = hist.pv(q, hist.pos(k4)); if (prevv !== null && prevv < mid && v4 >= mid && mx - mn > 0.05) cross.push(t4); prevv = v4; }
      var f = cross.length > 1 ? (cross.length - 1) / (cross[cross.length - 1] - cross[0]) : null;
      return '<span style="color:' + cols[c] + '"><b>CH' + (c + 1) + '</b> máx ' + fmtV(mx) + ' · mín ' + fmtV(mn) + ' · pp ' + fmtV(mx - mn) + ' · med ' + fmtV(s / n) + (f ? ' · f ≈ ' + nf(f, f < 10 ? 1 : 0) + ' Hz' : '') + '</span>';
    });
    $('#smeas').innerHTML = m.join('<br>');
  }

  /* ---------- Esquema vivo ---------- */
  var showV = false;
  function updateSchem() {
    var box = $('#schem'); E.applyWhen(box, p);
    if (def.sw) { var st = def.sw(p); Object.keys(st).forEach(function (id) { $$('[data-sw="' + id + '"]', box).forEach(function (g) { var o = $('.sw-open', g), c = $('.sw-closed', g); if (o) o.style.display = st[id] ? 'none' : ''; if (c) c.style.display = st[id] ? '' : 'none'; }); }); }
    $$('[data-relay]', box).forEach(function (g) { var closed = g.getAttribute('data-relay') === 'closed'; g.style.display = (!!x.relay === closed) ? '' : 'none'; });
    $$('[data-glow]', box).forEach(function (g) {
      var id = g.getAttribute('data-glow'), i = sim.cur[id] !== undefined && sim.els.some(function (e) { return e.id === id && e.t === 'D'; }) ? sim.i(id) : (sim.cur.Lamp !== undefined ? sim.i('Lamp') * 0.2 : 0);
      var b = clamp(Math.abs(i) / 0.012, 0, 1); g.setAttribute('opacity', (0.9 * Math.pow(b, 0.6)).toFixed(2));
    });
    $$('.tpv', box).forEach(function (t) { t.textContent = showV ? fmtV(sim.v(t.getAttribute('data-tpv'))) : ''; });
    markProbes();
  }

  /* ---------- Lecturas, explicación, retos ---------- */
  function buildRetos() {
    var ol = $('#retos'); ol.innerHTML = '';
    def.retos.forEach(function (r, i) { var li = el('li', { id: 'reto' + i }, '<span class="ck" aria-hidden="true"></span><span>' + r.t + '</span>'); ol.appendChild(li); });
  }
  function updateRetos() {
    var n = 0;
    def.retos.forEach(function (r, i) {
      var ok = false; try { ok = !!r.ok(sim, p, x, H); } catch (e) { ok = false; }
      if (ok) done[i] = true; if (done[i]) n++;
      var li = $('#reto' + i); if (li) li.classList.toggle('ok', !!done[i]);
    });
    $('#retoscount').textContent = '(' + n + '/' + def.retos.length + ')';
  }
  function updatePanel() {
    var r = def.readouts(sim, p, x, H), html = '';
    r.forEach(function (q) { html += '<div class="tile"><span>' + q[0] + '</span><b>' + q[1] + '</b></div>'; });
    if (thr != null) html += '<div class="tile hl"><span>' + def.threshold.label + '</span><b>' + thr + '</b></div>';
    $('#readouts').innerHTML = html;
    $('#explain').innerHTML = def.explain(sim, p, x).map(function (t) { return '<li>' + t + '</li>'; }).join('');
    var m = meterReading(); $('#mval').textContent = m.txt; $('#mlab').textContent = m.label || '';
    updateRetos();
  }
  function computeThreshold() {
    var th = def.threshold; if (!th) { thr = null; return; }
    function at(v) {
      var p2 = Object.assign({}, p); p2[th.param] = v; var x2 = Object.assign({}, x); x2.relay = false;
      var s2 = new Sim(def.build(p2, x2)), dt = def.stat ? 0.01 : def.dt, n = th.settle || 15; for (var i = 0; i < n; i++) s2.step(dt); return th.on(s2, p2);
    }
    var a = at(th.lo), b = at(th.hi); if (a === b) { thr = a ? 'no se apaga' : 'nunca se activa'; return; }
    var lo = th.lo, hi = th.hi; for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (at(mid) === a) lo = mid; else hi = mid; }
    thr = nf((lo + hi) / 2, 0) + th.unit;
  }
  function scheduleThreshold() { clearTimeout(thrTimer); thrTimer = setTimeout(computeThreshold, 150); }

  /* ---------- Bucle de simulación ---------- */
  function frame(ts) {
    var real = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : 0.016; lastTs = ts;
    if (running) {
      var dt = typeof def.dt === 'function' ? def.dt(p) : def.dt, steps;
      if (def.stat) steps = 2; else { simAdv += real * speed; steps = Math.min(Math.floor(simAdv / dt), 700); simAdv -= steps * dt; if (steps === 700) simAdv = 0; }
      var rb = false;
      for (var i = 0; i < steps; i++) { sim.step(dt); hist.push(sim); if (def.post && def.post(sim, p, x, H, dt)) rb = true; if (rb) { rebuild(); rb = false; } }
    }
    uiTick(ts); requestAnimationFrame(frame);
  }
  var lastUi = 0;
  function uiTick(ts) {
    if (ts - lastUi < 66) return; lastUi = ts;
    updateSchem(); updatePanel(); drawScope();
  }

  /* ---------- Cuaderno de medidas ---------- */
  function paramText() {
    return def.params.filter(function (q) { return q.type === 'range' || q.type === 'select'; }).map(function (q) {
      var v = p[q.id], t = q.type === 'select' ? (q.opts.filter(function (o) { return o[0] === v; })[0] || [0, v])[1] : nf(v, q.step < 1 ? 2 : 0).replace(/,00$/, '') + (q.unit ? ' ' + q.unit : '');
      return q.label.split('(')[0].trim() + ': ' + t;
    }).join(' · ');
  }
  function addRow(m, v) { notebook.push({ m: m, v: v, pr: paramText(), t: '', n: '' }); store('lab-cuaderno-' + def.id, notebook); renderNotebook(); }
  function renderNotebook() {
    var tb = $('#nbbody'); tb.innerHTML = '';
    notebook.forEach(function (r, i) {
      var tr = el('tr'); tr.innerHTML = '<td>' + (i + 1) + '</td><td>' + r.m + '</td><td class="mono">' + r.v + '</td><td class="small">' + r.pr + '</td><td><input type="text" aria-label="Valor teórico fila ' + (i + 1) + '" placeholder="p. ej. 2,95 V" class="teo"></td><td><input type="text" aria-label="Nota fila ' + (i + 1) + '" placeholder="Qué pasa y por qué" class="note"></td><td><button type="button" class="btn sec x" aria-label="Borrar fila ' + (i + 1) + '">×</button></td>';
      var ti = $('.teo', tr); ti.value = r.t || ''; ti.addEventListener('input', function () { r.t = ti.value; store('lab-cuaderno-' + def.id, notebook); });
      var inp = $('.note', tr); inp.value = r.n || ''; inp.addEventListener('input', function () { r.n = inp.value; store('lab-cuaderno-' + def.id, notebook); });
      $('.x', tr).addEventListener('click', function () { notebook.splice(i, 1); store('lab-cuaderno-' + def.id, notebook); renderNotebook(); });
      tb.appendChild(tr);
    });
    $('#nbempty').style.display = notebook.length ? 'none' : '';
  }
  function csvEscape(s) { s = String(s == null ? '' : s); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function download(name, text) { var a = el('a', { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function nbCSV() { return ['N;Medida;Valor medido;Parametros;Valor teorico;Nota'].concat(notebook.map(function (r, i) { return [i + 1, r.m, r.v, r.pr, r.t, r.n].map(csvEscape).join(';'); })).join('\n'); }

  /* ---------- Barrido automático ---------- */
  var sweepRows = null;
  function buildSweepBtn() { $('#sweepbox').style.display = def.sweep ? '' : 'none'; }
  function renderSweepEmpty() { sweepRows = null; $('#sweeptable').innerHTML = ''; var c = $('#plot'); if (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); } $('#plotbox').style.display = 'none'; }
  function runSweep() {
    var sw = def.sweep, rows = [], v;
    for (v = sw.from; v <= sw.to + 1e-9; v += sw.step) {
      var vv = Math.round(v * 1000) / 1000, p2 = Object.assign({}, p); p2[sw.param] = vv; var x2 = Object.assign({}, x);
      var s2 = new Sim(def.build(p2, x2)); for (var i = 0; i < 30; i++) s2.step(0.01);
      rows.push(sw.cols.map(function (c) { return c[1](s2, p2); }));
    }
    sweepRows = rows;
    var head = '<tr>' + sw.cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr>';
    $('#sweeptable').innerHTML = '<thead>' + head + '</thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td class="mono">' + (isFinite(c) ? nf(c, Math.abs(c) < 1 ? 3 : 2) : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    $('#plotbox').style.display = ''; drawPlot(rows, sw.plot);
  }
  function drawPlot(rows, pl) {
    var c = $('#plot'), dpr = window.devicePixelRatio || 1, cw = c.clientWidth, chh = 300; c.width = Math.round(cw * dpr); c.height = Math.round(chh * dpr);
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cs = getComputedStyle(document.body), ink = cs.color;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cw, chh); ink = '#12263a';
    var pts = rows.map(function (r) { return [r[pl.x], r[pl.y]]; }).filter(function (q) { return isFinite(q[0]) && isFinite(q[1]); });
    if (!pts.length) return;
    var xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min(0, Math.min.apply(null, ys)), y1 = Math.max.apply(null, ys); if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1;
    var L = 56, R = 14, Tp = 30, B = 44, pw = cw - L - R, ph = chh - Tp - B;
    function X(v) { return L + (v - x0) / (x1 - x0) * pw; } function Y(v) { return Tp + ph - (v - y0) / (y1 - y0) * ph; }
    g.strokeStyle = '#d9d4c7'; g.fillStyle = ink; g.font = '11px system-ui'; g.lineWidth = 1;
    for (var i = 0; i <= 5; i++) {
      var gy = Y(y0 + (y1 - y0) * i / 5); g.beginPath(); g.moveTo(L, gy); g.lineTo(L + pw, gy); g.stroke(); g.textAlign = 'right'; g.fillText(nf(y0 + (y1 - y0) * i / 5, 2), L - 6, gy + 4);
      var gx = X(x0 + (x1 - x0) * i / 5); g.beginPath(); g.moveTo(gx, Tp); g.lineTo(gx, Tp + ph); g.stroke(); g.textAlign = 'center'; g.fillText(nf(x0 + (x1 - x0) * i / 5, 2), gx, Tp + ph + 16);
    }
    g.strokeStyle = ink; g.lineWidth = 1.5; g.strokeRect(L, Tp, pw, ph);
    g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText(pl.title, L + pw / 2, 18); g.fillText(pl.xl, L + pw / 2, chh - 8);
    g.save(); g.translate(14, Tp + ph / 2); g.rotate(-Math.PI / 2); g.fillText(pl.yl, 0, 0); g.restore();
    g.strokeStyle = '#0e7c86'; g.lineWidth = 2; g.beginPath(); pts.forEach(function (q, k) { if (k) g.lineTo(X(q[0]), Y(q[1])); else g.moveTo(X(q[0]), Y(q[1])); }); g.stroke();
    g.fillStyle = '#f2a900'; pts.forEach(function (q) { g.beginPath(); g.arc(X(q[0]), Y(q[1]), 3.5, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 1; g.stroke(); });
  }

  /* ---------- Calculadoras ---------- */
  var E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  function e12up(r) { if (r <= 0) return 0; var dec = Math.pow(10, Math.floor(Math.log10(r))); for (var k = 0; k < E12.length; k++) if (E12[k] * dec >= r * 0.999) return E12[k] * dec; return 10 * dec; }
  function calc(id, fn) { var box = $('#' + id); $$('input', box).forEach(function (i) { i.addEventListener('input', run); }); function run() { var v = {}; $$('input', box).forEach(function (i) { v[i.name] = parseFloat(String(i.value).replace(',', '.')); }); var out = $('.out', box); try { out.innerHTML = fn(v); } catch (e) { out.textContent = '—'; } } run(); }
  function initCalcs() {
    calc('c-led', function (v) { var r = (v.vcc - v.vled) / (v.i / 1000), rn = e12up(r), ir = (v.vcc - v.vled) / rn; if (!(r > 0)) return 'La pila debe superar la tensión del LED.'; return 'R = (Vcc − V<sub>LED</sub>)/I = <b>' + F.fR(Math.round(r)) + '</b><br>Valor normalizado (E12) por encima: <b>' + F.fR(Math.round(rn)) + '</b> → I real = ' + nf(ir * 1000, 1) + ' mA<br>Potencia en R = ' + nf(ir * ir * rn * 1000, 0) + ' mW'; });
    calc('c-rc', function (v) { var tau = v.r * 1000 * v.c / 1e6; return 'τ = R·C = <b>' + nf(tau, 3) + ' s</b><br>63 % en t = τ · 86 % en 2τ · 95 % en 3τ · 99 % en 5τ = <b>' + nf(5 * tau, 3) + ' s</b>'; });
    calc('c-div', function (v) { return 'V<sub>salida</sub> = Vin·R2/(R1+R2) = <b>' + nf(v.vin * v.r2 / (v.r1 + v.r2), 3) + ' V</b><br>Corriente I = ' + nf(v.vin / ((v.r1 + v.r2) * 1000) * 1000, 3) + ' mA'; });
    calc('c-bjt', function (v) { var ib = (v.vin - 0.7) / (v.rb * 1000), ic = v.beta * ib, icmax = (v.vcc - 0.2) / (v.rc * 1000); var sat = ic >= icmax; return 'I<sub>B</sub> = (Vin − 0,7)/Rb = <b>' + nf(ib * 1e6, 1) + ' µA</b><br>I<sub>C</sub> = β·I<sub>B</sub> = ' + nf(ic * 1000, 2) + ' mA · I<sub>C</sub> máx = ' + nf(icmax * 1000, 2) + ' mA<br>Estado: <b>' + (ib <= 0 ? 'corte' : sat ? 'saturación (Ic real ≈ ' + nf(icmax * 1000, 2) + ' mA)' : 'zona activa') + '</b>'; });
    calc('c-cap', function (v) { var list = String(v.lista || '').split(/[;,\s]+/).filter(Boolean).map(parseFloat); return ''; });
    var capBox = $('#c-cap'), capIn = $('input', capBox);
    function capRun() { var l = capIn.value.split(/[;\s]+/).filter(Boolean).map(function (s) { return parseFloat(s.replace(',', '.')); }).filter(function (n) { return n > 0; }); var o = $('.out', capBox); if (l.length < 2) { o.textContent = 'Escribe al menos dos valores (en µF) separados por espacios.'; return; } var par = l.reduce(function (a, b) { return a + b; }, 0), ser = 1 / l.reduce(function (a, b) { return a + 1 / b; }, 0); o.innerHTML = 'En <b>paralelo</b> (se suman): C<sub>T</sub> = <b>' + nf(par, 2) + ' µF</b><br>En <b>serie</b> (1/C<sub>T</sub> = Σ1/Ci): C<sub>T</sub> = <b>' + nf(ser, 2) + ' µF</b>'; }
    capIn.addEventListener('input', capRun); capRun();
  }

  /* ---------- Arranque ---------- */
  function init() {
    canvas = $('#scope'); ctx = canvas.getContext('2d');
    buildChips();
    $('#showv').addEventListener('change', function (e) { showV = e.target.checked; updateSchem(); });
    $$('#mmode button').forEach(function (b) { b.addEventListener('click', function () { setMeterMode(b.getAttribute('data-m')); }); });
    $('#mred').addEventListener('change', function (e) { red = e.target.value || null; markProbes(); });
    $('#mblack').addEventListener('change', function (e) { black = e.target.value || null; markProbes(); });
    $('#mamp').addEventListener('change', function (e) { meterEl = e.target.value; });
    $('#macsel').addEventListener('change', function (e) { meterAC = e.target.value; });
    $('#mnote').addEventListener('click', function () { var m = meterReading(); if (m.val == null) return; addRow(m.label, m.txt); });
    [0, 1].forEach(function (c) {
      $('#sch' + c).addEventListener('change', function (e) { sc.ch[c] = e.target.value; });
      $('#svd' + c).addEventListener('change', function (e) { sc.vdiv[c] = parseFloat(e.target.value); });
      $('#spos' + c).addEventListener('input', function (e) { sc.pos[c] = parseFloat(e.target.value); });
    });
    $('#tdiv').addEventListener('change', function (e) { sc.tdiv = parseFloat(e.target.value); });
    $('#freeze').addEventListener('change', function (e) { sc.frozen = e.target.checked; });
    $('#play').addEventListener('click', function () { running = !running; $('#play').textContent = running ? 'Pausa' : 'Reanudar'; $('#play').setAttribute('aria-pressed', String(!running)); });
    $('#reset').addEventListener('click', function () { var id = def.id; var d = done.slice(); loadCircuit(id); done = d; });
    $('#speed').addEventListener('change', function (e) { speed = parseFloat(e.target.value); });
    $('#nball').addEventListener('click', function () { def.readouts(sim, p, x, H).forEach(function (q) { addRow(q[0], q[1].replace(/<[^>]+>/g, '')); }); });
    $('#nbclear').addEventListener('click', function () { notebook = []; store('lab-cuaderno-' + def.id, notebook); renderNotebook(); });
    $('#nbcsv').addEventListener('click', function () { download('cuaderno_' + def.id + '.csv', nbCSV()); });
    $('#nbcopy').addEventListener('click', function () { var t = nbCSV().replace(/;/g, '\t'); if (navigator.clipboard) navigator.clipboard.writeText(t); });
    $('#sweepbtn').addEventListener('click', runSweep);
    $('#sweepcsv').addEventListener('click', function () { if (!sweepRows) return; download('barrido_' + def.id + '.csv', [def.sweep.cols.map(function (c) { return c[0]; }).join(';')].concat(sweepRows.map(function (r) { return r.map(function (v) { return isFinite(v) ? String(Math.round(v * 1e4) / 1e4).replace('.', ',') : ''; }).join(';'); })).join('\n')); });
    window.addEventListener('resize', function () { if (sweepRows && def.sweep) drawPlot(sweepRows, def.sweep.plot); });
    window.addEventListener('hashchange', function () { var id = location.hash.slice(1); if (CIR[id] && (!def || def.id !== id)) loadCircuit(id); });
    initCalcs();
    loadCircuit(location.hash.slice(1) || 'divisor');
    requestAnimationFrame(frame);
    window.__lab = { get sim() { return sim; }, get p() { return p; }, get def() { return def; }, get x() { return x; }, setP: function (k, v) { p[k] = v; onParam(k); }, H: H };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
