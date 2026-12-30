/* Piezas visuales y utilidades de interfaz: formato, iconos, gráficos, mapa muscular, barra con discos, almacenamiento */
(function () {
  const C = window.CORE, D = window.DATA;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 1) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: d, useGrouping: 'always' }).format(n || 0);

  /* ---------- unidades ---------- */
  const U = {
    s: null, // ajustes; los asigna app.js
    w: kg => kg === '' || kg == null ? '' : U.s.unit === 'lb' ? C.round(kg / C.LB, 0.1) : C.round(kg, 0.01),
    toKg: v => v === '' ? '' : U.s.unit === 'lb' ? C.round(v * C.LB, 0.001) : v,
    d: km => km === '' || km == null ? '' : U.s.dist === 'mi' ? C.round(km / 1.609344, 0.01) : C.round(km, 0.001),
    toKm: v => v === '' ? '' : U.s.dist === 'mi' ? C.round(v * 1.609344, 0.0001) : v,
    l: cm => cm === '' || cm == null ? '' : U.s.len === 'in' ? C.round(cm / 2.54, 0.1) : C.round(cm, 0.1),
    toCm: v => v === '' ? '' : U.s.len === 'in' ? C.round(v * 2.54, 0.01) : v,
    fw: kg => `${nf(U.w(kg), 2)} ${U.s.unit}`, fd: km => `${nf(U.d(km), 2)} ${U.s.dist}`,
    num: v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : ''; },
    show: v => String(v ?? '').replace('.', ',')
  };
  const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const parseClock = v => { v = String(v).trim(); if (!v) return ''; const p = v.split(/[:.]/).map(Number); if (p.some(n => !isFinite(n) || n < 0)) return ''; return p.reduce((a, n) => a * 60 + n, 0); };
  const dur = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? `${h} h ${m % 60 ? m % 60 + ' min' : ''}`.trim() : `${m} min`; };
  const date = (t, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat('es-ES', o).format(t);
  const ago = t => { const n = Math.round((C.dayStart(Date.now()) - C.dayStart(t)) / C.DAY); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : n < 7 ? `Hace ${n} días` : date(t); };
  const fmtMetric = (k, v) => ['kg', 'orm', 'setVol', 'vol'].includes(k) ? U.fw(v) : k === 'sec' ? clock(v) : k === 'km' ? U.fd(v) : `${nf(v, 0)} reps`;
  function fmtSet(type, s) {
    const kg = s.kg === '' || s.kg == null ? null : U.fw(s.kg), r = s.reps ? `${s.reps}` : null;
    if (type === 'wr') return `${kg || '0 ' + U.s.unit} × ${r || 0}`;
    if (type === 'bw') return `${+s.kg ? '+' + kg : 'corporal'} × ${r || 0}`;
    if (type === 'as') return `${+s.kg ? '−' + kg : 'corporal'} × ${r || 0}`;
    if (type === 'r') return `${r || 0} reps`;
    return [+s.kg ? kg : null, +s.km ? U.fd(s.km) : null, +s.sec ? clock(s.sec) : null].filter(Boolean).join(' · ') || '—';
  }

  /* ---------- iconos ---------- */
  const P = {
    home: 'M3.500 11L12 4l8.500 7M5.500 9.500V20h13V9.500M10 20v-5.500h4V20', rut: 'M6 4h12v16H6zM9.500 9h5M9.500 12.500h5M9.500 16h3', dumb: 'M3 10v4M6 7v10M9.500 5.500v13M14.500 5.500v13M18 7v10M21 10v4M9.500 12h5', chart: 'M5 20v-7M10 20V9M15 20v-5M20 20V5',
    shoe: 'M3 17.500V8.500c2 1.500 4 1 5-.5l4.500 5 6 1.500c1.500.4 2.500 1.500 2.500 3zM11 11.500l1.500-1.200M13.500 13.500l1.300-1.400', flame: 'M12 3c.5 4 5.500 6 5.500 11a5.500 5.500 0 01-11 0c0-2.200 1-3.700 2.200-5 .3 1.500 1 2.300 1.800 2.500C10.300 8.500 10.500 5.500 12 3z', pin: 'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0113 0c0 5-6.500 11-6.500 11zM12 7.800a2.200 2.200 0 100 4.400 2.200 2.200 0 000-4.400z', timer: 'M12 6a7.500 7.500 0 100 15 7.500 7.500 0 000-15zM12 10v3.500l2 1.500M9.500 3h5',
    minus: 'M5 12h14', cal: 'M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7', note: 'M5 4h14v12l-4 4H5zM9 9h6M9 13h4',
    plus: 'M12 5v14M5 12h14', pause: 'M8 6v12M16 6v12', check: 'M5 13l4 4L19 7', dots: 'M5 12h.01M12 12h.01M19 12h.01', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18',
    clock: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z', play: 'M8 5l11 7-11 7z', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
    today: 'M4 12l8-7 8 7M6 10v9h12v-9', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', bell: 'M3 12h18M6 7v10M18 7v10M9 9v6M15 9v6', trend: 'M4 18l5-6 4 3 7-9M15 6h5v5', folder: 'M3 7h6l2 2h10v10H3z',
    share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', coach: 'M12 3l2.5 6L21 9.5l-5 4 1.8 6.5L12 16.5 6.2 20 8 13.500l-5-4L9.500 9z', down: 'M6 9l6 6 6-6', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z'
  };
  const icon = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  /* ---------- disco de la marca ---------- */
  let pid = 0;
  const logo = () => '<svg class="logo" viewBox="86 116 340 280" aria-hidden="true"><defs><linearGradient id="lia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF3B30"/><stop offset="1" stop-color="#B90E0E"/></linearGradient><linearGradient id="lib" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#A31815"/><stop offset="1" stop-color="#560C0A"/></linearGradient></defs><path d="M86 396V116L172 230V396z" fill="url(#lia)"/><path d="M426 396V116L340 230V396z" fill="url(#lia)"/><path d="M86 116H178L256 220V342z" fill="currentColor"/><path d="M426 116H334L256 220V342z" fill="url(#lib)"/></svg>';
  const plate = () => '<svg class="plate" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="100" class="d"/><circle cx="100" cy="100" r="78" class="l"/><circle cx="100" cy="100" r="38" class="h"/><circle cx="100" cy="100" r="14" class="d"/></svg>';

  /* ---------- barra con discos ---------- */
  const PLATE = { 25: ['#C0321F', 92, 13], 20: ['#2456A6', 92, 11], 15: ['#EDB91F', 80, 10], 10: ['#1F6E48', 68, 9], 5: ['#F4F3EE', 50, 8], 2.5: ['#34393D', 40, 6], 1.25: ['#A9AEB3', 31, 5] };
  function sideText(kg, bar, inv) {
    const p = C.plates(kg, bar, inv), count = {}; p.side.forEach(w => count[w] = (count[w] || 0) + 1);
    return p.under ? '' : p.side.length ? Object.keys(count).map(Number).sort((a, b) => b - a).map(w => (count[w] > 1 ? count[w] + '×' : '') + U.show(U.w(w))).join(' + ') : 'Solo la barra';
  }
  function barbell(kg, bar, inv) {
    const p = C.plates(kg, bar, inv); let x = 130, side = '';
    p.side.forEach((w, i) => {
      const [c, h, t] = PLATE[w] || (w > 25 ? ['#C0321F', 92, 14] : ['#6E747A', 36, 6]), y = 50 - h / 2;
      side += `<g class="pl" style="animation-delay:${i * 45}ms"><rect x="${x}" y="${y}" width="${t}" height="${h}" rx="3" fill="${c}"/><rect x="${x + 1.5}" y="${y + 4}" width="2" height="${h - 8}" rx="1" fill="#fff" opacity=".35"/><rect x="${x}" y="${y}" width="${t}" height="${h}" rx="3" fill="none" stroke="#000" stroke-opacity=".28"/></g>`; x += t + 1;
    });
    const wide = Math.max(196, x + 14);
    const half = `<rect x="0" y="48" width="122" height="4" class="steel"/><path d="M34 48.500h62M34 50h62M34 51.500h62" stroke="#000" stroke-opacity=".3" stroke-width=".6" stroke-dasharray="1 1"/><rect x="129" y="45.500" width="${wide - 134}" height="9" rx="3" class="steel"/><rect x="129" y="46.500" width="${wide - 136}" height="2" fill="#fff" opacity=".45"/><rect x="121" y="40" width="8" height="20" rx="2.500" class="steel"/>${side}`;
    const text = p.under ? `La barra ya pesa ${U.fw(bar)}` : sideText(kg, bar, inv) + (p.side.length ? ' por lado' : '');
    return `<div class="barbell"><svg viewBox="${-wide} 0 ${wide * 2} 100" role="img" aria-label="${esc(text)}"><g>${half}</g><g transform="scale(-1,1)">${half}</g></svg><span>${text}${p.rest > 0.01 ? ` · faltan ${U.fw(p.rest)}` : ''}</span></div>`;
  }

  /* ---------- mapa muscular ---------- */
  const ZONES = { pecho: { sup: 'superior', inf: 'media e inferior' }, hombro: { ant: 'anterior', lat: 'lateral', post: 'posterior' }, trapecio: { sup: 'superior', inf: 'media e inferior' }, cuadriceps: { ext: 'vasto externo', recto: 'recto femoral', int: 'vasto interno' }, abdomen: { recto: 'recto', oblicuo: 'oblicuos', serrato: 'serrato' }, triceps: { lat: 'cabeza lateral', larga: 'cabeza larga' }, biceps: { larga: 'cabeza larga', corta: 'cabeza corta' }, gemelo: { soleo: 'sóleo' } };
  /* La lámina es la figura en gris y otra igual con los músculos en rojo; la máscara deja ver el rojo solo donde toca */
  const LAM = window.CUERPO, FUERZA = ['#000', '#5c5c5c', '#949494', '#cacaca', '#fff'];
  const lamina = (zonas, id) => `<defs><filter id="${id}b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4"/></filter><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${LAM.w}" height="${LAM.h}"><g filter="url(#${id}b)">${zonas.map(([d, l]) => `<path d="${d}" fill="${FUERZA[l]}"/>`).join('')}</g></mask></defs><image href="img/figura.webp" width="${LAM.w}" height="${LAM.h}"/>${zonas.length ? `<image href="img/figura-luz.webp" width="${LAM.w}" height="${LAM.h}" mask="url(#${id}m)"/>` : ''}`;
  /* level(músculo, zona) devuelve 0–4 */
  function body(level, label) {
    const id = 'b' + ++pid, on = LAM.zonas.map(([, m, z, d]) => [d, level(m, z)]).filter(x => x[1] > 0);
    return `<svg class="body" viewBox="0 0 ${LAM.w} ${LAM.h}" role="img" aria-label="Mapa muscular, vista frontal y trasera">${lamina(on, id)}${LAM.zonas.map(([, m, z, d]) => `<path d="${d}" fill="transparent"><title>${esc(D.MUSCLES[m] + (ZONES[m]?.[z] ? ', ' + ZONES[m][z] : '') + ': ' + label(m, z))}</title></path>`).join('')}</svg>`;
  }
  /* encuadres de la figura: torso de frente y de espalda, piernas de frente y de espalda */
  const VISTA = { f: [0, 0, 484, 680], b: [492, 0, 484, 680], pf: [0, 430, 484, 680], pb: [492, 430, 484, 680] };
  function figura(level, v) {
    const lado = v === 'f' || v === 'pf' ? 'f' : 'b', on = LAM.zonas.filter(z => z[0] === lado).map(([, m, z, d]) => [d, level(m, z)]).filter(x => x[1] > 0);
    return `<svg class="fg ${v}" viewBox="${VISTA[v].join(' ')}" aria-hidden="true">${lamina(on, 'f' + ++pid)}</svg>`;
  }
  const spark = vs => { const lo = Math.min(...vs), hi = Math.max(...vs); return `<svg class="spark" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path d="M${vs.map((v, i) => `${(i * 100 / (vs.length - 1)).toFixed(1)} ${(46 - (hi === lo ? .5 : (v - lo) / (hi - lo)) * 42).toFixed(1)}`).join('L')}"/></svg>`; };
  /* miniatura del ejercicio; si no hay dibujo, la zona del cuerpo */
  const exThumb = e => window.FIG && FIG.has(e.id) ? FIG.mini(e.id, e.m, e.s || []) : thumb(e.m);
  function thumb(m) {
    const back = ['dorsal', 'espalda', 'lumbar', 'triceps', 'isquios', 'gluteo', 'trapecio', 'gemelo'].includes(m), zs = LAM.zonas.filter(z => z[1] === m && z[0] === (back ? 'b' : 'f'));
    let box = [40, 0, 410, 410];
    if (zs.length) { const n = zs.flatMap(z => z[3].match(/-?[\d.]+/g).map(Number)), X = n.filter((_, i) => !(i % 2)), Y = n.filter((_, i) => i % 2), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.max(x1 - x0, y1 - y0) * 1.16; box = [(x0 + x1 - k) / 2, (y0 + y1 - k) / 2, k, k]; }
    return `<svg class="thumb foto" viewBox="${box.map(v => Math.round(v)).join(' ')}" aria-hidden="true">${lamina(zs.map(z => [z[3], 4]), 'b' + ++pid)}</svg>`;
  }

  /* ---------- gráficos ---------- */
  const charts = new Map(); let cid = 0;
  /* data: [{t, v, label}], fmt: v => texto */
  function chart(kind, data, fmt, title) {
    if (!data.length || (kind === 'bar' && data.every(d => !d.v))) return `<p class="empty-chart">Todavía no hay datos en este periodo.</p>`;
    const id = 'ch' + ++cid; charts.set(id, { kind, data, fmt });
    return `<div class="chart" id="${id}" role="img" tabindex="0" aria-label="${esc(title)}"></div>
      <details class="tbl"><summary>Ver como tabla</summary><table><tbody>${data.map(d => `<tr><th>${esc(d.label || date(d.t))}</th><td>${esc(fmt(d.v))}</td></tr>`).join('')}</tbody></table></details>`;
  }
  function ticks(lo, hi) {
    const raw = (hi - lo) / 3 || 1, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw);
    const out = []; for (let v = Math.floor(lo / st) * st; v < hi + st * 0.999; v += st) out.push(C.round(v, 1e-6 < st ? Math.min(0.01, st) : st)); return out;
  }
  function draw(el) {
    const c = charts.get(el.id); if (!c) return;
    const W = el.clientWidth, H = 220, L = 46, R = 12, T = 14, B = 24, n = c.data.length, vs = c.data.map(d => d.v);
    if (!W) return;
    const tk = c.kind === 'bar' ? ticks(0, Math.max(...vs)) : ticks(Math.min(...vs), Math.max(...vs) === Math.min(...vs) ? Math.max(...vs) + 1 : Math.max(...vs));
    const lo = tk[0], hi = tk[tk.length - 1], y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
    const slot = (W - L - R) / n, x = i => c.kind === 'bar' ? L + slot * (i + 0.5) : n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1);
    let s = tk.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${nf(v, 2)}</text>`).join('');
    const every = Math.ceil(n / Math.max(2, Math.floor((W - L) / 74)));
    c.data.forEach((d, i) => { if ((n - 1 - i) % every === 0) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === n - 1 && c.kind === 'line' && n > 1 ? 'end' : 'middle'}">${esc(d.short || date(d.t, { day: 'numeric', month: 'short' }))}</text>`; });
    if (c.kind === 'bar') {
      const w = Math.min(44, Math.max(2, slot - Math.max(2, slot * 0.22)));
      c.data.forEach((d, i) => { if (d.v > 0) { const h = y(lo) - y(d.v), r = Math.min(7, w / 2, h); s += `<path class="bar ${i < n - 1 ? 'past' : ''}" data-k="${i}" d="M${x(i) - w / 2} ${y(lo)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; } });
    } else {
      if (n > 1) s += `<path class="area" d="M${x(0)} ${H - B}L${c.data.map((d, i) => `${x(i).toFixed(1)} ${y(d.v).toFixed(1)}`).join('L')}L${x(n - 1)} ${H - B}Z"/>`;
      s += `<path class="line" d="M${c.data.map((d, i) => `${x(i).toFixed(1)} ${y(d.v).toFixed(1)}`).join('L')}"/>`;
      s += `<circle class="dot" cx="${x(n - 1)}" cy="${y(c.data[n - 1].v)}" r="6"/>`;
      s += `<line class="cross" y1="${T}" y2="${H - B}" hidden/><circle class="dot hot" r="6" hidden/>`;
    }
    el.innerHTML = `<svg width="${W}" height="${H}">${s}</svg><div class="tip" hidden></div>`;
    let cur = -1;
    const show = i => {
      cur = i = Math.max(0, Math.min(n - 1, i)); const d = c.data[i], tip = el.querySelector('.tip');
      tip.innerHTML = `<b>${esc(c.fmt(d.v))}</b><span>${esc(d.label || date(d.t))}</span>`; tip.hidden = false;
      tip.style.left = Math.max(60, Math.min(W - 60, x(i))) + 'px'; tip.style.top = Math.max(0, y(d.v) - 54) + 'px';
      if (c.kind === 'line') { const l = el.querySelector('.cross'), h = el.querySelector('.hot'); l.setAttribute('x1', x(i)); l.setAttribute('x2', x(i)); l.removeAttribute('hidden'); h.setAttribute('cx', x(i)); h.setAttribute('cy', y(d.v)); h.removeAttribute('hidden'); }
      else el.querySelectorAll('.bar').forEach(b => b.classList.toggle('hov', +b.dataset.k === i));
    };
    const hide = () => { cur = -1; el.querySelector('.tip').hidden = true; el.querySelectorAll('.cross,.hot').forEach(e => e.setAttribute('hidden', '')); el.querySelectorAll('.hov').forEach(b => b.classList.remove('hov')); };
    el.onpointermove = el.onpointerdown = e => { const px = e.clientX - el.getBoundingClientRect().left; show(c.kind === 'bar' ? Math.floor((px - L) / slot) : Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1)))); };
    el.onpointerleave = el.onblur = hide;
    el.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur < 0 ? n - 1 : cur + (e.key === 'ArrowRight' ? 1 : -1)); } };
  }
  function hydrate(rootEl) {
    const els = [...rootEl.querySelectorAll('.chart')]; els.forEach(draw);
    if (!document.querySelector('.chart')) charts.clear();
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => document.querySelectorAll('.chart').forEach(draw), 120); });

  /* ---------- almacenamiento ---------- */
  const DB = {
    db: null,
    open: () => new Promise((ok, no) => { const r = indexedDB.open('magnesia', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos', { keyPath: 'id' }); }; r.onsuccess = () => ok(DB.db = r.result); r.onerror = () => no(r.error); }),
    tx: (store, mode, fn) => new Promise((ok, no) => { const t = DB.db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }),
    get: () => DB.tx('kv', 'readonly', s => s.get('state')), put: v => DB.tx('kv', 'readwrite', s => s.put(v, 'state')),
    photos: () => DB.tx('photos', 'readonly', s => s.getAll()), addPhoto: p => DB.tx('photos', 'readwrite', s => s.put(p)), delPhoto: id => DB.tx('photos', 'readwrite', s => s.delete(id)), clearPhotos: () => DB.tx('photos', 'readwrite', s => s.clear())
  };
  /* Reduce la foto antes de guardarla */
  async function shrink(file) {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  }

  /* ---------- avisos y hojas ---------- */
  function toast(msg, kind = '') {
    const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; document.getElementById('toasts').append(t);
    setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3600);
  }
  const sheetEl = () => document.getElementById('sheet');
  function sheet(title, html, cls = '') {
    const d = sheetEl(); d.className = cls;
    d.innerHTML = `<header><h2>${esc(title)}</h2><button class="ghost" data-a="closeSheet" aria-label="Cerrar">${icon('close')}</button></header><div class="sheet-body">${html}</div>`;
    if (!d.open) d.showModal(); d.querySelector('.sheet-body').scrollTop = 0; hydrate(d);
  }
  const closeSheet = () => sheetEl().open && sheetEl().close();
  function ask(title, text, yes, danger, no = 'Cancelar') {
    return new Promise(ok => {
      sheet(title, `<p>${esc(text)}</p><div class="row end"><button class="btn" value="0">${esc(no)}</button><button class="btn ${danger ? 'danger' : 'primary'}" value="1">${esc(yes)}</button></div>`, 'small');
      /* El evento close llega con retraso: si el diálogo ya se ha vuelto a abrir, era el del anterior */
      const d = sheetEl(), end = v => { d.removeEventListener('close', shut); ok(v); }, shut = () => { if (!d.open) end(false); };
      d.querySelectorAll('.row button').forEach(b => b.onclick = () => { const v = b.value === '1'; end(v); d.close(); });
      d.addEventListener('close', shut);
    });
  }
  let ac;
  const sound = {
    unlock() { try { ac = ac || new AudioContext(); if (ac.state !== 'running') ac.resume(); } catch (e) { } },
    beep(freqs = [660, 660, 990]) { if (!ac) return; freqs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.2; o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.19); }); }
  };
  /* en iPhone una app instalada no descarga archivos: se abre el menú de compartir, con «Guardar en Archivos» o «Guardar imagen» */
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function download(name, data, type) {
    if (iOS) { const f = new File([data], name, { type: type || data.type }); if (navigator.canShare?.({ files: [f] })) return void navigator.share({ files: [f] }).catch(() => { }); }
    const a = document.createElement('a'), u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  window.UI = { esc, nf, U, clock, parseClock, dur, date, ago, fmtMetric, fmtSet, icon, plate, logo, thumb, exThumb, barbell, sideText, body, figura, spark, VISTA, LAM, FUERZA, chart, hydrate, DB, shrink, toast, sheet, closeSheet, ask, sound, download, iOS, installed };
})();
