/* Test de opciones y actividad de completar conceptos. Contenido basado en los apuntes del departamento. */
(() => {
  'use strict';

  // Cada pregunta: q = enunciado, o = opciones, a = índice de la correcta, e = explicación.
  const QUESTIONS = [
    { q: 'Según los apuntes, un robot es…', o: ['Una máquina con forma humana que habla', 'Una máquina que realiza una acción de forma automática y adapta su actividad según lo que percibe del entorno', 'Cualquier máquina eléctrica', 'Un programa de ordenador'], a: 1, e: 'La clave es que actúa de forma automática y se adapta a la información que percibe.' },
    { q: '¿Cuál de estos es un ejemplo cotidiano de robot?', o: ['Una bombilla', 'Un túnel de lavado de coches', 'Un martillo', 'Un cable'], a: 1, e: 'El túnel de lavado empieza al detectar un coche y se adapta a su forma.' },
    { q: 'Un sistema de control (automatismo) capta información del entorno y…', o: ['La guarda sin usarla', 'Realiza alguna acción en función de los datos', 'Se apaga siempre', 'Solo la muestra en pantalla'], a: 1, e: 'Capta datos y, según ellos, actúa.' },
    { q: 'En el ejemplo con Arduino, ¿qué elemento hace de SENSOR?', o: ['El LED', 'El potenciómetro', 'El LDR', 'El cable USB'], a: 2, e: 'El LDR (resistencia dependiente de la luz) capta la luz y la convierte en señal eléctrica.' },
    { q: 'Si llega más luz a un LDR, su resistencia…', o: ['Aumenta', 'Disminuye', 'Se queda igual', 'Se hace infinita'], a: 1, e: 'Con más luz disminuye su resistencia; en la oscuridad aumenta.' },
    { q: 'En ese ejemplo, ¿qué elemento es el ACTUADOR?', o: ['El LDR', 'La placa Arduino', 'El LED', 'El umbral'], a: 2, e: 'El actuador realiza la acción: encender o apagar el LED.' },
    { q: 'La señal de referencia (o punto de ajuste) es…', o: ['El valor fijado con el que se compara la señal de entrada', 'La energía que usa el motor', 'El nombre del programa', 'La señal que sale del actuador'], a: 0, e: 'Es el umbral con el que se compara la señal del sensor.' },
    { q: 'El comparador y el controlador forman parte de…', o: ['Los elementos de control', 'La variable controlada', 'Los actuadores', 'Los sensores'], a: 0, e: 'En el ejemplo ambos los hace la placa Arduino.' },
    { q: 'La «variable controlada» en el ejemplo de la luz es…', o: ['El LED', 'La intensidad luminosa', 'El potenciómetro', 'La placa'], a: 1, e: 'Es la magnitud del entorno que se vigila y se controla.' },
    { q: 'La realimentación (feedback) consiste en…', o: ['Apagar el sistema', 'Vigilar continuamente la variable controlada con el sensor', 'Programar el robot una sola vez', 'Cambiar el actuador'], a: 1, e: 'El sensor sigue vigilando para detectar cualquier cambio.' },
    { q: 'Un sistema de LAZO ABIERTO…', o: ['Tiene sensor y realimentación', 'No monitoriza la variable controlada ni tiene realimentación', 'Se adapta siempre al entorno', 'Solo existe en robots'], a: 1, e: 'Sigue una secuencia prefijada, sin sensor.' },
    { q: '¿Cuál es un ejemplo de lazo ABIERTO?', o: ['Barrera de parking que sube al detectar un coche', 'Luz automática de una habitación', 'Calefacción con temporizador', 'Un robot que esquiva obstáculos'], a: 2, e: 'El temporizador conecta y desconecta a horas fijas, sin medir la temperatura.' },
    { q: '¿Cuál es un ejemplo de lazo CERRADO?', o: ['Puerta de garaje con mando a distancia', 'Calefacción con temporizador', 'Barrera de parking que se eleva al detectar un coche', 'Un reloj despertador'], a: 2, e: 'Usa un sensor (detecta el coche) y actúa según lo que mide.' },
    { q: 'Un robot puede verse como un sistema de control de lazo cerrado cuya acción controlada es…', o: ['La temperatura', 'El movimiento', 'El color', 'El sonido'], a: 1, e: 'En un robot la acción controlada es el movimiento de sus elementos.' },
    { q: '¿Qué tipo de robot representa aproximadamente el 90 % del total?', o: ['Androides', 'Médicos', 'Industriales', 'Móviles'], a: 2, e: 'Los robots industriales son brazos poliarticulados que repiten movimientos con precisión.' },
    { q: 'Los androides son robots que…', o: ['Se mueven con orugas', 'Intentan asemejarse a los seres humanos', 'Solo sirven para soldar', 'Operan en quirófano'], a: 1, e: 'Su función es experimental y divulgativa.' },
    { q: 'El robot Da Vinci es un ejemplo de robot…', o: ['Industrial', 'Androide', 'Médico', 'Móvil'], a: 2, e: 'Es un robot de asistencia en quirófano.' },
    { q: 'Un robot que explora terrenos con ruedas u orugas es un robot…', o: ['Móvil', 'Industrial', 'Androide', 'Sedentario'], a: 0, e: 'Los robots móviles se desplazan sobre ruedas u orugas.' },
    { q: 'Los grados de libertad (GDL) son…', o: ['El número de motores que consumen energía', 'El número de movimientos independientes que puede realizar un sistema mecánico', 'La velocidad máxima del robot', 'El peso que puede levantar'], a: 1, e: 'Cada articulación de un robot aporta un grado de libertad.' },
    { q: 'Un brazo con hombro, codo y muñeca (una articulación giratoria cada uno) tiene…', o: ['1 GDL', '2 GDL', '3 GDL', '6 GDL'], a: 2, e: 'Cada articulación aporta un grado de libertad: 3 en total.' },
    { q: 'Un grado de libertad TRANSLACIONAL permite…', o: ['Girar alrededor de un eje', 'Moverse en línea recta', 'Cambiar de color', 'Medir la temperatura'], a: 1, e: 'Por ejemplo, avanzar y retroceder.' },
    { q: 'Un grado de libertad ROTACIONAL permite…', o: ['Girar alrededor de un eje', 'Avanzar en línea recta', 'Guardar datos', 'Comparar señales'], a: 0, e: 'Es el giro alrededor de un eje, como el de un codo.' },
    { q: 'Los grados de libertad MIXTOS o compuestos…', o: ['No existen', 'Combinan traslación y rotación', 'Solo permiten girar', 'Solo sirven en robots móviles'], a: 1, e: 'Permiten movimientos más complejos.' },
    { q: 'Los 6 grados de libertad en el espacio son 3 translacionales y 3 rotacionales. ¿Cuál es un movimiento ROTACIONAL?', o: ['Surge', 'Sway', 'Heave', 'Yaw'], a: 3, e: 'Roll, Pitch y Yaw son rotaciones. Surge, Sway y Heave son traslaciones.' },
    { q: '«Heave» corresponde a moverse…', o: ['Adelante y atrás', 'Izquierda y derecha', 'Arriba y abajo', 'Girar a un lado'], a: 2, e: 'Heave es elevación y descenso.' },
    { q: 'Cuantos más grados de libertad tiene un robot, en general…', o: ['Menos flexible es', 'Más flexible y capaz de tareas complejas', 'Más lento va siempre', 'Menos preciso es'], a: 1, e: 'Más GDL aportan flexibilidad y precisión, aunque el diseño sea más complejo.' },
    { q: 'En el simulador, un brazo con dos articulaciones rotativas y una prismática tiene…', o: ['2 GDL', '3 GDL', '5 GDL', '6 GDL'], a: 1, e: 'Cuenta una por articulación: 2 + 1 = 3 GDL (es un brazo mixto).' }
  ];

  const TEST_SIZE = 12;
  const quizEl = document.getElementById('quiz');
  const scoreEl = document.getElementById('quiz-score');
  let answered = 0, correct = 0, total = 0;

  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function renderQuiz() {
    quizEl.innerHTML = '';
    answered = 0; correct = 0;
    const set = shuffle(QUESTIONS).slice(0, TEST_SIZE);
    total = set.length;
    set.forEach((item, n) => {
      const box = document.createElement('div');
      box.className = 'quiz-q';
      const title = document.createElement('div');
      title.className = 'q-title';
      title.innerHTML = `<small>${n + 1}/${total}</small>`;
      title.append(document.createTextNode(item.q));
      box.appendChild(title);
      const order = shuffle(item.o.map((t, i) => ({ t, ok: i === item.a })));
      const fb = document.createElement('div');
      fb.className = 'feedback';
      fb.setAttribute('aria-live', 'polite');
      const btns = order.map(opt => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = opt.t;
        b.addEventListener('click', () => {
          btns.forEach((x, k) => { x.disabled = true; if (order[k].ok) x.classList.add('correct'); });
          if (opt.ok) { correct++; fb.textContent = '✅ ¡Correcto! ' + item.e; }
          else { b.classList.add('wrong'); fb.textContent = '❌ No es esa. ' + item.e; }
          fb.classList.add('show');
          answered++; updateScore();
        });
        box.appendChild(b);
        return b;
      });
      box.appendChild(fb);
      quizEl.appendChild(box);
    });
    updateScore();
  }

  function updateScore() {
    let msg = `Aciertos: ${correct} / ${answered} (de ${total} preguntas)`;
    if (answered === total && total) {
      const pct = Math.round(100 * correct / total);
      msg = `Resultado final: ${correct} / ${total} (${pct} %) ` + (pct >= 90 ? '· ¡Excelente!' : pct >= 60 ? '· ¡Bien! Repasa los fallos.' : '· Repasa la teoría y vuelve a intentarlo.');
    }
    scoreEl.textContent = msg;
  }
  document.getElementById('quiz-restart').addEventListener('click', () => { renderQuiz(); quizEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  renderQuiz();

  // ---------- Completar conceptos ----------
  // Los huecos se marcan con {{respuesta correcta}}; el resto de opciones sale del banco.
  const CLOZE = [
    { t: 'Un robot es una máquina que realiza una acción de forma {{automática}} y adapta su actividad según la información que {{percibe}} del entorno.', bank: ['automática', 'manual', 'percibe', 'ignora'] },
    { t: 'El {{sensor}} capta una magnitud del entorno y la convierte en una señal {{eléctrica}}.', bank: ['sensor', 'actuador', 'eléctrica', 'mecánica'] },
    { t: 'El {{comparador}} compara la señal de entrada con la {{referencia}}, y el actuador realiza la {{acción}}.', bank: ['comparador', 'motor', 'referencia', 'resistencia', 'acción', 'pausa'] },
    { t: 'Un sistema de lazo {{cerrado}} necesita un sensor y {{realimentación}}; uno de lazo {{abierto}} sigue una secuencia prefijada.', bank: ['cerrado', 'abierto', 'realimentación', 'electricidad'] },
    { t: 'Los robots {{industriales}} son brazos poliarticulados y sedentarios; los robots {{móviles}} se desplazan con ruedas u orugas.', bank: ['industriales', 'médicos', 'móviles', 'androides'] },
    { t: 'Los grados de libertad son los movimientos {{independientes}} de un sistema; pueden ser {{translacionales}}, {{rotacionales}} o mixtos.', bank: ['independientes', 'idénticos', 'translacionales', 'térmicos', 'rotacionales', 'eléctricos'] },
    { t: 'En el espacio hay {{seis}} grados de libertad: tres de traslación (surge, sway, heave) y tres de {{rotación}} (roll, pitch, yaw).', bank: ['seis', 'dos', 'rotación', 'velocidad'] }
  ];

  const clozeEl = document.getElementById('cloze');
  const clozeScore = document.getElementById('cloze-score');
  const selects = [];

  function buildCloze() {
    clozeEl.innerHTML = ''; selects.length = 0;
    clozeScore.textContent = 'Huecos correctos: —';
    CLOZE.forEach(item => {
      const p = document.createElement('p');
      p.className = 'cloze';
      const parts = item.t.split(/(\{\{.*?\}\})/);
      parts.forEach(part => {
        const m = part.match(/^\{\{(.*)\}\}$/);
        if (!m) { p.append(document.createTextNode(part)); return; }
        const s = document.createElement('select');
        s.setAttribute('aria-label', 'Hueco por completar');
        const blank = new Option('— elige —', ''); s.add(blank);
        shuffle(item.bank).forEach(w => s.add(new Option(w, w)));
        s.dataset.answer = m[1];
        s.addEventListener('change', () => s.classList.remove('ok', 'ko'));
        selects.push(s); p.appendChild(s);
      });
      clozeEl.appendChild(p);
    });
  }
  document.getElementById('cloze-check').addEventListener('click', () => {
    let ok = 0;
    selects.forEach(s => {
      const good = s.value === s.dataset.answer;
      s.classList.toggle('ok', good); s.classList.toggle('ko', !good);
      if (good) ok++;
    });
    clozeScore.textContent = `Huecos correctos: ${ok} / ${selects.length}` + (ok === selects.length ? ' · ¡Perfecto!' : '');
  });
  document.getElementById('cloze-reset').addEventListener('click', buildCloze);
  buildCloze();
})();
