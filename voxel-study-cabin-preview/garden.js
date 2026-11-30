import { randomFrom } from './art.js?v=sakura-1';
import { Geometry } from './renderer.js?v=sakura-1';

export const GARDEN = { x1: -25, x2: 25, z1: 6.8, z2: 52 };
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
  const paths = [], walkways = [];

  function block(x, y, z, w, h, d, color, kind = 3, step = false) {
    const volume = solid(x, y, z, w, h, d, color, kind);
    if (step) volume.step = true;
    return volume;
  }

  function turf(x1, x2, z1, z2) {
    const cols = Math.ceil((x2 - x1) / 1.7), rows = Math.ceil((z2 - z1) / 1.7);
    const w = (x2 - x1) / cols, d = (z2 - z1) / rows;
    for (let ix = 0; ix < cols; ix++) for (let iz = 0; iz < rows; iz++) {
      geom.rug(x1 + (ix + .5) * w, 0, z1 + (iz + .5) * d, w, d, tiles.grass,
        pick(['aebe84', 'a3b477', 'b5c991', 'c0c996', 'adb982']));
    }
  }

  turf(-25.25, 25.25, GARDEN.z1 - .05, POND[0].z1);
  turf(-25.25, 25.25, POND.at(-1).z2, GARDEN.z2 + .3);
  for (const { x1, x2, z1, z2 } of POND) {
    turf(-25.25, x1, z1, z2);
    turf(x2, 25.25, z1, z2);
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
    if (!walkable) return;
    return block(x + size * .08, bottom + h / 2, z - d * .06, size * .74, h, d * .76, undefined, 3, true);
  }

  function shore(x1, z1, x2, z2) {
    const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / .88);
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count;
      rock(x1 + (x2 - x1) * t + (noise() - .5) * .23, z1 + (z2 - z1) * t + (noise() - .5) * .24,
        .48 + noise() * .45, .12 + noise() * .17);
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
      const rows = Math.ceil(length / .73);
      const angle = Math.atan2(dx, dz);
      for (let row = 0; row < rows; row++) {
        const t = (row + .5) / rows, x = x0 + dx * t, z = z0 + dz * t;
        paths.push({ x, z, radius: width * .59 });
        walkways.push({ x, z, radius: width * .57 });
        for (const side of [-1, 1]) {
          const shift = width * .249 * side + (noise() - .5) * .11;
          box(x + Math.cos(angle) * shift, .016 + noise() * .005, z - Math.sin(angle) * shift,
            width * (.43 + noise() * .047), .046, length / rows * (.83 + noise() * .09),
            pick(['c4b998', 'b8ae92', 'dbccad', 'c5bfaa', 'b6b5a4']), 3, 0, angle + (noise() - .5) * .13);
        }
      }
    }
  }

  path([[4.4, 7], [4.4, 11.1], [4.9, 13.4], [5.45, 14.6]], 2.15);
  path([[4.35, 12.5], [.3, 14.3], [-.8, 19.4], [.2, 23.9], [2.6, 26.35], [3.54, 26.38]]);
  path([[4.85, 13.65], [5.45, 14.6]], 1.8);
  path([[3.54, 26.38], [3.1, 27], [2.55, 27.85], [2.25, 28.5], [.9, 29.7], [-3.6, 32.4]]);
  path([[3.1, 27], [1.1, 30.1], [-3.6, 32.4], [-11.5, 31.15], [-14.8, 27.1], [-14.9, 18.2], [-8.6, 14.2], [.3, 14.3]]);
  path([[9.75, 26.38], [12.25, 27.65], [11, 29.8]], 2.05);
  path([[5.15, 13.2], [9.6, 12.48], [13.7, 14.45], [15.25, 18.6], [15.08, 23.7], [12.25, 27.83]]);
  path([[-3.6, 32.4], [-.9, 35.7], [3.75, 36.14], [8.25, 34.7]], 1.75);

  function screen(x, z, length, turn = 0) {
    const side = Boolean(turn);
    const rows = Math.ceil(length / 2.1), panel = length / rows;
    const at = (u, y, w, h, d, color, kind = 1) => box(x + (side ? 0 : u), y, z + (side ? -u : 0), w, h, d, color, kind, 0, turn);
    solid(x, .95, z, side ? .39 : length, 1.90, side ? length : .39);
    at(0, .19, length, .38, .45, '77776c', 3);
    at(0, .91, length, 1.14, .22, 'bfb397', 3);
    for (let i = 0; i <= rows; i++) at(-length / 2 + panel * i, .99, .17, 1.75, .36, TIMBER);
    at(0, .52, length, .14, .34, TIMBER);
    at(0, 1.49, length, .13, .35, TIMBER);
    for (let i = 0; i < rows; i++) {
      at(-length / 2 + panel * (i + .5), .97, panel - .15, .06, .25, 'a49c7f');
      at(-length / 2 + panel * (i + .5), 1.76, panel - .02, .22, .65, pick(TILE), 3);
    }
    at(0, 1.91, length, .13, .43, TILE[0], 3);
  }

  screen(0, 38.52, 35);
  for (const x of [-24.7, 24.7]) screen(x, 29.5, 45, Math.PI / 2);
  for (const x of [-12.68, 12.68]) screen(x, 6.93, 9.65);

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
  gate(4.4, 10.91);
  walkways.push({ x: 4.4, z: 10.91, radius: 1.72 });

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
    }
    box(x, 1.49, z - 1.95, 4.5, .12, .12, TIMBER);
    solid(x, 1.36, z, 5.5, 2.72, 4.6);
    light(x, 2.06, z, 4.5, [1.1, .69, .37]);
    path([[8.25, 34.7], [10.6, 36.6], [13.1, 39.6], [15.4, 41.1]], 1.7);
    path([[15.4, 45.7], [15.6, 48.2], [18.2, 49.7], [22.7, 49.3]], 1.7);
  }
  viewingPavilion();

  for (const [x, z, color] of [[-21.9, 18, 'b67554'], [-22.1, 34, '9d6854'], [21.9, 20, 'b57955'], [22, 37, '927054']]) {
    box(x, .18, z, 3.5, .36, 1.08, color, 3);
    box(x, .42, z, 3.18, .15, .8, 'd3c4a2', 3);
    for (const sign of [-1, 1]) box(x + sign * 1.52, .76, z, .22, .62, .2, TIMBER, 1);
    box(x, 1.12, z, 3.67, .19, 1.12, TILE[1], 3);
  }

  for (const [x, z, scale] of [
    [2.75, 8.58, .94], [6.1, 8.64, .94], [2.35, 12.54, 1.12], [6.74, 13.65, 1.15],
    [-3.02, 16.8, .9], [-13.875, 17.48, 1.1], [-3.35, 26.75, .9], [-12.4, 29.91, .92],
    [1.35, 25.1, 1.04], [10.55, 25.95, 1], [13.8, 27.8, 1.15], [8.92, 28.95, .94],
    [-6.26, 32.04, 1], [5.25, 35.37, .91], [14.45, 13.4, .95], [15.82, 23.15, 1]
  ]) stoneLamp(x, z, scale);

  function bridge() {
    const count = 26;
    const length = BRIDGE.x2 - BRIDGE.x1, depth = BRIDGE.z2 - BRIDGE.z1;
    const z = (BRIDGE.z1 + BRIDGE.z2) / 2;
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, x = BRIDGE.x1 + length * t;
      const top = .095 + .72 * Math.sin(Math.PI * t);
      block(x, top - .073, z, length / count + .012, .146, depth, i % 3 ? 'a68a65' : 'c0a07a', 1, true);
      for (const side of [-1, 1]) {
        const zz = z + side * (depth * .5 + .075);
        for (const dy of [.15, .64]) box(x, top + dy, zz, length / count + .045, .105, .105, dy > .4 ? RAIL : TIMBER);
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

  function tree(x, z, scale, blossom = false, distant = false) {
    const wood = ['6e5140', '826149', '62493c'];
    const leaves = blossom ? ['ad657c', 'cf809c', 'e6a1b4', 'eab7c7', 'f5cbd3']
      : ['3e644b', '517452', '638454', '79905a', '92a76c'];
    const p = (dx, y, dz, w, h, d, color) =>
      box(x + dx * scale, y * scale, z + dz * scale, w * scale, h * scale, d * scale, color, 3);
    p(0, 1.1, 0, .30, 2.2, .34, wood[0]);
    p(-.17, 1.74, -.04, .44, .19, .21, wood[1]);
    p(-.36, 2.03, -.04, .2, .61, .2, wood[0]);
    p(.28, 1.56, .06, .58, .16, .2, wood[1]);
    p(.53, 1.88, .06, .18, .64, .18, wood[2]);
    const groups = [[-.78, 2.26, .03, 1.15, .62, 1.03], [.66, 2.20, .20, 1.44, .58, 1.32],
      [.04, 2.68, -.34, 1.64, .91, 1.22], [.62, 2.81, -.38, .94, .68, .83],
      [-.51, 2.85, -.23, .98, .67, .98], [-.25, 2.35, .62, 1.06, .62, .91]];
    for (const [i, [dx, yy, zz, w, h, d]] of groups.entries()) {
      p(dx, yy, zz, w, h, d, leaves[i % 4]);
      if (distant) continue;
      p(dx + .04, yy + h * .53, zz - .07, w * .73, h * .47, d * .62, leaves[3 + i % 2]);
      for (let bits = 0; bits < 3; bits++) {
        p(dx + (noise() - .5) * w, yy + (noise() - .4) * h, zz + (noise() - .5) * d,
          .25 + noise() * .20, .15 + noise() * .23, .24 + noise() * .26, pick(leaves));
      }
    }
    if (distant) return;
    solid(x, 1.1 * scale, z, .36 * scale, 2.2 * scale, .37 * scale);
    shadows.push({ min: [x - 1.08 * scale, 2.12 * scale, z - .75 * scale], max: [x + 1.12 * scale, 2.95 * scale, z + .75 * scale] });
    if (blossom) for (let i = 0; i < 15; i++) {
      const n = .043 + noise() * .062;
      petals.box(x + (noise() - .5) * 4.5, .10 + noise() * 4.6, z + (noise() - .5) * 4.6,
        n, n * .59, n * .78, pick(leaves.slice(2)), 12);
    }
  }

  for (const [x, z, size, pink] of [
    [1.28, 10.4, 1.53, true], [8.63, 10.65, 1.74, true], [-5.53, 13.3, 1.76, true],
    [-10.95, 15.6, 1.43, false], [11.57, 15.9, 1.35, false], [-2.84, 20.44, 1.44, false],
    [15.88, 17.08, 1.66, true], [15.43, 25.99, 1.44, false], [2.65, 24.59, 1.46, true],
    [-12.4, 28.33, 1.77, true], [-6.05, 30.53, 1.59, false], [6.25, 28.04, 1.73, true],
    [15.19, 32.9, 1.75, true], [4.8, 35.9, 1.44, false], [-6.65, 36.62, 1.77, true],
    [-12.43, 35.54, 1.6, false]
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

  for (let i = 0; i < 32; i++) {
    const x = -42 + i * 2.7, z = 56.1 + noise() * 7.2;
    tree(x, z, 1.14 + noise() * 1.53, i % 8 === 3, true);
  }
  for (let i = 0; i < 16; i++) for (const sign of [-1, 1]) {
    tree(sign * (28.5 + noise() * 4.5), 8 + i * 3.2, 1.25 + noise() * 1.13, i % 6 === 2, true);
  }
  box(0, -.35, 60, 100, .55, 13, '849d75', 3);
  for (const sign of [-1, 1]) box(sign * 35.8, -.38, 31, 15, .57, 49, '829970', 3);
  for (const [x, z, w, h, color] of [
    [-35, 72, 30, 11.7, '8b9f9c'], [7, 77, 38, 13.3, '99a8a9'], [39, 67, 28, 11.5, '829995'], [-7, 66, 21, 8.45, '859b92']
  ]) {
    for (let layer = 0; layer < 8; layer++) box(x - layer * w * .015, h * (layer + .5) / 8 - 1.2, z,
      w * (1 - layer * .106), h / 8 + .04, 6.4 - layer * .29, color, 3);
  }
  for (const [x, y, z, w] of [[15, 12, 64, 16], [-28, 11.1, 51, 15], [33, 10.7, 44, 12], [-8, 14.2, 68, 13]]) {
    box(x, y, z, w, .36, 1.68, 'f6e5d3', 0, .24);
    box(x - w * .18, y + .27, z - .2, w * .46, .27, 1.31, 'fff1de', 0, .27);
  }

  function gardenPlant(x, z) {
    const h = .19 + noise() * .49, color = pick(MOSS);
    box(x, h * .5, z, .046, h, .045, color, 3);
    box(x - .07, h * .59, z + .013, .18, .047, .052, color, 3);
    box(x + .08, h * .37, z, .17, .052, .054, color, 3);
    if (noise() > .58) box(x, h * 1.04, z, .12, .11, .118, pick(['e7b8c6', 'dab894', 'ece1b2', 'b091ba', 'b2656d']), 2);
  }
  for (let i = 0; i < 460; i++) {
    const x = -16.82 + noise() * 33.62, z = 7.64 + noise() * 30.35;
    if (inPond(x, z) || inArea(x, z, ZEN) || inArea(x, z, TEA) ||
      paths.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < p.radius ** 2)) continue;
    gardenPlant(x, z);
  }
  for (const [x, z] of [[-.48, 12.66], [7.31, 14.02], [1.89, 17.27], [13.6, 19.21], [-3.88, 24.27],
    [10.7, 27.38], [-10.27, 29.48], [14.34, 30.28], [6.25, 34.5]]) {
    for (let i = 0; i < 10; i++) gardenPlant(x + (noise() - .5) * 1.78, z + (noise() - .5) * 1.64);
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
  const clouds = Array.from({ length: 7 }, (_, index) => {
    const cloud = new Geometry();
    const x = index * 1.7;
    cloud.box(x, 0, 0, 2.5, .48, 1.45, 'f7f1df', 3, .12);
    cloud.box(x - .72, -.03, .12, 1.52, .39, 1.25, 'fff8e7', 3, .12);
    cloud.box(x + .78, -.02, -.12, 1.48, .38, 1.19, 'ede9dc', 3, .1);
    cloud.box(x + .04, .24, -.05, 1.6, .38, 1.24, 'fff8e9', 3, .12);
    return cloud;
  });
  return { birds, koi, petals, clouds, shadows, walkways, bounds: GARDEN };
}
