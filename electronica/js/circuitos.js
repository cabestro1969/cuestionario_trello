/* IES Comuneros de Castilla - Departamento de Tecnología
   Definición de los 12 circuitos del laboratorio virtual (netlist, parámetros, instrumentos, retos). */
(function (g) {
  'use strict';
  var VT = 0.025852;
  function fR(v) { function r(n) { return String(+n.toPrecision(3)); } var s = v >= 1e6 ? r(v / 1e6) + ' MΩ' : v >= 1000 ? r(v / 1000) + ' kΩ' : r(v) + ' Ω'; return s.replace('.', ','); }
  function ro(list) { return list.map(function (v) { return [v, fR(v)]; }); }
  function fC(u) { return u + ' µF'; }
  function co(list) { return list.map(function (u) { return [u * 1e-6, fC(u)]; }); }
  var LEDS = [[2.0, 'Rojo (2,0 V)'], [2.1, 'Amarillo (2,1 V)'], [2.4, 'Verde (2,4 V)'], [3.0, 'Azul (3,0 V)'], [3.4, 'Blanco (3,4 V)']];
  function led(id, a, b, vf, burned) {
    if (burned) return { t: 'R', id: id, a: a, b: b, r: 1e9 };
    return { t: 'D', id: id, a: a, b: b, is: 0.02 * Math.exp(-vf / (2 * VT)), n: 2 };
  }
  var DIO = { si: { is: 1e-14, n: 1 }, ge: { is: 9e-9, n: 1 } };
  function dio(id, a, b, tipo) { var d = DIO[tipo || 'si']; return { t: 'D', id: id, a: a, b: b, is: d.is, n: d.n }; }
  function R(id, a, b, r) { return { t: 'R', id: id, a: a, b: b, r: r }; }
  function V(id, a, b, f) { return { t: 'V', id: id, a: a, b: b, f: typeof f === 'function' ? f : function () { return f; } }; }
  function Q(id, c, b, e, bf) { return { t: 'Q', id: id, nc: c, nb: b, ne: e, bf: bf || 200 }; }
  function sw(id, a, b, closed) { return R(id, a, b, closed ? 0.05 : 1e9); }
  function region(s, q, nb, nc, ne) {
    var vbe = s.vd(nb, ne), vce = s.vd(nc, ne), ib = s.i(q + '.b');
    if (vbe < 0.55 || ib < 5e-7) return 'corte'; if (vce < 0.35) return 'saturación'; return 'activa';
  }
  function ledState(i, burned) { if (burned) return 'fundido'; var m = Math.abs(i) * 1000; return m < 0.2 ? 'apagado' : m < 2 ? 'muy tenue' : m < 25 ? 'encendido' : 'muy brillante (¡riesgo!)'; }
  function nf(v, d) { return v.toFixed(d === undefined ? 2 : d).replace('.', ','); }
  function fmtI(a) { var m = Math.abs(a); if (m < 5e-10) return '0 nA'; return m < 1e-6 ? nf(a * 1e9, 0) + ' nA' : m < 1e-3 ? nf(a * 1e6, 1) + ' µA' : m < 1 ? nf(a * 1e3, 2) + ' mA' : nf(a, 3) + ' A'; }
  function fmtV(v) { var m = Math.abs(v); return m < 1 ? nf(v * 1000, 0) + ' mV' : nf(v, 2) + ' V'; }
  function fmtT(t) { return nf(t, 2) + ' s'; }
  function ldrR(luz) { return 1e6 * Math.pow(150 / 1e6, luz / 100); }
  var STATIC = { dt: 0.01, stat: true };

  var C = {};

  C.divisor = Object.assign({
    id: 'divisor', titulo: 'Divisor de tensión con tres resistencias', practica: 'P01 · EAP1', sim: 'Tinkercad',
    desc: 'Tres resistencias en serie reparten la tensión de la pila. Mide con el polímetro y comprueba la fórmula V<sub>Rn</sub> = Vcc·Rn/(R1+R2+R3).',
    nodes: { A: 'Positivo de la pila', B: 'Unión R1–R2', C: 'Unión R2–R3', '0': 'Masa (0 V)' },
    params: [
      { id: 'vcc', label: 'Tensión de la pila', type: 'range', min: 1, max: 12, step: 0.5, value: 9, unit: 'V' },
      { id: 'r1', label: 'R1', type: 'select', value: 3300, opts: ro([1000, 2200, 3300, 4700, 10000]) },
      { id: 'r2', label: 'R2', type: 'select', value: 3900, opts: ro([1000, 2200, 3900, 4700, 10000]) },
      { id: 'r3', label: 'R3', type: 'select', value: 4700, opts: ro([1000, 2200, 3300, 4700, 10000]) }],
    build: function (p) { return { nodes: ['A', 'B', 'C'], els: [V('V1', 'A', '0', p.vcc), R('R1', 'A', 'B', p.r1), R('R2', 'B', 'C', p.r2), R('R3', 'C', '0', p.r3)] }; },
    probes: [{ id: 'r1', label: 'Tensión en R1 (A–B)', p: 'A', n: 'B' }, { id: 'r2', label: 'Tensión en R2 (B–C)', p: 'B', n: 'C' }, { id: 'r3', label: 'Tensión en R3 (C–0)', p: 'C', n: '0' }, { id: 'tot', label: 'Pila (A–0)', p: 'A', n: '0' }],
    scope: ['tot', 'r2'], meters: [{ id: 'R1', label: 'Corriente del circuito (R1)' }, { id: 'R2', label: 'Corriente en R2' }, { id: 'R3', label: 'Corriente en R3' }],
    readouts: function (s, p) { var rt = p.r1 + p.r2 + p.r3; return [['I (serie)', fmtI(s.i('R1'))], ['V en R1', fmtV(s.vd('A', 'B'))], ['V en R2', fmtV(s.vd('B', 'C'))], ['V en R3', fmtV(s.vd('C'))], ['V R2 teórica', fmtV(p.vcc * p.r2 / rt)]]; },
    explain: function (s, p) { var rt = p.r1 + p.r2 + p.r3; return ['Resistencia total = R1+R2+R3 = ' + fR(rt) + '. Intensidad I = Vcc/Rt = ' + fmtI(p.vcc / rt) + ' (la misma en las tres).', 'Cada resistencia toma una parte proporcional: V(R2) = Vcc·R2/Rt = ' + fmtV(p.vcc * p.r2 / rt) + '. La suma de las tres tensiones es la de la pila.']; },
    retos: [{ t: 'Con 9 V y las resistencias de la práctica (3k3, 3k9, 4k7), mide la tensión en R2 y comprueba que ≈ 2,95 V.', ok: function (s, p) { return p.vcc === 9 && p.r1 === 3300 && p.r2 === 3900 && p.r3 === 4700 && Math.abs(s.vd('B', 'C') - 2.95) < 0.03; } },
      { t: 'Ajusta la pila para que R2 tenga justo 2 V (±0,1 V).', ok: function (s) { return Math.abs(s.vd('B', 'C') - 2) < 0.1; } },
      { t: 'Elige R1, R2 y R3 iguales (p. ej. 4k7): ¿qué fracción de Vcc toma cada una? Compruébalo.', ok: function (s, p) { return p.r1 === p.r2 && p.r2 === p.r3 && Math.abs(s.vd('B', 'C') - p.vcc / 3) < 0.02; } }]
  }, STATIC);

  C.led = Object.assign({
    id: 'led', titulo: 'LED con resistencia limitadora', practica: 'P02', sim: 'Crocodile',
    desc: 'Un LED necesita una resistencia en serie: R = (Vcc − V<sub>LED</sub>)/I<sub>LED</sub>. Prueba valores y comprueba qué pasa si falta.',
    nodes: { A: 'Positivo de la pila', B: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'vcc', label: 'Tensión de la pila', type: 'range', min: 1, max: 12, step: 0.5, value: 9, unit: 'V' },
      { id: 'r', label: 'Resistencia R', type: 'select', value: 390, opts: [[0.01, 'Sin resistencia (0 Ω)']].concat(ro([100, 220, 330, 390, 470, 1000, 10000])) },
      { id: 'vf', label: 'Color del LED', type: 'select', value: 2.0, opts: LEDS },
      { id: 'nuevo', label: 'Sustituir LED fundido', type: 'action', run: function (p, x) { x.burned = false; } }],
    build: function (p, x) { return { nodes: ['A', 'B'], els: [V('V1', 'A', '0', p.vcc), R('R', 'A', 'B', p.r), led('D1', 'B', '0', p.vf, x.burned)] }; },
    post: function (s, p, x) { if (!x.burned && Math.abs(s.i('D1')) > 0.05) { x.burned = true; return true; } return false; },
    probes: [{ id: 'r', label: 'Tensión en R (A–B)', p: 'A', n: 'B' }, { id: 'led', label: 'Tensión en el LED (B–0)', p: 'B', n: '0' }],
    scope: ['r', 'led'], meters: [{ id: 'R', label: 'Corriente por el LED (R)' }],
    readouts: function (s, p, x) { return [['I del LED', fmtI(s.i('R'))], ['V en R', fmtV(s.vd('A', 'B'))], ['V en el LED', fmtV(s.vd('B'))], ['Estado', ledState(s.i('R'), x.burned)], ['R recomendada', fR(Math.round(Math.max(p.vcc - p.vf, 0) / 0.02))]]; },
    explain: function (s, p, x) {
      var out = ['R = (Vcc − V<sub>LED</sub>)/I = (' + nf(p.vcc, 1) + ' − ' + nf(p.vf, 1) + ')/0,02 A = ' + fR(Math.round(Math.max(p.vcc - p.vf, 0) / 0.02)) + ' → elige el valor normalizado inmediatamente superior.'];
      if (x.burned) out.push('¡El LED se ha fundido! Superó los ~50 mA. Pulsa «Sustituir LED fundido».'); else if (Math.abs(s.i('R')) > 0.025) out.push('Atención: más de 25 mA; el LED trabaja por encima de lo recomendado.'); return out;
    },
    retos: [{ t: 'Enciende el LED rojo con 9 V sin pasarte de 25 mA (entre 12 y 25 mA).', ok: function (s, p, x) { return p.vf === 2.0 && p.vcc === 9 && !x.burned && s.i('R') > 0.012 && s.i('R') < 0.025; } },
      { t: 'LED verde con pila de 4,5 V: elige la resistencia (la del boletín sale 105 Ω → usa 100 Ω) y comprueba I ≈ 20 mA.', ok: function (s, p, x) { return p.vf === 2.4 && p.vcc === 4.5 && !x.burned && Math.abs(s.i('R') - 0.02) < 0.004; } },
      { t: 'Quita la resistencia (0 Ω) y observa qué le ocurre al LED.', ok: function (s, p, x) { return !!x.burned; } }]
  }, STATIC);

  C.diodo = Object.assign({
    id: 'diodo', titulo: 'El diodo: polarización y curva I-V', practica: 'P03', sim: 'Crocodile',
    desc: 'Aplica tensión directa e inversa a un diodo (con R en serie) y descubre la tensión umbral. Usa el barrido para dibujar la curva característica.',
    nodes: { A: 'Fuente variable', B: 'Unión R1–diodo', '0': 'Masa' },
    params: [
      { id: 'vf', label: 'Tensión de la fuente', type: 'range', min: -6, max: 6, step: 0.1, value: 3, unit: 'V' },
      { id: 'pol', label: 'Posición del diodo', type: 'select', value: 'directo', opts: [['directo', 'Polarización directa'], ['inverso', 'Polarización inversa (girado)']] },
      { id: 'tipo', label: 'Tipo de diodo', type: 'select', value: 'si', opts: [['si', 'Silicio (1N4007)'], ['ge', 'Germanio']] },
      { id: 'r', label: 'Resistencia R1', type: 'select', value: 1000, opts: ro([100, 470, 1000, 10000]) }],
    build: function (p) { return { nodes: ['A', 'B'], els: [V('V1', 'A', '0', p.vf), R('R1', 'A', 'B', p.r), p.pol === 'directo' ? dio('D1', 'B', '0', p.tipo) : dio('D1', '0', 'B', p.tipo)] }; },
    probes: [{ id: 'd', label: 'Tensión en el diodo (B–0)', p: 'B', n: '0' }, { id: 'r', label: 'Tensión en R1 (A–B)', p: 'A', n: 'B' }, { id: 'f', label: 'Fuente (A–0)', p: 'A', n: '0' }],
    scope: ['f', 'd'], meters: [{ id: 'R1', label: 'Corriente del circuito (R1)' }],
    sweep: { param: 'vf', from: -5, to: 5, step: 0.5, cols: [['Vfuente (V)', function (s, p) { return p.vf; }], ['V diodo (V)', function (s) { return s.vd('B'); }], ['I (mA)', function (s) { return s.i('R1') * 1000; }]], plot: { x: 1, y: 2, xl: 'V diodo (V)', yl: 'I (mA)', title: 'Curva característica I-V' } },
    readouts: function (s, p) { return [['V diodo', fmtV(s.vd('B'))], ['I', fmtI(s.i('R1'))], ['V en R1', fmtV(s.vd('A', 'B'))], ['Estado', Math.abs(s.i('R1')) > 1e-5 ? 'conduce' : 'no conduce']]; },
    explain: function (s, p) { var c = Math.abs(s.i('R1')) > 1e-5; return [c ? 'El diodo conduce: la caída en sus bornes es casi constante (≈0,6–0,7 V en silicio, ≈0,2–0,3 V en germanio) y el resto de la tensión cae en R1.' : 'El diodo no conduce (polarización inversa o tensión por debajo de la umbral): actúa como interruptor abierto, I ≈ 0 y toda la tensión cae en el diodo.', 'I = (Vf − V<sub>diodo</sub>)/R1 cuando conduce.']; },
    retos: [{ t: 'Con silicio y 5 V directos mide la tensión del diodo (≈0,7 V) y calcula la corriente.', ok: function (s, p) { return p.tipo === 'si' && p.pol === 'directo' && p.vf >= 4.5 && s.vd('B') > 0.55 && s.vd('B') < 0.8; } },
      { t: 'Gira el diodo (polarización inversa) con Vf = 5 V y comprueba que I ≈ 0.', ok: function (s, p) { return p.pol === 'inverso' && p.vf >= 4 && Math.abs(s.i('R1')) < 1e-6; } },
      { t: 'Cambia a germanio con 5 V y comprueba que la tensión umbral es menor (≈0,3 V).', ok: function (s, p) { return p.tipo === 'ge' && p.pol === 'directo' && p.vf >= 4 && s.vd('B') > 0.2 && s.vd('B') < 0.45; } }]
  }, STATIC);

  C.mediaonda = {
    id: 'mediaonda', titulo: 'Rectificador de media onda', practica: 'P04', sim: 'Crocodile',
    desc: 'Un diodo deja pasar solo un semiciclo de la señal alterna. Observa en el osciloscopio la entrada (A) y la salida (B).',
    nodes: { A: 'Salida del generador', B: 'Cátodo del diodo / carga', '0': 'Masa' },
    params: [
      { id: 'vp', label: 'Amplitud del generador', type: 'range', min: 1, max: 15, step: 1, value: 10, unit: 'V' },
      { id: 'f', label: 'Frecuencia', type: 'select', value: 1000, opts: [[50, '50 Hz'], [100, '100 Hz'], [500, '500 Hz'], [1000, '1000 Hz'], [2000, '2000 Hz']] },
      { id: 'rl', label: 'Resistencia de carga RL', type: 'select', value: 1000, opts: ro([220, 470, 1000, 4700, 10000]) },
      { id: 'tipo', label: 'Tipo de diodo', type: 'select', value: 'si', opts: [['si', 'Silicio (1N4007)'], ['ge', 'Germanio']] }],
    build: function (p) { return { nodes: ['A', 'B'], els: [V('G', 'A', '0', function (t) { return p.vp * Math.sin(2 * Math.PI * p.f * t); }), dio('D1', 'A', 'B', p.tipo), R('RL', 'B', '0', p.rl)] }; },
    dt: function (p) { return 1 / (p.f * 200); }, period: function (p) { return 1 / p.f; }, speed: 0.1, speeds: [0.01, 0.05, 0.1, 0.5, 1],
    probes: [{ id: 'ent', label: 'Entrada (A–0)', p: 'A', n: '0' }, { id: 'sal', label: 'Salida (B–0)', p: 'B', n: '0' }, { id: 'vd', label: 'Diodo (A–B)', p: 'A', n: 'B' }],
    scope: ['ent', 'sal'], autoT: function (p) { return 2 / p.f / 10; },
    meters: [{ id: 'RL', label: 'Corriente por la carga (RL)' }],
    readouts: function (s, p, x, h) { return [['Vsal pico', fmtV(h.max('sal'))], ['Vsal media (cc)', fmtV(h.mean('sal'))], ['Vent pico', fmtV(p.vp)], ['Pico teórico', fmtV(Math.max(0, p.vp - (p.tipo === 'si' ? 0.65 : 0.3)))]]; },
    explain: function (s, p) { return ['Durante el semiciclo positivo el diodo conduce y la salida sigue a la entrada, restando la caída del diodo (≈0,65 V). En el semiciclo negativo el diodo corta y la salida es 0 V.', 'El valor medio de la salida es ≈ Vpico/π: la señal ya es «continua pulsante», aunque con muchos huecos.']; },
    retos: [{ t: 'Con 10 V y 1000 Hz comprueba en el osciloscopio que la salida pico ≈ 9,3–9,4 V.', ok: function (s, p, x, h) { return p.vp === 10 && p.tipo === 'si' && Math.abs(h.max('sal') - 9.35) < 0.2; } },
      { t: 'Cambia a germanio: ¿la salida pico sube o baja? ¿Por qué?', ok: function (s, p, x, h) { return p.tipo === 'ge' && h.max('sal') > p.vp - 0.5; } },
      { t: 'Baja la amplitud a 1 V con silicio: ¿qué pasa con la salida? (tensión umbral)', ok: function (s, p, x, h) { return p.vp <= 1 && p.tipo === 'si' && h.max('sal') < 0.45; } }]
  };

  C.puente = {
    id: 'puente', titulo: 'Puente de diodos con filtro', practica: 'P05', sim: 'Crocodile',
    desc: 'Cuatro diodos rectifican la onda completa; el condensador filtra y reduce el rizado. Activa y desactiva el condensador y compara en el osciloscopio.',
    nodes: { A: 'Terminal 1 del generador', B: 'Terminal 2 del generador', P: 'Salida positiva', '0': 'Salida negativa / masa' },
    params: [
      { id: 'vp', label: 'Amplitud del generador', type: 'range', min: 5, max: 20, step: 1, value: 15, unit: 'V' },
      { id: 'filtro', label: 'Condensador de filtro', type: 'select', value: 'con', opts: [['sin', 'Sin condensador'], ['con', 'Con condensador']] },
      { id: 'c', label: 'Capacidad C', type: 'select', value: 50e-6, opts: co([10, 22, 50, 100, 470]) },
      { id: 'rl', label: 'Carga RL', type: 'select', value: 1000, opts: ro([220, 470, 1000, 2200]) }],
    build: function (p) {
      var el = [V('G', 'A', 'B', function (t) { return p.vp * Math.sin(2 * Math.PI * 50 * t); }), dio('D1', 'A', 'P'), dio('D2', 'B', 'P'), dio('D3', '0', 'A'), dio('D4', '0', 'B'), R('RL', 'P', '0', p.rl)];
      if (p.filtro === 'con') el.push({ t: 'C', id: 'C1', a: 'P', b: '0', cap: p.c });
      return { nodes: ['A', 'B', 'P'], els: el };
    },
    dt: 1e-4, period: 0.02, speed: 0.2, speeds: [0.02, 0.1, 0.2, 0.5, 1],
    probes: [{ id: 'ent', label: 'Entrada (A–B)', p: 'A', n: 'B' }, { id: 'sal', label: 'Salida (P–0)', p: 'P', n: '0' }],
    scope: ['ent', 'sal'], autoT: function () { return 0.005; },
    meters: [{ id: 'RL', label: 'Corriente por la carga (RL)' }],
    readouts: function (s, p, x, h) { var pk = h.max('sal'), mn = h.min('sal'); return [['Vsal máx', fmtV(pk)], ['Vsal mín', fmtV(mn)], ['Rizado (pico a pico)', fmtV(pk - mn)], ['Vsal media', fmtV(h.mean('sal'))]]; },
    explain: function (s, p) { return ['Sin condensador la salida son «jorobas» que llegan a 0 V; la frecuencia del rizado es 100 Hz (el doble que la red).', 'Con condensador este se carga en los picos y se descarga en los valles a través de RL. A mayor C (o mayor RL) menor rizado: ΔV ≈ I/(2·f·C).']; },
    retos: [{ t: 'Observa la salida sin condensador y anota su valor mínimo (0 V).', ok: function (s, p, x, h) { return p.filtro === 'sin' && h.min('sal') < 0.05 && h.max('sal') > 5; } },
      { t: 'Con C = 50 µF y RL = 1 kΩ mide el rizado pico a pico.', ok: function (s, p, x, h) { return p.filtro === 'con' && p.c === 50e-6 && p.rl === 1000 && h.max('sal') - h.min('sal') > 0.3 && h.max('sal') - h.min('sal') < 8; } },
      { t: 'Consigue un rizado menor de 1 V cambiando C o RL.', ok: function (s, p, x, h) { return p.filtro === 'con' && h.n() > 150 && h.max('sal') - h.min('sal') < 1 && h.max('sal') > 8; } }]
  };

  C.rc = {
    id: 'rc', titulo: 'Carga y descarga del condensador', practica: 'P06', sim: 'Crocodile',
    desc: 'Mueve el conmutador para cargar o descargar el condensador a través de R. Comprueba que a t = τ = R·C la tensión es el 63 %.',
    nodes: { A: 'Positivo de la pila', S: 'Punto común del conmutador', X: 'Condensador (+)', '0': 'Masa' },
    params: [
      { id: 'vcc', label: 'Tensión de la pila', type: 'range', min: 3, max: 12, step: 1, value: 9, unit: 'V' },
      { id: 'r', label: 'Resistencia R', type: 'select', value: 10000, opts: ro([1000, 4700, 10000, 22000, 100000]) },
      { id: 'c', label: 'Condensador C', type: 'select', value: 200e-6, opts: co([47, 100, 150, 200, 470, 1000]) },
      { id: 'pos', label: 'Conmutador', type: 'select', value: 'abierto', opts: [['carga', 'CARGA (a la pila)'], ['descarga', 'DESCARGA (a masa)'], ['abierto', 'Abierto']] },
      { id: 'vaciar', label: 'Descargar del todo (reiniciar)', type: 'action', run: function (p, x, sim) { sim.resetStates(); x.t63 = null; x.t37 = null; } }],
    build: function (p) { return { nodes: ['A', 'S', 'X'], els: [V('V1', 'A', '0', p.vcc), sw('SWa', 'A', 'S', p.pos === 'carga'), sw('SWb', 'S', '0', p.pos === 'descarga'), R('R', 'S', 'X', p.r), { t: 'C', id: 'C1', a: 'X', b: '0', cap: p.c }] }; },
    sw: function (p) { return { SWa: p.pos === 'carga', SWb: p.pos === 'descarga' }; },
    dt: 0.005, speed: 5, speeds: [1, 2, 5, 10, 20],
    probes: [{ id: 'vc', label: 'Condensador (X–0)', p: 'X', n: '0' }, { id: 'vr', label: 'Resistencia (S–X)', p: 'S', n: 'X' }, { id: 'vs', label: 'Conmutador (S–0)', p: 'S', n: '0' }],
    scope: ['vc', 'vr'], tdiv: 1,
    meters: [{ id: 'R', label: 'Corriente por R' }],
    post: function (s, p, x, h, dt) {
      var vc = s.vd('X');
      if (x.lastPos !== p.pos) { x.lastPos = p.pos; x.t0 = s.t; x.t63 = null; x.t37 = null; x.vstart = vc; }
      if (p.pos === 'carga' && x.t63 == null && vc >= x.vstart + 0.632 * (p.vcc - x.vstart)) x.t63 = s.t - x.t0;
      if (p.pos === 'descarga' && x.t37 == null && vc <= x.vstart * 0.368) x.t37 = s.t - x.t0;
      return false;
    },
    readouts: function (s, p, x) { var tau = p.r * p.c; return [['V condensador', fmtV(s.vd('X'))], ['% de Vcc', nf(100 * s.vd('X') / p.vcc, 0) + ' %'], ['I', fmtI(s.i('R'))], ['τ = R·C', fmtT(tau)], ['5τ (carga total)', fmtT(5 * tau)], ['t al 63 % (carga)', x.t63 != null ? fmtT(x.t63) : '—'], ['t al 37 % (descarga)', x.t37 != null ? fmtT(x.t37) : '—']]; },
    explain: function (s, p) { var tau = p.r * p.c; return ['τ = R·C = ' + fR(p.r) + ' · ' + (p.c * 1e6) + ' µF = ' + fmtT(tau) + '. En t = τ el condensador alcanza el 63 % de Vcc; en 5τ (' + fmtT(5 * tau) + ') se considera cargado (99 %).', 'La corriente es máxima al principio (Vcc/R) y tiende a cero: el condensador cargado se comporta como un circuito abierto en continua.']; },
    retos: [{ t: 'Pon el conmutador en CARGA y comprueba que el tiempo al 63 % coincide con τ (±10 %).', ok: function (s, p, x) { return x.t63 != null && Math.abs(x.t63 - p.r * p.c) / (p.r * p.c) < 0.1; } },
      { t: 'Descarga el condensador y comprueba que al 37 % también pasa τ.', ok: function (s, p, x) { return x.t37 != null && Math.abs(x.t37 - p.r * p.c) / (p.r * p.c) < 0.1; } },
      { t: 'Cambia R a 4,7 kΩ y C a 100 µF (boletín EAN8, ej. 5): ¿cuánto tarda en cargarse (5τ = 2,35 s)?', ok: function (s, p, x) { return p.r === 4700 && p.c === 100e-6 && x.t63 != null; } }]
  };

  C.transistor = Object.assign({
    id: 'transistor', titulo: 'Transistor NPN: interruptor y ganancia', practica: 'P07 · P08 (EAP6, EAN1)', sim: 'Tinkercad',
    desc: 'Una pequeña corriente de base controla una corriente mucho mayor de colector: I<sub>C</sub> = β·I<sub>B</sub>. Varía Vbb y observa corte, zona activa y saturación.',
    nodes: { A: 'Fuente Vbb (+)', B: 'Base', C: 'Colector', D: 'Fuente Vcc (+)', L: 'Ánodo del LED', '0': 'Masa / emisor' },
    params: [
      { id: 'vbb', label: 'Tensión de base Vbb', type: 'range', min: 0, max: 9, step: 0.05, value: 2, unit: 'V' },
      { id: 'vcc', label: 'Tensión de colector Vcc', type: 'range', min: 3, max: 12, step: 1, value: 9, unit: 'V' },
      { id: 'rb', label: 'Resistencia de base Rb', type: 'select', value: 30000, opts: ro([2000, 10000, 30000, 100000]) },
      { id: 'beta', label: 'Ganancia β (hFE) del transistor', type: 'range', min: 50, max: 500, step: 10, value: 200, unit: '' },
      { id: 'puls', label: 'Pulsador', type: 'select', value: 1, opts: [[1, 'Cerrado (pulsado)'], [0, 'Abierto']] }],
    build: function (p, x) {
      return { nodes: ['A', 'S', 'B', 'C', 'D', 'L'], els: [V('Vbb', 'A', '0', p.vbb), sw('SW1', 'A', 'S', p.puls === 1), R('Rb', 'S', 'B', p.rb), V('Vcc', 'D', '0', p.vcc), R('Rc', 'D', 'L', 470), led('D1', 'L', 'C', 2.0, false), Q('Q1', 'C', 'B', '0', p.beta)] };
    },
    sw: function (p) { return { SW1: p.puls === 1 }; },
    probes: [{ id: 'vce', label: 'V colector-emisor (C–0)', p: 'C', n: '0' }, { id: 'vbe', label: 'V base-emisor (B–0)', p: 'B', n: '0' }, { id: 'rb', label: 'Tensión en Rb (A–B)', p: 'A', n: 'B' }, { id: 'rc', label: 'Tensión en Rc (D–L)', p: 'D', n: 'L' }],
    scope: ['vce', 'vbe'], meters: [{ id: 'Rb', label: 'Ib – corriente de base' }, { id: 'Rc', label: 'Ic – corriente de colector' }, { id: 'Vbb', label: 'Corriente de la fuente Vbb' }, { id: 'Vcc', label: 'Corriente de la fuente Vcc' }],
    sweep: { param: 'vbb', from: 0, to: 2, step: 0.2, cols: [['Vbb (V)', function (s, p) { return p.vbb; }], ['Ib (µA)', function (s) { return s.i('Rb') * 1e6; }], ['Ic (mA)', function (s) { return s.i('Rc') * 1e3; }], ['Vce (V)', function (s) { return s.vd('C'); }], ['β = Ic/Ib', function (s) { var ib = s.i('Rb'); return ib > 2e-8 ? s.i('Rc') / ib : NaN; }]], plot: { x: 1, y: 2, xl: 'Ib (µA)', yl: 'Ic (mA)', title: 'Ic frente a Ib' } },
    readouts: function (s, p) { var ib = s.i('Rb'), ic = s.i('Rc'); return [['Estado', region(s, 'Q1', 'B', 'C', '0')], ['Vbe', fmtV(s.vd('B'))], ['Ib', fmtI(ib)], ['Ic', fmtI(ic)], ['Vce', fmtV(s.vd('C'))], ['β = Ic/Ib', ib > 2e-8 ? nf(ic / ib, 0) : '—'], ['LED', ledState(ic)]]; },
    explain: function (s, p) {
      var r = region(s, 'Q1', 'B', 'C', '0'), icmax = (p.vcc - 2.0 - 0.2) / 470, ibmin = icmax / p.beta;
      var t = { corte: 'CORTE: Vbe < 0,6 V → Ib ≈ 0 → Ic ≈ 0. El transistor es un interruptor abierto y el LED no luce.', activa: 'ZONA ACTIVA: Ic = β·Ib. El transistor amplifica; Vce toma un valor intermedio.', saturación: 'SATURACIÓN: Ib es mayor que Ic(máx)/β, Vce ≈ 0,2 V. Interruptor cerrado: Ic queda limitada por Rc y el LED, no por β.' }[r];
      return [t, 'Con este colector, Ic máxima ≈ (Vcc − V<sub>LED</sub> − 0,2)/470 Ω = ' + fmtI(icmax) + '. Para saturar hace falta Ib > ' + fmtI(ibmin) + '.', 'Ib = (Vbb − 0,65)/Rb = ' + fmtI(Math.max(0, (p.vbb - 0.65) / p.rb)) + ' (cálculo teórico).'];
    },
    retos: [{ t: 'Pon Vbb = 0 V y comprueba que no hay corriente (corte).', ok: function (s, p) { return p.vbb === 0 && p.puls === 1 && s.i('Rc') < 1e-6; } },
      { t: 'Encuentra una Vbb en ZONA ACTIVA y calcula β = Ic/Ib (debe salir ≈ la β que has fijado).', ok: function (s, p) { return region(s, 'Q1', 'B', 'C', '0') === 'activa' && s.i('Rb') > 5e-6 && Math.abs(s.i('Rc') / s.i('Rb') - p.beta) / p.beta < 0.2; } },
      { t: 'Lleva el transistor a SATURACIÓN (Vce < 0,3 V) y fíjate en el LED.', ok: function (s) { return region(s, 'Q1', 'B', 'C', '0') === 'saturación'; } },
      { t: 'Abre el pulsador: ¿qué pasa con Ib, Ic y Vce?', ok: function (s, p) { return p.puls === 0 && p.vbb > 1 && s.i('Rc') < 1e-6; } }]
  }, { dt: 0.01, stat: true });

  C.darlington = Object.assign({
    id: 'darlington', titulo: 'El par Darlington', practica: 'P09 (EAN2)', sim: 'Tinkercad',
    desc: 'Dos transistores en cascada: la ganancia total es aproximadamente el producto de las dos, β ≈ β1·β2. Se necesita una corriente de base diminuta.',
    nodes: { A: 'Positivo de la pila', B: 'Base de Q1', C: 'Emisor Q1 / base Q2', K: 'Colectores (comunes)', L: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'vcc', label: 'Tensión de la pila', type: 'range', min: 3, max: 12, step: 1, value: 9, unit: 'V' },
      { id: 'rb', label: 'Resistencia de base Rb', type: 'select', value: 1e6, opts: ro([100000, 470000, 1000000, 2200000, 4700000, 10000000, 22000000]) },
      { id: 'r2', label: 'R2 (base de Q2 a masa)', type: 'select', value: 22000, opts: ro([4700, 22000, 100000]) },
      { id: 'b1', label: 'β de Q1', type: 'range', min: 50, max: 400, step: 10, value: 200, unit: '' },
      { id: 'b2', label: 'β de Q2', type: 'range', min: 50, max: 400, step: 10, value: 200, unit: '' }],
    build: function (p) { return { nodes: ['A', 'B', 'C', 'K', 'L'], els: [V('V1', 'A', '0', p.vcc), R('Rb', 'A', 'B', p.rb), Q('Q1', 'K', 'B', 'C', p.b1), Q('Q2', 'K', 'C', '0', p.b2), R('R2', 'C', '0', p.r2), R('Rc', 'A', 'L', 470), led('D1', 'L', 'K', 2.0, false)] }; },
    probes: [{ id: 'vce2', label: 'Vce de Q2 (K–0)', p: 'K', n: '0' }, { id: 'vbe1', label: 'Vbe de Q1 (B–C)', p: 'B', n: 'C' }, { id: 'vbe2', label: 'Vbe de Q2 (C–0)', p: 'C', n: '0' }, { id: 'vb', label: 'Base de Q1 (B–0)', p: 'B', n: '0' }],
    scope: ['vce2', 'vb'], meters: [{ id: 'Rb', label: 'Ib1 – base de Q1' }, { id: 'Q1.c', label: 'Ic1 – colector de Q1' }, { id: 'Q2.b', label: 'Ib2 – base de Q2' }, { id: 'Q2.c', label: 'Ic2 – colector de Q2' }, { id: 'Rc', label: 'Corriente total de la carga' }],
    readouts: function (s) { var ib1 = s.i('Rb'), ic1 = s.i('Q1.c'), ib2 = s.i('Q2.b'), ic2 = s.i('Q2.c'); function q(a, b) { return b > 1e-9 ? nf(a / b, 0) : '—'; } return [['Ib1', fmtI(ib1)], ['Ic1', fmtI(ic1)], ['Ib2', fmtI(ib2)], ['Ic2', fmtI(ic2)], ['β1 = Ic1/Ib1', q(ic1, ib1)], ['β2 = Ic2/Ib2', q(ic2, ib2)], ['β total = Ic2/Ib1', q(ic2, ib1)], ['β1·β2', q(ic1 * ic2, ib1 * ib2)], ['Vce2', fmtV(s.vd('K'))]]; },
    explain: function (s, p) { var sat = s.vd('K') < 0.9; return ['El emisor de Q1 alimenta la base de Q2: Ic2 ≈ β2·(β1·Ib1). Con una Ib1 de microamperios se controla el LED.', sat ? 'Aquí los transistores se acercan a SATURACIÓN (la carga limita Ic2 a ≈ ' + fmtI((p.vcc - 2.2) / 470) + '), por eso las β que mides salen mucho menores que las teóricas. Para verlos en zona activa hace falta una Ib1 diminuta: prueba Rb ≥ 10 MΩ.' : 'Los dos transistores están en zona activa: mide y compara β total con β1·β2.', 'Ojo: Vbe total ≈ 1,3 V (dos uniones).'];
    },
    retos: [{ t: 'Con Rb = 1 MΩ mide las cuatro corrientes y calcula β1, β2 y la ganancia total.', ok: function (s, p) { return p.rb === 1e6 && s.i('Rb') > 1e-6; } },
      { t: 'Aumenta Rb a 2,2 MΩ: ¿sigue encendido el LED? ¿Qué ha pasado con Ib1? (Con 1 MΩ la carga limita la corriente: los transistores saturan).', ok: function (s, p) { return p.rb === 2.2e6 && s.i('Rb') > 0; } },
      { t: 'Sácalos de la saturación subiendo Rb (≥ 10 MΩ): Vce2 > 1 V con el LED aún visible (Ic2 > 1 mA). Compara entonces β total con β1·β2.', ok: function (s) { return s.vd('K') > 1 && s.i('Q2.c') > 0.001; } }]
  }, { dt: 0.01, stat: true });

  C.temporizador = {
    id: 'temporizador', titulo: 'Temporizador con condensador y transistor', practica: 'P10 (EAN3)', sim: 'Tinkercad',
    desc: 'Al pulsar, el condensador se carga y mantiene el transistor conduciendo. Al soltar, se descarga a través de Rb y el LED sigue encendido un tiempo.',
    nodes: { A: 'Positivo de la pila', X: 'Condensador (+)', B: 'Base', C: 'Colector', L: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'rb', label: 'Resistencia de base Rb', type: 'select', value: 1800, opts: ro([470, 1800, 4700, 10000, 22000]) },
      { id: 'c', label: 'Condensador C', type: 'select', value: 150e-6, opts: co([47, 100, 150, 470, 1000]) },
      { id: 'carga', label: 'Carga', type: 'select', value: 'led', opts: [['led', 'LED + 330 Ω'], ['lamp', 'Bombilla (luz de escalera)']] },
      { id: 'puls', label: 'Pulsador', type: 'hold', value: 0, label2: 'Mantener pulsado', brief: 0.5 },
      { id: 'vaciar', label: 'Descargar el condensador', type: 'action', run: function (p, x, sim) { sim.resetStates(); x.tRel = null; x.tOff = null; } }],
    build: function (p) {
      var el = [V('V1', 'A', '0', 9), sw('SW1', 'A', 'X', p.puls === 1), { t: 'C', id: 'C1', a: 'X', b: '0', cap: p.c }, R('Rb', 'X', 'B', p.rb), Q('Q1', 'C', 'B', '0', 200)];
      if (p.carga === 'led') { el.push(R('Rl', 'A', 'L', 330), led('D1', 'L', 'C', 2.0, false)); } else { el.push(R('Rl', 'A', 'L', 1e-3), R('Lamp', 'L', 'C', 60)); }
      return { nodes: ['A', 'X', 'B', 'C', 'L'], els: el };
    },
    sw: function (p) { return { SW1: p.puls === 1 }; },
    dt: 0.005, speed: 2, speeds: [1, 2, 5, 10, 20],
    probes: [{ id: 'vc', label: 'Condensador (X–0)', p: 'X', n: '0' }, { id: 'vb', label: 'Base (B–0)', p: 'B', n: '0' }, { id: 'vce', label: 'Colector (C–0)', p: 'C', n: '0' }],
    scope: ['vc', 'vb'], tdiv: 1,
    meters: [{ id: 'Rb', label: 'Ib – corriente de base' }, { id: 'Rl', label: 'Ic – corriente de la carga' }],
    post: function (s, p, x) {
      var on = s.i('Rl') > 0.001;
      if (x.lastP === 1 && p.puls === 0) { x.tRel = s.t; x.tOff = null; }
      x.lastP = p.puls;
      if (p.puls === 1) { x.tRel = null; x.tOff = null; }
      if (x.tRel != null && x.tOff == null && !on) x.tOff = s.t - x.tRel;
      return false;
    },
    readouts: function (s, p, x) { var tau = p.rb * p.c; return [['V condensador', fmtV(s.vd('X'))], ['Ib', fmtI(s.i('Rb'))], ['Ic (carga)', fmtI(s.i('Rl'))], ['Luz', s.i('Rl') > 0.001 ? 'ENCENDIDA' : 'apagada'], ['τ = Rb·C', fmtT(tau)], ['5τ', fmtT(5 * tau)], ['Tiempo encendida tras soltar', x.tOff != null ? fmtT(x.tOff) : (x.tRel != null ? 'contando…' : '—')]]; },
    explain: function (s, p) { var tau = p.rb * p.c; return ['Pulsado: C se carga al instante (no hay resistencia en serie con el pulsador) y la base recibe corriente. Soltado: C se descarga por Rb y la base y el transistor sigue conduciendo mientras Vc supere ≈0,6–0,7 V.', 'τ = Rb·C = ' + fmtT(tau) + ' → 5τ = ' + fmtT(5 * tau) + '. Compáralo con el tiempo real medido: C no se descarga hacia 0 V sino hacia ≈0,65 V (la unión base-emisor), y el LED solo se apaga cuando Ib es casi nula, así que el tiempo real es varias τ y NO coincide exactamente con 5τ.'];
    },
    retos: [{ t: 'Pulsa y suelta (con Rb = 1k8 y 150 µF), anota cuánto tiempo sigue encendido el LED y compáralo con τ y 5τ.', ok: function (s, p, x) { return p.rb === 1800 && p.c === 150e-6 && x.tOff != null; } },
      { t: 'Cambia Rb a 10 kΩ y repite: ¿el tiempo es mayor o menor? ¿Por qué?', ok: function (s, p, x) { return p.rb === 10000 && x.tOff != null; } },
      { t: 'Luz de escalera: elige bombilla, 470 µF y Rb = 1 kΩ-equivalente (1k8) y mide cuánto dura.', ok: function (s, p, x) { return p.carga === 'lamp' && p.c === 470e-6 && x.tOff != null; } }]
  };

  C.oscuridad = Object.assign({
    id: 'oscuridad', titulo: 'Detector de oscuridad con LDR', practica: 'P11 (EAN4)', sim: 'Tinkercad',
    desc: 'El potenciómetro y la LDR forman un divisor de tensión que polariza la base. En oscuridad la LDR tiene mucha resistencia, la base recibe tensión y el LED se enciende.',
    nodes: { A: 'Positivo de la pila', X: 'Unión potenciómetro–LDR', B: 'Base', C: 'Colector', L: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'luz', label: 'Luz sobre la LDR (0 % oscuridad · 100 % sol)', type: 'range', min: 0, max: 100, step: 1, value: 20, unit: '%' },
      { id: 'pot', label: 'Posición del potenciómetro', type: 'range', min: 0, max: 100, step: 1, value: 50, unit: '%' },
      { id: 'potmax', label: 'Valor del potenciómetro', type: 'select', value: 10000, opts: ro([10000, 100000, 1000000]) }],
    build: function (p) { return { nodes: ['A', 'X', 'B', 'C', 'L'], els: [V('V1', 'A', '0', 9), R('Rpot', 'A', 'X', Math.max(1, p.potmax * p.pot / 100)), R('LDR', 'X', '0', ldrR(p.luz)), R('Rb', 'X', 'B', 10000), Q('Q1', 'C', 'B', '0', 200), R('Rc', 'A', 'L', 470), led('D1', 'L', 'C', 2.0, false)] }; },
    probes: [{ id: 'x', label: 'Tensión en la LDR (X–0)', p: 'X', n: '0' }, { id: 'vbe', label: 'Base-emisor (B–0)', p: 'B', n: '0' }, { id: 'vc', label: 'Colector (C–0)', p: 'C', n: '0' }],
    scope: ['x', 'vbe'], meters: [{ id: 'Rb', label: 'Ib – corriente de base' }, { id: 'Rc', label: 'Ic – corriente del LED' }, { id: 'LDR', label: 'Corriente por la LDR' }],
    threshold: { param: 'luz', lo: 0, hi: 100, on: function (s) { return s.i('Rc') > 0.001; }, label: 'Umbral: LED se apaga con luz ≥', unit: ' %' },
    readouts: function (s, p) { return [['Resistencia LDR', fR(Math.round(ldrR(p.luz)))], ['Resistencia pot.', fR(Math.round(Math.max(1, p.potmax * p.pot / 100)))], ['V en la LDR', fmtV(s.vd('X'))], ['Vbe', fmtV(s.vd('B'))], ['Ic', fmtI(s.i('Rc'))], ['LED', ledState(s.i('Rc'))], ['Transistor', region(s, 'Q1', 'B', 'C', '0')]]; },
    explain: function (s, p) { return ['Entrada: potenciómetro + LDR (divisor). Salida: LED. En oscuridad R(LDR) es muy grande → casi toda la tensión cae en la LDR → Vbe > 0,7 V → el transistor conduce → LED encendido.', 'Con mucha luz R(LDR) baja a cientos de ohmios → Vx < 0,7 V → transistor en corte → LED apagado. El potenciómetro desplaza el umbral (sensibilidad).']; },
    retos: [{ t: 'Pon luz = 0 % (oscuridad total): el LED debe encenderse.', ok: function (s, p) { return p.luz === 0 && s.i('Rc') > 0.005; } },
      { t: 'Sube la luz hasta que el LED se apague y anota la luz umbral (mira el indicador de umbral).', ok: function (s, p) { return s.i('Rc') < 1e-4 && p.luz > 50; } },
      { t: 'Con potenciómetro de 100 kΩ el LED se apaga con mucha menos luz: compruébalo (apagado con luz entre 20 y 80 %).', ok: function (s, p) { return p.potmax >= 100000 && s.i('Rc') < 1e-4 && p.luz > 20 && p.luz < 80; } }]
  }, STATIC);

  C.rele = {
    id: 'rele', titulo: 'Detector de oscuridad con relé', practica: 'P12 (EAN5)', sim: 'Crocodile',
    desc: 'El transistor excita la bobina de un relé, cuyo contacto enciende otro circuito. El diodo en paralelo con la bobina absorbe el pico de tensión al desconectarla.',
    nodes: { S: 'Alimentación tras SW1', X: 'Unión potenciómetro–LDR', B: 'Base', C: 'Colector (bobina)', M: 'Salida del contacto', L: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'sw1', label: 'Interruptor general SW1', type: 'select', value: 1, opts: [[1, 'Cerrado (ON)'], [0, 'Abierto (OFF)']] },
      { id: 'luz', label: 'Luz sobre la LDR (0 % oscuridad · 100 % sol)', type: 'range', min: 0, max: 100, step: 1, value: 20, unit: '%' },
      { id: 'pot', label: 'Posición del potenciómetro', type: 'range', min: 0, max: 100, step: 1, value: 50, unit: '%' },
      { id: 'proteccion', label: 'Diodo de protección en la bobina', type: 'select', value: 'con', opts: [['con', 'Con diodo 1N4007'], ['sin', 'Sin diodo (¡peligroso!)']] }],
    build: function (p, x) {
      var el = [V('V1', 'A', '0', 9), sw('SW1', 'A', 'S', p.sw1 === 1), R('Rpot', 'S', 'X', Math.max(1, 10000 * p.pot / 100)), R('LDR', 'X', '0', ldrR(p.luz)), R('R2k2', 'X', 'B', 2200), Q('Q1', 'C', 'B', '0', 200),
        { t: 'D', id: 'Qbr', a: 'C', b: '0', is: 1e-14, n: 1, voff: 40 },
        R('Rk', 'S', 'Z', 150), { t: 'L', id: 'Lk', a: 'Z', b: 'C', l: 0.5 },
        R('K', 'S', 'M', function () { return x.relay ? 0.05 : 1e9; }), R('R470', 'M', 'L', 470), led('D1', 'L', '0', 2.0, false)];
      if (p.proteccion === 'con') el.push(dio('Dp', 'C', 'S'));
      return { nodes: ['A', 'S', 'X', 'B', 'C', 'Z', 'M', 'L'], els: el };
    },
    sw: function (p) { return { SW1: p.sw1 === 1 }; },
    dt: 2.5e-4, speed: 1, speeds: [0.1, 0.25, 0.5, 1, 2], tdiv: 0.005,
    probes: [{ id: 'vc', label: 'Colector (C–0)', p: 'C', n: '0' }, { id: 'bob', label: 'Bobina (S–C)', p: 'S', n: 'C' }, { id: 'vl', label: 'LED (L–0)', p: 'L', n: '0' }, { id: 'vb', label: 'Base (B–0)', p: 'B', n: '0' }],
    scope: ['vc', 'vl'], meters: [{ id: 'Lk', label: 'Corriente de la bobina' }, { id: 'R470', label: 'Corriente del LED' }, { id: 'Rk', label: 'Ic (bobina)' }],
    relayState: true,
    post: function (s, p, x) { var i = s.i('Lk'); if (!x.relay && i > 0.035) { x.relay = true; } else if (x.relay && i < 0.012) { x.relay = false; } return false; },
    threshold: { param: 'luz', lo: 0, hi: 100, on: function (s) { return s.i('Lk') > 0.035; }, label: 'Umbral: relé se desactiva con luz ≥', unit: ' %', settle: 200 },
    readouts: function (s, p, x, h) { return [['I bobina', fmtI(s.i('Lk'))], ['Relé', x.relay ? 'ACTIVADO (contacto cerrado)' : 'en reposo'], ['LED', ledState(s.i('R470'))], ['Transistor', region(s, 'Q1', 'B', 'C', '0')], ['Pico Vc (últimos 0,2 s)', fmtV(h.max('vc', 0.2))]]; },
    explain: function (s, p, x) { return ['En oscuridad el transistor conduce, circula corriente por la bobina (≈ 9 V/150 Ω = 60 mA), el electroimán cierra el contacto y se enciende el LED del segundo circuito.', 'Al cortarse el transistor, la bobina (inductiva) mantiene la corriente y crea un pico de tensión en el colector. Con el diodo se limita a ≈ Vcc + 0,7 V; sin diodo el colector sube hasta ≈ 40 V, tensión a la que el transistor entra en ruptura y puede dañarse.'].concat(x.relay ? [] : []); },
    retos: [{ t: 'En oscuridad (luz 0 %) el relé debe activarse y el LED lucir.', ok: function (s, p, x) { return p.luz === 0 && p.sw1 === 1 && x.relay && s.i('R470') > 0.005; } },
      { t: 'Con diodo, sube la luz hasta que el relé se suelte y mide el pico de Vc en el osciloscopio (≈ 9,7 V).', ok: function (s, p, x, h) { return p.proteccion === 'con' && h.max('vc', 0.3) > 9.3 && h.max('vc', 0.3) < 11 && !x.relay; } },
      { t: 'Quita el diodo y repite: ¿hasta cuánto sube el colector al desconectar? (≈ 40 V)', ok: function (s, p, x, h) { return p.proteccion === 'sin' && h.max('vc', 0.3) > 25; } }]
  };

  C.temperatura = Object.assign({
    id: 'temperatura', titulo: 'Alarma de alta temperatura con TMP36', practica: 'P13', sim: 'Tinkercad',
    desc: 'El sensor TMP36 entrega 500 mV + 10 mV/°C. Cuando esa tensión supera ≈0,7 V el transistor conduce y se enciende el LED de alarma. ¿Cómo subir el umbral?',
    nodes: { A: 'Alimentación 5 V', T: 'Salida Vout del TMP36', B: 'Base', C: 'Colector', L: 'Ánodo del LED', '0': 'Masa' },
    params: [
      { id: 'temp', label: 'Temperatura del sensor', type: 'range', min: -40, max: 125, step: 1, value: 25, unit: '°C' },
      { id: 'config', label: 'Circuito de entrada', type: 'select', value: 'directa', opts: [['directa', 'Directo (Vout → Rb → base)'], ['diodo', 'Con diodo en serie'], ['divisor', 'Con divisor Rb/Rg (1k/2k2)']] }],
    build: function (p) {
      var el = [V('V1', 'A', '0', 5), V('Vt', 'T', '0', 0.5 + 0.01 * p.temp), Q('Q1', 'C', 'B', '0', 200), R('Rb', 'U', 'B', 1000), R('Rc', 'A', 'L', 220), led('D1', 'L', 'C', 2.0, false)];
      if (p.config === 'diodo') el.push(dio('D2', 'T', 'U')); else el.push(R('Rw', 'T', 'U', 0.01));
      if (p.config === 'divisor') el.push(R('Rg', 'B', '0', 2200));
      return { nodes: ['A', 'T', 'U', 'B', 'C', 'L'], els: el };
    },
    probes: [{ id: 'vout', label: 'Salida del sensor (T–0)', p: 'T', n: '0' }, { id: 'vb', label: 'Base (B–0)', p: 'B', n: '0' }, { id: 'vc', label: 'Colector (C–0)', p: 'C', n: '0' }],
    scope: ['vout', 'vb'], meters: [{ id: 'Rb', label: 'Ib – corriente de base' }, { id: 'Rc', label: 'Ic – corriente del LED' }],
    threshold: { param: 'temp', lo: -40, hi: 125, on: function (s) { return s.i('Rc') > 0.001; }, label: 'Umbral de alarma', unit: ' °C' },
    sweep: { param: 'temp', from: -40, to: 100, step: 20, cols: [['T (°C)', function (s, p) { return p.temp; }], ['Vout (mV)', function (s) { return s.vd('T') * 1000; }], ['Vbase (V)', function (s) { return s.vd('B'); }], ['Ic (mA)', function (s) { return s.i('Rc') * 1000; }]], plot: { x: 0, y: 1, xl: 'Temperatura (°C)', yl: 'Vout (mV)', title: 'Tensión del TMP36' } },
    readouts: function (s, p) { return [['Vout (TMP36)', fmtV(s.vd('T'))], ['V base', fmtV(s.vd('B'))], ['Ib', fmtI(s.i('Rb'))], ['Ic', fmtI(s.i('Rc'))], ['Alarma (LED)', s.i('Rc') > 0.001 ? 'ENCENDIDA' : 'apagada'], ['Transistor', region(s, 'Q1', 'B', 'C', '0')]]; },
    explain: function (s, p) { return ['TMP36: Vout = 0,5 V + 0,01 V/°C → −40 °C: 100 mV · 0 °C: 500 mV · 25 °C: 750 mV · 100 °C: 1,5 V.', 'Montaje directo: el LED se enciende en cuanto Vbe ≳ 0,65 V, es decir, a unos 15–20 °C (¡demasiado bajo para una alarma!). Con un diodo en serie se resta ≈0,65 V; con el divisor Rb/Rg hace falta más Vout para llegar a 0,7 V en la base.']; },
    retos: [{ t: 'Con 25 °C mide la salida del sensor y comprueba que son 750 mV.', ok: function (s, p) { return p.temp === 25 && Math.abs(s.vd('T') - 0.75) < 0.01; } },
      { t: 'Con el montaje directo encuentra la temperatura a la que se enciende el LED (mira el umbral).', ok: function (s, p) { return p.config === 'directa' && s.i('Rc') > 0.001 && p.temp > 10 && p.temp < 40; } },
      { t: 'RETO: sube el umbral de alarma a ≈ 50 °C o más con el diodo o con el divisor y comprueba que a 40 °C el LED está apagado.', ok: function (s, p) { return p.config !== 'directa' && p.temp >= 30 && p.temp <= 45 && s.i('Rc') < 1e-4; } }]
  }, STATIC);

  g.CIRCUITOS = C;
  g.CIRCUITOS_ORDEN = ['divisor', 'led', 'diodo', 'mediaonda', 'puente', 'rc', 'transistor', 'darlington', 'temporizador', 'oscuridad', 'rele', 'temperatura'];
  g.LABFMT = { fR: fR, nf: nf, fmtI: fmtI, fmtV: fmtV, fmtT: fmtT, ledState: ledState };
})(window);
