[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ZhaoJun233/neon-post-rush-delivery/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ZhaoJun233/neon-post-rush-delivery/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/reward?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON POST — Rush Delivery

An original neon arcade game: you are a hover-courier in a night-city arena. Pick up coloured parcels before their timer rings run out, stack up to three for double and triple pay, and race them to the matching colour-and-shape gate while magenta sentinels hunt you. Chain deliveries to build your combo, grab near-miss bonuses, survive escalating waves — three lives, one screen, instant restart.

## Play

Open `game/index.html` in a desktop browser — it runs fully offline, no build step, no network.

- Move: Arrow keys or WASD
- Dash: Space, or click toward the pointer
- Pause: P · Mute: M · Start: Enter · Restart: R

## Build / verify

`node main.ts` (Node 22+, standard library only) copies `game/` and `screenshots/` to the output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`) and writes `dossier.json` there. Running it twice produces byte-identical output.
