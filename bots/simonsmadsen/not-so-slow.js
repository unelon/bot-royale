// Not So Slow: en dreng på rulleskøjter med hue.
// Han finder et våben, der ikke er en pistol. Så låser han sig fast på den første modstander,
// jager og skyder, til modstanderen er død, og tager den næste.
// Kan to eller flere ramme ham på samme tid, stikker han af og jager først igen bagefter.
const LOW_HP = 60; // under det her bruger han førstehjælp, hvis han har noget
const SMOKE_HP = 40; // under det her kaster han røg og heler i den, hvis han har førstehjælp
const REACH = 1.8; // så tæt på skal man være for at samle op
const JIGGLE = 0.5; // meter frem og tilbage, mens han skyder
const TOUCH = 3; // så tæt på jager han ikke tættere, men kører på tværs
const AHEAD = 1.5; // sekunder, han ser fremad, før han kigger sig omkring igen
const MAGNET = 12; // så langt rækker magneten
const DANGER = 15; // så tæt på en modstander spurter han ikke
const TRACK = 0.5; // sekunder, han følger en modstanders bevægelse tilbage
const STEADY = 2; // højst så stor forskel i fart (meter i sekundet), når en modstander kører jævnt
const FRESH = 3; // sekunder, en modstander tæller med, efter han sidst vidste, hvor den var
const SECTOR = Math.PI / 4; // så langt til hver side tæller en modstander med i en flugtretning
const LAP_POINTS = 8; // punkter på en omgang rundt på banen

// Punktet bag en væg, set fra fjenden
function behind(wall, enemy) {
  const dx = wall.x - enemy.x;
  const dz = wall.z - enemy.z;
  const length = Math.hypot(dx, dz) || 1;
  const out = Math.hypot(wall.w, wall.d) / 2 + 1;
  return { x: wall.x + (dx / length) * out, z: wall.z + (dz / length) * out };
}

// Står væggen mellem a og b?
function blocks(wall, a, b) {
  let from = 0;
  let to = 1;
  for (const [axis, size] of [['x', wall.w], ['z', wall.d]]) {
    const way = b[axis] - a[axis];
    const low = wall[axis] - size / 2 - a[axis];
    const high = wall[axis] + size / 2 - a[axis];
    if (Math.abs(way) < 0.001) {
      if (low > 0 || high < 0) return false;
    } else {
      from = Math.max(from, Math.min(low / way, high / way));
      to = Math.min(to, Math.max(low / way, high / way));
    }
  }
  return from <= to;
}

// Stedet lige ved siden af en væg, der er tættest på punktet
function beside(wall, point) {
  const halfW = wall.w / 2 + 1;
  const halfD = wall.d / 2 + 1;
  return {
    x: Math.max(wall.x - halfW, Math.min(wall.x + halfW, point.x)),
    z: Math.max(wall.z - halfD, Math.min(wall.z + halfD, point.z)),
  };
}

// Er punktet inde i både buret og ringen?
function isSafe(p, world, map) {
  return Math.hypot(p.x, p.z) < map.size - 1 && distance(p, world.zone) < world.zone.r;
}

// Punkt nummer i på omgangen: stedet ved en væg, der er tættest på en cirkel
// midt mellem ringens midte og kant
function lapPoint(i, world, map) {
  const angle = (i / LAP_POINTS) * Math.PI * 2;
  const r = Math.min(map.size, world.zone.r) / 2;
  const point = { x: world.zone.x + Math.cos(angle) * r, z: world.zone.z + Math.sin(angle) * r };
  const spots = map.walls.map((wall) => beside(wall, point)).filter((p) => isSafe(p, world, map));
  return spots.sort((a, b) => distance(point, a) - distance(point, b))[0] || point;
}

// Hvor tæt punktet p er på den lige vej fra a til b
function distanceToPath(p, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSquared));
  return distance(p, { x: a.x + dx * t, z: a.z + dz * t });
}

export default {
  name: 'Not So Slow',
  about: 'Hipster på rulleskøjter. Finder et våben og jager',
  color: '#3fa34d',
  move: 'wheels',
  abilities: ['dash', 'radar', 'smoke', 'magnet'],

  design(kit) {
    const skin = '#f2cfb3';
    const beanie = '#2f7d3b';
    const shirt = '#3fa34d';
    const pants = '#24592d';
    const skate = '#5cc46a';

    // Hoved med øjne
    const head = kit.ball({ r: 0.21, at: [0, 1.6, 0], color: skin });
    kit.ball({ r: 0.03, at: [-0.08, 0, 0.19], color: '#1c1c1c', in: head });
    kit.ball({ r: 0.03, at: [0.08, 0, 0.19], color: '#1c1c1c', in: head });

    // Hue med opslag
    kit.ball({ r: 0.235, at: [0, 0.11, -0.02], stretch: [1, 1.1, 1], color: beanie, in: head });
    kit.cylinder({ r: 0.25, top: 0.25, h: 0.1, at: [0, 0.1, -0.01], color: skate, in: head });

    // Krop
    kit.cylinder({ r: 0.07, top: 0.07, h: 0.12, at: [0, 1.38, 0], color: skin });
    kit.box({ size: [0.5, 0.55, 0.28], at: [0, 1.07, 0], round: 0.08, color: shirt });

    // Arme ud til siden, så han holder balancen
    for (const side of [-1, 1]) {
      kit.box({ size: [0.42, 0.15, 0.16], at: [side * 0.42, 1.24, 0], round: 0.05, color: shirt });
      kit.box({ size: [0.2, 0.11, 0.12], at: [side * 0.71, 1.24, 0], round: 0.04, color: skin });
      kit.ball({ r: 0.08, at: [side * 0.82, 1.24, 0], color: skin });
    }

    // Ben på rulleskøjter
    for (const side of [-1, 1]) {
      const leg = kit.group({
        at: [side * 0.14, 0.8, 0],
        swing: { axis: 'x', deg: 25, speed: 2, phase: side > 0 ? Math.PI : 0 },
        when: 'walk',
      });
      kit.box({ size: [0.2, 0.52, 0.22], at: [0, -0.22, 0], round: 0.05, color: pants, in: leg });
      kit.box({ size: [0.2, 0.18, 0.38], at: [0, -0.55, 0.05], round: 0.05, color: skate, in: leg });
      for (const x of [-0.08, 0.08]) {
        for (const z of [-0.08, 0.18]) {
          kit.cylinder({
            r: 0.08, top: 0.08, h: 0.06, at: [x, -0.72, z], turn: [0, 0, 90],
            color: beanie, in: leg, spin: { axis: 'y', speed: 8 }, when: 'walk',
          });
        }
      }
    }

    kit.gun(0.72, 1.24, 0.16);
  },

  start(me, map) {
    this.map = map;
    this.target = null; // id på den modstander, han er låst på
    this.known = {}; // hvor alle modstandere sidst var, set eller fundet med radar
    this.guns = {}; // det våben, hver modstander sidst blev set med
    this.tracks = {}; // hvor hver modstander har været det seneste halve sekund
    this.victim = null; // id på den, han skyder på
    this.kills = me.kills;
    this.weapon = null; // hvor det våben ligger, han er på vej til
    this.skip = {}; // ting, han ikke kunne få fat i
    this.smoke = null; // den røg, han heler i
    this.escape = null; // flugten fra flere modstandere: hvor han er på vej hen
    this.stuckUntil = 0; // så længe kæmper han, fordi han ikke kunne komme væk
    this.side = 1; // hvilken vej han kører til siden
    this.turnedFrom = { x: me.x, z: me.z }; // hvor han sidst skiftede side
    this.wasBlocked = false;
    this.look = { step: 0, since: 0 }; // hvilken vej han kigger
    this.lap = null; // hvor langt han er på turen rundt
    this.radarAnswer = ''; // det seneste svar fra radaren
    this.scanAt = 0; // hvornår han sidst brugte radaren
    this.lastAim = null;
  },

  think(me, world) {
    const map = this.map;
    const todo = {};
    const inStorm = (p) => distance(p, world.zone) >= world.zone.r;

    // ---- Hvor er modstanderne? ----

    // Radaren kører, hver gang den er klar. Magnet og spurt kan komme i stedet for.
    if (me.ready.radar) {
      todo.use = 'radar';
      this.scanAt = world.time;
    }
    // Et nyt svar fra radaren erstatter alt, hvad han huskede. Den viser alle bots,
    // så han springer sig selv over.
    if (world.radar && world.radar.length) {
      const answer = JSON.stringify(world.radar);
      if (answer !== this.radarAnswer) {
        this.radarAnswer = answer;
        this.known = {};
        for (const b of world.radar) {
          if (distance(me, b) > 1.5) this.known[b.id] = { id: b.id, x: b.x, z: b.z, time: world.time };
        }
      }
    }
    // Er han fremme, hvor en modstander sidst var, uden at se nogen, så glem pladsen.
    // Det samme, hvis han ikke kan komme derhen.
    for (const id of Object.keys(this.known)) {
      const gap = distance(me, this.known[id]);
      if ((gap < 4 && canSee(this.known[id])) || (id === String(this.target) && me.still > 7)) delete this.known[id];
    }
    for (const e of world.enemies) {
      this.known[e.id] = { id: e.id, x: e.x, z: e.z, time: world.time };
      this.guns[e.id] = e.weapon;
    }

    // Følg, hvordan hver modstander bevæger sig
    const tracks = {};
    for (const e of world.enemies) {
      const old = (this.tracks[e.id] || []).filter((p) => world.time - p.time <= TRACK);
      // Har han været ude af syne, begynder sporet forfra
      const fresh = old.length && world.time - old[old.length - 1].time < 0.2 ? old : [];
      tracks[e.id] = [...fresh, { time: world.time, x: e.x, z: e.z }];
    }
    this.tracks = tracks;
    // Kører modstanderen jævnt, gælder farten lige nu. Vender den hele tiden, gælder den
    // retning, den i gennemsnit bevæger sig i.
    const predict = (e) => {
      const track = this.tracks[e.id] || [];
      const first = track[0];
      const seconds = first ? world.time - first.time : 0;
      if (seconds < 0.2) return e;
      const vx = (e.x - first.x) / seconds;
      const vz = (e.z - first.z) / seconds;
      return Math.hypot(e.vx - vx, e.vz - vz) < STEADY ? e : { ...e, vx, vz };
    };

    const others = Object.values(this.known).sort((a, b) => distance(me, a) - distance(me, b));

    // Dem, der kan ramme ham nu: frit udsyn, og inden for rækkevidde af det våben, de sidst
    // blev set med. Har han ikke set våbnet, regner han med pistolen, som alle har.
    const threats = others.filter((e) => {
      const gun = WEAPONS[this.guns[e.id]] || WEAPONS.pistol;
      return world.time - e.time < FRESH && distance(me, e) <= gun.range && canSee(e);
    });

    // ---- Hvilke våben er der? ----

    const loot = world.loot.filter((l) => !inStorm(l)); // ting ude i stormen findes ikke for ham
    const owns = (what) => me.weapons.some((w) => w.id === what);
    const isWeapon = (l) => l.what !== 'medkit' && l.what !== 'ammo';
    // Har han et våben med skud i, som ikke er pistolen?
    const armed = me.weapons.some((w) => w.id !== 'pistol' && w.ammo + w.reserve > 0);
    // Han kan bære to våben ud over pistolen. Er de tomme, må han bytte.
    const wanted = (l) => !isWeapon(l) || !armed || (me.weapons.length < 3 && !owns(l.what));
    if (loot.some((l) => wanted(l) && l.distance < REACH)) todo.take = true;

    // Det nærmeste våben. Han holder fast i det, til han har det, eller det er væk,
    // og skifter kun til et, der er mere end dobbelt så tæt på.
    if (me.still > 7) for (const l of loot) if (l.distance < 5) this.skip[l.id] = true;
    if (armed) this.weapon = null;
    else {
      const found = loot.filter((l) => isWeapon(l) && !this.skip[l.id]).sort((a, b) => a.distance - b.distance)[0];
      if (this.weapon) {
        const far = distance(me, this.weapon);
        const inView = far < 4 || (far < 45 && Math.abs(turnTo(angleTo(this.weapon))) < 1.1);
        const there = loot.some((l) => isWeapon(l) && distance(l, this.weapon) < 1);
        const gone = inView && canSee(this.weapon) && !there;
        if (gone || far < 0.5 || inStorm(this.weapon) || (me.still > 7 && far < 5)) this.weapon = null;
      }
      if (found && (!this.weapon || found.distance * 2 < distance(me, this.weapon))) {
        this.weapon = { x: found.x, z: found.z };
      }
    }

    // Magneten trækker liv og det våben, han mangler, hen til ham
    const pullable = (l) => l.distance < MAGNET && (l.what === 'medkit' || (!armed && isWeapon(l)));
    if (me.ready.magnet && loot.some(pullable)) todo.use = 'magnet';

    // ---- Skydning ----

    const canReach = (e) => e.distance <= WEAPONS[me.weapon].range;
    const shoot = (enemy) => {
      // Våben med skud i går forud, så han ikke lader, mens han kan skyde. Pistolen kommer sidst.
      const loaded = me.weapons.filter((w) => w.ammo + w.reserve > 0);
      const reaches = (w) => WEAPONS[w.id].range >= enemy.distance;
      const choose = (list) =>
        list.find((w) => w.id === me.weapon && w.id !== 'pistol') || list.find((w) => w.id !== 'pistol') || list[0];
      const best =
        choose(loaded.filter((w) => w.ammo > 0 && reaches(w))) || choose(loaded.filter(reaches)) || choose(loaded);
      const gun = best ? best.id : me.weapon;

      // Hvor meget modstanderen har flyttet sig, set fra ham selv, siden sidste gang
      const point = lead(predict(enemy));
      const x = enemy.x - me.x;
      const z = enemy.z - me.z;
      const last = this.lastAim;
      const same = last && last.id === enemy.id && last.weapon === me.weapon && world.time - last.time < 0.2;
      const drift = same ? { x: x - last.x, z: z - last.z } : { x: 0, z: 0 };
      this.lastAim = { id: enemy.id, weapon: me.weapon, time: world.time, x, z };

      // Han skyder, når løbet peger højst 1 meter forkert, og der er frit både til
      // modstanderen og til det sted, skuddet skal ramme
      const reach = distance(me, point);
      const onTarget = Math.abs(turnTo(angleTo(point))) * reach < 1;
      const inRange = Math.max(reach, enemy.distance) <= WEAPONS[me.weapon].range;
      todo.fire = me.canFire && onTarget && inRange && canSee(enemy) && canSee(point);
      // Han skyder med det, han har i hånden, og skifter eller lader kun, når han ikke kan skyde nu
      if (!todo.fire && gun !== me.weapon) todo.weapon = gun;
      else if (!todo.fire && me.ammo === 0) todo.reload = true;
      // Indtil da sigter han foran, så løbet er på plads næste gang
      todo.aim = todo.fire ? point : { x: point.x + drift.x, z: point.z + drift.z };
    };

    // ---- Bevægelse ----

    // Kør mod et punkt med næsen forrest, for det er hurtigst
    const skate = (point) => {
      const way = goTo(point);
      todo.move = way;
      todo.aim = { x: me.x + way.x * 5, z: me.z + way.z * 5 };
    };

    // Brug spurt til at komme hurtigere frem til ting, men aldrig mod en modstander.
    // Er radaren klar, bruger han den først.
    const inTheWay = (point) =>
      others.some((e) => distanceToPath(e, me, point) < Math.min(DANGER, distance(me, e) - 0.5));
    const speedUp = (point) => {
      if (todo.use || me.ready.radar || world.time - this.scanAt < 0.12) return;
      if (!me.ready.dash || distance(me, point) <= 7 || !canSee(point)) return;
      if (!inTheWay(point)) todo.use = { id: 'dash', x: point.x, z: point.z };
    };

    // En halv meter frem og tilbage på tværs af modstanderen, mens han kører videre.
    // Har han været for længe det samme sted, bliver han ved til samme side, for ellers koster det liv.
    const jiggle = (enemy) => {
      const across = around(enemy, 1);
      const moved =
        ((me.x - this.turnedFrom.x) * across.x + (me.z - this.turnedFrom.z) * across.z) * this.side;
      // Hjulene skrider, når han vender. Mål først fra det sted, hvor han er vendt helt om.
      if (moved < 0) this.turnedFrom = { x: me.x, z: me.z };
      if ((me.still < 6 && moved >= JIGGLE) || (me.blocked && !this.wasBlocked)) {
        this.side = -this.side;
        this.turnedFrom = { x: me.x, z: me.z };
      }
      this.wasBlocked = me.blocked;
      return around(enemy, this.side);
    };

    // Kig i alle retninger: først fremad, så bagud til den ene side og den anden.
    // Tre blikke dækker hele vejen rundt.
    const lookAround = (ahead) => {
      const look = this.look;
      const angle = angleTo(ahead) + [0, 1, -1][look.step] * ((Math.PI * 2) / 3);
      const there = Math.abs(turnTo(angle)) < 0.2;
      if (look.step === 0 ? world.time - look.since > AHEAD : there || world.time - look.since > 1) {
        look.step = (look.step + 1) % 3;
        look.since = world.time;
      }
      todo.aim = { x: me.x + Math.cos(angle) * 5, z: me.z + Math.sin(angle) * 5 };
    };

    // Næste punkt på turen rundt på banen
    const nextLapPoint = () => {
      if (!this.lap) {
        let first = 0;
        for (let i = 1; i < LAP_POINTS; i++) {
          if (distance(me, lapPoint(i, world, map)) < distance(me, lapPoint(first, world, map))) first = i;
        }
        this.lap = { i: first, since: world.time };
      }
      const lap = this.lap;
      // Videre, når han er fremme, eller hvis han ikke kan komme derhen
      if (distance(me, lapPoint(lap.i, world, map)) < 4 || world.time - lap.since > 8) {
        lap.i = (lap.i + 1) % LAP_POINTS;
        lap.since = world.time;
      }
      return lapPoint(lap.i, world, map);
    };

    // Hvor mange modstandere han kender i retning af punktet
    const crowd = (point) =>
      others.filter((e) => {
        const turn = angleTo(e) - angleTo(point);
        return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < SECTOR;
      }).length;
    // Hvor mange af dem, der er efter ham, der har frit udsyn til punktet
    const exposed = (point) => threats.filter((e) => !map.walls.some((wall) => blocks(wall, e, point))).length;

    // Flugten går i den retning, hvor der er færrest modstandere, og helst om bag en væg.
    // Er der lige mange, vælger han stedet, der er langt fra dem og tæt på ham selv.
    const escapeSpot = () => {
      const walls = threats
        .flatMap((e) => map.walls.map((wall) => behind(wall, e)))
        .filter((p) => isSafe(p, world, map) && exposed(p) < 2);
      const open = [0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => ({ x: me.x + Math.cos((i * Math.PI) / 4) * 10, z: me.z + Math.sin((i * Math.PI) / 4) * 10 }))
        .filter((p) => isSafe(p, world, map) && canSee(p));
      const score = (p) => Math.min(...others.map((e) => distance(p, e))) - distance(me, p);
      const pick = (spots) =>
        spots
          .filter((p) => distance(me, p) > 3 && !inTheWay(p))
          .sort((a, b) => crowd(a) - crowd(b) || exposed(a) - exposed(b) || score(b) - score(a))[0];
      return pick(walls) || pick(open) || null;
    };

    // ---- Hvad gør han? ----

    // Kan to eller flere ramme ham, dropper han jagten og stikker af. Han er først færdig, når
    // han er fremme, og højst én kan ramme ham. Kan han ikke komme væk, kæmper han i 2 sekunder.
    if (this.escape) {
      const run = this.escape;
      if (Math.hypot(me.vx, me.vz) > 1) run.moved = world.time;
      const there = distance(me, run) < 1.5 || world.time - run.since > 5;
      if (world.time - run.moved > 0.5) {
        this.escape = null;
        this.stuckUntil = world.time + 2;
      } else if (there) this.escape = null;
    }
    if (!this.escape && threats.length > 1 && world.time >= this.stuckUntil) {
      const spot = escapeSpot();
      if (spot) this.escape = { x: spot.x, z: spot.z, since: world.time, moved: world.time };
    }
    if (!world.zone.inside || (this.escape && inStorm(this.escape))) this.escape = null;

    // Lås på den første modstander, han finder, til den er død eller ikke er til at finde
    if (me.kills > this.kills || !this.known[this.target]) this.target = null;
    this.kills = me.kills;
    if (this.escape) this.target = null;
    else if (armed && this.target === null) {
      const first = world.enemies[0] || others.find((e) => !inStorm(e));
      if (first) this.target = first.id;
    }
    if (!armed) this.target = null;
    const prey = this.target === null ? null : this.known[this.target];
    const visiblePrey = prey && world.enemies.find((e) => e.id === this.target);

    // Har han førstehjælp, bruger han den, når der ikke er nogen at skyde på
    if (me.medkits > 0 && me.hp < LOW_HP && !world.enemies.length) todo.heal = true;

    // Under 40 HP med førstehjælp: kast røg, og hel i den. Har han ingen, jager han bare videre.
    if (me.hp < SMOKE_HP && me.medkits > 0 && me.ready.smoke && world.zone.inside) {
      todo.use = 'smoke';
      this.smoke = { x: me.x, z: me.z, time: world.time };
    }
    if (this.smoke) {
      const done = me.hp >= LOW_HP || me.medkits === 0 || world.time - this.smoke.time > 6;
      if (done || !world.zone.inside) this.smoke = null;
    }
    if (this.smoke) {
      // Bliv i røgen, til han er helet. Han skyder ikke imens, for det kan afbryde helingen.
      todo.heal = true;
      todo.move = distance(me, this.smoke) > 1 ? toward(this.smoke) : { x: 0, z: 0 };
      return todo;
    }

    if (!world.zone.inside) {
      // Ud af stormen først
      skate(world.zone);
    } else if (this.escape) {
      // Væk fra dem: røg mellem ham og den nærmeste, og så spurt i flugtens retning
      skate(this.escape);
      if (todo.use === 'magnet') todo.use = me.ready.radar ? 'radar' : null;
      if (me.ready.smoke && threats.length > 1) {
        const near = threats[0];
        const far = distance(me, near) || 1;
        const step = Math.min(4, far) / far;
        todo.use = { id: 'smoke', x: me.x + (near.x - me.x) * step, z: me.z + (near.z - me.z) * step };
      } else {
        const ahead = { x: me.x + todo.move.x * 7.5, z: me.z + todo.move.z * 7.5 };
        if (isSafe(ahead, world, map)) speedUp(ahead);
      }
    } else if (prey && !inStorm(prey)) {
      // Fuld hunt mode: lige efter modstanderen
      skate(prey);
      if (visiblePrey && canReach(visiblePrey)) {
        const side = jiggle(visiblePrey);
        const way = todo.move;
        const close = visiblePrey.distance < TOUCH;
        const x = close ? side.x : way.x * 2 + side.x;
        const z = close ? side.z : way.z * 2 + side.z;
        const length = Math.hypot(x, z) || 1;
        todo.move = { x: x / length, z: z / length };
      }
    } else if (prey) {
      // Modstanderen er ude i stormen: vent ikke, men kør på tværs inde i ringen og skyd
      const side = jiggle(prey);
      const next = { x: me.x + side.x * 2, z: me.z + side.z * 2 };
      todo.move = isSafe(next, world, map) ? side : toward(world.zone);
      todo.aim = prey;
    } else {
      // Intet våben, eller ingen at jage: hent det nærmeste våben, eller kør rundt og led
      const goal = this.weapon || nextLapPoint();
      skate(goal);
      speedUp(goal);
      // Langsommere det sidste stykke, så han ikke skrider forbi
      if (this.weapon && distance(me, goal) < 3) todo.move = { x: todo.move.x / 2, z: todo.move.z / 2 };
      if (!this.weapon) lookAround(todo.aim);
    }

    // Skyd altid: på den, han er låst på, ellers på en anden, han kan ramme
    const victim =
      (visiblePrey && canReach(visiblePrey) && visiblePrey) ||
      // Bliv ved den samme, så sigtet ikke hopper frem og tilbage mellem to
      world.enemies.find((e) => e.id === this.victim && canReach(e)) ||
      world.enemies.find(canReach) ||
      visiblePrey ||
      world.enemies[0];
    this.victim = victim ? victim.id : null;
    // På flugt skyder han kun på dem, han kan ramme. Ellers har han næsen forrest, for det er hurtigst.
    if (victim && (!this.escape || canReach(victim))) shoot(victim);
    return todo;
  },
};
