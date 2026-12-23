# PETALPOST KART GRAND TOUR — 20 circuits x 2 directions = 40 layouts, 16 racers, 12 items, 9 surfaces, 8 weathers, 144 medals

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/kai0x3/petalpost-kart-grand-tour/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/kai0x3/petalpost-kart-grand-tour/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

## The game

Bramblewick Vale runs its post by kart. Sixteen garden-post racers carry letters,
seed packets and honey jars around twenty valley circuits, each raced forwards and
in reverse: **40 layouts** in four cups. Drift through the petal gates to raise your
**Bloom Chain (x1–x5)**, gather petals, then **bank them at the finish line** for
boost and score — bank late for a bigger payout, but spin once and the chain wilts.

- **20 circuits x 2 directions = 40 layouts**, 4 cups, 3 laps each
- **16 racers** on the grid, rubber-band AI with named post-riders
- **12 items**: petal boost, honey slick, seed bomb, parcel shield, tailwind bell,
  jam jar, sprout spring, post horn, rainbow stamp, watering can, bee escort, golden envelope
- **9 surfaces** (cobble, lawn, gravel, boardwalk, clay, moss, sand, ice-pond, petal drift)
  each with its own grip, and **8 weathers** (sun, breeze, drizzle, mist, golden hour,
  pollen drift, shower, dusk) that change grip and visibility
- **144 medals**: bronze/silver/gold per layout plus cup trophies
- Drift boost, item boxes, lap counter, live positions, podium, unlocks, local save
- Synthesized WebAudio engine, chimes and a valley waltz — no audio files

## Controls

- Arrow keys / WASD: steer, accelerate, brake
- Shift or Space: drift (hold through corners, release for boost)
- E or Enter: use item
- P: pause, M: mute, R: restart race

## Run it

```
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in build
```

Static files only, offline, desktop Chrome. Original art, names and music.
Bank petals late for a bigger payout — but one spin wilts the whole chain.
