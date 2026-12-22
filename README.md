# PETALPOST KART GRAND TOUR — 20 circuits × 2 directions = 40 layouts, 16 racers, 12 items, 9 surfaces, 8 weathers, 144 medals

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/kai0x3/petalpost-kart-grand-tour/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/kai0x3/petalpost-kart-grand-tour/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the make.fun [Best Kart Racer Game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) bounty.

Bramblewick Vale is a postal garden valley, and every morning sixteen kart
couriers race the seed-post through its orchards, terraces and lantern lanes.
**Drift through the petal gates to grow your Bloom Chain (×1–×5), carry your
petals, and bank them at the finish line each lap** for score and boost — the
fast line is the drifting line, and a scrape wilts the chain you were saving.

## The counts

- **20 circuits × 2 directions = 40 layouts** — Postroad, Orchard Spiral,
  Terrace Steps, Canal Boardwalk, Mosaic Plaza, Lantern Lane, Mosswood Hollow,
  Sandstone Stair, Frostglass Mile, Windmill Rise, Hedgerow Maze, Bell Tower,
  Lilypond Causeway, Cider Press Yard, Star Observatory, Gooseberry Downs,
  Kiln Yard, Rainbarrel Run, Petal Press and the Grand Tour Finale, each a
  shaped spline with named corners, and every one runnable in reverse with its
  own medals
- **16 racers** with speed/accel/grip/weight stats, from Pippa Post to
  Grandma Vale, founder of the Grand Tour (8 unlockable by medals)
- **12 items** from the ? postboxes: Honey Boost, Leaf Shield, Petal Magnet,
  Rain Cloud, Honey Slick, Spring Pad, Sunbeam, Double Postbag, Mist Ghost,
  Tailwind Gust, Hand Bell and Spare Wheel — trailing racers draw stronger post
- **9 surfaces** (postroad asphalt, village cobble, terrace clay, orchard
  gravel, canal boardwalk, mosaic plaza, sandstone steps, mosswood lane,
  frostglass) and **8 weathers** (dawn gold to frost morning), both changing grip
- **4 cups × 5 circuits** with championship points, plus single races and
  time trials, in 50cc / 100cc / 150cc classes
- **144 medals**: 120 circuit medals (20 × 2 directions × gold/silver/bronze)
  + 12 cup medals + 12 feats (Bloom chain ×5, last-to-first, rain winner…)
- Live position tower, minimap, lap/best-lap timing, drift physics with
  weight-based kart contact, rubber-banded AI rivals who use items, weather
  particles, synthesized WebAudio engine/chimes/fanfare, and local save

## How to play

- **W/↑** accelerate · **S/↓** brake · **A D / ← →** steer
- **SPACE / SHIFT** drift — drift through pink petal gates to raise your chain
- **E** use item · **P** pause · **M** mute · **Esc** menu · mouse for menus
- Cross the finish line each lap to bank petals × chain into boost and score;
  finish first of 16 to take gold

## Run it

Static files, no build, no network: open `game/index.html` in a desktop
browser, or serve it with Node 22:

```sh
node serve.ts        # http://localhost:8080
```

`main.ts` is the make.fun entrypoint: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via the vendored
`vendor/makefun-game.ts` (copied from the kit unchanged). Game source is
split by job: `game/src/data.js` (20 circuits, 16 racers, 12 items,
9 surfaces, 8 weathers, cups, feats), `game/src/track.js` (spline circuits,
named corners, gates, item boxes), `game/src/main.js` (physics, AI, items,
Bloom Chain, menus, HUD, podium), `game/src/audio.js` (synthesized sound).

## Screenshots

![Starting grid — 16 couriers under the Petalpost gantry](screenshots/1-grid.jpg)
![Mid-race — Bloom Chain ×4, item in hand, position tower live](screenshots/2-race.jpg)
![20 circuits × 2 directions = 40 layouts](screenshots/3-circuits.jpg)
![Podium — first delivery in the Grand Tour Finale](screenshots/4-podium.jpg)
