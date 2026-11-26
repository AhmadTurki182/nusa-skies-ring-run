# Nusa Skies: Ring Run

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/AhmadTurki182/nusa-skies-ring-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/AhmadTurki182/nusa-skies-ring-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**Nusa Skies: Ring Run** — a chase-view flight game over a tropical island chain. Thread all 12 golden rings in the slalom course, mind your fuel and the 150-second timer, then land on the runway island for a bonus. The jet, the islands, the sea and the sky are all drawn in canvas; the engine hum, wind and ring chimes are synthesised WebAudio — no outside assets at all.

Competition: [Make the best flight game](https://make.fun/bounty/best-flight-game-20261126-0057) — total prize $500, top 50 paid (1st $100). An AI judge compares games two at a time by their screenshots and an outline of their source; the more often it picks a game, the higher it ranks.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, plain static files.

Screenshot mode (used for the entry screenshots): `?shot=start`, `?shot=play`, `?shot=rings`, `?shot=land`, each with `&seed=1` for a fixed scene.

## Screenshots

1. `1-play.jpg` — mid-flight, jet threading the golden rings over the islands, full HUD.
2. `2-rings.jpg` — banked jet in the slalom, rings ahead.
3. `3-land.jpg` — final approach, runway lying flat on its island, windsock.
4. `4-start.jpg` — title screen over the island course.

## How it plays

- **Fly:** Arrows / WASD to pitch and bank, Shift throttle up, Ctrl throttle down, mouse steers too, P pauses, Space takes off.
- **Rings:** fly through the 12 glowing rings in order — each one scores, streaks build the bonus.
- **Fuel & time:** fuel drains with throttle, the clock runs 150 seconds — run dry or run out of time and the flight ends.
- **Land:** touch down on the runway island for a landing bonus; ditch in the sea and it's a crash.
- **HUD:** altitude, speed, heading compass, throttle, fuel, score, rings collected, and time — all lit, all live.
