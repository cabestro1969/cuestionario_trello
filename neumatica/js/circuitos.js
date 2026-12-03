/* Biblioteca de circuitos resueltos y retos del laboratorio */
(function (root) {
  'use strict';
  // c(id, tipo, x, y, etiqueta, extra)  ·  w('a:puerto','b:puerto', yTramo)
  const c = (id, t, x, y, n, extra) => Object.assign({ id, t, x, y, n }, extra);
  const w = (a, b, y) => (y == null ? { a, b } : { a, b, y });
  const base = (x = 70, y = 590) => [c('src', 'fuente', x, y, ''), c('frl', 'frl', x + 90, y, '0.1')];
  const W0 = w('src:1', 'frl:1');
  const sen = (id, x, n, mando, extra, y = 480) => c(id, 'v32', x, y, n, Object.assign({ mando }, extra));

  const EJ = [];
  const add = (id, titulo, origen, desc, comps, wires, pasos) => EJ.push({ id, titulo, origen, desc, comps, wires, pasos });

  add('se', '1 · Mando de un cilindro de simple efecto', 'PDF · aplicación 1',
    'Una válvula 3/2 con enclavamiento gobierna un cilindro de simple efecto con retorno por muelle.',
    [...base(150), c('a', 'cilSE', 480, 140, '1.0'), c('v', 'v32', 440, 350, '1.1', { mando: 'enclav' })],
    [w('src:1', 'frl:1'), w('frl:2', 'v:1'), w('v:2', 'a:A')],
    ['Acciona 1.1: el aire pasa de 1 a 2 y el vástago sale.', 'Desenclava 1.1: el muelle recupera el cilindro y el aire escapa por 3.']);

  add('de', '2 · Cilindro de doble efecto con válvula 5/2', 'PDF · aplicación 2',
    'La 5/2 envía aire a una cámara mientras la otra escapa.',
    [...base(150), c('a', 'cilDE', 480, 140, '1.0'), c('v', 'v52', 480, 350, '1.1', { mando: 'enclav' })],
    [W0, w('frl:2', 'v:1'), w('v:4', 'a:A'), w('v:2', 'a:B')],
    ['En reposo 1→2: el cilindro está retraído.', 'Al accionar 1.1 (1→4, 2→3) el vástago sale.']);

  const dobleBase = (cil = 'cilDE', y = 110) => [...base(), c('a', cil, 520, y, '1.0'), c('m', 'v52', 520, 300, '1.1', { mando: 'biestable' })];
  const dobleW = [W0, w('frl:2', 'm:1', 560), w('m:4', 'a:A'), w('m:2', 'a:B')];

  add('av', '3 · Pulsadores de avance y retroceso', 'PDF · aplicación 3 · mando indirecto',
    'Dos válvulas 3/2 pilotan una 5/2 biestable: mando indirecto con memoria.',
    [...dobleBase(), sen('p', 330, '1.2', 'pulsador'), sen('q', 780, '1.3', 'pulsador')],
    [...dobleW, w('frl:2', 'p:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'm:14'), w('q:2', 'm:12')],
    ['Pulsa 1.2 y suelta: el cilindro sale y se queda fuera.', 'Pulsa 1.3: el cilindro entra.']);

  add('regR', '4a · Regulación de velocidad en el retroceso', 'PDF · aplicación 4',
    'La estranguladora unidireccional frena el aire que abandona la cámara del émbolo durante el retroceso.',
    [...dobleBase('cilDE', 70), c('r', 'estr', 460, 195, '1.01', { k: .22 }), sen('p', 330, '1.2', 'pulsador'), sen('q', 780, '1.3', 'pulsador')],
    [W0, w('frl:2', 'm:1', 560), w('a:A', 'r:1'), w('r:2', 'm:4'), w('m:2', 'a:B'), w('frl:2', 'p:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'm:14'), w('q:2', 'm:12')],
    ['Avance (1.2): el aire entra libre por el antirretorno.', 'Retroceso (1.3): el escape pasa por la estrangulación y el vástago entra despacio.']);

  add('regA', '4b · Regulación de velocidad en el avance', 'Prezi 2ª parte',
    'Se estrangula el escape de la cámara del vástago: avance lento y estable.',
    [...dobleBase('cilDE', 70), c('r', 'estr', 600, 195, '1.02', { k: .22 }), sen('p', 330, '1.2', 'pulsador'), sen('q', 780, '1.3', 'pulsador')],
    [W0, w('frl:2', 'm:1', 560), w('m:4', 'a:A'), w('a:B', 'r:1'), w('r:2', 'm:2'), w('frl:2', 'p:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'm:14'), w('q:2', 'm:12')],
    ['Pulsa 1.2: avance lento.', 'Pulsa 1.3: retroceso rápido.']);

  add('reg2', '4c · Regulación en avance y retroceso', 'Prezi 2ª parte',
    'Dos estranguladoras: cada sentido se ajusta por separado (selecciónalas en modo Editar para cambiar la apertura).',
    [...dobleBase('cilDE', 70), c('r', 'estr', 460, 195, '1.01', { k: .3 }), c('s', 'estr', 600, 195, '1.02', { k: .15 }), sen('p', 330, '1.2', 'pulsador'), sen('q', 780, '1.3', 'pulsador')],
    [W0, w('frl:2', 'm:1', 560), w('a:A', 'r:1'), w('r:2', 'm:4'), w('a:B', 's:1'), w('s:2', 'm:2'), w('frl:2', 'p:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'm:14'), w('q:2', 'm:12')],
    ['Pulsa 1.2 y luego 1.3 y compara las velocidades.']);

  add('fc', '5 · Retorno automático con final de carrera', 'PDF · aplicación 5',
    'La válvula de rodillo 1.3 detecta el vástago fuera y ordena el retroceso.',
    [...dobleBase(), sen('p', 330, '1.2', 'pulsador'), sen('q', 780, '1.3', 'rodillo', { cil: 'a', fin: 'fuera' })],
    [...dobleW, w('frl:2', 'p:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'm:14'), w('q:2', 'm:12')],
    ['Pulsa brevemente 1.2: el cilindro sale y vuelve solo.']);

  const logica = (id, tipo, titulo, origen, desc, pasos) => add(id, titulo, origen, desc,
    [...dobleBase(), c('o', tipo, 280, 390, '1.6'), sen('p', 190, '1.2', 'enclav'), sen('r', 480, '1.4', 'enclav'), sen('q', 780, '1.3', 'pulsador')],
    [...dobleW, w('frl:2', 'p:1', 560), w('frl:2', 'r:1', 560), w('frl:2', 'q:1', 560), w('p:2', 'o:1'), w('r:2', 'o:3'), w('o:2', 'm:14'), w('q:2', 'm:12')], pasos);
  logica('or', 'vOR', '6 · La puerta O (OR)', 'PDF · aplicación 6', 'El avance puede ordenarse desde 1.2 O desde 1.4.',
    ['Acciona 1.2 o 1.4: el cilindro avanza.', 'Con ambas en reposo, pulsa 1.3: retrocede.']);
  logica('and', 'vAND', '7 · La puerta Y (AND)', 'PDF · aplicación 7 · mando condicional', 'Mando de seguridad: solo avanza si 1.2 Y 1.4 están accionadas a la vez.',
    ['Acciona solo una: no ocurre nada.', 'Acciona las dos: avanza.', 'Desactiva alguna y pulsa 1.3: retrocede.']);

  add('serie', '8 · Mando condicional con válvulas en serie', 'Prezi 2ª parte',
    'La función Y sin válvula de simultaneidad: la salida de 1.2 alimenta a 1.4.',
    [...base(), c('a', 'cilSE', 480, 120, '1.0'), c('r', 'v32', 420, 300, '1.4', { mando: 'enclav' }), c('p', 'v32', 420, 450, '1.2', { mando: 'enclav' })],
    [W0, w('frl:2', 'p:1', 560), w('p:2', 'r:1'), w('r:2', 'a:A')],
    ['El cilindro solo sale con las dos válvulas accionadas.']);

  add('dos', '9 · Simple efecto desde dos posiciones', 'Prezi 2ª parte',
    'La válvula selectora evita que el aire de un pulsador se escape por el escape del otro.',
    [...base(), c('a', 'cilSE', 480, 130, '1.0'), c('o', 'vOR', 420, 310, '1.6'), sen('p', 300, '1.2', 'pulsador'), sen('r', 620, '1.4', 'pulsador')],
    [W0, w('frl:2', 'p:1', 560), w('frl:2', 'r:1', 560), w('p:2', 'o:1'), w('r:2', 'o:3'), w('o:2', 'a:A')],
    ['Cualquiera de los dos pulsadores saca el vástago.']);

  add('ind', '10 · Mando indirecto de un cilindro', 'Prezi 2ª parte',
    'Un pequeño pulsador pilota la válvula principal 5/2 (retorno por muelle).',
    [...base(), c('a', 'cilDE', 520, 120, '1.0'), c('m', 'v52', 520, 310, '1.1', { mando: 'piloto' }), sen('p', 300, '1.2', 'pulsador')],
    [W0, w('frl:2', 'm:1', 560), w('m:4', 'a:A'), w('m:2', 'a:B'), w('frl:2', 'p:1', 560), w('p:2', 'm:14')],
    ['Mantén pulsada 1.2: avanza. Suelta: retrocede.']);

  add('cuatro', '11 · Mando desde 4 posiciones con regulación', 'Prezi 2ª parte',
    'Tres válvulas selectoras en cascada reúnen cuatro señales de avance; la velocidad de avance está regulada.',
    [...base(40, 640), c('a', 'cilDE', 600, 60, '1.0'), c('s', 'estr', 680, 150, '1.02', { k: .25 }), c('m', 'v52', 600, 250, '1.1', { mando: 'piloto' }),
      c('o3', 'vOR', 410, 325, '1.10'), c('o1', 'vOR', 245, 420, '1.6'), c('o2', 'vOR', 705, 420, '1.8'),
      sen('p1', 130, '1.2', 'pulsador', null, 540), sen('p2', 365, '1.4', 'pulsador', null, 540), sen('p3', 600, '1.12', 'pulsador', null, 540), sen('p4', 835, '1.14', 'pulsador', null, 540)],
    [W0, w('frl:2', 'p1:1', 605), w('frl:2', 'p2:1', 605), w('frl:2', 'p3:1', 605), w('frl:2', 'p4:1', 605), w('frl:2', 'm:1', 605),
      w('p1:2', 'o1:1'), w('p2:2', 'o1:3'), w('p3:2', 'o2:1'), w('p4:2', 'o2:3'), w('o1:2', 'o3:1'), w('o2:2', 'o3:3'), w('o3:2', 'm:14'), w('m:4', 'a:A'), w('a:B', 's:1'), w('s:2', 'm:2')],
    ['Mantén pulsada cualquiera de las cuatro válvulas.']);

  add('vaiven', '12 · Vaivén automático', 'Ampliación',
    'Dos finales de carrera generan un ciclo continuo mientras la válvula de marcha 1.2 esté enclavada.',
    [...dobleBase(), sen('p', 160, '1.2', 'enclav'), sen('i', 395, '1.4', 'rodillo', { cil: 'a', fin: 'dentro' }, 380), sen('f', 780, '1.3', 'rodillo', { cil: 'a', fin: 'fuera' })],
    [...dobleW, w('frl:2', 'p:1', 560), w('p:2', 'i:1'), w('i:2', 'm:14'), w('frl:2', 'f:1', 560), w('f:2', 'm:12')],
    ['Enclava 1.2: el cilindro entra y sale sin parar.', 'Desenclava: termina el ciclo y queda retraído.']);

  add('lento', '13 · Salida suave con 5/2 manual', 'Regulación de caudal',
    'Una 5/2 con enclavamiento y una estranguladora en el escape de la cámara del vástago.',
    [...base(150), c('a', 'cilDE', 480, 110, '1.0'), c('r', 'estr', 580, 230, '1.02', { k: .22 }), c('v', 'v52', 480, 390, '1.1', { mando: 'enclav' })],
    [W0, w('frl:2', 'v:1'), w('v:4', 'a:A'), w('a:B', 'r:1'), w('r:2', 'v:2')],
    ['Acciona 1.1: avance lento.', 'Desacciona: retroceso rápido.']);

  /* ---------- Retos con corrección automática ---------- */
  const M = () => root.Motor;
  const copia = o => JSON.parse(JSON.stringify(o));
  function permutaciones(a) { return a.length < 2 ? [a] : a.flatMap((x, i) => permutaciones([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])); }

  function preparar(circ, tipoCil) {
    const cp = copia(circ);
    M().crear(cp);
    const cil = cp.comps.filter(x => x.t === tipoCil);
    const man = cp.comps.filter(x => M().TIPOS[x.t].valvula && ['pulsador', 'enclav', 'palanca'].includes(x.mando));
    return { cp, cil: cil[0], man };
  }
  /* Prueba una secuencia con todas las asignaciones posibles de los mandos manuales */
  function probar(circ, tipoCil, nMandos, guion) {
    const p0 = preparar(circ, tipoCil);
    if (!p0.cil) return `Falta un ${M().TIPOS[tipoCil].nombre.toLowerCase()}.`;
    if (!circ.comps.some(x => x.t === 'fuente')) return 'Falta la toma de presión.';
    if (p0.man.length < nMandos) return `Se necesitan al menos ${nMandos} válvula(s) de accionamiento manual.`;
    if (p0.man.length > 5) return 'Hay demasiadas válvulas manuales.';
    let mejor = null, nMejor = -1;
    for (const perm of permutaciones(p0.man.map((_, i) => i))) {
      const { cp, cil, man } = preparar(circ, tipoCil);
      const v = perm.slice(0, nMandos).map(i => man[i]);
      let n = 0, fallo = null;
      for (const g of guion) {
        v.forEach((m, i) => m.manual = !!g.in[i]);
        let max = 0, min = 1;
        M().correr(cp, g.t || 6, () => { max = Math.max(max, cil.pos); min = Math.min(min, cil.pos); });
        if (!g.ok(cil.pos, max, min)) { fallo = g.msg; break; }
        n++;
      }
      if (!fallo) return null;
      if (n > nMejor) { nMejor = n; mejor = fallo; }
    }
    return mejor;
  }
  const fuera = p => p > .97, dentro = p => p < .03;
  const paso = (inp, ok, msg, t) => ({ in: inp, ok, msg, t });

  const RETOS = [
    { id: 'r10', titulo: 'Reto A · Simple efecto con 3/2', origen: 'PDF · actividad 10', texto: 'Dibuja un esquema que haga salir el vástago de un cilindro de simple efecto al pulsar una válvula 3/2 que retorna por muelle. Numéralo según la norma (0.1, 1.0, 1.1).',
      pista: 'Toma de presión → unidad de mantenimiento → puerto 1 de la 3/2. Puerto 2 → cilindro.',
      check: k => probar(k, 'cilSE', 1, [paso([0], dentro, 'En reposo el vástago debe estar dentro.'), paso([1], fuera, 'Al pulsar, el vástago debe salir.'), paso([0], dentro, 'Al soltar, debe volver a entrar.')]), modelo: 'se' },
    { id: 'r11', titulo: 'Reto B · Doble efecto con 5/2', origen: 'PDF · actividad 11', texto: 'Activa un cilindro de doble efecto según se pulse o no una válvula 5/2. Numera símbolos y terminales.',
      pista: '1 = presión, 4 → cámara del émbolo, 2 → cámara del vástago.',
      check: k => probar(k, 'cilDE', 1, [paso([0], dentro, 'En reposo debe estar dentro.'), paso([1], fuera, 'Accionada la válvula, debe salir.'), paso([0], dentro, 'Al soltar, debe entrar.')]), modelo: 'de' },
    { id: 'rmem', titulo: 'Reto C · Memoria de avance y retroceso', origen: 'Mando indirecto', texto: 'Con dos pulsadores 3/2 y una 5/2 biestable: uno hace salir el cilindro (y se queda fuera al soltar) y otro lo hace entrar.',
      pista: 'Las salidas de los pulsadores van a los pilotajes 14 y 12.',
      check: k => probar(k, 'cilDE', 2, [paso([0, 0], dentro, 'Debe empezar retraído.'), paso([1, 0], fuera, 'El primer pulsador debe sacar el vástago.'), paso([0, 0], fuera, 'Al soltar debe quedarse fuera (memoria).'), paso([0, 1], dentro, 'El segundo pulsador debe meterlo.'), paso([0, 0], dentro, 'Debe quedarse dentro.')]), modelo: 'av' },
    { id: 'ror', titulo: 'Reto D · Abrir desde dos sitios', origen: 'Función O', texto: 'Un cilindro de simple efecto debe salir al accionar cualquiera de dos pulsadores (o los dos).',
      pista: 'Si unes las dos salidas con una simple T, el aire se escapa por la otra válvula.',
      check: k => probar(k, 'cilSE', 2, [paso([0, 0], dentro, 'En reposo, dentro.'), paso([1, 0], fuera, 'Con un solo pulsador debe salir.'), paso([0, 0], dentro, 'Al soltar debe entrar.'), paso([0, 1], fuera, 'Con el otro pulsador también debe salir.'), paso([1, 1], fuera, 'Con ambos debe salir.'), paso([0, 0], dentro, 'Al soltar debe entrar.')]), modelo: 'dos' },
    { id: 'rand', titulo: 'Reto E · Prensa segura a dos manos', origen: 'Función Y', texto: 'Un cilindro de simple efecto solo debe salir si se accionan a la vez dos pulsadores.',
      pista: 'Válvula de simultaneidad o válvulas en serie.',
      check: k => probar(k, 'cilSE', 2, [paso([0, 0], dentro, 'En reposo, dentro.'), paso([1, 0], dentro, 'Con un solo pulsador NO debe salir.'), paso([0, 1], dentro, 'Con un solo pulsador NO debe salir.'), paso([1, 1], fuera, 'Con los dos debe salir.'), paso([0, 0], dentro, 'Al soltar debe entrar.')]), modelo: 'serie' },
    { id: 'rfc', titulo: 'Reto F · Ida y vuelta automática', origen: 'PDF · actividad 8', texto: 'Al pulsar brevemente un botón, un cilindro de doble efecto sale hasta el final y regresa solo.',
      pista: 'Una 3/2 de rodillo detecta la posición «fuera» y pilota el retorno.',
      check: k => probar(k, 'cilDE', 1, [paso([0], dentro, 'Debe empezar retraído.', 3), paso([1], () => true, '', .25), paso([0], (p, max) => dentro(p) && max > .97, 'Tras una pulsación breve debe llegar hasta el final y volver solo.', 8)]), modelo: 'fc' },
    { id: 'rlento', titulo: 'Reto G · Salida suave', origen: 'Regulación de caudal', texto: 'Doble efecto con 5/2 manual: el avance debe ser claramente lento y el retroceso rápido.',
      pista: 'Estrangula el escape de la cámara del vástago. En la estranguladora, 2→1 es paso libre y 1→2 regulado.',
      check: k => { const t = (v) => { const { cp, cil, man } = preparar(k, 'cilDE'); if (!cil || !man.length) return null; M().correr(cp, 8); if (v === 'r') { man[0].manual = true; M().correr(cp, 30); if (cil.pos < .97) return 99; man[0].manual = false; } else man[0].manual = true; let s = 0; while (s < 30 && (v === 'r' ? cil.pos > .03 : cil.pos < .97)) { M().paso(cp, .02); s += .02; } return s; };
        const base = probar(k, 'cilDE', 1, [paso([0], dentro, 'En reposo, dentro.', 30), paso([1], fuera, 'Accionada, debe salir.', 30), paso([0], dentro, 'Al soltar, debe entrar.', 30)]); if (base) return base; const a = t('a'), r = t('r'); return a > r * 1.8 ? null : `El avance (${a.toFixed(1)} s) debe tardar bastante más que el retroceso (${r.toFixed(1)} s).`; }, modelo: 'lento' }
  ];

  root.Circuitos = { EJ, RETOS };
})(typeof window !== 'undefined' ? window : globalThis);
