/* Navegación y progreso */
(function (root) {
  'use strict';
  const $ = s => document.querySelector(s);
  const mem = {};
  const Almacen = {
    get(k) { try { const v = localStorage.getItem('neumalab_' + k); return v ? JSON.parse(v) : mem[k] || null; } catch (e) { return mem[k] || null; } },
    set(k, v) { mem[k] = JSON.parse(JSON.stringify(v)); try { localStorage.setItem('neumalab_' + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  };
  const datos = () => Object.assign({ tema: [], sim: [], ejemplo: [], reto: [], act: [], juego: [], problema: [], mejor: null }, Almacen.get('progreso'));
  const Progreso = {
    marcar(t, id) { const d = datos(); if (!d[t].includes(id)) { d[t].push(id); Almacen.set('progreso', d); } },
    nota(n) { const d = datos(); if (d.mejor == null || n > d.mejor) { d.mejor = n; Almacen.set('progreso', d); } }
  };
  root.Almacen = Almacen; root.Progreso = Progreso;

  function inicio() {
    const d = datos();
    const barra = (t, v, max) => `<div class="prog"><span>${t}</span><progress value="${Math.min(v, max)}" max="${max}"></progress><b>${Math.min(v, max)}/${max}</b></div>`;
    $('#v-inicio').innerHTML = `
    <section class="portada">
      <div><p class="sobre">IES Comuneros de Castilla · Departamento de Tecnología<br>Tecnología · 4º ESO</p><h1>Neumática e<br>hidráulica</h1><p>Teoría, simulaciones, laboratorio virtual y repaso: toda la unidad didáctica en el navegador.</p>
      <p><a class="btn primario" href="#teoria/intro">Empezar la unidad</a> <a class="btn" href="#lab">Abrir el laboratorio</a></p></div>
      <div class="portada-lab"><svg id="demo" viewBox="0 0 420 220" role="img" aria-label="Cilindro de doble efecto animado"></svg></div>
    </section>
    <section class="accesos">
      <a href="#teoria/intro"><b>Teoría</b><span>${root.Teoria.length} apartados con figuras, símbolos y ejemplos resueltos</span></a>
      <a href="#sim"><b>Simulaciones</b><span>${root.Simulaciones.length} experimentos interactivos</span></a>
      <a href="#lab"><b>Laboratorio virtual</b><span>${root.Circuitos.EJ.length} circuitos resueltos, ${root.Circuitos.RETOS.length} retos y montaje libre</span></a>
      <a href="#act"><b>Repaso</b><span>Actividades de la unidad, problemas, test y juegos</span></a>
    </section>
    <section class="progreso"><h2>Tu progreso</h2>
      ${barra('Apartados leídos', d.tema.length, root.Teoria.length)}${barra('Simulaciones probadas', d.sim.length, root.Simulaciones.length)}${barra('Circuitos explorados', d.ejemplo.length, root.Circuitos.EJ.length)}${barra('Retos superados', d.reto.length, root.Circuitos.RETOS.length)}${barra('Actividades 1-7 y 9 superadas', d.act.length, 8)}
      <p>Mejor nota en el test: <b>${d.mejor == null ? '—' : d.mejor + '/10'}</b> · Problemas resueltos: <b>${d.problema.length}</b></p>
      <button class="btn" id="borrar">Reiniciar progreso</button> <span class="mini">Se guarda solo en este navegador.</span>
    </section>`;
    $('#borrar').onclick = () => { if (confirm('¿Borrar todo el progreso?')) { Almacen.set('progreso', {}); inicio(); } };
    demo();
  }
  function demo() {
    const s = $('#demo'); let t0 = null;
    const c = { t: 'cilDE', pos: 0 }, v = { t: 'v52', mando: 'biestable', on: false };
    (function f(t) {
      if (!s.isConnected) return;
      if (t0 === null) t0 = t;
      const x = ((t - t0) / 1000) % 4, on = x < 2;
      c.pos = Math.max(0, Math.min(1, on ? x / 1.2 : 1 - (x - 2) / 1.2));
      if (s.offsetParent || !s.innerHTML) {
        v.on = on;
        s.innerHTML = `<path class="tubo ${on ? 'presion' : 'escape'}" d="M130,86 V110 H195 V136"/><path class="tubo ${on ? 'escape' : 'presion'}" d="M230,86 V110 H225 V136"/><path class="tubo presion" d="M210,204 V218 H20"/><g transform="translate(190,50)">${root.Simbolos.componente(c)}</g><g transform="translate(210,170)">${root.Simbolos.componente(v)}<path class="s" d="M-15,-22 V-34 M15,-22 V-34 M0,22 V34 M-20,22 V34 M20,22 V34"/>${root.Simbolos.escape(-20, 34)}${root.Simbolos.escape(20, 34)}</g>`;
        const a = s.querySelector('.camaraA'), b = s.querySelector('.camaraB'); a.classList.toggle('on', on); b.classList.toggle('on', !on);
      }
      requestAnimationFrame(f);
    })(performance.now());
  }

  function teoria(id) {
    const i = Math.max(0, root.Teoria.findIndex(t => t.id === id)), T = root.Teoria[i];
    const d = datos();
    $('#v-teoria').innerHTML = `<div class="libro"><nav class="indice" aria-label="Índice">${root.Teoria.map((t, k) => `<a href="#teoria/${t.id}" class="${k === i ? 'activo' : ''}">${d.tema.includes(t.id) ? '<i>✓</i>' : `<i>${k + 1}</i>`}${t.t}</a>`).join('')}</nav>
    <article class="texto"><h2>${T.t}</h2>${T.h()}<footer>${i ? `<a class="btn" href="#teoria/${root.Teoria[i - 1].id}">← ${root.Teoria[i - 1].t}</a>` : '<span></span>'}${i < root.Teoria.length - 1 ? `<a class="btn primario" href="#teoria/${root.Teoria[i + 1].id}">${root.Teoria[i + 1].t} →</a>` : '<a class="btn primario" href="#act">Ir al repaso →</a>'}</footer></article></div>`;
    Progreso.marcar('tema', T.id);
  }

  function galeria(el, base, titulo, sub, lista, id) {
    const item = lista.find(x => x.id === id);
    el.innerHTML = `<header class="cab"><h2>${item ? item.t : titulo}</h2><p>${item ? item.d : sub}</p></header>
      <nav class="chips">${lista.map(x => `<a href="#${base}/${x.id}" class="${x === item ? 'activo' : ''}">${x.t}</a>`).join('')}</nav>
      ${item ? '<div class="contenido"></div>' : `<div class="tarjetas">${lista.map(x => `<a class="tarjeta" href="#${base}/${x.id}"><b>${x.t}</b><span>${x.d}</span></a>`).join('')}</div>`}`;
    if (item) { item.run(el.querySelector('.contenido')); if (base === 'sim') Progreso.marcar('sim', item.id); }
  }

  let labListo = false;
  function ir() {
    const [v, id] = location.hash.slice(1).split('/');
    const vista = { teoria: 'teoria', sim: 'sim', lab: 'lab', reto: 'lab', act: 'act' }[v] || 'inicio';
    document.querySelectorAll('.vista').forEach(s => s.classList.toggle('activa', s.id === 'v-' + vista));
    document.querySelectorAll('.menu a').forEach(a => { const on = a.dataset.v === vista; a.classList.toggle('activo', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    root.Lab.parar();
    if (vista !== 'sim') $('#v-sim').innerHTML = '';
    if (vista === 'inicio') inicio();
    if (vista === 'teoria') teoria(id);
    if (vista === 'sim') galeria($('#v-sim'), 'sim', 'Simulaciones', 'Mueve los controles y observa qué ocurre.', root.Simulaciones, id);
    if (vista === 'act') galeria($('#v-act'), 'act', 'Actividades de repaso', 'Elige cómo quieres repasar.', Object.entries(root.Actividades.V).map(([k, a]) => Object.assign({ id: k }, a)), id);
    if (vista === 'lab') {
      if (!labListo) { root.Lab.montar($('#v-lab')); labListo = true; }
      if (v === 'reto' && id) root.Lab.cargarReto(id);
      else if (id === 'libre') root.Lab.libre();
      else if (id) root.Lab.cargarEjemplo(id);
      else root.Lab.seguir();
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', ir);
  ir();
})(window);
