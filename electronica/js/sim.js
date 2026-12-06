/* IES Comuneros de Castilla - Departamento de Tecnología
   Motor de simulación de circuitos analógicos (análisis nodal modificado + Newton-Raphson).
   Elementos: R, C, L, V (función del tiempo), D (diodo/LED), Q (NPN Ebers-Moll). */
(function (g) {
  'use strict';
  var VT = 0.025852, GMIN = 1e-12;

  function pnjlim(vnew, vold, vt, vcrit) {
    if (vnew > vcrit && Math.abs(vnew - vold) > 2 * vt) {
      if (vold > 0) { var arg = 1 + (vnew - vold) / vt; vnew = arg > 0 ? vold + vt * Math.log(arg) : vcrit; }
      else vnew = vt * Math.log(vnew / vt);
    }
    return vnew;
  }
  function solve(A, b, N) {
    var i, j, k, p, t, f;
    for (i = 0; i < N; i++) {
      p = i;
      for (k = i + 1; k < N; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      if (p !== i) { t = A[i]; A[i] = A[p]; A[p] = t; t = b[i]; b[i] = b[p]; b[p] = t; }
      var d = A[i][i]; if (Math.abs(d) < 1e-30) d = A[i][i] = 1e-30;
      for (k = i + 1; k < N; k++) {
        f = A[k][i] / d; if (f === 0) continue;
        for (j = i; j < N; j++) A[k][j] -= f * A[i][j];
        b[k] -= f * b[i];
      }
    }
    var x = new Float64Array(N);
    for (i = N - 1; i >= 0; i--) {
      var s = b[i]; for (j = i + 1; j < N; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x;
  }

  function Sim(nl) { this.st = {}; this.t = 0; this.x = null; this.cur = {}; this.setNetlist(nl); }

  Sim.prototype.setNetlist = function (nl) {
    var self = this;
    this.nodes = nl.nodes.slice();
    this.idx = { '0': -1 };
    this.nodes.forEach(function (n, i) { self.idx[n] = i; });
    this.els = nl.els;
    this.vs = this.els.filter(function (e) { return e.t === 'V'; });
    this.n = this.nodes.length; this.m = this.vs.length;
    var N = this.n + this.m;
    function id(nm) { var v = self.idx[nm]; if (v === undefined) throw new Error('Nodo desconocido: ' + nm); return v; }
    this.vs.forEach(function (e, k) { e.k = self.n + k; });
    this.els.forEach(function (e) {
      if (e.t === 'Q') { e.ic = id(e.nc); e.ib = id(e.nb); e.ie = id(e.ne); }
      else { e.ia = id(e.a); e.ib = id(e.b); }
      var s = self.st[e.id];
      if (!s) {
        if (e.t === 'C') s = { v: e.v0 || 0 };
        else if (e.t === 'L') s = { i: 0 };
        else if (e.t === 'D') s = { vj: 0 };
        else if (e.t === 'Q') s = { vbe: 0, vbc: 0 };
        else s = {};
        self.st[e.id] = s;
      }
    });
    if (!this.x || this.x.length !== N) this.x = new Float64Array(N);
  };

  Sim.prototype.stamp = function (A, b, x, dt, t1) {
    var self = this;
    function V(i) { return i < 0 ? 0 : x[i]; }
    function add(r, c, v) { if (r >= 0 && c >= 0) A[r][c] += v; }
    function cur(r, terms, k) { if (r < 0) return; for (var q = 0; q < terms.length; q++) add(r, terms[q][0], terms[q][1]); b[r] -= k; }
    this.els.forEach(function (e) {
      var s = self.st[e.id], a = e.ia, bb = e.ib, g, k;
      switch (e.t) {
        case 'R': {
          var r = typeof e.r === 'function' ? e.r() : e.r; g = 1 / Math.max(r, 1e-4);
          cur(a, [[a, g], [bb, -g]], 0); cur(bb, [[a, -g], [bb, g]], 0); break;
        }
        case 'C':
          g = e.cap / dt; cur(a, [[a, g], [bb, -g]], -g * s.v); cur(bb, [[a, -g], [bb, g]], g * s.v); break;
        case 'L':
          g = dt / e.l; cur(a, [[a, g], [bb, -g]], s.i); cur(bb, [[a, -g], [bb, g]], -s.i); break;
        case 'V':
          add(a, e.k, 1); add(bb, e.k, -1); add(e.k, a, 1); add(e.k, bb, -1); b[e.k] += e.f(t1); break;
        case 'D': {
          var nvt = (e.n || 1) * VT, off = e.voff || 0, vcrit = nvt * Math.log(nvt / (Math.SQRT2 * e.is));
          var vn = V(a) - V(bb) - off, vl = pnjlim(vn, s.vj, nvt, vcrit);
          if (Math.abs(vl - vn) > 1e-9) self.limited = true; s.vj = vl;
          var ex = Math.exp(Math.min(vl / nvt, 80)), I0 = e.is * (ex - 1), gd = e.is * ex / nvt + GMIN, kk = I0 - gd * (vl + off);
          cur(a, [[a, gd], [bb, -gd]], kk); cur(bb, [[a, -gd], [bb, gd]], -kk); break;
        }
        case 'Q': {
          var ic = e.ic, ib = e.ib, ie = e.ie, bf = e.bf || 200, br = 5, is = 1e-14;
          var vcr = VT * Math.log(VT / (Math.SQRT2 * is));
          var vbe = V(ib) - V(ie), vbc = V(ib) - V(ic);
          var vbel = pnjlim(vbe, s.vbe, VT, vcr), vbcl = pnjlim(vbc, s.vbc, VT, vcr);
          if (Math.abs(vbel - vbe) > 1e-9 || Math.abs(vbcl - vbc) > 1e-9) self.limited = true;
          s.vbe = vbel; s.vbc = vbcl;
          var f1 = Math.exp(Math.min(vbel / VT, 80)), f2 = Math.exp(Math.min(vbcl / VT, 80));
          var Ic0 = is * (f1 - f2) - is / br * (f2 - 1), Ib0 = is / bf * (f1 - 1) + is / br * (f2 - 1);
          var gcbe = is * f1 / VT, gcbc = -is * f2 / VT - is * f2 / (br * VT), gbbe = is * f1 / (bf * VT), gbbc = is * f2 / (br * VT);
          var kc = Ic0 - gcbe * vbel - gcbc * vbcl, kb = Ib0 - gbbe * vbel - gbbc * vbcl;
          cur(ic, [[ib, gcbe + gcbc], [ie, -gcbe], [ic, -gcbc]], kc);
          cur(ib, [[ib, gbbe + gbbc], [ie, -gbbe], [ic, -gbbc]], kb);
          cur(ie, [[ib, -(gcbe + gcbc + gbbe + gbbc)], [ie, gcbe + gbbe], [ic, gcbc + gbbc]], -(kc + kb));
          break;
        }
      }
    });
  };

  Sim.prototype.step = function (dt) {
    var N = this.n + this.m, n = this.n, t1 = this.t + dt, x = this.x, it, i;
    for (it = 0; it < 120; it++) {
      var A = new Array(N), b = new Float64Array(N);
      for (i = 0; i < N; i++) A[i] = new Float64Array(N);
      this.limited = false;
      this.stamp(A, b, x, dt, t1);
      for (i = 0; i < n; i++) A[i][i] += GMIN;
      var xn = solve(A, b, N), ok = !this.limited, bad = false;
      for (i = 0; i < N; i++) {
        if (!isFinite(xn[i])) { bad = true; break; }
        if (!(Math.abs(xn[i] - x[i]) <= 1e-7 + 1e-5 * Math.abs(xn[i]))) ok = false;
      }
      if (bad) break;
      x = xn;
      if (ok) break;
    }
    this.x = x; this.t = t1; this.iters = it;
    this.commit(dt);
  };

  Sim.prototype.commit = function (dt) {
    var self = this, x = this.x;
    function V(i) { return i < 0 ? 0 : x[i]; }
    this.els.forEach(function (e) {
      var s = self.st[e.id], vab;
      if (e.t === 'Q') {
        var bf = e.bf || 200, br = 5, is = 1e-14, vbe = V(e.ib) - V(e.ie), vbc = V(e.ib) - V(e.ic);
        var f1 = Math.exp(Math.min(vbe / VT, 80)), f2 = Math.exp(Math.min(vbc / VT, 80));
        var Ic = is * (f1 - f2) - is / br * (f2 - 1), Ib = is / bf * (f1 - 1) + is / br * (f2 - 1);
        self.cur[e.id + '.c'] = Ic; self.cur[e.id + '.b'] = Ib; self.cur[e.id + '.e'] = -(Ic + Ib); self.cur[e.id] = Ic;
        return;
      }
      vab = V(e.ia) - V(e.ib);
      switch (e.t) {
        case 'R': self.cur[e.id] = vab / Math.max(typeof e.r === 'function' ? e.r() : e.r, 1e-4); break;
        case 'C': self.cur[e.id] = e.cap / dt * (vab - s.v); s.v = vab; break;
        case 'L': s.i = s.i + dt / e.l * vab; self.cur[e.id] = s.i; break;
        case 'V': self.cur[e.id] = -x[e.k]; break;
        case 'D': {
          var nvt = (e.n || 1) * VT; self.cur[e.id] = e.is * (Math.exp(Math.min((vab - (e.voff || 0)) / nvt, 80)) - 1) + GMIN * vab; break;
        }
      }
    });
  };
  Sim.prototype.v = function (name) { var i = this.idx[name]; return i === undefined ? 0 : (i < 0 ? 0 : this.x[i]); };
  Sim.prototype.vd = function (p, n) { return this.v(p) - this.v(n === undefined ? '0' : n); };
  Sim.prototype.i = function (id) { return this.cur[id] || 0; };
  Sim.prototype.capV = function (id) { return this.st[id] ? this.st[id].v : 0; };
  Sim.prototype.resetStates = function () {
    var self = this;
    Object.keys(this.st).forEach(function (k) { var s = self.st[k]; if ('v' in s) s.v = 0; if ('i' in s) s.i = 0; if ('vj' in s) s.vj = 0; if ('vbe' in s) { s.vbe = 0; s.vbc = 0; } });
    this.x = new Float64Array(this.n + this.m); this.t = 0; this.cur = {};
  };
  Sim.VT = VT;
  g.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
