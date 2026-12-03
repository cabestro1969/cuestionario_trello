/* Dibujo SVG de símbolos neumáticos e hidráulicos (elaboración propia) */
(function (root) {
  'use strict';
  const M = root.Motor;
  const L = (x1, y1, x2, y2, c = '') => `<line class="s ${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const R = (x, y, w, h, c = 'cuerpo') => `<rect class="s ${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const C = (x, y, r, c = 'cuerpo') => `<circle class="s ${c}" cx="${x}" cy="${y}" r="${r}"/>`;
  const PA = (d, c = '') => `<path class="s ${c}" d="${d}"/>`;
  const TXT = (x, y, t, c = 'num') => `<text class="${c}" x="${x}" y="${y}">${t}</text>`;
  function flecha(x1, y1, x2, y2) {
    const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${(x2 - 8 * Math.cos(a + d)).toFixed(1)},${(y2 - 8 * Math.sin(a + d)).toFixed(1)}`;
    return L(x1, y1, x2, y2) + `<polygon class="negro" points="${x2},${y2} ${p(.42)} ${p(-.42)}"/>`;
  }
  const cierre = (x, y, d) => L(x, y, x, y + d) + L(x - 5, y + d, x + 5, y + d);
  const escape = (x, y) => L(x, y, x, y + 5) + `<polygon class="s blanco" points="${x - 7},${y + 5} ${x + 7},${y + 5} ${x},${y + 15}"/>`;
  const muelle = (x, y, w, h = 8, n = 4) => {
    let d = `M${x},${y}`; const s = w / (n * 2);
    for (let i = 0; i < n * 2; i++) d += ` L${x + s * (i + .5)},${y + (i % 2 ? h : -h)}`;
    return PA(d + ` L${x + w},${y}`);
  };

  /* Casilla de una válvula con su borde izquierdo en x0 (ancho 60, alto 44) */
  function casilla(v, on, na, x0) {
    const X = u => x0 + 30 + u;
    let g = R(x0, -22, 60, 44);
    const F = (a, ya, b, yb) => flecha(X(a), ya, X(b), yb);
    const T = (u, arriba) => cierre(X(u), arriba ? -22 : 22, arriba ? 9 : -9);
    if (v === '32') {
      const paso12 = na ? !on : on;
      if (paso12) g += F(-15, 22, -15, -22) + T(15, false);
      else if (!na) g += F(-15, -22, 15, 22) + T(-15, false);
      else g += F(-15, -22, 15, 22) + T(-15, false);
    } else if (v === '42') {
      g += on ? F(-15, 22, -15, -22) + F(15, -22, 15, 22) : F(-15, 22, 15, -22) + F(-15, -22, 15, 22);
    } else {
      g += on ? F(0, 22, -15, -22) + F(15, -22, 20, 22) + T(-20, false) : F(0, 22, 15, -22) + F(-15, -22, -20, 22) + T(20, false);
    }
    return g;
  }

  function accionamiento(mando, x) { // dibujado a la izquierda de x
    if (mando === 'pulsador') return L(x, -7, x - 20, -7) + L(x, 7, x - 20, 7) + PA(`M${x - 20},-12 Q${x - 32},0 ${x - 20},12 Z`, 'cuerpo');
    if (mando === 'enclav') return L(x, -7, x - 22, -7) + L(x, 7, x - 22, 7) + L(x - 22, -12, x - 22, 12) + PA(`M${x},-7 l-5,0 l-4,6 l-4,-6 l-3,0 M${x - 9},-1 v-9`);
    if (mando === 'palanca') return L(x, -7, x - 18, -7) + L(x, 7, x - 18, 7) + L(x - 18, 12, x - 18, -16) + C(x - 18, -19, 3.5, 'blanco');
    if (mando === 'rodillo') return L(x, -7, x - 14, -7) + L(x, 7, x - 14, 7) + C(x - 21, 0, 8, 'blanco') + C(x - 21, 0, 2.5, 'negro');
    return `<polygon class="s blanco" points="${x - 14},-7 ${x - 14},7 ${x},0"/>`;
  }

  function dibujoValvula(c) {
    const v = M.TIPOS[c.t].valvula, off = c.on ? 60 : 0;
    let g = `<g class="corredera" style="transform:translateX(${off}px)">`;
    g += casilla(v, true, c.na, -90) + casilla(v, false, c.na, -30);
    const izq = -90, der = 30;
    g += accionamiento(c.mando, izq);
    if (c.mando === 'biestable') g += `<polygon class="s blanco" points="${der + 14},-7 ${der + 14},7 ${der},0"/>`;
    else g += muelle(der, 0, 24);
    g += `<rect class="tirador" data-act="1" x="${izq - 34}" y="-24" width="${c.mando === 'piloto' || c.mando === 'biestable' ? 94 : 94}" height="48"/>`;
    g += '</g>';
    if (c.mando === 'piloto' || c.mando === 'biestable') g += L(-112, 0, -104 + off, 0, 'trazo');
    if (c.mando === 'biestable') g += L(112, 0, 44 + off, 0, 'trazo');
    return g;
  }

  /* Dibujo de un componente centrado en (0,0) */
  function componente(c) {
    const t = M.TIPOS[c.t];
    let g = '';
    if (t.valvula) {
      g = dibujoValvula(c);
      M.puertos(c).forEach(p => {
        if (p.d === 'u') g += L(p.x, -22, p.x, p.y);
        if (p.d === 'd') g += L(p.x, 22, p.x, p.y);
      });
    } else if (t.cil) {
      const x = -62 + (c.pos || 0) * 92;
      g += R(-70, -22, 140, 44);
      g += `<rect class="camaraA" x="-69" y="-21" width="${x + 69}" height="42"/>`;
      if (t.cil === 2) g += `<rect class="camaraB" x="${x + 10}" y="-21" width="${69 - x - 10}" height="42"/>`;
      if (c.t === 'cilSE') g += muelle(x + 10, 0, 60 - x, 17, 4);
      g += R(x, -22, 10, 44, 'blanco') + R(x + 10, -5, 108, 10, 'blanco') + R(x + 118, -9, 16, 18, 'cuerpo');
      g += L(-60, 22, -60, 36);
      if (t.cil === 2) g += L(40, 22, 40, 36);
    } else if (c.t === 'fuente') g = C(0, 0, 12, 'blanco') + C(0, 0, 4, 'negro') + L(12, 0, 16, 0);
    else if (c.t === 'frl') g = R(-34, -20, 68, 40) + L(-20, -20, -20, 20, 'trazo') + C(2, 0, 15, 'blanco') + flecha(-6, 8, 11, -9) + L(26, -20, 26, -8) + L(-40, 0, -34, 0) + L(34, 0, 40, 0);
    else if (c.t === 'vOR') g = R(-36, -18, 72, 36) + L(-46, 0, -26, 0) + L(46, 0, 22, 0) + L(0, -30, 0, 0) + PA('M-26,0 L-14,-10 M-26,0 L-14,10 M26,0 L14,-10 M26,0 L14,10 M-6,0 L14,0') + C(-13, 0, 7, 'blanco');
    else if (c.t === 'vAND') g = R(-36, -18, 72, 36) + L(-46, 0, 46, 0) + L(-24, -9, -24, 9) + L(24, -9, 24, 9) + L(0, -30, 0, -18) + L(-10, -18, -10, -9) + L(10, -18, 10, -9) + L(-10, 18, -10, 9) + L(10, 18, 10, 9);
    else if (c.t === 'antirr') g = L(0, -30, 0, -8) + L(0, 30, 0, 10) + C(0, 2, 8, 'blanco') + PA('M-12,-1 L0,14 L12,-1');
    else if (c.t === 'estr') g = R(-30, -26, 60, 52) + L(0, -38, 0, 38) + L(0, -18, 22, -18) + L(22, -18, 22, -8) + L(0, 18, 22, 18) + L(22, 18, 22, 9) + C(22, 1, 7, 'blanco') + PA('M11,-3 L22,12 L33,-3') + PA('M-7,-10 Q-1,0 -7,10 M7,-10 Q1,0 7,10') + flecha(-22, 14, 10, -12);
    else if (c.t === 'estrB') g = R(-20, -18, 40, 36) + L(0, -30, 0, 30) + PA('M-8,-11 Q-1,0 -8,11 M8,-11 Q1,0 8,11') + flecha(-17, 14, 16, -13);
    else if (c.t === 'mano') g = C(0, 0, 16, 'blanco') + `<g class="aguja">${flecha(-8, 8, 9, -9)}</g>` + L(0, 16, 0, 30);
    return g;
  }

  function svg(vb, cont, cls = 'simbolo') { return `<svg class="${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${cont}</svg>`; }
  function valvulaSVG(o) {
    const c = Object.assign({ t: 'v32', mando: 'pulsador', on: false }, o);
    let g = componente(c);
    M.puertos(c).forEach(p => { if (p.ex && p.d === 'd') g += escape(p.x, p.y); if (p.d === 'u') g += TXT(p.x + 4, p.y + 6, p.id); if (p.d === 'd') g += TXT(p.x + 4, 33, p.id); });
    return svg('-130 -48 260 100', g);
  }
  const comp = (t, vb, extra) => svg(vb, componente(Object.assign({ t, pos: 0, k: .3 }, extra)));

  const circB = (inner, lineas) => svg('-45 -35 90 70', lineas + C(-5, 0, 18, 'blanco') + inner);
  const tri = (pts, lleno) => `<polygon class="s ${lleno ? 'negro' : 'blanco'}" points="${pts}"/>`;
  const eje = L(13, -4, 34, -4) + L(13, 4, 34, 4), tubos = L(-5, -34, -5, -18) + L(-5, 18, -5, 34);
  const rombo = extra => svg('-45 -32 90 64', PA('M-22,0 L0,-22 L22,0 L0,22 Z', 'cuerpo') + L(-42, 0, -22, 0) + L(22, 0, 42, 0) + extra);
  const mandoSVG = m => svg('-48 -28 80 56', accionamiento(m, 4) + PA('M24,-20 L4,-20 L4,20 L24,20'));
  const pinza = (angular, simple) => svg('-60 -30 120 60', R(-12, -16, 62, 32) + L(-34, 0, -12, 0) + (angular ? PA('M-34,0 L-50,-16 M-34,0 L-50,16 M-48,-22 Q-34,0 -48,22') : PA('M-34,-14 V14 M-44,-14 H-34 M-44,14 H-34') + flecha(-44, -24, -44, -15) + flecha(-44, 24, -44, 15)) + L(0, 16, 0, 28) + (simple ? muelle(14, 0, 34, 12, 3) : L(18, -16, 18, 16) + L(40, 16, 40, 28)));

  const LISTA = [
    ['Conexiones', 'Unión de tuberías', svg('-40 -25 80 50', L(-30, 0, 30, 0) + L(0, -20, 0, 20) + C(0, 0, 4, 'negro'))],
    ['Conexiones', 'Cruce de tuberías', svg('-40 -25 80 50', L(-30, 0, 30, 0) + L(0, -20, 0, 20))],
    ['Conexiones', 'Fuente de presión', comp('fuente', '-30 -25 60 50')],
    ['Conexiones', 'Escape sin rosca', svg('-30 -20 60 40', L(0, -14, 0, -4) + tri('-12,-4 12,-4 0,10'))],
    ['Conexiones', 'Escape con rosca', svg('-30 -25 60 50', L(-14, -16, 14, -16) + L(0, -16, 0, 0) + tri('-11,0 11,0 0,14'))],
    ['Conexiones', 'Retorno a tanque', svg('-30 -25 60 50', L(0, -20, 0, 14) + PA('M-14,0 V14 H14 V0'))],
    ['Medida y mantenimiento', 'Manómetro', comp('mano', '-30 -24 60 58')],
    ['Medida y mantenimiento', 'Termómetro', svg('-30 -24 60 58', C(0, 0, 16, 'blanco') + L(0, -10, 0, 4) + C(0, 6, 4, 'negro') + L(0, 16, 0, 30))],
    ['Medida y mantenimiento', 'Indicador óptico', svg('-30 -24 60 58', C(0, 0, 16, 'blanco') + PA('M-11,-11 L11,11 M-11,11 L11,-11') + L(0, 16, 0, 30))],
    ['Medida y mantenimiento', 'Filtro', rombo(L(0, -22, 0, 22, 'trazo'))],
    ['Medida y mantenimiento', 'Filtro con drenador de condensado', rombo(L(0, -22, 0, 22, 'trazo') + PA('M-9,13 H9'))],
    ['Medida y mantenimiento', 'Lubricador', rombo(L(0, -22, 0, -6))],
    ['Medida y mantenimiento', 'Unidad de mantenimiento', comp('frl', '-48 -28 96 56')],
    ['Bombas, compresores y motores', 'Compresor de aire', circB(tri('-12,-8 2,-8 -5,-18'), tubos + eje)],
    ['Bombas, compresores y motores', 'Bomba hidráulica', circB(tri('-12,-8 2,-8 -5,-18', 1), tubos + eje)],
    ['Bombas, compresores y motores', 'Depósito neumático', svg('-50 -25 100 50', `<rect class="s blanco" x="-30" y="-17" width="68" height="34" rx="17"/>` + L(-48, 0, -12, 0) + tri('-24,0 -12,-7 -12,7'))],
    ['Bombas, compresores y motores', 'Depósito hidráulico', svg('-50 -25 100 50', `<rect class="s blanco" x="-30" y="-17" width="68" height="34" rx="17"/>` + L(-48, 0, -12, 0) + tri('-24,0 -12,-7 -12,7', 1))],
    ['Bombas, compresores y motores', 'Motor neumático de un sentido', circB(tri('-12,18 2,18 -5,8'), L(-5, 18, -5, 34) + eje)],
    ['Bombas, compresores y motores', 'Motor neumático de dos sentidos', circB(tri('-12,18 2,18 -5,8') + tri('-12,-18 2,-18 -5,-8'), tubos + eje)],
    ['Bombas, compresores y motores', 'Motor hidráulico de un sentido', circB(tri('-12,18 2,18 -5,8', 1), L(-5, 18, -5, 34) + eje)],
    ['Bombas, compresores y motores', 'Motor hidráulico de dos sentidos', circB(tri('-12,18 2,18 -5,8', 1) + tri('-12,-18 2,-18 -5,-8', 1), tubos + eje)],
    ['Bombas, compresores y motores', 'Cilindro basculante', svg('-45 -30 90 60', PA('M-8,-24 Q22,-24 22,0 Q22,24 -8,24 Z', 'blanco') + L(-36, -13, -8, -13) + L(-36, 13, -8, 13) + tri('-8,-18 -8,-8 0,-13') + tri('-8,8 -8,18 0,13') + L(21, -5, 40, -5) + L(21, 5, 40, 5))],
    ['Actuadores', 'Cilindro de simple efecto (retorno externo)', svg('-80 -28 220 70', R(-70, -22, 140, 44) + R(-48, -22, 10, 44, 'blanco') + R(-38, -5, 140, 10, 'blanco') + L(-60, 22, -60, 36))],
    ['Actuadores', 'Cilindro de simple efecto (retorno por muelle)', comp('cilSE', '-80 -28 220 70')],
    ['Actuadores', 'Cilindro de doble efecto', comp('cilDE', '-80 -28 220 70')],
    ['Actuadores', 'Cilindro de doble efecto y doble vástago', svg('-130 -28 260 70', R(-70, -22, 140, 44) + R(-112, -5, 224, 10, 'blanco') + R(-5, -22, 10, 44, 'blanco') + L(-55, 22, -55, 36) + L(55, 22, 55, 36))],
    ['Actuadores', 'Pinza angular de simple efecto', pinza(true, true)],
    ['Actuadores', 'Pinza paralela de simple efecto', pinza(false, true)],
    ['Actuadores', 'Pinza angular de doble efecto', pinza(true, false)],
    ['Actuadores', 'Pinza paralela de doble efecto', pinza(false, false)],
    ['Accionamientos', 'Mando manual general', svg('-48 -28 80 56', L(4, -7, -20, -7) + L(4, 7, -20, 7) + L(-20, -13, -20, 13) + PA('M24,-20 L4,-20 L4,20 L24,20'))],
    ['Accionamientos', 'Pulsador de seta', mandoSVG('pulsador')],
    ['Accionamientos', 'Mando con enclavamiento', mandoSVG('enclav')],
    ['Accionamientos', 'Mando por palanca', mandoSVG('palanca')],
    ['Accionamientos', 'Retorno por muelle', svg('-48 -28 80 56', muelle(-34, 0, 38, 10, 3) + PA('M24,-20 L4,-20 L4,20 L24,20'))],
    ['Accionamientos', 'Rodillo palpador', mandoSVG('rodillo')],
    ['Accionamientos', 'Pilotaje neumático', svg('-48 -28 80 56', L(-36, 0, -14, 0) + accionamiento('piloto', 4) + PA('M24,-20 L4,-20 L4,20 L24,20'))],
    ['Accionamientos', 'Pilotaje hidráulico', svg('-48 -28 80 56', L(-36, 0, -10, 0) + tri('-10,-7 -10,7 4,0', 1) + PA('M24,-20 L4,-20 L4,20 L24,20'))],
    ['Válvulas distribuidoras', 'Válvula 3/2 normalmente cerrada', valvulaSVG({ t: 'v32' })],
    ['Válvulas distribuidoras', 'Válvula 3/2 normalmente abierta', valvulaSVG({ t: 'v32', na: true })],
    ['Válvulas distribuidoras', 'Válvula 4/2', valvulaSVG({ t: 'v42' })],
    ['Válvulas distribuidoras', 'Válvula 5/2', valvulaSVG({ t: 'v52' })],
    ['Válvulas distribuidoras', 'Válvula 3/2 pilotada por presión', valvulaSVG({ t: 'v32', mando: 'biestable' })],
    ['Válvulas distribuidoras', 'Válvula 5/2 pilotada por presión', valvulaSVG({ t: 'v52', mando: 'biestable' })],
    ['Válvulas distribuidoras', 'Válvula 5/3 de centro cerrado', cinco3(false)],
    ['Válvulas distribuidoras', 'Válvula 5/3 de centro a escape', cinco3(true)],
    ['Bloqueo y caudal', 'Válvula antirretorno', comp('antirr', '-30 -34 60 68')],
    ['Bloqueo y caudal', 'Válvula selectora (O)', comp('vOR', '-52 -34 104 58')],
    ['Bloqueo y caudal', 'Válvula de simultaneidad (Y)', comp('vAND', '-52 -34 104 58')],
    ['Bloqueo y caudal', 'Estranguladora unidireccional', comp('estr', '-40 -42 80 84')],
    ['Bloqueo y caudal', 'Estranguladora bidireccional', comp('estrB', '-30 -34 60 68')],
    ['Bloqueo y caudal', 'Válvula de escape rápido', svg('-52 -34 104 62', R(-32, -18, 64, 36) + L(-46, 0, -22, 0) + C(-9, 0, 7, 'blanco') + PA('M-22,0 L-10,-10 M-22,0 L-10,10 M-2,0 H22 M22,0 L10,-10 M22,0 L10,10') + L(0, -30, 0, 0) + tri('32,-8 32,8 44,0'))],
    ['Bloqueo y caudal', 'Eyector de vacío', svg('-52 -30 104 62', R(-30, -18, 60, 36) + L(-46, -4, 46, -4) + PA('M-18,-14 Q0,2 18,-14 M-18,6 Q0,-10 18,6') + L(0, -4, 0, 30) + TXT(5, 29, 'V'))]
  ].map(a => ({ grupo: a[0], nombre: a[1], svg: a[2] }));

  function cinco3(escapeCentro) {
    const caja = x0 => { const X = u => x0 + 30 + u; return { X }; };
    let g = casilla('52', true, false, -90) + R(-30, -22, 60, 44) + casilla('52', false, false, 30);
    const { X } = caja(-30);
    if (!escapeCentro) g += [-15, 15].map(u => cierre(X(u), -22, 9)).join('') + [-20, 0, 20].map(u => cierre(X(u), 22, -9)).join('');
    else g += flecha(X(-15), -22, X(-20), 22) + flecha(X(15), -22, X(20), 22) + cierre(X(0), 22, -9);
    g += muelle(-112, 0, 22, 8, 3) + muelle(90, 0, 22, 8, 3);
    [[-15, '4'], [15, '2']].forEach(([x, n]) => g += L(x, -22, x, -32) + TXT(x + 4, -28, n));
    [[-20, '5'], [0, '1'], [20, '3']].forEach(([x, n]) => g += L(x, 22, x, 34) + TXT(x + 3, 35, n));
    return svg('-120 -40 240 82', g);
  }

  root.Simbolos = { componente, escape, flecha, valvulaSVG, LISTA, porNombre: n => LISTA.find(s => s.nombre === n).svg };
})(window);
