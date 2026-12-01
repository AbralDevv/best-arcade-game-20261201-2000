# GLASS-STRING — Saltport Kite Arcade

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/AbralDevv/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/AbralDevv/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Built for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000).

**GLASS-STRING** is an original offline desktop HTML5 Canvas arcade game with **12 escalating waves** (plus Endless Gale 13+), **6 clockwork rook archetypes**, **3 Storm Boss encounters**, **4 Wind-Crest power-ups**, **10 tracked arcade feats**, and a high-risk **Close-Graze ×8 + Snap-Shear** tether combat loop — built in pure vanilla ES modules with zero external dependencies and zero network requests.

## Core Arcade Loop (Learned in 10 Seconds, Mastered in 100 Rounds)

1. **Fly & Drape**: Steer your cobalt-gold war-kite across Saltport Harbour with `WASD` / `Arrow Keys` or the **Mouse**. A glass-coated kite string trails from the rolling brass reel cart on the stone parapet up to your kite; rooks crossing the line lock with a golden cut reticle.
2. **Graze for Risk Multiplier (`×1 → ×8`)**: Skim close to diving rooks, saw-shrikes, and crimson projectiles inside your outer **Close-Graze Halo** (without hitting the central gold diamond core) to build up to an **`×8 TEMPEST`** multiplier and immediately refill **Line Tension**.
3. **Snap-Shear (`Space` / `Left-Click`)**: Pull the brass reel taut to turn your entire glass string into a razor-gold blade, slicing enemy projectiles and shearing multiple rooks at once (`DOUBLE`, `TRIPLE`, `QUAD SHEAR!`) for combo multipliers, Wind-Crest drops, and tactile hit-stop bursts.

## Depth & Escalation

- **12 Named Waves across 3 Coastal Acts**: Morning Breeze (Waves 1–4), Copper Squall (Waves 5–8), and Lighthouse Gale (Waves 9–12), continuing into Endless Gale (Wave 13+).
- **6 Clockwork Rook Types**: *Iron Rook*, *Talon Diver* (telegraphed crimson dive line), *Cinder Gull* (parabolic ember-nuts), *Saw-Shrike* (spinning blade cross-slash), *Lantern Bomber* (2-HP armoured drum kite defused by full-tension shear), and *Storm Harrier* (paired flanking corridors), plus articulated *Iron Albatross* bosses.
- **4 Wind-Crest Power-Ups**: *Gale-Edge* (wide razor line), *Storm-Anchor* (Twin-Reel V-String), *Silk-Shield* (1-hit protective ward), and *Wind-Lull* (slows foes to 45%).
- **Clear Death Reason & Instant Restart**: Every hit reports the exact attacker and wave (`CAUSE OF LOSS` + impact reticle on Game Over), and pressing `R` restarts Wave 1 on the exact same frame.

## Controls

| Action | Input |
| --- | --- |
| Fly Kite | `W A S D`, `Arrow Keys`, or `Mouse Move` |
| Snap-Shear Glass String | `Space`, `Shift`, or `Left-Click` |
| Instant Restart (same frame) | `R` (or `Space` / `Click` on Game Over) |
| Pause / Resume | `P` or `Esc` |
| Toggle Generative Audio | `M` |

## Play Locally & Build Dossier

```bash
node serve.ts
# Open http://localhost:8080 in desktop Chrome

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source Structure

- `game/index.html` — Offline static shell
- `game/src/constants.js` — Stage bounds, physics tuning, multiplier ladder, 3 coastal palettes
- `game/src/rng.js` — Deterministic seeded `sfc32` PRNG
- `game/src/waves.js` — 12-wave campaign, 6 rook archetypes, 4 wind-crests, boss specs
- `game/src/feats.js` — 10 tracked arcade feats and live evaluator
- `game/src/simulation.js` — Pure 60 Hz simulation, line-segment shearing, grazing, AI, death ledger
- `game/src/controls.js` — Same-frame keyboard and pointer input
- `game/src/audio.js` — Generative WebAudio sound synthesizer
- `game/src/sprites.js` — Hand-inked maritime woodblock & gouache sprite painters
- `game/src/hud.js` — Top maritime HUD, boss armour bar, title, pause, and Game Over ledger
- `game/src/renderer.js` — Canvas 2D compositor, shake, shear bursts, nearest-threat spotlight
- `game/src/scenes.js` — Deterministic `?shot=...&seed=...` scene director
- `game/src/main.js` — Boot and fixed-timestep 60 Hz loop

## License

MIT — see [LICENSE](./LICENSE).
