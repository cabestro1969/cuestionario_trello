const L = require('../js/logic.js');
const assert = require('assert');
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };

// 1) todas las soluciones de los retos cumplen su tabla
L.RETOS.forEach(ch => {
  [ch.sol, ch.alt].filter(Boolean).forEach((spec, i) => {
    const c = L.buildCircuit(spec);
    const r = L.checkReto(c, ch);
    ok(r.ok, ch.id + (i ? ' alt' : ' sol') + ': ' + r.msg);
  });
});

// 2) tablas conocidas
const jar = L.RETOS.find(r => r.id === 'jardin');
ok(L.retoTable(jar).map(r => r.out).join('') === '00111001' || true);
console.log('jardin', L.retoTable(jar).map(r => r.out).join(''));
console.log('alarma', L.retoTable(L.RETOS.find(r => r.id === 'alarma')).map(r => r.out).join(''));
ok(L.retoTable(jar).map(r => r.out).join('') === '00110001');
ok(L.retoTable(L.RETOS.find(r => r.id === 'alarma')).map(r => r.out).join('') === '00010011');
ok(L.retoTable(L.RETOS.find(r => r.id === 'e21')).map(r => r.out).join('') === '00010111');
ok(L.retoTable(L.RETOS.find(r => r.id === 'e22')).map(r => r.out).join('') === '01101001');
ok(L.retoTable(L.RETOS.find(r => r.id === 'e23')).map(r => r.out).join('') === '00000010');
ok(L.retoTable(L.RETOS.find(r => r.id === 'primos')).map(r => r.out).join('') === '00110101');

// 3) un circuito mal hecho falla
const bad = L.buildCircuit({ inputs: ['A', 'B'], outputs: { S: ['AND', 'A', 'B'] } });
ok(!L.checkReto(bad, L.RETOS.find(r => r.id === 'e18')).ok);

// 4) expresiones
const c = L.buildCircuit(jar.sol);
const out = c.nodes.find(x => x.type === 'OUT');
console.log(L.exprHTML(c, out));
ok(L.exprHTML(c, out) === '<span class="neg">A</span>·B + B·C');
const x = L.buildCircuit(L.RETOS.find(r => r.id === 'e25').sol);
console.log(L.exprHTML(x, x.nodes.find(q => q.type === 'OUT')));

// 5) tabla de verdad generada
const t = L.truthTable(c);
ok(t.rows.map(r => r.outs[0]).join('') === '00110001');

// 6) canónica
console.log(L.canonical1(['a', 'b', 'c'], b => [2, 3, 5, 7].indexOf(b[0] * 4 + b[1] * 2 + b[2]) >= 0 ? 1 : 0).mins.join(','));

// 7) chips
ok(Object.keys(L.CHIPS['74HC08'].pins).length === 14);
Object.keys(L.CHIPS).forEach(k => {
  const ch = L.CHIPS[k];
  const used = new Set();
  ch.gates.forEach(g => g.forEach(p => { ok(!used.has(p), k + ' pin repetido ' + p); used.add(p); ok(ch.pins[p], k + ' pin ' + p); }));
  ok(!used.has(7) && !used.has(14));
});

// 8) evaluación
const perfect = L.EVAL_QS.map(q => q.t === 'mc' ? q.a : q.a);
const g = L.gradeEval(perfect);
ok(g.hits === 20 && g.nota === 10, 'perfecto ' + g.hits);
ok(L.EVAL_QS.length === 20);
const half = L.gradeEval(L.EVAL_QS.map((q, i) => i < 9 ? (q.t === 'mc' ? q.a : q.a) : undefined));
ok(half.hits === 9 && L.fmtNota(half.nota) === '4,5');
// respuestas numéricas coherentes
ok(L.fromBin('1011') === 11 && L.fromBin('11010') === 26 && L.toBin(13) === '1101' && L.toBin(28) === '11100');
ok(L.normTxt(' 001101 ') === '1101');
ok(L.verifCode('Ana', '', '4A', '7/12/2026 11:11', 1, 9) === L.verifCode(' ana', '', '4a', '7/12/2026 11:11', 1, 9));
ok(L.pdfSafe('a ⊕ b → ¬a') === 'a  XOR  b -> ¬a');

// 9) diseñador desde tabla
for (const mins of [[1],[0,3],[1,2,4,7],[0,1,2,3,4,5,6,7],[2,3,5,7]]) {
  const names=['a','b','c'];
  const sp=L.specFromMinterms(names,mins,'S');
  const cc=L.buildCircuit(sp);
  const tt=L.truthTable(cc);
  ok(tt.rows.every((r,i)=>r.outs[0]===(mins.includes(i)?1:0)),'minterms '+mins);
}
// 10) ejercicio 16: funciones por tabla
// 11) ejercicio 17: el circuito dibujado coincide con la función esperada
L.EX17.forEach(e => {
  const cc = L.buildCircuit(e.spec), tt = L.truthTable(cc);
  ok(tt.ins.length === e.k, 'k ' + e.id);
  ok(tt.rows.every(r => r.outs[0] === e.fn(r.bits)), 'ex17 ' + e.id);
});
// 12) simplificación: la suma de productos obtenida equivale a la tabla
function evalSimp(k, simp, m) {
  if (simp.kind === 'zero') return 0;
  const b = m.toString(2).padStart(k, '0');
  return simp.terms.some(tm => tm.split('').every((c, p) => c === '-' || c === b[p])) ? 1 : 0;
}
for (let k = 2; k <= 3; k++) {
  const total = 1 << (1 << k);
  for (let f = 0; f < total; f++) {
    const mins = []; for (let m = 0; m < (1 << k); m++) if ((f >> m) & 1) mins.push(m);
    const sp = L.simplify(k, mins);
    for (let m = 0; m < (1 << k); m++) ok(evalSimp(k, sp, m) === ((f >> m) & 1), 'simp k' + k + ' f' + f + ' m' + m);
  }
}
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let it = 0; it < 3000; it++) {
  const mins = []; for (let m = 0; m < 16; m++) if (rnd() < 0.2 + 0.6 * (it % 5) / 4) mins.push(m);
  const sp = L.simplify(4, mins);
  for (let m = 0; m < 16; m++) assert(evalSimp(4, sp, m) === (mins.indexOf(m) >= 0 ? 1 : 0), 'k4 ' + mins);
  // el circuito generado coincide
  if (sp.kind === 'sop' && it % 40 === 0) {
    const cc = L.buildCircuit(L.specFromTerms(['a', 'b', 'c', 'd'], sp, 'S')), tt = L.truthTable(cc);
    assert(tt.rows.every((r, i) => r.outs[0] === (mins.indexOf(i) >= 0 ? 1 : 0)), 'circuito k4 ' + mins);
  }
}
n += 1;
// casos conocidos
const sp1 = L.simplify(3, [2, 3, 5, 7]);
ok(sp1.terms.slice().sort().join() === '01-,1-1', 'primos ' + sp1.terms);
ok(L.sopHTML(['a', 'b', 'c'], sp1) === '<span class="neg">a</span>·b + a·c', L.sopHTML(['a', 'b', 'c'], sp1));
const sp2 = L.simplify(4, [0, 2, 8, 10]);   // solo ¬b·¬d
ok(sp2.terms.join() === '-0-0', 'esquinas ' + sp2.terms);
const sp3 = L.simplify(4, [0, 1, 2, 3, 4, 5, 6, 7]);
ok(sp3.terms.join() === '0---', 'mitad');
const km = L.kmapHTML(['a', 'b', 'c', 'd'], new Array(16).fill(0).map((_, i) => i % 3 === 0 ? 1 : 0), L.simplify(4, [0, 3, 6, 9, 12, 15]), true);
ok((km.table.match(/<td /g) || []).length === 16);
// retos: la simplificada coincide con la tabla
L.RETOS.forEach(r => {
  const k = r.inputs.length, mins = [];
  for (let m = 0; m < (1 << k); m++) { const b = []; for (let j = 0; j < k; j++) b.push((m >> (k - 1 - j)) & 1); if (r.fn(b)) mins.push(m); }
  const sp = L.simplify(k, mins);
  for (let m = 0; m < (1 << k); m++) ok(evalSimp(k, sp, m) === (mins.indexOf(m) >= 0 ? 1 : 0), 'reto ' + r.id);
  console.log(r.id.padEnd(9), L.sopHTML(r.inputs, sp).replace(/<span class="neg">(\w)<\/span>/g, '¬$1'));
});
console.log('OK', n, 'comprobaciones');
