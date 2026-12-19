// Ember Valley renderer: a hand-rolled perspective painter. Sky, sun and
// layered ridges first, then ground strips, fields, river, road and strip
// projected from the world, then villages, trees, balloons, rings and
// clouds sorted far-to-near. No images — every pixel is canvas paint.
import { centreX, riverX, hillHeight, makeRng, WORLD } from './world.js';

export const VIEW = { w: 1280, h: 720, focal: 640 };

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t;
  const bl = (a & 255) + ((b & 255) - (a & 255)) * t;
  return `rgb(${r | 0},${g | 0},${bl | 0})`;
}

export function projector(plane, t) {
  const horizon = 318 + plane.pitch * 150 + Math.sin(t * 1.7) * 1.5;
  const cx = VIEW.w / 2 - plane.bank * 46;
  return {
    horizon, cx,
    point(wx, wy, wz) {
      const dz = wz - plane.z;
      if (dz < 6) return null;
      const s = VIEW.focal / dz;
      return { x: cx + (wx - plane.x) * s, y: horizon - (wy - plane.y) * s, s, dz };
    },
  };
}

function ridge(ctx, pal, plane, baseY, amp, color, snow, seed, parallax) {
  const rng = makeRng(seed);
  const peaks = [];
  for (let i = 0; i <= 26; i++) peaks.push(0.35 + rng() * 0.65);
  const off = (-plane.x * parallax - plane.z * parallax * 0.012) % 128;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-160, baseY + 40);
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const x = -160 + i * 64 + off;
    const y = baseY - peaks[i % peaks.length] * amp;
    pts.push([x, y]);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 32, baseY - peaks[i % peaks.length] * amp * 0.45);
  }
  ctx.lineTo(VIEW.w + 160, baseY + 40);
  ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = snow;
    for (const [x, y] of pts) {
      if (y > baseY - amp * 0.62) continue;
      ctx.beginPath();
      ctx.moveTo(x - 17, y + 24); ctx.lineTo(x, y); ctx.lineTo(x + 17, y + 24);
      ctx.lineTo(x + 6, y + 17); ctx.lineTo(x, y + 25); ctx.lineTo(x - 7, y + 16);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawSky(ctx, pal, plane, t, mode) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.45, pal.skyMid);
  g.addColorStop(0.78, pal.skyLow);
  g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  if (mode === 'night') {
    const rng = makeRng(4242);
    for (let i = 0; i < 190; i++) {
      const x = rng() * VIEW.w, y = rng() * 340, r = rng() * 1.6 + 0.4;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + rng() * 0.6})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    }
  }
  // sun (or moon) low over the valley mouth, drifting against the bank
  const sunX = 880 - plane.bank * 60 - plane.x * 0.02;
  const sunY = mode === 'night' ? 128 : mode === 'day' ? 108 : 262;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, mode === 'night' ? 130 : 330);
  glow.addColorStop(0, pal.sunGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 360, sunY - 360, 720, 720);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, mode === 'night' ? 34 : 44, 0, 6.29); ctx.fill();
  if (mode === 'night') {
    ctx.fillStyle = 'rgba(190,200,220,0.55)';
    for (const [dx, dy, r] of [[-11, -6, 7], [9, 10, 5], [13, -13, 4], [-4, 15, 4]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, 6.29); ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 33, 0, 6.29); ctx.fill();
  }
  // birds riding the dawn thermal
  ctx.strokeStyle = 'rgba(30,26,48,0.75)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 173 + t * (14 + i * 2)) % 1500) - 110;
    const by = 120 + (i % 3) * 34 + Math.sin(t * 1.3 + i * 2.1) * 7;
    const flap = Math.sin(t * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap);
    ctx.stroke();
  }
  const horizon = 318 + plane.pitch * 150;
  ridge(ctx, pal, plane, horizon + 6, 150, pal.farHill, mode === 'night' ? 'rgba(200,215,245,0.5)' : 'rgba(255,225,205,0.85)', 101, 0.05);
  ridge(ctx, pal, plane, horizon + 26, 96, pal.midHill, null, 202, 0.11);
  ridge(ctx, pal, plane, horizon + 52, 52, pal.nearHill, null, 303, 0.2);
}

function quad(ctx, a, b, c, d, fill) {
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
}

export function drawGround(ctx, pal, world, plane, proj, t, mode) {
  const step = 150;
  const zStart = Math.floor(plane.z / step) * step;
  // valley floor strips, far to near, alternating pasture tones with fog
  for (let i = 46; i >= 0; i--) {
    const z1 = zStart + i * step, z2 = z1 + step;
    const c1 = centreX(z1), c2 = centreX(z2);
    const fogT = Math.min(1, i / 46);
    const base = (Math.floor(z1 / step) % 2 === 0) ? pal.ground : pal.groundDark;
    const col = mix(base, pal.horizon, fogT * fogT * 0.5);
    // flat valley floor, then segmented hillside shoulders that follow the
    // hill profile outward — a single wide quad would slab across the sky
    quad(ctx,
      proj.point(c1 - 920, 0, z1),
      proj.point(c1 + 920, 0, z1),
      proj.point(c2 + 920, 0, z2),
      proj.point(c2 - 920, 0, z2), col);
    for (const side of [-1, 1]) {
      const sh = mix(pal.nearHill, pal.horizon, fogT * fogT * 0.45);
      const sh2 = mix(pal.midHill, pal.horizon, fogT * fogT * 0.5);
      const offs = [700, 980, 1300, 1700, 2200];
      for (let k = 0; k < offs.length - 1; k++) {
        const o1 = offs[k], o2 = offs[k + 1];
        quad(ctx,
          proj.point(c1 + side * o1, hillHeight(c1 + side * o1, z1), z1),
          proj.point(c1 + side * o2, hillHeight(c1 + side * o2, z1), z1),
          proj.point(c2 + side * o2, hillHeight(c2 + side * o2, z2), z2),
          proj.point(c2 + side * o1, hillHeight(c2 + side * o1, z2), z2),
          k % 2 ? sh2 : sh);
      }
    }
  }
  // crop fields
  for (const f of world.fields) {
    const dz = f.z - plane.z;
    if (dz < 330 || dz > 6800) continue;
    if (f.z + f.d > WORLD.stripZ - 500 && f.z < WORLD.stripZ + WORLD.stripLength + 500) continue;
    const col = mix(f.tone < 0.5 ? pal.fieldA : pal.fieldB, pal.horizon, Math.min(0.45, Math.max(0, dz) / 14000));
    quad(ctx,
      proj.point(f.x - f.w / 2, 1.5, f.z),
      proj.point(f.x + f.w / 2, 1.5, f.z),
      proj.point(f.x + f.w / 2, 1.5, f.z + f.d),
      proj.point(f.x - f.w / 2, 1.5, f.z + f.d), col);
    if (dz > 0 && dz < 2600) {
      ctx.strokeStyle = 'rgba(60,50,20,0.25)';
      ctx.lineWidth = Math.max(1, 900 / dz);
      for (let rI = 1; rI < 5; rI++) {
        const fx = f.x - f.w / 2 + (f.w / 5) * rI;
        const a = proj.point(fx, 2, f.z), b = proj.point(fx, 2, f.z + f.d);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }
  }
  // river with a moving glint, and the dirt road beside it
  for (let i = 40; i >= 0; i--) {
    const z1 = zStart + i * step, z2 = z1 + step;
    const fogT = Math.min(1, i / 40);
    quad(ctx,
      proj.point(riverX(z1) - 47, 2.5, z1), proj.point(riverX(z1) + 47, 2.5, z1),
      proj.point(riverX(z2) + 47, 2.5, z2), proj.point(riverX(z2) - 47, 2.5, z2),
      mix(pal.river, pal.horizon, fogT * 0.65));
    const glint = 0.5 + 0.5 * Math.sin(z1 * 0.02 - t * 3.2);
    if (glint > 0.72 && i < 26) {
      ctx.fillStyle = pal.riverGlint;
      ctx.globalAlpha = (glint - 0.72) * 2.4;
      quad(ctx,
        proj.point(riverX(z1) - 26, 3, z1 + 30), proj.point(riverX(z1) + 30, 3, z1 + 30),
        proj.point(riverX(z2) + 30, 3, z2 - 30), proj.point(riverX(z2) - 26, 3, z2 - 30), pal.riverGlint);
      ctx.globalAlpha = 1;
    }
    const roadX = (z) => riverX(z) + 104;
    quad(ctx,
      proj.point(roadX(z1) - 17, 2.8, z1), proj.point(roadX(z1) + 17, 2.8, z1),
      proj.point(roadX(z2) + 17, 2.8, z2), proj.point(roadX(z2) - 17, 2.8, z2),
      mix('#9a7d58', pal.horizon, fogT * 0.6));
  }
  drawStrip(ctx, pal, plane, proj, t, mode);
}

function drawStrip(ctx, pal, plane, proj, t, mode) {
  const z0 = WORLD.stripZ, z1 = WORLD.stripZ + WORLD.stripLength;
  if (z1 < plane.z - 100 || z0 - plane.z > 9000) return;
  const cx = centreX(z0);
  // apron, asphalt, threshold bars, centreline dashes, edge lights
  quad(ctx, proj.point(cx - 150, 3, z0 - 160), proj.point(cx + 150, 3, z0 - 160),
    proj.point(cx + 150, 3, z1 + 160), proj.point(cx - 150, 3, z1 + 160),
    mix('#6d7a5e', pal.horizon, Math.min(0.6, Math.max(0, z0 - plane.z) / 9000)));
  quad(ctx, proj.point(cx - 66, 4, z0), proj.point(cx + 66, 4, z0),
    proj.point(cx + 66, 4, z1), proj.point(cx - 66, 4, z1), '#3c4148');
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    quad(ctx, proj.point(cx + i * 13 - 3.4, 5, z0 + 26), proj.point(cx + i * 13 + 3.4, 5, z0 + 26),
      proj.point(cx + i * 13 + 3.4, 5, z0 + 150), proj.point(cx + i * 13 - 3.4, 5, z0 + 150), '#f4f1e4');
  }
  for (let z = z0 + 220; z < z1 - 80; z += 190) {
    quad(ctx, proj.point(cx - 3, 5, z), proj.point(cx + 3, 5, z),
      proj.point(cx + 3, 5, z + 96), proj.point(cx - 3, 5, z + 96), '#ffd97a');
  }
  const chase = Math.floor(t * 6) % 8;
  for (let i = 0; i <= 10; i++) {
    const z = z0 + i * (WORLD.stripLength / 10);
    for (const side of [-1, 1]) {
      const p = proj.point(cx + side * 64, 6, z);
      if (!p) continue;
      const r = Math.max(1.6, p.s * 3.2);
      const lit = mode === 'night' || mode === 'dusk' || i % 8 === chase;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      g.addColorStop(0, lit ? 'rgba(255,220,130,0.95)' : 'rgba(255,220,130,0.25)');
      g.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.fill();
    }
  }
  // windsock by the threshold
  const sock = proj.point(cx + 118, 0, z0 + 60);
  if (sock && sock.dz < 4200) {
    const h = sock.s * 34;
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = Math.max(1.4, sock.s * 1.6);
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - h); ctx.stroke();
    const wave = Math.sin(t * 6) * h * 0.08;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f4f1e4' : '#e4572e';
      const x0 = sock.x + i * h * 0.34, x1 = sock.x + (i + 1) * h * 0.34;
      const droop = i * h * 0.05;
      ctx.beginPath();
      ctx.moveTo(x0, sock.y - h + droop + wave * (i / 4));
      ctx.lineTo(x1, sock.y - h + droop + h * 0.05 + wave * ((i + 1) / 4));
      ctx.lineTo(x1, sock.y - h + h * (0.24 - i * 0.035) + droop + wave * ((i + 1) / 4));
      ctx.lineTo(x0, sock.y - h + h * (0.28 - i * 0.035) + droop + wave * (i / 4));
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawVillage(ctx, pal, v, plane, proj, t, mode) {
  const dz = v.z - plane.z;
  if (dz < -300 || dz > 7200) return;
  const rng = makeRng(v.seed);
  const houses = [];
  for (let i = 0; i < v.houses; i++) {
    houses.push({ dx: (rng() - 0.5) * 420, dz: (rng() - 0.5) * 620, w: 26 + rng() * 30, h: 17 + rng() * 22, roof: rng(), lit: rng() });
  }
  houses.sort((a, b) => b.dz - a.dz);
  for (const hse of houses) {
    const base = proj.point(v.x + hse.dx, 0, v.z + hse.dz);
    if (!base || base.dz < 30) continue;
    const w = hse.w * base.s, h = hse.h * base.s;
    if (w < 2) continue;
    ctx.fillStyle = mix('#e8dcc4', pal.horizon, Math.min(0.7, base.dz / 9000));
    ctx.fillRect(base.x - w / 2, base.y - h, w, h);
    ctx.fillStyle = hse.roof < 0.5 ? '#a34a32' : '#6b4a5e';
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.62, base.y - h);
    ctx.lineTo(base.x, base.y - h - w * 0.42);
    ctx.lineTo(base.x + w * 0.62, base.y - h);
    ctx.closePath(); ctx.fill();
    if (w > 9) {
      const warm = mode === 'day' ? 'rgba(70,90,110,0.8)' : 'rgba(255,196,96,0.95)';
      ctx.fillStyle = warm;
      const ww = Math.max(1.6, w * 0.16), wh = Math.max(2, h * 0.24);
      ctx.fillRect(base.x - w * 0.3, base.y - h * 0.62, ww, wh);
      if (hse.lit > 0.35) ctx.fillRect(base.x + w * 0.14, base.y - h * 0.62, ww, wh);
      if (mode !== 'day' && w > 22) {
        const g = ctx.createRadialGradient(base.x, base.y - h * 0.5, 0, base.x, base.y - h * 0.5, w * 0.9);
        g.addColorStop(0, 'rgba(255,190,90,0.28)'); g.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(base.x, base.y - h * 0.5, w * 0.9, 0, 6.29); ctx.fill();
      }
    }
  }
  // church spire as the village landmark
  const spire = proj.point(v.x + 60, 0, v.z - 80);
  if (spire && spire.dz > 40) {
    const w = 30 * spire.s, h = 78 * spire.s;
    if (w > 3) {
      ctx.fillStyle = mix('#efe4cc', pal.horizon, Math.min(0.7, spire.dz / 9000));
      ctx.fillRect(spire.x - w / 2, spire.y - h, w, h);
      ctx.fillStyle = '#3d4a6b';
      ctx.beginPath();
      ctx.moveTo(spire.x - w * 0.66, spire.y - h);
      ctx.lineTo(spire.x, spire.y - h - w * 1.5);
      ctx.lineTo(spire.x + w * 0.66, spire.y - h);
      ctx.closePath(); ctx.fill();
      if (mode !== 'day') {
        ctx.fillStyle = 'rgba(255,210,120,0.95)';
        ctx.fillRect(spire.x - w * 0.14, spire.y - h * 0.8, w * 0.28, h * 0.2);
      }
    }
  }
}

function drawTree(ctx, pal, tree, proj, mode) {
  const base = proj.point(tree.x, hillHeight(tree.x, tree.z), tree.z);
  if (!base || base.dz < 24 || base.dz > 5600) return;
  const h = 46 * tree.s * base.s;
  if (h < 3 || base.x < -60 || base.x > VIEW.w + 60) return;
  const fogT = Math.min(0.72, base.dz / 8200);
  ctx.fillStyle = mix('#4a3626', pal.horizon, fogT);
  ctx.fillRect(base.x - h * 0.035, base.y - h * 0.3, h * 0.07, h * 0.3);
  const greens = ['#2c5a38', '#356b3e', '#274f34', '#3f7a44'];
  ctx.fillStyle = mix(greens[Math.floor(tree.tone * 4) % 4], pal.horizon, fogT);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13), y = base.y - h * (0.24 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(base.x - w / 2, y);
    ctx.lineTo(base.x, y - h * 0.42);
    ctx.lineTo(base.x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
  if (mode !== 'day' && tree.tone > 0.93 && h > 26) {
    ctx.fillStyle = 'rgba(255,214,120,0.9)';
    ctx.beginPath(); ctx.arc(base.x + h * 0.14, base.y - h * 0.5, Math.max(1.4, h * 0.045), 0, 6.29); ctx.fill();
  }
}

export function drawRing(ctx, ring, proj, t, isNext) {
  const c = proj.point(ring.x, ring.y, ring.z);
  if (!c || c.dz > 9000) return;
  const R = ring.r * c.s;
  if (R < 3) return;
  const pulse = 1 + Math.sin(t * 3.4 + ring.pulse) * 0.035;
  const done = ring.taken, missed = ring.missed;
  // beacon of light so the next ring reads from far away
  if (isNext && !done && !missed) {
    const g = ctx.createLinearGradient(c.x, c.y - R * 3.4, c.x, c.y + R * 3.4);
    g.addColorStop(0, 'rgba(255,190,90,0)');
    g.addColorStop(0.5, 'rgba(255,190,90,0.20)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - R * 0.16, c.y - R * 3.4, R * 0.32, R * 6.8);
  }
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(pulse, pulse);
  const tube = Math.max(2.2, R * 0.085);
  const main = done ? 'rgba(120,230,160,0.85)' : missed ? 'rgba(150,150,160,0.4)' : isNext ? '#ffb347' : 'rgba(255,205,130,0.8)';
  ctx.strokeStyle = main;
  ctx.lineWidth = tube;
  ctx.shadowColor = done ? 'rgba(90,255,160,0.8)' : 'rgba(255,160,60,0.9)';
  ctx.shadowBlur = isNext ? Math.min(42, R * 0.5) : Math.min(18, R * 0.3);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, tube * 0.32);
  ctx.beginPath(); ctx.arc(0, 0, R, -2.5, -1.15); ctx.stroke();
  // orbiting sparkle beads
  if (!done && !missed) {
    for (let i = 0; i < 8; i++) {
      const a = t * 1.6 + ring.pulse + (i / 8) * Math.PI * 2;
      const bx = Math.cos(a) * R, by = Math.sin(a) * R;
      ctx.fillStyle = i % 2 ? '#ffe9b0' : '#ff9e4f';
      ctx.beginPath(); ctx.arc(bx, by, Math.max(1.4, tube * 0.55), 0, 6.29); ctx.fill();
    }
    // hanging lantern pair at the bottom of the hoop
    for (const side of [-1, 1]) {
      const lx = side * R * 0.55, ly = R * 0.86 + Math.sin(t * 2.6 + side) * R * 0.03;
      ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = Math.max(1, tube * 0.24);
      ctx.beginPath(); ctx.moveTo(lx, R * 0.83); ctx.lineTo(lx, ly); ctx.stroke();
      const lr = Math.max(2.4, R * 0.075);
      const g = ctx.createRadialGradient(lx, ly + lr, 0, lx, ly + lr, lr * 3.4);
      g.addColorStop(0, 'rgba(255,200,100,0.9)'); g.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly + lr, lr * 3.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.ellipse(lx, ly + lr, lr * 0.8, lr, 0, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBalloon(ctx, b, proj, t) {
  const p = proj.point(b.x, b.y + Math.sin(t * 0.7 + b.bob) * 9, b.z);
  if (!p || p.dz > 8000) return;
  const R = 44 * p.s;
  if (R < 4) return;
  for (let i = -3; i <= 3; i++) {
    ctx.fillStyle = `hsl(${(b.hue + i * 24) % 360},72%,${i % 2 ? 58 : 46}%)`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, Math.abs(R * Math.cos(i * 0.42)) + 1, R * 1.08, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,40,30,0.8)';
  ctx.lineWidth = Math.max(1, p.s * 1.4);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x + side * R * 0.55, p.y + R * 0.82);
    ctx.lineTo(p.x + side * R * 0.2, p.y + R * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(p.x - R * 0.24, p.y + R * 1.48, R * 0.48, R * 0.36);
}

function drawCloud(ctx, pal, cloud, plane, proj, t) {
  const x = cloud.x + ((t * cloud.drift) % 400);
  const p = proj.point(x, cloud.y, cloud.z);
  if (!p || p.dz > 11000) return;
  const s = cloud.s * p.s;
  if (s < 8 || p.x < -s * 2 || p.x > VIEW.w + s * 2) return;
  ctx.fillStyle = pal.cloud;
  const puffs = [[0, 0, 1], [-0.85, 0.14, 0.72], [0.85, 0.12, 0.78], [-0.4, -0.3, 0.66], [0.42, -0.34, 0.7], [0, 0.2, 0.9]];
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.ellipse(p.x + dx * s, p.y + dy * s * 0.5, s * r, s * r * 0.52, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(90,70,110,0.18)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + s * 0.3, s * 1.05, s * 0.3, 0, 0, 6.29);
  ctx.fill();
}

export function drawWorld(ctx, pal, world, plane, proj, t, mode, nextRingId) {
  drawGround(ctx, pal, world, plane, proj, t, mode);
  // plane shadow on the valley floor — sells altitude at a glance
  const sh = proj.point(plane.x, 3, plane.z + 130);
  if (sh) {
    const r = Math.max(14, 150 * sh.s * Math.max(0.25, 1 - plane.y / 900));
    ctx.fillStyle = `rgba(20,30,25,${Math.max(0.08, 0.34 - plane.y / 1600)})`;
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, r, r * 0.22, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, r * 0.3, r * 0.34, 0, 0, 6.29); ctx.fill();
  }
  const items = [];
  for (const v of world.villages) items.push({ z: v.z, fn: () => drawVillage(ctx, pal, v, plane, proj, t, mode) });
  for (const tree of world.trees) {
    if (tree.z - plane.z > 5600 || tree.z < plane.z - 60) continue;
    items.push({ z: tree.z, fn: () => drawTree(ctx, pal, tree, proj, mode) });
  }
  for (const b of world.balloons) items.push({ z: b.z, fn: () => drawBalloon(ctx, b, proj, t) });
  for (const ring of world.rings) items.push({ z: ring.z, fn: () => drawRing(ctx, ring, proj, t, ring.id === nextRingId) });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) it.fn();
  const clouds = [...world.clouds].sort((a, b) => b.z - a.z);
  for (const c of clouds) drawCloud(ctx, pal, c, plane, proj, t);
  // distance haze over the horizon line
  const haze = ctx.createLinearGradient(0, proj.horizon - 60, 0, proj.horizon + 130);
  haze.addColorStop(0, 'rgba(255,190,130,0)');
  haze.addColorStop(0.5, pal.fog);
  haze.addColorStop(1, 'rgba(255,190,130,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, proj.horizon - 60, VIEW.w, 190);
}
