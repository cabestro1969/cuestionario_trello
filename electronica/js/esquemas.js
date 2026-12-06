/* IES Comuneros de Castilla - Departamento de Tecnología
   Librería de esquemas SVG de los 12 circuitos. ESQUEMAS.get(id) -> string SVG.
   Los puntos de prueba (círculos ámbar con letra) son los nodos del simulador. */
(function (global) {
  'use strict';
  var INK = '#12263a';
  var ST = ' stroke="' + INK + '" stroke-width="2" fill="none" ';
  function ln(x1, y1, x2, y2, extra) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + ST + 'stroke-linecap="round" ' + (extra || '') + '/>'; }
  function W(pts, extra) { return '<polyline points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"' + ST + 'stroke-linejoin="round" stroke-linecap="round" ' + (extra || '') + '/>'; }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 13) + '" text-anchor="' + (o.anchor || 'middle') + '" fill="' + (o.fill || INK) + '" font-family="system-ui,Segoe UI,Roboto,sans-serif"' + (o.bold ? ' font-weight="700"' : '') + (o.cls ? ' class="' + o.cls + '"' : '') + '>' + s + '</text>';
  }
  function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="' + INK + '"/>'; }
  function gnd(x, y) { return W([[x, y], [x, y + 10]]) + ln(x - 14, y + 10, x + 14, y + 10) + ln(x - 9, y + 15, x + 9, y + 15) + ln(x - 4, y + 20, x + 4, y + 20); }
  function tp(x, y, n) {
    return '<g class="tp" data-node="' + n + '" transform="translate(' + x + ',' + y + ')" tabindex="0" role="button" aria-label="Punto de prueba ' + n + '">' +
      '<circle r="10.5" fill="#f2a900" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<text y="4.6" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2b1d00" font-family="system-ui,sans-serif">' + n + '</text></g>' +
      '<text class="tpv" data-tpv="' + n + '" x="' + (x + 14) + '" y="' + (y - 11) + '" font-size="11.5" font-weight="700" fill="#0b6e4f" font-family="system-ui,sans-serif"></text>';
  }
  function arrow(x1, y1, x2, y2) {
    var a = Math.atan2(y2 - y1, x2 - x1), s = 6;
    var p1 = [x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45)], p2 = [x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)];
    return ln(x1, y1, x2, y2) + '<polygon points="' + x2 + ',' + y2 + ' ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + '" fill="' + INK + '"/>';
  }
  var BODY = {
    R: function (l) { var c = l / 2; return ln(0, 0, c - 22, 0) + '<rect x="' + (c - 22) + '" y="-8" width="44" height="16" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + ln(c + 22, 0, l, 0); },
    C: function (l) { var c = l / 2; return ln(0, 0, c - 5, 0) + ln(c - 5, -13, c - 5, 13) + ln(c + 5, -13, c + 5, 13) + ln(c + 5, 0, l, 0); },
    CE: function (l) { var c = l / 2; return ln(0, 0, c - 5, 0) + ln(c - 5, -13, c - 5, 13) + '<path d="M' + (c + 9) + ' -13 Q' + (c + 1) + ' 0 ' + (c + 9) + ' 13"' + ST + '/>' + ln(c + 6, 0, l, 0); },
    D: function (l) { var c = l / 2; return ln(0, 0, c - 10, 0) + '<polygon points="' + (c - 10) + ',-12 ' + (c - 10) + ',12 ' + (c + 10) + ',0" fill="#fff" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' + ln(c + 10, -12, c + 10, 12) + ln(c + 10, 0, l, 0); },
    LED: function (l, o) {
      var c = l / 2;
      return '<circle cx="' + c + '" cy="0" r="30" fill="#ffd23f" opacity="0" data-glow="' + (o.id || '') + '"/>' + BODY.D(l) + arrow(c - 4, -16, c + 8, -29) + arrow(c + 6, -13, c + 18, -26);
    },
    BAT: function (l) { var c = l / 2; return ln(0, 0, c - 14, 0) + ln(c - 14, -15, c - 14, 15) + ln(c - 6, -8, c - 6, 8) + ln(c + 6, -15, c + 6, 15) + ln(c + 14, -8, c + 14, 8) + ln(c + 14, 0, l, 0); },
    AC: function (l) { var c = l / 2; return ln(0, 0, c - 17, 0) + '<circle cx="' + c + '" cy="0" r="17" fill="#fff" stroke="' + INK + '" stroke-width="2"/><path d="M' + (c - 9) + ' 0 q4.5 -10 9 0 q4.5 10 9 0"' + ST + '/>' + ln(c + 17, 0, l, 0); },
    SW: function (l, o) {
      var c = l / 2;
      return '<g data-sw="' + (o.id || '') + '">' + ln(0, 0, c - 16, 0) + ln(c + 16, 0, l, 0) +
        '<circle cx="' + (c - 16) + '" cy="0" r="3" fill="' + INK + '"/><circle cx="' + (c + 16) + '" cy="0" r="3" fill="' + INK + '"/>' +
        '<g class="sw-open">' + ln(c - 16, 0, c + 12, -15) + (o.push ? ln(c - 2, -8, c - 2, -24) + ln(c - 10, -24, c + 6, -24) : '') + '</g>' +
        '<g class="sw-closed" style="display:none">' + ln(c - 16, 0, c + 16, 0) + (o.push ? ln(c, -2, c, -16) + ln(c - 8, -16, c + 8, -16) : '') + '</g></g>';
    },
    LDR: function (l) { var c = l / 2; return ln(0, 0, c - 18, 0) + '<rect x="' + (c - 18) + '" y="-8" width="36" height="16" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + ln(c + 18, 0, l, 0) + '<circle cx="' + c + '" cy="0" r="23" fill="none" stroke="' + INK + '" stroke-width="1.6"/>' + arrow(c - 36, -26, c - 20, -10) + arrow(c - 26, -32, c - 10, -16); },
    POT: function (l) { var c = l / 2; return BODY.R(l) + arrow(c - 18, 18, c + 18, -18); },
    LAMP: function (l) { var c = l / 2; return ln(0, 0, c - 15, 0) + '<circle cx="' + c + '" cy="0" r="15" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + ln(c - 10, -10, c + 10, 10) + ln(c - 10, 10, c + 10, -10) + ln(c + 15, 0, l, 0); },
    COIL: function (l) { var c = l / 2; return ln(0, 0, c - 30, 0) + '<rect x="' + (c - 30) + '" y="-10" width="60" height="20" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + ln(c - 30, 10, c + 30, -10, 'stroke-dasharray="3 3" stroke-width="1.2"') + ln(c + 30, 0, l, 0); }
  };
  function comp(type, x1, y1, x2, y2, label, o) {
    o = o || {};
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var ux = dx / len, uy = dy / len;
    var g = '<g transform="translate(' + x1 + ',' + y1 + ') rotate(' + ang.toFixed(2) + ')">' + BODY[type](len, o) + '</g>';
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, horiz = Math.abs(dy) < Math.abs(dx) * 0.3;
    var side = o.side || (horiz ? 'u' : 'r');
    var off = o.off || ((type === 'LED' && side === 'u') ? 36 : (type === 'LDR' ? 30 : 26));
    var tx = mx, ty = my, anc = 'middle';
    if (side === 'u') ty = my - off; else if (side === 'd') ty = my + off + 6; else if (side === 'r') { tx = mx + off; ty = my + 4; anc = 'start'; } else { tx = mx - off; ty = my + 4; anc = 'end'; }
    if (o.lx != null) { tx = o.lx; ty = o.ly; anc = o.anchor || anc; }
    var lines = (label || '').split('|'), lab = '';
    lines.forEach(function (s, i) { lab += T(tx, ty + i * 15 - (side === 'u' && o.lx == null ? (lines.length - 1) * 15 : 0), s, { anchor: anc, size: 12.5 }); });
    var extra = '';
    if (type === 'BAT' || type === 'CE') {
      var d = type === 'BAT' ? len / 2 - 24 : len / 2 - 16;
      extra = T(x1 + ux * d - uy * 15, y1 + uy * d + ux * 15 + 5, '+', { size: 15, bold: 1 });
    }
    var out = g + lab + extra;
    return o.when ? '<g data-when="' + o.when + '">' + out + '</g>' : out;
  }
  function npn(x, y, label, o) {
    o = o || {};
    return '<circle cx="' + x + '" cy="' + y + '" r="26" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
      ln(x - 30, y, x - 8, y) + ln(x - 8, y - 14, x - 8, y + 14) +
      W([[x - 8, y - 6], [x + 14, y - 20], [x + 14, y - 34]]) + W([[x - 8, y + 6], [x + 14, y + 20], [x + 14, y + 34]]) +
      '<polygon points="' + (x + 14) + ',' + (y + 20) + ' ' + (x + 5) + ',' + (y + 19) + ' ' + (x + 10) + ',' + (y + 12) + '" fill="' + INK + '" transform="rotate(0)"/>' +
      T(x + (o.lx || -4), y + (o.ly || 46), label, { size: 12.5, anchor: 'middle' });
  }
  function svg(w, h, inner, title) {
    return '<svg class="esq" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + title + '" style="width:100%;height:auto;max-width:' + w + 'px;display:block;margin:auto">' + inner + '</svg>';
  }
  var C = {};
  var TITLES = {
    divisor: 'Divisor de tensión con tres resistencias', led: 'LED con resistencia limitadora', diodo: 'Diodo: polarización y curva I-V',
    mediaonda: 'Rectificador de media onda', puente: 'Puente de diodos con filtro', rc: 'Carga y descarga de un condensador',
    transistor: 'Transistor NPN como interruptor y ganancia', darlington: 'Par Darlington', temporizador: 'Temporizador con condensador y transistor',
    oscuridad: 'Detector de oscuridad con LDR', rele: 'Detector de oscuridad con relé', temperatura: 'Alarma de temperatura con TMP36'
  };

  C.divisor = function () {
    var s = comp('BAT', 50, 60, 50, 150, 'V1|9 V', { side: 'l' }) + W([[50, 60], [50, 40], [120, 40]]) + W([[50, 150], [50, 190], [430, 190]]) +
      comp('R', 120, 40, 200, 40, 'R1 3k3') + W([[200, 40], [260, 40]]) + comp('R', 260, 40, 340, 40, 'R2 3k9') + W([[340, 40], [430, 40]]) +
      comp('R', 430, 40, 430, 130, 'R3|4k7') + W([[430, 130], [430, 190]]) + dot(430, 40) +
      tp(85, 40, 'A') + tp(230, 40, 'B') + tp(385, 40, 'C') + tp(150, 190, '0') + gnd(250, 190);
    return svg(520, 240, s, TITLES.divisor);
  };
  C.led = function () {
    var s = comp('BAT', 50, 60, 50, 150, 'Vcc', { side: 'l' }) + W([[50, 60], [50, 40], [120, 40]]) + W([[50, 150], [50, 190], [300, 190]]) +
      comp('R', 120, 40, 220, 40, 'R') + W([[220, 40], [300, 40]]) + comp('LED', 300, 40, 300, 150, 'LED', { id: 'D1' }) + W([[300, 150], [300, 190]]) +
      tp(85, 40, 'A') + tp(255, 40, 'B') + tp(130, 190, '0') + gnd(210, 190);
    return svg(420, 240, s, TITLES.led);
  };
  C.diodo = function () {
    var s = comp('BAT', 50, 60, 50, 150, 'Vf|0-5 V', { side: 'l' }) + W([[50, 60], [50, 40], [120, 40]]) + W([[50, 150], [50, 190], [300, 190]]) +
      comp('R', 120, 40, 220, 40, 'R1 1k') + W([[220, 40], [300, 40]]) +
      comp('D', 300, 40, 300, 150, 'D1 (directo)', { when: 'pol=directo', side: 'r' }) + comp('D', 300, 150, 300, 40, 'D1 (inverso)', { when: 'pol=inverso', side: 'r' }) + W([[300, 150], [300, 190]]) +
      tp(85, 40, 'A') + tp(255, 40, 'B') + tp(130, 190, '0') + gnd(210, 190);
    return svg(440, 240, s, TITLES.diodo);
  };
  C.mediaonda = function () {
    var s = comp('AC', 50, 60, 50, 150, 'G|seno', { side: 'r', off: 24 }) + W([[50, 60], [50, 40], [130, 40]]) + W([[50, 150], [50, 190], [330, 190]]) +
      comp('D', 130, 40, 220, 40, 'D1') + W([[220, 40], [330, 40]]) + comp('R', 330, 40, 330, 150, 'RL|1k') + W([[330, 150], [330, 190]]) + dot(330, 40) +
      tp(85, 40, 'A') + tp(270, 40, 'B') + tp(150, 190, '0') + gnd(240, 190);
    return svg(440, 240, s, TITLES.mediaonda);
  };
  C.puente = function () {
    var s = comp('AC', 30, 130, 110, 130, 'G (50 Hz)', { side: 'u', off: 28 }) + W([[110, 130], [150, 130]]) + W([[30, 130], [30, 265], [400, 265], [400, 130], [370, 130]]) +
      comp('D', 150, 130, 260, 60, 'D1', { lx: 190, ly: 78 }) + comp('D', 370, 130, 260, 60, 'D2', { lx: 335, ly: 78 }) +
      comp('D', 260, 200, 150, 130, 'D3', { lx: 190, ly: 190 }) + comp('D', 260, 200, 370, 130, 'D4', { lx: 335, ly: 190 }) +
      W([[260, 60], [260, 30], [520, 30]]) + comp('R', 520, 30, 520, 130, 'RL|1k', { side: 'r', off: 14 }) +
      comp('CE', 465, 30, 465, 130, 'C|50 µF', { side: 'l', when: 'filtro=con' }) + W([[520, 130], [520, 215], [200, 215]]) + W([[260, 200], [260, 215]]) + dot(260, 215) + dot(520, 30) +
      '<g data-when="filtro=con">' + dot(465, 30) + dot(465, 215) + '</g>' + W([[200, 215], [200, 222]]) + gnd(200, 222) +
      tp(150, 130, 'A') + tp(370, 130, 'B') + tp(260, 60, 'P') + tp(260, 200, '0');
    return svg(620, 290, s, TITLES.puente);
  };
  C.rc = function () {
    var s = comp('BAT', 50, 60, 50, 150, 'V1|9 V', { side: 'l' }) + W([[50, 60], [50, 40], [110, 40]]) + W([[50, 150], [50, 190], [390, 190]]) +
      comp('SW', 110, 40, 190, 40, 'carga', { id: 'SWa' }) + W([[190, 40], [230, 40]]) +
      comp('SW', 210, 60, 210, 130, 'descarga', { id: 'SWb', side: 'l', off: 24 }) + W([[210, 130], [210, 190]]) + W([[210, 40], [210, 60]]) + dot(210, 40) + dot(210, 190) +
      comp('R', 230, 40, 330, 40, 'R') + W([[330, 40], [390, 40]]) + comp('CE', 390, 40, 390, 150, 'C', { side: 'r' }) + W([[390, 150], [390, 190]]) + dot(390, 40) +
      tp(85, 40, 'A') + tp(212, 40, 'S') + tp(360, 40, 'X') + tp(120, 190, '0') + gnd(300, 190);
    return svg(470, 245, s, TITLES.rc);
  };
  C.transistor = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'Vbb', { side: 'l' }) + W([[50, 110], [50, 60], [100, 60]]) + W([[50, 200], [50, 330], [560, 330]]) +
      comp('SW', 100, 60, 170, 60, 'pulsador', { id: 'SW1', push: 1 }) + comp('R', 175, 60, 265, 60, 'Rb') + W([[265, 60], [265, 230], [270, 230]]) +
      npn(300, 230, 'Q1 NPN', { lx: 6, ly: 48 }) + W([[314, 264], [314, 330]]) + dot(314, 330) +
      W([[314, 196], [314, 190]]) + comp('LED', 314, 125, 314, 190, 'LED', { id: 'D1', side: 'r', off: 40 }) + comp('R', 314, 30, 314, 95, 'Rc 470', { side: 'r' }) + W([[314, 95], [314, 125]]) +
      W([[314, 30], [560, 30]]) + comp('BAT', 560, 100, 560, 190, 'Vcc', { side: 'l' }) + W([[560, 100], [560, 30]]) + W([[560, 190], [560, 330]]) +
      tp(78, 60, 'A') + tp(265, 140, 'B') + tp(314, 207, 'C') + tp(440, 30, 'D') + tp(314, 110, 'L') + tp(160, 330, '0') + gnd(220, 330);
    return svg(620, 385, s, TITLES.transistor);
  };
  C.darlington = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'Vcc|9 V', { side: 'l' }) + W([[50, 110], [50, 30], [394, 30]]) + W([[50, 200], [50, 360], [394, 360]]) +
      comp('R', 160, 30, 160, 110, 'Rb|1M', { side: 'l', off: 22 }) + W([[160, 110], [160, 230], [190, 230]]) + dot(160, 30) +
      npn(220, 230, 'Q1', { lx: 4, ly: 46 }) + W([[234, 264], [234, 300], [350, 300]]) + npn(380, 300, 'Q2', { lx: 6, ly: 46 }) +
      W([[234, 196], [234, 185], [394, 185]]) + W([[394, 185], [394, 266]]) + W([[394, 264 + 36], [394, 360]]) + dot(394, 185) +
      comp('R', 394, 30, 394, 95, 'R 470', { side: 'r' }) + W([[394, 95], [394, 119]]) + comp('LED', 394, 119, 394, 179, 'LED', { id: 'D1', side: 'r', off: 40 }) + W([[394, 179], [394, 185]]) +
      comp('R', 290, 300, 290, 360, 'R2|22k', { side: 'l', off: 16 }) + dot(290, 300) + dot(234, 300) +
      tp(90, 30, 'A') + tp(160, 170, 'B') + tp(262, 300, 'C') + tp(314, 185, 'K') + tp(394, 107, 'L') + tp(130, 360, '0') + gnd(230, 360);
    return svg(520, 415, s, TITLES.darlington);
  };
  C.temporizador = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'V1|9 V', { side: 'l' }) + W([[50, 110], [50, 20], [434, 20]]) + W([[50, 200], [50, 330], [434, 330]]) +
      comp('SW', 130, 20, 130, 90, 'pulsador', { id: 'SW1', push: 1, side: 'l', off: 20 }) + W([[130, 90], [130, 125]]) + dot(130, 20) +
      comp('CE', 130, 125, 130, 205, 'C|150 µF', { side: 'r', off: 22 }) + W([[130, 205], [130, 330]]) + dot(130, 330) +
      W([[130, 110], [180, 110]]) + dot(130, 110) + comp('R', 180, 110, 260, 110, 'Rb 1k8') + W([[260, 110], [340, 110], [340, 230], [390, 230]]) +
      npn(420, 230, 'Q1', { lx: 8, ly: 48 }) + W([[434, 264], [434, 330]]) +
      comp('R', 434, 20, 434, 85, 'R 330', { side: 'r' }) + W([[434, 85], [434, 115]]) + comp('LED', 434, 115, 434, 175, 'LED', { id: 'D1', side: 'r', off: 40 }) + W([[434, 175], [434, 196]]) +
      tp(90, 20, 'A') + tp(130, 100, 'X') + tp(340, 170, 'B') + tp(434, 100, 'L') + tp(434, 186, 'C') + tp(90, 330, '0') + gnd(250, 330);
    return svg(520, 385, s, TITLES.temporizador);
  };
  C.oscuridad = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'V1|9 V', { side: 'l' }) + W([[50, 110], [50, 30], [384, 30]]) + W([[50, 200], [50, 330], [384, 330]]) +
      comp('POT', 150, 30, 150, 105, 'POT|10k', { side: 'l', off: 36 }) + W([[150, 105], [150, 130]]) + dot(150, 30) +
      comp('LDR', 150, 135, 150, 215, 'LDR', { side: 'l', off: 40 }) + W([[150, 215], [150, 330]]) + dot(150, 330) +
      W([[150, 125], [190, 125]]) + dot(150, 125) + comp('R', 190, 125, 270, 125, 'Rb 10k') + W([[270, 125], [310, 125], [310, 230], [340, 230]]) +
      npn(370, 230, 'Q1', { lx: 6, ly: 48 }) + W([[384, 264], [384, 330]]) +
      comp('R', 384, 30, 384, 95, 'R 470', { side: 'r' }) + W([[384, 95], [384, 121]]) + comp('LED', 384, 121, 384, 175, 'LED', { id: 'D1', side: 'r', off: 40 }) + W([[384, 175], [384, 196]]) +
      tp(90, 30, 'A') + tp(150, 120, 'X') + tp(310, 175, 'B') + tp(384, 108, 'L') + tp(384, 186, 'C') + tp(90, 330, '0') + gnd(250, 330);
    return svg(480, 385, s, TITLES.oscuridad);
  };
  C.rele = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'V1|9 V', { side: 'l' }) + W([[50, 110], [50, 30], [110, 30]]) + W([[50, 200], [50, 330], [600, 330]]) +
      comp('SW', 110, 30, 190, 30, 'SW1', { id: 'SW1', side: 'd', off: 14 }) + W([[190, 30], [600, 30]]) +
      comp('POT', 230, 30, 230, 100, 'POT|10k', { side: 'l', off: 36 }) + W([[230, 100], [230, 130]]) + dot(230, 30) +
      comp('LDR', 230, 135, 230, 215, 'LDR', { side: 'l', off: 40 }) + W([[230, 215], [230, 330]]) + dot(230, 330) +
      W([[230, 118], [260, 118]]) + dot(230, 118) + comp('R', 260, 118, 340, 118, 'R 2k2') + W([[340, 118], [370, 118], [370, 250], [400, 250]]) +
      npn(430, 250, 'Q1', { lx: 6, ly: 48 }) + W([[444, 284], [444, 330]]) +
      comp('COIL', 444, 30, 444, 130, 'Bobina K', { side: 'l', off: 40 }) + W([[444, 130], [444, 216]]) + dot(444, 168) +
      comp('D', 520, 168, 520, 60, 'D1|1N4007', { when: 'proteccion=con', side: 'r', off: 22 }) + '<g data-when="proteccion=con">' + W([[444, 168], [520, 168]]) + W([[520, 60], [520, 30]]) + dot(520, 30) + '</g>' +
      W([[600, 30], [600, 55]]) + dot(600, 55) + dot(600, 115) +
      '<g data-relay="open">' + ln(600, 115, 586, 62) + '</g><g data-relay="closed" style="display:none">' + ln(600, 115, 600, 55) + '</g>' +
      T(630, 90, 'contacto K', { anchor: 'start', size: 12.5 }) + W([[600, 115], [600, 145]]) +
      comp('R', 600, 145, 600, 205, 'R 470', { side: 'r', off: 20 }) + W([[600, 205], [600, 225]]) + comp('LED', 600, 225, 600, 285, 'LED', { id: 'D1', side: 'r', off: 40 }) + W([[600, 285], [600, 330]]) +
      tp(80, 30, 'A') + tp(210, 30, 'S') + tp(230, 118, 'X') + tp(370, 190, 'B') + tp(444, 168, 'C') + tp(600, 130, 'M') + tp(600, 215, 'L') + tp(100, 330, '0') + gnd(330, 330);
    return svg(720, 385, s, TITLES.rele);
  };
  C.temperatura = function () {
    var s = comp('BAT', 50, 110, 50, 200, 'V1|5 V', { side: 'l' }) + W([[50, 110], [50, 30], [484, 30]]) + W([[50, 200], [50, 330], [484, 330]]) +
      '<rect x="150" y="90" width="100" height="60" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + T(200, 116, 'TMP36', { bold: 1 }) + T(200, 134, 'sensor °C', { size: 11 }) +
      W([[200, 90], [200, 30]]) + dot(200, 30) + W([[200, 150], [200, 330]]) + dot(200, 330) + T(193, 85, '+Vs', { anchor: 'end', size: 11 }) +
      W([[250, 120], [282, 120]]) + '<g data-when="config!=diodo">' + W([[282, 120], [340, 120]]) + '</g>' +
      '<g data-when="config=diodo">' + comp('D', 282, 120, 340, 120, 'D2', { side: 'u', off: 20 }) + '</g>' +
      comp('R', 340, 120, 410, 120, 'Rb 1k', { off: 22 }) + W([[410, 120], [430, 120], [430, 230], [440, 230]]) + dot(430, 230) +
      '<g data-when="config=divisor">' + W([[430, 230], [430, 240]]) + comp('R', 430, 240, 430, 310, 'Rg|2k2', { side: 'l', off: 18 }) + W([[430, 310], [430, 330]]) + dot(430, 330) + '</g>' +
      npn(470, 230, 'Q1', { lx: 6, ly: 48 }) + W([[484, 264], [484, 330]]) +
      comp('R', 484, 30, 484, 95, 'R 220', { side: 'r' }) + W([[484, 95], [484, 119]]) + comp('LED', 484, 119, 484, 175, 'LED', { id: 'D1', side: 'r', off: 40 }) + W([[484, 175], [484, 196]]) +
      tp(90, 30, 'A') + tp(268, 120, 'T') + tp(430, 175, 'B') + tp(484, 107, 'L') + tp(484, 186, 'C') + tp(100, 330, '0') + gnd(300, 330);
    return svg(580, 385, s, TITLES.temperatura);
  };

  global.ESQUEMAS = {
    ids: Object.keys(C),
    titles: TITLES,
    get: function (id) { return C[id] ? C[id]() : ''; },
    defaults: { pol: 'directo', filtro: 'con', proteccion: 'con', config: 'directa' },
    /* Muestra/oculta variantes según parámetros (data-when="param=valor" o "param!=valor") */
    applyWhen: function (root, params) {
      var p = Object.assign({}, global.ESQUEMAS.defaults, params || {});
      (root || document).querySelectorAll('[data-when]').forEach(function (el) {
        var w = el.getAttribute('data-when'), m = w.match(/^(\w+)(!?=)(.+)$/); if (!m) return;
        var eq = String(p[m[1]]) === m[3]; el.style.display = (m[2] === '=' ? eq : !eq) ? '' : 'none';
      });
    },
    fill: function (root) { (root || document).querySelectorAll('[data-esquema]').forEach(function (el) { el.innerHTML = global.ESQUEMAS.get(el.getAttribute('data-esquema')); global.ESQUEMAS.applyWhen(el); }); }
  };
  if (typeof document !== 'undefined') {
    var run = function () { global.ESQUEMAS.fill(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }
})(window);
