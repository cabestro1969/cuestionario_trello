/* Preguntas de la prueba de evaluación. Solo se carga cuando se introduce el código correcto.
   Tipos: 'mc' (test, una correcta), 'tf' (verdadero/falso), 'cloze' (completar con desplegables).
   Para cambiar el tiempo, el número de preguntas o si se muestran las soluciones, edita CONFIG. */
window.EVAL_DATA = {
  CONFIG: {
    title: 'Evaluación de Control y Robótica · 3.º ESO',
    minutes: 25,
    showSolutions: true,    // false = al terminar solo se muestra la nota
    maxAttempts: 0,         // 0 = sin límite; 2 = cada alumno/a puede hacer 2 intentos en este equipo
    endpoint: ''            // opcional: URL que recibe cada intento (ver README, hoja de cálculo)
  },
  QUESTIONS: [
    // ---- Robots y sistemas de control ----
    { type: 'mc', q: 'Un robot es una máquina que…', o: ['Siempre tiene forma humana', 'Realiza una acción de forma automática y adapta su actividad a lo que percibe del entorno', 'Solo funciona con control remoto', 'Necesita una persona que repita cada orden'], a: 1, e: 'Automática y adaptada a la información del entorno.' },
    { type: 'mc', q: 'En un sistema de control, el elemento que capta una magnitud del entorno y la convierte en señal eléctrica es el…', o: ['Actuador', 'Sensor', 'Comparador', 'Controlador'], a: 1, e: 'El sensor transforma la magnitud (luz, temperatura…) en señal eléctrica.' },
    { type: 'mc', q: 'En un circuito con LDR, Arduino y LED, ¿qué elemento es el actuador?', o: ['El LDR', 'El LED', 'Arduino', 'El umbral'], a: 1, e: 'El LED es el que realiza la acción.' },
    { type: 'mc', q: 'La señal de referencia (punto de ajuste) sirve para…', o: ['Alimentar el actuador', 'Compararla con la señal que llega del sensor', 'Guardar el programa', 'Medir la velocidad del robot'], a: 1, e: 'Es el valor fijado con el que se compara la entrada.' },
    { type: 'mc', q: 'La realimentación (feedback) consiste en…', o: ['Que el sensor vigile continuamente la variable controlada', 'Que el actuador se apague solo', 'Cambiar de referencia cada hora', 'Enviar la señal solo una vez'], a: 0, e: 'Permite detectar cualquier cambio de la variable controlada.' },
    { type: 'mc', q: '¿Cuál de estos sistemas es de lazo CERRADO?', o: ['Calefacción con temporizador', 'Puerta de garaje con mando a distancia', 'Barrera de parking que sube al detectar un coche', 'Lavadora que sigue siempre el mismo programa de tiempos fijos'], a: 2, e: 'Usa un sensor para detectar el coche y actúa según lo que mide.' },
    { type: 'tf', q: 'Un sistema de lazo abierto necesita obligatoriamente un sensor y realimentación.', a: false, e: 'Es el lazo cerrado el que los necesita; el abierto sigue una secuencia prefijada.' },
    { type: 'tf', q: 'Un robot puede considerarse un sistema de control de lazo cerrado cuya acción controlada es el movimiento.', a: true, e: 'Así lo recogen los apuntes.' },

    // ---- Tipos de robots ----
    { type: 'mc', q: 'Aproximadamente, ¿qué tipo de robot es el más abundante (alrededor del 90 %)?', o: ['Androides', 'Industriales', 'Médicos', 'Móviles'], a: 1, e: 'Los industriales: brazos poliarticulados que repiten movimientos con precisión.' },
    { type: 'mc', q: 'Un robot que se desplaza con orugas para explorar un terreno peligroso es…', o: ['Un androide', 'Un robot industrial sedentario', 'Un robot móvil', 'Una prótesis robótica'], a: 2, e: 'Los robots móviles usan ruedas u orugas.' },
    { type: 'mc', q: 'Los androides se caracterizan por…', o: ['Intentar asemejarse a los seres humanos', 'Soldar piezas en cadena', 'Operar en quirófano', 'No tener nunca sensores'], a: 0, e: 'Su función es sobre todo experimental y divulgativa.' },

    // ---- Grados de libertad ----
    { type: 'mc', q: 'Los grados de libertad (GDL) de un sistema mecánico son…', o: ['Los kilos que puede levantar', 'El número de movimientos independientes que puede realizar', 'La velocidad de sus motores', 'El número de sensores'], a: 1, e: 'Cada articulación de un robot aporta un grado de libertad.' },
    { type: 'mc', q: 'Un brazo con base giratoria, hombro, codo y muñeca (cuatro articulaciones que giran) tiene…', o: ['1 GDL', '2 GDL', '4 GDL', '6 GDL'], a: 2, e: 'Un GDL por articulación: 4.' },
    { type: 'mc', q: 'Un grado de libertad TRANSLACIONAL permite…', o: ['Girar alrededor de un eje', 'Moverse en línea recta', 'Medir una distancia', 'Comparar dos señales'], a: 1, e: 'Por ejemplo, avanzar y retroceder o subir y bajar.' },
    { type: 'mc', q: 'El brazo cartesiano (como una impresora 3D) está formado por articulaciones…', o: ['Todas rotativas', 'Todas prismáticas (se deslizan)', 'Una rotativa y una prismática', 'Sin ninguna articulación'], a: 1, e: 'Tres prismáticas perpendiculares: PPP.' },
    { type: 'mc', q: 'En los 6 GDL del espacio, ¿cuál de estos movimientos es un GIRO (rotación)?', o: ['Surge', 'Sway', 'Heave', 'Pitch'], a: 3, e: 'Roll, Pitch y Yaw son giros; Surge, Sway y Heave son traslaciones.' },
    { type: 'tf', q: 'En general, cuantos más grados de libertad tiene un robot, más flexible es para realizar tareas complejas.', a: true, e: 'Más GDL = más flexibilidad (y más complejidad de diseño y control).' },
    { type: 'tf', q: 'Un brazo con 3 articulaciones prismáticas y 1 rotativa tiene 3 grados de libertad.', a: false, e: 'Se cuenta una por articulación: 3 + 1 = 4 GDL.' },

    // ---- Completar ----
    { type: 'cloze',
      t: 'El {{sensor}} capta la magnitud, el {{controlador}} decide qué hacer y el {{actuador}} ejecuta la acción.',
      bank: ['sensor', 'controlador', 'actuador', 'umbral'],
      e: 'Sensor → controlador → actuador.' },
    { type: 'cloze',
      t: 'Un brazo cuyas articulaciones se deslizan en línea recta usa grados de libertad {{translacionales}}; si giran sobre un eje, son {{rotacionales}}.',
      bank: ['translacionales', 'rotacionales', 'térmicos', 'ópticos'],
      e: 'Traslación = línea recta; rotación = giro sobre un eje.' }
  ]
};
