/* Dibujos animados de los ejercicios. Todo se dibuja con código: un muñeco articulado propio, visto de lado o de frente,
   que pasa de una postura a otra. Suelo en y=176. De lado mira a la derecha.
   De lado:   h cadera · t inclinación del torso · c curva de la espalda · n cabeza · a [brazo, antebrazo] en grados (0 abajo, 90 delante, 180 arriba)
              m mano en un punto · l [muslo, pierna] en grados · p tobillo en un punto · g punta del pie. Con un 2 detrás, el lado lejano.
   De frente: y cadera · T largo visible del torso · u hombros arriba · e codo · h mano · k rodilla · f pie, como [separación del centro, altura]. */
(function (root) {
  const UA = 27, FA = 26, TH = 39, SH = 38, TO = 46, R = Math.PI / 180;
  const n1 = v => Math.round(v * 10) / 10, P = p => n1(p[0]) + ' ' + n1(p[1]);
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]) || .001;
  const unit = v => { const l = len(v); return [v[0] / l, v[1] / l]; }, dir = a => [Math.sin(a * R), Math.cos(a * R)], perp = d => [d[1], -d[0]];
  const lerp = (a, b, t) => Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], t)) : a + (b - a) * t;
  /* curva cerrada que pasa por los puntos */
  const blob = q => { const n = q.length; let s = 'M' + P(q[0]); for (let i = 0; i < n; i++) { const a = q[(i - 1 + n) % n], b = q[i], c = q[(i + 1) % n], d = q[(i + 2) % n]; s += 'C' + P([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + ' ' + P([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6]) + ' ' + P(c); } return s + 'Z'; };
  const path = (c, d) => `<path class="${c}" d="${d}"/>`, circ = (c, p, r) => `<circle class="${c}" cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}"/>`, line = (c, ...q) => `<path class="${c}" d="M${q.map(P).join('L')}"/>`;
  /* articulación intermedia de un brazo o una pierna para llegar a un punto */
  const reach = (a, b, l1, l2, s) => { const v = sub(b, a), d = Math.min(len(v), l1 + l2 - .2), u = unit(v), x = (d * d + l1 * l1 - l2 * l2) / (2 * d || 1), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), e = add(add(a, u, x), perp(u), y * s); return [e, add(a, u, d)]; };

  /* perfiles: [avance 0–1, grosor delante, grosor detrás] */
  const LIMB = {
    thigh: [[0, 9, 10], [.3, 11, 9.5], [.65, 9.500, 8], [1, 6.500, 6.500]], shin: [[0, 6.500, 6.500], [.28, 6, 8.800], [.6, 4.800, 6], [1, 3.600, 3.800]],
    upper: [[0, 6.500, 6.500], [.45, 7, 7], [1, 4.800, 5]], fore: [[0, 4.800, 5], [.3, 5.600, 5.400], [1, 3.200, 3.200]]
  };
  const PATCH = {
    thigh: { cuadriceps: [[.06, 2], [.06, 7.500], [.35, 10.200], [.7, 8.400], [.94, 4], [.6, 2]], isquios: [[.14, -2], [.14, -8], [.45, -8.200], [.85, -5.600], [.92, -2], [.5, -.8]], aductor: [[.05, -2], [.05, 4], [.4, 4], [.7, 0], [.4, -4]], abductor: [[-.12, -4], [-.14, 4], [.2, 5], [.3, 0], [.2, -5]] },
    shin: { gemelo: [[.03, -1], [.08, -5.800], [.3, -8], [.62, -4.800], [.62, -1.500], [.3, .8]] },
    upper: { biceps: [[.24, 1], [.24, 5.200], [.55, 6.400], [.9, 3.800], [.92, 1], [.55, .5]], triceps: [[.2, -1], [.2, -5.600], [.5, -6.400], [.9, -4], [.94, -1], [.5, -.5]], hombro: [[-.24, 0], [-.1, 6], [.16, 6.400], [.42, .5], [.16, -6.400], [-.1, -6]] },
    fore: { antebrazo: [[.04, -3.500], [.04, 3.500], [.32, 4.700], [.75, 2.500], [.75, -2.500], [.32, -4.600]] }
  };
  const FPATCH = { // de frente se ve la cara completa del músculo; [de frente], [de espaldas]
    thigh: { cuadriceps: [[.1, -4.500], [.1, 6], [.45, 8], [.92, 3.500], [.92, -3.500], [.45, -6]], aductor: [[.08, -7], [.1, -1], [.4, -2], [.62, -6], [.35, -8]], isquios: [[.16, -6], [.16, 6], [.5, 7], [.92, 4], [.92, -4], [.5, -7]], abductor: [[-.12, 0], [-.14, 7.500], [.22, 9.500], [.55, 7.800], [.3, 2]] },
    shin: { gemelo: [[.05, -4], [.05, 4], [.3, 6.500], [.6, 3], [.6, -3], [.3, -6.500]] },
    upper: { biceps: [[.26, -4], [.26, 4], [.55, 5.400], [.92, 2.500], [.92, -2.500], [.55, -5.400]], triceps: [[.24, -4.500], [.24, 4.500], [.55, 5.800], [.92, 3], [.92, -3], [.55, -5.800]], hombro: PATCH.upper.hombro }, fore: PATCH.fore
  };
  const TORSO = [[-.06, 9, 11], [.14, 8.500, 10], [.32, 8.500, 7.500], [.55, 10, 9], [.8, 12.500, 11], [.98, 9.500, 8.500], [1.08, 4, 5]];
  const TPATCH = {
    pecho: [[.6, 2], [.6, 10], [.78, 11.800], [.95, 8.500], [.95, 1], [.76, -1]], abdomen: [[.04, 3], [.06, 7.500], [.3, 7.700], [.55, 9], [.56, 3.500], [.3, 2]], dorsal: [[.3, -6.500], [.52, -8.200], [.74, -9.800], [.86, -5], [.7, 0], [.46, -1.500]],
    espalda: [[.62, -8.800], [.8, -10.200], [.95, -7.800], [.92, -2], [.74, -3]], trapecio: [[.84, -9.800], [1, -7.800], [1.2, -4.500], [1.18, -1], [1, -2.500]], lumbar: [[.06, -3], [.08, -8.800], [.25, -7.400], [.44, -7.600], [.44, -3], [.25, -2.500]]
  };
  const GLUTE = [[.18, -6], [.05, -11.500], [-.14, -12], [-.28, -7], [-.16, 1], [.06, 1]];
  const FT = [[4.500, 1.250], [6, 1.130], [13, 1.080], [19, 1.040], [18, .8], [15.500, .55], [12.500, .28], [15, 0], [14, -.16], [4, -.2]];
  const FM = {
    pecho: [[1, .92], [9, .97], [16.500, .9], [15, .7], [8, .61], [1, .65]], abdomen: [[1, .57], [7.500, .55], [8.500, .3], [6, .02], [1, -.06]], trapecio: [[3.500, 1.240], [6, 1.120], [15, 1.060], [6, .99], [2, 1.030]]
  };
  const BM = {
    trapecio: [[.6, 1.260], [5, 1.120], [15, 1.050], [7, .86], [.6, .5]], espalda: [[7.500, .84], [14, .98], [17, .82], [11, .7], [5, .68]], dorsal: [[17, .76], [15, .52], [8, .2], [2.500, .3], [3, .52], [9, .67]], lumbar: [[1, .3], [5.500, .24], [6.500, .03], [1, 0]], gluteo: [[1, .04], [9, .1], [15, 0], [13, -.2], [6, -.27], [1, -.18]]
  };

  function limb(kind, a, b, cls, mark, side, set) {
    const v = sub(b, a), L = len(v), d = unit(v), f = perp(d), at = (u, w) => add(add(a, d, u * L), f, w * side), q = LIMB[kind];
    let s = path(cls, blob([at(-.12, 0), ...q.map(x => at(x[0], x[1])), at(1 + 3 / L, 0), ...q.slice().reverse().map(x => at(x[0], -x[2]))]));
    for (const m in set[kind]) if (mark(m)) s += path(mark(m), blob(set[kind][m].map(x => at(x[0], x[1]))));
    return s;
  }
  const foot = (k, g, cls) => { const d = [Math.cos(g * R), -Math.sin(g * R)], f = [-d[1], d[0]], at = (x, y) => add(add(k, d, x), f, y); return path(cls, blob([at(-5, 0), at(-1, -4), at(4, -2.500), at(12, 1.500), at(13.500, 5), at(4, 5.500), at(-5, 5)])); };

  /* ---------- postura de lado ---------- */
  function side(p) {
    const J = { H: p.h }, t = [Math.sin(p.t * R), -Math.cos(p.t * R)]; J.t = t; J.f = [-t[1], t[0]]; J.S = add(p.h, t, TO - Math.abs(p.c || 0) * .5);
    const arm = (a, m, e) => { if (m) return reach(J.S, m, UA, FA, e || -1); const x = add(J.S, dir(a[0]), UA); return [x, add(x, dir(a[1]), FA)]; };
    const leg = (l, q) => { if (q) return reach(J.H, q, TH, SH, 1); const x = add(J.H, dir(l[0]), TH); return [x, add(x, dir(l[1]), SH)]; };
    [J.E, J.M] = arm(p.a, p.m, p.b); [J.E2, J.M2] = arm(p.a2, p.m2, p.b2); [J.K, J.A] = leg(p.l, p.p); [J.K2, J.A2] = leg(p.l2, p.p2);
    J.B = add(add(J.S, J.f, -9), t, 3); J.C = add(add(J.S, J.f, 11), t, 1); J.P = add(J.H, J.f, 13); J.g = p.g || 0; J.g2 = p.g2 ?? J.g; J.n = p.t + (p.n || 0);
    const M = add(add(J.H, t, len(sub(J.S, J.H)) / 2), J.f, -(p.c || 0)), S = J.S, H = J.H;
    J.at = (u, w) => { const v = Math.max(0, Math.min(1, u)), a = lerp(H, M, v), b = lerp(M, S, v), c = lerp(a, b, v), d = unit(sub(b, a)), g = [-d[1], d[0]]; return add(add(c, d, (u - v) * TO), g, w); };
    return J;
  }
  function drawSide(J, mark, props) {
    const none = () => '', far = m => mark(m) && mark(m) + ' far', bk = props.map(q => prop(q, J, 0)).join(''), fr = props.map(q => prop(q, J, 1)).join('');
    const hd = [Math.sin(J.n * R), -Math.cos(J.n * R)], hf = [-hd[1], hd[0]], hc = add(add(J.S, hd, 21), hf, 2.500), hp = (x, y) => add(add(hc, hf, x), hd, y);
    let s = bk + limb('upper', J.S, J.E2, 'ff', far, 1, PATCH) + limb('fore', J.E2, J.M2, 'ff', far, 1, PATCH) + circ('ff', J.M2, 4.300) + limb('shin', J.K2, J.A2, 'ff', far, 1, PATCH) + limb('thigh', J.H, J.K2, 'ff', far, 1, PATCH) + foot(J.A2, J.g2, 'fk far');
    s += path('fs', blob([hp(-6, -14), hp(-5.500, -4), hp(3.500, -5), hp(3, -15)]));
    s += limb('shin', J.K, J.A, 'fs', mark, 1, PATCH) + foot(J.A, J.g, 'fk');
    s += path('fs', blob([...TORSO.map(x => J.at(x[0], x[1])), ...TORSO.slice().reverse().map(x => J.at(x[0], -x[2]))])) + limb('thigh', J.H, J.K, 'fs', mark, 1, PATCH);
    for (const m in TPATCH) if (mark(m)) s += path(mark(m), blob(TPATCH[m].map(x => J.at(x[0], x[1]))));
    if (mark('gluteo')) s += path(mark('gluteo'), blob(GLUTE.map(x => J.at(x[0], x[1]))));
    if (mark('cuello')) s += path(mark('cuello'), blob([hp(-5, -13), hp(-5, -6), hp(3, -6), hp(2.500, -14)]));
    s += path('fs', blob([hp(-8, 0), hp(-6.500, 7.500), hp(0, 10.500), hp(6.500, 7), hp(8, 1.500), hp(10, -1.500), hp(7.600, -3.500), hp(6.800, -8.500), hp(1, -9.500), hp(-6, -6.500)]));
    s += path('fh', blob([hp(-8.500, -2), hp(-7.500, 7), hp(-1, 11.500), hp(7, 8), hp(4, 5), hp(-1.500, 4.500), hp(-3, -1), hp(-6, -5)]));
    return s + (J.back ? '' : '') + fr.replace('<!--arm-->', '') + limb('upper', J.S, J.E, 'fs', mark, 1, PATCH) + limb('fore', J.E, J.M, 'fs', mark, 1, PATCH) + circ('fs', J.M, 4.600) + props.map(q => prop(q, J, 2)).join('');
  }

  /* ---------- postura de frente ---------- */
  function front(p) {
    const cx = p.x ?? 120, ys = p.y - (p.T || TO) - (p.u || 0), J = { cx, y: p.y, ys, T: p.T || TO, u: p.u || 0, side: [] };
    [1, -1].forEach((s, i) => { const g = (k, d) => { const v = i && p[k + 2] || p[k] || d; return [cx + s * v[0], v[1]]; }; J.side.push({ s, S: [cx + s * 18, ys + 3], H: [cx + s * 8, p.y + 3], E: g('e', [23, ys + 28]), M: g('h', [25, ys + 53]), K: g('k', [10, p.y + 40]), A: g('f', [11, p.y + 77]) }); });
    return J;
  }
  function drawFront(J, mark, props, back) {
    let s = props.map(q => prop(q, J, 0)).join(''); const at = (x, u) => [J.cx + x, J.y - u * J.T - (u > .7 ? J.u : 0)], hide = back ? ['cuadriceps', 'biceps', 'pecho', 'abdomen', 'aductor'] : ['isquios', 'gemelo', 'gluteo', 'espalda', 'lumbar', 'dorsal'], mk = m => hide.includes(m) ? '' : mark(m), mt = m => m === 'triceps' && !back && mark('biceps') ? '' : mk(m);
    for (const q of J.side) s += limb('shin', q.K, q.A, 'fs', mk, q.s, FPATCH) + path('fk', blob([[q.A[0] - 4, q.A[1] - 2], [q.A[0] + 4, q.A[1] - 2], [q.A[0] + 5.500 + q.s, q.A[1] + 5], [q.A[0] - 5.500 + q.s, q.A[1] + 5]])) + limb('thigh', q.H, q.K, 'fs', mk, q.s, FPATCH);
    const arms = J.side.map(q => limb('upper', q.S, q.E, 'fs', mt, q.s, FPATCH) + limb('fore', q.E, q.M, 'fs', mk, q.s, FPATCH) + circ('fs', q.M, 4.600)).join(''), hy = J.ys - 21;
    const body = path('fs', blob([...FT.map(x => at(x[0], x[1])), ...FT.slice().reverse().map(x => at(-x[0], x[1]))])) + Object.entries(back ? BM : FM).filter(([m]) => mark(m)).map(([m, q]) => path(mark(m), blob(q.map(x => at(x[0], x[1])))) + path(mark(m), blob(q.map(x => at(-x[0], x[1]))))).join('');
    const head = path('fs', blob([[J.cx - 7.500, hy - 1], [J.cx - 5.500, hy - 8], [J.cx, hy - 10.500], [J.cx + 5.500, hy - 8], [J.cx + 7.500, hy - 1], [J.cx + 6, hy + 7], [J.cx, hy + 11], [J.cx - 6, hy + 7]])) + path('fh', back ? blob([[J.cx - 8, hy - 1], [J.cx - 6, hy - 8.500], [J.cx, hy - 11.500], [J.cx + 6, hy - 8.500], [J.cx + 8, hy - 1], [J.cx + 5.500, hy + 6], [J.cx, hy + 7.500], [J.cx - 5.500, hy + 6]]) : blob([[J.cx - 8, hy], [J.cx - 7, hy - 7], [J.cx - 1, hy - 11.500], [J.cx + 6.500, hy - 7.500], [J.cx + 8, hy], [J.cx + 5.500, hy - 4], [J.cx, hy - 5.500], [J.cx - 5.500, hy - 3.500]]));
    const mid = props.map(q => prop(q, J, 1)).join('');
    return s + (back ? arms + body + head + (J.over ? arms : '') : body + head + arms) + mid + props.map(q => prop(q, J, 2)).join('');
  }

  /* ---------- material ---------- */
  const disc = (p, r = 19) => circ('d1', p, r) + circ('d2', p, r - 3.500) + circ('d3', p, r * .36) + circ('st', p, 2.600);
  const bell = (p, d) => { const a = add(p, d, -9.500), b = add(p, d, 9.500); return line('hand', a, b) + line('head1', add(a, d, -1), add(a, d, 2.500)) + line('head1', add(b, d, -2.500), add(b, d, 1)); };
  const SPOT = { m: 'M', b: 'B', c: 'C', p: 'P', a: 'A', k: 'K', m2: 'M2', a2: 'A2' };
  /* z: 0 detrás del cuerpo · 1 delante del torso y detrás del brazo · 2 delante de todo */
  function prop(q, J, z) {
    const [k, ...v] = q, on = w => SPOT[w] ? J[SPOT[w]] : null;
    switch (k) {
      case 'suelo': return '';
      case 'banco': { if (z) return ''; const [x1, y1, x2, y2, solo] = v, m = lerp([x1, y1], [x2, y2], .5); return (solo ? '' : line('fr', lerp([x1, y1], [x2, y2], .22), [lerp(x1, x2, .22), 176]) + line('fr', lerp([x1, y1], [x2, y2], .82), [lerp(x1, x2, .82), 176])) + line('pad', [x1, y1], [x2, y2]); }
      case 'caja': return z ? '' : `<rect class="box" x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${176 - v[1]}" rx="3"/>`;
      case 'pared': return z ? '' : `<rect class="box" x="${v[0]}" y="-22" width="8" height="198" rx="2"/>`;
      case 'poste': return z ? '' : line('fr', [v[0], v[1]], [v[0], 176]) + (v[2] != null ? line('fr', [v[0], v[1]], [v[2], v[1]]) : '');
      case 'fija': return z === 0 ? line('fr', [v[0], v[1]], [v[0], -28]) + circ('st', v, 4) : '';
      case 'fijaF': return z === 0 ? line('fr', [66, -28], [66, v[0]]) + line('fr', [174, -28], [174, v[0]]) + line('bar', [60, v[0]], [180, v[0]]) : '';
      case 'paralela': return z === 0 ? line('fr', [v[0] + 6, v[2]], [v[0] + 6, 176]) + line('fr', [v[1] - 6, v[2]], [v[1] - 6, 176]) : z === 1 ? line('bar', [v[0], v[2]], [v[1], v[2]]) : '';
      case 'disco': return z === (v[2] ?? 0) ? disc(on(v[0]), v[1]) : z === 2 && !v[2] ? circ('st', on(v[0]), 3.400) : '';
      case 'guia': return z ? '' : line('fr', [v[0], -26], [v[0], 176]);
      case 'manc': { const d = v[0] === 'n' ? null : [1, 0]; if (z === 0) return bell(J.M2, d || unit(perp(sub(J.M2, J.E2)))); return z === 2 ? bell(J.M, d || unit(perp(sub(J.M, J.E)))) : ''; }
      case 'manc1': return z === 2 ? bell(J.M, v[0] === 'v' ? [0, 1] : unit(perp(sub(J.M, J.E)))) : '';
      case 'kb': { if (z !== 2) return ''; const d = v[0] ? unit(sub(J.M, J.E)) : [0, 1], c = add(J.M, d, 13); return path('kbh', `M${P(add(c, perp(d), 6))}L${P(add(J.M, perp(d), 4.500))}L${P(add(J.M, perp(d), -4.500))}L${P(add(c, perp(d), -6))}`) + circ('ir', c, 9); }
      case 'cable': case 'banda': { const e = on(v[2] || 'm'), o = [v[0], v[1]], c = k === 'banda' ? 'band' : 'cab'; if (z === 0) return (k === 'cable' ? line('fr', [v[0] + (v[3] ?? 7), -26], [v[0] + (v[3] ?? 7), 176]) + circ('st', o, 5) : circ('st', o, 2.500)); return z === (v[4] ?? 1) ? line(c, o, e) : ''; }
      case 'tope': return z === 1 ? line('cab', J.M, add(J.M, [0, 1], 0)) : z === 2 ? line('bar', add(J.M, unit(perp(sub(J.M, J.E))), -7), add(J.M, unit(perp(sub(J.M, J.E))), 7)) : '';
      case 'palanca': return z === 0 ? line('fr', [v[0], v[1]], on(v[2] || 'm')) + circ('st', v, 4) : '';
      case 'rodillo': { const e = on(v[0] || 'a'), d = v[1] || -1, s = unit(perp(sub(J.A, J.K))), c = add(add(e, s, d * 8), unit(sub(J.K, J.A)), 5); return z === 0 && v[2] ? line('fr', v[2], c) : z === 1 ? circ('pd', c, 6) : ''; }
      case 'mina': { const o = [v[0], 174], d = unit(sub(J.M, o)), e = add(J.M, d, 16); return z === 0 ? line('bar', o, e) + disc(e, 15) : ''; }
      case 'trineo': { const d = [Math.cos(J.g * R), -Math.sin(J.g * R)], f = [-d[1], d[0]], c = add(J.A, f, 9); return z === 0 ? line('fr', [v[0], v[1]], [v[2], v[3]]) + line('pad', add(c, d, -16), add(c, d, 26)) : ''; }
      case 'respaldo': return z === 0 ? line('fr', [v[0], v[1]], [v[2], v[3]]) + line('pad', J.at(-.1, -16), J.at(1.300, -16)) : '';
      case 'plato': return z === 0 ? line('pad', add(J.K, [0, 1], 11), add(add(J.K, [0, 1], 11), [-1, 0], 24)) : '';
      case 'rueda': return z === 1 ? circ('ir', J.M, 11) + circ('st', J.M, 3) : '';
      case 'cinta': return z ? '' : line('fr', [176, 172], [190, 88]) + line('fr', [190, 88], [172, 88]) + line('pad', [50, 180], [190, 180]);
      case 'bici': return z === 0 ? circ('whl', [186, 150], 25) + (v[0] ? circ('whl', [58, 150], 25) + line('fr', [58, 150], [122, 146]) + line('fr', [58, 150], [100, 94]) + line('fr', [100, 94], [168, 88]) : line('fr', [82, 176], [186, 176])) + line('fr', [122, 146], [96, 84]) + line('fr', [122, 146], [170, 78]) + line('fr', [122, 146], [186, 150]) + line('fr', [170, 78], [158, 74]) + line('pad', [84, 82], [106, 82]) + circ('st', [122, 146], 5) + line('fr', [122, 146], J.A2) : z === 1 ? line('fr', [122, 146], add(J.A, [0, 1], 6)) : '';
      case 'comba': return z === 0 ? path('cab', `M${P(J.M)}C${P(add(J.M, [40, v[0]], 1))} ${P([J.H[0] + 20, J.A[1] + 12])} ${P([J.H[0], J.A[1] + 12])}`) : '';
      case 'saco': return z === 2 ? `<rect class="ir" x="${n1(J.S[0] - 24)}" y="${n1(J.S[1] - 9)}" width="32" height="15" rx="7"/>` : '';
      case 'balon': return z === 1 ? circ('ir', add(J.M, unit(sub(J.M, J.E)), 9), 10) : '';
      case 'mina2': return z === 0 ? line('bar', [v[0], 174], J.M) : '';
      case 'fijaB': return z === 0 ? line('fr', [v[0], v[1]], [v[0], 176]) : z === 1 ? circ('st', v, 4) : '';
      case 'tarima': return z ? '' : line('pad', [v[0], v[1]], [v[2], v[3]]);
      case 'rollo': return z === 1 ? circ('pd', J.P, 7) : '';
      case 'aro': return z === 2 ? line('band', add(J.K, unit(perp(sub(J.K, J.H))), -9), add(J.K, unit(perp(sub(J.K, J.H))), 9)) : '';
      case 'mancPie': return z === 1 ? bell(add(J.A, unit(sub(J.A, J.K)), 7), unit(perp(sub(J.A, J.K)))) : '';
      case 'yugo': { const q = add(J.S, [2, -10], 1); return z === 0 ? line('fr', [150, -26], [150, 176]) + line('fr', [150, q[1]], q) : z === 1 ? line('pad', add(q, [-8, 0], 1), add(q, [8, 0], 1)) : ''; }
      case 'rodilla': { const q = add(J.K, [-6, -14], 1); return z === 0 ? line('fr', [190, 150], q) + disc([190, 146], 13) : z === 1 ? line('pad', add(q, [-9, 2], 1), add(q, [9, -2], 1)) : ''; }
      /* de frente */
      case 'palF': return z === 0 ? J.side.map(s => line('fr', [J.cx + s.s * 74, -10], [J.cx + s.s * 74, 176]) + line('fr', [J.cx + s.s * 74, 60], [s.M[0] + s.s * 6, s.M[1]])).join('') : z === 2 ? J.side.map(s => line('bar', [s.M[0] - 7, s.M[1]], [s.M[0] + 7, s.M[1]])).join('') : '';
      case 'jalonF': { const y = J.side[0].M[1]; return z === 0 ? circ('st', [J.cx, -20], 5) + line('cab', [J.cx, -20], [J.cx, y - 5]) : z === 2 ? path('bar', `M${J.cx - v[0] - 6} ${n1(y + 8)}L${J.cx - v[0] + 6} ${n1(y)}L${J.cx - 10} ${n1(y - 3)}H${J.cx + 10}L${J.cx + v[0] - 6} ${n1(y)}L${J.cx + v[0] + 6} ${n1(y + 8)}`) : ''; }
      case 'bandaA': return z === 0 ? J.side.map(s => line('band', [J.cx, -26], s.M)).join('') : '';
      case 'cruzF': return z === 0 ? J.side.map(s => line('cab', [J.cx - s.s * v[0], v[1]], s.M) + circ('st', [J.cx - s.s * v[0], v[1]], 5) + line('fr', [J.cx - s.s * (v[0] + 7), -26], [J.cx - s.s * (v[0] + 7), 176])).join('') : '';
      case 'cuerdaF': return z === 0 ? circ('st', v, 5) + J.side.map(s => line('cab', v, s.M)).join('') : '';
      case 'guiasF': return z ? '' : line('fr', [J.cx - v[0], -26], [J.cx - v[0], 176]) + line('fr', [J.cx + v[0], -26], [J.cx + v[0], 176]);
      case 'barraF': { if (z !== (v[2] ?? 2)) return ''; const y = J.side[0].M[1], w = v[0], r = v[1]; return line('bar', [J.cx - w, y], [J.cx + w, y]) + (r ? [-1, 1].map(s => `<rect class="d1" x="${J.cx + s * (w - 8) - 3.500}" y="${n1(y - r)}" width="7" height="${r * 2}" rx="2"/>`).join('') : ''); }
      case 'mancF': return z === 2 ? J.side.map(s => bell(s.M, v[0] ? [0, 1] : [1, 0])).join('') : '';
      case 'mancU': return z === 2 ? bell([J.cx, J.side[0].M[1]], [0, 1]) : '';
      case 'cablesF': return z === (v[2] ?? 0) ? J.side.map(s => line('cab', [J.cx + s.s * v[0], v[1]], s.M) + circ('st', [J.cx + s.s * v[0], v[1]], 5) + line('fr', [J.cx + s.s * (v[0] + 7), -26], [J.cx + s.s * (v[0] + 7), 176])).join('') : '';
      case 'cableF': { const a = J.side[v[3] || 0].M, to = v[2] ? [J.cx, J.side[0].M[1]] : a; return z === 0 ? circ('st', [v[0], v[1]], 5) + line('fr', [v[0], v[1]], [v[0], -28]) + line('cab', [v[0], v[1]], to) : ''; }
      case 'bandaF': return z === 2 ? (v[0] === 'k' ? line('band', J.side[0].K, J.side[1].K) : v[0] === 'pies' ? J.side.map(s => line('band', [s.A[0], 174], s.M)).join('') : line('band', J.side[0].M, J.side[1].M)) : '';
      case 'padF': return z ? '' : `<rect class="pdf" x="${120 - v[0]}" y="${v[1]}" width="${v[0] * 2}" height="${v[2]}" rx="6"/>`;
      case 'padsF': return z === 0 ? J.side.map(s => circ('pd', add(s[v[0]], [s.s * v[1], 0], 1), 7)).join('') : '';
      case 'discoF': return z === 2 ? disc([(J.side[0].M[0] + J.side[1].M[0]) / 2, J.side[0].M[1]], v[0]) : '';
    }
    return '';
  }

  /* ---------- mezcla de posturas ---------- */
  const flat = (e, i) => Object.assign({}, e.o, e.K[i]);
  function prep(e) {
    if (e.ready) return e; e.K = (e.K || [e.A, e.B || e.A]).map(k => k || {});
    e.Q = e.K.map((_, i) => { const q = flat(e, i); if (!e.F) { q.t ??= 0; q.a ??= q.m ? undefined : [0, 6]; for (const [k, w] of [['a', 'm'], ['l', 'p']]) if (!q[k + 2] && !q[w + 2]) { q[k + 2] = q[k]; q[w + 2] = q[w]; } } return q; });
    if (!e.F) for (const [k, w, j] of [['a', 'm', 'M'], ['a2', 'm2', 'M2'], ['l', 'p', 'A'], ['l2', 'p2', 'A2']]) if (e.Q.some(q => q[w]) && e.Q.some(q => !q[w])) e.Q.forEach(q => { if (!q[w]) { const J = side(q); q[w] = J[j].slice(); } });
    e.ready = true; return e;
  }
  const mix = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? b[k], y = b[k] ?? a[k]; if (x != null) o[k] = typeof x === 'string' ? x : lerp(x, y, t); } return o; };
  const HOLD = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  /* fase 0–1 de una repetición completa: ida, pausa y vuelta más lenta */
  function pose(e, ph) {
    const n = e.Q.length - 1; if (e.loop) { const x = (ph % 1) * e.Q.length, i = Math.floor(x); return mix(e.Q[i], e.Q[(i + 1) % e.Q.length], x - i); }
    const w = ph < .08 ? 0 : ph < .42 ? HOLD((ph - .08) / .34) : ph < .52 ? 1 : HOLD(1 - (ph - .52) / .48), x = w * n, i = Math.min(n - 1, Math.floor(x)); return mix(e.Q[i], e.Q[i + 1], n > 1 ? HOLD(x - i) : x - i);
  }
  function draw(id, main, sec, ph) {
    const e = prep(root.FIGDATA[id]), p = pose(e, ph), mark = m => m === main || main === 'cuerpo' && ['cuadriceps', 'gluteo', 'espalda', 'hombro'].includes(m) ? 'm1' : sec.includes(m) ? 'm2' : '';
    const fl = e.aire ? '' : '<path class="floor" d="M14 176.500H226"/>', pr = e.X || [];
    if (e.F) { const J = front(p); return fl + drawFront(J, mark, pr, e.F === 'b'); }
    return fl + drawSide(side(p), mark, pr);
  }
  /* recuadro que encierra la postura, para las miniaturas */
  function box(id) {
    const e = prep(root.FIGDATA[id]), q = pose(e, e.mini ?? .47); let pts;
    if (e.F) { const J = front(q); pts = [[J.cx, J.ys - 32]]; J.side.forEach(s => pts.push(s.E, s.M, s.K, s.A)); } else { const J = side(q), hd = add(J.S, [Math.sin(J.n * R), -Math.cos(J.n * R)], 31); pts = [hd, J.S, J.H, J.E, J.M, J.K, J.A, J.M2, J.A2, J.K2]; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs) - 13, x1 = Math.max(...xs) + 13, y0 = Math.min(...ys) - 9, y1 = Math.max(...ys) + 9, s = Math.max(x1 - x0, y1 - y0);
    return [(x0 + x1 - s) / 2, (y0 + y1 - s) / 2, s, s].map(n1).join(' ');
  }
  /* encuadre del dibujo grande: quita el aire que sobra arriba si no hay nada alto */
  const TALL = ['pared', 'fija', 'fijaF', 'guia', 'cable', 'yugo', 'palF', 'jalonF', 'bandaA', 'cruzF', 'cuerdaF', 'guiasF', 'cablesF', 'cableF', 'cinta'];
  function view(id) {
    const e = prep(root.FIGDATA[id]); if ((e.X || []).some(q => TALL.includes(q[0]))) return '0 -30 240 216';
    let y = 90; for (let i = 0; i <= 12; i++) { const q = pose(e, i / 12.01), J = e.F ? front(q) : side(q); y = Math.min(y, ...(e.F ? [J.ys - 34, ...J.side.map(s => s.M[1] - 14)] : [J.S[1] - 34, J.M[1] - 24, J.A[1] - 14, J.H[1] - 30])); }
    y = Math.max(-30, Math.round(y - 4)); return `0 ${y} 240 ${186 - y}`;
  }
  const has = id => !!root.FIGDATA[id];
  root.FIG = { draw, has, view, still: id => { const e = prep(root.FIGDATA[id]); return e.Q.every(q => JSON.stringify(q) === JSON.stringify(e.Q[0])); }, mid: .47, time: id => root.FIGDATA[id].s || 3.200,
    svg: (id, m, s, ph = 0) => `<svg class="fig" viewBox="0 -30 240 216" aria-hidden="true">${draw(id, m, s, ph)}</svg>`,
    mini: (id, m, s) => `<svg class="thumb fig" viewBox="${box(id)}" aria-hidden="true">${draw(id, m, s, root.FIGDATA[id].mini ?? .47)}</svg>` };
  if (typeof module !== 'undefined') module.exports = root.FIG;
})(typeof window !== 'undefined' ? window : globalThis);
