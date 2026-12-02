# Decisions

Important decisions and *why*. A fresh context should read this first (after `requirements.md`).
Everything above **Gameplay** was carried over from Stain Wars (`../MultiPlayerGame/decisions.md` has the full history). Add this game's own decisions under Gameplay.

## Purpose & audience
- **Why the game exists:** a teacher demo of cloud VM usage. Students play live while the teacher screenshares `htop` on the droplet, so they see CPU/RAM rise with load. Bots exist mainly to add load on demand (`winterfest bots 50`).
- **Players:** middle/high school students on **laptops** (touchpad or mouse + keyboard). Phones and tablets should also work with touch controls (Stain Wars' `TOUCH` code is the pattern: picked by `(hover: none) and (pointer: coarse)`, so a laptop with a touch screen keeps the laptop controls; left thumb joystick, right thumb drags to aim, landscape only).
- **No accounts, no chat, no persistence.** Students click a link and get a random **parody** celebrity name (e.g., "Taylor Swiftly"). Real names were avoided because the players are minors in a school setting. Leaving resets you.

## Platform
- **Stack:** Node.js + Socket.io server, Three.js client loaded from unpkg (no build step). One language, small footprint, quick to write.
- **Droplet:** Basic **$6/mo (1 vCPU / 1 GB), Ubuntu 24.04**, a fresh droplet that runs only this game. It costs about $0.009/hr, so delete it after class. A small box is *better* for the lesson because load shows up visibly in htop.
- **Access:** plain `http://<droplet-ip>` on **port 80**. No domain/HTTPS. Port 80 avoids school firewalls blocking odd ports.
- **Install:** public GitHub repo `dwennersten-work/winterfest-2026` + one-liner `curl … install.sh | bash`. Runs as systemd service `winterfest` from `/opt/winterfest`. `BRANCH=<name>` installs a branch for testing; `winterfest update` keeps the installed branch.
- **Installer ignores file modes** (`core.fileMode false`): it makes `admin.sh` executable after cloning, which git would otherwise count as a local change and refuse to update.
- **Name:** "Winterfest" is a working name. The service, CLI command, folder and repo are all `winterfest`, so renaming the game only means changing `S.TITLE` and the docs, not the infrastructure.

## Game sessions (starter)
- **Free play until the teacher starts a game.** `winterfest newgame [ffa] [team] [boss]` wipes everyone's progress and runs a timed game → 30s results → free play. **No timer starts by itself**, so a game can't run out on an empty server before class. One game at a time in one arena (a single class on a small droplet doesn't need rooms). All state is in memory, since the server must not write files.
- Extend the phases (`setPhase`/`advance` in `server.js`) for the new game. Stain Wars ran free-for-all → team showdown → boss, set by `newgame 15 5 5`.

## Gameplay
- **Built by re-theming Stain Wars, not from scratch.** Its client, server, shop, vehicles, ziplines, owl teams and boss framework were copied, and the food fight became a snowball fight. The phases stay: Snowball Fight (ffa) → Owl Showdown (team) → Evil Santa (boss), started by `newgame 15 5 5` or `boss 5`.
- **Weapons map onto Stain Wars' slots** so the server and shop logic carried over: Snowball Flinger (squirt gun), Hailstorm Blaster (shotgun), Candy Cane Swipe (whip), Snowman Bomb (AoE), Fruitcake Lobber, Icicle Sniper, plus a new **Gumdrop Gatling** ("faster shooting"). The Snow Cloud Bomb (whipped cream) is slot 7 (`S.FLASH`). The tray is now the Sled Shield. Pumpkin seekers were dropped (YAGNI).
- **Evil Santa is only hittable when landed.** Up in the sky (24m) he circles the Ice Rink and drops exploding presents; hits on him just pop with an "immune" hitmark. Each wave has `ceil(players / 3)` elves (max 20, 90 HP each). Elves pick a random player and fire bursts from a snowball machine. The last elf down lands Santa for 35s: the polar bear bites anyone near its jaws (35 dmg, at most once per 1.1s), and Santa throws presents or a handful of burning coal (sets you on fire for 3s). Then he flies off with a new wave. Santa's HP is 2500 per student + 250 per bot (min 2500), adjusted as people join and leave, as in Stain Wars. Head hits do double damage.
- **Everyone is on one side in the boss fight** (no friendly fire), and bots attack the elves and Santa too.
- **Spawn shield (student request):** 3s of invincibility after respawning (`S.SPAWN_SHIELD_MS`), shown as a bubble. Throwing anything ends it early, so it can't be used to attack safely. It doesn't block fall damage.
- **Exponential fall damage (student request)** replaces Stain Wars' instant death above a fall limit: `8 * (2^((drop - 4) / 2.5) - 1)`, so 4m is free, a 7.2m roof hurts a little (~20), 10.8m hurts a lot (~60) and the 18m Ice Towers knock you out. Big owls divide the drop by their size.
- **Power-ups** sit on 38 spots (one in front of every building door, one at every street crossing) and come back as a random kind 25s after being taken. The server decides pickups (within 1.6m, on the ground), so they can't be grabbed from a roof or from far away.
- **Bigger map (student request):** a 5×5 grid of blocks (340m across) instead of 4×4. The Icicle Sniper's range went up to 420m so it still reaches the far corner tower.
- **Full leaderboard (student request):** hold Tab (or tap the small board on a phone) for everyone's money, knockouts and earnings. It uses `textContent`, like everything else.
- **Arrow keys** move too (student request).
- **Look:** a snowy town with pine trees, snow forts, a giant Christmas tree in the Ice Rink, a candy-cane fence and constant snowfall. In the Santa fight the colors turn to a stormy purple night with a blizzard (the same two-color-set swap Stain Wars used for Thanksgiving).

## Lessons from Stain Wars (keep these)
- **Students will cheat from the browser console on day one.** They edited `Shared.SPEED` and gravity. So the server validates every move (`clientMove`: speed token bucket refilling at 1.05× walk speed, a jump-height ceiling, max air time, swept collision so nobody blinks through walls), and `Shared` is deep-frozen (a speed bump only; the server checks are the real defense). In simulation, 1.5× and 3× speed hacks end up at about 1.05× on the server, with zero snap-backs for honest players.
- **Server-authoritative everything that matters:** projectiles, hits, damage, score, money, purchases, cooldowns. The client sends only intent (weapon + aim direction) or its position. The server fires from its own copy of the player's position (no shooting through walls), and the client draws shots from the server's origin and velocity so what you see is what the server checks.
- **A whole school shares one IP** (NAT). So the per-IP cap is generous (40), and anything that rewards eliminations needs **anti-farming** (students fed kills from extra tabs): idle victims pay nothing, repeat kills on the same victim pay less, and income is capped near what a great legit player earns.
- **The server must never crash mid-class.** A request for `//` made `new URL` throw and killed the process; systemd restarted it, but the game in progress was lost. Bad URLs get a 400, and `uncaughtException` is logged instead of exiting. A bad socket packet also used to crash it, and `w: "__proto__"` leaked projectiles: hence the validation rules in `CLAUDE.md`.
- **Low frame rates break things fast clients never see.** Stairs rose 0.35m and `STEP_UP` was 0.35m, so 20fps players couldn't climb at all (they dip 0.055m below the floor each frame). Hence `STEP_UP` 0.4 and `DT=0.05 npm test`.
- **Thin walls let shots and moves tunnel through.** Walls and floors are at least 0.4m, thicker than the 0.3m sampling step. Blasts need a clear line (`S.lineClear`) or they hit through floors.
- **Name tags drawn on top of everything** gave away players hiding indoors. Keep them depth tested.
- **Real classes behaved differently than expected** (balance numbers changed after every playtest). Put tunable numbers in `shared.js`, and playtest with a few people on a real droplet before game day.
- **Phones need their own controls** and were added late. If phones matter, plan touch controls in the MVP or copy Stain Wars' early.
- **Sounds are synthesized** with Web Audio (no audio files to download). Kids loved the silly sounds; worth doing early.
- **Bots should be derpy, not good.** Smart bots weren't needed; their job is load and chaos. Cap them (150 total) so a 1 vCPU droplet can't be swamped.

## Admin
- **System usage = `htop`**, screenshared by the teacher.
- **Teacher controls are CLI only:** `winterfest newgame [ffa] [team] [boss] | boss [min] | skip | stop | reset | bots N | nobots | status | url | logs | update` on the droplet. They hit localhost-only HTTP endpoints on the game server.

## Security
The goal is to make sure that hosting the game can't hurt the teacher's GitHub or DigitalOcean accounts, and that students can't break the game.
- **No secrets anywhere.** The repo is public, and the droplet never gets a DigitalOcean API token or `doctl` login, so a compromised droplet can't reach the DigitalOcean account. The teacher deletes the droplet after class.
- **The GitHub account is the root key.** `install.sh` and `winterfest update` run code from the repo as root, so GitHub 2FA is required.
- **The service runs as user `winterfest`, not root.** Sandboxed with systemd (`ProtectSystem=strict` etc.), allowed to bind port 80 only through `CAP_NET_BIND_SERVICE`. The server never writes files.
- **`npm ci`** installs exact locked versions, so an install never pulls in a surprise new dependency release.
- **Every socket message is validated** for type, range and finiteness before use.
- **Abuse limits:** 80 humans total and 40 per IP. Each socket may send 60 messages per second before it's disconnected, and socket.io messages are capped at 10KB.
- **Admin endpoints are localhost-only** (checked against the socket's remote address). Don't put a reverse proxy in front without adding a password, or the admin endpoints become public.
- **Static files:** paths are normalized and must stay inside `public/` (no `../server.js`); responses send `nosniff` and `X-Frame-Options: DENY`.
- **Student operator = SSH key with a forced command** (`winterfest student add '<key>'`). One `student` user, key login only, no password and no sudo. Its `authorized_keys` line uses `restrict,pty,command="winterfest student-shell"`, so the key can only open a menu of allow-listed game commands plus `htop` and `logs`. Arguments must be numbers. Pagers and `read -e` are avoided because they can open a shell. Pitfalls: `restrict` also turns off the terminal, so `pty` is needed for htop. Use `trap ':' INT`: with no trap Ctrl+C kills the menu; with `trap '' INT` the children inherit "ignore" and Ctrl+C can't stop htop/logs.
- **Not preventable without a big rewrite:** aimbots (good aim looks the same as a script) and wallhacks (every client gets every position). Accepted for a classroom game.

## Process
- Build an MVP fast ("the gist"), keep error checking minimal, and track extras in `TODO.md`.
- **`npm test`** runs simulations against the real `shared.js` and `server.js` with no new dependencies: honest movement, speed hacks, teleporting, flying, walls, bad input, bots and the game session. Run with `DT=0.05` too. It doesn't cover rendering, so also play it in a browser.
