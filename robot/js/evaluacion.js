/* Prueba de evaluación con código de acceso.
   AVISO: al ser una web estática, el control del código se hace en el navegador. Sirve para que el
   alumnado no entre por error o curiosidad, pero no es seguridad real (ver README). */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  if (!$('ev-gate')) return;

  // Hash del código (no se guarda en claro). Para cambiar el código: ver README.
  const SALT = 'comuneros|';
  const CODE_HASH = '3r82wz6eg5';
  const hash = (s, seed = 0) => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  };

  const gate = $('ev-gate'), start = $('ev-start'), exam = $('ev-exam'), result = $('ev-result');
  const codeInput = $('ev-code'), codeMsg = $('ev-code-msg');
  let fails = 0, lockedUntil = 0, data = null, running = false;

  // ---------- Registro de intentos (en este navegador) ----------
  // Cada registro: { id, name, group, attempt, start, end, mark, points, byTime }
  const KEY = 'ev-registro-v1';
  let mem = [];
  const loadLog = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return mem; } };
  const saveLog = (arr) => { mem = arr; try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch { /* sin almacenamiento: queda en memoria */ } };
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sameStudent = (r, name, group) => norm(r.name) === norm(name) && norm(r.group) === norm(group);
  const fmtDate = (iso) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
  const sendRemote = (rec) => {   // opcional: CONFIG.endpoint (p. ej. una hoja de cálculo con Google Apps Script)
    const url = data && data.CONFIG && data.CONFIG.endpoint;
    if (!url) return;
    try { fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec), keepalive: true }); } catch { /* sin red */ }
  };

  // Panel de profesorado (código aparte)
  const TEACHER_HASH = '1lim4filggd';
  $('ev-teacher-toggle').addEventListener('click', () => { const t = $('ev-teacher'); t.hidden = !t.hidden; if (!t.hidden) $('ev-teacher-code').focus(); });
  $('ev-teacher-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (hash(SALT + $('ev-teacher-code').value.trim()) !== TEACHER_HASH) { $('ev-teacher-msg').textContent = 'Código de profesorado incorrecto.'; return; }
    $('ev-teacher-msg').textContent = ''; $('ev-teacher-code').value = '';
    showRegistry();
  });
  function showRegistry() {
    const box = $('ev-registry'); box.hidden = false; box.innerHTML = '';
    const log = loadLog();
    box.append(el('h4', '', `Registro de intentos en este equipo (${log.length})`));
    if (!log.length) { box.append(el('p', 'hint', 'Todavía no hay intentos registrados.')); return; }
    const table = document.createElement('table'); table.className = 'ev-table';
    const head = document.createElement('tr');
    ['Alumno/a', 'Grupo', 'Intento', 'Inicio', 'Nota', 'Estado'].forEach(h => head.append(el('th', '', h)));
    table.append(head);
    log.forEach(r => {
      const tr = document.createElement('tr');
      [r.name, r.group, String(r.attempt), fmtDate(r.start), r.mark == null ? '—' : fmt(r.mark), r.end ? (r.byTime ? 'Entregado por tiempo' : 'Entregado') : 'Sin entregar'].forEach(v => tr.append(el('td', '', v)));
      table.append(tr);
    });
    const wrap = el('div', 'ev-table-wrap'); wrap.append(table); box.append(wrap);
    const acts = el('div', 'pdf-actions');
    const bCsv = el('button', 'btn small', 'Descargar CSV'); bCsv.type = 'button';
    bCsv.addEventListener('click', () => {
      const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const rows = [['nombre', 'grupo', 'intento', 'inicio', 'fin', 'nota', 'puntos', 'entregado_por_tiempo']].concat(
        log.map(r => [r.name, r.group, r.attempt, r.start, r.end || '', r.mark ?? '', r.points ?? '', r.byTime ? 'si' : 'no']));
      const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'registro-evaluacion.csv'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    const bClear = el('button', 'btn small ghost', 'Borrar registro'); bClear.type = 'button';
    bClear.addEventListener('click', () => { if (window.confirm('¿Borrar todo el registro de intentos de este equipo?')) { saveLog([]); showRegistry(); } });
    acts.append(bCsv, bClear); box.append(acts);
  }

  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const fmt = (n) => n.toFixed(2).replace('.', ',').replace(/,00$/, '').replace(/(,\d)0$/, '$1');

  // ---------- 1. Código ----------
  $('ev-code-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now < lockedUntil) { codeMsg.textContent = `Demasiados intentos. Espera ${Math.ceil((lockedUntil - now) / 1000)} s.`; return; }
    const code = codeInput.value.trim();
    if (hash(SALT + code) !== CODE_HASH) {
      fails++;
      codeMsg.textContent = 'Código incorrecto.';
      if (fails >= 5) { lockedUntil = now + 30000; fails = 0; codeMsg.textContent = 'Demasiados intentos. Espera 30 s.'; }
      codeInput.select();
      return;
    }
    codeMsg.textContent = 'Cargando la prueba…';
    const s = document.createElement('script');
    s.src = 'js/evaluacion-datos.js';
    s.onload = () => {
      data = window.EVAL_DATA;
      if (!data) { codeMsg.textContent = 'No se ha podido cargar la prueba.'; return; }
      codeMsg.textContent = '';
      $('ev-minutes').textContent = data.CONFIG.minutes;
      gate.hidden = true; start.hidden = false;
      $('ev-name').focus();
    };
    s.onerror = () => { codeMsg.textContent = 'No se ha podido cargar la prueba. Revisa la conexión.'; };
    document.head.appendChild(s);
  });

  // ---------- 2. Datos del alumno ----------
  $('ev-start-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('ev-name').value.trim(), group = $('ev-group').value.trim();
    if (!name || !group) { $('ev-start-msg').textContent = 'Escribe tu nombre y tu grupo para empezar.'; return; }
    const prior = loadLog().filter(r => sameStudent(r, name, group));
    const max = data.CONFIG.maxAttempts || 0;
    if (max > 0 && prior.length >= max) {
      $('ev-start-msg').textContent = `Ya has hecho ${prior.length} intento(s) y el máximo permitido es ${max}. Habla con tu profesor o profesora.`;
      return;
    }
    $('ev-start-msg').textContent = '';
    beginExam(name, group, prior.length + 1, prior);
  });

  // ---------- 3. Examen ----------
  let items = [], deadline = 0, timerId = 0, student = null, startedAt = 0;

  let record = null;
  function beginExam(name, group, attempt, prior) {
    student = { name, group, attempt, prior };
    start.hidden = true; exam.hidden = false; running = true;
    $('ev-who').textContent = `${name} · ${group} · Intento n.º ${attempt}`;
    startedAt = Date.now();
    // el intento se registra al empezar (aunque luego se abandone)
    record = { id: startedAt + '-' + Math.random().toString(36).slice(2, 7), name, group, attempt, start: new Date(startedAt).toISOString(), end: null, mark: null, points: null, byTime: false };
    saveLog(loadLog().concat(record)); sendRemote({ event: 'inicio', ...record });
    deadline = startedAt + data.CONFIG.minutes * 60000;
    renderQuestions();
    tick(); timerId = setInterval(tick, 1000);
    window.addEventListener('beforeunload', warnLeave);
    exam.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const warnLeave = (e) => { if (running) { e.preventDefault(); e.returnValue = ''; } };

  function renderQuestions() {
    const box = $('ev-questions'); box.innerHTML = '';
    items = data.QUESTIONS.map((q, n) => {
      const card = el('div', 'ev-q');
      const title = el('div', 'q-title');
      title.append(el('small', '', `${n + 1}/${data.QUESTIONS.length}`));
      const it = { q, card, get: null };

      if (q.type === 'cloze') {
        title.append('Completa la frase:');
        card.append(title);
        const line = el('div', 'cloze-line');
        const selects = [];
        q.t.split(/(\{\{.*?\}\})/).forEach(part => {
          const m = part.match(/^\{\{(.*)\}\}$/);
          if (!m) { line.append(part); return; }
          const s = document.createElement('select');
          s.setAttribute('aria-label', 'Hueco por completar');
          s.add(new Option('— elige —', ''));
          shuffle(q.bank).forEach(w => s.add(new Option(w, w)));
          s.dataset.answer = m[1]; s.addEventListener('change', progress);
          selects.push(s); line.append(s);
        });
        card.append(line);
        it.get = () => ({ answered: selects.every(s => s.value), score: selects.filter(s => s.value === s.dataset.answer).length / selects.length,
          given: selects.map(s => s.value || '—').join(', '), right: selects.map(s => s.dataset.answer).join(', ') });
      } else {
        title.append(q.q); card.append(title);
        const opts = q.type === 'tf'
          ? [{ t: 'Verdadero', ok: q.a === true }, { t: 'Falso', ok: q.a === false }]
          : shuffle(q.o.map((t, i) => ({ t, ok: i === q.a })));
        const inputs = [];
        opts.forEach((o, k) => {
          const lab = el('label', 'ev-opt');
          const inp = document.createElement('input');
          inp.type = 'radio'; inp.name = 'ev-q' + n; inp.value = String(k);
          inp.addEventListener('change', progress);
          lab.append(inp, el('span', '', o.t)); card.append(lab); inputs.push(inp);
        });
        it.get = () => {
          const i = inputs.findIndex(x => x.checked);
          return { answered: i >= 0, score: i >= 0 && opts[i].ok ? 1 : 0,
            given: i >= 0 ? opts[i].t : 'Sin responder', right: opts.find(o => o.ok).t };
        };
      }
      box.append(card);
      return it;
    });
    progress();
  }

  function progress() {
    const done = items.filter(i => i.get().answered).length;
    $('ev-progress').textContent = `${done} / ${items.length}`;
    $('ev-unanswered').textContent = done === items.length ? 'Todo respondido. Puedes entregar.' : `Sin responder: ${items.length - done}`;
    items.forEach(i => { if (i.get().answered) i.card.classList.remove('missing'); });
  }

  function tick() {
    const left = Math.max(0, deadline - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
    $('ev-time').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    document.querySelector('.ev-timer').classList.toggle('low', left < 5 * 60000);
    if (left === 0) finish(true);
  }

  $('ev-submit').addEventListener('click', () => {
    const missing = items.filter(i => !i.get().answered);
    if (missing.length) {
      missing.forEach(i => i.card.classList.add('missing'));
      if (!window.confirm(`Te quedan ${missing.length} pregunta(s) sin responder. ¿Quieres entregar igualmente?`)) {
        missing[0].card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    finish(false);
  });

  // ---------- 4. Resultado ----------
  function finish(byTime) {
    if (!running) return;
    running = false; clearInterval(timerId);
    window.removeEventListener('beforeunload', warnLeave);
    const res = items.map(i => i.get());
    const total = res.reduce((a, r) => a + r.score, 0);
    const max = items.length;
    const mark = 10 * total / max;
    const used = Math.min(Date.now(), deadline) - startedAt;
    const usedTxt = `${Math.floor(used / 60000)} min ${Math.floor(used / 1000) % 60} s`;
    const when = new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
    const rounded = Math.round(mark * 100) / 100;

    exam.hidden = true; result.hidden = false; result.innerHTML = '';
    result.append(el('h3', '', data.CONFIG.title));
    // actualizar el registro con el resultado
    Object.assign(record, { end: new Date().toISOString(), mark: rounded, points: Math.round(total * 100) / 100, byTime: !!byTime });
    saveLog(loadLog().map(r => (r.id === record.id ? record : r))); sendRemote({ event: 'fin', ...record });

    result.append(el('p', '', `${student.name} · ${student.group}`));
    result.append(el('p', '', `Intento n.º ${student.attempt}` + (data.CONFIG.maxAttempts ? ` de ${data.CONFIG.maxAttempts}` : '')));
    if (student.prior.length) {
      result.append(el('p', 'hint', 'Intentos anteriores: ' + student.prior.map(r => `n.º ${r.attempt}: ${r.mark == null ? 'sin entregar' : fmt(r.mark) + '/10'} (${fmtDate(r.start)})`).join(' · ')));
    }
    result.append(el('p', 'hint', `${when} · Tiempo empleado: ${usedTxt}${byTime ? ' (se acabó el tiempo y la prueba se entregó sola)' : ''}`));
    result.append(el('div', 'ev-grade', `${fmt(rounded)} / 10`));
    result.append(el('p', '', `Puntuación: ${fmt(Math.round(total * 100) / 100)} de ${max} puntos. ` +
      (mark >= 5 ? 'Prueba superada.' : 'No alcanzas el 5; repasa la teoría y practica con las actividades.')));

    const actions = el('div', 'pdf-actions no-print');
    const bPrint = el('button', 'btn small', 'Imprimir / guardar en PDF'); bPrint.type = 'button';
    bPrint.addEventListener('click', () => window.print());
    const bCopy = el('button', 'btn small ghost', 'Copiar resumen'); bCopy.type = 'button';
    bCopy.addEventListener('click', async () => {
      const txt = `${data.CONFIG.title}\n${student.name} · ${student.group} · Intento n.º ${student.attempt}\n${when}\nNota: ${fmt(rounded)} / 10 (${fmt(Math.round(total * 100) / 100)} de ${max})`;
      try { await navigator.clipboard.writeText(txt); bCopy.textContent = '¡Copiado!'; } catch { bCopy.textContent = 'No se pudo copiar'; }
    });
    const bHome = el('button', 'btn small ghost', 'Volver al inicio de la prueba'); bHome.type = 'button';
    bHome.addEventListener('click', () => window.location.reload());
    actions.append(bPrint, bCopy, bHome);
    result.append(actions);

    if (data.CONFIG.showSolutions) {
      const wrong = res.map((r, n) => ({ r, n })).filter(x => x.r.score < 1);
      const rev = el('div', 'ev-review');
      rev.append(el('h3', '', wrong.length ? 'Preguntas a repasar' : '¡Todas correctas!'));
      if (wrong.length) {
        const ul = document.createElement('ul');
        wrong.forEach(({ r, n }) => {
          const q = items[n].q, li = document.createElement('li');
          li.append(el('strong', '', `${n + 1}. ${q.type === 'cloze' ? q.t.replace(/\{\{|\}\}/g, '…').replace(/…([^…]*)…/g, '___') : q.q}`));
          li.append(document.createElement('br'));
          const ko = el('span', 'ev-ko', 'Tu respuesta: '); li.append(ko, r.given, document.createElement('br'));
          const ok = el('span', 'ev-ok', 'Correcta: '); li.append(ok, r.right);
          if (q.e) li.append(document.createElement('br'), el('span', 'hint', q.e));
          ul.append(li);
        });
        rev.append(ul);
      }
      result.append(rev);
    }
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
})();
