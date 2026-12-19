// Ember Valley world model: a deterministic river valley the courier flies
// down. Everything is generated from a seed so a run (and a screenshot) is
// reproducible: same seed, same rings, same villages, same dawn.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const WORLD = {
  length: 26000,        // metres of valley before the strip
  ringCount: 9,
  stripZ: 24800,        // runway threshold
  stripLength: 1500,
  valleyHalf: 900,      // flyable half-width before the hills push back
};

// The valley centreline meanders; the river follows it, the road hugs it,
// and the rings are strung roughly above it so following the water works.
export function centreX(z) {
  return Math.sin(z * 0.00042) * 320 + Math.sin(z * 0.00113 + 1.7) * 130;
}
export function riverX(z) {
  return centreX(z) + Math.sin(z * 0.0009 + 0.4) * 90;
}
export function hillHeight(x, z) {
  const d = Math.abs(x - centreX(z));
  const t = Math.max(0, (d - 420) / 900);
  return Math.min(255, t * t * 300 + Math.max(0, d - 1500) * 0.1);
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const rings = [];
  for (let i = 0; i < WORLD.ringCount; i++) {
    const z = 2600 + i * 2350 + rng() * 500;
    rings.push({
      id: i,
      z,
      x: centreX(z) + (rng() - 0.5) * 520,
      y: 150 + rng() * 260,
      r: 62 - Math.min(18, i * 2),
      taken: false,
      missed: false,
      pulse: rng() * Math.PI * 2,
    });
  }
  const villages = [];
  for (let i = 0; i < 7; i++) {
    const z = 1800 + i * 3400 + rng() * 1400;
    const side = i % 2 === 0 ? 1 : -1;
    villages.push({ z, x: centreX(z) + side * (300 + rng() * 260), houses: 14 + Math.floor(rng() * 16), seed: Math.floor(rng() * 1e9) });
  }
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const z = rng() * WORLD.length;
    const side = rng() < 0.5 ? -1 : 1;
    trees.push({ z, x: centreX(z) + side * (140 + rng() * 1150), s: 0.7 + rng() * 1.1, tone: rng() });
  }
  trees.sort((a, b) => a.z - b.z);
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({ z: rng() * WORLD.length, x: (rng() - 0.5) * 3600, y: 640 + rng() * 420, s: 62 + rng() * 130, drift: 2 + rng() * 5 });
  }
  const balloons = [];
  for (let i = 0; i < 5; i++) {
    const z = 4200 + i * 4600 + rng() * 900;
    balloons.push({ z, x: centreX(z) + (rng() - 0.5) * 900, y: 330 + rng() * 220, hue: Math.floor(rng() * 360), bob: rng() * 6.28 });
  }
  const fields = [];
  for (let i = 0; i < 130; i++) {
    const z = rng() * WORLD.length;
    const side = rng() < 0.5 ? -1 : 1;
    fields.push({ z, x: centreX(z) + side * (260 + rng() * 620), w: 130 + rng() * 230, d: 180 + rng() * 300, tone: rng() });
  }
  return { rings, villages, trees, clouds, balloons, fields };
}

export const PALETTES = {
  dawn: {
    skyTop: '#2c2a55', skyMid: '#7a4a72', skyLow: '#e8845c', horizon: '#ffb877',
    sun: '#ffd9a0', sunGlow: 'rgba(255,170,90,0.55)',
    farHill: '#4a3a63', midHill: '#3d4a55', nearHill: '#2e4a3e',
    ground: '#3f6b46', groundDark: '#2f5538', fieldA: '#6f9a52', fieldB: '#b3924e',
    river: '#7fc4d8', riverGlint: '#ffe3b0', cloud: 'rgba(255,214,190,0.85)',
    fog: 'rgba(255,170,110,0.20)', ink: '#fff3df', accent: '#ffb347',
  },
  day: {
    skyTop: '#2f6fb8', skyMid: '#6fb3dd', skyLow: '#bfe3ef', horizon: '#eaf6ef',
    sun: '#fff6d8', sunGlow: 'rgba(255,246,200,0.5)',
    farHill: '#6d8fae', midHill: '#4f7d6b', nearHill: '#35634a',
    ground: '#4d8a52', groundDark: '#39703f', fieldA: '#93c25e', fieldB: '#d9bd6a',
    river: '#5fb6d9', riverGlint: '#ffffff', cloud: 'rgba(255,255,255,0.92)',
    fog: 'rgba(210,235,245,0.18)', ink: '#ffffff', accent: '#ffd23f',
  },
  dusk: {
    skyTop: '#1d1b3d', skyMid: '#53386b', skyLow: '#c95f4e', horizon: '#ff9e64',
    sun: '#ffc98a', sunGlow: 'rgba(255,140,80,0.55)',
    farHill: '#3a2f57', midHill: '#2f3d4a', nearHill: '#233d33',
    ground: '#2f5a3e', groundDark: '#23452f', fieldA: '#5d8148', fieldB: '#96793f',
    river: '#6fa8c4', riverGlint: '#ffc98a', cloud: 'rgba(240,190,180,0.8)',
    fog: 'rgba(255,140,90,0.18)', ink: '#fff0dc', accent: '#ff9e4f',
  },
  night: {
    skyTop: '#070d24', skyMid: '#14224a', skyLow: '#27406e', horizon: '#3d5a86',
    sun: '#f4f0dc', sunGlow: 'rgba(200,215,255,0.35)',
    farHill: '#1a2748', midHill: '#16283c', nearHill: '#122b26',
    ground: '#1d4030', groundDark: '#14301f', fieldA: '#2c5a3c', fieldB: '#4a5a34',
    river: '#3d6f96', riverGlint: '#cfe4ff', cloud: 'rgba(160,180,220,0.55)',
    fog: 'rgba(90,120,180,0.16)', ink: '#eaf2ff', accent: '#ffd97a',
  },
};
