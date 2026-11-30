export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function loadTile(name) {
  const asset = new Image();
  asset.src = new URL('./assets/' + name + '.png', import.meta.url).href;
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
    const colors = ['#723630', '#832f29', '#713c30', '#b57043', '#c18c58', '#522c29', '#38635b'];
    const rng = randomFrom(3019);
    const cols = 96, rows = 64;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const edge = Math.min(x, cols - 1 - x, y, rows - 1 - y);
        const dx = Math.abs(x + .5 - cols / 2), dy = Math.abs(y + .5 - rows / 2);
        const diamond = dx / 1.35 + dy;
        const corner = Math.min((x + 3) % 14, 13 - (x + 3) % 14) + Math.min((y + 2) % 14, 13 - (y + 2) % 14);
        let color = colors[Math.floor(rng() * 3)];
        if (edge < 2 || edge === 7) color = colors[5];
        else if (edge === 2 || edge === 3 || edge === 8 || edge === 11) color = colors[4];
        else if (edge < 7) color = (x + y) % 4 < 2 ? colors[3] : colors[5];
        else if (edge < 11 && corner > 8) color = colors[3];
        else if ((diamond > 18 && diamond < 20) || (diamond > 13 && diamond < 14)) color = colors[4];
        else if (diamond < 8) color = diamond < 3 ? colors[4] : colors[6];
        else if (corner < 3) color = colors[3];
        rect(x * 5, y * 5, 5, 5, color);
        rect(x * 5, y * 5, 1, 5, '#21171235');
      }
    }
  });

  tile('night', 480, 192, 288, 224, (w, h) => {
    ctx.scale(4, 4);
    const rng = randomFrom(663);
    for (let y = 0; y < 56; y++) {
      const band = Math.floor(y / 7);
      rect(0, y, 72, 1, `rgb(${19 + band * 5},${35 + band * 6},${52 + band * 7})`);
    }
    for (let i = 0; i < 35; i++) rect(Math.floor(rng() * 72), Math.floor(rng() * 39), 1, 1, i % 4 ? '#76a2ad' : '#e2d3ac');
    rect(47, 8, 11, 10, '#f4dea2');
    rect(49, 6, 8, 14, '#f4dea2');
    rect(54, 6, 5, 9, '#213c53');
    for (let x = 0; x < 72; x++) {
      const ridge = 39 + Math.floor(4 * Math.sin(x * .14) + 2 * Math.cos(x * .38));
      rect(x, ridge, 1, 56 - ridge, '#304e60');
      const bank = 49 + Math.floor(3 * Math.sin(x * .17));
      rect(x, bank, 1, 56 - bank, '#1c3944');
    }
    for (const [x, y, n] of [[5, 39, 10], [18, 47, 12], [27, 43, 9], [48, 46, 12], [65, 43, 11]]) {
      for (let i = 0; i < n; i++) rect(x - Math.floor(i / 2), y - n + i, 1 + 2 * Math.floor(i / 2), 1, '#152c36');
      rect(x, y, 1, 11, '#152c36');
    }
  });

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

  const [brick, wood, grass, water, leaves, cabinMaterials] = await Promise.all([
    'brick_grey', 'wood', 'grass_top', 'water', 'leaves', 'cabin-materials'
  ].map(loadTile));
  tile('masonry', 480, 608, 256, 144, (w, h) => {
    ctx.imageSmoothingEnabled = false;
    ctx.filter = 'grayscale(1) sepia(.38) brightness(.96)';
    ctx.drawImage(brick, 0, 0, w / 2, h);
    ctx.drawImage(brick, w / 2, 0, w / 2, h);
  });
  tile('planks', 736, 608, 128, 128, (w, h) => {
    ctx.imageSmoothingEnabled = false;
    ctx.filter = 'grayscale(1) brightness(1.23)';
    ctx.drawImage(wood, 0, 0, w, h);
  });
  for (const [i, [key, source]] of [['grass', grass], ['water', water], ['leaves', leaves]].entries()) {
    tile(key, 1024 + i * 128, 576, 128, 128, (w, h) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(source, 0, 0, w, h);
    });
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cabinMaterials, 0, 832, 960, 160);

  return { canvas, tiles };
}
