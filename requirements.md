# Purpose
To have a way to run a live multi-user program that will show the usage of a virtual machine for students learning about cloud computing. Students play live while the teacher screenshares `htop` on the droplet, so they see CPU and RAM rise with load.

This is the second classroom game. The first, **Stain Wars** (`../MultiPlayerGame`, https://github.com/dwennersten-work/stain-wars), worked well. Reuse its patterns and its lessons (see `decisions.md`).

You can use as much of the existing game as works and as fits to build this out. 


# Platform (same as Stain Wars)
- DigitalOcean droplet: Basic $6/mo (1 vCPU / 1 GB), Ubuntu 24.04, a fresh droplet that runs only this game, on port 80.
- Public GitHub repo `dwennersten-work/winterfest-2026` with a one-line install script (already in this folder).
- 3D in the browser with Three.js, Node.js + Socket.io server, no build step.

# Audience (same as Stain Wars)
- Online middle school and high school students, on school laptops (some on phones).
- No student accounts or logins. Completely online with no downloads: click a link and play.
- Students get a random parody celebrity name (no real names, no typing names, no chat).
- If they leave and come back, they start over (no saved progress, no database).

# Game day
- Event: Winterfest 2026
- Date: ____________
- Expected players: about ____ students (plus bots for load)
- Length of one game: about ____ minutes

# Gameplay
- Let's build off of the existing game in "C:\Programming\MultiPlayerGame"
- The new gameplay will be 
  - Christmas themed
  - Instead of a food-fight, it will be a snowball fight
  - Instead of a giant turkey, the boss fight will be an evil santa who summons at intervals mini-elves (not too scary though) 
    - Santa's abilities are that he flys around on a sleigh pulled by a giant polar bear 
      - The polar bear can bite players that are too close.  
      - The evil santa throws exploding presents and burning coal. 
    - The elves pick random players and attack with snowball machines
    - add 1 elf per 3 players
    - Santa comes down out of the sky when all elves are defeated.
  - Instead of different kinds of food, players can upgrade their initial snowballs to a variety of winter themed (non-violent) snow/ice/candy winter items with the same basic themed abilities (sniper, aoe, regular, faster shooting, etc.)
  - The basic premise is that a fake santa has taken over the North pole.  SO, the buildings, atmosphere, etc all need to be winter themed.  The structure and appearence of things need to all change to match. 


# Time budget
- Everything must be built in one vibe-coding session (about a 5-hour token limit using Opus 5.5 on a Pro plan). Work in phases and keep `TODO.md` up to date as you go.
- Get a working, fun version first (aim for about 30 minutes): the "gist" that meets the gameplay above. Then add to it. Avoid extra features and heavy error checking in the first version.

# Admin console (same as Stain Wars)
- The teacher screenshares `htop` during play.
- Teacher controls are a CLI on the droplet (`winterfest newgame`, `skip`, `stop`, `bots N`, ...). A student helper can run the same game commands through a menu-only SSH login (`student_access.md`).


# Build out the entire game in working "chunks".  As you have the time, loop in the following feedback from student requests from the previous game. 
- add arrow key support on the keyboard instead of just wasd
- have a respawn cool-down where you are invicible for a period of time after respawning so you don't get spawn-camped
- increase the map size
- have more power-ups, weapons, and tools
- have a convenient way of seeing the entire leaderboard for all players in the game
- make fall damage exponential based on fall distance (instead of instant death based on just one height level)
