# CLAUDE.md

**Winterfest 2026**: a browser multiplayer 3D game for a classroom cloud-computing demo. Read `requirements.md` (the **Gameplay** section is the new game), then `decisions.md` (the *why*, including lessons from Stain Wars), then `TODO.md` (progress; mark items done as you go).

## Starting point
This folder is a **working starter skeleton**, not an empty project. It already runs and passes `npm test`: players walk around a snowy field with parody names, derpy bots wander, the server checks every move, the teacher CLI starts timed games, and the installer and student login work. **Build the new game on top of it.** Don't rewrite the plumbing (security, installer, admin CLI, movement checks) unless the gameplay truly needs it.

**Stain Wars is the reference implementation**, a finished game built the same way: `../MultiPlayerGame` (or https://github.com/dwennersten-work/stain-wars). When you need something it already has, read its code and copy the pattern instead of inventing a new one:
- `public/game.js`: touch controls for phones (`TOUCH`), synthesized Web Audio sounds (`SFX`), merging thousands of boxes into one mesh, projectiles drawn from server data, shop UI, kill feed, minimap, results screen with confetti.
- `server.js`: server-side projectiles and damage, shop purchases, phases and teams, a boss, server-driven vehicles and ziplines, anti kill-farming.
- `tests/`: how to simulate cheaters, buildings and features against the real server.

## Layout
- `server.js`: Node HTTP + Socket.io. Authoritative game state, derpy bots, localhost-only `/admin/*` endpoints.
- `public/shared.js`: constants used by BOTH server (require) and client (global `Shared`): map boxes, collision, movement, names. Change gameplay numbers here.
- `public/index.html`, `public/game.js`, `public/style.css`: Three.js client (ES module, Three from unpkg via importmap, no build step).
- `install.sh`: droplet installer (Ubuntu). Clones the repo to `/opt/winterfest`, systemd service `winterfest`, port 80. `BRANCH=<name>` installs a branch for testing.
- `scripts/admin.sh`: teacher CLI, symlinked to `/usr/local/bin/winterfest`. `winterfest student add '<key>'` gives a student a menu-only SSH login (`student-shell`).
- `student_access.md`: beginner guide for that student (Windows/Mac SSH setup, game-day commands). Keep it in sync when menu commands change.
- `tests/sim_server.js`: loads the real `server.js` with a fake clock and fake sockets (`npm test`, also try `DT=0.05 npm test`).

## Run locally
`npm install && npm start`, then open http://localhost:3000 (PORT env overrides). Open a second tab to see two players.
Admin: `curl localhost:3000/admin/status`, `/admin/newgame?ffa=15&team=5&boss=5` (decimals work for quick tests), `/admin/boss?min=5`, `/admin/skip`, `/admin/stop`, `/admin/bots?n=10`, `/admin/nobots`, `/admin/reset`.

## Conventions
- Keep it simple: MVP quality, minimal error checking, no build tooling, no extra dependencies.
- Units: meters; player position = feet; y up. Server ticks at 30Hz and broadcasts at 20Hz.
- The map is boxes with a bottom (`y`) and a `top`, in `S.BOXES`. Keep walls and floors at least 0.4m thick so shots and moves can't tunnel through.
- Record any important new decision in `decisions.md`. Put new ideas in `TODO.md`.
- When you add a teacher command: add the endpoint in `admin()`, the case in `scripts/admin.sh`, the student-shell allow-list (if students may run it), `README.md`, `student_access.md` and the installer's command list.
- Add a check to `tests/sim_server.js` for each new rule the server enforces, and run `npm test` before saying something works. Tests don't cover rendering, so also play it in a browser.

## Security rules (see `decisions.md` → Security)
- **Never trust the client.** Validate every socket message in the server: types, `Number.isInteger` for indexes (blocks `__proto__`), `Number.isFinite` for numbers. Clients send intent or positions only. Score, damage, money, hits and fire rate are decided on the server.
- New gameplay that affects movement (speed boosts, sliding, launch pads, vehicles) must keep `clientMove` in sync, or honest players get snapped back and cheaters get a gap. Anything the server moves itself (vehicles, sleds) takes only input from the client, never positions.
- Never commit secrets (tokens, passwords, `.env`). The repo is public. Never put DigitalOcean credentials on the droplet.
- Keep the service non-root and sandboxed in `install.sh`. The server must not need to write files.
- New admin features stay localhost-only, or get a password if they're ever exposed.
- The student login (`student-shell` in `admin.sh`) only allows allow-listed commands with numeric arguments. Never add anything that opens a shell, pager or editor (`less`, `vi`, `read -e`, `journalctl` without `--no-pager`).
- Avoid new dependencies. If one is added, commit `package-lock.json` (the installer uses `npm ci`).
- Never render player-controlled text with `innerHTML` (use `textContent`). Today, names are server-picked.
- Repo: https://github.com/dwennersten-work/winterfest-2026 (public; install.sh pulls from it).
