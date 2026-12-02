// Vehicles, ziplines, emotes, power-ups and Evil Santa, driven against the real server.js (loaded by sim_server.js).
module.exports = (X) => {
  const { S, players, projectiles, vehicles, enterVehicle, leaveVehicle, driveInput, stepVehicles, hitVehicle, resetVehicle, zipToggle, stepZip,
    emote, startGame, advance, stepBoss, hurtBoss, boss, session, freePlay, fire, clientMove, stepProjectiles, client, step, check, adv, remove, now } = X;
  const TICK = 1 / 30;
  const run = (secs, each) => { for (let t = 0; t < secs; t += TICK) { adv(1000 * TICK); if (each) each(); stepVehicles(TICK, now()); } };
  const reload = (p) => { p.lastShot = 0; p.lastFire = p.lastFire.map(() => 0); };
  const flush = (secs = 3) => { for (let i = 0; i < secs * 30 && projectiles.size; i++) stepProjectiles(TICK); };
  const clear = () => { for (const p of [...players.values()]) players.delete(p.id); projectiles.clear(); };

  // ---------- 10. Vehicles ----------
  clear(); freePlay();
  const v = vehicles[1];   // a car parked in the lot at (7, 62), facing north
  resetVehicle(v);
  const far = client(7, 52); enterVehicle(far.p);
  check('too far from the car: cannot get in', !far.p.veh);
  const D = client(7 + 2.3, 62); enterVehicle(D.p);
  check('right next to the car: you drive', D.p.veh === v && D.p.seat === 0);
  const P = client(7 - 2.3, 62); enterVehicle(P.p);
  check('second person in: passenger seat', P.p.veh === v && P.p.seat === 1);
  for (const bad of [null, 'x', [NaN, 0], [1], [1, 2, 3], { 0: 1, 1: 1, length: 2 }, ['1', '1']]) driveInput(D.p, bad);
  check('bad drive messages ignored', v.thr === 0 && v.steer === 0);
  driveInput(P.p, [1, 0]);
  check('passengers cannot drive', v.thr === 0);
  driveInput(D.p, [1e9, -1e9]);
  check('drive input clamped to -1..1', v.thr === 1 && v.steer === -1);
  driveInput(D.p, [0, 0]);
  reload(D.p); const n0 = projectiles.size; fire(D.p, 0, [0, 0, -1]);
  check('drivers cannot shoot', projectiles.size === n0);
  reload(P.p); fire(P.p, 0, [-1, 0, 0]);
  check('passengers can shoot', projectiles.size === n0 + 1);
  projectiles.clear();
  clientMove(P.p, [100, 50, 100, 1]);
  check('riders cannot move themselves (only look around)', Math.abs(P.p.x - 100) > 50 && P.p.ry === 1);

  const z0 = v.z;
  run(2, () => driveInput(D.p, [1, 0]));
  check('the car drives forward', v.z < z0 - 10, `moved ${(z0 - v.z).toFixed(1)}m in 2s, ${v.speed.toFixed(1)} m/s`);
  check('never beats its top speed', v.speed <= S.VEHICLE_TYPES.car.top + 1e-9);
  check('riders ride along', Math.hypot(D.p.x - v.x, D.p.z - v.z) < 1.5 && P.p.y === S.SEAT_Y);
  check('driving burns fuel', v.fuel < S.FUEL_MAX, `fuel=${v.fuel.toFixed(1)}`);

  // Run someone over.
  const V = client(v.x, v.z - 9); V.p.lastActive = now();
  run(0.8, () => driveInput(D.p, [1, 0]));
  check('running someone over hurts them', V.p.hp < 100, `hp=${V.p.hp.toFixed(0)} (${S.runoverDmg(v.speed).toFixed(0)} at this speed)`);
  check('...knocks them out of the way, and tells their client', Math.abs((V.p.x - v.x) * Math.cos(v.ry) - (V.p.z - v.z) * Math.sin(v.ry)) > 1.5 && V.events.setpos > 0);
  remove(V);

  // Keep going north: through the Ice Rink and Cocoa Fuel, into the Wrapping Room's south wall.
  const WR = S.BUILDINGS.find(b => b.name === 'WRAPPING ROOM'), wall = WR.z + WR.d / 2;
  run(16, () => driveInput(D.p, [1, 0]));
  check('cars cannot drive through buildings', v.z > wall && v.z < wall + 5, `stopped at z=${v.z.toFixed(1)} (wall at ${wall})`);

  // Out of gas = stuck.
  Object.assign(v, { ry: Math.PI, speed: 0, fuel: 0.01 });
  const x1 = v.x, z1 = v.z;
  run(3, () => driveInput(D.p, [1, 0]));
  check('out of gas: stuck', v.fuel === 0 && Math.hypot(v.x - x1, v.z - z1) < 0.5);
  // Cocoa Fuel fills you up.
  Object.assign(v, { x: 0, z: -68 });
  run(3, () => driveInput(D.p, [0, 0]));
  check('parked on the gas station pad: refueled', v.fuel === S.FUEL_MAX);

  leaveVehicle(D.p);
  check('getting out: beside the car, told where', !D.p.veh && v.seats[0] === 0 && S.vehDist(v.type, v.x, v.z, v.ry, D.p.x, D.p.z) > 0.3 && D.events.setpos > 0);
  adv(600); const dx0 = D.p.x;
  clientMove(D.p, [D.p.x + 30, 0, D.p.z, 0]);
  check('on foot again: the normal speed limit is back', Math.abs(D.p.x - dx0) < 3);
  remove(D);   // out of the line of fire below

  // Cars are cover: a shot at the car hits the car, not the driver.
  const E = client(v.x + 2.3, v.z); enterVehicle(E.p);
  const sh = client(v.x + 14, v.z); sh.p.owned[5] = true; reload(sh.p);
  const vhp = v.hp;
  fire(sh.p, 5, [-14, -1.1, 0]);
  flush();
  check('a shot at the car hits the car (with frost resistance), not the driver', v.hp === vhp - S.WEAPONS[5].dmg * (1 - S.VEH_RES) && E.p.hp === 100, `car ${vhp}->${v.hp}`);
  hitVehicle(v, sh.p, 99999, 0);
  check('a washed-out car throws everyone out', v.dead && !E.p.veh && !P.p.veh && v.seats.every(s => !s));
  enterVehicle(E.p);
  check('nobody can get into a washed-out car', !E.p.veh);
  adv(S.VEH_RESPAWN_MS + 10); stepVehicles(TICK, now());
  check('...and it comes back home later', !v.dead && v.x === v.home.x && v.hp === S.VEHICLE_TYPES.car.hp && v.fuel === S.FUEL_MAX);
  v.fuel = 0; v.x += 5; run(0.1); adv(S.STUCK_RESET_MS + 10); stepVehicles(TICK, now());
  check('an empty out-of-gas car gets towed home', v.fuel === S.FUEL_MAX && v.x === v.home.x);
  [P, E, sh, far].forEach(remove);
  {   // Parked tight against Santa's Workshop's south wall, driver's door on the wall side.
    const B = S.BUILDINGS.find(b => b.name === "SANTA'S WORKSHOP"), c = vehicles[0], T = S.VEHICLE_TYPES[c.type];
    resetVehicle(c); Object.assign(c, { x: B.x - 4, z: B.z + B.d / 2 + T.wid / 2 + 0.05, ry: -Math.PI / 2 });
    const W = client(c.x, c.z + 3); enterVehicle(W.p); leaveVehicle(W.p);
    check('getting out against a wall: never through it', W.p.z > B.z + B.d / 2, `z=${W.p.z.toFixed(2)} (wall face at ${B.z + B.d / 2})`);
    remove(W); resetVehicle(c);
  }

  // ---------- 11. Ziplines ----------
  {
    const L = S.ZIPLINES[0], Z = client(L.la[0], L.la[2], L.la[1]);
    const nope = client(10, 22); zipToggle(nope.p);
    check('no zipline in reach: nothing happens', !nope.p.zip);
    zipToggle(Z.p);
    check('grab the zipline beside its pole (rides away from that end)', Z.p.zip && Z.p.zip.dir === 1 && Z.events.zip === 1);
    const at = Z.p.x;
    clientMove(Z.p, [Z.p.x + 50, Z.p.y, Z.p.z, 0]);
    check('riders cannot move themselves', Math.abs(Z.p.x - at) < 1);
    let t = 0;
    for (; t < 10 && Z.p.zip; t += TICK) { adv(1000 * TICK); stepZip(Z.p, TICK); }
    check('the ride ends standing on the far roof', !Z.p.zip && Z.p.x === L.lb[0] && Z.p.z === L.lb[2] && Z.p.y === L.lb[1] && Z.events.unzip === 1,
      `${t.toFixed(1)}s for ${L.len.toFixed(0)}m (${S.ZIP_SPEED} m/s)`);
    zipToggle(Z.p);
    check('from the far end it rides back', Z.p.zip && Z.p.zip.dir === -1);
    zipToggle(Z.p);
    check('E again lets go', !Z.p.zip);
    remove(Z); remove(nope);
    // Let go high over the street: a long fall hurts a lot, like any other.
    const L1 = S.ZIPLINES[1], F = client(L1.la[0], L1.la[2], L1.la[1]);
    zipToggle(F.p);
    for (let i = 0; i < 90; i++) { adv(1000 * TICK); stepZip(F.p, TICK); }
    zipToggle(F.p);
    Object.assign(F.c, { x: F.p.x, y: F.p.y, z: F.p.z, vy: 0, onGround: false });
    const top = F.p.y;
    for (let i = 0; i < 200 && !F.p.dead; i++) step(F, 0, 0, false);
    check(`letting go ${top.toFixed(1)}m up is a terrible fall`, F.p.dead || F.p.hp < 40, `hp=${F.p.hp.toFixed(0)}`);
    remove(F);
  }

  // ---------- 12. Emotes ----------
  {
    const M = client(10, 22);
    emote(M.p, 2);
    check('emote starts', M.p.emote === 3);
    M.p.ignoreUntil = 0; M.p.budget = 2; adv(100);
    clientMove(M.p, [M.p.x + 0.5, 0, M.p.z, 0]);
    check('walking stops the dance', M.p.emote === 0);
    emote(M.p, 0); reload(M.p); fire(M.p, 0, [0, 0, -1]);
    check('shooting stops the dance', M.p.emote === 0);
    emote(M.p, 1); emote(M.p, -1);
    check('-1 stops it too', M.p.emote === 0);
    projectiles.clear(); remove(M);
  }


  // ---------- 13. Spawn shield and power-ups ----------
  {
    clear(); freePlay();
    const A = client(10, 22), B = client(12, 22);
    A.p.lastActive = B.p.lastActive = now();
    X.respawn(B.p); Object.assign(B.p, { x: 12, y: 0, z: 22 });
    check('respawning gives a spawn shield', X.shielded(B.p, now()) && B.p.shieldUntil - now() === S.SPAWN_SHIELD_MS);
    X.damage(B.p, A.p, 40, 0, false, null);
    check('the spawn shield blocks hits', B.p.hp === 100 && A.events.last.hitmark && A.events.last.hitmark.shield === 1);
    reload(B.p); fire(B.p, 0, [0, 0, -1]); projectiles.clear();
    check('throwing something ends the shield', !X.shielded(B.p, now()));
    X.damage(B.p, A.p, 40, 0, false, null);
    check('...then hits land again', B.p.hp === 60);
    B.p.hp = 100; X.respawn(B.p); Object.assign(B.p, { x: 12, y: 0, z: 22 });
    adv(S.SPAWN_SHIELD_MS + 10); X.damage(B.p, A.p, 40, 0, false, null);
    check('the shield wears off by itself', B.p.hp === 60);
    // Power-ups: walk onto one to take it.
    const k = X.pickups[0]; k.kind = 0;
    Object.assign(A.p, { x: k.x + 0.5, y: 0, z: k.z, hp: 40 });
    X.stepPickups(now());
    check('hot cocoa heals 50', A.p.hp === 90 && k.kind === -1 && A.events.last.powerup.kind === 0);
    A.p.hp = 40; X.stepPickups(now());
    check('a taken power-up is gone until it comes back', A.p.hp === 40);
    adv(S.PICKUP_BACK_MS + 10); Object.assign(A.p, { x: 0, z: 0 }); X.stepPickups(now());
    check('...and it comes back later', k.kind >= 0);
    const fly = X.pickups[1]; fly.kind = 0; Object.assign(A.p, { x: fly.x, y: 7, z: fly.z, hp: 40 }); X.stepPickups(now());
    check('cannot grab one from a roof above it', A.p.hp === 40 && fly.kind === 0);
    const m0 = A.p.money; X.powerUp(A.p, 1, now());
    check('mystery gift: money and a snow cloud bomb', A.p.money === m0 + 10 && A.p.ammo >= 1);
    X.powerUp(A.p, 2, now()); B.p.hp = 100; B.p.lastActive = now();
    X.damage(B.p, A.p, 20, 0, false, null);
    check('sugar rush: x1.5 damage', Math.abs(100 - B.p.hp - 20 * S.SUGAR_MULT) < 1e-6, `dmg=${(100 - B.p.hp).toFixed(1)}`);
    X.powerUp(B.p, 3, now()); B.p.hp = 100;
    X.damage(B.p, A.p, 50, 0, false, null); reload(B.p); fire(B.p, 0, [0, 0, -1]); projectiles.clear();
    X.damage(B.p, A.p, 50, 0, false, null);
    check('star power: invincible, even while throwing', B.p.hp === 100);
    adv(S.STAR_MS + 10); A.p.sugarUntil = 0; X.damage(B.p, A.p, 20, 0, false, null);
    check('...for a while', B.p.hp === 80);
    // Burning coal keeps burning.
    B.p.hp = 100; X.damage(B.p, null, S.EXTRA[S.COAL].dmg, S.COAL, false, null);
    check('burning coal sets you on fire', B.p.burnUntil > now() && B.p.hp < 100);
    clear();
  }

  // ---------- 14. Evil Santa ----------
  {
    clear();
    const As = Array.from({ length: 7 }, (_, i) => client(60 + i * 2, 60));
    const [A1, A2] = As;
    startGame(0, 0, 60000);
    As.forEach(A => { A.p.shieldUntil = 0; A.p.lastActive = now(); });
    const elves = X.elves;
    check('a boss-only game starts the Santa fight', session.phase === 'boss' && boss.on);
    check('Santa HP scales with the class', boss.max === Math.max(S.BOSS.hpMin, 7 * S.BOSS.hpHuman) && boss.hp === boss.max, `${boss.max} HP for 7 students`);
    check('1 elf per 3 players', elves.length === Math.ceil(7 / 3), `${elves.length} elves`);
    check('Santa starts up in the sky', boss.y === S.BOSS.flyY && !boss.down);
    check('everyone spawns outside the Ice Rink', As.every(A => Math.hypot(A.p.x, A.p.z) >= S.SQUARE));
    const late = client(60, 60);
    check('a latecomer makes Santa tougher', boss.max === Math.max(S.BOSS.hpMin, 8 * S.BOSS.hpHuman));
    remove(late);
    // No friendly fire: everyone is on the same side.
    Object.assign(A1.p, { x: 60, y: 0, z: 22 }); Object.assign(A2.p, { x: 62, y: 0, z: 22 });
    reload(A1.p); fire(A1.p, 0, [1, -0.1, 0]); flush();
    check('no friendly fire in the boss fight', A2.p.hp === 100);
    // Up in the sky he can't be hurt.
    hurtBoss(A1.p, 0, 50, false);
    check('Santa is immune while flying (and you are told)', boss.hp === boss.max && A1.events.last.hitmark.immune === 1);
    // The elves hunt players with snowball machines.
    As.forEach(A => Object.assign(A.p, { x: 20 + Math.random() * 10, y: 0, z: 20 + Math.random() * 10, hp: 100, dead: false }));
    let hurt = false;
    for (let i = 0; i < 15 * 30 && !hurt; i++) { adv(1000 * TICK); X.stepElves(TICK, now()); stepProjectiles(TICK); hurt = As.some(A => A.p.hp < 100); }
    check('the elves attack players', hurt);
    projectiles.clear();
    // A snowball knocks an elf's health down.
    const e0 = elves[0]; Object.assign(e0, { x: 10, y: 0, z: 10 });
    Object.assign(A1.p, { x: 10, y: 0, z: 17 }); reload(A1.p);
    fire(A1.p, 0, [0, 0.7 - (1.6), -7]); flush(1);
    check('snowballs hit elves', e0.hp < S.BOSS.elfHp, `elf hp=${e0.hp.toFixed(0)}`);
    // Knock out every elf: Santa comes down.
    const money0 = A1.p.money;
    while (elves.length > 1) X.hurtElf(elves[0], A1.p, 0, 1e9);
    check('Santa stays up while any elf is left', !boss.down);
    X.hurtElf(elves[0], A1.p, 0, 1e9);
    check('the last elf brings Santa down', boss.down && elves.length === 0);
    check('elves pay a little money', A1.p.money === money0 + Math.ceil(7 / 3) * S.BOSS.elfCash, `+$${A1.p.money - money0}`);
    boss.next = now() + 1e9;
    for (let i = 0; i < 4 * 30; i++) { adv(1000 * TICK); stepBoss(TICK, now()); }
    check('he lands in the Ice Rink', boss.y === S.BOSS.lowY && Math.hypot(boss.x, boss.z) <= S.BOSS.roam * Math.SQRT2 + 0.01, `y=${boss.y} at (${boss.x.toFixed(1)}, ${boss.z.toFixed(1)})`);
    const h0 = boss.hp; hurtBoss(A1.p, 0, 10, false);
    check('landed, he can be hit', h0 - boss.hp === 10);
    const h1 = boss.hp; hurtBoss(A1.p, 0, 10, true);
    check('head hits do double damage', Math.abs(h1 - boss.hp - 20) < 1e-9);
    check('...and pay a little money', A1.p.bossDmg > 0);
    // A real snowball at his belly.
    const sp = S.bossPart(boss, 'santa'); Object.assign(A1.p, { x: sp[0] + 8, y: 0, z: sp[2] }); reload(A1.p);
    const h2 = boss.hp; fire(A1.p, 0, [-8, sp[1] - 1.6, 0]); flush(1);
    check('a thrown snowball hits landed Santa', boss.hp < h2, `-${(h2 - boss.hp).toFixed(0)}`);
    // The polar bear bites.
    const jaw = S.bossPart(boss, 'jaw');
    Object.assign(A2.p, { x: jaw[0], y: 0, z: jaw[2], hp: 100, dead: false }); boss.biteAt = 0;
    stepBoss(TICK, now());
    check('the polar bear bites anyone near its jaws', A2.p.hp < 100, `hp=${A2.p.hp.toFixed(0)}`);
    const hpB = A2.p.hp; stepBoss(TICK, now());
    check('...but not every tick', A2.p.hp === hpB);
    // His presents and coal hurt people.
    As.forEach((A, i) => Object.assign(A.p, { x: boss.x + 15 + i, y: 0, z: boss.z + 10, hp: 100, dead: false }));
    boss.next = 0; hurt = false;
    for (let i = 0; i < 20 * 30 && !hurt; i++) { adv(1000 * TICK); boss.downUntil = now() + 5000; stepBoss(TICK, now()); stepProjectiles(TICK); hurt = As.some(A => A.p.hp < 100 || A.p.dead); }
    check('Santa\'s presents and coal hurt players', hurt);
    projectiles.clear();
    // After a while he flies back up and summons a new wave.
    boss.downUntil = now(); adv(10); stepBoss(TICK, now());
    check('after a while he flies off with a new wave of elves', !boss.down && elves.length === Math.ceil(7 / 3) && boss.waves === 2);
    // Leaving makes Santa weaker (keeps the same fraction of HP left).
    const L = client(60, 60), m1 = boss.max, f1 = boss.hp / boss.max;
    X.playerLeft(L.p);
    check('a player leaving makes Santa weaker', boss.max === m1 - S.BOSS.hpHuman && Math.abs(boss.hp / boss.max - f1) < 1e-9, `${m1} -> ${boss.max} HP`);
    // Bring him down again and finish him.
    while (elves.length) X.hurtElf(elves[0], A1.p, 0, 1e9);
    for (let i = 0; i < 4 * 30; i++) { adv(1000 * TICK); stepBoss(TICK, now()); }
    const hpK = boss.hp, dmgK = A1.p.bossDmg;
    hurtBoss(A1.p, 0, 1e9, false);
    const R = session.results;
    check('knocking Santa out wins the game for everyone', session.phase === 'ended' && R.boss && R.boss.won && R.boss.top[0][0] === A1.p.name);
    check('no credit for overkill', Math.abs(A1.p.bossDmg - dmgK - hpK) < 1e-6);
    check('Santa and the elves are gone', !boss.on && elves.length === 0);
    // Time runs out = Santa wins.
    startGame(0, 0, 1000); advance();
    check('time up: Santa got away', session.phase === 'ended' && session.results.boss && !session.results.boss.won);
    // Full game: free-for-all -> Owl Showdown -> Santa -> results (with the owl result kept).
    startGame(1000, 1000, 1000);
    const phases = [session.phase];
    for (let i = 0; i < 3; i++) { advance(); phases.push(session.phase); }
    check('ffa -> team -> boss -> ended', phases.join(',') === 'ffa,team,boss,ended', phases.join(','));
    check('results keep both the owl and the Santa outcome', session.results.boss && session.results.winner !== null);
    freePlay(); clear();
  }
};
