// Cockpit HUD: compass strip up top, a lit instrument panel along the
// bottom (airspeed, altimeter, heading dials with amber backlight), fuel
// and hull bars, objective pill, valley minimap and warning banners.
import { centreX, WORLD } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dial(ctx, cx, cy, r, frac, label, value, unit, danger) {
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r);
  face.addColorStop(0, '#3a3f52');
  face.addColorStop(0.75, '#232636');
  face.addColorStop(1, '#14161f');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.85)'; ctx.lineWidth = 2.4;
  ctx.shadowColor = 'rgba(255,170,80,0.75)'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(cx, cy, r - 1.4, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  // tick marks, amber-lit
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = i % 5 === 0 ? r * 0.72 : r * 0.8;
    ctx.strokeStyle = danger && i >= 8 ? '#ff6a55' : 'rgba(255,214,150,0.95)';
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  // needle
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,200,90,0.9)'; ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
  ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f2a65a';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,196,0.92)';
  ctx.font = `600 ${Math.max(10, r * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r * 0.52);
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold ${Math.max(13, r * 0.34)}px system-ui, sans-serif`;
  ctx.fillText(`${value}`, cx, cy + r * 0.84);
  ctx.fillStyle = 'rgba(255,214,150,0.8)';
  ctx.font = `600 ${Math.max(9, r * 0.2)}px system-ui, sans-serif`;
  ctx.fillText(unit, cx + r * 0.52, cy + r * 0.84);
}

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(255,240,214,0.9)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, 9, 4.5); ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = f < 0.25 ? '#ff6a55' : color;
  if (f > 0.01) { rr(ctx, x, y, Math.max(9, w * f), 9, 4.5); ctx.fill(); }
}

export function drawHud(ctx, s, t) {
  const W = 1280, H = 720;
  // --- compass strip ---
  const heading = ((Math.atan2(s.vx, Math.max(18, s.speed)) * 180 / Math.PI) + 360) % 360;
  const dispHdg = Math.round((heading + 8) % 360);
  ctx.fillStyle = 'rgba(16,18,32,0.55)';
  rr(ctx, W / 2 - 210, 16, 420, 40, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.save();
  rr(ctx, W / 2 - 210, 16, 420, 40, 12); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let degRaw = Math.floor((dispHdg - 75) / 5) * 5; degRaw <= dispHdg + 75; degRaw += 5) {
    const deg = ((degRaw % 360) + 360) % 360;
    const x = W / 2 + (degRaw - dispHdg) * 2.7;
    if (deg % 45 === 0) {
      ctx.fillStyle = deg === 0 ? '#ffb347' : '#fff3df';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(names[deg], x, 42);
    } else if (deg % 30 === 0) {
      ctx.fillStyle = 'rgba(255,240,214,0.75)';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(deg / 10).padStart(2, '0'), x, 41);
    } else {
      ctx.fillStyle = 'rgba(255,240,214,0.5)';
      ctx.fillRect(x - 0.75, 34, 1.5, 8);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 58); ctx.lineTo(W / 2 + 7, 58); ctx.lineTo(W / 2, 68);
  ctx.closePath(); ctx.fill();

  // --- objective pill, top-left ---
  ctx.fillStyle = 'rgba(16,18,32,0.58)';
  rr(ctx, 18, 16, 348, 72, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('EMBER COURIER · DAWN RUN', 34, 38);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(s.objective, 34, 62);
  // ring pips
  for (let i = 0; i < s.ringsTotal; i++) {
    const x = 40 + i * 22, y = 80;
    ctx.strokeStyle = i < s.ringsTaken ? '#7fe6a8' : 'rgba(255,205,130,0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y - 4, 6.4, 0, 6.29); ctx.stroke();
    if (i < s.ringsTaken) { ctx.fillStyle = '#7fe6a8'; ctx.beginPath(); ctx.arc(x, y - 4, 2.6, 0, 6.29); ctx.fill(); }
  }

  // --- score / time, under compass ---
  ctx.fillStyle = 'rgba(16,18,32,0.5)';
  rr(ctx, W / 2 - 118, 74, 236, 34, 10); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const mm = String(Math.floor(s.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(s.elapsed % 60)).padStart(2, '0');
  ctx.fillText(`SCORE ${s.score}   ·   ${mm}:${ss}`, W / 2, 97);

  // --- minimap, top-right: the valley as a ribbon ---
  const mx = W - 178, my = 16, mw = 160, mh = 210;
  ctx.fillStyle = 'rgba(16,22,34,0.62)';
  rr(ctx, mx, my, mw, mh, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER VALLEY', mx + mw / 2, my + 20);
  const mapX = (wx, wz) => mx + mw / 2 + (wx - centreX(wz)) * 0.045;
  const mapY = (wz) => my + mh - 16 - (wz / (WORLD.stripZ + 1600)) * (mh - 48);
  ctx.strokeStyle = 'rgba(127,196,216,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = 0; z <= WORLD.length; z += 700) {
    const x = mapX(centreX(z), z), y = mapY(z);
    if (z === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (const ring of s.rings) {
    ctx.strokeStyle = ring.taken ? '#7fe6a8' : ring.missed ? 'rgba(160,160,170,0.6)' : '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mapX(ring.x, ring.z), mapY(ring.z), 4.6, 0, 6.29); ctx.stroke();
  }
  const stripY = mapY(WORLD.stripZ);
  ctx.fillStyle = '#f4f1e4';
  ctx.fillRect(mx + mw / 2 - 3, stripY - 12, 6, 16);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('STRIP', mx + mw / 2 + 26, stripY);
  // plane marker
  const px = mapX(s.x, s.z), py = mapY(s.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(s.bank * 0.7);
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // --- next-ring direction arrow at screen centre-top ---
  if (s.nextRing && s.mode === 'fly') {
    const dx = s.nextRing.x - s.x, dy = s.nextRing.y - s.y, dz = Math.max(1, s.nextRing.z - s.z);
    const ax = Math.max(-1, Math.min(1, dx / dz * 2.2));
    const ay = Math.max(-1, Math.min(1, -dy / dz * 2.2));
    if (Math.abs(ax) > 0.16 || Math.abs(ay) > 0.16) {
      const ang = Math.atan2(ay, ax);
      const rx = W / 2 + Math.cos(ang) * 150, ry = 300 + Math.sin(ang) * 105;
      ctx.save();
      ctx.translate(rx, ry); ctx.rotate(ang);
      ctx.fillStyle = `rgba(255,179,71,${0.75 + Math.sin(t * 6) * 0.25})`;
      ctx.shadowColor = 'rgba(255,160,60,0.9)'; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-12, -11); ctx.lineTo(-5, 0); ctx.lineTo(-12, 11);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  // --- instrument panel ---
  const panelY = H - 128;
  const panel = ctx.createLinearGradient(0, panelY, 0, H);
  panel.addColorStop(0, 'rgba(22,24,40,0.78)');
  panel.addColorStop(1, 'rgba(12,13,24,0.92)');
  ctx.fillStyle = panel;
  rr(ctx, W / 2 - 430, panelY, 860, 118, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  rr(ctx, W / 2 - 430, panelY, 860, 26, 20); ctx.fill();

  dial(ctx, W / 2 - 300, panelY + 60, 50, s.speed / 190, 'AIRSPEED', Math.round(s.speed * 1.94), 'kt', true);
  dial(ctx, W / 2 - 150, panelY + 60, 50, (s.y % 1000) / 1000, 'ALTITUDE', Math.round(s.y * 3.28), 'ft', false);
  dial(ctx, W / 2, panelY + 60, 50, dispHdg / 360, 'HEADING', String(dispHdg).padStart(3, '0') + '°', '', false);

  // vertical speed + throttle quadrant
  const vx = W / 2 + 92;
  ctx.fillStyle = 'rgba(255,240,214,0.9)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLIMB', vx, panelY + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, vx - 7, panelY + 34, 14, 66, 7); ctx.fill();
  const climbF = Math.max(-1, Math.min(1, s.vy / 26));
  ctx.fillStyle = climbF >= 0 ? '#7fe6a8' : '#ffb347';
  const midY = panelY + 67;
  if (Math.abs(climbF) > 0.02) {
    rr(ctx, vx - 7, climbF > 0 ? midY - climbF * 32 : midY, 14, Math.abs(climbF) * 32, 6); ctx.fill();
  }
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${s.vy >= 0 ? '+' : ''}${Math.round(s.vy * 197)}`, vx, panelY + 116);

  const tx = W / 2 + 150;
  ctx.fillStyle = 'rgba(255,240,214,0.9)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('THROTTLE', tx + 14, panelY + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, tx, panelY + 34, 28, 66, 8); ctx.fill();
  const th = ctx.createLinearGradient(0, panelY + 100, 0, panelY + 34);
  th.addColorStop(0, '#e4572e'); th.addColorStop(1, '#ffd23f');
  ctx.fillStyle = th;
  const thH = Math.max(6, s.throttle * 66);
  rr(ctx, tx, panelY + 100 - thH, 28, thH, 8); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(s.throttle * 100)}%`, tx + 14, panelY + 116);

  bar(ctx, W / 2 + 216, panelY + 44, 150, s.fuel, '#ffd23f', 'FUEL');
  bar(ctx, W / 2 + 216, panelY + 80, 150, s.hull, '#7fe6a8', 'HULL');

  // digital readouts flanking the panel
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(16,18,32,0.55)';
  rr(ctx, 18, H - 96, 196, 80, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('ALT   SPD   HDG', 34, H - 72);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`${Math.round(s.y * 3.28)}ft  ${Math.round(s.speed * 1.94)}kt`, 34, H - 44);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,214,0.85)';
  ctx.fillText(`heading ${String(dispHdg).padStart(3, '0')}° · ${s.nextRing ? Math.max(0, Math.round(s.nextRing.z - s.z)) + ' m to ring' : 'strip ahead'}`, 34, H - 24);

  ctx.fillStyle = 'rgba(16,18,32,0.55)';
  rr(ctx, W - 214, H - 96, 196, 80, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.3)'; ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('CONTROLS', W - 198, H - 72);
  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Arrows / A D bank + pitch', W - 198, H - 50);
  ctx.fillText('W/S throttle · mouse steers', W - 198, H - 31);

  // --- warnings ---
  if (s.warning) {
    const flash = 0.72 + Math.sin(t * 10) * 0.28;
    ctx.fillStyle = `rgba(160,32,24,${0.82 * flash})`;
    rr(ctx, W / 2 - 150, 122, 300, 42, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.warning, W / 2, 150);
  }
  if (s.toast && t < s.toastUntil) {
    ctx.fillStyle = 'rgba(20,40,30,0.8)';
    rr(ctx, W / 2 - 210, 176, 420, 40, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(127,230,168,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#dff7e6';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.toast, W / 2, 202);
  }
}
