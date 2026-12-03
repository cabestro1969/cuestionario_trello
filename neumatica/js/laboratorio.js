/* Laboratorio virtual: montaje y simulación de circuitos */
(function (root) {
  'use strict';
  const M = root.Motor, Sim = root.Simbolos, C = root.Circuitos;
  const $ = (s, e = document) => e.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const copia = o => JSON.parse(JSON.stringify(o));
  const VEC = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

  let circ = { comps: [], wires: [] }, modo = 'editar', sel = null, desde = null, raf = null, ult = 0;
  let svg, capaW, capaC, nodos = {}, retoActual = null, ejActual = null, historial = [], presion = 6;

  const porId = id => circ.comps.find(c => c.id === id);
  function posPuerto(k) {
    const [id, p] = k.split(':'), c = porId(id);
    if (!c) return null;
    const pt = M.puertos(c).find(q => q.id === p);
    return pt ? { x: c.x + pt.x, y: c.y + pt.y, d: pt.d } : null;
  }

  function ruta(w) {
    const a = posPuerto(w.a), b = posPuerto(w.b);
    if (!a || !b) return '';
    const s = p => ({ x: p.x + VEC[p.d][0] * 12, y: p.y + VEC[p.d][1] * 12, v: p.d === 'u' || p.d === 'd', d: p.d });
    const p = s(a), q = s(b);
    let m;
    if (w.y != null) m = [[p.x, w.y], [q.x, w.y]];
    else if (p.v && q.v) {
      const y = p.d === q.d ? (p.d === 'd' ? Math.max(p.y, q.y) : Math.min(p.y, q.y)) : (p.y + q.y) / 2;
      m = [[p.x, y], [q.x, y]];
    } else if (p.v) m = [[p.x, q.y]];
    else if (q.v) m = [[q.x, p.y]];
    else { const x = (p.x + q.x) / 2; m = [[x, p.y], [x, q.y]]; }
    return 'M' + [[a.x, a.y], [p.x, p.y], ...m, [q.x, q.y], [b.x, b.y]].map(v => v.join(',')).join(' L');
  }

  function guardarHist() { historial.push(JSON.stringify(circ)); if (historial.length > 40) historial.shift(); }
  function autoguardar() { if (!ejActual && !retoActual) root.Almacen.set('lab', circ); else if (retoActual) root.Almacen.set('reto_' + retoActual.id, circ); }

  function dibujar() {
    capaW.innerHTML = ''; capaC.innerHTML = ''; nodos = {};
    circ.wires.forEach((w, i) => {
      const g = document.createElementNS(NS, 'g');
      const d = ruta(w);
      g.innerHTML = `<path class="tubo-zona" d="${d}"/><path class="tubo${/:(1[024])$/.test(w.a + '') || /:(1[024])$/.test(w.b) ? ' piloto' : ''}" d="${d}"/>`;
      g.dataset.w = i;
      if (sel && sel.w === i) g.classList.add('sel');
      capaW.appendChild(g);
      w._el = g.lastChild;
    });
    const usos = {};
    circ.wires.forEach(w => { usos[w.a] = (usos[w.a] || 0) + 1; usos[w.b] = (usos[w.b] || 0) + 1; });
    circ.comps.forEach(c => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'comp' + (sel && sel.c === c.id ? ' sel' : ''));
      g.setAttribute('transform', `translate(${c.x},${c.y})`);
      g.dataset.c = c.id;
      g.innerHTML = contenido(c, usos);
      capaC.appendChild(g); nodos[c.id] = g;
    });
    $('#lab-vacio').hidden = circ.comps.length > 0;
    pintarPresion(M.resolver(circ));
  }

  function contenido(c, usos) {
    const t = M.TIPOS[c.t], b = t.box;
    let g = `<rect class="agarre" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/><g class="dib">${Sim.componente(c)}</g>`;
    M.puertos(c).forEach(p => {
      const k = c.id + ':' + p.id, libre = !usos[k];
      if (t.valvula && p.ex && libre && p.d === 'd') g += Sim.escape(p.x, p.y);
      g += `<circle class="puerto${libre ? '' : ' usado'}${desde === k ? ' activo' : ''}" data-p="${k}" cx="${p.x}" cy="${p.y}" r="5"><title>Conexión ${p.id}</title></circle>`;
      if (!['fuente', 'frl', 'mano', 'cilSE', 'cilDE'].includes(c.t)) g += `<text class="num" x="${p.x + (p.d === 'r' ? -4 : 6)}" y="${p.y + (p.d === 'd' ? 2 : p.d === 'u' ? 8 : -7)}">${p.id}</text>`;
    });
    const yEt = t.valvula ? -30 : b[1] - 6;
    g += `<text class="etq" x="${t.valvula ? -38 : b[0]}" y="${yEt}" text-anchor="${t.valvula ? 'end' : 'start'}">${c.n || ''}</text>`;
    if (c.mando === 'rodillo') { const ci = porId(c.cil); g += `<text class="nota" x="0" y="58" text-anchor="middle">⟵ rodillo: ${ci ? (ci.n || 'cilindro') : 'sin asignar'} ${c.fin === 'dentro' ? 'dentro' : 'fuera'}</text>`; }
    if (t.regulable) g += `<text class="nota" x="${t.box[0] - 4}" y="22" text-anchor="end">${Math.round(c.k * 100)} %</text>`;
    if (t.cil) g += `<text class="nota lectura" x="-36" y="-30"></text>`;
    if (c.t === 'mano') g += `<text class="nota lectura" x="24" y="4"></text>`;
    return g;
  }

  function pintarPresion(r) {
    const activo = modo === 'simular';
    circ.wires.forEach(w => {
      if (!w._el) return;
      const n = r.red(w.a);
      w._el.classList.toggle('presion', activo && n.s > 0);
      w._el.classList.toggle('escape', activo && !n.s && n.e > 0);
    });
    circ.comps.forEach(c => {
      const t = M.TIPOS[c.t], g = nodos[c.id];
      if (!g) return;
      if (t.cil) {
        const a = g.querySelector('.camaraA'), b = g.querySelector('.camaraB');
        if (a) a.classList.toggle('on', activo && r.S(c, 'A') > 0);
        if (b) b.classList.toggle('on', activo && r.S(c, 'B') > 0);
        const S = Math.PI * 1.6 * 1.6, Sv = Math.PI * 0.6 * 0.6; // cm²
        let txt = '';
        if (activo) {
          if (r.S(c, 'A') > 0) txt = `Favance = ${Math.round(presion * 10 * S - (t.cil === 1 ? 20 : 0))} N`;
          else if (t.cil === 2 && r.S(c, 'B') > 0) txt = `Fretroceso = ${Math.round(presion * 10 * (S - Sv))} N`;
          txt += `  ·  carrera ${Math.round(c.pos * 100)} %`;
        }
        g.querySelector('.lectura').textContent = txt;
      }
      if (c.t === 'mano') {
        const s = activo && r.S(c, '1') > 0;
        g.querySelector('.lectura').textContent = (s ? presion : 0) + ' bar';
      }
      if (c.t === 'fuente' || c.t === 'frl') g.classList.toggle('alimentado', activo);
    });
  }

  function refrescarDinamico(r) {
    circ.comps.forEach(c => {
      const t = M.TIPOS[c.t], g = nodos[c.id];
      if (!g) return;
      const clave = t.cil ? Math.round(c.pos * 500) : t.valvula ? String(c.on) : '';
      if (g._clave !== clave) {
        g._clave = clave;
        if (t.cil) g.querySelector('.dib').innerHTML = Sim.componente(c);
        if (t.valvula) {
          const corr = g.querySelector('.corredera');
          corr.style.transform = `translateX(${c.on ? 60 : 0}px)`;
          const trazos = g.querySelectorAll('.dib > line.trazo');
          if (trazos[0]) trazos[0].setAttribute('x2', -104 + (c.on ? 60 : 0));
          if (trazos[1]) trazos[1].setAttribute('x2', 44 + (c.on ? 60 : 0));
        }
      }
    });
    pintarPresion(r);
  }

  function bucle(t) {
    const dt = Math.min(.05, (t - ult) / 1000 || .016); ult = t;
    const vel = +$('#lab-vel').value;
    const r = M.paso(circ, dt * vel);
    refrescarDinamico(r);
    if (modo === 'simular') raf = requestAnimationFrame(bucle);
  }

  function ponerModo(m) {
    modo = m; cancelAnimationFrame(raf); desde = null; sel = null;
    M.crear(circ);
    svg.classList.toggle('simulando', m === 'simular');
    $('#btn-sim').textContent = m === 'simular' ? '■ Detener' : '▶ Simular';
    $('#btn-sim').classList.toggle('parar', m === 'simular');
    dibujar(); panel();
    aviso(m === 'simular' ? 'Simulando: pulsa sobre los mandos de las válvulas (o teclas 1-9). Rojo = presión, azul = escape.' : 'Editar: arrastra componentes y une dos conexiones (círculos) para crear un tubo.');
    if (m === 'simular') { ult = performance.now(); raf = requestAnimationFrame(bucle); }
  }

  const aviso = (t, c = '') => { const e = $('#lab-aviso'); e.textContent = t; e.className = 'lab-aviso ' + c; };

  function nuevoId() { let i = 1; while (porId('c' + i)) i++; return 'c' + i; }
  function anadir(tipo, x, y) {
    if (modo === 'simular') ponerModo('editar');
    guardarHist();
    const t = M.TIPOS[tipo];
    if (x == null) {
      const zona = t.cil ? 110 : t.valvula ? 300 : (tipo === 'fuente' || tipo === 'frl') ? 580 : 440;
      x = tipo === 'fuente' ? 70 : tipo === 'frl' ? 170 : 300; y = zona;
      while (circ.comps.some(c => Math.abs(c.x - x) < 110 && Math.abs(c.y - y) < 60)) { x += 150; if (x > 860) { x = 180; y += 85; if (y > 620) { y = 90; break; } } }
    }
    const c = { id: nuevoId(), t: tipo, x, y, n: '' };
    if (t.valvula) { c.mando = 'pulsador'; }
    const nc = circ.comps.filter(k => M.TIPOS[k.t].cil).length;
    if (t.cil) c.n = (nc + 1) + '.0';
    else if (tipo === 'frl') c.n = '0.1';
    else if (t.valvula) c.n = '1.' + (circ.comps.filter(k => M.TIPOS[k.t].valvula).length + 1);
    else if (t.regulable) c.n = '1.0' + (circ.comps.filter(k => M.TIPOS[k.t].regulable).length + 1);
    circ.comps.push(c); M.crear(circ); sel = { c: c.id }; dibujar(); panel(); autoguardar();
  }

  function borrarSel() {
    if (!sel) return;
    guardarHist();
    if (sel.c) { circ.comps = circ.comps.filter(c => c.id !== sel.c); circ.wires = circ.wires.filter(w => !w.a.startsWith(sel.c + ':') && !w.b.startsWith(sel.c + ':')); }
    else circ.wires.splice(sel.w, 1);
    sel = null; dibujar(); panel(); autoguardar();
  }

  function panel() {
    const p = $('#lab-props');
    if (modo === 'simular' || !sel) {
      p.innerHTML = ejActual ? `<h4>${ejActual.titulo}</h4><p class="mini">${ejActual.origen}</p><p>${ejActual.desc}</p><ol>${ejActual.pasos.map(s => `<li>${s}</li>`).join('')}</ol>`
        : retoActual ? `<h4>${retoActual.titulo}</h4><p class="mini">${retoActual.origen}</p><p>${retoActual.texto}</p><details><summary>Pista</summary><p>${retoActual.pista}</p></details><button class="btn primario" id="btn-corregir">✔ Comprobar mi montaje</button> <button class="btn" id="btn-solucion">Ver una solución</button><div id="lab-res"></div>`
          : `<h4>Montaje libre</h4><p>1. Añade componentes desde la paleta.<br>2. Arrástralos para colocarlos.<br>3. Toca una conexión y después otra para unirlas.<br>4. Selecciona un elemento para cambiar mando, numeración o regulación.<br>5. Pulsa <b>Simular</b>.</p><p class="mini">Niveles del esquema (de arriba abajo): actuadores · control · funciones lógicas · señales · alimentación.</p>`;
      const b = $('#btn-corregir');
      if (b) b.onclick = corregir;
      const s = $('#btn-solucion');
      if (s) s.onclick = () => { const e = C.EJ.find(x => x.id === retoActual.modelo); cargarEjemplo(e.id); };
      return;
    }
    if (sel.w != null) { p.innerHTML = `<h4>Tubería</h4><button class="btn peligro" id="p-borrar">Eliminar tubo</button>`; $('#p-borrar').onclick = borrarSel; return; }
    const c = porId(sel.c), t = M.TIPOS[c.t];
    let h = `<h4>${t.nombre}</h4><label>Numeración<input id="p-n" value="${c.n || ''}" maxlength="6"></label>`;
    if (t.valvula) {
      h += `<label>Accionamiento<select id="p-mando">${M.mandosDe(c.t).map(k => `<option value="${k}" ${c.mando === k ? 'selected' : ''}>${M.MANDOS[k]}</option>`).join('')}</select></label>`;
      if (c.t === 'v32') h += `<label class="linea"><input type="checkbox" id="p-na" ${c.na ? 'checked' : ''}> Normalmente abierta</label>`;
      if (c.mando === 'rodillo') h += `<label>Cilindro detectado<select id="p-cil"><option value="">—</option>${circ.comps.filter(k => M.TIPOS[k.t].cil).map(k => `<option value="${k.id}" ${c.cil === k.id ? 'selected' : ''}>${k.n || k.id}</option>`).join('')}</select></label><label>Se activa con el vástago<select id="p-fin"><option value="fuera">fuera</option><option value="dentro" ${c.fin === 'dentro' ? 'selected' : ''}>dentro</option></select></label>`;
    }
    if (t.regulable) h += `<label>Apertura <output id="p-ko">${Math.round(c.k * 100)} %</output><input type="range" id="p-k" min="5" max="100" value="${c.k * 100}"></label>`;
    h += `<button class="btn peligro" id="p-borrar">Eliminar</button>`;
    p.innerHTML = h;
    const cambia = (id, fn, ev = 'change') => { const e = $(id); if (e) e.addEventListener(ev, () => { fn(e); M.crear(circ); dibujar(); autoguardar(); if (ev === 'change') panel(); }); };
    cambia('#p-n', e => c.n = e.value.replace(/[<>&"]/g, ''));
    cambia('#p-mando', e => { c.mando = e.value; const ok = M.puertos(c).map(q => c.id + ':' + q.id); circ.wires = circ.wires.filter(w => [w.a, w.b].every(k => !k.startsWith(c.id + ':') || ok.includes(k))); if (c.mando === 'rodillo' && !c.cil) { const k = circ.comps.find(k => M.TIPOS[k.t].cil); if (k) c.cil = k.id; c.fin = 'fuera'; } });
    cambia('#p-na', e => c.na = e.checked);
    cambia('#p-cil', e => c.cil = e.value);
    cambia('#p-fin', e => c.fin = e.value);
    cambia('#p-k', e => { c.k = e.value / 100; $('#p-ko').textContent = e.value + ' %'; }, 'input');
    $('#p-borrar').onclick = borrarSel;
  }

  function corregir() {
    const err = retoActual.check(copia(circ));
    const r = $('#lab-res');
    if (err) { r.innerHTML = `<p class="res mal">✘ ${err}</p>`; return; }
    const falta = circ.comps.some(c => M.TIPOS[c.t].cil && !/^\d+\.0$/.test(c.n)) || circ.comps.some(c => M.TIPOS[c.t].valvula && !/^\d+\.\d+$/.test(c.n));
    r.innerHTML = `<p class="res bien">✔ ¡Funciona! Reto superado.${falta ? ' Revisa la numeración normalizada (actuador 1.0, mando 1.1…).' : ''}</p>`;
    root.Progreso.marcar('reto', retoActual.id);
  }

  function cargar(c) { circ = copia({ comps: c.comps, wires: c.wires }); M.crear(circ); historial = []; sel = desde = null; }
  function cargarEjemplo(id) {
    const e = C.EJ.find(x => x.id === id);
    if (!e) return;
    ejActual = e; retoActual = null; cargar(e); $('#lab-sel').value = 'e:' + id;
    ponerModo('simular'); root.Progreso.marcar('ejemplo', id);
  }
  function cargarReto(id) {
    retoActual = C.RETOS.find(x => x.id === id); ejActual = null;
    cargar(root.Almacen.get('reto_' + id) || { comps: [{ id: 'src', t: 'fuente', x: 70, y: 580, n: '' }, { id: 'frl', t: 'frl', x: 170, y: 580, n: '0.1' }], wires: [{ a: 'src:1', b: 'frl:1' }] });
    $('#lab-sel').value = 'r:' + id; ponerModo('editar');
  }
  function libre(vacio) {
    ejActual = retoActual = null;
    cargar((!vacio && root.Almacen.get('lab')) || { comps: [], wires: [] });
    $('#lab-sel').value = 'libre'; ponerModo('editar');
  }

  function punto(ev) {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  function eventos() {
    let arr = null, pulsado = null;
    svg.addEventListener('pointerdown', ev => {
      const gc = ev.target.closest('[data-c]'), gp = ev.target.closest('[data-p]'), gw = ev.target.closest('[data-w]');
      if (modo === 'simular') {
        if (!gc) return;
        const c = porId(gc.dataset.c);
        if (!M.TIPOS[c.t].valvula) return;
        ev.preventDefault();
        if (c.mando === 'enclav' || c.mando === 'palanca') c.manual = !c.manual;
        else { c.manual = true; pulsado = c; svg.setPointerCapture(ev.pointerId); }
        return;
      }
      if (gp) {
        ev.preventDefault();
        const k = gp.dataset.p;
        if (!desde) { desde = k; aviso('Ahora toca la conexión de destino (Esc para cancelar).'); }
        else {
          if (desde !== k && !circ.wires.some(w => (w.a === desde && w.b === k) || (w.a === k && w.b === desde))) { guardarHist(); circ.wires.push({ a: desde, b: k }); autoguardar(); }
          desde = null; aviso('Tubo conectado.');
        }
        dibujar(); return;
      }
      if (gc) {
        ev.preventDefault();
        const c = porId(gc.dataset.c), p = punto(ev);
        sel = { c: c.id }; arr = { c, dx: c.x - p.x, dy: c.y - p.y, antes: JSON.stringify(circ), movido: false };
        svg.setPointerCapture(ev.pointerId); dibujar(); panel(); return;
      }
      sel = gw ? { w: +gw.dataset.w } : null; desde = null; dibujar(); panel();
    });
    svg.addEventListener('pointermove', ev => {
      if (!arr) return;
      const p = punto(ev), x = Math.round((p.x + arr.dx) / 10) * 10, y = Math.round((p.y + arr.dy) / 10) * 10;
      if (x === arr.c.x && y === arr.c.y) return;
      arr.c.x = Math.max(20, Math.min(940, x)); arr.c.y = Math.max(40, Math.min(660, y)); arr.movido = true;
      circ.wires.forEach(w => { if (w.a.startsWith(arr.c.id + ':') || w.b.startsWith(arr.c.id + ':')) delete w.y; });
      dibujar();
    });
    const soltar = () => {
      if (pulsado) { pulsado.manual = false; pulsado = null; }
      if (arr) { if (arr.movido) { historial.push(arr.antes); autoguardar(); } arr = null; }
    };
    svg.addEventListener('pointerup', soltar);
    svg.addEventListener('pointercancel', soltar);
    const tecla = (ev, abajo) => {
      if (!$('#v-lab').classList.contains('activa') || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
      if (modo === 'simular' && /^[1-9]$/.test(ev.key)) {
        const m = circ.comps.filter(c => ['pulsador', 'enclav', 'palanca'].includes(c.mando)).sort((a, b) => a.x - b.x)[+ev.key - 1];
        if (!m) return;
        if (m.mando === 'pulsador') m.manual = abajo; else if (abajo && !ev.repeat) m.manual = !m.manual;
      }
      if (!abajo || modo !== 'editar') return;
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); borrarSel(); }
      if (ev.key === 'Escape') { desde = sel = null; dibujar(); panel(); }
    };
    document.addEventListener('keydown', e => tecla(e, true));
    document.addEventListener('keyup', e => tecla(e, false));
  }

  function montar(el) {
    const grupos = {};
    Object.entries(M.TIPOS).forEach(([k, t]) => (grupos[t.grupo] = grupos[t.grupo] || []).push([k, t]));
    el.innerHTML = `
    <header class="cab"><h2>Laboratorio virtual de neumática</h2><p>Carga un circuito resuelto, supera un reto con corrección automática o monta el tuyo.</p></header>
    <div class="barra">
      <select id="lab-sel" aria-label="Circuito">
        <option value="libre">✎ Montaje libre</option>
        <optgroup label="Circuitos resueltos">${C.EJ.map(e => `<option value="e:${e.id}">${e.titulo}</option>`).join('')}</optgroup>
        <optgroup label="Retos con corrección">${C.RETOS.map(e => `<option value="r:${e.id}">${e.titulo}</option>`).join('')}</optgroup>
      </select>
      <button class="btn primario" id="btn-sim">▶ Simular</button>
      <button class="btn" id="btn-deshacer">↶ Deshacer</button>
      <button class="btn" id="btn-limpiar">Limpiar</button>
      <button class="btn" id="btn-exp">Guardar archivo</button>
      <label class="btn">Abrir archivo<input type="file" id="lab-file" accept=".json" hidden></label>
      <label class="ctl">Presión <input type="range" id="lab-p" min="2" max="10" value="6"><output id="lab-po">6 bar</output></label>
      <label class="ctl">Ritmo <input type="range" id="lab-vel" min="0.2" max="2" step="0.1" value="1"></label>
    </div>
    <p class="lab-aviso" id="lab-aviso" role="status"></p>
    <div class="lab">
      <aside class="paleta">${Object.entries(grupos).map(([g, l]) => `<h5>${g}</h5>${l.map(([k, t]) => `<button class="pieza" draggable="true" data-t="${k}">${t.nombre}</button>`).join('')}`).join('')}</aside>
      <div class="lienzo"><svg id="lab-svg" viewBox="0 0 960 680"><defs><pattern id="rej" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" class="punto"/></pattern></defs><rect width="960" height="680" fill="url(#rej)"/><g id="capa-w"></g><g id="capa-c"></g></svg><p id="lab-vacio">Lienzo vacío: añade componentes desde la paleta.</p></div>
      <aside class="props" id="lab-props"></aside>
    </div>
    <p class="mini">Cilindros del simulador: émbolo Ø32 mm, vástago Ø12 mm, muelle 20 N (fuerzas teóricas). Modelo lógico pensado para aprender: no calcula transitorios de presión.</p>`;
    svg = $('#lab-svg'); capaW = $('#capa-w'); capaC = $('#capa-c');
    el.querySelectorAll('.pieza').forEach(b => {
      b.onclick = () => anadir(b.dataset.t);
      b.ondragstart = e => e.dataTransfer.setData('text/plain', b.dataset.t);
    });
    svg.addEventListener('dragover', e => e.preventDefault());
    svg.addEventListener('drop', e => { e.preventDefault(); const t = e.dataTransfer.getData('text/plain'); if (M.TIPOS[t]) { const p = punto(e); anadir(t, Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10); } });
    $('#lab-sel').onchange = e => { const [k, id] = e.target.value.split(':'); if (k === 'e') cargarEjemplo(id); else if (k === 'r') cargarReto(id); else libre(); };
    $('#btn-sim').onclick = () => ponerModo(modo === 'simular' ? 'editar' : 'simular');
    $('#btn-deshacer').onclick = () => { if (!historial.length) return; if (modo === 'simular') ponerModo('editar'); const h = historial.pop(); if (!h) return; circ = JSON.parse(h); M.crear(circ); sel = null; dibujar(); panel(); autoguardar(); };
    $('#btn-limpiar').onclick = () => { if (modo === 'simular') ponerModo('editar'); guardarHist(); circ = { comps: [], wires: [] }; sel = null; dibujar(); panel(); autoguardar(); };
    $('#btn-exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ comps: circ.comps, wires: circ.wires.map(w => ({ a: w.a, b: w.b, y: w.y })) }, null, 1)], { type: 'application/json' }));
      a.download = 'circuito.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#lab-file').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        const d = JSON.parse(t);
        const idOk = /^[\w-]+$/;
        if (!d.comps.every(c => M.TIPOS[c.t] && idOk.test(c.id))) throw 0;
        d.comps.forEach(c => { c.n = String(c.n || '').replace(/[<>&"]/g, ''); c.x = +c.x; c.y = +c.y; if (c.k != null) c.k = +c.k; if (c.mando && !M.MANDOS[c.mando]) c.mando = 'pulsador'; });
        ejActual = retoActual = null; cargar(d); $('#lab-sel').value = 'libre'; ponerModo('editar');
      }).catch(() => aviso('El archivo no es un circuito válido.', 'mal'));
      e.target.value = '';
    };
    $('#lab-p').oninput = e => { presion = +e.target.value; $('#lab-po').textContent = presion + ' bar'; if (modo === 'editar') dibujar(); };
    eventos();
    cargarEjemplo('se');
  }

  root.Lab = { montar, cargarEjemplo, cargarReto, libre, parar: () => { if (modo === 'simular') { cancelAnimationFrame(raf); } }, seguir: () => { if (modo === 'simular') { cancelAnimationFrame(raf); ult = performance.now(); raf = requestAnimationFrame(bucle); } }, estado: () => circ };
})(window);
