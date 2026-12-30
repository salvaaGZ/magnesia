/* Pantallas y acciones de MAGNA */
(async function () {
  const C = window.CORE, D = window.DATA, X = window.UI;
  const { esc, nf, U, icon, sheet, closeSheet, toast, ask } = X;
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  let S = C.defaults(), photos = [], draft = null, ui = { range: '3m', metric: 'dur', exRange: '3m', exTab: 'stats', prog: 'resumen', mRange: 'semana', rep: null, lib: { q: '', m: '', eq: '' }, cal: Date.now(), hist: 20, cmp: [] };

  /* ---------- estado ---------- */
  let saveT;
  const LS = 'magnesia.active';
  function persistActive() { try { S.active ? localStorage.setItem(LS, JSON.stringify(S.active)) : localStorage.removeItem(LS); } catch (e) { } }
  async function flush() { clearTimeout(saveT); saveT = null; try { await X.DB.put(S); bc && bc.postMessage('saved'); } catch (e) { toast('No se pudo guardar. Exporta una copia desde Ajustes.'); } }
  function save() { persistActive(); clearTimeout(saveT); saveT = setTimeout(flush, 250); }
  function migrate(s) { const d = C.defaults(); return { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } }; }
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('magnesia') : null;
  if (bc) bc.onmessage = async () => { if (saveT || draft) return; S = migrate(await X.DB.get()); U.s = S.settings; render(true); };
  try {
    await X.DB.open(); const got = await X.DB.get(); if (got) S = migrate(got);
    photos = await X.DB.photos();
    const a = localStorage.getItem(LS); if (a) S.active = JSON.parse(a); else S.active = null;
  } catch (e) { toast('Este navegador no permite guardar datos aquí.'); }
  U.s = S.settings;
  const theme = () => { document.documentElement.dataset.theme = S.settings.theme === 'light' ? 'light' : 'dark'; $('meta[name=theme-color]').content = S.settings.theme === 'light' ? '#ffffff' : '#000000'; };
  theme();
  addEventListener('pagehide', () => { if (saveT) flush(); });

  const ex = id => C.getEx(S, id), mus = m => D.MUSCLES[m] || m;
  const go = h => { if (location.hash === h) render(); else location.hash = h; };
  const RANGES = { '30d': ['30 días', 5, 30], '3m': ['3 meses', 13, 91], '1a': ['1 año', 52, 365], todo: ['Todo', 0, 0] };
  const chips = (key, opts, val) => `<div class="chips">${opts.map(([v, l]) => `<button class="chip" data-a="set" data-k="${key}" data-v="${esc(v)}" aria-pressed="${v === val}">${esc(l)}</button>`).join('')}</div>`;
  const stat = (v, l) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
  const opts = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${esc(k)}" ${String(v) === k ? 'selected' : ''}>${esc(l)}</option>`).join('');
  /* ---------- la figura: qué músculos enciende cada cosa y desde qué lado se ve ---------- */
  const LADO = { f: ['pecho', 'hombro', 'biceps', 'abdomen', 'antebrazo', 'cuello'], b: ['dorsal', 'espalda', 'trapecio', 'lumbar', 'triceps'], pf: ['cuadriceps', 'aductor', 'abductor'], pb: ['isquios', 'gluteo', 'gemelo'] };
  function vista(sets) { const t = k => LADO[k].reduce((a, m) => a + (sets[m] || 0), 0); return t('pf') + t('pb') > t('f') + t('b') ? (t('pf') >= t('pb') * .6 ? 'pf' : 'pb') : t('f') >= t('b') * .8 ? 'f' : 'b'; }
  function luz(sets) { const mx = Math.max(1, ...Object.entries(sets).filter(([m]) => m !== 'cuerpo' && m !== 'cardio').map(x => x[1])); return m => { const v = (sets[m] || 0) / mx; return v ? v > .7 ? 4 : v > .4 ? 3 : v > .18 ? 2 : 1 : sets.cuerpo ? 1 : 0; }; }
  function setsOf(items) { const o = {}; items.forEach(i => { const e = ex(i.ex), n = i.sets.filter(s => s.t !== 'w').length; o[e.m] = (o[e.m] || 0) + n; e.s.forEach(m => o[m] = (o[m] || 0) + n / 2); }); return o; }
  const long = n => String(n).length > 14 ? 'long' : '';
  /* cuerpo de letra para que el título llene el ancho sin partirse mal */
  function fit(t, max = 66, w = 342) { const words = String(t).split(/\s+/), one = w / (t.length * .67 || 1), wd = w / (Math.max(...words.map(x => x.length), 1) * .67); return Math.round(one >= 44 ? Math.min(max, one) : Math.max(24, Math.min(t.length > 30 ? 34 : t.length > 20 ? 42 : 50, wd))); }
  /* «Press de banca (barra)»: lo del paréntesis va debajo, en pequeño */
  const parts = n => { const m = /^(.+?)\s*\(([^()]+)\)$/.exec(n); return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [n, '']; };
  const facts = l => `<div class="facts">${l.map(([v, t]) => `<span><b>${esc(v)}</b>${esc(t)}</span>`).join('')}</div>`;
  /* botón grande de abajo; en ordenador sale junto al título */
  let slab = '';
  const btnHTML = (cls, [label, ic, attrs]) => `<${/^href/.test(attrs) ? 'a' : 'button'} class="${cls}" ${attrs}><span>${esc(label)}</span>${icon(ic, ic === 'play' ? 'fill' : '')}</${/^href/.test(attrs) ? 'a' : 'button'}>`;
  const setSlab = b => { slab = btnHTML('slab', b); return btnHTML('btn cta', b); };
  const stage = (cls, { sets = {}, v, top = '', tags = '', title, sub = '', cta = '' }) => `<section class="stage ${cls}">${X.figura(luz(sets), v || vista(sets))}<div class="st">${top}</div>${tags}<div class="sb"><h1 style="--fs:${fit(title)}">${esc(title)}</h1>${sub}${cta}</div></section>`;
  const backTo = (h, l) => `<a class="ghost" href="${h}">${icon('back')}${l}</a>`;
  const empty = (h, p, b = '') => `<div class="empty"><h2>${h}</h2><p>${p}</p>${b}</div>`;

  /* ---------- hoy ---------- */
  function workoutRow(w) {
    const s = C.workoutStats(S, w), names = [...new Set(w.items.map(i => ex(i.ex).name))].join(', '), pr = (w.prs || []).length;
    return `<a class="item" href="#/historial/${esc(w.id)}"><span class="date">${new Date(w.start).getDate()}<small>${X.date(w.start, { month: 'short' })}</small></span><div class="grow"><h3>${esc(w.title)}</h3><small>${X.dur(s.dur)} · ${nf(U.w(s.vol), 0)} ${S.settings.unit} · ${s.sets} ${s.sets === 1 ? 'serie' : 'series'}</small><small class="clip">${esc(names)}</small></div>${pr ? `<span class="pr">${pr} ${pr > 1 ? 'récords' : 'récord'}</span>` : ''}</a>`;
  }
  /* ---------- panel de hoy: cada cifra con sus últimos 7 días ---------- */
  function dash() {
    const today = C.dayStart(Date.now()), days = [6, 5, 4, 3, 2, 1, 0].map(i => C.addDays(today, -i)), H = S.health || {}, any = Object.keys(H).length, a = S.active, fresh = NAT || S.healthAt >= today;
    const time = {}, vol = {}; S.workouts.filter(w => w.start >= days[0]).forEach(w => { const k = C.dayKey(w.start), s = C.workoutStats(S, w); time[k] = (time[k] || 0) + s.dur; vol[k] = (vol[k] || 0) + s.vol; });
    if (a && a.start >= today) { const k = C.dayKey(today); time[k] = (time[k] || 0) + (Date.now() - a.start) / 1000; vol[k] = (vol[k] || 0) + C.workoutStats(S, a).vol; }
    const tile = (k, ic, name, get, fmt, unit, foot) => {
      const v = days.map(t => get(C.dayKey(t)) || 0), mx = Math.max(...v), past = v.slice(0, 6).filter(x => x > 0), avg = past.length ? past.reduce((x, y) => x + y, 0) / past.length : 0, known = foot || mx && (fresh || v[6] > 0);
      const val = known ? fmt(v[6]) : '–', note = foot ? foot(v) : !known ? 'Sin datos de hoy' : avg ? `Media ${fmt(avg)}` : 'Primer día';
      return `<button class="dt" data-a="dash" data-k="${k}" aria-label="${esc(`${name}: ${val} ${unit}. ${note}`)}"><span class="dl">${icon(ic)}${name}</span><b>${esc(val)}${unit && known ? `<i>${esc(unit)}</i>` : ''}</b><span class="dm">${v.map((x, i) => `<i class="${i === 6 ? 'on' : ''}" style="height:${mx ? Math.max(8, Math.round(x / mx * 100)) : 8}%"></i>`).join('')}</span><small>${esc(note)}</small></button>`;
    };
    const he = k => d => (H[d] || {})[k], sum = v => v.reduce((x, y) => x + y, 0), show = k => NAT && any || hList(k).length;
    const t = [show('steps') && tile('steps', 'shoe', 'Pasos hoy', he('steps'), v => nf(v, 0), ''), show('kcal') && tile('kcal', 'flame', 'Calorías hoy', he('kcal'), v => nf(v, 0), 'kcal'), show('km') && tile('km', 'pin', 'Distancia hoy', he('km'), v => nf(U.d(v), 2), S.settings.dist),
      tile('time', 'timer', 'Entrenado hoy', d => time[d], v => X.dur(v), '', v => `7 días: ${X.dur(sum(v)).replace(/(h \d+) min$/, '$1')}`), !any && tile('vol', 'plate', 'Levantado hoy', d => vol[d], v => nf(U.w(v), 0), S.settings.unit, v => `${nf(U.w(sum(v)), 0)} ${S.settings.unit} en 7 días`)].filter(Boolean);
    const last = (k, max) => { const l = hList(k), x = l[l.length - 1]; return x && x.t >= C.addDays(today, -max) ? x : null; }, when = x => x.t >= today ? 'hoy' : X.date(x.t, { day: 'numeric', month: 'short' });
    const sl = last('sleep', 1), hr = last('hr', 2), kg = last('kg', 60), old = kg && hList('kg').filter(x => x.t <= kg.t - 21 * C.DAY && x.t >= kg.t - 60 * C.DAY).pop(), dk = old ? U.w(kg.v) - U.w(old.v) : 0;
    const more = [sl && ['sleep', X.dur(sl.v * 60), sl.t >= today ? 'Sueño, anoche' : 'Sueño, ' + when(sl)], hr && ['hr', HE.hr[2](hr.v), 'Pulso en reposo, ' + when(hr)], kg && ['kg', HE.kg[2](kg.v), old ? `Peso, ${Math.abs(dk) < .1 ? 'igual' : (dk > 0 ? '+' : '−') + nf(Math.abs(dk), 1)} desde el ${X.date(old.t, { day: 'numeric', month: 'short' })}` : 'Peso, ' + when(kg)]].filter(Boolean);
    return `<section class="dash" aria-label="Tu día"><div class="dg">${t.join('')}</div>${more.length ? `<div class="dx">${more.map(([k, v, l]) => `<button data-a="dash" data-k="${k}"><b>${esc(v)}</b><small>${esc(l)}</small></button>`).join('')}</div>` : ''}${any ? '' : `<button class="link" data-a="dash" data-k="salud">Ver también pasos, calorías y distancia</button>`}</section>`;
  }
  const recLevel = v => v >= 85 ? 0 : v >= 65 ? 1 : v >= 45 ? 2 : v >= 25 ? 3 : 4;
  let seen = '';
  function vToday() {
    const gear = `<a class="ghost" href="#/ajustes" aria-label="Ajustes">${icon('gear')}</a>`;
    if (!S.workouts.length && !S.routines.length && !S.active) return stage('hoy', { v: 'b', sets: { dorsal: 4, espalda: 4, trapecio: 3, hombro: 3 }, top: `<b class="row" style="gap:10px;font-size:17px;margin:0">${X.logo()}MAGNA</b>${gear}`, title: 'Entrena lo que toca', sub: '<p class="sub">Tu cuerpo te dice qué está listo. MAGNA te lo enseña.</p>', cta: setSlab(['Traer mi historial', 'next', 'data-a="importFile"']) })
      + (matchMedia('(pointer: coarse)').matches && !X.installed() && location.protocol.startsWith('http') ? `<section style="margin-bottom:28px"><h2 style="margin-bottom:6px">Ponla en tu pantalla de inicio</h2><p>${X.iOS ? 'En Safari, toca Compartir y luego «Añadir a pantalla de inicio».' : 'En Chrome, abre el menú ⋮ y toca «Añadir a pantalla de inicio» o «Instalar».'} Hazlo antes de apuntar nada${X.iOS ? ': en iPhone, lo que guardes aquí no pasa a la app instalada' : ''}.</p></section>` : '')
      + `<section><p class="mute" style="margin-bottom:10px">Si vienes de Hevy o Strong, trae tu historial en un minuto: elige el archivo de entrenamientos y, si quieres, el de medidas a la vez. También vale una copia de MAGNA. Todo se guarda en este dispositivo, sin cuenta.</p>${[['href="#/entrenador"', 'Crear un programa', 'Responde unas preguntas y recibe rutinas con progresión'], ['data-a="startEmpty"', 'Entrenar ahora', 'Empieza vacío y añade ejercicios sobre la marcha'], ['data-a="demo"', 'Ver con datos de ejemplo', 'Cuatro meses de entrenos inventados para curiosear']].map(([at, h, t]) => { const g = at[0] === 'h' ? 'a' : 'button'; return `<${g} class="item" ${at}><div class="grow"><h3>${h}</h3><small>${t}</small></div>${icon('next')}</${g}>`; }).join('')}</section>`;
    const ws = C.weekStart(Date.now()), by = {}, today = C.dayKey(Date.now()); C.sorted(S).forEach(w => by[C.dayKey(w.start)] ??= w);
    const n = S.workouts.filter(w => w.start >= ws).length, st = C.streak(S), nx = C.nextRoutine(S), rest = C.restDays(S), a = S.active;
    const days = 'LMXJVSD'.split('').map((l, i) => { const t = C.addDays(ws, i), k = C.dayKey(t); return `<div class="day ${k === today ? 'today' : ''}">${l}${by[k] ? `<a href="#/historial/${esc(by[k].id)}" style="display:contents" aria-label="${esc(by[k].title)}">${X.plate()}</a>` : `<span class="disc">${new Date(t).getDate()}</span>`}</div>`; }).join('');
    const rec = C.recovery(S), tired = Object.entries(rec).filter(([, v]) => v < 65).sort((x, y) => x[1] - y[1]);
    const items = a ? a.items : nx ? nx.r.items : [], sets = setsOf(items), v = vista(sets), tops = Object.entries(sets).filter(([m]) => LADO[v].includes(m) || (v === 'f' || v === 'b') && m === 'hombro').sort((x, y) => y[1] - x[1]).slice(0, 2);
    const tags = tops.map(([m, q], i) => `<div class="tg ${i ? 'l' : 'r'}">${esc(mus(m))}<i>${nf(q)} ${q === 1 ? 'serie' : 'series'}</i></div>`).join('');
    const as = a && C.workoutStats(S, a), tot = a && a.items.reduce((q, i) => q + i.sets.length, 0);
    const [title, sub, cta] = a ? [a.title || 'Entrenamiento', `En marcha, ${as.sets} de ${tot} series`, ['Seguir entrenando', 'play', 'href="#/entreno"']]
      : nx ? [nx.r.name, `${X.dur(C.estimate(nx.r.items, S))}, ${nx.r.items.length} ejercicios. Recuperado al ${nx.ready} %`, ['Empezar', 'play', `data-a="start" data-id="${esc(nx.r.id)}"`]]
        : ['¿Entrenas hoy?', 'Empieza vacío y guárdalo como rutina después.', ['Empezar', 'play', 'data-a="startEmpty"']];
    const name = String(S.settings.name || (NAT && NAT.nombre) || '').trim().split(/\s+/)[0]; seen = today;
    return stage('hoy', { sets, v, tags, title, top: `<div class="hola"><b>Hola${name ? ', ' + esc(name) : ''}</b><span>${esc((d => d[0].toUpperCase() + d.slice(1))(X.date(Date.now(), { weekday: 'long', day: 'numeric' }).replace(',', '')))}</span></div><div class="row">${gear}</div>`, sub: `<p class="sub">${esc(sub)}</p>`, cta: setSlab(cta) })
    + dash() + `<div class="week">${days}</div><div class="racha"><span>${[n >= S.settings.weekGoal ? `${n} esta semana, objetivo cumplido` : `${n} de ${S.settings.weekGoal} esta semana`, st > 1 ? `${st} semanas seguidas` : '', rest ? `${rest} ${rest === 1 ? 'día' : 'días'} de descanso` : ''].filter(Boolean).join(', ')}</span>${a ? '' : S.routines.length ? '<button class="link" data-a="quick">Elegir otra rutina</button>' : '<a class="link" href="#/rutinas">Crear rutinas</a>'}</div>
    <div class="cols"><section><div class="row between"><h2>Últimos entrenamientos</h2><a href="#/historial" class="link">Ver todos</a></div>${C.sorted(S).slice(0, 4).map(workoutRow).join('') || '<p class="mute">Aquí aparecerán tus sesiones.</p>'}</section>
      <section class="card"><h2>Recuperación</h2><small>${tired.length ? 'Más cargados: ' + tired.slice(0, 3).map(([m, v]) => `${mus(m).toLowerCase()} (${v} %)`).join(', ') + '.' : 'Todos los grupos están descansados.'}</small>
      ${X.body(m => recLevel(rec[m] ?? 100), m => (rec[m] ?? 100) + ' % recuperado')}<div class="legend">Listo <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Cargado</div><small style="display:block;margin-top:14px">Estimación según tus series recientes. Si notas dolor o cansancio, hazle caso a tu cuerpo.</small></section></div>`;
  }

  /* ---------- rutinas ---------- */
  const rCard = r => { const q = setsOf(r.items); return `<article class="rt ${long(r.name)}">${X.figura(luz(q), vista(q))}<a class="t" href="#/rutina/${esc(r.id)}"><h3>${esc(r.name)}</h3><small>${r.items.length} ejercicios, ${X.dur(C.estimate(r.items, S))}<br>${esc([...new Set(r.items.map(i => mus(ex(i.ex).m)))].slice(0, 3).join(', '))}</small></a><div class="row"><button class="btn go sm" data-a="start" data-id="${esc(r.id)}">${icon('play')}Empezar</button><button class="ghost" data-a="rMenu" data-id="${esc(r.id)}" aria-label="Opciones de ${esc(r.name)}">${icon('dots')}</button></div></article>`; };
  function vRoutines() {
    const loose = S.routines.filter(r => !S.folders.some(f => f.id === r.folderId));
    return `<div class="head"><div><h1>Rutinas</h1><small>${S.routines.length} ${S.routines.length === 1 ? 'rutina' : 'rutinas'}</small></div><button class="btn primary" data-a="newRoutine">${icon('plus')}Nueva rutina</button><button class="btn" data-a="newFolder">${icon('folder')}Nueva carpeta</button></div>
    <div class="stack lg">${S.folders.map(f => { const rs = S.routines.filter(r => r.folderId === f.id); return `<section><div class="row"><button class="ghost" style="margin-left:-12px" data-a="fold" data-id="${esc(f.id)}" aria-expanded="${!f.closed}" aria-label="Plegar o desplegar">${icon(f.closed ? 'next' : 'down')}</button><h2 class="grow">${esc(f.name)} <span class="mute">${rs.length}</span></h2><button class="ghost" data-a="fMenu" data-id="${esc(f.id)}" aria-label="Opciones de la carpeta">${icon('dots')}</button></div>${f.closed ? '' : rs.length ? `<div class="rgrid">${rs.map(rCard).join('')}</div>` : '<p class="mute">Carpeta vacía.</p>'}</section>`; }).join('')}
    ${loose.length ? `<section>${S.folders.length ? '<h2>Sin carpeta</h2>' : ''}<div class="rgrid">${loose.map(rCard).join('')}</div></section>` : ''}
    ${S.routines.length ? '' : empty('Aún no hay rutinas', 'Crea una a mano o deja que el entrenador te prepare un programa.', '<a class="btn primary" href="#/entrenador">Crear un programa</a>')}
    <div class="row wrap"><a class="btn" href="#/entrenador">${icon('coach')}Entrenador</a><button class="btn" data-a="importFile">Traer rutinas de un archivo</button><button class="btn" data-a="importCode">Importar rutina compartida</button>${S.workouts.length ? '<button class="btn" data-a="fromHistory">Crear rutinas desde mi historial</button>' : ''}</div></div>`;
  }
  const goalText = g => !g ? '' : g[0] === g[1] ? String(g[0]) : g.join('–');
  const target = it => { const e = ex(it.ex), n = it.sets.length, gs = C.has.reps(e.type) ? it.sets.filter(s => s.t !== 'w').map(s => goalText(C.goalOf(it, s))).filter(Boolean) : []; return `${n} ${n === 1 ? 'serie' : 'series'}${gs.length ? ` de ${new Set(gs).size > 1 ? gs.join(', ') : gs[0]} reps` : C.has.sec(e.type) && it.sets[0]?.sec ? ` de ${X.clock(it.sets[0].sec)}` : ''}${it.rest ? ` · descanso ${X.clock(it.rest)}` : ' · sin descanso'}`; };
  /* notas de la rutina: los enlaces a vídeos se pueden tocar */
  const LINK = /https:\/\/[^\s<>"']+/g, video = t => (String(t || '').match(LINK) || [])[0];
  const noteHTML = t => { const v = video(t), s = String(t || '').replace(LINK, '').trim(); return (s ? `<p class="rnote">${esc(s)}</p>` : '') + (v ? videoLink(v) : ''); };
  const videoLink = v => `<a class="link rvid" href="${esc(v)}" target="_blank" rel="noopener noreferrer">Ver vídeo</a>`;
  const nextSets = i => { const t = ex(i.ex).type, l = i.sets.filter(s => C.setHasData(t, s)).map(s => X.fmtSet(t, s)); return !l.length ? '' : new Set(l).size === 1 ? l[0] : l.map(s => s.replace(' ' + S.settings.unit, '')).join(', '); };
  function vRoutine(id) {
    const r = S.routines.find(x => x.id === id); if (!r) return empty('Rutina no encontrada', 'Puede que la hayas borrado.');
    const done = C.sorted(S).filter(w => w.routineId === id), sets = setsOf(r.items), plan = C.startFrom(S, r).items;
    return `${stage('det', { sets, title: r.name, top: backTo('#/rutinas', 'Rutinas') + `<div class="row"><a class="ghost" href="#/rutina/${esc(id)}/editar">Editar</a><button class="ghost" data-a="rMenu" data-id="${esc(id)}" aria-label="Más opciones">${icon('dots')}</button></div>`, sub: (r.notes ? `<p class="note">${esc(r.notes)}</p>` : '') + facts([[X.dur(C.estimate(r.items, S)), 'duración'], [r.items.reduce((a, i) => a + i.sets.length, 0), 'series'], [done.length, done.length === 1 ? 'vez hecha' : 'veces hecha']]), cta: setSlab(['Empezar', 'play', `data-a="start" data-id="${esc(id)}"`]) })}
    <div class="cols"><section class="card">${r.items.map((it, k) => { const s = nextSets(plan[k]); return `<div class="item ${it.note ? 'top' : ''}">${X.exThumb(ex(it.ex))}<div class="grow">${it.ss ? `<span class="tag" style="display:inline-block;margin-bottom:4px">Superserie ${ssName(it.ss)}</span>` : ''}<h3><a href="#/ejercicio/${esc(it.ex)}" style="text-decoration:none">${esc(ex(it.ex).name)}</a></h3><small>${esc(target(it))}</small>${s ? `<small>Próxima vez: <b>${esc(s)}</b></small>` : ''}${noteHTML(it.note)}</div></div>`; }).join('') || '<p class="mute">Añade ejercicios desde Editar.</p>'}</section>
    <div class="stack"><section class="card"><h2>Músculos que trabaja</h2>${setsBody(sets, [0, 2, 4, 7])}</section>${done.length > 1 ? `<section class="card"><h2>Volumen por sesión</h2>${X.chart('line', done.slice(0, 20).reverse().map(w => ({ t: w.start, v: U.w(C.workoutStats(S, w).vol) })), v => `${nf(v, 0)} ${S.settings.unit}`, 'Volumen por sesión')}</section>` : ''}</div></div>`;
  }
  const setsBody = (sets, cuts) => X.body(m => { const v = sets[m] || 0; return v <= 0 ? 0 : v < cuts[1] ? 1 : v < cuts[2] ? 2 : v < cuts[3] ? 3 : 4; }, m => nf(sets[m] || 0) + ' series') + `<div class="legend">Menos <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Más series</div>`;

  /* ---------- editor de series (en vivo, rutina e historial) ---------- */
  const ssColor = n => ['#E01B1B', '#A8A29E', '#FF9089', '#6F6661', '#FFFFFF'][(n - 1) % 5], ssName = n => String.fromCharCode(64 + +n);
  const cur = () => draft ? draft.obj : S.active;
  const mode = () => draft ? draft.mode : 'live';
  const touched = () => { if (!draft) save(); };
  function setCols(t) {
    const c = [];
    if (C.has.kg(t)) c.push(['kg', t === 'bw' ? '+' + S.settings.unit : t === 'as' ? '−' + S.settings.unit : S.settings.unit]);
    if (C.has.km(t)) c.push(['km', S.settings.dist]); if (C.has.reps(t)) c.push(['reps', 'reps']); if (C.has.sec(t)) c.push(['sec', 'min:s']);
    return c;
  }
  const val = (k, v) => v === '' || v == null ? '' : k === 'kg' ? U.show(U.w(v)) : k === 'km' ? U.show(U.d(v)) : k === 'sec' ? X.clock(v) : U.show(v);
  function itemHTML(it, i, all) {
    const e = ex(it.ex), m = mode(), live = m !== 'routine', cols = setCols(e.type), rpe = S.settings.rpe && live && e.type !== 'dt';
    const occ = all.slice(0, i).filter(x => x.ex === it.ex).length, prev = m === 'live' ? C.prevSets(S, it.ex, cur().routineId, occ) : [];
    const sug = m === 'live' && S.settings.suggest ? C.suggest(S, it, cur().routineId, occ) : null; let n = 0;
    const nextSet = m === 'live' && it.sets.find(s => !s.done), showBar = nextSet && e.eq === 'barra' && +nextSet.kg > 0;
    const rows = it.sets.map((s, j) => {
      const label = s.t === 'w' ? 'C' : s.t === 'd' ? 'D' : s.t === 'f' ? 'F' : ++n, p = m === 'live' ? C.matchPrev(prev, it.sets, j) : null, at = `data-i="${i}" data-j="${j}"`;
      return `<tr class="${m !== 'live' ? '' : s.done ? 'ok' : s === nextSet ? 'now' : ''}"><td><button class="ty ${s.t}" data-a="setMenu" ${at} aria-label="Serie ${j + 1}: cambiar tipo">${label}</button></td>
        ${m === 'live' ? `<td><button class="prev" data-a="usePrev" ${at} ${p ? '' : 'disabled'}>${p ? esc(X.fmtSet(e.type, p).replace(' ' + S.settings.unit, '')) + (p.rpe ? `<small> @${esc(U.show(p.rpe))}</small>` : '') : '—'}</button></td>` : ''}
        ${cols.map(([k, l]) => `<td><input data-in="set" data-k="${k}" ${at} value="${esc(val(k, s[k]))}" inputmode="${k === 'sec' ? 'text' : k === 'reps' ? 'numeric' : 'decimal'}" autocomplete="off" aria-label="${esc(l)}, serie ${j + 1}" placeholder="${m === 'routine' && k === 'reps' && goalText(C.goalOf(it, s)) || '–'}"></td>`).join('')}
        ${rpe ? `<td style="width:52px"><input data-in="set" data-k="rpe" ${at} value="${esc(U.show(s.rpe))}" inputmode="decimal" autocomplete="off" aria-label="RPE, serie ${j + 1}" placeholder="–"></td>` : ''}
        <td>${m === 'live' ? `<button class="ck" data-a="check" ${at} aria-pressed="${!!s.done}" aria-label="Completar serie ${j + 1}">${icon('check')}</button>` : `<button class="ghost" data-a="delSet" ${at} aria-label="Quitar serie ${j + 1}">${icon('close')}</button>`}</td></tr>`;
    }).join('');
    return `<section class="card exc ${it.ss ? 'ss' : ''}" style="padding-left:0;padding-right:0;${it.ss ? `--ssc:${ssColor(it.ss)}` : ''}" id="it-${esc(it.id)}">
      <div class="exhead">${X.exThumb(e)}<div class="grow">${it.ss ? `<span class="tag">Superserie ${ssName(it.ss)}</span>` : ''}<h3><a href="#/ejercicio/${esc(it.ex)}" ${draft ? 'data-a="peek" data-id="' + esc(it.ex) + '"' : ''}>${esc(e.name)}</a></h3></div><button class="ghost" data-a="restMenu" data-i="${i}" aria-label="Descanso">${icon('clock')}<small>${it.rest ? X.clock(it.rest) : 'No'}</small></button><button class="ghost" data-a="itMenu" data-i="${i}" aria-label="Opciones del ejercicio">${icon('dots')}</button></div>
      ${S.exNotes[it.ex] ? `<p class="hint">${esc(S.exNotes[it.ex])}</p>` : ''}
      <textarea class="noteline" rows="1" data-in="note" data-i="${i}" placeholder="Añadir nota" aria-label="Nota del ejercicio">${esc(it.note)}</textarea>
      ${m === 'routine' && C.has.reps(e.type) ? `<div class="row" style="margin-bottom:6px"><small>Rango de reps</small><input style="width:62px;min-height:38px;padding:4px;text-align:center" data-in="range" data-k="rmin" data-i="${i}" value="${esc(it.rmin)}" inputmode="numeric" aria-label="Mínimo de repeticiones"><small>a</small><input style="width:62px;min-height:38px;padding:4px;text-align:center" data-in="range" data-k="rmax" data-i="${i}" value="${esc(it.rmax)}" inputmode="numeric" aria-label="Máximo de repeticiones"></div>` : ''}
      ${sug ? `<p class="hint ${sug.kind}"><b>${esc(X.fmtSet(e.type, sug))}</b><small>${esc(sug.why)}</small></p>` : ''}
      ${showBar ? X.barbell(+nextSet.kg, S.settings.bar, S.settings.plates) : ''}
      <table class="sets"><thead><tr><th style="width:52px">Serie</th>${m === 'live' ? '<th>Anterior</th>' : ''}${cols.map(c => `<th>${c[1]}</th>`).join('')}${rpe ? '<th>RPE</th>' : ''}<th style="width:58px"></th></tr></thead><tbody>${rows}</tbody></table>
      <div class="row" style="margin-top:6px"><button class="btn sm grow" data-a="addSet" data-i="${i}">${icon('plus')}Añadir serie</button>${C.has.kg(e.type) && e.type === 'wr' && !it.sets.some(s => s.t === 'w') ? `<button class="btn sm" data-a="warm" data-i="${i}">Calentar</button>` : ''}</div></section>`;
  }
  const itemsHTML = o => o.items.map(itemHTML).join('');
  function vList() {
    const w = S.active; if (!w) return empty('No hay ningún entrenamiento en marcha', 'Empieza desde una rutina o en vacío.', '<button class="btn go" data-a="startEmpty">Entreno vacío</button>');
    const s = C.workoutStats(S, w), tot = w.items.reduce((a, i) => a + i.sets.length, 0);
    return `<div class="head" style="margin-bottom:8px"><div><input class="title" data-in="title" value="${esc(w.title)}" placeholder="Nombre" aria-label="Nombre del entrenamiento"></div><button class="btn" data-a="liveView" data-v="foco">Serie a serie</button><button class="btn" data-a="reorder">Ordenar</button>${endBtn(w, 'go')}</div>
    <div class="livebar"><div class="stats"><div><b data-clock>${X.clock((Date.now() - w.start) / 1000)}</b><span>Tiempo</span></div>${stat(nf(U.w(s.vol), 0) + ' ' + S.settings.unit, 'Volumen')}${stat(`${s.sets}/${tot}`, 'Series')}</div><div class="meter"><i style="width:${tot ? s.sets / tot * 100 : 0}%"></i></div></div>
    <div class="stack">${itemsHTML(w) || empty('Entrenamiento vacío', 'Añade el primer ejercicio para empezar.')}<button class="btn primary wide" data-a="pick">${icon('plus')}Añadir ejercicio</button><button class="btn danger wide" data-a="discard">Cancelar entreno</button></div>`;
  }
  /* ---------- entreno serie a serie ---------- */
  const listMode = () => S.settings.liveView === 'lista';
  const isDone = o => o.sets.length > 0 && o.sets.every(s => s.done);
  /* ejercicio y serie que se están viendo */
  function focus() {
    const l = S.active.items, o = l.find(x => x.id === S.active.at) || l.find(x => !isDone(x)) || l[l.length - 1]; if (!o) return null;
    let j = ui.sel && ui.sel.id === o.id && o.sets[ui.sel.j] ? ui.sel.j : o.sets.findIndex(s => !s.done); if (j < 0) j = o.sets.length - 1;
    return { o, j, i: l.indexOf(o), s: o.sets[j], e: ex(o.ex) };
  }
  const after = i => { const l = S.active.items; return l.slice(i + 1).find(x => !isDone(x)) || l.slice(0, i).find(x => !isDone(x)); };
  const sName = (o, j) => { const t = o.sets[j].t; return t === 'w' ? 'Calentamiento' : t === 'd' ? 'Descendente' : t === 'f' ? 'Serie al fallo' : `Serie ${o.sets.slice(0, j + 1).filter(s => !['w', 'd', 'f'].includes(s.t)).length}`; };
  const short = (type, s) => X.fmtSet(type, s).replace(' ' + S.settings.unit, '');
  const scText = (e, s, on) => on && !s.done ? 'Ahora' : (s.t === 'w' ? 'C ' : '') + (C.setHasData(e.type, s) ? short(e.type, s) : '–');
  const platesOf = (e, s) => e.eq === 'barra' && +s.kg > 0 ? X.sideText(+s.kg, S.settings.bar, S.settings.plates) : '';
  const numLen = v => Math.max(1.6, String(v).replace(/[.,:]/g, '').length + (/[.,:]/.test(v) ? .45 : 0));
  const LAB = { kg: t => (S.settings.unit === 'lb' ? 'libras' : 'kilos') + (t === 'bw' ? ' extra' : t === 'as' ? ' de ayuda' : ''), reps: () => 'repeticiones', km: () => S.settings.dist === 'mi' ? 'millas' : 'kilómetros', sec: () => 'minutos y segundos' };
  /* sin series hechas no hay nada que guardar: el botón de arriba cancela */
  const nDone = w => w.items.reduce((a, i) => a + i.sets.filter(x => x.done).length, 0);
  const endBtn = (w, cls) => nDone(w) ? `<button class="btn ${cls}" data-a="finish">Terminar</button>` : `<button class="btn ${cls.replace('go', '')}" data-a="discard">Cancelar</button>`;
  function vLive() {
    const w = S.active; if (!w) { setSlab(['Entreno vacío', 'play', 'data-a="startEmpty"']); return `<div class="head"><div><h1>Entreno</h1></div></div>` + empty('No hay ninguno en marcha', 'Empieza desde una rutina o en vacío.', '<button class="btn go" data-a="startEmpty">Entreno vacío</button>'); }
    if (listMode()) return vList();
    const f = focus(), top = `<div class="ft"><div class="row" style="gap:2px"><a class="ghost" href="#/" aria-label="Volver a Hoy sin terminar">${icon('back')}</a><span class="t" data-clock>${X.clock((Date.now() - w.start) / 1000)}</span></div><div class="row"><button class="ghost" data-a="overview" aria-label="Ver todos los ejercicios">${icon('list')}</button>${endBtn(w, 'white sm')}</div></div>`;
    if (!f || !f.s) { setSlab(f ? ['Añadir serie', 'plus', `data-a="addSet" data-i="${f.i}"`] : ['Añadir ejercicio', 'plus', 'data-a="pick"']); return `<div class="foco">${X.figura(() => 0, 'f')}${top}<div class="fh"><h1>${esc(f ? f.e.name : w.title || 'Entreno vacío')}</h1><p style="margin-top:10px">${f ? 'Este ejercicio no tiene series.' : 'Añade el primer ejercicio para empezar.'}</p></div></div>`; }
    const { o, j, i, s, e } = f, at = `data-i="${i}" data-j="${j}"`, occ = w.items.slice(0, i).filter(x => x.ex === o.ex).length, prev = C.matchPrev(C.prevSets(S, o.ex, w.routineId, occ), o.sets, j), sug = S.settings.suggest ? C.suggest(S, o, w.routineId, occ) : null, goal = s.t !== 'w' && C.has.reps(e.type) && (s.lo ? [s.lo, s.hi] : o.rmin && o.rmax ? [o.rmin, o.rmax] : null), nx = after(i), q = { [e.m]: 4 }; e.s.forEach(m => q[m] = 1.5);
    const [nm, par] = parts(e.name), fin = isDone(o), all = !w.items.some(x => !isDone(x));
    setSlab(!s.done ? [`${sName(o, j)} hecha`.replace('Calentamiento hecha', 'Calentamiento hecho'), 'check', `data-a="check" ${at}`] : !fin ? ['Volver a la serie actual', 'next', 'data-a="unsel"'] : all ? ['Terminar entreno', 'check', 'data-a="finish"'] : ['Siguiente ejercicio', 'next', `data-a="foco" data-id="${esc(nx.id)}"`]);
    return `<div class="foco">${X.figura(luz(q), vista({ [e.m]: 1 }))}${top}
    <div class="fh">${o.ss ? `<span class="tag">Superserie ${ssName(o.ss)}</span>` : ''}<h1 style="--fs:${Math.min(42, fit(nm, 42, 236))}"><a href="#/ejercicio/${esc(o.ex)}" data-a="peek" data-id="${esc(o.ex)}">${esc(nm)}</a></h1>${par ? `<span class="par">${esc(par)}</span>` : ''}${prev ? `<button class="prev" data-a="usePrev" ${at} aria-label="Copiar los valores de la última vez">La última vez, ${esc(short(e.type, prev))}</button>` : ''}${goal && !s.done ? `<p>Objetivo: ${goalText(goal)} repeticiones</p>` : ''}${sug && !s.done && s.t !== 'w' ? `<p>${esc(sug.why)}</p>` : ''}${video(o.note) ? videoLink(video(o.note)) : ''}${S.exNotes[o.ex] ? `<p>${esc(S.exNotes[o.ex])}</p>` : ''}</div>
    <div class="stps">${setCols(e.type).map(([k]) => { const v = val(k, s[k]); return `<div class="stp"><button class="rnd" data-a="step" ${at} data-k="${k}" data-v="-1" aria-label="Menos ${LAB[k](e.type)}">${icon('minus')}</button><label><input class="num" style="--n:${numLen(v)}" data-in="set" data-k="${k}" ${at} value="${esc(v)}" placeholder="0" inputmode="${k === 'sec' ? 'text' : k === 'reps' ? 'numeric' : 'decimal'}" autocomplete="off"><span>${LAB[k](e.type)}</span></label><button class="rnd" data-a="step" ${at} data-k="${k}" data-v="1" aria-label="Más ${LAB[k](e.type)}">${icon('plus')}</button></div>`; }).join('')}</div>
    <div class="scs">${o.sets.map((x, n) => `<button class="sc ${x.pr ? 'pq' : x.done ? 'ok' : ''} ${n === j ? 'now' : ''}" data-a="sel" data-id="${esc(o.id)}" data-j="${n}" aria-label="${sName(o, n)}: ${esc(X.fmtSet(e.type, x))}${x.done ? ', hecha' : ''}">${esc(scText(e, x, n === j))}</button>`).join('')}<button class="sc add" data-a="addSet" data-i="${i}" aria-label="Añadir serie">${icon('plus')}</button></div>
    <div style="margin-top:8px"><div class="frow"><button data-a="restMenu" data-i="${i}">${o.rest ? `Descanso de ${X.clock(o.rest)} al terminar` : 'Sin descanso al terminar'}</button><button class="w" data-a="plates" ${at} data-plates aria-label="Ver los discos de cada lado">${esc(platesOf(e, s))}</button></div>
    <div class="frow">${s.done ? `<button data-a="check" ${at}>Marcar como no hecha</button>` : `<button data-a="setMenu" ${at}>${s.t === 'w' || s.t === 'd' || s.t === 'f' ? sName(o, j) : 'Serie normal'}, cambiar</button>`}<div class="row">${S.settings.rpe && e.type !== 'dt' ? `<label>RPE<input data-in="set" data-k="rpe" ${at} value="${esc(U.show(s.rpe))}" inputmode="decimal" autocomplete="off" placeholder="–"></label>` : ''}<button data-a="itMenu" data-i="${i}" aria-label="Opciones del ejercicio" style="padding:0 0 0 12px;color:#fff">${icon('dots')}</button></div></div>
    <textarea class="noteline" rows="1" data-in="note" data-i="${i}" placeholder="Añadir nota" aria-label="Nota del ejercicio">${esc(o.note)}</textarea>
    ${nx && nx !== o ? `<div class="frow"><span class="mute">Después</span><button class="w" data-a="foco" data-id="${esc(nx.id)}">${esc(ex(nx.ex).name)}, ${nx.sets.filter(x => !x.done).length} series</button></div>` : ''}</div></div>`;
  }
  /* tras cambiar un valor se retocan solo los textos: redibujar aquí se comería el toque siguiente */
  function sync() {
    const f = S.active && !draft && $('.foco') && focus(); if (!f || !f.s) return;
    $$('.sc[data-j]').forEach((b, n) => b.textContent = scText(f.e, f.o.sets[n], n === f.j)); const p = $('[data-plates]'); if (p) p.textContent = platesOf(f.e, f.s);
    $$('.num').forEach(el => { if (el !== document.activeElement) el.value = val(el.dataset.k, f.s[el.dataset.k]); el.style.setProperty('--n', numLen(el.value)); });
  }
  function vEditRoutine() {
    const r = draft.obj;
    return `<div class="head"><div><h1>${draft.isNew ? 'Nueva rutina' : 'Editar rutina'}</h1><small>${r.items.length} ejercicios · unos ${X.dur(C.estimate(r.items, S))}</small></div><button class="btn" data-a="cancelDraft">Cancelar</button><button class="btn go" data-a="saveDraft">Guardar</button></div>
    <div class="stack"><div class="card form"><label class="f">Nombre<input data-in="name" value="${esc(r.name)}" placeholder="Por ejemplo, Torso A"></label><label class="f">Carpeta<select data-in="folder"><option value="">Sin carpeta</option>${S.folders.map(f => `<option value="${esc(f.id)}" ${f.id === r.folderId ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label><label class="f">Notas<textarea data-in="notes">${esc(r.notes)}</textarea></label></div>
    ${itemsHTML(r)}<div class="row wrap"><button class="btn primary grow" data-a="pick">${icon('plus')}Añadir ejercicio</button>${r.items.length > 1 ? '<button class="btn" data-a="reorder">Ordenar</button>' : ''}</div></div>`;
  }
  const local = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  function vEditWorkout() {
    const w = draft.obj;
    return `<div class="head"><div><h1>${draft.isNew ? 'Entreno pasado' : 'Editar entrenamiento'}</h1></div><button class="btn" data-a="cancelDraft">Cancelar</button><button class="btn go" data-a="saveDraft">Guardar</button></div>
    <div class="stack"><div class="card form"><label class="f">Nombre<input data-in="title" value="${esc(w.title)}"></label><div class="g2"><label class="f">Inicio<input type="datetime-local" data-in="start" value="${local(w.start)}"></label><label class="f">Duración (min)<input data-in="mins" inputmode="numeric" value="${Math.round((w.end - w.start) / 6e4)}"></label></div><label class="f">Notas<textarea data-in="notes">${esc(w.notes)}</textarea></label></div>
    ${itemsHTML(w)}<button class="btn primary wide" data-a="pick">${icon('plus')}Añadir ejercicio</button></div>`;
  }

  /* ---------- historial ---------- */
  function vHistory() {
    const d = new Date(ui.cal); d.setDate(1); const y = d.getFullYear(), m = d.getMonth(), off = (d.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), a = +new Date(y, m, 1), b = +new Date(y, m + 1, 1), by = {}, now = C.dayKey(Date.now()), all = C.sorted(S);
    all.forEach(w => { if (w.start >= a && w.start < b) by[C.dayKey(w.start)] ??= w; }); const sets = C.muscleSets(S, a, b), dias = Object.keys(by).length, mes = X.date(d, { month: 'long' }), este = new Date().getFullYear() === y;
    let h = 'LMXJVSD'.split('').map(x => `<span>${x}</span>`).join(''); for (let i = off; i > 0; i--) h += `<div class="out">${new Date(y, m, 1 - i).getDate()}</div>`;
    for (let i = 1; i <= n; i++) { const k = C.dayKey(new Date(y, m, i)), c = k === now ? 'now' : ''; h += by[k] ? `<a href="#/historial/${esc(by[k].id)}" class="${c}" aria-label="${esc(by[k].title)}, día ${i}">${i}</a>` : `<div class="${c}">${i}</div>`; }
    for (let i = 1; (off + n + i - 1) % 7; i++) h += `<div class="out">${i}</div>`;
    const top = Object.fromEntries(Object.entries(sets).sort((p, q) => q[1] - p[1]).slice(0, 5));
    return `<section class="calp">${X.figura(luz(sets), 'b')}<div><h1>${esc(mes[0].toUpperCase() + mes.slice(1))}${este ? '' : ' ' + y}</h1><div class="mv"><button class="ghost" data-a="month" data-v="-1" aria-label="Mes anterior">${icon('back')}</button><button class="ghost" data-a="month" data-v="1" aria-label="Mes siguiente">${icon('next')}</button></div></div><div><div class="n">${dias}</div><p>${dias === 1 ? 'día entrenado' : 'días entrenados'}</p></div><div class="cal">${h}</div></section>
    <div class="cols"><section>${dias ? `<h2 style="margin-bottom:16px">Lo que más has trabajado</h2>${mBars(top)}<div style="height:36px"></div>` : ''}<div class="row between"><h2>Entrenamientos</h2><button class="link" data-a="logPast">Añadir uno pasado</button></div>${all.slice(0, ui.hist).map(workoutRow).join('') || '<p class="mute">Cuando termines un entrenamiento lo verás aquí.</p>'}${all.length > ui.hist ? '<button class="btn wide" data-a="moreHist">Ver más</button>' : ''}</section>
    <section class="stats">${stat(nf(all.length, 0), 'entrenamientos en total')}${stat(C.streak(S), 'semanas seguidas')}</section></div>`;
  }
  const loggedHTML = w => w.items.map(it => { const e = ex(it.ex); let n = 0; return `<section class="card"><h3 style="font-size:18px"><a style="text-decoration:none" href="#/ejercicio/${esc(it.ex)}">${esc(e.name)}</a>${it.ss ? ` <span class="tag">Superserie ${ssName(it.ss)}</span>` : ''}</h3>${it.note ? `<small>${esc(it.note)}</small>` : ''}<table class="log" style="margin-top:8px"><tbody>${it.sets.map(s => `<tr><th>${s.t === 'w' ? 'C' : s.t === 'd' ? 'D' : s.t === 'f' ? 'F' : ++n}</th><td>${esc(X.fmtSet(e.type, s))}</td><td>${s.pr ? '<span class="pr">Récord</span> ' : ''}${s.rpe ? 'RPE ' + U.show(s.rpe) : ''}</td></tr>`).join('')}</tbody></table></section>`; }).join('');
  function vWorkout(id) {
    const w = S.workouts.find(x => x.id === id); if (!w) return empty('Entrenamiento no encontrado', 'Puede que lo hayas borrado.');
    const s = C.workoutStats(S, w), prs = C.prsOf(S, w), sets = C.muscleSets({ ...S, workouts: [w] }, 0);
    return `${stage('ses', { sets, title: w.title, top: backTo('#/historial', 'Calendario') + `<div class="row"><button class="ghost" data-a="wMenu" data-id="${esc(id)}" aria-label="Más opciones">${icon('dots')}</button></div>`, sub: `<p class="sub">${X.date(w.start, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</p>${w.notes ? `<p class="note">${esc(w.notes)}</p>` : ''}${facts([[X.dur(s.dur), 'duración'], [nf(U.w(s.vol), 0), S.settings.unit], [s.sets, 'series'], ...(prs.length ? [[prs.length, prs.length > 1 ? 'récords' : 'récord']] : [])])}<div class="acts"><button class="btn white" data-a="shareW" data-id="${esc(id)}">${icon('share')}Compartir</button><button class="btn" data-a="again" data-id="${esc(id)}">Repetir</button></div>` })}
    <div class="cols"><div class="stack">${loggedHTML(w)}</div><div class="stack">${prs.length ? `<section class="card"><h2>Récords de la sesión</h2>${prs.map(p => `<div class="item"><div class="grow"><h3>${esc(ex(p.ex).name)}</h3><small>${C.METRICS[p.k]}: antes ${esc(X.fmtMetric(p.k, p.prev))}</small></div><span class="pr">${esc(X.fmtMetric(p.k, p.v))}</span></div>`).join('')}</section>` : ''}<section class="card"><h2>Músculos trabajados</h2>${setsBody(sets, [0, 2, 4, 7])}</section></div></div>`;
  }

  /* ---------- ejercicios ---------- */
  const usage = () => { const c = {}; S.workouts.forEach(w => w.items.forEach(i => c[i.ex] = (c[i.ex] || 0) + 1)); return c; };
  function libFilter() {
    const { q, m, eq } = ui.lib, words = C.norm(q).split(' ').filter(Boolean), u = usage();
    return C.allEx(S).filter(e => (!m || e.m === m || e.s.includes(m)) && (!eq || e.eq === eq) && words.every(w => C.norm(e.name + ' ' + mus(e.m)).includes(w)))
      .sort((a, b) => (m ? (b.m === m) - (a.m === m) : 0) || (u[b.id] || 0) - (u[a.id] || 0) || a.name.localeCompare(b.name, 'es'));
  }
  const libList = pick => { const u = usage(); return libFilter().map(e => `<${pick ? 'button' : 'a'} class="item" ${pick ? `data-a="picked" data-id="${esc(e.id)}"` : `href="#/ejercicio/${esc(e.id)}"`}>${X.exThumb(e)}<div class="grow"><h3>${esc(e.name)}</h3><small>${esc([mus(e.m), ...e.s.map(mus)].join(', '))}${e.custom ? ' · Personalizado' : ''}</small></div>${u[e.id] ? `<small>${u[e.id]}×</small>` : ''}</${pick ? 'button' : 'a'}>`).join('') || empty('Sin resultados', 'Prueba otro nombre o crea tu propio ejercicio.', '<button class="btn" data-a="newEx">Crear ejercicio</button>'); };
  const libUI = pick => `<div class="form" style="margin-bottom:10px"><div class="search">${icon('search')}<input type="search" data-in="libq" value="${esc(ui.lib.q)}" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio"></div><div class="g2"><select data-in="libm" aria-label="Músculo"><option value="">Todos los músculos</option>${opts(D.MUSCLES, ui.lib.m)}</select><select data-in="libe" aria-label="Equipo"><option value="">Todo el equipo</option>${opts(D.EQUIP, ui.lib.eq)}</select></div></div><div id="lib" data-pick="${pick ? 1 : ''}">${libList(pick)}</div>`;
  const vLib = () => `<div class="head"><div><h1>Ejercicios</h1><small>${C.allEx(S).length} disponibles, primero los que más haces</small></div><button class="btn primary" data-a="newEx">${icon('plus')}Crear ejercicio</button></div><section class="card">${libUI(false)}</section>`;
  const since = k => RANGES[k][2] ? Date.now() - RANGES[k][2] * C.DAY : 0;
  function exStats(id) {
    const e = ex(id), h = C.exHistory(S, id).reverse(), sel = h.filter(x => x.date >= since(ui.exRange)), rec = C.records(S, id), rr = C.repRecords(S, id);
    if (!h.length) return empty('Sin registros', 'Haz este ejercicio en un entrenamiento y verás aquí su evolución.');
    const conv = k => v => ['kg', 'orm', 'setVol', 'vol'].includes(k) ? U.w(v) : k === 'km' ? U.d(v) : v, ft = k => v => ['kg', 'orm', 'setVol', 'vol'].includes(k) ? `${nf(v, 1)} ${S.settings.unit}` : k === 'km' ? `${nf(v, 2)} ${S.settings.dist}` : k === 'sec' ? X.clock(v) : `${nf(v, 0)} reps`;
    return `<div class="stack">${chips('exRange', Object.entries(RANGES).map(([k, v]) => [k, v[0]]), ui.exRange)}<section class="card"><h2>Récords</h2><div class="stats" style="margin-top:12px">${C.metricsFor(e.type).filter(k => rec[k]).map(k => stat(X.fmtMetric(k, rec[k].v), `${C.METRICS[k]}, ${X.date(rec[k].date)}`)).join('')}</div></section>
    ${C.metricsFor(e.type).filter(k => rec[k]).map(k => `<section class="card"><h2>${C.METRICS[k]}</h2>${X.chart('line', sel.map(x => ({ t: x.date, v: conv(k)(C.sessionBest(S, id, x.sets, x.date)[k]) })).filter(p => p.v > 0), ft(k), C.METRICS[k])}</section>`).join('')}
    ${Object.keys(rr).length ? `<section class="card"><h2>Mejor peso por repeticiones</h2><table class="log" style="margin-top:8px"><tbody>${Object.entries(rr).map(([r, v]) => `<tr><th>${r}</th><td>${U.fw(v.kg)}</td><td class="mute">${X.date(v.date)}</td></tr>`).join('')}</tbody></table></section>` : ''}</div>`;
  }
  /* ---------- dibujo animado ---------- */
  let figOn = !matchMedia('(prefers-reduced-motion: reduce)').matches, figPh = 0, figLast = 0;
  const figCard = (e, c = '') => !FIG.has(e.id) ? '' : `<section class="${c} figcard"><svg class="fig" data-fig="${esc(e.id)}" viewBox="${FIG.view(e.id)}" role="img" aria-label="Dibujo de ${esc(e.name)}">${FIG.draw(e.id, e.m, e.s, 0)}</svg>${FIG.still(e.id) ? '' : `<div class="row"><button class="ghost" data-a="figPlay" aria-label="${figOn ? 'Pausar' : 'Reproducir'} el movimiento">${icon(figOn ? 'pause' : 'play')}</button><input type="range" min="0" max="1000" value="0" data-in="figSeek" aria-label="Avance del movimiento"></div>`}</section>`;
  const figPaint = () => document.querySelectorAll('[data-fig]').forEach(el => { const e = ex(el.dataset.fig); el.innerHTML = FIG.draw(e.id, e.m, e.s, figPh); const g = el.parentNode.querySelector('input'); if (g && document.activeElement !== g || g && figOn) g.value = figPh * 1000; });
  const figBtn = () => document.querySelectorAll('[data-a=figPlay]').forEach(b => { b.innerHTML = icon(figOn ? 'pause' : 'play'); b.setAttribute('aria-label', (figOn ? 'Pausar' : 'Reproducir') + ' el movimiento'); });
  requestAnimationFrame(function loop(t) {
    const el = document.querySelector('dialog[open] [data-fig]') || document.querySelector('[data-fig]');
    if (el && figOn && !FIG.still(el.dataset.fig) && t - figLast > 30) { figPh = (figPh + Math.min(100, t - figLast) / 1000 / FIG.time(el.dataset.fig)) % 1; figLast = t; figPaint(); }
    requestAnimationFrame(loop);
  });

  /* zonas que más trabaja cada ejercicio dentro de su músculo principal */
  const FOCUS = {}; [['sup', 'press_inclinado press_inclinado_manc press_inclinado_smith press_pecho_inc_maq apertura_inc_manc cruce_polea_bajo'], ['inf', 'press_declinado fondos_pecho cruce_polea flexion_inclinada'], ['ant', 'press_militar press_hombro_barra press_hombro_manc press_hombro_maq press_hombro_smith press_arnold press_kettlebell press_banda push_press landmine_press flexion_pica pino frontal_manc frontal_polea frontal_disco'], ['lat', 'lateral_manc lateral_polea lateral_maq lateral_banda remo_menton'], ['post', 'posterior_manc posterior_maq posterior_polea face_pull aparta_banda'], ['sup', 'encogimiento_barra encogimiento_manc encogimiento_maq'], ['larga', 'ext_triceps_cabeza ext_triceps_manc press_frances press_frances_manc curl_inclinado curl_bayesiano'], ['lat', 'ext_triceps_cuerda ext_triceps_barra ext_triceps_uni ext_triceps_banda'], ['oblicuo', 'giro_ruso lenador plancha_lateral pallof'], ['soleo', 'gemelo_sentado']].forEach(([z, l]) => l.split(' ').forEach(i => FOCUS[i] = [z]));
  function vExercise(id) {
    const e = ex(id), tips = D.TIPS[e.pat], h = C.exHistory(S, id);
    const body = ui.exTab === 'stats' ? exStats(id) : ui.exTab === 'hist' ? (h.length ? `<section class="card">${h.slice(0, 60).map(x => `<a class="item" href="#/historial/${esc(x.w.id)}"><div class="grow"><h3>${esc(x.w.title)}</h3><small>${X.date(x.date)}</small><small>${esc(x.sets.map(s => (s.t === 'w' ? 'C ' : '') + X.fmtSet(e.type, s)).join('  /  '))}</small></div></a>`).join('')}</section>` : empty('Sin sesiones', 'Todavía no lo has registrado.'))
      : `<div class="stack"><section class="card"><h2>Cómo hacerlo</h2>${tips ? `<ol class="tips" style="margin-top:10px">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p class="mute">Este ejercicio es tuyo: usa la nota fija para apuntar la técnica.</p>'}</section><section class="card"><h2>Alternativas</h2>${C.alternatives(S, id).slice(0, 6).map(a => `<a class="item" href="#/ejercicio/${esc(a.id)}"><div class="grow"><h3>${esc(a.name)}</h3><small>${esc(D.EQUIP[a.eq] || '')}</small></div></a>`).join('')}</section></div>`;
    const fz = FOCUS[id], lv = (m, z) => e.m === 'cuerpo' && !e.s.includes(m) ? 1 : m === e.m ? !fz || fz.includes(z) ? 4 : 2 : e.s.includes(m) ? 2 : 0;
    const [nm, par] = parts(e.name), fig = figCard(e), rec = C.records(S, id), ks = C.metricsFor(e.type).filter(k => rec[k]), k0 = ks[0], ev = k0 ? h.slice(0, 14).reverse().map(x => C.sessionBest(S, id, x.sets, x.date)[k0]).filter(v => v > 0) : [];
    const best = ks.slice(0, 2).map(k => [X.fmtMetric(k, k === 'orm' ? C.round(rec[k].v, 0.5) : rec[k].v), { kg: 'mayor peso', orm: 'máximo estimado' }[k] || C.METRICS[k].toLowerCase()]);
    const cta = setSlab([S.active ? 'Añadir al entreno' : 'Entrenar con este', S.active ? 'plus' : 'play', `data-a="addTo" data-id="${esc(id)}"`]);
    return `<section class="stage ex">${X.body(lv, m => m === e.m ? 'principal' : e.s.includes(m) ? 'secundario' : 'no interviene')}<div class="st">${backTo('#/ejercicios', 'Ejercicios')}<div class="row">${e.custom ? `<button class="ghost" data-a="editEx" data-id="${esc(id)}">Editar</button>` : ''}</div></div><div class="sb"><h1 style="--fs:${fit(nm, 46)}">${esc(nm)}</h1>${par ? `<span class="par">${esc(par)}</span>` : ''}<p class="sub"><b>${esc(mus(e.m))}</b>${e.s.length ? ', también ' + esc(e.s.map(mus).join(', ').toLowerCase()) : ''}</p><small>${esc(D.EQUIP[e.eq] || '')}, ${esc(D.TYPES[e.type].toLowerCase())}</small>${best.length ? facts(best) : ''}${ev.length > 1 ? X.spark(ev) : ''}${cta}</div></section>
    <div class="cols exgrid">${fig}<div class="stack" style="gap:24px">${chips('exTab', [['stats', 'Estadísticas'], ['hist', 'Historial'], ['tips', 'Técnica']], ui.exTab)}${body}</div><div class="stack"><label class="f">Nota fija<textarea data-in="exnote" data-id="${esc(id)}" placeholder="Ajuste del asiento, agarre…">${esc(S.exNotes[id] || '')}</textarea></label></div></div>`;
  }

  /* ---------- progreso ---------- */
  function series(metric, k) {
    const first = S.workouts.length ? Math.min(...S.workouts.map(w => w.start)) : Date.now();
    const weeks = RANGES[k][1] || Math.max(5, Math.round((C.weekStart(Date.now()) - C.weekStart(first)) / (7 * C.DAY)) + 1);
    const w = C.weekly(S, weeks, metric).map(d => ({ ...d, v: metric === 'vol' ? U.w(d.v) : d.v, label: 'Semana del ' + X.date(d.t) }));
    if (weeks <= 52) return w;
    const by = new Map(); S.workouts.forEach(x => { const d = new Date(x.start), t = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), s = C.workoutStats(S, x); by.set(t, (by.get(t) || 0) + (metric === 'dur' ? s.dur / 3600 : metric === 'n' ? 1 : metric === 'vol' ? U.w(s.vol) : s[metric])); });
    const out = []; for (let d = new Date(first), t = new Date(d.getFullYear(), d.getMonth(), 1); t <= Date.now(); t = new Date(t.getFullYear(), t.getMonth() + 1, 1)) out.push({ t: +t, v: by.get(+t) || 0, label: X.date(t, { month: 'long', year: 'numeric' }), short: X.date(t, { month: 'short', year: '2-digit' }) });
    return out;
  }
  const mBars = (sets, goal) => { const l = Object.entries(sets).filter(([m]) => !['cardio', 'cuerpo'].includes(m)).sort((a, b) => b[1] - a[1]), mx = Math.max(goal || 0, ...l.map(x => x[1]), 1); return l.length ? `<div class="bars">${l.map(([m, v]) => `<div><span>${esc(mus(m))}</span><span class="track"><i style="width:${v / mx * 100}%"></i>${goal ? `<em style="left:${goal / mx * 100}%"></em>` : ''}</span><b>${nf(v)}</b></div>`).join('')}</div>` : '<p class="empty-chart">Sin series en este periodo.</p>'; };
  function pSummary() {
    const from = since(ui.range), r = C.report(S, from, Infinity), M = { dur: 'Duración', vol: 'Volumen', sets: 'Series', reps: 'Repeticiones', n: 'Sesiones' }, F = { dur: v => X.dur(v * 3600), vol: v => `${nf(v, 0)} ${S.settings.unit}`, sets: v => nf(v, 0) + ' series', reps: v => nf(v, 0) + ' reps', n: v => nf(v, 0) + ' sesiones' };
    const trend = r.top.map(t => { const h = C.exHistory(S, t.ex).filter(x => x.date >= from).reverse().map(x => C.sessionBest(S, t.ex, x.sets, x.date).orm).filter(Boolean); return { ...t, a: h[0], b: h[h.length - 1], n2: h.length }; }).filter(t => t.n2 > 1);
    return `<div class="stack lg">${chips('range', Object.entries(RANGES).map(([k, v]) => [k, v[0]]), ui.range)}<div class="stats">${stat(r.n, 'Sesiones')}${stat(X.dur(r.dur), 'Tiempo')}${stat(nf(U.w(r.vol) / 1000, 1) + (S.settings.unit === 'kg' ? ' t' : ' mil lb'), 'Volumen')}${stat(nf(r.sets, 0), 'Series')}${stat(r.prs.length, 'Récords')}</div>
    <div class="cols"><section class="card"><div style="margin-bottom:14px">${chips('metric', Object.entries(M), ui.metric)}</div>${X.chart('bar', series(ui.metric, ui.range), F[ui.metric], M[ui.metric])}</section>
    <section class="card"><h2>Fuerza en tus ejercicios principales</h2><small>1RM estimado al principio y al final del periodo</small>${trend.map(t => { const p = (t.b / t.a - 1) * 100; return `<a class="item" href="#/ejercicio/${esc(t.ex)}"><div class="grow"><h3>${esc(ex(t.ex).name)}</h3><small>${U.fw(t.a)} → ${U.fw(t.b)}</small></div><b>${p > 0 ? '+' : ''}${nf(p)} %</b></a>`; }).join('') || '<p class="empty-chart">Hacen falta al menos dos sesiones del mismo ejercicio.</p>'}</section></div></div>`;
  }
  function pMuscles() {
    const ws = C.weekStart(Date.now()), R = { semana: ['Esta semana', ws, Infinity, 1], pasada: ['Semana pasada', C.addDays(ws, -7), ws, 1], mes: ['Media 4 semanas', C.addDays(ws, -28), ws, 4], tri: ['Media 12 semanas', C.addDays(ws, -84), ws, 12] }, [, a, b, n] = R[ui.mRange];
    const raw = C.muscleSets(S, a, b), sets = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v / n])), g = S.settings.setGoal, low = Object.keys(D.MUSCLES).filter(m => ['pecho', 'dorsal', 'hombro', 'biceps', 'triceps', 'cuadriceps', 'isquios', 'gluteo', 'gemelo', 'abdomen'].includes(m) && (sets[m] || 0) < g / 2);
    return `<div class="stack lg">${chips('mRange', Object.entries(R).map(([k, v]) => [k, v[0]]), ui.mRange)}<div class="cols"><section class="card"><div class="row between" style="margin-bottom:16px"><h2>Series por semana</h2><small>La marca es tu objetivo: ${g}</small></div>${mBars(sets, g)}<p style="margin-top:16px"><small>Cada serie cuenta 1 para el músculo principal y 0,5 para los secundarios. El calentamiento no suma.${low.length ? ` <b>Por debajo de la mitad del objetivo:</b> ${low.map(mus).join(', ').toLowerCase()}.` : ''}</small></p></section><section class="card">${setsBody(sets, [0, g * .4, g * .8, g * 1.3])}</section></div></div>`;
  }
  function pReports() {
    const ms = [...new Set(S.workouts.map(w => { const d = new Date(w.start); return `${d.getFullYear()}-${d.getMonth()}`; }))].map(k => k.split('-').map(Number)).sort((a, b) => b[0] - a[0] || b[1] - a[1]), ys = [...new Set(ms.map(m => m[0]))];
    if (!ms.length) return empty('Sin informes todavía', 'Cada mes y cada año con entrenamientos tendrá su resumen.');
    const key = ui.rep || ms[0].join('-'), [y, m] = key.split('-').map(Number), year = !key.includes('-'), a = +new Date(y, year ? 0 : m, 1), b = +new Date(year ? y + 1 : y, year ? 0 : m + 1, 1), pa = +new Date(year ? y - 1 : y, year ? 0 : m - 1, 1);
    const r = C.report(S, a, b), p = C.report(S, pa, a), diff = (x, z) => z ? ` (${x >= z ? '+' : ''}${nf((x / z - 1) * 100, 0)} %)` : '', name = year ? `Año ${y}` : X.date(a, { month: 'long', year: 'numeric' });
    return `<div class="stack lg"><div class="row wrap"><select data-in="rep" aria-label="Periodo" style="width:auto">${ys.map(v => `<option value="${v}" ${key == v ? 'selected' : ''}>Año ${v}</option>`).join('')}${ms.map(v => `<option value="${v.join('-')}" ${key === v.join('-') ? 'selected' : ''}>${X.date(new Date(v[0], v[1], 1), { month: 'long', year: 'numeric' })}</option>`).join('')}</select><button class="btn" data-a="shareR" data-from="${a}" data-to="${b}" data-name="${esc(name)}">${icon('share')}Compartir</button></div>
    <h1>${esc(name[0].toUpperCase() + name.slice(1))}</h1><div class="stats">${stat(r.n, 'Sesiones' + diff(r.n, p.n))}${stat(X.dur(r.dur), 'Tiempo' + diff(r.dur, p.dur))}${stat(nf(U.w(r.vol) / 1000) + (S.settings.unit === 'kg' ? ' t' : ' mil lb'), 'Volumen' + diff(r.vol, p.vol))}${stat(nf(r.reps, 0), 'Repeticiones')}${stat(r.prs.length, 'Récords')}</div>
    <div class="cols"><div class="stack"><section class="card"><h2>Lo que más hiciste</h2>${r.top.map(t => `<a class="item" href="#/ejercicio/${esc(t.ex)}"><div class="grow"><h3>${esc(ex(t.ex).name)}</h3></div><small>${t.n} series</small></a>`).join('')}</section><section class="card"><h2>Récords</h2>${r.prs.slice(-12).reverse().map(q => `<div class="item"><div class="grow"><h3>${esc(ex(q.ex).name)}</h3><small>${C.METRICS[q.k]}, ${X.date(q.date)}</small></div><span class="pr">${esc(X.fmtMetric(q.k, q.v))}</span></div>`).join('') || '<p class="mute">Ninguno en este periodo.</p>'}</section></div><section class="card"><h2 style="margin-bottom:14px">Reparto por músculo</h2>${mBars(r.muscles)}</section></div></div>`;
  }
  const MEAS = { kg: 'Peso', fat: 'Grasa (%)', neck: 'Cuello', shoulders: 'Hombros', chest: 'Pecho', armL: 'Brazo izq.', armR: 'Brazo dcho.', foreL: 'Antebrazo izq.', foreR: 'Antebrazo dcho.', waist: 'Cintura', abdomen: 'Abdomen', hips: 'Cadera', thighL: 'Muslo izq.', thighR: 'Muslo dcho.', calfL: 'Gemelo izq.', calfR: 'Gemelo dcho.' };
  const mv = (k, v) => k === 'kg' ? U.w(v) : k === 'fat' ? v : U.l(v), mu = k => k === 'kg' ? S.settings.unit : k === 'fat' ? '%' : S.settings.len;
  const urls = new Map(), purl = p => { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(p.blob)); return urls.get(p.id); };
  function pBody() {
    const ms = [...S.measures].sort((a, b) => a.date - b.date), have = Object.keys(MEAS).filter(k => ms.some(m => m[k] > 0)), k = have.includes(ui.meas) ? ui.meas : have[0], ph = [...photos].sort((a, b) => b.date - a.date), sel = ui.cmp.map(i => photos.find(p => p.id === i)).filter(Boolean).sort((a, b) => a.date - b.date);
    return `<div class="cols"><div class="stack"><section class="card"><div class="row between"><h2>Medidas</h2><button class="btn sm primary" data-a="measure">${icon('plus')}Añadir</button></div>${k ? `<div style="margin:14px 0">${chips('meas', have.map(x => [x, MEAS[x]]), k)}</div>${X.chart('line', ms.filter(m => m[k] > 0).map(m => ({ t: m.date, v: mv(k, m[k]) })), v => `${nf(v)} ${mu(k)}`, MEAS[k])}` : '<p class="empty-chart">Apunta tu peso o tus contornos para ver la evolución.</p>'}</section>
    ${ms.length ? `<section class="card"><h2>Registros</h2>${[...ms].reverse().slice(0, 30).map(m => `<button class="item" data-a="measure" data-id="${esc(m.id)}"><div class="grow"><h3>${X.date(m.date)}</h3><small>${esc(Object.keys(MEAS).filter(x => m[x] > 0).map(x => `${MEAS[x]} ${nf(mv(x, m[x]))} ${mu(x)}`).join(' · '))}</small></div></button>`).join('')}</section>` : ''}</div>
    <section class="card"><div class="row between" style="margin-bottom:12px"><h2>Fotos de progreso</h2><button class="btn sm" data-a="photo">${icon('cam')}Añadir</button></div>${sel.length === 2 ? `<div class="cmp">${sel.map(p => `<div><img src="${purl(p)}" alt="Foto del ${X.date(p.date)}"><small>${X.date(p.date)}</small></div>`).join('')}</div><button class="link" data-a="clearCmp">Quitar comparación</button>` : ''}
    ${ph.length ? `<div class="photos">${ph.map(p => `<button data-a="photoMenu" data-id="${esc(p.id)}" class="${ui.cmp.includes(p.id) ? 'sel' : ''}"><img src="${purl(p)}" alt=""><small>${X.date(p.date)}</small></button>`).join('')}</div>` : '<p class="empty-chart">Solo se guardan en este dispositivo.</p>'}</section></div>`;
  }
  /* ---------- app Salud ---------- */
  const HE = { kcal: ['Calorías', 'calorías activas', v => nf(v, 0) + ' kcal', 'bar'], steps: ['Pasos', 'pasos al día', v => nf(v, 0) + ' pasos', 'bar'], sleep: ['Sueño', 'de sueño', v => X.dur(v * 60), 'bar'], km: ['Distancia', 'andando o corriendo', v => `${nf(U.d(v), 2)} ${S.settings.dist}`, 'bar'], hr: ['Pulso', 'pulso en reposo', v => nf(v, 0) + ' lpm', 'line'], kg: ['Peso', 'peso', v => `${nf(U.w(v), 1)} ${S.settings.unit}`, 'line'], fat: ['Grasa', 'grasa corporal', v => nf(v, 1) + ' %', 'line'] };
  const hList = k => (k === 'kg' || k === 'fat' ? S.measures.filter(m => m[k] > 0).map(m => ({ t: m.date, v: m[k] })) : Object.entries(S.health || {}).filter(([, o]) => o[k] > 0).map(([d, o]) => ({ t: C.parseDate(d) + 12 * 36e5, v: o[k] }))).sort((a, b) => a.t - b.t);
  const hSteps = `<ol class="tips" style="margin-top:12px"><li>En el iPhone, abre el atajo «Salud a MAGNA» y espera a que diga «Datos copiados».</li><li>Vuelve aquí y toca «Traer de Salud».</li><li>Si el iPhone pregunta, toca «Pegar».</li></ol>`;
  /* dentro de la app de iPhone, Salud se lee directamente */
  const NAT = window.MagnesiaNativa; let hBusy = false, hLast = 0;
  const onHome = () => ['', '#', '#/'].includes(location.hash);
  async function syncHealth(manual) {
    if (!NAT || hBusy || (!manual && Date.now() - hLast < 6e4)) return; hBusy = true;
    try {
      const days = S.healthAt && S.healthKm ? Math.min(365, Math.ceil((Date.now() - S.healthAt) / C.DAY) + 7) : 365, text = await NAT.salud(days); hLast = Date.now(); S.healthKm = 1;
      if (manual) return healthIn(text);
      const n = C.mergeHealth(S, C.parseHealth(text).days); if (!Object.keys(n).length) return;
      save(); persist(); if ((onHome() || location.hash === '#/progreso' && ['salud', 'cuerpo'].includes(ui.prog)) && !$('#sheet').open) render(true);
    } catch (e) { if (manual) toast(typeof e === 'string' ? e : e.message || 'No se ha podido leer Salud.'); } finally { hBusy = false; }
  }
  const hInstall = NAT ? '' : `<section class="card"><h2>La primera vez</h2><p style="margin:8px 0 14px">Instala el atajo en el iPhone. Se descarga, lo abres y tocas «Añadir atajo». Si ya tenías uno, borra antes el viejo en la app Atajos.</p><a class="btn wide" href="https://github.com/salvaaGZ/magnesia/raw/main/atajo/Salud%20a%20MAGNA.shortcut" target="_blank" rel="noopener">Instalar el atajo</a></section>`;
  function pHealth() {
    const have = Object.keys(HE).filter(k => hList(k).length), any = Object.keys(S.health || {}).length || S.healthAt, k = have.includes(ui.hk) ? ui.hk : have[0], today = C.dayStart(Date.now());
    const btn = `<button class="btn primary wide" data-a="health">${NAT ? 'Actualizar ahora' : 'Traer de Salud'}</button>`;
    if (NAT && !any) return `<div class="stack lg"><p>Peso, grasa, calorías, pasos, distancia, sueño y pulso en reposo, junto a tus entrenos. Se guardan solo en este móvil y se actualizan solos al abrir MAGNA.</p>${btn}</div>`;
    if (!any) return `<div class="stack lg"><p>Peso, grasa, calorías, pasos, sueño y pulso en reposo, junto a tus entrenos. Se guardan solo en este móvil.</p>${hInstall}<section class="card"><h2>Cada vez que quieras actualizar</h2>${hSteps}<div style="margin-top:16px">${btn}</div></section></div>`;
    /* media de los últimos 7 días completos; en peso y grasa, el último dato */
    const tile = x => { const l = hList(x); if (x === 'kg' || x === 'fat') return stat(HE[x][2](l[l.length - 1].v), x === 'kg' ? 'Último peso' : 'Última grasa'); const w = l.filter(d => d.t >= C.addDays(today, -7) && (d.t < today || x === 'sleep' || x === 'hr')); const v = w.reduce((a, d) => a + d.v, 0) / w.length; return w.length ? stat(x === 'steps' ? nf(v, 0) : HE[x][2](v), HE[x][0] + ', media 7 días') : ''; };
    const l = hList(k).filter(d => d.t >= C.addDays(today, k === 'kg' || k === 'fat' ? -365 : -30)), show = l.length ? l : hList(k).slice(-30), dv = v => k === 'kg' ? U.w(v) : k === 'sleep' ? v / 60 : k === 'km' ? U.d(v) : v, back = v => k === 'kg' ? `${nf(v, 1)} ${S.settings.unit}` : k === 'sleep' ? X.dur(v * 3600) : k === 'km' ? `${nf(v, 2)} ${S.settings.dist}` : HE[k][2](v);
    const tr = new Set(S.workouts.map(w => C.dayKey(w.start))), g = [0, 1].map(on => hList(k).filter(d => d.t >= C.addDays(today, -30) && d.t < today && tr.has(C.dayKey(d.t)) === !!on)), avg = a => a.reduce((x, d) => x + d.v, 0) / a.length;
    return `<div class="stack lg"><div>${btn}<p style="margin-top:8px"><small>${S.healthAt ? 'Actualizado ' + esc(X.date(S.healthAt, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })) : ''}</small></p></div>
    <div class="stats hstats">${have.map(tile).join('')}</div>${k ? `<section class="card"><div style="margin-bottom:14px">${chips('hk', have.map(x => [x, HE[x][0]]), k)}</div>${X.chart(HE[k][3], show.map(d => ({ t: d.t, v: dv(d.v) })), back, HE[k][0])}${['kcal', 'steps', 'km', 'sleep'].includes(k) && g[0].length > 2 && g[1].length > 2 ? `<p style="margin-top:14px">Días que entrenas: <b>${HE[k][2](avg(g[1]))}</b>. Días de descanso: <b>${HE[k][2](avg(g[0]))}</b>.</p>` : ''}</section>` : ''}
    ${NAT ? '' : `<details class="card"><summary>Cómo se actualiza</summary>${hSteps}</details>`}${hInstall}</div>`;
  }
  function healthIn(text) {
    try {
      const r = C.parseHealth(text), n = C.mergeHealth(S, r.days), l = Object.keys(HE).filter(k => n[k]);
      if (!l.length && r.bad.length) return sheet('No entiendo los datos', `<div class="form"><p>El atajo ha traído datos, pero con un formato que no conozco. Haz una captura de esto y pásasela a quien te preparó el atajo:</p><pre class="raw">${esc([...new Map(r.bad.map(b => [b.split('\t')[0], b])).values()].slice(0, 6).join('\n'))}</pre><button class="btn primary" data-a="closeSheet">Entendido</button></div>`);
      if (!l.length) return sheet('Salud no ha dado datos', `<div class="form"><p>${NAT ? 'No ha llegado nada.' : 'El atajo ha funcionado, pero venía vacío.'} En el iPhone, abre Ajustes, Privacidad y seguridad, Salud, ${NAT ? 'MAGNA, y activa los datos que quieras compartir.' : 'Atajos, y activa los datos que quieras compartir. Después vuelve a usar el atajo.'}</p><button class="btn primary" data-a="closeSheet">Entendido</button></div>`);
      save(); persist(); closeSheet(); ui.prog = 'salud'; if (!NAT) try { navigator.clipboard.writeText('').catch(() => { }); } catch (e) { } location.hash === '#/progreso' ? render(true) : go('#/progreso'); const miss = [...new Set(r.bad.map(b => b.split('\t')[0]))].filter(k => HE[k] && !n[k]).map(k => HE[k][0].toLowerCase()); toast((r.fin ? 'Al día: ' : 'El atajo no terminó. Ha llegado: ') + l.map(k => HE[k][0].toLowerCase()).join(', ') + (miss.length ? '. No entiendo: ' + miss.join(', ') : ''));
    } catch (e) { toast(e.message || 'No se han podido leer los datos.'); }
  }
  const vProgress = () => `<div class="head"><div><h1>Progreso</h1></div>${chips('prog', [['resumen', 'Resumen'], ['musculos', 'Músculos'], ['informes', 'Informes'], ['cuerpo', 'Cuerpo'], ['salud', 'Salud']], ui.prog)}</div>${{ resumen: pSummary, musculos: pMuscles, informes: pReports, cuerpo: pBody, salud: pHealth }[ui.prog]()}`;

  /* ---------- entrenador ---------- */
  const Q = { goal: ['Objetivo', { musculo: 'Ganar músculo', fuerza: 'Ganar fuerza', salud: 'Forma general' }], level: ['Experiencia', { nuevo: 'Menos de 6 meses', medio: 'De 6 meses a 2 años', avanzado: 'Más de 2 años' }], days: ['Días por semana', { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }], gear: ['Equipo', { gym: 'Gimnasio completo', mancuernas: 'Mancuernas y bandas', bandas: 'Solo bandas', corporal: 'Sin material' }], min: ['Minutos por sesión', { 30: '30', 45: '45', 60: '60', 75: '75', 90: '90' }], focus: ['Prioridad', { '': 'Equilibrado', pecho: 'Pecho', dorsal: 'Espalda', hombro: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', cuadriceps: 'Cuádriceps', isquios: 'Isquios', gluteo: 'Glúteos', abdomen: 'Abdomen' }], cardio: ['Cardio al final', { '': 'No', si: '10 minutos' }] };
  let ans = { goal: 'musculo', level: 'medio', days: '4', gear: 'gym', min: '60', focus: '', cardio: '', ...(S.trainer?.a || {}) }, prog = null;
  const build = () => C.program({ ...ans, days: +ans.days, min: +ans.min, cardio: !!ans.cardio });
  function vTrainer() {
    if (!prog) prog = build();
    const wk = {}; prog.forEach(r => r.items.forEach(i => { const e = ex(i.ex); wk[e.m] = (wk[e.m] || 0) + i.sets.length; e.s.forEach(m => wk[m] = (wk[m] || 0) + i.sets.length / 2); }));
    return `<div class="head"><div><h1>Entrenador</h1><small>Reglas claras, sin caja negra: ves el programa entero antes de guardarlo.</small></div><button class="btn go" data-a="saveProg">Guardar programa</button></div>
    <div class="cols"><div class="stack"><section class="card form">${Object.entries(Q).map(([k, [l, o]]) => `<div><p style="font-weight:600;margin-bottom:8px">${l}</p><div class="chips">${Object.entries(o).map(([v, t]) => `<button class="chip" data-a="ans" data-k="${k}" data-v="${v}" aria-pressed="${ans[k] === v}">${t}</button>`).join('')}</div></div>`).join('')}</section>
    ${prog.map(r => `<section class="card"><div class="row between"><h2>${esc(r.name)}</h2><small>${X.dur(C.estimate(r.items, S))}</small></div>${r.items.map(i => `<div class="item"><div class="grow"><h3>${esc(ex(i.ex).name)}</h3><small>${esc(target(i))}</small></div></div>`).join('')}</section>`).join('')}</div>
    <div class="stack"><section class="card"><h2>Cómo progresa</h2><ol class="tips" style="margin-top:10px"><li>Elige un peso con el que llegues al rango dejando 1–2 repeticiones en reserva.</li><li>Cuando completes el tope del rango en todas las series, la app te propone subir peso.</li><li>Si pasas tres sesiones sin mejorar, te propone bajar un 10 % y volver a subir.</li></ol></section><section class="card"><h2 style="margin-bottom:14px">Series por semana</h2>${mBars(wk, S.settings.setGoal)}</section><small>Orientación general, no consejo médico. Si tienes una lesión o una enfermedad, consulta antes con un profesional.</small></div></div>`;
  }

  /* ---------- ajustes ---------- */
  function vSettings() {
    const s = S.settings, sw = (k, l, h = '') => `<label class="switch"><span>${l}${h ? `<small>${h}</small>` : ''}</span><input type="checkbox" data-in="cfg" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`, sel = (k, l, o, h = '') => `<label class="switch"><span>${l}${h ? `<small>${h}</small>` : ''}</span><select data-in="cfg" data-k="${k}">${opts(o, s[k])}</select></label>`, tx = (k, l, v, h = '') => `<label class="switch"><span>${l}${h ? `<small>${h}</small>` : ''}</span><input type="text" data-in="cfg" data-k="${k}" value="${esc(v)}"></label>`;
    return `<div class="head"><div><h1>Ajustes</h1></div></div><div class="cols"><div class="stack"><section class="card"><h2>General</h2>${tx('name', 'Tu nombre', s.name)}${sel('theme', 'Tema', { dark: 'Negro', light: 'Claro' })}${sel('unit', 'Peso', { kg: 'kg', lb: 'lb' })}${sel('dist', 'Distancia', { km: 'km', mi: 'millas' })}${sel('len', 'Contornos', { cm: 'cm', in: 'pulgadas' })}${tx('weekGoal', 'Sesiones por semana', s.weekGoal)}${tx('setGoal', 'Series por músculo y semana', s.setGoal)}</section>
    <section class="card"><h2>Entrenamiento</h2>${sel('rest', 'Descanso por defecto', { 0: 'Sin descanso', 60: '1:00', 90: '1:30', 120: '2:00', 150: '2:30', 180: '3:00', 240: '4:00' })}${sel('prev', 'Valores anteriores', { any: 'Última vez', routine: 'Misma rutina' })}${sel('formula', 'Fórmula del 1RM', { auto: 'Automática', brzycki: 'Brzycki', epley: 'Epley' }, 'Automática usa Brzycki hasta 10 reps y Epley por encima')}${sw('suggest', 'Sugerir peso y repeticiones')}${sw('rpe', 'Registrar RPE', 'Esfuerzo de 1 a 10')}${sel('liveView', 'Pantalla de entreno', { foco: 'Serie a serie', lista: 'Lista completa' })}${sw('sound', 'Sonido al acabar el descanso')}${sw('vibrate', 'Vibración')}${sw('wake', 'Mantener la pantalla encendida')}${sw('bwVolume', 'Sumar el peso corporal al volumen', 'Usa tu último peso registrado')}<div class="switch"><span>Avisos del sistema<small>Al acabar el descanso con la app en segundo plano</small></span><button class="btn sm" data-a="notif">${'Notification' in window && Notification.permission === 'granted' ? 'Activados' : 'Activar'}</button></div></section>
    <section class="card"><h2>Barra y discos</h2>${tx('bar', `Peso de la barra (${s.unit})`, U.show(U.w(s.bar)))}${tx('plates', `Discos disponibles (${s.unit})`, s.plates.map(p => U.show(U.w(p))).join(' / '), 'Separados por una barra /')}${tx('warmup', 'Calentamiento', s.warmup.map(w => `${w.p}x${w.r}`).join(' / '), 'Porcentaje del peso x repeticiones; 0 es la barra sola')}</section></div>
    <div class="stack"><section class="card"><h2>Tus datos</h2><p><small>Se guardan solo en este navegador. Haz una copia de vez en cuando, sobre todo antes de borrar los datos del navegador.</small></p><div class="form" style="margin-top:14px"><button class="btn" data-a="importFile">Importar CSV de Hevy o Strong</button><button class="btn" data-a="csv">Exportar entrenamientos (CSV)</button><button class="btn" data-a="backup">Guardar copia completa</button><button class="btn" data-a="restore">Restaurar copia</button><button class="btn danger" data-a="wipe">Borrar todo</button></div><p style="margin-top:12px"><small>La copia completa no incluye las fotos.</small></p></section><section class="card"><h2>Calculadoras</h2><div class="form" style="margin-top:12px"><button class="btn" data-a="calcPlates">Discos por lado</button><button class="btn" data-a="calcRM">1RM y porcentajes</button></div></section></div></div>`;
  }

  /* ---------- navegación ---------- */
  const TABS = [['#/', 'Inicio', 'home'], ['#/rutinas', 'Rutinas', 'rut'], ['#/historial', 'Calendario', 'cal'], ['#/ejercicios', 'Ejercicios', 'dumb'], ['#/progreso', 'Progreso', 'chart'], ['#/ajustes', 'Ajustes', 'gear']];
  function route() {
    const p = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (draft && location.hash !== draft.hash) draft = null;
    slab = '';
    switch (p[0]) {
      case '': return [0, vToday()]; case 'rutinas': return [1, vRoutines()]; case 'entrenador': return [1, vTrainer()]; case 'entreno': return [-1, vLive()];
      case 'rutina': if (p[2] === 'editar') { if (!draft) { const r = S.routines.find(x => x.id === p[1]); if (!r) return [1, vRoutine(p[1])]; draft = { mode: 'routine', obj: structuredClone(r), hash: location.hash }; } return [1, vEditRoutine()]; } return [1, vRoutine(p[1])];
      case 'nueva-rutina': if (!draft) draft = { mode: 'routine', isNew: true, hash: location.hash, obj: { id: C.uid(), name: '', folderId: ui.folder || null, notes: '', items: [] } }; return [1, vEditRoutine()];
      case 'historial': if (p[2] === 'editar') { if (!draft) { const w = S.workouts.find(x => x.id === p[1]); if (!w) return [2, vHistory()]; draft = { mode: 'past', obj: structuredClone(w), hash: location.hash }; } return [2, vEditWorkout()]; } return [2, p[1] ? vWorkout(p[1]) : vHistory()];
      case 'pasado': if (!draft) { const t = C.dayStart(Date.now()) - C.DAY + 18 * 36e5; draft = { mode: 'past', isNew: true, hash: location.hash, obj: { id: C.uid(), routineId: null, title: '', notes: '', start: t, end: t + 36e5, items: [] } }; } return [2, vEditWorkout()];
      case 'ejercicios': return [3, vLib()]; case 'ejercicio': return [3, vExercise(p[1])]; case 'progreso': return [4, vProgress()]; case 'ajustes': return [5, vSettings()];
      case 'importar': setTimeout(() => importRoutines(p.slice(1).join('/')), 0); return [1, vRoutines()];
    }
    return [0, vToday()];
  }
  /* barra flotante: se crea una vez para que la cápsula se deslice de una pestaña a otra */
  function tabs(on) {
    const n = $('#tabs'); if (!n.children.length) n.innerHTML = '<i class="pill"></i>' + TABS.slice(0, 5).map(t => `<a href="${t[0]}">${icon(t[2])}<span>${t[1]}</span></a>`).join('');
    const ok = on >= 0 && on < 5; n.classList.toggle('none', !ok); if (ok) n.style.setProperty('--i', on);
    [...n.querySelectorAll('a')].forEach((x, j) => { x.classList.toggle('on', j === on); if (j === on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  }
  function render(keep) {
    const y = scrollY, [tab, html] = route();
    $('#main').className = keep ? '' : 'enter'; $('#main').innerHTML = html; X.hydrate($('#main'));
    const link = (t, j) => `<a href="${t[0]}" class="nav ${j === tab ? 'on' : ''}" ${j === tab ? 'aria-current="page"' : ''}>${t[1]}</a>`;
    $('#nav').innerHTML = TABS.map(link).join(''); tabs(tab); $('#slab').innerHTML = slab;
    document.body.classList.toggle('full', tab === -1 && !!S.active && !listMode());
    $('#demo').hidden = !S.demo; dock();
    $$('.noteline').forEach(grow); const now = $('.sc.now'); if (now) now.parentNode.scrollLeft = now.offsetLeft - 90;
    if (keep) scrollTo(0, y); else scrollTo(0, 0);
  }
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.max(32, t.scrollHeight) + 'px'; };
  new ResizeObserver(() => document.documentElement.style.setProperty('--dock', $('#dock').offsetHeight + 'px')).observe($('#dock'));
  addEventListener('hashchange', () => { closeSheet(); render(); });

  /* ---------- barra de entrenamiento y descanso ---------- */
  function dock() {
    const a = S.active, on = location.hash.startsWith('#/entreno') && !location.hash.startsWith('#/entrenador'), rest = a && a.restEnd > Date.now(), el = $('#live');
    el.innerHTML = !a ? '' : rest ? `<div class="live rest" role="timer"><i class="prog"></i><span class="t" data-rest></span><div class="grow"><small class="hide-s">Descanso</small></div><button class="btn" data-a="restAdd" data-v="-15">−15</button><button class="btn" data-a="restAdd" data-v="15">+15</button><button class="btn go" data-a="restSkip">Saltar</button></div>`
      : on || slab ? '' : `<div class="live"><span class="t" data-clock></span><div class="grow"><b class="clip" style="display:block">${esc(a.title || 'Entrenamiento')}</b><small class="hide-s">En marcha</small></div><a class="btn go" href="#/entreno">Volver</a></div>`;
    tick();
  }
  function tick() {
    const a = S.active; if (!a) return; const now = Date.now();
    $$('[data-clock]').forEach(e => e.textContent = X.clock((now - a.start) / 1000));
    if (a.restEnd) {
      const left = (a.restEnd - now) / 1000;
      if (left <= 0) { const late = left < -5; a.restEnd = 0; save(); dock(); if (!late) restDone(); }
      else { const t = $('[data-rest]'); if (t) { t.textContent = X.clock(Math.ceil(left)); $('.prog').style.transform = `scaleX(${Math.min(1, left / a.restTot)})`; } }
    }
  }
  setInterval(tick, 250);
  const persist = () => { if (navigator.storage?.persist && S.workouts.length) navigator.storage.persist().catch(() => { }); };
  function restDone() {
    if (S.settings.sound) X.sound.beep(); if (S.settings.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') notify();
    toast('Descanso terminado');
  }
  /* Android solo admite avisos a través del service worker */
  async function notify() { const o = { body: 'A por la siguiente serie.', tag: 'rest', icon: 'icon-192.png' }; try { const r = await navigator.serviceWorker?.getRegistration(); r ? await r.showNotification('Descanso terminado', o) : new Notification('Descanso terminado', o); } catch (e) { } }
  const startRest = s => { if (!s) return; S.active.restTot = s; S.active.restEnd = Date.now() + s * 1000; };
  let lock; async function wake() { try { if (S.active && S.settings.wake && !document.hidden && navigator.wakeLock) { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } else if (lock && !S.active) { await lock.release(); lock = null; } } catch (e) { } }
  document.addEventListener('visibilitychange', () => { wake(); tick(); if (document.hidden && saveT) flush(); if (NAT) { NAT.aviso(document.hidden && S.active && S.active.restEnd > Date.now() && Notification.permission === 'granted' ? S.active.restEnd : 0); if (!document.hidden) syncHealth(); } if (!document.hidden && onHome() && seen && seen !== C.dayKey(Date.now()) && !$('#sheet').open) render(true); });

  /* ---------- rutinas compartidas ---------- */
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/^.*importar\//, '').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  function shareRoutines(rs, name) {
    const used = new Set(rs.flatMap(r => r.items.map(i => i.ex))), code = pack({ m: 1, name, c: S.custom.filter(e => used.has(e.id)), r: rs.map(r => ({ name: r.name, notes: r.notes, items: r.items })) }), link = location.protocol.startsWith('http') ? location.origin + location.pathname + '#/importar/' + code : code;
    sheet('Compartir ' + name, `<div class="form"><p>Quien tenga MAGNA puede importarla con este ${link === code ? 'código' : 'enlace o código'}.</p><textarea readonly rows="5" id="code">${esc(link)}</textarea><button class="btn primary" data-a="copyCode">Copiar</button></div>`);
  }
  /* Reconstruye lo importado campo a campo: no se fía de lo que venga en el código */
  function importRoutines(code) {
    try {
      const o = typeof code === 'object' ? code : unpack(code), str = (v, n = 120) => String(v ?? '').slice(0, n), nn = v => v === '' || v == null || !isFinite(+v) ? '' : Math.max(0, +v), map = {}, custom = [];
      if (o.m !== 1 || !Array.isArray(o.r)) throw 0;
      (o.c || []).forEach(e => { if (!D.TYPES[e.type]) return; const same = S.custom.find(x => C.norm(x.name) === C.norm(e.name)); if (same) return map[e.id] = same.id; const n = { id: 'c_' + C.uid(), name: str(e.name), eq: D.EQUIP[e.eq] ? e.eq : 'otro', m: D.MUSCLES[e.m] ? e.m : 'cuerpo', s: (e.s || []).filter(m => D.MUSCLES[m]), type: e.type, pat: 'otro', custom: true }; map[e.id] = n.id; custom.push(n); });
      const rs = o.r.slice(0, 40).map(r => ({ id: C.uid(), name: str(r.name) || 'Rutina', notes: str(r.notes, 2000), folderId: null, ...(Array.isArray(o.f) ? { folder: +r.folder } : {}), ...(r.color >= 0 && r.color <= 4 ? { color: Math.round(+r.color) } : {}), items: (r.items || []).slice(0, 60).map(i => ({ id: C.uid(), ex: map[i.ex] || i.ex, rest: nn(i.rest) || 0, note: str(i.note, 1000), ss: i.ss ? Math.min(20, Math.round(+i.ss)) || null : null, rmin: nn(i.rmin), rmax: nn(i.rmax), sets: (i.sets || []).slice(0, 40).map(s => ({ t: ['w', 'd', 'f'].includes(s.t) ? s.t : 'n', kg: nn(s.kg), reps: nn(s.reps), sec: nn(s.sec), km: nn(s.km), ...(nn(s.lo) && nn(s.hi) ? { lo: nn(s.lo), hi: nn(s.hi) } : {}) })) })).filter(i => C.BY_ID[i.ex] || custom.some(c => c.id === i.ex) || S.custom.some(c => c.id === i.ex)) }));
      if (!rs.length) throw 0;
      /* archivo de rutinas: sustituye a las que se llaman igual y no toca los entrenamientos */
      if (Array.isArray(o.f)) {
        const same = rs.filter(r => S.routines.some(x => C.norm(x.name) === C.norm(r.name))).length, fs = o.f.slice(0, 20).map(f => ({ name: str(f.name) || 'Carpeta', closed: !!f.closed }));
        ask('Traer rutinas', `${rs.length} rutinas en ${fs.length} ${fs.length === 1 ? 'carpeta' : 'carpetas'}. ${same ? `${same === 1 ? 'Una sustituye' : same + ' sustituyen'} a las que ya tienes con el mismo nombre. ` : ''}Tus entrenamientos no se tocan.`, 'Traer').then(ok => { if (ok) { S.custom.push(...custom); C.mergeRoutines(S, fs, rs); S.settings.prev = 'routine'; save(); toast(`${rs.length} rutinas listas`); go('#/rutinas'); } });
        return;
      }
      ask('Importar rutinas', `${rs.map(r => r.name).join(', ')}. ¿Añadir a tus rutinas?`, 'Importar').then(ok => { if (ok) { if (rs.length > 1) { const f = { id: C.uid(), name: str(o.name) || 'Importadas' }; S.folders.push(f); rs.forEach(r => r.folderId = f.id); } S.custom.push(...custom); S.routines.push(...rs); save(); toast('Rutinas importadas'); } go('#/rutinas'); });
    } catch (e) { toast('Ese código no es válido o está incompleto.'); go('#/rutinas'); }
  }

  /* ---------- tarjeta para compartir ---------- */
  async function card(title, sub, stats, lines, name, sets = {}) {
    const T = '#fff', M = '#A8A29E', c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1350, fam = 'Archivo,"Avenir Next","Segoe UI",Roboto,sans-serif';
    try { await document.fonts.load('800 80px Archivo'); } catch (e) { }
    const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), wide = (z, w = 800) => { g.font = `${w} ${z}px ${fam}`; if ('fontStretch' in g) g.fontStretch = w === 800 ? 'expanded' : 'normal'; };
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    try {
      const [gris, roja] = await Promise.all(['img/figura.webp', 'img/figura-luz.webp'].map(load)), v = vista(sets), [x0, y0, vw, vh] = X.VISTA[v], lv = luz(sets), k = 760 / vw;
      g.save(); g.translate(330, 20); g.scale(k, k); g.beginPath(); g.rect(0, 0, vw, vh); g.clip(); g.translate(-x0, -y0); g.drawImage(gris, 0, 0, X.LAM.w, X.LAM.h);
      [1, 2, 3, 4].forEach(n => { const z = X.LAM.zonas.filter(z => lv(z[1]) === n); if (!z.length) return; g.save(); const path = new Path2D(); z.forEach(q => path.addPath(new Path2D(q[3]))); g.clip(path); g.globalAlpha = [0, .36, .58, .8, 1][n]; g.drawImage(roja, 0, 0, X.LAM.w, X.LAM.h); g.restore(); });
      g.restore(); const gr = g.createLinearGradient(0, 480, 0, 840); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 480, W, H); if (v[0] === 'p') { const g2 = g.createLinearGradient(0, 0, 0, 260); g2.addColorStop(0, '#000'); g2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = g2; g.fillRect(0, 0, W, 260); }
    } catch (e) { }
    g.textBaseline = 'top'; const fitT = (s, w) => { if (g.measureText(s).width <= w) return s; while (s && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
    const ring = (r, f) => { g.beginPath(); g.arc(98, 98, r, 0, 7); g.fillStyle = f; g.fill(); }; ring(30, '#E01B1B'); ring(12, '#000'); ring(4, '#E01B1B'); g.fillStyle = T; wide(38, 700); g.fillText('MAGNA', 146, 80);
    let size = 150; do { size -= 4; wide(size); } while (g.measureText(title).width > 940 && size > 64);
    g.fillStyle = T; g.fillText(fitT(title, 940), 66, 800 - size); g.fillStyle = M; wide(34, 500); g.fillText(sub, 70, 820);
    stats.forEach(([v, l], i) => { const x = 70 + i * 322; let z = 62; do { z -= 2; wide(z); } while (g.measureText(String(v)).width > 296 && z > 28); g.fillStyle = i ? T : '#FF5F57'; g.fillText(String(v), x, 950 - z); g.fillStyle = M; wide(29, 500); g.fillText(l, x, 962); });
    lines.slice(0, 4).forEach(([a, b], i) => { const y = 1034 + i * 64; g.fillStyle = '#2B2623'; g.fillRect(70, y, 940, 2); wide(31, 600); g.fillStyle = M; const bw = g.measureText(b).width; g.fillText(b, 1010 - bw, y + 16); g.fillStyle = T; g.fillText(fitT(a, 900 - bw), 70, y + 16); });
    if (lines.length > 4) { g.fillStyle = M; wide(26, 500); g.fillText(`y ${lines.length - 4} más`, 70, 1298); }
    const blob = await new Promise(k => c.toBlob(k, 'image/png')), file = new File([blob], name + '.png', { type: 'image/png' });
    sheet('Compartir', `<img alt="Tarjeta con el resumen" style="width:100%;max-width:330px;display:block;margin:auto;border-radius:16px" src="${URL.createObjectURL(blob)}"><div class="row end">${navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn" id="sh1">Enviar</button>' : ''}<button class="btn primary" id="sh2">Guardar imagen</button></div>`);
    if ($('#sh1')) $('#sh1').onclick = () => navigator.share({ files: [file] }).catch(() => { }); $('#sh2').onclick = () => X.download(name + '.png', blob);
  }

  /* ---------- acciones ---------- */
  let pickFor = null;
  const it = d => cur().items[+d.i], keep = () => { touched(); render(true); };
  const menu = (title, items) => sheet(title, `<div class="menu">${items.filter(Boolean).map(([l, a, d = {}, c = '']) => `<button class="${c}" data-a="${a}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(l)}</button>`).join('')}</div>`, 'small');
  const newItem = id => { const t = ex(id).type, prev = C.prevSets(S, id), work = prev.filter(s => s.t !== 'w'), m = mode(), n = m === 'live' && work.length ? work.length : m === 'past' ? 1 : 3, sug = m === 'live' && S.settings.suggest ? C.suggest(S, { ex: id }) : null; return { id: C.uid(), ex: id, rest: t === 'dt' ? 0 : S.settings.rest, note: '', ss: null, rmin: C.has.reps(t) && m === 'routine' ? 8 : '', rmax: C.has.reps(t) && m === 'routine' ? 12 : '', sets: Array.from({ length: t === 'dt' ? 1 : n }, (_, i) => { const p = m === 'live' && work[i] || {}; return { t: p.t || 'n', kg: sug ? sug.kg : p.kg ?? '', reps: sug ? sug.reps : p.reps ?? '', sec: p.sec ?? '', km: p.km ?? '', rpe: '', done: m === 'past' }; }) }; };
  const cleanSS = o => { const c = {}; o.items.forEach(i => i.ss && (c[i.ss] = (c[i.ss] || 0) + 1)); o.items.forEach(i => { if (i.ss && c[i.ss] < 2) i.ss = null; }); };
  async function begin(w) {
    if (S.active && !(await ask('Ya hay un entrenamiento en marcha', 'Si empiezas otro, el actual se descarta.', 'Descartar y empezar', true))) return;
    X.sound.unlock(); S.active = w; save(); wake(); go('#/entreno');
  }
  const pickFile = (accept, fn, many) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!many; i.onchange = () => i.files[0] && fn(many ? [...i.files] : i.files[0]); i.click(); };
  const byId = (l, id) => l.find(x => x.id === id);
  const stamp = () => C.dayKey(Date.now());

  const A = {
    closeSheet, set: (d) => { ui[d.k] = d.v; render(true); }, month: d => { const t = new Date(ui.cal); t.setDate(1); t.setMonth(t.getMonth() + +d.v); ui.cal = +t; render(true); }, moreHist: () => { ui.hist += 40; render(true); },
    start: d => { closeSheet(); begin(C.startFrom(S, byId(S.routines, d.id))); }, startEmpty: () => { closeSheet(); const h = new Date().getHours(), w = C.startFrom(S, null); w.title = h < 13 ? 'Entreno de mañana' : h < 20 ? 'Entreno de tarde' : 'Entreno de noche'; begin(w); },
    quick: () => { if (S.active) return go('#/entreno'); if (!S.routines.length) return A.startEmpty(); const nx = C.nextRoutine(S), l = [...S.routines].sort((a, b) => (nx && b.id === nx.r.id) - (nx && a.id === nx.r.id)); sheet('Entrenar', l.map(r => `<button class="item" data-a="start" data-id="${esc(r.id)}"><div class="grow"><h3>${esc(r.name)}</h3><small>${r.items.length} ejercicios · ${X.dur(C.estimate(r.items, S))}</small></div>${nx && nx.r.id === r.id ? '<span class="pr">Te toca</span>' : ''}</button>`).join('') + '<button class="btn wide primary" style="margin-top:14px" data-a="startEmpty">Entreno vacío</button>'); },
    /* series */
    addSet: d => { const s = it(d).sets, l = s[s.length - 1] || {}; s.push({ t: l.t === 'w' ? 'n' : l.t || 'n', kg: l.kg ?? '', reps: l.reps ?? '', sec: l.sec ?? '', km: l.km ?? '', rpe: '', done: mode() === 'past' }); keep(); },
    delSet: d => { closeSheet(); it(d).sets.splice(+d.j, 1); keep(); },
    setMenu: d => menu(`Serie ${+d.j + 1}`, [...[['Normal', 'n'], ['Calentamiento (C)', 'w'], ['Descendente (D)', 'd'], ['Al fallo (F)', 'f']].map(([l, t]) => [l, 'setType', { ...d, a: undefined, t }]), ['Quitar serie', 'delSet', { i: d.i, j: d.j }, 'red']]),
    setType: d => { it(d).sets[+d.j].t = d.t; closeSheet(); keep(); },
    usePrev: d => { const i = +d.i, a = cur().items, o = a[i], p = C.matchPrev(C.prevSets(S, o.ex, cur().routineId, a.slice(0, i).filter(x => x.ex === o.ex).length), o.sets, +d.j); if (p) { ['kg', 'reps', 'sec', 'km'].forEach(k => o.sets[+d.j][k] = p[k] ?? ''); keep(); } },
    check: d => {
      const o = it(d), s = o.sets[+d.j], t = ex(o.ex).type, w = S.active; X.sound.unlock();
      if (s.done) { s.done = false; s.pr = false; ui.sel = null; return keep(); }
      if (!C.setHasData(t, s)) { toast(C.has.reps(t) ? 'Escribe las repeticiones para completar la serie.' : 'Escribe la duración o la distancia.'); return; }
      const before = C.records(S, o.ex), mine = C.sessionBest(S, o.ex, w.items.filter(x => x.ex === o.ex).flatMap(x => x.sets.filter(y => y.done)), Date.now()); s.done = true;
      if (s.t !== 'w' && Object.keys(before).length) {
        const b = C.sessionBest(S, o.ex, [s], Date.now()), hit = C.metricsFor(t).filter(k => !['vol', 'totalReps'].includes(k) && before[k] && b[k] > Math.max(before[k].v, mine[k]) + 1e-6);
        if (hit.length) { s.pr = true; toast(`Récord. ${C.METRICS[hit[0]]}: ${X.fmtMetric(hit[0], b[hit[0]])}`, 'gold'); if (S.settings.vibrate && navigator.vibrate) navigator.vibrate(80); }
      }
      let target = null; const nx = o.sets[+d.j + 1];
      if (o.ss && s.t !== 'w') {
        const g = w.items.filter(x => x.ss === o.ss), k = g.indexOf(o), later = g.slice(k + 1).find(x => x.sets.some(y => !y.done));
        if (later) target = later; else { startRest(o.rest); target = g.find(x => x.sets.some(y => !y.done)); }
      } else if (!(nx && nx.t === 'd')) startRest(o.rest);
      if (!target && o.sets.every(y => y.done)) target = w.items.slice(+d.i + 1).find(x => x.sets.some(y => !y.done));
      w.at = (target || o).id; ui.sel = null; keep(); if (target && target !== o && listMode()) $('#it-' + CSS.escape(target.id))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    /* serie a serie */
    liveView: d => { S.settings.liveView = d.v; closeSheet(); save(); render(); }, sel: d => { ui.sel = { id: d.id, j: +d.j }; render(true); }, unsel: () => { ui.sel = null; render(true); },
    foco: d => { S.active.at = d.id; ui.sel = null; closeSheet(); save(); render(); },
    step: d => {
      const o = it(d), s = o.sets[+d.j], e = ex(o.ex), k = d.k, lb = S.settings.unit === 'lb', inc = k === 'kg' ? (e.eq === 'mancuerna' ? (lb ? 2.5 : 1) : lb ? 5 : 2.5) : k === 'sec' ? (e.type === 'dt' ? 60 : 5) : k === 'km' ? .1 : 1;
      const v = k === 'kg' ? +U.w(s.kg) : k === 'km' ? +U.d(s.km) : +s[k], n = Math.max(0, C.round((v || 0) + d.v * inc, .01)); document.activeElement?.blur?.();
      s[k] = k === 'kg' ? U.toKg(n) : k === 'km' ? U.toKm(n) : n; if (k === 'kg') carry(o, +d.j); save(); sync(); if (S.settings.vibrate && navigator.vibrate) navigator.vibrate(8);
    },
    plates: d => { const s = it(d).sets[+d.j]; sheet('Discos por lado', X.barbell(+s.kg, S.settings.bar, S.settings.plates), 'small'); },
    overview: () => { const w = S.active, f = focus(); sheet(w.title || 'Entrenamiento', w.items.map(o => `<button class="item ${f && o === f.o ? 'on' : ''}" data-a="foco" data-id="${esc(o.id)}">${X.exThumb(ex(o.ex))}<div class="grow"><h3>${esc(ex(o.ex).name)}</h3>${o.ss ? `<small>Superserie ${ssName(o.ss)}</small>` : ''}</div><span class="cnt">${o.sets.filter(s => s.done).length}/${o.sets.length}</span></button>`).join('') + `<div class="form" style="margin-top:16px;gap:10px"><button class="btn primary" data-a="pick">${icon('plus')}Añadir ejercicio</button><div class="row"><button class="btn grow" data-a="reorder">Ordenar</button><button class="btn grow" data-a="liveView" data-v="lista">Ver en lista</button></div><button class="btn danger" data-a="discard">Cancelar entreno</button></div>`); },
    addTo: d => { if (S.active) { const o = newItem(d.id); S.active.items.push(o); S.active.at = o.id; ui.sel = null; save(); go('#/entreno'); return; } const w = C.startFrom(S, null); w.title = ex(d.id).name; w.items.push(newItem(d.id)); begin(w); },
    warm: d => { closeSheet(); const o = it(d), k = Math.max(0, ...o.sets.filter(s => s.t !== 'w').map(s => +s.kg || 0)); const w = C.warmup(S, k, ex(o.ex)); if (!k) return toast('Escribe antes el peso de trabajo.'); if (!w.length) return toast('Con ese peso no hace falta calentamiento.'); o.sets.unshift(...w.map(s => ({ ...s, sec: '', km: '', rpe: '', done: mode() === 'past' }))); keep(); },
    /* ejercicios dentro del entrenamiento */
    pick: () => { pickFor = null; ui.lib = { q: '', m: '', eq: '' }; sheet('Añadir ejercicio', libUI(true) + '<button class="btn wide" data-a="newEx" style="margin-top:12px">Crear ejercicio</button>'); },
    picked: d => { const o = cur(); if (!o) return; if (pickFor != null) { const p = o.items[pickFor]; o.items[pickFor] = { ...newItem(d.id), ss: p.ss, rest: p.rest, rmin: p.rmin, rmax: p.rmax }; } else o.items.push(newItem(d.id)); const id = o.items[pickFor ?? o.items.length - 1].id; pickFor = null; if (S.active && !draft) { S.active.at = id; ui.sel = null; } closeSheet(); keep(); $('#it-' + CSS.escape(id))?.scrollIntoView({ block: 'center' }); },
    itMenu: d => { const o = it(d), n = cur().items.length, i = +d.i; menu(ex(o.ex).name, [['Ver ejercicio', 'peek', { id: o.ex }], ['Cambiar por otro', 'swap', { i }], mode() === 'live' && !listMode() && ex(o.ex).type === 'wr' && !o.sets.some(s => s.t === 'w') && ['Añadir calentamiento', 'warm', { i }], i > 0 && ['Subir', 'move', { i, v: -1 }], i < n - 1 && ['Bajar', 'move', { i, v: 1 }], n > 1 && !o.ss && ['Unir en superserie', 'ssMenu', { i }], o.ss && ['Sacar de la superserie', 'ssOut', { i }], ['Quitar ejercicio', 'delItem', { i }, 'red']]); },
    peek: d => { const e = ex(d.id), h = C.exHistory(S, d.id, { limit: 5 }), r = C.records(S, d.id); sheet(e.name, `<div class="stack">${figCard(e)}${Object.keys(r).length ? `<div class="stats">${Object.keys(r).slice(0, 3).map(k => stat(X.fmtMetric(k, r[k].v), C.METRICS[k])).join('')}</div>` : ''}<div>${h.map(x => `<div class="item"><div class="grow"><h3>${X.date(x.date)}</h3><small>${esc(x.sets.map(s => X.fmtSet(e.type, s)).join('  /  '))}</small></div></div>`).join('') || '<p class="mute">Sin sesiones anteriores.</p>'}</div>${D.TIPS[e.pat] ? `<ol class="tips">${D.TIPS[e.pat].map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}</div>`); },
    swap: d => { pickFor = +d.i; const o = cur().items[pickFor]; ui.lib = { q: '', m: ex(o.ex).m, eq: '' }; sheet('Cambiar ejercicio', `<h2>Parecidos</h2>${C.alternatives(S, o.ex).slice(0, 4).map(a => `<button class="item" data-a="picked" data-id="${esc(a.id)}"><h3>${esc(a.name)}</h3></button>`).join('')}<h2 style="margin:18px 0 10px">Todos</h2>${libUI(true)}`); },
    move: d => { const a = cur().items, i = +d.i, j = i + +d.v; [a[i], a[j]] = [a[j], a[i]]; closeSheet(); keep(); }, delItem: d => { cur().items.splice(+d.i, 1); cleanSS(cur()); closeSheet(); keep(); },
    ssMenu: d => { const o = cur(); menu('Unir con', o.items.map((x, j) => j !== +d.i && [ex(x.ex).name + (x.ss ? ` (superserie ${ssName(x.ss)})` : ''), 'ssJoin', { i: d.i, j }])); },
    ssJoin: d => { const o = cur(), a = o.items[+d.i], b = o.items[+d.j]; a.ss = b.ss = b.ss || Math.max(0, ...o.items.map(x => x.ss || 0)) + 1; o.items.splice(o.items.indexOf(a), 1); let k = o.items.map(x => x.ss).lastIndexOf(b.ss); o.items.splice(+d.i < +d.j ? o.items.findIndex(x => x.ss === b.ss) : k + 1, 0, a); closeSheet(); keep(); },
    ssOut: d => { it(d).ss = null; cleanSS(cur()); closeSheet(); keep(); },
    reorder: () => sheet('Ordenar ejercicios', cur().items.map((o, i, a) => `<div class="item"><div class="grow"><h3>${esc(ex(o.ex).name)}</h3></div><button class="ghost" data-a="ord" data-i="${i}" data-v="-1" ${i ? '' : 'disabled'} aria-label="Subir">${icon('down').replace('class="ic', 'style="transform:rotate(180deg)" class="ic')}</button><button class="ghost" data-a="ord" data-i="${i}" data-v="1" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Bajar">${icon('down')}</button></div>`).join('')),
    ord: d => { const a = cur().items, i = +d.i, j = i + +d.v; if (!a[j]) return; [a[i], a[j]] = [a[j], a[i]]; keep(); A.reorder(); },
    restMenu: d => { const v = it(d).rest; sheet('Descanso', `<div class="chips">${[0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map(s => `<button class="chip" data-a="restSet" data-i="${d.i}" data-v="${s}" aria-pressed="${s === v}">${s ? X.clock(s) : 'Sin descanso'}</button>`).join('')}</div>`, 'small'); },
    restSet: d => { it(d).rest = +d.v; closeSheet(); keep(); }, restAdd: d => { const a = S.active; a.restEnd = Math.max(Date.now(), a.restEnd + d.v * 1000); a.restTot = Math.max(a.restTot, (a.restEnd - Date.now()) / 1000); save(); dock(); }, restSkip: () => { S.active.restEnd = 0; save(); dock(); },
    /* terminar */
    finish: () => { const w = S.active, s = C.workoutStats(S, w), pend = w.items.reduce((a, i) => a + i.sets.filter(x => !x.done).length, 0); if (!s.sets) return toast('Completa al menos una serie antes de terminar.'); const r = byId(S.routines, w.routineId);
      sheet('Terminar entrenamiento', `<div class="form"><div class="stats">${stat(X.dur(s.dur), 'Duración')}${stat(nf(U.w(s.vol), 0) + ' ' + S.settings.unit, 'Volumen')}${stat(s.sets, 'Series')}</div>${pend ? `<p class="mute">${pend === 1 ? 'Queda 1 serie sin completar y no se guardará.' : `Quedan ${pend} series sin completar y no se guardarán.`}</p>` : ''}<label class="f">Nombre<input id="fT" value="${esc(w.title)}"></label><div class="g2"><label class="f">Duración (min)<input id="fM" inputmode="numeric" value="${Math.max(1, Math.round(s.dur / 60))}"></label></div><label class="f">¿Cómo ha ido?<textarea id="fN">${esc(w.notes)}</textarea></label>${r && C.routineChanged(r, w) ? `<label class="switch"><span>Actualizar la rutina<small>Has cambiado ejercicios o series respecto a «${esc(r.name)}»</small></span><input type="checkbox" id="fU"></label>` : ''}${!r ? '<label class="switch"><span>Guardar también como rutina</span><input type="checkbox" id="fR"></label>' : ''}<button class="btn go" data-a="finishOk">Guardar entrenamiento</button><button class="btn danger" data-a="discard">Cancelar entreno sin guardar</button></div>`); },
    finishOk: () => {
      const w = S.active, title = $('#fT').value.trim() || 'Entrenamiento', r = byId(S.routines, w.routineId), items = C.asRoutineItems(w);
      if ($('#fU')?.checked && r) r.items = items; if ($('#fR')?.checked) { const n = { id: C.uid(), name: title, folderId: null, notes: '', items }; S.routines.push(n); w.routineId = n.id; }
      w.title = title; w.notes = $('#fN').value.trim(); w.end = w.start + (U.num($('#fM').value) || 1) * 6e4; delete w.restEnd; delete w.restTot; delete w.at;
      w.items = w.items.map(i => ({ ...i, sets: i.sets.filter(s => s.done) })).filter(i => i.sets.length); cleanSS(w);
      S.workouts.push(w); S.active = null; w.prs = C.prsOf(S, w).map(p => ({ ex: p.ex, k: p.k, v: p.v })); save(); persist(); wake(); closeSheet(); go('#/historial/' + w.id); toast(w.prs.length ? `Guardado con ${w.prs.length} ${w.prs.length > 1 ? 'récords' : 'récord'}` : 'Entrenamiento guardado', w.prs.length ? 'gold' : '');
    },
    discard: async () => {
      const w = S.active; if (!w) return; const n = nDone(w), own = !w.routineId && w.items.length;
      if ((n || own) && !(await ask('¿Cancelar el entreno?', n ? `${n === 1 ? 'Se perderá la serie que has hecho.' : `Se perderán las ${n} series que has hecho.`} No se guardará en tu historial.` : 'Se perderán los ejercicios que has añadido.', 'Cancelar entreno', true, 'Seguir'))) return;
      S.active = null; save(); wake(); closeSheet(); go('#/'); toast('Entreno cancelado');
    },
    /* rutinas */
    newRoutine: () => { ui.folder = null; draft = null; go('#/nueva-rutina'); }, newInFolder: d => { ui.folder = d.id; draft = null; closeSheet(); go('#/nueva-rutina'); },
    cancelDraft: () => { const h = draft.isNew ? (draft.mode === 'routine' ? '#/rutinas' : '#/historial') : draft.hash.replace('/editar', ''); draft = null; go(h); },
    saveDraft: () => {
      const o = draft.obj, r = draft.mode === 'routine', list = r ? S.routines : S.workouts;
      if (r) { o.name = o.name.trim() || 'Rutina sin nombre'; if (!o.items.length) return toast('Añade al menos un ejercicio.'); o.items = o.items.filter(i => i.sets.length); }
      else { o.title = o.title.trim() || 'Entrenamiento'; o.items = o.items.map(i => ({ ...i, sets: i.sets.filter(s => C.setHasData(ex(i.ex).type, s)).map(s => ({ ...s, done: true })) })).filter(i => i.sets.length); if (!o.items.length) return toast('Añade al menos una serie con datos.'); }
      cleanSS(o); const i = list.findIndex(x => x.id === o.id); if (i >= 0) list[i] = o; else list.push(o); if (!r) recalc(); draft = null; save(); go(r ? '#/rutina/' + o.id : '#/historial/' + o.id); toast('Guardado');
    },
    rMenu: d => { const r = byId(S.routines, d.id); menu(r.name, [['Editar', 'editR', { id: r.id }], ['Duplicar', 'dupR', { id: r.id }], ['Mover a carpeta', 'mvR', { id: r.id }], ['Compartir', 'shR', { id: r.id }], ['Borrar', 'delR', { id: r.id }, 'red']]); },
    editR: d => { closeSheet(); go(`#/rutina/${d.id}/editar`); }, dupR: d => { const r = structuredClone(byId(S.routines, d.id)); r.id = C.uid(); r.name += ' (copia)'; S.routines.push(r); save(); closeSheet(); render(true); }, shR: d => { const r = byId(S.routines, d.id); shareRoutines([r], r.name); },
    mvR: d => menu('Mover a', [['Sin carpeta', 'mvTo', { id: d.id, f: '' }], ...S.folders.map(f => [f.name, 'mvTo', { id: d.id, f: f.id }])]), mvTo: d => { byId(S.routines, d.id).folderId = d.f || null; save(); closeSheet(); render(true); },
    delR: async d => { const r = byId(S.routines, d.id); if (await ask('Borrar rutina', `«${r.name}» se borrará. Los entrenamientos que hiciste con ella se quedan.`, 'Borrar', true)) { S.routines = S.routines.filter(x => x !== r); save(); go('#/rutinas'); } },
    newFolder: () => sheet('Nueva carpeta', '<div class="form"><label class="f">Nombre<input id="fo"></label><button class="btn primary" data-a="saveFolder">Crear</button></div>', 'small'), saveFolder: d => { const n = $('#fo').value.trim(); if (!n) return; if (d.id) byId(S.folders, d.id).name = n; else S.folders.push({ id: C.uid(), name: n }); save(); closeSheet(); render(true); },
    figPlay: () => { figOn = !figOn; figBtn(); },
    fold: d => { const f = byId(S.folders, d.id); f.closed = !f.closed; save(); render(true); }, fMenu: d => { const f = byId(S.folders, d.id); menu(f.name, [['Nueva rutina aquí', 'newInFolder', { id: f.id }], ['Cambiar nombre', 'renF', { id: f.id }], ['Compartir carpeta', 'shF', { id: f.id }], S.folders.indexOf(f) > 0 && ['Subir', 'upF', { id: f.id }], ['Borrar carpeta', 'delF', { id: f.id }, 'red']]); },
    renF: d => sheet('Cambiar nombre', `<div class="form"><label class="f">Nombre<input id="fo" value="${esc(byId(S.folders, d.id).name)}"></label><button class="btn primary" data-a="saveFolder" data-id="${esc(d.id)}">Guardar</button></div>`, 'small'), shF: d => { const f = byId(S.folders, d.id), rs = S.routines.filter(r => r.folderId === f.id); if (rs.length) shareRoutines(rs, f.name); else toast('La carpeta está vacía.'); },
    upF: d => { const i = S.folders.findIndex(f => f.id === d.id);[S.folders[i - 1], S.folders[i]] = [S.folders[i], S.folders[i - 1]]; save(); closeSheet(); render(true); }, delF: async d => { if (await ask('Borrar carpeta', 'Sus rutinas pasarán a «Sin carpeta».', 'Borrar', true)) { S.folders = S.folders.filter(f => f.id !== d.id); S.routines.forEach(r => { if (r.folderId === d.id) r.folderId = null; }); save(); render(true); } },
    importCode: () => sheet('Importar rutina', '<div class="form"><label class="f">Pega el enlace o el código<textarea id="ic" rows="5"></textarea></label><button class="btn primary" data-a="importGo">Importar</button></div>'), importGo: () => { const v = $('#ic').value; closeSheet(); importRoutines(v); }, copyCode: async () => { const t = $('#code'); try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); } toast('Copiado'); },
    fromHistory: () => makeFromHistory(),
    /* entrenador */
    ans: d => { ans[d.k] = d.v; prog = build(); render(true); }, saveProg: () => { const f = { id: C.uid(), name: `Programa ${ans.days} días, ${X.date(Date.now(), { month: 'long', year: 'numeric' })}` }; S.folders.unshift(f); prog.forEach(r => { r.folderId = f.id; S.routines.push(r); }); S.trainer = { a: { ...ans }, at: Date.now(), folderId: f.id }; S.settings.weekGoal = +ans.days; prog = null; save(); toast('Programa guardado en tus rutinas'); go('#/rutinas'); },
    /* historial */
    logPast: () => { draft = null; go('#/pasado'); }, wMenu: d => menu('Entrenamiento', [['Repetir ahora', 'again', { id: d.id }], ['Guardar como rutina', 'wToR', { id: d.id }], ['Editar', 'editW', { id: d.id }], ['Borrar', 'delW', { id: d.id }, 'red']]),
    again: d => { const w = byId(S.workouts, d.id), n = C.startFrom(S, { id: w.routineId, name: w.title, items: C.asRoutineItems(w) }); closeSheet(); begin(n); }, wToR: d => { const w = byId(S.workouts, d.id), r = { id: C.uid(), name: w.title, folderId: null, notes: '', items: withRange(C.asRoutineItems(w)) }; S.routines.push(r); save(); closeSheet(); go('#/rutina/' + r.id); }, editW: d => { closeSheet(); go(`#/historial/${d.id}/editar`); },
    delW: async d => { if (await ask('Borrar entrenamiento', 'También dejará de contar en tus récords y estadísticas.', 'Borrar', true)) { S.workouts = S.workouts.filter(w => w.id !== d.id); recalc(); save(); go('#/historial'); } },
    shareW: d => { const w = byId(S.workouts, d.id), s = C.workoutStats(S, w); card(w.title, X.date(w.start, { day: 'numeric', month: 'long', year: 'numeric' }), [[X.dur(s.dur), 'Duración'], [nf(U.w(s.vol), 0) + ' ' + S.settings.unit, 'Volumen'], [C.prsOf(S, w).length, 'Récords']], w.items.map(i => { const t = ex(i.ex).type, b = i.sets.reduce((a, c) => C.e1rm(+c.kg, +c.reps) > C.e1rm(+a.kg, +a.reps) ? c : a); return [`${i.sets.length} × ${ex(i.ex).name}`, X.fmtSet(t, b)]; }), 'magna-' + C.dayKey(w.start), C.muscleSets({ ...S, workouts: [w] }, 0)); },
    shareR: d => { const r = C.report(S, +d.from, +d.to); card(d.name[0].toUpperCase() + d.name.slice(1), `${r.days} días entrenados`, [[r.n, 'Sesiones'], [X.dur(r.dur), 'Tiempo'], [nf(U.w(r.vol) / 1000) + (S.settings.unit === 'kg' ? ' t' : ' mil lb'), 'Volumen']], r.top.map(t => [ex(t.ex).name, t.n + ' series']), 'magna-informe', r.muscles); },
    /* ejercicios propios */
    newEx: () => exForm({ name: ui.lib.q, eq: 'maquina', m: ui.lib.m || 'pecho', s: [], type: 'wr' }), editEx: d => exForm(ex(d.id)),
    saveEx: d => { const name = $('#xn').value.trim(); if (!name) return toast('Ponle un nombre.'); const o = { name, eq: $('#xe').value, m: $('#xm').value, s: $$('[name=xs]:checked').map(c => c.value).filter(m => m !== $('#xm').value), type: $('#xt').value }; let e = d.id && byId(S.custom, d.id); if (e) Object.assign(e, o); else S.custom.push(e = { id: 'c_' + C.uid(), pat: 'otro', custom: true, ...o }); save(); closeSheet(); if (cur() && (draft || location.hash === '#/entreno') && !d.id) { A.picked({ id: e.id }); } else go('#/ejercicio/' + e.id); },
    delEx: async d => { if (await ask('Quitar ejercicio', 'Dejará de salir en la biblioteca. Tu historial con él se conserva.', 'Quitar', true)) { byId(S.custom, d.id).archived = true; save(); go('#/ejercicios'); } },
    /* cuerpo */
    measure: d => { const m = byId(S.measures, d.id) || { date: Date.now() }; sheet(d.id ? 'Editar medidas' : 'Añadir medidas', `<div class="form"><label class="f">Fecha<input type="date" id="md" value="${C.dayKey(m.date)}"></label><div class="g2">${Object.entries(MEAS).map(([k, l]) => `<label class="f">${l}${k === 'fat' ? '' : ` (${mu(k)})`}<input data-mk="${k}" inputmode="decimal" value="${m[k] > 0 ? U.show(mv(k, m[k])) : ''}"></label>`).join('')}</div><div class="row">${d.id ? `<button class="btn danger" data-a="delM" data-id="${esc(d.id)}">Borrar</button>` : ''}<button class="btn primary grow" data-a="saveM" data-id="${esc(d.id || '')}">Guardar</button></div></div>`); },
    saveM: d => { const o = { id: d.id || C.uid(), date: C.parseDate($('#md').value) + 12 * 36e5 }; $$('[data-mk]').forEach(i => { const v = U.num(i.value), k = i.dataset.mk; if (v > 0) o[k] = k === 'kg' ? U.toKg(v) : k === 'fat' ? v : U.toCm(v); }); if (!isFinite(o.date) || Object.keys(o).length < 3) return toast('Escribe la fecha y al menos una medida.'); S.measures = [...S.measures.filter(m => m.id !== o.id), o]; save(); closeSheet(); render(true); }, delM: d => { S.measures = S.measures.filter(m => m.id !== d.id); save(); closeSheet(); render(true); },
    photo: () => pickFile('image/*', async f => { try { const p = { id: C.uid(), date: Date.now(), blob: await X.shrink(f) }; await X.DB.addPhoto(p); photos.push(p); render(true); } catch (e) { toast('No se pudo abrir esa imagen.'); } }), photoMenu: d => menu('Foto', [[ui.cmp.includes(d.id) ? 'Quitar de la comparación' : 'Comparar', 'cmp', { id: d.id }], ['Borrar foto', 'delP', { id: d.id }, 'red']]),
    cmp: d => { ui.cmp = ui.cmp.includes(d.id) ? ui.cmp.filter(x => x !== d.id) : [...ui.cmp, d.id].slice(-2); closeSheet(); render(true); if (ui.cmp.length === 1) toast('Elige otra foto para comparar'); }, clearCmp: () => { ui.cmp = []; render(true); }, delP: async d => { if (await ask('Borrar foto', 'No se puede recuperar.', 'Borrar', true)) { await X.DB.delPhoto(d.id); photos = photos.filter(p => p.id !== d.id); ui.cmp = ui.cmp.filter(x => x !== d.id); render(true); } },
    /* app Salud */
    health: async () => {
      if (NAT) return syncHealth(true);
      let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { }
      if (C.isHealth(t)) return healthIn(t);
      sheet('Traer de Salud', `<div class="form"><p>No encuentro los datos copiados. Haz esto en el iPhone:</p>${hSteps}<label class="f">Si no te deja, pégalos aquí<textarea id="hp" rows="4" placeholder="Mantén pulsado y toca Pegar"></textarea></label><button class="btn primary" data-a="healthGo">Traer</button></div>`);
    }, dash: d => { if (d.k === 'time' || d.k === 'vol') ui.prog = 'resumen'; else { ui.prog = 'salud'; if (HE[d.k]) ui.hk = d.k; } go('#/progreso'); }, healthGo: () => { const t = $('#hp').value; if (!C.isHealth(t)) return toast('Pega primero lo que copia el atajo.'); healthIn(t); },
    /* datos */
    importFile: () => pickFile('.json,application/json,.csv,.tsv,.txt,text/csv,text/comma-separated-values,text/plain,application/vnd.ms-excel', l => Promise.all(l.map(f => f.text())).then(doImport), true), csv: () => X.download(`magna-${stamp()}.csv`, C.toCSV(S), 'text/csv'), backup: () => X.download(`magna-copia-${stamp()}.json`, JSON.stringify({ ...S, active: null }), 'application/json'),
    restore: () => pickFile('.json,application/json', f => f.text().then(doRestore)),
    wipe: async () => { if (await ask('Borrar todo', 'Se borrarán entrenamientos, rutinas, medidas y fotos de este dispositivo. No se puede deshacer.', 'Borrar todo', true)) { S = C.defaults(); U.s = S.settings; photos = []; await X.DB.clearPhotos(); theme(); save(); go('#/'); } },
    notif: async () => { if (!('Notification' in window)) return toast('Este navegador no admite avisos.'); const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Avisos activados' : 'El navegador ha bloqueado los avisos.'); render(true); },
    calcPlates: () => { sheet('Discos por lado', `<div class="form"><label class="f">Peso total (${S.settings.unit})<input id="cp" inputmode="decimal" value="${U.show(U.w(100))}"></label><div id="cpo"></div></div>`); const f = () => $('#cpo').innerHTML = X.barbell(U.toKg(U.num($('#cp').value) || 0), S.settings.bar, S.settings.plates); $('#cp').oninput = f; f(); },
    calcRM: () => { sheet('1RM y porcentajes', `<div class="form"><div class="g2"><label class="f">Peso (${S.settings.unit})<input id="ck" inputmode="decimal" value="${U.show(U.w(80))}"></label><label class="f">Repeticiones<input id="cr" inputmode="numeric" value="6"></label></div><div id="cro"></div></div>`); const f = () => { const r = C.e1rm(U.toKg(U.num($('#ck').value)) || 0, U.num($('#cr').value) || 0, S.settings.formula); $('#cro').innerHTML = `<p class="big">${U.fw(C.round(r, 0.1))}</p><table class="log"><tbody>${[95, 90, 85, 80, 75, 70, 65, 60, 50].map(p => `<tr><th>${p}</th><td>por ciento</td><td>${U.fw(C.round(r * p / 100, 0.5))}</td></tr>`).join('')}</tbody></table>`; }; $('#ck').oninput = $('#cr').oninput = f; f(); },
    demo: () => { demo(); save(); go('#/'); }, clearDemo: async () => { if (await ask('Quitar datos de ejemplo', 'Se borrará todo lo que hay ahora, también lo que hayas añadido tú.', 'Borrar y empezar', true)) { S = C.defaults(); U.s = S.settings; save(); go('#/'); } }
  };
  /* lleva el peso a las series pendientes del mismo tipo; devuelve cuáles ha cambiado */
  const carry = (o, j) => { const s = o.sets[j], out = []; o.sets.forEach((x, n) => { if (n > j && !x.done && x.t === s.t) { x.kg = s.kg; out.push(n); } }); return out; };
  const recalc = () => S.workouts.forEach(w => { w.prs = C.prsOf(S, w).map(p => ({ ex: p.ex, k: p.k, v: p.v })); });
  function exForm(e) { const edit = e.id && e.custom; sheet(edit ? 'Editar ejercicio' : 'Crear ejercicio', `<div class="form"><label class="f">Nombre<input id="xn" value="${esc(e.name)}"></label><div class="g2"><label class="f">Equipo<select id="xe">${opts(D.EQUIP, e.eq)}</select></label><label class="f">Músculo principal<select id="xm">${opts(D.MUSCLES, e.m)}</select></label></div><label class="f">Qué se registra<select id="xt">${opts(D.TYPES, e.type)}</select></label><fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:14px;margin-bottom:8px">Músculos secundarios</legend><div class="g2" style="gap:6px">${Object.entries(D.MUSCLES).map(([k, l]) => `<label class="row"><input type="checkbox" name="xs" value="${k}" ${e.s.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset><div class="row">${edit ? `<button class="btn danger" data-a="delEx" data-id="${esc(e.id)}">Quitar</button>` : ''}<button class="btn primary grow" data-a="saveEx" data-id="${edit ? esc(e.id) : ''}">Guardar</button></div></div>`); }
  /* copia completa: si aún no hay nada apuntado, entra sin preguntar */
  async function doRestore(text) {
    try {
      const o = JSON.parse(text); if (!Array.isArray(o.workouts) || !Array.isArray(o.routines) || !o.settings) throw 0;
      const empty = S.demo || !(S.workouts.length || S.routines.length || S.measures.length || S.active);
      if (!empty && !(await ask('Restaurar copia', `La copia tiene ${o.workouts.length} entrenamientos y ${o.routines.length} rutinas. Sustituirá los datos actuales.`, 'Restaurar', true))) return;
      S = migrate(o); S.active = null; U.s = S.settings; theme(); save(); persist(); hLast = 0; syncHealth(); go('#/'); toast(empty ? `${o.workouts.length} entrenamientos listos` : 'Copia restaurada');
    } catch (e) { toast('Ese archivo no es una copia de MAGNA.'); }
  }
  /* acepta varios archivos a la vez: entrenamientos y medidas */
  async function doImport(texts) {
    const full = texts.find(t => /^\s*\{/.test(t)); if (full) { let o; try { o = JSON.parse(full); } catch (e) { } return o && o.m === 1 && Array.isArray(o.r) ? importRoutines(o) : doRestore(full); }
    try {
      if (S.demo) { if (!(await ask('Quitar datos de ejemplo', 'Antes de traer tu historial se borran los entrenos inventados, para que no se mezclen con los tuyos.', 'Borrar y seguir'))) return; S = { ...C.defaults(), settings: S.settings }; U.s = S.settings; save(); }
      const isM = texts.filter(C.isMeasures), isW = texts.filter(t => !C.isMeasures(t)); let nm = 0;
      isM.forEach(t => { const m = C.importMeasures(S, t); S.measures = m.measures; nm += m.n; });
      if (nm) { save(); render(true); } const med = nm ? `${nm} ${nm > 1 ? 'registros' : 'registro'} de medidas` : '';
      if (!isW.length) return toast(med ? `Importado: ${med}` : 'Esas medidas ya estaban importadas.');
      let n = 0;
      for (const text of isW) {
        const r = C.importCSV(S, text, S.settings.unit); if (!r.workouts.length) { toast(r.dup ? 'Esos entrenamientos ya estaban importados.' : 'No he encontrado entrenamientos en el archivo.'); continue; }
        if (!(await ask('Importar historial', `Entrenamientos nuevos: ${r.workouts.length}. ${r.dup ? `Ya los tenías: ${r.dup}. ` : ''}${r.custom.length ? `Ejercicios que se crearán como tuyos por no estar en la biblioteca: ${r.custom.length}. ` : ''}${r.bad ? `Filas que no se han podido leer: ${r.bad}. ` : ''}${med ? `También ${med}.` : ''}`, 'Importar'))) continue;
        if (r.odd.length) {
          const nameOf = id => (r.custom.find(c => c.id === id) || ex(id)).name, l = r.odd.slice(0, 6).map(o => `${nameOf(o.ex)}, ${X.date(o.date)}: ${nf(o.k === 'kg' ? U.w(o.now) : o.now)} ${o.k === 'kg' ? S.settings.unit : 'repeticiones'}, pasaría a ${nf(o.k === 'kg' ? U.w(o.fix) : o.fix)}`);
          if (await ask(r.odd.length > 1 ? `${r.odd.length} datos parecen erratas` : 'Un dato parece una errata', `${l.join('. ')}. ${r.odd.length > 6 ? `Y ${r.odd.length - 6} más. ` : ''}Se usaría el dato de la serie de al lado.`, 'Corregir', false, 'Dejar como está')) r.odd.forEach(o => o.set[o.k] = o.fix);
        }
        S.workouts.push(...r.workouts); S.custom.push(...r.custom); n += r.workouts.length;
      }
      if (!n) return; recalc(); save(); persist(); go('#/'); toast('Historial importado');
      if (!S.routines.length) setTimeout(() => makeFromHistory(), 300);
    } catch (e) { toast(e.message || 'No se pudo leer el archivo.'); }
  }
  const withRange = items => items.map(i => { const r = i.sets.filter(s => s.t !== 'w' && +s.reps).map(s => +s.reps); if (!r.length) return i; const hi = Math.max(...r); return { ...i, rmin: Math.max(1, Math.min(Math.min(...r), hi - 2)), rmax: hi }; });
  async function makeFromHistory() {
    const last = C.sorted(S), lim = last[0] ? last[0].start - 45 * C.DAY : 0, seen = new Map(); last.filter(w => w.start >= lim).forEach(w => { const k = C.norm(w.title); if (!seen.has(k)) seen.set(k, w); });
    const l = [...seen.values()].filter(w => !S.routines.some(r => C.norm(r.name) === C.norm(w.title))).slice(0, 12); if (!l.length) return toast('Tus entrenamientos recientes ya tienen rutina.');
    if (!(await ask('Crear rutinas desde tu historial', `A partir de tus últimas sesiones puedo crear ${l.length === 1 ? 'esta rutina' : `estas ${l.length} rutinas`}: ${l.map(w => w.title).join(', ')}.`, 'Crear'))) return;
    const f = { id: C.uid(), name: 'De mi historial' }; S.folders.push(f); l.sort((a, b) => C.norm(a.title).localeCompare(C.norm(b.title), 'es', { numeric: true })).forEach(w => { const r = { id: C.uid(), name: w.title, folderId: f.id, notes: '', items: withRange(C.asRoutineItems(w)) }; S.routines.push(r); S.workouts.forEach(x => { if (!x.routineId && C.norm(x.title) === C.norm(w.title)) x.routineId = r.id; }); }); save(); go('#/rutinas'); toast('Rutinas creadas');
  }
  /* Cuatro meses de entrenamientos ficticios para ver la app en marcha */
  function demo() {
    S = C.defaults(); U.s = S.settings; S.demo = true; const f = { id: C.uid(), name: 'Torso y pierna' }; S.folders.push(f);
    const rs = C.program({ goal: 'musculo', level: 'medio', days: 4, gear: 'gym', min: 60, focus: '', cardio: false }); rs.forEach(r => r.folderId = f.id); S.routines = rs;
    const base = { press_banca: 70, sentadilla: 90, rumano: 80, hip_thrust: 100, prensa: 140, remo_polea: 60, jalon: 60 }; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, ws = C.weekStart(Date.now()), dow = [0, 1, 3, 4];
    for (let k = 16; k >= 0; k--) dow.forEach((dd, j) => { const t = C.addDays(ws, dd - 7 * k) + 18.2 * 36e5; if (t > Date.now() - 6 * 36e5 || (k && rnd() < .1)) return; const r = rs[j], p = 1 + (16 - k) * .013;
      S.workouts.push({ id: C.uid(), routineId: r.id, title: r.name, notes: '', start: t, end: t + (50 + rnd() * 16) * 6e4, items: r.items.map(i => { const st = C.BY_ID[i.ex].eq === 'mancuerna' ? 1 : 2.5, kg = Math.round((base[i.ex] || 20) * p / st) * st; return { ...i, id: C.uid(), sets: i.sets.map((s, n) => ({ t: 'n', kg: C.BY_ID[i.ex].type === 'wr' ? kg : '', reps: Math.max(+i.rmin || 8, Math.round((+i.rmax || 12) - n * .7 - rnd() * 2)), sec: '', km: '', rpe: 7 + Math.min(3, n + Math.round(rnd() * 2) / 2), done: true })) }; }) }); });
    for (let k = 16; k >= 0; k -= 2) S.measures.push({ id: C.uid(), date: C.addDays(ws, -7 * k), kg: C.round(78 + (16 - k) * .12 + rnd() * .5, .1), waist: C.round(84 - (16 - k) * .08, .1) }); recalc();
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) { e.preventDefault(); f(b.dataset); } });
  $('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) closeSheet(); });
  const I = {
    figSeek: el => { if (figOn) { figOn = false; figBtn(); } figPh = Math.min(.999, el.value / 1000); figPaint(); },
    set: (el, d) => { const s = it(d).sets[+d.j]; s[d.k] = d.k === 'sec' ? X.parseClock(el.value) : d.k === 'kg' ? U.toKg(U.num(el.value)) : d.k === 'km' ? U.toKm(U.num(el.value)) : d.k === 'rpe' ? (U.num(el.value) === '' ? '' : Math.min(10, U.num(el.value))) : U.num(el.value) === '' ? '' : Math.round(U.num(el.value)); if (d.k === 'reps' && mode() === 'routine') { delete s.lo; delete s.hi; } touched(); if (el.classList.contains('num')) el.style.setProperty('--n', numLen(el.value)); },
    note: (el, d) => { it(d).note = el.value; grow(el); touched(); }, range: (el, d) => { it(d)[d.k] = U.num(el.value); it(d).sets.forEach(s => { delete s.lo; delete s.hi; }); }, title: el => { cur().title = el.value; touched(); }, name: el => { draft.obj.name = el.value; }, notes: el => { draft.obj.notes = el.value; }, folder: el => { draft.obj.folderId = el.value || null; },
    start: el => { const t = C.parseDate(el.value), o = draft.obj; if (isFinite(t)) { o.end = t + o.end - o.start; o.start = t; } }, mins: el => { draft.obj.end = draft.obj.start + (U.num(el.value) || 1) * 6e4; },
    libq: el => { ui.lib.q = el.value; lib(); }, libm: el => { ui.lib.m = el.value; lib(); }, libe: el => { ui.lib.eq = el.value; lib(); }, exnote: (el, d) => { if (el.value.trim()) S.exNotes[d.id] = el.value; else delete S.exNotes[d.id]; save(); }, rep: el => { ui.rep = el.value; render(true); }
  };
  const lib = () => { const l = $('#sheet').open ? $('#sheet #lib') : $('#lib'); if (l) l.innerHTML = libList(!!l.dataset.pick); };
  document.addEventListener('input', e => { const d = e.target.dataset; if (d.in && I[d.in]) I[d.in](e.target, d); });
  document.addEventListener('change', e => {
    const el = e.target, d = el.dataset;
    if (d.in === 'set') { const s = it(d)?.sets[+d.j]; if (!s) return; el.value = val(d.k, s[d.k]); if (mode() === 'live' && $('.foco')) { if (d.k === 'kg') carry(it(d), +d.j); save(); sync(); } else if (mode() === 'live' && d.k === 'kg') { carry(it(d), +d.j).forEach(n => { const inp = $(`#main input[data-k=kg][data-i="${d.i}"][data-j="${n}"]`); if (inp) inp.value = val('kg', it(d).sets[n].kg); }); save(); const o = it(d), sec = $('#it-' + CSS.escape(o.id)), nx = o.sets.find(x => !x.done), bb = sec && $('.barbell', sec); if (sec && ex(o.ex).eq === 'barra' && nx && +nx.kg > 0) { const h = X.barbell(+nx.kg, S.settings.bar, S.settings.plates); bb ? bb.outerHTML = h : $('.sets', sec).insertAdjacentHTML('beforebegin', h); } } }
    if (d.in === 'cfg') {
      const k = d.k, s = S.settings, v = el.type === 'checkbox' ? el.checked : el.value, list = String(v).split('/').map(x => x.trim()).filter(Boolean);
      if (k === 'plates') { const p = list.map(U.num).filter(n => n > 0).map(U.toKg); if (p.length) s.plates = p; } else if (k === 'warmup') { const w = list.map(x => x.match(/^(\d+)\s*x\s*(\d+)$/i)).filter(Boolean).map(m => ({ p: Math.min(95, +m[1]), r: +m[2] })); if (w.length) s.warmup = w; else toast('Usa el formato 50x8 / 70x5.'); }
      else if (k === 'bar') s.bar = U.toKg(U.num(v)) || 20; else if (['rest', 'weekGoal', 'setGoal'].includes(k)) s[k] = k === 'rest' ? +v : Math.max(1, Math.round(U.num(v)) || s[k]); else s[k] = v;
      save(); theme(); wake(); render(true);
    }
  });
  document.addEventListener('focusin', e => { if (e.target.dataset?.in === 'set') setTimeout(() => e.target.select?.(), 0); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.in === 'set') { e.preventDefault(); const l = $$('[data-in=set]'), n = l[l.indexOf(e.target) + 1]; n ? n.focus() : e.target.blur(); } });

  render(); wake();
  persist(); syncHealth();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    /* versión nueva: se aplica sola si no estás a mitad de algo */
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !S.active && !draft && !$('#sheet').open) location.reload(); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); })).catch(() => { });
  }
})();
