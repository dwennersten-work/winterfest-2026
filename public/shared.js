// Shared by server (require) and client (window.Shared). Tweak gameplay numbers here.
// Winterfest: a snowball fight in a North Pole village taken over by an Evil Santa. Built on Stain Wars.
(function (S) {
  S.TITLE = 'Winterfest';
  S.ARENA = 170;           // arena half-size (meters): a 340m village (Stain Wars was 280m; students asked for a bigger map)
  S.SPEED = 8;             // walk speed
  S.GRAVITY = 22;
  S.JUMP = 9;
  S.JUMP2 = 8;             // double jump (press Space again in the air)
  S.MAX_RISE = (S.JUMP * S.JUMP + S.JUMP2 * S.JUMP2) / (2 * S.GRAVITY);   // highest possible double jump
  S.MAX_FALL = 40;         // terminal velocity
  S.RADIUS = 0.5;          // player radius
  S.HEADROOM = 1.9;        // collision height of a normal player (owls scale it: see bodyScale)
  S.STEP_UP = 0.4;         // ledges this high are walked up. Stairs rise 0.3, and a slow client (20fps) dips 0.055 below the floor each frame
  S.PLAYER_H = 2;          // a player's height
  // Fall damage grows exponentially with the drop (students asked for this instead of instant death at one height).
  // Measured from the highest point since you last stood on something, divided by your size (big owls are sturdier).
  // A double jump (3.3m) is free; a 2-story roof (7.2m) stings (~11), a 3-story roof (10.8m) hurts (~45), 14m+ is a KO.
  S.SAFE_FALL = 4;
  S.fallDamage = (drop, scale) => { const d = drop / (scale || 1); return d <= S.SAFE_FALL ? 0 : 8 * (2 ** ((d - S.SAFE_FALL) / 2.5) - 1); };
  S.MAX_HP = 100;
  S.RESPAWN_MS = 2000;
  // Spawn protection (no spawn camping): invincible for a few seconds after (re)spawning, until you throw something.
  S.SPAWN_SHIELD_MS = 3000;

  // Winter outfits. More tiers = wilder colors + glow. res = fraction of damage blocked ("frost resistance").
  // Outfits are permanent and bought one level at a time (must own tier N to buy N+1).
  S.OUTFITS = [
    { name: 'Plain Pajamas',         cost: 0,   res: 0.00, shirt: 0xb8c4d6, pants: 0x7d8aa0, hat: 0x9fb0c8, glow: 0 },
    { name: 'Ugly Holiday Sweater',  cost: 30,  res: 0.05, shirt: 0x2e8b57, pants: 0x5a3a22, hat: 0xd62828, glow: 0 },
    { name: 'Cozy Mitten Set',       cost: 60,  res: 0.10, shirt: 0xffb3c6, pants: 0xa0d8ff, hat: 0xffffff, glow: 0 },
    { name: 'Gingerbread Suit',      cost: 90,  res: 0.15, shirt: 0xc68642, pants: 0x8b5a2b, hat: 0xffffff, glow: 0.1 },
    { name: 'Candy Cane Stripes',    cost: 130, res: 0.20, shirt: 0xff2244, pants: 0xffffff, hat: 0xff2244, glow: 0.2 },
    { name: 'Elf Costume',           cost: 180, res: 0.25, shirt: 0x1fbf4a, pants: 0xd62828, hat: 0x1fbf4a, glow: 0.3 },
    { name: 'Reindeer Onesie',       cost: 240, res: 0.30, shirt: 0x9b5a2e, pants: 0x6b3a1e, hat: 0xff2020, glow: 0.4 },
    { name: 'Frosty Snow King',      cost: 310, res: 0.35, shirt: 0xe8f8ff, pants: 0x6fd3ff, hat: 0xffd700, glow: 0.5, rainbow: 0.3 },
    { name: 'Northern Lights',       cost: 390, res: 0.40, shirt: 0x39ffb0, pants: 0x7b2ff7, hat: 0x00e5ff, glow: 0.6, rainbow: 0.6 },
    { name: 'Aurora Chaos Supreme',  cost: 480, res: 0.45, shirt: 0xff00aa, pants: 0x00ff88, hat: 0x00aaff, glow: 0.8, rainbow: 1.5 },
  ];
  // Grows with the square of the tier: fancy outfits make juicy targets.
  S.killReward = (victimTier) => 20 + 2 * victimTier * victimTier;

  // A game session: a free-for-all Snowball Fight, then a team Owl Showdown, then the Evil Santa boss.
  // Teacher can override all three: winterfest newgame 15 5 5
  S.FFA_MIN = 15;
  S.TEAM_MIN = 5;
  S.BOSS_MIN = 5;
  S.GAME_MIN = S.FFA_MIN;
  S.RESULTS_MS = 30000;    // how long the final results stay up before free play resumes
  // Owl size is linear in money earned this game, relative to the top earner.
  S.OWL_MIN = 0.8;
  S.OWL_MAX = 2.5;
  S.OWL_TOP_FLOOR = 100;   // nobody looks giant until someone has earned at least this much
  S.owlScale = (earned, topEarned) => S.OWL_MIN + (S.OWL_MAX - S.OWL_MIN) * earned / Math.max(topEarned, S.OWL_TOP_FLOOR);
  // Big owls collide at their size, so ones over ~1.4x can't fit through doors (2.7m). Small owls keep normal collision.
  S.bodyScale = (p) => Math.max(1, p.scale || 1);
  S.teamPoints = (victimEarned) => Math.max(1, Math.ceil(victimEarned / 20));
  S.TEAMS = [
    { name: 'Snowy Owls', owl: 'Snowy Owl', css: '#dff3ff', body: 0xf4f8ff, belly: 0xffffff, face: 0xffffff, beak: 0x333333, eye: 0xffc400 },
    { name: 'Great Horned Owls', owl: 'Great Horned Owl', css: '#b48cff', body: 0x3d2a8c, belly: 0x8f7fd8, face: 0xf4f0ff, beak: 0x15101f, eye: 0xff8a00 },
  ];

  // Winter weapons (snow, ice and candy). Everyone starts with the Snowball Flinger; the rest are bought once and kept.
  // Flags: pellets (shotgun), splash (radius), lob (extra upward speed), head (headshot damage),
  // pierce (ignores frost resistance), scope (zoom), pack/maxAmmo (consumable), blind (radius),
  // twoHanded (no shield allowed), noUpgrade (no damage levels).
  S.WEAPONS = [
    { id: 0, name: 'Snowball Flinger',  icon: '❄️', cost: 0,   cd: 0.11, speed: 30,  life: 0.5,  dmg: 8,  grav: 5,  r: 0.16, spread: 0.04, color: 0xffffff, desc: 'Rapid snowballs, short range' },
    { id: 1, name: 'Hailstorm Blaster', icon: '🌨️', cost: 40,  cd: 0.9,  speed: 32,  life: 0.35, dmg: 9,  grav: 6,  r: 0.12, spread: 0.22, pellets: 8, twoHanded: true, color: 0xbfe9ff, desc: '8 hailstones, brutal up close' },
    { id: 2, name: 'Candy Cane Swipe',  icon: '🍭', cost: 60,  cd: 0.55, speed: 40,  life: 0.11, dmg: 35, grav: 0,  r: 0.5,  color: 0xff2244, desc: 'Wide melee swing, 4m reach' },
    { id: 3, name: 'Snowman Bomb',      icon: '⛄', cost: 100, cd: 1.1,  speed: 17,  life: 2.5,  dmg: 55, grav: 18, r: 0.3,  splash: 4.5, lob: 4, color: 0xf0f8ff, desc: 'Lobbed, big snowy splash' },
    { id: 4, name: 'Fruitcake Lobber',  icon: '🎂', cost: 150, cd: 0.9,  speed: 24,  life: 2,    dmg: 60, grav: 9,  r: 0.28, splash: 2.2, lob: 2, color: 0x8b4513, desc: 'Heavy fruitcake, small splash' },
    { id: 5, name: 'Icicle Sniper',     icon: '🧊', cost: 250, cd: 1.4,  speed: 140, life: 3.0,  dmg: 50, grav: 0,  r: 0.1,  head: 999, pierce: true, scope: true, twoHanded: true, noUpgrade: true, color: 0x8fdcff, desc: 'Head = 1 shot, body = 2. Ignores outfits' },
    { id: 6, name: 'Gumdrop Gatling',   icon: '🍬', cost: 180, cd: 0.07, speed: 45,  life: 0.8,  dmg: 4,  grav: 3,  r: 0.12, spread: 0.07, twoHanded: true, color: 0xff7ad9, desc: 'Super fast gumdrops, medium range' },
    { id: 7, name: 'Snow Cloud Bomb',   icon: '☁️', cost: 30,  cd: 0.8,  speed: 16,  life: 1.4,  dmg: 0,  grav: 18, r: 0.25, blind: 10, lob: 4, pack: 3, maxAmmo: 6, color: 0xffffff, desc: 'Whiteout! Blinds nearby players. 3 per pack' },
  ];
  S.FLASH = 7;           // snow cloud bomb index (thrown with G, not a weapon slot)
  S.HEAD_Y = 1.62;       // hits above feet + this count as headshots

  // Sled Shield: bought once. Blocks hits from the front while you hold a one-handed weapon.
  // Broken shields come back after respawnMs. Headshots go over the top; a sniper body shot breaks it outright.
  S.TRAY = { name: 'Sled Shield', icon: '🛷', cost: 120, hp: 75, respawnMs: 5000, raiseMs: 400, cone: 0.34,
    desc: 'Blocks hits from the front. One-handed weapons only (not Hailstorm, Icicle or Gatling). Back 5s after it breaks' };

  // Weapon levels: knockouts with a weapon unlock damage upgrades for it, which you then buy.
  S.DMG_STEP = 0.05;
  S.LEVEL_STAINS = [2, 4, 7, 11, 16];   // total knockouts with that weapon to reach level 1, 2, ...
  S.weaponLevel = (stains) => S.LEVEL_STAINS.filter(n => stains >= n).length;
  S.upgradeCost = (bought) => S.OUTFITS[bought + 1].cost;
  S.canUpgrade = (W) => W.dmg > 0 && !W.noUpgrade;

  // Hits that aren't shop weapons: vehicles, falls and the boss fight. Ids start at 10 so they never clash with weapon slots,
  // and players can never fire them (fire() only takes S.WEAPONS). by = who gets named in the kill feed.
  S.EXTRA = {
    10: { name: 'Bumper',            icon: '🚙', dmg: 0,  color: 0x333333, noUpgrade: true },
    11: { name: 'Exploding Present', icon: '🎁', dmg: 35, color: 0xd62828, speed: 25, life: 6, grav: 14, r: 0.6, splash: 5, noUpgrade: true },
    12: { name: 'Burning Coal',      icon: '🔥', dmg: 9,  color: 0x222222, speed: 34, life: 2.5, grav: 4, r: 0.35, burn: 3000, noUpgrade: true },
    13: { name: 'Elf Snowball',      icon: '🧝', dmg: 5,  color: 0xffffff, speed: 30, life: 1.6, grav: 4, r: 0.16, by: 'A sneaky elf', noUpgrade: true },
    14: { name: 'Polar Bear Chomp',  icon: '🐻‍❄️', dmg: 35, color: 0xffffff, by: 'The polar bear', noUpgrade: true },
    15: { name: 'Coal Burn',         icon: '🔥', dmg: 3,  color: 0xff6a00, noUpgrade: true },
    16: { name: 'Fall',              icon: '🪂', dmg: 0,  color: 0x88ccff, by: 'Gravity', pierce: true, noUpgrade: true },
  };
  S.W = (w) => S.WEAPONS[w] || S.EXTRA[w];
  S.RUNOVER = 10; S.PRESENT = 11; S.COAL = 12; S.ELF_SHOT = 13; S.BITE = 14; S.BURN = 15; S.FALL = 16;

  // ---------- Power-ups ----------
  // Lying around the village; walk over one to grab it. They come back a while after being taken (as a random kind).
  S.POWERUPS = [
    { name: 'Hot Cocoa',    icon: '☕', color: 0x8b4513, desc: '+50 warmth' },
    { name: 'Mystery Gift', icon: '🎁', color: 0xd62828, desc: '+$10 and a Snow Cloud Bomb' },
    { name: 'Sugar Rush',   icon: '🍬', color: 0xff7ad9, desc: '+50% damage for 12s' },
    { name: 'Star Power',   icon: '⭐', color: 0xffd700, desc: 'Invincible for 6s' },
  ];
  S.SUGAR_MS = 12000; S.SUGAR_MULT = 1.5; S.STAR_MS = 6000; S.PICKUP_R = 1.6; S.PICKUP_BACK_MS = 25000;

  // ---------- Vehicles ----------
  // Server-driven: drivers send only throttle/steer, the server moves the car. Open-top so riders can shoot.
  // Seats are [right, forward] offsets in the car's frame (forward = -z when ry = 0, like players). Seat 0 drives.
  S.VEHICLE_TYPES = {
    truck: { name: 'Snowplow',        len: 5.4, wid: 2.6, hp: 450, top: 17, accel: 8,  turn: 1.5, color: 0xf4a300, seats: [[-0.6, -1.3], [0.6, -1.3], [-0.6, 0.9], [0.6, 0.9]] },
    car:   { name: 'Snowmobile',      len: 4.2, wid: 2.3, hp: 300, top: 21, accel: 11, turn: 1.9, color: 0x1e88e5, seats: [[-0.55, -0.6], [0.55, -0.6], [-0.55, 0.9], [0.55, 0.9]] },
    dog:   { name: 'Candy Cane Cruiser', len: 4.6, wid: 2.3, hp: 320, top: 20, accel: 10, turn: 1.8, color: 0xd62828, seats: [[-0.55, -0.7], [0.55, -0.7], [-0.55, 1.0], [0.55, 1.0]] },
    cart:  { name: 'Toboggan Kart',   len: 3.2, wid: 1.9, hp: 200, top: 24, accel: 14, turn: 2.3, color: 0x2e8b57, seats: [[-0.45, -0.1], [0.45, -0.1]] },
  };
  S.VEH_RES = 0.5;          // vehicles shrug off half of every hit (sniper included)
  S.VEH_H = 1.6;            // shots below this height hit the car, above it hit the riders
  S.SEAT_Y = 0.45;          // riders' feet height
  S.FUEL_MAX = 100; S.FUEL_BURN = 1.1; S.FUEL_FILL = 40;   // they run on hot cocoa: ~90s of full throttle; a fill-up takes ~2.5s
  S.VEH_RESPAWN_MS = 15000; S.STUCK_RESET_MS = 20000;
  S.ENTER_R = 2.5;          // how close to the car's body you must be to hop in
  S.vehDist = (type, vx, vz, ry, x, z) => {
    const T = S.VEHICLE_TYPES[type], dx = x - vx, dz = z - vz;
    const f = Math.abs(-dx * Math.sin(ry) - dz * Math.cos(ry)) - T.len / 2, r = Math.abs(dx * Math.cos(ry) - dz * Math.sin(ry)) - T.wid / 2;
    return Math.hypot(Math.max(0, f), Math.max(0, r));
  };
  S.runoverDmg = (speed) => 10 + 2.5 * Math.abs(speed);

  // ---------- Emotes ----------
  S.EMOTES = [
    { name: 'Disco Fever',     icon: '🪩' },
    { name: 'Fish Belly Flop', icon: '🐟' },
    { name: '6 7',             icon: '🖐️' },
    { name: 'Orange Justice',  icon: '🍊' },
  ];
  S.EMOTE_MS = 8000;

  // ---------- Ziplines ----------
  S.ZIP_SPEED = 15;
  S.ZIP_HANG = 2.4;
  S.ZIP_REACH = 2.6;

  // ---------- Boss: Evil Santa on a flying sleigh pulled by a giant polar bear ----------
  // The fight runs in waves. Santa circles high above the Ice Rink (out of reach) and drops presents while his elves
  // (1 per 3 players) hunt random players with snowball machines. When every elf is down, Santa lands and can be hit
  // for downMs; then he flies off and summons a new wave. Hits on Santa's head do double damage; hitting the bear or
  // sleigh counts too. The bear bites anyone near its head. Santa throws exploding presents and burning coal.
  // Positions are relative to the sleigh (center bottom), in its frame: fwd = meters ahead, up = meters up.
  S.BOSS = { name: 'Evil Santa', flyY: 24, lowY: 0.6, circleR: 40, roam: 22, speed: 6, climb: 8,
    santa: { fwd: -1.2, up: 2.8, r: 1.7 }, head: { fwd: -1.2, up: 4.9, r: 1.05 }, sleigh: { fwd: 0, up: 1.2, r: 2.3 },
    bear: { fwd: 7.5, up: 2.4, r: 2.4 }, jaw: { fwd: 10.2, up: 2.4 }, biteR: 4.2, biteMs: 1100,
    hpHuman: 2500, hpBot: 250, hpMin: 2500, cashPer: 10, downMs: 35000,
    elfPer: 3, elfMax: 20, elfHp: 90, elfCash: 6, elfSpeed: 0.55, elfRange: 18 };
  S.ELF_SCALE = 0.7;
  // Where a part of the boss is in the world, given the sleigh's x, y, z and heading ry.
  S.bossPart = (b, part) => { const P = S.BOSS[part], fx = -Math.sin(b.ry), fz = -Math.cos(b.ry); return [b.x + fx * P.fwd, b.y + P.up, b.z + fz * P.fwd]; };

  // Deterministic map so server and clients agree. A box is a solid block from height y up to top.
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  const r = rng(1225);
  S.BOXES = [];
  S.BUILDINGS = [];
  S.TREES = [];   // pine trees: a solid trunk box (in S.BOXES) with a snowy cone on top (looks only)
  const box = (x0, x1, z0, z1, y, top, color) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) S.BOXES.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y, top, color }); };

  // Sizes are chosen so nothing can be tunneled through: walls and floors are thicker than a projectile step or a move step.
  const FLOOR_H = 3.6, WALL = 0.5, SLAB = 0.4, RISE = 0.3, TREAD = 0.5, RUN = TREAD * FLOOR_H / RISE, LANE = 2.4;
  const DOOR = { w: 3, lo: 0, hi: 2.7 }, WINDOW = { w: 2, lo: 1.1, hi: 2.5 };
  const FLOOR_COLOR = 0xf2efe8, STAIR_COLOR = 0x9fb3c8, TRIM_COLOR = 0xffffff, GIFTS = [0xd62828, 0x1f9e4a, 0x2b6cd6, 0xf4c20d];

  function wall(alongX, fixed, from, to, y, top, openings, color) {
    const seg = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      if (alongX) box(a, b, fixed - WALL / 2, fixed + WALL / 2, y0, y1, color);
      else box(fixed - WALL / 2, fixed + WALL / 2, a, b, y0, y1, color);
    };
    let pos = from;
    for (const o of [...openings].sort((p, q) => p.at - q.at)) {
      const a = o.at - o.w / 2, b = o.at + o.w / 2;
      seg(pos, a, y, top);
      seg(a, b, y, y + o.lo);
      seg(a, b, y + o.hi, top);
      pos = b;
    }
    seg(pos, to, y, top);
  }

  // A hollow building you can walk around inside. Stairs switch back in two lanes against the north wall, up to a walled roof.
  function building(name, cx, cz, w, d, floors, color, doorX = 0) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const ax0 = x0 + WALL, ax1 = x1 - WALL, az0 = z0 + WALL, az1 = z1 - WALL;
    const sx0 = cx - RUN / 2, sx1 = cx + RUN / 2, laneA = [az0, az0 + LANE], laneB = [az0 + LANE, az0 + LANE * 2];
    const doorAt = cx + doorX, sideDoorAt = az1 - 1.7, roof = floors * FLOOR_H;
    S.BUILDINGS.push({ name, x: cx, z: cz, w, d, floors, roof, color, doorX: doorAt, doorZ: z1, sideDoorZ: sideDoorAt, sx0, sx1, laneA, laneB, ax0, ax1, az0, az1 });
    const windows = (from, to, doors, skip) => {
      const n = Math.max(1, Math.floor((to - from) / 5)), out = doors.map(at => ({ ...DOOR, at }));
      for (let i = 0; i < n; i++) {
        const at = from + (i + 0.5) * (to - from) / n;
        if (!doors.some(p => Math.abs(p - at) < 2.7) && !(skip && at > skip[0] && at < skip[1])) out.push({ ...WINDOW, at });
      }
      return out;
    };
    for (let f = 0; f < floors; f++) {
      const y = f * FLOOR_H, top = y + FLOOR_H, g = f === 0, lane = f % 2 ? laneB : laneA;
      wall(true, z1 - WALL / 2, x0, x1, y, top, windows(x0 + 1, x1 - 1, g ? [doorAt] : []), color);
      wall(true, z0 + WALL / 2, x0, x1, y, top, windows(x0 + 1, x1 - 1, [], [sx0 - 1.5, sx1 + 1.5]), color);
      wall(false, x0 + WALL / 2, az0, az1, y, top, windows(az0 + 0.5, az1 - 0.5, g ? [sideDoorAt] : []), color);
      wall(false, x1 - WALL / 2, az0, az1, y, top, windows(az0 + 0.5, az1 - 0.5, g ? [sideDoorAt] : []), color);
      for (let i = 1; i <= Math.round(FLOOR_H / RISE); i++) {
        const a = f % 2 ? sx1 - i * TREAD : sx0 + (i - 1) * TREAD;
        box(a, a + TREAD, lane[0], lane[1], y, y + i * RISE, STAIR_COLOR);
      }
      const fy = top - SLAB;
      box(ax0, sx0, az0, az1, fy, top, FLOOR_COLOR);
      box(sx1, ax1, az0, az1, fy, top, FLOOR_COLOR);
      box(sx0, sx1, az0, lane[0], fy, top, FLOOR_COLOR);
      box(sx0, sx1, lane[1], az1, fy, top, FLOOR_COLOR);
      if (w >= 20) for (const side of [-1, 1]) wall(false, cx + side * w * 0.33, az0, az1, y, top, [{ ...DOOR, w: 2.4, at: az0 + 1.6 }, { ...DOOR, w: 2.4, at: az1 - 1.6 }], TRIM_COLOR);
      // A couple of big presents to hide behind (the tower corridors are too narrow for them).
      if (d >= 10) for (const side of [-1, 1]) {
        const cxx = cx + side * (w * 0.12 + 1 + r() * 2), czz = az1 - 1.2 - r() * 1.5;
        if (!(g && Math.abs(cxx - doorAt) < 3)) box(cxx - 0.7, cxx + 0.7, czz - 0.7, czz + 0.7, y, y + 1.1, GIFTS[Math.floor(r() * 4)]);
      }
    }
    // A waist-high snowy wall around the roof: cover for snipers, and it stops accidental falls.
    box(x0, x1, z0, z0 + WALL, roof, roof + 1, TRIM_COLOR);
    box(x0, x1, z1 - WALL, z1, roof, roof + 1, TRIM_COLOR);
    box(x0, ax0, az0, az1, roof, roof + 1, TRIM_COLOR);
    box(ax1, x1, az0, az1, roof, roof + 1, TRIM_COLOR);
    return S.BUILDINGS[S.BUILDINGS.length - 1];
  }

  // ---------- The North Pole village: a 5x5 grid of blocks split by 14m streets ----------
  // Center block = the Ice Rink, Evil Santa's arena (with the giant tree). North of it is the Cocoa Fuel station, south a parking lot.
  S.STREET_W = 14;
  S.STREETS = [-102, -34, 34, 102];             // street center lines, in both directions
  S.BLOCKS = [-139.5, -68, 0, 68, 139.5];       // block centers (edge blocks are 61m, inner ones 54m)
  S.SQUARE = 27;                                // the Ice Rink block spans -27..27
  const LOOK = ['ICE TOWER', 12, 8, 5, 0x9fd8ff];
  const TOWN = [   // [name, w, d, floors, color] row by row from north (-z) to south; null = open space
    [LOOK, ['TOY FACTORY', 22, 16, 2, 0xd62828], ['WRAPPING ROOM', 24, 14, 2, 0x2b6cd6], ['COCOA CAFE', 20, 16, 3, 0x8b5a2b], LOOK],
    [['COOKIE BAKERY', 16, 18, 2, 0xe9a66b], ['ELF DORMS', 24, 14, 2, 0x1f9e4a], null, ['REINDEER STABLES', 20, 18, 3, 0xa0522d], ['SLEIGH GARAGE', 16, 18, 2, 0xc0392b]],
    [['MAIL ROOM', 24, 12, 2, 0x5c7cfa], ["SANTA'S WORKSHOP", 30, 22, 3, 0xb22222], null, ['CANDY CANE FORGE', 20, 16, 3, 0xff4d6d], ['GINGERBREAD HOUSE', 20, 14, 2, 0xc68642]],
    [['SNOW GLOBE SHOP', 26, 18, 2, 0x74c0fc], ['ORNAMENT OUTLET', 20, 16, 3, 0x9c36b5], null, ['TINSEL TOWER', 22, 16, 3, 0x2f9e44], ['NAUGHTY LIST HQ', 18, 16, 2, 0x495057]],
    [LOOK, ['SWEATER SHOP', 20, 14, 2, 0xe8590c], ['IGLOO INN', 24, 16, 3, 0xd0ebff], ['FRUITCAKE FACTORY', 20, 16, 2, 0x8b4513], LOOK],
  ];
  const B_ = {}, lookouts = [];
  // SANTA'S WORKSHOP first: tests treat S.BUILDINGS[0] as the big one.
  const order = [];
  TOWN.forEach((row, j) => row.forEach((t, i) => t && order.push([t, S.BLOCKS[i], S.BLOCKS[j]])));
  order.sort((a, b) => (b[0][0] === "SANTA'S WORKSHOP") - (a[0][0] === "SANTA'S WORKSHOP"));
  for (const [[name, w, d, floors, color], x, z] of order) {
    const B = building(name, x, z, w, d, floors, color, name === 'ICE TOWER' ? -4 : 0);
    if (name === 'ICE TOWER') lookouts.push(B); else B_[name] = B;
  }

  // Cocoa Fuel station: drive onto the pad to refuel. A canopy on 4 posts just outside the pad, and two pump islands.
  S.GAS = { x0: -14, x1: 14, z0: -78, z1: -58, name: 'COCOA FUEL' };
  for (const x of [-15, 15]) for (const z of [-76, -60]) box(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 5.2, 0xffffff);
  box(-15.5, 15.5, -76.5, -59.5, 5.2, 5.8, 0xd62828);
  for (const z of [-72, -64]) box(-5, 5, z - 0.5, z + 0.5, 0, 1.4, 0xf1faee);

  // The giant Christmas tree in the middle of the Ice Rink: a solid trunk; the cones on top are just for looks.
  box(-1.2, 1.2, -1.2, 1.2, 0, 4, 0x6b3a1e);

  // Pine trees and snow forts on the open snow of each block (not on the streets, so cars stay free to drive).
  // Trees have a solid 0.8m trunk; forts are low 0.6m-thick snow walls, waist high, to duck behind.
  const clear = (x, z, m) => !S.BOXES.some(b => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
  const blockEdge = (c) => c === S.BLOCKS[0] || c === S.BLOCKS[4] ? 30.5 : 27;   // half-size of a block
  S.BLOCKS.forEach((bx, i) => S.BLOCKS.forEach((bz, j) => {
    if (i === 2 && j <= 3 && j >= 1) return;   // fuel station, ice rink, parking lot stay open
    const hx = blockEdge(bx) - 3, hz = blockEdge(bz) - 3;
    for (let k = 0; k < 7; k++) {
      const x = bx + (r() * 2 - 1) * hx, z = bz + (r() * 2 - 1) * hz;
      if (!clear(x, z, 4)) continue;
      box(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 2.2, 0x6b3a1e);
      S.TREES.push({ x, z, h: 5 + r() * 3 });
    }
    for (let k = 0; k < 2; k++) {   // a U-shaped fort facing a random way
      const x = bx + (r() * 2 - 1) * (hx - 3), z = bz + (r() * 2 - 1) * (hz - 3), open = Math.floor(r() * 4);
      if (!clear(x, z, 5)) continue;
      const sides = [[x - 2, x + 2, z - 2.3, z - 1.7], [x + 1.7, x + 2.3, z - 2, z + 2], [x - 2, x + 2, z + 1.7, z + 2.3], [x - 2.3, x - 1.7, z - 2, z + 2]];
      sides.forEach((s, n) => n !== open && box(s[0], s[1], s[2], s[3], 0, 1.3, 0xf8fbff));
    }
  }));

  // Ziplines between roofs, across streets.
  S.ZIPLINES = [];
  function anchor(B, side) {
    const sz = B.az1 - 1.5, nx = B.x + B.w / 2 - 2.5, top = B.roof + S.ZIP_HANG + 1;
    const p = { E: [B.x + B.w / 2 - 1.3, sz, -2, 0], W: [B.x - B.w / 2 + 1.3, sz, 2, 0], N: [nx, B.z - B.d / 2 + 1.3, 0, 2], S: [nx, B.z + B.d / 2 - 1.3, 0, -2] }[side];
    return { pole: [p[0], B.roof, p[1]], top: [p[0], top, p[1]], land: [p[0] + p[2], B.roof, p[1] + p[3]] };
  }
  const zip = (A, sa, B, sb) => {
    const a = anchor(A, sa), b = anchor(B, sb);
    S.ZIPLINES.push({ a: a.top, b: b.top, la: a.land, lb: b.land, pa: a.pole, pb: b.pole, len: Math.hypot(b.top[0] - a.top[0], b.top[1] - a.top[1], b.top[2] - a.top[2]) });
  };
  const [NW, NE, SW, SE] = [...lookouts].sort((a, b) => a.z - b.z || a.x - b.x);
  zip(B_['MAIL ROOM'], 'E', B_["SANTA'S WORKSHOP"], 'W');
  zip(B_["SANTA'S WORKSHOP"], 'E', B_['CANDY CANE FORGE'], 'W');      // right over the Ice Rink
  zip(B_['CANDY CANE FORGE'], 'E', B_['GINGERBREAD HOUSE'], 'W');
  zip(B_['ELF DORMS'], 'S', B_["SANTA'S WORKSHOP"], 'N');
  zip(B_['REINDEER STABLES'], 'S', B_['CANDY CANE FORGE'], 'N');
  zip(B_['ORNAMENT OUTLET'], 'E', B_['TINSEL TOWER'], 'W');           // over the parking lot
  zip(NW, 'E', B_['TOY FACTORY'], 'W');                                // long slides down from the ice towers
  zip(NE, 'W', B_['COCOA CAFE'], 'E');
  zip(SW, 'E', B_['SWEATER SHOP'], 'W');
  zip(SE, 'W', B_['FRUITCAKE FACTORY'], 'E');
  S.zipPoint = (L, t) => [0, 1, 2].map(k => L.a[k] + (L.b[k] - L.a[k]) * t);
  S.zipClosest = (L, x, y, z) => {
    const d = [0, 1, 2].map(k => L.b[k] - L.a[k]), l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    return Math.max(0, Math.min(1, ((x - L.a[0]) * d[0] + (y - L.a[1]) * d[1] + (z - L.a[2]) * d[2]) / l2));
  };

  // 8 vehicles: 4 in the parking lot south of the Ice Rink, 4 parked on streets around town. [type, x, z, ry]
  S.VEHICLES = [['truck', -7, 62, 0], ['car', 7, 62, 0], ['dog', -7, 75, 0], ['cart', 7, 75, 0],
    ['car', -68, 34, Math.PI / 2], ['dog', 68, -34, -Math.PI / 2], ['truck', -34, -112, 0], ['cart', 34, 112, Math.PI]];

  // Power-up spots: in front of every building's door and at every street crossing.
  S.PICKUPS = [...S.BUILDINGS.map(B => [B.doorX, B.doorZ + 4]), ...S.STREETS.flatMap(a => S.STREETS.map(b => [a, b]))];

  // Grid of nearby boxes, so collision stays cheap with this many boxes.
  const CELL = 6, N = Math.ceil(S.ARENA * 2 / CELL) + 1, grid = Array.from({ length: N * N }, () => []);
  const cellOf = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + S.ARENA) / CELL)));
  const near = (x, z) => grid[cellOf(x) * N + cellOf(z)];
  for (const b of S.BOXES) {
    const m = S.RADIUS * S.OWL_MAX + 0.1;   // big enough for the biggest owl
    for (let i = cellOf(b.x - b.w / 2 - m); i <= cellOf(b.x + b.w / 2 + m); i++)
      for (let j = cellOf(b.z - b.d / 2 - m); j <= cellOf(b.z + b.d / 2 + m); j++) grid[i * N + j].push(b);
  }
  const over = (b, x, z) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2;
  const roomy = (x, z, m) => !near(x, z).some(b => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);

  // Clear of every box by enough room for the biggest owl. awayFromCenter keeps boss-fight spawns out of the Ice Rink.
  S.randomSpawn = (awayFromCenter = 0) => {
    const m = S.RADIUS * S.OWL_MAX + 0.5;
    for (;;) {
      const p = { x: (Math.random() * 2 - 1) * (S.ARENA - 3), y: 0, z: (Math.random() * 2 - 1) * (S.ARENA - 3) };
      if (Math.hypot(p.x, p.z) < awayFromCenter) continue;
      if (roomy(p.x, p.z, m)) return p;
    }
  };
  // A random clear spot within `rad` of a point (elves appear around the Ice Rink).
  S.spotNear = (cx, cz, rad) => {
    for (let i = 0; i < 50; i++) {
      const x = cx + (Math.random() * 2 - 1) * rad, z = cz + (Math.random() * 2 - 1) * rad;
      if (Math.abs(x) < S.ARENA - 2 && Math.abs(z) < S.ARENA - 2 && roomy(x, z, 1)) return { x, y: 0, z };
    }
    return { x: cx + 5, y: 0, z: cz + 5 };
  };

  // Push a player {x,y,z,scale} out of boxes; returns the ground height under them and sets p.ceil (lowest thing their head can hit).
  S.resolve = (p) => {
    const s = S.bodyScale(p), R = p.rad || S.RADIUS * s, H = p.hgt || S.HEADROOM * s;   // rad/hgt: vehicles
    let ground = 0, ceil = Infinity;
    for (let pass = 0; pass < 2; pass++) {
      ground = 0; ceil = Infinity;
      for (const b of near(p.x, p.z)) {
        const hx = b.w / 2, hz = b.d / 2;
        const cx = Math.max(b.x - hx, Math.min(p.x, b.x + hx)), cz = Math.max(b.z - hz, Math.min(p.z, b.z + hz));
        const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        if (p.y >= b.top - S.STEP_UP) { ground = Math.max(ground, b.top); continue; }
        const head = p.y + H;
        if (head <= b.y) continue;
        if (head < b.y + 0.5 && over(b, p.x, p.z)) { ceil = Math.min(ceil, b.y); continue; }
        if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
        else {
          const px = hx + R - Math.abs(p.x - b.x), pz = hz + R - Math.abs(p.z - b.z);
          if (px < pz) p.x += Math.sign(p.x - b.x || 1) * px; else p.z += Math.sign(p.z - b.z || 1) * pz;
        }
      }
    }
    const A = S.ARENA - R;
    p.x = Math.max(-A, Math.min(A, p.x)); p.z = Math.max(-A, Math.min(A, p.z));
    p.ceil = ceil;
    return ground;
  };

  // Move p {x,y,z,vy} by world-space direction (dx,dz in -1..1). jump = is the jump key held right now.
  S.move = (p, dx, dz, jump, dt) => {
    const wasGround = p.onGround;
    p.x += dx * S.SPEED * dt; p.z += dz * S.SPEED * dt;
    let jumped = false;
    if (jump && p.onGround) { p.vy = S.JUMP; jumped = true; }
    else if (jump && !p.jumpHeld && !p.onGround && !p.usedAir) { p.vy = S.JUMP2; p.usedAir = true; }
    p.jumpHeld = !!jump;
    p.vy = Math.max(-S.MAX_FALL, (p.vy || 0) - S.GRAVITY * dt);
    const dy = p.vy * dt, n = Math.max(1, Math.ceil(Math.abs(dy) / 0.3));
    let g = 0;
    const H = S.HEADROOM * S.bodyScale(p);
    p.onGround = false;
    for (let i = 0; i < n; i++) {
      p.y += dy / n;
      g = S.resolve(p);
      if (p.vy > 0 && p.y + H > p.ceil) { p.y = p.ceil - H; p.vy = 0; }   // bonk
      if (p.vy <= 0 && p.y <= g) { p.y = g; p.vy = 0; p.onGround = true; break; }
    }
    if (!p.onGround && wasGround && !jumped && p.vy <= 0 && p.y - g < S.STEP_UP) { p.y = g; p.vy = 0; p.onGround = true; }
    if (p.onGround) p.usedAir = false;
  };

  S.inBox = (x, y, z) => y < 0 || near(x, z).some(b => y >= b.y && y < b.top && over(b, x, z));

  S.lineClear = (x0, y0, z0, x1, y1, z1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 0.3) || 1;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (S.inBox(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)) return false;
    }
    return true;
  };

  S.eyeHeight = (x, y, z, scale) => {
    const e = 1.6 * (scale || 1);
    if (e <= S.HEADROOM) return e;
    let top = Infinity;
    for (const b of near(x, z)) if (b.y >= y + S.HEADROOM - 0.5 && b.y < top && over(b, x, z)) top = b.y;
    return Math.min(e, top - y - 0.2);
  };

  S.floorBelow = (x, y, z) => {
    let g = 0;
    for (const b of near(x, z)) if (b.top <= y + 0.1 && b.top > g && over(b, x, z)) g = b.top;
    return g;
  };

  // Distance from point to the player's body (vertical segment). Bigger owls have taller bodies; elves are small.
  S.distToPlayer = (x, y, z, p) => {
    const s = p.scale || 1, cy = Math.max(p.y + 0.3 * s, Math.min(p.y + 1.5 * s, y));
    return Math.hypot(x - p.x, y - cy, z - p.z);
  };

  // Parody names (players are minors: no real names, no typed names).
  S.NAMES = ['Taylor Swiftly', 'Harry Stylish', 'Zendaya-ish', 'Billie Eyelash', 'Ariana Grandish', 'Justin Beaver',
    'Dua Leapa', 'Post Malonely', 'Olivia Rodrigo-Go', 'Selena Gomezzz', 'Bad Bunny Slippers', 'Doja Catnap',
    'Lizzo Fizzo', 'Ed Sheeran-ish', 'Shawn Mendeez', 'Timothee Chalamazing', 'Tom Hollandaise', 'Kim Karcrashian',
    'Kendall Jenno', 'Gigi Haddit', 'Bella Haddit', 'Tyra Banksy', 'Naomi Camp-Bell', 'Heidi Klumsy',
    'Rihanna Banana', 'Beyonce-ish', 'Lady GooGoo', 'Bruno Mars Bar', 'The Weeknd-ish', 'Drake Cake',
    'Keanu Leaves', 'Dwayne The Pebble', 'Ryan Reynoodles', 'Margot Robbery', 'Chris Hemsworm', 'Jennifer Lawnmower',
    'Snoop Doggo', 'Cardi Beep', 'Megan Thee Scallion', 'Jack Harlowe-een', 'Sabrina Carpenter Ant', 'Chappell Roan-ald',
    'Pedro Pastrami', 'Jenna Orteguacamole', 'Millie Bobby Brownie', 'Lil Nas Ketchup', 'Kylie Jennerator', 'Zac Effrontery',
    'Adele-icious', 'Pharrell Squirrel', 'Miley Silly-rus', 'Shakira Shakira Shaker', 'Mariah Carol-y', 'Michael Bubbly',
    'Frosty the Showman', 'Jingle Bell Bieber', 'Kelly Snowson', 'Sleigh-lena Gomez'];
  // Lock everything (nested too) so `Shared.SPEED = 30` in the console does nothing. Just a speed bump:
  // the server's movement checks are the real defense.
  (function deepFreeze(o) { Object.values(o).forEach(v => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); })(S);
})(typeof module !== 'undefined' ? module.exports : (window.Shared = {}));
