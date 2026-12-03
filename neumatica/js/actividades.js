/* Actividades de repaso */
(function (root) {
  'use strict';
  const $ = (s, e) => e.querySelector(s), $$ = (s, e) => [...e.querySelectorAll(s)];
  const Sim = () => root.Simbolos;
  const baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const azar = (a, b, p = 1) => Math.round((a + Math.random() * (b - a)) / p) * p;
  const n = (v, d = 2) => Number(v).toLocaleString('es-ES', { maximumFractionDigits: d });
  /* admite coma decimal y separador de millares con punto o espacio */
  function leer(t) {
    t = String(t).trim().replace(/\s/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return t === '' ? NaN : Number(t);
  }
  const cerca = (v, r) => Math.abs(v - r) <= Math.max(Math.abs(r) * .02, .005);

  const num = (id, enun, partes, solucion) => ({ id, enun, partes, solucion });
  const PDF = [
    num('a1', 'Un pistón cerrado contiene 30 mm³ de aire a 300 000 Pa. ¿Qué volumen tendrá si la presión sube a 500 000 Pa? (temperatura constante)', [['V₂', 18, 'mm³']], 'P₁·V₁ = P₂·V₂ → V₂ = 300 000 · 30 / 500 000 = <b>18 mm³</b>.'),
    num('a2', 'En una prensa hidráulica podemos hacer una fuerza máxima de 50 N. Las secciones son 50 cm² y 200 cm². ¿Qué fuerza máxima obtenemos en el segundo pistón?', [['F₂', 200, 'N']], 'F₂ = F₁ · S₂/S₁ = 50 · 200/50 = <b>200 N</b>.'),
    num('a3', 'Calcula la fuerza del vástago de un cilindro de simple efecto: muelle 10 N, émbolo 7 cm², presión 2 atm (1 atm ≈ 10⁵ Pa).', [['F', 130, 'N']], 'F = P·S − F<sub>m</sub> = 200 000 · 0,0007 − 10 = <b>130 N</b>.'),
    num('a4', 'Cilindro de doble efecto: presión 3 atm, émbolo 7 cm², vástago 0,8 cm². Calcula las fuerzas de empuje y de retroceso.', [['F empuje', 210, 'N'], ['F retroceso', 186, 'N']], 'F<sub>e</sub> = 300 000 · 0,0007 = <b>210 N</b>; F<sub>r</sub> = 300 000 · (0,0007 − 0,00008) = <b>186 N</b>.'),
    num('a5', '¿Qué presión mínima necesita un cilindro de doble efecto para levantar con la carrera de empuje una masa de 10 kg? Émbolo 2 cm², vástago 0,8 cm² (g = 9,8 m/s²).', [['P mínima', 490000, 'Pa']], 'F = 10 · 9,8 = 98 N; P = F/S = 98 / 0,0002 = <b>490 000 Pa (4,9 bar)</b>. Si la pieza se levantara en el retroceso: 98 / 0,00012 ≈ 816 667 Pa.')
  ];

  const GEN = [
    () => { const v = azar(10, 90, 5), p = azar(1, 4), q = p + azar(1, 4); return num('g', `Un depósito de volumen variable tiene ${v} L de aire a ${p} bar absolutos. ¿Qué volumen ocupa a ${q} bar (T constante)?`, [['V₂', p * v / q, 'L']], `V₂ = ${p}·${v}/${q} = <b>${n(p * v / q)} L</b>`); },
    () => { const f = azar(20, 300, 10), a = azar(5, 30, 5), b = azar(100, 600, 50); return num('g', `Prensa hidráulica: F₁ = ${f} N, S₁ = ${a} cm², S₂ = ${b} cm². Calcula F₂.`, [['F₂', f * b / a, 'N']], `F₂ = ${f}·${b}/${a} = <b>${n(f * b / a)} N</b>`); },
    () => { const p = azar(3, 8), s = azar(5, 40), m = azar(10, 50, 5), r = p * 1e5 * s * 1e-4 - m; return num('g', `Cilindro de simple efecto a ${p} bar, émbolo de ${s} cm², muelle de ${m} N. Fuerza de avance.`, [['F', r, 'N']], `F = ${p}·10⁵ · ${s}·10⁻⁴ − ${m} = <b>${n(r)} N</b>`); },
    () => { const p = azar(3, 8), D = azar(25, 80, 5), d = azar(8, 20, 2), A = Math.PI * D * D / 4, a = Math.PI * d * d / 4; return num('g', `Cilindro de doble efecto: Ø émbolo ${D} mm, Ø vástago ${d} mm, ${p} bar. Calcula las dos fuerzas.`, [['F avance', p * .1 * A, 'N'], ['F retroceso', p * .1 * (A - a), 'N']], `S = π·D²/4 = ${n(A, 1)} mm²; ${p} bar = ${n(p * .1, 1)} N/mm². F<sub>a</sub> = <b>${n(p * .1 * A, 1)} N</b>; F<sub>r</sub> = <b>${n(p * .1 * (A - a), 1)} N</b>`); },
    () => { const v = azar(20, 200, 10), t = azar(2, 20, 2), p = azar(20, 150, 10), q = v / t; return num('g', `Una bomba mueve ${v} L en ${t} s a ${p} bar. Calcula el caudal y la potencia hidráulica.`, [['Q', q, 'L/s'], ['W', p * 1e5 * q / 1000, 'W']], `Q = ${v}/${t} = <b>${n(q)} L/s</b>; W = P·Q = ${p}·10⁵ · ${n(q / 1000, 5)} = <b>${n(p * 100 * q)} W</b>`); },
    () => { const t = azar(280, 320, 5), u = azar(340, 420, 5), p = azar(3, 8); return num('g', `Un depósito rígido está a ${p} bar absolutos y ${t} K. ¿Qué presión tendrá a ${u} K?`, [['P₂', p * u / t, 'bar']], `P₂ = ${p}·${u}/${t} = <b>${n(p * u / t)} bar</b>`); },
    () => { const v = azar(1, 6), a = azar(8, 20), b = azar(2, 6); return num('g', `Por una tubería de ${a} cm² circula un líquido a ${v} m/s. ¿Qué velocidad alcanza en un estrechamiento de ${b} cm²?`, [['v₂', v * a / b, 'm/s']], `v₂ = S₁·v₁/S₂ = ${a}·${v}/${b} = <b>${n(v * a / b)} m/s</b>`); }
  ];

  // [pregunta, correcta, falsas..., explicación]
  const Q = [
    ['¿Qué fluido emplea normalmente la neumática?', 'Aire comprimido', 'Aceite mineral', 'Agua', 'Nitrógeno líquido', 'La oleohidráulica usa aceite.'],
    ['La presión se define como…', 'Fuerza dividida entre superficie', 'Fuerza por superficie', 'Volumen entre tiempo', 'Trabajo entre tiempo', 'P = F/S.'],
    ['¿Cuál es la unidad de presión del SI?', 'Pascal', 'Bar', 'Atmósfera', 'kg/cm²', '1 Pa = 1 N/m².'],
    ['1 bar equivale a…', '10⁵ Pa', '10³ Pa', '10 Pa', '10⁷ Pa', ''],
    ['¿Qué presión indica el manómetro?', 'La relativa o de trabajo', 'La absoluta', 'La atmosférica', 'La de vacío', 'Pabs = Patm + Pr.'],
    ['El caudal es…', 'Volumen por unidad de tiempo', 'Fuerza por unidad de área', 'Presión por volumen', 'Masa por volumen', 'Q = V/t.'],
    ['Con caudal constante, si la sección se reduce, la velocidad…', 'Aumenta', 'Disminuye', 'No cambia', 'Se anula', 'Ley de continuidad.'],
    ['Porcentaje aproximado de nitrógeno en el aire', '78 %', '21 %', '50 %', '90 %', ''],
    ['A temperatura constante se cumple…', 'P·V = constante', 'V/T = constante', 'P/T = constante', 'P/V = constante', 'Boyle-Mariotte.'],
    ['¿Qué principio explica la prensa hidráulica?', 'Pascal', 'Arquímedes', 'Bernoulli', 'Boyle', ''],
    ['En una prensa hidráulica, la fuerza mayor se obtiene en…', 'El émbolo de mayor sección', 'El émbolo de menor sección', 'Ambos igual', 'El tubo de unión', 'F = P·S con igual presión.'],
    ['¿Cuál es una desventaja de la neumática?', 'Es ruidosa por los escapes', 'Hay riesgo de explosión', 'No permite almacenar energía', 'Necesita conductos de retorno', ''],
    ['¿Cuál es una ventaja de la oleohidráulica?', 'Permite fuerzas muy elevadas', 'El fluido es barato', 'No le afecta la suciedad', 'No hay pérdidas de carga', ''],
    ['La unidad de mantenimiento está formada por…', 'Filtro, regulador y lubricador', 'Compresor, motor y depósito', 'Filtro, secador y válvula', 'Bomba, tanque y limitadora', 'Unidad FRL.'],
    ['La función principal del depósito es…', 'Almacenar aire y evitar el funcionamiento continuo del compresor', 'Lubricar el aire', 'Aumentar el rozamiento', 'Distribuir el aire a los cilindros', ''],
    ['¿Qué compresor es el más utilizado?', 'De émbolo', 'Turbocompresor', 'De tornillo', 'Roots', ''],
    ['El turbocompresor proporciona…', 'Poca presión y mucho caudal', 'Mucha presión y poco caudal', 'Presión nula', 'Caudal discontinuo muy bajo', ''],
    ['Un cilindro de simple efecto…', 'Realiza trabajo solo en un sentido', 'Tiene dos entradas de aire', 'Gira continuamente', 'No tiene émbolo', 'Retrocede por muelle o carga.'],
    ['En un cilindro de doble efecto, la fuerza de retroceso es…', 'Menor que la de avance', 'Mayor que la de avance', 'Igual', 'Cero', 'El vástago resta superficie.'],
    ['El motor neumático más utilizado es el de…', 'Paletas', 'Émbolo axial', 'Engranajes', 'Turbina de vapor', ''],
    ['¿Qué significa «válvula 5/2»?', '5 vías y 2 posiciones', '5 posiciones y 2 vías', '5 bar y 2 cilindros', 'Modelo 5, serie 2', ''],
    ['En la numeración ISO, la vía de presión es la…', '1', '2', '3', '12', ''],
    ['Las vías de escape se numeran…', '3, 5, 7', '2, 4, 6', '10, 12, 14', '1', ''],
    ['La válvula selectora realiza la función lógica…', 'O (OR)', 'Y (AND)', 'NO (NOT)', 'O exclusiva', ''],
    ['La válvula de simultaneidad da salida cuando…', 'Hay presión en las dos entradas', 'Hay presión en una cualquiera', 'No hay presión', 'Se pulsa el escape', ''],
    ['En la de simultaneidad, con presiones distintas sale…', 'La menor', 'La mayor', 'La suma', 'La media', ''],
    ['La válvula antirretorno…', 'Deja pasar en un sentido y bloquea el contrario', 'Reduce la presión', 'Lubrica el aire', 'Cambia la posición del cilindro', ''],
    ['Para regular la velocidad de un cilindro conviene estrangular…', 'El aire de escape de la cámara contraria', 'La toma de presión general', 'El pilotaje', 'El filtro', ''],
    ['La válvula limitadora de presión se usa como…', 'Válvula de seguridad', 'Válvula selectora', 'Captador de posición', 'Compresor', ''],
    ['En el esquema, la alimentación de energía se numera con…', '0.', '1.0', '.2', '.01', ''],
    ['El elemento 1.0 es…', 'Un elemento de trabajo (actuador)', 'La válvula principal', 'El compresor', 'Un final de carrera', ''],
    ['En una 3/2 normalmente cerrada en reposo…', '2 comunica con 3 y 1 está bloqueada', '1 comunica con 2', '1 comunica con 3', 'Todas están bloqueadas', ''],
    ['¿Qué captador eléctrico detecta solo metales?', 'Inductivo', 'Capacitivo', 'Fotoeléctrico', 'De barrera de aire', ''],
    ['El mando indirecto consiste en…', 'Pilotar la distribuidora principal con otras válvulas', 'Accionar el cilindro a mano', 'Conectar el cilindro al compresor', 'Usar dos compresores', ''],
    ['La red de distribución neumática es…', 'Abierta: el aire acaba en la atmósfera', 'Cerrada: el aire vuelve al compresor', 'De corriente alterna', 'Siempre de vidrio', '']
  ];

  const DIBUJA = ['Cilindro de simple efecto (retorno por muelle)', 'Válvula 3/2 normalmente abierta', 'Unidad de mantenimiento', 'Mando manual general', 'Motor neumático de dos sentidos', 'Depósito neumático'];
  const NOMBRA = ['Fuente de presión', 'Escape con rosca', 'Estranguladora unidireccional', 'Rodillo palpador', 'Cilindro de doble efecto', 'Válvula de simultaneidad (Y)', 'Retorno por muelle', 'Válvula 5/2'];

  const marcar = (tipo, id) => root.Progreso.marcar(tipo, id);

  function bloqueNum(p, i, i18) {
    return `<article class="ejercicio" data-i="${i}"><h4>${i18}</h4><p>${p.enun}</p><div class="campos">${p.partes.map((q, j) => `<label>${q[0]} = <input inputmode="decimal" data-j="${j}"> ${q[2]}</label>`).join('')}</div><button class="btn primario comprobar">Comprobar</button> <button class="btn ver">Ver solución</button><p class="res" hidden></p><div class="sol" hidden>${p.solucion}</div></article>`;
  }
  function activarNum(el, lista, alAcertar) {
    $$('.ejercicio[data-i]', el).forEach(a => {
      const p = lista[+a.dataset.i];
      $('.comprobar', a).onclick = () => {
        const ok = $$('input[data-j]', a).map(i => { const b = cerca(leer(i.value), p.partes[+i.dataset.j][1]); i.classList.toggle('bien', b); i.classList.toggle('mal', !b); return b; }).every(Boolean);
        const r = $('.res', a); r.hidden = false; r.className = 'res ' + (ok ? 'bien' : 'mal'); r.textContent = ok ? '✔ Correcto' : '✘ Revisa el cálculo y las unidades (tolerancia ±2 %).';
        if (ok && alAcertar) alAcertar(p);
      };
      $('.ver', a).onclick = () => { const s = $('.sol', a); s.hidden = !s.hidden; };
    });
  }

  const V = {
    pdf: { t: 'Actividades de la unidad', d: 'Las 11 actividades del apunte, autocorregibles.', run(el) {
      const opc = baraja(DIBUJA);
      const elegir = (nombre, k) => { const ops = baraja([nombre, ...baraja(Sim().LISTA.filter(s => s.nombre !== nombre)).slice(0, 3).map(s => s.nombre)]); return `<div class="eleccion" data-ok="${nombre}" data-k="${k}"><b>${nombre}</b><div>${ops.map(o => `<button class="op-sim" data-v="${o}" aria-label="Opción de símbolo">${Sim().porNombre(o)}</button>`).join('')}</div></div>`; };
      const lista = baraja(Sim().LISTA.map(s => s.nombre));
      el.innerHTML = PDF.map((p, i) => bloqueNum(p, i, 'Actividad ' + (i + 1))).join('') +
        `<article class="ejercicio"><h4>Actividad 6 · Elige el dibujo de cada símbolo</h4>${opc.map((o, k) => elegir(o, k)).join('')}<p class="res" id="r6" hidden></p></article>
        <article class="ejercicio"><h4>Actividad 7 · Pon nombre a los símbolos</h4><div class="nombrar">${baraja(NOMBRA).map(nm => `<label>${Sim().porNombre(nm)}<select data-ok="${nm}"><option value="">— elige —</option>${baraja([...new Set([...NOMBRA, ...lista.slice(0, 5)])]).sort().map(o => `<option>${o}</option>`).join('')}</select></label>`).join('')}</div><button class="btn primario" id="c7">Comprobar</button><p class="res" id="r7" hidden></p></article>
        <article class="ejercicio"><h4>Actividad 8 · Explica el funcionamiento (retorno por final de carrera)</h4><p>Cilindro de doble efecto 1.0, válvula 5/2 biestable 1.1, pulsador con enclavamiento 1.2 y válvula de rodillo 1.3.</p><textarea rows="4" placeholder="Escribe tu explicación…"></textarea><details><summary>Comparar con la respuesta modelo</summary><p>En reposo el cilindro está retraído. Al accionar 1.2, el aire pilota la entrada 14 de 1.1, que comunica 1→4 y el vástago avanza (la cámara del vástago escapa por 2→3). Al llegar al final pisa el rodillo de 1.3, que envía aire al pilotaje 12; 1.1 conmuta (1→2) y el cilindro retrocede automáticamente. Para ello 1.2 debe haberse desenclavado: si sigue activa hay señal en 14 y 1.1 no puede conmutar.</p></details><a class="btn enlace" href="#lab/fc">▶ Comprobarlo en el laboratorio</a></article>
        <article class="ejercicio"><h4>Actividad 9 · Explica y numera el esquema</h4><p>Toma de presión, unidad de mantenimiento, válvula 3/2 con enclavamiento y retorno por muelle, y cilindro de simple efecto.</p><div class="campos"><label>Unidad de mantenimiento <input class="n9" data-ok="0.1" size="5"></label><label>Válvula 3/2 <input class="n9" data-ok="1.1" size="5"></label><label>Cilindro <input class="n9" data-ok="1.0" size="5"></label></div><button class="btn primario" id="c9">Comprobar numeración</button><p class="res" id="r9" hidden></p><textarea rows="3" placeholder="Explica el funcionamiento…"></textarea><details><summary>Respuesta modelo</summary><p>En reposo el aire llega a la vía 1 de la válvula, que está cerrada. Al accionarla (1→2) el aire entra en el cilindro y sale el vástago, comprimiendo el muelle. Al desenclavarla, su muelle la devuelve al reposo (2→3), el aire escapa y el muelle del cilindro recoge el vástago.</p></details><a class="btn enlace" href="#lab/se">▶ Comprobarlo en el laboratorio</a></article>
        <article class="ejercicio"><h4>Actividades 10 y 11 · Dibuja el esquema</h4><p>Móntalos en el laboratorio: la aplicación prueba tu circuito y te dice si funciona.</p><a class="btn enlace" href="#reto/r10">Actividad 10 · Simple efecto con 3/2</a> <a class="btn enlace" href="#reto/r11">Actividad 11 · Doble efecto con 5/2</a></article>`;
      activarNum(el, PDF, p => marcar('act', p.id));
      $$('.eleccion', el).forEach(d => $$('.op-sim', d).forEach(b => b.onclick = () => {
        $$('.op-sim', d).forEach(x => x.classList.remove('bien', 'mal'));
        const ok = b.dataset.v === d.dataset.ok; b.classList.add(ok ? 'bien' : 'mal'); d.dataset.hecho = ok ? 1 : '';
        const total = $$('.eleccion[data-hecho="1"]', el).length; const r = $('#r6', el); r.hidden = false; r.className = 'res bien'; r.textContent = `${total} de ${opc.length} símbolos correctos`;
        if (total === opc.length) marcar('act', 'a6');
      }));
      $('#c7', el).onclick = () => { const s = $$('.nombrar select', el); const k = s.filter(x => { const b = x.value === x.dataset.ok; x.classList.toggle('bien', b); x.classList.toggle('mal', !b); return b; }).length; const r = $('#r7', el); r.hidden = false; r.className = 'res ' + (k === s.length ? 'bien' : 'mal'); r.textContent = `${k} de ${s.length} correctos`; if (k === s.length) marcar('act', 'a7'); };
      $('#c9', el).onclick = () => { const s = $$('.n9', el); const k = s.filter(x => { const b = x.value.trim() === x.dataset.ok; x.classList.toggle('bien', b); x.classList.toggle('mal', !b); return b; }).length; const r = $('#r9', el); r.hidden = false; r.className = 'res ' + (k === 3 ? 'bien' : 'mal'); r.textContent = k === 3 ? '✔ Numeración correcta' : 'Revisa la tabla de numeración.'; if (k === 3) marcar('act', 'a9'); };
    } },
    problemas: { t: 'Problemas sin fin', d: 'Ejercicios de cálculo con datos distintos cada vez.', run(el) {
      let racha = 0;
      const nuevo = () => { const p = GEN[Math.floor(Math.random() * GEN.length)](); el.innerHTML = `<p class="marcador">Aciertos en esta sesión: <b>${racha}</b></p>${bloqueNum(p, 0, 'Problema')}<button class="btn" id="otro">Otro problema →</button>`; let contado = false; activarNum(el, [p], () => { if (!contado) { contado = true; racha++; $('.marcador b', el).textContent = racha; marcar('problema', 'p' + Date.now()); } }); $('#otro', el).onclick = nuevo; };
      nuevo();
    } },
    test: { t: 'Test de repaso', d: `10 preguntas al azar de un banco de ${Q.length}.`, run(el) {
      const inicio = () => {
        const sel = baraja(Q).slice(0, 10).map(q => ({ p: q[0], ok: q[1], ops: baraja(q.slice(1, 5)), ex: q[5] }));
        let i = 0, bien = 0; const fallos = [];
        const pinta = () => {
          if (i >= sel.length) { const nota = bien; el.innerHTML = `<div class="final"><p class="nota-final">${nota}<small>/10</small></p><p>${nota >= 9 ? '¡Excelente!' : nota >= 5 ? 'Aprobado. Repasa los fallos.' : 'Conviene repasar la teoría.'}</p>${fallos.length ? `<h4>Para repasar</h4><ul>${fallos.map(f => `<li>${f.p}<br><b>${f.ok}</b></li>`).join('')}</ul>` : ''}<button class="btn primario" id="rep">Nuevo test</button></div>`; $('#rep', el).onclick = inicio; root.Progreso.nota(nota); return; }
          const q = sel[i];
          el.innerHTML = `<p class="marcador">Pregunta ${i + 1} de ${sel.length} · aciertos ${bien}</p><article class="ejercicio"><h4>${q.p}</h4><div class="opciones">${q.ops.map(o => `<button class="op">${o}</button>`).join('')}</div><p class="res" hidden></p><button class="btn primario" id="sig" hidden>Siguiente →</button></article>`;
          $$('.op', el).forEach(b => b.onclick = () => { const ok = b.textContent === q.ok; if (ok) bien++; else fallos.push(q); $$('.op', el).forEach(x => { x.disabled = true; if (x.textContent === q.ok) x.classList.add('bien'); }); if (!ok) b.classList.add('mal'); const r = $('.res', el); r.hidden = false; r.className = 'res ' + (ok ? 'bien' : 'mal'); r.textContent = (ok ? '✔ Correcto. ' : '✘ No. ') + q.ex; $('#sig', el).hidden = false; });
          $('#sig', el).onclick = () => { i++; pinta(); };
        };
        pinta();
      };
      inicio();
    } },
    parejas: { t: 'Parejas de símbolos', d: 'Juego de memoria: une cada símbolo con su nombre.', run(el) {
      const juego = () => {
        const s = baraja(Sim().LISTA).slice(0, 8);
        const c = baraja(s.flatMap((x, i) => [{ i, h: x.svg }, { i, h: `<span>${x.nombre}</span>` }]));
        el.innerHTML = `<p class="marcador">Intentos: <b>0</b></p><div class="memoria">${c.map(x => `<button class="carta" data-i="${x.i}" aria-label="Carta"><div>${x.h}</div></button>`).join('')}</div><button class="btn" id="rep">Barajar de nuevo</button>`;
        let a = null, bloqueo = false, k = 0, hechas = 0;
        $$('.carta', el).forEach(b => b.onclick = () => {
          if (bloqueo || b === a || b.classList.contains('hecha')) return;
          b.classList.add('vista');
          if (!a) { a = b; return; }
          $('.marcador b', el).textContent = ++k;
          if (a.dataset.i === b.dataset.i) { a.classList.add('hecha'); b.classList.add('hecha'); a = null; if (++hechas === 8) { $('.marcador', el).textContent = `¡Completado en ${k} intentos!`; marcar('juego', 'parejas'); } }
          else { bloqueo = true; const p = a; a = null; setTimeout(() => { p.classList.remove('vista'); b.classList.remove('vista'); bloqueo = false; }, 1100); }
        });
        $('#rep', el).onclick = juego;
      };
      juego();
    } },
    ordenar: { t: 'Ordena la secuencia', d: 'Cadena del aire, niveles del esquema, historia y simbología.', run(el) {
      const S = [
        ['Camino del aire, desde la atmósfera', ['Filtro de captación', 'Compresor', 'Refrigerador y secador', 'Depósito', 'Red de distribución', 'Unidad FRL', 'Válvulas', 'Cilindro']],
        ['Niveles de un esquema, de arriba abajo', ['Actuadores', 'Elementos de control', 'Funciones lógicas', 'Emisores de señal', 'Toma de presión y mantenimiento']],
        ['Historia, de lo más antiguo a lo más reciente', ['Fuelles de mano (Neolítico)', 'Colectores de Nippur', 'Principios de Arquímedes', 'Estudio sistemático de los gases (s. XVII)', 'Primer compresor alternativo (s. XVIII)', 'Automatización industrial tras la II Guerra Mundial']],
        ['Pasos para dibujar una válvula', ['Posiciones (cuadrados)', 'Vías (trazos)', 'Flujo y bloqueos', 'Identificación de vías', 'Pilotaje y retorno']]
      ];
      el.innerHTML = S.map((s, k) => `<article class="ejercicio"><h4>${s[0]}</h4><ol class="orden" data-k="${k}"></ol><button class="btn primario" data-c="${k}">Comprobar</button><p class="res" hidden></p></article>`).join('');
      S.forEach((s, k) => {
        const ol = $(`ol[data-k="${k}"]`, el); let l = baraja(s[1]); while (l.join() === s[1].join()) l = baraja(l);
        const pinta = () => { ol.innerHTML = l.map((x, i) => `<li><span>${x}</span><button class="btn mini-b" data-i="${i}" data-d="-1" aria-label="Subir">↑</button><button class="btn mini-b" data-i="${i}" data-d="1" aria-label="Bajar">↓</button></li>`).join(''); $$('button', ol).forEach(b => b.onclick = () => { const i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; pinta(); }); };
        pinta();
        $(`button[data-c="${k}"]`, el).onclick = e => { const ok = l.join() === s[1].join(); const r = e.target.nextElementSibling; r.hidden = false; r.className = 'res ' + (ok ? 'bien' : 'mal'); const bienP = l.filter((x, i) => x === s[1][i]).length; r.textContent = ok ? '✔ Orden correcto' : `✘ ${bienP} de ${l.length} en su sitio`; if (ok) marcar('juego', 'orden' + k); };
      });
    } },
    tarjetas: { t: 'Tarjetas de estudio', d: 'Pregunta delante, respuesta detrás.', run(el) {
      let mazo = baraja(Q), i = 0, v = false;
      const p = () => { const q = mazo[i]; el.innerHTML = `<p class="marcador">${i + 1} / ${mazo.length}</p><button class="flash ${v ? 'vuelta' : ''}">${v ? `<b>${q[1]}</b><span>${q[5]}</span>` : q[0]}</button><div class="centro"><button class="btn" id="ant">← Anterior</button> <button class="btn primario" id="sig">Siguiente →</button></div>`; $('.flash', el).onclick = () => { v = !v; p(); }; $('#ant', el).onclick = () => { i = (i - 1 + mazo.length) % mazo.length; v = false; p(); }; $('#sig', el).onclick = () => { i = (i + 1) % mazo.length; v = false; p(); }; };
      p();
    } }
  };
  root.Actividades = { V, PDF, Q, GEN, leer, DIBUJA, NOMBRA };
})(window);
