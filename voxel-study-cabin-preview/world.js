import { BOOK_COVERS, randomFrom } from './art.js';
import { buildGarden } from './garden.js';
import { CABIN_FINISH, Geometry, LIGHT_KIND } from './renderer.js';

export const ENTRY = -6.05;
export const DOOR_WIDTH = 1.78;
export const LOBBY = { x1: -8, x2: 8, z1: ENTRY, z2: 6.8 };
export const HALL = { half: 1.94, back: -27.32 };
const BEDROOM_DEPTH = 5.96, BEDROOM_HALF = 2.40;
export function roomArea(room) {
  const outer = room.side * (HALL.half + BEDROOM_DEPTH), inner = room.side * HALL.half;
  return { x1: Math.min(inner, outer), x2: Math.max(inner, outer), z1: room.z - BEDROOM_HALF, z2: room.z + BEDROOM_HALF };
}
export const SPAWN = { x: 0, z: 6.14, yaw: 0, pitch: -.065 };
const DOOR_HEIGHT = 2.72, EAVE = 5.55, STUDY_CEILING = 4.85;
const WOOD = { dark: '3c241c', shade: '583220', chestnut: '75492d', edge: 'a97543', gold: 'af8952' };
const HALF_TURN = Math.PI;

export function bounds(x, y, z, w, h, d) {
  return { min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] };
}

export function buildWorld(rooms, projects, tiles) {
  const geom = new Geometry(), hit = [], actions = [], doors = [], lights = [], shadows = [], flames = new Geometry();
  const rng = randomFrom(4891);
  function box(x, y, z, w, h, d, color, kind = 1, emission = 0, angle = 0, roll = 0) {
    const finish = kind === 1 ? CABIN_FINISH.joinery : kind === 2 ? CABIN_FINISH.cloth : kind;
    geom.box(x, y, z, w, h, d, color, finish, emission, angle, roll);
  }

  function solid(x, y, z, w, h, d, color, kind = 1) {
    const volume = bounds(x, y, z, w, h, d);
    hit.push(volume);
    if (color) geom.box(x, y, z, w, h, d, color, kind);
    return volume;
  }

  function floor(x, z, w, d, color, kind) {
    solid(x, -.10, z, w, .20, d, color, kind === 5 ? CABIN_FINISH.floor : kind).step = true;
  }

  function light(x, y, z, radius, color, kind = LIGHT_KIND.point) {
    const source = { position: [x, y, z], radius, color, kind };
    lights.push(source);
    return source;
  }

  function sign(x, y, z, w, h, name, back = false) {
    box(x, y, z, w + .1, h + .08, .09, WOOD.dark);
    geom.panel(x, y, z + (back ? -.05 : .05), w, h, tiles[name], back ? HALF_TURN : 0, .32);
  }

  function plaque(x, y, z, w, h, name, angle) {
    geom.box(x, y, z, w + .10, h + .08, .08, WOOD.dark, 1, 0, angle);
    geom.panel(x + Math.sin(angle) * .045, y, z + Math.cos(angle) * .045, w, h, tiles[name], angle, .34);
  }

  function wallX(left, right, z, color, height = EAVE) {
    const w = right - left, x = (left + right) / 2;
    solid(x, height / 2, z, w, height, .22, color, CABIN_FINISH.boards);
    for (const [y, h] of [[.18, .31], [1.11, .095], [height - .17, .28]]) {
      box(x, y, z, w, h, .29, y < .4 ? WOOD.shade : WOOD.dark);
    }
  }

  function wallZ(front, back, x, color, height = EAVE) {
    const d = front - back, z = (front + back) / 2;
    solid(x, height / 2, z, .22, height, d, color, CABIN_FINISH.boards);
    for (const [y, h] of [[.18, .31], [1.11, .095], [height - .17, .28]]) {
      box(x, y, z, .29, h, d, y < .4 ? WOOD.shade : WOOD.dark);
    }
  }

  function lintel(x, z, w, d, clearance, ceiling, color) {
    solid(x, (clearance + ceiling) / 2, z, w, ceiling - clearance, d, color, CABIN_FINISH.boards);
  }

  // Furniture is assembled on a local grid. A quarter turn places it on a side wall.
  function fixture(x, y, z, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const position = (dx, dy, dz) => [x + c * dx + s * dz, y + dy, z - s * dx + c * dz];
    return {
      position,
      piece(dx, dy, dz, w, h, d, color, kind = 1, emit = 0, roll = 0) {
        box(...position(dx, dy, dz), w, h, d, color, kind, emit, angle, roll);
      },
      spine(dx, dy, dz, w, h, tile) {
        geom.panel(...position(dx, dy, dz), w, h, tile, angle);
      },
      page(dx, dy, dz, w, d, rise, tile) {
        const len = Math.hypot(w, rise);
        geom.quad(position(dx - w / 2, dy - rise / 2, dz + d / 2), [c * w, rise, -s * w], [-s * d, 0, -c * d],
          [-c * rise / len, w / len, s * rise / len], 'ffffff', 7, 0, tile);
      },
      hit(dx, dy, dz, w, h, d, shade = false) {
        const volume = solid(...position(dx, dy, dz),
          Math.abs(c) * w + Math.abs(s) * d, h, Math.abs(s) * w + Math.abs(c) * d);
        if (shade) shadows.push(volume);
        return volume;
      }
    };
  }

  function books(f, x, y, z, amount, factor = 1) {
    for (let i = 0; i < amount; i++) {
      const w = (.48 + rng() * .2) * factor, d = (.36 + rng() * .17) * factor;
      const offset = (rng() - .5) * .19;
      const color = BOOK_COVERS[Math.floor(rng() * BOOK_COVERS.length)];
      const dy = y + i * .108 * factor;
      f.piece(x + offset, dy + .014, z, w, .026 * factor, d, color, 2);
      f.piece(x + offset, dy + .054 * factor, z, w - .04, .058 * factor, d - .032, 'dbbb8b', 6);
      f.piece(x + offset, dy + .092 * factor, z, w, .026 * factor, d, color, 2);
      f.piece(x + offset, dy + .052 * factor, z - d / 2 + .02, w, .093 * factor, .04, color, 2);
      if (i === amount - 1) {
        for (const side of [-1, 1]) {
          f.piece(x + offset + side * (w / 2 - .045), dy + .107 * factor, z, .007, .004, d - .07, 'c69a60', 4);
          f.piece(x + offset, dy + .107 * factor, z + side * (d / 2 - .036), w - .084, .004, .007, 'c69a60', 4);
        }
      }
      f.hit(x + offset, dy + .0525 * factor, z, w, .105 * factor, d).step = true;
    }
  }

  function openBook(f, x, y, z) {
    for (const side of [-1, 1]) {
      f.piece(x + side * .17, y, z, .35, .04, .44, '803b32', 2);
      f.piece(x + side * .165, y + .033, z, .32, .04, .39, 'ead19c', 6);
      f.page(x + side * .165, y + .066, z, .32, .39, side * .021, tiles[side < 0 ? 'page0' : 'page1']);
    }
    f.piece(x + .012, y + .059, z + .048, .018, .008, .37, '823b32', 2);
    f.hit(x, y + .029, z, .69, .098, .44).step = true;
  }

  function shelf(x, z, w, rows, angle = 0) {
    const f = fixture(x, 0, z, angle), h = rows * .78 + .4;
    const p = f.piece;
    p(0, h / 2, -.244, w, h, .12, '3b271e');
    p(0, .135, 0, w + .13, .18, .62, WOOD.shade);
    p(0, h - .02, 0, w + .16, .18, .68, WOOD.edge);
    p(0, h + .07, -.025, w + .06, .09, .53, WOOD.chestnut);
    for (const side of [-1, 1]) {
      p(side * (w / 2 - .058), h / 2, .016, .132, h, .60, WOOD.chestnut);
      p(side * (w / 2 - .055), h / 2, .327, .043, h - .24, .023, WOOD.edge);
    }
    for (let row = 0; row < rows; row++) {
      const y = .25 + row * .78;
      p(0, y, 0, w, .104, .62, WOOD.chestnut);
      p(0, y + .027, .323, w, .028, .034, WOOD.edge);
      let at = -w / 2 + .16;
      while (at < w / 2 - .20) {
        const bookW = Math.min(.105 + rng() * .111, w / 2 - .14 - at);
        const bookH = .30 + rng() * .31;
        const depth = .30 + rng() * .14;
        const edition = Math.floor(rng() * BOOK_COVERS.length), color = BOOK_COVERS[edition];
        const z = .042 + rng() * .044;
        p(at + bookW / 2, y + .055 + bookH / 2, z, bookW, bookH, depth, color, 2);
        p(at + bookW / 2, y + .058 + bookH, z - .014, bookW * .75, .013, depth * .77, 'ceb08a', 6);
        f.spine(at + bookW / 2, y + .055 + bookH / 2, z + depth / 2 + .0015, bookW * .98, bookH * .99, tiles['binding' + edition]);
        at += bookW + .021 + (rng() > .82 ? .09 : 0);
      }
    }
    f.hit(0, (h + .115) / 2, 0, w + .16, h + .115, .68);
  }

  function table(x, z, w, d, y, angle = 0, shade = false) {
    const f = fixture(x, 0, z, angle), p = f.piece;
    p(0, y, 0, w, .14, d, WOOD.chestnut);
    p(0, y + .08, 0, w + .035, .036, d + .035, WOOD.edge);
    p(0, y + .071, d / 2 + .013, w - .10, .020, .015, WOOD.gold, 4);
    p(0, y - .125, 0, w - .14, .16, d - .15, WOOD.shade);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const xx = sx * (w / 2 - .14), zz = sz * (d / 2 - .13);
      p(xx, (y - .1) / 2, zz, .144, y - .1, .144, WOOD.shade);
      p(xx, .20, zz, .172, .047, .172, WOOD.chestnut);
      p(xx, .036, zz, .182, .072, .182, WOOD.dark);
    }
    const top = y + .098;
    const body = f.hit(0, top / 2, 0, w + .035, top, d + .035);
    if (shade) shadows.push({ min: [body.min[0], y - .07, body.min[2]], max: body.max });
    return f;
  }

  function seat(x, z, w, angle, cloth, trim, cushions = false) {
    const f = fixture(x, 0, z, angle), wide = w > 2, depth = wide ? 1.16 : 1;
    const rise = 1.12;
    const p = (x, y, z, w, h, d, color, kind, emission, roll) =>
      f.piece(x, y * rise, z * depth, w, h * rise, d * depth, color, kind, emission, roll);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      p(sx * (w / 2 - .17), .11, sz * .38, .15, .22, .16, WOOD.dark);
    }
    p(0, .29, 0, w, .28, 1.00, WOOD.shade);
    p(0, .197, .507, w - .10, .044, .028, WOOD.edge);
    p(0, .46, .05, w - .29, .24, .84, trim, 2);
    p(0, .85, -.40, w, wide ? 1.11 : .95, .32, trim, 2);
    p(0, wide ? 1.45 : 1.336, -.413, w, .12, .32, cloth, 2);
    const count = Math.max(1, Math.round(w / .86));
    for (let i = 0; i < count; i++) {
      const cw = (w - .38) / count;
      const xx = (i - (count - 1) / 2) * cw;
      p(xx, .62, .084, cw - .026, .20, .77, cloth, 2);
      p(xx, .998, -.196, cw - .034, .65, .23, cloth, 2);
      p(xx, .55, .478, cw - .035, .022, .02, trim, 2);
      p(xx, .697, .463, cw - .054, .017, .021, trim, 2);
      p(xx, 1.292, -.079, cw - .063, .018, .022, trim, 2);
      p(xx, 1.12, -.566, cw - .035, .54, .026, cloth, 2);
      p(xx, .83, -.570, cw - .044, .025, .020, trim, 2);
      for (const y of [.86, 1.07]) {
        for (const side of [-1, 1]) p(xx + side * cw * .23, y, -.072, .034, .036, .023, trim, 2);
      }
    }
    for (const side of [-1, 1]) {
      const xx = side * (w / 2 - (wide ? .173 : .105));
      p(xx, .58, .025, wide ? .35 : .21, .50, 1.02, trim, 2);
      p(xx, .849, .025, wide ? .395 : .255, .14, 1.00, cloth, 2);
      p(xx, .754, .543, wide ? .322 : .193, .052, .033, WOOD.edge, 4);
    }
    if (!wide) {
      p(-.19, .95, .04, .37, .39, .17, 'ae8c63', 2, 0, .18);
      p(-.19, .95, .125, .34, .36, .045, 'c6aa85', 2, 0, .18);
      p(.18, .89, .13, .30, .30, .15, '763338', 2, 0, -.24);
      p(.18, .89, .206, .27, .27, .037, 'a45552', 2, 0, -.24);
    }
    if (cushions) {
      p(-w * .29, .93, .037, .37, .40, .19, 'd3a363', 2);
      p(-w * .29, .93, .140, .24, .22, .031, 'd9b17b', 2);
      p(w * .29, .84, -.041, .32, .30, .14, '8a9b67', 2);
      p(w * .29, .84, .035, .19, .19, .024, 'a6a777', 2);
      p(w * .44, .934, .19, .31, .035, .62, 'd1ab76', 2);
      p(w * .44, .797, .515, .31, .26, .045, 'c7a26c', 2);
      p(w * .44, .73, .543, .31, .041, .013, '8b654b', 2);
      p(0, .388, .511, w - .32, .044, .021, 'b66b54', 2);
      for (let i = -10; i <= 10; i++) p(i * .125, .36, .521, .026, .028, .021, WOOD.gold, 4);
    }
    const base = f.hit(0, .36 * rise, 0, w, .72 * rise, depth, wide);
    const backHeight = (wide ? 1.51 : 1.396) * rise;
    const back = f.hit(0, backHeight / 2, -.41 * depth, w, backHeight, .35 * depth);
    const pieces = [base, back];
    for (const side of [-1, 1]) {
      pieces.push(f.hit(side * (w / 2 - (wide ? .173 : .105)), .46 * rise, .025 * depth,
        wide ? .395 : .255, .92 * rise, 1.02 * depth));
    }
    return {
      min: base.min.map((_, axis) => Math.min(...pieces.map(piece => piece.min[axis]))),
      max: base.max.map((_, axis) => Math.max(...pieces.map(piece => piece.max[axis])))
    };
  }

  function deskChair(x, z, cloth, destination, angle = HALF_TURN) {
    const f = fixture(x, 0, z, angle), p = f.piece;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      p(sx * .265, .228, sz * .238, .099, .456, .099, WOOD.shade);
    }
    p(0, .469, 0, .70, .12, .62, WOOD.chestnut);
    p(0, .546, .02, .61, .10, .54, cloth, 2);
    for (const side of [-1, 1]) {
      p(side * .321, .92, -.255, .088, .93, .092, WOOD.edge);
      p(side * .263, .614, -.253, .055, .17, .063, WOOD.chestnut);
    }
    p(0, 1.006, -.25, .62, .58, .096, WOOD.edge);
    p(0, 1.003, -.248, .50, .469, .131, cloth, 2);
    p(0, 1.322, -.25, .67, .075, .11, WOOD.chestnut);
    p(0, 1.385, -.25, .40, .058, .095, WOOD.edge);
    for (const side of [-1, 1]) for (const y of [.822, 1.177]) {
      p(side * .213, y, -.172, .039, .039, .018, 'c39a5c', 4);
    }
    const cushion = f.hit(0, .298, 0, .70, .596, .64);
    f.hit(0, .715, -.254, .72, 1.43, .13);
    const volume = { min: cushion.min, max: [cushion.max[0], 1.43, cushion.max[2]] };
    actions.push({
      seat: { x, z, yaw: HALF_TURN - angle, pitch: -.29, height: 1.41 },
      view: destination.id, label: '坐下 · ' + destination.name, ...volume
    });
  }

  function lamp(x, y, z, scale = 1) {
    const f = fixture(x, y, z), p = f.piece;
    const part = (dx, dy, dz, w, h, d, color, kind, emit) =>
      p(dx * scale, dy * scale, dz * scale, w * scale, h * scale, d * scale, color, kind, emit);
    part(0, .038, 0, .40, .076, .38, WOOD.dark);
    part(0, .091, 0, .34, .033, .32, WOOD.edge);
    part(0, .29, 0, .145, .38, .145, WOOD.chestnut);
    part(0, .48, 0, .19, .045, .19, 'b88e50', 4);
    const sides = 8, bottom = .37 * scale, top = .205 * scale, height = .45 * scale;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI / 4, b = a + Math.PI / 4, mid = (a + b) / 2;
      const nx = Math.sin(mid), nz = Math.cos(mid);
      const inset = (top - bottom) * Math.cos(Math.PI / sides);
      const slope = Math.hypot(height, inset);
      geom.quad([x + Math.sin(a) * bottom, y + .53 * scale, z + Math.cos(a) * bottom],
        [(Math.sin(b) - Math.sin(a)) * bottom, 0, (Math.cos(b) - Math.cos(a)) * bottom], [nx * inset, height, nz * inset],
        [nx * height / slope, -inset / slope, nz * height / slope], 'ffda88', CABIN_FINISH.lampshade, 0, null, top / bottom);
    }
    part(0, .558, 0, .39, .034, .39, 'ffe8a8', 2, .56);
    part(0, .978, 0, .305, .023, .305, 'cba26a', 4);
    part(0, 1.01, 0, .055, .063, .055, 'ba9053', 4);
    part(.21, .452, .18, .021, .23, .021, 'd2a467', 4, .18);
    part(.21, .329, .18, .05, .054, .045, 'cb9d64', 4, .18);
    f.hit(0, .05 * scale, 0, .39 * scale, .10 * scale, .38 * scale).step = true;
    f.hit(0, .29 * scale, 0, .18 * scale, .58 * scale, .18 * scale);
    f.hit(0, .65 * scale, 0, .72 * scale, .24 * scale, .72 * scale);
    f.hit(0, .878 * scale, 0, .54 * scale, .216 * scale, .54 * scale);
  }

  function lantern(x, y, z, cord = .26) {
    box(x, y + .31 + cord / 2, z, .06, cord, .06, '3a291e', 4);
    box(x, y + .282, z, .28, .09, .28, WOOD.dark, 4);
    box(x, y + .088, z, .254, .31, .254, 'ef9c50', 3, .73);
    box(x, y + .078, z, .202, .268, .26, 'ffd491', 3, .68);
    box(x, y - .091, z, .28, .063, .28, WOOD.dark, 4);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      box(x + a * .119, y + .082, z + b * .119, .035, .34, .035, WOOD.dark, 4);
    }
    solid(x, y + .102, z, .28, .45, .28);
  }

  function plant(x, y, z, size = 1) {
    const f = fixture(x, y, z);
    const p = (a, b, c, w, h, d, color) => f.piece(a * size, b * size, c * size, w * size, h * size, d * size, color, 3);
    p(0, .19, 0, .42, .35, .42, '97604b');
    p(0, .34, 0, .48, .10, .48, 'bd7753');
    p(0, .398, 0, .36, .025, .36, '62452f');
    p(0, .59, 0, .064, .42, .063, '61704b');
    p(-.15, .66, .03, .24, .12, .18, '718c55');
    p(.12, .75, 0, .25, .135, .15, '5b7749');
    p(.014, .867, -.045, .22, .16, .18, '8a9b59');
    p(.03, .70, .155, .20, .12, .23, '667c4d');
    f.hit(0, .22 * size, 0, .48 * size, .44 * size, .48 * size);
  }

  function windowFrame(x, y, z, w, h, angle, transom = false) {
    const f = fixture(x, y, z, angle), p = f.piece;
    p(0, 0, 0, w + .28, h + .27, .13, WOOD.shade);
    const [u, v, tw, th] = tiles.winter;
    const height = transom ? .33 : .86, width = Math.min(1, w / h * height * 296 / 768);
    const scenery = [u + tw * (1 - width) * .5, v + th * (transom ? 0 : .14), tw * width, th * height];
    geom.panel(x + Math.sin(angle) * .082, y, z + Math.cos(angle) * .082, w, h, scenery, angle, 0, 'ffffff', CABIN_FINISH.winterPane);
    const panes = w > 3.1 ? 4 : w > 1.9 ? 3 : 2;
    for (let i = 1; i < panes; i++) {
      p(w * (i / panes - .5), 0, .109, .072, h, .069, WOOD.chestnut);
      p(w * (i / panes - .5) - .029, 0, .145, .012, h, .008, 'bb956e');
    }
    if (!transom) p(0, -.05, .112, w, .078, .078, WOOD.chestnut);
    p(0, -h / 2 - .086, .16, w + .39, .12, .26, WOOD.edge);
    for (const side of [-1, 1]) {
      p(side * (w / 2 + .06), 0, .06, .11, h + .12, .13, WOOD.edge);
      p(side * (w / 2 + .16), .02, .14, .14, h + .34, .12, WOOD.shade);
    }
    p(0, h / 2 + .16, .12, w + .75, .077, .087, WOOD.gold, 4);
    f.hit(0, 0, .04, w + .28, h + .27, .21);
    f.hit(0, -h / 2 - .086, .16, w + .39, .12, .26);
    for (const side of [-1, 1]) f.hit(side * (w / 2 + .16), .02, .14, .14, h + .34, .12);
  }

  function fireplace(x, z, angle) {
    const f = fixture(x, 0, z, angle), p = f.piece;
    const stones = ['736056', '79645a', '806d60', '68584f', '8b7565', '69564c'];
    p(0, .83, -.22, 2.14, 1.66, .35, '44332b', CABIN_FINISH.stone);
    p(0, .109, .22, 2.57, .19, 1.29, '796c61', CABIN_FINISH.cutStone);
    for (const i of [-1, 0, 1]) p(i * .782, .22, .23, .776, .07, 1.14, '998775', CABIN_FINISH.cutStone);
    p(0, .62, -.017, 1.33, 1.26, .087, '855635', CABIN_FINISH.stone, .26);
    for (const side of [-1, 1]) p(side * .848, .829, .234, .428, 1.198, .40, '594e46', CABIN_FINISH.cutStone);
    p(0, 1.405, .234, 1.72, .47, .40, '594e46', CABIN_FINISH.cutStone);
    for (let row = 0; row < 6; row++) {
      const y = .346 + row * .236;
      for (let col = 0; col < 5; col++) {
        const dx = (col - 2) * .424;
        if (row < 4 && Math.abs(dx) < .7) continue;
        const color = stones[Math.floor(rng() * stones.length)];
        p(dx, y, .25, .418, .229, .40, color, CABIN_FINISH.cutStone);
      }
    }
    p(0, 1.59, .25, 2.48, .19, .80, WOOD.shade);
    p(0, 1.703, .27, 2.54, .075, .85, WOOD.edge);
    p(0, 1.489, .23, 2.34, .041, .70, '694c35');
    p(0, 1.664, .661, 2.44, .014, .023, 'b29162', 4);
    f.hit(0, 1.63, .27, 2.54, .221, .85, true);
    const flueBottom = 1.73, flueTop = EAVE + 1.46;
    p(0, (flueTop + flueBottom) / 2, -.035, 1.71, flueTop - flueBottom, .57, '736f70', CABIN_FINISH.stone);
    p(0, .277, .37, 1.29, .065, .70, '3c2c26', 3);
    for (const i of [-1, 0, 1]) {
      box(...f.position(i * .11, .338, .37 + i * .11), .91, .14, .14, '522a1d', 1, 0, angle + i * .22);
      p(i * .28, .42, .42, .22, .07, .25, 'e27233', 3, .59);
    }
    for (let bar = -2; bar <= 2; bar++) p(bar * .25, .39, .63, .045, .31, .05, '574236', 4);
    p(0, .452, .63, 1.15, .043, .055, '665247', 4);
    f.hit(0, .867, .20, 2.48, 1.74, .91);
    f.hit(0, (flueTop + flueBottom) / 2, -.035, 1.71, flueTop - flueBottom, .57);
    f.hit(0, .128, .23, 2.57, .256, 1.29).step = true;
    plant(...f.position(-.72, 1.741, .49), .59);
    books(fixture(...f.position(.50, 1.741, .47), angle), 0, 0, 0, 3, .63);
    for (const [u, height] of [[-1.55, .14], [-1.83, .14], [-1.68, .38]]) {
      p(u, height, .16, .27, .25, .75, WOOD.shade);
      p(u, height, .541, .22, .20, .018, 'aa8157');
      p(u + .016, height, .552, .10, .09, .007, '815c3d');
    }
    f.hit(-1.69, .255, .16, .56, .51, .78);
    for (const [u, depth, width, height, phase] of [[0, .20, 1.20, 1.01, 0], [-.04, .37, 1.01, .80, 2.1], [.035, .54, .86, .64, 4.7]]) {
      flames.panel(...f.position(u, .39 + height / 2, depth), width, height, null, angle, phase, 'ffffff', CABIN_FINISH.fire);
    }
  }

  const lobbyDepth = LOBBY.z2 - ENTRY;
  const lobbyCenter = (LOBBY.z2 + ENTRY) / 2;
  floor(0, lobbyCenter, 16.15, lobbyDepth, '835135', 5);
  const exitX = 0, halfDoor = DOOR_WIDTH / 2;
  wallX(-8.12, exitX - halfDoor, LOBBY.z2, '9b714e');
  wallX(exitX + halfDoor, 8.12, LOBBY.z2, '9b714e');
  lintel(exitX, LOBBY.z2, DOOR_WIDTH, .22, DOOR_HEIGHT, EAVE, '9b714e');
  wallZ(LOBBY.z2, ENTRY, -8, '906444');
  wallZ(LOBBY.z2, ENTRY, 8, 'a37855');

  // Boarded ceiling coffers sit above the crossing timbers, inside the roof shell.
  const trusses = [-5.82, -1.94, 1.94, 5.83];
  solid(0, EAVE + .38, lobbyCenter, 15.92, .18, lobbyDepth + .12, '916a4b', CABIN_FINISH.boards);
  for (const x of [-7.75, -3.69, 0, 3.69, 7.75]) {
    solid(x, EAVE + .045, lobbyCenter, .27, .49, lobbyDepth, WOOD.chestnut, CABIN_FINISH.joinery);
    box(x, EAVE - .218, lobbyCenter, .32, .046, lobbyDepth, WOOD.edge);
  }
  for (const z of trusses) {
    solid(0, EAVE - .17, z, 15.92, .34, .34, WOOD.shade, CABIN_FINISH.joinery);
    box(0, EAVE - .365, z, 15.89, .05, .27, WOOD.edge);
    box(0, EAVE + .145, z, 15.92, .29, .24, WOOD.chestnut);
    for (const x of [-7.65, 7.65]) {
      box(x, 5.08, z, .43, .24, .41, WOOD.shade);
      box(x, 4.93, z, .31, .11, .32, WOOD.chestnut);
    }
  }

  function doorway(x, z, base, style, into, out, project) {
    const frame = fixture(x, 0, z, base), p = frame.piece;
    const normal = [Math.sin(base), Math.cos(base)];
    p(0, .018, 0, DOOR_WIDTH, .034, .22, WOOD.edge);
    for (const side of [-1, 1]) {
      const px = side * (halfDoor + .111);
      p(px, 1.47, 0, .22, 2.94, .48, WOOD.shade);
      p(px, 1.49, .259, .07, 2.92, .032, WOOD.edge);
      p(px, .088, 0, .29, .17, .52, WOOD.dark);
      frame.hit(px, 1.47, 0, .22, 2.94, .48);
    }
    p(0, 2.803, 0, 2.21, .20, .51, WOOD.shade);
    p(0, 2.921, 0, 2.40, .087, .56, WOOD.edge);
    frame.hit(0, 2.803, 0, 2.21, .20, .51);
    plaque(x + .24 * normal[0], 3.22, z + .24 * normal[1], 1.89, .52, style.id, base);
    if (!project) {
      const name = style.id === 'garden' ? 'lobby' : 'hall';
      plaque(x - .24 * normal[0], 3.22, z - .24 * normal[1], 1.77, .47, name, base + HALF_TURN);
    }
    const leaf = new Geometry();
    const leafW = DOOR_WIDTH - .09;
    leaf.box(leafW / 2, DOOR_HEIGHT / 2, 0, leafW, DOOR_HEIGHT - .055, .125, style.door, CABIN_FINISH.joinery);
    for (let column = 0; column < 7; column++) {
      const dx = .135 + column * .23;
      leaf.box(dx, 1.36, 0, .016, 2.61, .133, WOOD.dark);
    }
    for (const side of [-1, 1]) {
      for (const center of [.51, 1.94]) {
        leaf.box(leafW / 2, center, side * .073, 1.21, .75, .042, WOOD.shade);
        leaf.box(leafW / 2, center, side * .10, 1.06, .596, .017, style.accent, CABIN_FINISH.joinery);
        leaf.box(leafW / 2, center - .296, side * .117, 1.07, .039, .016, 'a17a52');
      }
      leaf.box(leafW - .21, 1.317, side * .097, .14, .26, .052, '634c32', 4);
      leaf.box(leafW - .19, 1.337, side * .144, .14, .112, .083, 'd6ad60', 4, .22);
      for (const y of [.48, 2.19]) leaf.box(.086, y, side * .094, .135, .118, .055, '755c43', 4);
    }
    const offset = halfDoor - .038;
    const hinge = [x - Math.cos(base) * offset, 0, z + Math.sin(base) * offset];
    doors.push({ geometry: leaf, width: leafW, hinge, center: [x, z], base, angle: 0, open: false, into, out, project });
  }

  wallX(-8.13, -HALL.half, ENTRY, 'a3704c');
  wallX(HALL.half, 8.13, ENTRY, 'a3704c');
  lintel(0, ENTRY, HALL.half * 2, .26, 3.295, EAVE, '956c4f');
  for (const x of [-HALL.half, HALL.half]) {
    solid(x, 1.65, ENTRY, .32, 3.30, .55, WOOD.shade, CABIN_FINISH.joinery);
    box(x, 1.65, ENTRY + .292, .077, 3.18, .043, WOOD.edge);
    solid(Math.sign(x) * (HALL.half - .17), 3.108, ENTRY, .36, .31, .53, WOOD.chestnut, CABIN_FINISH.joinery);
  }
  solid(0, 3.34, ENTRY, HALL.half * 2 + .48, .27, .60, WOOD.shade, CABIN_FINISH.joinery);
  box(0, 3.49, ENTRY, HALL.half * 2 + .60, .06, .64, WOOD.edge);
  sign(0, 3.67, ENTRY + .302, 1.60, .45, 'hall');
  sign(0, 3.48, ENTRY - .323, 1.54, .43, 'lobby', true);
  doorway(-5.35, ENTRY + .26, 0, projects[0], '', '', projects[0]);
  doorway(4.91, ENTRY + .26, 0, projects[1], '', '', projects[1]);
  doorway(7.74, 3.83, -Math.PI / 2, projects[2], '', '', projects[2]);
  doorway(exitX, LOBBY.z2, HALF_TURN, { id: 'garden', door: '625943', accent: 'c3c291' },
    '花园与泳池', '暖灯客厅');
  for (const x of [exitX - 1.21, exitX + 1.21]) lantern(x, 2.40, LOBBY.z2 + .18, .05);
  box(0, 3.90, ENTRY + .17, 15.87, .15, .16, WOOD.dark);
  sign(0, 4.127, ENTRY + .234, 1.27, .40, 'banner');
  const fireX = -7.56, fireZ = .55;
  fireplace(fireX, fireZ, Math.PI / 2);

  shelf(-7.51, 4.71, 2.38, 5, Math.PI / 2);
  shelf(-3.13, ENTRY + .46, 1.38, 5);
  shelf(2.94, ENTRY + .46, 1.32, 5);
  shelf(7.48, -.51, 1.76, 5, -Math.PI / 2);
  shelf(7.35, 1.59, 1.12, 3, -Math.PI / 2);
  windowFrame(7.84, 2.66, -3.55, 3.00, 2.15, -Math.PI / 2);
  windowFrame(-7.84, 2.65, -3.48, 3.70, 2.38, Math.PI / 2);
  windowFrame(-7.84, 4.62, -3.48, 3.70, .80, Math.PI / 2, true);
  windowFrame(-3.81, 2.52, 6.61, 2.77, 1.91, HALF_TURN);

  geom.rug(0, .008, .60, 7.14, 5.19, tiles.rug);
  for (let i = -32; i <= 32; i++) for (const side of [-1, 1]) {
    box(i * .108, .009, .60 + side * 2.617, .037, .017, .091, i % 3 ? 'b08a64' : 'bc9b73', 2);
  }
  const sofaX = -4.66, seatedX = sofaX - .23, seatedHeight = 1.55;
  geom.rug(-5.76, .010, fireZ, 2.82, 3.60, tiles.rug, 'd8ba92');
  const sofa = seat(sofaX, fireZ, 3.19, -Math.PI / 2, '8e3e43', '593032', true);
  actions.push({
    seat: {
      x: seatedX, z: fireZ, height: seatedHeight, yaw: -Math.PI / 2,
      pitch: Math.atan2(.67 - seatedHeight, seatedX - (fireX + .375))
    },
    label: '坐下 · 壁炉阅读角', ...sofa
  });
  const hearthTable = table(-5.11, -1.64, 1.10, .68, .51, 0, true);
  openBook(hearthTable, -.10, .631, .0);
  hearthTable.piece(.39, .628, -.12, .23, .024, .22, 'e5ca99', 2);
  hearthTable.piece(.39, .696, -.12, .144, .12, .14, 'ceb290', 3);
  hearthTable.piece(.39, .758, -.12, .101, .013, .100, '705146', 4);
  hearthTable.piece(.48, .698, -.12, .048, .066, .047, 'c9b190', 3);
  const sideTable = table(-6.56, 2.67, .89, .81, .68);
  books(sideTable, .20, .789, .15, 5, .69);
  lamp(-6.70, .78, 2.53, .83);
  seat(-7.00, -1.45, 1.15, Math.PI / 2, '953f44', '612c34');
  const windowTable = table(-7.10, -3.79, 2.71, .95, .94, Math.PI / 2, true);
  for (const side of [-1, 1]) {
    windowTable.piece(side * .98, .45, -.05, .61, .70, .68, WOOD.shade);
    for (const y of [.25, .47, .69]) {
      windowTable.piece(side * .98, y, .318, .54, .18, .065, WOOD.chestnut);
      windowTable.piece(side * .98, y, .363, .13, .03, .045, WOOD.gold, 4);
    }
  }
  openBook(windowTable, -.08, 1.055, .10);
  books(windowTable, .89, 1.046, -.03, 3, .78);
  lamp(-7.10, 1.04, -2.74, .90);
  windowTable.piece(.42, 1.10, .14, .115, .12, .12, '514338', 4);
  windowTable.piece(.42, 1.17, .14, .088, .026, .093, 'bc995d', 4);
  for (let i = 0; i < 9; i++) {
    const width = .019 + .075 * Math.sin(i * Math.PI / 9);
    windowTable.piece(.42 + i * .014, 1.19 + i * .033, .14, width, .042, .027, i < 2 ? 'ad895e' : 'ddc69a', 6);
  }

  const coffee = table(3.10, .45, 1.81, 1.08, .73, 0, true);
  lamp(2.61, .828, .37, 1.04);
  openBook(coffee, .34, .837, .30);
  books(coffee, .50, .828, -.27, 3, .73);
  plant(6.66, 0, -1.49, 1.32);
  plant(-6.28, 0, -5.03, 1.13);
  const readingDesk = table(-2.24, 1.04, 1.61, .86, .87, 0, true);
  readingDesk.piece(0, .744, .385, 1.19, .149, .091, WOOD.chestnut);
  readingDesk.piece(0, .752, .44, .162, .047, .054, 'c49c61', 4, .10);
  openBook(readingDesk, .05, .985, .16);
  books(readingDesk, -.53, .969, -.12, 3, .68);
  sign(-2.19, 1.207, .713, .73, .267, 'tasks');
  const taskBook = { tasks: true, label: '打开任务书 · 每日任务' };
  actions.push({ ...taskBook, ...bounds(-2.19, 1.03, 1.20, .86, .24, .55) });
  actions.push({ ...taskBook, ...bounds(-2.19, 1.207, .713, .80, .31, .13) });
  deskChair(-2.70, 1.96, '923f52', { id: 'tasks', name: '每日任务' });
  books(fixture(5.06, 0, 1.58), 0, 0, 0, 4, .91);

  for (const [x, z] of [[.67, -1.94], [-6.61, 1.94], [6.57, 1.94], [6.41, -1.94]]) {
    lantern(x, 4.27, z, EAVE - .34 - 4.27 - .31);
  }
  light(2.61, 1.51, .37, 6.5, [2.40, 1.60, .93], LIGHT_KIND.shaded);
  light(-6.70, 1.42, 2.53, 4.8, [1.51, 1.06, .66], LIGHT_KIND.shaded);
  const fireLight = light(fireX + .85, .73, fireZ, 6.1, [2.50, 1.36, .65], LIGHT_KIND.hearth);
  light(.67, 3.13, -3.10, 10.7, [1.60, 1.25, .93]);
  light(6.18, 3.37, 3.12, 7.5, [1.25, .86, .53]);
  light(6.39, 3.20, -3.57, 5.1, [1.33, .83, .49]);
  light(-6.96, 1.72, -2.74, 5.6, [2.20, 1.52, .92], LIGHT_KIND.shaded);

  const hallwayDepth = ENTRY - HALL.back, hallwayZ = (ENTRY + HALL.back) / 2;
  floor(0, hallwayZ, 2 * HALL.half, hallwayDepth, '80604b', 5);
  solid(0, STUDY_CEILING + .11, hallwayZ, 4.03, .22, hallwayDepth + .10, '624936', CABIN_FINISH.boards);
  wallX(-HALL.half, HALL.half, HALL.back, '947155', STUDY_CEILING);
  windowFrame(0, 2.40, HALL.back + .19, 1.98, 1.55, 0);
  plant(-1.22, 0, HALL.back + .86, 1.1);
  plant(1.25, 0, HALL.back + .86, .78);
  for (let i = 0; i < 6; i++) {
    geom.rug(0, .006, ENTRY - 2.08 - i * 3.31, 1.38, 3.25, tiles.rug, 'd4b099');
  }
  for (const z of [-7.2, -11.8, -17.0, -22.15, -26.1]) {
    solid(0, STUDY_CEILING - .115, z, 3.92, .23, .26, WOOD.dark, CABIN_FINISH.joinery);
    lantern(0, 3.68, z, STUDY_CEILING - .23 - 3.68 - .31);
    light(0, 3.18, z, 6.1, [1.54, 1.19, .85]);
  }
  for (const side of [-1, 1]) {
    let front = ENTRY;
    const x = side * HALL.half;
    for (const room of rooms.filter(item => item.side === side)) {
      wallZ(front, room.z + halfDoor, x, 'a18366', STUDY_CEILING);
      lintel(x, room.z, .22, DOOR_WIDTH, DOOR_HEIGHT, STUDY_CEILING, '9b785b');
      doorway(x, room.z, -side * Math.PI / 2, room, room.name + '卧室', '学科走廊');
      front = room.z - halfDoor;
    }
    wallZ(front, HALL.back, x, 'a18366', STUDY_CEILING);
  }

  function singleBed(x, z, angle, room) {
    const f = fixture(x, 0, z, angle), p = f.piece;
    p(0, .305, 0, 1.08, .23, 2.00, WOOD.chestnut);
    p(0, .443, .05, 1.02, .17, 1.90, 'cfb895', 2);
    p(0, .559, .24, 1.02, .078, 1.47, room.door, 2);
    p(0, .56, .952, 1.024, .099, .109, room.accent, 2);
    p(0, .58, -.447, 1.02, .14, .101, room.accent, 2);
    for (const i of [-1, 0, 1]) {
      p(i * .30, .604, .48, .05, .008, .76, room.accent, 2);
      p(i * .30, .604, -.04, .05, .008, .24, room.accent, 2);
    }
    p(0, .584, -.695, .73, .135, .38, 'f1dec3', 2);
    p(0, .655, -.693, .65, .02, .32, 'e8d3b2', 2);
    p(0, .737, -.965, 1.10, .66, .104, WOOD.chestnut);
    p(0, 1.085, -.965, 1.19, .083, .16, WOOD.edge);
    for (const side of [-1, 1]) {
      p(side * .493, .526, -.963, .13, .98, .17, WOOD.chestnut);
      p(side * .493, .222, .895, .131, .42, .147, WOOD.chestnut);
      p(side * .493, 1.047, -.963, .151, .047, .181, WOOD.gold, 4);
    }
    f.hit(0, .30, 0, 1.11, .60, 2.02);
    f.hit(0, .563, -.963, 1.19, 1.126, .18);
    f.hit(0, .599, -.695, .73, .132, .38).step = true;
  }

  for (const room of rooms) {
    const { x1, x2, z1, z2 } = roomArea(room);
    const { id, z, side } = room;
    const angle = -side * Math.PI / 2;
    const point = (u, v) => [side * (HALL.half + v), z + side * u];
    const [centerX] = point(0, BEDROOM_DEPTH / 2);
    const [outer] = point(0, BEDROOM_DEPTH);
    floor(centerX, z, x2 - x1, z2 - z1, id === 'cs-ics' ? '768474' : '8f6850', id === 'cs-ics' ? 9 : 5);
    solid(centerX, STUDY_CEILING + .11, z, x2 - x1 + .09, .22, z2 - z1 + .10, '695341', CABIN_FINISH.boards);
    for (const dz of [-1.50, 0, 1.50]) {
      solid(centerX, STUDY_CEILING - .105, z + dz, x2 - x1, .21, .23, WOOD.chestnut, CABIN_FINISH.joinery);
    }
    wallX(x1, x2, z1, room.paint, STUDY_CEILING);
    wallX(x1, x2, z2, room.paint, STUDY_CEILING);
    wallZ(z2, z1, outer, room.paint, STUDY_CEILING);
    geom.rug(centerX, .010, z, 2.55, 2.49, tiles.rug, room.accent);
    lantern(centerX, 3.68, z, STUDY_CEILING - .21 - 3.68 - .31);
    const lampColor = room.category === 'AI' ? [1.58, 1.24, 1.50] : room.category === '物理' ? [1.67, 1.38, 1.17] : [1.78, 1.40, .94];
    light(centerX, 2.74, z, 6.15, lampColor);

    const [bedX, bedZ] = point(1.55, 2.82);
    singleBed(bedX, bedZ, angle, room);
    const [shelfX, shelfZ] = point(-2.03, 2.42);
    shelf(shelfX, shelfZ, 1.48, 4, side < 0 ? HALF_TURN : 0);
    const [deskX, deskZ] = point(.06, 5.09), [chairX, chairZ] = point(-.74, 4.075);
    const tabletop = table(deskX, deskZ, 2.37, .98, .87, angle);
    tabletop.piece(0, .744, .441, 1.89, .15, .067, WOOD.chestnut);
    for (const u of [-.48, .48]) tabletop.piece(u, .755, .488, .135, .035, .063, WOOD.gold, 4);
    deskChair(chairX, chairZ, room.door, room, angle + HALF_TURN);
    const [labelX, labelZ] = point(-.39, 5.76);
    plaque(labelX, 3.05, labelZ, 1.82, .47, id + '-resource', angle);
    const desk = fixture(deskX, .967, deskZ, angle);
    const open = { room, label: '查看' + room.object };
    actions.push({ ...open, ...bounds(deskX, 1.46, deskZ, 1.24, 2.18, 2.39) });
    actions.push({ ...open, ...bounds(labelX, 3.05, labelZ, .21, .52, 1.90) });
    const [lampX, lampZ] = point(.95, 5.17);
    lamp(lampX, .967, lampZ, .58);

    if (id === 'cs-ics' || id === 'ai-cv') {
      desk.piece(-.10, .438, -.143, 1.19, .86, .57, '9f927e', 3);
      desk.piece(-.10, .46, .149, .98, .69, .052, '3e4a3d', 4);
      desk.hit(-.10, .438, -.14, 1.19, .86, .63);
      const [screenX, screenZ] = point(-.04, 4.89);
      geom.panel(screenX, 1.429, screenZ, .90, .57, id === 'cs-ics' ? tiles.terminal : tiles.blossoms, angle, .65);
      desk.piece(-.17, .064, .295, .92, .105, .25, 'c4b59b', 3);
      desk.hit(-.17, .073, .295, .92, .13, .25).step = true;
      for (let row = 0; row < 3; row++) for (let key = 0; key < 10; key++) {
        desk.piece(-.52 + key * .073, .128, .228 + row * .065, .054, .016, .051, '827662', 4);
      }
    } else {
      openBook(desk, .08, 0, .15);
      books(desk, -.79, 0, -.08, id === 'research' ? 6 : 4, .67);
      if (id === 'cs-dsa') {
        box(labelX, 2.12, labelZ, .13, .92, 1.60, WOOD.dark);
        geom.panel(labelX - side * .071, 2.12, labelZ, 1.48, .81, tiles.graph, angle, .31);
      } else if (id === 'math-ode' || room.category === '物理') {
        plaque(labelX, 2.13, labelZ, 1.62, .54, id === 'math-ode' ? 'math' : 'physics', angle);
        if (room.category === '物理') {
          desk.piece(-.69, .22, -.15, .065, .42, .065, '9b855b', 4);
          desk.piece(-.51, .43, -.15, .41, .052, .08, 'bba06d', 4);
          desk.piece(-.35, .26, -.15, .039, .31, .04, 'cbb793', 4);
          desk.piece(-.35, .128, -.15, .105, .10, .11, room.accent, 4);
        }
      } else {
        const [plantX, plantZ] = point(1.69, 5.57);
        plant(plantX, 0, plantZ, 1.02);
      }
    }
    const [windowX, windowZ] = point(1.41, 5.74);
    windowFrame(windowX, 2.16, windowZ, 1.03, 1.62, angle);
  }

  // Hollow roof courses form a stepped timber vault. Gable boards close both ends.
  for (let level = 0; level < 7; level++) {
    const half = 8.56 - level * 1.09, inner = level === 6 ? 0 : half - 1.09;
    const y = EAVE + .11 + level * .305;
    for (const side of [-1, 1]) {
      solid(side * (half + inner) / 2, y, lobbyCenter, half - inner, .35, lobbyDepth + .82,
        level % 2 ? '78583f' : '846046', CABIN_FINISH.boards);
    }
    if (inner) {
      for (const end of [ENTRY, LOBBY.z2]) {
        solid(0, y, end, 2 * inner, .35, .25, '825b40', CABIN_FINISH.boards);
      }
    }
  }
  const sillWidth = 2.95, sideWidth = (16.17 - sillWidth) / 2;
  for (const side of [-1, 1]) {
    solid(side * (sillWidth + sideWidth) / 2, .085, LOBBY.z2 + .23,
      sideWidth, .17, .37, '8a7161', 3).step = true;
  }
  solid(exitX, .04, LOBBY.z2 + .35, sillWidth, .08, .69, 'ac926b', 3).step = true;
  const garden = buildGarden(geom, tiles, solid, light, shadows);
  actions.push(...garden.actions);
  return { ...garden, geom, hit, actions, doors, lights, shadows, flames, fireLight, gardenBounds: garden.bounds };
}
