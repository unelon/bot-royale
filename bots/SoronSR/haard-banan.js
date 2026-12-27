// Hård Banan: en banan i pyjamas. Idé, design og taktik er SoronSR's egne.

// Våben fra bedst til dårligst. Raketstyret er ikke med, for det tager den aldrig
const BEST = ['sniper', 'rifle', 'shotgun', 'smg', 'pistol'];
const TOP = ['sniper', 'rifle']; // dem går den efter før alle andre våben
const HEAL_HP = 50; // her bruger den et medkit, den har på sig
const LOW_HP = 30; // gælder både den selv og en modstander, den jager gennem røg
const MEDKIT_RANGE = 20;
const AMMO_RANGE = 10;
const DUEL_RANGE = 5; // så tæt på må sniper, rifle og nødvendigt liv afbryde en duel
const LOW_AMMO = 0.2; // del af snipermagasinet, der er tilbage
const SMOKE_TIME = 2; // så længe skyder den videre gennem røg
const CLOSE_RANGE = 10; // så tæt på bruger den et af disse i stedet for sniperen
const CLOSE = ['smg', 'shotgun', 'pistol'];
const STORM_WARNING = 5; // sekunder før stormen flytter sig

const rank = (id) => (BEST.includes(id) ? BEST.length - BEST.indexOf(id) : 0);
// Våben uden for listen, altså raketstyret, bruger den aldrig
const usable = (w) => BEST.includes(w.id) && (w.id === 'pistol' || w.ammo > 0 || w.reserve > 0);
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// Går den lige linje fra a til b gennem kassen?
function crosses(a, b, wall) {
  let from = 0;
  let to = 1;
  for (const [p, d, mid, half] of [
    [a.x, b.x - a.x, wall.x, wall.w / 2],
    [a.z, b.z - a.z, wall.z, wall.d / 2],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(p - mid) > half) return false;
      continue;
    }
    const t1 = (mid - half - p) / d;
    const t2 = (mid + half - p) / d;
    from = Math.max(from, Math.min(t1, t2));
    to = Math.min(to, Math.max(t1, t2));
  }
  return from <= to;
}

export default {
  name: 'Hård Banan',
  about: 'Den hårde banan bot',
  color: '#ffd92e',
  move: 'spider',
  abilities: ['magnet', 'dash', 'blink'],

  design(kit) {
    const yellow = '#ffd92e';
    const blue = '#2f62c9';
    const white = '#f4f7ff';
    const brown = '#5b3a1a';
    const black = '#17130f';

    // Pyjamasbukser og gule fødder
    for (const side of [-1, 1]) {
      const x = side * 0.19;
      kit.cylinder({ r: 0.17, top: 0.18, h: 0.5, at: [x, 0.35, 0], color: white, rough: 0.9 });
      for (const [dx, dz] of [[0, 0.165], [0, -0.165], [side * 0.165, 0]]) {
        kit.box({ size: [0.07, 0.48, 0.07], at: [x + dx, 0.35, dz], color: blue, rough: 0.9 });
      }
      kit.ball({ r: 0.17, at: [x, 0.08, 0.08], stretch: [1, 0.5, 1.5], color: yellow, rough: 0.6 });
    }

    // Pyjamastrøje med lodrette striber
    kit.cylinder({ r: 0.4, top: 0.34, h: 0.7, at: [0, 0.88, 0], color: white, rough: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      kit.tube({
        points: [[sx * 0.39, 0.54, cz * 0.39], [sx * 0.36, 0.88, cz * 0.36], [sx * 0.33, 1.22, cz * 0.33]],
        r: 0.04, color: blue, rough: 0.9,
      });
    }
    for (const y of [0.7, 0.88, 1.06]) {
      kit.ball({ r: 0.035, at: [0, y, 0.4], color: blue });
    }

    // Krave
    kit.cylinder({ r: 0.36, top: 0.31, h: 0.09, at: [0, 1.23, 0], color: blue, rough: 0.9 });

    // Bananhovedet, som buer til siden og ender i en brun stilk
    kit.tube({ points: [[0, 1.2, 0], [0.01, 1.38, 0], [0.05, 1.56, 0], [0.12, 1.7, 0]], r: 0.28, color: yellow, rough: 0.5 });
    kit.ball({ r: 0.28, at: [0.12, 1.7, 0], color: yellow, rough: 0.5 });
    kit.cone({ r: 0.22, h: 0.3, at: [0.24, 1.9, 0], turn: [0, 0, -30], color: yellow, rough: 0.5 });
    kit.cylinder({ r: 0.06, top: 0.05, h: 0.14, at: [0.3, 1.99, 0], turn: [0, 0, -30], color: brown, rough: 0.9 });

    // Ansigt
    for (const side of [-1, 1]) {
      kit.ball({ r: 0.07, at: [0.05 + side * 0.11, 1.6, 0.25], color: white });
      kit.ball({ r: 0.035, at: [0.05 + side * 0.11, 1.6, 0.31], color: black });
    }
    kit.tube({ points: [[-0.1, 1.43, 0.27], [0.03, 1.37, 0.3], [0.16, 1.43, 0.27]], r: 0.02, color: black });

    // Arme i stribede ærmer med gule hænder
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.32, 1.12, 0];
      const hand = [side * 0.74, 0.8, 0.14];
      kit.tube({ points: [shoulder, [side * 0.56, 1, 0.04], hand], r: 0.11, color: white, rough: 0.9 });
      kit.tube({
        points: [[side * 0.32, 1.2, 0.03], [side * 0.6, 1.08, 0.07], [side * 0.79, 0.87, 0.17]],
        r: 0.04, color: blue, rough: 0.9,
      });
      kit.ball({ r: 0.12, at: [side * 0.78, 0.74, 0.18], color: yellow, rough: 0.6 });
    }

    kit.gun(0.78, 0.76, 0.32);
  },

  start(me, map) {
    this.map = map;
    this.time = 0;
    this.items = {}; // ting på jorden, den har set
    this.skip = {}; // ting, den ikke kunne få fat i
    this.goal = null;
    this.tracks = {}; // hvordan fjender har bevæget sig
    this.attackers = {}; // hvem der har skudt på den, og hvornår
    this.duel = null;
    this.side = random(0, 1) < 0.5 ? 1 : -1;
    this.turnAt = 0;
    this.lookAt = null;
    this.heard = []; // skud, den lige har hørt
    this.flank = null; // en skytte, den ikke kan se, og som er tættere på end modstanderen
    this.full = {};
    this.moveOnUntil = 0;
    this.stop = null; // punktet, den er på vej til langs stormens kant
    this.kills = me.kills;
    this.tauntUntil = 0;
    this.lastSeen = null; // hvor den sidst så og sigtede på sin modstander
    this.smoke = null; // modstanderen er forsvundet i røg
    this.left = null; // det tomme våben, den sidst har byttet væk
    this.detour = null; // den ting, den henter midt i en duel
  },

  think(me, world) {
    this.time = world.time;
    this.remember(me, world);

    const ring = this.safeRing(world);
    const foes = world.enemies.filter((e) => !this.isCopy(e));
    const shooters = foes.filter((e) => world.time - (this.attackers[e.id] ?? -99) < 3);
    const target = this.pickTarget(foes, shooters);
    const low = me.hp <= LOW_HP;
    const armed = me.weapons.some((w) => w.id !== 'pistol' && usable(w));

    this.updateDuel(world, target, shooters);
    const smoke = this.watchSmoke(me, world);

    const act = {};
    // Ammunition henter den kun, når der ikke er fare for en duel
    const calm = !this.duel && !foes.length && !Object.values(this.attackers).some((t) => world.time - t < 3);
    const duelling = !!this.duel && armed;
    const loot = this.pickLoot(me, ring, armed, low, calm, duelling);
    const detour = duelling && !!loot;
    this.detour = detour ? loot.id : null;
    // Duellen er på pause imens. Den husker, hvor fjenden var, og fortsætter bagefter
    if (detour) this.duel.seen = world.time;

    this.steer(act, me, world, { ring, foes, shooters, target, low, armed, loot, detour, smoke });
    this.shoot(act, me, world, { foes, shooters, target, low, smoke });
    if (loot) this.grab(act, me, loot);
    this.useAbilities(act, me, world, { ring, foes, shooters, target, low, loot, detour, smoke });

    // Trash talk, når den har dræbt en
    if (me.kills > this.kills) this.tauntUntil = world.time + 2;
    this.kills = me.kills;
    if (world.time < this.tauntUntil) act.say = 'Sæt dig på den';
    return act;
  },

  // ---------- Hukommelse ----------

  remember(me, world) {
    for (const item of world.loot) {
      // Et tomt våben, den lige har lagt fra sig, samler den ikke op igen
      const left = this.left;
      if (left && !this.items[item.id] && item.what === left.what && world.time - left.time < 1 && distance(me, item) < 3) {
        this.skip[item.id] = Infinity;
      }
      this.items[item.id] = { ...item };
    }
    const seen = new Set(world.loot.map((item) => item.id));
    for (const id of Object.keys(this.items)) {
      const item = this.items[id];
      // Den står ved tingen og kan se stedet, men tingen er væk
      if (!seen.has(item.id) && distance(me, item) < 4 && canSee(item)) delete this.items[id];
    }

    for (const e of world.enemies) {
      const speed = Math.hypot(e.vx, e.vz);
      const heading = Math.atan2(e.vz, e.vx);
      const track = this.tracks[e.id];
      const steady = track && speed > 1 && world.time - track.seen < 0.5
        && angleGap(heading, track.heading) < 0.1 && Math.abs(speed - track.speed) < 0.5;
      if (steady) track.seen = world.time;
      else this.tracks[e.id] = { heading, speed, since: world.time, seen: world.time };
    }

    // Hvem skyder på den? Træf og skud på vej peger tilbage mod skytten
    this.heard = this.heard.filter((sound) => world.time - sound.time < 1);
    for (const sound of world.sounds) {
      // Helt tæt på kan det være dens egne skud
      if (sound.distance > 1) this.heard.push({ angle: sound.angle, distance: sound.distance, time: world.time });
    }
    for (const hit of world.hits) {
      this.blame(world, hit.angle);
      this.lookAt = { angle: hit.angle, until: world.time + 1.5 };
      this.checkFlank(me, world, hit);
    }
    if (this.flank && world.time > this.flank.until) this.flank = null;
    if (this.flank) {
      // Nu kan den se skytten
      const shooter = world.enemies.find((e) => angleGap(angleTo(e), this.flank.angle) < 0.4);
      if (shooter) {
        this.attackers[shooter.id] = world.time;
        this.flank = null;
      }
    }
    for (const shot of world.shots) {
      if (this.danger(me, shot)) this.blame(world, Math.atan2(-shot.vz, -shot.vx));
    }

    for (const w of me.weapons) this.full[w.id] = Math.max(this.full[w.id] ?? 0, w.ammo);
  },

  // Bliver den ramt fra en side, hvor den ingen ser, bruger den lyden til at høre, hvor langt væk skytten er
  checkFlank(me, world, hit) {
    if (!this.duel || world.enemies.some((e) => angleGap(angleTo(e), hit.angle) < 0.4)) return;
    const sound = this.heard.filter((h) => angleGap(h.angle, hit.angle) < 0.5).sort((a, b) => a.distance - b.distance)[0];
    if (sound && sound.distance < distance(me, this.duel)) this.flank = { angle: hit.angle, until: world.time + 1.5 };
  },

  blame(world, angle) {
    let best = null;
    let gap = 0.3;
    for (const e of world.enemies) {
      const g = angleGap(angleTo(e), angle);
      if (g < gap) {
        gap = g;
        best = e;
      }
    }
    if (best) this.attackers[best.id] = world.time;
  },

  // En kopi bevæger sig statisk i én retning. Skyder den, er den ægte
  isCopy(e) {
    const track = this.tracks[e.id];
    return this.attackers[e.id] === undefined && !!track && track.seen - track.since > 2;
  },

  // Vender fjenden væk, så den ikke kan se bananen?
  unaware(me, e) {
    return angleGap(e.angle, Math.atan2(me.z - e.z, me.x - e.x)) > 1.2;
  },

  // ---------- Duel ----------

  // I en duel vælger den den nærmeste, hvis andre også skyder på den.
  // Uden for en duel vælger den skytten med mindst HP
  pickTarget(foes, shooters) {
    const current = this.duel && foes.find((e) => e.id === this.duel.id);
    const others = this.duel ? shooters.filter((e) => e.id !== this.duel.id) : [];
    if (others.length) {
      return (current ? [current, ...others] : others).reduce((a, b) => (b.distance < a.distance ? b : a));
    }
    if (current) return current;
    if (shooters.length) return shooters.reduce((a, b) => (b.hp < a.hp ? b : a));
    return foes[0] ?? null;
  },

  updateDuel(world, target, shooters) {
    const duel = this.duel;
    if (duel) {
      const foe = world.enemies.find((e) => e.id === duel.id);
      if (foe) {
        duel.seen = world.time;
        duel.x = foe.x;
        duel.z = foe.z;
      }
      // Bag dækning kan den ikke se fjenden, så der venter den lidt længere
      const patience = duel.cover ? 3 : 1.5;
      if (world.time - duel.seen > patience) this.duel = null;
    }
    if (target && shooters.includes(target) && this.duel?.id !== target.id) this.startDuel(world, target, true);
  },

  startDuel(world, foe, cover) {
    this.duel = { id: foe.id, x: foe.x, z: foe.z, seen: world.time, start: world.time, cover, surprised: false };
  },

  // Forsvinder modstanderen for øjnene af den, uden at der er en væg imellem, er det røg
  watchSmoke(me, world) {
    const duel = this.duel;
    if (!duel) {
      this.smoke = null;
      return false;
    }
    const foe = world.enemies.find((e) => e.id === duel.id);
    if (foe) {
      this.smoke = null;
      this.lastSeen = { id: foe.id, x: foe.x, z: foe.z, hp: foe.hp, angle: angleTo(lead(foe)), time: world.time };
      return false;
    }
    // Den har lige dræbt en, så modstanderen er død og ikke i røg
    if (me.kills > this.kills) this.lastSeen = null;
    const last = this.lastSeen;
    if (!this.smoke && last?.id === duel.id && world.time - last.time < 0.2
      && angleGap(angleTo(last), me.angle) < 1.2 && !this.map.walls.some((wall) => crosses(me, last, wall))) {
      const way = angleTo(last);
      this.smoke = {
        id: duel.id,
        angle: last.angle,
        until: world.time + SMOKE_TIME,
        weak: last.hp <= LOW_HP,
        dir: { x: Math.cos(way), z: Math.sin(way) },
        chasing: false,
      };
    }
    const active = this.smoke?.id === duel.id && world.time < this.smoke.until;
    if (active) duel.seen = world.time;
    return active;
  },

  // ---------- Stormen ----------

  safeRing(world) {
    const { zone } = world;
    const soon = zone.closing || zone.seconds <= STORM_WARNING;
    const ring = soon && zone.next ? zone.next : zone;
    return { x: ring.x, z: ring.z, r: ring.r };
  },

  insideRing(p, ring, margin) {
    return distance(p, ring) <= ring.r - Math.min(margin, ring.r * 0.3);
  },

  // Går langs stormens kant og holder fast i et punkt, til den når det
  patrol(me, ring, fresh) {
    const old = this.stop;
    if (fresh || !old || distance(me, old) < 2.5 || this.time > old.until || !this.insideRing(old, ring, 2)) {
      this.stop = { ...this.edgePoint(me, ring), until: this.time + 6 };
    }
    const dir = goTo(this.stop);
    return dir && Math.hypot(dir.x, dir.z) > 0.1 ? dir : toward(this.stop);
  },

  // Næste punkt på turen langs stormens kant
  edgePoint(me, ring) {
    const r = Math.max(ring.r * 0.6, Math.min(ring.r, this.map.size) - 4);
    const step = Math.min(1, 10 / Math.max(r, 1));
    const from = Math.atan2(me.z - ring.z, me.x - ring.x);
    const max = this.map.size - 3;
    // Står der en væg eller kasse på punktet, prøver den lidt længere fremme eller tættere på midten
    for (const inward of [1, 0.85, 0.7]) {
      for (const ahead of [1, 1.4, 1.8]) {
        const a = from + this.side * step * ahead;
        const p = { x: ring.x + Math.cos(a) * r * inward, z: ring.z + Math.sin(a) * r * inward };
        if (Math.hypot(p.x, p.z) <= max && this.open(p)) return p;
      }
    }
    return { x: ring.x, z: ring.z };
  },

  // Er der plads til at stå på punktet?
  open(p) {
    const inside = (box) => Math.abs(p.x - box.x) < box.w / 2 + 0.7 && Math.abs(p.z - box.z) < box.d / 2 + 0.7;
    return !this.map.walls.some(inside) && !this.map.low.some(inside);
  },

  // ---------- Bevægelse ----------

  steer(act, me, world, s) {
    const { ring, foes, shooters, target, low, armed, loot, detour, smoke } = s;

    // 1. Aldrig i stormen
    if (!this.insideRing(me, ring, 3)) {
      act.move = goTo(ring);
      return;
    }

    // 2. Undvig skud
    const shot = this.worstShot(me, world);
    if (shot) {
      act.move = this.sidestep(me, shot);
      return;
    }

    // 3. Bliv ikke for længe på samme sted
    if (me.still > 3.5 && !me.healing && world.zone.r > 8 && world.time >= this.moveOnUntil) {
      // Kom den ikke væk første gang, prøver den den anden vej
      if (me.still > 5) this.side = -this.side;
      this.moveOnUntil = world.time + 2.5;
      act.move = this.patrol(me, ring, true);
      return;
    }
    if (world.time < this.moveOnUntil) {
      act.move = this.patrol(me, ring);
      return;
    }

    // Modstanderen er i røg: bliv i duellen, og skyd videre. Er jagten i gang, løber den efter
    if (smoke && !detour) {
      if (this.smoke.chasing) act.move = this.smoke.dir;
      else this.circle(act, me, world);
      return;
    }

    // 4. Heal, hvis den har et medkit på sig. Med lavt HP finder den et eller søger dækning
    if (me.hp <= HEAL_HP && me.medkits > 0 && !foes.length) {
      act.heal = true;
      return;
    }
    if (low) {
      if (me.medkits === 0 && loot?.what === 'medkit') {
        act.move = this.reach(me, loot);
        return;
      }
      const threat = target ?? this.duel;
      const cover = !detour && threat && this.findCover(me, threat, ring);
      if (cover && distance(me, cover) > 0.7) {
        act.move = goTo(cover);
        return;
      }
    }

    // 5. Lige efter landing: hent et våben
    if (!armed && loot && loot.what !== 'medkit') {
      act.move = this.reach(me, loot);
      return;
    }

    // Midt i en duel: hent sniper, rifle eller nødvendigt liv, der ligger tæt på
    if (detour) {
      act.move = this.reach(me, loot);
      return;
    }

    // 6. Duel: først dækning, så kamp
    if (this.duel) {
      const duel = this.duel;
      if (duel.cover) {
        const cover = this.findCover(me, duel, ring);
        if (cover && distance(me, cover) > 0.7 && world.time - duel.start < 4) {
          act.move = goTo(cover);
          return;
        }
        duel.cover = false;
        duel.seen = world.time;
      }
      if (foes.some((e) => e.id === duel.id)) this.circle(act, me, world);
      else act.move = goTo(duel);
      return;
    }

    // 7. Uden for duel: saml op
    if (loot) {
      act.move = this.reach(me, loot);
      return;
    }

    // 8. Ellers søger den langs stormens kant
    if (me.blocked && world.time > this.turnAt) {
      this.side = -this.side;
      this.turnAt = world.time + 2;
      this.stop = null;
    }
    act.move = this.patrol(me, ring);
  },

  // Rundt om modstanderen, og skifter side undervejs
  circle(act, me, world) {
    if (world.time > this.turnAt || me.blocked) {
      this.side = -this.side;
      this.turnAt = world.time + random(0.6, 1.4);
    }
    act.move = around(this.duel, this.side);
  },

  // Nærmeste sted, hvor en væg står mellem bananen og fjenden
  findCover(me, threat, ring) {
    let best = null;
    let bestDistance = 15;
    for (const wall of this.map.walls) {
      const d = distance(threat, wall);
      if (d < 0.1) continue;
      const dx = (wall.x - threat.x) / d;
      const dz = (wall.z - threat.z) / d;
      const depth = Math.min(
        wall.w / 2 / Math.max(Math.abs(dx), 1e-6),
        wall.d / 2 / Math.max(Math.abs(dz), 1e-6),
      );
      const p = { x: wall.x + dx * (depth + 1.2), z: wall.z + dz * (depth + 1.2) };
      const far = distance(me, p);
      if (far >= bestDistance || Math.hypot(p.x, p.z) > this.map.size - 2) continue;
      if (!this.insideRing(p, ring, 3) || !crosses(threat, p, wall) || !this.open(p)) continue;
      best = p;
      bestDistance = far;
    }
    return best;
  },

  // ---------- Undvigelse ----------

  // Hvor tæt og hvor snart kommer skuddet? null, hvis det går forbi
  danger(me, shot) {
    const speed2 = shot.vx * shot.vx + shot.vz * shot.vz;
    if (speed2 < 1) return null;
    const dx = me.x - shot.x;
    const dz = me.z - shot.z;
    const time = (dx * shot.vx + dz * shot.vz) / speed2;
    if (time <= 0 || time > 1) return null;
    const miss = Math.hypot(dx - shot.vx * time, dz - shot.vz * time);
    return miss < (shot.rocket ? 4 : 1.1) ? { time, miss } : null;
  },

  worstShot(me, world) {
    let worst = null;
    let soonest = Infinity;
    for (const shot of world.shots) {
      const danger = this.danger(me, shot);
      if (danger && danger.time < soonest) {
        soonest = danger.time;
        worst = shot;
      }
    }
    return worst;
  },

  // Retning på tværs af skuddet, væk fra dets bane
  sidestep(me, shot) {
    const speed = Math.hypot(shot.vx, shot.vz);
    const side = { x: -shot.vz / speed, z: shot.vx / speed };
    const offset = (me.x - shot.x) * side.x + (me.z - shot.z) * side.z;
    let sign = Math.abs(offset) < 0.1 ? this.side : Math.sign(offset);
    if (!this.free(me, side, sign)) sign = -sign;
    return { x: side.x * sign, z: side.z * sign };
  },

  free(me, side, sign) {
    const p = { x: me.x + side.x * sign * 3, z: me.z + side.z * sign * 3 };
    return Math.hypot(p.x, p.z) < this.map.size - 1 && !this.map.walls.some((wall) => crosses(me, p, wall));
  },

  // ---------- Skud og våben ----------

  shoot(act, me, world, { foes, shooters, target, low, smoke }) {
    if (act.heal) return;
    const fighting = foes.length > 0 || this.duel;
    const reach = (w) => !target || (WEAPONS[w.id]?.range ?? 0) >= target.distance;
    const sorted = me.weapons.filter(usable).sort((a, b) => rank(b.id) - rank(a.id));
    const loaded = sorted.filter((w) => w.ammo > 0);
    let weapon = (fighting && (loaded.find(reach) ?? loaded[0])) || sorted[0];
    const gap = target ? target.distance : this.duel ? distance(me, this.duel) : Infinity;
    if (weapon?.id === 'sniper' && gap <= CLOSE_RANGE) {
      const close = CLOSE.map((id) => sorted.find((w) => w.id === id)).filter(Boolean);
      weapon = close.find((w) => w.ammo > 0) ?? close[0] ?? weapon;
    }

    if (weapon && weapon.id !== me.weapon) act.weapon = weapon.id;
    else if (weapon && !me.reloading && (weapon.ammo === 0 || (!fighting && weapon.ammo < (this.full[weapon.id] ?? 0)))) {
      act.reload = true;
    }

    if (!target) {
      if (smoke) {
        act.aim = this.smoke.angle;
        if (me.canFire && !act.weapon && Math.abs(turnTo(this.smoke.angle)) < 0.1) act.fire = true;
      } else if (this.lookAt && world.time < this.lookAt.until) act.aim = this.lookAt.angle;
      else if (this.duel) act.aim = { x: this.duel.x, z: this.duel.z };
      else if (act.move) act.aim = Math.atan2(act.move.z, act.move.x) + Math.sin(world.time * 2) * 0.8;
      return;
    }

    // En nærmere skytte, den ikke kan se endnu: vend sig mod ham først
    if (this.flank) {
      act.aim = this.flank.angle;
      return;
    }

    const point = lead(target);
    act.aim = point;

    // Med lavt HP starter den ikke en ny kamp, men skyder tilbage
    if (low && !shooters.length && !this.duel) return;

    const onTarget = Math.abs(turnTo(angleTo(point))) < Math.max(0.04, 0.45 / Math.max(target.distance, 1));
    if (onTarget && me.canFire && !act.weapon && weapon && reach(weapon) && canSee(target)) {
      act.fire = true;
      if (!this.duel) this.startDuel(world, target, !this.unaware(me, target));
    }
  },

  // ---------- Ting på jorden ----------

  pickLoot(me, ring, armed, low, calm, duelling) {
    // Et fuldt magasin er det højeste antal skud, den selv har haft i sniperen
    const sniper = me.weapons.find((w) => w.id === 'sniper');
    const wantsAmmo = calm && !!sniper && sniper.ammo <= (this.full.sniper ?? 0) * LOW_AMMO;
    const mine = Math.max(...me.weapons.filter(usable).map((w) => rank(w.id)), 0);
    // Sniper og rifle før de andre våben, og ellers det nærmeste.
    // I starten, hvor den kun har pistolen, tager den kun riflen, hvis den ikke har set en sniper
    const better = (a, b) => {
      const top = TOP.includes(a.what);
      if (!armed && top && TOP.includes(b.what) && a.what !== b.what) return a.what === 'sniper';
      return top === TOP.includes(b.what) ? distance(me, a) < distance(me, b) : top;
    };
    let weapon = null;
    let medkit = null;
    let ammo = null;
    for (const item of Object.values(this.items)) {
      if ((this.skip[item.id] ?? 0) > this.time || !this.insideRing(item, ring, 1)) continue;
      // Det, der ligger klos op ad et raketstyr, lader den ligge, så den ikke får raketstyret med
      if (this.rocketNear(item, 1.8)) continue;
      const d = distance(me, item);
      if (duelling) {
        // Når den først er på vej, slipper den ikke tingen igen, før den er samlet op
        if (d > DUEL_RANGE && this.detour !== item.id) continue;
        const needed = item.what === 'medkit' ? low && me.medkits === 0 : TOP.includes(item.what);
        if (!needed) continue;
      }
      if (item.what === 'medkit') {
        // Med lavt HP leder den også længere væk
        if ((d <= MEDKIT_RANGE || low) && (!medkit || d < distance(me, medkit))) medkit = item;
      } else if (item.what === 'ammo') {
        if (wantsAmmo && d <= AMMO_RANGE && (!ammo || d < distance(me, ammo))) ammo = item;
      } else if (rank(item.what) > mine && (!weapon || better(item, weapon))) {
        weapon = item;
      }
    }
    const pick = low || armed ? medkit ?? ammo ?? weapon : ammo ?? weapon ?? medkit;

    // Giv op, hvis den ikke kan få fat i tingen
    if (!pick || this.goal?.id !== pick.id) {
      this.goal = pick && { id: pick.id, giveUp: this.time + 5 + distance(me, pick) / 2 };
    } else if (this.time > this.goal.giveUp) {
      this.skip[pick.id] = this.time + 15;
      this.goal = null;
      return null;
    }
    return pick;
  },

  // Ligger der et raketstyr så tæt på punktet?
  rocketNear(p, range) {
    return Object.values(this.items).some((item) => item.what === 'rocket' && distance(p, item) < range);
  },

  // Går helt hen til tingen
  reach(me, loot) {
    const d = distance(me, loot);
    return d < 1.8 && d > 0.2 ? toward(loot) : goTo(loot);
  },

  grab(act, me, loot) {
    const d = distance(me, loot);
    if (d > 3 || act.heal) return;

    // Er begge pladser fulde, tager den det dårligste våben i hånden, før den bytter
    const found = me.weapons.filter((w) => w.id !== 'pistol');
    let empty = null;
    if (rank(loot.what) > 0 && found.length >= 2) {
      const value = (w) => (usable(w) ? rank(w.id) : -1);
      const worst = found.reduce((a, b) => (value(b) < value(a) ? b : a));
      act.fire = false;
      act.reload = false;
      if (me.weapon !== worst.id) {
        act.weapon = worst.id;
        return;
      }
      delete act.weapon;
      if (!usable(worst)) empty = worst.id;
    }

    // Ligger der andet tættere på, går den nærmere først, så den ikke bytter noget væk ved en fejl
    const other = Object.values(this.items).some((item) => item.id !== loot.id && distance(me, item) < Math.min(d, 1.8));
    if (d < 1.8 && (!other || d < 0.3) && !this.rocketNear(me, 1.8)) {
      act.take = true;
      if (empty) this.left = { what: empty, time: this.time };
    }
  },

  // ---------- Evner ----------

  useAbilities(act, me, world, { ring, foes, shooters, target, low, loot, detour, smoke }) {
    if (act.heal) return;
    // Dash først, ellers blink
    const jump = me.ready.dash ? 'dash' : me.ready.blink ? 'blink' : null;
    const length = jump === 'dash' ? 7 : 9;
    const go = (dir) => {
      const p = { x: me.x + dir.x * length, z: me.z + dir.z * length };
      if (!this.insideRing(p, ring, 1)) return false;
      act.use = { id: jump, x: p.x, z: p.z };
      return true;
    };

    // Undvig et skud, der er ved at ramme
    if (jump) {
      const shot = this.worstShot(me, world);
      if (shot && this.danger(me, shot).time < 0.5 && go(this.sidestep(me, shot))) return;
    }

    // Jag en svag modstander gennem røgen i den retning, den sidst så ham
    if (smoke && jump && !detour && this.smoke.weak && !this.smoke.chasing && go(this.smoke.dir)) {
      this.smoke.chasing = true;
      return;
    }

    if (loot) {
      const d = distance(me, loot);
      if (me.ready.magnet && d > 1.8 && d <= 12 && !this.rocketNear(me, 12)) {
        act.use = 'magnet';
        return;
      }
      // Kun nødvendigt, hvis en fjende kan nå våbnet først
      const race = loot.what !== 'medkit' && foes.some((e) => distance(e, loot) < d);
      if (jump && race && d > length && canSee(loot) && go(toward(loot))) return;
    }

    // Overraskelsesangreb på en fjende, der kigger væk
    const duel = this.duel;
    if (jump && !detour && duel && target && duel.id === target.id && !duel.surprised && !low && !shooters.length
      && this.unaware(me, target) && target.distance > length + 2 && go(toward(target))) {
      duel.surprised = true;
    }
  },
};
