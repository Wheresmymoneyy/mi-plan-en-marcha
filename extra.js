// Registro libre: platillos comunes, actividades y fotos guardadas en el teléfono.
// [nombre, porción, kcal, proteína]. Valores aproximados: cambian mucho según receta y tamaño.
const DISHES = [
  ['Taco al pastor', 'pieza', 160, 9], ['Taco de bistec', 'pieza', 170, 12], ['Taco de canasta', 'pieza', 150, 5], ['Quesadilla de queso', 'pieza', 250, 11], ['Torta de jamón', 'pieza', 500, 22], ['Torta ahogada', 'pieza', 800, 35],
  ['Tamal', 'pieza', 330, 9], ['Pozole', 'plato', 450, 28], ['Enchiladas', '3 piezas', 550, 25], ['Chilaquiles con pollo', 'plato', 600, 28], ['Burrito', 'pieza', 600, 27], ['Tostada de ceviche', 'pieza', 160, 12],
  ['Pizza', 'rebanada', 285, 12], ['Hamburguesa sencilla', 'pieza', 500, 26], ['Papas a la francesa', 'mediana', 365, 4], ['Hot dog', 'pieza', 300, 11], ['Sushi', '8 piezas', 350, 10], ['Ensalada César con pollo', 'plato', 450, 32], ['Sopa instantánea', 'vaso', 300, 7],
  ['Pan dulce', 'pieza', 300, 6], ['Galletas', '3 piezas', 150, 2], ['Papitas', 'bolsa de 45 g', 240, 3], ['Helado', 'bola', 140, 2], ['Chocolate', '40 g', 215, 3],
  ['Refresco', 'lata', 140, 0], ['Cerveza', 'lata', 150, 1], ['Jugo de naranja', 'vaso', 110, 2], ['Café con leche', 'taza', 100, 6], ['Proteína en polvo', 'medida', 120, 24],
];
const SIZES = { chico: ['Ligera', 300, 15], medio: ['Normal', 550, 25], grande: ['Abundante', 850, 35] };
const ACTS = ['Fútbol', 'Básquetbol', 'Voleibol', 'Pádel', 'Tenis', 'Natación', 'Ciclismo', 'Spinning', 'Correr', 'Caminar', 'Senderismo', 'Baile', 'Yoga', 'Pilates', 'Box', 'Artes marciales', 'CrossFit', 'Escalada', 'Patinaje', 'Cuerda', 'Pesas', 'Escaladora', 'Elíptica', 'Remo'];
const foodSum = items => items.reduce((a, { v, q }) => {
  if (v[0] === '#') { const d = DISHES[+v.slice(1)]; if (d) { a.k += d[2] * q; a.p += d[3] * q; } }
  else if (F[v]) { const g = (BASE[v] || 100) * q / 100; a.k += F[v].k * g; a.p += F[v].p * g; }
  return a;
}, { k: 0, p: 0 });
const portion = v => { if (v[0] === '#') return DISHES[+v.slice(1)][1]; const g = BASE[v] || 100, u = F[v].u; return u ? qty(v, g) : g + ' g'; };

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
