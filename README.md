[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/agitdut/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/agitdut/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

# Salt & Powder — a pirate game

Entry for [Make the best pirate game](https://make.fun/c/best-pirate-game-20261130-1000) on make.fun.

Sail the sloop **The Black Gull** across a charted sea. Read the wind — it
decides how fast you fly and how hard you crawl to windward. Trade rum,
spice and silk between ports, mind your crew: cargo slows the hull, a full
crew fires the guns faster. Sink rival sloops with broadsides aimed down the
cannon arc drawn on the water, and follow the X on the chart to the buried
chest. First to 500 gold wins the ledger.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no install.

| Key | Action |
| --- | --- |
| W / S or ↑ / ↓ | Trim sails — faster / slower |
| A / D or ← / → | Helm — turn port / starboard |
| Q / E | Fire port / starboard broadside |
| Space | Fire both broadsides |
| F | Dock / trade at a port, dig at an X |
| Click sea | Set a heading — the helm steers to it |
| P | Pause · R restart · M mute |

## What is in the game

- **Wind that matters** — direction and strength shift with gusts; close-hauled
  sailing is slow, a beam reach is fast, running before the wind is fastest.
- **Cargo vs crew vs guns** — every crate of cargo costs speed; every hand
  aboard reloads the guns quicker and eats rum. Jettison cargo to outrun a
  frigate, hire crew to outgun one.
- **A sea worth exploring** — four islands, three ports with different prices,
  drifting wrecks, and X-marks-the-spot treasure in every direction.
- **Feel** — the helm answers at once, broadsides thump with smoke and
  splash, and the swell rolls under the hull without taking the wheel.
- **Original art and sound** — hand-drawn canvas ships (black sails for the
  Gull, red for the Widow, striped for the Thorn), a parchment chart sea, and
  WebAudio cannon, splash and coin sounds generated in code.

## Layout

- `main.ts` — Node 22 program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/style.css` — the page.
- `game/src/` — one file per job: `main.js` (loop), `sea.js` (sea + chart),
  `wind.js` (wind), `ship.js` (player ship), `enemy.js` (rival ships),
  `cannon.js` (arcs, balls, splashes), `islands.js` (islands, ports, treasure),
  `cargo.js` (crew + cargo + trade), `hud.js` (panels), `audio.js` (sounds),
  `input.js` (keyboard + mouse), `rng.js` (seeded random), `shots.js`
  (screenshot scene presets, `?shot=1|2|3`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — real renders of the game's own code.

## Verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node cli/makefun.mjs check --repo .   # from the kit directory
```

<sub>Entered on [make.fun](https://make.fun/?ref=git&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
