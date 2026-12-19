# flight-exact-fb7-20261219

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb7-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb7-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

GLASS HARBOR: 9 sorties, 18 stages, 3 storm fronts, 18 refits, 20 feats - fly a rescue flying boat through Ha Long Bay before Typhoon No. 9, buying fuel, repairs and refits with storm minutes

You are Linh, pilot of the rescue flying boat Hai Au 07. Fly nine sorties across eighteen stages and three storm fronts, thread rings and speed gates on speed, flare fleets, drop crates, find the lost junk, lift the lighthouse keeper and land the last crew before the storm wall makes landfall. Between sorties, spend storm minutes on one of three priced turnaround cards: REFUEL, REPAIR or REFIT. Every card changes weight, climb, bingo fuel, float safety or the next front.

## Run it

```sh
node serve.ts --port 18080
# open http://127.0.0.1:18080
```

Keyboard: `W/S` pitch, `A/D` roll, `R/F` throttle, `Space` thread / drop / flare, `1/2` decide, `C` chase / cockpit, `M` chart, `P` pause, `N` mute, `G` gear, `L` flaps, `B` brakes, `Enter` land / confirm, `Esc` hangar. Mouse: drag the throttle slot; click cards and buttons.

## Screenshots

The four real 1024x640 renders in `screenshots/` are regenerated from the game's own `?shot=` states listed in `shots.json`:

1. `1-cover.jpg` - `?shot=cover&seed=9` - SORTIE 9/9 LAST LIGHT, ON RAILS x8, BINGO FUEL.
2. `2-cockpit.jpg` - `?shot=cockpit&seed=9` - SORTIE 4/9 MEDEVAC AT CUA VAN, final approach to sea lane 24, GO AROUND?.
3. `3-turnaround.jpg` - `?shot=turnaround&seed=9` - TURNAROUND PICK 1 OF 3, REFUEL / REPAIR / REFIT.
4. `4-debrief.jpg` - `?shot=debrief&seed=9` - EVERYONE HOME, flight recorder, GREASER, score 250304.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the unchanged vendored `vendor/makefun-game.ts`. `game/` is plain static files: one fixed 1024x640 canvas, 57 purpose-named ES modules, no library, no network request, no eval.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
