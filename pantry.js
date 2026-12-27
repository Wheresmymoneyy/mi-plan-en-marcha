// Recetas con lo que hay en casa. Todo se calcula en el teléfono.
Object.assign(F, {
  molida: { n: 'carne molida magra cocida', k: 217, p: 26, c: 0, f: 12, fb: 0, r: 'p', kind: 'carne', g: 'Proteínas' },
  pavo: { n: 'jamón de pavo', k: 110, p: 17, c: 4, f: 3, fb: 0, r: 'p', kind: 'carne', g: 'Proteínas' },
  salmon: { n: 'salmón cocido', k: 206, p: 22, c: 0, f: 12, fb: 0, r: 'p', kind: 'pescado', al: ['pescado'], g: 'Proteínas' },
  camaron: { n: 'camarón cocido', k: 99, p: 24, c: .2, f: .3, fb: 0, r: 'p', kind: 'pescado', al: ['pescado'], g: 'Proteínas' },
  oaxaca: { n: 'queso Oaxaca', k: 300, p: 22, c: 2.5, f: 22, fb: 0, r: 'p', kind: 'lacteo', al: ['lacteos'], g: 'Lácteos y alternativas' },
  entera: { n: 'leche entera', k: 61, p: 3.2, c: 4.8, f: 3.3, fb: 0, r: 'p', kind: 'lacteo', al: ['lacteos'], g: 'Lácteos y alternativas' },
  harina: { n: 'tortilla de harina', k: 310, p: 8, c: 50, f: 8, fb: 3, r: 'c', al: ['gluten'], u: [30, 'pieza', 'piezas'], g: 'Leguminosas y cereales' },
  bolillo: { n: 'bolillo', k: 270, p: 9, c: 53, f: 2.5, fb: 2.5, r: 'c', al: ['gluten'], u: [60, 'pieza', 'piezas'], g: 'Leguminosas y cereales' },
  pastab: { n: 'pasta blanca cocida', k: 158, p: 5.8, c: 31, f: .9, fb: 1.8, r: 'c', al: ['gluten'], g: 'Leguminosas y cereales' },
  elote: { n: 'granos de elote', k: 96, p: 3.4, c: 21, f: 1.5, fb: 2.4, r: 'c', g: 'Leguminosas y cereales' },
  cebolla: { n: 'cebolla', k: 40, p: 1.1, c: 9.3, f: .1, fb: 1.7, r: 'v', g: 'Frutas y verduras' },
  pepino: { n: 'pepino', k: 15, p: .7, c: 3.6, f: .1, fb: .5, r: 'v', g: 'Frutas y verduras' },
  chayote: { n: 'chayote', k: 19, p: .8, c: 4.5, f: .1, fb: 1.7, r: 'v', g: 'Frutas y verduras' },
  ejote: { n: 'ejotes', k: 35, p: 1.9, c: 7.9, f: .3, fb: 3.2, r: 'v', g: 'Frutas y verduras' },
  col: { n: 'col', k: 25, p: 1.3, c: 5.8, f: .1, fb: 2.5, r: 'v', g: 'Frutas y verduras' },
  naranja: { n: 'naranja', k: 47, p: .9, c: 11.8, f: .1, fb: 2.4, r: 'v', u: [130, 'pieza', 'piezas'], g: 'Frutas y verduras' },
  mango: { n: 'mango', k: 60, p: .8, c: 15, f: .4, fb: 1.6, r: 'v', g: 'Frutas y verduras' },
});
const GROUPS = ['Proteínas', 'Lácteos y alternativas', 'Leguminosas y cereales', 'Frutas y verduras', 'Grasas saludables'];
const SHORT = { pollo: 'pollo', res: 'bistec', cerdo: 'cerdo', molida: 'carne molida', atun: 'atún', tilapia: 'pescado', salmon: 'salmón', sardina: 'sardina', camaron: 'camarón', tofu: 'tofu', soya: 'soya', panela: 'panela', requeson: 'requesón', yogur: 'yogur', frijol: 'frijoles', lenteja: 'lentejas', garbanzo: 'garbanzos', arroz: 'arroz', quinoa: 'quinoa', pasta: 'pasta', pastab: 'pasta', papa: 'papa', camote: 'camote', elote: 'elote', nopal: 'nopales', lechuga: 'lechuga', avena: 'avena', cacahuate: 'crema de cacahuate', pepita: 'pepitas', nuez: 'nuez', aceite: 'aceite', tortilla: 'tortillas de maíz', harina: 'tortillas de harina', pan: 'pan', leche: 'leche', entera: 'leche', bsoya: 'bebida de soya' };
const sh = k => SHORT[k] || F[k].n;
const LABEL = k => ({ pollo: 'pollo', res: 'bistec de res', cerdo: 'lomo de cerdo', molida: 'carne molida', atun: 'atún en lata', tilapia: 'filete de pescado blanco', salmon: 'salmón', sardina: 'sardina en lata', camaron: 'camarón', soya: 'soya texturizada', frijol: 'frijoles', lenteja: 'lentejas', garbanzo: 'garbanzos', arroz: 'arroz', pasta: 'pasta integral', pastab: 'pasta blanca', papa: 'papa', camote: 'camote', quinoa: 'quinoa', nopal: 'nopales', avena: 'avena', elote: 'elote', lechuga: 'lechuga u hojas verdes', aceite: 'aceite' })[k] || F[k].n;
const BASE = { pollo: 130, res: 130, cerdo: 130, molida: 130, atun: 120, tilapia: 170, salmon: 130, sardina: 120, camaron: 150, huevo: 150, tofu: 180, soya: 45, panela: 80, oaxaca: 60, pavo: 90, yogur: 200, requeson: 180, leche: 300, entera: 300, bsoya: 300, frijol: 150, lenteja: 200, garbanzo: 150, tortilla: 75, harina: 60, pan: 60, bolillo: 60, avena: 45, papa: 180, camote: 180, platano: 110, manzana: 180, naranja: 130, papaya: 150, fresa: 150, mango: 150, lechuga: 80, espinaca: 70, cebolla: 50, aguacate: 40, aceite: 6, cacahuate: 15, almendra: 15, nuez: 12, pepita: 15, chia: 10, arroz: 150, quinoa: 150, pasta: 150, pastab: 150, elote: 120 };

const L = s => s.split(' ');
const VEG = L('jitomate cebolla pimiento calabacita espinaca nopal champi brocoli zanahoria ejote chayote col'), RAW = L('jitomate pepino zanahoria cebolla pimiento col'), FRUIT = L('platano fresa manzana papaya mango naranja');
const MEAT = L('pollo res molida cerdo tilapia salmon camaron'), MILK = L('leche entera bsoya'), LEG = L('frijol lenteja garbanzo'), NUTS = L('cacahuate nuez almendra pepita chia');
const COOK = {
  pollo: 'Cocina el pollo en trozos hasta que no quede rosa por dentro', res: 'Asa el bistec a fuego alto, 2 a 3 minutos por lado', molida: 'Dora la carne molida hasta que no quede rosa', cerdo: 'Cocina el cerdo hasta que el centro ya no se vea crudo', tilapia: 'Cocina el pescado hasta que se separe con un tenedor', salmon: 'Cocina el salmón hasta que se separe con un tenedor', camaron: 'Saltea el camarón hasta que esté rosado y opaco', huevo: 'Bate el huevo y cuájalo por completo', tofu: 'Seca el tofu, córtalo en cubos y dóralo', soya: 'Hidrata la soya 10 minutos en agua caliente, exprímela y dórala',
};
const prep = k => COOK[k] || `Ten listo: ${sh(k)}`;
// [id, comidas, minutos, papeles (el signo ? es opcional), nombre, pasos]
const RECIPES = [
  ['tacos', 'dcn', 20, { b: ['tortilla', 'harina'], p: [...MEAT, 'huevo', 'tofu', 'soya', 'atun', 'panela', 'oaxaca', 'frijol'], 'v?': VEG, 'v2?': VEG, 'x?': ['frijol'], 'g?': ['aguacate', 'aceite'] },
    r => `Tacos de ${sh(r.p)}${r.v ? ` con ${sh(r.v)}` : ''}`, r => [`${prep(r.p)}.`, `${r.v ? `Añade ${list([r.v, r.v2])} y sazona` : 'Sazona'} con ajo, sal y chile.`, `Calienta las tortillas, rellénalas${r.x ? ' con frijoles y el guisado' : ''}${r.g === 'aguacate' ? ' y termina con aguacate' : ''}.`]],
  ['tazon', 'cn', 25, { b: L('arroz quinoa pasta pastab elote'), p: [...MEAT, 'atun', 'tofu', 'soya', 'huevo', 'garbanzo', 'lenteja', 'frijol'], 'v?': VEG, 'v2?': VEG, 'g?': ['aceite', 'aguacate', 'pepita'] },
    r => `Tazón de ${sh(r.b)} con ${list([r.p, r.v])}`, r => [`Cocina ${sh(r.b)} o usa lo que te sobró.`, `${prep(r.p)}.`, ...(r.v ? [`Saltea ${list([r.v, r.v2])} 4 a 5 minutos con ajo.`] : []), 'Sirve todo junto con limón y un poco de sal.']],
  ['horno', 'cn', 35, { p: ['pollo', 'cerdo', 'tilapia', 'salmon', 'res', 'tofu'], b: ['papa', 'camote', 'elote'], v: VEG, 'g?': ['aceite'] },
    r => `${cap1(sh(r.p))} con ${sh(r.b)} y ${sh(r.v)}`, r => [`Corta ${sh(r.b)} en cubos y hornea o cocina en sartén tapado hasta que esté suave.`, `${prep(r.p)}.`, `Agrega ${sh(r.v)} los últimos 5 minutos. Sazona con ajo, sal y orégano.`]],
  ['ensalada', 'cn', 15, { h: ['lechuga', 'espinaca', 'col', 'pepino'], p: ['atun', 'pollo', 'camaron', 'salmon', 'sardina', 'huevo', 'panela', 'garbanzo', 'tofu', 'pavo'], 'b?': ['garbanzo', 'papa', 'quinoa', 'elote', 'pasta', 'pastab', 'pan'], 'v?': RAW, 'g?': ['aceite', 'aguacate', 'pepita', 'nuez'] },
    r => `Ensalada de ${sh(r.h)} con ${sh(r.p)}`, r => [`Lava y desinfecta ${list([r.h, r.v])}.`, `${prep(r.p)}.`, `Mezcla con limón${r.g ? ` y ${sh(r.g)}` : ''}${r.b ? `. Acompaña con ${sh(r.b)}` : ''}.`]],
  ['sopa', 'cn', 25, { b: LEG, v: VEG, 'v2?': VEG, 'p?': ['pollo', 'huevo', 'panela', 'soya', 'tofu', 'atun'], 'g?': ['aceite', 'aguacate'] },
    r => `Guiso de ${sh(r.b)} con ${sh(r.v)}`, r => [`Sofríe ${list([r.v, r.v2])} con ajo.`, `Añade ${sh(r.b)} ya cocidos, un poco de agua y deja hervir 10 minutos.`, ...(r.p ? [`${prep(r.p)} e incorpora al servir.`] : [])]],
  ['revuelto', 'dn', 10, { p: ['huevo', 'tofu'], 'v?': VEG, 'v2?': VEG, b: ['tortilla', 'pan', 'bolillo', 'harina', 'frijol', 'papa'], 'x?': ['frijol'], 'g?': ['aceite', 'aguacate'] },
    r => `${r.p === 'huevo' ? 'Huevos revueltos' : 'Tofu revuelto'} con ${sh(r.v || r.b)}`, r => [...(r.v ? [`Sofríe ${list([r.v, r.v2])} 3 minutos.`] : []), `${prep(r.p)}${r.v ? ' junto con la verdura' : ''}.`, `Acompaña con ${list([r.b, r.x])}.`]],
  ['sandwich', 'dcn', 10, { b: ['pan', 'bolillo'], p: ['pavo', 'pollo', 'atun', 'panela', 'oaxaca', 'huevo', 'res', 'tofu', 'sardina'], 'v?': [...RAW, 'lechuga', 'espinaca'], 'v2?': ['lechuga', 'espinaca', 'jitomate'], 'g?': ['aguacate'] },
    r => `${r.b === 'pan' ? 'Sándwich' : 'Torta'} de ${sh(r.p)}`, r => [`${prep(r.p)}.`, `Tuesta el ${sh(r.b)} si quieres.`, `Rellena con ${list([r.p, r.v, r.v2, r.g])}.`]],
  ['avena', 'ds', 5, { b: ['avena'], p: ['yogur', ...MILK, 'requeson'], 'v?': FRUIT, 'g?': NUTS },
    r => `Avena con ${list([r.p, r.v])}`, r => [`Cocina la avena con ${MILK.includes(r.p) ? sh(r.p) : `agua y mezcla con ${sh(r.p)}`}, o déjala remojando toda la noche en el refri.`, `Termina con ${list([r.v, r.g]) || 'canela'}.`]],
  ['licuado', 'ds', 5, { p: [...MILK, 'yogur'], v: FRUIT, 'b?': ['avena'], 'g?': NUTS },
    r => `Licuado de ${sh(r.v)} con ${sh(r.p)}`, r => [`Licúa ${list([r.p, r.v, r.b, r.g])} con hielo hasta que quede cremoso.`]],
  ['tostado', 'd', 5, { b: ['pan', 'bolillo'], p: ['requeson', 'yogur'], v: FRUIT, 'g?': NUTS },
    r => `Pan tostado con ${sh(r.p)} y ${sh(r.v)}`, r => [`Tuesta el ${sh(r.b)} y unta ${sh(r.p)}.`, `Cubre con ${list([r.v, r.g])}.`]],
  ['vaso', 's', 3, { p: ['yogur', 'requeson'], v: FRUIT, 'g?': NUTS }, r => `${cap1(sh(r.p))} con ${sh(r.v)}`, r => [`Sirve ${sh(r.p)} con ${list([r.v, r.g])}.`]],
  ['fruta', 's', 2, { v: FRUIT, g: NUTS }, r => `${cap1(sh(r.v))} con ${sh(r.g)}`, r => [`Lava y corta ${sh(r.v)}. Acompaña con ${sh(r.g)}.`]],
  ['palitos', 's', 5, { v: ['zanahoria', 'pepino', 'jitomate'], p: ['garbanzo', 'huevo', 'panela', 'requeson', 'atun', 'frijol'] }, r => `${cap1(sh(r.v))} con ${sh(r.p)}`, r => [`Corta ${sh(r.v)}.`, ['garbanzo', 'frijol'].includes(r.p) ? `Machaca ${sh(r.p)} con limón y ajo para untar.` : `Acompaña con ${r.p === 'huevo' ? 'huevo cocido 10 minutos' : sh(r.p)}.`]],
];
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const list = a => { const x = [...new Set(a.filter(Boolean))].map(sh); return x.length > 1 ? x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1] : x[0] || ''; };
const foodOk = (p, k) => { const f = F[k]; return !(p.diet !== 'omni' && ['carne', 'pescado'].includes(f.kind)) && !(p.diet === 'vegano' && f.kind) && !(f.al || []).some(a => (p.allergy || []).includes(a)); };

// Recetas posibles, de mejor a peor, usando solo lo que hay
function ideas(p, have, slot, kT, pT, avoid = []) {
  const has = k => have.includes(k) && foodOk(p, k), out = [];
  const add = (m, tpl, main) => {
    const g = fit(m, kT, pT), t = macro(g), e = t.k / kT - 1, q = t.p / pT - 1;
    const veg = Object.keys(m.ing).filter(k => F[k].r === 'v').length, late = m.min > (p.cook || 30) ? .3 : 0;
    out.push({ ...m, slot, g, t, tpl, main, score: Math.abs(e) * 2 + Math.max(0, -q) * 1.2 + Math.max(0, q) * .2 - Math.min(2, veg) * .12 + late + (avoid.includes(main) ? .5 : 0) + (slot === 'c' && main === 'huevo' ? .2 : 0) });
  };
  for (const [tpl, slots, min, roles, name, how] of RECIPES) {
    if (!slots.includes(slot)) continue;
    const keys = Object.keys(roles), opt = Object.fromEntries(keys.map(k => [k, roles[k].filter(has)]));
    if (keys.some(k => !k.endsWith('?') && !opt[k].length)) continue;
    const mainKey = keys.find(k => k === 'p' || k === 'p?') || 'v', mains = opt[mainKey].length ? opt[mainKey] : [null], bases = (opt.b || opt['b?'] || []).slice(0, 4);
    mains.forEach((main, mi) => (bases.length ? bases : [null]).forEach((b, bi) => {
      const r = {}, used = new Set();
      for (const k of keys) {
        const role = k.replace('?', '');
        let c = k === mainKey ? main : role === 'b' ? b : null;
        if (!c && k !== mainKey && role !== 'b') { const free = opt[k].filter(x => !used.has(x)); c = free.length ? free[(role[0] === 'v' || role === 'g' && NUTS.includes(free[0]) ? mi + bi : 0) % free.length] : null; }
        if (c && !used.has(c)) { r[role] = c; used.add(c); }
      }
      if (keys.some(k => !k.endsWith('?') && !r[k])) return;
      const half = slot === 's' ? .5 : 1, ing = {};
      for (const c of Object.values(r)) ing[c] = (BASE[c] || 100) * (F[c].r === 'v' ? 1 : half);
      const id = 'casa-' + tpl + '-' + Object.values(r).join('-');
      add({ id, min, name: name(r), how: how(r).join(' '), ing }, tpl, main || r.v);
    }));
  }
  for (const m of MEALS) if ((m.slot === slot || (slot !== 's' && slot !== 'd' && 'cn'.includes(m.slot))) && Object.keys(m.ing).every(has)) add(m, m.id, Object.keys(m.ing).find(k => F[k].r === 'p'));
  // Alterna plantilla e ingrediente principal para que las opciones sean distintas de verdad
  const res = [], seen = {}, names = new Set(); out.sort((a, b) => a.score - b.score);
  while (out.length && res.length < 12) {
    let bi = 0, bs = Infinity;
    out.forEach((o, i) => { const v = o.score + (seen[o.tpl] || 0) * .25 + (seen[o.main] || 0) * .2; if (v < bs) { bs = v; bi = i; } });
    const o = out.splice(bi, 1)[0]; if (names.has(o.name)) continue;
    names.add(o.name); seen[o.tpl] = (seen[o.tpl] || 0) + 1; seen[o.main] = (seen[o.main] || 0) + 1; res.push(o);
  }
  return res;
}
// Platos del menú a los que solo les falta un ingrediente
function almost(p, have, slot) {
  return mealOptions(p, slot).map(m => ({ m, miss: Object.keys(m.ing).filter(k => !have.includes(k)) })).filter(x => x.miss.length === 1).slice(0, 3);
}
