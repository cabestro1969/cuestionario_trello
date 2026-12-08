/* ===================== LÓGICA PURA (sin DOM; se prueba en Node) ===================== */
const GATE_DEF = {
  NOT:  { es: 'NOT (NO)',   min: 1, max: 1, fn: v => !v[0] },
  AND:  { es: 'AND (Y)',    min: 2, max: 4, fn: v => v.every(Boolean) },
  OR:   { es: 'OR (O)',     min: 2, max: 4, fn: v => v.some(Boolean) },
  NAND: { es: 'NAND',       min: 2, max: 4, fn: v => !v.every(Boolean) },
  NOR:  { es: 'NOR',        min: 2, max: 4, fn: v => !v.some(Boolean) },
  XOR:  { es: 'XOR',        min: 2, max: 4, fn: v => v.filter(Boolean).length % 2 === 1 },
  XNOR: { es: 'XNOR',       min: 2, max: 4, fn: v => v.filter(Boolean).length % 2 === 0 }
};
const NEG_TYPES = new Set(['NOT', 'NAND', 'NOR', 'XNOR']);

function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
const neg = h => '<span class="neg">' + h + '</span>';

/* ---------- geometría de los componentes ---------- */
function gateCount(n) {
  if (n.type === 'IN') return 0;
  if (n.type === 'OUT' || n.type === 'NOT') return 1;
  return n.n;
}
function nodeSize(n) {
  if (n.type === 'IN') return { w: 60, h: 38 };
  if (n.type === 'OUT') return { w: 44, h: 44 };
  if (n.type === 'NOT') return { w: 60, h: 40 };
  return { w: NEG_TYPES.has(n.type) ? 74 : 64, h: n.n <= 2 ? 48 : 16 * n.n + 16 };
}
function inPinPos(n, i) {
  const h = nodeSize(n).h, c = gateCount(n);
  return { x: n.x, y: n.y + h * (i + 1) / (c + 1) };
}
function outPinPos(n) {
  const s = nodeSize(n);
  return { x: n.x + s.w, y: n.y + s.h / 2 };
}
function wirePath(a, b) {
  const dx = Math.max(30, Math.abs(b.x - a.x) / 2);
  return 'M' + a.x + ' ' + a.y + ' C' + (a.x + dx) + ' ' + a.y + ' ' + (b.x - dx) + ' ' + b.y + ' ' + b.x + ' ' + b.y;
}

/* ---------- evaluación del circuito ---------- */
function evaluate(c, ovr) {
  const byId = new Map(c.nodes.map(n => [n.id, n]));
  const src = new Map();
  c.wires.forEach(w => src.set(w.to + ':' + w.pin, w.from));
  const memo = new Map(), stack = new Set();
  let loop = false;
  function val(id) {
    if (memo.has(id)) return memo.get(id);
    const n = byId.get(id);
    if (!n) return false;
    if (n.type === 'IN') {
      const v = ovr && Object.prototype.hasOwnProperty.call(ovr, id) ? !!ovr[id] : !!n.value;
      memo.set(id, v);
      return v;
    }
    if (stack.has(id)) { loop = true; return false; }
    stack.add(id);
    const cnt = gateCount(n), ins = [];
    for (let i = 0; i < cnt; i++) {
      const f = src.get(id + ':' + i);
      ins.push(f ? val(f) : false);
    }
    stack.delete(id);
    const v = n.type === 'OUT' ? ins[0] : GATE_DEF[n.type].fn(ins);
    memo.set(id, v);
    return v;
  }
  c.nodes.forEach(n => val(n.id));
  return { val: id => !!memo.get(id), loop };
}

function truthTable(c) {
  const ins = c.nodes.filter(n => n.type === 'IN');
  const outs = c.nodes.filter(n => n.type === 'OUT');
  if (!ins.length || !outs.length || ins.length > 6) return null;
  const k = ins.length, rows = [];
  for (let i = 0; i < (1 << k); i++) {
    const bits = ins.map((_, j) => (i >> (k - 1 - j)) & 1);
    const ovr = {};
    ins.forEach((n, j) => { ovr[n.id] = !!bits[j]; });
    const ev = evaluate(c, ovr);
    rows.push({ bits, outs: outs.map(o => ev.val(o.id) ? 1 : 0) });
  }
  return { ins: ins.map(n => n.label || '?'), outs: outs.map(n => n.label || '?'), insIds: ins.map(n => n.id), outIds: outs.map(n => n.id), rows };
}

/* ---------- expresión booleana (HTML con barra superior para la negación) ---------- */
function exprHTML(c, outNode) {
  const byId = new Map(c.nodes.map(n => [n.id, n]));
  const src = new Map();
  c.wires.forEach(w => src.set(w.to + ':' + w.pin, w.from));
  function ex(id, seen) {
    const n = byId.get(id);
    if (!n) return { h: '?', p: 4 };
    if (n.type === 'IN') return { h: esc(n.label || '?'), p: 4 };
    if (seen.has(id)) return { h: '…', p: 4 };
    const s2 = new Set(seen); s2.add(id);
    const kids = [];
    for (let i = 0; i < gateCount(n); i++) {
      const f = src.get(id + ':' + i);
      kids.push(f ? ex(f, s2) : { h: '?', p: 4 });
    }
    if (n.type === 'OUT') return kids[0];
    if (n.type === 'NOT') return { h: neg(kids[0].h), p: 4 };
    const base = n.type === 'NAND' ? 'AND' : n.type === 'NOR' ? 'OR' : n.type === 'XNOR' ? 'XOR' : n.type;
    let h, p;
    if (base === 'AND') { h = kids.map(k => k.p <= 1 ? '(' + k.h + ')' : k.h).join('·'); p = 2; }
    else if (base === 'OR') { h = kids.map(k => k.p === 0 ? '(' + k.h + ')' : k.h).join(' + '); p = 1; }
    else { h = kids.map(k => k.p <= 1 ? '(' + k.h + ')' : k.h).join(' ⊕ '); p = 0; }
    if (base !== n.type) return { h: neg(h), p: 4 };
    return { h, p };
  }
  const f = src.get(outNode.id + ':0');
  return f ? ex(f, new Set()).h : '?';
}

/* ---------- construcción automática de circuitos a partir de una expresión ---------- */
function buildCircuit(spec) {
  let idc = 0;
  const nodes = [], wires = [];
  const mk = (type, o) => {
    const n = Object.assign({ id: 'n' + (++idc), type, x: 0, y: 0, n: 2, label: '', value: false }, o || {});
    nodes.push(n);
    return n;
  };
  const ins = {};
  spec.inputs.forEach(nm => { ins[nm] = mk('IN', { label: nm, n: 0 }); });
  const link = (a, b, pin) => wires.push({ id: 'w' + (wires.length + 1), from: a.id, to: b.id, pin });
  function make(e) {
    if (typeof e === 'string') {
      if (!ins[e]) throw new Error('Entrada desconocida: ' + e);
      return ins[e];
    }
    const kids = e.slice(1).map(make);
    const g = mk(e[0], { n: e[0] === 'NOT' ? 1 : kids.length });
    kids.forEach((k, i) => link(k, g, i));
    return g;
  }
  Object.keys(spec.outputs).forEach(nm => {
    const s = make(spec.outputs[nm]);
    const o = mk('OUT', { label: nm, n: 1 });
    link(s, o, 0);
  });
  const lvl = {};
  nodes.forEach(n => {
    if (n.type === 'IN') lvl[n.id] = 0;
    else lvl[n.id] = 1 + Math.max.apply(null, wires.filter(w => w.to === n.id).map(w => lvl[w.from]));
  });
  const cy = {};
  let k = 0;
  nodes.filter(n => n.type === 'IN').forEach(n => { cy[n.id] = 50 + k * 84; k++; });
  const maxL = Math.max.apply(null, Object.keys(lvl).map(i => lvl[i]));
  for (let L = 1; L <= maxL; L++) {
    const lv = nodes.filter(n => lvl[n.id] === L);
    lv.forEach(n => {
      const s = wires.filter(w => w.to === n.id).map(w => cy[w.from]);
      cy[n.id] = s.reduce((a, b) => a + b, 0) / s.length;
    });
    lv.sort((a, b) => cy[a.id] - cy[b.id]);
    for (let i = 1; i < lv.length; i++) {
      const need = cy[lv[i - 1].id] + (nodeSize(lv[i - 1]).h + nodeSize(lv[i]).h) / 2 + 18;
      if (cy[lv[i].id] < need) cy[lv[i].id] = need;
    }
  }
  nodes.forEach(n => {
    n.x = 30 + lvl[n.id] * 150;
    n.y = Math.round((cy[n.id] - nodeSize(n).h / 2) / 2) * 2;
  });
  const minY = Math.min.apply(null, nodes.map(n => n.y));
  if (minY < 20) nodes.forEach(n => { n.y += 20 - minY; });
  return { nodes, wires };
}

/* ---------- primera forma canónica ---------- */
function canonical1(names, fn) {
  const k = names.length, terms = [], mins = [];
  for (let i = 0; i < (1 << k); i++) {
    const bits = names.map((_, j) => (i >> (k - 1 - j)) & 1);
    if (fn(bits)) {
      mins.push(i);
      terms.push(names.map((nm, j) => bits[j] ? esc(nm) : neg(esc(nm))).join('·'));
    }
  }
  return { html: terms.length ? terms.join(' + ') : '0', mins };
}

/* ---------- retos del laboratorio (ejercicios de diseño, problemas resueltos y prácticas) ---------- */
const RETOS = [
  { id: 'jardin', titulo: 'Práctica · Iluminación del jardín',
    texto: 'Las luces del jardín se encienden de noche y/o cuando hay movimiento, pero solo si el sistema de seguridad está activo.',
    inputs: ['A', 'B', 'C'], desc: ['A = luz diurna (1 = día)', 'B = seguridad activada', 'C = sensor de movimiento'], out: 'Y',
    fn: b => (b[1] && (!b[0] || b[2])) ? 1 : 0,
    sol: { inputs: ['A', 'B', 'C'], outputs: { Y: ['OR', ['AND', ['NOT', 'A'], 'B'], ['AND', 'B', 'C']] } },
    alt: { inputs: ['A', 'B', 'C'], outputs: { Y: ['AND', 'B', ['OR', ['NOT', 'A'], 'C']] } } },
  { id: 'alarma', titulo: 'Práctica · Alarma de la vivienda',
    texto: 'La sirena suena si la alarma está armada (b) y se abre la puerta (a) o se rompe un cristal (c).',
    inputs: ['a', 'b', 'c'], desc: ['a = puerta abierta', 'b = alarma armada', 'c = rotura de cristal'], out: 'Y',
    fn: b => ((b[0] && b[1]) || (b[1] && b[2])) ? 1 : 0,
    sol: { inputs: ['a', 'b', 'c'], outputs: { Y: ['OR', ['AND', 'a', 'b'], ['AND', 'b', 'c']] } },
    alt: { inputs: ['a', 'b', 'c'], outputs: { Y: ['AND', 'b', ['OR', 'a', 'c']] } } },
  { id: 'e18', titulo: 'Ejercicio 18 · Puerta automática de un comercio',
    texto: 'La puerta se abre automáticamente cuando alguno de los dos sensores detecta a una persona.',
    inputs: ['A', 'B'], desc: ['A = sensor interior', 'B = sensor exterior'], out: 'S',
    fn: b => (b[0] || b[1]) ? 1 : 0,
    sol: { inputs: ['A', 'B'], outputs: { S: ['OR', 'A', 'B'] } } },
  { id: 'e19', titulo: 'Ejercicio 19 · Alarma por temperatura Y humedad',
    texto: 'La alarma suena cuando la temperatura y la humedad de una habitación son demasiado elevadas a la vez.',
    inputs: ['T', 'H'], desc: ['T = temperatura elevada', 'H = humedad elevada'], out: 'S',
    fn: b => (b[0] && b[1]) ? 1 : 0,
    sol: { inputs: ['T', 'H'], outputs: { S: ['AND', 'T', 'H'] } } },
  { id: 'e20', titulo: 'Ejercicio 20 · Alarma por temperatura O humedad',
    texto: 'La alarma suena cuando la temperatura y/o la humedad de una habitación son demasiado elevadas.',
    inputs: ['T', 'H'], desc: ['T = temperatura elevada', 'H = humedad elevada'], out: 'S',
    fn: b => (b[0] || b[1]) ? 1 : 0,
    sol: { inputs: ['T', 'H'], outputs: { S: ['OR', 'T', 'H'] } } },
  { id: 'e21', titulo: 'Ejercicio 21 · La televisión en casa',
    texto: 'Si los dos padres están de acuerdo, esa es la decisión. Solo si no están de acuerdo decide el hijo. S = 1 significa que se ve la tele.',
    inputs: ['A', 'B', 'C'], desc: ['A = madre', 'B = padre', 'C = hijo'], out: 'S',
    fn: b => (b[0] === b[1] ? b[0] : b[2]) ? 1 : 0,
    sol: { inputs: ['A', 'B', 'C'], outputs: { S: ['OR', ['AND', 'A', 'B'], ['AND', 'C', ['OR', 'A', 'B']]] } } },
  { id: 'e22', titulo: 'Ejercicio 22 · Tres pulsadores y una lámpara',
    texto: 'La lámpara se enciende cuando se pulsan los tres pulsadores a la vez o solo uno de ellos.',
    inputs: ['a', 'b', 'c'], desc: ['a, b, c = pulsadores'], out: 'L',
    fn: b => { const s = b[0] + b[1] + b[2]; return (s === 1 || s === 3) ? 1 : 0; },
    sol: { inputs: ['a', 'b', 'c'], outputs: { L: ['XOR', ['XOR', 'a', 'b'], 'c'] } } },
  { id: 'e23', titulo: 'Ejercicio 23 · Número par y mayor o igual que 6',
    texto: 'Tres entradas (a es el bit de más peso) y una salida que vale 1 cuando el número representado es par y mayor o igual que 6.',
    inputs: ['a', 'b', 'c'], desc: ['a = bit de peso 4', 'b = bit de peso 2', 'c = bit de peso 1'], out: 'S',
    fn: b => { const n = b[0] * 4 + b[1] * 2 + b[2]; return (n % 2 === 0 && n >= 6) ? 1 : 0; },
    sol: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', 'a', 'b', ['NOT', 'c']] } } },
  { id: 'e24', titulo: 'Ejercicio 24 · Puertas de un coche',
    texto: 'Al abrir cualquiera de las cuatro puertas del coche se enciende un LED de alarma.',
    inputs: ['a', 'b', 'c', 'd'], desc: ['a, b, c, d = puerta abierta'], out: 'S',
    fn: b => (b[0] || b[1] || b[2] || b[3]) ? 1 : 0,
    sol: { inputs: ['a', 'b', 'c', 'd'], outputs: { S: ['OR', 'a', 'b', 'c', 'd'] } } },
  { id: 'e25', titulo: 'Ejercicio 25 · Cuatro interruptores',
    texto: 'La luz de la habitación se enciende cuando el número de interruptores accionados es impar.',
    inputs: ['a', 'b', 'c', 'd'], desc: ['a, b, c, d = interruptores'], out: 'S',
    fn: b => ((b[0] + b[1] + b[2] + b[3]) % 2 === 1) ? 1 : 0,
    sol: { inputs: ['a', 'b', 'c', 'd'], outputs: { S: ['XOR', ['XOR', 'a', 'b'], ['XOR', 'c', 'd']] } } },
  { id: 'vivienda', titulo: 'Problema · Seguridad de una vivienda',
    texto: 'Dos sensores de ventana (a, b) y un interruptor de la alarma (c). Con el sistema activado, el timbre suena si se abre alguna ventana.',
    inputs: ['a', 'b', 'c'], desc: ['a, b = ventanas abiertas', 'c = interruptor activado'], out: 'S',
    fn: b => ((b[0] || b[1]) && b[2]) ? 1 : 0,
    sol: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['AND', ['NOT', 'a'], 'b', 'c'], ['AND', 'a', ['NOT', 'b'], 'c'], ['AND', 'a', 'b', 'c']] } },
    alt: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', ['OR', 'a', 'b'], 'c'] } } },
  { id: 'primos', titulo: 'Problema · ¿Es primo un número de 0 a 7?',
    texto: 'Tres entradas (a es el bit de más peso). La salida vale 1 cuando el número representado es primo (2, 3, 5 o 7).',
    inputs: ['a', 'b', 'c'], desc: ['a = bit de peso 4', 'b = bit de peso 2', 'c = bit de peso 1'], out: 'S',
    fn: b => ([2, 3, 5, 7].indexOf(b[0] * 4 + b[1] * 2 + b[2]) >= 0) ? 1 : 0,
    sol: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['AND', ['NOT', 'a'], 'b', ['NOT', 'c']], ['AND', ['NOT', 'a'], 'b', 'c'], ['AND', 'a', ['NOT', 'b'], 'c'], ['AND', 'a', 'b', 'c']] } },
    alt: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['AND', ['NOT', 'a'], 'b'], ['AND', 'a', 'c']] } } }
];

function retoTable(ch) {
  const k = ch.inputs.length, rows = [];
  for (let i = 0; i < (1 << k); i++) {
    const bits = ch.inputs.map((_, j) => (i >> (k - 1 - j)) & 1);
    rows.push({ bits, out: ch.fn(bits) });
  }
  return rows;
}

function checkReto(c, ch) {
  const ins = c.nodes.filter(n => n.type === 'IN');
  const outs = c.nodes.filter(n => n.type === 'OUT');
  if (ins.length !== ch.inputs.length) return { ok: false, msg: 'El reto tiene ' + ch.inputs.length + ' entradas y tu circuito tiene ' + ins.length + '.' };
  const out = outs.find(o => c.wires.some(w => w.to === o.id));
  if (!out) return { ok: false, msg: 'Conecta la salida (LED) a tu circuito.' };
  const k = ins.length, fails = [];
  let loop = false;
  for (let i = 0; i < (1 << k); i++) {
    const bits = ins.map((_, j) => (i >> (k - 1 - j)) & 1);
    const ovr = {};
    ins.forEach((n, j) => { ovr[n.id] = !!bits[j]; });
    const ev = evaluate(c, ovr);
    if (ev.loop) loop = true;
    const got = ev.val(out.id) ? 1 : 0, want = ch.fn(bits);
    if (got !== want) fails.push({ bits, got, want });
  }
  if (loop) return { ok: false, msg: 'Hay un bucle en el circuito (una salida vuelve a una entrada). Un circuito combinacional no puede tener bucles.' };
  if (fails.length) {
    const f = fails[0];
    return { ok: false, fails, msg: 'No coincide en ' + fails.length + ' de ' + (1 << k) + ' combinaciones. Por ejemplo, con ' + ch.inputs.map((nm, j) => nm + '=' + f.bits[j]).join(' ') + ' tu circuito da ' + f.got + ' y debería dar ' + f.want + '.' };
  }
  return { ok: true, msg: '¡Correcto! Tu circuito cumple las ' + (1 << k) + ' filas de la tabla de verdad.' };
}

/* ---------- circuitos integrados ---------- */
const PINS_QUAD = { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'VCC' };
const QUAD_GATES = [[1, 2, 3], [4, 5, 6], [9, 10, 8], [12, 13, 11]];
const CHIPS = {
  '74HC08': { gate: 'AND', desc: 'Cuatro puertas AND de 2 entradas', pins: PINS_QUAD, gates: QUAD_GATES },
  '74HC32': { gate: 'OR', desc: 'Cuatro puertas OR de 2 entradas', pins: PINS_QUAD, gates: QUAD_GATES },
  '74HC00': { gate: 'NAND', desc: 'Cuatro puertas NAND de 2 entradas', pins: PINS_QUAD, gates: QUAD_GATES },
  '74HC86': { gate: 'XOR', desc: 'Cuatro puertas XOR de 2 entradas', pins: PINS_QUAD, gates: QUAD_GATES },
  '74HC02': { gate: 'NOR', desc: 'Cuatro puertas NOR de 2 entradas',
    pins: { 1: '1Y', 2: '1A', 3: '1B', 4: '2Y', 5: '2A', 6: '2B', 7: 'GND', 8: '3A', 9: '3B', 10: '3Y', 11: '4A', 12: '4B', 13: '4Y', 14: 'VCC' },
    gates: [[2, 3, 1], [5, 6, 4], [8, 9, 10], [11, 12, 13]] },
  '74HC04': { gate: 'NOT', desc: 'Seis inversores (puertas NOT)',
    pins: { 1: '1A', 2: '1Y', 3: '2A', 4: '2Y', 5: '3A', 6: '3Y', 7: 'GND', 8: '4Y', 9: '4A', 10: '5Y', 11: '5A', 12: '6Y', 13: '6A', 14: 'VCC' },
    gates: [[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]] }
};

/* ---------- sistemas de numeración ---------- */
function toBin(n) { return n.toString(2); }
function isBin(s) { return /^[01]+$/.test(s); }
function fromBin(s) { return parseInt(s, 2); }
function divSteps(n) {
  const out = [];
  let q = n;
  if (q === 0) return [{ q: 0, r: 0, d: 0 }];
  while (q > 0) { out.push({ q, d: Math.floor(q / 2), r: q % 2 }); q = Math.floor(q / 2); }
  return out;
}

/* ---------- evaluación: banco de preguntas ---------- */
const EVAL_QS = [
  { t: 'mc', q: 'Una señal que puede tomar infinitos valores entre dos extremos es una señal…', o: ['digital', 'analógica', 'binaria', 'lógica'], a: 1 },
  { t: 'mc', q: '¿Cuál de estas magnitudes es digital?', o: ['La temperatura ambiente', 'Tu altura', 'El número de alumnos de una clase', 'La presión atmosférica'], a: 2 },
  { t: 'mc', q: 'En lógica positiva, el nivel alto de tensión representa el valor…', o: ['0', '1', 'Indeterminado', 'Negativo'], a: 1 },
  { t: 'txt', q: 'Pasa a decimal el número binario 1011.', a: '11' },
  { t: 'txt', q: 'Pasa a decimal el número binario 11010.', a: '26' },
  { t: 'txt', q: 'Pasa a binario el número decimal 13.', a: '1101' },
  { t: 'txt', q: 'Pasa a binario el número decimal 28.', a: '11100' },
  { t: 'mc', q: '¿Cuántas combinaciones distintas se pueden formar con 4 bits?', o: ['8', '15', '16', '32'], a: 2 },
  { t: 'mc', q: '¿Cuál es el mayor número decimal que se puede representar con 8 bits?', o: ['127', '255', '256', '128'], a: 1 },
  { t: 'mc', q: '¿Cuántas filas tiene la tabla de verdad de un circuito con 3 entradas?', o: ['3', '6', '8', '9'], a: 2 },
  { t: 'mc', q: 'La salida vale 1 solo si todas las entradas valen 1. ¿De qué puerta se trata?', o: ['OR', 'AND', 'NOR', 'NOT'], a: 1 },
  { t: 'mc', q: 'La salida vale 1 siempre que alguna entrada valga 1. ¿De qué puerta se trata?', o: ['AND', 'NAND', 'OR', 'NOT'], a: 2 },
  { t: 'mc', q: 'Una puerta NOT recibe un 1 en su entrada. ¿Qué valor tiene su salida?', o: ['0', '1', 'Depende del voltaje', 'No se puede saber'], a: 0 },
  { t: 'mc', q: 'Una puerta NAND recibe 1 y 1 en sus entradas. ¿Qué valor tiene su salida?', o: ['0', '1', '2', 'No se puede saber'], a: 0 },
  { t: 'mc', q: 'Una puerta NOR recibe 0 y 0 en sus entradas. ¿Qué valor tiene su salida?', o: ['0', '1', 'Depende de la alimentación', 'No se puede saber'], a: 1 },
  { t: 'mc', q: 'Una tabla de verdad tiene S = 1 únicamente cuando a = 1 y b = 0. ¿Qué función lógica es?', o: ['S = a · b', 'S = ¬a · b', 'S = a · ¬b', 'S = a + b'], a: 2 },
  { t: 'mc', q: 'Práctica del jardín, Y = ¬A·B + B·C. Es de noche (A=0), la seguridad está activada (B=1) y no hay movimiento (C=0). Las luces están…', o: ['Apagadas', 'Encendidas'], a: 1 },
  { t: 'mc', q: 'Práctica del jardín. Es de día (A=1), la seguridad está desactivada (B=0) y hay movimiento (C=1). Las luces están…', o: ['Encendidas', 'Apagadas'], a: 1 },
  { t: 'mc', q: 'Práctica de la alarma, Y = a·b + b·c. ¿Qué circuitos integrados necesitas para montarla con puertas de 2 entradas?', o: ['Solo un 74HC08', 'Un 74HC08 y un 74HC32', 'Un 74HC08, un 74HC32 y un 74HC04', 'Un 74HC04 y un 74HC32'], a: 1 },
  { t: 'mc', q: 'Práctica de la alarma. La puerta está abierta (a=1), la alarma desarmada (b=0) y hay rotura de cristal (c=1). La señal Y vale…', o: ['0: la sirena no suena', '1: la sirena suena', '1 solo si se rompe el cristal', 'Depende de la puerta'], a: 0 }
];
function normTxt(s) {
  s = String(s == null ? '' : s).replace(/\s+/g, '');
  return /^\d+$/.test(s) ? s.replace(/^0+(?=\d)/, '') : s.toLowerCase();
}
function evalAnswerText(q) { return q.t === 'mc' ? q.o[q.a] : q.a; }
function gradeEval(answers) {
  const items = EVAL_QS.map((q, i) => {
    const g = answers[i];
    const given = (g === undefined || g === null || g === '') ? null : (q.t === 'mc' ? q.o[g] : String(g).trim());
    const ok = given !== null && (q.t === 'mc' ? g === q.a : normTxt(g) === normTxt(q.a));
    return { n: i + 1, q: q.q, given, correct: evalAnswerText(q), ok };
  });
  const hits = items.filter(i => i.ok).length;
  return { items, hits, total: items.length, nota: hits * 10 / items.length };
}
function fmtNota(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
function fmtFecha(d) {
  const p = x => String(x).padStart(2, '0');
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function normName(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
function verifCode(n1, n2, grupo, fecha, intento, hits) {
  const s = ['ccl-edigital', normName(n1), normName(n2), normName(grupo), fecha, intento, hits].join('|');
  return fnv1a(s).toString(16).toUpperCase().padStart(8, '0');
}
function pdfSafe(s) {
  return String(s)
    .replace(/⊕/g, ' XOR ').replace(/→/g, '->').replace(/≥/g, '>=').replace(/≤/g, '<=')
    .replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ]/g, '');
}


/* ---------- circuito AND-OR a partir de minitérminos (diseñador desde tabla) ---------- */
function orTree(list) {
  if (list.length === 1) return list[0];
  if (list.length <= 4) return ['OR'].concat(list);
  const parts = [];
  for (let i = 0; i < list.length; i += 4) parts.push(orTree(list.slice(i, i + 4)));
  return orTree(parts);
}
function specFromMinterms(names, mins, outName) {
  const k = names.length;
  const terms = mins.map(m => {
    const lits = names.map((nm, j) => ((m >> (k - 1 - j)) & 1) ? nm : ['NOT', nm]);
    return lits.length === 1 ? lits[0] : ['AND'].concat(lits);
  });
  const o = {};
  o[outName || 'S'] = orTree(terms);
  return { inputs: names.slice(), outputs: o };
}

/* ---------- simplificación (Quine-McCluskey) y mapa de Karnaugh ---------- */
function primeImplicants(k, mins) {
  let cur = new Set(mins.map(m => m.toString(2).padStart(k, '0')));
  const primes = [];
  while (cur.size) {
    const arr = Array.from(cur), used = new Set(), next = new Set();
    for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
      const a = arr[i], b = arr[j];
      let diff = -1, ok = true;
      for (let p = 0; p < k; p++) {
        if (a[p] !== b[p]) { if (a[p] === '-' || b[p] === '-' || diff >= 0) { ok = false; break; } diff = p; }
      }
      if (ok && diff >= 0) { next.add(a.slice(0, diff) + '-' + a.slice(diff + 1)); used.add(a); used.add(b); }
    }
    arr.forEach(t => { if (!used.has(t)) primes.push(t); });
    cur = next;
  }
  return primes;
}
function termCovers(t, m, k) {
  const b = m.toString(2).padStart(k, '0');
  for (let p = 0; p < k; p++) if (t[p] !== '-' && t[p] !== b[p]) return false;
  return true;
}
function simplify(k, mins) {
  if (!mins.length) return { kind: 'zero', terms: [], covers: [] };
  if (mins.length === (1 << k)) return { kind: 'one', terms: ['-'.repeat(k)], covers: [mins.slice()] };
  const primes = primeImplicants(k, mins);
  const cov = primes.map(t => mins.filter(m => termCovers(t, m, k)));
  const n = primes.length;
  let best = null;
  for (let size = 1; size <= n && !best; size++) {
    let bestLits = Infinity;
    const idx = [];
    (function rec(start, left) {
      if (left === 0) {
        const covered = new Set();
        idx.forEach(i => cov[i].forEach(m => covered.add(m)));
        if (covered.size === mins.length) {
          const lits = idx.reduce((sum, i) => sum + primes[i].replace(/-/g, '').length, 0);
          if (lits < bestLits) { bestLits = lits; best = idx.slice(); }
        }
        return;
      }
      for (let i = start; i <= n - left; i++) { idx.push(i); rec(i + 1, left - 1); idx.pop(); }
    })(0, size);
  }
  best.sort((a, b) => cov[b].length - cov[a].length || a - b);
  return { kind: 'sop', terms: best.map(i => primes[i]), covers: best.map(i => cov[i]) };
}
function termHTML(names, t) {
  const l = [];
  for (let p = 0; p < t.length; p++) { if (t[p] === '1') l.push(esc(names[p])); else if (t[p] === '0') l.push(neg(esc(names[p]))); }
  return l.length ? l.join('·') : '1';
}
function sopHTML(names, simp) {
  if (simp.kind === 'zero') return '0';
  if (simp.kind === 'one') return '1';
  return simp.terms.map(t => termHTML(names, t)).join(' + ');
}
function specFromTerms(names, simp, outName) {
  const prods = simp.terms.map(t => {
    const lits = [];
    for (let p = 0; p < t.length; p++) { if (t[p] === '1') lits.push(names[p]); else if (t[p] === '0') lits.push(['NOT', names[p]]); }
    return lits.length === 1 ? lits[0] : ['AND'].concat(lits);
  });
  const o = {};
  o[outName || 'S'] = orTree(prods);
  return { inputs: names.slice(), outputs: o };
}
function kmapLayout(k) {
  if (k === 2) return { rowVars: [0], colVars: [1], rows: [0, 1], cols: [0, 1] };
  if (k === 3) return { rowVars: [0], colVars: [1, 2], rows: [0, 1], cols: [0, 1, 3, 2] };
  return { rowVars: [0, 1], colVars: [2, 3], rows: [0, 1, 3, 2], cols: [0, 1, 3, 2] };
}
const KCOLORS = ['rgba(217,142,0,.42)', 'rgba(11,140,130,.40)', 'rgba(200,60,60,.36)', 'rgba(90,122,170,.45)', 'rgba(60,160,90,.40)', 'rgba(150,90,200,.36)', 'rgba(200,120,160,.40)', 'rgba(120,120,120,.35)'];
function kmapHTML(names, outs, simp, clickable) {
  const k = names.length, lay = kmapLayout(k), cb = lay.colVars.length, rb = lay.rowVars.length;
  const groupsOf = m => { const g = []; if (simp && simp.kind === 'sop') simp.covers.forEach((c, i) => { if (c.indexOf(m) >= 0) g.push(i); }); return g; };
  const rl = lay.rowVars.map(v => esc(names[v])).join(''), cl = lay.colVars.map(v => esc(names[v])).join('');
  let h = '<table class="kmap"><thead><tr><th class="kc0"><span class="kd">' + cl + '</span><span class="kr">' + rl + '</span></th>' +
    lay.cols.map(c => '<th>' + c.toString(2).padStart(cb, '0') + '</th>').join('') + '</tr></thead><tbody>';
  lay.rows.forEach(r => {
    h += '<tr><th>' + r.toString(2).padStart(rb, '0') + '</th>';
    lay.cols.forEach(c => {
      const m = (r << cb) | c, g = groupsOf(m), v = outs[m] ? 1 : 0;
      let style = '';
      if (g.length === 1) style = 'background:' + KCOLORS[g[0] % KCOLORS.length];
      else if (g.length > 1) style = 'background:linear-gradient(135deg,' + g.map((x, i) => KCOLORS[x % KCOLORS.length] + ' ' + (i * 100 / g.length) + '% ' + ((i + 1) * 100 / g.length) + '%').join(',') + ')';
      h += '<td class="kv' + v + '" style="' + style + '"' + (clickable ? ' data-ds="' + m + '" role="button" tabindex="0" aria-label="Celda ' + m + ', valor ' + v + '"' : '') + '><b>' + v + '</b><i>' + m + '</i>' + (g.length ? '<u>' + g.map(x => x + 1).join(',') + '</u>' : '') + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  let lg = '';
  if (simp && simp.kind === 'sop') {
    lg = '<ul class="klegend">' + simp.terms.map((t, i) => '<li><span class="ksw" style="background:' + KCOLORS[i % KCOLORS.length] + '"></span><b>Grupo ' + (i + 1) + '</b> · ' + simp.covers[i].length + ' celda(s) (' + simp.covers[i].map(m => 'm' + m).join(', ') + ') → <span class="mono">' + termHTML(names, t) + '</span></li>').join('') + '</ul>';
  }
  return { table: h, legend: lg };
}
/* ---------- circuitos para analizar (ejercicio 17): esquema, función y solución ---------- */
const EX17 = [
  { id: 'a', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', ['AND', 'a', 'b'], 'c'] } }, fn: b => (b[0] && b[1] && b[2]) ? 1 : 0, simp: 'S = a·b·c' },
  { id: 'b', k: 4, spec: { inputs: ['a', 'b', 'c', 'd'], outputs: { S: ['OR', ['OR', ['OR', 'a', 'b'], 'c'], 'd'] } }, fn: b => (b[0] || b[1] || b[2] || b[3]) ? 1 : 0, simp: 'S = a + b + c + d' },
  { id: 'c', k: 4, spec: { inputs: ['a', 'b', 'c', 'd'], outputs: { S: ['AND', ['AND', 'a', 'b'], ['AND', 'c', 'd']] } }, fn: b => (b[0] && b[1] && b[2] && b[3]) ? 1 : 0, simp: 'S = a·b·c·d' },
  { id: 'd', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['NAND', 'a', 'b'], 'c'] } }, fn: b => (!(b[0] && b[1]) || b[2]) ? 1 : 0, simp: 'S = ' + neg('a·b') + ' + c = ' + neg('a') + ' + ' + neg('b') + ' + c' },
  { id: 'e', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', ['NOR', 'a', 'b', 'c'], 'c'] } }, fn: () => 0, simp: 'S = ' + neg('a+b+c') + '·c = 0 (la salida vale siempre 0: si c = 1 la NOR da 0)' },
  { id: 'f', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['NOR', ['AND', ['NOT', 'a'], 'b', 'c'], 'c'] } }, fn: b => b[2] ? 0 : 1, simp: 'S = ' + neg(neg('a') + '·b·c + c') + ' = ' + neg('c') + ' (por absorción: ' + neg('a') + '·b·c + c = c)' },
  { id: 'g', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['OR', 'a', 'b', 'c'], ['OR', 'a', 'b']] } }, fn: b => (b[0] || b[1] || b[2]) ? 1 : 0, simp: 'S = (a + b + c) + (a + b) = a + b + c' },
  { id: 'h', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', ['OR', 'a', 'b', 'c'], ['NOT', ['OR', 'a', 'b']]] } }, fn: b => (!b[0] && !b[1] && b[2]) ? 1 : 0, simp: 'S = (a + b + c)·' + neg('a+b') + ' = ' + neg('a') + '·' + neg('b') + '·c' },
  { id: 'i', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', 'a', ['OR', ['AND', 'a', ['NOT', 'b']], 'c']] } }, fn: b => (b[0] && ((b[0] && !b[1]) || b[2])) ? 1 : 0, simp: 'S = a·(a·' + neg('b') + ' + c) = a·' + neg('b') + ' + a·c' },
  { id: 'j', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['OR', ['AND', ['NOT', 'a'], 'b', ['NOT', 'c']], ['NOT', ['OR', 'a', 'b']]] } }, fn: b => ((!b[0] && b[1] && !b[2]) || (!b[0] && !b[1])) ? 1 : 0, simp: 'S = ' + neg('a') + '·b·' + neg('c') + ' + ' + neg('a+b') + ' = ' + neg('a') + '·b·' + neg('c') + ' + ' + neg('a') + '·' + neg('b') + ' = ' + neg('a') + '·(' + neg('b') + ' + ' + neg('c') + ')' },
  { id: 'k', k: 3, spec: { inputs: ['a', 'b', 'c'], outputs: { S: ['AND', ['NOR', 'a', ['OR', 'a', 'b']], ['AND', 'b', 'c']] } }, fn: () => 0, simp: 'S = ' + neg('a+(a+b)') + '·(b·c) = ' + neg('a') + '·' + neg('b') + '·b·c = 0 (la salida vale siempre 0)' }
];

if (typeof module !== 'undefined') {
  module.exports = { primeImplicants, simplify, sopHTML, termHTML, specFromTerms, kmapHTML, kmapLayout, EX17, specFromMinterms, GATE_DEF, evaluate, truthTable, exprHTML, buildCircuit, canonical1, RETOS, retoTable, checkReto, CHIPS, divSteps, toBin, fromBin, EVAL_QS, gradeEval, normTxt, verifCode, fmtNota, fmtFecha, pdfSafe, nodeSize, inPinPos, outPinPos };
}
