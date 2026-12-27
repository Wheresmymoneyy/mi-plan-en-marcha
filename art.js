// Ilustraciones: atletas a color con volumen y una estela de siluetas detrás.
const ART = (() => {
  // Extremidad: dos círculos de radio distinto unidos por sus tangentes
  const cap = (x1, y1, r1, x2, y2, r2) => {
    const d = Math.hypot(x2 - x1, y2 - y1) || .01, a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos(clamp((r1 - r2) / d, -1, 1));
    const p = (x, y, r, t) => (x + r * Math.cos(t)).toFixed(1) + ' ' + (y + r * Math.sin(t)).toFixed(1);
    return `M${p(x1, y1, r1, a + b)}A${r1} ${r1} 0 ${b < Math.PI / 2 ? 1 : 0} 1 ${p(x1, y1, r1, a - b)}L${p(x2, y2, r2, a - b)}A${r2} ${r2} 0 ${b > Math.PI / 2 ? 1 : 0} 1 ${p(x2, y2, r2, a + b)}Z`;
  };
  const cir = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // Figura de perfil a partir de sus articulaciones. El tercer valor marca el lado lejano (más oscuro)
  function side({ h, s, p, n, f, nk, fk, back = [], front = [] }) {
    const leg = (k, far) => { const m = mid(p, k[0], .55); return [['skin', cap(...p, 10, ...k[0], 6.8), far], ['skin', cap(...k[0], 7, ...k[1], 4), far], ['shoe', cap(...k[1], 5, ...k[2], 3.6), far], ['short', cap(...p, 11.8, ...m, 10), far]]; };
    const arm = (a, far) => [['skin', cap(...s, 6.4, ...a[0], 5), far], ['skin', cap(...a[0], 5, ...a[1], 3.6), far], ['skin', cir(...a[1], 4.6), far]];
    const ang = Math.atan2(h[1] - s[1], h[0] - s[0]) * 180 / Math.PI + 64, t = `translate(${h}) rotate(${ang.toFixed(0)})`;
    return [...back, ...arm(f, 1), ...leg(fk, 1), ['hair', cap(-8, -5, 6, -27, 3, 2.5), 0, t, 'm'], ['skin', cap(...s, 5.5, ...h, 5)], ['skin', cir(...h, 11)],
      ['hair', 'M-11.500 3A11.500 11.500 0 1 1 8-8.500C2-7-1-3-4 4-6 8-10 8-11.500 3Z', 0, t], ['shirt', cap(...s, 13, ...p, 10.5), 0, '', 'm'], ['shirt', cap(...s, 15, ...p, 11), 0, '', 'h'], ...leg(nk), ...arm(n), ['shirt', cap(...s, 7.8, ...mid(s, n[0], .38), 7)], ...front];
  }
  // Figura de frente
  const legsUp = [[41, 120, 45, 146], [79, 120, 75, 146]];
  function frontal({ el, ha, legs = legsUp, back = [], front = [] }) {
    const L = legs.flatMap(([a, b, c, d], i) => { const x = i ? 68 : 52, m = i ? 1 : -1; return [['skin', cap(x, 95, 10, a, b, 6.8)], ['skin', cap(a, b, 7, c, d, 4.2)], ['shoe', cap(c, d + 2, 5, c + m * 7, d + 5, 4)], ['short', cap(x + m, 94, 11.5, x + (a - x) * .6, 94 + (b - 94) * .6, 9.8)]]; });
    const A = el.flatMap((e, i) => [['skin', cap(i ? 76 : 44, 50, 7, ...e, 5.4)], ['skin', cap(...e, 5.4, ...ha[i], 3.8)], ['skin', cir(...ha[i], 5)]]);
    return [...back, ['hair', cap(60, 26, 10, 74, 44, 5), 0, '', 'm'], ...L, ['shirt', 'M43 45c10-4 24-4 34 0 5 4 3 14 0 24l-3 24H46l-3-24c-3-10-5-20 0-24Z', 0, '', 'm'], ['shirt', 'M39 44c12-5 30-5 42 0 6 5 3 16-1 26l-4 24H44l-4-24c-4-10-7-21-1-26Z', 0, '', 'h'], ...A, ['skin', cap(60, 45, 6, 60, 36, 5.5)], ['skin', cap(60, 28, 10, 60, 32, 9)], ['hair', 'M49 28c-2-14 6-19 13-18 8 0 11 7 9 18-2-5-5-8-9-8-5 0-10 2-13 8Z'], ...front];
  }
  const db = (x, y) => [['bar', box(x - 9, y - 2, 18, 4)], ['plate', box(x - 14, y - 8, 7, 16)], ['plate', box(x + 7, y - 8, 7, 16)]];
  const bell = [['bar', box(-14, 5, 148, 5)], ['plate', box(-8, -14, 9, 43)], ['plate', box(119, -14, 9, 43)], ['iron', box(3, -7, 6, 29)], ['iron', box(111, -7, 6, 29)]];
  const cup = [['gold', 'M42-44h36v14c0 12-7 19-14 21v8h8v6H48v-6h8v-8c-7-2-14-9-14-21Z'], ['gold', 'M42-40h-9c0 14 5 20 13 21l-1-4c-4-1-7-5-7-13h4ZM78-40h9c0 14-5 20-13 21l1-4c4-1 7-5 7-13h-4Z']];
  const K = [[62, 110], [54, 142], [72, 147]], K2 = [[70, 110], [64, 142], [82, 147]];
  const POSE = {
    run: side({ h: [101, 22], s: [88, 49], p: [75, 88], n: [[61, 63], [69, 89]], f: [[107, 66], [126, 47]], nk: [[111, 99], [105, 136], [120, 141]], fk: [[59, 122], [28, 131], [18, 143]] }),
    walk: side({ h: [76, 20], s: [68, 48], p: [66, 90], n: [[56, 68], [66, 88]], f: [[82, 66], [96, 74]], nk: [[82, 114], [86, 142], [100, 145]], fk: [[60, 118], [40, 138], [48, 147]] }),
    squat: side({ h: [88, 32], s: [72, 56], p: [48, 96], n: [[62, 76], [78, 60]], f: [[70, 76], [84, 60]], nk: [[88, 104], [74, 140], [92, 146]], fk: [[95, 101], [84, 140], [102, 146]], back: [['plate', cir(70, 50, 23)], ['iron', cir(70, 50, 15)]], front: [['iron', cir(70, 50, 4)]] }),
    hinge: side({ h: [114, 48], s: [94, 62], p: [50, 74], n: [[96, 88], [96, 112]], f: [[101, 88], [103, 112]], nk: K, fk: K2, back: [['bar', cir(100, 124, 3)]], front: [['plate', cir(98, 124, 21)], ['iron', cir(98, 124, 12)], ['plate', cir(98, 124, 3)]] }),
    push: side({ h: [146, 80], s: [124, 92], p: [72, 108], n: [[116, 116], [124, 142]], f: [[128, 116], [134, 142]], nk: [[42, 122], [14, 136], [12, 146]], fk: [[46, 124], [20, 138], [18, 147]] }),
    plank: side({ h: [146, 94], s: [124, 104], p: [72, 114], n: [[120, 140], [142, 143]], f: [[126, 138], [148, 141]], nk: [[42, 124], [14, 137], [12, 146]], fk: [[46, 126], [20, 138], [18, 147]] }),
    row: side({ h: [114, 48], s: [94, 62], p: [50, 76], n: [[72, 50], [82, 78]], f: [[100, 86], [104, 108]], nk: K, fk: K2, back: [['bar', box(88, 112, 52, 7)], ['bar', box(94, 119, 5, 29)], ['bar', box(129, 119, 5, 29)]], front: db(82, 80) }),
    lunge: side({ h: [77, 18], s: [70, 46], p: [68, 88], n: [[62, 68], [66, 92]], f: [[80, 68], [84, 92]], nk: [[104, 100], [100, 140], [117, 146]], fk: [[58, 128], [28, 134], [22, 146]], back: db(84, 94), front: db(66, 94) }),
    rest: side({ h: [70, 66], s: [57, 90], p: [44, 130], n: [[82, 104], [108, 118]], f: [[86, 101], [113, 114]], nk: [[86, 122], [124, 139], [129, 122]], fk: [[90, 124], [130, 140], [135, 123]] }),
    climb: side({ h: [88, 14], s: [78, 42], p: [68, 82], n: [[60, 62], [70, 82]], f: [[95, 58], [110, 46]], nk: [[100, 86], [97, 120], [111, 124]], fk: [[60, 116], [50, 146], [64, 150]] }),
    lift: frontal({ el: [[29, 33], [91, 33]], ha: [[33, 8], [87, 8]], back: bell }),
    pull: frontal({ el: [[24, 32], [96, 32]], ha: [[28, 8], [92, 8]], legs: [[50, 124, 46, 148], [70, 124, 74, 148]], back: [['bar', box(-14, 5, 148, 5)]] }),
    curl: frontal({ el: [[33, 78], [87, 78]], ha: [[32, 54], [88, 54]], front: [...db(31, 52), ...db(89, 52)] }),
    calf: frontal({ el: [[34, 72], [86, 72]], ha: [[44, 90], [76, 90]], legs: [[51, 122, 52, 142], [69, 122, 68, 142]] }),
    cheer: frontal({ el: [[30, 32], [90, 32]], ha: [[50, 2], [70, 2]], back: cup }),
  };
  const BY = { sq: 'squat', hi: 'hinge', lu: 'lunge', hp: 'push', tr: 'push', vp: 'lift', la: 'curl', hr: 'row', vr: 'pull', bi: 'curl', co: 'plank', ca: 'calf' };
  const plate = [['cup', cir(60, 40, 44)], ['rim', cir(60, 40, 33)]];
  const FOOD = {
    d: [...plate, ['cup', 'M36 38c-4-14 10-22 22-18 12-6 26 4 22 18 4 12-8 20-18 16-12 6-26-2-26-16Z'], ['yel', cir(57, 37, 9)], ['leaf', cap(76, 56, 6, 88, 38, 4)], ['leaf', cap(68, 63, 6, 80, 54, 4)], ['red', cir(38, 60, 7)], ['red', cir(48, 66, 6)]],
    c: [['iron', cap(76, -12, 3, 58, 30, 3)], ['leaf', cir(36, 30, 16)], ['leaf', cir(58, 20, 17)], ['leaf', cir(84, 28, 16)], ['red', cir(43, 26, 10)], ['yel', cir(69, 21, 10)], ['red', cir(89, 31, 8)], ['cup', 'M10 34h100c0 28-18 46-38 46H48C28 80 10 62 10 34Z']],
    n: [['leaf', cir(26, 34, 10)], ['red', cir(42, 24, 9)], ['leaf', cir(60, 24, 10)], ['corn', 'M4 62a38 38 0 0 1 76 0Z'], ['leaf', cir(58, 46, 10)], ['red', cir(74, 36, 9)], ['leaf', cir(92, 38, 10)], ['corn', 'M36 76a40 40 0 0 1 80 0Z']],
    b: [['corn', 'M12 20c0-18 20-20 38-20s38 2 38 20c0 8-5 11-7 13v44H19V33c-2-2-7-5-7-13Z'], ['leaf', cap(34, 34, 8, 62, 28, 6)], ['red', cir(36, 56, 9)], ['cup', box(52, 42, 18, 14)], ['red', cir(58, 66, 7)]],
    v: [['red', cap(74, -14, 3, 60, 40, 3)], ['cup', 'M26 4h64l-9 76c-1 4-3 5-6 5H41c-3 0-5-1-6-5Z'], ['yel', 'M29 24h58l-6 52c0 3-2 4-4 4H39c-2 0-4-1-4-4Z'], ['red', cir(88, 6, 11)]],
    s: [['bark', cap(62, 6, 3, 58, 22, 3)], ['leaf', 'M62 14c6-14 20-14 28-10-4 12-16 18-28 10Z'], ['red', 'M58 24c14-10 38-4 38 20 0 22-16 40-28 40-6 0-6-3-10-3s-4 3-10 3C36 84 20 66 20 44c0-24 24-30 38-20Z']],
  };
  const C = { skin: ['#b9683c', '#d98a59', '#8f4d2b'], shirt: ['#cdd3ee', '#fff', '#cdd3ee'], short: ['#23276b', '#424aa8', '#191b4d'], shoe: ['#e0a90f', '#ffe27a', '#c08e08'], hair: ['#24130f', '#4a2b22', '#24130f'],
    bar: ['#454b66', '#6a7192'], plate: ['#191b4d', '#3a3f8c'], iron: ['#8d94b5', '#c4c9e0'], gold: ['#e39a00', '#ffd84d'], leaf: ['#1f8a48', '#4fbf77'], red: ['#d1331f', '#ff6a52'], yel: ['#f0a800', '#ffd95e'], cup: ['#d5daf0', '#fff'], rim: ['#c3cae6', '#e9ecf8'], corn: ['#e8a526', '#ffd06b'], bark: ['#5a3420', '#7d4c31'] };
  let n = 0;
  const tr = t => t ? ` transform="${t}"` : '';
  // Volumen: se pinta la base y encima la luz desplazada, recortada a la forma
  // Quinto valor: 'h' u 'm' si la pieza es solo de una de las dos figuras
  let who = 'h';
  const mine = parts => parts.filter(p => !p[4] || p[4] === who);
  const lit = parts => mine(parts).map(([k, d, far, t]) => {
    const c = C[k]; if (far) return `<path d="${d}" fill="${c[2] || c[0]}"${tr(t)}/>`;
    const id = 'a' + ++n;
    return `<g${tr(t)}><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c[0]}"/><g clip-path="url(#${id})"><path d="${d}" fill="${c[1]}" transform="translate(-3.500 -2.500)"/></g></g>`;
  }).join('');
  const flat = (parts, col) => `<g fill="${col}">${mine(parts).map(([, d, , t]) => `<path d="${d}"${tr(t)}/>`).join('')}</g>`;
  const at = (x, y, s, k) => `<g transform="translate(${x} ${y}) scale(${s})">${k}</g>`;
  const svg = (w, h, k, c) => `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${k}</svg>`;
  // Escena ancha para los encabezados
  function scene(id) {
    if (FOOD[id]) return svg(400, 180, `<circle cx="290" cy="98" r="86" fill="var(--sun)"/>${at(150, 52, 1.2, flat(FOOD[id], 'var(--t1)'))}${at(186, 48, 1.25, flat(FOOD[id], 'var(--t2)'))}${at(218, 42, 1.32, lit(FOOD[id]))}`, 'scene');
    const p = POSE[id], up = id === 'cheer' ? 46 : ['lift', 'pull'].includes(id) ? 18 : 0, s = up > 40 ? .84 : up ? .96 : 1.1, x = ['push', 'plank'].includes(id) ? 200 : 222, y = 180 - 152 * s;
    const bars = id === 'climb' ? `<g fill="var(--deep)"><path d="M205 180v-4h72v4ZM281 180v-32h64v32ZM349 180v-74h51v74Z"/></g>` : '';
    const yy = id === 'climb' ? y - 4 : y;
    return svg(400, 180, `<circle cx="296" cy="92" r="82" fill="var(--sun)"/>${bars}${at(x - 56, yy, s, flat(p, 'var(--t1)'))}${at(x - 28, yy, s, flat(p, 'var(--t2)'))}${at(x, yy, s, lit(p))}`, 'scene');
  }
  // Cuadro pequeño para tarjetas y ejercicios
  function tile(id) {
    if (FOOD[id]) return svg(130, 100, `<circle cx="70" cy="56" r="44" fill="var(--sun)"/>${at(2, 17, .9, flat(FOOD[id], 'var(--t2)'))}${at(16, 13, .92, lit(FOOD[id]))}`, 'tile');
    const p = POSE[id], w = ['push', 'plank'].includes(id), s = id === 'cheer' ? .5 : w ? .66 : .6, x = w ? 18 : 34, y = 98 - 150 * s;
    return svg(130, 100, `<circle cx="72" cy="52" r="44" fill="var(--sun)"/>${at(x - 17, y, s, flat(p, 'var(--t2)'))}${at(x, y, s, lit(p))}`, 'tile');
  }
  const session = s => s.type === 'C' ? (s.mode === 'caminar' ? 'walk' : 'run') : /Pierna/.test(s.name) ? 'squat' : /Empuje/.test(s.name) ? 'push' : /Jalón/.test(s.name) ? 'pull' : /completo B/.test(s.name) ? 'hinge' : /completo C/.test(s.name) ? 'lunge' : 'lift';
  // El dibujo sigue al platillo
  const dish = m => /tacos|tostadas|quesadilla/i.test(m.name) ? 'n' : /licuado|vaso/i.test(m.name) ? 'v' : /^pan |mollete|sándwich|^torta /i.test(m.name) ? 'b' : /huevo|omelette/i.test(m.name) && !/lenteja/i.test(m.name) ? 'd' : m.slot === 's' && /^(manzana|plátano|fresas|papaya|mango|naranja)/i.test(m.name) ? 's' : 'c';
  return { set who(v) { who = v === 'm' ? 'm' : 'h'; }, scene, tile, session, dish, all: [...Object.keys(POSE), ...Object.keys(FOOD)], pat: p => BY[p] };
})();
