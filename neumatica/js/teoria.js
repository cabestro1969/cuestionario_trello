/* Contenidos: PDF de Antonio Bueno Juan + presentaciones Prezi de Pedro Landín */
(function (root) {
  'use strict';
  const fig = (img, pie) => `<figure><img src="${(root.IMG || {})[img] || 'img/' + img + '.jpg'}" alt="${pie}" loading="lazy"><figcaption>${pie}</figcaption></figure>`;
  const figs = (...l) => `<div class="figs">${l.map(a => fig(a[0], a[1])).join('')}</div>`;
  const f = t => `<p class="formula">${t}</p>`;
  const ej = (t, h) => `<div class="ejemplo"><strong>Ejemplo resuelto.</strong> ${t}${h}</div>`;
  const nota = t => `<div class="nota-exp"><strong>Nota del experto.</strong> ${t}</div>`;
  const sim = (id, t) => `<a class="btn enlace" href="#sim/${id}">⚙ Simulación: ${t}</a>`;
  const lab = (id, t) => `<a class="btn enlace" href="#lab/${id}">▶ Montar en el laboratorio: ${t}</a>`;
  const tabla = (cab, filas) => `<div class="tabla"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ul = (...l) => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;

  const T = [
    { id: 'intro', t: 'Introducción', h: () => `
<p>La <b>neumática</b> y la <b>hidráulica</b> son las tecnologías destinadas a aprovechar la energía de los fluidos a presión (gases o líquidos) para obtener un trabajo útil y convertir procesos manuales en automáticos o semiautomáticos.</p>
${tabla(['', 'Neumática', 'Hidráulica (oleohidráulica)'], [['Fluido', 'Aire comprimido', 'Normalmente aceite mineral'], ['Compresibilidad', 'Alta', 'Prácticamente nula'], ['Viscosidad', 'Baja', 'Alta (pérdidas de carga)'], ['Circuito', 'Abierto: el aire escapa a la atmósfera', 'Cerrado: el aceite retorna al tanque'], ['Uso típico', 'Automatización rápida y limpia', 'Grandes fuerzas: excavadoras, prensas, grúas']])}
<p>Estos sistemas están en todas partes: riego, instalaciones de agua, vehículos, climatización y, sobre todo, la industria (por ejemplo, la alimentaria).</p>
<p>Un <b>fluido</b> es materia cuyas fuerzas entre partículas le permiten fluir y adoptar la forma del recipiente: son fluidos los gases y los líquidos.</p>` },
    { id: 'historia', t: 'Historia', h: () => `
<h3>Neumática</h3>
<ol class="linea-t"><li><b>Neolítico</b>: primeros fuelles de mano para avivar fundiciones y airear minas.</li><li><b>Antigüedad</b>: catapulta de aire comprimido del griego Ktesibios; en el siglo I se describen mecanismos accionados por aire caliente.</li><li><b>Siglo XVII</b>: comienza el estudio sistemático de los gases.</li><li><b>Siglo XVIII</b>: primer compresor alternativo.</li><li><b>Siglo XIX</b>: perforadoras de percusión, correo neumático, frenos de tren, ascensores. A finales de siglo decae frente al vapor y la electricidad.</li><li><b>Desde el final de la II Guerra Mundial</b>: resurge con la automatización industrial.</li></ol>
${figs(['catapulta', 'Catapulta de aire comprimido'], ['maquina-boyle', 'Primera máquina neumática de Robert Boyle'])}
<h3>Hidráulica</h3>
<ol class="linea-t"><li><b>Mesopotamia</b>: obras de riego; colectores de aguas negras en Nippur (3751 a. C.).</li><li><b>Egipto</b>: grandes obras de riego (siglo XXV a. C.).</li><li><b>691 a. C.</b>: primer sistema de abastecimiento de agua, en Asiria.</li><li><b>312 a. C.</b>: comienzan los grandes acueductos romanos.</li><li><b>250 a. C.</b>: Arquímedes y los principios de la hidrostática. <b>200 a. C.</b>: bomba de pistón.</li><li><b>Siglo XVI en adelante</b>: Leonardo da Vinci, Galileo, Torricelli y Bernoulli; Euler formula las primeras ecuaciones del movimiento de fluidos.</li><li><b>Siglo XIX</b>: los tubos de hierro fundido permiten altas presiones.</li><li><b>Hoy</b>: aceite en lugar de agua (menos corrosión y además refrigera).</li></ol>
${figs(['rueda-hidraulica', 'Ruedas hidráulicas'], ['hidraulica-ilustrada', 'Hidráulica ilustrada'])}` },
    { id: 'magnitudes', t: 'Presión, caudal y potencia', h: () => `
<p><b>Presión</b>: relación entre la fuerza aplicada y la superficie sobre la que actúa.</p>${f('P = F / S')}
<p>En el SI se mide en pascales (1 Pa = 1 N/m²). Como es una unidad muy pequeña se usan otras:</p>${f('1 atm ≈ 1 bar ≈ 1 kg/cm² ≈ 10⁵ Pa')}
${nota('Son equivalencias de cálculo. Los valores exactos: 1 atm = 101 325 Pa = 1,013 bar; 1 kg/cm² = 98 067 Pa.')}
<h3>Tipos de presión</h3>${ul('<b>Atmosférica (P<sub>atm</sub>)</b>: la ejerce el aire que rodea la Tierra. Se mide con barómetro.', '<b>Relativa, manométrica o de trabajo (P<sub>r</sub>)</b>: diferencia entre la absoluta y la atmosférica. Se mide con manómetro y es la que se usa en los circuitos.', '<b>Absoluta (P<sub>abs</sub>)</b>: referida al vacío (0 Pa).')}
${f('P<sub>abs</sub> = P<sub>atm</sub> + P<sub>r</sub>')}${fig('presiones', 'Presión absoluta, relativa y atmosférica')}
<h3>Caudal</h3><p>Volumen de fluido que atraviesa una sección de la conducción por unidad de tiempo.</p>${f('Q = V / t = S · v')}
<h3>Ley de continuidad</h3><p>Si el caudal es constante y la sección disminuye, la velocidad aumenta (jeringuilla, manguera de riego).</p>${f('S₁ · v₁ = S₂ · v₂')}
<h3>Potencia</h3>${f('W = P · Q &nbsp; (Pa · m³/s = vatios)')}
${sim('presion', 'conversor de presiones')} ${sim('continuidad', 'continuidad y potencia')}` },
    { id: 'aire', t: 'El aire comprimido y los gases', h: () => `
<p>El aire industrial se toma del exterior y se comprime hasta unos <b>6 bar</b> de presión relativa. Se estudia como gas perfecto. Es muy compresible, poco viscoso y ocupa todo el recipiente.</p>
<div class="dos"><div class="pro"><h4>Ventajas</h4>${ul('Abundante e ilimitado', 'Fácil de transportar; no necesita retorno', 'Se almacena en depósitos', 'Resiste cambios de temperatura', 'Seguro: antideflagrante', 'Limpio (química, alimentación, textil)', 'Elementos simples', 'Velocidad de trabajo alta', 'Velocidad y fuerza regulables', 'Soporta sobrecargas sin daño')}</div>
<div class="contra"><h4>Desventajas</h4>${ul('Requiere preparación (impurezas y humedad)', 'Por ser compresible, velocidades poco constantes', 'Fuerzas limitadas (aprox. 20 a 30 000 N)', 'Ruidoso en los escapes', 'Energía cara')}</div></div>
<h3>Composición en volumen</h3>${tabla(['Gas', '%'], [['Nitrógeno N₂', '78,084'], ['Oxígeno O₂', '20,9476'], ['CO₂', '0,0314 (variable)'], ['Neón', '0,00181'], ['Helio', '0,000524'], ['Metano', '0,0002'], ['SO₂ y otros', 'trazas'], ['Hidrógeno', '0,00005']])}
<p>Además contiene cantidades variables de vapor de agua y partículas.</p>
${nota('La cifra de argón (≈ 0,93 %) no aparece en el apunte original; es el tercer gas del aire. El CO₂ actual supera el 0,04 %.')}
<h3>Gases perfectos</h3>${f('P · V = m · R · T')}<p>P en N/m², V en m³, m en kg, R<sub>aire</sub> ≈ 287 J/(kg·K) y T en kelvin. Válido para el aire por debajo de unos 12 bar.</p>
${tabla(['Se mantiene constante', 'Relación', 'Nombre habitual'], [['Temperatura', 'P₁·V₁ = P₂·V₂', 'Boyle-Mariotte'], ['Presión', 'V₁/T₁ = V₂/T₂', 'Charles (1ª de Gay-Lussac)'], ['Volumen', 'P₁/T₁ = P₂/T₂', 'Gay-Lussac (2ª)']])}
${nota('El apunte PDF asigna los nombres al revés (llama Gay-Lussac a V/T y Charles a P/T). La tabla usa la denominación más extendida; las fórmulas coinciden. En las leyes de los gases usa siempre presión absoluta y kelvin.')}
${fig('boyle', 'Ley de Boyle-Mariotte')}
${ej('Una jeringuilla contiene 0,02 m³ de aire a 1 atm. ¿Qué volumen ocupará a 2 atm?', f('V₂ = P₁·V₁ / P₂ = 1 · 0,02 / 2 = 0,01 m³'))}
${sim('gases', 'leyes de los gases')}` },
    { id: 'hidraulica', t: 'Fluidos hidráulicos y Pascal', h: () => `
<p>Cuando el fluido es un líquido (agua, aceite…) se considera incompresible.</p>
<blockquote><b>Principio de Pascal</b>: la presión aplicada a un fluido encerrado en un recipiente se transmite íntegramente, por igual y en todas direcciones, a todos sus puntos. Es la base de las máquinas hidráulicas.</blockquote>
<p>Experiencia de Pascal: al apretar un globo lleno de líquido con varios agujeros, los chorros a una misma altura salen con la misma intensidad en todas direcciones.</p>
<h3>Prensa hidráulica</h3><p>Dos émbolos unidos por un líquido encerrado. Con una fuerza pequeña en el émbolo pequeño se obtiene una grande en el grande.</p>
${f('F₁/S₁ = F₂/S₂ &nbsp;⇔&nbsp; F₁·S₂ = F₂·S₁')}${fig('pascal', 'Principio de Pascal')}
${ej('S₁ = 10 mm², S₂ = 40 mm². Para obtener F₂ = 40 N:', f('F₁ = F₂·S₁ / S₂ = 40·10/40 = 10 N'))}
<h3>Vasos comunicantes</h3><p>En recipientes unidos, el líquido alcanza la misma altura sea cual sea su forma o volumen. Si en uno estuviera más alto, habría más presión en su base y el líquido pasaría al otro hasta igualar niveles.</p>
<h3>Oleohidráulica</h3><div class="dos"><div class="pro"><h4>Ventajas</h4>${ul('Fuerzas y pares muy elevados', 'Aceite fácilmente recuperable', 'Velocidad fácil de controlar', 'Instalaciones compactas', 'Protección sencilla contra sobrecargas', 'Cambios rápidos de sentido')}</div><div class="contra"><h4>Desventajas</h4>${ul('Fluido más caro', 'Pérdidas de carga', 'Personal especializado', 'Muy sensible a la contaminación')}</div></div>
<p>Aplicaciones: excavadoras, tractores, grúas, frenos, suspensiones y líneas de producción.</p>
${sim('prensa', 'prensa hidráulica')} ${sim('vasos', 'vasos comunicantes')} ${sim('hidro', 'circuito oleohidráulico')}` },
    { id: 'simbolos', t: 'Simbología normalizada', h: () => {
      const g = {}; root.Simbolos.LISTA.forEach(s => (g[s.grupo] = g[s.grupo] || []).push(s));
      return `<p>La norma <b>UNE 101-149-86</b> (derivada de ISO 1219) fija los símbolos y las reglas de representación de los esquemas neumáticos e hidráulicos.</p>
${Object.entries(g).map(([k, l]) => `<h3>${k}</h3><div class="simbolos">${l.map(s => `<figure>${s.svg}<figcaption>${s.nombre}</figcaption></figure>`).join('')}</div>`).join('')}
<h3>Cómo se dibuja una válvula distribuidora</h3><ol><li><b>Posiciones</b>: un cuadrado por cada posición.</li><li><b>Vías</b>: pequeños trazos exteriores en una sola casilla.</li><li><b>Flujo</b>: en cada casilla, flechas (paso) y «T» (bloqueo).</li><li><b>Identificación</b> de vías según ISO (números) o CETOP (letras). Los escapes llevan su triángulo.</li><li><b>Pilotaje</b>: accionamiento a la izquierda y retorno a la derecha.</li></ol>
<p>Se nombran «vías/posiciones»: una <b>5/2</b> tiene 5 vías y 2 posiciones.</p>`; } },
    { id: 'produccion', t: 'Producción, tratamiento y distribución', h: () => `
<p>Elementos básicos de un circuito: <b>generador</b> de aire comprimido, <b>tuberías</b>, <b>actuadores</b> y elementos de <b>mando y control</b>.</p>
<div class="cadena"><span>Filtro de captación</span><span>Compresor + motor</span><span>Refrigerador</span><span>Deshumidificador</span><span>Depósito</span><span>Red de distribución</span><span>Unidad FRL</span><span>Circuito</span></div>
<h3>Compresores</h3><p>El compresor transforma la energía mecánica del motor en energía de presión. <b>Volumétricos</b> (reducen el volumen: de émbolo o rotativos) y <b>dinámicos</b> (aceleran el aire: turbocompresores).</p>
${fig('compresor-embolo', 'De émbolo: el más usado; admisión y compresión como en un motor. Se encadenan etapas para más presión')}
${figs(['compresor-paletas', 'De paletas: silencioso, caudal casi constante'], ['compresor-roots', 'De lóbulos (Roots)'], ['compresor-tornillo', 'De tornillo: caro, silencioso y de poco desgaste'], ['turbocompresor', 'Turbocompresor: poca presión y caudal muy alto'])}
${nota('El compresor Roots usa dos rotores de lóbulos (el apunte lo llama «de husillo»).')}
<h3>Intercambiadores y deshumidificador</h3><p>Los intercambiadores de calor refrigeran el aire con tubos por los que circula refrigerante. El deshumidificador (secador) elimina la humedad para evitar oxidación y corrosión.</p>
<h3>Depósito o acumulador</h3>${ul('Almacena el aire: el compresor solo arranca cuando baja la presión', 'Amortigua golpes de presión y ayuda a enfriar el aire (condensa humedad)', 'Lleva manómetro, válvula de cierre, válvula de seguridad y purga de condensados')}
${fig('foto-compresor', 'Compresor con su depósito')}
<h3>Red de distribución</h3><p>Tuberías metálicas o de polietileno, codos, T y racores. El diámetro depende del caudal, la longitud y la caída de presión admisible. En neumática la red es <b>abierta</b>: el aire usado sale a la atmósfera.</p>
<h3>Unidad de mantenimiento (FRL)</h3>${ul('<b>Filtro</b>: retiene partículas y condensados', '<b>Regulador de presión</b>: mantiene una presión de trabajo constante, inferior a la de la red', '<b>Lubricador</b>: añade microgotas de aceite: menos rozamiento, desgaste y calor, más rendimiento')}
${fig('foto-frl', 'Unidad de mantenimiento real')}
${sim('compresor', 'compresor y depósito')}` },
    { id: 'actuadores', t: 'Actuadores', h: () => `
<p>Transforman la energía de presión en trabajo. Son <b>lineales</b> (cilindros) o <b>rotativos</b> (motores y cilindros basculantes).</p>
<p>Un cilindro consta de <b>camisa</b>, tapas delantera y trasera con orificios, <b>émbolo</b> y <b>vástago</b>.</p>
<h3>Cilindro de simple efecto</h3><p>Un solo orificio. Trabaja solo en el avance; retrocede por muelle, peso o carga.</p>${f('F = P · S − F<sub>muelle</sub>')}
${figs(['cilindro-se', 'Sección: retorno por muelle'], ['foto-cilindro-se', 'Cilindro de simple efecto real'])}
<h3>Cilindro de doble efecto</h3><p>Dos orificios: el aire entra en una cámara mientras la otra se evacua. Trabaja en ambos sentidos; la fuerza de retroceso es menor porque el vástago resta superficie.</p>
${f('F<sub>avance</sub> = P · S<sub>é</sub> &nbsp;&nbsp; F<sub>retroceso</sub> = P · (S<sub>é</sub> − S<sub>v</sub>)')}
${figs(['cilindro-de', 'Sección de un cilindro de doble efecto'], ['foto-cilindro-de', 'Cilindro de doble efecto real'])}
${ej('Simple efecto: P = 600 000 Pa, S = 10 cm² = 0,001 m², muelle 20 N.', f('F = 600 000 · 0,001 − 20 = 580 N'))}
${ej('Doble efecto: P = 300 000 Pa, S<sub>é</sub> = 10 cm², S<sub>v</sub> = 1 cm².', f('F<sub>a</sub> = 300 N &nbsp; · &nbsp; F<sub>r</sub> = 270 N'))}
<h3>Actuadores rotativos</h3><p>El motor de paletas es el más utilizado: hasta unos 20 CV y de 3 000 a 25 000 rpm (taladros, atornilladores). El cilindro basculante produce giro alternativo (p. ej. un limpiaparabrisas).</p>
${figs(['motor-paletas', 'Motor de paletas'], ['motor-2-sentidos', 'Motor de dos sentidos de giro'], ['basculante', 'Cilindro basculante'])}
${sim('cilindro', 'fuerza de cilindros')}` },
    { id: 'valvulas', t: 'Válvulas', h: () => `
<p>Cuerpo rígido con orificios (<b>vías</b>) y elementos móviles que cambian de <b>posición</b>. Permiten distribuir, mandar, regular, controlar y bloquear el fluido. Partes: cuerpo, corredera y accionamiento (manual, mecánico, neumático o eléctrico).</p>
<p>Clasificación CETOP: <b>distribuidoras</b>, de <b>bloqueo</b> (aislamiento), de <b>presión</b> y de <b>caudal</b>.</p>
<h3>Distribuidoras</h3><p>Gobiernan arranque, paro y sentido. La que actúa sobre el cilindro es la distribuidora principal; las que la gobiernan son de <b>mando o pilotaje</b>.</p>
<p><b>3/2</b> (cilindros de simple efecto). En reposo, normalmente cerrada: 2→3, la 1 bloqueada. Pulsada: 1→2.</p>
${figs(['valvula-32', '3/2 normalmente cerrada: reposo y pulsada'], ['foto-valvula-32', '3/2 real'])}
<p><b>5/2</b> (cilindros de doble efecto). Reposo: 1→2 y 4→5. Accionada: 1→4 y 2→3.</p>
${figs(['valvula-52', 'Constitución interna de la 5/2'], ['foto-valvula-52', '5/2 manual con retorno por muelle'], ['foto-valvula-52-aire', '5/2 pilotada por aire'])}
<h3>Bloqueo</h3><p><b>Antirretorno</b>: paso en un sentido; en el otro, muelle y presión aprietan el obturador contra su asiento.</p>${fig('antirretorno', 'Válvula antirretorno')}
<p><b>Selectora (O)</b>: hay salida 2 si hay presión en la entrada 1 <i>o</i> en la 3. Con presiones distintas sale la mayor. Sirve para mandar desde varios puntos.</p>${figs(['valvula-or', 'Selectora de circuito'], ['foto-or', 'Válvula O real'])}
<p><b>Simultaneidad (Y)</b>: solo hay salida si hay presión en las dos entradas; sale la menor. Circuitos de seguridad.</p>${figs(['valvula-and', 'De simultaneidad'], ['foto-and', 'Válvula Y real'])}
<h3>Caudal</h3><p><b>Estranguladora</b> regulable: limita el caudal en ambos sentidos. <b>Estranguladora con antirretorno</b>: regula en un sentido (1→2) y deja libre el contrario (2→1). Para regular la velocidad se recomienda estrangular el <b>aire de escape</b> de la cámara contraria.</p>
${figs(['estranguladora', 'Estranguladora unidireccional'], ['foto-estranguladora', 'Estranguladora real'])}
<h3>Presión</h3>${ul('<b>Reguladora</b>: mantiene constante una presión menor que la de la red', '<b>Limitadora o de seguridad</b>: al superar el valor tarado por el muelle abre a escape; vuelve a cerrar cuando la presión baja')}
${sim('valvulas', 'interior de las válvulas')}` },
    { id: 'sensores', t: 'Captadores de señal', h: () => `
<p>Elementos situados a lo largo del circuito que captan información y, en su caso, emiten una señal a otros elementos.</p>
${ul('<b>De magnitudes físicas</b> (temperatura, presión, caudal…): se colocan donde se necesite medir.', '<b>De posición</b>: detectan dónde está un elemento, por ejemplo el vástago.')}
${tabla(['Captadores de posición neumáticos', 'Captadores de posición eléctricos'], [['De paso (barrera de aire)', 'Inductivos (metales)'], ['De proximidad (reflexión)', 'Capacitivos (casi cualquier material)'], ['De presión dinámica', 'Fotoeléctricos (luz)']])}
<p>El <b>final de carrera</b> de rodillo es el captador mecánico más usado.</p>${lab('fc', 'retorno con final de carrera')}` },
    { id: 'diseno', t: 'Diseño de circuitos', h: () => `
<p>El esquema se organiza por niveles, de arriba abajo: <b>actuadores</b> → <b>elementos de control</b> → <b>funciones lógicas</b> → <b>emisores de señal</b> → <b>toma de presión y mantenimiento</b>.</p>${fig('niveles', 'Niveles de un esquema neumático')}
<h3>Numeración de componentes</h3>${tabla(['Elemento', 'Número'], [['Alimentación de energía', '0.'], ['Elementos de trabajo', '1.0, 2.0…'], ['Elemento de control o mando', '.1'], ['Entre mando y trabajo', '.01, .02…'], ['Influyen en el avance', '.2, .4…'], ['Influyen en el retroceso', '.3, .5…']])}
<h3>Identificación de conexiones</h3>${tabla(['Conexión', 'Letras', 'Números'], [['Trabajo', 'A, B, C', '2, 4, 6'], ['Presión', 'P', '1'], ['Escapes', 'R, S, T', '3, 5, 7'], ['Descarga', 'L', '—'], ['Mando', 'X, Y, Z', '10, 12, 14']])}` },
    { id: 'aplicaciones', t: 'Circuitos básicos', h: () => `
<p>Todos los montajes del apunte y de la presentación se pueden accionar en el laboratorio:</p>
<div class="tarjetas">${root.Circuitos.EJ.map(e => `<a class="tarjeta" href="#lab/${e.id}"><small>${e.origen}</small><b>${e.titulo}</b><span>${e.desc}</span></a>`).join('')}</div>
<h3>Ideas clave</h3>${ul('<b>Mando directo</b>: la válvula que acciona el operario alimenta el cilindro.', '<b>Mando indirecto</b>: pequeñas válvulas pilotan la distribuidora principal.', '<b>Mando condicional (Y)</b>: válvulas en serie o de simultaneidad.', '<b>Mando desde varios puntos (O)</b>: válvulas selectoras.', '<b>Velocidad</b>: estranguladoras unidireccionales sobre el escape.')}
${nota('En la aplicación 4 del apunte, la estranguladora debe orientarse de modo que el aire entre libre en el cilindro y salga frenado. En este laboratorio se cumple siempre: 2→1 paso libre y 1→2 regulado, así que el puerto 1 mira al cilindro.')}` },
    { id: 'simuladores', t: 'Simuladores', h: () => `
<p>Los simuladores ayudan a comprender los circuitos antes de montarlos. El apunte cita <b>Automation Studio</b> (comercial) y el simulador educativo de <b>PortalESO</b>. Esta aplicación incluye su propio laboratorio, que funciona en cualquier navegador moderno.</p>
<a class="btn primario" href="#lab">Ir al laboratorio virtual</a>
<h3>Fuentes</h3>${ul('Unidad didáctica «Neumática e hidráulica», 4º ESO, v1.0. Antonio Bueno Juan (figuras y fotografías).', '<a href="https://prezi.com/onjp__yntkq0/neumatica-e-hidraulica/" target="_blank" rel="noopener">Prezi «Neumática e hidráulica»</a>, Pedro Landín.', '<a href="https://prezi.com/jptarcbgm9zh/neumatica-e-hidraulica-2a-parte/" target="_blank" rel="noopener">Prezi «Neumática e hidráulica, 2ª parte»</a>, Pedro Landín.')}` }
  ];
  root.Teoria = T;
})(window);
