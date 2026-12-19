// Ember Flight Run — game shell: state, physics, input, screens.
// You are the dawn courier of Ember Valley: thread the nine glowing
// sky-rings strung over the river, mind your fuel and your airspeed,
// then put the little plane down gently on the strip at the valley's end.
import { buildWorld, centreX, hillHeight, PALETTES, WORLD } from './world.js';
import { drawSky, drawWorld, projector, VIEW } from './scene.js';
import { drawPlane } from './plane.js';
import { drawHud } from './hud.js';
import { FlightAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261219;
const shot = params.get('shot');
const audio = new FlightAudio();

const world = buildWorld(seed);
const S = {
  mode: 'menu', // menu | fly | pause | over | win
  palette: 'dawn',
  x: centreX(0), y: 260, z: 0,
  vx: 0, vy: 0, speed: 58,
  bank: 0, pitch: 0, throttle: 0.68,
  fuel: 1, hull: 1, score: 0, combo: 0,
  elapsed: 0, ringsTaken: 0, ringsTotal: world.rings.length,
  objective: '', warning: '', toast: '', toastUntil: 0,
  nextRing: null, rings: world.rings,
  shake: 0, stallBeepAt: 0, endReason: '', landed: false,
  mouseBank: null, mousePitch: null, mouseAt: -9,
};
const keys = new Set();
const particles = [];
let tGlobal = 0;

function nextRing() {
  return world.rings.find((r) => !r.taken && !r.missed) || null;
}
function refreshObjective() {
  const r = nextRing();
  S.nextRing = r;
  S.objective = r
    ? `Thread ring ${r.id + 1} of ${S.ringsTotal} — follow the river`
    : 'All rings threaded — land on the strip!';
}
function toast(msg, dur = 2.6) {
  S.toast = msg;
  S.toastUntil = tGlobal + dur;
}

function reset() {
  const fresh = buildWorld(seed);
  world.rings = fresh.rings; world.villages = fresh.villages;
  world.trees = fresh.trees; world.clouds = fresh.clouds;
  world.balloons = fresh.balloons; world.fields = fresh.fields;
  S.rings = world.rings;
  Object.assign(S, {
    mode: 'fly', palette: 'dawn', x: centreX(0), y: 260, z: 0,
    vx: 0, vy: 0, speed: 58, bank: 0, pitch: 0, throttle: 0.68,
    fuel: 1, hull: 1, score: 0, combo: 0, elapsed: 0, ringsTaken: 0,
    warning: '', toast: '', shake: 0, endReason: '', landed: false,
  });
  particles.length = 0;
  refreshObjective();
  toast('Dawn run started — ring 1 ahead, follow the river');
}

// Composed scenes for screenshots (and a nice way to preview the valley):
// the plane holds its pose while the world stays alive around it.
function setupShot(name) {
  S.mode = 'fly';
  const ring = world.rings[2];
  if (name === 'cover') {
    S.palette = 'dawn';
    S.z = ring.z - 470; S.x = ring.x - 105; S.y = ring.y - 34;
    S.bank = 0.22; S.pitch = 0.05; S.speed = 64; S.throttle = 0.74;
    S.score = 1250; S.ringsTaken = 2; S.elapsed = 96;
    world.rings[0].taken = true; world.rings[1].taken = true;
  } else if (name === 'rings') {
    S.palette = 'day';
    const r = world.rings[4];
    S.z = r.z - 470; S.x = r.x + 95; S.y = r.y - 28;
    S.bank = -0.3; S.pitch = 0.1; S.speed = 71; S.throttle = 0.82;
    S.score = 3400; S.ringsTaken = 4; S.elapsed = 214;
    world.rings.forEach((g, i) => { if (i < 4) g.taken = true; });
  } else if (name === 'landing') {
    S.palette = 'dusk';
    S.z = WORLD.stripZ - 540; S.x = centreX(WORLD.stripZ) + 58; S.y = 84;
    S.bank = 0.06; S.pitch = -0.12; S.speed = 47; S.throttle = 0.34;
    S.score = 7850; S.ringsTaken = 9; S.elapsed = 402;
    world.rings.forEach((g) => { g.taken = true; });
  } else if (name === 'night') {
    S.palette = 'night';
    const r = world.rings[6];
    S.z = r.z - 520; S.x = r.x - 92; S.y = r.y - 26;
    S.bank = 0.34; S.pitch = 0.02; S.speed = 59; S.throttle = 0.66;
    S.score = 5120; S.ringsTaken = 6; S.elapsed = 318;
    world.rings.forEach((g, i) => { if (i < 6) g.taken = true; });
  }
  S.fuel = 0.72; S.hull = 0.94;
  refreshObjective();
  if (name === 'landing') S.objective = 'Final approach — ease her onto the strip';
}
if (shot) setupShot(shot); else refreshObjective();

function burst(x, y, z, color, n = 42) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 14 + Math.random() * 46;
    particles.push({
      x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (Math.random() - 0.5) * 30,
      life: 0.9 + Math.random() * 0.7, age: 0, color, size: 2 + Math.random() * 3.4,
    });
  }
}

function endGame(win, reason) {
  S.mode = win ? 'win' : 'over';
  S.endReason = reason;
  if (win) {
    const bonus = Math.round(S.fuel * 900 + S.hull * 700 + S.ringsTaken * 150);
    S.score += bonus;
    audio.fanfare();
  } else {
    audio.thud();
    S.shake = 14;
  }
  audio.update(0, 0, false);
}

function step(dt) {
  if (S.mode !== 'fly' || shot) return;
  S.elapsed += dt;
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowUp') || keys.has('KeyW') && keys.has('ShiftLeft');
  const climbKey = keys.has('ArrowUp');
  const diveKey = keys.has('ArrowDown');
  const thrUp = keys.has('KeyW') || keys.has('Equal');
  const thrDn = keys.has('KeyS') || keys.has('Minus');

  let targetBank = 0, targetPitch = 0;
  if (left) targetBank -= 0.85;
  if (right) targetBank += 0.85;
  if (climbKey) targetPitch += 0.55;
  if (diveKey) targetPitch -= 0.55;
  if (!left && !right && !climbKey && !diveKey && tGlobal - S.mouseAt < 2.5 && S.mouseBank !== null) {
    targetBank = S.mouseBank;
    targetPitch = S.mousePitch;
  }
  if (thrUp) S.throttle = Math.min(1, S.throttle + dt * 0.55);
  if (thrDn) S.throttle = Math.max(0, S.throttle - dt * 0.55);
  if (S.fuel <= 0) S.throttle = 0;

  S.bank += (targetBank - S.bank) * Math.min(1, dt * 4.2);
  S.pitch += (targetPitch - S.pitch) * Math.min(1, dt * 3.4);

  const stalled = S.speed < 36;
  const targetSpeed = 26 + S.throttle * 96 - S.pitch * 34 - Math.abs(S.bank) * 7;
  S.speed += (targetSpeed - S.speed) * Math.min(1, dt * 0.55);
  S.vx = S.bank * S.speed * 0.62;
  S.vy = S.pitch * S.speed * 0.42 - (stalled ? (36 - S.speed) * 0.85 : 0) - (S.fuel <= 0 ? 2.4 : 0);
  const prevZ = S.z;
  S.x += S.vx * dt;
  S.y += S.vy * dt;
  S.z += S.speed * dt;
  S.y = Math.min(S.y, 980);
  // hills gently push the courier back toward the valley heart
  const off = S.x - centreX(S.z);
  if (Math.abs(off) > WORLD.valleyHalf) {
    S.x -= Math.sign(off) * (Math.abs(off) - WORLD.valleyHalf) * dt * 1.6;
    S.bank -= Math.sign(off) * dt * 0.5;
  }
  S.fuel = Math.max(0, S.fuel - dt * (0.0022 + S.throttle * 0.0062));

  // rings: judged as the plane crosses each hoop's plane
  for (const ring of world.rings) {
    if (ring.taken || ring.missed) continue;
    if (prevZ < ring.z && S.z >= ring.z) {
      const d = Math.hypot(S.x - ring.x, S.y - ring.y);
      if (d < ring.r) {
        ring.taken = true;
        S.ringsTaken++;
        S.combo++;
        const gained = 400 + S.combo * 120 + Math.round((1 - d / ring.r) * 300);
        S.score += gained;
        burst(ring.x, ring.y, ring.z, '#ffd97a');
        audio.ring(S.combo);
        toast(d < ring.r * 0.35 ? `Dead centre! +${gained}` : `Ring ${ring.id + 1} threaded! +${gained}`);
      } else {
        ring.missed = true;
        S.combo = 0;
        audio.miss();
        toast(`Ring ${ring.id + 1} missed — the valley forgives, keep flying`);
      }
      refreshObjective();
    }
  }

  // ground contact: a landing on the strip, a scrape, or a crash
  const groundY = hillHeight(S.x, S.z) + 4;
  const onStrip = S.z > WORLD.stripZ && S.z < WORLD.stripZ + WORLD.stripLength
    && Math.abs(S.x - centreX(WORLD.stripZ)) < 56;
  if (S.y <= groundY) {
    if (onStrip && S.vy > -13 && S.speed < 88 && Math.abs(S.bank) < 0.5) {
      S.y = groundY; S.landed = true;
      endGame(true, S.ringsTaken === S.ringsTotal
        ? 'Every ring threaded and a greaser of a landing. The valley mail is delivered!'
        : `Down safe with ${S.ringsTaken} of ${S.ringsTotal} rings. The mail still got through.`);
      return;
    }
    if (S.vy < -17 || S.speed > 105 || Math.abs(S.bank) > 0.95) {
      S.y = groundY;
      burst(S.x, S.y + 6, S.z + 30, '#ff9e6a', 60);
      endGame(false, onStrip ? 'You arrived too hot and too steep — the strip is unforgiving.' : 'The valley floor rose up to meet you.');
      return;
    }
    // gentle scrape: bounce, lose hull, keep flying if she can
    S.y = groundY + 7;
    S.vy = Math.abs(S.vy) * 0.35 + 5;
    S.hull -= 0.16 + Math.abs(S.vy) * 0.004;
    S.shake = 8;
    audio.thud();
    toast('Scraped the ground — hull groaning, climb away!');
    if (S.hull <= 0) { endGame(false, 'One scrape too many — she settles into the meadow.'); return; }
  }
  if (S.z > WORLD.length + 2600) {
    endGame(false, 'You flew past the strip into the high hills as the light failed.');
    return;
  }

  S.warning = stalled ? '⚠ STALL — nose down, add power'
    : S.fuel < 0.14 ? '⚠ FUEL LOW — the strip is your friend'
    : S.y < hillHeight(S.x, S.z) + 46 && S.vy < -6 ? '⚠ TERRAIN — climb!'
    : '';
  if (stalled && tGlobal > S.stallBeepAt) { audio.stallBeep(); S.stallBeepAt = tGlobal + 0.55; }
  audio.update(S.throttle, S.speed, true);

  // exhaust puffs + wingtip vapour in hard turns
  if (Math.random() < 0.75) {
    particles.push({
      x: S.x + (Math.random() - 0.5) * 6, y: S.y - 3, z: S.z - 8,
      vx: -S.vx * 0.25, vy: -4 - Math.random() * 3, vz: -26,
      life: 0.85, age: 0, color: 'rgba(240,230,220,0.5)', size: 3 + Math.random() * 4, puff: true,
    });
  }
  if (Math.abs(S.bank) > 0.55 && Math.random() < 0.6) {
    for (const side of [-1, 1]) {
      particles.push({
        x: S.x + side * 34, y: S.y + 2, z: S.z - 4,
        vx: side * 6 - S.vx * 0.3, vy: -2, vz: -30,
        life: 0.6, age: 0, color: 'rgba(255,255,255,0.65)', size: 2.4, puff: true,
      });
    }
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age > p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (!p.puff) p.vy -= 26 * dt;
  }
}

function drawParticles(proj) {
  for (const p of particles) {
    const q = proj.point(p.x, p.y, p.z);
    if (!q) continue;
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, fade) * (p.puff ? 0.5 : 0.95);
    ctx.fillStyle = p.color;
    const r = Math.max(1, p.size * q.s * (p.puff ? 1 + p.age * 2.2 : 1));
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(18,16,34,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 34, 22); ctx.fill();
}

function drawMenu() {
  panel(290, 96, 700, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('T H E   D A W N   C O U R I E R   O F   E M B E R   V A L L E Y', 640, 148);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.shadowColor = 'rgba(255,150,60,0.65)'; ctx.shadowBlur = 26;
  ctx.fillText('Ember Flight Run', 640, 228);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,240,214,0.92)';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Thread nine glowing sky-rings over the river, watch your fuel,', 640, 272);
  ctx.fillText('then land the little mail plane on the strip before the light goes.', 640, 300);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText('Arrow keys / A D — bank and pitch      W / S — throttle', 640, 352);
  ctx.fillText('Mouse steers too · P pauses · M mutes · R restarts', 640, 380);
  const pulse = 0.82 + Math.sin(tGlobal * 3.2) * 0.18;
  ctx.fillStyle = `rgba(228,87,46,${pulse})`;
  ctx.beginPath(); ctx.roundRect(490, 420, 300, 62, 31); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('▶  TAKE OFF', 640, 460);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,214,0.75)';
  ctx.fillText('Press Enter or click — best flown at dawn, coffee in hand', 640, 522);
}

function drawEnd() {
  panel(340, 150, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = S.mode === 'win' ? '#7fe6a8' : '#ff9e6a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.shadowColor = 'rgba(255,170,80,0.6)'; ctx.shadowBlur = 22;
  ctx.fillText(S.mode === 'win' ? 'Mail Delivered!' : 'Flight Over', 640, 238);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,240,214,0.94)';
  ctx.font = '18px system-ui, sans-serif';
  const words = S.endReason.split(' ');
  let line = '', ly = 286;
  for (const w of words) {
    if ((line + ' ' + w).length > 52) { ctx.fillText(line, 640, ly); ly += 27; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) ctx.fillText(line, 640, ly);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(`Score ${S.score}`, 640, ly + 58);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,214,0.9)';
  ctx.fillText(`Rings ${S.ringsTaken}/${S.ringsTotal} · Fuel ${Math.round(S.fuel * 100)}% · Hull ${Math.round(S.hull * 100)}%`, 640, ly + 92);
  ctx.fillStyle = 'rgba(228,87,46,0.95)';
  ctx.beginPath(); ctx.roundRect(500, ly + 116, 280, 54, 27); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('↻  FLY AGAIN (R)', 640, ly + 151);
}

function render() {
  const pal = PALETTES[S.palette];
  const shakeX = S.shake > 0 ? (Math.random() - 0.5) * S.shake : 0;
  const shakeY = S.shake > 0 ? (Math.random() - 0.5) * S.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(ctx, pal, S, tGlobal, S.palette);
  const proj = projector(S, tGlobal);
  drawWorld(ctx, pal, world, S, proj, tGlobal, S.palette, S.nextRing ? S.nextRing.id : -1);
  drawParticles(proj);
  // speed streaks at the frame edges when she is really moving
  if (S.speed > 78 && S.mode === 'fly') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + tGlobal * 0.7;
      const r0 = 430 + ((i * 97 + tGlobal * 900) % 160);
      const cxp = 640 + Math.cos(a) * r0, cyp = 360 + Math.sin(a) * r0 * 0.62;
      ctx.beginPath();
      ctx.moveTo(cxp, cyp);
      ctx.lineTo(cxp + Math.cos(a) * 44, cyp + Math.sin(a) * 28);
      ctx.stroke();
    }
  }
  const planeY = 448 - S.pitch * 46 + Math.sin(tGlobal * 2.1) * 3;
  drawPlane(ctx, 640 - S.bank * 30, planeY, 0.94, S, tGlobal);
  ctx.restore();
  // soft vignette to seat the scene
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(10,8,24,0)');
  vig.addColorStop(1, 'rgba(10,8,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  if (S.mode === 'menu') drawMenu();
  else {
    drawHud(ctx, S, tGlobal);
    if (S.mode === 'pause') {
      panel(440, 250, 400, 190);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff6e0';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.fillText('Paused', 640, 330);
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,240,214,0.9)';
      ctx.fillText('P or Enter to resume · R to restart', 640, 376);
    }
    if (S.mode === 'over' || S.mode === 'win') drawEnd();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tGlobal += dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 26);
  step(dt);
  stepParticles(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// --- input ---
function startFromGesture() {
  audio.start();
  if (S.mode === 'menu' || S.mode === 'over' || S.mode === 'win') reset();
  else if (S.mode === 'pause') S.mode = 'fly';
}
canvas.addEventListener('pointerdown', startFromGesture);
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
  const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
  S.mouseBank = Math.max(-0.85, Math.min(0.85, nx * 1.15));
  S.mousePitch = Math.max(-0.55, Math.min(0.55, -ny * 0.8));
  S.mouseAt = tGlobal;
});
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Enter' || e.code === 'Space') startFromGesture();
  if (e.code === 'KeyR') { audio.start(); reset(); }
  if (e.code === 'KeyP') {
    if (S.mode === 'fly') { S.mode = 'pause'; audio.update(0, 0, false); }
    else if (S.mode === 'pause') S.mode = 'fly';
  }
  if (e.code === 'KeyM') {
    audio.start();
    toast(audio.toggleMute() ? 'Sound muted' : 'Sound on');
  }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) audio.start();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

// Exposed for smoke tests and curious pilots in the console.
window.emberFlight = { state: S, world, reset };
