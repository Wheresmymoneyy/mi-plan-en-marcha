// Motor del plan: funciones puras, sin pantalla ni guardado.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const dow = s => (toDate(s).getDay() + 6) % 7; // lunes = 0
const monday = s => addDays(s, -dow(s));

const GOALS = {
  grasa: 'Perder grasa', recomp: 'Bajar grasa y subir músculo', musculo: 'Ganar músculo',
  fuerza: 'Ganar fuerza', resistencia: 'Mejorar resistencia', salud: 'Salud y energía',
};

// Condiciones que cambian el plan
function flags(p) {
  const h = p.health || [];
  return {
    stop: h.includes('sintomas') && !p.cleared, // solo caminata suave hasta valoración médica
    noNumbers: h.includes('embarazo') || h.includes('tca'), // sin calorías ni metas de peso
    kidney: h.includes('rinon'),
    condition: h.includes('corazon') || h.includes('diabetes') || h.includes('rinon'),
  };
}

const bmi = (kg, cm) => kg / (cm / 100) ** 2;

function nutrition(p, kg = p.weight) {
  const fl = flags(p), B = bmi(kg, p.height);
  const k = p.sex === 'h' ? 5 : p.sex === 'm' ? -161 : -78;
  const bmr = 10 * kg + 6.25 * p.height - 5 * p.age + k;
  const base = { sed: 1.3, lig: 1.45, act: 1.6, muy: 1.75 }[p.daily] || 1.3;
  const met = { suave: 2.5, moderada: 3.5, alta: 4.5 }[p.intensity] || 3.5; // METs netos, estimación
  // En días muy largos cuenta lo que dura la sesión, no el tiempo libre
  const weekMin = p.minutes > 75 && p.start ? weekPlan(p, p.start).days.reduce((a, d) => a + d.session.min, 0) : p.days.length * p.minutes;
  const train = met * kg * (weekMin / 60) / 7;
  const tdee = bmr * base + train + (p.adj || 0);
  const floor = p.sex === 'h' ? 1500 : p.sex === 'm' ? 1200 : 1350;
  const notes = [];
  let delta = 0;
  const gap = p.target ? p.target - kg : 0;
  const weeks = Math.max(4, (p.weeks || 12) - Math.max(0, p.elapsed || 0));
  let limited = false;
  if (p.goal === 'grasa') {
    const cap = Math.min(tdee * .2, B >= 30 ? 750 : 500, kg * .01 * 1100);
    if (B < 18.5) notes.push('Tu peso ya está por debajo del rango saludable, así que el plan no crea déficit.');
    else if (p.target && gap >= -.2) notes.push('Llegaste a tu peso meta: el plan pasa a mantenimiento.');
    else {
      const need = p.target ? -gap * 7700 / (weeks * 7) : tdee * .15;
      limited = need > cap + 1;
      delta = -clamp(need, Math.min(200, cap), cap);
    }
  } else if (p.goal === 'recomp') { // recorte pequeño; con enfoque en grasa también desde IMC 22
    const fat = (p.focus || []).some(x => x === 'cara' || x === 'abdomen');
    delta = B >= 25 ? -tdee * (fat ? .1 : .08) : fat && B >= 22 ? -tdee * .07 : 0;
  }
  else if (p.goal === 'musculo') {
    const cap = tdee * .1;
    if (p.target && gap <= .2) notes.push('Llegaste a tu peso meta: el plan pasa a mantenimiento.');
    else {
      const need = p.target ? gap * 7700 / (weeks * 7) : tdee * .07;
      limited = need > cap + 1;
      delta = clamp(need, tdee * .05, cap);
    }
  } else if (p.goal === 'fuerza') delta = B < 25 ? tdee * .03 : 0;
  if (B < 18.5 && delta <= 0) delta = tdee * .08;
  let kcal = tdee + delta;
  if (kcal < floor) { kcal = Math.max(floor, Math.min(floor, tdee)); notes.push(`El plan no baja de ${floor} kcal diarias sin supervisión profesional.`); }
  kcal = Math.round(kcal / 10) * 10;
  const real = kcal - tdee;
  const w25 = 25 * (p.height / 100) ** 2;
  const ref = B > 27 ? w25 + .25 * (kg - w25) : kg;
  let gkg = { grasa: 1.8, recomp: 1.8, musculo: 1.7, fuerza: 1.6, resistencia: 1.4, salud: 1.2 }[p.goal];
  if (fl.kidney) { gkg = .8; notes.push('Con enfermedad renal, la proteína debe fijarla tu médico. El plan usa 0.8 g/kg como tope provisional.'); }
  const protein = Math.round(Math.min(ref * gkg, kcal * .35 / 4) / 5) * 5;
  const fat = Math.round(Math.max(kcal * .28 / 9, ref * .6) / 5) * 5;
  const carbs = Math.round(Math.max(0, kcal - protein * 4 - fat * 9) / 4 / 5) * 5;
  const fiber = Math.max(25, Math.round(kcal * 14 / 1000));
  const rate = real * 7 / 7700; // kg por semana esperados
  const eta = p.target && Math.abs(rate) > .03 && Math.sign(gap) === Math.sign(rate) ? Math.ceil(gap / rate) : null;
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, fat, carbs, fiber, rate, eta, limited, notes, bmi: B, floor };
}

function stepsGoal(p, wk) {
  const start = { sed: 6000, lig: 7000, act: 8000, muy: 9000 }[p.daily] || 6000;
  return Math.min(p.age >= 60 ? 8000 : 10000, start + 500 * Math.floor(wk / 4));
}

const weekOf = (p, date) => Math.max(0, Math.floor(daysBetween(monday(p.start), date) / 7));

function split(goal, d) { // cuántos días de fuerza
  const t = {
    musculo: [0, 1, 2, 3, 4, 5, 5], fuerza: [0, 1, 2, 3, 4, 5, 5], recomp: [0, 1, 2, 3, 3, 4, 4],
    grasa: [0, 1, 2, 2, 3, 3, 4], resistencia: [0, 1, 2, 2, 2, 2, 2], salud: [0, 1, 2, 2, 2, 3, 3],
  };
  return t[goal][Math.min(d, 6)]; // con 7 días, la misma fuerza que con 6 y un día más de cardio
}

const FULL = [['Cuerpo completo A', 'sq hp hr hi co vp ca bi'], ['Cuerpo completo B', 'hi vp vr lu co hp tr la'], ['Cuerpo completo C', 'lu hr hp hi co vr bi ca']];
const UP = [['Tren superior A', 'hp hr vp vr bi tr la'], ['Tren superior B', 'vp vr hp hr la tr bi']];
const LOW = [['Pierna y abdomen A', 'sq hi lu co ca hi sq'], ['Pierna y abdomen B', 'hi sq co lu ca sq hi']];
const PP = [['Empuje', 'hp vp hp la tr co'], ['Jalón', 'vr hr vr bi hr co']];
function templates(s) {
  if (s <= 3) return FULL.slice(0, s);
  if (s === 4) return [UP[0], LOW[0], UP[1], LOW[1]];
  return [UP[0], LOW[0], PP[0], PP[1], LOW[1]];
}

function options(p, pat) {
  const eq = p.home ? ['n', 'h'] : p.equip.includes('g') ? ['n', 'b', 'm', 'p', 'g'] : ['n', ...p.equip];
  const av = p.avoid || [];
  let list = EX.filter(e => e.pat === pat && [...e.eq].some(x => eq.includes(x)) && ![...e.avoid].some(x => av.includes(x)));
  if (p.home) { // calistenia: primero solo el cuerpo, luego versiones fáciles; nada que pida un objeto
    const own = list.filter(e => !GEAR[e.id] && !['wallpush', 'widepush', 'slbridge', 'prone'].includes(e.id));
    const soft = list.filter(e => ['wallpush', 'widepush'].includes(e.id) || (av.length && ['slbridge', 'prone'].includes(e.id))).sort((a, b) => (b.id === 'widepush') - (a.id === 'widepush'));
    const all = [...own, ...soft], out = all.length || !av.length ? all : list.filter(e => e.id === 'boxsquat');
    return { list: out, main: Math.max(1, own.length), auto: out.length };
  }
  // Con más equipo, primero lo que permite cargar peso
  const loaded = list.filter(e => p.equip.includes('g') ? e.eq.includes('g') : p.equip.includes('m') ? e.eq.includes('m') : p.equip.includes('b') ? e.eq.includes('b') : true);
  // Las versiones fáciles solo entran cuando no queda otra opción
  const easy = ['wallpush', 'boxsquat', 'prone', 'slbridge'], strong = loaded.filter(e => !easy.includes(e.id));
  if (strong.length) loaded.splice(0, loaded.length, ...strong);
  if (loaded.length) list = [...loaded, ...list.filter(e => !loaded.includes(e))];
  if (p.exp === 'nuevo') list = [...list.filter(e => !['squat', 'deadlift', 'mpress', 'barrow', 'bench'].includes(e.id)), ...list.filter(e => ['squat', 'deadlift', 'mpress', 'barrow', 'bench'].includes(e.id))];
  return { list, main: Math.max(1, loaded.length) };
}

function strength(p, tpl, idx, block, light, min, intensity) {
  const compound = 'sq hi hp vp hr vr lu'.split(' ');
  const warm = min <= 5 ? 1 : min <= 10 ? 2 : min <= 20 ? 3 : min <= 45 ? 5 : 8, cool = min <= 20 ? 0 : 3;
  const wantCardio = ['grasa', 'resistencia', 'salud'].includes(p.goal) && min >= 45;
  let finisher = wantCardio ? (min >= 60 ? 15 : 10) : 0;
  let sets = p.exp === 'nuevo' ? 2 : 3;
  if (intensity === 'alta' && p.exp !== 'nuevo' && min >= 45) sets = 4;
  if (intensity === 'suave') sets = 2;
  if (light) sets = Math.max(1, sets - 1);
  if (min <= 10) sets = min <= 5 ? 1 : Math.min(2, sets);
  let rest = p.goal === 'fuerza' ? 150 : p.goal === 'musculo' || p.goal === 'recomp' ? 90 : 60;
  const superset = min <= 30; // alternar dos ejercicios ahorra descanso
  if (superset) rest = Math.min(rest, 60);
  const perSet = 45 + (superset ? rest / 2 : rest);
  const n = clamp(Math.floor((min - warm - cool - finisher) * 60 / (sets * perSet + 30)), 2, 8);
  let rir = intensity === 'alta' ? 1 : intensity === 'suave' ? 4 : 2;
  if (p.exp === 'nuevo') rir = Math.max(2, rir);
  if (p.home) rir = Math.min(3, rir); // sin carga externa conviene quedarse más cerca del límite
  if (light) rir = Math.max(3, rir);
  const used = [], items = [];
  // Sin equipo y con molestia de hombro hay pocas opciones: se completa con abdomen
  (tpl[1] + (p.home && (p.avoid || []).includes('s') ? ' co co' : '')).split(' ').forEach((pat, j) => {
    if (items.length >= n) return;
    const { list, main, auto = list.length } = options(p, pat);
    if (!auto) return;
    let e;
    const sw = p.swaps?.[`${idx}-${j}`];
    if (sw && list.some(x => x.id === sw) && !used.includes(sw)) e = list.find(x => x.id === sw);
    else {
      for (let t = 0; t < auto && !e; t++) {
        const c = t < main ? list[(idx + block + t) % main] : list[t];
        if (!used.includes(c.id)) e = c;
      }
    }
    if (!e) return;
    used.push(e.id);
    const heavy = p.goal === 'fuerza' && compound.includes(pat) && [...e.eq].every(x => 'mg'.includes(x));
    let r = heavy ? (p.exp === 'nuevo' ? [5, 8] : [3, 6]) : compound.includes(pat)
      ? ({ musculo: [6, 12], recomp: [8, 12], fuerza: [6, 10], grasa: [8, 12] }[p.goal] || [10, 15]) : [10, 15];
    if (!heavy && e.eq.includes('n')) r = [8, 15];
    if (p.home) r = ['lu', 'co'].includes(pat) || ['slrdl', 'onebridge', 'selfcurl', 'traise', 'iraise', 'yraise'].includes(e.id) ? [8, 15] : compound.includes(pat) ? [8, 20] : [10, 20]; // por lado se queda en 15 para no alargar la sesión
    if (e.sec) r = [20, 45];
    items.push({ id: e.id, slot: `${idx}-${j}`, sets, lo: r[0], hi: r[1], sec: e.sec, rest: heavy ? Math.max(rest, superset ? 60 : 150) : rest, rir });
  });
  // Más de 75 min: sube series y cardio hasta un tope útil; no rellena por rellenar
  let real = min;
  if (min > 75) {
    const used = () => warm + cool + finisher + items.reduce((a, i) => a + i.sets * (45 + i.rest) / 60 + .5, 0);
    const extra = items.reduce((a, i) => a + (45 + i.rest) / 60, 0);
    if (!light && intensity !== 'suave' && sets < (p.exp === 'nuevo' ? 3 : 4) && used() + extra <= min) items.forEach(i => i.sets++);
    if (wantCardio) finisher = clamp(finisher + Math.floor((min - used()) / 5) * 5, finisher, 30);
    real = Math.min(min, Math.ceil(used() / 5) * 5);
  }
  return { type: 'S', name: tpl[0] + (p.home ? ', calistenia' : ''), home: !!p.home, min: real, spare: min - real, warm, cool, finisher, superset, light, intensity, items };
}

const CARDIO = { caminar: 'Caminata', correr: 'Carrera', bici: 'Bicicleta', nadar: 'Natación', casa: 'Circuito en casa' };
const PACE = {
  caminar: { fast: 'Camina lo más rápido que puedas sin correr. Terminas agitado, sin aire para platicar.', slow: 'Camina despacio y recupera el aire.', easy: 'Camina a un paso en el que puedas platicar', warm: 'Camina despacio y ve subiendo el paso.', cool: 'Camina cada vez más lento.' },
  correr: { fast: 'Corre fuerte. Terminas agitado, sin aire para platicar.', slow: 'Trota muy suave o camina, y recupera el aire.', easy: 'Trota a un ritmo en el que puedas platicar', warm: 'Camina rápido y termina trotando suave.', cool: 'Baja a trote suave y luego camina.' },
  bici: { fast: 'Pedalea fuerte. Terminas agitado, sin aire para platicar.', slow: 'Pedalea suave y recupera el aire.', easy: 'Pedalea a un ritmo en el que puedas platicar', warm: 'Pedalea suave y ve subiendo el ritmo.', cool: 'Pedalea cada vez más lento.' },
  nadar: { fast: 'Nada fuerte. Terminas agitado, con ganas de parar a respirar.', slow: 'Nada despacio o descansa en la orilla.', easy: 'Nada a un ritmo que aguantes sin parar; en la orilla deberías poder platicar', warm: 'Nada despacio y ve subiendo el ritmo.', cool: 'Nada cada vez más lento.' },
  casa: { easy: 'Cómodo: puedes platicar', warm: 'Marcha en tu lugar moviendo los brazos, cada vez un poco más rápido.', cool: 'Marcha despacio hasta recuperar el aire.' }
};
// Ejercicios del circuito en casa: nombre, dibujo y cómo se hacen
const HOUSE = {
  squat: ['Sentadillas', 'airsquat', 'Lleva la cadera hacia atrás y abajo, con los talones en el piso, y sube.'],
  climber: ['Escaladores', 'mtclimb', 'En posición de lagartija, lleva una rodilla al pecho y cambia de pierna.'],
  side: ['Pasos laterales', 'sidestep', 'Con las rodillas un poco dobladas, da dos pasos a un lado y dos al otro.'],
  bridge: ['Puente de glúteo', 'bridge', 'Boca arriba, con los pies en el piso, sube y baja la cadera.'],
  march: ['Marcha en tu lugar', 'march', 'Sube las rodillas hasta la cadera, una y luego la otra, sin avanzar.']
};
function cardio(p, idx, wk, light, min, intensity) {
  let mode = (p.cardio?.length ? p.cardio : ['caminar'])[idx % (p.cardio?.length || 1)];
  if (p.home) mode = 'casa';
  if ((p.avoid || []).includes('k') && ['correr', 'casa'].includes(mode)) mode = 'caminar';
  if ((p.avoid || []).includes('s') && mode === 'nadar') mode = 'caminar';
  const fl = flags(p);
  const asked = min;
  if (fl.stop) { mode = 'caminar'; min = Math.min(min, 30); } // con síntomas sin valorar, caminata suave y corta
  const warm = min <= 5 ? 1 : min <= 10 ? 2 : min <= 20 ? 3 : 5, cool = min <= 5 ? 1 : min <= 20 ? 2 : 5, all = min - warm - cool;
  // Tope de esfuerzo continuo según experiencia; lo que sobra se camina
  const main = mode === 'caminar' ? all : Math.min(all, { nuevo: 40, algo: 65 }[p.exp] || 90), walk = all - main;
  const canHard = !fl.stop && !fl.condition && !light && !(p.health || []).includes('embarazo');
  const hard = canHard && main >= 8 && intensity === 'alta' && idx < 2 && (p.exp !== 'nuevo' || wk >= 4);
  const mid = canHard && !hard && main >= 10 && intensity !== 'suave' && idx === 0;
  // Pasos: lo que se repite (loop) y lo que se hace una vez al final (end)
  const T = PACE[mode] || PACE.casa, easy = light || fl.stop || intensity === 'suave' ? T.easy : T.easy + ', pero no cantar', mv = (id, min, lv) => ({ id, min, lv }), st = (lv, min) => ({ min, lv, d: { 'Rápido': T.fast, Lento: T.slow, 'Cómodo': easy + '.' }[lv] });
  const casa = mode === 'casa', arm = (p.avoid || []).includes('s') ? 'march' : 'climber'; // con molestia de hombro, sin escaladores
  let label, n = 1, loop, rest = 0;
  if (hard) {
    label = 'Intervalos'; n = clamp(Math.floor(main / 4), 2, 6); rest = main - n * 4;
    loop = casa ? [mv('squat', 1, 'Rápido'), mv(arm, 1, 'Rápido'), mv('march', 2, 'Lento')] : [st('Rápido', 2), st('Lento', 2)];
  } else if (mid) {
    label = 'Cambios de ritmo'; n = Math.max(2, Math.floor(main / 5)); rest = main - n * 5;
    loop = casa ? [mv(arm, 1, 'Rápido'), ...['squat', 'side', 'bridge', 'march'].map(x => mv(x, 1, 'Cómodo'))] : [st('Rápido', 1), st('Cómodo', 4)];
  } else {
    label = 'Ritmo cómodo';
    if (casa) { const all5 = ['squat', 'side', arm, 'bridge', 'march']; n = Math.max(1, Math.floor(main / 5)); loop = (main < 5 ? ['squat', 'side', 'march', 'bridge'].slice(0, main) : all5).map(x => mv(x, 1, 'Cómodo')); rest = main < 5 ? 0 : main - n * 5; }
    else loop = [st('Cómodo', main)];
  }
  const end = [...(rest > 0 ? [casa ? mv('march', rest, 'Cómodo') : st('Cómodo', rest)] : []), ...(walk ? [{ min: walk, lv: 'Lento', d: 'Camina a paso tranquilo.' }] : [])];
  return { type: 'C', name: `${CARDIO[mode]}: ${label.toLowerCase()}`, home: !!p.home, mode, min, spare: asked - min, warm, cool, n, loop, end, easy: easy + '.', warmT: T.warm, coolT: T.cool, hard, light, intensity, items: [] };
}

// Plan de la semana que contiene la fecha
function weekPlan(p, date) {
  const m = monday(date), wk = weekOf(p, date), block = Math.floor(wk / 4), light = wk % 4 === 3;
  const fl = flags(p), days = [...p.days].sort((a, b) => a - b), d = days.length;
  const s = fl.stop ? 0 : split(p.goal, d), tp = templates(s);
  let si = 0, ci = 0;
  const intensity = fl.stop ? 'suave' : (fl.condition && p.intensity === 'alta') ? 'moderada' : p.intensity;
  const out = days.map((dw, i) => {
    const isS = Math.floor((i + 1) * s / d) > Math.floor(i * s / d);
    const kind = isS ? 'S' : 'C', idx = isS ? si++ : ci++;
    return { date: addDays(m, dw), dw, kind, idx, tpl: tp[idx] };
  });
  return {
    wk, block, light, intensity, tp,
    days: out.map(o => ({ ...o, session: build(p, o, wk, block, light, p.minutes, intensity) })),
  };
}
// El mismo día sin equipo: mismos músculos, tiempo e intensidad, solo con peso corporal
const homeP = p => ({ ...p, home: true, equip: [], swaps: p.swapsHome || {} });
function build(p, o, wk, block, light, min, intensity) {
  if (p.homeOn?.[o.date]) p = homeP(p);
  return o.kind === 'S' ? strength(p, o.tpl, o.idx, block, light, min, intensity) : cardio(p, o.idx, wk, light, min, intensity);
}

function volume(plan) {
  const v = {}; let aer = 0;
  for (const d of plan.days) {
    const s = d.session;
    if (s.type === 'C') aer += s.min * (s.hard ? 1.4 : 1);
    else {
      aer += s.finisher;
      for (const it of s.items) for (const [m, w] of Object.entries(MUS[EX.find(e => e.id === it.id).pat])) v[m] = (v[m] || 0) + w * it.sets;
    }
  }
  return { muscles: Object.entries(v).sort((a, b) => b[1] - a[1]), aerobic: Math.round(aer) };
}

// Lo hecho en la semana frente a lo que trae el plan: series por músculo y minutos de cardio
function weekDone(plan, sessions) {
  const mon = monday(plan.days[0].date), end = addDays(mon, 6), L = sessions.filter(s => s.date >= mon && s.date <= end), v = {};
  for (const [m, n] of volume(plan).muscles) v[m] = { plan: n, done: 0 };
  for (const s of L) for (const [id, l] of Object.entries(s.log || {})) { const pat = EX.find(e => e.id === id)?.pat, n = l.filter(x => x.ok).length; if (pat && n) for (const [m, w] of Object.entries(MUS[pat])) (v[m] ||= { plan: 0, done: 0 }).done += w * n; }
  const fin = d => plan.days.find(x => x.date === d)?.session.finisher || 0;
  return { muscles: Object.entries(v), cardio: { plan: plan.days.reduce((a, d) => a + (d.session.type === 'C' ? d.session.min : d.session.finisher || 0), 0), done: L.reduce((a, s) => a + (s.type === 'C' ? +s.min || 0 : s.type === 'S' ? fin(s.date) : 0), 0) } };
}

// ---- Comida ----
function allowed(p, m) {
  return Object.keys(m.ing).every(k => {
    const f = F[k];
    if (p.diet !== 'omni' && ['carne', 'pescado'].includes(f.kind)) return false;
    if (p.diet === 'vegano' && f.kind) return false;
    return !(f.al || []).some(a => (p.allergy || []).includes(a));
  });
}
function mealOptions(p, slot) {
  const ok = MEALS.filter(m => m.slot === slot && allowed(p, m));
  const quick = ok.filter(m => m.min <= (p.cook || 30));
  return quick.length >= 2 ? quick : ok;
}
const macro = g => {
  const t = { k: 0, p: 0, c: 0, f: 0, fb: 0 };
  for (const [id, q] of Object.entries(g)) for (const x in t) t[x] += F[id][x] * q / 100;
  return t;
};
function fit(meal, kT, pT) {
  const part = f => Object.fromEntries(Object.entries(meal.ing).filter(([k]) => f(F[k].r)));
  const P = macro(part(r => r === 'p')), E = macro(part(r => r === 'c' || r === 'g')), V = macro(part(r => r === 'v'));
  let a = 1, b = 1;
  const hasP = P.p > 0, hasE = E.k > 0;
  if (hasP && hasE) {
    const det = P.p * E.k - E.p * P.k;
    if (Math.abs(det) > 1) a = ((pT - V.p) * E.k - E.p * (kT - V.k)) / det;
    a = clamp(a, .6, 2);
    b = clamp((kT - V.k - a * P.k) / E.k, .4, 2.4);
    a = clamp((kT - V.k - b * E.k) / P.k, .6, 2.2) < a && a * P.k + b * E.k + V.k > kT * 1.08 ? clamp((kT - V.k - b * E.k) / P.k, .6, 2.2) : a;
  } else if (hasP) a = clamp((kT - V.k) / P.k, .6, 2.2);
  else if (hasE) b = clamp((kT - V.k) / E.k, .5, 2.4);
  const g = {};
  for (const [k, q] of Object.entries(meal.ing)) {
    const f = F[k], x = q * (f.r === 'p' ? a : f.r === 'v' ? 1 : b);
    g[k] = f.u ? Math.max(f.r === 'v' ? 1 : .5, f.r === 'v' ? Math.round(x / f.u[0]) : k === 'huevo' ? Math.max(1, Math.round(x / f.u[0])) : Math.round(x / f.u[0] * 2) / 2) * f.u[0]
      : k === 'aceite' || k === 'chia' ? Math.max(2, Math.round(x)) : x < 40 ? Math.max(5, Math.round(x / 5) * 5) : Math.round(x / 10) * 10;
  }
  return g;
}
const SLOTS = {
  3: [['d', .28], ['c', .40], ['n', .32]], 4: [['d', .25], ['c', .36], ['s', .12], ['n', .27]],
  5: [['d', .22], ['s', .11], ['c', .33], ['s', .11], ['n', .23]],
};
const SLOTNAME = { d: 'Desayuno', c: 'Comida', n: 'Cena', s: 'Colación' };
// Comidas fijas de la persona: { id, slot, days, from, name, ing, k, p, c, f, fb, how, more, photo }
const fixedAt = (p, date, slots) => {
  const out = slots.map(() => null); if (p.fixedOff) return out;
  const dw = (toDate(date).getDay() + 6) % 7;
  for (const x of p.fixed || []) { const i = slots.findIndex(s => s[0] === x.slot); if (i >= 0 && !out[i] && x.days.includes(dw) && date >= x.from && !p.fixSkip?.[`${date}-${i}`]) out[i] = x; }
  return out;
};
function dayMenu(p, date, nut, foodSwaps = {}) {
  const n = daysBetween('2026-01-05', date), slots = SLOTS[p.meals] || SLOTS[3];
  const mine = slots.map((_, i) => { const c = p.custom?.[`${date}-${i}`]; return c && Object.keys(c.ing).every(k => F[k]) && allowed(p, c) ? c : null; }); // recetas hechas con la despensa
  const own = fixedAt(p, date, slots).map((x, i) => { // sin calorías escritas, se supone lo que tocaba en el plan
    if (!x || mine[i]) return null;
    const g = Object.fromEntries(Object.entries(x.ing || {}).filter(([k]) => F[k])), blank = x.k == null, w = slots[i][1];
    return { ...x, ing: g, g, min: 0, i, count: 1, fixed: true, blank, t: blank ? { k: nut.kcal * w, p: nut.protein * w, c: nut.carbs * w, f: nut.fat * w, fb: nut.fiber * w } : { k: x.k, p: x.p || 0, c: x.c || 0, f: x.f || 0, fb: x.fb || 0 } };
  });
  const opts = slots.map(([s], i) => own[i] ? [own[i]] : mine[i] ? [{ ...mine[i], slot: s, custom: true }] : mealOptions(p, s));
  const compose = pick => {
    // Lo fijo se descuenta primero y el resto del día se reparte lo que queda, sin bajar de la mitad de lo normal
    const free = slots.reduce((a, s, i) => a + (own[i] ? 0 : s[1]), 0), sum = k => own.reduce((a, m) => a + (m ? m.t[k] : 0), 0);
    let kLeft = Math.max(nut.kcal - sum('k'), nut.kcal * free * .5), pLeft = Math.max(0, nut.protein - sum('p')), share = free;
    const meals = slots.map(([slot, w], i) => {
      const o = opts[i];
      if (own[i]) return own[i];
      if (!o.length) { share -= w; return null; }
      const m = o[pick[i] % o.length], g = fit(m, kLeft * w / share, pLeft * w / share), t = macro(g);
      kLeft -= t.k; pLeft = Math.max(0, pLeft - t.p); share -= w;
      return { ...m, i, g, t, count: o.length };
    }).filter(Boolean);
    const total = meals.reduce((a, m) => { for (const x in a) a[x] += m.t[x]; return a; }, { k: 0, p: 0, c: 0, f: 0, fb: 0 });
    return { meals, total };
  };
  // Menos es mejor: calorías y proteína cerca de la meta, sin repetir plato ni fuente de proteína
  const score = d => {
    const main = d.meals.map(m => Object.keys(m.ing).find(k => F[k].r === 'p')).filter(Boolean), ids = d.meals.map(m => m.id);
    const soy = p.diet === 'omni' ? main.filter(k => ['tofu', 'soya', 'bsoya'].includes(k)).length : 0;
    const pe = d.total.p / nut.protein - 1;
    return Math.abs(d.total.k / nut.kcal - 1) * 3 + (pe < 0 ? Math.max(0, -pe - .12) * 3 - pe * .2 : pe * .4) + (main.length - new Set(main).size) * .12 + (ids.length - new Set(ids).size) + soy * .15;
  };
  // La fecha mueve la ventana de opciones: así el menú cambia cada día
  let pick = slots.map((_, i) => n + i * 3), best = score(compose(pick));
  for (let pass = 0; pass < 2; pass++) slots.forEach((_, i) => {
    for (let k = 1; k < Math.min(5, opts[i].length); k++) {
      const t = [...pick]; t[i] = n + i * 3 + k;
      const v = score(compose(t)) + k * .025;
      if (v < best) { best = v; pick = t; }
    }
  });
  return compose(pick.map((x, i) => x + (foodSwaps[`${date}-${i}`] || 0)));
}
function qty(k, g) {
  const f = F[k];
  if (!f.u) return `${g} g`;
  const n = g / f.u[0], w = Math.floor(n), h = n % 1 ? '½' : '';
  return `${w || ''}${h && w ? ' ' : ''}${h} ${n > 1 ? f.u[2] : f.u[1]}`;
}
function shopping(p, from, nut, sw, len = 7) {
  const t = {};
  for (let i = 0; i < len; i++) for (const m of dayMenu(p, addDays(from, i), nut, sw).meals) for (const [k, g] of Object.entries(m.g)) t[k] = (t[k] || 0) + g;
  const by = {};
  for (const [k, g] of Object.entries(t)) (by[F[k].g] ||= []).push([k, g]);
  return by;
}

// ---- Progreso ----
function trend(list) { // pendiente en kg por semana, regresión lineal
  const pts = list.filter(c => c.weight);
  if (pts.length < 3) return null;
  const x = pts.map(c => daysBetween(pts[0].date, c.date) / 7), y = pts.map(c => c.weight), n = x.length;
  if (x[n - 1] < 1.9) return null;
  const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
  const sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0);
  return sxx ? x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / sxx : null;
}
// Propone corregir la estimación de gasto, nunca más de 150 kcal por vez
function advise(p, checkins, today) {
  if (flags(p).noNumbers) return null;
  const from = p.adjAt && p.adjAt > addDays(today, -35) ? p.adjAt : addDays(today, -35);
  const list = checkins.filter(c => c.date >= from && c.weight).sort((a, b) => a.date < b.date ? -1 : 1);
  const r = trend(list);
  if (r === null) return null;
  const kg = list[list.length - 1].weight, nut = nutrition(p, kg), diff = r - nut.rate;
  if (r < -.01 * kg) return { add: 150, rate: r, why: 'Estás bajando más de 1% de tu peso por semana. Conviene comer más para cuidar músculo y energía.' };
  const low = list.slice(-3), adh = low.reduce((a, c) => a + (c.adherence || 3), 0) / low.length;
  if (Math.abs(diff) < Math.max(.15, kg * .002)) return { add: 0, rate: r, why: 'Tu peso avanza como se esperaba. No cambies nada.' };
  if (adh < 3) return { add: 0, rate: r, why: 'El peso no va como se esperaba, pero seguiste el plan solo en parte. Antes de cambiar calorías, simplifica: elige las comidas que más te gustan y repítelas.' };
  const add = clamp(Math.round(-diff * 1100 / 2 / 50) * 50, -150, 150);
  if (add < 0 && nut.kcal <= nut.floor) return { add: 0, rate: r, why: 'Ya estás en el mínimo de calorías del plan. En lugar de comer menos, suma caminata o consulta a un nutriólogo.' };
  if (!add) return { add: 0, rate: r, why: 'La diferencia es pequeña. Mantén el plan una semana más.' };
  return { add, rate: r, why: add < 0 ? 'Tu gasto real parece menor que el estimado.' : 'Tu gasto real parece mayor que el estimado.' };
}

function nextLoad(it, sessions, home) { // progresión doble: primero repeticiones, luego peso. Con y sin equipo llevan marcas separadas
  const free = noLoad(it.id, home), last = sessions.filter(s => !!s.home === !!home).sort((a, b) => a.at - b.at).reverse().find(s => s.log?.[it.id]?.some(x => x.ok));
  if (!last && free) return { last: null, tip: `Sin peso. Si ${it.hi} ${it.sec ? 'segundos' : 'repeticiones'} te salen fácil, ${HARDER[it.id] || 'baja más lento'}.` };
  if (!last) return { last: null, tip: `Empieza con un peso que te permita ${it.lo} ${it.sec ? 'segundos' : 'repeticiones'} y sentir que podrías hacer ${it.rir} más.` };
  const sets = last.log[it.id].filter(x => x.ok), kg = Math.max(...sets.map(x => +x.kg || 0)), min = Math.min(...sets.map(x => +x.reps || 0));
  if (min >= it.hi && (home || (free && !kg))) return { last, sets, kg, reps: it.lo, tip: `Completaste el rango: ${HARDER[it.id] || 'baja más lento'} y vuelve a ${it.lo} ${it.sec ? 'segundos' : 'repeticiones'}.` };
  if (min >= it.hi && kg) { const up = Math.max(1, Math.round(kg * .05 * 2) / 2); return { last, sets, kg: kg + up, reps: it.lo, tip: `Completaste el rango: sube a ${kg + up} kg y vuelve a ${it.lo} repeticiones.` }; }
  if (min >= it.hi) return { last, sets, kg: 0, reps: it.lo, tip: 'Completaste el rango: añade peso, baja más lento o cambia a una variante más difícil.' };
  return { last, sets, kg, reps: Math.min(it.hi, min + 1), tip: `${kg || !free ? 'Mismo peso, busca' : 'Busca'} ${Math.min(it.hi, min + 1)} ${it.sec ? 'segundos' : 'repeticiones'} por serie.` };
}

// ---- Recompensas: premian hábitos, nunca kilos ----
const THEMES = [['tartan', 'Naranja', 1], ['azul', 'Cobalto', 2], ['bosque', 'Cian', 4], ['violeta', 'Amarillo', 6], ['magenta', 'Marino', 8]];
// Peso movido en una sesión: kilos por repeticiones de las series hechas
function moved(log) {
  let kg = 0, sets = 0, body = 0;
  for (const [id, l] of Object.entries(log || {})) for (const x of l) if (x.ok) { sets++; const sec = EX.find(e => e.id === id)?.sec; if (+x.kg > 0 && !sec) kg += x.kg * x.reps; else body++; }
  return { kg: Math.round(kg), sets, pts: Math.min(40, Math.floor(kg / 100) + body) }; // 1 punto por 100 kg o por serie sin peso, con tope
}
// Marcas mejoradas en una sesión frente a todas las anteriores
function records(s, before) {
  const best = l => Math.max(0, ...l.filter(x => x.ok && +x.kg > 0).map(x => x.kg * (1 + x.reps / 30)));
  const reps = l => Math.max(0, ...l.filter(x => x.ok && !(+x.kg > 0)).map(x => +x.reps || 0)), home = before.filter(b => b.home); // calistenia: repeticiones o segundos de la mejor serie
  const up = (f, l, id, list) => { const old = Math.max(0, ...list.map(b => f(b.log?.[id] || []))); return old > 0 && f(l) > old * 1.001; };
  return Object.entries(s.log || {}).filter(([id, l]) => up(best, l, id, before) || (s.home && up(reps, l, id, home))).map(([id]) => id);
}
function liftPoints(sessions) { // por día, para que partir una sesión en dos no dé más
  const day = {}, list = [...sessions].sort((a, b) => a.at - b.at);
  list.forEach((s, i) => { const d = (day[s.date] ||= { m: 0, r: 0 }); d.m += moved(s.log).pts; d.r += records(s, list.slice(0, i)).length * 10; });
  return Object.values(day).reduce((a, d) => a + Math.min(40, d.m) + Math.min(20, d.r), 0);
}
// ---- Escala de niveles según el plazo ----
const SHAPE = [200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100]; // cada nivel pide más que el anterior
const weekPts = p => 235 + 61 * p.days.length; // puntos de una semana normal, sin exigir que todo salga perfecto
const scaleKey = p => [p.weeks, p.days.length, p.goalAt || p.start].join('|');
// Lo ganado se conserva: solo se reparte de nuevo lo que falta, en las semanas que quedan.
// El villano a medias mantiene su costo, para que cambiar el plazo no lo venza ni le devuelva vida.
function rescale(p, xp, today) {
  const won = Math.min(10, levelOf(xp, p.scale) - 1), t0 = p.goalAt || p.start, end = addDays(t0, (p.weeks || 12) * 7);
  const left = Math.max(2, Math.min(p.weeks || 12, daysBetween(today, end) / 7)), old = p.scale?.costs || SHAPE, rest = i => SHAPE.slice(i).reduce((a, x) => a + x, 0);
  let pts = weekPts(p) * left, from = won, cur = null;
  const into = xp - need(won + 1, p.scale);
  if (p.scale && won < 10 && into > 0) { // si el plazo se acorta muchísimo, lo que le falta se limita para que siga siendo alcanzable
    cur = Math.min(old[won], Math.round(into + Math.max(20, 2 * pts * SHAPE[won] / rest(won))));
    pts = Math.max(0, pts - (cur - into)); from = won + 1;
  }
  return { key: scaleKey(p), end: addDays(today, Math.round(left * 7)) > end ? addDays(today, Math.round(left * 7)) : end, costs: SHAPE.map((x, i) => i < won ? old[i] : i < from ? cur : Math.max(20, Math.round(pts * x / rest(from)))) };
}
const need = (l, sc) => { const c = sc?.costs || SHAPE; let t = 0; for (let i = 0; i < l - 1; i++) t += c[Math.min(i, 9)]; return t; };
const levelOf = (xp, sc) => { let l = 1; while (xp >= need(l + 1, sc)) l++; return l; };
// Meta de sueño: 7 h en la noche. La siesta completa lo que falte si la noche fue de 6 h o más
const mins = h => Math.round((+h || 0) * 60);
const slept = x => mins(x.sleep) >= 420 || (mins(x.sleep) >= 360 && mins(x.sleep) + mins(x.nap) >= 420);
// Puntos que bajan: solo por lo registrado, desde que se activa, con tope por semana y sin perder el nivel ganado
const LOSE = { each: 5, week: 20, sleep: 360, steps: .5 };
const lowSteps = (p, d) => Math.round(stepsGoal(p, weekOf(p, d)) * LOSE.steps / 100) * 100;
// Días que tocaba entrenar en cada fecha, aunque después cambien los días del plan
const plannedOn = (p, d) => p.minutes !== 0 && ((p.daysLog || []).filter(x => x[0] <= d).pop()?.[1] || p.days).includes(dow(d));
function losses(p, days, sessions, today) {
  const f = flags(p), out = { total: 0, sleep: 0, steps: 0, miss: 0, at: {} }, wk = {}, spare = {};
  if (!p.minus || f.noNumbers || f.stop) return out;
  const did = new Set(sessions.map(s => s.date));
  for (const d of did) if (d >= p.minus && !plannedOn(p, d)) spare[monday(d)] = (spare[monday(d)] || 0) + 1; // entrenar en un día libre cubre una falta de esa semana
  for (let d = p.minus; d <= today; d = addDays(d, 1)) {
    const x = days[d] || {}, m = monday(d); let miss = d < today && plannedOn(p, d) && !did.has(d);
    if (miss && spare[m]) { spare[m]--; miss = false; }
    const why = [x.sleep && mins(x.sleep) + mins(x.nap) < LOSE.sleep && 'sleep', d < today && x.steps > 0 && x.steps < lowSteps(p, d) && 'steps', miss && 'miss'].filter(Boolean); // pasos y entrenamiento se revisan al terminar el día
    for (const k of why) { if ((wk[m] || 0) >= LOSE.week) continue; wk[m] = (wk[m] || 0) + LOSE.each; out.total += LOSE.each; out[k]++; (out.at[d] ||= []).push(k); }
  }
  return out;
}
function rewards(p, sessions, checkins, days, today) {
  const dayList = Object.entries(days);
  const meals = dayList.reduce((a, [, d]) => a + Math.min(6, (d.meals || []).filter(Boolean).length + (d.extras || []).filter(x => x.rep == null).length), 0); // cuenta lo de la app y lo registrado aparte
  const steps = dayList.filter(([d, x]) => x.steps && x.steps >= stepsGoal(p, weekOf(p, d))).length;
  const sleep = dayList.filter(([, x]) => slept(x)).length;
  const uniq = new Set(sessions.map(s => s.date)).size;
  const plus = new Set(sessions.filter(s => s.extra && sessions.some(o => o !== s && o.date === s.date)).map(s => s.date)).size; // actividad además de la sesión
  const habits = dayList.reduce((a, [, x]) => a + Math.min(4, (x.habits || []).length), 0);
  // El peso del formulario cuenta como revisión. Si le falta la marca `first`, se reconoce porque no tiene respuestas.
  const blank = [...checkins].sort((a, b) => a.date < b.date ? -1 : 1).filter(c => c.first || (c.energy == null && c.adherence == null));
  const start = blank.find(c => c.first !== false), first = start ? 1 : 0, edits = blank.length - first;
  const by = (n, one, many, v) => `${n} ${n === 1 ? one : many} × ${v} puntos`, revs = checkins.length - blank.length;
  const parts = [
    ['Tu peso inicial', first * 40, `Lo escribiste al crear tu plan${start ? `, el ${toDate(start.date).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}` : ''}. Cuenta como tu primera revisión.`],
    ['Peso actualizado en tu perfil', edits * 40, by(edits, 'cambio', 'cambios', 40)], ['Revisiones', revs * 40, by(revs, 'revisión', 'revisiones', 40)], ['Sesiones y actividades', uniq * 50, by(uniq, 'día', 'días', 50)],
    ['Actividad adicional', plus * 20, by(plus, 'día', 'días', 20)], ['Pesas, series y marcas', liftPoints(sessions), 'Por el peso que moviste, tus series y las marcas que superaste.'],
    ['Hábitos', habits * 5, by(habits, 'hábito', 'hábitos', 5)], ['Meta de pasos', steps * 15, by(steps, 'día', 'días', 15)],
    ['Comidas registradas', meals * 5, by(meals, 'comida', 'comidas', 5)], ['Dormir 7 h o más', sleep * 5, by(sleep, 'día', 'días', 5)]].filter(x => x[1]);
  const raw = parts.reduce((a, x) => a + x[1], 0), lost = losses(p, days, sessions, today), due = Math.max(0, lost.total - (p.forgiven || 0));
  const minus = Math.min(due, Math.max(0, raw - need(Math.max(p.top || 1, 1), p.scale))), xp = raw - minus; // no baja del nivel ya ganado
  if (minus) parts.push(['Puntos que bajaron', -minus, [lost.miss && `${lost.miss} ${lost.miss === 1 ? 'día' : 'días'} sin entrenar`, lost.sleep && `${lost.sleep} ${lost.sleep === 1 ? 'noche' : 'noches'} de menos de 6 h`, lost.steps && `${lost.steps} ${lost.steps === 1 ? 'día' : 'días'} con muy pocos pasos`].filter(Boolean).join(', ') + '.']);
  const gate = p.scale ? addDays(p.scale.end, -7) : null; let level = levelOf(xp, p.scale), hold = null;
  if (gate && level > 10 && today < gate) { level = 10; hold = gate; } // el último nivel se gana en la semana final
  const need0 = need(level, p.scale), need1 = need(level + 1, p.scale);
  // Racha semanal: vale completar todas las sesiones menos una
  const perWeek = {};
  for (const d of new Set(sessions.map(s => s.date))) perWeek[monday(d)] = (perWeek[monday(d)] || 0) + 1;
  const goal = Math.max(1, p.days.length - 1);
  let w = monday(today), streak = 0;
  if ((perWeek[w] || 0) >= goal) streak++;
  for (w = addDays(w, -7); (perWeek[w] || 0) >= goal; w = addDays(w, -7)) streak++;
  let best = 0, run = 0;
  const ws = Object.keys(perWeek).sort();
  if (ws.length) for (let x = ws[0]; x <= monday(today); x = addDays(x, 7)) { run = (perWeek[x] || 0) >= goal ? run + 1 : 0; best = Math.max(best, run); }
  const sets = sessions.reduce((a, s) => a + Object.values(s.log || {}).flat().filter(x => x.ok).length, 0);
  const pr = bests(sessions).filter(b => b.up).length;
  const badges = [
    ['Primera vuelta', 'Completa 1 sesión', uniq, 1], ['Diez vueltas', 'Completa 10 sesiones', uniq, 10],
    ['Medio centenar', 'Completa 50 sesiones', uniq, 50], ['Cien vueltas', 'Completa 100 sesiones', uniq, 100],
    ['Buen ritmo', 'Racha de 2 semanas', best, 2], ['Constancia', 'Racha de 4 semanas', best, 4],
    ['Trimestre', 'Racha de 12 semanas', best, 12], ['Me conozco', 'Haz 4 revisiones', checkins.length, 4],
    ['Bitácora', 'Haz 12 revisiones', checkins.length, 12], ['Buena mesa', 'Registra 30 comidas', meals, 30],
    ['Caminante', 'Cumple 14 días de pasos', steps, 14], ['Descanso serio', 'Duerme 7 h o más 14 días', sleep, 14],
    ['Más fuerte', 'Mejora tu marca en 3 ejercicios', pr, 3], ['Mil series', 'Completa 1,000 series', sets, 1000],
  ].map(([name, how, v, goal]) => ({ name, how, v: Math.min(v, goal), goal, won: v >= goal }));
  return { xp, parts, minus, over: due - minus, lost, hold, level, from: need0, to: need1, streak, best, badges, uniq, themes: THEMES.map(([id, name, lv]) => ({ id, name, lv, open: level >= lv })) };
}
function bests(sessions) {
  const b = {};
  for (const s of [...sessions].sort((a, c) => a.at - c.at)) for (const [id, log] of Object.entries(s.log || {})) for (const x of log) {
    if (!x.ok || !+x.reps) continue;
    const sec = EX.find(e => e.id === id)?.sec, v = +x.kg && !sec ? x.kg * (1 + x.reps / 30) : +x.reps;
    const kind = +x.kg && !sec ? 'kg' : 'r', o = (b[id + kind] ||= { id, kind, first: v, v, x, date: s.date });
    if (v > o.v) Object.assign(o, { v, x, date: s.date });
  }
  return Object.values(b).map(o => ({ ...o, up: o.v > o.first * 1.001 }));
}
