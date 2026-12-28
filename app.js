// Pantallas, registro y guardado.
{
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const today = () => ymd(new Date());
  const fmt = (n, d = 0) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const DAY = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], DAYL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const nice = s => toDate(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  // ---- Estado ----
  const S = { profile: null, sessions: {}, checkins: {}, months: {} };
  let ui = { tab: 'hoy', step: 0, form: null, day: null, live: null, min: null, int: null, chk: null, foodDay: null, ask: null };
  const sessions = () => Object.values(S.sessions), checkins = () => Object.values(S.checkins).sort((a, b) => a.date < b.date ? -1 : 1);
  const days = () => Object.assign({}, ...Object.values(S.months).map(m => m.d || {}));
  const kgNow = () => { const c = checkins().filter(c => c.weight); return c.length ? c[c.length - 1].weight : S.profile.weight; };
  // Perfil vigente, con el peso y el plazo al día
  const P = () => ({ ...S.profile, elapsed: Math.floor(daysBetween(S.profile.goalAt || S.profile.start, today()) / 7) });
  const nut = () => nutrition(P(), kgNow());

  // ---- Guardado: todo vive en este teléfono ----
  function save(kind, id, val) {
    if (kind === 'profile') S.profile = val; else if (val === null) delete S[kind][id]; else S[kind][id] = val;
    if (!lsSet('plan-data', S)) toast('No se pudo guardar. Libera espacio o sal del modo privado.');
  }
  function saveDay(date, patch) {
    const m = date.slice(0, 7), cur = S.months[m] || { d: {} };
    save('months', m, { d: { ...cur.d, [date]: { ...(cur.d[date] || {}), ...patch } } });
  }

  function boot() {
    ui.live = lsGet('plan-live'); const f = lsGet('plan-form'); if (f) { ui.form = f.form; ui.step = f.step; }
    Object.assign(S, lsGet('plan-data') || {});
    navigator.storage?.persist?.().catch(() => {}); // pide al sistema no borrar los datos
    render();
    if (ui.live?.c && ui.live.c.left == null) runC(); else if (ui.live?.t) runT(ui.live.t); // retoma el descanso si la app se recargó
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  let askInstall = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; if (ui.tab === 'perfil' && !ui.form) render(); });
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const installHelp = () => installed() ? '' : `<section class="stack"><h2>Instalar en tu celular</h2>${askInstall ? '<div><button class="pri" data-a="install">Instalar app</button></div>' : '<p><b>iPhone:</b> abre esta página en Safari, toca Compartir y luego Agregar a inicio.</p><p><b>Android:</b> abre esta página en Chrome, toca el menú y luego Instalar app o Agregar a la pantalla principal.</p>'}<p class="mut sm">En iPhone, instálala antes de llenar tu información: la app instalada guarda sus datos aparte de Safari.</p></section>`;

  let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 4200); };

  // ---- Formulario ----
  const DEF = { name: '', goal: '', sex: '', age: '', height: '', weight: '', waist: '', target: '', weeks: 12, health: [], cleared: false, daily: 'sed', days: [0, 2, 4], minutes: 45, intensity: 'moderada', exp: 'nuevo', equip: [], avoid: [], cardio: ['caminar'], diet: 'omni', allergy: [], meals: 4, cook: 30, every: 7 };
  const chips = (k, type, opts, legend, hint) => `<fieldset><legend>${legend}</legend>${hint ? `<p class="mut sm" style="margin:-4px 0 8px">${hint}</p>` : ''}<div class="chips">${opts.map(([v, t]) => {
    const f = ui.form[k], on = Array.isArray(f) ? f.includes(v) : f === v;
    return `<label><input type="${type}" name="${k}" id="f-${k}-${v}" data-f="${k}" value="${v}" ${on ? 'checked' : ''}>${t}</label>`;
  }).join('')}</div></fieldset>`;
  const field = (k, label, unit, min, max, step = 1, opt) => `<div><label for="f-${k}">${label}${opt ? ' <span class="mut">(opcional)</span>' : ''}</label><input id="f-${k}" data-f="${k}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${esc(ui.form[k])}" placeholder="${unit}"></div>`;
  const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  const slider = (id, data, v, label) => `<div class="slide"><label for="${id}">${label}</label><output for="${id}" id="${id}-o">${dur(+v || 0)}</output><input id="${id}" ${data} type="range" min="0" max="120" step="5" value="${+v || 0}" style="--p:${(+v || 0) / 1.2}%" aria-valuetext="${dur(+v || 0)}"><div class="ends" aria-hidden="true"><span>0</span><span>30 min</span><span>1 h</span><span>1 h 30</span><span>2 h</span></div></div>`;
  const noNum = f => f.health.includes('embarazo') || f.health.includes('tca');
  const STEPS = [
    ['¿Cuál es tu meta?', f => chips('goal', 'radio', Object.entries(GOALS), 'Elige la más importante ahora', 'Puedes cambiarla cuando quieras sin perder tu historial.') + `<div><label for="f-name">¿Cómo te llamas? <span class="mut">(opcional)</span></label><input id="f-name" data-f="name" maxlength="40" value="${esc(f.name)}"></div>`,
      f => f.goal ? '' : 'Elige una meta para continuar.'],
    ['Sobre ti', f => `<div class="grid">${field('age', 'Edad', 'años', 18, 90)}${field('height', 'Estatura en cm', 'cm', 130, 220)}${field('weight', 'Peso actual en kg', 'kg', 35, 250, .1)}${field('waist', 'Cintura en cm', 'cm', 45, 200, .5, true)}</div>`
      + chips('sex', 'radio', [['h', 'Hombre'], ['m', 'Mujer'], ['x', 'Prefiero no decir']], 'Sexo para la fórmula de calorías', 'La ecuación cambia según el sexo; los dibujos también. Si prefieres no decirlo, uso el punto medio.')
      + chips('daily', 'radio', [['sed', 'Casi todo sentado'], ['lig', 'Camino o estoy de pie a ratos'], ['act', 'De pie la mayor parte'], ['muy', 'Trabajo físico']], 'Tu día sin contar el ejercicio'),
      f => !(f.age && f.height && f.weight && f.sex) ? 'Faltan edad, estatura, peso o sexo.' : f.age < 18 ? 'Esta app calcula planes para mayores de 18 años. Si eres menor, pide un plan a tu pediatra o a un nutriólogo.' : f.age > 90 || f.height < 130 || f.height > 220 || f.weight < 35 || f.weight > 250 || (f.waist && (f.waist < 45 || f.waist > 200)) ? 'Revisa las medidas: alguna está fuera de rango.' : ''],
    ['Tu salud', () => chips('health', 'checkbox', [['sintomas', 'Dolor de pecho, desmayos o falta de aire inusual'], ['corazon', 'Enfermedad del corazón o presión alta'], ['diabetes', 'Diabetes'], ['rinon', 'Enfermedad renal'], ['embarazo', 'Embarazo o lactancia'], ['tca', 'He tenido un trastorno alimentario']], 'Marca lo que aplique', 'Si nada aplica, continúa. Estas respuestas cambian el plan para cuidarte.')
      + `<div id="hl"></div>` + chips('avoid', 'checkbox', [['k', 'Rodilla'], ['l', 'Espalda baja'], ['s', 'Hombro']], '¿Alguna zona con molestia?', 'Quito los ejercicios que más la cargan.'), () => ''],
    ['Meta y plazo', f => {
      if (noNum(f)) return '<p class="note">Tu plan no usará calorías ni metas de peso. Se enfoca en moverte bien, comer variado y descansar.</p>' + every();
      const w = ['grasa', 'musculo'].includes(f.goal);
      return (w ? `<div class="grid">${field('target', 'Peso meta en kg', 'kg', 35, 250, .1, true)}${field('weeks', '¿En cuántas semanas?', 'semanas', 4, 104)}</div><div id="real" class="note"></div>` : `<div class="grid">${field('weeks', '¿Cuántas semanas dura esta etapa?', 'semanas', 4, 104)}</div><p class="note">Para esta meta importan más tus marcas y tu constancia que el número en la báscula.</p>`) + every();
    }, f => {
      if (!f.weeks || f.weeks < 4 || f.weeks > 104) return 'El plazo va de 4 a 104 semanas.';
      if (noNum(f) || !f.target || !['grasa', 'musculo'].includes(f.goal)) return '';
      const low = 18.5 * (f.height / 100) ** 2;
      if (f.goal === 'grasa' && f.target >= f.weight) return 'Para perder grasa, la meta debe ser menor que tu peso actual.';
      if (f.goal === 'grasa' && f.target < low) return `Para tu estatura, el mínimo saludable ronda ${fmt(low, 1)} kg. Elige una meta igual o mayor.`;
      if (f.goal === 'musculo' && f.target <= f.weight) return 'Para ganar músculo, la meta debe ser mayor que tu peso actual.';
      return '';
    }],
    ['Tu entrenamiento', f => chips('days', 'checkbox', DAYL.map((d, i) => [i, d[0].toUpperCase() + d.slice(1)]), '¿Qué días puedes entrenar?', 'De 2 a 6 días.')
      + slider('f-minutes', 'data-f="minutes"', f.minutes, '¿Cuánto tiempo puedes hacer al día?')
      + chips('intensity', 'radio', [['suave', 'Suave'], ['moderada', 'Moderada'], ['alta', 'Alta']], 'Intensidad')
      + chips('exp', 'radio', [['nuevo', 'Empiezo o regreso'], ['algo', 'De 6 meses a 2 años'], ['avanzado', 'Más de 2 años']], 'Experiencia con fuerza')
      + chips('equip', 'checkbox', [['b', 'Bandas'], ['m', 'Mancuernas'], ['p', 'Barra de dominadas'], ['g', 'Gimnasio completo']], 'Equipo disponible', 'Sin marcar nada, el plan usa tu peso corporal.')
      + chips('cardio', 'checkbox', Object.entries(CARDIO), 'Cardio que sí harías'),
      f => f.days.length < 2 || f.days.length > 6 ? 'Elige entre 2 y 6 días.' : !f.minutes ? 'Con 0 minutos no hay entrenamiento. Mueve la barra: 5 minutos ya sirven para empezar.' : !f.cardio.length ? 'Elige al menos un tipo de cardio.' : ''],
    ['Tu comida', () => chips('diet', 'radio', [['omni', 'Como de todo'], ['vegetariano', 'Vegetariana'], ['vegano', 'Vegana']], 'Tipo de alimentación')
      + chips('allergy', 'checkbox', [['huevo', 'Huevo'], ['lacteos', 'Lácteos'], ['gluten', 'Gluten'], ['pescado', 'Pescado y mariscos'], ['nueces', 'Nueces y almendras'], ['cacahuate', 'Cacahuate'], ['soya', 'Soya']], 'Alergias o alimentos que evitas', 'El menú excluye estos ingredientes. Con alergia grave, revisa siempre las etiquetas.')
      + chips('meals', 'radio', [[3, '3 comidas'], [4, '3 y una colación'], [5, '3 y dos colaciones']], 'Comidas al día')
      + chips('cook', 'radio', [[15, 'Hasta 15 min'], [30, 'Hasta 30 min']], 'Tiempo para cocinar cada vez'), () => ''],
  ];
  const every = () => chips('every', 'radio', [[7, 'Cada semana'], [14, 'Cada 2 semanas']], '¿Cada cuánto actualizamos tus datos?');
  const NUMK = ['age', 'height', 'weight', 'waist', 'target', 'weeks', 'days', 'minutes', 'meals', 'cook', 'every'];

  function formView() {
    const f = ui.form, [title, body] = STEPS[ui.step], last = ui.step === STEPS.length - 1;
    return `<header><div class="in"><div class="top"><b>${S.profile ? 'Actualizar mi plan' : 'Mi plan en marcha'}</b>${S.profile ? '<button data-a="cancel">Cancelar</button>' : ''}</div><h1>${title}</h1>${ui.step === 0 && !S.profile ? '<p style="margin-top:10px">Seis pasos y tendrás tu entrenamiento y tu menú de la semana.</p>' : ''}<div class="steps" role="img" aria-label="Paso ${ui.step + 1} de ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i <= ui.step ? 'on' : ''}"></i>`).join('')}</div>${ART.scene(['run', 'calf', 'rest', 'climb', 'squat', 'c'][ui.step])}</div></header>
    <main class="in"><section class="stack" style="gap:28px">${body(f)}<p class="err" id="ferr" role="alert"></p><div class="row">${ui.step ? '<button data-a="back">Atrás</button>' : ''}<button class="pri" data-a="next">${last ? 'Crear mi plan' : 'Continuar'}</button></div>${ui.step === 0 && !S.profile ? '<p class="mut sm">Este plan orienta a adultos sanos y no sustituye a un médico ni a un nutriólogo.</p>' : ''}</section>${ui.step === 0 && !S.profile ? installHelp() : ''}</main>`;
  }
  function formHints() {
    const f = ui.form; if (!f) return;
    const hl = $('#hl');
    if (hl) hl.innerHTML = [
      f.health.includes('sintomas') && '<p class="warn">Consulta a un médico antes de hacer ejercicio con esfuerzo. Mientras tanto, el plan solo incluye caminata suave. Si tienes dolor de pecho ahora, llama al 911.</p>',
      f.health.includes('tca') && '<p class="note">El plan ocultará calorías, gramos y peso. Te conviene llevarlo junto con tu terapeuta o nutriólogo.</p>',
      f.health.includes('embarazo') && '<p class="note">El plan no recorta calorías ni pide peso. Confirma el ejercicio con tu ginecólogo.</p>',
      f.health.includes('diabetes') && '<p class="note">Si usas insulina o sulfonilureas, el ejercicio y los cambios de dieta pueden bajar tu glucosa. Acuerda los ajustes con tu médico.</p>',
      f.health.includes('corazon') && '<p class="note">El plan evita la intensidad alta. Pide a tu médico el visto bueno para empezar.</p>',
      f.health.includes('rinon') && '<p class="note">Tu médico debe fijar la proteína. El plan la limita mientras tanto.</p>',
    ].filter(Boolean).join('<br>');
    const r = $('#real');
    if (r) {
      if (!f.target || STEPS[3][2](f)) { r.textContent = STEPS[3][2](f) || 'Sin peso meta, el plan usa un ritmo moderado.'; return; }
      const n = nutrition({ ...f, elapsed: 0 }, f.weight);
      r.textContent = n.limited && n.eta ? `En ${f.weeks} semanas exigiría un cambio demasiado rápido. A un ritmo seguro tomaría unas ${n.eta} semanas, y así lo calcula el plan.`
        : n.eta ? `Es realista: unas ${n.eta} semanas, con un cambio de ${fmt(Math.abs(n.rate), 2)} kg por semana.` : 'El plan usará un ritmo moderado.';
    }
  }
  function finishForm() {
    const f = ui.form, old = S.profile, wt = noNum(f) || !['grasa', 'musculo'].includes(f.goal) ? '' : f.target;
    const newGoal = !old || old.goal !== f.goal || old.target !== wt || old.weeks !== f.weeks;
    const p = { ...f, target: wt, start: old?.start || (f.days.some(d => d >= dow(today())) ? today() : addDays(monday(today()), 7)), goalAt: newGoal ? today() : old.goalAt, reviewed: today(), adj: old?.adj || 0, adjAt: old?.adjAt || null, theme: old?.theme || 'tartan', swaps: old && old.days.join() === f.days.join() && old.goal === f.goal ? old.swaps || {} : {}, food: old?.food || {}, startWeight: old?.startWeight || f.weight };
    delete p.elapsed;
    save('profile', '', p);
    if (!noNum(f) && (!old || kgNow() !== f.weight)) save('checkins', today(), { date: today(), at: Date.now(), weight: f.weight, waist: f.waist || null, first: !old });
    ui.form = null; ui.step = 0; lsSet('plan-form', null); ui.tab = 'hoy'; ui.min = ui.int = ui.day = null;
    render(); scrollTo(0, 0); toast(old ? 'Plan actualizado.' : 'Tu plan está listo.');
  }

  // ---- Banners ----
  const go2 = (tab, art, t, sub, frac) => `<button class="ban b-${tab}" data-a="${tab === 'check' ? 'check' : 'tab'}" data-v="${tab}"><span><b>${t}</b><small>${sub}</small></span>${ART.tile(art)}${frac == null ? '' : `<i class="fill"><i style="width:${clamp(frac, 0, 1) * 100}%"></i></i>`}</button>`;
  const moreBad = a => { const p = P(); return (p.allergy || []).includes(a) || (p.diet !== 'omni' && a === 'carne') || (p.diet === 'vegano' && ['huevo', 'lacteos'].includes(a)); };
  const top = t => `<div class="top"><b>${t}</b><button class="ava" data-a="tab" data-v="perfil"><img src="perfil.png" alt="" width="32" height="32">Perfil</button></div>`;

  function due() {
    const c = checkins(), last = c.length ? c[c.length - 1].date : S.profile.start;
    return daysBetween(last, today()) >= (S.profile.every || 7);
  }
  const doneOn = d => sessions().find(s => s.date === d && !s.extra);

  // ---- Sueño: rosca de horas y minutos ----
  const hm = h => { const m = mins(h); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  function sleepNote(d) {
    if (!d.sleep && !d.nap) return '';
    const tot = d.nap ? `En total dormiste ${hm(mins(d.sleep) / 60 + mins(d.nap) / 60)}. ` : '', m = 420 - mins(d.sleep) - mins(d.nap);
    return `<p class="sm" style="margin-top:10px">${tot}${slept(d) ? '<b>Meta de sueño cumplida: +5 puntos.</b>' : !d.sleep ? 'Anota también tu noche para saber si llegas a la meta.' : mins(d.sleep) < 360 ? 'La siesta ayuda, pero no reemplaza la noche: para la meta duerme al menos 6 h en la noche.' : `Para la meta te falta dormir ${hm(m / 60)}. Una siesta puede completarla.`}</p>`;
  }
  const ROW = 44, wv = w => clamp(Math.round(w.scrollTop / ROW), 0, w.children.length - 1);
  const mark = w => { const v = wv(w); if (w.dataset.at === String(v)) return; w.dataset.at = v; w.setAttribute('aria-valuenow', v); w.setAttribute('aria-valuetext', `${v} ${w.dataset.u}`); [...w.children].forEach((c, i) => c.classList.toggle('on', i === v)); };
  function openPick(k) {
    const nap = k === 'nap', cur = (days()[today()] || {})[k], m = mins(cur ?? (nap ? .5 : 7.5));
    const col = (id, n, u, l) => `<div class="wc"><div class="whl" id="${id}" tabindex="0" role="spinbutton" aria-label="${l}" aria-valuemin="0" aria-valuemax="${n}" data-u="${l.toLowerCase()}">${[...Array(n + 1)].map((_, i) => `<div>${id === 'w-m' ? pad(i) : i}</div>`).join('')}</div><b>${u}</b></div>`;
    const D = $('#pick'); D.dataset.k = k;
    D.innerHTML = `<h2 id="pt">${nap ? '¿Cuánto duró tu siesta?' : '¿Cuánto dormiste anoche?'}</h2><div class="wheels">${col('w-h', nap ? 4 : 16, 'h', 'Horas')}${col('w-m', 59, 'min', 'Minutos')}</div><p class="sm mut">${nap ? 'Si tomaste varias, súmalas. Para rendir mejor, la evidencia apunta a siestas de 30 a 60 min, al menos 1 h antes de entrenar.' : 'Solo el sueño de la noche. La siesta va aparte.'}</p><div class="row"><button class="pri" data-a="savepick">Guardar</button><button data-a="closepick">Cancelar</button>${cur ? '<button class="txt" data-a="delpick">Borrar</button>' : ''}</div>`;
    D.showModal();
    for (const [id, v] of [['#w-h', Math.floor(m / 60)], ['#w-m', m % 60]]) { const w = $(id); w.scrollTop = v * ROW; mark(w); w.onscroll = () => mark(w); w.onclick = e => { const i = [...w.children].indexOf(e.target); if (i >= 0) w.scrollTo({ top: i * ROW, behavior: 'smooth' }); }; w.onkeydown = e => { const s = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key]; if (s) { e.preventDefault(); w.scrollTop = clamp(wv(w) + s, 0, w.children.length - 1) * ROW; mark(w); } }; }
  }
  function setSleep(v) { const k = $('#pick').dataset.k, R = snapR(); $('#pick').close(); saveDay(today(), { [k]: v }); const m = levelUp(R); render(); $(`#b-${k}`)?.focus({ preventScroll: true }); toast(m && !/\+0 puntos|\+-/.test(m) ? m : v == null ? 'Registro borrado.' : k === 'nap' ? 'Siesta guardada.' : 'Sueño guardado.'); }

  function lossNote(R) {
    const t = today(), y = addDays(t, -1), d = days(), a = R.lost.at, L = [], me = d[t] || {};
    if (!R.minus) return ''; // el nivel ganado está protegido
    if (a[t]?.includes('sleep')) L.push(`<b>−5 por dormir poco.</b> Recupéralos con ${hm((LOSE.sleep - mins(me.sleep) - mins(me.nap)) / 60)} de siesta.`);
    if (a[y]?.includes('steps')) L.push(`<b>−5 por caminar poco ayer.</b>`);
    if (a[y]?.includes('miss')) { const free = [...Array(7 - dow(t)).keys()].some(i => { const d = addDays(t, i); return !plannedOn(P(), d) && !doneOn(d); }); L.push(`<b>−5 por no entrenar ayer.</b>${dow(t) && free ? ` Recupéralos ${!plannedOn(P(), t) && !doneOn(t) ? 'con cualquier ejercicio hoy' : 'en un día de descanso'}.` : ''}`); }
    return L.map(x => `<p class="note" style="margin-top:12px">${x}</p>`).join('');
  }
  // ---- Recordatorio para entrenar ----
  const REM = { on: false, at: '18:00', end: '20:00', last: true };
  const hourOf = v => { const [h, m] = v.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
  const AVISOS = window.AVISOS_URL || 'https://avisos.mi-plan-en-marcha.workers.dev'; // servidor de avisos; vacía = el recordatorio no aparece
  const remOf = () => { const r = { ...REM, ...S.profile.rem }; return { ...r, on: r.on && !!localStorage['plan-aviso'] }; };
  const toMin = v => +v.slice(0, 2) * 60 + +v.slice(3), leftText = n => `Te queda${n >= 60 && n < 120 || n === 1 ? '' : 'n'} ${n < 60 ? `${n} min` : hm(n / 60)}`;
  function remText(date, s, R) { // {q} es el tiempo que queda; se llena al mostrar el aviso
    const L = [['{q} para entrenar', `Hoy toca ${s.name.toLowerCase()}. Son ${s.min} minutos.`], ['Tu rutina te está esperando', `{q}. Con ${s.min} minutos cierras el día.`], DUEL ? [`A ${foe(R.level).n} le queda ${life(R)}% de vida`, '{q} para entrenar y bajársela.'] : ['Hoy puedes sumar 50 puntos', `{q} para tu rutina de ${s.min} minutos.`]];
    return { first: L[Math.abs(daysBetween('2026-01-01', date)) % 3], last: ['Última llamada', '{q}. Si ya no alcanzas la rutina completa, 10 minutos también cuentan.'] };
  }
  // Deja listos los textos en el teléfono y le dice al servidor solo días, horas y si ya entrenaste
  let remBusy = null;
  function syncRem() {
    if (!AVISOS || !S.profile || ui.form || !remOf().on) return;
    remBusy = (remBusy || Promise.resolve()).then(async () => {
      const r = remOf(), a = JSON.parse(localStorage['plan-aviso'] || 'null'); if (!r.on || !a) return;
      const t = today(), R = snapR(), days = {};
      for (let w = 0; w < 4; w++) for (const x of weekPlan(P(), addDays(monday(t), w * 7)).days) if (x.date >= t && x.session.min) days[x.date] = remText(x.date, x.session, R);
      const c = await caches.open('avisos'); await c.put('aviso.json', new Response(JSON.stringify({ end: r.end, last: r.last, days })));
      const body = JSON.stringify({ endpoint: a.endpoint, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, at: r.at, end: r.end, last: r.last, days: P().days, done: doneOn(t) ? t : null });
      if (body === a.sent) return;
      const ok = await fetch(`${AVISOS}/aviso/${a.id}`, { method: 'PUT', body }).then(x => x.ok);
      if (ok && localStorage['plan-aviso']) localStorage['plan-aviso'] = JSON.stringify({ ...a, sent: body });
    }).catch(() => {}); // sin internet: se intenta al volver a abrir o al recuperar la conexión
    return remBusy;
  }
  addEventListener('online', syncRem);
  async function remOn() {
    if (!('PushManager' in window) || !('Notification' in window)) return 'Primero agrega la app a tu pantalla de inicio.';
    if (await Notification.requestPermission() !== 'granted') return 'Activa las notificaciones de esta app en los ajustes de tu teléfono.';
    try {
      const key = await fetch(AVISOS + '/llave').then(x => x.ok ? x.text() : Promise.reject()), reg = await navigator.serviceWorker.ready;
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
      localStorage['plan-aviso'] = JSON.stringify({ id: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), endpoint: sub.endpoint });
      save('profile', '', { ...S.profile, rem: { ...REM, ...S.profile.rem, on: true } });
      await syncRem(); if (JSON.parse(localStorage['plan-aviso']).sent) return ''; await remOff(); return 'No se pudo activar. Intenta otra vez.';
    } catch { await remOff(); return 'No se pudo activar. Revisa tu internet.'; }
  }
  async function remOff() {
    const a = JSON.parse(localStorage['plan-aviso'] || 'null'); delete localStorage['plan-aviso'];
    save('profile', '', { ...S.profile, rem: { ...REM, ...S.profile.rem, on: false } });
    await caches.delete('avisos'); await navigator.serviceWorker?.ready.then(r => r.pushManager?.getSubscription()).then(x => x?.unsubscribe()).catch(() => {});
    if (a) await fetch(`${AVISOS}/aviso/${a.id}`, { method: 'DELETE' }).catch(() => {}); // aunque falle, la suscripción ya no existe
  }
  function remBox() {
    if (!AVISOS) return '';
    const r = remOf(), pl = weekPlan(P(), today()), nx = pl.days.find(x => x.date >= today()) || pl.days[0], [a, b] = remText(nx.date, nx.session, snapR()).first.map(x => x.replace('{q}', leftText(toMin(r.end) - toMin(r.at)))), chip = (k, v, l, on) => `<label><input type="radio" name="${k}" id="${k}-${v}" data-rem="${k}" value="${v}" ${on ? 'checked' : ''}>${l}</label>`;
    return `<section class="stack"><h2>Recordatorio para entrenar</h2><fieldset aria-label="Recordatorio para entrenar"><div class="chips">${chip('on', 1, 'Sí', r.on)}${chip('on', 0, 'No', !r.on)}</div></fieldset>
    ${r.on ? `<div class="grid"><div><label for="rat">Avísame a las</label><input id="rat" type="time" data-rem="at" value="${r.at}"></div><div><label for="rend">Mi hora límite</label><input id="rend" type="time" data-rem="end" value="${r.end}"></div></div><fieldset><legend>Avisar otra vez 30 min antes</legend><div class="chips">${chip('last', 1, 'Sí', r.last)}${chip('last', 0, 'No', !r.last)}</div></fieldset>
    <div class="push" aria-label="Ejemplo del aviso"><img src="icon-180.png" alt="" width="38" height="38"><div><b>${a}</b><p>${b}</p></div><small>${hourOf(r.at)}</small></div>` : ''}</section>`;
  }
  const loseBox = () => flags(P()).noNumbers || flags(P()).stop ? '' : `<section class="stack"><h2>Puntos que bajan</h2><p>−5 por faltar a entrenar, dormir poco o caminar muy poco.</p><fieldset aria-label="Puntos que bajan"><div class="chips">${[[1, 'Sí'], [0, 'No']].map(([v, l]) => `<label><input type="radio" name="minus" id="minus-${v}" data-minus="${v}" value="${v}" ${!!S.profile.minus === !!v ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset></section>`;
  function hoy() {
    const p = P(), t = today(), pl = weekPlan(p, t), fl = flags(p), wk = pl.wk, sg = stepsGoal(p, wk);
    const D = days(), d = D[t] || {}, menu = dayMenu(p, t, nut(), p.food);
    const mon = monday(t), done = new Set(sessions().filter(s => s.date >= mon && s.date <= addDays(mon, 6)).map(s => s.date)).size;
    const mealsDone = menu.meals.filter(m => d.meals?.[m.i] || d.extras?.some(e => e.rep === m.i)).length;
    const td = pl.days.find(x => x.date === t), next = pl.days.find(x => x.date > t) || weekPlan(p, addDays(mon, 7)).days[0];
    const fin = doneOn(t), R = rewards(p, sessions(), checkins(), D, t);
    const head = fin ? 'Sesión de hoy completada' : td ? td.session.name : 'Hoy toca descansar';
    const sub = fin ? `${fin.name}. Buen trabajo${p.name ? ', ' + esc(p.name) : ''}.` : td ? `${td.session.min} min, intensidad ${td.session.intensity}${pl.light ? '. Semana ligera para recuperarte' : ''}.` : `El músculo se recupera hoy. Siguiente: ${next.session.name.toLowerCase()}, el ${DAYL[next.dw]}.`;
    const review = daysBetween(p.reviewed || p.start, t) >= 28;
    const art = fin ? 'cheer' : td ? ART.session(td.session) : 'rest';
    return `<header class="big-h"><div class="in">${top(`${DAYL[dow(t)][0].toUpperCase() + DAYL[dow(t)].slice(1)} ${nice(t)}`)}<h1>${head}</h1><p class="lead">${sub}</p><div class="cta">${ui.live ? '<button class="pri" data-a="tab" data-v="entreno">Continuar</button>' : td && !fin ? '<button class="pri" data-a="tab" data-v="entreno">Ver sesión</button>' : '<button class="pri" data-a="tab" data-v="entreno">Ver semana</button>'}</div>${DUEL ? ART.scene(art, won(R.level)) : ART.scene(art)}</div></header>
    <main class="in">
      ${fl.stop ? '<section><div class="warn stack"><p>Marcaste síntomas que un médico debe revisar. Tu plan solo incluye caminata suave por ahora.</p><div><button data-a="cleared">Mi médico ya me autorizó</button></div></div></section>' : ''}
      ${due() ? `<section class="row sp"><div><h2>Toca revisión</h2><p>${fl.noNumbers ? 'Cuéntame cómo te sientes' : 'Registra tu peso y cómo te sientes'} para ajustar el plan.</p></div><button class="pri" data-a="check">Hacer revisión</button></section>` : ''}
      ${review ? '<section class="row sp"><div><h2>Pasaron 4 semanas</h2><p>Confirma tu meta, tus horarios y tu tiempo disponible.</p></div><button class="pri" data-a="edit">Repasar formulario</button></section>' : ''}
      <section class="bans">${go2('entreno', 'lift', 'Entrenos', `${done} de ${pl.days.length} esta semana`, done / pl.days.length)}${go2('comida', 'c', 'Comida', `${mealsDone} de ${menu.meals.length} hoy`, mealsDone / menu.meals.length)}${go2('progreso', 'climb', 'Progreso', p.goal === 'grasa' || p.goal === 'musculo' ? GOALS[p.goal] : 'Tus marcas')}${go2('logros', 'cheer', 'Logros', DUEL ? `${hero(R.level).n} contra ${foe(R.level).n}` : `Nivel ${R.level}, racha de ${R.streak}`, DUEL ? life(R) / 100 : (R.xp - R.from) / (R.to - R.from))}</section>
      <section class="row"><button data-a="eat">Comí otra cosa</button><button data-a="act">Hice otro ejercicio</button></section>
      <section class="two"><div><h2>Registro de hoy</h2><div class="grid" style="margin-top:14px"><div><label for="steps">Pasos</label><input id="steps" data-day="steps" type="number" inputmode="numeric" min="0" max="80000" value="${d.steps ?? ''}" placeholder="Meta: ${fmt(sg)}"></div>${[['sleep', 'Dormí anoche', 'Meta: 7 h o más'], ['nap', 'Siesta', 'Opcional']].map(([k, l, e]) => `<div><span class="lab" id="l-${k}">${l}</span><button class="pick" id="b-${k}" data-a="pick" data-v="${k}" aria-labelledby="l-${k} b-${k}">${d[k] ? hm(d[k]) : `<span class="mut">${e}</span>`}</button></div>`).join('')}</div>${R.lost.at[t]?.includes('sleep') ? '' : sleepNote(d)}${lossNote(R)}</div>
      <div><h2>Comidas de hoy</h2>${menu.meals.map(m => { const x = (d.extras || []).find(e => e.rep === m.i), on = x || d.meals?.[m.i]; return `<div class="row" style="flex-wrap:nowrap;margin-top:10px"><button class="ck" style="width:46px;flex:none" ${x ? `data-a="eat" data-id="${esc(x.id)}" aria-label="Editar ${esc(x.name)}"` : `data-a="ate" data-d="${t}" data-i="${m.i}" aria-label="Marcar ${esc(m.name)}"`} aria-pressed="${!!on}">${on ? 'Sí' : ''}</button><span><b>${SLOTNAME[m.slot]}.</b> ${esc((x || m).name)}</span></div>`; }).join('')}<button class="txt" data-a="tab" data-v="comida">Ver cantidades y recetas</button></div></section>
    </main>`;
  }

  // ---- Entreno ----
  function current() {
    const p = P(), t = today();
    let pl = weekPlan(p, t);
    if (!pl.days.some(x => x.date >= t)) pl = weekPlan(p, addDays(monday(t), 7)); // la semana ya terminó: muestra la siguiente
    const date = ui.day && pl.days.some(x => x.date === ui.day) ? ui.day : (pl.days.find(x => x.date === t) || pl.days.find(x => x.date > t && !doneOn(x.date)) || pl.days[pl.days.length - 1]).date;
    const o = pl.days.find(x => x.date === date);
    return { p, pl, o, s: ui.min || ui.int ? build(p, o, pl.wk, pl.block, pl.light, ui.min || p.minutes || 5, ui.int || pl.intensity) : o.session };
  }
  // Con o sin equipo, por fecha. Solo aparece si cambia algo
  function placePick({ p, pl, o }) {
    const f = on => build({ ...p, homeOn: on ? { [o.date]: 1 } : {} }, o, pl.wk, pl.block, pl.light, p.minutes || 5, pl.intensity), a = f(0), b = f(1), on = !!p.homeOn?.[o.date];
    if (a.type === 'S' ? !p.equip.length : a.mode === b.mode) return '';
    return `<fieldset><legend>¿Con qué cuentas ${o.date === today() ? 'hoy' : 'ese día'}?</legend><div class="chips">${[['', a.type === 'S' ? 'Con mi equipo' : CARDIO[a.mode]], ['1', a.type === 'S' ? 'Calistenia' : 'En casa, sin equipo']].map(([v, t]) => `<label><input type="radio" name="place" id="place-${v || 0}" data-place="${v}" ${on === !!v ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>`;
  }
  // La casilla de peso sale solo donde se carga algo, o si la persona la pide
  const kgOn = id => { const L = ui.live; return !noLoad(id, L.s.home) || (L.kg?.[id] ?? L.log[id].some(x => +x.kg > 0)); };
  const gear = s => [...new Set(s.items.map(i => GEAR[i.id]).filter(Boolean))];
  const exOf = id => EX.find(e => e.id === id) || { id, name: id.replace(/^x:/, ''), pat: 'bi' }; // x: ejercicio escrito a mano
  const exName = id => exOf(id).name;
  const vid = e => `<a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('técnica ' + e.name)}">Buscar técnica en video</a>`;
  // ---- Otra actividad ----
  const actArt = n => /camin|sender/i.test(n) ? 'walk' : /yoga|pilates|estira/i.test(n) ? 'rest' : /pesa|crossfit|box/i.test(n) ? 'curl' : /escal/i.test(n) ? 'climb' : /remo/i.test(n) ? 'row' : 'run';
  const wide = (a, t, s, art, c = '') => `<button class="ban wide ${c}" data-a="${a}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${ART.tile(art)}</button>`;
  const fold = (t, html) => `<details class="fold"><summary>${t}</summary><div>${html}</div></details>`;
  function actView() {
    const A = ui.act, planned = weekPlan(P(), A.date).days.some(x => x.date === A.date) && !doneOn(A.date);
    return `<header><div class="in"><div class="top"><b>Otro ejercicio</b><button data-a="unact">Cancelar</button></div><h1>¿Qué hiciste?</h1><p class="lead">Cuenta para tu semana, tu racha y tus puntos.</p>${ART.scene(actArt(A.name))}</div></header>
    <main class="in"><section class="stack" style="gap:22px"><div><label for="a-name">Actividad</label><input id="a-name" data-act="name" maxlength="50" value="${esc(A.name)}" placeholder="Escribe cualquiera: fútbol, baile, escalada…" list="acts" autocomplete="off"><datalist id="acts">${ACTS.map(a => `<option value="${a}">`).join('')}</datalist></div>
      <div class="grid"><div><label for="a-min">Minutos</label><input id="a-min" data-act="min" type="number" inputmode="numeric" min="5" max="600" value="${esc(A.min)}"></div><div><label for="a-rpe">Esfuerzo</label><select id="a-rpe" data-act="rpe">${[[2, 'Muy ligero'], [4, 'Ligero'], [6, 'Moderado'], [8, 'Fuerte'], [10, 'Máximo']].map(([v, n]) => `<option value="${v}" ${+A.rpe === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div><label for="a-km">Distancia en km <span class="mut">(opcional)</span></label><input id="a-km" data-act="km" type="number" inputmode="decimal" min="0" max="500" step=".1" value="${esc(A.km)}"></div>${kcalF('a-kcal', 'data-act="kcal"', A.kcal)}<div><label for="a-date">Fecha</label><input id="a-date" data-act="date" type="date" min="${addDays(today(), -30)}" max="${today()}" value="${A.date}"></div></div>
      ${planned ? `<fieldset><legend>Ese día tienes sesión en tu plan</legend><div class="chips">${[['no', 'Esto la reemplaza'], ['si', 'Es adicional']].map(([v, t]) => `<label><input type="radio" name="ax" id="ax-${v}" data-act="extra" value="${v}" ${A.extra === v ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>` : ''}
      <div><label for="a-note">Detalles <span class="mut">(opcional)</span></label><textarea id="a-note" data-act="note" rows="3" maxlength="400" placeholder="Ejercicios, series, cómo te sentiste…">${esc(A.note)}</textarea></div><p class="err" id="aerr" role="alert"></p><div><button class="pri" data-a="saveact">Guardar actividad</button></div></section></main>`;
  }
  function entreno() {
    if (ui.act) return actView();
    if (ui.live) return liveView();
    const { p, pl, o, s } = current(), fl = flags(p), off = ui.min === 0;
    const mon = monday(o.date);
    const week = DAY.map((l, i) => { const x = pl.days.find(z => z.dw === i), dt = addDays(mon, i), dn = doneOn(dt);
      return `<button data-a="day" data-v="${dt}" ${x ? '' : 'disabled'} class="${dn ? 'done' : ''} ${x && dt === o.date ? 'sel' : ''}" aria-label="${DAYL[i]}: ${dn ? 'completado' : x ? x.session.name : 'descanso'}"><span>${l}</span><b>${+dt.slice(8)}</b><small>${dn ? 'Hecho' : x ? (x.kind === 'S' ? 'Fuerza' : 'Cardio') : ''}</small></button>`; }).join('');
    return `<header class="big-h"><div class="in">${top(`Semana ${pl.wk + 1}`)}<h1>${off ? 'Sin sesión' : s.name}</h1><p style="margin-top:8px">${DAYL[o.dw][0].toUpperCase() + DAYL[o.dw].slice(1)} ${nice(o.date)}.${off ? '' : ` ${s.min} min, intensidad ${s.intensity}.`}${pl.light && !off ? ' Semana ligera: menos series para llegar con energía al siguiente bloque.' : ''}</p>${off ? '' : '<div class="cta"><button class="pri" data-a="start">Empezar</button></div>'}${ART.scene(off ? 'rest' : ART.session(s))}</div></header>
    <main class="in"><section class="stack">${DUEL && !pl.days.some(x => x.date === today()) && !doneOn(today()) ? `<div class="ban wide s-n"><span><b>Hoy descansas</b><small>El músculo crece al recuperarse. Dormir 7 h o más suma 5 puntos.</small></span>${ART.tile('rest')}</div>` : ''}${wide('act', 'Hice otro ejercicio', 'Regístralo aunque no esté en tu plan. También cuenta.', 'run')}<div class="week">${week}</div>${placePick({ p, pl, o })}
      ${slider('omin', 'data-o="min"', ui.min ?? p.minutes, 'Tiempo que tienes')}${off ? '<p class="note">Con 0 minutos no hay sesión para este día. Si te haces un hueco, mueve la barra: 5 minutos también cuentan.</p>' : s.spare >= 5 ? `<p class="note">Elegiste ${dur(ui.min ?? p.minutes)}, pero ${fl.stop ? `por ahora conviene caminar solo ${dur(s.min)}, hasta que te valore un médico.` : `esta sesión queda completa en unos ${dur(s.min)}. Hacer más series aporta poco y cuesta recuperarse. Usa lo que sobra para descansar con calma, hacer movilidad o caminar.`}</p>` : ''}<div class="grid"><div><label for="oint">Intensidad de hoy</label><select id="oint" data-o="int" ${fl.stop ? 'disabled' : ''}>${['suave', 'moderada', ...(fl.condition ? [] : ['alta'])].map(m => `<option ${m === s.intensity ? 'selected' : ''} value="${m}">${m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select></div></div><p class="mut sm">Cambia estos valores solo para esta sesión. Tu plan base queda igual.</p></section>
      <section${off ? ' hidden' : ''}><h2>Qué vas a hacer</h2><p style="margin:10px 0 14px"><b>Calentamiento, ${s.warm} min.</b> ${s.type === 'S' ? 'Movilidad y una serie ligera del primer ejercicio.' : s.warmT}</p>
      ${s.home && s.type === 'S' ? `<p class="note"><b>Solo tu cuerpo y un tapete.</b> Trabajas casi los mismos músculos que con equipo; la espalda es la que menos. ${gear(s).length ? `Por tu molestia, hoy también necesitas ${gear(s).join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : ''}${p.goal === 'fuerza' ? ' Para fuerza máxima las pesas funcionan mejor: usa esta versión para no perder el ritmo.' : ''}</p><br>` : ''}${s.type === 'S' ? (s.superset ? '<p class="note">Alterna los ejercicios de dos en dos para ahorrar descanso.</p><br>' : '') + s.items.map(it => { const e = EX.find(x => x.id === it.id), nx = nextLoad(it, sessions(), s.home); return `<div class="ex pic"><div class="thumb">${ART.tile(ART.ex(e, s.home))}</div><div><div class="row sp" style="align-items:start"><div><h3>${e.name}</h3><p>${it.sets} ${it.sets > 1 ? 'series' : 'serie'} de ${it.lo} a ${it.hi} ${it.sec ? 'segundos' : 'repeticiones'}. Descansa ${it.rest} s.</p></div><button data-a="swap" data-slot="${it.slot}" data-id="${it.id}" aria-label="Cambiar ${e.name}">Cambiar</button></div><p class="mut" style="margin-top:4px">${e.cue}</p><p class="sm" style="margin-top:4px">${nx.tip} ${vid(e)}</p></div></div>`; }).join('')
        + `<p class="ex"><b>Esfuerzo.</b> Termina cada serie sintiendo que podrías hacer ${s.items[0]?.rir} ${s.items[0]?.rir === 1 ? 'repetición' : 'repeticiones'} más con buena técnica.</p>` + (s.finisher ? `<p class="ex"><b>Cierre de cardio, ${s.finisher} min.</b> Camina o marcha en tu lugar, a un ritmo en el que puedas platicar.</p>` : '')
        : `${cardioHow(s)}`}
      ${s.cool ? `<p class="ex"><b>Enfriamiento, ${s.cool} min.</b> ${s.coolT || 'Baja el ritmo y respira.'}</p>` : ''}<p class="warn" style="margin-top:8px">Detente si sientes dolor de pecho, mareo o dolor agudo.</p></section>
      ${(w => `<section class="two"><div><h2>Series por músculo esta semana</h2>${w.muscles.length ? w.muscles.map(([m, x]) => `<div class="bar"><span>${m}</span><i><b style="width:${x.plan ? Math.min(100, x.done / x.plan * 100) : 100}%"></b></i><span class="num">${fmt(x.done, 1)}${x.plan ? ` de ${fmt(x.plan, 1)}` : ''}</span></div>`).join('') + '<p class="mut sm" style="margin-top:12px">Lo que llevas de lo que trae tu plan.</p>' : '<p style="margin-top:8px">Esta semana no hay sesiones de fuerza.</p>'}</div>
      <div><h2>Cardio de la semana</h2><span class="big" style="margin-top:12px">${w.cardio.plan ? `${fmt(w.cardio.done)} de ${fmt(w.cardio.plan)} min` : `${fmt(w.cardio.done)} min`}</span><p>${w.cardio.plan >= 150 ? 'Tu plan cubre los 150 min semanales que recomienda la OMS.' : `La OMS recomienda 150 min por semana: suma caminatas, unos ${Math.ceil((150 - w.cardio.plan) / 7)} min al día.`}</p>${(() => { const x = sessions().filter(s => s.type === 'X' && s.date >= mon && s.date <= addDays(mon, 6)).reduce((a, s) => a + s.min, 0); return x ? `<p style="margin-top:10px"><b>Además registraste ${x} min de otras actividades esta semana.</b></p>` : ''; })()}</div></section>`)(weekDone(pl, sessions()))}
      ${history()}</main>`;
  }
  const history = () => { const all = sessions().sort((a, b) => b.at - a.at), n = ui.hist || 5, l = all.slice(0, n); return l.length ? `<section>${fold('Historial', `${l.map(s => `<details><summary>${nice(s.date)}. ${esc(s.name)}</summary><p style="margin-top:8px">${s.min} min${s.km ? `, ${fmt(s.km, 1)} km` : ''}${s.kcal && !flags(S.profile).noNumbers ? `, ${fmt(s.kcal)} kcal activas` : ''}${moved(s.log).kg ? `, ${fmt(moved(s.log).kg)} kg movidos` : ''}${s.rpe ? `, esfuerzo ${s.rpe} de 10` : ''}.${s.extra ? ' Actividad adicional.' : ''}</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}${Object.entries(s.log || {}).map(([id, x]) => { const k = x.filter(y => y.ok); return k.length ? `<p class="sm">${esc(exName(id))}: ${k.map(y => `${+y.kg ? fmt(y.kg, 1) + ' kg × ' : ''}${esc(y.reps)}`).join(', ')}</p>` : ''; }).join('')}<button class="txt" data-a="dels" data-v="${esc(s.id)}">${ui.ask === s.id ? 'Toca otra vez para borrar' : 'Borrar sesión'}</button></details>`).join('')}${all.length > n ? '<button data-a="morehist" style="margin-top:12px">Ver más</button>' : ''}`)}</section>` : ''; };

  // Calorías activas que la persona copia de su reloj o de Fitness
  const kcalF = (id, data, v) => `<div><label for="${id}">Calorías activas <span class="mut">(opcional)</span></label><input id="${id}" ${data} type="number" inputmode="numeric" min="0" max="5000" value="${esc(v)}" placeholder="Cópialas de Fitness"></div>`;
  const kcalBad = v => v !== '' && v != null && !(+v >= 0 && +v <= 5000);
  function tally() { const e = $('#tally'); if (!e || !ui.live) return; const m = moved(ui.live.log); e.innerHTML = m.sets ? `<b>${fmt(m.kg)} kg movidos en ${m.sets} ${m.sets === 1 ? 'serie' : 'series'}: +${m.pts} puntos extra.</b>` : 'Marca tus series y aquí verás cuánto peso moviste.'; }
  // Cardio paso a paso: qué se hace, cuántos minutos y qué tan fuerte
  function cardioHow(s) {
    if (!s.loop) return `<p>${esc(s.text || '')}</p>`; // sesión empezada con una versión anterior
    const casa = s.mode === 'casa', row = x => { const h = HOUSE[x.id]; return `<div class="ex pic">${h ? `<div class="thumb">${ART.tile(h[1])}</div>` : `<b class="cmin">${x.min}<small>min</small></b>`}<div><h3>${h ? h[0] : x.lv}</h3>${h ? `<p><b>${x.min} min, ${x.lv.toLowerCase()}.</b></p>` : ''}<p class="${h ? 'mut sm' : ''}">${h ? h[2] : x.d}</p></div></div>`; };
    const lv = x => s.loop.some(y => y.lv === x), key = casa ? `<p class="note">${lv('Rápido') ? '<b>Rápido:</b> terminas agitado, sin aire para platicar. ' : ''}${lv('Lento') ? '<b>Lento:</b> recupera el aire. ' : ''}${lv('Cómodo') || s.end.some(x => x.lv === 'Cómodo') ? `<b>Cómodo:</b> ${s.easy.replace('Cómodo: ', '')}` : ''}</p>` : '';
    return `${key}<h3 class="crep">${s.n > 1 ? `Repite esto ${s.n} veces` : casa ? 'Haz esto una vez' : 'Haz esto'}</h3>${s.loop.map(row).join('')}${s.end.length ? `<h3 class="crep">Para terminar</h3>${s.end.map(row).join('')}` : ''}`;
  }
  function liveView() {
    const L = ui.live, s = L.s;
    return `<header><div class="in"><div class="top"><b>Sesión en curso</b><button data-a="quit">${ui.ask === 'quit' ? 'Toca otra vez para descartar' : 'Descartar'}</button></div><h1>${s.name}</h1><p style="margin-top:8px">Calienta ${s.warm} min. ${s.type === 'S' ? `${s.home ? 'Marca' : 'Anota el peso, marca'} cada serie al terminarla y el descanso empieza solo.` : ''}</p>${s.type === 'C' ? ART.scene(ART.session(s)) : ''}</div></header>
    <main class="in"><section>${s.type === 'S' ? s.items.map(it => `<div class="ex"><div class="thumb" style="float:right;margin-left:12px">${ART.tile(ART.ex(exOf(it.id), s.home))}</div><h3>${esc(exName(it.id))}</h3><p class="mut sm">${it.lo} a ${it.hi} ${it.sec ? 'segundos' : 'repeticiones'}, deja ${it.rir} en reserva.</p><div class="rest"><span>Descanso</span><button data-a="rest" data-v="-15" data-id="${esc(it.id)}" aria-label="15 segundos menos">−</button><b>${Math.floor(it.rest / 60)}:${pad(it.rest % 60)}</b><button data-a="rest" data-v="15" data-id="${esc(it.id)}" aria-label="15 segundos más">+</button></div>
      ${L.log[it.id].map((x, j) => `<div class="set ${kgOn(it.id) ? '' : 'nokg'}"><span style="padding-bottom:12px">Serie ${j + 1}</span>${!kgOn(it.id) ? '' : `<label class="sm">${noLoad(it.id, s.home) ? 'Peso extra, kg' : 'Peso, kg'}<input id="kg-${it.id}-${j}" data-l="kg" data-id="${it.id}" data-j="${j}" type="number" inputmode="decimal" min="0" max="500" step=".5" value="${esc(x.kg)}"></label>`}<label class="sm">${it.sec ? 'Segundos' : 'Reps'}<input id="rp-${it.id}-${j}" data-l="reps" data-id="${it.id}" data-j="${j}" type="number" inputmode="numeric" min="0" max="600" value="${esc(x.reps)}"></label><button class="ck" data-a="set" data-id="${it.id}" data-j="${j}" data-rest="${it.rest}" aria-pressed="${!!x.ok}" aria-label="Serie ${j + 1} de ${esc(exName(it.id))}">${x.ok ? 'Hecha' : 'Listo'}</button></div>`).join('')}<div class="row">${it.sec && L.log[it.id].some(x => !x.ok) ? `<button data-a="hold" data-id="${esc(it.id)}" data-j="${L.log[it.id].findIndex(x => !x.ok)}">Cronometrar serie ${L.log[it.id].findIndex(x => !x.ok) + 1}</button>` : ''}<button class="txt" data-a="addset" data-id="${esc(it.id)}">Agregar serie</button>${noLoad(it.id, s.home) ? `<button class="txt" data-a="extra" data-id="${esc(it.id)}">${kgOn(it.id) ? 'Quitar peso' : 'Agregar peso'}</button>` : ''}${it.custom ? `<button class="txt" data-a="rmex" data-id="${esc(it.id)}">Quitar ejercicio</button>` : ''}</div></div>`).join('') + (s.finisher ? `<p class="ex"><b>Cierre de cardio:</b> ${s.finisher} min a ritmo cómodo.</p>` : '') : `${s.loop ? `<button class="pri" data-a="cstart" style="width:100%">${L.c ? 'Seguir con el contador' : 'Empezar contador'}</button><p class="mut sm" style="margin:8px 0 16px">Te avisa con sonido cuándo cambiar. Deja la app abierta y quita el modo silencio.</p>` : ''}${cardioHow(s)}<p class="ex"><b>Enfriamiento, ${s.cool} min.</b> ${s.coolT || ''}</p>`}</section>
    <section class="stack"><h2>¿Hiciste otro ejercicio?</h2><p>Escríbelo aunque no esté en la app. Guardo tus series y tus marcas igual que las demás.</p><div class="grid"><div><label for="xname">Nombre del ejercicio</label><input id="xname" maxlength="40" placeholder="Ej. Hip thrust" list="exl" autocomplete="off"><datalist id="exl">${EX.map(e => `<option value="${e.name}">`).join('')}</datalist></div><div style="align-self:end"><button data-a="addex">Agregar a mi sesión</button></div></div></section>
    <section class="stack"><h2>Al terminar</h2>${s.type === 'S' ? `<p class="note" id="tally"></p><p class="mut sm">${s.home ? '' : 'Con dos mancuernas, escribe la suma de ambas. '}Los puntos tienen tope: subir de peso con mala técnica no te da ventaja.</p>` : ''}<div class="grid"><div><label for="lmin">Minutos totales</label><input id="lmin" data-m="min" type="number" inputmode="numeric" min="1" max="300" value="${esc(L.min)}"></div><div><label for="lrpe">Esfuerzo</label><select id="lrpe" data-m="rpe">${[[2, 'Muy ligero'], [4, 'Ligero'], [6, 'Moderado'], [8, 'Fuerte'], [10, 'Máximo']].map(([v, n]) => `<option value="${v}" ${+L.rpe === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${kcalF('lk', 'data-m="kcal"', L.kcal)}</div><p class="err" id="lerr" role="alert"></p><div><button class="pri" data-a="finish">Guardar sesión</button></div></section></main>`;
  }

  // ---- Comida ----
  // ---- Cocinar con lo que tengo ----
  const homeSlots = p => (SLOTS[p.meals] || SLOTS[3]).map(([s, w], i) => ({ s, w, i }));
  function homeIdeas() {
    const p = P(), n = nut(), H = ui.home, all = homeSlots(p), have = p.pantry || [];
    if (H.slot !== 'dia') { const x = all.find(z => z.s === H.slot); return ideas(p, have, x.s, n.kcal * x.w, n.protein * x.w).map(r => ({ ...r, i: x.i })); }
    const mains = [], names = [];
    return all.map(x => { const l = ideas(p, have, x.s, n.kcal * x.w, n.protein * x.w, mains).filter(r => !names.includes(r.name)), r = l[H.page % Math.max(1, Math.min(4, l.length))]; if (!r) return null; mains.push(r.main); names.push(r.name); return { ...r, i: x.i }; }).filter(Boolean);
  }
  function homeView() {
    const p = P(), H = ui.home, have = p.pantry || [], hide = flags(p).noNumbers, sl = [...new Set(homeSlots(p).map(x => x.s))];
    if (H.step === 1) return `<header><div class="in"><div class="top"><b>Cocinar con lo que tengo</b><button data-a="unhome">Cerrar</button></div><h1>¿Qué tienes en casa?</h1><p class="lead">Marca lo que haya. Lo recuerdo para la próxima vez.</p>${ART.scene('f_olla')}</div></header>
      <main class="in"><section class="stack" style="gap:26px"><fieldset><legend>¿Para qué comida?</legend><div class="chips">${[...sl.map(s => [s, SLOTNAME[s]]), ['dia', 'Todo el día']].map(([v, t]) => `<label><input type="radio" name="hs" id="hs-${v}" data-hs="${v}" ${H.slot === v ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>
      ${GROUPS.map(g => { const l = Object.keys(F).filter(k => F[k].g === g && foodOk(p, k)); return l.length ? `<fieldset><legend>${g}</legend><div class="chips">${l.map(k => `<label><input type="checkbox" id="h-${k}" data-h="${k}" ${have.includes(k) ? 'checked' : ''}>${cap1(LABEL(k))}</label>`).join('')}</div></fieldset>` : ''; }).join('')}
      <p class="mut sm">Doy por hecho que tienes agua, sal, ajo, limón y especias. No muestro lo que evitas por alergia o por tu tipo de dieta.</p><p class="err" id="herr" role="alert"></p><div class="row"><button class="pri" data-a="cook">Ver recetas</button><button data-a="clearp">Desmarcar todo</button></div></section></main>`;
    const all = homeIdeas(), day = H.slot === 'dia', pages = Math.max(1, Math.ceil(all.length / 3)), page = day ? all : all.slice(H.page % pages * 3, H.page % pages * 3 + 3), near = day ? [] : almost(p, have, H.slot), short = day ? homeSlots(p).length - all.length : 0;
    return `<header><div class="in"><div class="top"><b>${day ? 'Todo el día' : SLOTNAME[H.slot]}</b><button data-a="unhome">Cerrar</button></div><h1>${all.length ? (day ? 'Tu día con lo que tienes' : 'Esto puedes cocinar') : 'Falta un poco más'}</h1><p class="lead">${all.length ? (hide ? 'Solo usa ingredientes que marcaste.' : 'Solo usa ingredientes que marcaste, con cantidades para tu plan.') : H.slot === 's' ? 'Marca fruta con yogur, nueces o crema de cacahuate.' : 'Marca al menos una proteína y una base como tortilla, arroz o pan.'}</p><div class="cta"><button class="pri" data-a="rehome">Cambiar ingredientes</button></div>${ART.scene(all[0] ? ART.dish(all[0]) : 'c')}</div></header>
      <main class="in">${all.length ? `<section>${((seenR) => page.map(r => { const low = !hide && r.t.p < nut().protein * homeSlots(p).find(x => x.i === r.i).w * .7; return `<div class="dish s-${r.slot}"><b>${day ? SLOTNAME[r.slot] : `${r.min} min`}</b>${ART.tile(ART.dish(r, seenR))}</div><div style="padding:14px 0"><h3>${r.name}</h3><p class="mut sm">${day ? `${r.min} min` : ''}${day && !hide ? ', ' : ''}${hide ? '' : `${fmt(r.t.k)} kcal`}</p>${hide ? '' : nut4(r.t)}<ul>${Object.entries(r.g).map(([k, g]) => `<li>${F[k].n}${hide ? '' : `: ${qty(k, g)}`}</li>`).join('')}</ul>${hide ? '' : each(r.g)}<p>${r.how}</p>${!Object.keys(r.g).some(k => F[k].r === 'v') ? '<p class="note" style="margin-top:10px">No lleva verdura ni fruta. Si consigues, añade la que sea.</p>' : ''}${low ? '<p class="note" style="margin-top:10px">Queda corta en proteína. Si puedes, súmale huevo, frijoles, yogur o la fuente que toleres.</p>' : ''}${day ? '' : `<button class="pri" style="margin-top:12px" data-a="use" data-id="${esc(r.id)}">Usar hoy</button>`}</div>`; }).join(''))(new Set())}
      <div class="row">${day ? '<button class="pri" data-a="useday">Usar este menú hoy</button>' : ''}${day || pages > 1 ? '<button data-a="more">Ver otras ideas</button>' : ''}</div>${short ? `<p class="note" style="margin-top:14px">No alcanzó para ${short === 1 ? 'una comida' : `${short} comidas`}. En esas se queda el plato de tu plan.</p>` : ''}${hide ? '' : '<p class="mut sm" style="margin-top:14px">Los pesos son del alimento cocido. Si pesas carne cruda, usa cerca de una cuarta parte más.</p>'}</section>` : ''}
      ${near.length ? `<section><h2>Con un ingrediente más</h2>${near.map(x => `<p style="margin-top:10px"><b>${x.m.name}.</b> Te falta ${LABEL(x.miss[0])}.</p>`).join('')}</section>` : ''}</main>`;
  }

  // ---- Otra comida, con foto ----
  const mealMac = m => m.fixed && !m.blank ? macOf(m) : m.t;
  const NUT = [['p', 'proteína'], ['c', 'carbos'], ['f', 'grasas'], ['fb', 'fibra']], gr = v => v > 0 && v < .95 ? '&lt;1' : fmt(v);
  const nut4 = t => `<span class="nu">${NUT.map(([q, l]) => `<span>${t[q] == null ? '<b>?</b>' : `<b>${gr(t[q])} g${t.part && q !== 'p' ? '+' : ''}</b>`}<small>${l}</small></span>`).join('')}</span>`;
  const okEat = v => F[v] ? foodOk(P(), v) : !MORE[v]?.al || !moreBad(MORE[v].al);
  function eaten(date) { // lo marcado del plan más lo registrado aparte
    const D = days()[date] || {}, X = D.extras || [], M = dayMenu(P(), date, nut(), S.profile.food).meals, rep = new Set(X.filter(x => x.rep != null).map(x => x.rep));
    const t = { k: 0, p: 0, c: 0, f: 0, fb: 0, blank: X.filter(x => x.k == null).length, any: X.length > 0, part: false, left: [] }; // part: algo no trae carbohidratos, grasas y fibra
    for (const m of M) {
      if (rep.has(m.i)) { t.any = true; continue; }
      if (!D.meals?.[m.i]) { t.left.push(m); continue; }
      const z = mealMac(m); t.any = true; for (const q of ['k', 'p', 'c', 'f', 'fb']) t[q] += z[q] || 0;
      if (z.part) t.part = true;
    }
    for (const x of X) if (x.k != null) { const z = macOf(x); for (const q of ['k', 'p', 'c', 'f', 'fb']) t[q] += z[q] || 0; if (z.part) t.part = true; }
    return t;
  }
  // Avance del día: lo que llevas y lo que falta
  function progressView(e, n, date) {
    const now = date === today(), r = Math.round, gap = r(n.kcal) - r(e.k), near = Math.abs(gap) <= n.kcal * .05, pc = (v, m) => clamp(v / m * 100, 0, 100);
    const rows = [['Proteína', e.p, n.protein, 1, 'p'], ['Carbohidratos', e.c, n.carbs, 0, 'c'], ['Grasas', e.f, n.fat, 0, 'f'], ['Fibra', e.fb, n.fiber, 1, 'fb']];
    const left = now && e.any && gap > 0 && !near && e.left.length ? e.left : [], sum = q => r(e[q] + left.reduce((a, m) => a + (mealMac(m)[q] || 0), 0)), names = left.map(m => SLOTNAME[m.slot].toLowerCase());
    // Sugerencia: solo si ni con lo que queda del menú se completa
    let tip = '';
    if (now && e.any && gap > 0) {
      const all = q => e[q] + e.left.reduce((a, m) => a + (mealMac(m)[q] || 0), 0), room = Math.max(n.kcal - all('k'), n.kcal * .03) + 60;
      const need = rows.filter(x => x[4] === 'p' || !e.part).map(([l, , m, , key]) => ({ l, key, g: m - all(key), rel: (m - all(key)) / m })).filter(x => x.rel > .1).sort((a, b) => b.rel * (b.key === 'p' ? 1.5 : 1) - a.rel * (a.key === 'p' ? 1.5 : 1));
      for (const x of need) {
        const o = ideas(x.key, x.g, room, okEat, daysBetween('2026-01-05', date)); if (!o.length) continue;
        tip = `<p class="tip">Para sumar ${{ p: 'proteína', c: 'carbohidratos', f: 'grasas buenas', fb: 'fibra' }[x.key]}${e.left.length ? ' además de tu menú' : ''}, prueba con ${o.map(z => `<button class="txt" data-a="idea" data-v="${z.v}" data-n="${z.n}">${z.text}</button>`).join(' o ')}.</p>`; break;
      }
    }
    return `<h1>${near && e.any ? (now ? 'Ya llegaste a tu meta' : 'Llegaste a tu meta') : gap > 0 ? `${now ? 'Te faltan' : 'Faltaron'} ${fmt(gap)} kcal` : `${fmt(-gap)} kcal sobre tu meta`}</h1>
      <p style="margin-top:6px">${e.any ? `${now ? 'Llevas' : 'Registraste'} ${fmt(e.k)} de ${fmt(n.kcal)} kcal.` : `Meta: ${fmt(n.kcal)} kcal.`}${e.any && !near && gap < 0 ? ' Un solo día no define tu avance: no necesitas compensarlo.' : ''}</p>
      <div class="meter big" aria-hidden="true"><i style="width:${pc(e.k, n.kcal)}%"></i></div>
      <div class="macros">${rows.map(([l, v, m, min, key]) => { const g = r(m) - r(v); const tag = now ? 'button' : 'div'; return `<${tag}${now ? ` data-a="guide" data-v="${key}"` : ''}><span><b>${l}</b><em>${g > 0 ? `${now ? 'Faltan' : 'Faltaron'} ${e.part && l !== 'Proteína' ? 'hasta ' : ''}${fmt(g)} g` : min || !g ? 'Cumplida' : `${fmt(-g)} g de más`}</em></span><div class="meter" aria-hidden="true"><i style="width:${pc(v, m)}%"></i></div><small>${fmt(v)} de ${fmt(m)} g</small></${tag}>`; }).join('')}</div>${tip}
      ${left.length ? `<p class="sm" style="margin-top:14px">Si comes lo que queda de tu menú (${names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0]}), cerrarás el día con ${fmt(sum('k'))} kcal y ${fmt(sum('p'))} g de proteína.</p>` : ''}
      ${e.blank ? `<p class="sm" style="margin-top:8px">No cuenta ${e.blank === 1 ? 'una comida' : `${e.blank} comidas`} que guardaste sin calorías.</p>` : ''}${e.part ? '<p class="sm" style="margin-top:8px">Carbohidratos, grasas y fibra pueden ser más: algo de lo que registraste no trae esos datos.</p>' : ''}`;
  }
  function eatSum() {
    const E = ui.eat;
    if (flags(S.profile).noNumbers || E.mode === 'no') return null;
    if (E.mode === 'size') return { k: SIZES[E.size][1], p: SIZES[E.size][2] };
    if (E.mode === 'num') return E.k === '' ? null : { k: +E.k, p: +E.p || 0, ...Object.fromEntries(['c', 'f', 'fb'].map(q => [q, E[q] === '' || E[q] == null ? null : +E[q]])) };
    return E.items.length ? foodSum(E.items) : null;
  }
  // ---- Buscador de alimentos ----
  function foundView() {
    const E = ui.eat || ui.guide, G = !ui.eat, q = (E.find || '').trim(), mine = S.profile.myFoods || [], by = G && E.sort, junk = ['mantequilla', 'mayonesa', 'chorizo', 'tocino', 'salchicha', 'crema', 'qcrema', 'manchego', 'granola', 'totopo'];
    const one = v => ({ v, q: units(v)[0][2] / base(v) });
    let l = q ? findFood(q, mine) : E.cat === 'm' ? mine.map(m => ({ m })) : E.cat ? ALLV().filter(v => catOf(v) === E.cat).map(v => ({ v })) : by ? ALLV().filter(v => v[0] !== '#' && catOf(v) !== 'a' && !junk.includes(v)).map(v => ({ v })) : [];
    if (G) l = l.filter(x => x.m || x.v[0] === '#' || okEat(x.v));
    if (by && !q) l = l.map(x => ({ ...x, z: x.m ? +x.m[by] || 0 : foodSum([one(x.v)])[by] })).sort((a, b) => b.z - a.z);
    const row = ({ v, m }) => { const x = m ? { v: '*', ...m, q: 1 } : one(v), u = units(x.v)[0], g = '*#'.includes(x.v[0]) ? '' : ` (${fmt(u[2])} g)`; return `<button class="fr" data-a="addfood" ${m ? `data-m="${mine.indexOf(m)}"` : `data-v="${v}"`}><span><b>${esc(foodName(x))}</b><small>1 ${u[0]}${g}, ${fmt(foodSum([x]).k)} kcal</small>${nut4(m ? m : foodSum([x]))}</span><i aria-hidden="true">+</i></button>`; };
    const cats = `<div class="chips cats">${[...(mine.length ? [['m', 'Los tuyos']] : []), ...CATS].map(([k, n]) => `<button data-a="cat" data-v="${k}" aria-pressed="${E.cat === k && !q}">${n}</button>`).join('')}</div>`;
    const own = `<button class="fr" data-a="ownfood"><span><b>${q ? `Agregar “${esc(q)}” yo mismo` : 'No está en la lista'}</b><small>Escribe sus calorías; se queda guardado para la próxima.</small></span><i aria-hidden="true">+</i></button>`;
    return `${q ? '' : cats}${q || E.cat || by ? `<div class="found">${l.slice(0, q ? 12 : by && !E.cat ? 25 : 99).map(row).join('') || `<p class="mut sm" style="padding:10px 0">${/licuad|smoothie|batido/.test(plain(q)) ? 'Cada licuado es distinto: busca y agrega lo que le pusiste, por ejemplo huevo, fruta y leche.' : `No encontré “${esc(q)}”.`}</p>`}${G ? '' : own}</div>` : ''}`;
  }
  function guideView() {
    const g = ui.guide, n = nut(), e = eaten(today()), goal = { p: n.protein, c: n.carbs, f: n.fat, fb: n.fiber }, NM = { p: 'proteína', c: 'carbohidratos', f: 'grasas', fb: 'fibra' }, miss = g.sort ? Math.round(goal[g.sort]) - Math.round(e[g.sort]) : 0;
    return `<header><div class="in"><div class="top"><b>Guía de alimentos</b><button data-a="unguide">Volver</button></div><h1>¿Qué trae cada alimento?</h1><p class="lead">${g.sort && miss > 0 ? `Hoy te faltan ${e.part && g.sort !== 'p' ? 'hasta ' : ''}${fmt(miss)} g de ${NM[g.sort]}. Aquí van primero los que más traen por porción.` : 'Busca un alimento o mira cuáles traen más de lo que necesitas. Toca uno para registrarlo.'}</p>${ART.scene('f_lupa')}</div></header>
    <main class="in"><section class="stack" style="gap:18px"><div><label for="e-find">Busca un alimento o platillo</label><input id="e-find" data-find="1" type="search" autocomplete="off" autocapitalize="none" enterkeyhint="search" placeholder="Ej. papa, tacos, yogur…" value="${esc(g.find || '')}"></div>
      <fieldset><legend>Con más…</legend><div class="chips">${Object.entries(NM).map(([k, l]) => `<label><input type="radio" name="gs" id="gs-${k}" data-gs="${k}" ${g.sort === k ? 'checked' : ''}>${cap1(l)}</label>`).join('')}</div></fieldset>
      <div id="e-res" aria-live="polite">${foundView()}</div></section></main>`;
  }
  function itemView(x, j) {
    const U = units(x.v), k = unitOf(x), n = count(x), one = x.v[0] === '*' || U.length < 2, name = esc(foodName(x));
    return `<div class="fi"><div class="fh"><b>${name}</b><span class="mut sm" id="fk-${j}">${itemK(x)}</span></div>${x.v[0] === '*' ? `<div class="grid"><div><label for="ck-${j}">Calorías por porción</label><input id="ck-${j}" data-own="k" data-j="${j}" type="number" inputmode="numeric" min="0" max="3000" value="${x.k ?? ''}"></div><div><label for="cp-${j}">Proteína en g <span class="mut">(opcional)</span></label><input id="cp-${j}" data-own="p" data-j="${j}" type="number" inputmode="numeric" min="0" max="200" value="${x.p ?? ''}"></div></div>${more3(x, `cm-${j}`, q => `data-own="${q}" data-j="${j}"`)}` : ''}${nut4(x.v[0] === '*' ? { ...x, p: x.p ?? null, ...Object.fromEntries(['p', 'c', 'f', 'fb'].map(q => [q, x[q] == null ? null : x[q] * x.q])) } : foodSum([x]))}
      <div class="fq"><button data-a="stepq" data-j="${j}" data-v="-1" aria-label="Menos ${name}" ${n <= stepOf(x) ? 'disabled' : ''}>−</button><input id="q-${j}" data-n="${j}" type="number" inputmode="decimal" min="0" step="any" aria-label="Cantidad de ${name}" value="${n}"><button data-a="stepq" data-j="${j}" data-v="1" aria-label="Más ${name}">+</button>${one ? `<span>${n === 1 ? U[k][0] : U[k][1]}</span>` : `<select id="u-${j}" data-u="${j}" aria-label="Medida de ${name}">${U.map((u, i) => `<option value="${i}" ${i === k ? 'selected' : ''}>${u[0] === 'g' ? 'gramos' : n === 1 && i === k ? u[0] : u[1]}</option>`).join('')}</select>`}<button class="txt" data-a="rmit" data-j="${j}" aria-label="Quitar ${name}">Quitar</button></div></div>`;
  }
  const more3 = (x, id, at) => `<details class="m3" ${['c', 'f', 'fb'].some(q => x[q] != null && x[q] !== '') ? 'open' : ''}><summary>Carbohidratos, grasas y fibra (opcional)</summary><div class="g3">${[['c', 'Carbos'], ['f', 'Grasas'], ['fb', 'Fibra']].map(([q, l]) => `<div><label for="${id}-${q}">${l}, g</label><input id="${id}-${q}" ${at(q)} type="number" inputmode="decimal" min="0" max="500" step="any" value="${esc(x[q] ?? '')}"></div>`).join('')}</div></details>`;
  const itemK = x => { const t = foodSum([x]); return x.v[0] === '*' && !(+x.k >= 0 && x.k !== '' && x.k != null) ? 'Faltan sus calorías' : `${fmt(t.k)} kcal`; };
  const itemBad = l => { const o = l.find(x => x.v[0] === '*' && (x.k == null || x.k === '' || !(+x.k >= 0 && +x.k <= 3000) || ['p', 'c', 'f', 'fb'].some(q => !((+x[q] || 0) >= 0 && (+x[q] || 0) <= 500)))); if (o) return `Revisa las calorías y los datos de ${foodName(o)}, o quítalo.`; const z = l.find(x => !(x.q > 0)); return z ? `Revisa la cantidad de ${foodName(z)}: debe ser mayor que cero.` : ''; };
  const keepMine = l => { const c = l.filter(x => x.v[0] === '*'); if (c.length) save('profile', '', { ...S.profile, myFoods: [...c.map(x => ({ n: x.n, k: +x.k, p: +x.p || 0, c: x.c ?? null, f: x.f ?? null, fb: x.fb ?? null })), ...(S.profile.myFoods || []).filter(m => !c.some(x => plain(x.n) === plain(m.n)))].slice(0, 60) }); };
  const listName = l => { const a = l.slice(0, 3).map(x => foodName(x).toLowerCase()); return a.length ? cap1((a.length > 1 && l.length < 4 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a.join(', ')) + (l.length > 3 ? ' y más' : '')).slice(0, 60) : ''; };
  function addItem(x) { const E = ui.eat, old = x.v !== '*' && E.items.find(i => i.v === x.v); if (old) setCount(old, count(old) + (units(old.v)[unitOf(old)][0] === 'g' ? 50 : 1)); else E.items.push(x); E.find = ''; E.cat = null; render(); const j = old ? E.items.indexOf(old) : E.items.length - 1; $(`#q-${j}`)?.closest('.fi').scrollIntoView({ block: 'center' }); if (x.v === '*' && x.k == null) $(`#ck-${j}`)?.focus({ preventScroll: true }); }

  function eatView() {
    const E = ui.eat, hide = flags(S.profile).noNumbers, M = dayMenu(P(), E.date, nut(), S.profile.food).meals, t = eatSum();
    const picker = () => `<div><label for="e-find">${E.items.length ? 'Agregar otro alimento' : 'Agrega lo que llevaba, uno por uno'}</label><input id="e-find" data-find="1" type="search" autocomplete="off" autocapitalize="none" enterkeyhint="search" placeholder="Busca: huevo, plátano, leche…" value="${esc(E.find || '')}"><div id="e-res" aria-live="polite">${foundView()}</div></div>${E.items.length ? `<div class="stack" id="e-items"><h3>Lo que lleva</h3>${E.items.map(itemView).join('')}</div>` : ''}`;
    return `<header><div class="in"><div class="top"><b>${E.fix ? 'Comida fija' : E.id ? 'Editar comida' : 'Otra comida'}</b><button data-a="uneat">Cancelar</button></div><h1>${E.fix ? '¿Qué comes siempre?' : '¿Qué comiste?'}</h1><p class="lead">${E.fix ? 'La guardas una vez y aparece sola en tu menú.' : 'Regístralo aunque no esté en tu menú.'}</p>${E.photo ? '<div style="height:34px"></div>' : ART.scene(E.fix ? 'f_lonche' : 'f_foto')}</div></header>
    <main class="in"><section class="stack" style="gap:22px">
      <div>${E.photo ? `<img class="shot" src="${esc(E.photo)}" alt="Foto de tu comida">` : ''}<div class="row"><label class="btn filebtn" for="e-file">${E.photo ? 'Cambiar foto' : 'Tomar o elegir foto'}<input id="e-file" type="file" accept="image/*"></label>${E.photo ? '<button data-a="nophoto">Quitar foto</button>' : ''}</div><p class="mut sm" style="margin-top:8px">La foto se queda en tu teléfono. La app no reconoce el platillo sola: escríbelo tú abajo.</p></div>
      <div><label for="e-name">${E.fix ? 'Nombre' : '¿Qué era?'}</label><input id="e-name" data-eat="name" maxlength="60" value="${esc(E.name)}" placeholder="${E.fix ? 'Ej. Pollo con arroz' : 'Ej. Tacos con mis amigos'}"></div>
      ${E.fix ? `<fieldset><legend>¿Cuál comida es?</legend><div class="chips">${[...new Set(homeSlots(P()).map(x => x.s))].map(s => `<label><input type="radio" name="fs" id="fs-${s}" data-eat="slot" value="${s}" ${E.slot === s ? 'checked' : ''}>${SLOTNAME[s]}</label>`).join('')}</div></fieldset><fieldset><legend>¿Qué días?</legend><div class="chips">${DAYL.map((l, i) => `<label><input type="checkbox" id="fd-${i}" data-fd="${i}" ${E.days.includes(i) ? 'checked' : ''}>${cap1(l)}</label>`).join('')}</div></fieldset>` : `<div><label for="e-rep">¿Reemplaza algo de tu menú?</label><select id="e-rep" data-eat="rep"><option value="">No, es adicional</option>${M.map(m => `<option value="${m.i}" ${String(E.rep) === String(m.i) ? 'selected' : ''}>${SLOTNAME[m.slot]}: ${esc(m.name)}</option>`).join('')}</select></div>`}
      ${hide ? '' : `<fieldset><legend>¿Cómo calculamos las calorías?</legend><div class="chips">${[['ing', E.fix ? 'Con sus alimentos' : 'Elegir alimentos'], ['size', 'Por tamaño'], ['num', 'Ya las sé'], ['no', 'No calcular']].map(([v, n]) => `<label><input type="radio" name="em" id="em-${v}" data-eat="mode" value="${v}" ${E.mode === v ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
      ${E.fix && E.mode !== 'ing' ? `<h3>Alimentos para tu lista del súper <span class="mut">(opcional)</span></h3>${picker()}` : ''}${E.mode === 'ing' ? `${picker()}`
      : E.mode === 'size' ? `<div class="chips">${Object.entries(SIZES).map(([v, x]) => `<label><input type="radio" name="es" id="es-${v}" data-eat="size" value="${v}" ${E.size === v ? 'checked' : ''}>${x[0]}, unas ${x[1]} kcal</label>`).join('')}</div>`
      : E.mode === 'num' ? `<div class="grid"><div><label for="e-k">Calorías</label><input id="e-k" data-eat="k" type="number" inputmode="numeric" min="0" max="5000" value="${esc(E.k)}"></div><div><label for="e-p">Proteína en g <span class="mut">(opcional)</span></label><input id="e-p" data-eat="p" type="number" inputmode="numeric" min="0" max="300" value="${esc(E.p)}"></div></div>${more3(E, 'e', q => `data-eat="${q}"`)}` : ''}
      ${t && E.mode !== 'num' ? `<p class="note" id="e-tot"><b>En total, unas ${fmt(t.k)} kcal.</b>${nut4(E.mode === 'ing' ? { ...t, part: macOf({ mode: 'ing', items: E.items }).part } : t)}<span class="sm">Aproximado: varía según la receta y el tamaño.</span></p>` : ''}`}
      ${E.fix ? `<div><label for="e-how">Receta <span class="mut">(opcional)</span></label><textarea id="e-how" data-eat="how" rows="5" maxlength="2000" placeholder="Escribe o pega tu receta">${esc(E.how)}</textarea></div><div><label for="e-more">Otros ingredientes para el súper <span class="mut">(uno por renglón, opcional)</span></label><textarea id="e-more" data-eat="more" rows="3" maxlength="600" placeholder="Ej. chile guajillo">${esc(E.more)}</textarea></div>` : ''}
      <p class="err" id="eerr" role="alert"></p><div><button class="pri" data-a="${E.fix ? 'savefix' : 'saveeat'}">Guardar comida</button></div></section></main>`;
  }
  // ---- Comidas fijas ----
  const fixDays = l => l.length === 7 ? 'Todos los días' : l.join() === '0,1,2,3,4' ? 'Lunes a viernes' : l.length ? cap1(l.map(i => DAYL[i]).join(', ')) : 'Sin días';
  const fixK = x => flags(S.profile).noNumbers ? '' : x.k == null ? ', sin calorías calculadas' : `, ${fmt(x.k)} kcal`;
  const nutFix = x => flags(S.profile).noNumbers || x.k == null ? '' : nut4(macOf(x));
  const each = g => `<details class="each"><summary>Qué trae cada ingrediente</summary>${Object.entries(g).map(([k, q]) => { const z = macro({ [k]: q }); return `<div><b>${cap1(F[k].n)}</b><span class="mut sm">${qty(k, q)}, ${fmt(z.k)} kcal</span>${nut4(z)}</div>`; }).join('')}</details>`;
  function fixView() { const seenF = new Set(['f_lonche']);
    const l = S.profile.fixed || [];
    return `<header><div class="in"><div class="top"><b>Mis comidas fijas</b><button data-a="unfix">Listo</button></div><h1>Lo que comes siempre</h1><p class="lead">Se ponen solas en tu menú, y el resto del día se ajusta.</p>${ART.scene('f_lonche')}</div></header>
    <main class="in"><section class="stack">${l.map(x => `<div class="meal own">${x.photo ? `<img data-ph="${esc(x.id)}" alt="Foto de ${esc(x.name)}">` : `<div class="thumb s-${esc(x.slot)}" style="width:84px">${ART.tile(ART.dish(x, seenF))}</div>`}<div><p class="mut sm">${SLOTNAME[x.slot]}${fixK(x)}</p><h3>${esc(x.name)}</h3>${nutFix(x)}<p class="sm">${fixDays(x.days)}</p><button class="txt" data-a="editfix" data-id="${esc(x.id)}">Editar</button> <button class="txt" data-a="delfix" data-id="${esc(x.id)}">${ui.ask === x.id ? 'Toca otra vez para borrar' : 'Borrar'}</button></div></div>`).join('') || '<p>Guarda tu comida o tu cena una vez, elige los días y listo. Si cada día comes algo distinto, guarda una por día.</p>'}
      <div><button class="pri" data-a="editfix">Agregar comida fija</button></div>${l.length ? `<p class="note">${S.profile.fixedOff ? 'Están en pausa: ves el menú normal de la app.' : 'Si sales de vacaciones, ponlas en pausa. No se borran.'}</p><div><button data-a="pausefix">${S.profile.fixedOff ? 'Volver a usarlas' : 'Poner en pausa'}</button></div>` : ''}</section></main>`;
  }
  // Ingredientes escritos a mano en las comidas fijas, con las veces que se usan
  function ownList(sh) {
    const t = {}; for (let i = 0; i < sh.len; i++) for (const m of dayMenu(P(), addDays(sh.from, i), nut(), S.profile.food).meals) if (m.fixed) for (const x of [...(m.xt || []), ...(m.more || '').split('\n')].map(z => z.trim()).filter(Boolean)) t[x] = (t[x] || 0) + 1;
    return Object.entries(t).map(([x, n]) => n > 1 ? `${x} (para ${n} días)` : x);
  }
  // ---- Lo que quiero lograr con la comida ----
  const FOCUS = { cara: 'Afinar la cara', musculo: 'Subir músculo', abdomen: 'Bajar abdomen', energia: 'Tener más energía' };
  const HABITS = { sal: ['Evité comida muy salada y ultraprocesada', ['cara', 'abdomen']], agua: ['Tomé agua en vez de refresco o jugo', ['cara', 'abdomen', 'energia']], alcohol: ['No tomé alcohol', ['cara', 'abdomen']], prot: ['Comí proteína en al menos 3 comidas', ['musculo']], verd: ['Comí verdura en 2 comidas o más', ['abdomen', 'energia']], hora: ['No me salté comidas', ['musculo', 'energia']] };
  const focusOf = () => (S.profile.focus || []).filter(k => FOCUS[k] && !(flags(S.profile).noNumbers && ['cara', 'abdomen'].includes(k)));
  const habitsOf = () => Object.entries(HABITS).filter(([, h]) => h[1].some(k => focusOf().includes(k))).slice(0, 4);
  function focusView() {
    const p = P(), f = focusOf(), hide = flags(p).noNumbers, n = nut(), kg = kgNow() || p.weight, h2 = (p.height / 100) ** 2, B = kg / h2, fat = f.includes('cara') || f.includes('abdomen'), mus = f.includes('musculo');
    const best = hide ? null : fat && (mus || B < 22) ? 'recomp' : fat ? 'grasa' : mus && !['recomp', 'fuerza'].includes(p.goal) ? 'musculo' : null;
    return `<header><div class="in"><div class="top"><b>Mi objetivo</b><button data-a="unfocus">Listo</button></div><h1>¿Qué quieres lograr?</h1><p class="lead">Elige una o varias. Tu menú y tus hábitos se ajustan.</p>${ART.scene('f_meta')}</div></header>
    <main class="in"><section class="stack" style="gap:20px"><div class="chips">${Object.entries(FOCUS).filter(([k]) => !hide || !['cara', 'abdomen'].includes(k)).map(([k, t]) => `<label><input type="checkbox" id="fo-${k}" data-fo="${k}" ${f.includes(k) ? 'checked' : ''}>${t}</label>`).join('')}</div>
      ${best && best !== p.goal ? `<div class="note"><b>Tu meta actual es "${GOALS[p.goal]}".</b><p style="margin:4px 0 12px">Para lo que elegiste te conviene "${GOALS[best]}".${best === 'recomp' ? ' Recorta poco y mantiene alta la proteína, para bajar grasa sin frenar el músculo.' : ''} Tus calorías cambiarán.</p><button class="pri" data-a="setgoal" data-v="${best}">Cambiar a ${GOALS[best].toLowerCase()}</button></div>` : f.length && !hide ? `<p class="note"><b>Tu meta "${GOALS[p.goal]}" va bien con esto.</b> Tu plan de hoy: ${fmt(n.kcal)} kcal y ${fmt(n.protein)} g de proteína.</p>` : ''}
      ${f.includes('cara') ? `<div><h2>Tu cara</h2><p style="margin-top:8px">No se puede bajar grasa solo de la cara: ni masajes ni ejercicios faciales la queman. Se afina cuando baja la grasa de todo el cuerpo, y cuánto depende también de tu genética.</p>${B - 1.33 >= 20 ? `<p style="margin-top:8px">A tu estatura, el cambio suele empezar a notarse al bajar unos <b>${fmt(1.33 * h2, 1)} kg</b>. Si a la vez subes músculo, la báscula se mueve menos: guíate también por tu cintura y por fotos con la misma luz.</p>` : '<p style="margin-top:8px"><b>Tu peso ya está en la parte baja de lo saludable.</b> Bajar más no te conviene; enfócate en fuerza, comida suficiente y descanso.</p>'}<p style="margin-top:8px">Parte puede ser hinchazón pasajera por mucha sal, alcohol o poco sueño. Si la cara se te hincha de golpe, con dolor o falta de aire, busca atención médica.</p></div>` : ''}
      ${f.includes('abdomen') ? '<div><h2>Tu abdomen</h2><p style="margin-top:8px">Las abdominales fortalecen, pero no queman la grasa de esa zona. Lo que funciona es el recorte moderado de calorías, la fuerza y caminar. Mide tu cintura en cada revisión.</p></div>' : ''}
      ${mus ? `<div><h2>Tu músculo</h2><p style="margin-top:8px">${hide ? 'Incluye proteína en cada comida, entrena fuerza y descansa.' : `Llega a tus ${fmt(n.protein)} g de proteína repartidos en el día, sube peso o repeticiones poco a poco y duerme 7 horas o más.`}${fat ? ' Subir músculo y bajar grasa a la vez es posible, sobre todo si empiezas o regresas, pero avanza más lento que buscar una sola cosa.' : ''}</p></div>` : ''}
      ${f.includes('energia') ? '<div><h2>Tu energía</h2><p style="margin-top:8px">Come a horas parecidas, incluye granos enteros, frijol y fruta, y duerme bien. Si el cansancio dura semanas, coméntalo con tu médico.</p></div>' : ''}
      ${f.length ? '<p>En Comida verás tus hábitos del día. Cada uno suma 5 puntos.</p>' : ''}<div><button class="pri" data-a="unfocus">Volver a mi menú</button></div></section></main>`;
  }
  // Lista del súper: la semana completa para una sola ida, o un día para saber qué se usa
  function shopSpan() {
    const o = ui.shop ||= { mode: 'week', wk: 0, day: null }, m = addDays(monday(today()), o.wk * 7), end = addDays(m, 6);
    const day = o.day && o.day >= m && o.day <= end ? o.day : o.wk ? m : today();
    return o.mode === 'day' ? { ...o, mon: m, from: day, len: 1, title: `${cap1(DAYL[(toDate(day).getDay() + 6) % 7])} ${nice(day)}` } : { ...o, mon: m, from: m, len: 7, title: `Del ${nice(m)} al ${nice(end)}` };
  }
  const buy = (k, q) => F[k].u ? (n => `${n} ${n > 1 ? F[k].u[2] : F[k].u[1]}`)(Math.ceil(q / F[k].u[0])) : q >= 1000 ? fmt(q / 1000, 1) + ' kg' : q + ' g';
  const items = l => l.map(([k, q]) => `<li>${F[k].n}${(P().pantry || []).includes(k) ? ' <b>(marcado en casa)</b>' : ''}${flags(P()).noNumbers ? '' : `: ${buy(k, q)}`}</li>`).join('');
  function comida() {
    if (ui.focus) return focusView();
    if (ui.fix && !ui.eat) return fixView();
    if (ui.eat) return eatView();
    if (ui.guide && !flags(S.profile).noNumbers) return guideView();
    if (ui.home) return homeView();
    const p = P(), fl = flags(p), n = nut(), t = today(), date = ui.foodDay || t, mon = monday(t), D = days()[date] || {}, M = dayMenu(p, date, n, p.food), hide = fl.noNumbers;
    const low = M.total.p < n.protein * .85, used = new Set(['f_olla', 'f_foto', 'f_lupa', 'f_lonche', 'f_meta', 'f_mesa']);
    const extra = (x, inn) => `<div class="meal own" ${inn && !x.photo ? 'style="display:block"' : ''}>${x.photo ? `<img data-ph="${esc(x.id)}" alt="Foto de ${esc(x.name)}">` : inn ? '' : `<div class="thumb s-d" style="width:84px">${ART.tile(ART.dish(x, used))}</div>`}<div><p class="mut sm">Registrado por ti${x.k != null && !hide ? `, ${fmt(x.k)} kcal` : ''}</p><h3>${esc(x.name)}</h3>${x.k != null && !hide ? nut4(macOf(x)) : ''}<button class="txt" data-a="eat" data-id="${esc(x.id)}">Editar</button> <button class="txt" data-a="deleat" data-id="${esc(x.id)}">${ui.ask === x.id ? 'Toca otra vez para borrar' : 'Borrar'}</button></div></div>`;
    const sh = shopSpan(), list = shopping(p, sh.from, n, p.food, sh.len);
    return `<header><div class="in">${top(date === t ? 'Menú de hoy' : `Menú del ${DAYL[dow(date)]}`)}${hide ? '<h1>Comer variado y suficiente</h1><p style="margin-top:8px">Llena medio plato con verduras y fruta, una cuarta parte con granos o leguminosas y otra con proteína.</p>' : date === t || (date < t && eaten(date).any) ? progressView(eaten(date), n, date) : `<h1>${fmt(n.kcal)} kcal al día</h1><div class="facts" style="margin-top:16px">${[['Proteína', n.protein], ['Carbohidratos', n.carbs], ['Grasas', n.fat], ['Fibra', n.fiber]].map(([l, x]) => `<div><span class="big">${x} g</span>${l}</div>`).join('')}</div>`}${ART.scene('f_mesa')}</div></header>
    <main class="in"><section class="stack"><button class="ban wide b-comida" data-a="home"><span><b>Cocinar con lo que tengo</b></span>${ART.tile('f_olla')}</button>${wide('eat', 'Comí otra cosa', '', 'f_foto', 's-d')}${hide ? '' : wide('guide', '¿Qué trae cada alimento?', '', 'f_lupa', 's-n')}${wide('fix', 'Mis comidas fijas', p.fixedOff ? 'En pausa.' : (p.fixed || []).length ? `${p.fixed.length} ${p.fixed.length === 1 ? 'guardada' : 'guardadas'}.` : '', 'f_lonche', 's-c')}${wide('focus', 'Mi objetivo', focusOf().map(k => FOCUS[k]).join(', ') || '', 'f_meta', 's-n')}<div class="week">${DAY.map((l, i) => { const d = addDays(mon, i); return `<button data-a="fday" data-v="${d}" class="${d === date ? 'sel' : ''}" aria-label="${DAYL[i]}"><span>${l}</span><b>${+d.slice(8)}</b></button>`; }).join('')}</div></section>
    <section><h2>${date === t ? 'Hoy' : DAYL[dow(date)][0].toUpperCase() + DAYL[dow(date)].slice(1)}</h2>${hide ? '' : `<p class="mut" style="margin:6px 0 12px">Menú: ${fmt(M.total.k)} kcal y ${fmt(M.total.p)} g de proteína.${low ? ' Le falta proteína: cambia algún plato.' : ''}</p>`}
    ${(() => { const e = eaten(date), X = D.extras || []; return `${e.any && !hide ? (a => `<p class="note" style="margin-bottom:8px"><b>${a[0] > 0 || a[1] > 0 ? `${date === t ? 'Te faltan' : 'Faltaron'} ${a.map((v, i) => v > 0 ? fmt(v) + (i ? ' g de proteína' : ' kcal') : '').filter(Boolean).join(' y ')}.` : 'Meta de calorías y proteína cumplida.'}</b></p>`)([Math.round(n.kcal) - Math.round(e.k), Math.round(n.protein) - Math.round(e.p)]) : ''}${X.filter(x => !M.meals.some(m => m.i === x.rep)).map(x => extra(x)).join('')}`; })()}
    ${date <= t && habitsOf().length ? `<div class="stack" style="margin:18px 0 8px;gap:10px"><h3>Hábitos para tu objetivo</h3>${habitsOf().map(([k, h]) => `<div class="hab"><button class="ck" data-a="habit" data-d="${date}" data-k="${k}" aria-pressed="${(D.habits || []).includes(k)}" aria-label="${h[0]}">${(D.habits || []).includes(k) ? 'Sí' : ''}</button><span>${h[0]}</span></div>`).join('')}</div>` : ''}
    ${M.meals.map(m => { const key = `${date}-${m.i}`, open = ui.meal === key, x = (D.extras || []).find(z => z.rep === m.i), kc = x ? x.k : m.blank ? null : m.t.k, st = !x && D.meals?.[m.i] ? 'Hecho' : ''; return `<div class="mb s-${m.slot} ${open ? 'open' : ''}"><button class="dish" data-a="meal" data-k="${key}" aria-expanded="${open}" aria-controls="mb-${m.i}"><span><b>${SLOTNAME[m.slot]}</b><small>${x ? `Comiste: ${esc(x.name)}` : esc(m.name)}</small><small class="st">${[st, hide || kc == null ? '' : `${fmt(kc)} kcal`].filter(Boolean).join('. ')}</small></span>${ART.tile(ART.dish(x || m, used))}<i class="ar" aria-hidden="true"></i></button><div id="mb-${m.i}" ${open ? '' : 'hidden'}>${!open ? '' : `${x ? `${extra(x, 1)}<details class="was"><summary>Lo que te tocaba</summary>` : ''}<div class="meal" ${x ? 'style="display:block"' : ''}>${x ? '' : `<button class="ck" data-a="ate" data-d="${date}" data-i="${m.i}" aria-pressed="${!!D.meals?.[m.i]}" ${date > t ? 'disabled' : ''} aria-label="Marcar ${esc(m.name)}">${D.meals?.[m.i] ? 'Sí' : ''}</button>`}<div>${m.fixed && m.photo ? `<img class="shot" data-ph="${esc(m.id)}" alt="Foto de ${esc(m.name)}">` : ''}<p class="mut sm">${m.fixed ? `Tu comida fija${fixK(m)}` : `${m.min} min${hide ? '' : `, ${fmt(m.t.k)} kcal`}`}</p><h3>${esc(m.name)}</h3>${hide || m.blank ? '' : nut4(mealMac(m))}<ul>${Object.entries(m.g).map(([k, g]) => `<li>${F[k].n}${hide ? '' : `: ${qty(k, g)}`}</li>`).join('')}</ul>${hide || !Object.keys(m.g).length ? '' : each(m.g)}<p style="white-space:pre-line">${m.fixed ? esc(m.how) : m.how}</p>${m.fixed ? `<button class="txt" data-a="skipfix" data-k="${date}-${m.i}">Este día no: ver plato del plan</button>` : p.fixSkip?.[`${date}-${m.i}`] && !m.custom ? `<button class="txt" data-a="skipfix" data-k="${date}-${m.i}">Volver a mi comida fija</button> ` : ''}${m.custom ? `<button class="txt" data-a="uncustom" data-k="${date}-${m.i}">Volver al plato del plan</button>` : m.count > 1 ? `<button class="txt" data-a="food" data-k="${date}-${m.i}">Cambiar plato</button>` : ''}</div></div>${x ? '</details>' : ''}`}</div></div>`; }).join('')}</section>
    <section class="two"><div><h2>Lista del súper</h2><div class="chips" style="margin:12px 0 10px">${[['week', 'Toda la semana'], ['day', 'Por día']].map(([v, l]) => `<label><input type="radio" name="shm" id="shm-${v}" data-sh="mode" value="${v}" ${sh.mode === v ? 'checked' : ''}>${l}</label>`).join('')}</div><div class="row" style="margin-bottom:10px"><button data-a="shopwk" aria-label="Cambiar de semana">${sh.wk ? 'Ver esta semana' : 'Ver la próxima semana'}</button></div>${sh.mode === 'day' ? `<div class="week">${DAY.map((l, i) => { const x = addDays(sh.mon, i); return `<button data-a="shopday" data-v="${x}" class="${x === sh.from ? 'sel' : ''}" aria-label="${DAYL[i]}" aria-pressed="${x === sh.from}"><span>${l}</span><b>${+x.slice(8)}</b></button>`; }).join('')}</div>` : ''}<p class="mut sm" style="margin:8px 0">${sh.title}</p>${Object.entries(list).map(([g, l]) => sh.mode === 'day' ? `<h3 style="margin-top:12px">${g}</h3><ul>${items(l)}</ul>` : `<details><summary>${g}</summary><ul>${items(l)}</ul></details>`).join('')}${(o => o.length ? `<h3 style="margin-top:12px">De tus recetas</h3><ul>${o.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')(ownList(sh))}<button data-a="copylist" style="margin:8px 0 12px">Copiar lista</button>${hide ? '' : fold('Cómo leer los pesos', '<p>Son para una persona y del alimento ya cocido, salvo avena y soya. En crudo, compra un poco más de carne y mucho menos arroz, pasta y frijol.</p>')}</div>
    <div class="stack">${hide ? '' : `${n.notes.map(x => `<p class="note">${x}</p>`).join('')}`}${p.diet === 'vegano' ? '<p class="note">En una dieta vegana necesitas suplemento o alimentos fortificados con vitamina B12.</p>' : ''}${fold('Reglas simples', `${hide ? '' : `<p>${{ grasa: `El plan come unas ${fmt(n.tdee - n.kcal)} kcal menos de lo que gastas. Más recorte pondría en riesgo tu músculo.`, musculo: `El plan suma unas ${fmt(n.kcal - n.tdee)} kcal a tu gasto. Más no acelera el músculo y sí puede añadir grasa.` }[p.goal] || 'El plan se mantiene cerca de lo que gastas.'}</p><p>Tu gasto estimado es de ${fmt(n.tdee)} kcal. Puede variar más de 10%, y tus revisiones lo corrigen.</p>`}<p>Reparte la proteína entre tus comidas y toma agua según tu sed; más si sudas mucho.</p><p>Reduce refrescos y ultraprocesados antes de preocuparte por detalles.</p>`)}</div></section></main>`;
  }

  // ---- Progreso ----
  function chart() {
    const svg = $('#wchart'); if (!svg) return;
    const c = checkins().filter(x => x.weight), W = svg.clientWidth, H = 260, p = S.profile;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const tg = p.target || null, ys = c.map(x => x.weight).concat(tg || []), lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
    const d0 = c[0].date, span = Math.max(14, daysBetween(d0, c[c.length - 1].date)), X = d => 40 + daysBetween(d0, d) / span * (W - 90), Y = v => 16 + (hi - v) / (hi - lo) * (H - 50);
    const st = Math.max(1, Math.ceil((hi - lo) / 4)); let g = '';
    for (let v = lo; v <= hi; v += st) g += `<line x1="40" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 5}" font-size="13" fill="var(--mut)">${v}</text>`;
    const l = c[c.length - 1];
    svg.innerHTML = g + (tg ? `<line x1="40" x2="${W}" y1="${Y(tg)}" y2="${Y(tg)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W}" y="${Y(tg) - 7}" text-anchor="end" font-size="14" font-weight="600" fill="var(--ink)">Meta ${fmt(tg, 1)} kg</text>` : '')
      + `<polyline points="${c.map(x => `${X(x.date)},${Y(x.weight)}`).join(' ')}" fill="none" stroke="var(--tx)" stroke-width="3"/>` + c.map(x => `<circle cx="${X(x.date)}" cy="${Y(x.weight)}" r="5" fill="var(--tx)" stroke="var(--bg)" stroke-width="2"><title>${nice(x.date)}: ${fmt(x.weight, 1)} kg</title></circle>`).join('')
      + `<text x="${X(l.date) + 9}" y="${Y(l.weight) + (tg && l.weight > tg ? -8 : 18)}" font-size="15" font-weight="600" fill="var(--ink)">${fmt(l.weight, 1)}</text><text x="40" y="${H - 6}" font-size="13" fill="var(--mut)">${nice(d0)}</text>${c.length > 1 ? `<text x="${X(l.date)}" y="${H - 6}" text-anchor="middle" font-size="13" fill="var(--mut)">${nice(l.date)}</text>` : ''}`;
  }
  const ro = new ResizeObserver(() => chart());
  function progreso() {
    const p = P(), fl = flags(p), c = checkins(), w = c.filter(x => x.weight), waist = c.filter(x => x.waist), n = nut(), adv = advise(p, c, today()), t = today();
    if (ui.chk) return checkView();
    const diff = w.length > 1 ? w[w.length - 1].weight - w[0].weight : 0;
    const title = fl.noNumbers ? 'Tu constancia' : w.length > 1 ? (Math.abs(diff) < .1 ? 'Tu peso se mantiene' : `${fmt(Math.abs(diff), 1)} kg ${diff < 0 ? 'menos' : 'más'} desde que empezaste`) : 'Aquí verás tu avance';
    const weeks = [...Array(8)].map((_, i) => { const m = addDays(monday(t), (i - 7) * 7); return [m, new Set(sessions().filter(s => s.date >= m && s.date < addDays(m, 7)).map(s => s.date)).size]; }).filter(x => x[0] >= monday(p.start));
    const b = bests(sessions()).sort((a, z) => a.date < z.date ? 1 : -1).slice(0, 10);
    return `<header><div class="in">${top('Progreso')}<h1>${title}</h1>${!fl.noNumbers && p.target ? `<p style="margin-top:8px">${n.eta ? `${fmt(p.target, 1)} kg cerca del ${nice(addDays(t, n.eta * 7))}, a este ritmo.` : `Meta: ${fmt(p.target, 1)} kg.`}</p>` : ''}<div class="cta"><button class="pri" data-a="check">Nueva revisión</button></div>${ART.scene('climb')}</div></header>
    <main class="in">${fl.noNumbers || !w.length ? '' : `<section><h2>Peso, kg</h2><svg id="wchart" style="width:100%;height:260px;display:block;margin-top:14px" role="img" aria-label="Peso por fecha: ${w.map(x => `${nice(x.date)} ${x.weight}`).join(', ')}"></svg>${w.length < 3 ? '<p class="mut sm" style="margin-top:8px">Con tres registros en dos semanas o más podré ver tu tendencia. El peso sube y baja cada día por agua y comida.</p>' : ''}</section>`}
    ${adv ? `<section class="stack"><h2>${adv.add ? 'Ajuste sugerido' : 'Tu plan va bien así'}</h2><p>${adv.rate > 0 ? '+' : ''}${fmt(adv.rate, 2)} kg por semana. Esperado: ${n.rate > 0 ? '+' : ''}${fmt(n.rate, 2)}.</p>${/No cambies nada/.test(adv.why) ? '' : `<p>${adv.why}</p>`}${adv.add ? `<div><button class="pri" data-a="adj" data-v="${adv.add}">${adv.add > 0 ? 'Sumar' : 'Restar'} ${Math.abs(adv.add)} kcal al día</button></div>` : ''}</section>` : ''}
    <section class="two"><div><h2>Sesiones por semana</h2>${weeks.map(([m, k]) => `<div class="bar"><span>${nice(m)}</span><i><b style="width:${k / Math.max(7, p.days.length) * 100}%"></b></i><span>${k} de ${p.days.length}</span></div>`).join('')}</div>
    <div><h2>Mejores marcas</h2>${b.length ? b.map(x => `<p class="row sp" style="margin-top:8px;max-width:none"><span>${esc(exName(x.id))}</span><b>${x.kind === 'kg' ? fmt(x.x.kg, 1) + ' kg × ' : ''}${x.x.reps}${EX.find(e => e.id === x.id)?.sec ? ' s' : x.kind === 'kg' ? '' : ' reps'}</b></p>`).join('') : '<p style="margin-top:8px">Se llenan solas cuando registras tus series.</p>'}</div></section>
    ${c.length ? `<section><h2>Revisiones</h2>${[...c].reverse().map(x => `<details><summary>${nice(x.date)}${x.weight && !fl.noNumbers ? `. ${fmt(x.weight, 1)} kg` : ''}</summary><p style="margin-top:8px">${[x.waist && !fl.noNumbers && `Cintura ${fmt(x.waist, 1)} cm`, x.energy && `Energía ${x.energy} de 5`, x.hunger && `Hambre ${x.hunger} de 5`, x.adherence && `Cumplimiento ${x.adherence} de 5`].filter(Boolean).join('. ') || 'Registro inicial'}.</p>${x.note ? `<p>${esc(x.note)}</p>` : ''}<button class="txt" data-a="delc" data-v="${x.date}">${ui.ask === x.date ? 'Toca otra vez para borrar' : 'Borrar revisión'}</button></details>`).join('')}</section>` : ''}</main>`;
  }
  function checkView() {
    const c = ui.chk, fl = flags(S.profile), sc = (k, l, a, b) => `<div><label for="c-${k}">${l}</label><select id="c-${k}" data-c="${k}">${[1, 2, 3, 4, 5].map(v => `<option value="${v}" ${+c[k] === v ? 'selected' : ''}>${v}${v === 1 ? ' - ' + a : v === 5 ? ' - ' + b : ''}</option>`).join('')}</select></div>`;
    const nm = (k, l, mn, mx) => `<div><label for="c-${k}">${l}</label><input id="c-${k}" data-c="${k}" type="number" inputmode="decimal" step=".1" min="${mn}" max="${mx}" value="${esc(c[k])}"></div>`;
    return `<header><div class="in"><div class="top"><b>Revisión del ${nice(today())}</b><button data-a="uncheck">Cancelar</button></div><h1>¿Cómo vas?</h1>${fl.noNumbers ? '' : '<p style="margin-top:8px">Pésate al despertar, después de ir al baño, para comparar siempre igual.</p>'}</div></header>
    <main class="in"><section class="stack"><div class="grid">${fl.noNumbers ? '' : nm('weight', 'Peso en kg', 35, 250) + nm('waist', 'Cintura en cm (opcional)', 45, 200)}${sc('energy', 'Energía', 'muy baja', 'muy alta')}${sc('hunger', 'Hambre', 'nada', 'mucha')}${sc('adherence', '¿Cuánto seguiste el plan?', 'casi nada', 'casi todo')}</div><div><label for="c-note">Nota (opcional)</label><textarea id="c-note" data-c="note" rows="3" maxlength="500">${esc(c.note)}</textarea></div><p class="err" id="cerr" role="alert"></p><div><button class="pri" data-a="savec">Guardar revisión</button></div></section></main>`;
  }

  // Con un tema privado activo, los niveles tienen personajes
  const DUEL = typeof HEROES !== 'undefined';
  const hero = l => HEROES.D[HEROES.at(l)[0]], foe = l => HEROES.D[HEROES.at(l)[1]];
  const life = R => Math.max(1, Math.ceil((R.to - R.xp) / (R.to - R.from) * 100)); // vida que le queda al villano del nivel
  const hp = R => `<div class="hp"><div class="row sp"><b>${foe(R.level).n}</b><span>${life(R)}% de vida</span></div><div class="hpb" role="img" aria-label="Vida de ${foe(R.level).n}: ${life(R)}%"><i style="width:${life(R)}%"></i></div></div>`;
  // Trofeos del tema: uno por villano derrotado
  const won = l => Math.min(HEROES.TROPHIES.length, l - 1);
  function trophies(l) {
    const T = HEROES.TROPHIES, n = won(l);
    return `<section><h2>Tu personaje</h2><div class="me">${ART.hero(n)}<div><b>${n} de ${T.length} trofeos</b><p>${n < T.length ? `Vence a ${foe(n + 1).n} y ganas: ${T[n][0]}.` : 'Traje completo. Ya los ganaste todos.'}</p></div></div><ol class="tro">${T.map(([name, part], i) => `<li class="${i < n ? 'on' : ''}"><span><b>${name}</b><small>${part}</small></span><small>${i < n ? 'Ganado' : `Lo tiene ${foe(i + 1).n}`}</small></li>`).join('')}</ol></section>`;
  }
  // Desglose de los puntos, dentro del banner de Logros
  const ptsMenu = R => `<details class="pts"><summary>¿De qué son mis ${fmt(R.xp)} puntos?</summary>${R.parts.length ? `<ul>${R.parts.map(([a, b, c]) => `<li><span><b>${a}</b><small>${c}</small></span><b>${fmt(b)}</b></li>`).join('')}<li><b>Total</b><b>${fmt(R.xp)}</b></li></ul>` : '<p>Aún no tienes puntos. Registra una sesión o una comida para empezar.</p>'}</details>`;
  function logros() {
    const R = rewards(P(), sessions(), checkins(), days(), today()), f = Math.min(1, (R.xp - R.from) / (R.to - R.from)), won = R.badges.filter(b => b.won).length;
    return `<header><div class="in">${top('Logros')}${DUEL ? `<h1>Nivel ${R.level}: ${hero(R.level).n}</h1>${hp(R)}<p class="lead">Tienes ${fmt(R.xp)} puntos. ${R.hold ? `Ya tienes los puntos: cae desde el ${nice(R.hold)}, en tu semana final` : `Con ${fmt(R.to - R.xp)} más lo derrotas`}${R.hold ? '' : R.level < HEROES.LADDER.length ? ` y subes a ${hero(R.level + 1).n}` : ' y subes de nivel'}.</p>` : `<h1>Nivel ${R.level}</h1><p class="lead">${fmt(R.xp)} puntos. ${R.hold ? `El nivel ${R.level + 1} se abre el ${nice(R.hold)}, en tu semana final.` : `Faltan ${fmt(R.to - R.xp)} para el nivel ${R.level + 1}.`}</p><div class="lvl"><i style="width:${f * 100}%"></i></div>`}${ptsMenu(R)}<p class="lead">Racha: ${R.streak} ${R.streak === 1 ? 'semana' : 'semanas'}. Insignias: ${won} de ${R.badges.length}.</p>${DUEL ? ART.versus(...HEROES.at(R.level)) : ART.scene('cheer')}</div></header>
    <main class="in">${DUEL ? `${trophies(R.level)}<section><h2>Tu escalada de poder</h2><p style="margin:8px 0 14px">${S.profile.scale && R.level < 11 ? `Final estimado: ${nice(S.profile.scale.end)}.` : ''}</p><div class="stack">${HEROES.LADDER.map(([h, v], i) => { const l = i + 1, on = l <= R.level; return `<div class="rung ${on ? 'on' : ''} ${l === R.level ? 'now' : ''}"><div class="rt"><b>${HEROES.D[h].n}</b><small>${l === R.level ? `Nivel ${l}, eres tú` : `Nivel ${l}`}</small>${l === R.level ? hp(R) : `<small>${on ? 'Derrotaste a' : 'Te enfrentarás a'} ${HEROES.D[v].n}</small>`}</div>${ART.versus(h, v, l < R.level)}</div>`; }).join('')}</div></section>` : ''}<section><h2>Insignias</h2><div class="badges" style="margin-top:14px">${R.badges.map(b => `<div class="bibx ${b.won ? 'won' : ''}"><span class="bibn">${b.won ? fmt(b.goal) : `${fmt(b.v)}/${fmt(b.goal)}`}</span><b>${b.name}</b><br><span class="sm">${b.how}</span></div>`).join('')}</div></section>
    <section class="two"><div><h2>Colores de pista</h2><div class="row" style="margin-top:12px">${R.themes.map(t => `<button class="row" data-a="theme" data-v="${t.id}" ${t.open ? '' : 'disabled'} aria-pressed="${S.profile.theme === t.id}"><i class="sw" data-c="${t.id}" style="background:var(--track)"></i>${t.name}${t.open ? (S.profile.theme === t.id ? ', en uso' : '') : `, nivel ${t.lv}`}</button>`).join('')}</div></div>
    <div>${fold('Cómo se ganan los puntos', `${[['Entrenar', 50], ['Cada 100 kg movidos o serie sin peso', '1, máx. 40'], ['Superar una marca', '10, máx. 20'], ['Otra actividad el mismo día', 20], ['Hábito de tu objetivo', 5], ['Revisión', 40], ['Meta de pasos', 15], ['Comida registrada', 5], ['Dormir 7 h o más', 5]].map(([a, b]) => `<p class="row sp" style="margin-top:8px;max-width:none"><span>${a}</span><b>${b}</b></p>`).join('')}${S.profile.minus && !flags(P()).noNumbers && !flags(P()).stop ? `<h3 style="margin-top:22px">Lo que baja puntos</h3>${[['No entrenar cuando tocaba', '−5'], ['Dormir menos de 6 h, con siesta', '−5'], [`Caminar menos de ${fmt(lowSteps(P(), today()))} pasos`, '−5']].map(([a, b]) => `<p class="row sp" style="margin-top:8px;max-width:none"><span>${a}</span><b>${b}</b></p>`).join('')}<p class="mut sm" style="margin-top:12px">Máximo −${LOSE.week} por semana. No pierdes niveles ni trofeos.</p>` : ''}<p class="mut sm" style="margin-top:12px">Puedes faltar a una sesión por semana sin perder la racha.</p>`)}</div></section></main>`;
  }

  function perfil() {
    const p = S.profile;
    return `<header><div class="in"><div class="top"><b>Perfil</b><button data-a="tab" data-v="hoy">Cerrar</button></div><div class="avah"><img src="perfil.png" alt="Tu imagen de perfil" width="88" height="88"><h1>${esc(p.name) || GOALS[p.goal]}</h1></div><p style="margin-top:8px">${p.name ? `${GOALS[p.goal]}. ` : ''}${p.days.length} días por semana, ${p.minutes} min.</p><div style="margin-top:16px"><button class="pri" data-a="edit">Cambiar mis respuestas</button></div>${ART.scene('walk')}</div></header>
    <main class="in">${remBox()}${loseBox()}
    <section class="stack"><h2>Tema privado</h2>${TEMA.on ? '<div><button data-a="temaoff">Volver al tema normal</button></div>' : '<div><label for="tk">Clave del tema</label><input id="tk" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div><p class="err" id="terr" role="alert"></p><div><button data-a="temaon">Activar tema</button></div>'}</section>
    <section class="stack"><h2>Tus datos</h2><p>Solo están en este teléfono${AVISOS && remOf().on ? ', salvo tus días, horas y último entrenamiento, que usa el recordatorio' : ''}. Guarda un respaldo: si borras la app, se pierden.</p><div class="row"><button data-a="share">Guardar respaldo</button><button data-a="copy">Copiar sin fotos</button><button data-a="wipe">${ui.ask === 'wipe' ? 'Toca otra vez para borrar todo' : 'Borrar todo'}</button></div><details><summary>Restaurar un respaldo</summary><label for="impf" style="margin-top:8px">Elige el archivo de respaldo</label><input id="impf" type="file" accept=".json,application/json,text/plain"><label for="imp" style="margin-top:12px">O pega el texto copiado</label><textarea id="imp" rows="4"></textarea><button data-a="import" style="margin-top:10px">Restaurar</button></details></section>${installHelp()}<section>${fold('En qué se basa tu plan', `<p>Las reglas vienen de guías oficiales y estudios. El menú y la elección de ejercicios son decisiones de diseño, no recetas clínicas.</p>${SOURCES.map(([t, d, a, u]) => `<details><summary>${t}</summary><p style="margin-top:6px">${d}</p><p class="sm"><a href="${u}" target="_blank" rel="noopener">${a}</a></p></details>`).join('')}`)}</section></main>`;
  }

  // ---- Dibujo y eventos ----
  const VIEWS = { hoy, entreno, comida, progreso, logros, perfil };
  function render() {
    const open = [...document.querySelectorAll('details[open]>summary')].map(s => s.textContent);
    if (!S.profile && !ui.form) ui.form = { ...DEF };
    document.documentElement.dataset.c = S.profile?.theme || 'tartan';
    document.documentElement.dataset.tab = ui.form ? 'form' : ui.tab;
    $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue(document.documentElement.dataset.tab === 'comida' ? '--c-comida' : ui.tab === 'progreso' ? '--c-progreso' : ui.tab === 'logros' ? '--c-logros' : '--track').trim();
    ART.who = (ui.form || S.profile).sex;
    if (S.profile && !ui.form) { // guarda el nivel ganado y perdona lo que lo haría bajar
      if (S.profile.minus === undefined) save('profile', '', { ...S.profile, minus: today() });
      const lg = S.profile.daysLog || []; if (lg[lg.length - 1]?.[1].join() !== S.profile.days.join()) save('profile', '', { ...S.profile, daysLog: [...lg.filter(x => x[0] !== today()), [today(), [...S.profile.days]]] });
      const R = snapR(), top = Math.max(S.profile.top || 1, R.level);
      if (top !== S.profile.top || R.over) save('profile', '', { ...S.profile, top, forgiven: (S.profile.forgiven || 0) + R.over });
    }
    if (S.profile && S.profile.scale?.key !== scaleKey(S.profile)) save('profile', '', { ...S.profile, scale: rescale(P(), rewards(P(), sessions(), checkins(), days(), today()).xp, today()) }); // nuevo plazo o nuevos días
    if (DUEL && S.profile) HEROES.BYPOSE.cheer = HEROES.at(rewards(P(), sessions(), checkins(), days(), today()).level)[0];
    ro.disconnect();
    $('#app').innerHTML = ui.form ? formView() : VIEWS[ui.tab]() + `<nav aria-label="Secciones"><div>${[['hoy', 'Hoy'], ['entreno', 'Entreno'], ['comida', 'Comida'], ['progreso', 'Progreso'], ['logros', 'Logros']].map(([k, n]) => `<button data-a="tab" data-v="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</div></nav>`;
    document.querySelectorAll('summary').forEach(s => { if (open.includes(s.textContent)) s.parentElement.open = true; });
    if (ui.form) formHints();
    document.querySelectorAll('[data-ph]').forEach(async i => { const u = await Photos.get(i.dataset.ph).catch(() => null); u ? i.src = u : i.remove(); });
    if (ui.live && ui.tab === 'entreno') { tally(); awake(true); }
    if ($('#wchart')) { ro.observe($('#wchart')); chart(); }
    syncRem();
  }
  const go = t => { ui.tab = t; ui.hist = ui.home = ui.eat = ui.act = ui.focus = ui.fix = ui.guide = ui.meal = null; ui.ask = null; render(); scrollTo(0, 0); };
  const confirm2 = k => { if (ui.ask === k) { ui.ask = null; return true; } ui.ask = k; render(); return false; };
  const keepLive = () => lsSet('plan-live', ui.live);

  let end = 0, iv;
  let snd, wake, beeped;
  const beep = (f, d = .12) => { if (!snd) return; try { const o = snd.createOscillator(), g = snd.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, snd.currentTime); g.gain.exponentialRampToValueAtTime(.001, snd.currentTime + d); o.connect(g).connect(snd.destination); o.start(); o.stop(snd.currentTime + d); } catch { } };
  const awake = async on => { try { if (on && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); } else if (!on) { await wake?.release(); wake = null; } } catch { } }; // la pantalla no se apaga durante la sesión
  // t: { end, total, kind: 'rest' | 'work', next, id, j }. Se guarda con la sesión para sobrevivir a una recarga
  function runT(t) {
    clearInterval(iv); ui.live.t = t; keepLive(); beeped = 99; let shown = false;
    const f = () => {
      const r = Math.ceil((t.end - Date.now()) / 1000);
      if (r <= 0) {
        stopT(); if (t.change) toEx(t.id); beep(1050, .5); navigator.vibrate?.([200, 100, 200]);
        if (t.kind === 'work') { const b = [...document.querySelectorAll('[data-a=set]')].find(x => x.dataset.id === t.id && x.dataset.j === String(t.j)); if (b && !ui.live.log[t.id][t.j].ok) A.set(b); }
        else toast(t.next ? `Descanso terminado. ${t.next}` : 'Descanso terminado.');
        return;
      }
      if (r <= 3 && r < beeped) { beeped = r; beep(700); }
      if (t.change && $('#nleft')) { $('#nleft').textContent = `${Math.floor(r / 60)}:${pad(r % 60)}`; }
      $('#tleft').textContent = `${Math.floor(r / 60)}:${pad(r % 60)}`;
      $('#tbar').style.width = clamp((t.end - Date.now()) / t.total / 10, 0, 100) + '%';
      if (!shown) { shown = true; $('#tname').textContent = t.kind === 'work' ? 'Aguanta' : t.change ? 'Cambio de ejercicio' : 'Descanso'; $('#tnext').textContent = t.next || ''; $('#tpic').innerHTML = t.id ? ART.tile(ART.ex(exOf(t.id))) : ''; if (t.change && t.id && ui.live.log[t.id]) nextView(t); else { $('#timer').hidden = false; document.body.classList.add('timing'); } }
    };
    f(); iv = setInterval(f, 200);
  }
  // Contador del cardio: recorre calentamiento, rondas, cierre y enfriamiento. L.c = { i, end, left }; left solo existe en pausa
  const cseq = s => {
    const casa = s.mode === 'casa', part = (x, tag) => { const h = HOUSE[x.id]; return { min: x.min, lv: x.lv, tag, name: h ? h[0] : x.lv, d: h ? h[2] : x.d, pose: h ? h[1] : ART.session(s) }; }, side = (name, min, d) => ({ min, name, d, tag: '', pose: casa ? 'march' : ART.session(s) });
    return [side('Calentamiento', s.warm, s.warmT), ...Array.from({ length: s.n }, (_, k) => s.loop.map(x => part(x, s.n > 1 ? `Ronda ${k + 1} de ${s.n}` : ''))).flat(), ...s.end.map(x => part(x, 'Para terminar')), side('Enfriamiento', s.cool, s.coolT)].filter(x => x.min > 0);
  };
  const mmss = r => `${Math.floor(r / 60)}:${pad(r % 60)}`;
  function runC() {
    stopT(); const L = ui.live, q = cseq(L.s); let drawn = -1; beeped = 99;
    const f = () => {
      const c = L.c; if (ui.live !== L || !c) return hideC();
      let ch = false;
      while (c.left == null && c.i < q.length && Date.now() >= c.end) { c.i++; ch = true; if (c.i < q.length) c.end += q[c.i].min * 60000; } // si el celular se bloqueó, se pone al corriente
      if (ch) { beeped = 99; navigator.vibrate?.([200, 100, 200]); keepLive(); }
      if (c.i >= q.length) { L.c = null; keepLive(); hideC(); beep(1050, .8); render(); toast('¡Terminaste! Guarda tu sesión.'); $('[data-a=finish]')?.scrollIntoView({ block: 'center' }); return; }
      if (ch) { const hi = q[c.i].lv === 'Rápido'; beep(hi ? 1250 : 600, .5); if (hi) setTimeout(() => beep(1250, .5), 300); }
      const x = q[c.i], r = Math.ceil((c.left ?? c.end - Date.now()) / 1000);
      if (c.left == null && r <= 3 && r < beeped) { beeped = r; beep(800); }
      if (drawn !== c.i) {
        drawn = c.i; const nx = q[c.i + 1];
        $('#next').innerHTML = `<div class="in"><b>${x.tag || `Paso ${c.i + 1} de ${q.length}`}</b><h1 id="nname" tabindex="-1">${x.name}</h1><p class="lead">${x.lv && x.lv !== x.name ? `<b>${x.lv}.</b> ` : ''}${x.d}</p><div class="nt" id="nleft" role="timer"></div>${ART.scene(x.pose)}<div class="low"><p><b>${nx ? `Después: ${nx.name.toLowerCase()}${nx.lv && nx.lv !== nx.name ? `, ${nx.lv.toLowerCase()}` : ''}, ${nx.min} min.` : 'Es lo último.'}</b> <span id="cleft"></span></p><div class="tc"><button data-a="cclose">Salir</button><button data-a="cskip">Saltar</button><button class="pri" data-a="cpause" id="cpause"></button></div></div></div>`;
        $('#next').hidden = false; document.body.style.overflow = 'hidden'; $('#nname').focus({ preventScroll: true });
      }
      $('#nleft').textContent = mmss(r); $('#cleft').textContent = `Quedan ${mmss(r + q.slice(c.i + 1).reduce((a, y) => a + y.min * 60, 0))} en total.`;
      const pb = c.left == null ? 'Pausa' : 'Seguir'; if ($('#cpause').textContent !== pb) $('#cpause').textContent = pb;
    };
    iv = setInterval(f, 200); f();
  }
  function hideC() { clearInterval(iv); $('#next').hidden = true; document.body.style.overflow = ''; }
  // Pantalla completa entre un ejercicio y el siguiente
  function nextView(t) {
    const L = ui.live, it = L.s.items.find(i => i.id === t.id), l = L.log[t.id], x = l.find(v => !v.ok) || l[0], ids = L.s.items.map(i => i.id), left = ids.filter(i => L.log[i].some(v => !v.ok)).length;
    const now = DUEL ? rewards(P(), [...sessions(), { id: 'live', date: today(), at: Date.now(), home: !!L.s.home, log: L.log }], checkins(), days(), today()) : null, was = DUEL ? snapR() : null;
    const foeBox = !DUEL ? '' : now.level > was.level ? `<p><b>Si guardas esta sesión, derrotas a ${foe(was.level).n}.</b></p>` : `${hp(now)}<p class="sm" style="margin-top:6px">Así quedará cuando guardes tu sesión.</p>`;
    $('#next').innerHTML = `<div class="in"><b>Sigue el ejercicio ${ids.indexOf(t.id) + 1} de ${ids.length}</b><h1 id="nname" tabindex="-1">${esc(exName(t.id))}</h1><p class="lead">${l.length} ${l.length === 1 ? 'serie' : 'series'} de ${it.lo} a ${it.hi} ${it.sec ? 'segundos' : 'repeticiones'}${+x.kg ? `, con ${fmt(+x.kg, 1)} kg` : ''}.</p><div class="nt" id="nleft" role="timer"></div>${ART.scene(ART.ex(exOf(t.id), L.s.home))}<div class="low">${foeBox || `<p>${left === 1 ? 'Es el último ejercicio.' : `Te faltan ${left} ejercicios.`}</p>`}<div class="tc"><button data-a="plus" data-v="-15">−15 s</button><button data-a="plus" data-v="15">+15 s</button><button class="pri" data-a="gonext">Empezar ya</button></div></div></div>`;
    $('#timer').hidden = true; document.body.classList.remove('timing'); $('#next').hidden = false; document.body.style.overflow = 'hidden'; $('#nname').focus({ preventScroll: true });
  }
  const toEx = id => { if (ui.tab !== 'entreno') go('entreno'); const b = [...document.querySelectorAll('[data-a=rest]')].find(x => x.dataset.id === id)?.closest('.ex'); if (b) { b.style.scrollMarginTop = 'calc(12px + env(safe-area-inset-top))'; b.scrollIntoView({ block: 'start' }); } };
  function stopT() { clearInterval(iv); $('#next').hidden = true; document.body.style.overflow = ''; $('#timer').hidden = true; document.body.classList.remove('timing'); if (ui.live?.t) { ui.live.t = null; keepLive(); } }
  // Lo que sigue: otra serie del mismo ejercicio o el primero que falte
  function after(id) {
    const L = ui.live, open = i => L.log[i].findIndex(x => !x.ok), ids = L.s.items.map(i => i.id), k = ids.indexOf(id);
    const order = L.s.superset && k >= 0 ? [ids[k % 2 ? k - 1 : k + 1], id, ...ids.slice(k + 1), ...ids] : [id, ...ids.slice(k + 1), ...ids];
    const n = order.find(i => i && L.log[i] && open(i) >= 0); if (!n) return null;
    const x = L.log[n][open(n)]; return { id: n, text: `Sigue ${exName(n)}, serie ${open(n) + 1}${+x.kg ? `, ${fmt(+x.kg, 1)} kg` : ''}` };
  }

  const levelUp = before => { const a = rewards(P(), sessions(), checkins(), days(), today()), nb = a.badges.filter((b, i) => b.won && !before.badges[i].won); return a.level > before.level ? (DUEL ? `¡Derrotaste a ${foe(before.level).n}! ${won(a.level) > won(before.level) ? `Ganaste: ${HEROES.TROPHIES.slice(won(before.level), won(a.level)).map(x => x[0]).join(', ')}. ` : ''}${a.level <= HEROES.LADDER.length ? `Ahora eres ${hero(a.level).n}.` : `Subiste al nivel ${a.level}.`}` : `Subiste al nivel ${a.level}.`) : nb.length ? `Nueva insignia: ${nb[0].name}.` : a.minus > before.minus && a.xp < before.xp ? `−${before.xp - a.xp} puntos.${DUEL ? ` ${foe(a.level).n} recupera vida: tiene ${life(a)}%.` : ''}` : a.xp > before.xp ? `+${a.xp - before.xp} puntos.${DUEL ? ` A ${foe(a.level).n} le queda ${life(a)}% de vida.` : ''}` : ''; };
  const snapR = () => rewards(P(), sessions(), checkins(), days(), today());

  function useMeals(l) {
    const d = today(), lim = addDays(d, -21), c = Object.fromEntries(Object.entries(S.profile.custom || {}).filter(([k]) => k.slice(0, 10) >= lim));
    for (const r of l) c[`${d}-${r.i}`] = { id: r.id, name: r.name, min: r.min, how: r.how, ing: r.ing };
    save('profile', '', { ...S.profile, custom: c }); ui.home = null; ui.foodDay = d; render(); scrollTo(0, 0); toast(l.length > 1 ? 'Tu menú de hoy usa lo que tienes.' : `${l[0].name}: ya está en tu menú de hoy.`);
  }
  const A = {
    tab: b => go(b.dataset.v),
    pick: b => openPick(b.dataset.v), closepick() { $('#pick').close(); }, delpick() { setSleep(null); },
    savepick() { const m = wv($('#w-h')) * 60 + wv($('#w-m')); setSleep(m ? Math.min(m, 960) / 60 : null); },
    next() { const e = STEPS[ui.step][2](ui.form); if (e) { $('#ferr').textContent = e; return; } if (ui.step === STEPS.length - 1) return finishForm(); ui.step++; lsSet('plan-form', { form: ui.form, step: ui.step }); render(); scrollTo(0, 0); },
    back() { ui.step--; render(); scrollTo(0, 0); },
    cancel() { ui.form = null; ui.step = 0; lsSet('plan-form', null); render(); },
    edit() { ui.form = { ...DEF, ...S.profile, weight: kgNow() }; ui.step = 0; render(); scrollTo(0, 0); },
    cleared() { save('profile', '', { ...S.profile, cleared: true }); render(); toast('Plan completo activado. Avanza poco a poco.'); },
    day(b) { ui.day = b.dataset.v; ui.min = ui.int = null; render(); },
    meal(b) { const k = b.dataset.k, y = b.getBoundingClientRect().top; ui.meal = ui.meal === k ? null : k; render(); const n = $(`[data-a=meal][data-k="${k}"]`); scrollBy(0, n.getBoundingClientRect().top - y); n.focus({ preventScroll: true }); },
    fday(b) { ui.foodDay = b.dataset.v; render(); },
    swap(b) {
      const { p, s } = current(), pat = EX.find(e => e.id === b.dataset.id).pat, { list } = options(s.home ? homeP(p) : p, pat), k = s.home ? 'swapsHome' : 'swaps', used = current().s.items.map(i => i.id);
      const i = list.findIndex(e => e.id === b.dataset.id), c = [...list.slice(i + 1), ...list.slice(0, i)].find(e => !used.includes(e.id));
      if (!c) return toast('No hay otra opción con tu equipo y tus molestias.');
      save('profile', '', { ...S.profile, [k]: { ...S.profile[k], [b.dataset.slot]: c.id } }); render(); toast(`Cambiado por ${c.name.toLowerCase()}.`);
    },
    food(b) { const k = b.dataset.k, lim = addDays(today(), -21), f = Object.fromEntries(Object.entries(S.profile.food || {}).filter(([d]) => d.slice(0, 10) >= lim)); f[k] = (f[k] || 0) + 1; save('profile', '', { ...S.profile, food: f }); render(); },
    focus() { ui.eat = ui.home = null; ui.focus = true; render(); scrollTo(0, 0); },
    unfocus() { ui.focus = null; render(); scrollTo(0, 0); },
    setgoal(b) { save('profile', '', { ...S.profile, goal: b.dataset.v, target: '', goalAt: today(), adj: 0, adjAt: null }); render(); toast(`Tu meta ahora es "${GOALS[b.dataset.v]}". Tu plan se actualizó.`); },
    habit(b) { const R = snapR(), { d, k } = b.dataset, h = new Set(days()[d]?.habits || []), on = !h.has(k); on ? h.add(k) : h.delete(k); saveDay(d, { habits: [...h] }); render(); if (on) toast(levelUp(R)); },
    act() { ui.tab = 'entreno'; ui.eat = ui.home = null; ui.act = { name: '', min: 30, rpe: 6, km: '', kcal: '', date: today(), extra: 'no', note: '' }; render(); scrollTo(0, 0); },
    unact() { ui.act = null; render(); scrollTo(0, 0); },
    saveact() {
      const A = ui.act, name = A.name.trim(), er = m => { $('#aerr').textContent = m; };
      if (!name) return er('Escribe qué actividad hiciste.');
      if (!(+A.min >= 5 && +A.min <= 600)) return er('Los minutos van de 5 a 600.');
      if (kcalBad(A.kcal)) return er('Revisa las calorías activas: van de 0 a 5,000.');
      if (!/^\d{4}-\d\d-\d\d$/.test(A.date) || A.date > today() || A.date < addDays(today(), -30)) return er('Elige una fecha de los últimos 30 días.');
      const R = snapR(), id = 's' + Date.now(), planned = weekPlan(P(), A.date).days.some(x => x.date === A.date);
      // Es adicional si lo dijo, si ya había sesión ese día o si era día de descanso y puede sumar otra
      save('sessions', id, { id, date: A.date, at: A.date === today() ? Date.now() : +toDate(A.date), name, type: 'X', min: +A.min, rpe: +A.rpe, km: +A.km || null, kcal: +A.kcal || null, note: A.note.trim(), extra: !!doneOn(A.date) || (planned && A.extra === 'si'), log: {} });
      ui.act = null; go('hoy'); toast(`${name}: ya cuenta en tu semana. ${levelUp(R)}`);
    },
    addex() {
      const L = ui.live, n = $('#xname').value.replace(/["<>&`\\]/g, '').trim(); if (!n) return toast('Escribe el nombre del ejercicio.');
      const known = EX.find(e => e.name.toLowerCase() === n.toLowerCase()), id = known ? known.id : 'x:' + n[0].toUpperCase() + n.slice(1);
      if (L.log[id]) return toast('Ese ejercicio ya está en tu sesión.');
      const it = { id, slot: 'x', sets: 3, lo: known?.sec ? 20 : 8, hi: known?.sec ? 45 : 12, sec: known?.sec, rest: 90, rir: 2, custom: true }, nx = nextLoad(it, sessions());
      L.s.items.push(it); L.s.type = 'S'; L.log[id] = Array.from({ length: 3 }, () => ({ kg: nx.kg || '', reps: nx.reps || it.lo, ok: false })); keepLive(); render(); toast(`${exName(id)} agregado al final de tu sesión.`);
    },
    morehist() { const n = ui.hist || 5; ui.hist = n + 5; render(); document.querySelectorAll('.fold details>summary')[n]?.focus({ preventScroll: true }); },
    cstart() { const L = ui.live, c = L.c; if (c) { c.end = Date.now() + (c.left ?? c.end - Date.now()); c.left = null; } else L.c = { i: 0, end: Date.now() + cseq(L.s)[0].min * 60000, left: null }; keepLive(); runC(); },
    cpause() { const c = ui.live?.c; if (!c) return; if (c.left == null) c.left = Math.max(1, c.end - Date.now()); else { c.end = Date.now() + c.left; c.left = null; } keepLive(); },
    cskip() { const c = ui.live?.c; if (!c) return; if (c.left != null) c.left = null; c.end = Date.now(); keepLive(); },
    cclose() { const c = ui.live?.c; if (c && c.left == null) c.left = Math.max(1, c.end - Date.now()); hideC(); keepLive(); render(); },
    extra(b) { const L = ui.live, id = b.dataset.id, on = !kgOn(id); L.kg = { ...L.kg, [id]: on }; if (!on) for (const x of L.log[id]) x.kg = ''; keepLive(); render(); const j = Math.max(0, L.log[id].findIndex(x => !x.ok)); (on ? document.getElementById(`kg-${id}-${j}`) : [...document.querySelectorAll('[data-a=extra]')].find(x => x.dataset.id === id))?.focus({ preventScroll: true }); },
    addset(b) { const l = ui.live.log[b.dataset.id], z = l[l.length - 1]; if (l.length >= 12) return; l.push({ kg: noLoad(b.dataset.id, ui.live.s.home) ? '' : z?.kg ?? '', reps: z?.reps ?? 8, ok: false }); keepLive(); render(); },
    rmex(b) { const L = ui.live; L.s.items = L.s.items.filter(i => i.id !== b.dataset.id); delete L.log[b.dataset.id]; keepLive(); render(); },
    async eat(b) {
      const date = ui.tab === 'comida' && ui.foodDay && ui.foodDay <= today() ? ui.foodDay : today(), x = b.dataset.id && (days()[date]?.extras || []).find(e => e.id === b.dataset.id);
      const ph = x?.photo ? await Photos.get(x.id).catch(() => null) : null;
      ui.tab = 'comida'; ui.act = ui.home = ui.guide = null; ui.ask = null;
      ui.eat = x ? { date, id: x.id, name: x.name, rep: x.rep ?? '', mode: x.mode || 'num', items: structuredClone(x.items || []), size: x.size || 'medio', k: x.k ?? '', p: x.p ?? '', c: x.c ?? '', f: x.f ?? '', fb: x.fb ?? '', photo: ph } : { date, id: null, name: '', rep: b.dataset.i ?? '', mode: 'ing', items: [], size: 'medio', k: '', p: '', c: '', f: '', fb: '', photo: null };
      render(); scrollTo(0, 0);
    },
    uneat() { ui.eat = null; render(); scrollTo(0, 0); },
    nophoto() { ui.eat.photo = null; render(); },
    rmit(b) { const y = scrollY; ui.eat.items.splice(+b.dataset.j, 1); render(); scrollTo(0, y); },
    cat(b) { const y = scrollY, E = ui.eat || ui.guide; E.cat = E.cat === b.dataset.v ? null : b.dataset.v; $('#e-res').innerHTML = foundView(); scrollTo(0, y); $(`[data-a=cat][data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); },
    guide(b) { ui.eat = ui.home = ui.fix = ui.focus = null; ui.tab = 'comida'; ui.guide = { sort: b.dataset.v || null, cat: null, find: '' }; render(); scrollTo(0, 0); },
    unguide() { ui.guide = null; render(); scrollTo(0, 0); },
    async idea(b) { const v = b.dataset.v; await A.eat({ dataset: {} }); addItem({ v, q: +b.dataset.n * units(v)[0][2] / base(v), u: 0 }); },
    async addfood(b) { const m = b.dataset.m != null && S.profile.myFoods[+b.dataset.m], v = b.dataset.v; if (!ui.eat) { ui.foodDay = null; await A.eat({ dataset: {} }); } addItem(m ? { v: '*', ...m, q: 1 } : { v, q: units(v)[0][2] / base(v), u: 0 }); },
    ownfood() { const n = (ui.eat.find || '').trim().slice(0, 40); addItem({ v: '*', n: n ? cap1(n) : 'Otro alimento', k: null, p: null, q: 1 }); },
    stepq(b) { const x = ui.eat.items[+b.dataset.j], s = stepOf(x), y = scrollY, id = `[data-a=stepq][data-j="${b.dataset.j}"][data-v="${b.dataset.v}"]`; setCount(x, Math.max(s, Math.round((count(x) + s * +b.dataset.v) * 100) / 100)); render(); scrollTo(0, y); $(id)?.focus({ preventScroll: true }); },
    fix() { ui.fix = true; ui.ask = null; render(); scrollTo(0, 0); },
    unfix() { ui.fix = ui.ask = null; render(); scrollTo(0, 0); },
    async editfix(b) {
      const x = (S.profile.fixed || []).find(e => e.id === b.dataset.id), sl = homeSlots(P()).map(z => z.s), ph = x?.photo ? await Photos.get(x.id).catch(() => null) : null;
      ui.ask = null; ui.eat = { fix: true, date: today(), id: x?.id || null, name: x?.name || '', rep: '', slot: x && sl.includes(x.slot) ? x.slot : 'c', days: x ? [...x.days] : [0, 1, 2, 3, 4], mode: x?.mode || 'ing', items: structuredClone(x?.items || []), size: x?.size || 'medio', k: x?.k ?? '', p: x?.p ?? '', c: x?.c ?? '', f: x?.f ?? '', fb: x?.fb ?? '', how: x?.how || '', more: x?.more || '', photo: ph };
      render(); scrollTo(0, 0);
    },
    async savefix() {
      const E = ui.eat, er = m => { $('#eerr').textContent = m; }, hide = flags(S.profile).noNumbers;
      if (!E.name.trim()) return er('Escribe el nombre de tu comida.');
      if (!E.days.length) return er('Elige al menos un día.');
      if (!hide && itemBad(E.items)) return er(itemBad(E.items));
      if (!hide && E.mode === 'num' && !(E.k !== '' && +E.k > 0 && +E.k <= 3000 && (+E.p || 0) >= 0 && (+E.p || 0) <= 300)) return er('Escribe calorías entre 1 y 3,000, o elige "No calcular".');
      if (!hide && E.mode === 'ing' && !E.items.length) return er('Agrega sus alimentos, o elige otra forma de calcular las calorías.');
      const id = E.id || 'f' + Date.now(), old = (S.profile.fixed || []).find(x => x.id === id), t = eatSum(), ing = {};
      for (const { v, q } of E.items) if (F[v]) ing[v] = Math.round((ing[v] || 0) + (BASE[v] || 100) * q);
      const mac = E.mode === 'ing' ? foodSum(E.items) : E.mode === 'num' && t ? t : {}, xt = E.items.filter(z => MORE[z.v] || z.v === '*').map(foodName), al = E.items.some(z => MORE[z.v]?.al && moreBad(MORE[z.v].al)), r = v => v == null ? null : Math.round(v);
      let photo = false;
      if (E.photo) try { await Photos.put(id, E.photo); photo = true; } catch { toast('No se pudo guardar la foto; guardé el resto.'); }
      else if (old?.photo) Photos.del(id).catch(() => {});
      const x = { id, slot: E.slot, days: [...E.days].sort(), from: old?.from || today(), name: E.name.trim(), mode: hide ? 'no' : E.mode, items: E.items, size: E.size, ing, k: t ? r(t.k) : null, p: t ? r(t.p) : null, c: r(mac.c), f: r(mac.f), fb: r(mac.fb), how: E.how.trim(), more: E.more.trim(), xt, photo };
      // Un solo platillo fijo por comida y día: el nuevo toma esos días
      let took = ''; const rest = (S.profile.fixed || []).filter(z => z.id !== id).map(z => { if (z.slot !== x.slot || !z.days.some(d => x.days.includes(d))) return z; took = z.name; return { ...z, days: z.days.filter(d => !x.days.includes(d)) }; });
      save('profile', '', { ...S.profile, fixed: [...rest, x] }); if (E.mode === 'ing') keepMine(E.items); ui.eat = null; ui.fix = true; render(); scrollTo(0, 0);
      if (!E.photo || photo) toast(al || !allowed(P(), { ing }) ? 'Guardada. Ojo: lleva algo que marcaste como alergia o que no comes.' : took ? `Guardada. Reemplaza a ${took} esos días.` : `Guardada. ${S.profile.fixedOff ? 'Tus comidas fijas siguen en pausa.' : `La verás ${(n => n === 0 ? 'hoy' : n === 1 ? 'mañana' : `el ${DAYL[(dow(today()) + n) % 7]}`)([0, 1, 2, 3, 4, 5, 6].find(n => x.days.includes((dow(today()) + n) % 7)))} en tu menú.`}`);
    },
    delfix(b) { if (!confirm2(b.dataset.id)) return; const x = S.profile.fixed.find(z => z.id === b.dataset.id); if (x.photo) Photos.del(x.id).catch(() => {}); save('profile', '', { ...S.profile, fixed: S.profile.fixed.filter(z => z !== x) }); render(); },
    pausefix() { save('profile', '', { ...S.profile, fixedOff: !S.profile.fixedOff }); render(); toast(S.profile.fixedOff ? 'En pausa. Vuelve el menú de la app.' : 'Tus comidas fijas están de vuelta.'); },
    skipfix(b) { const lim = addDays(today(), -21), f = Object.fromEntries(Object.entries(S.profile.fixSkip || {}).filter(([k]) => k.slice(0, 10) >= lim)), k = b.dataset.k; f[k] ? delete f[k] : f[k] = true; const y = scrollY; save('profile', '', { ...S.profile, fixSkip: f }); render(); scrollTo(0, y); },
    async saveeat() {
      const E = ui.eat, er = m => { $('#eerr').textContent = m; };
      const name = E.name.trim() || listName(E.items);
      if (E.mode === 'ing' && itemBad(E.items)) return er(itemBad(E.items));
      if (!name && !E.photo) return er('Escribe qué comiste o agrega una foto.');
      if (E.mode === 'num' && E.k !== '' && !(+E.k >= 0 && +E.k <= 5000 && (+E.p || 0) >= 0 && (+E.p || 0) <= 300)) return er('Revisa las calorías o la proteína: están fuera de rango.');
      if (E.mode === 'num' && ['c', 'f', 'fb'].some(q => !((+E[q] || 0) >= 0 && (+E[q] || 0) <= 500))) return er('Revisa los carbohidratos, las grasas o la fibra: están fuera de rango.');
      const R = snapR(), t = eatSum(), id = E.id || 'c' + Date.now(), rep = E.rep === '' ? null : +E.rep, D = days()[E.date] || {}, old = (D.extras || []).find(x => x.id === id);
      let photo = false;
      if (E.photo) try { await Photos.put(id, E.photo); photo = true; } catch { toast('No se pudo guardar la foto; guardé el resto.'); }
      else if (old?.photo) Photos.del(id).catch(() => {});
      const x = { id, at: old?.at || Date.now(), name: name || 'Comida', rep, mode: E.mode, items: E.items, size: E.size, k: t ? Math.round(t.k) : null, p: t ? Math.round(t.p) : null, ...(E.mode === 'num' && t ? { c: t.c, f: t.f, fb: t.fb } : {}), photo };
      const m = [...(D.meals || [])]; if (old?.rep != null) m[old.rep] = false; if (rep != null) { for (let i = 0; i <= rep; i++) m[i] = !!m[i]; m[rep] = true; }
      saveDay(E.date, { meals: m.map(Boolean), extras: [...(D.extras || []).filter(e => e.id !== id && (rep == null || e.rep !== rep)), x] });
      if (E.mode === 'ing') keepMine(E.items);
      ui.eat = null; render(); scrollTo(0, 0); if (!E.photo || photo) toast(old ? 'Comida actualizada.' : `Comida registrada. ${levelUp(R)}`);
    },
    deleat(b) {
      if (!confirm2(b.dataset.id)) return;
      const d = ui.foodDay || today(), D = days()[d], x = D.extras.find(e => e.id === b.dataset.id), m = [...(D.meals || [])]; if (x.rep != null) m[x.rep] = false;
      saveDay(d, { meals: m, extras: D.extras.filter(e => e !== x) }); if (x.photo) Photos.del(x.id).catch(() => {}); render();
    },
    home() { const s = [...new Set(homeSlots(P()).map(x => x.s))], h = new Date().getHours(); ui.eat = null; ui.home = { step: 1, slot: h < 11 ? 'd' : h < 17 ? 'c' : 'n', page: 0 }; if (!s.includes(ui.home.slot)) ui.home.slot = s[0]; render(); scrollTo(0, 0); },
    unhome() { ui.home = null; render(); scrollTo(0, 0); },
    rehome() { ui.home.step = 1; render(); scrollTo(0, 0); },
    clearp() { save('profile', '', { ...S.profile, pantry: [] }); render(); },
    cook() { if ((S.profile.pantry || []).length < 2) { $('#herr').textContent = 'Marca al menos dos ingredientes.'; return; } ui.home.step = 2; ui.home.page = 0; render(); scrollTo(0, 0); },
    more() { ui.home.page++; render(); scrollTo(0, 0); },
    use(b) { useMeals(homeIdeas().filter(r => r.id === b.dataset.id)); },
    useday() { useMeals(homeIdeas()); },
    uncustom(b) { const c = { ...S.profile.custom }; delete c[b.dataset.k]; save('profile', '', { ...S.profile, custom: c }); render(); toast('Volvió el plato de tu plan.'); },
    ate(b) { const R = snapR(), d = b.dataset.d, m = [...(days()[d]?.meals || [])]; for (let i = 0; i <= +b.dataset.i; i++) m[i] = !!m[i]; m[b.dataset.i] = !m[b.dataset.i]; saveDay(d, { meals: m }); render(); if (m[b.dataset.i]) toast(levelUp(R)); },
    start() {
      const { s } = current(), log = {};
      for (const it of s.items) { it.rest = S.profile.rests?.[it.id] || it.rest; const n = nextLoad(it, sessions(), s.home); const own = noLoad(it.id, s.home), was = n.last?.log[it.id] || []; log[it.id] = Array.from({ length: it.sets }, (_, j) => ({ kg: (own ? was[j]?.ok && was[j].kg : n.kg) || '', reps: n.reps || it.lo, ok: false })); }
      ui.live = { s, log, at: Date.now(), min: s.min, rpe: 6 }; ui.ask = null; keepLive(); render(); scrollTo(0, 0);
    },
    set(b) { const x = ui.live.log[b.dataset.id][b.dataset.j]; if (!x.ok && !(+x.reps > 0)) return toast('Escribe cuántas hiciste.'); x.ok = !x.ok; b.setAttribute('aria-pressed', x.ok); b.textContent = x.ok ? 'Hecha' : 'Listo'; keepLive(); tally();
      if (!x.ok) return stopT();
      const n = after(b.dataset.id); if (!n) { stopT(); return toast('Terminaste todas las series. Guarda tu sesión abajo.'); }
      const change = n.id !== b.dataset.id && !ui.live.s.superset, sec = +b.dataset.rest + (change ? 30 : 0); // cambiar de ejercicio toma un poco más
      runT({ end: Date.now() + sec * 1000, total: sec, kind: 'rest', change, id: n.id, next: n.text });
    },
    hold(b) { const x = ui.live.log[b.dataset.id][b.dataset.j], sec = +x.reps; if (!(sec > 0)) return toast('Escribe cuántos segundos.'); runT({ end: Date.now() + sec * 1000, total: sec, kind: 'work', id: b.dataset.id, j: +b.dataset.j, next: exName(b.dataset.id) }); },
    rest(b) { const it = ui.live.s.items.find(i => i.id === b.dataset.id); it.rest = clamp(it.rest + +b.dataset.v, 15, 300); const id = b.dataset.id, v = b.dataset.v; keepLive(); save('profile', '', { ...S.profile, rests: { ...S.profile.rests, [id]: it.rest } }); render(); [...document.querySelectorAll('[data-a=rest]')].find(x => x.dataset.id === id && x.dataset.v === v)?.focus({ preventScroll: true }); },
    plus(b) { const t = ui.live?.t; if (!t) return; const v = +b.dataset.v; t.end += v * 1000; t.total = Math.max(t.total + v, 1); beeped = 99; keepLive(); }, stopt() { stopT(); }, gonext() { const id = ui.live?.t?.id; stopT(); if (id) toEx(id); },
    quit() { if (confirm2('quit')) { stopT(); ui.live = null; keepLive(); awake(false); render(); } },
    finish() {
      const L = ui.live, ok = Object.values(L.log).flat().filter(x => x.ok).length;
      if (L.s.type === 'S' && !ok) { $('#lerr').textContent = 'Marca al menos una serie hecha.'; return; }
      if (!(L.min >= 1 && L.min <= 300)) { $('#lerr').textContent = 'Escribe los minutos, de 1 a 300.'; return; }
      if (kcalBad(L.kcal)) { $('#lerr').textContent = 'Revisa las calorías activas: van de 0 a 5,000.'; return; }
      const R = snapR(), id = 's' + Date.now(), date = today();
      save('sessions', id, { id, date, at: Date.now(), name: L.s.name, type: L.s.type, home: !!L.s.home, min: +L.min, rpe: +L.rpe, kcal: +L.kcal || null, log: Object.fromEntries(Object.entries(L.log).map(([k, v]) => [k, v.map(x => ({ kg: +x.kg || 0, reps: +x.reps || 0, ok: !!x.ok }))])) });
      ui.live = null; ui.min = ui.int = ui.day = null; keepLive(); stopT(); awake(false); const now = sessions().find(s => s.id === id), pr = records(now, sessions().filter(s => s.at < now.at)); go('hoy'); toast(`Sesión guardada. ${pr.length ? `Nueva marca en ${exName(pr[0])}. ` : ''}${levelUp(R)}`);
    },
    dels(b) { if (confirm2(b.dataset.v)) { save('sessions', b.dataset.v, null); render(); } },
    delc(b) { if (confirm2(b.dataset.v)) { save('checkins', b.dataset.v, null); render(); } },
    check() { ui.tab = 'progreso'; ui.chk = { weight: '', waist: '', energy: 3, hunger: 3, adherence: 3, note: '' }; render(); scrollTo(0, 0); },
    uncheck() { ui.chk = null; render(); },
    savec() {
      const c = ui.chk, nn = flags(S.profile).noNumbers;
      if (!nn && !(+c.weight >= 35 && +c.weight <= 250)) { $('#cerr').textContent = 'Escribe tu peso en kg, entre 35 y 250.'; return; }
      if (c.waist && !(+c.waist >= 45 && +c.waist <= 200)) { $('#cerr').textContent = 'La cintura debe estar entre 45 y 200 cm.'; return; }
      const R = snapR(), d = today();
      save('checkins', d, { date: d, at: Date.now(), weight: nn ? null : +c.weight, waist: +c.waist || null, energy: +c.energy, hunger: +c.hunger, adherence: +c.adherence, note: c.note || '' });
      ui.chk = null; render(); scrollTo(0, 0); toast('Revisión guardada. ' + levelUp(R));
    },
    adj(b) { save('profile', '', { ...S.profile, adj: clamp((S.profile.adj || 0) + +b.dataset.v, -500, 500), adjAt: today() }); render(); toast('Menú actualizado con el ajuste.'); },
    theme(b) { save('profile', '', { ...S.profile, theme: b.dataset.v }); render(); },
    async install() { askInstall.prompt(); await askInstall.userChoice; askInstall = null; render(); },
    async share() {
      const fotos = {}; for (const [, D] of Object.entries(days())) for (const x of D.extras || []) if (x.photo) { const u = await Photos.get(x.id).catch(() => null); if (u) fotos[x.id] = u; }
      for (const x of S.profile.fixed || []) if (x.photo) { const u = await Photos.get(x.id).catch(() => null); if (u) fotos[x.id] = u; }
      const f = new File([JSON.stringify({ ...S, fotos })], `respaldo-plan-${today()}.json`, { type: 'application/json' });
      try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    async temaon(b) { const v = $('#tk').value.trim(), er = m => { $('#terr').textContent = m; }; if (!v) return er('Escribe la clave.'); b.disabled = true; er(''); try { await TEMA.unlock(v); location.reload(); } catch (e) { b.disabled = false; er(e.name === 'OperationError' ? 'Esa clave no abre el tema. Revísala.' : 'No pude cargar el tema. Revisa tu conexión e inténtalo de nuevo.'); } },
    temaoff() { TEMA.off(); location.reload(); },
    async copy() { try { await navigator.clipboard.writeText(JSON.stringify(S)); toast('Respaldo copiado. Pégalo en una nota.'); } catch { toast('El navegador no permitió copiar.'); } },
    shopwk() { ui.shop.wk = ui.shop.wk ? 0 : 1; ui.shop.day = null; const y = scrollY; render(); scrollTo(0, y); },
    shopday(b) { ui.shop.day = b.dataset.v; const y = scrollY; render(); scrollTo(0, y); },
    async copylist() { const sh = shopSpan(), l = shopping(P(), sh.from, nut(), S.profile.food, sh.len), hide = flags(S.profile).noNumbers; try { await navigator.clipboard.writeText(`Lista del súper. ${sh.title}\n\n` + Object.entries(l).map(([g, x]) => `${g}\n${x.map(([k, q]) => `- ${F[k].n}${hide ? '' : `: ${buy(k, q)}`}`).join('\n')}`).concat(ownList(sh).length ? `De tus recetas\n${ownList(sh).map(x => `- ${x}`).join('\n')}` : []).join('\n\n')); toast(sh.mode === 'day' ? 'Lista del día copiada.' : 'Lista de la semana copiada.'); } catch { toast('El navegador no permitió copiar.'); } },
    async import() {
      let d; try { d = JSON.parse($('#impf').files[0] ? await $('#impf').files[0].text() : $('#imp').value); } catch { }
      if (!d?.profile?.goal || !GOALS[d.profile.goal] || !Array.isArray(d.profile.days)) return toast('Ese texto no es un respaldo válido.');
      save('profile', '', { ...DEF, ...d.profile });
      for (const k of ['sessions', 'checkins', 'months']) for (const [id, v] of Object.entries(d[k] || {})) save(k, id, v);
      for (const [id, u] of Object.entries(d.fotos || {})) if (/^data:image\/jpeg;base64,/.test(u)) await Photos.put(id, u).catch(() => {});
      go('hoy'); toast('Respaldo restaurado.');
    },
    wipe() {
      if (!confirm2('wipe')) return;
      for (const k of ['sessions', 'checkins', 'months']) for (const id of Object.keys(S[k])) save(k, id, null);
      Photos.clear().catch(() => {}); save('profile', '', null);
      ui = { tab: 'hoy', step: 0, form: null, live: null }; keepLive(); render(); scrollTo(0, 0);
    },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); });
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.h) { const s = new Set(S.profile.pantry || []); t.checked ? s.add(d.h) : s.delete(d.h); save('profile', '', { ...S.profile, pantry: [...s] }); $('#herr').textContent = ''; }
    else if (d.hs) ui.home.slot = d.hs;
    else if (d.sh) { ui.shop[d.sh] = t.value; const y = scrollY; render(); scrollTo(0, y); }
    else if (d.fo) { const s = new Set(S.profile.focus || []); t.checked ? s.add(d.fo) : s.delete(d.fo); save('profile', '', { ...S.profile, focus: [...s] }); render(); $('#fo-' + d.fo)?.focus({ preventScroll: true }); }
    else if (d.act) { ui.act[d.act] = t.value; $('#aerr').textContent = ''; }
    else if (d.eat) { ui.eat[d.eat] = t.value; $('#eerr').textContent = ''; }
    else if (d.f) {
      const k = d.f, num = NUMK.includes(k);
      if (t.type === 'checkbox') { const v = num ? +t.value : t.value, s = new Set(ui.form[k]); t.checked ? s.add(v) : s.delete(v); ui.form[k] = [...s]; }
      else ui.form[k] = t.value === '' ? '' : num ? +t.value : t.value;
      if (k === 'health') ui.form.cleared = false;
      lsSet('plan-form', { form: ui.form, step: ui.step }); $('#ferr').textContent = ''; formHints();
      if (k === 'sex') { ART.who = t.value; $('.scene').outerHTML = ART.scene('calf'); }
    } else if (d.l) { ui.live.log[d.id][d.j][d.l] = t.value; keepLive(); tally(); }
    else if (d.m) { ui.live[d.m] = t.value; keepLive(); }
    else if (d.c) ui.chk[d.c] = t.value;
  });
  document.addEventListener('click', () => { try { snd ||= new (window.AudioContext || window.webkitAudioContext)(); if (snd.state === 'suspended') snd.resume(); } catch { } }, true); // el sonido necesita un toque previo
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ui.live && ui.tab === 'entreno') awake(true); });
  document.addEventListener('input', e => { if (e.target.dataset.find && (ui.eat || ui.guide)) { (ui.eat || ui.guide).find = e.target.value; $('#e-res').innerHTML = foundView(); } });
  document.addEventListener('input', e => { // la etiqueta sigue al dedo
    const t = e.target; if (t.type !== 'range') return;
    $('#' + t.id + '-o').textContent = dur(+t.value); t.style.setProperty('--p', t.value / 1.2 + '%'); t.setAttribute('aria-valuetext', dur(+t.value));
  });
  document.addEventListener('change', async e => {
    const t = e.target, d = t.dataset;
    if (d.l === 'kg' && !noLoad(d.id, ui.live.s.home)) { // el peso pasa a las series que siguen
      const l = ui.live.log[d.id]; for (let j = +d.j + 1; j < l.length; j++) if (!l[j].ok) { l[j].kg = t.value; const e = document.getElementById(`kg-${d.id}-${j}`); if (e) e.value = t.value; }
      return keepLive();
    }
    if (t.id === 'e-file') { const f = t.files[0]; if (!f) return; try { ui.eat.photo = await Photos.shrink(f); render(); } catch { $('#eerr').textContent = 'No pude abrir esa imagen. Prueba con otra.'; } }
    else if (d.fd) { const E = ui.eat, i = +d.fd; E.days = t.checked ? [...E.days, i] : E.days.filter(z => z !== i); $('#eerr').textContent = ''; }
    else if (d.eat === 'mode' || d.eat === 'size' || d.act === 'date') { const y = scrollY; render(); scrollTo(0, y); }
    else if (d.act === 'name') $('.scene').outerHTML = ART.scene(actArt(t.value));
    else if (d.n) { const y = scrollY; setCount(ui.eat.items[+d.n], clamp(+t.value || 0, 0, 5000)); render(); scrollTo(0, y); }
    else if (d.u) { const y = scrollY, x = ui.eat.items[+d.u], old = units(x.v)[unitOf(x)], g = old[2] * count(x); x.u = +t.value; const u = units(x.v)[x.u]; setCount(x, u[0] === 'g' ? Math.round(g) : old[0] === 'g' ? Math.max(.5, Math.round(g / u[2] * 2) / 2) : 1); render(); scrollTo(0, y); }
    else if (d.gs) { const y = scrollY; ui.guide.sort = d.gs; ui.guide.find = ''; render(); scrollTo(0, y); $(`#gs-${d.gs}`)?.focus({ preventScroll: true }); }
    else if (d.own) { const y = scrollY; ui.eat.items[+d.j][d.own] = t.value === '' ? null : +t.value; render(); scrollTo(0, y); }
    else if (d.place != null) {
      const x = current().o.date, lim = addDays(today(), -21), h = Object.fromEntries(Object.entries(S.profile.homeOn || {}).filter(([k]) => k >= lim)); // por fecha: los demás días siguen igual
      if (d.place) h[x] = 1; else delete h[x];
      ui.day = x; save('profile', '', { ...S.profile, homeOn: h }); render(); $(`#place-${d.place || 0}`)?.focus({ preventScroll: true });
    }
    else if (d.o) { ui[d.o] = d.o === 'min' ? +t.value : t.value; const id = t.type === 'range' && t.id; render(); if (id) $('#' + id).focus({ preventScroll: true }); }
    else if (d.rem) {
      const focus = () => document.getElementById(t.id)?.focus({ preventScroll: true });
      if (d.rem === 'on') { const on = t.value === '1'; (on ? remOn() : remOff().then(() => '')).then(m => { render(); focus(); toast(m || (on ? 'Recordatorio activado.' : 'Recordatorio apagado.')); }); return; }
      const n = { ...REM, ...S.profile.rem, [d.rem]: t.type === 'time' ? t.value || REM[d.rem] : t.value === '1' };
      if (toMin(n.end) <= toMin(n.at)) toast('La hora límite debe ser después del aviso.'); else save('profile', '', { ...S.profile, rem: n });
      render(); focus();
    }
    else if (d.minus) { save('profile', '', { ...S.profile, minus: d.minus === '1' ? today() : '' , forgiven: 0 }); render(); document.getElementById(t.id)?.focus({ preventScroll: true }); }
    else if (d.day) { const R = snapR(), v = t.value === '' ? null : clamp(+t.value || 0, 0, +t.max); saveDay(today(), { [d.day]: v }); const m = levelUp(R); render(); if (m !== '+0 puntos.') toast(m.replace(/\+-\d+ puntos\./, 'Registro actualizado.')); }
  });
  boot();
}
