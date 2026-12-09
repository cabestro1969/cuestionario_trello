/* Navegación, pestañas, galería de diapositivas y visor de imágenes con zoom. */
(() => {
  'use strict';

  const SLIDES = [
    'Portada: Robótica y control, la anatomía del movimiento automático',
    'Redefiniendo la máquina',
    'El sistema de control: el cerebro del robot',
    'Anatomía de un lazo de control',
    'Diagnóstico de sistemas: abierto vs. cerrado',
    'El flujo de decisión en hardware',
    'El sistema de control en acción',
    'Del código a la realidad física',
    'El robot: un lazo cerrado en movimiento',
    'Anatomía de un automatismo',
    'Taxonomía robótica',
    'La taxonomía de los robots modernos',
    'Cinemática: grados de libertad (GDL)',
    'El motor espacial: 6 grados de libertad',
    'La síntesis espacial: 6 grados de libertad',
    'El propósito del movimiento',
    'La máquina completa',
    'La arquitectura de la autonomía'
  ];

  // ---------- Menú móvil ----------
  const navBtn = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');
  navBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    navBtn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') { nav.classList.remove('open'); navBtn.setAttribute('aria-expanded', 'false'); }
  });

  // Sección activa al hacer scroll
  const links = [...nav.querySelectorAll('a')];
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(s => obs.observe(s));
  }

  // ---------- Pestañas ----------
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const select = (tab) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        const panel = document.getElementById(t.dataset.panel);
        if (panel) panel.hidden = !on;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); select(n);
      });
    });
  });

  // ---------- Galería de diapositivas ----------
  const gallery = document.getElementById('gallery');
  SLIDES.forEach((title, i) => {
    const n = String(i + 1).padStart(2, '0');
    const fig = document.createElement('figure');
    const img = document.createElement('img');
    img.className = 'zoomable';
    img.src = `img/slides/diapositiva-${n}.jpg`;
    img.alt = `Diapositiva ${i + 1}: ${title}`;
    img.loading = 'lazy';
    img.dataset.caption = `${i + 1}. ${title}`;
    const cap = document.createElement('figcaption');
    cap.textContent = `${i + 1}. ${title}`;
    fig.append(img, cap);
    gallery.appendChild(fig);
  });

  // ---------- Visor con zoom ----------
  const lb = document.getElementById('lightbox');
  const stage = document.getElementById('lb-stage');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  let group = [], idx = 0, scale = 1, tx = 0, ty = 0, lastFocus = null;

  const apply = () => { lbImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`; };
  const reset = () => { scale = 1; tx = 0; ty = 0; apply(); };
  const zoomTo = (s) => {
    const ns = Math.max(1, Math.min(6, s));
    if (ns === 1) { tx = 0; ty = 0; }
    scale = ns; apply();
  };

  function show(i) {
    idx = (i + group.length) % group.length;
    const el = group[idx];
    lbImg.src = el.currentSrc || el.src;
    lbImg.alt = el.alt;
    lbCap.textContent = el.dataset.caption || el.alt;
    reset();
    const multi = group.length > 1;
    document.getElementById('lb-prev').hidden = !multi;
    document.getElementById('lb-next').hidden = !multi;
  }
  function open(el) {
    const scope = el.closest('section') || document;
    group = [...scope.querySelectorAll('img.zoomable')].filter(x => x.offsetParent !== null);
    lastFocus = document.activeElement;
    lb.hidden = false; lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    show(Math.max(0, group.indexOf(el)));
    document.getElementById('lb-close').focus();
  }
  function close() {
    lb.classList.remove('open'); lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', (e) => {
    const img = e.target.closest && e.target.closest('img.zoomable');
    if (img && !lb.classList.contains('open')) open(img);
  });
  // Accesibilidad: abrir con teclado
  document.querySelectorAll('img.zoomable').forEach(i => { i.tabIndex = 0; });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('img.zoomable')) { e.preventDefault(); open(e.target); }
      return;
    }
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === '+' || e.key === '=') zoomTo(scale * 1.3);
    else if (e.key === '-') zoomTo(scale / 1.3);
    else if (e.key === '0') reset();
  });

  document.getElementById('lb-close').addEventListener('click', close);
  document.getElementById('lb-prev').addEventListener('click', () => show(idx - 1));
  document.getElementById('lb-next').addEventListener('click', () => show(idx + 1));
  document.getElementById('lb-in').addEventListener('click', () => zoomTo(scale * 1.4));
  document.getElementById('lb-out').addEventListener('click', () => zoomTo(scale / 1.4));
  document.getElementById('lb-reset').addEventListener('click', reset);
  stage.addEventListener('click', (e) => { if (e.target === stage && scale === 1) close(); });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  stage.addEventListener('dblclick', () => (scale > 1 ? reset() : zoomTo(2.5)));

  // Arrastrar y pellizcar (ratón y táctil con Pointer Events)
  const pts = new Map();
  let pinchStart = 0, pinchScale = 1;
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y); pinchScale = scale;
    }
    stage.classList.add('drag');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      zoomTo(pinchScale * Math.hypot(a.x - b.x, a.y - b.y) / (pinchStart || 1));
    } else if (scale > 1) {
      tx += e.clientX - prev.x; ty += e.clientY - prev.y; apply();
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (!pts.size) stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
})();
