import { randomFrom } from './art.js';
import { Geometry } from './renderer.js';

export const GARDEN = { x1: -12, x2: 12, z1: 6.8, z2: 26 };
export const POOL = { x1: 2, x2: 9.4, z1: 13.55, z2: 20.83 };
export const inPool = (x, z) => x > POOL.x1 && x < POOL.x2 && z > POOL.z1 && z < POOL.z2;

export function buildGarden(geom, tiles, solid) {
  const box = (...args) => geom.box(...args);
  const noise = randomFrom(14963);

  function turf(x1, x2, z1, z2) {
    const cols = Math.ceil((x2 - x1) / 1.4), rows = Math.ceil((z2 - z1) / 1.4);
    const w = (x2 - x1) / cols, d = (z2 - z1) / rows;
    const clods = ['c0ce9a', 'b6c891', 'c7d7a0', 'd5dbab', 'c9d695'];
    for (let ix = 0; ix < cols; ix++) for (let iz = 0; iz < rows; iz++) {
      geom.rug(x1 + (ix + .5) * w, 0, z1 + (iz + .5) * d, w, d, tiles.grass, clods[Math.floor(noise() * clods.length)]);
    }
  }
  turf(-12.2, 12.2, GARDEN.z1 - .07, POOL.z1);
  turf(-12.2, POOL.x1, POOL.z1, POOL.z2);
  turf(POOL.x2, 12.2, POOL.z1, POOL.z2);
  turf(-12.2, 12.2, POOL.z2, 26.2);

  const width = POOL.x2 - POOL.x1, depth = POOL.z2 - POOL.z1;
  const px = (POOL.x1 + POOL.x2) / 2, pz = (POOL.z1 + POOL.z2) / 2;
  box(px, -.96, pz, width, .19, depth, 'a4bdb6', 9);
  for (let i = 0; i < 10; i++) {
    for (const x of [POOL.x1, POOL.x2]) {
      box(x, -.46, POOL.z1 + depth * (i + .5) / 10, .23, .92, depth / 10 - .012, '8aa9a6', 3);
      box(x, .022, POOL.z1 + depth * (i + .5) / 10, .46, .086, depth / 10 - .014, 'e0cda7', 3);
    }
    for (const z of [POOL.z1, POOL.z2]) {
      const x = POOL.x1 + width * (i + .5) / 10;
      box(x, -.45, z, width / 10 - .012, .92, .23, 'abc1b6', 3);
      box(x, .023, z, width / 10 - .015, .086, .47, 'ded0ab', 3);
    }
  }
  for (let ix = 0; ix < 6; ix++) for (let iz = 0; iz < 6; iz++) {
    const w = width / 6, d = depth / 6;
    geom.rug(POOL.x1 + (ix + .5) * w, -.165, POOL.z1 + (iz + .5) * d, w, d, tiles.water,
      (ix + iz) % 4 ? '9bdbda' : 'a9e4de', 10);
  }
  for (let step = 0; step < 3; step++) {
    box(POOL.x1 + 1.21, -.064 - step * .121, POOL.z1 + .30 + step * .28, 1.93, .11, .29, 'c2ceb2', 3);
  }
  for (const x of [POOL.x1 + .38, POOL.x1 + 2.02]) {
    box(x, .31, POOL.z1 - .14, .058, .63, .058, 'ddd3bd', 4);
    box(x, .31, POOL.z1 + .40, .058, .61, .058, 'ddd3bd', 4);
    box(x, .633, POOL.z1 + .13, .064, .069, .59, 'ded8c5', 4);
  }

  for (let i = 0; i < 9; i++) {
    const z = 7.15 + i * .66;
    for (const x of [3.70, 4.40, 5.10]) {
      box(x, .013, z, .66, .052, .60, ['bfab87', 'cab894', 'd1bc96'][(i + Math.floor(x)) % 3], 3);
    }
  }

  function fence(x, z, length, angle) {
    const side = Boolean(angle), posts = Math.ceil(length / .69);
    solid(x, .47, z, side ? .30 : length, .94, side ? length : .30);
    for (const y of [.28, .60]) {
      box(x, y, z, length, .085, .115, 'ad8d5d', 1, 0, angle);
    }
    for (let i = 0; i <= posts; i++) {
      const u = (i / posts - .5) * length;
      const xx = x + (side ? 0 : u), zz = z + (side ? -u : 0);
      box(xx, .415, zz, .107, .83, .109, i % 4 ? 'c3a475' : 'ddbd89');
      box(xx, .849, zz, .076, .065, .077, 'e7c896');
    }
  }
  fence(0, 25.85, 24, 0);
  for (const x of [-12, 12]) fence(x, 16.32, 19.06, Math.PI / 2);
  fence(-9.95, 6.92, 4.1, 0);
  fence(9.95, 6.92, 4.1, 0);

  function tree(x, z, scale, blossom = false, near = true) {
    const p = (dx, y, dz, w, h, d, color) =>
      box(x + dx * scale, y * scale, z + dz * scale, w * scale, h * scale, d * scale, color, 3);
    p(0, 1.04, 0, .37, 2.08, .41, '6d583e');
    p(.22, 1.57, 0, .46, .16, .19, '8a6746');
    if (near) solid(x, .9, z, .37 * scale, 1.8 * scale, .41 * scale);
    const crown = [[0, 2.3, 0, 1.76, .84, 1.44], [-.50, 2.71, .04, 1.02, .60, .99],
      [.48, 2.64, -.27, .95, .60, 1.09], [0, 3.03, 0, 1.14, .57, .86],
      [-.13, 2.45, .67, 1.09, .49, .57]];
    const colors = blossom ? ['a95977', 'c77e94', 'e09eb2', 'e5aabd', 'c9809a']
      : ['557e4b', '69934f', '739b55', '86a964', '769d52'];
    crown.forEach(([dx, y, dz, w, h, d], index) => {
      p(dx, y, dz, w, h, d, colors[index]);
      if (!blossom) {
        for (const side of [-1, 1]) {
          geom.panel(x + dx * scale, y * scale, z + (dz + side * (d / 2 + .008)) * scale,
            w * scale, h * scale, tiles.leaves, side < 0 ? Math.PI : 0, 0, 'c2d69c');
        }
      }
    });
    for (const [dx, y, dz, w, h, d, color] of [
      [-.65, 2.46, .38, .47, .37, .58, colors[2]],
      [.69, 2.41, .46, .45, .38, .47, colors[1]],
      [.47, 2.89, .32, .52, .44, .58, colors[3]],
      [-.26, 3.25, -.16, .52, .34, .57, colors[4]]
    ]) p(dx, y, dz, w, h, d, color);
  }
  for (const [x, z, size, pink] of [[-8.3, 10.2, 1.55, true], [-8.9, 19.4, 1.55, false], [-4.2, 23.5, 1.45, true],
    [10.5, 11.3, 1.24, false], [9.7, 23.2, 1.56, true], [1.1, 24.8, 1.08, false]]) tree(x, z, size, pink);
  for (let i = 0; i < 20; i++) {
    const x = -26 + i * 2.85, z = 29 + noise() * 3.5;
    tree(x, z, .8 + noise() * .75, i % 7 === 0, false);
    box(x, -.3, z, 3.8, .68, 6.4, '84ad6f', 3);
  }
  for (const [x, y, z, w] of [[8, 8.2, 32, 7.7], [-18, 9.6, 29, 9.0], [22, 8.9, 19, 5.8], [-8, 10.9, 42, 8.3]]) {
    box(x, y, z, w, .40, 1.71, 'f5efe5', 0, .3);
    box(x - w * .18, y + .31, z - .2, w * .49, .29, 1.38, 'fcf3e6', 0, .31);
  }

  function flower(x, z, tall, variant) {
    box(x, tall / 2, z, .032, tall, .035, '688744', 3);
    box(x + .055, tall * .58, z, .142, .042, .058, '9cb665', 3);
    if (variant < 0) return;
    const petal = ['f3ced8', 'e9ab68', 'c9b5e9', 'e68c81', 'f6ead4'][variant];
    box(x, tall, z, .19, .057, .080, petal, 2);
    box(x, tall, z, .080, .056, .187, petal, 2);
    box(x, tall + .027, z, .055, .021, .055, 'e0b752', 2);
  }
  for (let i = 0; i < 138; i++) {
    const x = -11.7 + noise() * 23.4, z = 8.05 + noise() * 17.35;
    if ((x > 1.45 && x < 10 && z > 12.9 && z < 21.4) || (x > 3.25 && x < 5.5 && z < 14)) continue;
    flower(x, z, .16 + noise() * .34, i % 4 ? i % 5 : -1);
  }
  for (const [x, z, color] of [[2.3, 10.4, 0], [6.8, 11.35, 1], [.93, 14.1, 2], [-4.6, 16.1, 4], [10.5, 21.9, 3]]) {
    for (let i = 0; i < 13; i++) {
      flower(x + (noise() - .5) * 1.88, z + (noise() - .5) * 1.23, .23 + noise() * .35, i % 6 ? color : 4);
    }
  }

  for (const x of [6.4, 7.75]) {
    const z = 22.43;
    box(x, .23, z, .86, .14, 1.68, 'a98c63');
    box(x, .319, z, .76, .084, 1.59, 'f1e0b8', 2);
    for (let row = 0; row < 5; row++) box(x, .367, z - .61 + row * .305, .756, .023, .112, '698d8b', 2);
    for (const side of [-1, 1]) box(x + side * .31, .115, z, .096, .23, 1.46, 'a4875b');
    box(x, .46, z + .53, .74, .27, .38, 'f0deb3', 2);
    solid(x, .33, z, .86, .66, 1.68);
  }

  return [-1, 1].map(wing => {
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
}
