// Registro libre: platillos comunes, actividades y fotos guardadas en el teléfono.
// [nombre, porción, kcal, proteína]. Valores aproximados: cambian mucho según receta y tamaño.
const DISHES = [
  ['Taco al pastor', 'pieza', 160, 9], ['Taco de bistec', 'pieza', 170, 12], ['Taco de canasta', 'pieza', 150, 5], ['Quesadilla de queso', 'pieza', 250, 11], ['Torta de jamón', 'pieza', 500, 22], ['Torta ahogada', 'pieza', 800, 35],
  ['Tamal', 'pieza', 330, 9], ['Pozole', 'plato', 450, 28], ['Enchiladas', '3 piezas', 550, 25], ['Chilaquiles con pollo', 'plato', 600, 28], ['Burrito', 'pieza', 600, 27], ['Tostada de ceviche', 'pieza', 160, 12],
  ['Pizza', 'rebanada', 285, 12], ['Hamburguesa sencilla', 'pieza', 500, 26], ['Papas a la francesa', 'mediana', 365, 4], ['Hot dog', 'pieza', 300, 11], ['Sushi', '8 piezas', 350, 10], ['Ensalada César con pollo', 'plato', 450, 32], ['Sopa instantánea', 'vaso', 300, 7],
  ['Pan dulce', 'pieza', 300, 6], ['Galletas', '3 piezas', 150, 2], ['Papitas', 'bolsa de 45 g', 240, 3], ['Helado', 'bola', 140, 2], ['Chocolate', '40 g', 215, 3],
  ['Refresco', 'lata', 140, 0], ['Cerveza', 'lata', 150, 1], ['Jugo de naranja', 'vaso', 110, 2], ['Café con leche', 'taza', 100, 6], ['Proteína en polvo', 'medida', 120, 24],
  ['Molletes', 'pieza', 250, 11], ['Sope', 'pieza', 230, 8], ['Gordita', 'pieza', 300, 11], ['Flautas de pollo', '3 piezas', 420, 20], ['Mole con pollo', 'plato', 480, 32], ['Milanesa de res', 'pieza', 330, 27], ['Milanesa de pollo', 'pieza', 300, 28], ['Chile relleno de queso', 'pieza', 330, 14],
  ['Arroz rojo', 'taza', 230, 4], ['Caldo de pollo con verduras', 'plato', 220, 20], ['Sopa de fideo', 'plato', 180, 5], ['Sándwich de jamón y queso', 'pieza', 330, 18], ['Hot cakes', '2 piezas', 350, 9], ['Taco de guisado', 'pieza', 190, 9], ['Quesabirria', 'pieza', 300, 17],
  ['Palomitas', 'bolsa de microondas', 430, 6, 's'], ['Barra de granola', 'pieza', 120, 2, 's'], ['Gelatina', 'taza', 150, 3, 's'], ['Arroz con leche', 'taza', 300, 7, 's'], ['Atole', 'taza', 200, 5, 's'], ['Chocolate caliente', 'taza', 190, 8, 's'], ['Agua de sabor', 'vaso', 100, 0, 's'], ['Café negro', 'taza', 2, 0, 's'], ['Bebida deportiva', 'botella de 600 ml', 150, 0, 's'],
];
// Carbohidratos, grasa y fibra de cada platillo, en el mismo orden que DISHES. Estimados que cuadran con sus calorías
const DMAC = [[15, 7, 2], [14, 7, 2], [17, 7, 2], [22, 13, 2], [55, 21, 4], [85, 35, 6], [36, 17, 3], [45, 17, 7], [45, 30, 6], [50, 32, 7], [68, 24, 8], [15, 6, 2], [36, 10, 2.5], [40, 26, 2], [48, 17, 4], [24, 18, 1], [60, 7, 3], [18, 28, 4], [40, 12, 2],
  [42, 12, 1], [21, 6.5, .7], [24, 15, 2], [16, 7, .5], [24, 12, 1.5], [36, 0, 0], [13, 0, 0], [25, .3, .5], [9, 4.5, 0], [3, 1.5, 0],
  [29, 10, 5], [25, 11, 4], [30, 15, 4], [36, 22, 4], [26, 28, 5], [15, 18, 1], [14, 15, 1], [14, 24, 3], [40, 6, 1.5], [17, 8, 4], [26, 6, 2], [31, 15, 3], [50, 12, 2], [17, 9.5, 2.5], [18, 18, 2], [45, 25, 8], [19, 4, 1], [34, 0, 0], [50, 8, .5], [36, 4, 1], [26, 6.5, 2], [25, 0, 0], [0, 0, 0], [37, 0, 0]];
const SIZES = { chico: ['Ligera', 300, 15], medio: ['Normal', 550, 25], grande: ['Abundante', 850, 35] };
const ACTS = ['Fútbol', 'Básquetbol', 'Voleibol', 'Pádel', 'Tenis', 'Natación', 'Ciclismo', 'Spinning', 'Correr', 'Caminar', 'Senderismo', 'Baile', 'Yoga', 'Pilates', 'Box', 'Artes marciales', 'CrossFit', 'Escalada', 'Patinaje', 'Cuerda', 'Pesas', 'Escaladora', 'Elíptica', 'Remo'];
// Alimentos solo para registrar (no entran en el menú ni en las recetas). Por 100 g: [nombre, kcal, proteína, carbohidratos, grasa, fibra, grupo, unidades, alergia o tipo, otras palabras]
const MORE = {
  fruta: ['fruta picada mixta', 50, .7, 13, .2, 1.8, 'f', 'taza tazas 150', '', 'coctel ensalada'], pera: ['pera', 57, .4, 15.2, .1, 3.1, 'f', 'pieza piezas 170'], uva: ['uvas', 69, .7, 18.1, .2, .9, 'f', 'taza tazas 150'],
  sandia: ['sandía', 30, .6, 7.6, .2, .4, 'f', 'taza tazas 150'], melon: ['melón', 34, .8, 8.2, .2, .9, 'f', 'taza tazas 160'], pina: ['piña', 50, .5, 13.1, .1, 1.4, 'f', 'taza tazas 165'], kiwi: ['kiwi', 61, 1.1, 14.7, .5, 3, 'f', 'pieza piezas 70'],
  durazno: ['durazno', 39, .9, 9.5, .3, 1.5, 'f', 'pieza piezas 150'], guayaba: ['guayaba', 68, 2.6, 14.3, 1, 5.4, 'f', 'pieza piezas 55'], arandano: ['moras azules o arándanos', 57, .7, 14.5, .3, 2.4, 'f', 'taza tazas 148', '', 'blueberry berries'],
  frambuesa: ['frambuesas', 52, 1.2, 11.9, .7, 6.5, 'f', 'taza tazas 123', '', 'berries'], zarza: ['zarzamoras', 43, 1.4, 9.6, .5, 5.3, 'f', 'taza tazas 144', '', 'moras berries'], mandarina: ['mandarina', 53, .8, 13.3, .3, 1.8, 'f', 'pieza piezas 88'],
  ciruela: ['ciruela', 46, .7, 11.4, .3, 1.4, 'f', 'pieza piezas 66'], toronja: ['toronja', 42, .8, 10.7, .1, 1.6, 'f', 'mitad mitades 123'], tuna: ['tuna (fruta)', 41, .7, 9.6, .5, 3.6, 'f', 'pieza piezas 100'], datil: ['dátil', 277, 1.8, 75, .2, 6.7, 'f', 'pieza piezas 24'], pasa: ['pasitas', 299, 3.3, 79.3, .3, 4.5, 'f', 'cucharada cucharadas 10', '', 'uva pasa'],
  jicama: ['jícama', 38, .7, 8.8, .1, 4.9, 'v', 'taza tazas 120'], betabel: ['betabel', 43, 1.6, 9.6, .2, 2.8, 'v', 'pieza piezas 82', '', 'remolacha'], apio: ['apio', 14, .7, 3, .2, 1.6, 'v', 'vara varas 40'],
  clara: ['clara de huevo', 52, 10.9, .7, .2, 0, 'p', 'pieza piezas 33', 'huevo'], jamon: ['jamón de cerdo', 164, 16.6, 3.6, 8.8, 0, 'p', 'rebanada rebanadas 28', 'carne'], tocino: ['tocino frito', 468, 33.9, 1.7, 35.1, 0, 'p', 'tira tiras 8', 'carne'], chorizo: ['chorizo', 296, 13.6, 3.8, 25.1, 0, 'p', 'pieza piezas 60', 'carne'], salchicha: ['salchicha', 290, 11, 4, 26, 0, 'p', 'pieza piezas 45', 'carne', 'hot dog'],
  yoguren: ['yogur natural entero', 61, 3.5, 4.7, 3.3, 0, 'l', 'taza tazas 245', 'lacteos'], manchego: ['queso tipo manchego', 373, 24.5, .7, 30.3, 0, 'l', 'rebanada rebanadas 28', 'lacteos', 'amarillo chihuahua'], qcrema: ['queso crema', 350, 6.2, 5.5, 34.4, 0, 'l', 'cucharada cucharadas 15', 'lacteos', 'philadelphia'], crema: ['crema', 198, 2.4, 4.6, 19.4, 0, 'l', 'cucharada cucharadas 12', 'lacteos', 'acida'], balmendra: ['bebida de almendra sin azúcar', 15, .5, .6, 1.2, .2, 'l', 'taza tazas 240', 'nueces', 'leche'],
  cereal: ['cereal de maíz', 384, 5.9, 88, .9, 2.7, 'c', 'taza tazas 28', '', 'corn flakes hojuelas'], granola: ['granola', 489, 13.7, 53.9, 24.3, 8.9, 'c', 'cucharada cucharadas 8', 'nueces'], refrito: ['frijoles refritos', 90, 5, 13.6, 2, 3.7, 'c', 'taza tazas 240'], totopo: ['totopos', 497, 6.6, 67, 22, 5, 'c', 'puño puños 28', '', 'nachos'],
  mantequilla: ['mantequilla', 717, .9, .1, 81.1, 0, 'g', 'cucharadita cucharaditas 5', 'lacteos'], mayonesa: ['mayonesa', 680, 1, .6, 74.8, 0, 'g', 'cucharada cucharadas 14', 'huevo'],
  azucar: ['azúcar', 387, 0, 100, 0, 0, 'a', 'cucharadita cucharaditas 4'], miel: ['miel', 304, .3, 82.4, 0, .2, 'a', 'cucharada cucharadas 21'], mermelada: ['mermelada', 278, .4, 68.9, .1, 1.1, 'a', 'cucharada cucharadas 20'], catsup: ['cátsup', 101, 1, 27.4, .1, .3, 'a', 'cucharada cucharadas 17', '', 'ketchup'], coco: ['agua de coco', 19, .7, 3.7, .2, 0, 'a', 'vaso vasos 240'],
};
for (const k in MORE) { const [n, kc, p, c, f, fb, cat, u, al, w] = MORE[k], m = u.match(/^(\S+) (\S+) (\d+)$/); MORE[k] = { n, k: kc, p, c, f, fb, cat, u: [m[1], m[2], +m[3]], al: al || '', w: w || '' }; }
// Medidas caseras de los alimentos del menú; siempre se puede cambiar a gramos
const MEAS = { huevo: 'pieza piezas 50', platano: 'pieza piezas 110', manzana: 'pieza piezas 180', naranja: 'pieza piezas 130', mango: 'pieza piezas 200|taza tazas 165', fresa: 'taza tazas 150|pieza piezas 15', papaya: 'taza tazas 145',
  leche: 'taza tazas 240', entera: 'taza tazas 240', bsoya: 'taza tazas 240', yogur: 'taza tazas 245|cucharada cucharadas 15', panela: 'rebanada rebanadas 30', oaxaca: 'porción porciones 30', requeson: 'cucharada cucharadas 30|taza tazas 225', pavo: 'rebanada rebanadas 25',
  tortilla: 'pieza piezas 30', harina: 'pieza piezas 30', pan: 'rebanada rebanadas 30', bolillo: 'pieza piezas 60', avena: 'cucharada cucharadas 8|taza tazas 80', arroz: 'taza tazas 160', quinoa: 'taza tazas 185', pasta: 'taza tazas 140', pastab: 'taza tazas 140', frijol: 'taza tazas 175', lenteja: 'taza tazas 198', garbanzo: 'taza tazas 164', papa: 'pieza piezas 170', camote: 'pieza piezas 130', elote: 'taza tazas 150', soya: 'taza tazas 50',
  atun: 'lata latas 100', sardina: 'lata latas 120', jitomate: 'pieza piezas 120', cebolla: 'pieza piezas 110', zanahoria: 'pieza piezas 60', pepino: 'pieza piezas 200', pimiento: 'pieza piezas 120', chayote: 'pieza piezas 200', calabacita: 'taza tazas 125', nopal: 'taza tazas 150', espinaca: 'taza tazas 30', lechuga: 'taza tazas 40', brocoli: 'taza tazas 90', champi: 'taza tazas 70', ejote: 'taza tazas 125', col: 'taza tazas 90',
  aguacate: 'mitad mitades 70', aceite: 'cucharadita cucharaditas 5|cucharada cucharadas 14', cacahuate: 'cucharada cucharadas 16', almendra: 'puño puños 30|pieza piezas 1.2', nuez: 'puño puños 30', pepita: 'cucharada cucharadas 10', chia: 'cucharada cucharadas 12' };
const FWORDS = { huevo: 'blanquillo estrellado revuelto cocido', pollo: 'pechuga', res: 'carne bistec', cerdo: 'carne puerco', molida: 'carne res', tilapia: 'pescado mojarra', atun: 'pescado', panela: 'fresco', jitomate: 'tomate', platano: 'banana', cacahuate: 'mantequilla maní', leche: 'descremada', bolillo: 'pan telera', pan: 'caja tostado', champi: 'hongos', bsoya: 'leche', avena: 'oats' };
const CATS = [['f', 'Fruta'], ['p', 'Huevo, carne y pescado'], ['l', 'Lácteos'], ['c', 'Pan, tortilla y cereales'], ['v', 'Verdura'], ['g', 'Grasas y semillas'], ['a', 'Azúcar y salsas'], ['d', 'Platillos'], ['s', 'Antojos y bebidas']];
const catOf = v => { if (v[0] === '#') return +v.slice(1) < 19 || +v.slice(1) >= 29 && DISHES[+v.slice(1)][4] !== 's' ? 'd' : 's'; if (MORE[v]) return MORE[v].cat; return FRUIT.includes(v) ? 'f' : { 'Proteínas': 'p', 'Lácteos y alternativas': 'l', 'Leguminosas y cereales': 'c', 'Frutas y verduras': 'v', 'Grasas saludables': 'g' }[F[v].g]; };
const PLUR = { pieza: 'piezas', plato: 'platos', vaso: 'vasos', taza: 'tazas', lata: 'latas', medida: 'medidas', rebanada: 'rebanadas', bola: 'bolas' };
const units = v => v[0] === '*' ? [['porción', 'porciones', 1]] : v[0] === '#' ? (u => [[u, PLUR[u] || `× ${u}`, 1]])(DISHES[+v.slice(1)][1])
  : [...(MEAS[v] ? MEAS[v].split('|').map(x => { const a = x.split(' '); return [a[0], a[1], +a[2]]; }) : MORE[v] ? [MORE[v].u] : [['porción', 'porciones', BASE[v] || 100]]), ['g', 'g', 1]];
const base = v => '*#'.includes(v[0]) ? 1 : F[v] ? BASE[v] || 100 : 100; // q siempre es un múltiplo de esto
const foodName = x => x.v[0] === '*' ? x.n : cap1(x.v[0] === '#' ? DISHES[+x.v.slice(1)][0] : (F[x.v] || MORE[x.v]).n);
const unitOf = x => { const U = units(x.v); if (x.u != null && U[x.u]) return x.u; const n = x.q * base(x.v) / U[0][2] * 4; return U.length < 2 || Math.abs(n - Math.round(n)) < .02 ? 0 : U.length - 1; };
const count = x => Math.round(x.q * base(x.v) / units(x.v)[unitOf(x)][2] * 100) / 100;
const stepOf = x => { const u = units(x.v)[unitOf(x)]; return u[0] === 'g' ? 10 : x.v === 'huevo' || x.v === 'clara' || u[2] < 20 && !'*#'.includes(x.v[0]) ? 1 : .5; };
const setCount = (x, n) => { x.u = unitOf(x); x.q = n * units(x.v)[x.u][2] / base(x.v); };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ALLV = () => [...Object.keys(F), ...Object.keys(MORE), ...DISHES.map((_, i) => '#' + i)];
function findFood(q, mine = []) {
  const w = plain(q).split(/[^a-z0-9ñ]+/).filter(x => x && !['de', 'con', 'y', 'el', 'la', 'un', 'una', 'dos', 'en'].includes(x) && !/^\d+$/.test(x)).map(x => x.length > 4 ? x.replace(/e?s$/, '') : x.length > 3 ? x.replace(/s$/, '') : x);
  if (!w.length) return [];
  const catw = { f: 'fruta', v: 'verdura', l: 'lacteo' }, score = (n, extra) => { const N = plain(n), a = N.split(/[^a-z0-9ñ]+/), b = plain(extra).split(' '); let s = 0; for (const x of w) { if (a[0].startsWith(x)) s += 0; else if (a.some(y => y.startsWith(x))) s += 1; else if (b.some(y => y.startsWith(x))) s += 2; else return null; } return s + N.length / 200; };
  const of = v => score(foodName({ v }), v[0] === '#' ? '' : `${FWORDS[v] || MORE[v]?.w || ''} ${catw[catOf(v)] || ''}`);
  return [...mine.map(m => ({ m, s: score(m.n, '') })), ...ALLV().map(v => ({ v, s: of(v) }))].filter(x => x.s != null).sort((a, b) => a.s + (a.v?.[0] === '#' ? .3 : 0) - b.s - (b.v?.[0] === '#' ? .3 : 0));
}
const foodSum = items => items.reduce((a, x) => {
  const { v, q } = x, g = q * base(v) / 100, f = F[v] || MORE[v], d = v[0] === '#' && DISHES[+v.slice(1)];
  if (v[0] === '*') { for (const m of ['k', 'p', 'c', 'f', 'fb']) a[m] += (+x[m] || 0) * q; }
  else if (d) { const m = DMAC[+v.slice(1)]; a.k += d[2] * q; a.p += d[3] * q; a.c += m[0] * q; a.f += m[1] * q; a.fb += m[2] * q; }
  else if (f) { a.k += f.k * g; a.p += f.p * g; for (const m of ['c', 'f', 'fb']) a[m] += f[m] * g; }
  return a;
}, { k: 0, p: 0, c: 0, f: 0, fb: 0 });

const has3 = x => ['c', 'f', 'fb'].every(m => x[m] != null && x[m] !== '');
// Lo que trae una comida guardada; part: falta algún dato
const macOf = x => {
  if (x.mode === 'ing' && x.items?.length) { const z = foodSum(x.items); return { k: x.k ?? z.k, p: x.p ?? z.p, c: z.c, f: z.f, fb: z.fb, part: x.items.some(i => i.v[0] === '*' && !has3(i)) }; }
  return { k: x.k, p: x.p, c: x.c ?? null, f: x.f ?? null, fb: x.fb ?? null, part: !has3(x) };
};
// Ideas para completar el día: [alimento, singular, plural, máximo]. Sin plural se dice con su medida ("1 taza de arroz")
const IDEAS = {
  p: [['yogur', 'yogur griego', '', 1], ['atun', 'atún', '', 1], ['pollo', 'pollo', '', 1], ['huevo', 'huevo', 'huevos', 3], ['requeson', 'requesón', '', 4], ['tofu', 'tofu', '', 1], ['bsoya', 'bebida de soya', '', 1], ['lenteja', 'lentejas', '', 1]],
  c: [['papa', 'papa', 'papas'], ['arroz', 'arroz', '', 1], ['platano', 'plátano', 'plátanos'], ['camote', 'camote', 'camotes'], ['tortilla', 'tortilla', 'tortillas', 4], ['elote', 'elote', '', 1], ['avena', 'avena', '', 5], ['pasta', 'pasta', '', 1]],
  f: [['aguacate', 'aguacate', '', 1], ['almendra', 'almendras', '', 1], ['nuez', 'nueces', '', 1], ['cacahuate', 'crema de cacahuate'], ['pepita', 'pepitas']],
  fb: [['frijol', 'frijoles', '', 1], ['pera', 'pera', 'peras'], ['guayaba', 'guayaba', 'guayabas', 3], ['lenteja', 'lentejas', '', 1], ['manzana', 'manzana', 'manzanas'], ['frambuesa', 'frambuesas', '', 1], ['chia', 'chía']],
};
const FEM = ['papa', 'tortilla', 'pera', 'guayaba', 'manzana'];
// Dos opciones que ayudan a cubrir g gramos de un nutriente sin pasarse de las calorías que quedan
function ideas(key, g, room, ok, turn = 0) {
  const l = IDEAS[key].map(([v, a, b, max = 2]) => {
    const f = F[v] || MORE[v], u = units(v)[0], per = f[key] * u[2] / 100, n = clamp(Math.round(g / per), 1, max), k = f.k * u[2] * n / 100;
    const text = v === 'aguacate' ? 'medio aguacate' : b ? `${n === 1 ? (FEM.includes(v) ? 'una' : 'un') : n} ${n === 1 ? a : b}` : `${n === 1 ? (/a$/.test(u[0]) || u[0] === 'porción' || u[0] === 'mitad' ? 'una' : 'un') : n} ${n === 1 ? u[0] : u[1]} de ${a}`;
    return { v, n, k, add: per * n, text };
  }).filter(x => ok(x.v) && !(key === 'p' && x.v === 'lenteja' && ok('huevo')) && x.k <= room && x.add >= Math.min(g * .25, 8));
  return l.length ? [l[turn % l.length], ...(l.length > 1 ? [l[(turn + 1) % l.length]] : [])] : [];
}

const Photos = (() => {
  const mem = new Map(); let dbp;
  const open = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('plan-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; });
  const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('fotos', mode), r = f(t.objectStore('fotos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    async put(id, url) { await run('readwrite', s => s.put(url, id)); mem.set(id, url); },
    async get(id) { if (!mem.has(id)) mem.set(id, await run('readonly', s => s.get(id)) || null); return mem.get(id); },
    async del(id) { mem.delete(id); await run('readwrite', s => s.delete(id)); },
    async clear() { mem.clear(); await run('readwrite', s => s.clear()); },
    // Reduce la foto para que ocupe poco
    shrink: file => new Promise((ok, no) => {
      const i = new Image(), u = URL.createObjectURL(file);
      i.onerror = () => { URL.revokeObjectURL(u); no(new Error('imagen')); };
      i.onload = () => { const k = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .75)); };
      i.src = u;
    }),
  };
})();
