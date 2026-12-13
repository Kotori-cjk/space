import { randomFrom } from './art.js';
import { Geometry } from './renderer.js';

export const GARDEN = { x1: -40, x2: 40, z1: 6.8, z2: 70 };
export const POND_FLOOR = -.66;
export const POND = [
  { x1: 4.0, x2: 10.8, z1: 14.7, z2: 16 },
  { x1: 2.5, x2: 12.8, z1: 16, z2: 17.7 },
  { x1: 1.8, x2: 13.65, z1: 17.7, z2: 21.8 },
  { x1: 2.6, x2: 12.75, z1: 21.8, z2: 23.7 },
  { x1: 3.8, x2: 10.8, z1: 23.7, z2: 25.2 },
  { x1: 4.7, x2: 8.55, z1: 25.2, z2: 27.3 }
];
export const ZEN = { x1: -13.3, x2: -4.5, z1: 18.8, z2: 27.7 };
export const TEA = { x1: 7.7, x2: 14.3, z1: 29.6, z2: 35.15 };
export const BRIDGE = { x1: 3.4, x2: 9.9, z1: 25.6, z2: 27.16 };
export const inArea = (x, z, { x1, x2, z1, z2 }) => x >= x1 && x <= x2 && z >= z1 && z <= z2;
export const inPond = (x, z) => POND.some(band => inArea(x, z, band));
export const POOL = { x1: 1.8, x2: 13.65, z1: 14.7, z2: 27.3 };
export const inPool = inPond;

const STONE = ['817e6c', '929583', 'a2a292', '777e6d', 'aca894'];
const MOSS = ['778b50', '687d4c', '829955', 'a2a460'];
const TIMBER = '70483b', RAIL = 'a44e39', EDGE = 'ce8b5d';
const TILE = ['3e4850', '4a5359', '525d61'];
const WATER = -.115;

export function buildGarden(geom, tiles, solid, light, shadows) {
  const box = (...args) => geom.box(...args);
  const noise = randomFrom(14963);
  const pick = values => values[Math.floor(noise() * values.length)];
  const petals = new Geometry();
  petals.box(0, 0, 0, .13, .025, .09, 'e4a1b5', 2);
  petals.box(.036, .008, .012, .075, .018, .052, 'f3c0cb', 2, 0, .62);
  const paths = [];
  const canopies = [], actions = [], ornaments = [];

  function block(x, y, z, w, h, d, color, kind = 3, step = false) {
    const volume = solid(x, y, z, w, h, d, color, kind);
    if (step) volume.step = true;
    return volume;
  }

  function turf(x1, x2, z1, z2) {
    const w = x2 - x1, d = z2 - z1, x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    geom.rug(x, 0, z, w, d, undefined, '929b7d', 3);
    block(x, -.02, z, w, .04, d, undefined, 3, true);
  }

  turf(GARDEN.x1, GARDEN.x2, GARDEN.z1 - .05, POND[0].z1);
  turf(GARDEN.x1, GARDEN.x2, POND.at(-1).z2, GARDEN.z2 + .3);
  for (const { x1, x2, z1, z2 } of POND) {
    turf(GARDEN.x1, x1, z1, z2);
    turf(x2, GARDEN.x2, z1, z2);
    const w = x2 - x1, d = z2 - z1, cols = Math.ceil(w / 1.35);
    box((x1 + x2) / 2, POND_FLOOR - .08, (z1 + z2) / 2, w, .16, d, '4f796e', 3);
    for (let i = 0; i < cols; i++) {
      geom.rug(x1 + (i + .5) * w / cols, WATER, (z1 + z2) / 2, w / cols, d, tiles.water,
        pick(['739d98', '77aba5', '75a5a4', '81afaa']), 10);
    }
  }

  function rock(x, z, size, top, walkable = false) {
    const bottom = inPond(x, z) ? POND_FLOOR : 0;
    const h = top - bottom, d = size * (.72 + noise() * .22);
    const core = [x, bottom + h * .43, z, size, h * .86, d];
    box(...core, pick(STONE), 3);
    box(x + size * .08, top - h * .26, z - d * .06, size * .74, h * .52, d * .76, pick(STONE), 3);
    box(x - size * .19, top - .039, z + d * .055, size * .34, .068, d * .34, pick(MOSS), 3);
    if (!walkable) {
      block(...core, undefined, 3);
      return;
    }
    return block(x + size * .08, bottom + h / 2, z - d * .06, size * .74, h, d * .76, undefined, 3, true);
  }

  function shore(x1, z1, x2, z2) {
    const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / .88);
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count;
      rock(x1 + (x2 - x1) * t + (noise() - .5) * .23, z1 + (z2 - z1) * t + (noise() - .5) * .24,
        .48 + noise() * .45, .12 + noise() * .17, true);
    }
  }

  POND.forEach((band, index) => {
    const { x1, x2, z1, z2 } = band;
    shore(x1, z1, x1, z2);
    shore(x2, z1, x2, z2);
    const next = POND[index + 1];
    if (!index) shore(6.35, z1, x2, z1);
    shore(next?.x1 ?? x2, z2, x1, z2);
    if (next) shore(x2, z2, next.x2, z2);
  });
  // The near shore has a walk-in shelf and the far side has stepping stones.
  for (const [z, top] of [[14.85, -.17], [15.21, -.35], [15.58, -.53]]) {
    block(5.45, (top + POND_FLOOR) / 2, z, 1.65, top - POND_FLOOR, .37, 'a8a491', 3, true);
  }
  for (const [x, z, size, top] of [
    [2.8, 20.7, 1.21, .13], [4.15, 20.85, 1.46, .32], [5.78, 21.18, 1.42, .47],
    [7.46, 21.62, 1.52, .43], [9.1, 21.9, 1.41, .29], [10.78, 22.28, 1.48, .20],
    [12.2, 22.52, 1.54, .14]
  ]) rock(x, z, size, top, true);

  function path(points, width = 1.85) {
    for (let segment = 1; segment < points.length; segment++) {
      const [x0, z0] = points[segment - 1], [x1, z1] = points[segment];
      const dx = x1 - x0, dz = z1 - z0, length = Math.hypot(dx, dz);
      const rows = Math.max(1, Math.ceil(length / .96));
      const angle = Math.atan2(dx, dz);
      for (let row = 0; row < rows; row++) {
        const t = (row + .5) / rows, x = x0 + dx * t, z = z0 + dz * t;
        paths.push({ x, z, radius: width * .59 });
        const shift = (noise() - .5) * width * .48;
        const stoneWidth = width * (.39 + noise() * .12), stoneDepth = .52 + noise() * .23;
        const rotation = angle + (noise() - .5) * .22;
        const stoneX = x + Math.cos(angle) * shift, stoneZ = z - Math.sin(angle) * shift;
        const stoneColor = pick(['b8ae92', 'c4b998', 'dbccad', 'c5bfaa', 'b6b5a4']);
        box(stoneX, .018, stoneZ, stoneWidth, .052, stoneDepth, stoneColor, 3, 0, rotation);
        block(stoneX, .018, stoneZ, stoneWidth, .052, stoneDepth, undefined, 3, true);
        if (noise() > .70) {
          const edge = (noise() > .5 ? 1 : -1) * width * (.24 + noise() * .16);
          const edgeX = x + Math.cos(angle) * edge, edgeZ = z - Math.sin(angle) * edge;
          const edgeWidth = .20 + noise() * .16, edgeDepth = .17 + noise() * .16;
          const edgeColor = pick(['a6a38f', 'c0b69b', '929785']);
          box(edgeX, .009, edgeZ, edgeWidth, .025, edgeDepth, edgeColor, 3, 0, rotation * .7);
          block(edgeX, .009, edgeZ, edgeWidth, .025, edgeDepth, undefined, 3);
        }
      }
    }
  }

  path([[0, 7], [0, 11.1], [2.7, 13.1], [5.45, 14.6]], 2.15);
  path([[4.35, 12.5], [.3, 14.3], [-.8, 19.4], [.2, 23.9], [2.6, 26.35], [3.54, 26.38]]);
  path([[4.85, 13.65], [5.45, 14.6]], 1.8);
  path([[3.54, 26.38], [3.1, 27], [2.55, 27.85], [2.25, 28.5], [.9, 29.7], [-3.6, 32.4]]);
  path([[3.1, 27], [1.1, 30.1], [-3.6, 32.4], [-11.5, 31.15], [-14.8, 27.1], [-14.9, 18.2], [-8.6, 14.2], [.3, 14.3]]);
  path([[9.75, 26.38], [12.25, 27.65], [11, 29.8]], 2.05);
  path([[5.15, 13.2], [9.6, 12.48], [13.7, 14.45], [15.25, 18.6], [15.08, 23.7], [12.25, 27.83]]);
  path([[-3.6, 32.4], [-.9, 35.7], [3.75, 36.14], [8.25, 34.7]], 1.75);
  path([[22.7, 49.3], [23.6, 52.4], [21.3, 55.5], [17.4, 58.3], [12.9, 60.3], [9.1, 63.5], [8.2, 67.7]], 1.8);
  path([[-11.5, 31.15], [-15.8, 35.2], [-18.7, 39.6], [-20.1, 44.6], [-22.2, 47.5]], 1.65);
  path([[17.4, 58.3], [23.3, 61.1], [28.5, 60.4], [31.3, 57.1]], 1.55);
  path([[12.9, 60.3], [6.7, 58.8], [2.3, 55.5], [.4, 51.6]], 1.6);

  function roof(x, y, z, w, d) {
    for (let course = 0; course < 7; course++) {
      const t = course / 7;
      const width = w * (1 - t * .23), depth = d * (1 - t * .91);
      const level = y + course * .115 + course * course * .012;
      box(x, level, z, width, .175, depth, TILE[0], 3);
      for (const sign of [-1, 1]) {
        const edgeZ = z + sign * (depth * .5 - .045);
        const tilesAcross = Math.ceil(width / .43);
        for (let i = 0; i < tilesAcross; i++) {
          const u = ((i + .5) / tilesAcross - .5) * width, end = Math.pow(Math.abs(2 * u / width), 5);
          box(x + u, level + .065 + end * (.13 - .075 * t), edgeZ, width / tilesAcross - .024, .103, .23, TILE[(i + course) % 3], 3);
        }
      }
    }
    box(x, y + 1.22, z, w * .80, .16, .22, TILE[1], 3);
    for (const side of [-1, 1]) {
      box(x + side * w * .40, y + 1.31, z, .45, .15, .25, TILE[1], 3);
      box(x + side * w * .423, y + 1.44, z, .30, .14, .22, TILE[2], 3);
    }
    const volume = solid(x, y + .17, z, w - .12, .54, d - .12);
    shadows.push(volume);
  }

  function stoneLamp(x, z, scale = 1) {
    const p = (y, w, h, d, color, kind = 3, glow = 0) =>
      box(x, y * scale, z, w * scale, h * scale, d * scale, color, kind, glow);
    p(.09, .76, .18, .72, STONE[0]);
    p(.21, .58, .13, .59, STONE[3]);
    p(.56, .24, .66, .26, STONE[1]);
    p(.88, .57, .14, .57, STONE[0]);
    p(1.13, .45, .37, .46, 'ffd58b', 2, .66);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      box(x + a * .237 * scale, 1.14 * scale, z + b * .237 * scale, .079 * scale, .41 * scale, .085 * scale, STONE[0], 3);
    }
    p(1.38, .73, .14, .69, STONE[3]);
    p(1.50, .48, .12, .46, STONE[1]);
    p(1.63, .20, .16, .20, STONE[0]);
    light(x, 1.16 * scale, z, 3.85 * scale, [1.37, .66, .25]);
    return solid(x, .82 * scale, z, .52 * scale, 1.64 * scale, .53 * scale);
  }

  function gate(x, z) {
    for (const side of [-1, 1]) {
      const post = x + side * 1.49;
      box(post, .15, z, .62, .3, .59, STONE[0], 3);
      const volume = block(post, 1.55, z, .32, 2.65, .43, RAIL, 1);
      shadows.push(volume);
      box(post, 2.81, z, .69, .22, .54, TIMBER);
      box(post, .39, z, .39, .13, .49, TIMBER);
    }
    box(x, 2.91, z, 3.91, .25, .43, RAIL);
    box(x, 3.06, z, 4.32, .15, .61, TIMBER);
    roof(x, 3.23, z, 4.92, 1.87);
  }
  gate(0, 10.91);

  function stream() {
    const flow = new Geometry();
    for (let i = 0; i < 42; i++) {
      const t = i / 42, z = 36.2 + t * 13.6;
      const center = -7.8 + Math.sin(t * 8.4) * 2.6;
      const width = 1.05 + Math.sin(t * 11.7) * .19;
      for (const side of [-1, 1]) {
        const x = center + side * (width * .5 + .29);
        rock(x, z, .62 + noise() * .38, .13 + noise() * .08);
      }
      const x = center + Math.sin(t * 19) * .11;
      flow.rug(x, -.055, z, width, .34, tiles.water, pick(['83b6b2', '93c2bc', 'a2c8c0']), 10);
    }
    geom.vertices.push(...flow.vertices);
    const falls = new Geometry();
    falls.rug(-7.7, -.27, 36.35, 1.28, .64, tiles.water, 'b4d3cb', 10);
    geom.vertices.push(...falls.vertices);
    for (const y of [-.30, -.20, -.10]) box(-7.7, y, 36.52, 1.42, .08, .56, y === -.1 ? 'aac5b8' : '7a9b8b', 3);
    for (const [x, z] of [[-10.5, 37.7], [-5.2, 40.1], [-10.1, 44.7], [-5.4, 49.2]]) {
      const size = .45 + noise() * .27;
      box(x, .035, z, size, .07, size * .86, pick(['a9a58c', 'bab39b', '8e9987']), 3);
    }
  }
  stream();

  function viewingPavilion() {
    const x = 15.4, z = 43.3;
    block(x, .14, z, 5.7, .28, 4.8, '92785d', 1, true);
    for (const dx of [-2.45, 2.45]) for (const dz of [-1.95, 1.95]) {
      block(x + dx, 1.3, z + dz, .22, 2.6, .22, TIMBER, 1);
      box(x + dx, .48, z + dz, .34, .12, .34, '88735a', 3);
    }
    for (let row = 0; row < 4; row++) {
      box(x, 2.63 + row * .17, z, 6.1 - row * .38, .22, 5.3 - row * .55, TILE[row % 3], 3);
    }
    for (const dx of [-2.15, 2.15]) {
      box(x + dx, 1.56, z - 1.95, .10, 1.35, .10, RAIL);
      box(x + dx, 1.56, z + 1.95, .10, 1.35, .10, RAIL);
      box(x + dx, 2.18, z, .12, .12, 3.9, TIMBER);
      block(x + dx, 1.56, z, .16, 1.35, 4.02, undefined, 3);
    }
    box(x, 1.49, z - 1.95, 4.5, .12, .12, TIMBER);
    block(x, 1.49, z - 1.95, 4.5, .16, .16, undefined, 3);
    block(x, .14, z, 5.5, .28, 4.6, '92785d', 1, true);
    light(x, 2.06, z, 4.5, [1.1, .69, .37]);
    path([[8.25, 34.7], [10.6, 36.6], [13.1, 39.6], [15.4, 41.1]], 1.95);
    path([[15.4, 45.7], [15.6, 48.2], [18.2, 49.7], [22.7, 49.3]], 1.95);
  }
  viewingPavilion();

  function waterBasin() {
    const x = -22.15, z = 47.52;
    rock(x, z, 1.16, .84);
    box(x, .70, z, .88, .19, .74, '898c78', 3);
    box(x, .81, z, .64, .045, .52, '608b83', 10);
    box(x - .89, .77, z - .48, 1.12, .15, .16, '788a68', 3, 0, -.28);
    box(x - 1.31, .72, z - .61, .16, .52, .16, '88977a', 3);
    for (const dz of [-.37, .37]) {
      box(x + .74, .34, z + dz, .15, .6, .15, TIMBER, 1);
      box(x + 1.09, .26, z + dz, .74, .13, .22, STONE[0], 3);
    }
    block(x - .1, .42, z - .12, 2.72, .84, 1.58, undefined, 3);
    const rippleRings = [.22, .40, .60].map((radius, ring) => {
      const geometry = new Geometry(), segments = 20;
      for (let i = 0; i < segments; i++) {
        const angle = i * Math.PI * 2 / segments, next = angle + Math.PI * 2 / segments;
        const mid = (angle + next) / 2;
        geometry.box(Math.cos(mid) * radius, 0, Math.sin(mid) * radius,
          radius * Math.PI * 2 / segments * .72, .012, .027,
          ['b4d3c8', '9dc4b8', '81b0a6'][ring], 10, 0, -mid);
      }
      return geometry;
    });
    actions.push({
      gardenAction: 'waterBasin', label: '轻触水钵 · 听水琴窟',
      min: [x - 1.05, .25, z - .83], max: [x + 1.2, 1.45, z + .83]
    });
    const basin = { x, z, rippleRings, pulseUntil: 0 };
    return basin;
  }
  const suikinkutsu = waterBasin();

  function moonViewingDeck() {
    const x = 8.25, z = 65.35;
    block(x, .105, z, 6.4, .21, 4.35, '92775e', 1, true);
    for (let board = 0; board < 18; board++) {
      box(x - 3.1 + (board + .5) * 6.2 / 18, .222, z, 6.2 / 18 - .025, .018, 4.16,
        board % 5 === 0 ? 'b7966b' : 'a88965');
    }
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const px = x + side * 2.85, pz = z + end * 1.81;
        box(px, .64, pz, .18, 1.12, .18, TIMBER, 1);
        box(px, 1.19, pz, .28, .16, .28, EDGE, 3);
      }
      box(x + side * 2.85, .75, z, .15, .10, 3.46, RAIL, 1);
      box(x + side * 2.85, 1.10, z, .15, .10, 3.46, TIMBER, 1);
    }
    for (const dx of [-1.75, 0, 1.75]) {
      box(x + dx, .48, z + 1.34, 1.32, .34, .40, TIMBER, 1);
      box(x + dx, .72, z + 1.34, 1.38, .12, .48, '9e5e4b', 2);
      box(x + dx, .84, z + 1.34, 1.18, .07, .40, 'bf8165', 2);
    }
    box(x, 1.02, z - 1.57, 3.55, .10, .12, TIMBER, 1);
    box(x, 1.18, z - 1.57, .09, .38, .09, '87684c', 3);
    const lantern = new Geometry();
    lantern.box(0, .07, 0, .12, .12, .12, TIMBER, 1);
    lantern.box(0, -.17, 0, .39, .35, .32, 'ffd79e', 2, .68);
    lantern.box(0, -.17, -.17, .29, .26, .035, 'fff1cf', 2, .22);
    for (const y of [0, -.34]) lantern.box(0, y, 0, .52, .055, .43, RAIL, 1);
    lantern.box(0, -.46, 0, .12, .16, .12, TIMBER, 1);
    const chimes = new Geometry();
    chimes.box(0, 0, 0, 1.42, .10, .09, '73856d', 3);
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * .32, length = .36 + (i % 2) * .15;
      chimes.box(dx, -.22 - length * .5, 0, .035, length, .035, '887b68', 3, 0, 0, (i - 1.5) * .035);
      chimes.box(dx, -.23 - length, 0, .13, .05, .09, 'c3a76e', 4, .12);
    }
    ornaments.push({ geometry: lantern, position: [x - 2.86, 2.34, z - 1.57], kind: 'lantern' });
    ornaments.push({ geometry: chimes, position: [x + 2.78, 3.0, z - 1.57], kind: 'chimes' });
    return { x, z, lantern, chimes };
  }
  const moonDeck = moonViewingDeck();

  function moonPool() {
    const x = 25.8, z = 63.1;
    for (const [dx, dz, size, h] of [[0, 0, 2.4, .42], [1.62, -.44, 1.55, .24], [-1.54, .57, 1.38, .3]]) {
      rock(x + dx, z + dz, size, h);
    }
    for (let i = 0; i < 3; i++) {
      box(x + .1, WATER + .02 + i * .001, z + .06, .56 - i * .1, .013, .044,
        ['bfd7ca', 'a1c6b5', '8fb9a9'][i], 10, 0, i * .4);
    }
    for (const [dx, dz] of [[-1.04, -.78], [-.81, .93], [1.22, .74], [1.38, -.65]]) {
      box(x + dx, .19, z + dz, .14, .38, .13, '5b7652', 3, 0, dx * .3);
      box(x + dx + .1, .36, z + dz, .28, .055, .06, '82945d', 3, 0, dx * .26);
    }
  }
  moonPool();

  const sea = new Geometry();
  sea.rug(0, -.19, 0, 1024, 1024, undefined, '527f8e', 11);

  for (const [x, z, color] of [[-21.9, 18, 'b67554'], [-22.1, 34, '9d6854'], [21.9, 20, 'b57955'], [22, 37, '927054']]) {
    box(x, .18, z, 3.5, .36, 1.08, color, 3);
    box(x, .42, z, 3.18, .15, .8, 'd3c4a2', 3);
    for (const sign of [-1, 1]) box(x + sign * 1.52, .76, z, .22, .62, .2, TIMBER, 1);
    box(x, 1.12, z, 3.67, .19, 1.12, TILE[1], 3);
  }

  for (const [x, z, scale] of [
    [2.75, 8.58, .94], [6.1, 8.64, .94], [2.35, 12.54, 1.12], [6.74, 13.65, 1.15],
    [-3.02, 16.8, .9], [-13.875, 17.48, 1.1], [-3.35, 26.75, .9], [-12.4, 29.91, .92],
    [1.35, 25.1, 1.04], [10.55, 25.4, 1], [13.8, 27.8, 1.15], [8.92, 28.95, .94],
    [-6.26, 32.04, 1], [5.25, 35.37, .91], [14.45, 13.4, .95], [15.82, 23.15, 1]
  ]) stoneLamp(x, z, scale);

  function bridge() {
    const count = 26;
    const length = BRIDGE.x2 - BRIDGE.x1, depth = BRIDGE.z2 - BRIDGE.z1;
    const z = (BRIDGE.z1 + BRIDGE.z2) / 2;
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, x = BRIDGE.x1 + length * t;
      const top = .095 + .72 * Math.sin(Math.PI * t);
      block(x, top - .073, z, length / count + .012, .146, depth + .24, i % 3 ? 'a68a65' : 'c0a07a', 1, true);
      for (const side of [-1, 1]) {
        const zz = z + side * (depth * .5 + .075);
        for (const dy of [.15, .64]) block(x, top + dy, zz, length / count + .045, .105, .105, dy > .4 ? RAIL : TIMBER, 1);
        if (!(i % 5)) {
          block(x, top + .39, zz, .14, .84, .13, RAIL, 1);
          box(x, top + .83, zz, .191, .065, .177, EDGE);
        }
      }
    }
    for (const x of [4.24, 8.91]) {
      for (const side of [-1, 1]) box(x, -.19, z + side * .60, .21, 1.02, .22, TIMBER);
      box(x, .28, z, .24, .12, 1.53, TIMBER);
    }
  }
  bridge();

  function perimeterRail(x1, z1, x2, z2) {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const posts = Math.ceil(length / 2.7);
    const dx = (x2 - x1) / posts, dz = (z2 - z1) / posts;
    const horizontal = Math.abs(dx) > Math.abs(dz);
    for (let index = 0; index <= posts; index++) {
      const x = x1 + dx * index, z = z1 + dz * index;
      block(x, .66, z, .16, 1.32, .16, TIMBER, 1);
      box(x, 1.36, z, .24, .12, .24, EDGE, 3);
      if (index === posts) continue;
      const middleX = x + dx / 2, middleZ = z + dz / 2;
      const width = horizontal ? Math.hypot(dx, dz) + .035 : .14;
      const depth = horizontal ? .14 : Math.hypot(dx, dz) + .035;
      block(middleX, .36, middleZ, width, .11, depth, RAIL, 1);
      block(middleX, 1.02, middleZ, width, .11, depth, TIMBER, 1);
    }
  }

  perimeterRail(-39.4, 8.2, -4.1, 8.2);
  perimeterRail(4.1, 8.2, 39.4, 8.2);
  perimeterRail(-39.4, 8.2, -39.4, 69.3);
  perimeterRail(39.4, 8.2, 39.4, 69.3);
  perimeterRail(-39.4, 69.3, 39.4, 69.3);

  function pavilion() {
    const x = (TEA.x1 + TEA.x2) / 2, z = (TEA.z1 + TEA.z2) / 2, w = TEA.x2 - TEA.x1, d = TEA.z2 - TEA.z1;
    block(x, .154, z, w, .308, d, '917357', 1, true);
    for (let board = 0; board < 17; board++) {
      box(TEA.x1 + (board + .5) * w / 17, .308, z, w / 17 - .021, .024, d, board % 4 ? 'a48763' : 'b3926c');
    }
    for (let step = 0; step < 4; step++) {
      const height = .077 * (step + 1), depth = .26 + step * .29;
      block(x, height / 2, TEA.z1 - depth / 2 + .025, 3.15 - step * .25, height, depth,
        step % 2 ? 'a29178' : 'b09e81', 3, true);
    }
    for (const postX of [x - 2.8, x + 2.8]) for (const postZ of [z - 2.2, z, z + 2.2]) {
      box(postX, .382, postZ, .51, .16, .51, STONE[0], 3);
      block(postX, 1.82, postZ, .27, 2.94, .27, TIMBER, 1);
      box(postX, 3.13, postZ, .52, .19, .53, '9f6750');
    }
    const screenZ = z + 2.24;
    block(x, 1.78, screenZ, 5.86, 2.72, .21, 'd6c19b', 2);
    for (const yy of [.66, 1.19, 1.72, 2.25, 2.78, 3.08]) box(x, yy, screenZ - .123, 5.86, yy === 3.08 ? .11 : .049, .081, TIMBER);
    for (let k = -7; k <= 7; k++) box(x + k * .39, 1.86, screenZ - .14, .061, 2.49, .08, TIMBER);
    for (const xx of [x - 2.87, x + 2.87]) {
      box(xx, 3.13, z, .23, .24, 5.13, RAIL);
      block(xx, .65, z + .52, .21, .63, 3.72, undefined);
      for (const yy of [.48, .88]) box(xx, yy, z + .52, .15, .102, 3.72, RAIL);
      for (let i = 0; i < 8; i++) box(xx, .67, z - 1.11 + i * .47, .083, .45, .09, TIMBER);
    }
    box(x, 3.17, z - 2.2, 6.15, .27, .31, RAIL);
    box(x, 3.18, z + 2.2, 6.15, .26, .31, TIMBER);
    roof(x, 3.45, z, 7.6, 6.2);

    for (const dx of [-1.59, 0, 1.59]) {
      box(x + dx, .341, z + .64, 1.56, .058, 2.54, 'b9af75', 2);
      for (const side of [-1, 1]) box(x + dx + side * .745, .374, z + .64, .07, .019, 2.54, '686f4d', 2);
    }
    block(x, .59, z + .55, 1.65, .53, .92, undefined);
    box(x, .79, z + .55, 1.65, .132, .99, '855d44');
    for (const dx of [-.64, .64]) box(x + dx, .545, z + .55, .17, .42, .81, TIMBER);
    for (const dz of [-.91, .91]) {
      box(x, .405, z + .58 + dz, .71, .083, .57, '9d5344', 2);
      box(x, .45, z + .58 + dz, .59, .047, .47, 'b9785c', 2);
    }
    for (const dx of [-.42, .42]) box(x + dx, .884, z + .47, .15, .06, .14, '8eaa87', 4);
    box(x + .04, .923, z + .55, .28, .16, .24, 'aec2a1', 4);
    box(x + .04, 1.02, z + .55, .2, .055, .19, '8fa28a', 4);
    for (const dx of [-1.94, 1.94]) {
      box(x + dx, 2.78, z - 1.57, .035, .44, .035, TIMBER);
      box(x + dx, 2.48, z - 1.57, .39, .39, .39, 'ffd69d', 2, .72);
      for (const y of [2.26, 2.69]) box(x + dx, y, z - 1.57, .48, .102, .46, TIMBER);
      light(x + dx, 2.46, z - 1.57, 5.3, [1.1, .66, .37]);
    }
  }
  pavilion();

  function dryGarden() {
    const x = (ZEN.x1 + ZEN.x2) / 2, z = (ZEN.z1 + ZEN.z2) / 2;
    const w = ZEN.x2 - ZEN.x1, d = ZEN.z2 - ZEN.z1;
    box(x, .007, z, w, .022, d, 'd1c9a5', 11);
    for (const sign of [-1, 1]) {
      box(x + sign * w / 2, .066, z, .22, .17, d + .2, '989688', 3);
      box(x, .066, z + sign * d / 2, w, .17, .22, '989688', 3);
    }
    for (const [xx, zz, size, h] of [[-10.68, 21.84, 1.78, .91], [-9.36, 22.43, 2.08, 1.19],
      [-10.91, 22.83, 1.34, .55], [-6.8, 25.64, 1.48, .77], [-7.67, 25.23, 1.22, .48]]) {
      const volume = rock(xx, zz, size, h, true);
      shadows.push(volume);
      for (let i = 0; i < 6; i++) {
        box(xx + (noise() - .5) * size * 1.82, .038, zz + (noise() - .5) * size, .27 + noise() * .34, .059, .22 + noise() * .39, pick(MOSS), 3);
      }
    }
  }
  dryGarden();

  for (const [x, z, size, h] of [[-4.9, 35.9, 1.79, .33], [-3.18, 35.45, 1.82, .71],
    [-1.28, 34.98, 2.06, 1.13], [.78, 33.95, 2.19, 1.52], [2.96, 32.81, 2.34, 1.96], [4.95, 32.16, 1.56, 1.55]]) {
    shadows.push(rock(x, z, size, h, true));
  }

  const plantedTrunks = [];
  function tree(x, z, scale, blossom = false, distant = false) {
    if (!distant) {
      let best = { x, z, score: -Infinity };
      for (let ring = 0; ring <= 12; ring++) for (let spoke = 0; spoke < (ring ? 20 : 1); spoke++) {
        const radius = ring * .19, angle = spoke * Math.PI / 10 + (ring % 2) * .08;
        const tx = x + Math.cos(angle) * radius, tz = z + Math.sin(angle) * radius;
        if (tx < GARDEN.x1 + 1.2 || tx > GARDEN.x2 - 1.2 || tz < GARDEN.z1 + 1.2 || tz > GARDEN.z2 - 1.2 || inPond(tx, tz)) continue;
        const pathClearance = Math.min(...paths.map(route => Math.hypot(tx - route.x, tz - route.z) - route.radius - .24 * scale));
        const treeClearance = Math.min(Infinity, ...plantedTrunks.map(other => Math.hypot(tx - other.x, tz - other.z) - other.radius - .38 * scale));
        const score = Math.min(pathClearance, treeClearance) - radius * .035;
        if (score > best.score) best = { x: tx, z: tz, score };
      }
      x = best.x;
      z = best.z;
      plantedTrunks.push({ x, z, radius: .30 * scale });
    }
    const foliage = distant ? geom : new Geometry();
    const center = distant ? [x, 0, z] : [0, 0, 0];
    const wood = ['6e5140', '826149', '62493c'];
    const leaves = blossom ? ['ad657c', 'cf809c', 'e6a1b4', 'eab7c7', 'f5cbd3']
      : ['3e644b', '517452', '638454', '79905a', '92a76c'];
    const p = (dx, y, dz, w, h, d, color) =>
      foliage.box(center[0] + dx * scale, y * scale, center[2] + dz * scale,
        w * scale, h * scale, d * scale, color, 3);
    if (distant) {
      p(0, 1.1, 0, .30, 2.2, .34, wood[0]);
      p(-.17, 1.74, -.04, .44, .19, .21, wood[1]);
      p(-.36, 2.03, -.04, .2, .61, .2, wood[0]);
      p(.28, 1.56, .06, .58, .16, .2, wood[1]);
      p(.53, 1.88, .06, .18, .64, .18, wood[2]);
    } else {
      box(x, 1.1 * scale, z, .30 * scale, 2.2 * scale, .34 * scale, wood[0], 3);
      box(x - .17 * scale, 1.74 * scale, z - .04 * scale, .44 * scale, .19 * scale, .21 * scale, wood[1], 3);
      box(x - .36 * scale, 2.03 * scale, z - .04 * scale, .20 * scale, .61 * scale, .20 * scale, wood[0], 3);
      box(x + .28 * scale, 1.56 * scale, z + .06 * scale, .58 * scale, .16 * scale, .20 * scale, wood[1], 3);
      box(x + .53 * scale, 1.88 * scale, z + .06 * scale, .18 * scale, .64 * scale, .18 * scale, wood[2], 3);
    }
    const groups = [[-.80, 2.24, .05, .95, .72, .91], [.73, 2.18, .27, 1.04, .69, 1.02],
      [.04, 2.68, -.38, 1.18, .78, 1.06], [.69, 2.88, -.25, .76, .68, .80],
      [-.58, 2.91, -.23, .82, .72, .86], [-.31, 2.30, .68, .91, .66, .80],
      [-1.02, 2.64, -.42, .69, .59, .76], [.96, 2.58, -.32, .73, .63, .78]];
    for (const [i, [dx, yy, zz, w, h, d]] of groups.entries()) {
      if (distant) p(dx, yy, zz, w, h, d, leaves[i % 4]);
      else foliage.box(dx * scale, yy * scale, zz * scale, w * scale, h * scale, d * scale, leaves[i % 4], 3);
      if (distant) continue;
      for (let bits = 0; bits < 3; bits++) {
        foliage.box((dx + (noise() - .5) * w * .72) * scale, (yy + (noise() - .4) * h * .55) * scale,
          (zz + (noise() - .5) * d * .72) * scale, (.20 + noise() * .18) * scale,
          (.16 + noise() * .20) * scale, (.20 + noise() * .18) * scale, pick(leaves), 3);
      }
    }
    if (distant) return;
    canopies.push({ geometry: foliage, x, z, scale, phase: noise() * Math.PI * 2 });
    solid(x, 1.1 * scale, z, .36 * scale, 2.2 * scale, .37 * scale);
    shadows.push({ min: [x - 1.08 * scale, 2.12 * scale, z - .75 * scale], max: [x + 1.12 * scale, 2.95 * scale, z + .75 * scale] });
  }

  for (const [x, z, size, pink] of [
    [1.28, 10.4, 1.53, true], [8.63, 10.65, 1.74, true], [-5.53, 13.3, 1.76, true],
    [-10.95, 15.6, 1.43, false], [11.57, 15.9, 1.35, false], [-2.84, 20.44, 1.44, false],
    [15.88, 17.08, 1.66, true], [15.43, 25.99, 1.44, false], [2.65, 24.59, 1.46, true],
    [-12.4, 28.33, 1.77, true], [-6.05, 30.53, 1.59, false], [6.25, 28.04, 1.73, true],
    [15.19, 32.9, 1.75, true], [4.8, 35.9, 1.44, false], [-6.65, 36.62, 1.77, true],
    [-12.43, 35.54, 1.6, false], [-26.4, 36.8, 1.65, false], [-29.2, 44.7, 1.78, true],
    [-27.3, 53.2, 1.83, false], [-30.7, 62.3, 1.68, true], [-25.9, 66.2, 1.88, false],
    [-17.2, 64.4, 1.7, true], [-11.7, 68.1, 1.56, false], [-2.1, 64.8, 1.86, false],
    [0.4, 68.1, 1.61, true], [18.3, 68, 1.76, false], [27.2, 68.2, 1.85, true],
    [33.2, 63.4, 1.63, false], [32.7, 53.6, 1.88, true], [31.1, 43.8, 1.69, false],
    [27.3, 37.2, 1.65, false], [-35.1, 25, 1.52, false], [35.3, 24.7, 1.53, true],
    [-35.2, 49.8, 1.81, true], [35.4, 58.4, 1.84, false]
  ]) tree(x, z, size, pink);

  function bamboo(x, z, density) {
    for (let i = 0; i < density; i++) {
      const xx = x + (noise() - .5) * 3.21, zz = z + (noise() - .5) * 3.15;
      const h = 2.35 + noise() * 2.58, stem = .067 + noise() * .076;
      box(xx, h / 2, zz, stem, h, stem, pick(['687b42', '869150', '9da763']), 3);
      for (let y = .37; y < h; y += .57) box(xx, y, zz, stem + .026, .051, stem + .027, 'b7b97c', 3);
      for (let k = 0; k < 3; k++) {
        const flip = k % 2 ? -1 : 1, y = h - .2 - k * .53;
        box(xx + flip * .25, y, zz, .57, .05, .28, pick(['5a7644', '759252', '91a25f']), 3, 0, flip * .46);
        box(xx + flip * .43, y + .12, zz - .13, .34, .047, .23, '8da45c', 3, 0, -flip * .52);
      }
    }
  }
  bamboo(-15.41, 32.76, 18);
  bamboo(-15.61, 13.28, 16);
  bamboo(-10.33, 36.72, 17);
  bamboo(15.73, 36.01, 17);

  const blockingPlants = [];
  function gardenPlant(x, z) {
    const type = noise(), green = pick(['536e49', '627d50', '748955', '82965d', '647653']);
    if (type < .34) {
      const blades = 4 + Math.floor(noise() * 4);
      for (let blade = 0; blade < blades; blade++) {
        const angle = noise() * Math.PI * 2, height = .22 + noise() * .40;
        box(x + Math.cos(angle) * .08, height * .5, z + Math.sin(angle) * .08,
          .055, height, .07, pick(MOSS), 3, 0, angle);
      }
    } else if (type < .57) {
      for (let leaf = 0; leaf < 5; leaf++) {
        const angle = leaf * Math.PI * .4 + noise() * .34, reach = .19 + noise() * .13;
        box(x + Math.cos(angle) * reach * .42, .13 + noise() * .1, z + Math.sin(angle) * reach * .42,
          .13, .065, reach, pick(MOSS), 3, 0, angle);
      }
    } else if (type < .88) {
      const height = .47 + noise() * .42, bloom = pick(['d995aa', 'e2b47b', 'e7d7a0', 'b7a4cf', 'bf6f7c', 'f0c9c4']);
      box(x, height * .46, z, .055, height, .055, green, 3);
      box(x - .10, height * .57, z + .025, .22, .065, .072, green, 3, 0, -.4);
      box(x + .10, height * .38, z - .015, .21, .063, .069, green, 3, 0, .36);
      const bloomSize = .14 + noise() * .10;
      for (let petal = 0; petal < 5; petal++) {
        const angle = petal * Math.PI * .4;
        box(x + Math.cos(angle) * bloomSize * .42, height, z + Math.sin(angle) * bloomSize * .42,
          bloomSize * .67, .072, bloomSize * .58, bloom, 2, 0, angle);
      }
      box(x, height + .047, z, .066, .05, .066, 'e8c878', 4);
    } else {
      for (let leaf = 0; leaf < 6; leaf++) {
        const angle = leaf * Math.PI / 3 + noise() * .2, reach = .28 + noise() * .18;
        const height = .32 + noise() * .45;
        box(x + Math.cos(angle) * reach * .42, height, z + Math.sin(angle) * reach * .42,
          reach, .26 + noise() * .10, reach * .84, pick(MOSS), 3);
      }
      solid(x, .34, z, .56, .68, .56);
      blockingPlants.push({ x, z });
    }
  }
  function clearPlantSite(x, z, spacing = .76) {
    return !inPond(x, z) && !inArea(x, z, ZEN) && !inArea(x, z, TEA) &&
      !(Math.abs(x - moonDeck.x) < 4.3 && Math.abs(z - moonDeck.z) < 3.3) &&
      !(Math.abs(x - suikinkutsu.x) < 2.1 && Math.abs(z - suikinkutsu.z) < 1.8) &&
      !plantedTrunks.some(tree => (x - tree.x) ** 2 + (z - tree.z) ** 2 < (tree.radius + 1.1) ** 2) &&
      !paths.some(route => (x - route.x) ** 2 + (z - route.z) ** 2 < route.radius ** 2) &&
      !blockingPlants.some(plant => (x - plant.x) ** 2 + (z - plant.z) ** 2 < spacing ** 2);
  }
  const plantBeds = [
    [-34, 12, 4.5, 3.1, 70], [-25, 17, 4.2, 3.7, 68], [-32, 29, 4.5, 4.2, 78],
    [-20, 12, 3.5, 3.2, 48], [-19, 34, 4.0, 3.4, 66], [19, 11, 4.8, 3.2, 65],
    [28, 16, 5.8, 4.2, 78], [31, 27, 5.0, 4.6, 72], [23, 35, 4.3, 3.5, 62],
    [-25, 42, 4.8, 3.8, 70], [-32, 56, 4.6, 6.2, 100], [-20, 57, 4.2, 4.6, 72],
    [-3, 52, 4.0, 5.8, 74], [33, 47, 4.8, 5.6, 86], [29, 62, 5.3, 4.8, 82],
    [-8, 66, 3.8, 3.2, 50]
  ];
  for (const [cx, cz, rx, rz, count] of plantBeds) for (let i = 0; i < count; i++) {
    const angle = noise() * Math.PI * 2, radius = Math.sqrt(noise());
    const x = cx + Math.cos(angle) * radius * rx, z = cz + Math.sin(angle) * radius * rz;
    if (!clearPlantSite(x, z)) continue;
    gardenPlant(x, z);
  }
  for (const [x, z] of [[-.48, 12.66], [7.31, 14.02], [1.89, 17.27], [13.6, 19.21], [-3.88, 24.27],
    [10.7, 27.38], [-10.27, 29.48], [14.34, 30.28], [6.25, 34.5]]) {
    let planted = 0;
    for (let attempt = 0; attempt < 42 && planted < 9; attempt++) {
      const px = x + (noise() - .5) * 1.25, pz = z + (noise() - .5) * 1.20;
      if (!clearPlantSite(px, pz, .82)) continue;
      gardenPlant(px, pz);
      planted++;
    }
  }
  for (const [x, z] of [[10.42, 16.75], [12.12, 18.65], [11.68, 23.17], [5.93, 24.22], [2.93, 18.75], [7.9, 15.4]]) {
    box(x, WATER + .021, z, .54, .031, .49, '6b7951', 3, 0, noise() * 2);
    box(x + .039, WATER + .041, z - .044, .28, .036, .26, '8a995c', 3);
    if (noise() > .32) {
      box(x + .02, WATER + .08, z, .21, .083, .15, 'dfa99c', 2);
      box(x + .05, WATER + .134, z, .1, .045, .089, 'f2cca2', 2);
    }
  }

  const birds = [-1, 1].map(wing => {
    const bird = new Geometry();
    bird.box(0, 0, 0, .24, .11, .18, '786753', 2);
    bird.box(0, .046, .12, .112, .088, .105, 'ebdcba', 2);
    bird.box(0, .048, .191, .049, .036, .064, 'dfac61', 2);
    bird.box(0, -.015, -.13, .115, .027, .14, 'aa8869', 2);
    for (const side of [-1, 1]) {
      bird.box(side * .22, wing * .064, -.009, .25, .049, .141, 'a78965', 2);
      bird.box(side * .367, wing * .126, -.035, .111, .038, .092, 'c2a57a', 2);
    }
    return bird;
  });
  const koi = ['cf754b', 'e1a06e', 'b65d46'].map(color => [-1, 1].map(tail => {
    const fish = new Geometry();
    fish.box(0, .016, .03, .22, .09, .44, 'e3c5ad', 2);
    fish.box(.016, .059, .13, .199, .034, .165, color, 2);
    fish.box(-.047, .057, -.085, .123, .029, .13, color, 2);
    fish.box(0, .018, .25, .15, .064, .13, 'dfbba0', 2);
    fish.box(tail * .041, .019, -.25, .16, .037, .21, color, 2, 0, tail * .43);
    for (const side of [-1, 1]) fish.box(side * .115, .037, .16, .031, .033, .04, '48453c', 4);
    return fish;
  }));
  const butterflies = ['d9a8c4', 'e5c985', 'a9c4a1'].map(color => {
    const insect = new Geometry();
    insect.box(0, 0, 0, .035, .035, .15, '594c48', 2);
    for (const side of [-1, 1]) {
      insect.box(side * .09, .025, .015, .16, .025, .12, color, 2, .18);
      insect.box(side * .075, -.018, -.07, .13, .022, .095, color, 2, .12);
    }
    return insect;
  });
  const dragonfly = new Geometry();
  dragonfly.box(0, 0, 0, .035, .035, .37, 'a47b49', 2);
  dragonfly.box(0, .025, .13, .09, .08, .085, 'd0bd78', 4, .2);
  for (const side of [-1, 1]) {
    dragonfly.box(side * .13, .035, -.01, .24, .018, .12, 'b9d9cc', 2, .2, side * .1);
    dragonfly.box(side * .11, .015, -.12, .2, .018, .1, 'd0e5d8', 2, .16, -side * .1);
  }
  const frog = new Geometry();
  frog.box(0, .09, 0, .26, .15, .34, '668b58', 2);
  frog.box(0, .17, .07, .22, .10, .19, '779d62', 2);
  for (const side of [-1, 1]) {
    frog.box(side * .09, .245, .12, .075, .085, .075, '8ca96b', 2);
    frog.box(side * .09, .263, .15, .035, .04, .035, 'e9d7a0', 4);
    frog.box(side * .09, .267, .168, .017, .024, .018, '343b31', 4);
    frog.box(side * .15, .045, -.08, .16, .065, .13, '54774d', 2, 0, side * .34);
    frog.box(side * .16, .033, .17, .12, .05, .14, '54774d', 2, 0, -side * .24);
  }
  const frogs = [[1.18, 19.25], [14.25, 22.35], [5.6, 27.7]];
  const fireflies = Array.from({ length: 12 }, (_, index) => {
    const light = new Geometry();
    light.box(0, 0, 0, .07, .07, .07, 'd9f0a2', 2, .75);
    return { geometry: light, phase: index * 1.71, x: -31 + (index * 17 % 63), z: 39 + (index * 11 % 28) };
  });
  const clouds = Array.from({ length: 7 }, (_, index) => {
    const cloud = new Geometry();
    const x = index * 1.7;
    cloud.box(x, 0, 0, 1.68, .48, 1.25, 'fbf8ef', 3, .16);
    cloud.box(x - .92, .015, .06, 1.05, .45, 1.11, 'fffaf0', 3, .17);
    cloud.box(x + .87, .01, -.08, 1.12, .43, 1.07, 'f4f1e9', 3, .15);
    cloud.box(x - .40, .28, -.04, 1.05, .43, .99, 'fffdf6', 3, .18);
    cloud.box(x + .47, .22, .06, .88, .38, .91, 'fbf8f0', 3, .17);
    cloud.box(x - .12, -.20, .02, 1.22, .20, .88, 'e9edf0', 3, .08);
    return cloud;
  });
  return { birds, koi, butterflies, dragonfly, frog, frogPositions: frogs, fireflies, petals, clouds, canopies, ornaments, actions,
    shadows, bounds: GARDEN, sea, suikinkutsu, moonDeck };
}
