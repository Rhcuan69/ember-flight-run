// The little courier plane, drawn fresh every frame in chase view: cream
// fuselage with ember-orange trim, a spinning prop disc, flexing wings,
// blinking nav lights and a pilot silhouette under a glass canopy.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPlane(ctx, cx, cy, s, state, t) {
  const { bank, pitch, throttle, speed } = state;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.85);
  ctx.scale(s, s * (1 - Math.abs(pitch) * 0.10));
  const flex = Math.sin(t * 7) * 2.2 * (0.4 + speed / 140) + bank * 7;
  const ail = bank * 14;

  // --- main wing, behind the fuselage ---
  const wingGrad = ctx.createLinearGradient(-215, 0, 215, 0);
  wingGrad.addColorStop(0, '#c94a28');
  wingGrad.addColorStop(0.28, '#f07a35');
  wingGrad.addColorStop(0.5, '#f6e7c8');
  wingGrad.addColorStop(0.72, '#f07a35');
  wingGrad.addColorStop(1, '#c94a28');
  ctx.fillStyle = wingGrad;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 34, -8);
    ctx.quadraticCurveTo(side * 150, -24 - flex, side * 218, -36 - flex * 1.6);
    ctx.quadraticCurveTo(side * 228, -18 - flex * 1.6, side * 214, -2 - flex * 1.2);
    ctx.quadraticCurveTo(side * 130, 12, side * 30, 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,20,0.35)'; ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      const x = side * (52 + i * 38);
      ctx.beginPath(); ctx.moveTo(x, -15 - flex * (i / 4)); ctx.lineTo(x - side * 4, 8 - flex * (i / 5)); ctx.stroke();
    }
    // aileron, deflects with bank
    ctx.fillStyle = 'rgba(90,30,16,0.5)';
    ctx.save();
    ctx.translate(side * 166, 1 - flex);
    ctx.rotate(side * ail * 0.014);
    rr(ctx, side > 0 ? 0 : -54, -3, 54, 9, 4); ctx.fill();
    ctx.restore();
    // roundel
    const ry = -7 - flex * 0.7;
    ctx.beginPath(); ctx.arc(side * 128, ry, 15, 0, 6.29); ctx.fillStyle = '#fdf6e3'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 128, ry, 10, 0, 6.29); ctx.fillStyle = '#e4572e'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 128, ry, 4.5, 0, 6.29); ctx.fillStyle = '#29335c'; ctx.fill();
    // wing strut down to the gear leg
    ctx.strokeStyle = 'rgba(60,40,30,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 96, 2); ctx.lineTo(side * 40, 52); ctx.stroke();
    // landing gear: leg, spat and wheel
    ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 26, 34); ctx.lineTo(side * 46, 66); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.ellipse(side * 48, 70, 13, 19, side * 0.18, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#221d1a';
    ctx.beginPath(); ctx.ellipse(side * 48, 80, 9, 12, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8cfc0';
    ctx.beginPath(); ctx.arc(side * 48, 80, 3.5, 0, 6.29); ctx.fill();
  }

  // --- tailplane and fin ---
  ctx.fillStyle = '#e4572e';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 12, 96);
    ctx.quadraticCurveTo(side * 70, 84, side * 96, 73);
    ctx.quadraticCurveTo(side * 99, 90, side * 84, 97);
    ctx.quadraticCurveTo(side * 40, 108, side * 10, 108);
    ctx.closePath(); ctx.fill();
  }
  const finGrad = ctx.createLinearGradient(0, 34, 0, 118);
  finGrad.addColorStop(0, '#f6e7c8');
  finGrad.addColorStop(0.55, '#f2a65a');
  finGrad.addColorStop(1, '#e4572e');
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(17, 64, 15, 112);
  ctx.lineTo(-15, 112);
  ctx.quadraticCurveTo(-17, 64, 0, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,20,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, 110); ctx.stroke();
  ctx.fillStyle = '#29335c';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('E-7', 0, 98);

  // --- fuselage, nose up-screen ---
  const body = ctx.createLinearGradient(-42, 0, 42, 0);
  body.addColorStop(0, '#b9a888');
  body.addColorStop(0.3, '#f6e7c8');
  body.addColorStop(0.52, '#fff6e0');
  body.addColorStop(0.78, '#ecd9b4');
  body.addColorStop(1, '#a8946f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(30, -108, 38, -62);
  ctx.quadraticCurveTo(42, -6, 30, 52);
  ctx.quadraticCurveTo(20, 96, 9, 116);
  ctx.lineTo(-9, 116);
  ctx.quadraticCurveTo(-20, 96, -30, 52);
  ctx.quadraticCurveTo(-42, -6, -38, -62);
  ctx.quadraticCurveTo(-30, -108, 0, -118);
  ctx.closePath(); ctx.fill();
  // cheatline stripes sweeping to the tail
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 34, -52);
    ctx.quadraticCurveTo(side * 36, 10, side * 17, 88);
    ctx.stroke();
    ctx.strokeStyle = '#29335c'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side * 31, -44);
    ctx.quadraticCurveTo(side * 33, 12, side * 15, 84);
    ctx.stroke();
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 7;
  }
  // engine cowling and exhaust stubs
  const cowl = ctx.createLinearGradient(-30, 0, 30, 0);
  cowl.addColorStop(0, '#9c3d20'); cowl.addColorStop(0.5, '#e4572e'); cowl.addColorStop(1, '#8c351c');
  ctx.fillStyle = cowl;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(30, -108, 37, -66);
  ctx.quadraticCurveTo(20, -56, 0, -56);
  ctx.quadraticCurveTo(-20, -56, -37, -66);
  ctx.quadraticCurveTo(-30, -108, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2c24';
  for (const side of [-1, 1]) { rr(ctx, side * 30 - 4, -58, 8, 16, 3); ctx.fill(); }

  // --- canopy with pilot ---
  const glass = ctx.createLinearGradient(-24, -52, 24, 30);
  glass.addColorStop(0, 'rgba(190,225,245,0.95)');
  glass.addColorStop(0.45, 'rgba(90,140,190,0.9)');
  glass.addColorStop(1, 'rgba(40,70,120,0.92)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.quadraticCurveTo(24, -46, 25, -8);
  ctx.quadraticCurveTo(24, 26, 12, 40);
  ctx.lineTo(-12, 40);
  ctx.quadraticCurveTo(-24, 26, -25, -8);
  ctx.quadraticCurveTo(-24, -46, 0, -54);
  ctx.closePath(); ctx.fill();
  // pilot: helmet, goggles strap, scarf fluttering in the slipstream
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath(); ctx.arc(0, -16, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -11, 9.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#29335c';
  rr(ctx, -11, -20, 22, 6, 3); ctx.fill();
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.quadraticCurveTo(20 + Math.sin(t * 11) * 5, 16, 14 + Math.sin(t * 13 + 1) * 7, 34);
  ctx.stroke();
  // canopy frame + glass shine
  ctx.strokeStyle = 'rgba(41,51,92,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(0, 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-25, -6); ctx.quadraticCurveTo(0, 2, 25, -6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(-16, -46); ctx.quadraticCurveTo(-6, -50, -4, -30);
  ctx.quadraticCurveTo(-12, -18, -17, -26); ctx.closePath(); ctx.fill();

  // --- propeller: blurred disc, two ghost blades, spinner ---
  const spin = t * (14 + throttle * 46);
  ctx.save();
  ctx.translate(0, -116);
  ctx.scale(1, 0.30);
  const disc = ctx.createRadialGradient(0, 0, 8, 0, 0, 96);
  disc.addColorStop(0, 'rgba(40,32,28,0.10)');
  disc.addColorStop(0.75, `rgba(60,48,40,${0.16 + throttle * 0.16})`);
  disc.addColorStop(0.96, `rgba(30,24,20,${0.35 + throttle * 0.25})`);
  disc.addColorStop(1, 'rgba(30,24,20,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, 6.29); ctx.fill();
  ctx.rotate(spin);
  ctx.fillStyle = 'rgba(46,36,30,0.55)';
  for (const a of [0, Math.PI]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-7, -10); ctx.quadraticCurveTo(-11, -62, -4, -92);
    ctx.quadraticCurveTo(3, -94, 6, -60); ctx.quadraticCurveTo(8, -26, 7, -10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2a65a';
    rr(ctx, -5, -94, 10, 13, 4); ctx.fill();
    ctx.fillStyle = 'rgba(46,36,30,0.55)';
    ctx.restore();
  }
  ctx.restore();
  const spinner = ctx.createRadialGradient(-4, -122, 2, 0, -116, 16);
  spinner.addColorStop(0, '#ffe9c4'); spinner.addColorStop(1, '#c94a28');
  ctx.fillStyle = spinner;
  ctx.beginPath(); ctx.ellipse(0, -116, 11, 14, 0, 0, 6.29); ctx.fill();

  // --- nav lights: red port, green starboard, white tail strobe ---
  const blink = (t % 1.4) < 0.12;
  const glow = (x, y, color, r) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  };
  glow(-220, -26 - flex * 1.6, 'rgba(255,60,50,0.9)', 26);
  glow(220, -26 - flex * 1.6, 'rgba(60,255,140,0.9)', 26);
  if (blink) glow(0, 116, 'rgba(255,255,255,0.95)', 34);
  ctx.fillStyle = '#ff5040'; ctx.beginPath(); ctx.arc(-220, -26 - flex * 1.6, 4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#40ff8c'; ctx.beginPath(); ctx.arc(220, -26 - flex * 1.6, 4, 0, 6.29); ctx.fill();

  ctx.restore();
}
