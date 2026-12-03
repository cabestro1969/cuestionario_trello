/* Motor de simulación neumática + definición de componentes.
   Modelo lógico: cada red de tubos está alimentada (S>0) y/o comunicada con la atmósfera (E>0).
   S y E valen entre 0 y 1 (menor que 1 cuando el aire pasa por una estranguladora). */
(function (root) {
  'use strict';
  const P = (id, x, y, d, ex) => ({ id, x, y, d, ex: !!ex });
  const CIL = 150;

  const TIPOS = {
    fuente: { nombre: 'Toma de presión', grupo: 'Alimentación', box: [-16, -16, 32, 32], ports: [P('1', 16, 0, 'r')] },
    frl: { nombre: 'Unidad de mantenimiento', grupo: 'Alimentación', box: [-40, -22, 80, 44], ports: [P('1', -40, 0, 'l'), P('2', 40, 0, 'r')] },
    cilSE: { nombre: 'Cilindro simple efecto', grupo: 'Actuadores', box: [-70, -24, 205, 48], ports: [P('A', -60, 36, 'd')], cil: 1 },
    cilDE: { nombre: 'Cilindro doble efecto', grupo: 'Actuadores', box: [-70, -24, 205, 48], ports: [P('A', -60, 36, 'd'), P('B', 40, 36, 'd', true)], cil: 2 },
    v32: { nombre: 'Válvula 3/2', grupo: 'Válvulas distribuidoras', box: [-30, -22, 60, 44], valvula: '32',
      ports: [P('2', -15, -34, 'u'), P('1', -15, 34, 'd'), P('3', 15, 34, 'd', true)] },
    v42: { nombre: 'Válvula 4/2', grupo: 'Válvulas distribuidoras', box: [-30, -22, 60, 44], valvula: '42',
      ports: [P('4', -15, -34, 'u'), P('2', 15, -34, 'u'), P('1', -15, 34, 'd'), P('3', 15, 34, 'd', true)] },
    v52: { nombre: 'Válvula 5/2', grupo: 'Válvulas distribuidoras', box: [-30, -22, 60, 44], valvula: '52',
      ports: [P('4', -15, -34, 'u'), P('2', 15, -34, 'u'), P('5', -20, 34, 'd', true), P('1', 0, 34, 'd'), P('3', 20, 34, 'd', true)] },
    vOR: { nombre: 'Válvula selectora (O)', grupo: 'Bloqueo y caudal', box: [-36, -18, 72, 36], ports: [P('1', -46, 0, 'l', true), P('2', 0, -30, 'u'), P('3', 46, 0, 'r', true)] },
    vAND: { nombre: 'Válvula de simultaneidad (Y)', grupo: 'Bloqueo y caudal', box: [-36, -18, 72, 36], ports: [P('1', -46, 0, 'l', true), P('2', 0, -30, 'u'), P('3', 46, 0, 'r', true)] },
    antirr: { nombre: 'Válvula antirretorno', grupo: 'Bloqueo y caudal', box: [-24, -18, 48, 36], ports: [P('2', 0, -30, 'u'), P('1', 0, 30, 'd')] },
    estr: { nombre: 'Estranguladora con antirretorno', grupo: 'Bloqueo y caudal', box: [-30, -26, 60, 52], ports: [P('1', 0, -38, 'u'), P('2', 0, 38, 'd')], regulable: true },
    estrB: { nombre: 'Estranguladora bidireccional', grupo: 'Bloqueo y caudal', box: [-20, -18, 40, 36], ports: [P('1', 0, -30, 'u'), P('2', 0, 30, 'd')], regulable: true },
    mano: { nombre: 'Manómetro', grupo: 'Medida', box: [-18, -18, 36, 36], ports: [P('1', 0, 30, 'd')] }
  };

  const MANDOS = {
    pulsador: 'Pulsador (momentáneo)', enclav: 'Pulsador con enclavamiento', palanca: 'Palanca con enclavamiento',
    rodillo: 'Rodillo (final de carrera)', piloto: 'Neumático con retorno por muelle', biestable: 'Doble pilotaje neumático (biestable)'
  };

  function mandosDe(tipo) {
    return tipo === 'v32' ? Object.keys(MANDOS) : ['pulsador', 'enclav', 'palanca', 'piloto', 'biestable'];
  }

  /* Puertos de un componente, incluidos los de pilotaje según el mando elegido */
  function puertos(c) {
    const t = TIPOS[c.t];
    const l = t.ports.slice();
    if (t.valvula) {
      if (c.mando === 'piloto') l.push(P(t.valvula === '32' ? '12' : '14', -112, 0, 'l', true));
      if (c.mando === 'biestable') { l.push(P(t.valvula === '32' ? '12' : '14', -112, 0, 'l', true)); l.push(P(t.valvula === '32' ? '10' : '12', 112, 0, 'r', true)); }
    }
    return l;
  }

  /* Pasos internos [desde, hasta] (bidireccionales) de una distribuidora */
  function pasos(c) {
    const on = !!c.on;
    switch (TIPOS[c.t].valvula) {
      case '32': return c.na ? (on ? [['2', '3']] : [['1', '2']]) : (on ? [['1', '2']] : [['2', '3']]);
      case '42': return on ? [['1', '4'], ['2', '3']] : [['1', '2'], ['4', '3']];
      case '52': return on ? [['1', '4'], ['2', '3']] : [['1', '2'], ['4', '5']];
    }
    return [];
  }

  function crear(circ) {
    circ.comps.forEach(c => {
      if (TIPOS[c.t].cil) { c.pos = 0; c.vel = 0; }
      if (TIPOS[c.t].valvula) { c.on = false; c.manual = !!(c.manual && (c.mando === 'enclav' || c.mando === 'palanca')); if (c.mando === 'pulsador') c.manual = false; c.manual = false; }
      if (TIPOS[c.t].regulable && c.k == null) c.k = 0.25;
    });
    return circ;
  }

  function redes(circ) {
    const padre = {}, cableado = {};
    const find = a => { while (padre[a] !== a) { padre[a] = padre[padre[a]]; a = padre[a]; } return a; };
    circ.comps.forEach(c => puertos(c).forEach(p => { const k = c.id + ':' + p.id; padre[k] = k; }));
    circ.wires.forEach(w => {
      const a = w.a, b = w.b;
      if (padre[a] === undefined || padre[b] === undefined) return;
      cableado[a] = cableado[b] = true;
      padre[find(a)] = find(b);
    });
    return { find, cableado };
  }

  function resolver(circ) {
    const { find, cableado } = redes(circ);
    const S = {}, E = {};
    const net = (c, p) => find(c.id + ':' + p);
    const sup = [], exh = [], fuentes = [];
    circ.comps.forEach(c => {
      puertos(c).forEach(p => { if (p.ex && !cableado[c.id + ':' + p.id]) E[net(c, p.id)] = 1; });
      const ambos = (a, b, k = 1) => { sup.push([a, b, k], [b, a, k]); exh.push([a, b, k], [b, a, k]); };
      const uno = (a, b, k = 1) => { sup.push([a, b, k]); exh.push([a, b, k]); };
      if (c.t === 'fuente') fuentes.push(net(c, '1'));
      else if (c.t === 'frl') ambos(net(c, '1'), net(c, '2'));
      else if (TIPOS[c.t].valvula) pasos(c).forEach(([a, b]) => ambos(net(c, a), net(c, b)));
      else if (c.t === 'antirr') uno(net(c, '1'), net(c, '2'));
      else if (c.t === 'estr') { uno(net(c, '2'), net(c, '1'), 1); uno(net(c, '1'), net(c, '2'), c.k); }
      else if (c.t === 'estrB') ambos(net(c, '1'), net(c, '2'), c.k);
    });
    fuentes.forEach(n => S[n] = 1);
    const ors = circ.comps.filter(c => c.t === 'vOR'), ands = circ.comps.filter(c => c.t === 'vAND');
    // Alimentación (punto fijo)
    for (let i = 0, cambia = true; cambia && i < 60; i++) {
      cambia = false;
      const sube = (n, v) => { if (v > (S[n] || 0) + 1e-9) { S[n] = v; cambia = true; } };
      sup.forEach(([a, b, k]) => sube(b, Math.min(S[a] || 0, k)));
      ors.forEach(c => sube(net(c, '2'), Math.max(S[net(c, '1')] || 0, S[net(c, '3')] || 0)));
      ands.forEach(c => sube(net(c, '2'), Math.min(S[net(c, '1')] || 0, S[net(c, '3')] || 0)));
    }
    // Escape: E[a] se obtiene a partir de E[b] si el aire puede ir de a hacia b
    for (let i = 0, cambia = true; cambia && i < 60; i++) {
      cambia = false;
      const sube = (n, v) => { if (v > (E[n] || 0) + 1e-9) { E[n] = v; cambia = true; } };
      exh.forEach(([a, b, k]) => sube(a, Math.min(E[b] || 0, k)));
      ors.concat(ands).forEach(c => ['1', '3'].forEach(p => { if (!S[net(c, p)]) sube(net(c, '2'), E[net(c, p)] || 0); }));
    }
    return { S: (c, p) => S[net(c, p)] || 0, E: (c, p) => E[net(c, p)] || 0, red: k => ({ s: S[find(k)] || 0, e: E[find(k)] || 0 }) };
  }

  function actualizarValvulas(circ, r) {
    let cambia = false;
    circ.comps.forEach(c => {
      const t = TIPOS[c.t];
      if (!t.valvula) return;
      let on = c.on;
      if (c.mando === 'pulsador' || c.mando === 'enclav' || c.mando === 'palanca') on = !!c.manual;
      else if (c.mando === 'rodillo') {
        const cil = circ.comps.find(x => x.id === c.cil);
        on = !!cil && (c.fin === 'dentro' ? cil.pos <= 0.02 : cil.pos >= 0.98);
        if (c.manual) on = true;
      } else {
        const ps = puertos(c).filter(p => p.d === 'l' || p.d === 'r');
        const izq = ps[0] && r.S(c, ps[0].id) > 0;
        if (c.mando === 'piloto') on = !!izq;
        else {
          const der = ps[1] && r.S(c, ps[1].id) > 0;
          if (izq && !der) on = true; else if (der && !izq) on = false;
        }
        if (c.manual) on = true;
      }
      if (on !== c.on) { c.on = on; cambia = true; }
    });
    return cambia;
  }

  function paso(circ, dt) {
    let r = resolver(circ);
    for (let i = 0; i < 12 && actualizarValvulas(circ, r); i++) r = resolver(circ);
    circ.comps.forEach(c => {
      const t = TIPOS[c.t];
      if (!t.cil) return;
      let v = 0;
      if (t.cil === 1) {
        if (r.S(c, 'A') > 0) v = r.S(c, 'A'); else if (r.E(c, 'A') > 0) v = -r.E(c, 'A');
      } else {
        const sa = r.S(c, 'A'), sb = r.S(c, 'B');
        if (sa > 0 && !sb) v = Math.min(sa, r.E(c, 'B'));
        else if (sb > 0 && !sa) v = -Math.min(sb, r.E(c, 'A'));
      }
      const antes = c.pos;
      c.pos = Math.max(0, Math.min(1, c.pos + v * dt * 1.1));
      c.vel = c.pos === antes ? 0 : v;
    });
    return r;
  }

  /* Ejecuta el circuito un tiempo (para corregir retos) */
  function correr(circ, seg, cada) {
    for (let t = 0; t < seg; t += 0.02) { paso(circ, 0.02); if (cada) cada(t); }
  }

  root.Motor = { TIPOS, MANDOS, CIL, mandosDe, puertos, pasos, crear, resolver, paso, correr };
})(typeof window !== 'undefined' ? window : globalThis);
