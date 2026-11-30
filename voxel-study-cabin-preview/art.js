export const BOOK_COVERS = ['963f38', 'a65f30', 'a98743', '60744b', '40686a', '675578', '947347', '8b4740', '3c584b'];

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function loadTile(name) {
  const asset = new Image();
  const url = new URL('./assets/' + name + '.png', import.meta.url);
  url.search = new URL(import.meta.url).search;
  asset.src = url.href;
  await asset.decode();
  return asset;
}

export async function makeArtwork(rooms, projects) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const tiles = {};
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  function tile(key, x, y, w, h, paint) {
    tiles[key] = [(x + 1) / canvas.width, (y + 1) / canvas.height, (w - 2) / canvas.width, (h - 2) / canvas.height];
    ctx.save();
    ctx.translate(x, y);
    paint(w, h);
    ctx.restore();
  }

  function sign(key, x, y, title, color, dark) {
    tile(key, x, y, 256, 96, (w, h) => {
      rect(0, 0, w, h, '#291a15');
      rect(3, 3, w - 6, h - 6, dark);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      for (const edge of [20, w - 25]) rect(edge, 45, 5, 5, color);
      ctx.fillStyle = color;
      ctx.font = 'bold 38px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, h / 2 + 2, w - 56);
    });
  }

  rooms.forEach((room, i) => {
    const x = 1024 + i % 4 * 256, y = Math.floor(i / 4) * 96;
    sign(room.id, x, y, room.name, '#' + room.accent, '#30251e');
    sign(room.id + '-resource', x, y + 192, room.object, '#ffdcaa', '#' + room.door);
  });
  projects.forEach((project, i) => sign(project.id, 1024 + i * 256, 384, project.title, '#' + project.accent, '#30251e'));
  sign('lobby', 768, 0, '暖灯客厅', '#ffce91', '#432921');
  sign('hall', 1792, 384, '学科卧室', '#ffda9f', '#463029');
  sign('garden', 1024, 480, '花园与泳池', '#dde2af', '#3c4936');
  sign('math', 1280, 480, 'y′ = f(x, y)', '#e0dcaf', '#364539');
  sign('physics', 1536, 480, 'ΣF = ma', '#d9d5b1', '#424433');
  sign('tasks', 0, 512, '每日任务', '#f6d197', '#663d36');

  tile('banner', 768, 96, 256, 96, (w, h) => {
    rect(0, 0, w, h, '#3a281d');
    ctx.strokeStyle = '#99734b';
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    rect(22, 43, 8, 8, '#db9b58');
    rect(w - 30, 43, 8, 8, '#db9b58');
    ctx.fillStyle = '#e4b87e';
    ctx.font = 'bold 34px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S E I K A', w / 2, h / 2 + 1);
  });

  tile('rug', 0, 192, 480, 320, (w, h) => {
    const rng = randomFrom(3019);
    const cols = w / 4, rows = h / 4;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const edge = Math.min(x, cols - 1 - x, y, rows - 1 - y);
        const dx = Math.abs(x + .5 - cols / 2), dy = Math.abs(y + .5 - rows / 2);
        const medallion = Math.min(dx / 1.19 + dy, (Math.abs(dx - 42) / .93 + dy) * 1.48);
        const bud = Math.abs(dx % 12 - 6) + Math.abs(dy % 12 - 6);
        let color = '#752e39';
        if (edge === 0 || edge === 3 || edge === 8) color = '#41252d';
        else if (edge < 3 || edge === 7 || edge === 10) color = '#d7a163';
        else if (edge < 7) color = bud < 4 ? '#edc789' : '#934e3c';
        else if (medallion < 4) color = '#e2b777';
        else if (medallion < 9) color = '#672935';
        else if (medallion < 12 || (medallion > 21 && medallion < 24)) color = '#e3b67c';
        else if (medallion < 18) color = '#a35049';
        else if (medallion < 26) color = '#4f2534';
        else if (bud < 1.5) color = '#b66f4f';
        rect(x * 4, y * 4, 4, 4, color);
        rect(x * 4, y * 4, 1, 4, rng() > .5 ? '#3c1a232b' : '#fff1b816');
      }
    }
  });

  tile('winter', 0, 720, 768, 296, (w, h) => {
    const rng = randomFrom(663);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#101b30');
    sky.addColorStop(.64, '#344860');
    sky.addColorStop(1, '#65798e');
    rect(0, 0, w, h, sky);
    for (let i = 0; i < 160; i++) {
      const size = rng() > .94 ? 2 : 1;
      rect(rng() * w, rng() * h * .64, size, size, i % 3 ? '#8ba3bd' : '#d3dfeb');
    }
    for (let layer = 0; layer < 3; layer++) {
      const bank = x => h * (.60 + layer * .135) + Math.sin(x * .013 + layer * 3) * 11 + Math.sin(x * .035) * 3;
      const greens = ['#374757', '#273d48', '#182b32'];
      const snow = ['#50657b', '#60768c', '#71879b'];
      for (let x = 0; x < w; x++) rect(x, bank(x), 1, h - bank(x), snow[layer]);
      for (let x = -28; x < w + 30; x += 4 + layer * 15 + rng() * (6 + layer * 8)) {
        const y = bank(x) + 3 + rng() * 13, height = 18 + layer * 25 + rng() * (15 + layer * 24);
        const width = height * (.20 + rng() * .08), tip = y - height;
        rect(x - 1, tip, 2 + layer, height, greens[layer]);
        ctx.fillStyle = greens[layer];
        ctx.beginPath();
        ctx.moveTo(x, tip);
        for (let j = 1; j <= 10; j++) {
          ctx.lineTo(x + width * j / 13, tip + height * j / 11);
          ctx.lineTo(x + width * j / 19, tip + height * (j - .34) / 11);
        }
        for (let j = 10; j >= 1; j--) {
          ctx.lineTo(x - width * j / 12, tip + height * j / 11);
          ctx.lineTo(x - width * j / 18, tip + height * (j - .43) / 11);
        }
        ctx.closePath();
        ctx.fill();
        for (let whorl = 1; whorl <= 11; whorl++) {
          const fraction = whorl / 12, stem = tip + height * fraction * .90;
          for (const sign of [-1, 1]) {
            const length = width * fraction * (.78 + rng() * .35);
            for (let k = 0; k <= length; k += 2) {
              const py = stem + k * .32 + rng() * 2.7;
              const thick = 2 + layer + (1 - k / length) * (3 + height * .04);
              rect(x + k * sign, py, 3, thick, greens[layer]);
              if (rng() > .34) rect(x + k * sign, py - 1, 2 + rng() * 3, 1 + layer * .5, snow[layer]);
            }
          }
        }
      }
    }
    for (let i = 0; i < 140; i++) rect(rng() * w, h * (.93 + rng() * .07), 2 + rng() * 8, 1, '#687f93');
  });

  const titles = ['星图', '微分', '手稿', '力学', '诗集', '图志', '几何', '测绘', '博物'];
  BOOK_COVERS.forEach((color, i) => {
    tile('binding' + i, 800 + i * 48, 736, 46, 150, (w, h) => {
      rect(0, 0, w, h, '#' + color);
      const sheen = ctx.createLinearGradient(0, 0, w, 0);
      for (const [at, shade] of [[0, '#23171593'], [.13, '#ffe5a91e'], [.65, '#e7be9806'], [1, '#21171b80']]) sheen.addColorStop(at, shade);
      rect(0, 0, w, h, sheen);
      const rng = randomFrom(411 + i);
      for (let k = 0; k < 280; k++) rect(rng() * w, rng() * h, 1 + rng() * 2, 1, k % 2 ? '#e6cb9f24' : '#281e2326');
      for (const y of [11, 16, 37, 108, 131, 136]) {
        rect(3, y + 1, w - 6, 2, '#36221f');
        rect(4, y, w - 8, 1.5, '#dbb97a');
      }
      rect(5, 44, w - 10, 56, '#271c214a');
      ctx.fillStyle = '#ead2a1';
      ctx.font = '17px serif';
      ctx.textAlign = 'center';
      [...titles[i]].forEach((letter, row) => ctx.fillText(letter, w / 2, 64 + row * 21));
      ctx.font = '10px Georgia, serif';
      ctx.fillText(['I', 'II', 'III'][i % 3], w / 2, 126);
    });
  });

  for (let side = 0; side < 2; side++) {
    tile('page' + side, 1270 + side * 160, 734, 154, 210, (w, h) => {
      const rng = randomFrom(100 + side);
      const page = ctx.createLinearGradient(0, 0, w, 0);
      page.addColorStop(0, side ? '#b49a77' : '#d8be96');
      page.addColorStop(.16, '#e6d2ae');
      page.addColorStop(.78, '#edd9b5');
      page.addColorStop(1, side ? '#dec59e' : '#b9a17e');
      rect(0, 0, w, h, page);
      if (side) {
        ctx.strokeStyle = '#8d7153';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.ellipse(78, 58, 40 - i * 5, 9 + i * 8, i * .8, 0, Math.PI * 2); ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#834232'; ctx.font = '28px Georgia, serif'; ctx.fillText('S', 15, 46);
      }
      for (let row = side ? 9 : 3; row < 23; row++) {
        let x = !side && row < 6 ? 42 : 15;
        const y = row * 8 + 6;
        while (x < w - 33) {
          const length = 3 + rng() * 15;
          rect(x, y, length, rng() + 1, '#80694e'); x += length + 3;
        }
      }
    });
  }

  tile('terminal', 768, 192, 256, 160, (w, h) => {
    rect(0, 0, w, h, '#102b25');
    for (let y = 0; y < h; y += 6) rect(0, y, w, 2, '#1b4e3880');
    ctx.fillStyle = '#95f1a6';
    ctx.font = 'bold 21px Consolas, monospace';
    ['SEIKA / SYSTEMS', '> LOAD CSAPP', '0101  1010  1001', '> READY _'].forEach((line, i) => ctx.fillText(line, 15, 34 + i * 31));
  });

  tile('graph', 480, 416, 288, 192, (w, h) => {
    rect(0, 0, w, h, '#33453e');
    for (let x = 7; x < w; x += 12) rect(x, 0, 1, h, '#597061');
    for (let y = 7; y < h; y += 12) rect(0, y, w, 1, '#597061');
    const points = [[48, 93], [108, 47], [119, 138], [182, 58], [237, 110], [194, 151]];
    ctx.strokeStyle = '#e4d0a0';
    ctx.lineWidth = 3;
    for (const [a, b] of [[0, 1], [0, 2], [1, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 5]]) {
      ctx.beginPath();
      ctx.moveTo(...points[a]);
      ctx.lineTo(...points[b]);
      ctx.stroke();
    }
    points.forEach(([x, y], i) => {
      rect(x - 8, y - 8, 16, 16, '#eabd7f');
      rect(x - 5, y - 5, 10, 10, '#517066');
      ctx.fillStyle = '#f5e0b2';
      ctx.font = 'bold 17px Consolas, monospace';
      ctx.fillText(String.fromCharCode(65 + i), x - 5, y - 13);
    });
  });

  tile('blossoms', 768, 416, 256, 192, () => {
    ctx.scale(4, 4);
    const sky = ['#35495e', '#40536a', '#4c5d72', '#606981', '#79758a', '#958594'];
    sky.forEach((color, row) => rect(0, row * 8, 64, 8, color));
    for (let x = 0; x < 64; x++) {
      const bank = 39 + Math.round(3 * Math.sin(x * .22) + 2 * Math.cos(x * .33));
      rect(x, bank, 1, 48 - bank, '#4d6068');
    }
    for (let i = 0; i < 18; i++) {
      rect(49 - Math.floor(i * .6), 48 - i * 2, 4 - Math.floor(i / 8), 3, '#573d48');
      rect(45 - i * 2, 29 - Math.floor(i * .65), 3, 2, '#664655');
      if (i < 9) rect(40 + i * 2, 24 - i, 3, 2, '#664655');
    }
    const rng = randomFrom(618), petals = ['#a96885', '#c47b9b', '#d890ae', '#e8a9c1', '#f0bccb'];
    for (const [cx, cy, rx, ry] of [[12, 19, 12, 7], [25, 15, 13, 10], [38, 12, 14, 8], [52, 18, 12, 9], [57, 25, 9, 7]]) {
      for (let i = 0; i < 83; i++) {
        const dx = rng() * 2 - 1, dy = rng() * 2 - 1;
        if (dx * dx + dy * dy > 1) continue;
        rect(Math.round(cx + dx * rx), Math.round(cy + dy * ry), i % 3 ? 2 : 3, i % 2 ? 1 : 2, petals[i % petals.length]);
      }
    }
    for (const [x, y] of [[8, 30], [31, 32], [28, 36], [57, 38], [13, 42], [51, 29]]) rect(x, y, 2, 1, '#edb0c8');
  });

  const [grass, water, leaves, cabinMaterials] = await Promise.all([
    'grass_top', 'water', 'leaves', 'cabin-materials'
  ].map(loadTile));
  for (const [i, [key, source]] of [['grass', grass], ['water', water], ['leaves', leaves]].entries()) {
    tile(key, 1024 + i * 128, 576, 128, 128, (w, h) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(source, 0, 0, w, h);
    });
  }
  return { canvas, tiles, materials: cabinMaterials };
}
