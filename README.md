# makefun-space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sompong1933/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sompong1933/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

STARFALL SURVEY — a complete original space exploration game: pilot the survey ship Kestrel-9 across the Ember Reach, scan 9 planets and 14 sites, harvest Helium-3, Xenocrystals and Salvage, dodge the asteroid belt, solar flares and pirate drones, and bring the full chart home to Lantern Base.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or open `game/index.html` directly — the game runs from static files with no network requests.

## How to play

- **WASD / arrow keys** — thrust
- **Click** — set an autopilot course
- **E (hold)** — scan a planet or site in range
- **SPACE** — repulsor pulse (knocks asteroids and pirates away)
- **M** — star chart (full map)
- **P** — pause, **N** — mute, **R** — restart

Scan all 14 sites, then dock at Lantern Base to complete the survey. Watch your fuel and hull: out of fuel far from base, or hull at zero, ends the mission.

## What is in here

- `game/` — the playable game (plain HTML + canvas JavaScript, no libraries, no external assets; all art drawn in code, all sound synthesised with WebAudio)
- `main.ts` — the Node 22 hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=qinoy-cow&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
