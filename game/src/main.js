// PETALPOST KART GRAND TOUR — 20 circuits x 2 directions = 40 layouts,
// 16 racers, 12 items, 9 surfaces, 8 weathers, 144 medals.
// Drift through petal gates to raise the Bloom Chain, bank petals at the
// finish line for boost and score. Top-down canvas racer, offline, no assets.

import { CIRCUITS, LAYOUTS, RACERS, ITEMS, MEDAL_TOTAL, medalFor } from './data.js';
import { buildTrack, trackPoint, curvatureAt, seededRandom } from './track.js';
import { ValleyAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const audio = new ValleyAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const SAVE_KEY = 'petalpost-kart-save-v1';
function loadSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) || { medals: {}, unlocked: 1, bankedTotal: 0 };
  } catch {
    return { medals: {}, unlocked: 1, bankedTotal: 0 };
  }
}
const save = loadSave();
function storeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  audio.ensure();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  handleMenuKey(e.key.toLowerCase());
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => { audio.ensure(); handleMenuKey('enter'); });

const state = {
  screen: 'title', // title | circuits | grid | race | podium
  layoutIndex: 0,
  cursor: 0,
  paused: false,
  time: 0,
  countdown: 0,
  message: '',
  messageTimer: 0,
  results: [],
};

let race = null;

function startRace(layoutIndex, demo = {}) {
  const layout = LAYOUTS[layoutIndex];
  const circuit = layout.circuit;
  const track = buildTrack(circuit, layout.reverse);
  const rand = seededRandom(circuit.seed * 7 + (layout.reverse ? 3 : 0));
  const karts = RACERS.map((r, i) => ({
    ...r,
    index: i,
    dist: -40 - Math.floor(i / 2) * 56,
    lateral: (i % 2 === 0 ? -1 : 1) * 34,
    speed: 0,
    lap: 1,
    finished: false,
    finishTime: 0,
    item: null,
    boostTimer: 0,
    spinTimer: 0,
    shield: false,
    driftCharge: 0,
    drifting: false,
    chain: 1,
    petals: 0,
    banked: 0,
    aiPhase: rand() * Math.PI * 2,
    aiLine: (rand() - 0.5) * 70,
  }));
  const gates = [];
  for (let i = 0; i < 10; i++) {
    gates.push({ dist: (track.length / 10) * i + track.length / 20, lateral: (rand() - 0.5) * 80, hitLap: 0 });
  }
  const boxes = [];
  for (let i = 0; i < 8; i++) {
    for (const lat of [-44, 0, 44]) boxes.push({ dist: (track.length / 8) * i + 120, lateral: lat, taken: 0 });
  }
  const slicks = [];
  race = {
    layout, circuit, track, karts, gates, boxes, slicks,
    clock: 0, laps: circuit.laps, over: false,
  };
  state.screen = demo.screen || 'grid';
  state.countdown = demo.countdown ?? 3.6;
  state.paused = false;
  if (demo.advance) advanceDemo(demo.advance);
  if (demo.chain) {
    const p = karts[0];
    p.chain = demo.chain;
    p.petals = demo.petals || 26;
    p.banked = demo.banked || 34;
    p.drifting = true;
    p.driftCharge = 0.8;
  }
}

// Fast-forward a believable mid-race for screenshots and the attract mode.
function advanceDemo(seconds) {
  state.screen = 'race';
  state.countdown = 0;
  for (let t = 0; t < seconds; t += 1 / 30) updateRace(1 / 30, true);
}

function player() { return race.karts[0]; }

function standings() {
  return [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}

function say(text) {
  state.message = text;
  state.messageTimer = 2.4;
}

function useItem(kart) {
  if (!kart.item || kart.finished) return;
  const item = kart.item;
  kart.item = null;
  const order = standings();
  const place = order.indexOf(kart) + 1;
  if (item.id === 'boost' || item.id === 'bell') kart.boostTimer = item.id === 'bell' ? 3.2 : 1.8;
  else if (item.id === 'stamp') { kart.boostTimer = 4; kart.shield = true; }
  else if (item.id === 'shield') kart.shield = true;
  else if (item.id === 'slick' || item.id === 'can') {
    race.slicks.push({ dist: kart.dist - 30, lateral: kart.lateral, owner: kart.index, ttl: 14 });
  } else if (item.id === 'seedbomb' || item.id === 'jam' || item.id === 'bees') {
    const target = item.id === 'bees' ? order[0] : order[Math.max(0, place - 2)];
    if (target && target !== kart) spinKart(target);
  } else if (item.id === 'spring') { kart.dist += 130; kart.boostTimer = 1.2; }
  else if (item.id === 'horn') {
    for (const other of race.karts) {
      if (other !== kart && Math.abs(other.dist - kart.dist) < 160) other.lateral += other.lateral > kart.lateral ? 46 : -46;
    }
  } else if (item.id === 'envelope') {
    kart.banked += kart.petals * 2;
    kart.petals = 0;
    if (kart.player) { say('Golden Envelope: petals banked double!'); audio.bank(); }
  }
  if (kart.player && item.id !== 'envelope') { say(item.name + '!'); audio.item(); }
}

function spinKart(kart) {
  if (kart.shield) { kart.shield = false; return; }
  kart.spinTimer = 1.1;
  kart.chain = 1;
  kart.petals = Math.floor(kart.petals / 2);
  if (kart.player) { say('Spun! Bloom Chain wilted to x1'); audio.spin(); }
}

function updateKart(kart, dt, demo) {
  const { track, circuit } = race;
  const grip = circuit.surface.grip * circuit.weather.gripMul;
  const topSpeed = 560 * (kart.player ? 1 : kart.skill);
  let throttle = 0;
  let steer = 0;
  let wantDrift = false;

  if (kart.player && !demo) {
    if (keys.has('arrowup') || keys.has('w')) throttle = 1;
    if (keys.has('arrowdown') || keys.has('s')) throttle = -0.55;
    if (keys.has('arrowleft') || keys.has('a')) steer = -1;
    if (keys.has('arrowright') || keys.has('d')) steer = 1;
    wantDrift = keys.has('shift') || keys.has(' ');
    if (keys.has('e') || keys.has('enter')) { useItem(kart); keys.delete('e'); keys.delete('enter'); }
  } else {
    // AI (and demo autopilot): follow a racing line, brake for curvature,
    // rubber-band gently so the pack stays a race, use items sometimes.
    const curve = curvatureAt(track, kart.dist + kart.speed * 0.55);
    throttle = curve > 0.55 ? 0.35 : 1;
    const targetLine = kart.aiLine + Math.sin(race.clock * 0.35 + kart.aiPhase) * 26;
    steer = Math.max(-1, Math.min(1, (targetLine - kart.lateral) / 60));
    wantDrift = curve > 0.34 && kart.speed > 330;
    const leader = Math.max(...race.karts.map((k) => k.dist));
    const gap = leader - kart.dist;
    kart.rubber = kart.player ? 1 : 1 + Math.max(-0.035, Math.min(0.06, gap / 26000));
    if (kart.item && Math.random() < dt * 0.22) useItem(kart);
  }

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.speed = Math.max(0, kart.speed - 620 * dt);
    kart.drifting = false;
  } else {
    const boosting = kart.boostTimer > 0;
    if (boosting) kart.boostTimer -= dt;
    const cap = topSpeed * (kart.rubber || 1) * (boosting ? 1.42 : 1);
    if (throttle > 0) kart.speed += (boosting ? 520 : 330) * throttle * dt;
    else if (throttle < 0) kart.speed += 460 * throttle * dt;
    kart.speed -= kart.speed * (wantDrift ? 0.32 : 0.16) * dt;
    kart.speed = Math.max(-90, Math.min(cap, kart.speed));

    const wasDrifting = kart.drifting;
    kart.drifting = wantDrift && Math.abs(steer) > 0.2 && kart.speed > 240;
    if (kart.drifting) {
      kart.driftCharge = Math.min(1.4, kart.driftCharge + dt * grip);
      kart.lateral += steer * 215 * dt;
    } else {
      if (wasDrifting && kart.driftCharge > 0.45) {
        kart.boostTimer = Math.max(kart.boostTimer, kart.driftCharge * 1.15);
        if (kart.player) audio.boost();
      }
      kart.driftCharge = 0;
      kart.lateral += steer * 265 * grip * dt * Math.min(1, Math.abs(kart.speed) / 300 + 0.25);
    }
  }

  const halfRoad = track.width / 2 - 16;
  if (Math.abs(kart.lateral) > halfRoad) {
    kart.lateral = Math.sign(kart.lateral) * halfRoad;
    kart.speed *= 1 - 0.9 * dt; // verge scrub
  }

  const before = kart.dist;
  kart.dist += kart.speed * dt;
  const lapLength = track.length;
  const lapBefore = Math.floor(before / lapLength);
  const lapAfter = Math.floor(kart.dist / lapLength);
  if (lapAfter > lapBefore && kart.dist > 0) {
    // Crossing the finish line banks the petals at the current chain.
    if (kart.petals > 0) {
      const gained = kart.petals * kart.chain;
      kart.banked += gained;
      kart.boostTimer = Math.max(kart.boostTimer, Math.min(2.6, 0.5 + kart.chain * 0.42));
      if (kart.player) { say(`Banked ${gained} petals at x${kart.chain} — boost!`); audio.bank(); }
      kart.petals = 0;
    }
    kart.lap = lapAfter + 1;
    if (lapAfter >= race.laps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = race.clock;
      if (kart.player) finishRace();
    } else if (kart.player && lapAfter === race.laps - 1) {
      say('Final lap!');
    }
  }

  // Petal gates: drift (or pass close) through one to raise the chain.
  for (const gate of race.gates) {
    const gateDist = gate.dist + lapBefore * lapLength;
    if (before < gateDist && kart.dist >= gateDist && Math.abs(kart.lateral - gate.lateral) < 52) {
      if (kart.drifting) {
        kart.chain = Math.min(5, kart.chain + 1);
        kart.petals += 4 + kart.chain * 2;
        if (kart.player) { say(`Petal gate! Bloom Chain x${kart.chain}`); audio.gate(kart.chain); }
      } else {
        kart.petals += 3;
      }
    }
  }
  // Item boxes.
  if (!kart.item) {
    for (const box of race.boxes) {
      const boxDist = box.dist + lapBefore * lapLength;
      if (before < boxDist && kart.dist >= boxDist && Math.abs(kart.lateral - box.lateral) < 40 && race.clock - box.taken > 6) {
        box.taken = race.clock;
        const order = standings();
        const place = order.indexOf(kart) + 1;
        const pool = place <= 3 ? ITEMS.slice(0, 6) : ITEMS;
        kart.item = pool[Math.floor(Math.random() * pool.length)];
        if (kart.player) { say('Got ' + kart.item.name); audio.item(); }
        break;
      }
    }
  }
  // Honey slicks.
  for (const slick of race.slicks) {
    if (slick.owner !== kart.index && Math.abs(slick.dist - kart.dist) < 26 && Math.abs(slick.lateral - kart.lateral) < 34) {
      spinKart(kart);
      slick.ttl = 0;
    }
  }
}

function updateRace(dt, demo = false) {
  if (!race || race.over) return;
  race.clock += dt;
  for (const kart of race.karts) if (!kart.finished) updateKart(kart, dt, demo);
  race.slicks = race.slicks.filter((s) => (s.ttl -= dt) > 0);
  const p = player();
  audio.setEngine(Math.abs(p.speed) / 620, p.drifting);
  audio.updateMusic(dt, true);
}

function finishRace() {
  race.over = true;
  // AI karts finish on projected times so the podium is complete.
  for (const kart of race.karts) {
    if (!kart.finished) {
      const remaining = race.laps * race.track.length - kart.dist;
      kart.finishTime = race.clock + remaining / Math.max(180, kart.speed);
      kart.finished = true;
    }
  }
  state.results = standings();
  const place = state.results.indexOf(player()) + 1;
  const medal = medalFor(state.layoutIndex, place, player().banked);
  if (medal) {
    const rank = { bronze: 1, silver: 2, gold: 3 };
    const prev = save.medals[state.layoutIndex];
    if (!prev || rank[medal] > rank[prev]) save.medals[state.layoutIndex] = medal;
  }
  save.unlocked = Math.min(LAYOUTS.length, Math.max(save.unlocked, state.layoutIndex + 2));
  save.bankedTotal += player().banked;
  storeSave();
  state.screen = 'podium';
  audio.fanfare();
}

function handleMenuKey(key) {
  if (key === 'm') { say(audio.toggleMute() ? 'Muted' : 'Sound on'); return; }
  if (state.screen === 'title') {
    if (key === 'enter' || key === ' ') state.screen = 'circuits';
  } else if (state.screen === 'circuits') {
    if (key === 'arrowdown' || key === 's') state.cursor = Math.min(LAYOUTS.length - 1, state.cursor + 1);
    if (key === 'arrowup' || key === 'w') state.cursor = Math.max(0, state.cursor - 1);
    if (key === 'arrowright' || key === 'd') state.cursor = Math.min(LAYOUTS.length - 1, state.cursor + 5);
    if (key === 'arrowleft' || key === 'a') state.cursor = Math.max(0, state.cursor - 5);
    if (key === 'enter' || key === ' ') {
      state.layoutIndex = state.cursor;
      startRace(state.layoutIndex);
    }
  } else if (state.screen === 'race' || state.screen === 'grid') {
    if (key === 'p') state.paused = !state.paused;
    if (key === 'r') startRace(state.layoutIndex);
    if (key === 'escape') state.screen = 'circuits';
  } else if (state.screen === 'podium') {
    if (key === 'enter' || key === ' ') state.screen = 'circuits';
    if (key === 'r') startRace(state.layoutIndex);
  }
}

// ---------- drawing ----------

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, color = '#fff', align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(30,40,20,0.55)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawKart(x, y, angle, color, scale = 1, label = '') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(2, 5, 24, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  for (const [wx, wy] of [[-15, -14], [13, -14], [-15, 14], [13, 14]]) {
    roundRect(wx - 7, wy - 5, 14, 10, 4); ctx.fill();
  }
  ctx.fillStyle = color;
  roundRect(-22, -13, 44, 26, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(2, -9, 15, 18, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(-4, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6d7b0';
  ctx.beginPath(); ctx.arc(-4, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  roundRect(-24, -15, 8, 30, 3); ctx.fill();
  ctx.restore();
  if (label) text(label, x, y - 30 * scale, 15, '#fff');
}

function drawWorld() {
  const { track, circuit } = race;
  const focus = player();
  const cam = trackPoint(track, focus.dist, focus.lateral * 0.55);
  const zoom = 0.92;
  const toScreen = (pt) => ({
    x: W / 2 + (pt.x - cam.x) * zoom,
    y: H / 2 + 40 + (pt.y - cam.y) * zoom,
  });

  // Valley grass with mowing stripes and scattered garden detail.
  ctx.fillStyle = '#7fae56';
  ctx.fillRect(0, 0, W, H);
  const rand = seededRandom(circuit.seed + 99);
  for (let i = 0; i < 130; i++) {
    const gx = ((rand() * 5200 - cam.x * zoom) % (W + 160) + W + 160) % (W + 160) - 80;
    const gy = ((rand() * 5200 - cam.y * zoom) % (H + 160) + H + 160) % (H + 160) - 80;
    ctx.fillStyle = i % 3 ? 'rgba(90,140,60,0.5)' : 'rgba(240,200,220,0.75)';
    ctx.beginPath(); ctx.arc(gx, gy, i % 3 ? 13 : 4, 0, Math.PI * 2); ctx.fill();
  }

  // Track ribbon: edge, surface, centre dashes.
  const drawRibbon = (width, color, dash) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * zoom;
    ctx.setLineDash(dash || []);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    track.samples.forEach((s, i) => {
      const p = toScreen(s);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  };
  drawRibbon(track.width + 26, circuit.surface.edge);
  drawRibbon(track.width, circuit.surface.color);
  drawRibbon(5, 'rgba(255,255,255,0.75)', [26, 30]);

  // Start/finish chequers.
  const start = trackPoint(track, 0, 0);
  const sp = toScreen(start);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(start.angle);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 10; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#222' : '#fff';
      ctx.fillRect(-9 + r * 9, -track.width / 2 + c * (track.width / 10), 9, track.width / 10);
    }
  }
  ctx.restore();

  // Petal gates: two posts and a blossom arch marker.
  for (const gate of race.gates) {
    const gp = toScreen(trackPoint(track, gate.dist, gate.lateral));
    if (gp.x < -90 || gp.x > W + 90 || gp.y < -90 || gp.y > H + 90) continue;
    ctx.strokeStyle = '#d94f8e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(gp.x, gp.y, 34, Math.PI, 0); ctx.stroke();
    for (const side of [-34, 34]) {
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(gp.x + side - 4, gp.y - 6, 8, 30);
      ctx.fillStyle = '#f2a7c3';
      ctx.beginPath(); ctx.arc(gp.x + side, gp.y - 12, 11, 0, Math.PI * 2); ctx.fill();
    }
    text('❀', gp.x, gp.y - 38, 26, '#ffd7e8');
  }

  // Item boxes.
  for (const box of race.boxes) {
    if (race.clock - box.taken <= 6 && race.clock > 0) continue;
    const bp = toScreen(trackPoint(track, box.dist, box.lateral));
    if (bp.x < -60 || bp.x > W + 60 || bp.y < -60 || bp.y > H + 60) continue;
    const bob = Math.sin(state.time * 4 + box.dist) * 3;
    ctx.fillStyle = 'rgba(255,190,60,0.92)';
    roundRect(bp.x - 15, bp.y - 15 + bob, 30, 30, 7); ctx.fill();
    ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 3; ctx.stroke();
    text('?', bp.x, bp.y + 8 + bob, 24, '#7a4a00');
  }

  // Honey slicks.
  for (const slick of race.slicks) {
    const lp = toScreen(trackPoint(track, slick.dist, slick.lateral));
    ctx.fillStyle = 'rgba(240,170,30,0.75)';
    ctx.beginPath(); ctx.ellipse(lp.x, lp.y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Karts, slowest first so the player draws on top.
  const ordered = [...race.karts].sort((a, b) => a.dist - b.dist);
  for (const kart of ordered) {
    const kp = toScreen(trackPoint(track, kart.dist, kart.lateral));
    if (kp.x < -80 || kp.x > W + 80 || kp.y < -80 || kp.y > H + 80) continue;
    const heading = trackPoint(track, kart.dist).angle + (kart.spinTimer > 0 ? state.time * 14 : 0);
    if (kart.boostTimer > 0) {
      ctx.fillStyle = 'rgba(255,150,200,0.55)';
      ctx.beginPath(); ctx.ellipse(kp.x - Math.cos(heading) * 34, kp.y - Math.sin(heading) * 34, 26, 12, heading, 0, Math.PI * 2); ctx.fill();
    }
    if (kart.shield) {
      ctx.strokeStyle = 'rgba(120,200,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(kp.x, kp.y, 34, 0, Math.PI * 2); ctx.stroke();
    }
    drawKart(kp.x, kp.y, heading, kart.color, kart.player ? 1.12 : 1, kart.player ? 'YOU' : '');
  }

  // Weather tint + drifting particles.
  ctx.fillStyle = circuit.weather.tint;
  ctx.fillRect(0, 0, W, H);
  const prand = seededRandom(4242);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < circuit.weather.particles; i++) {
    const px = (prand() * W + state.time * (30 + prand() * 50)) % W;
    const py = (prand() * H + state.time * (55 + prand() * 70)) % H;
    ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHud() {
  const p = player();
  const order = standings();
  const place = order.indexOf(p) + 1;
  const ordinal = ['1st', '2nd', '3rd'][place - 1] || place + 'th';

  ctx.fillStyle = 'rgba(24,36,18,0.72)';
  roundRect(18, 16, 330, 118, 14); ctx.fill();
  text(race.layout.label, 36, 48, 21, '#ffe9a8', 'left');
  text(`${race.circuit.surface.name} · ${race.circuit.weather.name}`, 36, 74, 16, '#d9e8c8', 'left', 'normal');
  text(`LAP ${Math.min(p.lap, race.laps)}/${race.laps}`, 36, 106, 27, '#fff', 'left');
  text(ordinal + ' / 16', 190, 106, 27, place <= 3 ? '#ffd94d' : '#fff', 'left');

  ctx.fillStyle = 'rgba(24,36,18,0.72)';
  roundRect(W - 348, 16, 330, 118, 14); ctx.fill();
  text(`Bloom Chain x${p.chain}`, W - 330, 50, 25, p.chain >= 4 ? '#ff9ecb' : '#ffd7e8', 'left');
  text(`Petals ${p.petals} · Banked ${p.banked}`, W - 330, 80, 19, '#fff', 'left', 'normal');
  // Chain meter.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < p.chain ? '#f27bb1' : 'rgba(255,255,255,0.25)';
    roundRect(W - 330 + i * 58, 94, 48, 16, 8); ctx.fill();
  }

  // Item slot + speed.
  ctx.fillStyle = 'rgba(24,36,18,0.72)';
  roundRect(18, H - 108, 240, 88, 14); ctx.fill();
  text(p.item ? `${p.item.icon} ${p.item.name}` : 'Item: —', 36, H - 68, 20, '#ffe9a8', 'left');
  text(`${Math.round(Math.abs(p.speed) * 0.36)} km/h${p.drifting ? '  DRIFT!' : ''}`, 36, H - 36, 19, '#fff', 'left', 'normal');

  // Live mini-standings, top 5 plus the player.
  ctx.fillStyle = 'rgba(24,36,18,0.6)';
  roundRect(W - 268, H - 208, 250, 188, 14); ctx.fill();
  order.slice(0, 5).forEach((k, i) => {
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(W - 238, H - 178 + i * 32, 8, 0, Math.PI * 2); ctx.fill();
    text(`${i + 1}. ${k.name}`, W - 220, H - 171 + i * 32, 16, k.player ? '#ffd94d' : '#fff', 'left', 'normal');
  });
  if (place > 5) text(`${place}. ${p.name}`, W - 220, H - 171 + 5 * 32, 16, '#ffd94d', 'left', 'normal');

  if (state.messageTimer > 0) text(state.message, W / 2, 92, 30, '#fff2b8');
  // Shortcut hint: the inside verge line is faster but scrubs speed.
  if (p.lap === 1 && race.clock < 9) {
    text('Tip: hold Shift through corners, drift the ❀ gates, bank at the line', W / 2, H - 24, 19, '#fff2b8', 'center', 'normal');
  }
  if (state.paused) text('PAUSED — P to resume', W / 2, H / 2, 44, '#fff');
}

function drawTitle() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#a8d8f0');
  grad.addColorStop(0.55, '#cdeac0');
  grad.addColorStop(1, '#7fae56');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5c8a42';
  ctx.beginPath(); ctx.ellipse(220, 760, 520, 240, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1080, 770, 560, 260, 0, Math.PI, 0); ctx.fill();
  // A parade of the 16 karts across the meadow.
  RACERS.forEach((r, i) => {
    drawKart(120 + i * 68, 560 + Math.sin(i * 1.3) * 22, -0.12, r.color, 0.95);
  });
  text('PETALPOST', W / 2, 150, 92, '#c23a6e');
  text('KART GRAND TOUR', W / 2, 238, 84, '#2e5d2a');
  text('20 circuits x 2 directions = 40 layouts · 16 racers · 12 items', W / 2, 300, 27, '#33451f');
  text('9 surfaces · 8 weathers · 144 medals', W / 2, 338, 27, '#33451f');
  text('Drift the petal gates, raise the Bloom Chain, bank at the line!', W / 2, 392, 24, '#6b4a1f', 'center', 'normal');
  const medals = Object.keys(save.medals).length;
  text(`Medals earned: ${medals} · Petals banked all-time: ${save.bankedTotal}`, W / 2, 438, 21, '#33451f', 'center', 'normal');
  if (Math.floor(state.time * 1.6) % 2 === 0) text('Press ENTER to choose a circuit', W / 2, 660, 30, '#fff');
}

function drawCircuits() {
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(0, 0, W, H);
  text('Choose your layout — 40 in Bramblewick Vale', W / 2, 52, 34, '#ffe9a8');
  const cols = 5;
  const cellW = 238;
  const cellH = 66;
  LAYOUTS.forEach((layout, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 34 + col * cellW;
    const y = 78 + row * cellH;
    const selected = i === state.cursor;
    ctx.fillStyle = selected ? '#f2c14e' : 'rgba(255,255,255,0.1)';
    roundRect(x, y, cellW - 14, cellH - 10, 10); ctx.fill();
    const c = layout.circuit;
    text(layout.label, x + 12, y + 24, 15.5, selected ? '#3a2c00' : '#fff', 'left');
    text(`${c.surface.name} · ${c.weather.name}`, x + 12, y + 44, 12.5, selected ? '#5c4a10' : '#cfe3ba', 'left', 'normal');
    const medal = save.medals[i];
    if (medal) text('●', x + cellW - 34, y + 26, 20, medal === 'gold' ? '#ffd94d' : medal === 'silver' ? '#e8e8e8' : '#e09a5a');
  });
  text('Arrows choose · ENTER race · every circuit also runs in reverse', W / 2, H - 22, 19, '#d9e8c8', 'center', 'normal');
}

function drawGrid() {
  drawWorld();
  ctx.fillStyle = 'rgba(20,30,16,0.55)';
  roundRect(W / 2 - 330, 140, 660, 84, 16); ctx.fill();
  text(race.layout.label, W / 2, 178, 36, '#ffe9a8');
  text(`${race.circuit.cup} · ${race.laps} laps · 16 racers on the grid`, W / 2, 208, 20, '#fff', 'center', 'normal');
  const n = Math.ceil(state.countdown);
  text(state.countdown > 0.6 ? String(Math.min(3, n)) : 'GO!', W / 2, 300, 110, state.countdown > 0.6 ? '#fff' : '#7ee787');
  drawHud();
}

function drawPodium() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f7d774');
  grad.addColorStop(1, '#e88ca0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  text(race.layout.label + ' — Results', W / 2, 64, 40, '#5c2e12');
  const top = state.results.slice(0, 3);
  const podiumX = [W / 2, W / 2 - 270, W / 2 + 270];
  const podiumH = [210, 150, 110];
  const orderIdx = [0, 1, 2];
  for (const slot of orderIdx) {
    const kart = top[slot];
    if (!kart) continue;
    const x = podiumX[slot];
    const baseY = 560;
    ctx.fillStyle = ['#ffd94d', '#e8e8e8', '#e09a5a'][slot];
    roundRect(x - 105, baseY - podiumH[slot], 210, podiumH[slot], 10); ctx.fill();
    text(String(slot + 1), x, baseY - podiumH[slot] + 62, 54, '#5c2e12');
    drawKart(x, baseY - podiumH[slot] - 42, 0, kart.color, 1.5);
    text(kart.name, x, baseY - podiumH[slot] - 96, 22, '#3a2408');
    text(`${kart.finishTime.toFixed(1)}s · banked ${kart.banked}`, x, baseY + 34, 18, '#5c2e12', 'center', 'normal');
  }
  const place = state.results.indexOf(player()) + 1;
  const medal = medalFor(state.layoutIndex, place, player().banked);
  text(
    `You finished ${place}${place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} of 16` +
      (medal ? ` — ${medal} medal!` : '') + ` · petals banked ${player().banked}`,
    W / 2, 640, 27, '#3a2408',
  );
  text('ENTER circuits · R race again', W / 2, 682, 20, '#5c2e12', 'center', 'normal');
  // Confetti petals.
  const rand = seededRandom(777);
  for (let i = 0; i < 90; i++) {
    const px = (rand() * W + state.time * 24) % W;
    const py = (rand() * H + state.time * (36 + rand() * 40)) % H;
    ctx.fillStyle = ['#f27bb1', '#ffd94d', '#fff', '#a8d8f0'][i % 4];
    ctx.beginPath(); ctx.ellipse(px, py, 7, 4, state.time + i, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- main loop ----------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;

  if (state.screen === 'grid') {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after !== before && after >= 0) audio.count(after === 0);
    if (state.countdown <= 0) { state.screen = 'race'; say('GO! Drift the petal gates!'); }
  } else if (state.screen === 'race' && !state.paused) {
    updateRace(dt);
  }

  if (state.screen === 'title') drawTitle();
  else if (state.screen === 'circuits') drawCircuits();
  else if (state.screen === 'grid') drawGrid();
  else if (state.screen === 'race') { drawWorld(); drawHud(); }
  else if (state.screen === 'podium') drawPodium();

  requestAnimationFrame(frame);
}

// Screenshot / demo entry points: ?shot=grid|race|circuits|podium
if (shotMode === 'circuits') {
  state.screen = 'circuits';
  state.cursor = 13;
} else if (shotMode === 'grid') {
  startRace(0, { screen: 'grid', countdown: 2.4 });
} else if (shotMode === 'race') {
  startRace(13, { advance: 13, chain: 4, petals: 26, banked: 34 });
  player().item = ITEMS[0];
  say('Petal gate! Bloom Chain x4');
} else if (shotMode === 'podium') {
  startRace(19, { advance: 30, chain: 5, petals: 0, banked: 88 });
  // Stage a first-place finish for the cover-worthy podium shot.
  const p = player();
  p.dist = race.laps * race.track.length + 10;
  p.lap = race.laps;
  finishRace();
} else {
  state.screen = 'title';
}

requestAnimationFrame(frame);
