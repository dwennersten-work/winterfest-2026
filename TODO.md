# TODO

## Phase 0 — Starter skeleton (done before the build session)
- [x] Docs: requirements template, CLAUDE.md, decisions.md (with Stain Wars lessons), README.md, student_access.md
- [x] Server: static files, localhost-only admin, connection/message limits, parody names, server-checked movement, derpy bots, timed game → results → free play, 20Hz snapshots
- [x] Client: snowy placeholder map, first-person walking + double jump, other players with name tags, leaderboard, game clock, results screen
- [x] `install.sh` (Node, systemd `winterfest`, port 80, htop, sandboxed non-root user) and `scripts/admin.sh` (teacher CLI + student menu login)
- [x] `tests/sim_server.js`: honest moves, speed hack, teleport, flying, walls, bad input, bots, game session (passes with `DT=0.05` too)

## Before the build session (teacher)
- [x] Write the **Gameplay** section of `requirements.md` (and game day, players, game length)
- [x] Create the public GitHub repo `dwennersten-work/winterfest-2026` and push this folder (`git init`, commit, push to `main`)

## Phase 1 — MVP: Winterfest (built on Stain Wars)
- [x] Bigger snowy North Pole town (5x5 blocks, 22 buildings with stairs, Ice Towers, Ice Rink with a giant tree, pine trees, snow forts, Cocoa Fuel station, ziplines)
- [x] Snowball fight (free-for-all): winter weapons, Elf Supply Shop, Sled Shield, cozy outfits, weapon levels, anti-farming
- [x] New weapon: Gumdrop Gatling (faster shooting); Icicle Sniper, Snowman Bomb (AoE), Hailstorm Blaster, Candy Cane Swipe, Fruitcake Lobber, Snow Cloud Bomb
- [x] Owl Showdown teams (kept from Stain Wars)
- [x] Evil Santa boss: flying sleigh + polar bear, presents from the sky, elves (1 per 3 players) with snowball machines, lands when the elves are down, bear bite, presents + burning coal, new wave after 35s
- [x] Power-ups: Hot Cocoa, Mystery Gift, Sugar Rush, Star Power (server-side pickups)
- [x] Student requests: arrow keys, spawn shield, bigger map, more weapons/power-ups, full leaderboard (Tab), exponential fall damage
- [x] Winter look and sounds (snowfall, blizzard + purple night in the Santa fight, jingle, ho ho ho, roar, chomp)
- [x] Server checks with tests: falls, spawn shield, power-ups, sugar/star, burn, elves, Santa immunity/landing/bite/attacks/win/loss

## Phase 2 — Polish
- [x] Touch controls for phones (from Stain Wars)
- [x] Teacher commands: `newgame [ffa] [team] [boss]`, `boss [min]` (endpoint, admin.sh, student allow-list, README, student_access.md, installer)
- [ ] Playtest balance: Santa HP (2500/student), elf HP and fire rate, fall damage curve, power-up respawn time

## Before game day
- [ ] Install on a fresh droplet and play it with a few people (two laptops + a phone)
- [ ] `winterfest bots 50` and watch `htop`: make sure a 1 vCPU droplet copes
- [ ] Check frame rate on a school laptop
- [ ] If a student helps run it: `winterfest student add '<key>'` and have them run `status`

## Later (ideas, not started)
- [ ] Web admin dashboard with live CPU/RAM/player graphs for screensharing
- [ ] Subresource Integrity for the unpkg Three.js import (or vendor `three.module.js` into `public/`)
