# Gobble Run — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kinoy-1/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kinoy-1/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original turkey escape game for the [make.fun bounty: Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) (referral: `ref=qzezv1jd`).

Thanksgiving morning. Farmer Bram has the carving knife out. You are Giblet the turkey — run 2,000 metres from the farmyard, through the kitchen gauntlet, into the forest, and do **not** become dinner.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no build step — every file the game loads lives under `game/`.

| Key / Click | Move |
|---|---|
| `Space` / `↑` / `W` / click | Jump |
| `↓` / `S` / click low | Slide |
| `Shift` / `X` / click top | **Feather Dash** — a burst of speed with brief invulnerability |
| `H` | Hide in a haystack when one is near — the farmer loses the trail |
| `P` / `Esc` | Pause · `M` — mute |

## What is in the game

- **Three stages** — Farmyard (fences, hay bales, mud), Kitchen Gauntlet (the oven, swinging carving knives), Forest Freedom (logs, rolling pumpkins) — each faster than the last.
- **Farmer Bram chases you** — a gap in metres that closes when you stumble and opens when you eat corn or dash. He shouts when he corners you and searches the haystacks when you hide. If the gap closes, you lose a life. Three lives; the Pumpkin Charm relic adds a fourth.
- **Corn Combo** — consecutive corn without a hit builds a multiplier up to x5.
- **Three relics** — Golden Corn (the combo never resets), Lucky Feather (Feather Dash recharges twice as fast), Pumpkin Charm (+1 heart).
- **Title screen, HUD** (score, distance, stage progress, lives, dash meter, combo, relics), **caught and escaped end screens**, restart, pause, synthesized WebAudio sound and a plucky autumn loop — no audio files.
- **Screenshots** in `screenshots/` are real renders of the game's own code, staged deterministically with `?shot=start|play|kitchen|escaped|end&seed=N`.

## Layout

- `game/index.html` — the page; `game/src/` — one file per job: `config.js` (tuning and stages), `random.js` (seeded RNG), `audio.js` (synth sound), `input.js` (keyboard and mouse), `turkey.js` (run, jump, slide, Feather Dash), `farmer.js` (chase, search and corner AI), `obstacles.js` (spawner, obstacles, corn, haystacks, relics), `stages.js` (stage and relic progression), `world.js` (state, collisions, scoring), `render.js` (all canvas art), `shots.js` (screenshot scenes and the autopilot), `main.js` (boot and the fixed-step loop).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
