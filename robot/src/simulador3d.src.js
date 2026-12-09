/* Simulador 3D de brazos robóticos (Three.js, incluido en js/vendor).
   IES Comuneros de Castilla · Dpto. de Tecnología · Control y Robótica
   Cada brazo es una cadena de articulaciones: R (rotativa, gira sobre un eje) o P (prismática, se desliza). */
import * as THREE from '../js/vendor/three.module.min.js';
import { OrbitControls } from '../js/vendor/OrbitControls.js';

const host = document.getElementById('sim3d');
if (host) init();

function init() {
  const DEG = Math.PI / 180;
  const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#0ea5e9'];
  const $ = (id) => document.getElementById(id);
  const elPreset = $('s3-preset'), elDesc = $('s3-desc'), elSliders = $('s3-sliders'),
        elRead = $('s3-readout'), chkAxes = $('s3-axes'), btnDemo = $('s3-demo'),
        btnReset = $('s3-reset'), btnView = $('s3-view'), gdlBox = $('s3-gdl-box'),
        gdlRange = $('s3-gdl'), gdlOut = $('s3-gdl-out'), msg = $('sim3d-msg');

  // ---------- Definición de los brazos ----------
  // off: posición de la articulación respecto a la anterior (cm); via: puntos intermedios del eslabón.
  const R = (n, axis, off, min, max, home, extra = {}) => ({ n, t: 'R', axis, off, min, max, home, ...extra });
  const P = (n, axis, off, min, max, home, extra = {}) => ({ n, t: 'P', axis, off, min, max, home, ...extra });

  const GDL_NOTES = [
    'Base: gira todo el brazo a izquierda y derecha.',
    'Hombro: inclina el brazo hacia delante y hacia atrás.',
    'Codo: acerca o aleja la pinza del cuerpo.',
    'Antebrazo: gira el antebrazo sobre su propio eje.',
    'Muñeca: cabecea la pinza arriba y abajo.',
    'Giro de la pinza: gira la herramienta sobre su eje.'
  ];

  const PRESETS = {
    art: {
      name: 'Articulado · hasta 6 GDL (RRRRRR)',
      desc: 'Como los brazos industriales: seis articulaciones rotativas. Con 3 de ellas se coloca la pinza en el espacio; con las otras 3 se orienta. Prueba a ir activando grados de libertad.',
      tool: { dir: [0, 1, 0], len: 22 }, gdl: true,
      joints: [
        R('Base (giro)', [0, 1, 0], [0, 6, 0], -170, 170, 0, { link: false }),
        R('Hombro', [0, 0, 1], [0, 22, 0], -90, 90, -30),
        R('Codo', [0, 0, 1], [0, 55, 0], -140, 140, -50),
        R('Antebrazo (giro)', [0, 1, 0], [0, 45, 0], -170, 170, 0),
        R('Muñeca (cabeceo)', [0, 0, 1], [0, 30, 0], -120, 120, 40),
        R('Giro de pinza', [0, 1, 0], [0, 14, 0], -170, 170, 0)
      ]
    },
    cart: {
      name: 'Cartesiano · 3 GDL (PPP)',
      desc: 'Tres articulaciones prismáticas perpendiculares: la pinza se mueve en línea recta en X, Z y altura, como una impresora 3D o un pórtico industrial. Es el más fácil de programar.',
      tool: { dir: [0, -1, 0], len: 14 }, decor: 'gantry',
      joints: [
        P('Eje X', [1, 0, 0], [-40, 72, 0], 0, 80, 40, { link: false }),
        P('Eje Z', [0, 0, 1], [0, 0, -35], 0, 70, 35, { link: false }),
        P('Eje vertical', [0, -1, 0], [0, 0, 0], 0, 55, 25, { link: false })
      ]
    },
    cyl: {
      name: 'Cilíndrico · 3 GDL (RPP)',
      desc: 'Una rotación (la base gira) y dos traslaciones (sube y baja, y extiende el brazo). El espacio de trabajo tiene forma de cilindro hueco.',
      tool: { dir: [1, 0, 0], len: 14 },
      joints: [
        R('Base (giro)', [0, 1, 0], [0, 6, 0], -170, 170, 30, { link: false }),
        P('Elevación', [0, 1, 0], [0, 10, 0], 0, 50, 20, { link: false, rail: 6 }),
        P('Extensión', [1, 0, 0], [8, 8, 0], 0, 60, 25, { link: false })
      ]
    },
    scara: {
      name: 'SCARA · 4 GDL (RRPR)',
      desc: 'Muy usado para montar piezas en electrónica: dos giros en horizontal, un movimiento vertical (el «quill») y un giro final de la herramienta.',
      tool: { dir: [0, -1, 0], len: 12 },
      joints: [
        R('Hombro (giro)', [0, 1, 0], [0, 6, 0], -130, 130, 30, { link: false }),
        R('Codo (giro)', [0, 1, 0], [55, 44, 0], -140, 140, -60, { via: [[0, 44, 0]] }),
        P('Bajar / subir', [0, -1, 0], [48, 0, 0], 0, 35, 12),
        R('Giro de herramienta', [0, -1, 0], [0, 0, 0], -170, 170, 0, { link: false })
      ]
    }
  };

  // ---------- Escena ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    msg.hidden = false;
    msg.textContent = 'Tu navegador no puede mostrar gráficos 3D (WebGL). Usa el simulador 2D de arriba.';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'width:100%;height:100%;display:block;border-radius:10px';
  host.appendChild(canvas);
  host.tabIndex = 0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3f6fd');
  const camera = new THREE.PerspectiveCamera(45, 4 / 3, 1, 1500);
  const HOME_CAM = new THREE.Vector3(185, 135, 215), HOME_TARGET = new THREE.Vector3(30, 50, 0);
  camera.position.copy(HOME_CAM);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 70; controls.maxDistance = 420;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.listenToKeyEvents(host);
  controls.update();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(120, 220, 110);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 600 });
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 64), new THREE.MeshStandardMaterial({ color: '#f4f6fc', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(200, 20, 0x8fa2cf, 0xc3cde8);
  grid.position.y = 0.1; scene.add(grid);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  // ---------- Construcción del brazo ----------
  const stdMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.15, ...extra });
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const UP = new THREE.Vector3(0, 1, 0);

  function segment(a, b, radius, mat) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    if (len < 0.01) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 20), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.castShadow = true;
    return m;
  }
  const ball = (p, r, mat) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.position.copy(p); m.castShadow = true; return m; };

  let arm = null;           // { root, joints:[{def, axis, group, pivot, mat}], tcp }
  let q = [];               // valores actuales de cada articulación
  let activeN = 6;
  let preset = PRESETS.art;

  function disposeArm() {
    if (!arm) return;
    scene.remove(arm.root);
    arm.root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    arm = null;
  }

  function buildArm() {
    disposeArm();
    const root = new THREE.Group();
    scene.add(root);
    const dark = stdMat('#334155', { roughness: 0.6 });

    // peana
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(18, 20, 6, 40), dark);
    ped.position.y = 3; ped.castShadow = true; ped.receiveShadow = true; root.add(ped);

    if (preset.decor === 'gantry') {
      [-40, 40].forEach(x => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(6, 72, 6), dark);
        post.position.set(x, 36, 0); post.castShadow = true; root.add(post);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(92, 5, 6), dark);
      beam.position.set(0, 72, 0); beam.castShadow = true; root.add(beam);
    }

    const joints = [];
    let parent = root;
    preset.joints.forEach((d, i) => {
      const color = COLORS[i % COLORS.length];
      const mat = stdMat(color);
      const axis = V(d.axis).normalize();
      const off = V(d.off);

      // eslabón entre la articulación anterior y esta (se dibuja en el sistema del padre)
      if (d.link !== false) {
        const linkMat = stdMat(i > 0 ? COLORS[(i - 1) % COLORS.length] : '#64748b', { roughness: 0.55 });
        const pts = [new THREE.Vector3(), ...(d.via || []).map(V), off];
        for (let k = 0; k < pts.length - 1; k++) {
          const s = segment(pts[k], pts[k + 1], 4.2, linkMat); if (s) parent.add(s);
          if (k > 0) parent.add(ball(pts[k], 4.2, linkMat));
        }
      }

      const group = new THREE.Group(); group.position.copy(off); parent.add(group);
      const pivot = new THREE.Group(); group.add(pivot);

      if (d.t === 'R') {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 12, 28), mat);
        cyl.quaternion.setFromUnitVectors(UP, axis); cyl.castShadow = true; pivot.add(cyl);
      } else {
        const car = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), mat);
        car.castShadow = true; pivot.add(car);
        const size = d.rail || 4;
        const len = (d.max - d.min) + 10;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(size, size, len), dark);
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
        rail.position.copy(axis).multiplyScalar((d.min + d.max) / 2);
        rail.castShadow = true; group.add(rail);
      }

      // flecha del eje
      const arrow = new THREE.ArrowHelper(axis, new THREE.Vector3(), 28, color, 8, 5);
      arrow.line.material.depthTest = false; arrow.cone.material.depthTest = false;
      arrow.renderOrder = 10; arrow.name = 'axis'; arrow.visible = chkAxes.checked;
      group.add(arrow);

      joints.push({ def: d, axis, group, pivot, mat });
      parent = pivot;
    });

    // herramienta (pinza) y punto central de la herramienta (TCP)
    const dir = V(preset.tool.dir).normalize(), L = preset.tool.len;
    const stem = segment(new THREE.Vector3(), dir.clone().multiplyScalar(L * 0.55), 2.6, dark);
    if (stem) parent.add(stem);
    const grip = new THREE.Group();
    grip.position.copy(dir).multiplyScalar(L * 0.55);
    grip.quaternion.setFromUnitVectors(UP, dir);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 5), stdMat('#16213a'));
    palm.castShadow = true; grip.add(palm);
    [-6, 6].forEach(x => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, L * 0.45, 4), stdMat('#16213a'));
      f.position.set(x, L * 0.225, 0); f.castShadow = true; grip.add(f);
    });
    parent.add(grip);
    const tcp = new THREE.Object3D(); tcp.position.copy(dir).multiplyScalar(L);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 10), new THREE.MeshBasicMaterial({ color: '#ef4444', depthTest: false }));
    dot.renderOrder = 11; tcp.add(dot);
    parent.add(tcp);

    arm = { root, joints, tcp };
  }

  function applyPose() {
    arm.joints.forEach((j, i) => {
      if (j.def.t === 'R') j.pivot.quaternion.setFromAxisAngle(j.axis, q[i] * DEG);
      else j.pivot.position.copy(j.axis).multiplyScalar(q[i]);
    });
  }

  // ---------- Interfaz ----------
  const unit = (d) => (d.t === 'R' ? '°' : ' cm');
  let sliderEls = [];

  function isActive(i) { return !preset.gdl || i < activeN; }

  function buildSliders() {
    elSliders.innerHTML = ''; sliderEls = [];
    preset.joints.forEach((d, i) => {
      const row = document.createElement('div');
      row.className = 'joint-row';
      row.innerHTML =
        `<label for="s3-j${i}"><span class="chip ${d.t}">${d.t === 'R' ? 'Rotativa' : 'Prismática'}</span>${i + 1}. ${d.n}</label>` +
        `<div class="slider-line"><input type="range" id="s3-j${i}" min="${d.min}" max="${d.max}" step="1" value="${Math.round(q[i])}">` +
        `<output for="s3-j${i}">${Math.round(q[i])}${unit(d)}</output></div>`;
      const input = row.querySelector('input'), out = row.querySelector('output');
      input.addEventListener('input', () => { stopDemo(); q[i] = +input.value; out.textContent = input.value + unit(d); changed(); });
      const hi = (on) => { if (arm && arm.joints[i]) arm.joints[i].mat.emissive.set(on ? 0x555555 : 0x000000); };
      input.addEventListener('focus', () => hi(true)); input.addEventListener('blur', () => hi(false));
      input.addEventListener('pointerenter', () => hi(true)); input.addEventListener('pointerleave', () => hi(false));
      elSliders.appendChild(row);
      sliderEls.push({ row, input, out });
    });
    refreshSliders();
  }

  function refreshSliders() {
    preset.joints.forEach((d, i) => {
      const s = sliderEls[i]; if (!s) return;
      const on = isActive(i);
      s.input.disabled = !on; s.row.style.opacity = on ? '1' : '.45';
      s.input.value = Math.round(q[i]); s.out.textContent = Math.round(q[i]) + unit(d);
    });
  }

  // Lectura (se crea una vez por brazo y solo se actualizan los valores)
  let rd = {};
  function buildReadout() {
    elRead.innerHTML =
      '<dt>Grados de libertad</dt><dd id="s3-r-gdl"></dd>' +
      '<dt>Composición</dt><dd id="s3-r-comp"></dd>' +
      '<dt>Pinza X</dt><dd id="s3-r-x"></dd>' +
      '<dt>Pinza Z</dt><dd id="s3-r-z"></dd>' +
      '<dt>Pinza altura</dt><dd id="s3-r-y"></dd>';
    rd = { gdl: $('s3-r-gdl'), comp: $('s3-r-comp'), x: $('s3-r-x'), z: $('s3-r-z'), y: $('s3-r-y') };
  }
  const p3 = new THREE.Vector3();
  function updateReadout() {
    const act = preset.joints.filter((_, i) => isActive(i));
    const nR = act.filter(d => d.t === 'R').length, nP = act.length - nR;
    rd.gdl.textContent = `${act.length} GDL`;
    rd.comp.textContent = `${nR} rotativa${nR === 1 ? '' : 's'} + ${nP} prismática${nP === 1 ? '' : 's'}`;
    arm.tcp.getWorldPosition(p3);
    rd.x.textContent = p3.x.toFixed(0) + ' cm'; rd.z.textContent = p3.z.toFixed(0) + ' cm'; rd.y.textContent = p3.y.toFixed(0) + ' cm';
  }

  function changed() { applyPose(); updateReadout(); }

  function updateGdlNote() {
    let note = $('s3-gdl-note');
    if (!note) { note = document.createElement('p'); note.id = 's3-gdl-note'; note.className = 'callout'; gdlBox.appendChild(note); }
    note.textContent = `Último GDL añadido (${activeN}): ${GDL_NOTES[activeN - 1]}` +
      (activeN === 6 ? ' Con 6 GDL se coloca la pinza (3 posiciones) y se orienta (3 giros) libremente.' : '');
  }

  function loadPreset(key) {
    stopDemo();
    preset = PRESETS[key];
    q = preset.joints.map(d => d.home);
    elDesc.textContent = preset.desc;
    gdlBox.hidden = !preset.gdl;
    if (preset.gdl) { activeN = +gdlRange.value; updateGdlNote(); }
    buildArm(); buildSliders(); buildReadout(); changed();
  }

  Object.keys(PRESETS).forEach(k => elPreset.add(new Option(PRESETS[k].name, k)));
  elPreset.addEventListener('change', () => loadPreset(elPreset.value));

  gdlRange.addEventListener('input', () => {
    stopDemo();
    activeN = +gdlRange.value; gdlOut.textContent = activeN;
    preset.joints.forEach((d, i) => { if (!isActive(i)) q[i] = d.home; });
    updateGdlNote(); refreshSliders(); changed();
  });

  chkAxes.addEventListener('change', () => arm.root.traverse(o => { if (o.name === 'axis') o.visible = chkAxes.checked; }));
  btnReset.addEventListener('click', () => { stopDemo(); q = preset.joints.map(d => d.home); refreshSliders(); changed(); });
  btnView.addEventListener('click', () => { camera.position.copy(HOME_CAM); controls.target.copy(HOME_TARGET); controls.update(); });

  // ---------- Demostración ----------
  let demo = false, t0 = 0, base = [];
  function startDemo() {
    demo = true; t0 = performance.now(); base = q.slice();
    btnDemo.textContent = '⏸ Detener'; btnDemo.setAttribute('aria-pressed', 'true');
  }
  function stopDemo() {
    if (!demo) return;
    demo = false; btnDemo.textContent = '▶ Demostración'; btnDemo.setAttribute('aria-pressed', 'false');
  }
  btnDemo.addEventListener('click', () => (demo ? stopDemo() : startDemo()));
  function stepDemo() {
    const t = (performance.now() - t0) / 1000;
    preset.joints.forEach((d, i) => {
      if (!isActive(i)) return;
      const range = d.max - d.min;
      const amp = d.t === 'R' ? Math.min(55, range * 0.3) : range * 0.4;
      const mid = Math.min(d.max - amp, Math.max(d.min + amp, base[i]));
      q[i] = mid + amp * Math.sin(t * (0.6 + 0.17 * i) + i);
    });
    refreshSliders(); changed();
  }

  // ---------- Bucle: solo se dibuja cuando el simulador está a la vista ----------
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(host);
  function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    if (demo) stepDemo();
    controls.update();
    renderer.render(scene, camera);
  }

  loadPreset('art');
  loop();
}
