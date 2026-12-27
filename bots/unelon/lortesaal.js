// Først sniper, så haglgevær eller raketstyr. Alle andre våben er lige gode
const WISH = { sniper: 2, shotgun: 1, rocket: 1 };
const wish = (id) => WISH[id] || 0;
const EDGE = 4; // så tæt på cirklens kant kører den indad

export default {
  name: 'Skattefar',
  about: 'En gammel mand, der lugter',
  color: '#9fb4bd',

  move: 'wheels',
  abilities: ['radar', 'dash', 'smoke', 'magnet'],

  // En gammel mand med krum ryg. De grønne streger er lugten
  design(kit) {
    const skin = '#d9a98c';
    const fold = '#a87860';
    const hair = '#d8d8d2';
    const shirt = '#7a6a4c';
    const pants = '#4b4a45';
    const stink = '#8fae2b';

    for (const side of [-1, 1]) {
      // Sko, bukser og arme
      kit.box({ size: [0.2, 0.12, 0.36], at: [side * 0.16, 0.06, 0.05], round: 0.05, color: '#3a2c22' });
      kit.cylinder({ r: 0.13, top: 0.15, h: 0.66, at: [side * 0.16, 0.42, 0], color: pants });
      kit.capsule({ r: 0.09, h: 0.4, at: [side * 0.42, 1.12, 0.1], turn: [-20, 0, side * 18], color: shirt });
      kit.capsule({ r: 0.07, h: 0.26, at: [side * 0.47, 0.88, 0.3], turn: [-65, 0, 0], color: skin });
      kit.ball({ r: 0.09, at: [side * 0.47, 0.95, 0.5], color: skin });

      // Hår i siden, ører, øjne, poser under øjnene og buskede bryn
      kit.ball({ r: 0.13, at: [side * 0.21, 1.6, 0.13], stretch: [0.7, 1, 1.2], color: hair });
      kit.ball({ r: 0.08, at: [side * 0.27, 1.57, 0.24], stretch: [0.5, 1.2, 0.8], color: skin });
      kit.ball({ r: 0.05, at: [side * 0.1, 1.63, 0.47], color: '#ffffff' });
      kit.ball({ r: 0.024, at: [side * 0.1, 1.625, 0.515], color: '#22201d' });
      kit.ball({ r: 0.055, at: [side * 0.11, 1.57, 0.46], stretch: [1.1, 0.45, 0.7], color: fold });
      kit.capsule({ r: 0.028, h: 0.1, at: [side * 0.11, 1.71, 0.47], turn: [0, 0, 90 - side * 14], color: hair });
    }

    // Krum krop og hoved
    kit.cylinder({ r: 0.27, top: 0.25, h: 0.16, at: [0, 0.8, 0], color: pants });
    kit.capsule({ r: 0.3, h: 0.38, at: [0, 1.08, 0.05], turn: [16, 0, 0], color: shirt });
    kit.ball({ r: 0.24, at: [0, 1.32, -0.05], stretch: [1.2, 0.8, 0.9], color: shirt });
    kit.cylinder({ r: 0.1, h: 0.2, at: [0, 1.4, 0.16], turn: [30, 0, 0], color: skin });
    kit.ball({ r: 0.27, at: [0, 1.62, 0.24], stretch: [0.95, 1.05, 1], color: skin });

    // Næse, overskæg, mund og rynker i panden
    kit.ball({ r: 0.07, at: [0, 1.56, 0.53], stretch: [1, 1.1, 1.2], color: '#cf8d76' });
    kit.capsule({ r: 0.04, h: 0.16, at: [0, 1.49, 0.5], turn: [0, 0, 90], color: hair });
    kit.box({ size: [0.12, 0.025, 0.03], at: [0, 1.435, 0.465], color: '#5c2f2a' });
    for (const y of [1.77, 1.81]) {
      kit.tube({ points: [[-0.1, y, 0.45 - (y - 1.77)], [0, y + 0.012, 0.465 - (y - 1.77)], [0.1, y, 0.45 - (y - 1.77)]], r: 0.009, color: fold });
    }

    // Regnbuefarvet propelkasket. Kasket, skygge og propel sidder på samme gruppe og drejer rundt sammen
    const rainbow = ['#e5383b', '#ff8c1a', '#ffd92e', '#3fb950', '#22b8cf', '#2f6bff', '#8e44ec'];
    const cap = kit.group({ at: [0, 1.8, 0.2], spin: { axis: 'y', speed: 6 } });
    rainbow.forEach((color, i) => {
      const deg = (i * 360) / rainbow.length;
      const way = (deg * Math.PI) / 180;
      kit.ball({ in: cap, r: 0.17, at: [Math.sin(way) * 0.13, 0.03, Math.cos(way) * 0.13], turn: [0, deg, 0], stretch: [0.8, 1, 0.9], color });
      kit.ring({ in: cap, r: 0.25 + i * 0.022, thick: 0.014, arc: 110, at: [0, 0.02, 0], turn: [90, 0, 35], color });
    });
    kit.cylinder({ in: cap, r: 0.018, h: 0.14, at: [0, 0.24, 0], color: '#ffd92e' });
    kit.ball({ in: cap, r: 0.04, at: [0, 0.31, 0], color: '#e5383b' });
    for (const [i, color] of ['#e5383b', '#ffd92e', '#3fb950', '#2f6bff'].entries()) {
      const way = (i * Math.PI) / 2;
      kit.ball({ in: cap, r: 0.13, at: [Math.sin(way) * 0.16, 0.31, Math.cos(way) * 0.16], turn: [0, i * 90, 20], stretch: [0.45, 0.1, 1], color });
    }

    // Lugten
    for (const [x, y, z, phase] of [[-0.82, 0.75, 0, 0], [0.82, 0.75, 0, 2], [-0.62, 1.3, -0.15, 4], [0.62, 1.3, -0.15, 1]]) {
      kit.tube({
        points: [[x, y, z], [x + 0.07, y + 0.15, z], [x - 0.07, y + 0.32, z], [x + 0.07, y + 0.49, z], [x, y + 0.64, z]],
        r: 0.028, color: stink, bob: { by: 0.05, speed: 1, phase },
      });
    }
    kit.gun(0.47, 0.98, 0.58);
  },

  drop(map) {
    return { x: 0, z: 0 };
  },

  start(me, map) {
    this.size = map.size;
    this.things = {}; // våben og liv, den har set
    this.prey = []; // pladser, hvor radaren eller øjnene har fundet en fjende
    this.ping = ''; // det seneste svar fra radaren
    this.goal = null; // tingen, den kører efter, og hvornår den begyndte
    this.dashAt = null; // spurten, der kommer lige efter røgen
    this.step = { until: 0, side: 1 }; // sidestep: hvor længe, og til hvilken side
    this.wander = null; // hvor den leder, når den ikke kender nogen fjender
    this.loose = { until: 0, x: 0, z: 0 }; // væk herfra, når den sidder fast
  },

  think(me, world) {
    this.look(me, world);
    const enemy = world.enemies[0];
    // Drejer hele tiden rundt og kigger, når der ikke er en fjende at sigte på
    const out = { aim: me.angle + 2 };
    if (enemy) this.attack(me, enemy, out);

    out.move = this.drive(me, world, enemy, out);

    // Tag det, magneten har trukket hen til den
    const close = world.loot.filter((l) => l.distance <= RULES.reach).sort((a, b) => a.distance - b.distance)[0];
    if (close && !out.weapon && this.useful(me, close)) out.take = true;

    const escape = this.evade(me, world);
    if (escape) {
      out.use = escape;
      if (escape.id === 'dash') out.move = toward(escape);
    } else if (me.ready.magnet && world.loot.some((l) => l.distance > RULES.reach && l.distance <= ABILITIES.magnet.r && this.useful(me, l))) {
      out.use = 'magnet';
    } else if (me.ready.radar) {
      out.use = 'radar';
    }
    return out;
  },

  // Husk ting på jorden og fjender
  look(me, world) {
    for (const l of world.loot) {
      if (l.what !== 'ammo') this.things[l.id] = { ...this.things[l.id], id: l.id, what: l.what, x: l.x, z: l.z };
    }
    const visible = world.loot.map((l) => l.id);
    for (const t of Object.values(this.things)) {
      if (!visible.includes(t.id) && distance(me, t) < 4 && canSee(t)) delete this.things[t.id];
    }

    const answer = JSON.stringify(world.radar || []);
    if (answer !== '[]' && answer !== this.ping) {
      this.ping = answer;
      // Den er selv med i svaret
      this.prey = world.radar.filter((b) => distance(me, b) > 1.5).map((b) => ({ id: b.id, x: b.x, z: b.z }));
    }
    for (const e of world.enemies) {
      this.prey = this.prey.filter((p) => p.id !== e.id);
      this.prey.push({ id: e.id, x: e.x, z: e.z });
    }
    // Tom plads: glem den
    const seen = world.enemies.map((e) => e.id);
    this.prey = this.prey.filter((p) => seen.includes(p.id) || distance(me, p) > 4 || !canSee(p));
  },

  // Er cirklen tæt på? Så giver den midten af den cirkel, den skal ind i
  circle(p, zone) {
    if (distance(p, zone) > zone.r - Math.min(EDGE, zone.r / 3)) return zone;
    const next = zone.next;
    if (next && zone.closing && distance(p, next) > next.r - Math.min(EDGE, next.r / 3)) return next;
    return null;
  },

  drive(me, world, enemy, out) {
    const { time, zone } = world;
    const inward = this.circle(me, zone);
    if (inward) return goTo(inward);
    if (enemy && !me.ready.dash) {
      const step = this.sidestep(me, world, enemy);
      if (step) return step;
    }

    // Sidder den fast, kører den en tilfældig vej i et sekund og prøver noget andet bagefter
    if (time >= this.loose.until && (me.still > 5 || (me.blocked && me.still > 1.5))) {
      const turn = random(0, Math.PI * 2);
      this.loose = { until: time + 1, x: Math.cos(turn), z: Math.sin(turn) };
      if (this.goal && this.things[this.goal.id]) this.things[this.goal.id].wait = time + 10;
      this.goal = null;
      this.wander = null;
    }
    if (time < this.loose.until) return { x: this.loose.x, z: this.loose.z };

    // Våben og liv først
    const thing = this.shop(me, world);
    if (thing) {
      const far = distance(me, thing);
      if (far <= RULES.reach) this.take(me, world, thing, out);
      const way = goTo(thing);
      // Langsommere til sidst, for hjulene skrider
      const slow = far < 2.5 ? 0.5 : 1;
      return { x: way.x * slow, z: way.z * slow };
    }

    // Så 100 % efter fjenderne
    if (enemy) return goTo(enemy);
    const next = this.prey
      .filter((p) => !this.circle(p, zone))
      .sort((a, b) => distance(me, a) - distance(me, b))[0];
    if (next) return goTo(next);

    // Kender den ingen, leder den på et tilfældigt sted i cirklen
    if (!this.wander || distance(me, this.wander) < 3 || this.circle(this.wander, zone)) {
      const turn = random(0, Math.PI * 2);
      const out = random(0, Math.max(0, zone.r - EDGE - 1));
      const p = { x: zone.x + Math.cos(turn) * out, z: zone.z + Math.sin(turn) * out };
      const shrink = Math.min(1, (this.size - 3) / (Math.hypot(p.x, p.z) || 1));
      this.wander = { x: p.x * shrink, z: p.z * shrink };
    }
    return goTo(this.wander);
  },

  // Skyder fjenden mod den, og kan den ikke spurte, kører den til siden, til der er gået et halvt sekund uden skud
  sidestep(me, world, enemy) {
    const { time, zone } = world;
    const shot = world.shots.find((s) => {
      const speed = Math.hypot(s.vx, s.vz) || 1;
      const ahead = ((me.x - s.x) * s.vx + (me.z - s.z) * s.vz) / speed;
      const beside = Math.abs((me.x - s.x) * s.vz - (me.z - s.z) * s.vx) / speed;
      return ahead > 0 && beside < (s.rocket ? WEAPONS.rocket.blast : 2);
    });
    const started = time >= this.step.until;
    if (shot || world.hits.length) this.step.until = time + 0.5;
    if (time >= this.step.until) return null;

    // Til den side, hvor den hurtigst kommer væk fra skuddets bane. Den bliver ved den side, til noget er i vejen
    const free = (side) => {
      const way = around(enemy, side);
      const p = { x: me.x + way.x * 2, z: me.z + way.z * 2 };
      return canSee(p) && Math.hypot(p.x, p.z) < this.size - 1 && !this.circle(p, zone);
    };
    if (started && shot) {
      const way = around(enemy, 1);
      const off = (p) => Math.abs((p.x - shot.x) * shot.vz - (p.z - shot.z) * shot.vx);
      const one = off({ x: me.x + way.x, z: me.z + way.z });
      const other = off({ x: me.x - way.x, z: me.z - way.z });
      this.step.side = one >= other ? 1 : -1;
    }
    if (!free(this.step.side) && free(-this.step.side)) this.step.side = -this.step.side;
    return around(enemy, this.step.side);
  },

  // Det nærmeste, den mangler: et våben, helst et af de ønskede, og ét liv
  shop(me, world) {
    const known = Object.values(this.things)
      .filter((t) => !(t.wait > world.time) && !this.circle(t, world.zone))
      .sort((a, b) => distance(me, a) - distance(me, b));
    const mine = me.weapons.filter((w) => w.id !== 'pistol' && (w.ammo > 0 || w.reserve > 0));
    const list = [];
    if (!mine.some((w) => wish(w.id))) {
      const guns = known.filter((t) => t.what !== 'medkit' && !me.weapons.some((w) => w.id === t.what));
      const gun = guns.find((t) => wish(t.what)) || (mine.length ? null : guns[0]);
      if (gun) list.push(gun);
    }
    if (!me.medkits) {
      const kit = known.find((t) => t.what === 'medkit');
      if (kit) list.push(kit);
    }
    const pick = list.sort((a, b) => distance(me, a) - distance(me, b))[0];
    if (!pick) {
      this.goal = null;
      return null;
    }
    if (!this.goal || this.goal.id !== pick.id) this.goal = { id: pick.id, since: world.time };
    if (world.time - this.goal.since > 12) {
      this.things[pick.id].wait = world.time + 10;
      this.goal = null;
      return null;
    }
    return pick;
  },

  // Kan den bruge tingen uden at skulle bytte et våben væk?
  useful(me, l) {
    if (l.what === 'medkit') return me.medkits < RULES.medkit.max;
    const guns = me.weapons.filter((w) => w.id !== 'pistol');
    if (l.what === 'ammo') return guns.length > 0;
    return guns.length < RULES.slots && !guns.some((w) => w.id === l.what) && l.what !== 'pistol';
  },

  // Er begge pladser fulde, tager den først det mindst ønskede våben i hånden, for det er det, der bliver byttet
  take(me, world, thing, out) {
    const slots = me.weapons.filter((w) => w.id !== 'pistol');
    if (thing.what !== 'medkit' && slots.length >= RULES.slots) {
      const closer = world.loot.some((l) => l.id !== thing.id && WEAPONS[l.what] && l.distance < distance(me, thing));
      const worst = slots.reduce((a, b) => (wish(b.id) < wish(a.id) ? b : a));
      if (closer) return;
      delete out.fire;
      delete out.reload;
      delete out.weapon;
      if (me.weapon !== worst.id) {
        out.weapon = worst.id;
        return;
      }
    }
    out.take = true;
  },

  // Sigt der, hvor fjenden er på vej hen, med det mest ønskede våben, der kan nå
  attack(me, enemy, out) {
    const spot = lead(enemy);
    out.aim = spot;
    const full = me.weapons.filter((w) => w.ammo > 0 || w.reserve > 0);
    const near = full.filter((w) => WEAPONS[w.id].range >= enemy.distance);
    const score = (w) => (w.id === 'pistol' ? 0 : 1 + wish(w.id)) + (w.id === me.weapon ? 0.5 : 0);
    const gun = (near.length ? near : full).sort((a, b) => score(b) - score(a))[0];
    if (gun && gun.id !== me.weapon) out.weapon = gun.id;
    else if (!me.ammo) out.reload = true;
    else {
      const miss = Math.abs(turnTo(angleTo(spot))) * enemy.distance;
      out.fire = enemy.distance <= WEAPONS[me.weapon].range && miss < RULES.radius;
    }
  },

  // Er et projektil tæt på: røg først, og spurt i den bedste retning lige efter
  evade(me, world) {
    if (this.dashAt && world.time - this.dashAt.time < 0.4 && me.ready.dash) {
      const { x, z } = this.dashAt;
      this.dashAt = null;
      return { id: 'dash', x, z };
    }
    this.dashAt = null;

    const shot = world.shots.find((s) => {
      const speed = Math.hypot(s.vx, s.vz) || 1;
      const ahead = ((me.x - s.x) * s.vx + (me.z - s.z) * s.vz) / speed;
      const beside = Math.abs((me.x - s.x) * s.vz - (me.z - s.z) * s.vx) / speed;
      return ahead > 0 && ahead / speed < 0.6 && beside < (s.rocket ? WEAPONS.rocket.blast : 1.2);
    });
    if (!shot) return null;

    const spot = me.ready.dash ? this.bestWay(me, shot, world.zone) : null;
    if (me.ready.smoke) {
      if (spot) this.dashAt = { ...spot, time: world.time };
      return { id: 'smoke', x: me.x, z: me.z };
    }
    return spot && { id: 'dash', ...spot };
  },

  // Den frie retning, der fører længst væk fra projektilets bane, og som ikke ender ved cirklens kant
  bestWay(me, shot, zone) {
    const reach = ABILITIES.dash.speed * ABILITIES.dash.time;
    const speed = Math.hypot(shot.vx, shot.vz) || 1;
    const ways = [];
    for (let turn = 0; turn < Math.PI * 2; turn += Math.PI / 6) {
      const p = { x: me.x + Math.cos(turn) * reach, z: me.z + Math.sin(turn) * reach };
      if (!canSee(p) || Math.hypot(p.x, p.z) > this.size - 1) continue;
      const beside = Math.abs((p.x - shot.x) * shot.vz - (p.z - shot.z) * shot.vx) / speed;
      ways.push({ x: p.x, z: p.z, value: beside - (this.circle(p, zone) ? 50 : 0) });
    }
    const best = ways.sort((a, b) => b.value - a.value)[0];
    return best ? { x: best.x, z: best.z } : null;
  },
};
