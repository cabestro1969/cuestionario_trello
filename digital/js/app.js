/* ===================== INTERFAZ ===================== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const N = x => '<span class="neg">' + x + '</span>';
const IMGDIR = (window.__ROOT || '') + 'assets/img/';
function fig(name, alt, cap, w) {
  return '<figure class="fig"><img src="' + IMGDIR + name + '" alt="' + esc(alt) + '"' + (w ? ' style="width:' + w + 'px"' : '') + ' loading="lazy">' + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
}
const EQ = { AND: 'eq-and.png', OR: 'eq-or.png', NOT: 'eq-not.png', NAND: 'eq-nand.png', NOR: 'eq-nor.png' };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
};
const S = {
  circuit: { nodes: [], wires: [] }, sel: null, selWire: null, reto: null,
  solved: new Set(), unlocked: { sol: false, eval: false }, idc: 0,
  ev: { stage: 'form', who: { n1: '', n2: '', g: '' }, answers: {}, result: null },
  memAttempts: {}, viewReady: {}
};
const GATE_ORDER = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
const SYM_IEC = { AND: '&', NAND: '&', OR: '≥1', NOR: '≥1', NOT: '1', XOR: '=1', XNOR: '=1' };

/* ---------- símbolos de puertas ---------- */
function gateShape(type, n, w, h) {
  const negd = NEG_TYPES.has(type), bw = w - (negd ? 10 : 0);
  const base = type === 'NAND' ? 'AND' : type === 'NOR' ? 'OR' : type === 'XNOR' ? 'XOR' : type;
  let d = '', extra = '';
  if (base === 'AND') {
    const rx = Math.min(h / 2, bw * 0.5);
    d = 'M0 0H' + (bw - rx) + 'A' + rx + ' ' + (h / 2) + ' 0 0 1 ' + (bw - rx) + ' ' + h + 'H0Z';
  } else if (base === 'NOT') {
    d = 'M0 0L' + bw + ' ' + (h / 2) + 'L0 ' + h + 'Z';
  } else {
    d = 'M0 0Q' + (bw * 0.55) + ' 0 ' + bw + ' ' + (h / 2) + 'Q' + (bw * 0.55) + ' ' + h + ' 0 ' + h + 'Q' + (bw * 0.25) + ' ' + (h / 2) + ' 0 0Z';
    if (base === 'XOR') extra = '<path class="gl" d="M-6 0Q' + (bw * 0.25 - 6) + ' ' + (h / 2) + ' -6 ' + h + '"/>';
  }
  let s = '';
  const cnt = type === 'NOT' ? 1 : n;
  for (let i = 0; i < cnt; i++) {
    const y = h * (i + 1) / (cnt + 1);
    s += '<line class="gl" x1="-14" y1="' + y + '" x2="14" y2="' + y + '"/>';
  }
  s += '<path class="gb" d="' + d + '"/>' + extra;
  if (negd) s += '<circle class="gb" cx="' + (bw + 5) + '" cy="' + (h / 2) + '" r="5"/>';
  s += '<line class="gl" x1="' + (bw + (negd ? 10 : 0)) + '" y1="' + (h / 2) + '" x2="' + (w + 14) + '" y2="' + (h / 2) + '"/>';
  return s;
}
function gateSymbolSVG(type, n, width) {
  n = n || (type === 'NOT' ? 1 : 2);
  const nd = { type, n, x: 0, y: 0 }, sz = nodeSize(nd);
  return '<svg viewBox="-24 -8 ' + (sz.w + 48) + ' ' + (sz.h + 16) + '" class="sym" style="width:' + (width || 130) + 'px" role="img" aria-label="Símbolo de la puerta ' + type + '">' + gateShape(type, n, sz.w, sz.h) + '</svg>';
}

/* ---------- dibujo de circuitos (laboratorio y esquemas) ---------- */
function drawCircuit(c, o) {
  o = o || {};
  const ev = evaluate(c, o.ovr);
  let svg = '', maxX = 0, maxY = 0;
  c.nodes.forEach(n => { const s = nodeSize(n); maxX = Math.max(maxX, n.x + s.w); maxY = Math.max(maxY, n.y + s.h); });
  const byId = new Map(c.nodes.map(n => [n.id, n]));
  c.wires.forEach(w => {
    const a = byId.get(w.from), b = byId.get(w.to);
    if (!a || !b) return;
    const d = wirePath(outPinPos(a), inPinPos(b, w.pin));
    const v = ev.val(w.from);
    svg += '<path class="wire ' + (v ? 'hi' : 'lo') + (o.selWire === w.id ? ' sel' : '') + '" d="' + d + '"/>';
    if (o.interactive) svg += '<path class="wire-hit" data-wire="' + w.id + '" d="' + d + '"/>';
  });
  c.nodes.forEach(n => {
    const sz = nodeSize(n), v = ev.val(n.id);
    let g = '<g class="node" data-node="' + n.id + '" transform="translate(' + n.x + ' ' + n.y + ')">';
    if (n.type === 'IN') {
      g += '<rect class="in-box ' + (v ? 'hi' : 'lo') + '" x="0" y="0" width="60" height="38" rx="6"/>';
      g += '<text class="in-lbl" x="9" y="24" style="fill:' + (v ? '#1A1200' : 'var(--muted)') + '">' + esc(n.label) + '</text>';
      g += '<text class="in-val" x="44" y="25" text-anchor="middle" style="' + (v ? 'fill:#1A1200' : '') + '">' + (v ? 1 : 0) + '</text>';
    } else if (n.type === 'OUT') {
      g += '<line class="gl" x1="0" y1="22" x2="7" y2="22"/>';
      g += '<circle class="led ' + (v ? 'hi' : 'lo') + '" cx="22" cy="22" r="15"' + (v ? ' style="filter:drop-shadow(0 0 6px var(--hi))"' : '') + '/>';
      g += '<text class="out-lbl" x="22" y="53" text-anchor="middle">' + esc(n.label) + ' = ' + (v ? 1 : 0) + '</text>';
    } else {
      g += gateShape(n.type, n.n, sz.w, sz.h);
      g += '<text class="out-lbl" x="' + (sz.w / 2) + '" y="' + (sz.h + 13) + '" text-anchor="middle">' + n.type + '</text>';
    }
    g += '</g>';
    svg += g;
    const cnt = gateCount(n);
    for (let i = 0; i < cnt; i++) {
      const p = inPinPos(n, i);
      svg += '<circle class="pin-vis" cx="' + p.x + '" cy="' + p.y + '" r="4"/>';
      if (o.interactive) svg += '<circle class="pin-hit" data-in="' + n.id + '" data-pin="' + i + '" cx="' + p.x + '" cy="' + p.y + '" r="11"/>';
    }
    if (n.type !== 'OUT') {
      const p = outPinPos(n);
      svg += '<circle class="pin-vis ' + (v ? 'hi' : '') + '" cx="' + p.x + '" cy="' + p.y + '" r="4.5"/>';
      if (o.interactive) svg += '<circle class="pin-hit" data-out="' + n.id + '" cx="' + p.x + '" cy="' + p.y + '" r="11"/>';
    }
    if (o.interactive && S.sel === n.id) svg += '<rect class="sel-box" x="' + (n.x - 8) + '" y="' + (n.y - 8) + '" width="' + (sz.w + 16) + '" height="' + (sz.h + 18) + '" rx="6"/>';
  });
  const W = Math.max(o.minW || 0, maxX + 50), H = Math.max(o.minH || 0, maxY + 40);
  return { svg, W, H, ev };
}
function staticCircuitHTML(spec, o) {
  const c = buildCircuit(spec);
  const r = drawCircuit(c, Object.assign({ minW: 300, minH: 120 }, o || {}));
  return '<svg class="circ-static" viewBox="0 0 ' + r.W + ' ' + r.H + '" role="img" aria-label="Esquema del circuito">' + r.svg + '</svg>';
}
function liveCircuit(host, spec) {
  const c = buildCircuit(spec);
  const ins = c.nodes.filter(n => n.type === 'IN');
  host.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'scroll-x';
  host.appendChild(box);
  function paint() {
    const r = drawCircuit(c, { minW: 300, minH: 120 });
    box.innerHTML = '<svg class="circ-static" style="cursor:pointer" viewBox="0 0 ' + r.W + ' ' + r.H + '" width="' + Math.max(r.W, 300) + '" role="img" aria-label="Circuito interactivo: pulsa una entrada para cambiar su valor">' + r.svg + '</svg>';
    $$('.node', box).forEach(g => g.addEventListener('click', () => {
      const n = c.nodes.find(x => x.id === g.getAttribute('data-node'));
      if (n && n.type === 'IN') { n.value = !n.value; paint(); }
    }));
  }
  paint();
  host._reset = () => { ins.forEach(n => { n.value = false; }); paint(); };
}

/* ---------- tablas ---------- */
function ttHTML(t, curBits) {
  let h = '<table class="tt"><thead><tr>' + t.ins.map(n => '<th>' + esc(n) + '</th>').join('') + t.outs.map((n, i) => '<th class="' + (i === 0 ? 'sep' : '') + '">' + esc(n) + '</th>').join('') + '</tr></thead><tbody>';
  t.rows.forEach(r => {
    const cur = curBits && r.bits.every((b, i) => b === curBits[i]);
    h += '<tr' + (cur ? ' class="cur"' : '') + '>' + r.bits.map(b => '<td class="b' + b + '">' + b + '</td>').join('') + r.outs.map((o, i) => '<td class="o' + o + (i === 0 ? ' sep' : '') + '">' + o + '</td>').join('') + '</tr>';
  });
  return h + '</tbody></table>';
}
function retoTableHTML(ch) {
  const t = { ins: ch.inputs, outs: [ch.out], rows: retoTable(ch).map(r => ({ bits: r.bits, outs: [r.out] })) };
  return ttHTML(t);
}
function gateTableHTML(type) {
  const k = type === 'NOT' ? 1 : 2, names = k === 1 ? ['a'] : ['a', 'b'];
  const rows = [];
  for (let i = 0; i < (1 << k); i++) {
    const bits = names.map((_, j) => (i >> (k - 1 - j)) & 1);
    rows.push({ bits, outs: [GATE_DEF[type].fn(bits.map(Boolean)) ? 1 : 0] });
  }
  return ttHTML({ ins: names, outs: ['S'], rows });
}

/* ---------- navegación ---------- */
const ROUTES = ['inicio', 'teoria', 'laboratorio', 'practicas', 'ejercicios', 'evaluacion', 'solucionario'];
const BUILD = {};
function route() {
  let r = (location.hash || '#inicio').slice(1);
  if (ROUTES.indexOf(r) < 0) r = 'inicio';
  if (r === 'solucionario' && !S.unlocked.sol) r = 'inicio';
  if (r === 'evaluacion' && !S.unlocked.eval) r = 'inicio';
  ROUTES.forEach(x => { const v = $('#v-' + x); if (v) v.hidden = x !== r; });
  $$('#tabs a').forEach(a => { if (a.getAttribute('data-r') === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (!S.viewReady[r] && BUILD[r]) { BUILD[r](); S.viewReady[r] = true; }
  if (BUILD['show_' + r]) BUILD['show_' + r]();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
function go(r) { if (location.hash !== '#' + r) location.hash = '#' + r; route(); }

/* ---------- INICIO ---------- */
BUILD.inicio = function () {
  const demo = '<svg viewBox="0 0 420 240" role="img" aria-label="Circuito de ejemplo: la salida Y es 1 cuando B y C valen 1 o es de noche y B vale 1">' +
    '<defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="var(--grid)" stroke-width="1"/></pattern></defs>' +
    '<rect width="420" height="240" fill="url(#g)"/>' +
    '<g class="txt-m"><text x="16" y="52">A (luz)</text><text x="16" y="112">B (segur.)</text><text x="16" y="182">C (mov.)</text></g>' +
    '<path class="lead-lo" d="M70 48H100"/><path class="lead-hi" d="M70 108H150V128"/><path class="lead-hi" d="M70 178H150V152"/>' +
    '<g transform="translate(100 34)"><path class="gb" d="M0 0L30 14L0 28Z"/><circle class="gb" cx="35" cy="14" r="5"/></g>' +
    '<path class="lead-hi" d="M140 48H170V70"/>' +
    '<g transform="translate(160 62)"><path class="gb" d="M0 0H30A18 18 0 0 1 30 36H0Z"/></g>' +
    '<g transform="translate(160 140)"><path class="gb" d="M0 0H30A18 18 0 0 1 30 36H0Z"/></g>' +
    '<path class="lead-hi" d="M70 108H160V98M150 128H160"/>' +
    '<path class="lead-hi" d="M208 80H250V108M208 158H250V124"/>' +
    '<g transform="translate(250 100)"><path class="gb" d="M0 0Q22 0 40 16Q22 32 0 32Q10 16 0 0Z"/></g>' +
    '<path class="lead-hi" d="M290 116H340"/><circle cx="360" cy="116" r="17" fill="var(--hi)" stroke="var(--fg)" stroke-width="2" style="filter:drop-shadow(0 0 7px var(--hi))"/>' +
    '<text class="txt" x="360" y="160" text-anchor="middle">Y = 1</text></svg>';
  $('#c-inicio').innerHTML =
    '<div class="hero"><div><h1>Aprende electrónica digital probando circuitos</h1>' +
    '<p>Un laboratorio para entender cómo piensa un circuito digital: bits, puertas lógicas, tablas de verdad y las dos prácticas de Tinkercad, todo en el navegador y en español.</p>' +
    '<div class="row"><a class="btn pri" href="#laboratorio" style="text-decoration:none">Abrir el laboratorio</a><a class="btn" href="#teoria" style="text-decoration:none">Repasar la teoría</a></div></div>' + demo + '</div>' +
    '<div class="cards">' +
    '<a class="card tile" href="#teoria"><b>Teoría</b><span>Señales, binario, álgebra de Boole, puertas, método de resolución y circuitos integrados, con calculadoras y tablas interactivas.</span></a>' +
    '<a class="card tile" href="#laboratorio"><b>Laboratorio virtual</b><span>Coloca puertas, cablea, cambia entradas y mira la tabla de verdad y la función en directo.</span></a>' +
    '<a class="card tile" href="#practicas"><b>Prácticas de Tinkercad</b><span>Iluminación del jardín y alarma de la vivienda: esquema, conexiones de los chips 74HC y simulación.</span></a>' +
    '<a class="card tile" href="#ejercicios"><b>Ejercicios</b><span>Ejercicios con corrección automática y retos de diseño que se comprueban en el laboratorio.</span></a>' +
    '</div>' +
    '<p class="muted small" style="margin-top:20px">IES Comuneros de Castilla · Departamento de Tecnología. Unidad de Electrónica Digital de 4.º ESO, con las prácticas de iluminación del jardín y de alarma de la vivienda.</p>';
};

/* ---------- TEORÍA ---------- */
function binConverter() {
  return '<div class="card"><h3>Convertidor decimal ↔ binario</h3><div class="row" style="margin:10px 0">' +
    '<label class="f">Decimal<input type="text" inputmode="numeric" class="bin" id="cv-dec" value="28" maxlength="5"></label>' +
    '<label class="f">Binario<input type="text" inputmode="numeric" class="bin" id="cv-bin" value="11100" maxlength="16"></label></div>' +
    '<div id="cv-out" class="small"></div></div>';
}
function updateConv(from) {
  const d = $('#cv-dec'), b = $('#cv-bin'), out = $('#cv-out');
  if (!d || !out) return;
  let n = NaN;
  if (from === 'dec') { const v = d.value.trim(); n = /^\d+$/.test(v) ? parseInt(v, 10) : NaN; if (!isNaN(n)) b.value = toBin(n); }
  else { const v = b.value.trim(); if (isBin(v)) { n = fromBin(v); d.value = String(n); } }
  if (isNaN(n)) { out.innerHTML = '<span class="muted">Escribe un número decimal entero o un binario con ceros y unos.</span>'; return; }
  const steps = divSteps(n), bits = toBin(n);
  let h = '<p><b>Decimal → binario:</b> divisiones sucesivas entre 2 y restos leídos de abajo arriba.</p><div class="scroll-x"><table class="tt"><thead><tr><th>División</th><th>Cociente</th><th>Resto</th></tr></thead><tbody>';
  steps.forEach(s => { h += '<tr><td>' + s.q + ' : 2</td><td>' + s.d + '</td><td class="o' + s.r + '">' + s.r + '</td></tr>'; });
  h += '</tbody></table></div><p style="margin-top:10px"><b>Binario → decimal:</b> suma de potencias de 2.</p><p class="mono">' +
    bits.split('').map((c, i) => c + '·2<sup>' + (bits.length - 1 - i) + '</sup>').join(' + ') + ' = ' +
    bits.split('').map((c, i) => c === '1' ? Math.pow(2, bits.length - 1 - i) : 0).join(' + ') + ' = <b>' + n + '</b></p>' +
    '<p class="muted">' + bits.length + ' bit(s). Con ' + bits.length + ' bits se pueden formar 2<sup>' + bits.length + '</sup> = ' + Math.pow(2, bits.length) + ' combinaciones; el mayor número es ' + (Math.pow(2, bits.length) - 1) + '.</p>';
  out.innerHTML = h;
}
function gateCardsHTML() {
  const info = {
    AND: ['S = a · b', 'La salida es 1 solo si todas las entradas valen 1. Realiza la multiplicación lógica. Circuito equivalente: interruptores en serie.'],
    OR: ['S = a + b', 'La salida es 1 siempre que alguna entrada valga 1. Realiza la suma lógica. Circuito equivalente: interruptores en paralelo.'],
    NOT: ['S = ' + N('a'), 'Invierte el nivel lógico: lo que entra como 1 sale como 0 y al revés. Solo tiene una entrada.'],
    NAND: ['S = ' + N('a·b'), 'Negación de la AND: la salida es 0 únicamente cuando todas las entradas valen 1.'],
    NOR: ['S = ' + N('a+b'), 'Negación de la OR: la salida es 1 únicamente cuando todas las entradas valen 0.'],
    XOR: ['S = a ⊕ b', 'OR exclusiva: la salida es 1 cuando las entradas son distintas (número impar de unos).'],
    XNOR: ['S = ' + N('a⊕b'), 'Negación de la XOR: la salida es 1 cuando las entradas son iguales.']
  };
  const order = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];
  return '<div class="cards">' + order.map(t => {
    return '<div class="card" data-gate="' + t + '"><div class="gatecard"><div>' + gateSymbolSVG(t) + '<div class="muted small mono" style="text-align:center">IEC: ' + SYM_IEC[t] + (NEG_TYPES.has(t) && t !== 'NOT' ? ' (con círculo)' : '') + '</div></div>' +
      '<div><h3>' + GATE_DEF[t].es + '</h3><div class="eqn">' + info[t][0] + '</div></div></div><p class="small">' + info[t][1] + '</p>' + (EQ[t] ? fig(EQ[t], 'Circuito equivalente de la puerta ' + t + ' con interruptores y una lámpara', 'Circuito equivalente con interruptores y una lámpara', t === 'NOR' ? 80 : 170) : '') +
      '<div class="row" style="margin:6px 0">' + (t === 'NOT' ? '<button class="bit" type="button" data-bit="0" aria-label="Entrada a">a = 0</button>' : '<button class="bit" type="button" data-bit="0" aria-label="Entrada a">a = 0</button><button class="bit" type="button" data-bit="1" aria-label="Entrada b">b = 0</button>') +
      '<span class="lamp" data-lamp></span><b class="mono" data-sv>S = 0</b></div><div class="scroll-x" data-tt>' + gateTableHTML(t) + '</div></div>';
  }).join('') + '</div>';
}
function wireGateCards(root) {
  $$('[data-gate]', root).forEach(card => {
    const t = card.getAttribute('data-gate'), bits = [0, 0];
    const btns = $$('.bit', card);
    function upd() {
      const v = GATE_DEF[t].fn((t === 'NOT' ? [bits[0]] : bits).map(Boolean)) ? 1 : 0;
      btns.forEach((b, i) => { b.textContent = (i === 0 ? 'a' : 'b') + ' = ' + bits[i]; b.classList.toggle('on', !!bits[i]); });
      $('[data-sv]', card).textContent = 'S = ' + v;
      $('[data-lamp]', card).classList.toggle('on', !!v);
      const tb = $('[data-tt]', card);
      const rows = $$('tbody tr', tb);
      rows.forEach((r, i) => {
        const idx = t === 'NOT' ? bits[0] : bits[0] * 2 + bits[1];
        r.classList.toggle('cur', i === idx);
      });
    }
    btns.forEach((b, i) => b.addEventListener('click', () => { bits[i] = bits[i] ? 0 : 1; upd(); }));
    upd();
  });
}
function chipSVG(name, usage) {
  const ch = CHIPS[name], pins = ch.pins, used = {};
  usage = usage || {};
  const W = 520, H = 180, x0 = 60, pw = 56, gap = (W - 2 * x0 - 7 * 0) / 7;
  let s = '<svg class="chipsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Patillaje del circuito integrado ' + name + '">';
  s += '<rect class="body" x="' + (x0 - 20) + '" y="56" width="' + (W - 2 * x0 + 40) + '" height="68" rx="6"/>';
  s += '<path d="M' + (x0 - 20) + ' 78a12 12 0 0 1 0 24" fill="none" stroke="var(--fg)" stroke-width="2"/>';
  s += '<text class="pl" x="' + (W / 2) + '" y="95" text-anchor="middle">' + name + '</text>';
  for (let p = 1; p <= 14; p++) {
    const top = p > 7, idx = top ? 14 - p : p - 1, cx = x0 + idx * gap + gap / 2 - 18 + 18;
    const x = x0 - 10 + idx * ((W - 2 * x0 + 20) / 7) + 14;
    const label = pins[p], cls = label === 'VCC' ? 'pw' : label === 'GND' ? 'gd' : (usage[p] ? 'use' : '');
    const y = top ? 38 : 142;
    s += '<rect class="pin ' + cls + '" x="' + (x - 7) + '" y="' + (top ? 44 : 124) + '" width="14" height="12" ' + (top ? '' : 'transform="translate(0 0)"') + '/>';
    s += '<text class="pn" x="' + x + '" y="' + (top ? 36 : 148) + '" text-anchor="middle">' + p + '</text>';
    s += '<text class="pl" x="' + x + '" y="' + (top ? 22 : 164) + '" text-anchor="middle">' + label + '</text>';
    if (usage[p]) s += '<text class="pc" x="' + x + '" y="' + (top ? 10 : 178) + '" text-anchor="middle">' + usage[p] + '</text>';
  }
  return s + '</svg>';
}
BUILD.teoria = function () {
  const analog = '<svg viewBox="0 0 220 90" style="width:100%;max-width:240px" role="img" aria-label="Señal analógica continua"><path d="M4 60C20 20 34 80 54 46S86 18 104 52 136 78 156 34 196 22 216 48" fill="none" stroke="var(--hi)" stroke-width="2.5"/><path d="M4 86H216M4 4V86" stroke="var(--muted)" fill="none"/></svg>';
  const digital = '<svg viewBox="0 0 220 90" style="width:100%;max-width:240px" role="img" aria-label="Señal digital de dos niveles"><path d="M4 70H30V22H70V70H96V22H110V70H130V22H190V70H216" fill="none" stroke="var(--lo)" stroke-width="3"/><path d="M4 86H216M4 4V86" stroke="var(--muted)" fill="none"/></svg>';
  const sw = (open, y) => '<line class="gl" x1="0" y1="' + y + '" x2="14" y2="' + y + '"/><line class="gl" x1="14" y1="' + y + '" x2="' + (open ? '38' : '46') + '" y2="' + (open ? y - 14 : y) + '"/><line class="gl" x1="46" y1="' + y + '" x2="62" y2="' + y + '"/>';
  $('#c-teoria').innerHTML = '<h2>Teoría</h2><p class="lead">Resumen de la unidad con herramientas para probar cada idea. Abre cada bloque.</p>' +
    '<details class="acc" open><summary>1. Señales y tipo de lógica</summary><div class="body">' +
    '<p>Una <b>señal</b> es la variación de una magnitud que permite transmitir información. Puede ser analógica o digital.</p>' +
    '<div class="cards"><div class="card"><h3>Analógica</h3><p class="small">Toma infinitos valores entre dos extremos (la temperatura al pasar de 20 a 25 °C).</p>' + fig('senal-analogica.png', 'Gráfica de una señal analógica: curva continua entre un valor mínimo y uno máximo', 'Señal analógica: la gráfica es una curva continua.', 300) + '</div>' +
    '<div class="card"><h3>Digital</h3><p class="small">Solo toma valores concretos, sin variar de forma continua. En los sistemas binarios solo hay 0 y 1: cada valor es un <b>bit</b>.</p>' + fig('senal-digital.png', 'Gráfica de una señal digital que solo toma los valores 0 y 1', 'Señal digital: solo existen el nivel 1 y el nivel 0.', 300) + '</div></div>' +
    '<div class="callout info"><b>Lógica positiva</b> (la que usaremos): nivel alto = 1 y nivel bajo = 0. En lógica negativa es al revés; la lógica mixta combina ambas.</div></div></details>' +
    '<details class="acc"><summary>2. Sistemas de numeración</summary><div class="body">' +
    '<p>El sistema decimal tiene base 10 y es posicional: <span class="mono">2165 = 2·10³ + 1·10² + 6·10¹ + 5·10⁰</span>. El binario usa solo 0 y 1 y es igual de posicional, con potencias de 2.</p>' +
    binConverter() +
    '<div class="callout">Con <b>n</b> bits se forman 2<sup>n</sup> combinaciones y el mayor número es 2<sup>n</sup> − 1. Con 8 bits, el 255.</div>' +
    '<div class="scroll-x"><table class="tt"><thead><tr><th>Bits n</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>8</th><th>10</th></tr></thead><tbody><tr><th>Combinaciones 2ⁿ</th><td>2</td><td>4</td><td>8</td><td>16</td><td>32</td><td>256</td><td>1024</td></tr><tr><th>Mayor número 2ⁿ−1</th><td>1</td><td>3</td><td>7</td><td>15</td><td>31</td><td>255</td><td>1023</td></tr></tbody></table></div></div></details>' +
    '<details class="acc"><summary>3. Álgebra de Boole</summary><div class="body">' +
    '<p>Boole (1854) desarrolló un álgebra para sistemas con dos estados estables: encendido/apagado, abierto/cerrado, 0/1. Tiene tres operaciones. Prioridad: primero la negación, luego el producto y por último la suma.</p>' +
    '<div class="figrow">' + fig('interruptor-lampara.png', 'Circuito con pila de 9 V, interruptor, lámpara y voltímetro', 'Con el interruptor abierto no pasa corriente: la lámpara está apagada y el voltímetro mide 0 V (bit 0). Con el interruptor cerrado el voltímetro marca 9 V y la lámpara se enciende (bit 1).', 280) + '</div>' +
    '<div class="scroll-x"><table class="tt"><tbody><tr><th>Producto (·)</th><td>0·0=0</td><td>0·1=0</td><td>1·0=0</td><td>1·1=1</td></tr><tr><th>Suma (+)</th><td>0+0=0</td><td>0+1=1</td><td>1+0=1</td><td>1+1=1</td></tr><tr><th>Negación (¯)</th><td colspan="2">' + N('0') + ' = 1</td><td colspan="2">' + N('1') + ' = 0</td></tr></tbody></table></div>' +
    '<div class="cards" style="margin-top:12px"><div class="card"><h3>Interruptores en serie → AND</h3><svg viewBox="0 0 220 70" style="width:100%;max-width:260px" id="svg-ser" role="img" aria-label="Dos interruptores en serie con una lámpara"></svg><div class="row"><button class="bit" type="button" data-sw="s0">a = 0</button><button class="bit" type="button" data-sw="s1">b = 0</button><span class="lamp" id="lamp-ser"></span></div></div>' +
    '<div class="card"><h3>Interruptores en paralelo → OR</h3><svg viewBox="0 0 220 90" style="width:100%;max-width:260px" id="svg-par" role="img" aria-label="Dos interruptores en paralelo con una lámpara"></svg><div class="row"><button class="bit" type="button" data-sw="p0">a = 0</button><button class="bit" type="button" data-sw="p1">b = 0</button><span class="lamp" id="lamp-par"></span></div></div></div></div></details>' +
    '<details class="acc"><summary>4. Funciones lógicas y tablas de verdad</summary><div class="body">' +
    '<p>Un sistema <b>combinacional</b> es aquel cuyas salidas dependen solo de las entradas actuales: F(X) = Y. Una función se define de tres maneras: por su <b>expresión</b>, por su <b>tabla de verdad</b> o por su <b>símbolo</b> (circuito). Con n entradas la tabla tiene 2<sup>n</sup> filas, con las entradas ordenadas como números binarios de 0 a 2<sup>n</sup> − 1.</p></div></details>' +
    '<details class="acc"><summary>5. Puertas lógicas</summary><div class="body"><p>Una puerta lógica es un circuito electrónico especializado en realizar una operación booleana. Pulsa a y b en cada tarjeta para ver la salida y la fila activa de la tabla.</p>' + gateCardsHTML() + '</div></details>' +
    '<details class="acc"><summary>6. Resolución de problemas</summary><div class="body" id="theo-res"></div></details>' +
    '<details class="acc"><summary>7. Circuitos integrados</summary><div class="body" id="theo-ic"></div></details>' +
    '<details class="acc"><summary>8. Simplificar con mapas de Karnaugh</summary><div class="body" id="theo-kmap"></div></details>';
  /* interruptores */
  const st = { s0: 0, s1: 0, p0: 0, p1: 0 };
  function drawSw() {
    $('#svg-ser').innerHTML = '<g transform="translate(10 0)"><line class="gl" x1="0" y1="45" x2="10" y2="45"/><g transform="translate(10 0)">' + sw(!st.s0, 45) + '</g><g transform="translate(70 0)">' + sw(!st.s1, 45) + '</g><line class="gl" x1="132" y1="45" x2="160" y2="45"/><circle cx="178" cy="45" r="15" class="gb" style="fill:' + (st.s0 && st.s1 ? 'var(--hi)' : 'var(--surface)') + '"/><path class="gl" d="M167 34L189 56M189 34L167 56"/></g><text class="txt-m" x="24" y="22">a</text><text class="txt-m" x="94" y="22">b</text>';
    $('#svg-par').innerHTML = '<g transform="translate(10 0)"><path class="gl" d="M0 45H20M20 20V70M20 20H30M20 70H30"/><g transform="translate(30 0)">' + sw(!st.p0, 20).replace(/y1="20"/g, 'y1="20"') + '</g><g transform="translate(30 0)">' + sw(!st.p1, 70) + '</g><path class="gl" d="M92 20H110V70H92M110 45H140"/><circle cx="160" cy="45" r="15" class="gb" style="fill:' + (st.p0 || st.p1 ? 'var(--hi)' : 'var(--surface)') + '"/><path class="gl" d="M149 34L171 56M171 34L149 56"/></g><text class="txt-m" x="52" y="12">a</text><text class="txt-m" x="52" y="88">b</text>';
    $('#lamp-ser').classList.toggle('on', !!(st.s0 && st.s1));
    $('#lamp-par').classList.toggle('on', !!(st.p0 || st.p1));
    $$('[data-sw]').forEach(b => { const k = b.getAttribute('data-sw'); b.textContent = (k[1] === '0' ? 'a' : 'b') + ' = ' + st[k]; b.classList.toggle('on', !!st[k]); });
  }
  $$('[data-sw]').forEach(b => b.addEventListener('click', () => { const k = b.getAttribute('data-sw'); st[k] = st[k] ? 0 : 1; drawSw(); }));
  drawSw();
  wireGateCards($('#c-teoria'));
  $('#cv-dec').addEventListener('input', () => updateConv('dec'));
  $('#cv-bin').addEventListener('input', () => updateConv('bin'));
  updateConv('dec');
  /* resolución */
  const prim = RETOS.find(r => r.id === 'primos'), viv = RETOS.find(r => r.id === 'vivienda');
  const can = canonical1(['a', 'b', 'c'], b => prim.fn(b));
  const canV = canonical1(['a', 'b', 'c'], b => viv.fn(b));
  $('#theo-res').innerHTML = '<p>Para resolver un problema se sigue siempre el mismo orden. Ejemplo: <i>implementar con puertas lógicas un sistema que determine si un número entre 0 y 7 es primo.</i></p>' +
    '<ol class="steps"><li><b>Identificar entradas y salidas.</b> Números de 0 a 7 necesitan 3 entradas (2³ − 1 = 7) y una salida.</li>' +
    '<li><b>Crear la tabla de verdad.</b> Se pone un 1 en las combinaciones que corresponden a un número primo (2, 3, 5 y 7).</li>' +
    '<li><b>Obtener la función lógica</b> (sin simplificar este curso). Primera forma canónica: se suman los productos de las filas con salida 1; las entradas con 0 van negadas y las que valen 1 sin negar.</li>' +
    '<li><b>Implementar el circuito</b> con puertas: terminales de entrada con sus NOT, una AND por cada sumando y una OR que reúne todos los productos.</li></ol>' +
    '<h4 style="margin:14px 0 6px">Del enunciado al circuito (ejemplo de los números primos)</h4><div class="figrow">' + fig('canon-1.png', 'Tres terminales de entrada a, b y c con sus puertas NOT', 'Paso 4.1: terminales de entrada con sus valores negados mediante puertas NOT.', 190) + fig('canon-2.png', 'Cuatro puertas AND conectadas a las entradas y sus negadas', 'Paso 4.2: una puerta AND por cada sumando de la función.', 300) + fig('canon-3.png', 'Circuito completo con cuatro AND y tres OR', 'Paso 4.3: las salidas de las AND se reúnen con puertas OR. Circuito final de la primera forma canónica.', 380) + '</div>' +
    '<div class="cards"><div class="card"><h3>Tabla del número primo</h3>' + retoTableHTML(prim) + '<p class="eqn" style="margin-top:8px">F₁ = ' + can.html + '</p></div>' +
    '<div class="card"><h3>Ejemplo: seguridad de una vivienda</h3><p class="small">Sensores de ventana a y b e interruptor c. Con el sistema activado (c = 1), el timbre suena si se abre alguna ventana.</p>' + retoTableHTML(viv) + '<p class="eqn" style="margin-top:8px">F₁ = ' + canV.html + '</p>' + fig('vivienda-circuito.png', 'Circuito con dos sensores de ventana, un interruptor y un timbre', 'Circuito de la alarma de la vivienda con puertas NOT, AND y OR.', 380) + '</div></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn pri" type="button" data-act="open-reto" data-id="primos">Montar el circuito de los primos en el laboratorio</button><button class="btn" type="button" data-act="open-reto" data-id="vivienda">Montar la vivienda</button></div>';
  /* integrados */
  const names = Object.keys(CHIPS);
  $('#theo-ic').innerHTML = '<p>Las puertas no se venden sueltas, sino empaquetadas en <b>circuitos integrados</b> (chips). Cada patilla tiene un número que se cuenta desde la muesca, en sentido contrario a las agujas del reloj. La patilla 14 es la alimentación (VCC, 5 V) y la 7 es masa (GND).</p>' +
    '<div class="row" style="margin-bottom:8px"><label class="f">Circuito integrado<select id="ic-sel">' + names.map(n => '<option>' + n + '</option>').join('') + '</select></label></div>' +
    '<div id="ic-out"></div>' +
    '<div class="figrow">' + fig('ic-chip.png', 'Circuito integrado de 18 patillas', 'Un circuito integrado (chip) con sus patillas.', 220) + fig('microchip.png', 'Un microchip diminuto sobre la yema de un dedo', 'En un chip los elementos son tan pequeños que se necesita un microscopio para verlos.', 200) + fig('ic-cmos.png', 'Patillaje de los circuitos integrados CMOS 4071 y 4001', 'Diagrama de conexiones de dos integrados CMOS: 4071 (cuatro puertas OR) y 4001 (cuatro puertas NOR).', 380) + '</div>' +
    '<div class="cards" style="margin-top:12px"><div class="card"><h3>Ventajas</h3><p class="small">Alto grado de integración, menor coste, más fiabilidad, más velocidad (los caminos son cortos), menos errores de montaje y menos cableado, tamaño y peso.</p></div>' +
    '<div class="card"><h3>Tecnologías</h3><p class="small">Las más conocidas son TTL y CMOS. Los 74HC de las prácticas son CMOS de alta velocidad.</p></div></div>';
  (function () {
    const names = ['a', 'b', 'c'], pr = RETOS.find(r => r.id === 'primos');
    const outs = retoTable(pr).map(r => r.out), sp = simplify(3, outs.map((v, i) => v ? i : -1).filter(i => i >= 0)), km = kmapHTML(names, outs, sp, false);
    $('#theo-kmap').innerHTML = '<p>La primera forma canónica da un circuito correcto pero con muchas puertas. Un <b>mapa de Karnaugh</b> reordena la tabla de verdad en una cuadrícula donde las casillas vecinas se diferencian en una sola variable, de modo que los unos vecinos se pueden agrupar y la función se simplifica.</p>' +
      '<ol class="steps"><li>Dibuja el mapa y escribe un 1 en cada combinación con salida 1. Las columnas y filas se ordenan 00, 01, 11, 10 (solo cambia un bit entre vecinas).</li>' +
      '<li>Agrupa los unos vecinos en grupos rectangulares de 1, 2, 4, 8 o 16 casillas. Cuanto más grande el grupo, mejor. Los bordes del mapa están pegados.</li>' +
      '<li>Cada grupo da un producto en el que solo quedan las variables que <b>no cambian</b> dentro del grupo. Si la variable vale 1 va sin negar; si vale 0, negada.</li>' +
      '<li>Suma los productos de todos los grupos. Todos los unos deben quedar cubiertos.</li></ol>' +
      '<div class="cards"><div class="card"><h3>Ejemplo: ¿es primo un número de 0 a 7?</h3><div class="scroll-x">' + km.table + '</div>' + km.legend + '<div class="eqn">S = ' + sopHTML(names, sp) + '</div></div>' +
      '<div class="card"><h3>Pruébalo tú</h3><p class="small">En el laboratorio, el diseñador te deja marcar unos en la tabla o en el mapa y te muestra los grupos y la función simplificada. Después genera el circuito.</p><a class="btn pri" href="#laboratorio" style="text-decoration:none;display:inline-block">Ir al diseñador</a></div></div>';
  })();
  function drawIC() {
    const n = $('#ic-sel').value, ch = CHIPS[n];
    const use = {};
    ch.gates.forEach((g, i) => { g.forEach((p, j) => { use[p] = 'P' + (i + 1) + (g.length === 3 ? (j === 2 ? ' Y' : j === 0 ? ' A' : ' B') : (j === 1 ? ' Y' : ' A')); }); });
    $('#ic-out').innerHTML = '<p><b>' + n + '</b>: ' + ch.desc + '. Función de cada puerta:</p><div class="row"><span>' + gateSymbolSVG(ch.gate, 2, 90) + '</span><div>' + gateTableHTML(ch.gate) + '</div></div>' + chipSVG(n, use);
  }
  $('#ic-sel').addEventListener('change', drawIC);
  drawIC();
};

/* ---------- LABORATORIO ---------- */
const LAB_EX = [
  ['Puerta AND', { inputs: ['a', 'b'], outputs: { S: ['AND', 'a', 'b'] } }],
  ['Puerta OR', { inputs: ['a', 'b'], outputs: { S: ['OR', 'a', 'b'] } }],
  ['Puerta NAND', { inputs: ['a', 'b'], outputs: { S: ['NAND', 'a', 'b'] } }],
  ['NAND hecha con AND + NOT', { inputs: ['a', 'b'], outputs: { S: ['NOT', ['AND', 'a', 'b']] } }],
  ['XOR con puertas básicas', { inputs: ['a', 'b'], outputs: { S: ['OR', ['AND', 'a', ['NOT', 'b']], ['AND', ['NOT', 'a'], 'b']] } }],
  ['Jardín, versión 1 (la de la práctica)', RETOS[0].sol],
  ['Alarma, versión 1 (la de la práctica)', RETOS[1].sol]
].concat(EX17.map(e => ['Ejercicio 17 · circuito ' + e.id + ')', e.spec]));
function nextId() { S.idc++; return 'n' + S.idc; }
function resetIds() { S.idc = Math.max.apply(null, [0].concat(S.circuit.nodes.map(n => parseInt(n.id.slice(1), 10) || 0))); }
function setCircuit(c) { S.circuit = JSON.parse(JSON.stringify(c)); S.sel = null; S.selWire = null; resetIds(); labRender(); }
function freeSpot(w, h) {
  for (let y = 30; y < 900; y += 20) for (let x = 40; x < 700; x += 20) {
    const ok = S.circuit.nodes.every(n => { const s = nodeSize(n); return x + w + 20 < n.x || n.x + s.w + 20 < x || y + h + 24 < n.y || n.y + s.h + 24 < y; });
    if (ok) return { x, y };
  }
  return { x: 40, y: 40 };
}
function addNode(type) {
  const nd = { id: nextId(), type, x: 0, y: 0, n: type === 'NOT' ? 1 : 2, label: '', value: false };
  if (type === 'IN') {
    const used = S.circuit.nodes.filter(n => n.type === 'IN').map(n => n.label), L = 'abcdefghij';
    nd.label = L.split('').find(c => used.indexOf(c) < 0) || 'x';
    nd.n = 0;
  }
  if (type === 'OUT') { const k = S.circuit.nodes.filter(n => n.type === 'OUT').length; nd.label = k ? 'S' + (k + 1) : 'S'; nd.n = 1; }
  const sz = nodeSize(nd), p = freeSpot(sz.w, sz.h);
  nd.x = type === 'IN' ? 30 : p.x; nd.y = p.y;
  if (type === 'IN') { const q = freeSpot(sz.w, sz.h); nd.x = 30; nd.y = q.y; }
  S.circuit.nodes.push(nd);
  S.sel = nd.id; S.selWire = null;
  labRender();
}
function delNode(id) {
  S.circuit.nodes = S.circuit.nodes.filter(n => n.id !== id);
  S.circuit.wires = S.circuit.wires.filter(w => w.from !== id && w.to !== id);
  S.sel = null; labRender();
}
function connect(from, to, pin) {
  if (from === to) return;
  const a = S.circuit.nodes.find(n => n.id === from), b = S.circuit.nodes.find(n => n.id === to);
  if (!a || !b || a.type === 'OUT' || b.type === 'IN') return;
  S.circuit.wires = S.circuit.wires.filter(w => !(w.to === to && w.pin === pin));
  S.circuit.wires.push({ id: 'w' + Date.now() + Math.floor(Math.random() * 99), from, to, pin });
  labRender();
}
function labSave() { try { store.set('ccl-lab', JSON.stringify(S.circuit)); } catch (e) { /* nada */ } }

function labRender() {
  const svg = $('#labsvg');
  if (!svg) return;
  const r = drawCircuit(S.circuit, { interactive: true, sel: S.sel, selWire: S.selWire, minW: 980, minH: 440 });
  svg.setAttribute('width', r.W); svg.setAttribute('height', r.H);
  svg.setAttribute('viewBox', '0 0 ' + r.W + ' ' + r.H);
  svg.innerHTML = r.svg + '<path id="tmpwire" class="wire hi" style="display:none;pointer-events:none;stroke-dasharray:6 5" d=""/>';
  labPanels(r.ev);
  labInspector();
  labSave();
}
function labInspector() {
  const el = $('#insp');
  const n = S.circuit.nodes.find(x => x.id === S.sel);
  if (S.selWire) { el.innerHTML = '<span class="muted small">Cable seleccionado.</span><button class="btn dng" type="button" data-act="del-wire">Borrar cable</button>'; return; }
  if (!n) { el.innerHTML = '<span class="muted small">Pulsa una entrada para cambiar su valor. Arrastra desde un punto de salida (derecha) hasta una patilla de entrada (izquierda) para cablear. Un cable se selecciona pulsándolo.</span>'; return; }
  let h = '<b class="mono">' + (n.type === 'IN' ? 'Entrada' : n.type === 'OUT' ? 'Salida (LED)' : n.type) + '</b>';
  if (n.type === 'IN' || n.type === 'OUT') h += '<label class="f">Nombre<input type="text" id="insp-lbl" value="' + esc(n.label) + '" maxlength="4" style="width:6ch"></label>';
  if (GATE_DEF[n.type] && n.type !== 'NOT') {
    h += '<label class="f">Entradas<select id="insp-n">' + [2, 3, 4].map(k => '<option' + (k === n.n ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label>';
  }
  h += '<button class="btn dng" type="button" data-act="del-node">Borrar</button>';
  el.innerHTML = h;
  const l = $('#insp-lbl'), s = $('#insp-n');
  if (l) l.addEventListener('input', () => { n.label = l.value; labPanels(evaluate(S.circuit)); const t = $('#labsvg'); labRenderKeep(); });
  if (s) s.addEventListener('change', () => {
    n.n = parseInt(s.value, 10);
    S.circuit.wires = S.circuit.wires.filter(w => !(w.to === n.id && w.pin >= n.n));
    labRender();
  });
}
function labRenderKeep() {
  const svg = $('#labsvg');
  const r = drawCircuit(S.circuit, { interactive: true, sel: S.sel, selWire: S.selWire, minW: 980, minH: 440 });
  svg.innerHTML = r.svg + '<path id="tmpwire" class="wire hi" style="display:none;pointer-events:none;stroke-dasharray:6 5" d=""/>';
  labSave();
}
function labPanels(ev) {
  const c = S.circuit, t = truthTable(c), cur = c.nodes.filter(n => n.type === 'IN').map(n => n.value ? 1 : 0);
  const outs = c.nodes.filter(n => n.type === 'OUT');
  let h = '';
  if (!t) h = '<p class="muted small">Añade al menos una entrada y una salida (máximo 6 entradas) para ver la tabla de verdad.</p>';
  else h = '<div class="scroll-x">' + ttHTML(t, cur) + '</div><p class="muted small" style="margin-top:6px">La fila resaltada es el estado actual de las entradas.</p>';
  $('#lab-tt').innerHTML = h;
  let e = '';
  outs.forEach(o => {
    const connected = c.wires.some(w => w.to === o.id);
    e += '<div class="eqn">' + esc(o.label || '?') + ' = ' + (connected ? exprHTML(c, o) : '<span class="muted">sin conectar</span>') + '</div>';
  });
  if (!outs.length) e = '<p class="muted small">Añade una salida (LED) para ver la función.</p>';
  if (ev.loop) e += '<p class="status bad">Hay un bucle: una salida vuelve a una entrada. Los circuitos combinacionales no tienen bucles.</p>';
  const o1 = outs.find(o => c.wires.some(w => w.to === o.id));
  if (t && o1 && t.ins.length <= 4) {
    const oi = outs.indexOf(o1);
    const can = canonical1(t.ins, b => t.rows[b.reduce((a, x) => a * 2 + x, 0)].outs[oi]);
    e += '<p class="small muted" style="margin:8px 0 2px">Primera forma canónica de ' + esc(o1.label) + ' (suma de productos de las filas con 1):</p><div class="eqn">' + can.html + '</div>';
  }
  $('#lab-expr').innerHTML = e;
}
function retoPanel() {
  const ch = S.reto, el = $('#reto-box');
  if (!ch) { el.innerHTML = '<p class="muted small">Elige un reto para ver el enunciado y comprobar tu circuito.</p>'; return; }
  el.innerHTML = '<p><b>' + esc(ch.titulo) + '</b></p><p class="small">' + esc(ch.texto) + '</p><ul class="small" style="margin:0 0 8px;padding-left:18px">' + ch.desc.map(d => '<li>' + esc(d) + '</li>').join('') + '<li>' + esc(ch.out) + ' = salida</li></ul>' +
    '<div class="scroll-x">' + retoTableHTML(ch) + '</div><div class="row" style="margin-top:10px"><button class="btn" type="button" data-act="reto-prep">Preparar entradas y salida</button><button class="btn pri" type="button" data-act="reto-check">Comprobar mi circuito</button></div><div id="reto-res" style="margin-top:8px" role="status"></div>' +
    (S.solved.has(ch.id) ? '<p class="tag ok" style="display:inline-block;margin-top:8px">Resuelto en esta sesión</p>' : '');
}
function loadReto(id, prep) {
  const ch = RETOS.find(r => r.id === id);
  if (!ch) return;
  S.reto = ch;
  go('laboratorio');
  const sel = $('#reto-sel');
  if (sel) sel.value = id;
  retoPanel();
  if (prep) prepReto();
}
function prepReto() {
  const ch = S.reto;
  if (!ch) return;
  const nodes = [], wires = [];
  ch.inputs.forEach((nm, i) => nodes.push({ id: 'n' + (i + 1), type: 'IN', x: 30, y: 30 + i * 70, n: 0, label: nm, value: false }));
  nodes.push({ id: 'n' + (ch.inputs.length + 1), type: 'OUT', x: 640, y: 30, n: 1, label: ch.out, value: false });
  setCircuit({ nodes, wires });
}
function labPointer() {
  const svg = $('#labsvg');
  let drag = null;
  const pt = e => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  svg.addEventListener('pointerdown', e => {
    const t = e.target, p = pt(e);
    if (t.getAttribute && t.getAttribute('data-out')) {
      const n = S.circuit.nodes.find(x => x.id === t.getAttribute('data-out'));
      drag = { kind: 'wire', from: n.id, start: outPinPos(n), rev: false };
      svg.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    if (t.getAttribute && t.getAttribute('data-in')) {
      const n = S.circuit.nodes.find(x => x.id === t.getAttribute('data-in')), pin = parseInt(t.getAttribute('data-pin'), 10);
      const old = S.circuit.wires.find(w => w.to === n.id && w.pin === pin);
      if (old) {
        const src = S.circuit.nodes.find(x => x.id === old.from);
        S.circuit.wires = S.circuit.wires.filter(w => w !== old);
        drag = { kind: 'wire', from: src.id, start: outPinPos(src), rev: false };
      } else drag = { kind: 'wire', to: n.id, pin, start: inPinPos(n, pin), rev: true };
      svg.setPointerCapture(e.pointerId); e.preventDefault(); labRenderKeep(); return;
    }
    const wid = t.getAttribute && t.getAttribute('data-wire');
    if (wid) { S.selWire = wid; S.sel = null; labRender(); return; }
    const g = t.closest && t.closest('.node');
    if (g) {
      const n = S.circuit.nodes.find(x => x.id === g.getAttribute('data-node'));
      drag = { kind: 'node', id: n.id, ox: p.x - n.x, oy: p.y - n.y, moved: false, sx: p.x, sy: p.y };
      if (S.sel !== n.id || S.selWire) { S.sel = n.id; S.selWire = null; labRender(); labInspector(); }
      svg.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    S.sel = null; S.selWire = null; labRender();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = pt(e);
    if (drag.kind === 'node') {
      if (!drag.moved && Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) < 5) return;
      drag.moved = true;
      const n = S.circuit.nodes.find(x => x.id === drag.id);
      n.x = Math.max(4, Math.round((p.x - drag.ox) / 10) * 10); n.y = Math.max(4, Math.round((p.y - drag.oy) / 10) * 10);
      labRenderKeep();
    } else {
      const tw = $('#tmpwire');
      if (!tw) return;
      tw.style.display = '';
      tw.setAttribute('d', drag.rev ? wirePath(p, drag.start) : wirePath(drag.start, p));
    }
  });
  function end(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === 'node') {
      if (!d.moved) { const n = S.circuit.nodes.find(x => x.id === d.id); if (n && n.type === 'IN') { n.value = !n.value; } }
      labRender(); return;
    }
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && el.getAttribute) {
      if (!d.rev && el.getAttribute('data-in')) connect(d.from, el.getAttribute('data-in'), parseInt(el.getAttribute('data-pin'), 10));
      else if (d.rev && el.getAttribute('data-out')) connect(el.getAttribute('data-out'), d.to, d.pin);
      else labRender();
    } else labRender();
  }
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', () => { drag = null; labRender(); });
}
BUILD.laboratorio = function () {
  $('#c-laboratorio').innerHTML = '<h2>Laboratorio virtual</h2><p class="lead">Monta circuitos combinacionales con puertas lógicas, cambia las entradas y observa la salida, la tabla de verdad y la función.</p>' +
    '<div class="labgrid"><div class="card palette"><div><h4>Entradas y salida</h4><div class="btns"><button class="btn" type="button" data-add="IN">+ Entrada</button><button class="btn" type="button" data-add="OUT">+ LED</button></div></div>' +
    '<div><h4>Puertas</h4><div class="btns">' + GATE_ORDER.map(t => '<button class="btn" type="button" data-add="' + t + '">' + t + '</button>').join('') + '</div></div>' +
    '<div><h4>Ejemplos</h4><select id="ex-sel" aria-label="Cargar un ejemplo"><option value="">Cargar ejemplo…</option>' + LAB_EX.map((x, i) => '<option value="' + i + '">' + esc(x[0]) + '</option>').join('') + '</select></div>' +
    '<div><h4>Retos</h4><select id="reto-sel" aria-label="Elegir un reto"><option value="">Elegir reto…</option>' + RETOS.map(r => '<option value="' + r.id + '">' + esc(r.titulo) + '</option>').join('') + '</select></div>' +
    '<div><button class="btn dng" type="button" data-act="lab-clear">Vaciar mesa</button></div></div>' +
    '<div style="min-width:0"><div class="canvaswrap"><svg id="labsvg" width="760" height="420" viewBox="0 0 760 420" aria-label="Mesa de trabajo del laboratorio"></svg></div>' +
    '<div class="insp" id="insp"></div></div></div>' +
    '<div class="labbottom"><div class="card"><h3>Tabla de verdad</h3><div id="lab-tt"></div></div><div class="card"><h3>Función lógica</h3><div id="lab-expr"></div></div>' +
    '<div class="card"><h3>Reto</h3><div id="reto-box"></div></div></div>' +
    '<div class="card" style="margin-top:14px"><h3>Diseñador de circuitos: tabla de verdad, mapa de Karnaugh y función simplificada</h3><p class="small">Marca con 1 las combinaciones en las que la salida debe valer 1, en la tabla o directamente en el mapa de Karnaugh. Verás los grupos de unos adyacentes, la función simplificada y podrás generar el circuito en la mesa de trabajo.</p>' +
    '<div class="row"><label class="f">Entradas<select id="ds-n"><option>2</option><option selected>3</option><option>4</option></select></label><button class="btn" type="button" data-act="ds-clear">Poner todo a 0</button></div>' +
    '<div class="dsgrid"><div><h4 class="dsh">Tabla de verdad</h4><div id="ds-tab" class="scroll-x"></div></div><div><h4 class="dsh">Mapa de Karnaugh</h4><div id="ds-kmap" class="scroll-x"></div><p class="muted small" style="max-width:34ch;margin-top:6px">Los números pequeños son el número de fila de la tabla (minitérmino). Los bordes del mapa están pegados entre sí: un grupo puede salir por un lado y entrar por el contrario.</p></div></div>' +
    '<div id="ds-res" class="dsres"></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn pri" type="button" data-act="ds-gen" data-mode="simp">Generar circuito simplificado</button><button class="btn" type="button" data-act="ds-gen" data-mode="canon">Generar circuito sin simplificar</button></div><div id="ds-msg" class="small muted" style="margin-top:8px" role="status"></div></div>';
  /* estado inicial: borrador guardado o ejemplo */
  let c = null;
  try { const raw = store.get('ccl-lab'); if (raw) { const j = JSON.parse(raw); if (j && j.nodes && j.nodes.length) c = j; } } catch (e) { c = null; }
  S.circuit = c || buildCircuit(LAB_EX[0][1]);
  resetIds();
  labPointer();
  labRender();
  retoPanel();
  const ds = { n: 3, outs: [] };
  function dsAnalysis() {
    const k = ds.n, names = 'abcd'.slice(0, k).split(''), mins = [];
    ds.outs.forEach((v, i) => { if (v) mins.push(i); });
    return { k, names, mins, simp: simplify(k, mins) };
  }
  function drawDs() {
    ds.n = parseInt($('#ds-n').value, 10);
    const k = ds.n, names = 'abcd'.slice(0, k).split('');
    if (ds.outs.length !== (1 << k)) ds.outs = new Array(1 << k).fill(0);
    let h = '<table class="tt"><thead><tr><th>fila</th>' + names.map(x => '<th>' + x + '</th>').join('') + '<th class="sep">S</th></tr></thead><tbody>';
    for (let i = 0; i < (1 << k); i++) {
      h += '<tr><td class="muted">' + i + '</td>' + names.map((_, j) => { const bb = (i >> (k - 1 - j)) & 1; return '<td class="b' + bb + '">' + bb + '</td>'; }).join('') + '<td class="sep"><button class="bit' + (ds.outs[i] ? ' on' : '') + '" type="button" data-ds="' + i + '" aria-label="Salida de la fila ' + i + '">' + ds.outs[i] + '</button></td></tr>';
    }
    $('#ds-tab').innerHTML = h + '</tbody></table>';
    const A = dsAnalysis(), km = kmapHTML(names, ds.outs, A.simp, true);
    $('#ds-kmap').innerHTML = km.table;
    const can = canonical1(names, bb => ds.outs[bb.reduce((x, y) => x * 2 + y, 0)]);
    let r = '';
    if (A.simp.kind === 'zero') r = '<p class="muted">La salida vale 0 en todas las combinaciones. Marca algún 1 para obtener una función.</p>';
    else if (A.simp.kind === 'one') r = '<div class="eqn"><b>Función simplificada:</b> S = 1</div><p class="muted small">La salida vale 1 siempre: no hace falta circuito, basta un cable a 5 V.</p>';
    else {
      const lits = A.simp.terms.reduce((s, t) => s + t.replace(/-/g, '').length, 0), litsC = A.mins.length * k;
      r = km.legend + '<div class="eqn"><b>Función simplificada:</b> S = ' + sopHTML(names, A.simp) + '</div><div class="eqn muted"><b>Primera forma canónica:</b> S = ' + can.html + '</div><p class="small muted">Con la simplificada necesitas ' + lits + ' entradas de puerta en las AND frente a ' + litsC + ' sin simplificar.</p>';
    }
    $('#ds-res').innerHTML = r;
  }
  $('#ds-n').addEventListener('change', () => { ds.outs = []; $('#ds-msg').textContent = ''; drawDs(); });
  drawDs();
  $('#c-laboratorio').addEventListener('click', e => {
    const b = e.target.closest('[data-ds]');
    if (b) { const i = parseInt(b.getAttribute('data-ds'), 10); ds.outs[i] = ds.outs[i] ? 0 : 1; drawDs(); return; }
    if (e.target.closest('[data-act="ds-clear"]')) { ds.outs = []; $('#ds-msg').textContent = ''; drawDs(); return; }
    const a = e.target.closest('[data-act="ds-gen"]');
    if (a) {
      const A = dsAnalysis(), mode = a.getAttribute('data-mode');
      if (A.simp.kind === 'zero') { $('#ds-msg').textContent = 'La salida vale 0 en todas las filas. Marca al menos un 1.'; return; }
      if (A.simp.kind === 'one') { $('#ds-msg').textContent = 'La salida vale 1 siempre: no hace falta circuito, basta un cable a 5 V.'; return; }
      if (mode === 'canon') {
        setCircuit(buildCircuit(specFromMinterms(A.names, A.mins, 'S')));
        $('#ds-msg').innerHTML = 'Circuito generado sin simplificar (primera forma canónica). Está en la mesa de trabajo, arriba.';
      } else {
        setCircuit(buildCircuit(specFromTerms(A.names, A.simp, 'S')));
        $('#ds-msg').innerHTML = 'Circuito generado con la función simplificada S = ' + sopHTML(A.names, A.simp) + '. Está en la mesa de trabajo, arriba.';
      }
      const lab = $('#labsvg'); if (lab) lab.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
  $('#c-laboratorio').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('td[data-ds]')) { e.preventDefault(); e.target.click(); }
  });
  $('#ex-sel').addEventListener('change', e => { const v = e.target.value; if (v !== '') { setCircuit(buildCircuit(LAB_EX[parseInt(v, 10)][1])); } e.target.value = ''; });
  $('#reto-sel').addEventListener('change', e => { const ch = RETOS.find(r => r.id === e.target.value); S.reto = ch || null; retoPanel(); if (ch) prepReto(); });
  $$('[data-add]').forEach(b => b.addEventListener('click', () => addNode(b.getAttribute('data-add'))));
  document.addEventListener('keydown', e => {
    if (location.hash !== '#laboratorio') return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) {
      if (S.selWire) { S.circuit.wires = S.circuit.wires.filter(w => w.id !== S.selWire); S.selWire = null; labRender(); e.preventDefault(); }
      else if (S.sel) { delNode(S.sel); e.preventDefault(); }
    }
  });
};

/* ---------- PRÁCTICAS ---------- */
const PRACT = [
  {
    id: 'jardin', retoId: 'jardin', titulo: 'Iluminación del jardín',
    enun: 'Se quiere automatizar el encendido de las luces de un jardín de noche y/o cuando se detecta movimiento, pero solo si el sistema de seguridad está activo.',
    senales: ['A = sensor de luz diurna (1 = es de día; 0 = es de noche)', 'B = modo «seguridad» activado (1 = sistema activo)', 'C = sensor de movimiento (1 = hay movimiento)', 'Y = luminarias (1 = luces encendidas)'],
    expr: N('A') + '·B + B·C &nbsp;=&nbsp; B·(' + N('A') + ' + C)',
    ics: [['74HC04', 'Inversor: obtiene ' + 'Ā'], ['74HC08', 'Dos puertas AND'], ['74HC32', 'Una puerta OR']],
    cableado: [
      ['74HC04', 'P1 · 1A (pin 1)', 'Entrada A'], ['74HC04', 'P1 · 1Y (pin 2)', 'Ā → pin 1 del 74HC08'],
      ['74HC08', 'P1 · 1A (pin 1)', 'Ā (desde el pin 2 del 74HC04)'], ['74HC08', 'P1 · 1B (pin 2)', 'Entrada B'], ['74HC08', 'P1 · 1Y (pin 3)', 'Ā·B → pin 1 del 74HC32'],
      ['74HC08', 'P2 · 2A (pin 4)', 'Entrada B'], ['74HC08', 'P2 · 2B (pin 5)', 'Entrada C'], ['74HC08', 'P2 · 2Y (pin 6)', 'B·C → pin 2 del 74HC32'],
      ['74HC32', 'P1 · 1A (pin 1)', 'Ā·B (desde el pin 3 del 74HC08)'], ['74HC32', 'P1 · 1B (pin 2)', 'B·C (desde el pin 6 del 74HC08)'], ['74HC32', 'P1 · 1Y (pin 3)', 'Salida Y → LED con resistencia']
    ],
    imgs: [['jardin-logico.png', 'Esquema lógico de la iluminación del jardín', 'Esquema lógico: una NOT, dos AND y una OR. Las entradas se activan con los interruptores A, B y C.', 360], ['jardin-tinkercad.png', 'Montaje en Tinkercad con tres circuitos integrados', 'Montaje de referencia en Tinkercad: fuente de 5 V, tres interruptores deslizantes con resistencias, un 74HC08, un 74HC32, un 74HC04 y el LED de salida.', 640], ['ic-74hc08.png', 'Patillaje del 74HC08', 'Patillaje del 74HC08 (cuatro puertas AND).', 280], ['ic-74hc32.png', 'Patillaje del 74HC32', 'Patillaje del 74HC32 (cuatro puertas OR).', 260]],
    chips: [['74HC04', { 1: 'A', 2: 'Ā' }], ['74HC08', { 1: 'Ā', 2: 'B', 3: 'Ā·B', 4: 'B', 5: 'C', 6: 'B·C' }], ['74HC32', { 1: 'Ā·B', 2: 'B·C', 3: 'Y' }]],
    material: ['Fuente de alimentación a 5 V', 'Dos placas de montaje (protoboard) o una grande', 'Tres interruptores deslizantes (A, B, C)', 'Tres resistencias de 10 kΩ (pull-down de cada interruptor)', 'Un LED y una resistencia de 220 Ω', 'Circuitos integrados 74HC08, 74HC32 y 74HC04'],
    pruebas: [
      { txt: 'Es de noche (A=0), seguridad activada (B=1), sin movimiento (C=0).', bits: [0, 1, 0] },
      { txt: 'Es de día (A=1), seguridad activada (B=1), hay movimiento (C=1).', bits: [1, 1, 1] },
      { txt: 'Es de noche (A=0), seguridad desactivada (B=0), hay movimiento (C=1).', bits: [0, 0, 1] }
    ]
  },
  {
    id: 'alarma', retoId: 'alarma', titulo: 'Alarma de la vivienda',
    enun: 'Sistema de alarma de una vivienda pequeña con dos sensores y un interruptor general de armado y desarmado. La salida dispara la sirena o avisa al servicio de vigilancia.',
    senales: ['a = sensor de apertura de puerta (1 = puerta abierta)', 'b = llave de armado (1 = alarma armada)', 'c = sensor de rotura de cristal (1 = rotura detectada)', 'Y = sirena (1 = suena)'],
    expr: 'a·b + b·c &nbsp;=&nbsp; b·(a + c)',
    ics: [['74HC08', 'Dos puertas AND'], ['74HC32', 'Una puerta OR']],
    cableado: [
      ['74HC08', 'P1 · 1A (pin 1)', 'Entrada a'], ['74HC08', 'P1 · 1B (pin 2)', 'Entrada b'], ['74HC08', 'P1 · 1Y (pin 3)', 'a·b → pin 1 del 74HC32'],
      ['74HC08', 'P2 · 2A (pin 4)', 'Entrada b'], ['74HC08', 'P2 · 2B (pin 5)', 'Entrada c'], ['74HC08', 'P2 · 2Y (pin 6)', 'b·c → pin 2 del 74HC32'],
      ['74HC32', 'P1 · 1A (pin 1)', 'a·b (desde el pin 3 del 74HC08)'], ['74HC32', 'P1 · 1B (pin 2)', 'b·c (desde el pin 6 del 74HC08)'], ['74HC32', 'P1 · 1Y (pin 3)', 'Salida Y → LED con resistencia']
    ],
    imgs: [['alarma-logico.png', 'Esquema lógico de la alarma de la vivienda', 'Esquema lógico: dos AND y una OR. En la imagen a = 1, b = 1 y c = 0, y la sirena suena.', 340], ['alarma-tinkercad.png', 'Montaje en Tinkercad con 74HC08 y 74HC32', 'Montaje de referencia en Tinkercad: fuente de 5 V, tres interruptores deslizantes con resistencias, un 74HC08, un 74HC32 y el LED de salida.', 600], ['ic-74hc08.png', 'Patillaje del 74HC08', 'Patillaje del 74HC08 (cuatro puertas AND).', 280], ['ic-74hc32.png', 'Patillaje del 74HC32', 'Patillaje del 74HC32 (cuatro puertas OR).', 260]],
    chips: [['74HC08', { 1: 'a', 2: 'b', 3: 'a·b', 4: 'b', 5: 'c', 6: 'b·c' }], ['74HC32', { 1: 'a·b', 2: 'b·c', 3: 'Y' }]],
    material: ['Fuente de alimentación a 5 V', 'Placa de montaje (protoboard)', 'Tres interruptores deslizantes (a, b, c)', 'Tres resistencias de 10 kΩ (pull-down de cada interruptor)', 'Un LED y una resistencia de 220 Ω', 'Circuitos integrados 74HC08 y 74HC32'],
    pruebas: [
      { txt: 'Puerta abierta (a=1), alarma armada (b=1), sin rotura (c=0).', bits: [1, 1, 0] },
      { txt: 'Puerta abierta (a=1), alarma desarmada (b=0), rotura de cristal (c=1).', bits: [1, 0, 1] },
      { txt: 'Puerta cerrada (a=0), alarma armada (b=1), rotura de cristal (c=1).', bits: [0, 1, 1] }
    ]
  }
];
BUILD.practicas = function () {
  let h = '<h2>Prácticas de Tinkercad</h2><p class="lead">Dos circuitos digitales para montar en Tinkercad Circuits con una placa de montaje y circuitos integrados 74HC. Primero se prueban aquí.</p>';
  PRACT.forEach(p => {
    const ch = RETOS.find(r => r.id === p.retoId);
    h += '<section class="card" style="margin-bottom:18px" id="pr-' + p.id + '"><h3 style="font-size:1.4rem;margin-bottom:6px">' + p.titulo + '</h3><p>' + p.enun + '</p>' +
      '<div class="cards"><div><h4>Señales</h4><ul class="small" style="padding-left:18px;margin:6px 0">' + p.senales.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul><h4 style="margin-top:10px">Función</h4><div class="eqn">Y = ' + p.expr + '</div></div>' +
      '<div class="scroll-x"><h4>Tabla de verdad</h4>' + retoTableHTML(ch) + '</div></div>' +
      '<h4 style="margin:14px 0 6px">Esquema lógico (pulsa las entradas)</h4><div id="live-' + p.id + '"></div>' +
      '<div class="row" style="margin:8px 0"><button class="btn" type="button" data-act="open-reto" data-id="' + p.retoId + '">Montarlo yo en el laboratorio</button><a class="btn" style="text-decoration:none" href="https://www.tinkercad.com/circuits" target="_blank" rel="noopener">Abrir Tinkercad Circuits</a></div>' +
      '<div class="cards" style="margin-top:12px"><div><h4>Material</h4><ul class="small" style="padding-left:18px;margin:6px 0">' + p.material.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul></div>' +
      '<div><h4>Circuitos integrados</h4><ul class="small" style="padding-left:18px;margin:6px 0">' + p.ics.map(i => '<li><b class="mono">' + i[0] + '</b> · ' + esc(i[1]) + '</li>').join('') + '</ul><p class="small muted">En cada chip: patilla 14 a 5 V y patilla 7 a masa (GND).</p></div></div>' +
      '<h4 style="margin:14px 0 6px">Montaje de referencia</h4><div class="figrow">' + p.imgs.map(m => fig(m[0], m[1], m[2], m[3])).join('') + '</div>' +
      '<h4 style="margin:14px 0 6px">Conexiones de los chips</h4>' + p.chips.map(c => '<div style="margin-bottom:6px"><b class="mono small">' + c[0] + '</b>' + chipSVG(c[0], c[1]) + '</div>').join('') +
      '<div class="scroll-x"><table class="plain"><thead><tr><th>Chip</th><th>Patilla</th><th>Conectar a</th></tr></thead><tbody>' + p.cableado.map(r => '<tr><td class="mono">' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<h4 style="margin:14px 0 6px">Entradas</h4><p class="small">Cada interruptor deslizante lleva una entrada a 5 V (1) o la deja conectada a masa a través de una resistencia de 10 kΩ (0), para que nunca quede al aire. La salida Y va a un LED con una resistencia en serie hasta masa.</p>' +
      '<h4 style="margin:14px 0 6px">Montaje paso a paso</h4><ol class="steps">' +
      '<li>Alimenta la placa: 5 V a la línea positiva y masa a la negativa. Si usas dos placas, une sus líneas de alimentación.</li>' +
      '<li>Coloca los circuitos integrados cruzando el canal central de la placa y alimenta cada uno (patilla 14 a 5 V, patilla 7 a masa).</li>' +
      '<li>Coloca los tres interruptores con sus resistencias de 10 kΩ a masa.</li>' +
      '<li>Cablea las puertas siguiendo la tabla de conexiones, de las entradas hacia la salida.</li>' +
      '<li>Conecta la salida Y al LED con su resistencia y a masa.</li>' +
      '<li>Inicia la simulación y comprueba las 8 combinaciones de la tabla de verdad.</li></ol>' +
      '<h4 style="margin:14px 0 6px">Comprueba tus resultados</h4><div class="stack" id="pq-' + p.id + '"></div>' +
      '<h4 style="margin:14px 0 6px">Lista de comprobación</h4>' + ['Los tres chips están alimentados', 'Todas las entradas tienen su pull-down de 10 kΩ', 'El LED tiene su resistencia en serie', 'Las 8 filas de la tabla coinciden con la simulación', 'He guardado el montaje y su captura'].map((t, i) => '<label class="check"><input type="checkbox" id="chk-' + p.id + i + '"> <span>' + t + '</span></label>').join('') +
      '</section>';
  });
  $('#c-practicas').innerHTML = h;
  PRACT.forEach(p => {
    const ch = RETOS.find(r => r.id === p.retoId);
    liveCircuit($('#live-' + p.id), ch.sol);
    $('#pq-' + p.id).innerHTML = p.pruebas.map((q, i) => '<div class="ex-item"><span class="q">' + esc(q.txt) + ' ¿Cómo está el LED?</span><span class="opts" data-pq="' + p.id + ':' + i + '"><label><input type="radio" name="pq-' + p.id + i + '" value="1"><span>Encendido</span></label><label><input type="radio" name="pq-' + p.id + i + '" value="0"><span>Apagado</span></label></span><span class="mark" id="pm-' + p.id + i + '"></span></div>').join('') + '<div><button class="btn" type="button" data-act="pq-check" data-id="' + p.id + '">Comprobar</button></div>';
  });
};
function checkPractQs(id) {
  const p = PRACT.find(x => x.id === id), ch = RETOS.find(r => r.id === p.retoId);
  p.pruebas.forEach((q, i) => {
    const v = $('input[name="pq-' + id + i + '"]:checked'), m = $('#pm-' + id + i);
    if (!v) { m.textContent = ''; m.className = 'mark'; return; }
    const ok = parseInt(v.value, 10) === ch.fn(q.bits);
    m.textContent = ok ? '✓' : '✗'; m.className = 'mark ' + (ok ? 'ok' : 'bad');
  });
}

/* ---------- EJERCICIOS ---------- */
const EXPRS = ['¬a·¬b', '¬a·b', 'a·¬b', 'a·b', '¬a', '¬b', 'a', 'b', '¬a + b', 'a + b', 'a ⊕ b', '1'];
const AD = ['A', 'D'];
const SECS = [
  { id: 's1', titulo: 'Señales y numeración (ejercicios 1 a 7)', items: [
    { k: 'sel', q: '<b>Ej. 1.</b> Señales que pueden adquirir únicamente valores concretos', o: ['Señal analógica', 'Señal digital'], a: 1 },
    { k: 'sel', q: '<b>Ej. 1.</b> Señales que varían de manera continua', o: ['Señal analógica', 'Señal digital'], a: 0 },
    { k: 'sel', q: '<b>Ej. 1.</b> Señales que no varían de manera continua', o: ['Señal analógica', 'Señal digital'], a: 1 },
    { k: 'sel', q: '<b>Ej. 1.</b> Señal que puede adquirir infinitos valores entre dos extremos cualesquiera', o: ['Señal analógica', 'Señal digital'], a: 0 }
  ].concat([['Tu peso', 0], ['Los números de teléfono', 1], ['Los códigos postales', 1], ['Tu altura', 0], ['La temperatura ambiente', 0], ['La presión atmosférica', 0], ['Cantidad de carga', 1], ['Tu nota final de Tecnología', 1], ['La numeración de los edificios de una calle', 1], ['El dinero que llevas en el bolsillo', 1], ['El número de alumnos de una clase', 1], ['El número de preguntas acertadas en un examen', 1], ['Número de electrones de un átomo', 1], ['La numeración de las hojas de un libro', 1]].map(x => ({ k: 'sel', q: '<b>Ej. 2.</b> ¿Analógica (A) o digital (D)? ' + x[0], o: AD, a: x[1] })))
  .concat([['Depósito de agua lleno', 1], ['Depósito de agua vacío', 0], ['Examen aprobado', 1], ['Examen suspenso', 0], ['Ordenador apagado', 0], ['Ordenador encendido', 1], ['Bombilla encendida', 1], ['Bombilla apagada', 0], ['Partido de baloncesto ganado', 1], ['Partido de baloncesto perdido', 0]].map(x => ({ k: 'sel', q: '<b>Ej. 3.</b> Valor lógico (lógica positiva): ' + x[0], o: ['0', '1'], a: x[1] })))
  .concat([['110', '6'], ['101', '5'], ['1011', '11'], ['1010', '10'], ['10111', '23'], ['11101', '29'], ['101101', '45']].map(x => ({ k: 'txt', q: '<b>Ej. 4.</b> Pasa a decimal el binario <span class="mono">' + x[0] + '</span>', a: x[1] })))
  .concat([['32', '100000'], ['31', '11111'], ['47', '101111'], ['54', '110110'], ['68', '1000100'], ['134', '10000110']].map(x => ({ k: 'txt', q: '<b>Ej. 5.</b> Pasa a binario el decimal <span class="mono">' + x[0] + '</span>', a: x[1] })))
  .concat([['2', '3'], ['3', '7'], ['4', '15'], ['8', '255'], ['10', '1023']].map(x => ({ k: 'txt', q: '<b>Ej. 6.</b> Mayor número decimal que se puede representar con ' + x[0] + ' bits', a: x[1] })))
  .concat([['1', '2'], ['2', '4'], ['3', '8'], ['4', '16'], ['5', '32']].map(x => ({ k: 'txt', q: '<b>Ej. 7.</b> Combinaciones que se pueden obtener con ' + x[0] + ' bit(s)', a: x[1] })))
  .concat(Array.from({ length: 16 }, (_, i) => ({ k: 'txt', q: '<b>Ej. 8.</b> Escribe en binario el decimal <span class="mono">' + i + '</span>', a: toBin(i) })))
  },
  { id: 's2', titulo: 'Tablas de verdad de circuitos con interruptores (ejercicio 9)', circ: [
    { n: 'A', img: 'ej9-A.png', t: 'Un interruptor <b>a</b> en serie con la bombilla.', k: 1, fn: b => b[0] },
    { n: 'B', img: 'ej9-B.png', t: 'Un interruptor <b>a</b> colocado en paralelo con la bombilla (si se cierra, la puentea).', k: 1, fn: b => b[0] ? 0 : 1 },
    { n: 'C', img: 'ej9-C.png', t: 'Dos interruptores <b>a</b> y <b>b</b>, cada uno en paralelo con la bombilla.', k: 2, fn: b => (b[0] || b[1]) ? 0 : 1 },
    { n: 'D', img: 'ej9-D.png', t: 'Dos interruptores <b>a</b> y <b>b</b> en serie con la bombilla.', k: 2, fn: b => (b[0] && b[1]) ? 1 : 0 },
    { n: 'E', img: 'ej9-E.png', t: 'Dos interruptores <b>a</b> y <b>b</b> en paralelo entre sí y con la bombilla en serie.', k: 2, fn: b => (b[0] || b[1]) ? 1 : 0 },
    { n: 'F', img: 'ej9-F.png', t: 'Un interruptor <b>a</b> en serie y un interruptor <b>b</b> en paralelo con la bombilla.', k: 2, fn: b => (b[0] && !b[1]) ? 1 : 0 },
    { n: 'G', img: 'ej9-G.png', t: 'Los interruptores <b>a</b> y <b>b</b> están en paralelo entre sí y en serie con el interruptor <b>c</b> y la bombilla.', k: 3, fn: b => ((b[0] || b[1]) && b[2]) ? 1 : 0 },
    { n: 'H', img: 'ej9-H.png', t: 'Los interruptores <b>a</b> y <b>b</b> están en serie con la bombilla; el interruptor <b>c</b> está en paralelo con el conjunto formado por <b>b</b> y la bombilla.', k: 3, fn: b => (b[0] && b[1] && !b[2]) ? 1 : 0 },
    { n: 'I1', lbl: 'Circuito I · bombilla S₁', img: 'ej9-I.png', t: 'Las bombillas S₁ y S₂ están en serie con el interruptor B. El interruptor A está en paralelo con S₁. Sea a = interruptor A y b = interruptor B. Completa la salida S₁ (1 = S₁ luce).', tail: '', k: 2, fn: b => (b[1] && !b[0]) ? 1 : 0 },
    { n: 'I2', lbl: 'Circuito I · bombilla S₂', t: 'En el mismo circuito I, completa la salida S₂ (1 = S₂ luce).', tail: '', k: 2, fn: b => b[1] ? 1 : 0 }
  ] },
  { id: 's3', titulo: 'Puertas lógicas (ejercicios 10, 12 y 14)', items: [
    { k: 'sel', q: '<b>Ej. 10.</b> «La salida será 1 solo si todas las entradas son 1» es la puerta…', o: ['AND', 'OR', 'NOT', 'NAND', 'NOR'], a: 0 },
    { k: 'sel', q: '<b>Ej. 10.</b> «La salida será 1 siempre que alguna de las entradas sea 1» es la puerta…', o: ['AND', 'OR', 'NOT', 'NAND', 'NOR'], a: 1 },
    { k: 'sel', q: '<b>Ej. 10.</b> «La salida es el nivel lógico opuesto al de entrada» es la puerta…', o: ['AND', 'OR', 'NOT', 'NAND', 'NOR'], a: 2 },
    { k: 'sel', q: '<b>Ej. 10.</b> «La salida será 1 cuando alguna entrada valga 0» es la puerta…', o: ['AND', 'OR', 'NOT', 'NAND', 'NOR'], a: 3 },
    { k: 'sel', q: '<b>Ej. 10.</b> «La salida será 1 cuando todas las entradas valen 0» es la puerta…', o: ['AND', 'OR', 'NOT', 'NAND', 'NOR'], a: 4 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta NAND con entradas 0 y 1: la salida es un…', o: ['0', '1'], a: 1 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta OR con entradas 0 y 1: la salida es un…', o: ['0', '1'], a: 1 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta AND con entradas 0 y 1: la salida es un…', o: ['0', '1'], a: 0 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta NOT con entrada 1: la salida es un…', o: ['0', '1'], a: 0 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta NOT con salida 1: la entrada era un…', o: ['0', '1'], a: 0 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta NOR con entradas 0 y 0: la salida es un…', o: ['0', '1'], a: 1 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta NAND con entradas 1 y 0: la salida es un…', o: ['0', '1'], a: 1 },
    { k: 'sel', q: '<b>Ej. 12.</b> Puerta OR con salida 0: las dos entradas son…', o: ['0 y 0', '0 y 1', '1 y 1'], a: 0 }
  ].concat([['NOT', [1]], ['AND', [1, 1]], ['OR', [0, 0]], ['NAND', [1, 1]], ['NOR', [0, 1]], ['XOR', [1, 0]], ['NAND', [0, 0]], ['AND', [1, 0]]].map(x => ({ k: 'sel', sym: x[0], ins: x[1], q: '<b>Ej. 14.</b> ' + x[0] + ' con entrada(s) ' + x[1].join(' y ') + '. ¿Qué vale la salida?', o: ['0', '1'], a: GATE_DEF[x[0]].fn(x[1].map(Boolean)) ? 1 : 0 }))) },
  { id: 's3b', titulo: 'Reconoce el símbolo (ejercicios 11 y 13)', items: ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'].map((t, i) => ({ k: 'sel', sym: t, ins: t === 'NOT' ? [1] : [1, 1], q: '<b>Ej. 11 y 13.</b> ¿Cómo se llama esta puerta y qué operación realiza?', o: ['AND (producto)', 'OR (suma)', 'NOT (negación)', 'NAND (producto negado)', 'NOR (suma negada)', 'XOR (suma exclusiva)', 'XNOR (suma exclusiva negada)'], a: i })) },
  { id: 's3c', titulo: 'Tablas de verdad de puertas (ejercicio 15)', circ: [['OR', 2], ['AND', 2], ['NOR', 2], ['NAND', 2], ['NOT', 1], ['NAND', 3], ['OR', 3], ['NOR', 3], ['AND', 3]].map((x, i) => ({ n: String(i + 1), lbl: 'Puerta ' + (i + 1), t: gateSymbolSVG(x[0], x[1], 64) + ' ' + x[0] + ' de ' + x[1] + ' entrada(s). Completa la salida S.', tail: '', k: x[1], fn: b => GATE_DEF[x[0]].fn(b.map(Boolean)) ? 1 : 0 })) },
  { id: 's6', titulo: 'Analiza el circuito (ejercicio 17)', circ: EX17.map(e => ({ n: e.id, lbl: 'Circuito ' + e.id + ')', img: 'ej17-' + e.id + '.png', spec: e.spec, t: 'Observa el esquema, nombra las puertas y completa la tabla de verdad de la salida S.', tail: '', k: e.k, fn: e.fn })) },
  { id: 's4', titulo: 'Función lógica a partir de la tabla de verdad (ejercicio 16)', tabs: [
    { n: 'a', rows: [1, 0, 0, 0], a: 0 }, { n: 'b', rows: [0, 1, 0, 0], a: 1 }, { n: 'c', rows: [0, 0, 1, 0], a: 2 }, { n: 'd', rows: [0, 0, 0, 1], a: 3 },
    { n: 'f', rows: [1, 1, 0, 0], a: 4 }, { n: 'g', rows: [1, 0, 1, 0], a: 5 }, { n: 'h', rows: [1, 1, 0, 1], a: 8 }, { n: 'k', rows: [0, 1, 1, 0], a: 10 }, { n: 'm', rows: [1, 1, 1, 1], a: 11 }
  ] }
];
function exItemsFlat() {
  const out = [];
  SECS.forEach(s => {
    if (s.items) s.items.forEach(it => out.push({ s: s.id, q: it.q, ans: it.k === 'sel' ? it.o[it.a] : it.a }));
    if (s.circ) s.circ.forEach(c => out.push({ s: s.id, q: (c.lbl || 'Circuito ' + c.n) + ': ' + c.t.replace(/<svg[\s\S]*?<\/svg>/, ''), ans: retoBitsText(c) }));
    if (s.tabs) s.tabs.forEach(t => out.push({ s: s.id, q: 'Ej. 16 ' + t.n + ')', ans: EXPRS[t.a] }));
  });
  return out;
}
function retoBitsText(c) { const o = []; for (let i = 0; i < (1 << c.k); i++) { const b = []; for (let j = 0; j < c.k; j++) b.push((i >> (c.k - 1 - j)) & 1); o.push(c.fn(b) ? 1 : 0); } return o.join(' '); }
function optionsSel(id, opts) { return '<select id="' + id + '"><option value="">…</option>' + opts.map((x, i) => '<option value="' + i + '">' + esc(x) + '</option>').join('') + '</select>'; }
BUILD.ejercicios = function () {
  let h = '<h2>Ejercicios</h2><p class="lead">Responde y pulsa Comprobar: verás qué respuestas están bien sin que se muestre la solución.</p>';
  SECS.forEach(s => {
    h += '<section class="card" style="margin-bottom:16px" id="sec-' + s.id + '"><h3>' + s.titulo + '</h3><div class="progress" style="margin:8px 0 6px"><i id="pg-' + s.id + '"></i></div><p class="small muted" id="pgt-' + s.id + '"></p>';
    if (s.items) s.items.forEach((it, i) => {
      const id = s.id + '-' + i;
      h += '<div class="ex-item"><span class="q">' + (it.sym ? '<span style="float:left;margin-right:8px">' + gateSymbolSVG(it.sym, it.ins.length === 1 ? 1 : 2, 64) + '</span>' : '') + it.q + '</span>' + (it.k === 'sel' ? optionsSel('x-' + id, it.o) : '<input type="text" class="bin" id="x-' + id + '" inputmode="numeric" autocomplete="off" aria-label="Respuesta">') + '<span class="mark" id="m-' + id + '"></span></div>';
    });
    if (s.circ) {
      s.circ.forEach((c, ci) => {
        const names = ['a', 'b', 'c', 'd'].slice(0, c.k);
        let t = '<table class="tt"><thead><tr>' + names.map(n => '<th>' + n + '</th>').join('') + '<th class="sep">S</th></tr></thead><tbody>';
        for (let i = 0; i < (1 << c.k); i++) { t += '<tr>' + names.map((_, j) => '<td class="b' + ((i >> (c.k - 1 - j)) & 1) + '">' + ((i >> (c.k - 1 - j)) & 1) + '</td>').join('') + '<td class="sep"><select id="x-' + s.id + '-' + ci + '-' + i + '"><option value="">…</option><option>0</option><option>1</option></select></td></tr>'; }
        h += '<div class="ex-item" style="align-items:flex-start"><div class="q"><b>' + (c.lbl || 'Circuito ' + c.n) + '.</b> ' + c.t + (c.tail === undefined ? ' S = 1 cuando la bombilla se enciende.' : c.tail) + (c.img ? fig(c.img, 'Esquema del ' + (c.lbl || 'circuito ' + c.n), '', c.imgw) : '') + (c.spec ? '<div style="margin-top:6px"><button class="btn" type="button" data-act="open-spec" data-sec="' + s.id + '" data-i="' + ci + '">Verlo en el laboratorio</button></div>' : '') + '</div><div class="scroll-x">' + t + '</tbody></table></div><span class="mark" id="m-' + s.id + '-' + ci + '"></span></div>';
      });
    }
    if (s.tabs) s.tabs.forEach((t, ti) => {
      const tt = ttHTML({ ins: ['A', 'B'], outs: ['S'], rows: t.rows.map((o, i) => ({ bits: [(i >> 1) & 1, i & 1], outs: [o] })) });
      h += '<div class="ex-item" style="align-items:flex-start"><div class="q"><b>Ej. 16 ' + t.n + ')</b> ¿Qué función lógica tiene esta tabla?</div><div class="scroll-x">' + tt + '</div>' + optionsSel('x-' + s.id + '-' + ti, EXPRS) + '<span class="mark" id="m-' + s.id + '-' + ti + '"></span></div>';
    });
    h += '<div class="row" style="margin-top:10px"><button class="btn pri" type="button" data-act="ex-check" data-id="' + s.id + '">Comprobar</button><button class="btn" type="button" data-act="ex-clear" data-id="' + s.id + '">Borrar respuestas</button></div></section>';
  });
  h += '<section class="card"><h3>Ejercicios de diseño con el laboratorio (17 a 25) y prácticas</h3><p class="small">Se resuelven montando el circuito en el laboratorio virtual. El laboratorio comprueba tu circuito contra la tabla de verdad del enunciado.</p><div class="stack" id="retos-list"></div></section>';
  $('#c-ejercicios').innerHTML = h;
  retosList();
};
function retosList() {
  const el = $('#retos-list');
  if (!el) return;
  el.innerHTML = RETOS.map(r => '<div class="ex-item"><span class="q"><b>' + esc(r.titulo) + '</b><br><span class="small muted">' + esc(r.texto) + '</span></span>' + (S.solved.has(r.id) ? '<span class="tag ok">Resuelto</span>' : '<span class="tag">Pendiente</span>') + '<button class="btn" type="button" data-act="open-reto" data-id="' + r.id + '" data-prep="1">Resolver en el laboratorio</button></div>').join('');
}
BUILD.show_ejercicios = function () { if (S.viewReady.ejercicios) retosList(); };
function checkSection(id) {
  const s = SECS.find(x => x.id === id);
  let ok = 0, total = 0, done = 0;
  function mark(mid, good, answered) { const m = $('#m-' + mid); if (!m) return; if (!answered) { m.textContent = ''; m.className = 'mark'; } else { m.textContent = good ? '✓' : '✗'; m.className = 'mark ' + (good ? 'ok' : 'bad'); } }
  if (s.items) s.items.forEach((it, i) => {
    const v = $('#x-' + id + '-' + i).value; total++;
    const answered = v !== '';
    let good = false;
    if (answered) { good = it.k === 'sel' ? parseInt(v, 10) === it.a : normTxt(v) === normTxt(it.a); }
    if (answered) done++;
    if (good) ok++;
    mark(id + '-' + i, good, answered);
  });
  if (s.circ) s.circ.forEach((c, ci) => {
    total++;
    let all = true, good = true;
    for (let i = 0; i < (1 << c.k); i++) {
      const v = $('#x-' + id + '-' + ci + '-' + i).value;
      if (v === '') all = false;
      const b = []; for (let j = 0; j < c.k; j++) b.push((i >> (c.k - 1 - j)) & 1);
      if (v !== String(c.fn(b) ? 1 : 0)) good = false;
    }
    if (all) done++;
    if (all && good) ok++;
    mark(id + '-' + ci, good, all);
  });
  if (s.tabs) s.tabs.forEach((t, ti) => {
    const v = $('#x-' + id + '-' + ti).value; total++;
    const answered = v !== '';
    if (answered) done++;
    const good = answered && parseInt(v, 10) === t.a;
    if (good) ok++;
    mark(id + '-' + ti, good, answered);
  });
  $('#pg-' + id).style.width = (total ? ok * 100 / total : 0) + '%';
  $('#pgt-' + id).textContent = ok + ' de ' + total + ' correctas · ' + done + ' contestadas';
}
function clearSection(id) {
  $$('#sec-' + id + ' select, #sec-' + id + ' input').forEach(e => { e.value = ''; });
  $$('#sec-' + id + ' .mark').forEach(m => { m.textContent = ''; m.className = 'mark'; });
  $('#pg-' + id).style.width = '0'; $('#pgt-' + id).textContent = '';
}

/* ---------- SOLUCIONARIO (código 1235) ---------- */
const SIMP = {
  jardin: 'Y = ' + N('A') + '·B + B·C = B·(' + N('A') + ' + C)', alarma: 'Y = a·b + b·c = b·(a + c)',
  e18: 'S = A + B', e19: 'S = T·H', e20: 'S = T + H', e21: 'S = A·B + C·(A + B) = A·B + A·C + B·C (mayoría)',
  e22: 'L = a ⊕ b ⊕ c (también: 1 cuando hay un número impar de pulsadores)', e23: 'S = a·b·' + N('c') + ' (solo el 6 es par y ≥ 6 con 3 bits)',
  e24: 'S = a + b + c + d', e25: 'S = a ⊕ b ⊕ c ⊕ d', vivienda: 'S = (a + b)·c', primos: 'S = ' + N('a') + '·b + a·c'
};
BUILD.solucionario = function () {
  let h = '<div class="sol"><h2>Solucionario del profesor</h2><p class="lead">Acceso restringido. Contiene todas las soluciones de ejercicios, prácticas y evaluación.</p>';
  h += '<details class="acc" open><summary>Ejercicios 1 a 16 (respuestas)</summary><div class="body">';
  SECS.forEach(s => {
    h += '<h3>' + s.titulo + '</h3>';
    if (s.items) h += s.items.map(it => '<div class="item">' + it.q + ' → <b>' + esc(it.k === 'sel' ? it.o[it.a] : it.a) + '</b></div>').join('');
    if (s.circ) h += '<div class="grid2">' + s.circ.map(c => { const names = ['a', 'b', 'c', 'd'].slice(0, c.k); const rows = []; for (let i = 0; i < (1 << c.k); i++) { const b = []; for (let j = 0; j < c.k; j++) b.push((i >> (c.k - 1 - j)) & 1); rows.push({ bits: b, outs: [c.fn(b) ? 1 : 0] }); } return '<div class="mini"><div class="cap">' + (c.lbl || 'Circuito ' + c.n) + '</div>' + ttHTML({ ins: names, outs: ['S'], rows }) + '</div>'; }).join('') + '</div>';
    if (s.tabs) h += '<div class="grid2">' + s.tabs.map(t => '<div class="mini"><div class="cap">' + t.n + ')</div><span class="eqn">' + EXPRS[t.a].replace(/¬(\w)/g, (m, x) => N(x)) + '</span></div>').join('') + '</div>';
  });
  h += '<p class="small muted">Ejercicio 2, «cantidad de carga»: se considera digital porque la carga está cuantizada (múltiplos de la carga del electrón). Ejercicio 3: convenio habitual en lógica positiva, estado «activo/lleno/encendido/ganado» = 1.</p></div></details>';
  h += '<details class="acc"><summary>Ejercicio 17 · análisis de circuitos</summary><div class="body">';
  EX17.forEach(e => { const cc = buildCircuit(e.spec), o = cc.nodes.find(n => n.type === 'OUT'); h += '<div class="item"><b>Circuito ' + e.id + ')</b><div class="eqn">S = ' + exprHTML(cc, o) + '</div><div class="eqn">' + e.simp + '</div>' + staticCircuitHTML(e.spec) + '</div>'; });
  h += '</div></details>';
  h += '<details class="acc"><summary>Ejercicios 18 a 25, vivienda y primos (diseño)</summary><div class="body">';
  RETOS.filter(r => !/^(jardin|alarma)$/.test(r.id)).forEach(r => { h += retoSolHTML(r); });
  h += '</div></details>';
  h += '<details class="acc"><summary>Prácticas de Tinkercad</summary><div class="body">';
  PRACT.forEach(p => {
    const r = RETOS.find(x => x.id === p.retoId);
    h += retoSolHTML(r) + '<h4>Conexiones</h4><div class="scroll-x"><table class="plain"><thead><tr><th>Chip</th><th>Patilla</th><th>Conectar a</th></tr></thead><tbody>' + p.cableado.map(x => '<tr><td class="mono">' + x[0] + '</td><td>' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="small">Comprobación con el montaje: con ' + p.pruebas.map(q => esc(q.txt.replace(/\.$/, '')) + ' → LED ' + (r.fn(q.bits) ? '<b>encendido</b>' : '<b>apagado</b>')).join('; ') + '.</p>';
  });
  h += '</div></details>';
  h += '<details class="acc"><summary>Evaluación · clave de respuestas</summary><div class="body"><p class="small">Cada acierto vale 0,5 puntos (20 preguntas, nota sobre 10). Las preguntas sin responder no restan.</p>' + EVAL_QS.map((q, i) => '<div class="item"><span class="mono">' + (i + 1) + '.</span> ' + esc(q.q) + ' → <b>' + esc(evalAnswerText(q)) + '</b></div>').join('') + '</div></details></div>';
  $('#c-solucionario').innerHTML = h;
};
function retoSolHTML(r) {
  const can = canonical1(r.inputs, b => r.fn(b));
  const kk = r.inputs.length, outsK = retoTable(r).map(x => x.out), minsK = [];
  outsK.forEach((v, i) => { if (v) minsK.push(i); });
  const spK = simplify(kk, minsK), kmK = kmapHTML(r.inputs, outsK, spK, false);
  const spec = r.sol, c = buildCircuit(spec);
  return '<h3>' + esc(r.titulo) + '</h3><p class="small">' + esc(r.texto) + '</p><div class="cards"><div class="scroll-x">' + retoTableHTML(r) + '</div><div><p class="small muted" style="margin:0">Primera forma canónica</p><div class="eqn">F₁ = ' + can.html + '</div><p class="small muted" style="margin:8px 0 0">Función simplificada utilizada en el circuito</p><div class="eqn">' + (SIMP[r.id] || '') + '</div><p class="small muted" style="margin:8px 0 0">Función simplificada obtenida con el mapa de Karnaugh</p><div class="eqn">' + esc(r.out) + ' = ' + sopHTML(r.inputs, spK) + '</div></div><div><p class="small muted" style="margin:0 0 4px">Mapa de Karnaugh</p><div class="scroll-x">' + kmK.table + '</div>' + kmK.legend + '</div></div>' + staticCircuitHTML(spec) +
    (r.alt ? '<p class="small muted" style="margin-top:8px">Solución equivalente con menos puertas:</p>' + staticCircuitHTML(r.alt) : '');
}

/* ---------- EVALUACIÓN (código 02000) ---------- */
function getAttempts(key) {
  let m = {};
  try { m = JSON.parse(store.get('ccl-ed-attempts') || '{}') || {}; } catch (e) { m = {}; }
  const mem = S.memAttempts[key] || 0;
  return Math.max(m[key] || 0, mem);
}
function addAttempt(key) {
  let m = {};
  try { m = JSON.parse(store.get('ccl-ed-attempts') || '{}') || {}; } catch (e) { m = {}; }
  const n = Math.max(m[key] || 0, S.memAttempts[key] || 0) + 1;
  m[key] = n; S.memAttempts[key] = n;
  store.set('ccl-ed-attempts', JSON.stringify(m));
  return n;
}
const attKey = w => normName(w.n1) + '|' + normName(w.n2) + '|' + normName(w.g);
function evalView() {
  const el = $('#c-evaluacion'), E = S.ev;
  if (E.stage === 'form') {
    el.innerHTML = '<h2>Evaluación de electrónica digital</h2><p class="lead">20 preguntas. Cada acierto vale 0,5 puntos. Al entregar se genera la hoja de resultados en PDF con tu nota y el número de intento.</p>' +
      '<div class="card" style="max-width:560px"><h3>Datos del alumno</h3><div class="stack" style="margin-top:10px">' +
      '<label class="f">Nombre y apellidos (alumno 1)<input type="text" id="ev-n1" value="' + esc(E.who.n1) + '" autocomplete="off"></label>' +
      '<label class="f">Nombre y apellidos (alumno 2, si trabajáis en pareja)<input type="text" id="ev-n2" value="' + esc(E.who.n2) + '" autocomplete="off"></label>' +
      '<label class="f">Grupo<input type="text" id="ev-g" value="' + esc(E.who.g) + '" maxlength="12" style="width:10ch" autocomplete="off"></label>' +
      '<div id="ev-err" class="status bad" hidden role="alert"></div><div><button class="btn pri" type="button" data-act="ev-start">Empezar la prueba</button></div></div></div>';
    return;
  }
  if (E.stage === 'run') {
    let h = '<h2>Evaluación de electrónica digital</h2><p class="lead">' + esc(E.who.n1) + (E.who.n2 ? ' y ' + esc(E.who.n2) : '') + ' · Grupo ' + esc(E.who.g) + ' · Intento nº ' + E.attempt + '</p><div class="progress" style="margin-bottom:12px"><i id="ev-pg"></i></div>';
    EVAL_QS.forEach((q, i) => {
      h += '<div class="qcard"><div><span class="qn">' + (i + 1) + '.</span>' + esc(q.q) + '</div><div style="margin-top:8px">';
      if (q.t === 'mc') h += '<div class="opts">' + q.o.map((o, j) => '<label><input type="radio" name="eq' + i + '" value="' + j + '"' + (E.answers[i] === j ? ' checked' : '') + '><span>' + esc(o) + '</span></label>').join('') + '</div>';
      else h += '<input type="text" class="bin" name="eq' + i + '" inputmode="numeric" autocomplete="off" value="' + esc(E.answers[i] || '') + '" aria-label="Respuesta a la pregunta ' + (i + 1) + '">';
      h += '</div></div>';
    });
    h += '<div class="row" style="margin-top:12px"><button class="btn pri" type="button" data-act="ev-submit">Entregar</button><span class="muted small" id="ev-count"></span></div><div id="ev-confirm" class="status" hidden style="margin-top:10px"></div>';
    el.innerHTML = h;
    updEvCount();
    return;
  }
  const r = E.result;
  let h = '<h2>Hoja de resultados</h2><div class="card"><div class="sheet-meta"><div><b>Nombre 1</b>' + esc(r.who.n1) + '</div><div><b>Nombre 2</b>' + esc(r.who.n2 || '-') + '</div><div><b>Grupo</b>' + esc(r.who.g) + '</div><div><b>Fecha de entrega</b>' + esc(r.fecha) + '</div><div><b>Código de verificación</b><span class="mono">' + r.code + '</span></div><div><b>Intento</b>nº ' + r.attempt + '</div></div>' +
    '<div class="row" style="align-items:baseline;gap:20px"><div class="score">' + fmtNota(r.g.nota) + ' / 10</div><div><b>' + r.g.hits + ' acierto(s) de ' + r.g.total + ' preguntas</b><br><span class="muted small">' + r.g.items.filter(i => i.given !== null).length + ' contestadas · cada acierto vale 0,5 puntos</span></div></div>' +
    '<p class="small muted" style="margin-top:8px">' + (r.attempt === 1 ? 'Es el primer intento registrado en este equipo.' : 'Intentos anteriores registrados en este equipo para este alumno: ' + (r.attempt - 1) + '.') + '</p></div>' +
    '<div class="row" style="margin:14px 0"><button class="btn pri" type="button" data-act="ev-pdf">Descargar PDF</button><button class="btn" type="button" data-act="ev-new">Nuevo intento</button></div><div id="ev-pdfmsg" class="small" role="status"></div>';
  r.g.items.forEach(i => { h += '<div class="qcard ' + (i.given === null ? '' : i.ok ? 'ok' : 'bad') + '"><span class="qn">' + i.n + '.</span>' + esc(i.q) + '<div class="small" style="margin-top:4px"><b>' + (i.given === null ? 'Sin responder' : esc(i.given)) + '</b> · ' + (i.given === null ? '' : i.ok ? '<span style="color:var(--ok)">Correcto</span>' : '<span style="color:var(--bad)">Incorrecto</span>') + '</div></div>'; });
  el.innerHTML = h;
}
function readEvAnswers() {
  EVAL_QS.forEach((q, i) => {
    if (q.t === 'mc') { const c = $('input[name="eq' + i + '"]:checked'); if (c) S.ev.answers[i] = parseInt(c.value, 10); else delete S.ev.answers[i]; }
    else { const t = $('input[name="eq' + i + '"]'); if (t) { if (t.value.trim() !== '') S.ev.answers[i] = t.value.trim(); else delete S.ev.answers[i]; } }
  });
}
function updEvCount() {
  readEvAnswers();
  const n = Object.keys(S.ev.answers).length;
  const c = $('#ev-count'), p = $('#ev-pg');
  if (c) c.textContent = n + ' de ' + EVAL_QS.length + ' contestadas';
  if (p) p.style.width = (n * 100 / EVAL_QS.length) + '%';
}
BUILD.evaluacion = function () { evalView(); };
BUILD.show_evaluacion = function () { };

/* ---------- PDF ---------- */
function buildPDF(r) {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J) return null;
  const doc = new J({ unit: 'mm', format: 'a4' });
  const W = 210, M = 15, TW = W - 2 * M, ps = pdfSafe;
  const foot = ps('IES Comuneros de Castilla · Dpto. de Tecnología · ' + r.who.n1 + ' · ' + r.who.g + ' · intento ' + r.attempt + ' · ' + r.code);
  function head() {
    doc.setFillColor(16, 48, 46); doc.rect(0, 0, W, 28, 'F'); doc.setFillColor(255, 192, 0); doc.rect(0, 28, W, 1.6, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('IES Comuneros de Castilla', M, 13);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(ps('Departamento de Tecnología'), M, 20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(ps('Electrónica digital'), W - M, 13, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(ps('Laboratorio virtual · modo examen'), W - M, 20, { align: 'right' });
  }
  head();
  doc.setTextColor(16, 48, 46); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(ps('PRUEBA DE ELECTRÓNICA DIGITAL · HOJA DE RESULTADOS'), M, 42);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90, 100, 100);
  doc.text(ps('Señales, numeración binaria, álgebra de Boole, puertas lógicas y circuitos de las prácticas de Tinkercad'), M, 47.5);
  doc.setFillColor(238, 244, 242); doc.setDrawColor(190, 205, 200); doc.rect(M, 52, TW, 32, 'FD');
  doc.setTextColor(0, 0, 0); doc.setFontSize(10);
  function field(lbl, val, x, y) { doc.setFont('helvetica', 'bold'); doc.text(ps(lbl), x, y); const w = doc.getTextWidth(ps(lbl)); doc.setFont('helvetica', 'normal'); doc.text(ps(val), x + w + 1.5, y); }
  field('Nombre 1:', r.who.n1, M + 4, 59); field('Nombre 2:', r.who.n2 || '-', M + 4, 66); field('Código de verificación:', r.code, M + 4, 73);
  field('Grupo:', r.who.g, M + 105, 59); field('Fecha de entrega:', r.fecha, M + 105, 66);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(190, 40, 40); doc.text('INTENTO Nº ' + r.attempt, M + 105, 73);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90, 100, 100);
  doc.text(ps(r.attempt === 1 ? 'Es el primer intento registrado en este equipo.' : 'Intentos anteriores registrados en este equipo para este alumno: ' + (r.attempt - 1) + '.'), M + 4, 80.5);
  doc.setFillColor(255, 245, 214); doc.setDrawColor(200, 190, 150); doc.rect(M, 90, TW, 22, 'FD');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(16, 48, 46); doc.text('NOTA: ' + fmtNota(r.g.nota) + ' / 10', M + 4, 103);
  doc.setFontSize(10.5); doc.setTextColor(0, 0, 0);
  const cont = r.g.items.filter(i => i.given !== null).length;
  doc.text(r.g.hits + ' acierto(s) de ' + r.g.total + ' preguntas (' + cont + ' contestadas)', M + 70, 98.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90, 100, 100);
  doc.text(ps('Cada acierto vale 0,5 puntos. Las preguntas sin responder no restan.'), M + 70, 104.5);
  let y = 122;
  doc.setFillColor(222, 236, 233); doc.rect(M, y - 5, TW, 8, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(16, 48, 46);
  doc.text('Preguntas y respuestas', M + 3, y); y += 8;
  doc.setFontSize(9);
  r.g.items.forEach(i => {
    const ql = doc.splitTextToSize(ps(i.n + '. ' + i.q), 100);
    const al = doc.splitTextToSize(ps(i.given === null ? '-' : i.given), 48);
    const lines = Math.max(ql.length, al.length), hgt = lines * 4.2 + 3;
    if (y + hgt > 280) { doc.addPage(); head(); y = 42; }
    doc.setFont('helvetica', 'normal'); doc.setTextColor(0, 0, 0);
    doc.text(ql, M + 2, y); doc.setFont('helvetica', 'bold'); doc.text(al, M + 106, y);
    const st = i.given === null ? 'Sin responder' : i.ok ? 'Correcto' : 'Incorrecto';
    if (i.given === null) doc.setTextColor(120, 130, 130); else if (i.ok) doc.setTextColor(27, 127, 71); else doc.setTextColor(184, 50, 50);
    doc.text(st, W - M - 1, y, { align: 'right' });
    doc.setDrawColor(210, 220, 216); doc.line(M, y + hgt - 3, W - M, y + hgt - 3);
    y += hgt;
  });
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 130, 130);
    doc.setDrawColor(200, 210, 206); doc.line(M, 285, W - M, 285);
    doc.text(foot, M, 290); doc.text(ps('Página ' + p + ' de ' + pages), W - M, 290, { align: 'right' });
  }
  return doc;
}
async function downloadPDF() {
  const msg = $('#ev-pdfmsg'), r = S.ev.result;
  const doc = buildPDF(r);
  if (!doc) { msg.innerHTML = '<span class="status bad">No se ha podido cargar el generador de PDF. Comprueba la conexión y recarga la página.</span>'; return; }
  const blob = doc.output('blob');
  const safe = ('Evaluacion electronica digital ' + r.who.n1 + ' intento ' + r.attempt).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim() + '.pdf';
  let dl = null;
  try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
  if (!dl) {
    try { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = safe; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000); msg.innerHTML = '<span class="status ok">PDF generado: ' + esc(safe) + '</span>'; }
    catch (e) { msg.innerHTML = '<span class="status bad">No se pudo guardar el PDF. Prueba con otro navegador.</span>'; }
    return;
  }
  try {
    await dl.save({ filename: safe, data: blob });
    msg.innerHTML = '<span class="status ok">PDF guardado: ' + esc(safe) + '</span>';
  } catch (e) {
    msg.innerHTML = '<span class="status bad">' + (e && e.code === 'declined' ? 'Has cancelado la descarga. Pulsa de nuevo para guardar el PDF.' : 'No se pudo guardar el PDF (' + esc((e && e.code) || 'error') + ').') + '</span>';
  }
}

/* ---------- TECLADO DE ACCESO ---------- */
const PADCODES = { '1235': 'sol', '02000': 'eval' };
let padVal = '';
function padOpen() { padVal = ''; padDraw(); $('#padmsg').textContent = ''; $('#padovl').hidden = false; $('#padkeys button').focus(); }
function padClose() { $('#padovl').hidden = true; }
function padDraw() { $('#padd').textContent = padVal.split('').map(() => '•').join(''); }
function unlock(kind) {
  S.unlocked[kind] = true;
  const tab = $('#tabs a[data-r="' + (kind === 'sol' ? 'solucionario' : 'evaluacion') + '"]');
  tab.hidden = false;
  padClose();
  go(kind === 'sol' ? 'solucionario' : 'evaluacion');
}
function padEnter() {
  const k = PADCODES[padVal];
  if (k) { unlock(k); return; }
  $('#padmsg').textContent = 'Código incorrecto';
  const b = $('#padbox'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
  padVal = ''; padDraw();
}
function padInit() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '↵'];
  $('#padkeys').innerHTML = keys.map(k => '<button type="button" data-k="' + k + '" aria-label="' + (k === '⌫' ? 'Borrar' : k === '↵' ? 'Aceptar' : k) + '">' + k + '</button>').join('');
  $('#padkeys').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.getAttribute('data-k');
    if (k === '⌫') padVal = padVal.slice(0, -1); else if (k === '↵') { padEnter(); return; } else if (padVal.length < 6) padVal += k;
    padDraw(); $('#padmsg').textContent = '';
  });
  $('#padx').addEventListener('click', padClose);
  $('#keybtn').addEventListener('click', padOpen);
  $('#padovl').addEventListener('click', e => { if (e.target.id === 'padovl') padClose(); });
  document.addEventListener('keydown', e => {
    if ($('#padovl').hidden) return;
    if (e.key === 'Escape') { padClose(); return; }
    if (/^\d$/.test(e.key) && padVal.length < 6) { padVal += e.key; padDraw(); $('#padmsg').textContent = ''; }
    else if (e.key === 'Backspace') { padVal = padVal.slice(0, -1); padDraw(); }
    else if (e.key === 'Enter') { padEnter(); }
  });
}

/* ---------- eventos globales ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const a = t.getAttribute('data-act'), id = t.getAttribute('data-id');
  if (a === 'open-reto') loadReto(id, t.getAttribute('data-prep') === '1' || true);
  else if (a === 'reto-prep') prepReto();
  else if (a === 'reto-check') {
    const r = checkReto(S.circuit, S.reto), box = $('#reto-res');
    box.innerHTML = '<div class="status ' + (r.ok ? 'ok' : 'bad') + '">' + esc(r.msg) + '</div>';
    if (r.ok) { S.solved.add(S.reto.id); }
  }
  else if (a === 'del-node') delNode(S.sel);
  else if (a === 'del-wire') { S.circuit.wires = S.circuit.wires.filter(w => w.id !== S.selWire); S.selWire = null; labRender(); }
  else if (a === 'lab-clear') { setCircuit({ nodes: [], wires: [] }); }
  else if (a === 'open-spec') { const sec = SECS.find(x => x.id === t.getAttribute('data-sec')); setCircuit(buildCircuit(sec.circ[parseInt(t.getAttribute('data-i'), 10)].spec)); go('laboratorio'); }
  else if (a === 'ex-check') checkSection(id);
  else if (a === 'ex-clear') clearSection(id);
  else if (a === 'pq-check') checkPractQs(id);
  else if (a === 'ev-start') {
    const n1 = $('#ev-n1').value.trim(), n2 = $('#ev-n2').value.trim(), g = $('#ev-g').value.trim(), err = $('#ev-err');
    if (!n1 || !g) { err.hidden = false; err.textContent = 'Escribe tu nombre y tu grupo para empezar.'; return; }
    const who = { n1, n2, g };
    S.ev = { stage: 'run', who, answers: {}, result: null, attempt: getAttempts(attKey(who)) + 1 };
    evalView(); window.scrollTo(0, 0);
  }
  else if (a === 'ev-submit') {
    readEvAnswers();
    const cf = $('#ev-confirm'), n = Object.keys(S.ev.answers).length;
    if (cf.hidden) {
      cf.hidden = false;
      cf.innerHTML = 'Has contestado ' + n + ' de ' + EVAL_QS.length + ' preguntas. Al entregar se registra el intento y ya no podrás cambiar las respuestas. <div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-act="ev-confirm">Entregar ahora</button><button class="btn" type="button" data-act="ev-cancel">Seguir revisando</button></div>';
    }
  }
  else if (a === 'ev-cancel') { $('#ev-confirm').hidden = true; }
  else if (a === 'ev-confirm') {
    readEvAnswers();
    const who = S.ev.who, attempt = addAttempt(attKey(who)), g = gradeEval(S.ev.answers), fecha = fmtFecha(new Date());
    S.ev.result = { who, attempt, g, fecha, code: verifCode(who.n1, who.n2, who.g, fecha, attempt, g.hits) };
    S.ev.stage = 'done';
    evalView(); window.scrollTo(0, 0);
  }
  else if (a === 'ev-pdf') downloadPDF();
  else if (a === 'ev-new') { S.ev = { stage: 'form', who: S.ev.who, answers: {}, result: null }; evalView(); }
});
document.addEventListener('input', e => { if (e.target.name && /^eq\d+$/.test(e.target.name)) updEvCount(); });
document.addEventListener('change', e => { if (e.target.name && /^eq\d+$/.test(e.target.name)) updEvCount(); });

padInit();
route();

/* ---------- Visor de imágenes con zoom ---------- */
(function () {
  let ovl = null, img = null, scale = 1, base = 1, lastFocus = null;
  function build() {
    ovl = document.createElement('div');
    ovl.id = 'zoomovl'; ovl.hidden = true;
    ovl.setAttribute('role', 'dialog'); ovl.setAttribute('aria-modal', 'true'); ovl.setAttribute('aria-label', 'Imagen ampliada');
    ovl.innerHTML = '<div class="zbar"><span id="zcap"></span><span class="zbtns">' +
      '<button type="button" data-z="out" aria-label="Alejar">−</button>' +
      '<button type="button" data-z="in" aria-label="Acercar">+</button>' +
      '<button type="button" data-z="fit">Ajustar</button>' +
      '<button type="button" data-z="x">Cerrar ✕</button></span></div>' +
      '<div class="zstage" id="zstage"><img id="zimg" alt=""></div>' +
      '<div class="zhint">Pulsa la imagen para ampliar · rueda del ratón o botones + / − · arrastra para moverte · Esc para cerrar</div>';
    document.body.appendChild(ovl);
    img = ovl.querySelector('#zimg');
    ovl.addEventListener('click', e => {
      const z = e.target.closest('[data-z]');
      if (z) {
        const a = z.getAttribute('data-z');
        if (a === 'x') close(); else if (a === 'in') setScale(scale * 1.35); else if (a === 'out') setScale(scale / 1.35); else fit();
        return;
      }
      if (e.target.id === 'zstage') close();
    });
    img.addEventListener('click', e => { if (drag.moved) return; setScale(scale > base * 1.05 ? base : base * 2.5, e); });
    const st = ovl.querySelector('#zstage');
    st.addEventListener('wheel', e => { e.preventDefault(); setScale(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e); }, { passive: false });
    img.addEventListener('dragstart', e => e.preventDefault());
    st.addEventListener('pointerdown', e => {
      if (e.target !== img) return;
      drag.on = true; drag.moved = false; drag.x = e.clientX; drag.y = e.clientY; drag.sl = st.scrollLeft; drag.st = st.scrollTop;
    });
    window.addEventListener('pointermove', e => {
      if (!drag.on) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      st.scrollLeft = drag.sl - dx; st.scrollTop = drag.st - dy;
    });
    window.addEventListener('pointerup', () => { drag.on = false; setTimeout(() => { drag.moved = false; }, 0); });
  }
  const drag = { on: false, moved: false };
  function fit() {
    const st = ovl.querySelector('#zstage');
    const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
    base = Math.min((st.clientWidth - 24) / nw, (st.clientHeight - 24) / nh);
    if (!isFinite(base) || base <= 0) base = 1;
    base = Math.min(base, 3);
    scale = base; apply(); st.scrollLeft = 0; st.scrollTop = 0;
  }
  function apply() { img.style.width = Math.round((img.naturalWidth || 1) * scale) + 'px'; }
  function setScale(s, ev) {
    const st = ovl.querySelector('#zstage');
    s = Math.max(base * 0.5, Math.min(base * 8, s));
    const r = st.getBoundingClientRect();
    const px = ev && ev.clientX != null ? ev.clientX - r.left : st.clientWidth / 2;
    const py = ev && ev.clientY != null ? ev.clientY - r.top : st.clientHeight / 2;
    const k = s / scale, cx = st.scrollLeft + px, cy = st.scrollTop + py;
    scale = s; apply();
    st.scrollLeft = cx * k - px; st.scrollTop = cy * k - py;
  }
  function open(src, alt, cap) {
    if (!ovl) build();
    lastFocus = document.activeElement;
    ovl.querySelector('#zcap').textContent = cap || alt || '';
    img.alt = alt || '';
    ovl.hidden = false; document.body.style.overflow = 'hidden';
    img.onload = fit;
    img.removeAttribute('style'); img.src = src;
    if (img.complete && img.naturalWidth) fit();
    ovl.querySelector('[data-z="x"]').focus();
  }
  function close() {
    if (!ovl || ovl.hidden) return;
    ovl.hidden = true; document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('.fig img');
    if (!im) return;
    const fg = im.closest('figure'), fc = fg && fg.querySelector('figcaption');
    open(im.currentSrc || im.src, im.alt, fc ? fc.textContent : '');
  });
  document.addEventListener('keydown', e => {
    if (!ovl || ovl.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === '+' || e.key === '=') setScale(scale * 1.35);
    else if (e.key === '-') setScale(scale / 1.35);
    else if (e.key === '0') fit();
  });
  window.addEventListener('resize', () => { if (ovl && !ovl.hidden) fit(); });
  /* Las imágenes ampliables lo indican con el cursor y un aviso */
  const s = document.createElement('style');
  s.textContent = '.fig img{cursor:zoom-in}.fig{position:relative}' +
    '.fig:has(img)::after{content:"🔍 Pulsa para ampliar";display:block;font-size:.72rem;color:var(--muted);margin-top:2px}' +
    '#zoomovl{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:rgba(10,14,18,.92);color:#fff}' +
    '#zoomovl[hidden]{display:none}' +
    '#zoomovl .zbar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px max(16px,env(safe-area-inset-left,0px));padding-top:max(10px,env(safe-area-inset-top,0px));font-size:.85rem}' +
    '#zoomovl #zcap{flex:1 1 240px;min-width:0;opacity:.9}' +
    '#zoomovl .zbtns{display:flex;gap:6px;flex-wrap:wrap}' +
    '#zoomovl button{font:inherit;font-weight:600;padding:8px 14px;min-height:40px;border-radius:8px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;cursor:pointer}' +
    '#zoomovl button:hover{background:rgba(255,255,255,.25)}' +
    '#zoomovl .zstage{flex:1;min-height:0;overflow:auto;display:grid;place-items:center;touch-action:pan-x pan-y pinch-zoom}' +
    '#zoomovl #zimg{display:block;max-width:none;background:#fff;border-radius:6px;padding:0;border:0;cursor:zoom-in;margin:auto}' +
    '#zoomovl .zhint{padding:6px 16px calc(8px + env(safe-area-inset-bottom,0px));font-size:.75rem;opacity:.7;text-align:center}';
  document.head.appendChild(s);
})();
