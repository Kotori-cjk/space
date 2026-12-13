import { SITE_CONFIG, spaceRoomUrl } from '../site-config.js?v=house-1';
import { SPACE_STATE_KEY } from '../subjects.js?v=5';
import { makeArtwork } from './art.js';
import { loadResources, PROJECTS, ROOMS } from './catalog.js';
import { GARDEN, POOL, inPool } from './garden.js';
import { createRenderer, fieldOfView } from './renderer.js';
import { buildWorld, ENTRY, HALL, LOBBY, roomArea, SPAWN } from './world.js';

const $ = id => document.getElementById(id);
const cabin = $('cabin'), stand = $('stand'), seatTransition = $('seat-transition');
const canvas = $('world'), panel = $('panel'), capture = $('capture'), stick = $('stick');
const prompt = $('prompt'), reticle = $('reticle'), touchAction = $('touch-action');
const map = $('map').getContext('2d');
const coarsePointer = matchMedia('(pointer: coarse)');
const keys = new Set();
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const JUMP_HEIGHT = 1.16, GRAVITY = 10.5;
const SEA_TILE_STEP = 256;
const player = { ...SPAWN };
const EYE_HEIGHT = 1.80, BODY_HEIGHT = EYE_HEIGHT + .12, RADIUS = .265, REACH = 3.12;
const STEP_UP = .48, STEP_DOWN = .18;
const FULL_SWING = Math.PI * .51;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const isLocked = () => document.pointerLockElement === canvas;
const origin = () => [player.x, eyeHeight, player.z];
let touchMode = coarsePointer.matches, dragMode = false, drag = null, stickPointer = null;
let joystick = [0, 0], currentTarget = null, resourceIndex = new Map(), noticeTimer;
let projectIndex = new Map(PROJECTS.map(project => [project.id, project.fallback]));
let redraw = true, previousRoom, taskSnapshot = null, sitting = null, eyeHeight = EYE_HEIGHT;
let birdsAudio, nextChirp = 0;
let feetHeight = 0, verticalVelocity = 0, grounded = true, jumpQueued = false;
let waterOffset = 0;

function setTouchMode(active) {
  touchMode = active;
  cabin.classList.toggle('touch-mode', touchMode);
  $('prompt-key').textContent = touchMode ? '触' : 'E';
}
setTouchMode(touchMode);
coarsePointer.addEventListener('change', event => setTouchMode(event.matches));

function announce(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 2700);
}

function showPanel(kicker, title, description, content) {
  keys.clear();
  stopStick();
  if (isLocked()) document.exitPointerLock();
  $('panel-kicker').textContent = kicker;
  $('panel-title').textContent = title;
  $('panel-description').textContent = description;
  $('panel-body').replaceChildren(...content);
  if (!panel.open) panel.showModal();
}

function showResources(room) {
  const record = resourceIndex.get(room.id);
  const links = (record?.links || []).map(resource => {
    const link = document.createElement('a');
    link.href = resource.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = resource.title;
    return link;
  });
  const fallback = links.length ? [] : [paragraph('正在读取学科目录。请稍后再次查看。')];
  showPanel(room.category, room.object, `打开「${record?.subject || room.name}」的学习资料。`, links.length ? links : fallback);
}

function taskEntries(raw) {
  if (!Array.isArray(raw)) return null;
  return raw.filter(task => typeof task?.title === 'string' && typeof task.date === 'string')
    .map(task => ({
      date: task.date, title: task.title, done: Boolean(task.done),
      detail: typeof task.detail === 'string' ? task.detail : ''
    }));
}

function sameOriginTasks() {
  try {
    const data = localStorage.getItem(SPACE_STATE_KEY);
    return data ? taskEntries(JSON.parse(data)?.tasks) : null;
  } catch {
    return null;
  }
}

function showTasks() {
  const now = new Date();
  const day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const all = taskSnapshot ?? sameOriginTasks();
  const tasks = (all || []).filter(task => task.date === day);
  const done = tasks.filter(task => task.done).length;
  const list = document.createElement('ul');
  list.className = 'task-list';
  for (const task of [...tasks.filter(task => !task.done), ...tasks.filter(task => task.done)]) {
    const item = document.createElement('li');
    const label = document.createElement('strong');
    const state = document.createElement('small');
    label.textContent = task.title;
    state.textContent = task.done ? '已完成' : '待完成';
    state.className = task.done ? 'task-done' : 'task-open';
    item.append(label, state);
    if (task.detail.trim()) item.append(paragraph(task.detail));
    list.append(item);
  }

  const controls = document.createElement('div');
  controls.className = 'task-source';
  const choose = document.createElement('input');
  choose.type = 'file';
  choose.accept = '.json,application/json';
  choose.hidden = true;
  const upload = document.createElement('button');
  upload.type = 'button';
  upload.textContent = '读取 Space 备份';
  upload.addEventListener('click', () => choose.click());
  const message = paragraph('');
  message.setAttribute('role', 'status');
  choose.addEventListener('change', async () => {
    if (!choose.files.length) return;
    try {
      const parsed = taskEntries(JSON.parse(await choose.files[0].text())?.tasks);
      if (!parsed) throw new Error('Invalid task backup');
      taskSnapshot = parsed;
      if (panel.open && $('panel-title').textContent === '每日任务') showTasks();
    } catch {
      message.textContent = '没有读到任务。请选择 Space「设置 → 数据管理 → 导出数据」生成的 JSON。';
    }
    choose.value = '';
  });
  controls.append(choose, upload, message);
  const space = document.createElement('a');
  space.href = SITE_CONFIG.spaceUrl;
  space.target = '_blank';
  space.rel = 'noopener noreferrer';
  space.textContent = '打开 Colorful Seika';
  controls.append(space);
  const source = taskSnapshot ? '从已选择的备份读取' : all ? '从同源 Space 读取' : '可以从 Space 的「导出数据」备份读取';
  const description = tasks.length ? `已完成 ${done} / ${tasks.length} 项 · ${source}`
    : `${all ? '今天没有记录' : '当前预览地址没有 Space 任务记录'} · ${source}`;
  showPanel(day, '每日任务', description, tasks.length ? [list, controls] : [controls]);
}

function paragraph(text) {
  const node = document.createElement('p');
  node.textContent = text;
  return node;
}

$('help').addEventListener('click', () => showPanel('操作指南', '在小屋里走走',
  '从壁炉旁的拱口进入学科走廊。客厅另一头的大门通往花园与泳池。',
  [
    paragraph('桌面 · 点击场景锁定鼠标，WASD 移动，移动鼠标环视。按空格跳跃，按 E 或点击交互，按 Esc 释放鼠标。'),
    paragraph('触屏 · 左侧摇杆移动，拖动场景环视。点右侧「跳」起跳，轻点门或家具，或把准星对准它再按「交互」。'),
    paragraph('沙发 · 坐在壁炉旁可以环视。按 E 或点「起身」继续走动。'),
    paragraph('书桌 · 点书本或告示牌看资料。坐书桌椅进入 Space 的每日任务或对应学科。')
  ]));
$('close-panel').addEventListener('click', () => panel.close());
panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });

function requestLook() {
  if (touchMode || dragMode || isLocked() || panel.open || (sitting && !sitting.settled)) return;
  function useDrag() {
    if (isLocked() || dragMode) return;
    dragMode = true;
    capture.hidden = true;
    announce('按住鼠标拖动环视，轻点近处物件交互。');
  }
  document.addEventListener('pointerlockerror', useDrag, { once: true });
  try {
    const result = canvas.requestPointerLock();
    if (result?.catch) result.catch(useDrag).finally(() => document.removeEventListener('pointerlockerror', useDrag));
  } catch {
    document.removeEventListener('pointerlockerror', useDrag);
    useDrag();
  }
}

function turn(dx, dy, multiplier) {
  if (sitting && !sitting.settled) return;
  player.yaw += dx * multiplier;
  player.pitch = clamp(player.pitch - dy * multiplier, -1.19, 1.19);
  redraw = true;
}

function sight(screenX = canvas.clientWidth / 2, screenY = canvas.clientHeight / 2) {
  const aspect = canvas.clientWidth / canvas.clientHeight;
  const tangent = Math.tan(fieldOfView(aspect) / 2);
  const x = (screenX / canvas.clientWidth * 2 - 1) * tangent * aspect;
  const y = (1 - screenY / canvas.clientHeight * 2) * tangent;
  const c = Math.cos(player.yaw), s = Math.sin(player.yaw);
  const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
  const ray = [s * cp + c * x - s * sp * y, sp + cp * y, -c * cp + s * x + c * sp * y];
  const length = Math.hypot(...ray);
  return ray.map(value => value / length);
}

function rayBox(start, direction, volume) {
  let near = 0, far = REACH + .05;
  for (let axis = 0; axis < 3; axis++) {
    const d = direction[axis], p = start[axis];
    if (Math.abs(d) < .00001) {
      if (p < volume.min[axis] || p > volume.max[axis]) return Infinity;
      continue;
    }
    const a = (volume.min[axis] - p) / d, b = (volume.max[axis] - p) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return Infinity;
  }
  return near;
}

function doorSpace(x, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x * c - z * s, x * s + z * c];
}

function findTarget(world, ray) {
  const start = origin();
  let closest = REACH, selected = null;
  for (const volume of world.hit) closest = Math.min(closest, rayBox(start, ray, volume) + .04);
  for (const action of world.actions) {
    const distance = rayBox(start, ray, action);
    if (distance < closest) {
      closest = distance;
      selected = action;
    }
  }
  for (const door of world.doors) {
    const angle = door.base + door.angle;
    const [x, z] = doorSpace(player.x - door.hinge[0], player.z - door.hinge[2], angle);
    const [dx, dz] = doorSpace(ray[0], ray[2], angle);
    const distance = rayBox([x, eyeHeight, z], [dx, ray[1], dz],
      { min: [-.025, .02, -.16], max: [door.width + .025, 2.71, .16] });
    if (distance < closest) {
      closest = distance;
      selected = door;
    }
  }
  return selected;
}

function hitsRectangle(x, z, x1, x2, z1, z2) {
  const dx = Math.max(x1 - x, x - x2, 0), dz = Math.max(z1 - z, z - z2, 0);
  return dx * dx + dz * dz < RADIUS * RADIUS;
}

function hitsDoor(x, z, door) {
  const [u, v] = doorSpace(x - door.hinge[0], z - door.hinge[2], door.base + door.angle);
  return hitsRectangle(u, v, 0, door.width, -.085, .085);
}

function blocked(world, x, z, bottom) {
  const head = bottom + BODY_HEIGHT;
  if (world.hit.some(({ min, max }) => min[1] < head && max[1] > bottom + .015
    && hitsRectangle(x, z, min[0], max[0], min[2], max[2]))) return true;
  return world.doors.some(door => hitsDoor(x, z, door));
}

function surfaceAt(world, x, z, ceiling, stepsOnly = false) {
  let surface = null;
  for (const { min, max, step } of world.hit) {
    if ((stepsOnly && !step) || max[1] < 0 || max[1] > ceiling || (surface !== null && max[1] <= surface)) continue;
    if (hitsRectangle(x, z, min[0], max[0], min[2], max[2])) surface = max[1];
  }
  return surface;
}

function swimming(world) {
  const { x, z } = player;
  return grounded && (inPool(x, z) || !inArea(x, z, GARDEN))
    && surfaceAt(world, x, z, feetHeight + .015) === null;
}

function jump() {
  if (panel.open || sitting || !grounded) return;
  verticalVelocity = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);
  grounded = false;
  redraw = true;
}

function move(world, delta) {
  if (jumpQueued) {
    jumpQueued = false;
    jump();
  }
  if (panel.open || sitting || !delta) return;
  const pressed = (a, b) => keys.has(a) || keys.has(b);
  const forward = Number(pressed('KeyW', 'ArrowUp')) - Number(pressed('KeyS', 'ArrowDown')) - joystick[1];
  const lateral = Number(pressed('KeyD', 'ArrowRight')) - Number(pressed('KeyA', 'ArrowLeft')) + joystick[0];
  const magnitude = Math.hypot(forward, lateral);
  if (!magnitude && grounded) return;
  const c = Math.cos(player.yaw), s = Math.sin(player.yaw);
  const scale = delta * (swimming(world) ? 2.25 : 3.7) / Math.max(1, magnitude);
  const dx = (s * forward + c * lateral) * scale, dz = (-c * forward + s * lateral) * scale;
  const steps = Math.max(1, Math.ceil(delta / .034));
  const slice = delta / steps;

  function moveTo(x, z) {
    const top = grounded ? surfaceAt(world, x, z, feetHeight + STEP_UP, true) : null;
    const bottom = Math.max(feetHeight, top ?? feetHeight);
    if (blocked(world, x, z, bottom)) return;
    player.x = x;
    player.z = z;
    feetHeight = bottom;
  }

  for (let step = 0; step < steps; step++) {
    if (dx) moveTo(player.x + dx / steps, player.z);
    if (dz) moveTo(player.x, player.z + dz / steps);
    const surface = surfaceAt(world, player.x, player.z, feetHeight + .015) ?? 0;
    if (grounded && feetHeight - surface <= STEP_DOWN) {
      feetHeight = surface;
      continue;
    }
    grounded = false;
    let next = feetHeight + verticalVelocity * slice - .5 * GRAVITY * slice * slice;
    if (next > feetHeight) {
      for (const { min, max } of world.hit) {
        const limit = min[1] - BODY_HEIGHT;
        if (limit < feetHeight - .001 || limit >= next) continue;
        if (hitsRectangle(player.x, player.z, min[0], max[0], min[2], max[2])) {
          next = Math.max(feetHeight, limit);
          verticalVelocity = 0;
        }
      }
    }
    feetHeight = next;
    verticalVelocity -= GRAVITY * slice;
    if (verticalVelocity <= 0 && feetHeight <= surface) {
      feetHeight = surface;
      verticalVelocity = 0;
      grounded = true;
    }
  }
  redraw = true;
}

function label(target) {
  if (!target) return '';
  if (target.project) return '打开 ' + target.project.title;
  if ('angle' in target) {
    const [, depth] = doorSpace(player.x - target.center[0], player.z - target.center[1], target.base);
    return (target.open ? '关门 · ' : '开门 · ') + (depth > 0 ? target.into : target.out);
  }
  return target.label;
}

function activate(target) {
  if (!target || panel.open || sitting) return;
  if (target.gardenAction === 'waterBasin') {
    target.pulseUntil = performance.now() + 1800;
    enableBirds();
    const playWaterNote = () => {
      if (birdsAudio?.state !== 'running') return;
      const start = birdsAudio.currentTime, tone = birdsAudio.createOscillator(), gain = birdsAudio.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(880, start);
      tone.frequency.exponentialRampToValueAtTime(520, start + .42);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.045, start + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .48);
      tone.connect(gain).connect(birdsAudio.destination);
      tone.start(start);
      tone.stop(start + .5);
    };
    if (birdsAudio?.state === 'suspended') birdsAudio.resume().then(playWaterNote).catch(() => {});
    else playWaterNote();
    redraw = true;
  } else if (target.project) {
    if (isLocked()) document.exitPointerLock();
    window.open(projectIndex.get(target.project.id), '_blank', 'noopener,noreferrer');
  } else if ('angle' in target) {
    const [side, depth] = doorSpace(player.x - target.center[0], player.z - target.center[1], target.base);
    if (target.open && Math.abs(depth) < .48 && Math.abs(side) < 1.08) {
      announce('离开门槛一点，再操作房门。');
      return;
    }
    target.open = !target.open;
    if (target.into === '花园与泳池') enableBirds();
    updateAffordance(target);
  } else if (target.tasks) {
    showTasks();
  } else if (target.seat) {
    keys.clear();
    stopStick();
    if (target.view && isLocked()) document.exitPointerLock();
    const turnToSeat = target.seat.yaw - player.yaw;
    const angle = Math.atan2(Math.sin(turnToSeat), Math.cos(turnToSeat));
    sitting = {
      start: performance.now(), from: { ...player }, fromHeight: eyeHeight,
      to: target.seat, angle, view: target.view, settled: false,
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 720
    };
    cabin.classList.add('seated');
    updateAffordance(null);
    seatTransition.hidden = !target.view;
  } else {
    showResources(target.room);
  }
}

function resetSeat() {
  if (!sitting) return;
  Object.assign(player, sitting.from);
  eyeHeight = sitting.fromHeight;
  sitting = null;
  cabin.classList.remove('seated');
  stand.hidden = true;
  seatTransition.hidden = true;
  redraw = true;
}

function updateAffordance(target) {
  currentTarget = target;
  const title = label(target);
  prompt.hidden = !title;
  if (title && $('prompt-label').textContent !== title) $('prompt-label').textContent = title;
  reticle.classList.toggle('active', Boolean(target));
  touchAction.classList.toggle('ready', Boolean(target));
}

const ROOM_AREAS = ROOMS.map(room => ({ ...roomArea(room), name: room.name + '卧室', id: room.id }));
const inArea = (x, z, area) => x >= area.x1 && x <= area.x2 && z >= area.z1 && z <= area.z2;

function currentZone(world) {
  if (swimming(world)) return inPool(player.x, player.z) ? '池塘' : '沧海';
  if (player.z > GARDEN.z1 + .14) return '花园';
  if (player.z > ENTRY - .14) return '暖灯客厅';
  return ROOM_AREAS.find(area => inArea(player.x, player.z, area))?.name || '学科走廊';
}

function drawMap(world, zone) {
  const w = map.canvas.width, h = map.canvas.height;
  const mx = x => 160 + x * 3.65, my = z => 7 + (z - HALL.back) * 2.63;
  map.clearRect(0, 0, w, h);
  function area(x1, x2, z1, z2, fill, outline) {
    map.fillStyle = fill;
    map.strokeStyle = outline;
    map.fillRect(mx(x1), my(z1), mx(x2) - mx(x1), my(z2) - my(z1));
    map.strokeRect(mx(x1), my(z1), mx(x2) - mx(x1), my(z2) - my(z1));
  }
  map.lineWidth = 2;
  map.font = '14px "Microsoft YaHei", sans-serif';
  map.textAlign = 'center';
  area(GARDEN.x1, GARDEN.x2, GARDEN.z1, GARDEN.z2, '#596346', '#82845a');
  area(POOL.x1, POOL.x2, POOL.z1, POOL.z2, '#4a7b81', '#a0b2a0');
  area(LOBBY.x1, LOBBY.x2, ENTRY, LOBBY.z2, '#563926', '#9b724d');
  area(-HALL.half, HALL.half, HALL.back, ENTRY, '#584130', '#ad855d');
  for (const [i, { x1, x2, z1, z2 }] of ROOM_AREAS.entries()) {
    const { short, accent } = ROOMS[i];
    area(x1, x2, z1, z2, '#' + accent + '36', '#' + accent + '9d');
    map.fillStyle = '#' + accent;
    map.fillText(short, mx((x1 + x2) / 2), my((z1 + z2) / 2) + 5);
  }
  for (const door of world.doors) {
    if (door.project) continue;
    const [x, z] = door.center;
    map.fillStyle = door.open ? '#b29159' : '#d5ad73';
    if (z > 0) map.fillRect(mx(x) - 6, my(z) - 1, 12, 2);
    else map.fillRect(mx(x) - 1, my(z) - 4, 2, 8);
  }
  map.fillStyle = '#a78057';
  map.fillText('客厅', mx(0), my(1.08));
  map.fillStyle = '#c6d5a0';
  map.fillText('花园', mx(-5.3), my(19.1));
  const x = mx(player.x), y = my(player.z);
  map.save();
  map.translate(x, y);
  map.rotate(player.yaw);
  map.fillStyle = '#ffcb82';
  map.strokeStyle = '#241713';
  map.lineWidth = 2;
  map.beginPath();
  map.moveTo(0, -8);
  map.lineTo(5.3, 4.4);
  map.lineTo(0, 2.5);
  map.lineTo(-5.3, 4.4);
  map.closePath();
  map.fill();
  map.stroke();
  map.restore();
  if (zone !== previousRoom) {
    $('location').textContent = zone;
    previousRoom = zone;
  }
}

function enableBirds() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    birdsAudio ||= new Audio();
    if (birdsAudio.state === 'suspended') birdsAudio.resume().catch(() => {});
  } catch {
    // The outdoor scene also works on browsers that disable audio.
  }
}

function birdSong(time) {
  if (time < nextChirp || birdsAudio?.state !== 'running') return;
  nextChirp = time + 3900 + Math.random() * 1600;
  for (const [offset, from, to] of [[0, 2380, 3510], [.13, 3100, 2330], [.24, 2580, 3020]]) {
    const start = birdsAudio.currentTime + offset;
    const voice = birdsAudio.createOscillator(), gain = birdsAudio.createGain();
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + .085);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.026, start + .018);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .11);
    voice.connect(gain).connect(birdsAudio.destination);
    voice.start(start);
    voice.stop(start + .12);
  }
}

function updateStick(event) {
  const pos = stick.getBoundingClientRect();
  const range = pos.width * .31;
  const x = event.clientX - (pos.left + pos.width / 2), y = event.clientY - (pos.top + pos.height / 2);
  const length = Math.max(range, Math.hypot(x, y));
  joystick = [x / length, y / length];
  $('thumb').style.transform = `translate(${joystick[0] * range}px, ${joystick[1] * range}px)`;
}

function stopStick() {
  stickPointer = null;
  joystick = [0, 0];
  $('thumb').style.transform = '';
}

function wireInput(world) {
  capture.addEventListener('click', requestLook);
  stand.addEventListener('click', resetSeat);
  document.addEventListener('pointerlockchange', () => {
    capture.hidden = isLocked() || dragMode;
    if (!isLocked()) keys.clear();
  });
  document.addEventListener('keydown', event => {
    if (panel.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Escape' && isLocked()) document.exitPointerLock();
    if (sitting) {
      if (sitting.settled && !sitting.view && event.code === 'KeyE' && !event.repeat) resetSeat();
      return;
    }
    if ((event.code === 'Space' || event.code === 'KeyJ') && !event.repeat) {
      jumpQueued = true;
      event.preventDefault();
    }
    if (movementKeys.has(event.code)) {
      keys.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) activate(findTarget(world, sight()));
  });
  document.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); stopStick(); drag = null; });
  document.addEventListener('mousemove', event => {
    if (isLocked() && !panel.open) turn(event.movementX, event.movementY, .0024);
  });
  canvas.addEventListener('pointerdown', event => {
    if (panel.open || event.button !== 0 || isLocked() || drag) return;
    if (event.pointerType === 'touch' && !touchMode) setTouchMode(true);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId || isLocked()) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag.travel += Math.hypot(dx, dy);
    if (drag.travel > 5) turn(dx, dy, event.pointerType === 'touch' ? .0062 : .004);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('pointerup', event => {
    if (isLocked() && event.button === 0) {
      activate(findTarget(world, sight()));
      return;
    }
    if (!drag || drag.id !== event.pointerId) return;
    const tap = drag.travel < 8;
    drag = null;
    if (!tap) {
      if (!touchMode) { dragMode = true; capture.hidden = true; }
      return;
    }
    if (sitting) {
      requestLook();
      return;
    }
    const target = findTarget(world, sight(event.clientX, event.clientY));
    if (touchMode || dragMode || target) activate(target);
    else requestLook();
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  stick.addEventListener('pointerdown', event => {
    if (stickPointer !== null) return;
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    updateStick(event);
  });
  stick.addEventListener('pointermove', event => { if (event.pointerId === stickPointer) updateStick(event); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(name, event => { if (event.pointerId === stickPointer) stopStick(); });
  }
  touchAction.addEventListener('click', () => {
    if (currentTarget) activate(currentTarget);
    else announce('走近门或书桌，并把准星对准它。');
  });
  $('touch-jump').addEventListener('pointerdown', event => {
    event.preventDefault();
    jump();
  });
  window.addEventListener('resize', () => { redraw = true; });
  window.addEventListener('pageshow', () => {
    if (sitting?.view) resetSeat();
  });
}

async function boot() {
  const { canvas: artwork, tiles, materials } = await makeArtwork(ROOMS, PROJECTS);
  const renderer = createRenderer(canvas, artwork, materials);
  const world = buildWorld(ROOMS, PROJECTS, tiles);
  const house = renderer.upload(world.geom);
  const doors = world.doors.map(door => renderer.upload(door.geometry));
  const fire = renderer.upload(world.flames);
  const flying = world.birds.map(geometry => renderer.upload(geometry));
  const koi = world.koi.map(pair => pair.map(geometry => renderer.upload(geometry)));
  const petals = renderer.upload(world.petals);
  const canopies = world.canopies.map(tree => renderer.upload(tree.geometry));
  const ornaments = world.ornaments.map(item => renderer.upload(item.geometry));
  const butterflies = world.butterflies.map(geometry => renderer.upload(geometry));
  const dragonfly = renderer.upload(world.dragonfly);
  const frogs = renderer.upload(world.frog);
  const fireflies = world.fireflies.map(item => renderer.upload(item.geometry));
  const basinRipples = world.suikinkutsu.rippleRings.map(geometry => renderer.upload(geometry));
  const clouds = world.clouds.map(geometry => renderer.upload(geometry));
  const ocean = renderer.upload(world.sea);
  const fireLight = world.fireLight;
  const intensity = [...fireLight.color];
  let previous = 0, lastSceneFrame = 0;
  wireInput(world);
  loadResources().then(index => {
    resourceIndex = index.rooms;
    projectIndex = index.projects;
  });

  function frame(time) {
    const delta = Math.min((time - (previous || time)) / 1000, .16);
    previous = time;
    move(world, delta);
    const waterOffsetTarget = swimming(world) ? -.63 : 0;
    waterOffset = waterOffsetTarget ? waterOffset + (waterOffsetTarget - waterOffset) * -Math.expm1(-delta * 8) : 0;
    const standing = feetHeight + EYE_HEIGHT + waterOffset;
    if (!sitting && Math.abs(eyeHeight - standing) > .002) {
      eyeHeight = standing;
      redraw = true;
    }
    if (sitting && !sitting.settled) {
      const progress = clamp((time - sitting.start) / sitting.duration, 0, 1);
      const blend = progress * progress * (3 - 2 * progress);
      const { from, to, angle, fromHeight } = sitting;
      player.x = from.x + (to.x - from.x) * blend;
      player.z = from.z + (to.z - from.z) * blend;
      player.yaw = from.yaw + angle * blend;
      player.pitch = from.pitch + (to.pitch - from.pitch) * blend;
      // Move over the chair back before lowering the camera onto the cushion.
      const lower = clamp((progress - .55) / .45, 0, 1);
      eyeHeight = fromHeight + (to.height - fromHeight) * lower * lower * (3 - 2 * lower);
      redraw = true;
      if (progress === 1) {
        sitting.settled = true;
        if (sitting.view) {
          window.location.assign(spaceRoomUrl(sitting.view));
        } else {
          stand.hidden = false;
        }
      }
    }
    for (const door of world.doors) {
      const to = door.open ? FULL_SWING : 0;
      const swing = clamp(to - door.angle, -delta * 4.6, delta * 4.6);
      const slices = Math.ceil(Math.abs(swing) * door.width / RADIUS);
      for (let i = 0; i < slices; i++) {
        const from = door.angle;
        door.angle += swing / slices;
        if (hitsDoor(player.x, player.z, door)) {
          door.angle = from;
          break;
        }
        redraw = true;
      }
    }
    const zone = currentZone(world);
    const openSky = player.z > GARDEN.z1 + 1.2 || player.x < GARDEN.x1 || player.x > GARDEN.x2;
    if (redraw || (!panel.open && time - lastSceneFrame > (openSky ? 33 : 60))) {
      fireLight.color = intensity.map(value => value * (1 + .045 * Math.sin(time * .007) + .024 * Math.sin(time * .011)));
      const distance = ({ position: [x, ,z] }) => (x - player.x) ** 2 + (z - player.z) ** 2;
      const lights = [world.lights[0], ...world.lights.slice(1).sort((a, b) => distance(a) - distance(b)).slice(0, 7)];
      const shadows = world.shadows.slice().sort((a, b) => {
        const center = volume => [(volume.min[0] + volume.max[0]) / 2, (volume.min[2] + volume.max[2]) / 2];
        const [ax, az] = center(a), [bx, bz] = center(b);
        return (ax - player.x) ** 2 + (az - player.z) ** 2 - (bx - player.x) ** 2 - (bz - player.z) ** 2;
      }).slice(0, 12);
      renderer.begin(origin(), player.yaw, player.pitch, lights, shadows, time);
      const seaX = Math.floor((player.x + SEA_TILE_STEP / 2) / SEA_TILE_STEP) * SEA_TILE_STEP;
      const seaZ = Math.floor((player.z + SEA_TILE_STEP / 2) / SEA_TILE_STEP) * SEA_TILE_STEP;
      renderer.draw(house);
      renderer.draw(ocean, [seaX, 0, seaZ]);
      world.doors.forEach((door, i) => renderer.draw(doors[i], door.hinge, door.base + door.angle));
      renderer.draw(fire);
      if (openSky) {
        for (let cloud = 0; cloud < clouds.length; cloud++) {
          const phase = (time * .00024 + cloud * .173) % 1;
          const x = -42 + phase * 84;
          const z = 9 + cloud * 6.8 + Math.sin(time * .00013 + cloud) * .8;
          renderer.draw(clouds[cloud], [x, 9.3 + cloud % 3 * 1.25, z], Math.sin(time * .0001 + cloud) * .025);
        }
        for (let bird = 0; bird < 3; bird++) {
          const t = time * .00032 + bird * 1.74;
          renderer.draw(flying[Math.floor(time / 156 + bird) % 2],
            [6.9 * Math.cos(t), 4.31 + Math.sin(t * 1.7 + bird) * .56, 18.3 + 5.5 * Math.sin(t)],
            Math.atan2(-6.9 * Math.sin(t), 5.5 * Math.cos(t)));
        }
        for (let fish = 0; fish < koi.length; fish++) {
          const t = time * (.00047 + fish * .00006) + fish * 2.1;
          const x = 4.15 + fish * 2.17 + Math.sin(t) * 1.22;
          const z = 17.4 + fish * 2.12 + Math.cos(t * .81) * .75;
          renderer.draw(koi[fish][Math.floor(time / 230 + fish) % 2], [x, -.025, z], Math.sin(t) * .72);
        }
        const blossomTrees = [[-5.5, 13.3], [15.9, 17.1], [-12.4, 28.3], [15.2, 32.9],
          [-6.7, 36.6], [-29.2, 44.7], [-30.7, 62.3], [.4, 68.1], [27.2, 68.2]];
        for (let petal = 0; petal < 24; petal++) {
          const [sourceX, sourceZ] = blossomTrees[petal % blossomTrees.length];
          const phase = petal * 1.73, fall = (time * .000085 + petal * .137) % 1;
          const drift = time * .00025 + phase;
          renderer.draw(petals, [sourceX + Math.sin(drift) * 1.35,
            3.0 - fall * 2.85 + Math.sin(drift * 1.6) * .16,
            sourceZ + fall * 4.3 + Math.cos(drift) * .76], drift);
        }
        for (let tree = 0; tree < canopies.length; tree++) {
          const canopy = world.canopies[tree], sway = Math.sin(time * .00072 + canopy.phase);
          renderer.draw(canopies[tree], [canopy.x + sway * .075, sway * .018, canopy.z + Math.cos(time * .00053 + canopy.phase) * .045]);
        }
        for (let butterfly = 0; butterfly < 7; butterfly++) {
          const t = time * (.00034 + butterfly % 3 * .000045) + butterfly * 1.93;
          const x = -27 + butterfly * 8.1 + Math.sin(t * 1.4) * 1.45;
          const z = 40 + butterfly * 3.3 + Math.cos(t) * 1.15;
          renderer.draw(butterflies[butterfly % butterflies.length],
            [x, 1.05 + Math.sin(t * 2.1) * .52, z], Math.sin(t * 1.4) * .62);
        }
        for (let insect = 0; insect < 3; insect++) {
          const t = time * (.00058 + insect * .00007) + insect * 2.2;
          renderer.draw(dragonfly, [-7.8 + Math.sin(t) * 2.1, .74 + Math.sin(t * 2.7) * .42,
            38 + insect * 4.4 + Math.cos(t * .8) * 1.9], Math.atan2(Math.cos(t) * 2.1, Math.sin(t) * 1.7));
        }
        for (let amphibian = 0; amphibian < world.frogPositions.length; amphibian++) {
          const [x, z] = world.frogPositions[amphibian];
          const hop = Math.max(0, Math.sin(time * .0011 + amphibian * 2.7)) ** 8;
          renderer.draw(frogs, [x, -.105 + hop * .15, z], Math.sin(time * .0007 + amphibian) * .12);
        }
        for (let glow = 0; glow < fireflies.length; glow++) {
          const bug = world.fireflies[glow], t = time * .00048 + bug.phase;
          const blink = .34 + .66 * Math.max(0, Math.sin(time * .002 + bug.phase));
          renderer.draw(fireflies[glow], [bug.x + Math.sin(t) * .9, .48 + blink * .5 + Math.sin(t * 1.6) * .18,
            bug.z + Math.cos(t * .8) * .85]);
        }
        for (let ornament = 0; ornament < ornaments.length; ornament++) {
          const item = world.ornaments[ornament];
          const sway = item.kind === 'chimes' ? Math.sin(time * .0022) * .09 : 0;
          renderer.draw(ornaments[ornament], item.position, sway);
        }
        if (time < world.suikinkutsu.pulseUntil) {
          const age = 1 - (world.suikinkutsu.pulseUntil - time) / 1800;
          const ring = Math.min(world.suikinkutsu.rippleRings.length - 1, Math.floor(age * world.suikinkutsu.rippleRings.length));
          renderer.draw(basinRipples[ring], [world.suikinkutsu.x, .835, world.suikinkutsu.z]);
        }
        if (zone === '花园' || zone === '泳池') birdSong(time);
      }
      drawMap(world, zone);
      updateAffordance(sitting ? null : findTarget(world, sight()));
      lastSceneFrame = time;
      redraw = false;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch(error => {
  console.error(error);
  capture.hidden = true;
  reticle.hidden = true;
  announce('小屋启动失败。请用支持 WebGL 2 的浏览器重新打开。');
  clearTimeout(noticeTimer);
});
