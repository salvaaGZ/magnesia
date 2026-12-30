/* Lógica pura de MAGNA: sin DOM ni almacenamiento, para poder probarla con Node.
   Los pesos se guardan siempre en kg, las distancias en km y los tiempos en segundos. */
(function (root) {
  const DATA = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const DAY = 864e5, LB = 0.45359237;

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const round = (n, step = 0.01) => Math.round(Math.round(n / step) * step * 1000) / 1000;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  function defaults() {
    return {
      v: 1,
      settings: {
        unit: 'kg', dist: 'km', len: 'cm', theme: 'auto', rest: 120, rpe: true, formula: 'auto', prev: 'routine',
        warmup: [{ p: 0, r: 12 }, { p: 50, r: 8 }, { p: 70, r: 5 }, { p: 85, r: 2 }],
        bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], sound: true, vibrate: true, wake: true,
        weekGoal: 4, setGoal: 10, name: '', bwVolume: false, suggest: true
      },
      custom: [], folders: [], routines: [], workouts: [], measures: [], health: {}, healthAt: null, exNotes: {}, active: null, trainer: null
    };
  }

  /* ---------- ejercicios ---------- */
  const BY_ID = Object.fromEntries(DATA.EXERCISES.map(e => [e.id, e]));
  const getEx = (st, id) => BY_ID[id] || st.custom.find(e => e.id === id) ||
    { id, name: 'Ejercicio eliminado', eq: 'otro', m: 'cuerpo', s: [], type: 'wr', pat: 'otro' };
  const allEx = st => [...st.custom.filter(e => !e.archived), ...DATA.EXERCISES];
  const has = {
    kg: t => ['wr', 'bw', 'as', 'wt', 'wd'].includes(t),
    reps: t => ['wr', 'r', 'bw', 'as'].includes(t),
    sec: t => ['t', 'wt', 'dt'].includes(t),
    km: t => ['dt', 'wd'].includes(t)
  };
  const alternatives = (st, id) => {
    const e = getEx(st, id);
    return allEx(st).filter(x => x.id !== id && x.m === e.m)
      .sort((a, b) => (b.pat === e.pat) - (a.pat === e.pat)).slice(0, 12);
  };

  /* ---------- cálculos por serie ---------- */
  /* Brzycki y Epley dan lo mismo a 10 reps; Brzycki es más fiable por debajo y Epley no se dispara por encima. */
  function e1rm(kg, reps, formula = 'auto') {
    if (!(kg > 0) || !(reps > 0)) return 0;
    if (reps === 1) return kg;
    const ep = kg * (1 + reps / 30), br = reps < 37 ? kg * 36 / (37 - reps) : ep;
    return formula === 'epley' ? ep : formula === 'brzycki' ? br : reps <= 10 ? br : ep;
  }
  const bodyweight = (st, at = Infinity) => {
    const m = st.measures.filter(x => x.kg > 0 && x.date <= at).sort((a, b) => b.date - a.date)[0];
    return m ? m.kg : 0;
  };
  function setVolume(st, type, s, at) {
    const reps = +s.reps || 0, kg = +s.kg || 0;
    if (type === 'wr') return kg * reps;
    const bw = st.settings.bwVolume ? bodyweight(st, at) : 0;
    if (type === 'bw') return (kg + bw) * reps;
    if (type === 'as') return bw ? Math.max(0, bw - kg) * reps : 0;
    if (type === 'r') return bw * reps;
    return 0;
  }
  const setHasData = (type, s) => has.reps(type) ? +s.reps > 0 : type === 'wd' || type === 'dt' ? +s.km > 0 || +s.sec > 0 : +s.sec > 0;

  function workoutStats(st, w) {
    let vol = 0, sets = 0, reps = 0, sec = 0, km = 0;
    w.items.forEach(it => {
      const t = getEx(st, it.ex).type;
      it.sets.forEach(s => {
        if (!s.done) return;
        sets++; reps += +s.reps || 0; sec += +s.sec || 0; km += +s.km || 0; vol += setVolume(st, t, s, w.start);
      });
    });
    return { vol: round(vol, 0.1), sets, reps, sec, km, dur: Math.max(0, Math.round(((w.end || Date.now()) - w.start) / 1000)) };
  }

  /* ---------- historial y récords ---------- */
  const sorted = st => [...st.workouts].sort((a, b) => b.start - a.start);
  function exHistory(st, exId, opts = {}) {
    const out = [];
    for (const w of sorted(st)) {
      if (w.id === opts.exclude || (opts.before && w.start >= opts.before)) continue;
      if (opts.routineId && w.routineId !== opts.routineId) continue;
      const its = w.items.filter(i => i.ex === exId), sets = (opts.routineId && its.length > 1 ? [its[opts.occ] || its[0]] : its).flatMap(i => i.sets.filter(s => s.done));
      if (sets.length) out.push({ w, date: w.start, sets });
      if (opts.limit && out.length >= opts.limit) break;
    }
    return out;
  }
  function sessionBest(st, exId, sets, at) {
    const t = getEx(st, exId).type, f = st.settings.formula, b = { kg: 0, orm: 0, setVol: 0, vol: 0, reps: 0, totalReps: 0, sec: 0, km: 0 };
    sets.forEach(s => {
      if (s.t === 'w') return;
      const v = setVolume(st, t, s, at);
      if (t !== 'as' && +s.reps !== 0) b.kg = Math.max(b.kg, +s.kg || 0);
      if (t === 'wr' || t === 'bw') b.orm = Math.max(b.orm, e1rm(+s.kg, +s.reps, f));
      b.setVol = Math.max(b.setVol, v); b.vol += v;
      b.reps = Math.max(b.reps, +s.reps || 0); b.totalReps += +s.reps || 0;
      b.sec = Math.max(b.sec, +s.sec || 0); b.km = Math.max(b.km, +s.km || 0);
    });
    b.orm = round(b.orm, 0.1); b.vol = round(b.vol, 0.1);
    return b;
  }
  const METRICS = { kg: 'Mayor peso', orm: '1RM estimado', setVol: 'Mejor serie (volumen)', vol: 'Volumen de la sesión', reps: 'Más repeticiones', totalReps: 'Repeticiones de la sesión', sec: 'Más tiempo', km: 'Más distancia' };
  const metricsFor = t => t === 'wr' ? ['kg', 'orm', 'setVol', 'vol', 'totalReps'] : t === 'bw' ? ['reps', 'kg', 'orm', 'totalReps']
    : t === 'r' || t === 'as' ? ['reps', 'totalReps'] : t === 'dt' ? ['km', 'sec'] : t === 'wd' ? ['kg', 'km'] : t === 'wt' ? ['kg', 'sec'] : ['sec'];
  function records(st, exId, opts) {
    const r = {};
    exHistory(st, exId, opts).forEach(h => {
      const b = sessionBest(st, exId, h.sets, h.date);
      metricsFor(getEx(st, exId).type).forEach(k => { if (b[k] > 0 && (!r[k] || b[k] >= r[k].v)) r[k] = { v: b[k], date: h.date, w: h.w.id }; });
    });
    return r;
  }
  /* Mejor peso levantado para cada número de repeticiones */
  function repRecords(st, exId) {
    const r = {};
    exHistory(st, exId).forEach(h => h.sets.forEach(s => {
      if (s.t === 'w' || !(s.kg > 0) || !(s.reps > 0) || s.reps > 15) return;
      if (!r[s.reps] || s.kg >= r[s.reps].kg) r[s.reps] = { kg: +s.kg, date: h.date };
    }));
    return r;
  }
  /* Récords batidos en un entrenamiento, comparando con todo lo anterior a su inicio. Sin historial previo no hay récord. */
  function prsOf(st, w) {
    const out = [];
    [...new Set(w.items.map(i => i.ex))].forEach(exId => {
      const old = records(st, exId, { exclude: w.id, before: w.start });
      if (!Object.keys(old).length) return;
      const now = sessionBest(st, exId, w.items.filter(i => i.ex === exId).flatMap(i => i.sets.filter(s => s.done)), w.start);
      metricsFor(getEx(st, exId).type).filter(k => !['vol', 'totalReps'].includes(k))
        .forEach(k => { if (old[k] && now[k] > old[k].v + 1e-6) out.push({ ex: exId, k, v: now[k], prev: old[k].v }); });
    });
    return out;
  }

  /* ---------- valores anteriores ---------- */
  function prevSets(st, exId, routineId, occurrence = 0) {
    let list = sorted(st).filter(w => w.items.some(i => i.ex === exId && i.sets.some(s => s.done)));
    /* primero la misma rutina: el mismo ejercicio puede llevar otros pesos en otro día */
    if (st.settings.prev === 'routine' && routineId) { const own = list.filter(w => w.routineId === routineId); if (own.length) list = own; }
    if (!list[0]) return [];
    const its = list[0].items.filter(i => i.ex === exId);
    return (its[occurrence] || its[0]).sets.filter(s => s.done);
  }
  /* Empareja por tipo: el calentamiento con el calentamiento y las series efectivas con las efectivas */
  function matchPrev(prev, sets, i) {
    const w = s => s.t === 'w', kind = w(sets[i]);
    return prev.filter(s => w(s) === kind)[sets.slice(0, i).filter(s => w(s) === kind).length] || null;
  }

  /* ---------- progresión ---------- */
  const LOWER = ['cuadriceps', 'gluteo', 'isquios', 'gemelo'];
  function increment(st, ex) {
    const lb = st.settings.unit === 'lb';
    if (ex.eq === 'mancuerna' || ex.eq === 'kettlebell') return lb ? 5 * LB : 2;
    if (LOWER.includes(ex.m) && ['barra', 'smith'].includes(ex.eq)) return lb ? 10 * LB : 5;
    if (LOWER.includes(ex.m) && ex.eq === 'maquina' && ex.pat === 'sentadilla') return lb ? 10 * LB : 5;
    return lb ? 5 * LB : 2.5;
  }
  /* Metas de la rutina. Una serie puede llevar su propio rango (lo-hi) o unas repeticiones fijas (reps) */
  const workSets = it => (it.sets || []).filter(s => !s.t || s.t === 'n');
  const goalOf = (it, s) => s.lo || s.hi ? [+s.lo || +s.hi, +s.hi || +s.lo] : +s.reps && !(it.rmin && it.rmax && !stepped(it)) ? [+s.reps, +s.reps] : it.rmin || it.rmax ? [+it.rmin || +it.rmax, +it.rmax || +it.rmin] : null;
  /* series distintas entre sí: pirámides, series pesadas con otras ligeras... */
  function stepped(it) {
    const w = workSets(it), n = f => new Set(w.map(f)).size > 1;
    return n(s => s.kg === '' || s.kg == null ? '' : +s.kg) || n(s => (s.lo || '') + '-' + (s.hi || '')) || !(it.rmin || it.rmax) && n(s => s.reps || '');
  }
  /* reps fijas y sin rango: se repite lo pautado, sin subir solo */
  const ownPlan = it => { const w = workSets(it); if (w.some(s => s.done !== undefined)) return w.some(s => s.lo); return w.length > 0 && (stepped(it) || !(it.rmin || it.rmax) && w.every(s => +s.reps > 0)); };
  function planSet(st, it, s, p) {
    const g = goalOf(it, s), odd = p && +s.kg > 0 && (+p.kg > s.kg * 4 || +p.kg < s.kg / 4); /* una errata de la última vez no se arrastra */
    if (odd) p = null; const kg = p && p.kg !== '' && p.kg != null ? p.kg : s.kg ?? '';
    if (!g) return { kg, reps: p ? p.reps : s.reps ?? '' };
    const [lo, hi] = g; if (lo === hi || !p || !(p.reps > 0) || !st.settings.suggest) return { kg, reps: lo === hi || !p ? lo : p.reps || lo };
    return p.reps >= hi ? { kg: +kg > 0 ? round(+kg + increment(st, getEx(st, it.ex))) : kg, reps: lo } : { kg, reps: p.reps < lo ? lo : +p.reps + 1 };
  }
  /* Doble progresión: primero reps hasta el tope del rango, después peso. Descarga si hay estancamiento. */
  function suggest(st, item, routineId, occ = 0) {
    const ex = getEx(st, item.ex);
    if (!['wr', 'bw'].includes(ex.type) || ownPlan(item)) return null;
    const own = routineId ? exHistory(st, item.ex, { limit: 4, routineId, occ }) : [], hist = own.length || routineId && workSets(item).some(s => +s.kg > 0 && s.done === undefined) ? own : exHistory(st, item.ex, { limit: 4 });
    if (!hist.length) return null;
    const last = hist[0].sets.filter(s => (!s.t || s.t === 'n' || s.t === 'f') && s.reps > 0);
    if (!last.length) return null;
    const top = Math.max(...last.map(s => +s.kg || 0)), work = last.filter(s => (+s.kg || 0) === top);
    const reps = work.map(s => +s.reps), low = Math.min(...reps);
    const rmax = +item.rmax || Math.max(8, ...reps), rmin = +item.rmin || Math.max(1, rmax - 4);
    const inc = increment(st, ex), rpe = work.map(s => +s.rpe).filter(Boolean), hard = rpe.length && Math.max(...rpe) >= 10;
    if (low >= rmax && !hard) return { kg: round(top + inc), reps: rmin, kind: 'up', why: `Llegaste a ${rmax} reps en todas las series: toca subir peso.` };
    const orm = hist.map(h => sessionBest(st, item.ex, h.sets, h.date).orm);
    if (orm.length === 4 && low < rmin && Math.max(orm[0], orm[1], orm[2]) <= orm[3]) {
      const s = ex.eq === 'barra' ? 2.5 : inc;
      return { kg: Math.max(0, round(Math.floor(top * 0.9 / s) * s)), reps: rmin, kind: 'deload', why: 'Tres sesiones sin mejorar: baja un 10 % y vuelve a subir.' };
    }
    if (low < rmin) return { kg: top, reps: rmin, kind: 'hold', why: `Mantén el peso hasta llegar a ${rmin} reps en todas.` };
    return { kg: top, reps: Math.min(rmax, low + 1), kind: 'reps', why: `Mismo peso, una repetición más. Subirás al llegar a ${rmax}.` };
  }

  /* ---------- discos y calentamiento ---------- */
  function plates(total, bar, inv) {
    let side = round((total - bar) / 2); const out = [];
    if (side < 0) return { side: [], rest: 0, under: true };
    [...inv].sort((a, b) => b - a).forEach(p => { while (side >= p - 1e-6) { out.push(p); side = round(side - p); } });
    return { side: out, rest: round(side * 2), under: false };
  }
  function warmup(st, kg, ex) {
    const barLike = ['barra', 'smith'].includes(ex.eq), bar = ex.eq === 'barra' ? st.settings.bar : 0;
    const step = ex.eq === 'mancuerna' ? 1 : 2.5, seen = new Set();
    return st.settings.warmup.map(x => ({ t: 'w', kg: Math.max(bar, round(Math.round(kg * x.p / 100 / step) * step)), reps: x.r }))
      .filter(s => s.kg < kg && (s.kg > 0 || barLike) && !seen.has(s.kg) && seen.add(s.kg));
  }

  /* ---------- tiempo ---------- */
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const weekStart = t => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function streak(st, now = Date.now(), goal = 1) {
    const c = {}; st.workouts.forEach(w => { const k = weekStart(w.start); c[k] = (c[k] || 0) + 1; });
    let k = weekStart(now), n = 0;
    if ((c[k] || 0) >= goal) n++;
    for (k = addDays(k, -7); (c[k] || 0) >= goal; k = addDays(k, -7)) n++;
    return n;
  }
  const restDays = (st, now = Date.now()) => st.workouts.length ? Math.round((dayStart(now) - dayStart(sorted(st)[0].start)) / DAY) : null;

  /* ---------- músculos ---------- */
  /* Serie efectiva: 1 al principal y 0,5 a cada secundario. El calentamiento no cuenta. */
  function muscleSets(st, from, to = Infinity) {
    const r = {};
    st.workouts.forEach(w => {
      if (w.start < from || w.start >= to) return;
      w.items.forEach(it => {
        const e = getEx(st, it.ex), n = it.sets.filter(s => s.done && s.t !== 'w').length;
        if (!n) return;
        r[e.m] = (r[e.m] || 0) + n; e.s.forEach(m => r[m] = (r[m] || 0) + n / 2);
      });
    });
    return r;
  }
  /* Estimación orientativa: cada serie efectiva añade fatiga que se disipa con el tiempo. */
  function recovery(st, now = Date.now()) {
    const tau = m => ['cuadriceps', 'isquios', 'gluteo', 'lumbar', 'dorsal', 'pecho', 'espalda'].includes(m) ? 36 : 26, f = {};
    st.workouts.forEach(w => {
      const h = (now - (w.end || w.start)) / 36e5;
      if (h < 0 || h > 168) return;
      w.items.forEach(it => {
        const e = getEx(st, it.ex);
        it.sets.forEach(s => {
          if (!s.done || s.t === 'w') return;
          const load = s.t === 'f' || +s.rpe >= 9.5 ? 1.25 : +s.rpe && s.rpe <= 7 ? 0.75 : 1;
          f[e.m] = (f[e.m] || 0) + load * Math.exp(-h / tau(e.m));
          e.s.forEach(m => f[m] = (f[m] || 0) + load / 2 * Math.exp(-h / tau(m)));
        });
      });
    });
    const r = {};
    Object.keys(DATA.MUSCLES).filter(m => !['cardio', 'cuerpo', 'cuello'].includes(m)).forEach(m => r[m] = Math.round(100 * Math.exp(-(f[m] || 0) / 8)));
    return r;
  }
  /* Ordena rutinas por lo descansados que están sus músculos y el tiempo sin hacerlas */
  function nextRoutine(st, now = Date.now()) {
    const rec = recovery(st, now);
    const last = sorted(st).find(w => w.routineId && st.routines.some(r => r.id === w.routineId));
    const folder = last ? st.routines.find(r => r.id === last.routineId).folderId : null;
    const pool = st.routines.filter(r => r.items.length && (!last || r.folderId === folder));
    return pool.map(r => {
      let a = 0, b = 0;
      r.items.forEach(it => { const m = getEx(st, it.ex).m; if (rec[m] != null) { a += rec[m] * it.sets.length; b += it.sets.length; } });
      const lw = sorted(st).find(w => w.routineId === r.id), days = lw ? (now - lw.start) / DAY : 30, ready = b ? Math.round(a / b) : 100;
      return { r, ready, days, score: ready + Math.min(days, 14) * 3 };
    }).sort((x, y) => y.score - x.score)[0] || null;
  }

  /* ---------- series temporales ---------- */
  function weekly(st, weeks, metric, now = Date.now()) {
    const out = []; let k = addDays(weekStart(now), -7 * (weeks - 1));
    for (let i = 0; i < weeks; i++) { out.push({ t: k, v: 0 }); k = addDays(k, 7); }
    st.workouts.forEach(w => {
      const b = out.find(x => x.t === weekStart(w.start)); if (!b) return;
      const s = workoutStats(st, w);
      b.v += metric === 'dur' ? s.dur / 3600 : metric === 'n' ? 1 : s[metric];
    });
    return out;
  }
  function report(st, from, to) {
    const ws = st.workouts.filter(w => w.start >= from && w.start < to).sort((a, b) => a.start - b.start);
    const r = { n: ws.length, dur: 0, vol: 0, sets: 0, reps: 0, prs: [], days: new Set(ws.map(w => dayKey(w.start))).size, top: [], muscles: muscleSets(st, from, to) };
    const c = {};
    ws.forEach(w => {
      const s = workoutStats(st, w); r.dur += s.dur; r.vol += s.vol; r.sets += s.sets; r.reps += s.reps;
      prsOf(st, w).forEach(p => r.prs.push({ ...p, date: w.start }));
      w.items.forEach(i => { const n = i.sets.filter(s => s.done).length; if (n) c[i.ex] = (c[i.ex] || 0) + n; });
    });
    r.top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([ex, n]) => ({ ex, n }));
    return r;
  }

  /* ---------- entrenamiento en curso ---------- */
  function startFrom(st, routine, now = Date.now()) {
    const w = { id: uid(), routineId: routine ? routine.id : null, title: routine ? routine.name : '', notes: '', start: now, end: null, items: [] };
    if (routine) w.items = routine.items.map(it => {
      const seen = routine.items.slice(0, routine.items.indexOf(it)).filter(x => x.ex === it.ex).length;
      const sug = st.settings.suggest ? suggest(st, it, routine.id, seen) : null, own = ownPlan(it);
      let prev = prevSets(st, it.ex, routine.id, seen); if (workSets(it).some(s => +s.kg > 0) && !st.workouts.some(w => w.routineId === routine.id && w.items.some(i => i.ex === it.ex))) prev = [];
      return { ...it, id: uid(), sets: it.sets.map((s, i) => {
        const q = matchPrev(prev, it.sets, i), p = q || {}, work = !s.t || s.t === 'n', goal = s.lo || s.hi ? { lo: s.lo, hi: s.hi } : {};
        if (own && work) return { t: 'n', ...planSet(st, it, s, q), sec: '', km: '', rpe: '', done: false, ...(goalOf(it, s) ? { lo: goalOf(it, s)[0], hi: goalOf(it, s)[1] } : {}) };
        return { ...goal, t: s.t || 'n', kg: work && sug ? sug.kg : p.kg ?? s.kg ?? '', reps: work && sug ? sug.reps : p.reps ?? (s.reps || it.rmin || ''), sec: p.sec ?? s.sec ?? '', km: p.km ?? s.km ?? '', rpe: '', done: false };
      }) };
    });
    return w;
  }
  const asRoutineItems = w => w.items.map(it => ({ id: uid(), ex: it.ex, rest: it.rest, note: it.note || '', ss: it.ss ?? null, rmin: it.rmin || '', rmax: it.rmax || '',
    sets: it.sets.map(s => ({ t: s.t, kg: s.kg, reps: s.lo ? s.lo === s.hi ? s.lo : '' : s.reps, sec: s.sec, km: s.km, ...(s.lo && s.lo !== s.hi ? { lo: s.lo, hi: s.hi } : {}) })) }));
  /* Pone rutinas traídas de fuera. Las que ya existían con ese nombre se sustituyen y conservan su historial */
  function mergeRoutines(st, folders, routines) {
    const key = s => norm(s), fo = folders.map(f => { const h = st.folders.find(x => key(x.name) === key(f.name)); return h || { id: uid(), name: f.name, ...(f.closed ? { closed: true } : {}) }; });
    const touched = new Set(), fresh = routines.map(r => {
      const h = st.routines.find(x => key(x.name) === key(r.name)); if (h && h.folderId) touched.add(h.folderId);
      return { ...r, id: h ? h.id : uid(), ...(h && h.color != null ? { color: h.color } : {}), folderId: fo[r.folder] ? fo[r.folder].id : null, folder: undefined };
    });
    const ids = new Set(fresh.map(r => r.id)); st.routines = [...fresh, ...st.routines.filter(r => !ids.has(r.id))];
    const keep = new Set(fo.map(f => f.id)); st.folders = [...fo, ...st.folders.filter(f => !keep.has(f.id) && (!touched.has(f.id) || st.routines.some(r => r.folderId === f.id)))];
    const all = new Set(st.routines.map(r => r.id)), by = new Map(fresh.map(r => [key(r.name), r.id]));
    st.workouts.forEach(w => { if ((!w.routineId || !all.has(w.routineId)) && by.has(key(w.title))) w.routineId = by.get(key(w.title)); });
    return fresh;
  }
  const routineChanged = (r, w) => JSON.stringify(r.items.map(i => [i.ex, i.sets.map(s => s.t || 'n')])) !== JSON.stringify(w.items.map(i => [i.ex, i.sets.map(s => s.t || 'n')]));
  function estimate(items, st) {
    return items.reduce((a, it) => a + it.sets.reduce((b, s) => b + (+s.sec || 40) + (s.t === 'd' ? 5 : s.t === 'w' ? 45 : it.rest ?? st.settings.rest), 45), 0);
  }

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    text = text.replace(/^\ufeff/, '');
    const head = text.slice(0, text.indexOf('\n') + 1 || undefined);
    const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); if (row.some(x => x !== '')) rows.push(row); }
    const h = (rows.shift() || []).map(x => norm(x).replace(/ /g, '_'));
    return rows.map(r => Object.fromEntries(h.map((k, i) => [k, (r[i] ?? '').trim()])));
  }
  const MONTHS = ['ene jan', 'feb', 'mar', 'abr apr', 'may', 'jun', 'jul', 'ago aug', 'sep', 'oct', 'nov', 'dic dec'];
  function parseDate(s) {
    if (!s) return NaN;
    let m = s.match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?(.*)$/);
    if (m) return m[7] ? Date.parse(s) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
    m = norm(s).match(/^(\d{1,2}) (?:de )?([a-z]+) (?:de )?(\d{4})(?: (\d{1,2}) (\d\d))?/);
    if (m) { const i = MONTHS.findIndex(x => x.split(' ').includes(m[2].slice(0, 3))); if (i >= 0) return new Date(+m[3], i, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime(); }
    return Date.parse(s);
  }
  const num = x => { const n = parseFloat(String(x ?? '').replace(',', '.')); return isFinite(n) ? n : ''; };
  const GUESS = [[/curl de pierna/, 'isquios'], [/tiron a la cara|elevacion(es)? lateral|elevacion(es)? frontal/, 'hombro'], [/aduccion|adduction/, 'aductor'], [/abduccion|abduction/, 'abductor'], [/remo|\brow\b/, 'espalda'], [/pull ?over/, 'dorsal'], [/hiperextension|lumbar|extension de espalda|back extension/, 'lumbar'], [/press.*pierna/, 'cuadriceps'], [/cuerda para saltar|salto a la cuerda|jump rope|comba/, 'cardio'], [/curl femoral|leg curl|isquio|femoral|rumano|romanian/, 'isquios'], [/cuadricep|sentadilla|squat|prensa|leg press|extension de pierna|leg ext|zancada|lunge/, 'cuadriceps'],
    [/gemelo|calf|talon|pantorrilla/, 'gemelo'], [/glute|hip thrust|peso muerto|deadlift|cadera/, 'gluteo'], [/tricep|fondos|dip|frances|skull/, 'triceps'], [/antebrazo|muneca|wrist|forearm/, 'antebrazo'], [/curl|bicep/, 'biceps'],
    [/posterior|rear delt|face pull|lateral|hombro|shoulder|militar|overhead|frontal/, 'hombro'], [/banca|bench|pecho apoyado|apoyo de pecho/, null], [/jalon|pulldown|dominada|pull up|dorsal/, 'dorsal'], [/remo|row/, 'espalda'],
    [/pecho|chest|apertura|fly|cruce|cruzado|flexion|push up/, 'pecho'], [/encogimiento.*(barra|manc)|shrug|trapecio/, 'trapecio'], [/abdom|crunch|plancha|plank|core/, 'abdomen'], [/correr|run|cinta|bici|cycl|walk|camin|cardio|elipt/, 'cardio']];
  function guessMuscle(n) {
    if (/banca|bench/.test(n)) return 'pecho';
    const g = GUESS.find(([r, m]) => m && r.test(n)); return g ? g[1] : 'cuerpo';
  }
  const guessEq = n => /mancuerna|dumbbell/.test(n) ? 'mancuerna' : /smith|multipower/.test(n) ? 'smith' : /barra|barbell/.test(n) ? 'barra' : /cable|polea/.test(n) ? 'polea' : /maquina|machine/.test(n) ? 'maquina' : /banda|band/.test(n) ? 'banda' : /kettle/.test(n) ? 'kettlebell' : 'otro';
  function findByName(st, name) {
    const n = norm(name), c = [...st.custom, ...DATA.EXERCISES].find(e => norm(e.name) === n);
    return c || (DATA.ALIASES[n] && BY_ID[DATA.ALIASES[n]]) || null;
  }
  /* Importa CSV de Hevy, de Strong o de MAGNA. Devuelve lo nuevo sin tocar el estado. */
  function importCSV(st, text, fallbackUnit = 'kg') {
    const rows = parseCSV(text); if (!rows.length) throw new Error('El archivo está vacío.');
    const k = Object.keys(rows[0]), strong = k.includes('workout_name');
    if (!strong && !(k.includes('exercise_title') && k.includes('start_time'))) throw new Error('No reconozco las columnas. Sirven los CSV de entrenamientos de Hevy, Strong o MAGNA.');
    const custom = [], ws = new Map(), tmp = { ...st, custom: [...st.custom] };
    const TT = { warmup: 'w', w: 'w', dropset: 'd', drop_set: 'd', d: 'd', failure: 'f', f: 'f' };
    let bad = 0;
    rows.forEach(r => {
      const title = strong ? r.workout_name : r.title, exName = strong ? r.exercise_name : r.exercise_title;
      const start = parseDate(strong ? r.date : r.start_time);
      if (!isFinite(start) || !exName) { bad++; return; }
      if (strong && /rest timer|note/i.test(r.set_order)) return;
      let kg = num(r.weight_kg);
      if (kg === '' && num(r.weight_lbs ?? r.weight_lb) !== '') kg = round(num(r.weight_lbs ?? r.weight_lb) * LB);
      if (kg === '' && num(r.weight) !== '') kg = (r.weight_unit ? /lb/i.test(r.weight_unit) : fallbackUnit === 'lb') ? round(num(r.weight) * LB) : num(r.weight);
      let km = num(r.distance_km); if (km === '' && num(r.distance_miles) !== '') km = round(num(r.distance_miles) * 1.609344, 0.001); if (km === '') km = num(r.distance);
      const sec = num(r.duration_seconds ?? r.seconds), reps = num(r.reps);
      let ex = findByName(tmp, exName);
      if (!ex) {
        const n = norm(exName);
        ex = { id: 'c_' + uid(), name: exName, eq: guessEq(n), m: guessMuscle(n), s: [], pat: 'otro', custom: true,
          type: km > 0 ? (kg > 0 ? 'wd' : 'dt') : reps > 0 ? (kg > 0 ? 'wr' : 'r') : sec > 0 ? (kg > 0 ? 'wt' : 't') : 'wr' };
        custom.push(ex); tmp.custom.push(ex);
      } else if (ex.custom && custom.includes(ex) && ex.type === 'r' && kg > 0) ex.type = 'wr';
      const key = start + '|' + title;
      if (!ws.has(key)) {
        let end = strong ? NaN : parseDate(r.end_time);
        if (!isFinite(end)) { const d = String(r.duration || ''); end = start + ((+(d.match(/(\d+)\s*h/) || [])[1] || 0) * 3600 + (+(d.match(/(\d+)\s*m/) || [])[1] || 0) * 60 + (/^\d+$/.test(d) ? +d : 0)) * 1000; }
        ws.set(key, { id: uid(), routineId: null, title: title || 'Entrenamiento', notes: r.description || r.workout_notes || '', start, end, items: [] });
      }
      const w = ws.get(key), ss = r.superset_id !== undefined && r.superset_id !== '' ? +r.superset_id + 1 : null;
      let it = w.items[w.items.length - 1];
      if (!it || it.ex !== ex.id || (!strong && r.set_index === '0' && it.sets.length)) { it = { id: uid(), ex: ex.id, rest: st.settings.rest, note: (r.exercise_notes || (strong ? r.notes : '') || '').replace(/\\n/g, '\n'), ss, rmin: '', rmax: '', sets: [] }; w.items.push(it); }
      it.sets.push({ t: TT[norm(strong ? r.set_order : r.set_type).replace(/ /g, '_')] || 'n', kg, reps, sec: sec === 0 ? '' : sec, km: km === 0 ? '' : km, rpe: num(r.rpe), done: true });
    });
    const have = new Set(st.workouts.map(w => Math.floor(w.start / 6e4) + '|' + w.title));
    const all = [...ws.values()], fresh = all.filter(w => !have.has(Math.floor(w.start / 6e4) + '|' + w.title));
    const used = new Set(fresh.flatMap(w => w.items.map(i => i.ex)));
    return { workouts: fresh, custom: custom.filter(c => used.has(c.id)), dup: all.length - fresh.length, bad, odd: typos(fresh) };
  }
  /* Erratas al teclear (607 kg entre series de 60): cinco veces lo habitual en ese ejercicio. Propone lo de la serie vecina. */
  function typos(ws) {
    const v = {}, out = [], med = l => l.sort((a, b) => a - b)[l.length >> 1];
    ws.forEach(w => w.items.forEach(i => i.sets.forEach(s => ['kg', 'reps'].forEach(k => { if (s[k] > 0) (v[i.ex + k] ??= []).push(s[k]); }))));
    const top = Object.fromEntries(Object.entries(v).map(([k, l]) => [k, l.length > 4 ? Math.max(med(l) * 5, k.endsWith('reps') ? 100 : 0) : Infinity]));
    ws.forEach(w => w.items.forEach(i => i.sets.forEach((s, j) => ['kg', 'reps'].forEach(k => {
      if (!(s[k] > top[i.ex + k])) return; const ok = [...i.sets.slice(0, j).reverse(), ...i.sets.slice(j + 1)].find(x => x[k] > 0 && x[k] <= top[i.ex + k]);
      out.push({ set: s, k, ex: i.ex, date: w.start, now: s[k], fix: ok ? ok[k] : med(v[i.ex + k]) });
    }))));
    return out;
  }
  /* CSV de medidas de Hevy. Junta las del mismo día y no pisa lo que ya estuviera apuntado. */
  const MCOL = { weight: 'kg', fat_percent: 'fat', neck: 'neck', shoulder: 'shoulders', chest: 'chest', left_bicep: 'armL', right_bicep: 'armR', left_forearm: 'foreL', right_forearm: 'foreR', abdomen: 'abdomen', waist: 'waist', hips: 'hips', left_thigh: 'thighL', right_thigh: 'thighR', left_calf: 'calfL', right_calf: 'calfR' };
  const isMeasures = text => { const h = text.replace(/^\ufeff/, '').split('\n')[0]; return /\bdate\b/.test(h) && /fat_percent|waist_|bicep_/.test(h) && !/exercise/.test(h); };
  function importMeasures(st, text) {
    const list = st.measures.map(m => ({ ...m })), days = new Map(list.map(m => [dayKey(m.date), m])); let n = 0, bad = 0;
    parseCSV(text).forEach(r => {
      const t = parseDate(r.date); if (!isFinite(t)) { bad++; return; }
      const o = {}; Object.entries(r).forEach(([c, x]) => { const m = c.match(/^(.*?)(?:_(kg|lbs?|cm|in))?$/), k = MCOL[m[1]] || MCOL[c], v = num(x); if (k && v > 0) o[k] = /^lb/.test(m[2] || '') ? round(v * LB) : m[2] === 'in' ? round(v * 2.54, .1) : v; });
      const key = dayKey(t), m = days.get(key), add = Object.keys(o).filter(k => !m || !(m[k] > 0)); if (!add.length) return; n++;
      if (m) add.forEach(k => m[k] = o[k]); else { const d = new Date(t); d.setHours(12, 0, 0, 0); const x = { id: uid(), date: d.getTime(), ...o }; days.set(key, x); list.push(x); }
    });
    return { measures: list, n, bad };
  }
  /* ---------- app Salud (texto que copia el atajo del iPhone) ---------- */
  /* El iPhone escribe los números a su manera: 8.123 pueden ser ocho mil pasos y 82.4, kilos. Decide lo que cabe en cada dato */
  const HLIM = { kg: [25, 350], fat: [2, 75], kcal: [0, 15000], steps: [0, 150000], km: [0, 300], hr: [25, 160] };
  function healthNum(k, raw, sep) {
    const s = (String(raw).match(/\d[\d.,\s\u00a0\u202f'’]*/) || [''])[0].replace(/[\s'’]/g, '').replace(/[.,]+$/, ''); if (!s) return NaN;
    const seps = s.match(/[.,]/g) || [], last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')), dec = parseFloat(last < 0 ? s : s.slice(0, last).replace(/[.,]/g, '') + '.' + s.slice(last + 1)), all = parseFloat(s.replace(/[.,]/g, ''));
    if (sep && seps.length) return parseFloat(s.split(sep === ',' ? '.' : ',').join('').replace(sep, '.'));
    const group = seps.length && /^\d{1,3}([.,]\d{3})+$/.test(s) && new Set(seps).size === 1;
    return group && (seps.length > 1 || k === 'steps' || k === 'kcal' && all < 5000) ? all : dec;
  }
  /* ¿coma o punto decimal? Lo dicen los valores que no admiten dos lecturas, como 82,4 o 1.234,5 */
  function healthSep(vals) {
    for (const v of vals) { const s = v.replace(/[^\d.,]/g, ''), m = s.match(/^\d+(?:([.,])\d{3})*(?:([.,])(\d+))?$/); if (m && m[2] && m[1] !== m[2] && (m[1] || m[3].length !== 3 || /^0|^\d{4}/.test(s))) return m[2]; }
    return '';
  }
  /* por si el iPhone escribe la fecha corta de aquí (29/12/26, 7:05) en vez de la completa */
  const healthDate = s => { const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:\D+(\d{1,2}):(\d\d))?/); return m ? new Date(m[3].length < 4 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime() : parseDate(s); };
  const isHealth = t => /^\s*magnesia-salud\b/.test(t || '');
  /* el atajo nuevo copia listas (fechas, valores…) por tipo de dato; se emparejan aquí en líneas sueltas */
  function healthLines(text) {
    const out = ['magnesia-salud 1'], tail = [], B = {}; let k = '', p = '';
    text.split(/\r?\n/).slice(1).forEach(l => { const s = l.trim(); if (s[0] === '=') { k = s.slice(1); B[k] = {}; p = ''; } else if (/^:[a-z]$/.test(s)) B[k] && (B[k][p = s[1]] = []); else if (s === 'fin') out.fin = true; else if (s && k && p) B[k][p].push(s); });
    Object.entries(B).forEach(([k, { d = [], e = [], v = [], u = [] }]) => {
      if (k === 'sleep' ? d.length !== e.length || d.length !== v.length : d.length !== v.length) return tail.push([k, d.length + ' fechas', v.length + ' valores', (d[0] || '') + ' ' + (v[0] || '')].join('\t'));
      /* un total por día: si llegan varios, el iPhone no los ha agrupado y sumarlos contaría dos veces reloj y teléfono */
      if ((k === 'steps' || k === 'kcal') && new Set(d.map(x => dayKey(healthDate(x)))).size < d.length) return tail.push([k, 'sin agrupar', d.length + ' valores'].join('\t'));
      d.forEach((x, i) => out.push([k, x, k === 'sleep' ? e[i] : v[i], k === 'sleep' ? v[i] : u[i] || u[0] || ''].join('\t')));
    });
    return { text: [...out, ...tail].join('\n'), fin: !!out.fin };
  }
  function parseHealth(text) {
    if (!isHealth(text)) throw new Error('Ese texto no viene del atajo de Salud.');
    let fin = true; if (/^\s*magnesia-salud 2/.test(text)) ({ text, fin } = healthLines(text.trim()));
    const days = {}, nights = [], bad = [], lines = text.split(/\r?\n/).slice(1), sep = healthSep(lines.map(l => l.split('\t')).filter(c => HLIM[c[0].trim()]).map(c => c[2] || '')); const put = (d, k, v) => { (days[d] = days[d] || {})[k] = v; };
    lines.forEach(l => {
      const c = l.split('\t'), k = c[0].trim(); if (!k || k === 'fin') return;
      if (k === 'sleep') { const a = healthDate((c[1] || '').trim()), b = healthDate((c[2] || '').trim()); if (!(b > a) || b - a > DAY) { bad.push(l); return; } nights.push([a, b, c[3] || '']); return; }
      const t = healthDate((c[1] || '').trim()), u = (c[3] || '').trim().toLowerCase(); let v = HLIM[k] ? healthNum(k, c[2] || '', sep) : NaN;
      if (k === 'kg') v = /^(lb|libra)/.test(u) ? v * LB : /^st/.test(u) ? v * 14 * LB : /^g/.test(u) ? v / 1000 : v;
      if (k === 'fat' && v > 0 && v < 1) v *= 100; if (k === 'kcal' && /^kj/.test(u)) v /= 4.184;
      if (!isFinite(t) || !(v >= HLIM[k]?.[0] && v <= HLIM[k][1])) { if (HLIM[k] && (c[2] || '').trim() || !HLIM[k]) bad.push(l); return; }
      if (v > 0) put(dayKey(t), k, round(v, k === 'km' ? .01 : k === 'kg' || k === 'fat' ? .1 : 1));
    });
    /* sueño: se descarta despierto y «en la cama», y los tramos del reloj y del iPhone que se pisan cuentan una vez */
    const awake = /vigilia|awake|despiert/i, bed = /cama|in ?bed/i, asleep = nights.filter(n => !awake.test(n[2]) && !bed.test(n[2])), has = new Set(asleep.map(n => nightOf(n[1]))), use = [...asleep, ...nights.filter(n => bed.test(n[2]) && !has.has(nightOf(n[1])))].sort((a, b) => a[0] - b[0]);
    const sum = {}; let end = 0; use.forEach(([a, b]) => { const from = Math.max(a, end); if (b > from) { const d = nightOf(b); sum[d] = (sum[d] || 0) + b - from; end = b; } });
    Object.entries(sum).forEach(([d, ms]) => put(d, 'sleep', Math.round(ms / 6e4)));
    return { days, bad, fin };
  }
  /* la noche cuenta para el día en que te despiertas */
  const nightOf = t => dayKey(t + 6 * 36e5);
  function mergeHealth(st, days, now = Date.now()) {
    st.health = { ...(st.health || {}) }; const n = {};
    Object.entries(days).forEach(([d, o]) => {
      const h = { ...(st.health[d] || {}) }, t = parseDate(d) + 12 * 36e5;
      /* el primer día de la ventana puede venir cortado: en lo que se suma, gana el valor mayor */
      ['kcal', 'steps', 'km', 'sleep'].forEach(k => { if (o[k] > 0) { h[k] = Math.max(o[k], h[k] || 0); n[k] = (n[k] || 0) + 1; } });
      if (o.hr > 0) { h.hr = o.hr; n.hr = (n.hr || 0) + 1; }
      if (Object.keys(h).length) st.health[d] = h;
      const b = ['kg', 'fat'].filter(k => o[k] > 0); if (!b.length) return;
      let m = st.measures.find(x => dayKey(x.date) === d); if (!m) st.measures.push(m = { id: uid(), date: t, auto: {} });
      /* lo que apuntaste tú a mano no se toca */
      b.forEach(k => { if (!(m[k] > 0) || m.auto && m.auto[k]) { m[k] = o[k]; m.auto = { ...m.auto, [k]: 1 }; } n[k] = (n[k] || 0) + 1; });
    });
    if (Object.keys(n).length) st.healthAt = now; return n;
  }
  const q = v => /[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
  /* Evita que una hoja de cálculo ejecute como fórmula un texto escrito por el usuario */
  const txt = v => q(/^[=+\-@]/.test(v || '') ? "'" + v : v);
  function toCSV(st) {
    const iso = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${dayKey(t)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
    const T = { w: 'warmup', d: 'dropset', f: 'failure' };
    const L = ['title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe'];
    sorted(st).forEach(w => w.items.forEach(it => it.sets.filter(s => s.done).forEach((s, i) => L.push([txt(w.title), iso(w.start), iso(w.end || w.start), txt(w.notes),
      txt(getEx(st, it.ex).name), it.ss ? it.ss - 1 : '', txt(it.note), i, T[s.t] || 'normal', s.kg, s.reps, s.km, s.sec, s.rpe].map((v, j) => [0, 3, 4, 6].includes(j) ? v : q(v)).join(',')))));
    return L.join('\n');
  }

  /* ---------- entrenador ---------- */
  /* Candidatos por patrón, en orden de preferencia; el equipo disponible decide cuál se elige */
  const SLOTS = {
    empujeH: ['press_banca', 'press_banca_manc', 'press_pecho_maq', 'press_suelo', 'flexion_banda', 'flexion'],
    empujeInc: ['press_inclinado_manc', 'press_inclinado_smith', 'press_pecho_inc_maq', 'press_suelo', 'flexion_inclinada'],
    apertura: ['cruce_polea', 'apertura_maq', 'apertura_manc', 'flexion_inclinada'],
    empujeV: ['press_hombro_manc', 'press_militar', 'press_hombro_maq', 'press_banda', 'flexion_pica'],
    lateral: ['lateral_manc', 'lateral_polea', 'lateral_banda', 'flexion_pica'],
    posterior: ['posterior_maq', 'face_pull', 'posterior_manc', 'aparta_banda', 'superman'],
    traccionV: ['jalon', 'dominada', 'jalon_banda', 'remo_manc', 'remo_invertido'],
    traccionH: ['remo_polea', 'remo_barra', 'remo_manc', 'remo_banda', 'remo_invertido'],
    traccionH2: ['remo_maq', 'remo_pecho_apoyado', 'remo_banda', 'remo_invertido'],
    curl: ['curl_ez', 'curl_manc', 'curl_banda', 'dominada_supina'],
    curl2: ['curl_martillo', 'curl_martillo_polea', 'curl_banda', 'dominada_supina'],
    triceps: ['ext_triceps_cuerda', 'press_frances_manc', 'ext_triceps_banda', 'flexion_diamante'],
    triceps2: ['ext_triceps_cabeza', 'ext_triceps_manc', 'ext_triceps_banda', 'fondos_banco'],
    sentadilla: ['sentadilla', 'sentadilla_goblet', 'sentadilla_banda', 'sentadilla_corporal'],
    pierna2: ['prensa', 'bulgara', 'bulgara_corporal'],
    zancada: ['bulgara', 'zancada_manc', 'zancada_corporal'],
    extRodilla: ['ext_cuadriceps', 'zancada_manc', 'sentadilla_pared'],
    bisagra: ['rumano', 'rumano_manc', 'bisagra_banda', 'superman'],
    femoral: ['curl_femoral_sentado', 'curl_femoral_tumbado', 'curl_femoral_manc', 'curl_femoral_desliz'],
    puente: ['hip_thrust', 'hip_thrust_manc', 'puente_banda', 'puente_gluteo'],
    gemelo: ['gemelo_pie', 'gemelo_manc', 'gemelo_corporal'],
    abdomen: ['crunch_polea', 'elev_piernas_suelo', 'plancha'],
    cardio: ['cinta', 'comba', 'hiit']
  };
  const DAYS = {
    fa: ['Cuerpo completo A', 'sentadilla empujeH traccionH lateral femoral curl triceps abdomen'],
    fb: ['Cuerpo completo B', 'bisagra empujeV traccionV pierna2 apertura curl2 gemelo abdomen'],
    fc: ['Cuerpo completo C', 'pierna2 empujeInc traccionH2 puente lateral triceps2 posterior gemelo'],
    ua: ['Torso A', 'empujeH traccionH empujeV traccionV lateral curl triceps posterior'],
    ub: ['Torso B', 'traccionV empujeInc traccionH2 apertura lateral curl2 triceps2 posterior'],
    la: ['Pierna A', 'sentadilla bisagra extRodilla femoral gemelo abdomen puente'],
    lb: ['Pierna B', 'puente pierna2 femoral zancada gemelo abdomen extRodilla'],
    pa: ['Empuje', 'empujeH empujeV empujeInc lateral triceps apertura triceps2'],
    ta: ['Tracción', 'traccionV traccionH posterior curl traccionH2 curl2'],
    pb: ['Empuje B', 'empujeInc empujeV apertura lateral triceps2 empujeH triceps'],
    tb: ['Tracción B', 'traccionH traccionV traccionH2 posterior curl2 curl']
  };
  const SPLITS = { 2: ['fa', 'fb'], 3: ['fa', 'fb', 'fc'], 4: ['ua', 'la', 'ub', 'lb'], 5: ['ua', 'la', 'pa', 'ta', 'lb'], 6: ['pa', 'ta', 'la', 'pb', 'tb', 'lb'] };
  const FOCUS = { pecho: ['apertura', 'empujeInc'], dorsal: ['traccionV', 'traccionH2'], hombro: ['lateral', 'posterior'], biceps: ['curl', 'curl2'], triceps: ['triceps', 'triceps2'], cuadriceps: ['extRodilla', 'pierna2'], isquios: ['femoral', 'bisagra'], gluteo: ['puente', 'zancada'], abdomen: ['abdomen'] };
  const GEAR = { gym: null, mancuernas: ['mancuerna', 'corporal', 'banda'], bandas: ['banda', 'corporal'], corporal: ['corporal'] };
  const COMPOUND = ['empujeH', 'empujeInc', 'empujeV', 'traccionV', 'traccionH', 'traccionH2', 'sentadilla', 'pierna2', 'bisagra', 'puente', 'zancada'];
  function program(a) {
    const gear = GEAR[a.gear], ok = id => !gear || gear.includes(BY_ID[id].eq) || (a.gear === 'mancuernas' && id === 'comba');
    const rx = { fuerza: { c: [3, 6, 180], i: [8, 12, 90] }, musculo: { c: [6, 10, 150], i: [10, 15, 75] }, salud: { c: [8, 12, 90], i: [12, 15, 60] } }[a.goal];
    const setN = { nuevo: 2, medio: 3, avanzado: 4 }[a.level];
    const budget = a.min * 60 - 300 - (a.cardio ? 600 : 0);
    return SPLITS[a.days].map(code => {
      const [name, list] = DAYS[code]; let slots = list.split(' ');
      const f = (FOCUS[a.focus] || []).find(x => (code[0] === 'f') || (DAYS[code][1].includes(x)));
      if (f) { slots = slots.filter(x => x !== f); slots.splice(Math.min(2, slots.length), 0, f); }
      const items = [], used = new Set(); let t = 0;
      for (const s of slots) {
        const id = SLOTS[s].find(x => ok(x) && !used.has(x)); if (!id) continue;
        const ex = BY_ID[id], comp = COMPOUND.includes(s), [rmin, rmax, rest] = comp ? rx.c : rx.i;
        const n = Math.max(2, setN + (comp && a.level !== 'nuevo' && a.goal === 'fuerza' ? 1 : 0) + (s === f ? 1 : 0) - (!comp && a.level === 'avanzado' ? 1 : 0));
        const cost = n * (45 + rest) + 45; if (items.length >= 3 && t + cost > budget) continue;
        used.add(id); t += cost;
        const timed = has.sec(ex.type), bodyOnly = ex.type === 'r';
        items.push({ id: uid(), ex: id, rest, note: '', ss: null, rmin: timed ? '' : bodyOnly ? Math.max(8, rmin) : rmin, rmax: timed ? '' : bodyOnly ? 20 : rmax,
          sets: Array.from({ length: n }, () => ({ t: 'n', kg: '', reps: '', sec: timed ? 40 : '', km: '' })) });
      }
      if (a.cardio) { const id = SLOTS.cardio.find(ok) || 'comba'; items.push({ id: uid(), ex: id, rest: 0, note: '', ss: null, rmin: '', rmax: '', sets: [{ t: 'n', kg: '', reps: '', sec: 600, km: '' }] }); }
      return { id: uid(), name, folderId: null, notes: '', items };
    });
  }

  const api = { DAY, LB, uid, round, norm, defaults, BY_ID, getEx, allEx, has, alternatives, e1rm, bodyweight, setVolume, setHasData, workoutStats, sorted, exHistory, sessionBest, METRICS, metricsFor,
    records, repRecords, prsOf, prevSets, matchPrev, increment, suggest, plates, warmup, dayStart, addDays, weekStart, dayKey, streak, restDays, muscleSets, recovery, nextRoutine, weekly, report,
    startFrom, goalOf, mergeRoutines, asRoutineItems, routineChanged, estimate, parseCSV, parseDate, importCSV, isMeasures, importMeasures, isHealth, parseHealth, mergeHealth, toCSV, program };
  if (typeof module !== 'undefined') module.exports = api; else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
