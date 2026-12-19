# Ember Flight Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Rhcuan69/ember-flight-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Rhcuan69/ember-flight-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Bounty:** [Best Flight Game — make.fun](https://make.fun/bounty/best-flight-game-20261219-1200)

You are the dawn courier of Ember Valley. Thread nine glowing sky-rings
strung over the river, mind your fuel and your airspeed, then put the little
mail plane down gently on the strip at the valley's end — before the light
goes. A complete, original flight game that runs entirely offline in a
desktop browser: no downloads, no network requests, no external assets.
Every pixel is canvas paint and every sound is synthesised live.

![Dawn cover shot](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts        # then open the printed localhost address
```

Press **Enter** or click **Take Off**. Follow the river — the rings hang
roughly above it. The amber arrow points at the next ring when it is off
your nose, and the minimap (top right) shows the whole valley ribbon.

### Controls

| Input | Action |
| --- | --- |
| ← → or A / D | Bank left / right |
| ↑ / ↓ | Climb / dive |
| W / S | Throttle up / down |
| Mouse | Steer (move to bank and pitch) |
| P | Pause |
| M | Mute |
| R | Restart the run |

### Flying well

- **Airspeed is life.** Below ~70 kt she stalls: nose down, add power.
- **Centre the rings.** Dead-centre passes pay the most, and streaks build
  a combo bonus.
- **Fuel burns with throttle.** Full power is fast but thirsty; the strip
  is a long way down the valley.
- **Land soft and slow.** Touch down on the strip under ~170 kt with a
  gentle descent and wings near level. Scrapes cost hull; arriving hot and
  steep ends the run.
- Valleys forgive, hills don't: scraping the ground bounces you back into
  the air with a groaning hull, but a steep arrival does not.

## Features

- Hand-rolled perspective renderer: layered dawn ridges with snow caps,
  a meandering river with moving glints, crop fields, dirt road, pine
  forests, seven villages with church spires and lit windows, drifting
  clouds and hot-air balloons.
- A detailed courier plane in chase view — flexing wings with deflecting
  ailerons, blurred propeller disc, glass canopy with pilot and fluttering
  scarf, blinking nav lights, exhaust puffs and wingtip vapour in hard
  turns, plus a ground shadow that sells your altitude.
- Lit instrument panel: airspeed, altimeter and heading dials with amber
  backlight, climb indicator, throttle quadrant, fuel and hull bars,
  compass strip, objective pill with ring pips, digital ALT/SPD/HDG
  readout, valley minimap and stall / fuel / terrain warnings.
- Four light moods (dawn, day, dusk, night) with matching palettes; the
  runway has threshold bars, centreline dashes, edge lights and a
  windsock for the final approach.
- Synthesised WebAudio: puttering prop engine that follows your throttle,
  wind that rises with airspeed, ring chimes that climb with your combo,
  stall beeps and a landing fanfare. No audio files.
- Deterministic valley from a seed: add `?seed=12345` for a different
  arrangement of rings, villages and trees. Screenshot poses live at
  `?shot=cover|rings|landing|night` (see `shots.json`).

## Project layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/world.js` — seeded valley model and light palettes.
- `game/src/scene.js` — perspective painter for sky, terrain and props.
- `game/src/plane.js` — the courier plane, drawn fresh each frame.
- `game/src/hud.js` — compass, instrument panel, minimap, warnings.
- `game/src/audio.js` — WebAudio engine, wind and chimes.
- `game/src/main.js` — game state, physics, input and screens.
- `main.ts` — entry packer: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via the vendored builder.
- `serve.ts` — tiny localhost static server for local play.
- `screenshots/` — four 1280×720 renders, cover first.
