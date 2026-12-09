/* Simulador de brazos robóticos planos con grados de libertad.
   IES Comuneros de Castilla · Dpto. de Tecnología · Control y Robótica
   Modelo: cadena plana de articulaciones R (rotativa) y P (prismática). */
(() => {
  'use strict';
  const canvas = document.getElementById('sim-canvas');
  if (!canvas) return;

  const W = 760, H = 480, DEG = Math.PI / 180;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const R = (len, min, max, v) => ({ t: 'R', len, min, max, v });
  const P = (len, min, max, v, dir = 0) => ({ t: 'P', len, min, max, v, dir });

  const PRESETS = {
    rr: {
      name: 'Articulado · 2 GDL (RR)',
      desc: 'Hombro y codo: dos articulaciones rotativas. El extremo recorre una corona circular. Es la base de muchos brazos educativos.',
      base: { x: .5, y: .8 },
      joints: [R(120, -10, 190, 60), R(100, -150, 150, -40)]
    },
    rrr: {
      name: 'Articulado · 3 GDL (RRR)',
      desc: 'Hombro, codo y muñeca. Con 3 GDL en el plano se puede elegir la posición (x, y) y también la orientación de la pinza.',
      base: { x: .5, y: .8 },
      joints: [R(110, -10, 190, 70), R(90, -150, 150, -50), R(55, -150, 150, -30)]
    },
    pp: {
      name: 'Cartesiano · 2 GDL (PP)',
      desc: 'Dos articulaciones prismáticas perpendiculares (como una impresora 3D o un pórtico). Los movimientos son rectos y muy fáciles de calcular.',
      base: { x: .1, y: .88 },
      joints: [P(30, 0, 300, 150, 0), P(30, 0, 220, 100, 90)]
    },
    rp: {
      name: 'Polar · 2 GDL (RP)',
      desc: 'Una articulación gira y la otra extiende el brazo (telescópico). El espacio de trabajo es un sector de corona circular.',
      base: { x: .5, y: .82 },
      joints: [R(25, -10, 190, 60), P(90, 0, 160, 60, 0)]
    },
    rrp: {
      name: 'Mixto · 3 GDL (RRP)',
      desc: 'Combina dos giros con una extensión lineal: es un movimiento «mixto» (traslación + rotación), como indican los apuntes.',
      base: { x: .5, y: .8 },
      joints: [R(110, -10, 190, 60), R(90, -150, 150, -40), P(40, 0, 90, 20, 0)]
    },
    custom: {
      name: 'Personalizado (construye el tuyo)',
      desc: 'Añade articulaciones rotativas o prismáticas con los botones de abajo y observa cómo cambian los GDL y el espacio de trabajo.',
      base: { x: .5, y: .8 },
      joints: [R(110, -10, 190, 60)]
    }
  };

  const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#0ea5e9'];
  const MAX_JOINTS = 5;

  const $ = (id) => document.getElementById(id);
  const elPreset = $('preset'), elDesc = $('preset-desc'), elSliders = $('sliders'),
        elRead = $('readout'), chkWs = $('chk-ws'), chkTrace = $('chk-trace'),
        btnClearTrace = $('btn-clear-trace'), btnReset = $('btn-reset'),
        btnAddR = $('btn-add-r'), btnAddP = $('btn-add-p'), btnDel = $('btn-del'),
        selDir = $('p-dir');

  let joints = [], vals = [], initVals = [], base = { x: .5, y: .8 };
  let S = 1, bx = 0, by = 0;
  let mode = 'fk';
  let target = null;
  let trace = [];
  let wsCanvas = null;
  let dirty = true;

  // ---------- Cinemática directa ----------
  function fk(v) {
    let x = 0, y = 0, a = 0;
    const segs = [];
    joints.forEach((j, i) => {
      const x0 = x, y0 = y;
      if (j.t === 'R') {
        a += v[i] * DEG;
        x += j.len * Math.cos(a); y += j.len * Math.sin(a);
        segs.push({ t: 'R', x0, y0, x1: x, y1: y });
      } else {
        const d = a + (j.dir || 0) * DEG;
        const xm = x0 + j.len * Math.cos(d), ym = y0 + j.len * Math.sin(d);
        x = xm + v[i] * Math.cos(d); y = ym + v[i] * Math.sin(d);
        segs.push({ t: 'P', x0, y0, xm, ym, x1: x, y1: y });
      }
    });
    return { segs, x, y, a };
  }

  // ---------- Espacio de trabajo y escala ----------
  function computeWorkspace() {
    const n = joints.length;
    const steps = Math.max(3, Math.min(60, Math.floor(Math.pow(14000, 1 / n))));
    const pts = [];
    const v = new Array(n).fill(0);
    let minx = 0, maxx = 0, miny = 0, maxy = 0;
    const grow = (x, y) => { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; };
    (function rec(i) {
      if (i === n) {
        const f = fk(v);
        pts.push([f.x, f.y]);
        f.segs.forEach(s => { grow(s.x1, s.y1); if (s.xm !== undefined) grow(s.xm, s.ym); });
        return;
      }
      const j = joints[i];
      for (let k = 0; k < steps; k++) {
        v[i] = j.min + (j.max - j.min) * k / (steps - 1);
        rec(i + 1);
      }
    })(0);

    bx = base.x * W; by = base.y * H;
    const m = 26;
    const cand = [2.4];
    if (minx < 0) cand.push((bx - m) / -minx);
    if (maxx > 0) cand.push((W - bx - m) / maxx);
    if (maxy > 0) cand.push((by - m) / maxy);
    // El suelo está en la base: lo que quede por debajo no se tiene en cuenta para la escala.
    S = Math.max(0.3, Math.min(...cand));

    wsCanvas = document.createElement('canvas');
    wsCanvas.width = W * dpr; wsCanvas.height = H * dpr;
    const c = wsCanvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = 'rgba(29, 78, 216, .22)';
    pts.forEach(p => { if (p[1] >= 0) c.fillRect(bx + p[0] * S - 1.2, by - p[1] * S - 1.2, 2.4, 2.4); });
    dirty = true;
  }

  // ---------- Cinemática inversa (mínimos cuadrados amortiguados) ----------
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function ikStep() {
    if (!target) return false;
    const n = joints.length;
    const f = fk(vals);
    const ex = target.x - f.x, ey = target.y - f.y;
    if (Math.hypot(ex, ey) < 0.3) return false;
    const J0 = [], J1 = [];
    for (let i = 0; i < n; i++) {
      const eps = joints[i].t === 'R' ? 0.01 : 0.5;            // rad o cm
      const v2 = vals.slice();
      v2[i] += joints[i].t === 'R' ? eps / DEG : eps;
      const g = fk(v2);
      J0.push((g.x - f.x) / eps); J1.push((g.y - f.y) / eps);
    }
    const lam = 6;
    let m00 = lam * lam, m01 = 0, m11 = lam * lam;
    for (let i = 0; i < n; i++) { m00 += J0[i] * J0[i]; m01 += J0[i] * J1[i]; m11 += J1[i] * J1[i]; }
    const det = m00 * m11 - m01 * m01;
    const w0 = (m11 * ex - m01 * ey) / det, w1 = (-m01 * ex + m00 * ey) / det;
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const dq = J0[i] * w0 + J1[i] * w1;
      const j = joints[i];
      let step = j.t === 'R' ? clamp(dq / DEG, -3, 3) : clamp(dq, -4, 4);
      const nv = clamp(vals[i] + step, j.min, j.max);
      moved += Math.abs(nv - vals[i]);
      vals[i] = nv;
    }
    return moved > 1e-3;
  }

  // ---------- Dibujo ----------
  const P2 = (x, y) => [bx + x * S, by - y * S];

  function drawBackground() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#f3f6fd'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#dde4f4'; ctx.lineWidth = 1;
    const g = 40;
    ctx.beginPath();
    for (let x = bx % g; x < W; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = by % g; y < H; y += g) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    // ejes
    ctx.strokeStyle = '#9fb0d6'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(W, by); ctx.moveTo(bx, 0); ctx.lineTo(bx, H); ctx.stroke();
    ctx.fillStyle = '#6b7aa3'; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('x', W - 14, by - 6); ctx.fillText('y', bx + 6, 14);
    // suelo
    ctx.fillStyle = '#d9dfee'; ctx.fillRect(0, by + 18, W, H - by - 18);
    ctx.fillStyle = '#9fb0d6'; ctx.fillRect(0, by + 18, W, 2);
  }

  function drawBase() {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx - 34, by + 2, 68, 16, 4) : ctx.rect(bx - 34, by + 2, 68, 16);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
  }

  function line(x0, y0, x1, y1, w, col) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }

  function drawArm(f) {
    f.segs.forEach((s, i) => {
      const col = COLORS[i % COLORS.length];
      const [x0, y0] = P2(s.x0, s.y0), [x1, y1] = P2(s.x1, s.y1);
      if (s.t === 'R') {
        line(x0, y0, x1, y1, 15, '#1e293b');
        line(x0, y0, x1, y1, 10, col);
      } else {
        const [xm, ym] = P2(s.xm, s.ym);
        line(x0, y0, xm, ym, 20, '#1e293b');
        line(x0, y0, xm, ym, 15, '#64748b');
        line(xm, ym, x1, y1, 11, '#1e293b');
        line(xm, ym, x1, y1, 7, col);
      }
    });
    // articulaciones y etiquetas
    f.segs.forEach((s, i) => {
      const [x0, y0] = P2(s.x0, s.y0);
      if (s.t === 'R') {
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x0, y0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(x0, y0, 2.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
        ctx.fillRect(x0 - 8, y0 - 8, 16, 16); ctx.strokeRect(x0 - 8, y0 - 8, 16, 16);
      }
      ctx.fillStyle = '#16213a'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText((s.t === 'R' ? 'θ' : 'd') + (i + 1), x0 + 12, y0 - 12);
    });
  }

  function drawGripper(f) {
    const [ex, ey] = P2(f.x, f.y);
    const dx = Math.cos(f.a), dy = -Math.sin(f.a);   // dirección en píxeles
    const px = -dy, py = dx;                           // perpendicular
    const open = 9;
    ctx.strokeStyle = '#16213a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [1, -1].forEach(sg => {
      ctx.beginPath();
      ctx.moveTo(ex + px * open * sg, ey + py * open * sg);
      ctx.lineTo(ex + px * open * sg + dx * 18, ey + py * open * sg + dy * 18);
      ctx.lineTo(ex + px * (open - 5) * sg + dx * 24, ey + py * (open - 5) * sg + dy * 24);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(ex + px * open, ey + py * open); ctx.lineTo(ex - px * open, ey - py * open); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  function draw() {
    drawBackground();
    if (chkWs.checked && wsCanvas) ctx.drawImage(wsCanvas, 0, 0, W, H);
    if (trace.length > 1) {
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath();
      trace.forEach((p, i) => { const [x, y] = P2(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
    drawBase();
    const f = fk(vals);
    drawArm(f);
    drawGripper(f);
    if (target && mode === 'ik') {
      const [tx, ty] = P2(target.x, target.y);
      ctx.strokeStyle = '#0f9d6b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI * 2); ctx.moveTo(tx - 15, ty); ctx.lineTo(tx + 15, ty); ctx.moveTo(tx, ty - 15); ctx.lineTo(tx, ty + 15); ctx.stroke();
    }
    updateReadout(f);
  }

  // ---------- Interfaz ----------
  const typeName = (t) => t === 'R' ? 'Rotativa' : 'Prismática';

  function buildSliders() {
    elSliders.innerHTML = '';
    joints.forEach((j, i) => {
      const row = document.createElement('div');
      row.className = 'joint-row';
      const unit = j.t === 'R' ? '°' : ' cm';
      row.innerHTML =
        `<label for="j${i}"><span class="chip ${j.t}">${typeName(j.t)}</span>Articulación ${i + 1} <small>(${j.t === 'R' ? 'θ' : 'd'}${i + 1})</small></label>` +
        `<div class="slider-line"><input type="range" id="j${i}" min="${j.min}" max="${j.max}" step="1" value="${Math.round(vals[i])}">` +
        `<output id="o${i}" for="j${i}">${Math.round(vals[i])}${unit}</output></div>`;
      elSliders.appendChild(row);
      row.querySelector('input').addEventListener('input', (e) => {
        vals[i] = +e.target.value; target = null; dirty = true; refreshOutputs();
      });
    });
    btnDel.disabled = joints.length <= 1;
    btnAddR.disabled = btnAddP.disabled = joints.length >= MAX_JOINTS;
  }

  function refreshOutputs() {
    joints.forEach((j, i) => {
      const inp = $('j' + i), out = $('o' + i);
      if (!inp) return;
      inp.value = Math.round(vals[i]);
      out.textContent = Math.round(vals[i]) + (j.t === 'R' ? '°' : ' cm');
    });
  }

  function updateReadout(f) {
    const nR = joints.filter(j => j.t === 'R').length, nP = joints.length - nR;
    let phi = ((f.a / DEG + 180) % 360 + 360) % 360 - 180;
    elRead.innerHTML =
      `<dt>Grados de libertad</dt><dd>${joints.length} GDL</dd>` +
      `<dt>Composición</dt><dd>${nR} rotativa${nR === 1 ? '' : 's'} + ${nP} prismática${nP === 1 ? '' : 's'}</dd>` +
      `<dt>Efector (x, y)</dt><dd>(${f.x.toFixed(0)}, ${f.y.toFixed(0)}) cm</dd>` +
      `<dt>Orientación</dt><dd>${phi.toFixed(0)}°</dd>`;
  }

  function load(key) {
    const p = PRESETS[key];
    joints = p.joints.map(j => ({ ...j }));
    vals = joints.map(j => j.v);
    initVals = vals.slice();
    base = p.base; target = null; trace = [];
    elDesc.textContent = p.desc;
    buildSliders(); computeWorkspace();
  }

  function setCustom() {
    elPreset.value = 'custom';
    elDesc.textContent = PRESETS.custom.desc;
    initVals = vals.slice();
    trace = []; target = null;
    buildSliders(); computeWorkspace();
  }

  // Presets en el desplegable
  Object.keys(PRESETS).forEach(k => {
    const o = document.createElement('option'); o.value = k; o.textContent = PRESETS[k].name; elPreset.appendChild(o);
  });
  elPreset.addEventListener('change', () => load(elPreset.value));

  btnReset.addEventListener('click', () => { vals = initVals.slice(); target = null; trace = []; refreshOutputs(); dirty = true; });
  btnClearTrace.addEventListener('click', () => { trace = []; dirty = true; });
  chkWs.addEventListener('change', () => dirty = true);
  btnAddR.addEventListener('click', () => {
    if (joints.length >= MAX_JOINTS) return;
    joints.push(R(70, -150, 150, 0)); vals.push(0); setCustom();
  });
  btnAddP.addEventListener('click', () => {
    if (joints.length >= MAX_JOINTS) return;
    joints.push(P(40, 0, 100, 30, +selDir.value)); vals.push(30); setCustom();
  });
  btnDel.addEventListener('click', () => {
    if (joints.length <= 1) return;
    joints.pop(); vals.pop(); setCustom();
  });

  document.querySelectorAll('input[name="sim-mode"]').forEach(r => r.addEventListener('change', () => {
    mode = document.querySelector('input[name="sim-mode"]:checked').value;
    canvas.classList.toggle('ik', mode === 'ik');
    if (mode !== 'ik') target = null;
    dirty = true;
  }));

  // Cinemática inversa con el ratón / dedo
  let dragging = false;
  function setTargetFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
    target = { x: (px - bx) / S, y: Math.max(0, (by - py) / S) };
    dirty = true;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'ik') return;
    dragging = true; canvas.setPointerCapture(e.pointerId); setTargetFromEvent(e);
  });
  canvas.addEventListener('pointermove', (e) => { if (dragging && mode === 'ik') setTargetFromEvent(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  // Bucle de animación
  let lastEnd = null;
  function frame() {
    let moving = false;
    if (mode === 'ik' && target) {
      for (let k = 0; k < 4; k++) moving = ikStep() || moving;
      if (moving) refreshOutputs();
    }
    if (moving) dirty = true;
    if (dirty) {
      const f = fk(vals);
      if (chkTrace.checked && (!lastEnd || Math.hypot(f.x - lastEnd[0], f.y - lastEnd[1]) > 0.8)) {
        trace.push([f.x, f.y]); if (trace.length > 900) trace.shift(); lastEnd = [f.x, f.y];
      }
      draw();
      dirty = false;
    }
    requestAnimationFrame(frame);
  }

  load('rr');
  requestAnimationFrame(frame);
})();
