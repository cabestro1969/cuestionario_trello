/* Simulaciones interactivas */
(function (root) {
  'use strict';
  const $ = (s, e) => e.querySelector(s);
  const n = (v, d = 2) => Number(v).toLocaleString('es-ES', { maximumFractionDigits: d });
  const rango = (id, et, min, max, val, paso = 1, un = '') => `<label class="rango"><span>${et}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${paso}" value="${val}"><output data-for="${id}" data-un="${un}"></output></label>`;
  const svg = (vb, c) => `<svg class="escena" viewBox="${vb}">${c}</svg>`;
  const T = (x, y, t, c = '', a = 'middle') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${t}</text>`;
  const rect = (x, y, w, h, c, extra = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" class="${c}" ${extra}/>`;
  const fl = (x, y1, y2, c) => { const d = y2 > y1 ? -1 : 1; return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2 + d * 10}" class="${c}" stroke-width="7"/><polygon class="${c}" points="${x},${y2} ${x - 11},${y2 + d * 14} ${x + 11},${y2 + d * 14}"/>`; };

  function base(el, controles, extra = '') {
    el.innerHTML = `<div class="sim"><div class="sim-ctl">${controles}</div><div class="sim-vista"><div class="sim-esc"></div><div class="sim-res"></div></div></div>${extra}`;
    const v = () => { const o = {}; el.querySelectorAll('input,select').forEach(i => { o[i.id] = i.type === 'range' || i.type === 'number' ? +i.value : i.type === 'checkbox' ? i.checked : i.value; }); el.querySelectorAll('output[data-for]').forEach(s => s.textContent = n(o[s.dataset.for], 3) + ' ' + s.dataset.un); return o; };
    return { v, esc: $('.sim-esc', el), res: $('.sim-res', el), on: fn => { el.querySelectorAll('input,select').forEach(i => i.addEventListener('input', fn)); fn(); } };
  }
  /* animación que se detiene sola cuando la vista desaparece */
  function anim(el, fn) { let t0 = performance.now(); const marca = el.firstElementChild; (function f(t) { if (!marca.isConnected) return; const dt = Math.min(.05, Math.max(0, (t - t0) / 1000)); t0 = t; if (el.offsetParent) fn(dt, t / 1000); requestAnimationFrame(f); })(t0); }

  const S = [
    { id: 'presion', t: 'Presión: unidades y tipos', d: 'F/S, conversor y presión absoluta frente a relativa.', run(el) {
      const s = base(el, rango('F', 'Fuerza', 10, 5000, 600, 10, 'N') + rango('A', 'Superficie', 1, 100, 10, 1, 'cm²') + rango('atm', 'Presión atmosférica', 0.7, 1.05, 1.013, 0.001, 'bar'));
      s.on(() => { const { F, A, atm } = s.v(), p = F / (A * 1e-4), bar = p / 1e5, abs = bar + atm, H = 200 / Math.max(12, abs);
        s.esc.innerHTML = svg('0 0 420 260', `<line x1="40" y1="230" x2="400" y2="230" class="eje"/>` + rect(90, 230 - atm * H, 70, atm * H, 'azul') + rect(250, 230 - atm * H, 70, atm * H, 'azul') + rect(250, 230 - abs * H, 70, bar * H, 'rojo') + T(125, 250, 'Atmosférica') + T(285, 250, 'Absoluta') + T(285, 222 - abs * H, n(abs) + ' bar') + T(125, 222 - atm * H, n(atm) + ' bar') + T(360, 230 - atm * H - bar * H / 2, 'relativa', 'rojo-t'));
        s.res.innerHTML = `<p class="grande">P = F/S = ${n(F)} / ${n(A * 1e-4, 4)} = <b>${n(p, 0)} Pa</b></p><div class="datos"><span><b>${n(bar)}</b> bar (relativa)</span><span><b>${n(p / 101325)}</b> atm</span><span><b>${n(p / 98066.5)}</b> kg/cm²</span><span><b>${n(p / 1000, 1)}</b> kPa</span><span><b>${n(p / 6894.76, 1)}</b> psi</span><span><b>${n(abs)}</b> bar absolutos</span></div>`; });
    } },
    { id: 'gases', t: 'Leyes de los gases', d: 'Boyle-Mariotte, Charles y Gay-Lussac con un émbolo animado.', run(el) {
      const s = base(el, `<label class="rango"><span>Proceso</span><select id="ley"><option value="T">Isotermo (T cte) · Boyle-Mariotte</option><option value="P">Isobaro (P cte) · Charles</option><option value="V">Isocoro (V cte) · Gay-Lussac</option></select></label>` + rango('x', 'Variable que modificas', 0, 100, 40) );
      let parts = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 7 })), est = { P: 1, V: 2, T: 293 };
      s.on(() => { const { ley, x } = s.v(); const P1 = 1, V1 = 2, T1 = 293; let P = P1, V = V1, Tm = T1, txt, f;
        if (ley === 'T') { P = 0.5 + x / 100 * 5.5; V = P1 * V1 / P; txt = `Presión: ${n(P)} bar`; f = `P₁V₁ = P₂V₂ → V₂ = ${P1}·${V1}/${n(P)} = <b>${n(V)} L</b>`; }
        else if (ley === 'P') { Tm = 150 + x * 4.5; V = V1 * Tm / T1; txt = `Temperatura: ${n(Tm, 0)} K`; f = `V₁/T₁ = V₂/T₂ → V₂ = ${V1}·${n(Tm, 0)}/${T1} = <b>${n(V)} L</b>`; }
        else { Tm = 150 + x * 4.5; P = P1 * Tm / T1; txt = `Temperatura: ${n(Tm, 0)} K`; f = `P₁/T₁ = P₂/T₂ → P₂ = ${P1}·${n(Tm, 0)}/${T1} = <b>${n(P)} bar</b>`; }
        est = { P, V, T: Tm }; el.querySelector('output[data-for=x]').textContent = txt;
        s.res.innerHTML = `<p class="grande">${f}</p><p class="mini">Estado inicial: P₁ = 1 bar (absoluta), V₁ = 2 L, T₁ = 293 K</p><div class="datos"><span><b>${n(P)}</b> bar abs</span><span><b>${n(V)}</b> L</span><span><b>${n(Tm, 0)}</b> K (${n(Tm - 273.15, 0)} °C)</span></div>`; });
      anim(el, dt => { const w = Math.min(340, est.V * 70), v = Math.sqrt(est.T) * .035; let c = rect(30, 40, 360, 140, 'camisa') + rect(32, 42, w, 136, 'gas', `style="opacity:${Math.min(.75, .12 + est.P * .12)}"`);
        parts.forEach(p => { p.x += Math.cos(p.a) * v * dt * (200 / w); p.y += Math.sin(p.a) * v * dt * 1.4; if (p.x < 0 || p.x > 1) { p.a = Math.PI - p.a; p.x = Math.max(0, Math.min(1, p.x)); } if (p.y < 0 || p.y > 1) { p.a = -p.a; p.y = Math.max(0, Math.min(1, p.y)); } c += `<circle cx="${36 + p.x * (w - 8)}" cy="${46 + p.y * 128}" r="3.5" class="mol"/>`; });
        c += rect(32 + w, 42, 14, 136, 'embolo') + rect(46 + w, 103, 400 - w, 14, 'vastago') + T(210, 212, `P = ${n(est.P)} bar · V = ${n(est.V)} L · T = ${n(est.T, 0)} K`);
        s.esc.innerHTML = svg('0 0 460 230', c); });
    } },
    { id: 'prensa', t: 'Prensa hidráulica (Pascal)', d: 'Multiplica fuerzas y comprueba que el trabajo se conserva.', run(el) {
      const s = base(el, rango('F1', 'Fuerza F₁', 10, 500, 100, 5, 'N') + rango('S1', 'Sección S₁', 5, 50, 10, 1, 'cm²') + rango('S2', 'Sección S₂', 20, 500, 200, 5, 'cm²') + rango('d', 'Recorrido émbolo 1', 0, 40, 20, 1, 'cm'));
      s.on(() => { const { F1, S1, S2, d } = s.v(), p = F1 / (S1 * 1e-4), F2 = F1 * S2 / S1, d2 = d * S1 / S2, w1 = 20 + Math.sqrt(S1) * 6, w2 = 20 + Math.sqrt(S2) * 8, y1 = 90 + d * 2, y2 = 150 - Math.min(80, d2 * 2);
        s.esc.innerHTML = svg('0 0 480 270', rect(100 - w1 / 2, y1, w1, 230 - y1, 'aceite') + rect(340 - w2 / 2, y2, w2, 230 - y2, 'aceite') + rect(100, 205, 240, 25, 'aceite') + rect(100 - w1 / 2, y1 - 12, w1, 12, 'embolo') + rect(340 - w2 / 2, y2 - 12, w2, 12, 'embolo') + fl(100, y1 - 70, y1 - 14, 'rojo') + fl(340, y2 - 14, y2 - 70, 'azul') + T(100, y1 - 76, `F₁ = ${n(F1)} N`) + T(340, Math.max(14, y2 - 78), `F₂ = ${n(F2, 0)} N`) + T(100, 255, `S₁ = ${S1} cm²`) + T(340, 255, `S₂ = ${S2} cm²`) + T(220, 222, `p = ${n(p / 1e5)} bar`, 'blanco-t'));
        s.res.innerHTML = `<p class="grande">F₂ = F₁·S₂/S₁ = <b>${n(F2, 1)} N</b> (×${n(S2 / S1)}) — levanta ≈ ${n(F2 / 9.8, 1)} kg</p><div class="datos"><span>Recorrido 2: <b>${n(d2)}</b> cm</span><span>Trabajo 1: <b>${n(F1 * d / 100)}</b> J</span><span>Trabajo 2: <b>${n(F2 * d2 / 100)}</b> J</span></div>`; });
    } },
    { id: 'vasos', t: 'Vasos comunicantes', d: 'Vierte líquido y observa cómo se igualan los niveles.', run(el) {
      const s = base(el, rango('V', 'Cantidad de líquido', 10, 100, 55) + `<label class="linea"><input type="checkbox" id="llave" checked> Llave de comunicación abierta</label><button class="btn" id="verter">Verter en el primer vaso</button>`);
      const niv = [55, 55, 55, 55], area = [50, 90, 40, 60]; let ab = true, ant = 55;
      s.on(() => { const o = s.v(); ab = o.llave; if (o.V !== ant) { niv.forEach((_, i) => niv[i] = Math.max(0, niv[i] + o.V - ant)); ant = o.V; } });
      $('#verter', el).onclick = () => niv[0] = Math.min(150, niv[0] + 40);
      anim(el, dt => { if (ab) { const m = niv.reduce((a, h, i) => a + h * area[i], 0) / area.reduce((a, b) => a + b); niv.forEach((h, i) => niv[i] += (m - h) * Math.min(1, dt * 2.5)); }
        const H = i => 220 - niv[i] * 1.2; let c = ab ? rect(55, 220, 340, 18, 'agua') : [0, 1, 2, 3].map(i => '').join('') + rect(55, 220, 340, 18, 'camisa');
        c += rect(40, H(0), 50, 220 - H(0), 'agua') + `<path class="agua" d="M${140},220 L${120},${H(1)} L${210},${H(1)} L${190},220 Z"/>` + rect(250, H(2), 40, 220 - H(2), 'agua') + `<path class="agua" d="M340,220 Q${300},${(220 + H(3)) / 2} 340,${H(3)} L400,${H(3)} Q440,${(220 + H(3)) / 2} 400,220 Z"/>`;
        c += `<path class="borde" d="M40,20 V238 H400 M90,20 V220 H140 L120,20 M210,20 L190,220 H250 V20 M290,20 V220 H340 M400,238 V220"/>` + niv.map((h, i) => T([65, 165, 270, 370][i], H(i) - 6, n(h, 0) + ' cm')).join('');
        s.esc.innerHTML = svg('0 0 460 250', c); s.res.innerHTML = `<p>${ab ? 'Vasos comunicados: la presión en el fondo se iguala y todos alcanzan la <b>misma altura</b>, sin importar la forma.' : 'Llave cerrada: cada vaso conserva su nivel.'}</p>`; });
    } },
    { id: 'continuidad', t: 'Continuidad, caudal y potencia', d: 'Al estrechar la tubería el fluido se acelera.', run(el) {
      const s = base(el, rango('Q', 'Caudal Q', 5, 120, 40, 1, 'L/min') + rango('D1', 'Diámetro 1', 10, 50, 32, 1, 'mm') + rango('D2', 'Diámetro 2', 5, 50, 14, 1, 'mm') + rango('P', 'Presión', 1, 200, 60, 1, 'bar'));
      let st = {}; const g = Array.from({ length: 60 }, (_, i) => ({ x: i / 60 * 460, y: Math.random() * 2 - 1 }));
      s.on(() => { const o = s.v(), q = o.Q / 60000, A = d => Math.PI * (d / 2000) ** 2, v1 = q / A(o.D1), v2 = q / A(o.D2); st = { v1, v2, h1: o.D1 * 1.6, h2: o.D2 * 1.6 };
        s.res.innerHTML = `<p class="grande">S₁·v₁ = S₂·v₂ → v₁ = <b>${n(v1)}</b> m/s · v₂ = <b>${n(v2)}</b> m/s</p><div class="datos"><span>Q = <b>${n(q * 1000, 3)}</b> L/s</span><span>W = P·Q = <b>${n(o.P * 1e5 * q / 1000)}</b> kW</span></div>`; });
      anim(el, dt => { const { v1, v2, h1, h2 } = st, h = x => x < 180 ? h1 : x > 260 ? h2 : h1 + (h2 - h1) * (x - 180) / 80;
        let c = `<path class="aceite borde" d="M0,${100 - h1 / 2} H180 L260,${100 - h2 / 2} H460 V${100 + h2 / 2} H260 L180,${100 + h1 / 2} H0 Z"/>`;
        g.forEach(p => { const v = v1 * (h1 / h(p.x)) ** 2; p.x = (p.x + Math.min(420, v * 45) * dt) % 460; c += `<circle cx="${p.x}" cy="${100 + p.y * (h(p.x) / 2 - 4)}" r="3" class="mol-b"/>`; });
        s.esc.innerHTML = svg('0 0 460 200', c + T(90, 190, `v₁ = ${n(v1)} m/s`) + T(360, 190, `v₂ = ${n(v2)} m/s`)); });
    } },
    { id: 'cilindro', t: 'Fuerza de los cilindros', d: 'Simple y doble efecto: calcula avance, retroceso y carga máxima.', run(el) {
      const s = base(el, `<label class="rango"><span>Tipo</span><select id="tipo"><option value="2">Doble efecto</option><option value="1">Simple efecto</option></select></label>` + rango('P', 'Presión relativa', 0, 10, 6, 0.5, 'bar') + rango('D', 'Diámetro del émbolo', 10, 100, 40, 1, 'mm') + rango('d', 'Diámetro del vástago', 4, 40, 16, 1, 'mm') + rango('Fm', 'Fuerza del muelle (SE)', 0, 100, 20, 5, 'N') + rango('m', 'Masa a levantar', 0, 200, 30, 1, 'kg') + `<label class="linea"><input type="checkbox" id="aire" checked> Aire por la cámara del émbolo (avance)</label>`);
      let o, pos = 0, Fa, Fr;
      s.on(() => { o = s.v(); const A = Math.PI * (o.D / 2000) ** 2, a = Math.PI * (Math.min(o.d, o.D - 2) / 2000) ** 2, p = o.P * 1e5; Fa = p * A - (o.tipo === '1' ? o.Fm : 0); Fr = o.tipo === '1' ? o.Fm : p * (A - a);
        const peso = o.m * 9.8;
        s.res.innerHTML = `<div class="datos"><span>S émbolo <b>${n(A * 1e4)}</b> cm²</span><span>S vástago <b>${n(a * 1e4)}</b> cm²</span><span>F avance <b>${n(Math.max(0, Fa), 1)}</b> N</span><span>F retroceso <b>${n(Fr, 1)}</b> N ${o.tipo === '1' ? '(muelle)' : ''}</span></div><p class="res ${Fa >= peso ? 'bien' : 'mal'}">${Fa >= peso ? '✔ El cilindro levanta' : '✘ Fuerza insuficiente para'} ${o.m} kg (${n(peso, 0)} N). Presión mínima: <b>${n((peso + (o.tipo === '1' ? o.Fm : 0)) / A / 1e5)}</b> bar.</p>`; });
      anim(el, dt => { const sube = o.aire && Fa > o.m * 9.8 && Fa > 0, baja = !o.aire && (o.tipo === '1' || o.P > 0); pos = Math.max(0, Math.min(1, pos + (sube ? dt : baja ? -dt : 0))); const x = 40 + pos * 190;
        let c = rect(30, 50, 260, 100, 'camisa') + (o.aire && o.P ? rect(32, 52, x - 32, 96, 'rojo suave') : '') + (!o.aire && o.tipo === '2' && o.P ? rect(x + 16, 52, 272 - x, 96, 'rojo suave') : '');
        if (o.tipo === '1') { let d = `M${x + 16},100`; for (let i = 1; i <= 10; i++) d += ` L${x + 16 + (272 - x) * (i - .5) / 10},${i % 2 ? 62 : 138}`; c += `<path class="muelle" d="${d} L288,100"/>`; }
        c += rect(x, 52, 16, 96, 'embolo') + rect(x + 16, 100 - o.d / 3, 270, o.d / 1.5, 'vastago') + rect(x + 286, 72, 60, 56, 'carga') + T(x + 316, 104, o.m + ' kg', 'blanco-t') + rect(52, 150, 12, 26, 'tubo-s ' + (o.aire ? 'rojo' : 'azul')) + (o.tipo === '2' ? rect(256, 150, 12, 26, 'tubo-s ' + (!o.aire ? 'rojo' : 'azul')) : '');
        s.esc.innerHTML = svg('0 0 620 190', c); });
    } },
    { id: 'compresor', t: 'Compresor y depósito', d: 'El compresor de émbolo llena el depósito y el presostato lo para.', run(el) {
      const s = base(el, rango('pmax', 'Presión de paro', 6, 10, 8, 0.5, 'bar') + rango('c', 'Consumo del circuito', 0, 100, 35, 5, '%'));
      let o, p = 2, marcha = true, ang = 0; s.on(() => o = s.v());
      anim(el, dt => { if (p >= o.pmax) marcha = false; if (p <= o.pmax - 2) marcha = true; p = Math.max(0, Math.min(12, p + dt * ((marcha ? 1.2 : 0) - o.c / 100 * (p > .1 ? .9 : 0)))); if (marcha) ang += dt * 7;
        const cy = 118 + 22 * (1 - Math.cos(ang)) / 1, bajando = Math.sin(ang) > 0, mx = 90 + 22 * Math.sin(ang), my = 215 + 22 * -Math.cos(ang);
        let c = rect(50, 60, 80, 120, 'camisa') + rect(52, 62, 76, cy - 62, marcha ? (bajando ? 'azul suave' : 'rojo suave') : 'camisa') + rect(52, cy, 76, 24, 'embolo') + `<circle cx="90" cy="215" r="34" class="camisa"/><path class="muelle" d="M90,${cy + 12} L${mx},${my} L90,215"/>`;
        c += T(52, 48, bajando && marcha ? '▼ admisión' : '', 'azul-t') + T(132, 48, !bajando && marcha ? 'escape ▲' : '', 'rojo-t') + `<path class="borde" d="M128,60 V30 H270 V90"/>` + `<rect x="220" y="90" width="210" height="100" rx="48" class="camisa"/>` + `<rect x="224" y="94" width="202" height="92" rx="44" class="rojo" style="opacity:${p / 13}"/>` + T(325, 148, n(p, 1) + ' bar', 'grande-t') + T(325, 215, 'Depósito') + T(90, 275, marcha ? 'Compresor EN MARCHA' : 'Compresor PARADO', marcha ? 'rojo-t' : 'azul-t');
        s.esc.innerHTML = svg('0 0 460 290', c); s.res.innerHTML = `<p class="mini">Arranca por debajo de ${n(o.pmax - 2)} bar y para al llegar a ${n(o.pmax)} bar. Gracias al depósito no funciona de forma continua.</p>`; });
    } },
    { id: 'valvulas', t: 'Dentro de las válvulas', d: '3/2, 5/2, O, Y, antirretorno, estranguladora y limitadora.', run(el) {
      const s = base(el, `<label class="rango"><span>Válvula</span><select id="v"><option value="32">3/2 normalmente cerrada</option><option value="52">5/2</option><option value="or">Selectora (O)</option><option value="and">Simultaneidad (Y)</option><option value="ar">Antirretorno</option><option value="es">Estranguladora unidireccional</option><option value="lim">Limitadora de presión</option></select></label><label class="linea"><input type="checkbox" id="a"> <span id="la"></span></label><label class="linea" id="cb"><input type="checkbox" id="b"> <span id="lb"></span></label><div id="cp">${rango('p', 'Presión / apertura', 0, 100, 50)}</div>`);
      s.on(() => { const o = s.v(), t = o.v; const et = { '32': ['Pulsar'], '52': ['Pulsar'], or: ['Presión en entrada 1', 'Presión en entrada 3'], and: ['Presión en entrada 1', 'Presión en entrada 3'], ar: ['Aire en sentido contrario (1 → 2)'], es: ['Aire desde 1 (sentido regulado)'], lim: ['Muelle tarado a 8 bar (solo lectura)'] }[t];
        $('#la', el).textContent = et[0]; $('#lb', el).textContent = et[1] || ''; $('#cb', el).hidden = !et[1]; $('#cp', el).hidden = !(t === 'es' || t === 'lim');
        el.querySelector('output[data-for=p]').textContent = t === 'lim' ? n(o.p * .12, 1) + ' bar' : o.p + ' % abierta';
        let g = '', txt = '', sym = ''; const tubo = (d, on) => `<path d="${d}" class="conducto ${on === 1 ? 'on' : on === 2 ? 'esc' : ''}"/>`;
        if (t === '32' || t === '52') { const on = o.a, dy = on ? 28 : 0; const pt = t === '32' ? [['3', 0, 70, on ? 0 : 2], ['1', 0, 150, on ? 1 : 0], ['2', 1, 122, on ? 1 : 2]] : [['5', 0, 62, on ? 0 : 2], ['1', 0, 118, 1], ['3', 0, 174, on ? 2 : 0], ['4', 1, 90, on ? 1 : 2], ['2', 1, 146, on ? 2 : 1]];
          g += rect(160, 40, 100, t === '32' ? 180 : 190, 'cuerpo-v');
          pt.forEach(([nm, lado, y, est]) => g += tubo(lado ? `M260,${y} H330` : `M90,${y} H160`, est) + T(lado ? 345 : 75, y + 5, nm, 'grande-t'));
          g += rect(202, 12 + dy, 16, 190, 'vastago') + `<path class="seta" d="M178,${18 + dy} Q210,${-22 + dy} 242,${18 + dy} Z"/>`;
          (t === '32' ? [78, 140] : on ? [70, 126, 182] : [42, 98, 154]).forEach(y => g += rect(164, y + (t === '32' ? dy : 0), 92, 14, 'embolo'));
          g += `<path class="muelle" d="M180,${200 + dy / 2} l60,8 l-60,8 l60,8"/>`;
          txt = t === '32' ? (on ? 'Pulsada: <b>1 → 2</b>; el escape 3 queda bloqueado.' : 'Reposo: <b>2 → 3</b> (el cilindro se vacía); 1 bloqueada.') : (on ? 'Pulsada: <b>1 → 4</b> y <b>2 → 3</b>; 5 bloqueada.' : 'Reposo: <b>1 → 2</b> y <b>4 → 5</b>; 3 bloqueada.');
          sym = root.Simbolos.valvulaSVG({ t: 'v' + t, on });
        } else if (t === 'or' || t === 'and') { const s2 = t === 'or' ? o.a || o.b : o.a && o.b;
          g += rect(110, 80, 200, 90, 'cuerpo-v') + tubo('M40,125 H150', o.a ? 1 : 0) + tubo('M380,125 H270', o.b ? 1 : 0) + tubo('M210,100 V30', s2 ? 1 : 0) + rect(145, 100, 130, 50, 'hueco ' + (s2 ? 'on' : ''));
          if (t === 'or') g += `<circle cx="${o.a && !o.b ? 252 : o.b && !o.a ? 168 : 210}" cy="125" r="23" class="bola"/>`;
          else { const x = o.a && !o.b ? 20 : o.b && !o.a ? -20 : 0; g += rect(158 + x, 102, 14, 46, 'embolo') + rect(248 + x, 102, 14, 46, 'embolo') + rect(170 + x, 121, 80, 8, 'vastago'); }
          g += T(28, 131, '1', 'grande-t') + T(394, 131, '3', 'grande-t') + T(230, 40, '2', 'grande-t');
          txt = `Entrada 1 = ${+o.a}, entrada 3 = ${+o.b} → <b>salida 2 = ${+!!s2}</b> (función ${t === 'or' ? 'O' : 'Y'}).<table class="verdad"><tr><th>1</th><th>3</th><th>2</th></tr>${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => `<tr class="${a === +o.a && b === +o.b ? 'act' : ''}"><td>${a}</td><td>${b}</td><td>${t === 'or' ? a | b : a & b}</td></tr>`).join('')}</table>`;
          sym = root.Simbolos.porNombre(t === 'or' ? 'Válvula selectora (O)' : 'Válvula de simultaneidad (Y)');
        } else if (t === 'ar') { const inv = o.a, x = inv ? 175 : 235;
          g += rect(110, 70, 200, 110, 'cuerpo-v') + tubo('M30,125 H175', inv ? 0 : 1) + tubo('M390,125 H175', inv ? 1 : (1)) + `<circle cx="${x}" cy="125" r="30" class="bola"/><path class="muelle" d="M${x + 30},125 l8,-22 l10,44 l10,-44 l10,44 l8,-22 H310"/>` + T(210, 215, inv ? '⟵ bloqueado' : 'paso libre ⟶', 'grande-t');
          txt = inv ? 'La presión y el muelle aprietan la bola contra el asiento: <b>no pasa aire</b>.' : 'La presión vence al muelle, la bola se levanta y <b>el aire pasa</b>.'; sym = root.Simbolos.porNombre('Válvula antirretorno');
        } else if (t === 'es') { const reg = o.a, ap = o.p / 100;
          g += rect(100, 60, 220, 140, 'cuerpo-v') + tubo('M30,125 H160 V90 H260 V125 H390', ap || !reg ? 1 : 0) + tubo('M160,125 V165 H260 V125', reg ? 0 : 1) + rect(202, 10 + (1 - ap) * 52, 16, 44, 'vastago') + `<polygon class="embolo" points="196,${54 + (1 - ap) * 52} 224,${54 + (1 - ap) * 52} 210,${74 + (1 - ap) * 40}"/>` + `<circle cx="${reg ? 196 : 224}" cy="165" r="14" class="bola"/>` + T(18, 131, '1', 'grande-t') + T(404, 131, '2', 'grande-t');
          txt = reg ? `1 → 2: el antirretorno cierra y el aire pasa solo por la estrangulación: <b>caudal ${o.p} %</b>.` : '2 → 1: el antirretorno abre: <b>paso libre</b>, la regulación no actúa.'; sym = root.Simbolos.porNombre('Estranguladora unidireccional');
        } else { const p = o.p * .12, ab = p > 8;
          g += rect(140, 70, 140, 130, 'cuerpo-v') + tubo('M40,170 H210', p > 0 ? 1 : 0) + tubo('M280,125 H380', ab ? 2 : 0) + rect(180, ab ? 100 : 148, 60, 14, 'embolo') + `<path class="muelle" d="M210,${ab ? 100 : 148} l-18,-6 l36,-8 l-36,-8 l36,-8 L210,74"/>` + T(40, 155, n(p, 1) + ' bar', 'grande-t') + T(345, 108, ab ? 'escape' : '', 'azul-t');
          txt = ab ? '<b>Abierta</b>: se supera la presión tarada y el aire escapa a la atmósfera.' : '<b>Cerrada</b>: la presión no vence al muelle.';
        }
        s.esc.innerHTML = svg('0 -10 420 250', g) + `<div class="sym">${sym}</div>`; s.res.innerHTML = `<p>${txt}</p>`; });
    } },
    { id: 'hidro', t: 'Circuito oleohidráulico', d: 'Bomba, limitadora, válvula 4/3 y cilindro con carga.', run(el) {
      const s = base(el, `<label class="rango"><span>Palanca de la válvula 4/3</span><select id="pos"><option value="0">Centro (parado)</option><option value="1">Subir</option><option value="-1">Bajar</option></select></label>` + rango('Q', 'Caudal de la bomba', 2, 40, 12, 1, 'L/min') + rango('pl', 'Tarado de la limitadora', 20, 250, 120, 5, 'bar') + rango('D', 'Diámetro del émbolo', 32, 125, 63, 1, 'mm') + rango('M', 'Carga', 100, 12000, 2500, 100, 'kg'));
      let o, y = .2, e = {};
      s.on(() => { o = s.v(); });
      anim(el, (dt, t) => { const A = Math.PI * (o.D / 2000) ** 2, a = A * .5, F = o.M * 9.81, pc = F / A / 1e5, q = o.Q / 60000, pos = +o.pos, carrera = .5;
        let v = 0, p = 0, lim = false;
        if (pos === 1) { if (pc > o.pl || y >= 1) { lim = true; p = o.pl; } else { p = pc; v = q / A; } }
        else if (pos === -1) { if (y <= 0) { lim = true; p = o.pl; } else { p = 5; v = -q / a; } }
        else p = 3;
        y = Math.max(0, Math.min(1, y + v * dt / carrera));
        const H = 40 + (1 - y) * 80, fluye = (d, on) => `<path d="${d}" class="conducto ${on}" ${on ? `style="stroke-dashoffset:${-t * 30}"` : ''}/>`;
        let c = rect(60, 20, 90, 150, 'camisa') + rect(62, H + 14, 86, 154 - H, pos === 1 || pc > 0 ? 'aceite' : 'camisa') + rect(62, 22, 86, H - 22, 'aceite suave') + rect(62, H, 86, 14, 'embolo') + rect(97, H - 105, 16, 105, 'vastago') + rect(62, H - 135, 86, 30, 'carga') + T(105, H - 115, o.M + ' kg', 'blanco-t');
        c += fluye('M80,170 V200 H235 V230', pos === 1 ? 'on' : pos === -1 ? 'esc' : '') + fluye('M135,40 H265 V230', pos === -1 ? 'on' : pos === 1 ? 'esc' : '');
        c += rect(200, 230, 100, 50, 'cuerpo-v') + T(250, 261, '4/3 ' + (pos === 1 ? '↑' : pos === -1 ? '↓' : '■')) + fluye('M235,280 V345 H190 V360', 'on') + fluye('M265,280 V405', pos ? 'esc' : '') + fluye('M235,320 H360 V335', lim ? 'on' : '') + `<circle cx="235" cy="320" r="7" class="negro-f"/>` + rect(335, 335, 50, 36, 'cuerpo-v') + T(360, 358, lim ? 'abre' : 'lim.') + fluye('M360,371 V405', lim ? 'esc' : '');
        c += `<circle cx="190" cy="378" r="19" class="camisa"/><polygon class="negro-f" points="190,361 182,375 198,375"/>` + T(140, 383, 'Bomba') + rect(140, 405, 270, 25, 'aceite') + T(430, 423, 'Tanque', '', 'start') + `<circle cx="420" cy="270" r="34" class="camisa"/><line x1="420" y1="270" x2="${420 + 28 * Math.cos(Math.PI * (.75 + 1.5 * Math.min(1, p / 250)))}" y2="${270 + 28 * Math.sin(Math.PI * (.75 + 1.5 * Math.min(1, p / 250)))}" class="aguja-m"/>` + T(420, 322, n(p, 0) + ' bar');
        s.esc.innerHTML = svg('0 -100 500 535', c);
        s.res.innerHTML = `<div class="datos"><span>Presión por la carga <b>${n(pc, 1)}</b> bar</span><span>v subida <b>${n(q / A * 100, 1)}</b> cm/s</span><span>v bajada <b>${n(q / a * 100, 1)}</b> cm/s</span><span>Potencia <b>${n(p * 1e5 * q / 1000)}</b> kW</span></div><p class="res ${pc > o.pl ? 'mal' : 'bien'}">${pc > o.pl ? 'La carga exige más presión que el tarado: la limitadora abre y el cilindro no sube.' : lim ? 'Final de carrera: todo el caudal vuelve al tanque por la limitadora.' : 'Dentro del límite de presión.'}</p><p class="mini">Modelo ideal: sección anular = 50 % del émbolo, sin pérdidas, carrera 50 cm.</p>`; });
    } }
  ];
  root.Simulaciones = S;
})(window);
