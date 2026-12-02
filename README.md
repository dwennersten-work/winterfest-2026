# ❄️ Winterfest 2026 ❄️

A browser multiplayer 3D game for teaching cloud computing. Students join with a link, and the teacher shows the VM working hard in `htop`.

**The game:** a fake, EVIL Santa has taken over the North Pole. It's a Christmas snowball fight in a big snowy town, played in three phases:
1. **Snowball Fight** (free-for-all): hit other players to earn money, and buy winter weapons, a Sled Shield and cozier outfits in the Elf Supply Shop. Grab power-ups lying around: ☕ Hot Cocoa (heal), 🎁 Mystery Gift, 🍬 Sugar Rush (x1.5 damage), ⭐ Star Power (invincible).
2. **Owl Showdown**: two teams of owls; the more you earned, the bigger your owl.
3. **Evil Santa**: the whole class vs. Santa on a flying sleigh pulled by a giant polar bear. He drops exploding presents from the sky and sends elves (1 per 3 players) with snowball machines after random players. Knock out every elf and he lands: now he can be hit, the bear bites anyone close, and he throws presents and burning coal. Then he flies off with a new wave of elves.

Weapons: Snowball Flinger, Hailstorm Blaster (spread), Candy Cane Swipe (melee), Snowman Bomb (area), Fruitcake Lobber, Icicle Sniper, Gumdrop Gatling (fast) and the Snow Cloud Bomb (whiteout). Also: 3 seconds of spawn protection, exponential fall damage, a full leaderboard on Tab, rides that run on cocoa fuel, and ziplines between roofs. Built on Stain Wars ([../MultiPlayerGame](https://github.com/dwennersten-work/stain-wars)).

## Install on a DigitalOcean droplet
1. Create a droplet: **Ubuntu 24.04, Basic, Regular, $6/mo (1 vCPU / 1 GB)**. It costs about $0.009/hour, so delete it when class is done.
2. SSH in as root (or use the droplet's web Console) and run:
   ```bash
   curl -fsSL https://raw.githubusercontent.com/dwennersten-work/winterfest-2026/main/install.sh | bash
   ```
3. Give students `http://<droplet-ip>`. Run `winterfest url` any time to see it again.

To try out a branch before it goes to `main`, use that branch's script and name the branch:
```bash
curl -fsSL https://raw.githubusercontent.com/dwennersten-work/winterfest-2026/<branch>/install.sh | BRANCH=<branch> bash
```

## During class
| Command | What it does |
|---|---|
| `htop` | Live CPU/RAM. Screenshare this. |
| `winterfest newgame` | Start a fresh game: 15 min Snowball Fight + 5 min Owl Showdown + 5 min Evil Santa (everyone starts over) |
| `winterfest newgame 10 5 5` | Choose the minutes of each phase (`newgame 10 0 5` skips the owls) |
| `winterfest boss 5` | Jump straight to a 5-minute Evil Santa fight |
| `winterfest skip` | Jump to the next phase now |
| `winterfest stop` | End the game, back to free play |
| `winterfest url` | Print the link to give students (`http://<droplet-ip>`) |
| `winterfest status` | Game phase, time left, humans, bots, server memory |
| `winterfest bots 20` | Add 20 derpy bots (more load!). At most 150 bots in total |
| `winterfest nobots` | Remove bots |
| `winterfest reset` | Stop any game; everyone starts over |
| `winterfest logs` | Follow the server log |
| `winterfest update` | Pull the latest version of the installed branch and restart |
| `winterfest student add '<key>'` | Let a student run games over SSH: a `student` login that only gets a menu of game commands, `htop` and logs (no shell, no sudo). See [student_access.md](student_access.md) |
| `winterfest student remove` | Take that access away (or just delete the droplet) |

**Lesson idea:** start with no one connected and look at `htop`. Let students join and watch CPU go up. Then run `winterfest bots 50` and watch it climb more.

## Controls
WASD or arrow keys + Space to move and jump (Space again in the air to double jump) · mouse to aim, click to throw · 1-7 or Q weapons · right-click/Shift scope (Icicle Sniper) · G Snow Cloud Bomb · B shop · hold Tab for everyone's scores · E drive/zipline · T emotes. Phones and tablets get touch controls.

## Run locally
```bash
npm install
npm start   # http://localhost:3000
npm test    # simulations against the real server
```
