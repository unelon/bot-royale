// Binder det hele sammen i browseren: skærmene, banen og forbindelsen til serveren.
import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './ui/style.css';
import * as THREE from 'three';
import { Stage } from './render/stage.js';
import { Show } from './render/show.js';
import { makeBody } from './render/body.js';
import { gun } from './render/guns.js';
import { Net } from './net/client.js';
import { Drive } from './ui/drive.js';
import { el, esc, keep, draw } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { MOVES, ABILITIES, WEAPONS, RULES, LIMITS } from './rules.js';
import { MAPS } from './sim/map.js';
const $ = (s, p = document) => p.querySelector(s),
  ui = $('#ui'),
  tags = $('#tags'),
  stage = new Stage($('#view')),
  TITLE = 'Bot Royale';
let me = 0,
  lob = null,
  files = [],
  notes = null,
  logs = [],
  result = null,
  model = null,
  modelOf = '',
  watch = null, // den bot, kameraet følger
  screen = '',
  dropEnd = 0,
  match = null, // runden, der vises: { round, goal }
  watched = null, // den, man fulgte i sidste runde
  ends = 0,
  tab = false, // Tab holdt nede
  pinned = false; // scoreboardet er slået til, eller runden er slut

// ---------------------------------------------------------------- skærme
const home = el(
    `<main class="home panel"><h1>${TITLE}</h1><p class="lead">Slip din egen bot ned på banen. Den sidste, der står, vinder.</p>
    <label>Dit navn<input class="who" maxlength="16" autocomplete="off" spellcheck="false"></label>
    <h2>Servere på dette WiFi</h2><div class="rooms"></div>
    <form class="make"><input class="rn" maxlength="24" placeholder="Navn på ny server" aria-label="Navn på ny server" autocomplete="off"><button class="go">Lav en server</button></form>
    <p class="addr"></p></main>`,
    ui,
  ),
  left = el('<section class="mine panel"></section>', ui),
  right = el('<section class="folk panel"></section>', ui),
  drop = el('<div class="dropbar" hidden></div>', ui),
  live = el('<div class="live"><div class="top"></div><ol class="list"></ol><ul class="feed"></ul><div class="log"></div><div class="cam"><div class="cam-actions"></div></div></div>', ui),
  mapMode = el(
    `<button class="map-mode" aria-keyshortcuts="M" title="Skift mellem lys og mørk bane (M)">
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M20.8 14.1A9.2 9.2 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
      Mørk bane <kbd>M</kbd>
    </button>`,
    ui,
  ),
  board = el('<section class="score" aria-label="Scoreboard" hidden></section>', ui),
  toast = el('<div class="toast" role="status"></div>', ui),
  veil = el('<div class="veil">Slip filen for at vælge den som din bot</div>', ui);
const setDarkMap = (dark) => {
  stage.setDarkMap(dark);
  mapMode.setAttribute('aria-pressed', String(dark));
};
setDarkMap(keep.get('darkMap', '0') === '1');
mapMode.onclick = () => {
  setDarkMap(!stage.darkMap);
  keep.set('darkMap', stage.darkMap ? '1' : '0');
};
const say = (t, bad) => {
  toast.textContent = t;
  toast.className = `toast on${bad ? ' bad' : ''}`;
  clearTimeout(say.t);
  say.t = setTimeout(() => (toast.className = 'toast'), 3600);
};
const go = (s) => {
  if (screen === s) return;
  screen = s;
  document.body.dataset.screen = s;
  mapMode.hidden = s === 'lobby';
  (s === 'live' ? $('.cam', live) : ui).append(mapMode);
  const narrow = innerWidth < 900;
  stage.setSpots([]);
  pinned = tab = false;
  board.hidden = true;
  stage.lock = false;
  stage.shift = 0;
  if (s === 'home') {
    stage.scene = stage.arena;
    stage.idle = true;
    stage.shift = narrow ? 0 : -innerWidth * 0.17;
    stage.look({ x: 0, y: 0, z: 0, dist: 92, pitch: 0.62 });
    stage.lid(1);
  } else if (s === 'lobby') {
    stage.scene = stage.shop;
    stage.idle = true;
    stage.look({ x: 0, y: 0.95, z: 0, dist: 6.4, pitch: 0.24, yaw: 0.5 }, true);
  } else if (s === 'drop') {
    stage.scene = stage.arena;
    stage.setMap(lob.map);
    stage.lid(0);
    stage.look({ x: 0, y: 0, z: 0, yaw: 0, pitch: 1.565, dist: stage.whole(112) }, true);
    stage.lock = true;
  } else if (s === 'live') {
    stage.scene = stage.arena;
    stage.idle = false;
    stage.look({ x: 0, y: 0, z: 0, yaw: 0.5, pitch: 0.95, dist: stage.whole(88) }, true);
  }
};

const boss = () => lob?.host === me,
  mySeat = () => lob?.seats.find((s) => s.owner === me);
const busy = (r) => !['lobby', 'over', 'warmup'].includes(r.phase);
const drawHome = () => {
  $('.rooms', home).innerHTML = !net.ok
    ? '<p>Finder serveren …</p>'
    : net.rooms.length
      ? net.rooms
          .map(
            (r) =>
              `<button data-join="${r.id}"><b>${esc(r.name)}</b><span>${r.n} ${r.n === 1 ? 'person' : 'personer'}, ${r.bots} ${r.bots === 1 ? 'bot' : 'bots'}${busy(r) ? ', kampen er i gang' : ''}</span><i>${busy(r) ? 'Se med' : 'Gå ind'}</i></button>`,
          )
          .join('')
      : '<p>Der er ingen endnu. Lav en, så kan de andre se den.</p>';
  $('.addr', home).innerHTML = net.at.length ? `Andre på samme WiFi åbner <b>${esc(net.at[0])}</b> i deres browser.` : net.web ? `Dine venner åbner <b>${esc(location.host)}</b> og vælger ${TITLE}. Kampen kører i browseren hos den, der laver serveren, så luk ikke fanen.` : '';
};
const fileList = (at) => files.map((f) => `<option value="${esc(f)}" ${f === at ? 'selected' : ''}>${esc(f)}</option>`).join('');
const drawLeft = () => {
  const s = mySeat(),
    p = s?.spec,
    spent = p ? RULES.points - p.left : 0;
  draw(left, `<h2>${p ? esc(p.name) : 'Vælg din bot'}</h2>${p?.about ? `<p>${esc(p.about)}</p>` : p ? '' : '<p>Vælg en fil fra mappen bots, eller træk din egen .js-fil ind i vinduet. Uden bot ser du kampen som tilskuer.</p>'}
    <div class="pick"><select aria-label="Bot fra mappen"><option value="">Fra mappen bots</option>${fileList()}</select><button data-a="file">Vælg fil</button></div>
    ${notes ? `<ul class="notes ${notes.ok ? '' : 'bad'}">${notes.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${
      p
        ? `<dl><dt>Bevægelse</dt><dd>${MOVES[p.move].name}<small>${MOVES[p.move].speed} meter i sekundet</small></dd>
      <dt>Evner</dt><dd>${p.abilities.map((a) => `<span title="${esc(ABILITIES[a].text)}">${ABILITIES[a].name} <b>${ABILITIES[a].cost}</b></span>`).join('') || 'Ingen'}<small>${spent} af ${RULES.points} point brugt</small></dd></dl><p class="same">Alle starter med ${RULES.hp} HP og en pistol.</p>`
        : ''
    }`);
};
const drawRight = () => {
  const seats = [...lob.seats].sort((a, b) => b.points - a.points),
    folk = lob.people.filter((c) => !lob.seats.some((s) => s.owner === c.id)),
    played = seats.some((s) => s.games);
  draw(right, `<h2>${esc(net.room.name)}</h2>
    ${result ? `<p class="won">${esc(result)}</p>` : ''}
    <table><thead><tr><th>Bot</th>${played ? '<th>Sejre</th><th>Point</th>' : ''}<th></th></tr></thead><tbody>${seats
      .map(
        (s) =>
          `<tr><td><i style="background:${s.spec.color}"></i><b>${esc(s.spec.name)}</b><small>${s.owner ? esc(s.who) : 'Sat ind af værten'}</small></td>${played ? `<td>${s.wins}</td><td>${s.points}</td>` : ''}<td>${boss() || s.owner === me ? `<button class="x" data-lose="${esc(s.key)}" aria-label="Fjern ${esc(s.spec.name)}">Fjern</button>` : ''}</td></tr>`,
      )
      .join('')}</tbody></table>
    ${seats.length ? '' : '<p>Ingen bots endnu.</p>'}
    ${folk.length ? `<p class="wait">Tilskuere: ${folk.map((c) => esc(c.name)).join(', ')}</p>` : ''}
    ${
      boss()
        ? `<div class="pick"><select class="more" aria-label="Sæt en ekstra bot ind"><option value="">Sæt en ekstra bot ind</option>${fileList()}</select></div>
      <label>Bane<select class="map">${Object.values(MAPS).map((m) => `<option value="${m.id}" ${m.id === lob.map ? 'selected' : ''}>${m.name}</option>`).join('')}</select><small>${MAPS[lob.map].text}</small></label>
      <label>Runder en bot skal vinde<select class="goal">${Array.from({ length: 10 }, (_, i) => `<option ${i + 1 === lob.goal ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
      <label class="switch"><input type="checkbox" class="man" ${lob.manual ? 'checked' : ''}><span>Tillad at styre sin bot selv med E</span></label>
      <button class="go" data-a="start" ${seats.length < 2 ? 'disabled' : ''}>Start kampen <kbd>J</kbd></button>${seats.length < 2 ? '<p class="wait">Der skal være mindst to bots.</p>' : ''}`
        : `<p class="wait">${esc(lob.people.find((c) => c.id === lob.host)?.name)} starter kampen. Banen er ${MAPS[lob.map].name}, og ${lob.goal === 1 ? 'første runde afgør det' : `den første med ${lob.goal} vundne runder vinder`}.${lob.manual ? ' Du må styre din bot selv med E.' : ''}</p>`
    }
    <button class="quiet" data-a="leave">Forlad serveren</button>`);
};
const showModel = () => {
  const s = mySeat()?.spec,
    k = s ? JSON.stringify(s) : '';
  if (k === modelOf) return;
  modelOf = k;
  model?.free();
  model = null;
  if (!s) return;
  model = makeBody(s);
  model.hand.add(gun('pistol'));
  if (s.move === 'hover') model.root.position.y = 0.15;
  stage.table.add(model.root);
};

// ---------------------------------------------------------------- kampen
let rows = [],
  tag = [];
const buildLive = () => {
  $('.feed', live).innerHTML = '';
  $('.log', live).innerHTML = '';
  tags.innerHTML = '';
  rows = show.bots.map((b) => {
    const n = el(`<li><button><i style="background:${b.spec.color}"></i><b>${esc(b.spec.name)}</b><small>${match.goal > 1 ? `${b.won} ${b.won === 1 ? 'runde' : 'runder'}` : esc(b.who)}</small><span></span><em></em></button></li>`, $('.list', live));
    n.onclick = () => follow(watch === b ? null : b);
    return n;
  });
  tag = show.bots.map((b) => el(`<div><q hidden></q><b>${esc(b.spec.name)}</b><span><i></i></span></div>`, tags));
};
const follow = (b) => {
  if (drive.on && b !== show.driver) return;
  watch = b;
  if (b) watched = b.key;
  if (b) stage.look({ dist: 17, pitch: 0.62 });
  else stage.look({ x: 0, y: 0, z: 0, dist: stage.whole(88), pitch: 0.95 });
};
// tilskuere bladrer mellem dem, der er tilbage
const step = (d) => {
  const L = show.bots.filter((b) => b.alive);
  if (L.length) follow(L[(L.indexOf(watch) + d + L.length + (watch || d > 0 ? 0 : 1)) % L.length]);
};
// scoreboardet: hold Tab nede. Det kommer også frem, når runden er slut
const drawScore = () => {
  board.hidden = !(tab || pinned);
  if (board.hidden) return;
  const many = match.goal > 1,
    L = [...show.bots].sort((a, b) => (a.alive ? 0 : a.place || 99) - (b.alive ? 0 : b.place || 99) || b.kills - a.kills || b.dealt - a.dealt);
  draw(
    board,
    `<h2>Scoreboard</h2><table><thead><tr><th>Bot</th><th>Drab</th><th>Skade</th>${many ? '<th>Runder</th>' : ''}<th>Point</th><th>Plads</th></tr></thead><tbody>${L.map(
      (b) =>
        `<tr class="${b.alive ? '' : 'out'}${b.owner === me ? ' own' : ''}"><td><i style="background:${b.spec.color}"></i><b>${esc(b.spec.name)}</b><small>${esc(b.who)}</small></td><td>${b.kills}</td><td>${b.dealt}</td>${many ? `<td>${b.won}</td>` : ''}<td>${lob?.seats.find((s) => s.key === b.key)?.points ?? 0}</td><td>${b.alive ? (up() === 1 ? 1 : 'I live') : b.place}</td></tr>`,
    ).join('')}</tbody></table>`,
  );
};
const up = () => show.bots.filter((b) => b.alive).length;
const P = new THREE.Vector3();
const drawLive = () => {
  const z = show.zone;
  drawScore();
  if (z) {
    const s = Math.ceil(z[7]),
      fall = (show.time || 0) < RULES.fallTime,
      h = `${match.goal > 1 ? `<small>Runde ${match.round}, først til ${match.goal}</small>` : ''}<b>${up()}</b> tilbage<span class="${z[6] ? 'hot' : ''}">${fall ? 'Botterne lander' : z[6] ? 'Stormen lukker sig sammen' : `Stormen rykker om ${s}`}</span>`;
    if (h !== drawLive.h) $('.top', live).innerHTML = drawLive.h = h;
  }
  const order = [...show.bots].sort((a, b) => (a.alive ? 0 : a.place || 99) - (b.alive ? 0 : b.place || 99) || b.kills - a.kills);
  for (const [i, b] of show.bots.entries()) {
    const r = rows[i];
    r.style.order = order.indexOf(b);
    r.className = `${b.alive ? '' : 'out'} ${watch === b ? 'on' : ''}`;
    r.style.setProperty('--hp', b.alive ? b.hp / RULES.hp : 0);
    $('span', r).textContent = b.alive ? b.hp : `Nr. ${b.place}`;
    $('em', r).textContent = b.kills ? `${b.kills} drab` : '';
    const t = tag[i];
    P.set(b.x, b.y + b.body.height + 0.55, b.z);
    const far = P.distanceTo(stage.cam.position);
    P.project(stage.cam);
    const on = b.alive && P.z < 1 && Math.abs(P.x) < 1.1 && Math.abs(P.y) < 1.1;
    t.hidden = !on;
    if (!on) continue;
    t.style.transform = `translate(${((P.x + 1) / 2) * innerWidth}px,${((1 - P.y) / 2) * innerHeight}px) translate(-50%,-100%) scale(${Math.max(0.72, Math.min(1.1, 26 / far))})`;
    t.style.setProperty('--hp', b.hp / RULES.hp);
    t.classList.toggle('own', b.owner === me);
    t.classList.toggle('camp', !!(b.flags & 16));
    if (b.quiet && performance.now() > b.quiet) {
      $('q', t).hidden = true;
      b.quiet = 0;
    }
  }
  const mine = show.bots.find((b) => b.owner === me),
    c = drive.on ? '' : `${watch ? `Følger ${esc(watch.spec.name)}. <button data-a="map">Vis hele banen</button>` : mine?.alive ? '<button data-a="own">Følg min bot</button>' : ''}${show.bots.length && !mine?.alive ? '<span>Du ser med. <kbd>←</kbd> <kbd>→</kbd> skifter bot</span>' : ''}${lob?.manual && mine?.alive ? '<span>Tryk <kbd>E</kbd> for at styre den selv</span>' : ''}<button data-a="score">Scoreboard <kbd>Tab</kbd></button>${boss() ? '<button data-a="stop">Afbryd kampen</button>' : ''}`;
  if (c !== drawLive.c) $('.cam-actions', live).innerHTML = drawLive.c = c;
};
// drabet på én linje: hvem, med hvad, hvem
const nameOf = (q) => `<b style="--c:${q.spec.color}">${esc(q.spec.name)}</b>`,
  line = (e) => `${show.bots[e.by] ? nameOf(show.bots[e.by]) : ''}${icon(e.w)}${nameOf(show.bots[e.b])}`;
const show = new Show(stage, {
    say: (b, s) => {
      const i = show.bots.indexOf(b);
      if (i < 0) return;
      const q = $('q', tag[i]);
      q.textContent = s;
      q.hidden = false;
      b.quiet = performance.now() + 2200;
    },
    die: (e) => {
      const b = show.bots[e.b],
        k = show.bots[e.by];
      // rød ramme, når det er din egen bot eller den, du følger
      const n = el(`<li class="${k && (k.owner === me || k === watch) ? 'yours' : ''}">${line(e)}</li>`, $('.feed', live));
      setTimeout(() => n.remove(), 7000);
      if (watch === b) setTimeout(() => watch === b && follow(k?.alive ? k : null), 1600);
    },
  });

// ---------------------------------------------------------------- forbindelsen
const net = new Net({
  list: drawHome,
  room: (m) => {
    me = m.you;
    notes = null;
    result = null;
    lob = null;
  },
  files: (m) => {
    files = m.L;
    if (lob) {
      drawLeft();
      drawRight();
    }
  },
  lobby: (m) => {
    const was = lob?.phase;
    lob = m;
    if (m.phase === 'lobby' || m.phase === 'over') {
      if (m.phase === 'over' && screen === 'live') return; // resultatet står først et øjeblik
      if (m.phase === 'lobby' && screen !== 'lobby') {
        show.clear();
        tags.innerHTML = '';
      }
      go('lobby');
      showModel();
      drawLeft();
      drawRight();
    } else if (m.phase === 'drop') {
      if (was !== 'drop') {
        show.clear();
        tags.innerHTML = '';
        go('drop');
        watched = null;
      }
      dropEnd = performance.now() + m.left * 1000;
      drawDrop();
    } else if (screen !== 'live') {
      // kom man ind mellem to runder, venter man på den næste
      if (screen === 'home') $('.top', live).innerHTML = drawLive.h = 'Næste runde starter om lidt';
      if (m.phase !== 'load' || screen === 'home') go('live');
    }
  },
  checked: (m) => {
    if (m.key.startsWith('p')) {
      notes = m;
      if (m.ok && !m.notes.length) say('Botten er klar');
      drawLeft();
    } else if (!m.ok) say(m.notes[0], true);
  },
  match: (m) => {
    show.driver = null;
    drive.take({ on: false });
    ends++;
    $('.winner', live)?.remove();
    $('.replay', live)?.remove();
    pinned = false;
    match = m;
    stage.setMap(m.map);
    go('live');
    $('.list', live).innerHTML = '';
    show.begin(m);
    logs = [];
    buildLive();
    // følger den samme som i sidste runde, ellers ens egen
    const mine = show.bots.find((b) => b.key === watched && b.alive) || show.bots.find((b) => b.owner === me && b.alive),
      n = ends;
    follow(null);
    if (mine) setTimeout(() => n === ends && !watch && screen === 'live' && mine.alive && follow(mine), 2600);
  },
  state: (m, at) => show.state(m, at),
  result: (m) => end(m),
  log: (m) => {
    logs.push(...m.L.map((t) => `${m.n}: ${t}`));
    logs = logs.slice(-40);
    const n = $('.log', live);
    n.innerHTML = logs
      .slice(-8)
      .map((t) => `<div>${esc(t)}</div>`)
      .join('');
  },
  me: (m) => drive.take(m),
  note: (m) => say(m.t),
  no: (m) => say(m.why, true),
  left: (why) => {
    show.clear();
    tags.innerHTML = '';
    lob = null;
    go('home');
    drawHome();
    if (why) say(why, true);
  },
});
const drive = new Drive(net, stage, ui);
drive.can = () => screen === 'live' && show.bots.some((b) => b.owner === me && b.alive);
drive.change = (on) => {
  const b = show.bots.find((b) => b.owner === me);
  show.driver = on ? b : null;
  document.body.classList.toggle('driving', on);
  if (on) {
    watch = b;
    stage.look({ pitch: 0.8, dist: 18 });
  } else if (b?.alive) follow(b);
};
// vinderen får scenen et øjeblik. Bagefter kommer næste runde, eller man er tilbage ved botterne
const end = ({ L, round, goal, won, last, champ }) => {
  const n = ++ends,
    here = () => n === ends && screen === 'live',
    first = L.filter((r) => r.place === 1),
    b = first.length === 1 ? show.bots[first[0].id] : null,
    c = show.bots[champ],
    many = goal > 1 || round > 1;
  if (last) result = !c ? 'Sidste kamp endte uafgjort.' : many ? `${c.spec.name} vandt sidste kamp med ${won[champ]} ${won[champ] === 1 ? 'vunden runde' : 'vundne runder'}.` : `${c.spec.name} vandt sidste kamp med ${L[0].kills} drab.`;
  const finish = () => {
    $('.replay', live)?.remove();
    if (!here()) return;
    pinned = true;
    const star = last ? c : b;
    if (star) {
      const w = watched;
      follow(star);
      watched = w;
    }
    show.bots.forEach((q, i) => (q.won = won[i]));
    if (goal > 1) rows.forEach((r, i) => ($('small', r).textContent = `${won[i]} ${won[i] === 1 ? 'runde' : 'runder'}`));
    const t = !star ? 'De sidste faldt samtidig' : last ? (many ? 'vinder kampen' : 'er den sidste, der står') : `vandt runde ${round}`;
    const w = el(`<div class="winner"><b>${star ? esc(star.spec.name) : 'Uafgjort'}</b><span>${t}${last ? '' : '. Næste runde starter om lidt'}</span></div>`, live);
    if (last)
      setTimeout(() => {
        w.remove();
        if (!here() || !lob || lob.phase === 'live') return;
        show.clear();
        tags.innerHTML = '';
        go('lobby');
        showModel();
        drawLeft();
        drawRight();
      }, 6000);
  };
  // først det sidste drab en gang til, og så vinderen
  setTimeout(() => {
    if (!here()) return;
    drive.take({ on: false });
    const r = show.replay(finish);
    if (!r) return finish();
    watch = show.bots[r.kill.by] || show.bots[r.kill.b];
    stage.look({ dist: 11, pitch: 0.45, ...(r.yaw === undefined ? {} : { yaw: r.yaw }) });
    el(`<div class="replay"><b>Sidste drab</b><span>${line(r.kill)}</span></div>`, live);
  }, 700);
};
const drawDrop = () => {
  const s = mySeat();
  drop.innerHTML = `<b class="sec"></b><p>${s ? (s.slot !== null ? 'Pladsen er valgt. Klik på en anden for at skifte.' : `Klik på den plads, hvor ${esc(s.spec.name)} skal lande.`) : 'Botterne gør sig klar til at lande.'}</p>${s ? '<small>De hvide er ledige. Klikker du ikke, får botten en af dem, der er tilbage.</small>' : ''}`;
  stage.setSpots(
    lob.slots.map(([x, z], i) => {
      const q = lob.seats.find((s) => s.slot === i);
      return { x, z, color: q?.spec.color, mine: !!q && q.owner === me };
    }),
  );
};

// ---------------------------------------------------------------- klik og filer
const who = $('.who', home);
who.value = keep.get('name', '');
who.oninput = () => keep.set('name', who.value);
const name = () => who.value.trim() || 'Gæst';
$('.make', home).onsubmit = (e) => {
  e.preventDefault();
  net.send({ k: 'make', name: $('.rn', home).value.trim() || `${name()}s server`, who: name() });
};
const input = el('<input type="file" accept=".js,text/javascript" hidden>', ui);
const useFile = async (f) => {
  if (!f) return;
  if (f.size > LIMITS.code) return say(`Filen må højst fylde ${LIMITS.code / 1024} KB`, true);
  net.send({ k: 'bot', code: await f.text() });
};
input.onchange = () => {
  void useFile(input.files[0]);
  input.value = '';
};
ui.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.join) net.send({ k: 'join', id: +b.dataset.join, who: name() });
  if (b.dataset.lose) net.send({ k: 'lose', key: b.dataset.lose });
  const a = b.dataset.a;
  if (a === 'file') input.click();
  else if (a === 'start') net.send({ k: 'start' });
  else if (a === 'stop') net.send({ k: 'lobby' });
  else if (a === 'score') pinned = !pinned;
  else if (a === 'map') follow(null);
  else if (a === 'own') follow(show.bots.find((q) => q.owner === me));
  else if (a === 'leave') {
    net.send({ k: 'leave' });
    net.room = null;
    lob = null;
    go('home');
  }
});
ui.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('.mine select') && t.value) net.send({ k: 'bot', file: t.value });
  else if (t.matches('.more') && t.value) net.send({ k: 'add', file: t.value });
  else if (t.matches('.man')) net.send({ k: 'manual', on: t.checked });
  else if (t.matches('.map')) net.send({ k: 'map', id: t.value });
  else if (t.matches('.goal')) net.send({ k: 'goal', n: +t.value });
});
addEventListener('keydown', (e) => {
  if (e.code !== 'Tab' || screen !== 'live') return;
  e.preventDefault();
  tab = true;
});
addEventListener('keyup', (e) => e.code === 'Tab' && (tab = false));
addEventListener('blur', () => (tab = false));
// J starter kampen, og pilene skifter mellem botterne, når man ser med
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input:not([type=checkbox]),textarea')) return;
  if (e.code === 'KeyM' && !mapMode.hidden) {
    mapMode.click();
  } else if (e.code === 'KeyJ' && screen === 'lobby') {
    e.preventDefault();
    net.send({ k: 'start' });
  } else if (screen === 'live' && !drive.on && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) step(e.code === 'ArrowRight' ? 1 : -1);
});
ui.addEventListener('pointerdown', (e) => {
  if (e.target.matches('select')) net.send({ k: 'files' });
});
let over = 0;
addEventListener('dragenter', (e) => {
  e.preventDefault();
  if (screen === 'lobby' && ++over) veil.classList.add('on');
});
addEventListener('dragleave', () => {
  if (over && !--over) veil.classList.remove('on');
});
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  over = 0;
  veil.classList.remove('on');
  if (screen === 'lobby') void useFile(e.dataTransfer.files[0]);
});
stage.onclick = (e) => {
  const p = stage.ground(e);
  if (screen === 'drop' && mySeat()) {
    const L = lob.slots.map(([x, z], i) => [Math.hypot(x - p.x, z - p.z), i]).sort((a, b) => a[0] - b[0])[0];
    if (L && L[0] < 6) net.send({ k: 'spot', i: L[1] });
  } else if (screen === 'live' && !drive.on) {
    const b = show.bots.filter((b) => b.alive).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
    if (b && Math.hypot(b.x - p.x, b.z - p.z) < 3.5) follow(b);
  }
};

// ---------------------------------------------------------------- hvert billede
let last = performance.now() / 1000;
const frame = () => {
  requestAnimationFrame(frame);
  const t = performance.now() / 1000,
    dt = Math.min(0.1, t - last);
  last = t;
  if (screen === 'live') {
    show.update(t, dt);
    if (watch?.alive) stage.look({ x: watch.x, y: Math.min(watch.y, 60) * 0.9 + 0.9, z: watch.z });
    if (drive.on && !show.driver?.alive) drive.take({ on: false });
    drive.tick(t, dt);
    drawLive();
  } else if (screen === 'lobby') model?.move(t, dt, 0.5 + 0.5 * Math.sin(t * 0.9));
  else if (screen === 'drop') {
    const s = Math.max(0, Math.ceil((dropEnd - performance.now()) / 1000));
    if ($('.sec', drop)) $('.sec', drop).textContent = s;
  }
  drop.hidden = screen !== 'drop';
  stage.draw(t, dt);
};
go('home');
drawHome();
frame();
if (import.meta.env.DEV) window.game = { stage, show, net, drive, follow };
