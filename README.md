# ember-orbit

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Jlele12/ember-orbit/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Jlele12/ember-orbit/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Ember Orbit is an original arcade game: you fly a dart ship along three rings around a burning
core, threats spiral in from the rim, and one pulse fired along your own arc clears them. Inner
rings score up to 4x and a combo chain multiplies every kill, so the game pays for the risk of
diving inward. Waves escalate, pickups patch the core, and the run ends when the core burns out.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or just open `game/index.html` in a desktop browser: the game is static files, no build step and no
network request. To hand the entry in, `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes
`out/dossier.json` beside `out/game/` and `out/screenshots/`.

**Controls:** ← → steer · ↑ ↓ change ring · SPACE or click pulse · P pause · M mute.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x9f5mgjb&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
