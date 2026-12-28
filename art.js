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
  // Piezas que comparten varias posturas
  const disc = (x, y, r) => [['plate', cir(x, y, r)], ['iron', cir(x, y, r * .57)], ['plate', cir(x, y, 3)]];
  const bag = (x, y) => [['bagd', cap(x - 7, y - 12, 2.5, x + 7, y - 12, 2.5)], ['bag', `M${x - 15} ${y - 4}q0-9 9-9h12q9 0 9 9v20q0 5-5 5h-20q-5 0-5-5Z`], ['bagd', box(x - 9, y + 5, 18, 10)]];
  const PAD = [['bar', box(14, 116, 94, 8)], ['bar', box(24, 124, 6, 26)], ['bar', box(92, 124, 6, 26)]];
  const CHAIR = [['bar', box(26, 44, 9, 72)], ['bar', box(28, 113, 56, 8)], ['bar', box(50, 121, 8, 29)]];
  const LIE = { h: [24, 100], s: [50, 104], p: [92, 105], nk: [[126, 102], [128, 138], [142, 145]], fk: [[122, 100], [120, 138], [134, 146]] };
  const SIT = { h: [60, 36], s: [54, 63], p: [50, 102], nk: [[88, 104], [88, 140], [103, 146]], fk: [[92, 102], [96, 140], [110, 146]] };
  const SQ = { h: [88, 32], s: [72, 56], p: [48, 96], nk: [[88, 104], [74, 140], [92, 146]], fk: [[95, 101], [84, 140], [102, 146]] };
  const HG = { h: [114, 48], s: [94, 62], p: [50, 74], n: [[96, 88], [96, 112]], f: [[101, 88], [103, 112]], nk: K, fk: K2 };
  const BR = { h: [16, 136], s: [40, 137], p: [78, 112], n: [[60, 142], [86, 146]], f: [[64, 142], [90, 146]], nk: [[108, 102], [110, 138], [125, 146]] };
  const ST = { h: [66, 20], s: [60, 48], p: [58, 90], nk: [[64, 118], [60, 143], [74, 147]], fk: [[52, 118], [44, 142], [58, 147]] };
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
    // Una postura por movimiento, para que el dibujo sea el del ejercicio
    dbbench: side({ ...LIE, n: [[56, 78], [54, 52]], f: [[66, 80], [68, 54]], back: [...PAD, ...db(72, 52)], front: db(52, 50) }),
    bench: side({ ...LIE, n: [[56, 78], [58, 52]], f: [[64, 80], [62, 54]], back: PAD, front: disc(58, 50, 20) }),
    chestpress: side({ ...SIT, n: [[82, 74], [106, 66]], f: [[86, 78], [110, 70]], back: [...CHAIR, ['bar', box(112, 40, 5, 110)]], front: [['iron', cap(108, 56, 3, 108, 78, 3)]] }),
    wallpush: side({ h: [106, 36], s: [92, 60], p: [68, 94], n: [[108, 82], [134, 68]], f: [[112, 78], [134, 62]], nk: [[50, 120], [34, 143], [48, 147]], fk: [[46, 118], [26, 142], [40, 147]], back: [['bar', box(139, 0, 9, 150)]] }),
    closepush: side({ h: [146, 80], s: [124, 92], p: [72, 108], n: [[104, 112], [116, 142]], f: [[108, 112], [122, 142]], nk: [[42, 122], [14, 136], [12, 146]], fk: [[46, 124], [20, 138], [18, 147]] }),
    dbpress: frontal({ el: [[29, 33], [91, 33]], ha: [[33, 8], [87, 8]], front: [...db(32, 6), ...db(88, 6)] }),
    bandpress: frontal({ el: [[29, 33], [91, 33]], ha: [[33, 8], [87, 8]], back: [['band', cap(33, 8, 1.8, 42, 148, 1.8)], ['band', cap(87, 8, 1.8, 78, 148, 1.8)]] }),
    pike: side({ h: [110, 112], s: [98, 90], p: [66, 56], n: [[112, 114], [126, 142]], f: [[118, 112], [134, 142]], nk: [[46, 92], [26, 128], [30, 146]], fk: [[52, 94], [34, 130], [38, 147]] }),
    goblet: side({ ...SQ, n: [[82, 82], [94, 66]], f: [[86, 80], [98, 64]], front: [['bar', box(94, 56, 4, 18)], ['plate', box(88, 48, 16, 8)], ['plate', box(88, 72, 16, 8)]] }),
    airsquat: side({ ...SQ, n: [[98, 64], [124, 62]], f: [[100, 60], [128, 58]] }),
    boxsquat: side({ ...SQ, n: [[98, 64], [124, 62]], f: [[100, 60], [128, 58]], back: [['bar', box(16, 110, 46, 7)], ['bar', box(20, 117, 5, 33)], ['bar', box(53, 117, 5, 33)], ['bar', box(14, 66, 5, 48)]] }),
    bandsquat: side({ ...SQ, n: [[80, 82], [86, 60]], f: [[84, 82], [90, 58]], back: [['band', cap(90, 58, 1.8, 90, 146, 1.8)]], front: [['band', cap(86, 60, 1.8, 80, 146, 1.8)]] }),
    legpress: side({ h: [30, 50], s: [40, 76], p: [62, 112], n: [[52, 100], [72, 116]], f: [[56, 98], [76, 114]], nk: [[94, 92], [124, 78], [128, 64]], fk: [[96, 84], [124, 66], [128, 52]], back: [['bar', cap(20, 64, 5, 48, 124, 5)], ['bar', box(44, 122, 40, 7)], ['bar', box(56, 129, 7, 21)], ['iron', box(130, 38, 10, 60)], ['bar', box(133, 98, 5, 52)]] }),
    rdl: side({ ...HG, front: db(96, 114), back: db(106, 114) }),
    bandrdl: side({ ...HG, back: [['band', cap(103, 112, 1.8, 78, 147, 1.8)]], front: [['band', cap(96, 112, 1.8, 66, 147, 1.8)]] }),
    legcurl: side({ h: [138, 90], s: [114, 100], p: [72, 104], n: [[122, 124], [138, 118]], f: [[126, 124], [142, 118]], nk: [[36, 106], [30, 70], [16, 66]], fk: [[38, 106], [36, 72], [22, 68]], back: [['bar', box(28, 114, 104, 8)], ['bar', box(44, 122, 6, 28)], ['bar', box(110, 122, 6, 28)]], front: [['iron', cir(42, 74, 7)]] }),
    bridge: side({ ...BR, fk: [[114, 100], [118, 138], [132, 146]] }),
    slbridge: side({ ...BR, fk: [[112, 94], [146, 76], [152, 64]] }),
    slcurl: side({ ...BR, p: [78, 120], nk: [[112, 124], [142, 140], [148, 128]], fk: [[116, 126], [148, 141], [154, 129]] }),
    bagrow: side({ h: [114, 48], s: [94, 62], p: [50, 76], n: [[72, 50], [82, 78]], f: [[100, 86], [104, 108]], nk: K, fk: K2, back: [['bar', box(88, 112, 52, 7)], ['bar', box(94, 119, 5, 29)], ['bar', box(129, 119, 5, 29)]], front: bag(82, 96) }),
    barrow: side({ h: [114, 48], s: [94, 62], p: [50, 76], n: [[70, 52], [78, 82]], f: [[76, 52], [84, 82]], nk: K, fk: K2, front: disc(80, 88, 17) }),
    cablerow: side({ h: [60, 40], s: [54, 67], p: [48, 107], n: [[38, 92], [68, 88]], f: [[44, 92], [72, 86]], nk: [[86, 96], [116, 116], [122, 102]], fk: [[88, 92], [118, 110], [124, 96]], back: [['iron', cap(70, 87, 1.4, 146, 87, 1.4)], ['bar', box(144, 40, 7, 110)], ['bar', box(22, 118, 104, 7)], ['bar', box(34, 125, 6, 25)], ['iron', box(126, 88, 6, 37)]] }),
    bandrow: side({ ...ST, n: [[38, 72], [66, 74]], f: [[44, 72], [70, 72]], back: [['band', cap(68, 73, 1.8, 146, 73, 1.8)], ['bar', box(144, 20, 7, 130)]] }),
    pulldown: frontal({ el: [[28, 66], [92, 66]], ha: [[26, 40], [94, 40]], legs: [[42, 114, 44, 144], [78, 114, 76, 144]], back: [['iron', box(59, -12, 2, 50)], ['bar', box(34, 102, 52, 8)], ['bar', box(56, 110, 8, 40)], ['bar', box(8, 37, 104, 5)]] }),
    bandpull: frontal({ el: [[28, 66], [92, 66]], ha: [[30, 40], [90, 40]], back: [['band', cap(60, -10, 1.8, 30, 40, 1.8)], ['band', cap(60, -10, 1.8, 90, 40, 1.8)], ['bar', box(40, -14, 40, 6)]] }),
    pullover: side({ ...LIE, n: [[34, 76], [14, 66]], f: [[38, 74], [18, 62]], back: PAD, front: [['bar', box(11, 58, 4, 18)], ['plate', box(5, 50, 16, 8)], ['plate', box(5, 76, 16, 8)]] }),
    prone: side({ h: [140, 120], s: [116, 130], p: [74, 138], n: [[96, 116], [120, 110]], f: [[104, 114], [128, 108]], nk: [[38, 140], [8, 143], [-4, 147]], fk: [[42, 141], [14, 144], [2, 148]] }),
    bulgarian: side({ h: [77, 18], s: [70, 46], p: [68, 88], n: [[62, 68], [66, 92]], f: [[80, 68], [84, 92]], nk: [[104, 100], [100, 140], [117, 146]], fk: [[56, 124], [24, 110], [12, 106]], back: [['bar', box(0, 114, 38, 7)], ['bar', box(5, 121, 5, 29)], ['bar', box(28, 121, 5, 29)], ...db(84, 94)], front: db(66, 94) }),
    stepup: side({ h: [88, 14], s: [78, 42], p: [68, 82], n: [[60, 62], [70, 82]], f: [[95, 58], [110, 46]], nk: [[100, 86], [97, 120], [111, 124]], fk: [[60, 116], [50, 142], [64, 147]], back: [['bar', box(84, 128, 56, 22)]] }),
    deadbug: side({ h: [24, 132], s: [48, 136], p: [88, 138], n: [[52, 108], [56, 80]], f: [[24, 112], [2, 98]], nk: [[94, 102], [128, 102], [132, 88]], fk: [[122, 126], [152, 116], [156, 102]] }),
    sideplank: side({ h: [134, 84], s: [112, 100], p: [72, 116], n: [[114, 72], [116, 46]], f: [[116, 138], [138, 143]], nk: [[42, 128], [14, 140], [22, 147]], fk: [[42, 132], [14, 143], [22, 149]] }),
    birddog: side({ h: [130, 80], s: [104, 92], p: [62, 100], n: [[132, 96], [156, 88]], f: [[108, 118], [110, 142]], nk: [[26, 98], [-8, 92], [-12, 78]], fk: [[64, 138], [32, 143], [22, 147]] }),
    bagcurl: frontal({ el: [[35, 78], [85, 78]], ha: [[50, 62], [70, 62]], front: bag(60, 72) }),
    kickback: side({ ...HG, n: [[66, 56], [40, 50]], f: [[104, 90], [100, 112]], front: db(38, 50) }),
    bagsquat: side({ ...SQ, n: [[82, 84], [98, 72]], f: [[86, 82], [102, 70]], front: bag(103, 62) }),
    bagrdl: side({ ...HG, front: bag(100, 124) }),
    declinepush: side({ h: [146, 92], s: [124, 100], p: [74, 92], n: [[116, 122], [124, 144]], f: [[128, 122], [134, 144]], nk: [[44, 90], [16, 90], [10, 101]], fk: [[46, 92], [20, 93], [14, 103]], back: [['bar', box(-6, 106, 40, 7)], ['bar', box(-2, 113, 5, 37)], ['bar', box(26, 113, 5, 37)]] }),
    lungebw: side({ h: [77, 18], s: [70, 46], p: [68, 88], n: [[54, 66], [70, 80]], f: [[84, 66], [78, 82]], nk: [[104, 100], [100, 140], [117, 146]], fk: [[58, 128], [28, 134], [22, 146]] }),
    bulgarianbw: side({ h: [77, 18], s: [70, 46], p: [68, 88], n: [[54, 66], [70, 80]], f: [[84, 66], [78, 82]], nk: [[104, 100], [100, 140], [117, 146]], fk: [[56, 124], [24, 110], [12, 106]], back: [['bar', box(0, 114, 38, 7)], ['bar', box(5, 121, 5, 29)], ['bar', box(28, 121, 5, 29)]] }),
    mtclimb: side({ h: [146, 78], s: [124, 90], p: [74, 98], n: [[122, 117], [124, 143]], f: [[132, 117], [134, 143]], nk: [[104, 116], [78, 136], [88, 147]], fk: [[46, 118], [18, 136], [14, 147]] }),
    wallsit: side({ h: [46, 30], s: [44, 58], p: [44, 102], n: [[50, 82], [70, 95]], f: [[56, 80], [76, 95]], nk: [[82, 104], [82, 140], [97, 146]], fk: [[88, 102], [90, 140], [105, 146]], back: [['bar', box(20, 0, 9, 150)]] }),
    slrdl: side({ h: [114, 50], s: [94, 62], p: [54, 72], n: [[98, 88], [100, 112]], f: [[103, 88], [107, 111]], nk: [[62, 108], [56, 142], [73, 147]], fk: [[20, 74], [-12, 72], [-17, 84]] }),
    widepush: side({ h: [146, 100], s: [124, 110], p: [72, 118], n: [[102, 120], [106, 144]], f: [[148, 122], [146, 144]], nk: [[42, 128], [14, 138], [12, 147]], fk: [[46, 130], [20, 140], [18, 148]] }),
    splitsquat: side({ h: [78, 28], s: [70, 56], p: [66, 98], n: [[72, 80], [92, 70]], f: [[78, 78], [97, 68]], nk: [[103, 104], [100, 140], [117, 146]], fk: [[52, 134], [20, 135], [15, 147]] }),
    selfcurl: frontal({ el: [[34, 78], [88, 76]], ha: [[60, 66], [62, 55]] }),
    yraise: side({ h: [140, 120], s: [116, 130], p: [74, 138], n: [[138, 114], [160, 98]], f: [[134, 110], [152, 90]], nk: [[38, 140], [8, 143], [-4, 147]], fk: [[42, 141], [14, 144], [2, 148]] }),
    traise: side({ h: [140, 120], s: [116, 130], p: [74, 138], n: [[113, 109], [108, 86]], f: [[122, 111], [126, 90]], nk: [[38, 140], [8, 143], [-4, 147]], fk: [[42, 141], [14, 144], [2, 148]] }),
    iraise: side({ h: [140, 120], s: [116, 130], p: [74, 138], n: [[92, 114], [68, 106]], f: [[98, 112], [76, 100]], nk: [[38, 140], [8, 143], [-4, 147]], fk: [[42, 141], [14, 144], [2, 148]] }),
    march: side({ h: [66, 14], s: [64, 42], p: [62, 84], n: [[48, 60], [56, 80]], f: [[80, 62], [94, 46]], nk: [[62, 116], [59, 145], [73, 149]], fk: [[93, 82], [89, 112], [103, 116]] }),
    sidestep: frontal({ el: [[32, 70], [88, 70]], ha: [[52, 58], [68, 58]], legs: [[20, 118, 2, 142], [86, 114, 82, 144]] }),
    lateral: frontal({ el: [[18, 52], [102, 52]], ha: [[-7, 50], [127, 50]], front: [...db(-8, 50), ...db(128, 50)] }),
  };
  // Ejercicio: postura. Los que no están aquí usan la de su tipo de movimiento
  const MOVE = { yraise: 'yraise', traise: 'traise', iraise: 'iraise', onebridge: 'slbridge', wallsit: 'wallsit', slrdl: 'slrdl', widepush: 'widepush', splitsquat: 'splitsquat', selfcurl: 'selfcurl', bagsquat: 'bagsquat', bagrdl: 'bagrdl', declinepush: 'declinepush', goblet: 'goblet', legpress: 'legpress', airsquat: 'airsquat', bandsquat: 'bandsquat', boxsquat: 'boxsquat', rdl: 'rdl', legcurl: 'legcurl', bandrdl: 'bandrdl', bridge: 'bridge', slcurl: 'slcurl', bench: 'bench', dbbench: 'dbbench', chestpress: 'chestpress', wallpush: 'wallpush', ohp: 'dbpress', pike: 'pike', bandpress: 'bandpress', cablerow: 'cablerow', barrow: 'barrow', bandrow: 'bandrow', bagrow: 'bagrow', pulldown: 'pulldown', bandpull: 'bandpull', dbpullover: 'pullover', prone: 'prone', bulgarian: 'bulgarian', stepup: 'stepup', slbridge: 'slbridge', deadbug: 'deadbug', sideplank: 'sideplank', birddog: 'birddog', bagcurl: 'bagcurl', triext: 'kickback', closepush: 'closepush', lateral: 'lateral' };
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
    bar: ['#454b66', '#6a7192'], plate: ['#191b4d', '#3a3f8c'], iron: ['#8d94b5', '#c4c9e0'], gold: ['#e39a00', '#ffd84d'], leaf: ['#1f8a48', '#4fbf77'], red: ['#d1331f', '#ff6a52'], yel: ['#f0a800', '#ffd95e'], cup: ['#d5daf0', '#fff'], rim: ['#c3cae6', '#e9ecf8'], corn: ['#e8a526', '#ffd06b'], band: ['#1c9e6b', '#3ed598'], bag: ['#b4371f', '#e8583a'], bagd: ['#5a3420', '#8a5a3a'], bark: ['#5a3420', '#7d4c31'] };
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
    const p = POSE[id], up = id === 'cheer' ? 46 : ['lift', 'pull'].includes(id) ? 18 : 0, s = up > 40 ? .84 : up ? .96 : 1.1, x = ['push', 'plank', 'declinepush', 'mtclimb', 'widepush', 'yraise', 'traise', 'iraise'].includes(id) ? 200 : 222, y = 180 - 152 * s;
    const bars = id === 'climb' ? `<g fill="var(--deep)"><path d="M205 180v-4h72v4ZM281 180v-32h64v32ZM349 180v-74h51v74Z"/></g>` : '';
    const yy = id === 'climb' ? y - 4 : y;
    return svg(400, 180, `<circle cx="296" cy="92" r="82" fill="var(--sun)"/>${bars}${at(x - 56, yy, s, flat(p, 'var(--t1)'))}${at(x - 28, yy, s, flat(p, 'var(--t2)'))}${at(x, yy, s, lit(p))}`, 'scene');
  }
  // Cuadro pequeño para tarjetas y ejercicios
  function tile(id) {
    if (FOOD[id]) return svg(130, 100, `<circle cx="70" cy="56" r="44" fill="var(--sun)"/>${at(2, 17, .9, flat(FOOD[id], 'var(--t2)'))}${at(16, 13, .92, lit(FOOD[id]))}`, 'tile');
    const p = POSE[id], w = ['push', 'plank', 'closepush', 'sideplank', 'prone', 'declinepush', 'mtclimb', 'widepush', 'yraise', 'traise', 'iraise'].includes(id), s = id === 'cheer' ? .5 : w ? .66 : .6, x = w ? 18 : 34, y = 98 - 150 * s;
    return svg(130, 100, `<circle cx="72" cy="52" r="44" fill="var(--sun)"/>${at(x - 17, y, s, flat(p, 'var(--t2)'))}${at(x, y, s, lit(p))}`, 'tile');
  }
  const session = s => s.type === 'C' ? (s.mode === 'caminar' ? 'walk' : s.mode === 'casa' ? 'mtclimb' : 'run') : s.home ? (/Pierna/.test(s.name) ? 'airsquat' : /Jalón/.test(s.name) ? 'traise' : /completo B/.test(s.name) ? 'slrdl' : /completo C/.test(s.name) ? 'lungebw' : 'push') : /Pierna/.test(s.name) ? 'squat' : /Empuje/.test(s.name) ? 'push' : /Jalón/.test(s.name) ? 'pull' : /completo B/.test(s.name) ? 'hinge' : /completo C/.test(s.name) ? 'lunge' : 'lift';
  // El dibujo sigue al platillo
  const FD = COMIDA({ cap, cir, box }); Object.assign(FOOD, FD.food); Object.assign(C, FD.colors);
  const dish = (m, used) => FD.dish(m, FOOD, used);
  return { set who(v) { who = v === 'm' ? 'm' : 'h'; }, scene, tile, session, dish, dishes: FD.ids, all: [...Object.keys(POSE), ...Object.keys(FOOD)], pat: p => BY[p], ex: (e, home) => home && { lunge: 'lungebw', bulgarian: 'bulgarianbw' }[e.id] || MOVE[e.id] || BY[e.pat] };
})();
