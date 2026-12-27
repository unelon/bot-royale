// Scenen: lys, bane, storm og kamera.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeMap } from '../sim/map.js';
import { buildCage } from './cage.js';
const SEA = '#0f5266',
  mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }),
  ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    this.map = makeMap();
    this.cam = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
    const pm = new THREE.PMREMGenerator(r);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.darkMap = false;
    this.arena = this.makeArena();
    this.shop = this.makeShop();
    this.scene = this.arena;
    this.view = { x: 0, y: 0, z: 0, yaw: 0.7, pitch: 0.75, dist: 80 };
    this.goal = { ...this.view };
    this.idle = true;
    this.lock = false;
    this.orbit = false; // man styrer sin bot og må dreje kameraet om den
    this.drag(canvas);
    const fit = () => {
      r.setSize(innerWidth, innerHeight);
      this.cam.aspect = innerWidth / innerHeight;
      this.cam.updateProjectionMatrix();
    };
    addEventListener('resize', fit);
    fit();
  }
  light(s, size) {
    s.background = new THREE.Color(SEA);
    s.environment = this.env;
    s.environmentIntensity = 0.45;
    s.add(new THREE.HemisphereLight('#dff4ff', '#2b6b78', 1.1));
    const sun = new THREE.DirectionalLight('#fff0d2', 2.9);
    sun.position.set(size * 0.6, size * 1.1, size * 0.45);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera;
    c.left = c.bottom = -size;
    c.right = c.top = size;
    c.far = size * 3;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    s.add(sun);
    return sun;
  }
  // skifter bane. Lys, storm og markør er de samme på dem alle
  setMap(id) {
    if (this.map.id === id) return;
    this.map = makeMap(id);
    this.ground3d.removeFromParent();
    this.ground3d.traverse((o) => o.geometry?.dispose());
    this.arena.add((this.ground3d = this.makeGround()));
  }
  // Skift kun banens egne farver. Lys, kamera og botternes materialer bevares.
  setDarkMap(dark) {
    this.darkMap = dark;
    this.arena.background.set(dark ? '#081422' : SEA);
    for (const [color, day, night] of this.mapColors) color.set(dark ? night : day);
  }
  // så langt væk skal kameraet være for at vise hele banen
  whole(d) {
    return (d * this.map.far) / 42;
  }
  // låget på et lukket bur: 0 er åbent, 1 er lukket
  lid(k) {
    this.ground3d.userData.lid?.(Math.max(0, Math.min(1, k)));
  }
  makeGround() {
    this.mapColors = [];
    const surface = (day, night, options) => {
      const m = mat(this.darkMap ? night : day, options);
      this.mapColors.push([m.color, day, night]);
      return m;
    };
    const s = new THREE.Group(),
      { R, far, sides, boxes } = this.map,
      add = (g, m, y = 0) => {
        const q = new THREE.Mesh(g, m);
        q.position.y = y;
        q.receiveShadow = true;
        s.add(q);
        return q;
      };
    const shade = this.sun.shadow.camera;
    shade.left = shade.bottom = -(far + 6);
    shade.right = shade.top = far + 6;
    shade.updateProjectionMatrix();
    if (sides) s.add((s.userData.cage = buildCage(this.map, surface)));
    else {
    // pladen
    add(new THREE.CylinderGeometry(R + 0.5, R - 1.5, 3, 96), surface('#d3e3dd', '#203547'), -1.5);
    add(new THREE.CylinderGeometry(R + 0.9, R + 0.9, 0.7, 96, 1, true), surface('#ffc61a', '#b37821', { side: THREE.DoubleSide }), -0.5);
    // buret: tremmer hele vejen rundt og en ring i toppen
    const steel = surface('#8fb0b8', '#527b94', { roughness: 0.35, metalness: 0.6 }),
      n = 96,
      bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 6, 8), steel, n),
      at = new THREE.Matrix4();
    for (let i = 0; i < n; i++) bars.setMatrixAt(i, at.makeTranslation(Math.cos((i / n) * Math.PI * 2) * (R + 0.2), 3, Math.sin((i / n) * Math.PI * 2) * (R + 0.2)));
    bars.castShadow = true;
    s.add(bars);
    for (const y of [3, 6]) add(new THREE.TorusGeometry(R + 0.2, y === 6 ? 0.2 : 0.1, 8, 128).rotateX(Math.PI / 2), y === 6 ? surface('#ffc61a', '#f4b241') : steel, y);
    // malede streger, så man kan se afstand og retning
    const paint = surface('#b4cdc6', '#39576b', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const r of [10, 20, 30]) add(new THREE.RingGeometry(r - 0.12, r + 0.12, 96).rotateX(-Math.PI / 2), paint, 0.01);
    add(new THREE.RingGeometry(R - 1.1, R - 0.5, 96).rotateX(-Math.PI / 2), surface('#ffffff', '#72a9bd', { polygonOffset: true, polygonOffsetFactor: -2 }), 0.01);
    for (let i = 0; i < 4; i++) add(new THREE.PlaneGeometry(0.24, R - 11.5).rotateX(-Math.PI / 2).translate(0, 0, 10 + (R - 11.5) / 2).rotateY((i * Math.PI) / 2 + Math.PI / 4), paint, 0.01);
    }
    s.userData.lid = s.userData.cage?.userData.lid;
    const wall = surface('#23758a', '#16495c', { roughness: 0.55 }),
      cap = surface('#f2f6f5', '#669aaf'),
      crate = surface('#ffc61a', '#d99932', { roughness: 0.5 }),
      lid = surface('#e0a800', '#ad691b');
    for (const b of boxes) {
      const g = new THREE.Mesh(new RoundedBoxGeometry(b.w, b.h, b.d, 2, 0.08), b.low ? crate : wall);
      g.position.set(b.x, b.h / 2, b.z);
      g.castShadow = g.receiveShadow = true;
      s.add(g);
      const t = new THREE.Mesh(new RoundedBoxGeometry(b.w + (b.low ? -0.3 : 0.12), 0.14, b.d + (b.low ? -0.3 : 0.12), 2, 0.05), b.low ? lid : cap);
      t.position.set(b.x, b.h, b.z);
      t.castShadow = t.receiveShadow = true;
      s.add(t);
    }
    const floor = add(new THREE.CircleGeometry(far + 0.4, sides || 96).rotateZ(sides ? Math.PI / sides : 0).rotateX(-Math.PI / 2), this.storm.floor, 0.03);
    floor.renderOrder = 1;
    floor.receiveShadow = false;
    return s;
  }
  makeArena() {
    const s = new THREE.Scene(),
      R = this.map.R;
    this.sun = this.light(s, 58);
    s.fog = new THREE.Fog(SEA, 130, 260);
    // stormen: violet uden for ringen og en væg af lys
    this.storm = {
      floor: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new THREE.Vector3(0, 0, R + 4) }, n: { value: new THREE.Vector3(0, 0, 0) }, t: { value: 0 } },
        vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `varying vec2 p;uniform vec3 c,n;uniform float t;
          void main(){float d=length(p-c.xy)-c.z;float a=smoothstep(0.,.25,d)*(.46+.1*sin((p.x+p.y)*1.1+t*1.6));
          vec3 col=vec3(.36,.13,.86);float e=length(p-n.xy)-n.z;float ring=1.-smoothstep(.1,.22,abs(e));
          float dash=step(.45,fract(atan(p.y-n.y,p.x-n.x)*max(n.z,1.)*.32));
          float w=ring*dash*step(.3,n.z)*step(d,0.);gl_FragColor=vec4(mix(col,vec3(1.),w),max(a,w*.95));
          #include <colorspace_fragment>
          }`,
      }),
      wall: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { t: { value: 0 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform float t;void main(){float s=.5+.5*sin(u.x*250.+sin(u.y*7.+t)*2.+t*1.4);
          float a=pow(1.-u.y,2.2)*(.38+.3*s);gl_FragColor=vec4(mix(vec3(.45,.18,.95),vec3(.85,.6,1.),pow(1.-u.y,7.)),a);
          #include <colorspace_fragment>
          }`,
      }),
    };
    s.add((this.ground3d = this.makeGround()));
    this.stormWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 7, 128, 1, true), this.storm.wall);
    this.stormWall.position.y = 3.5;
    s.add(this.stormWall);
    this.stormWall.renderOrder = 5;
    this.setZone(null);
    this.spots = new THREE.Group(); // landingspladserne
    s.add(this.spots);
    return s;
  }
  // landingspladserne: hvid er ledig, farvet er taget, og din egen har en ekstra ring
  setSpots(L) {
    for (const m of this.spots.children) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.spots.clear();
    for (const { x, z, color, mine } of L) {
      const c = new THREE.MeshBasicMaterial({ color: color || '#ffffff', polygonOffset: true, polygonOffsetFactor: -4 }),
        add = (g, m) => {
          const q = new THREE.Mesh(g.rotateX(-Math.PI / 2), m);
          q.position.set(x, 0.08, z);
          this.spots.add(q);
        };
      add(color ? new THREE.CircleGeometry(2, 40) : new THREE.RingGeometry(1.4, 2, 40), c);
      if (mine) add(new THREE.RingGeometry(2.5, 3.1, 48), new THREE.MeshBasicMaterial({ color: '#e5383b' }));
    }
  }
  // drejeskiven, hvor man ser sin bot før kampen
  makeShop() {
    const s = new THREE.Scene();
    this.light(s, 7);
    const t = (this.table = new THREE.Group()),
      a = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 0.24, 72), mat('#d3e3dd')),
      b = new THREE.Mesh(new THREE.CylinderGeometry(1.86, 1.86, 0.1, 72), mat('#ffc61a')),
      f = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 0.1, 64), mat(SEA, { roughness: 1 }));
    a.position.y = -0.12;
    b.position.y = -0.27;
    f.position.y = -0.37;
    for (const m of [a, b, f]) m.receiveShadow = true;
    for (let i = 0; i < 24; i++) {
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, i % 6 ? 0.1 : 0.24), mat('#6f9490'));
      q.position.set(0, 0.003, 1.62 - (i % 6 ? 0.05 : 0.12));
      const p = new THREE.Group();
      p.rotation.y = (i / 24) * Math.PI * 2;
      p.add(q);
      t.add(p);
    }
    t.add(a);
    s.add(t, b, f);
    s.fog = new THREE.Fog(SEA, 9, 26);
    return s;
  }
  setZone(z) {
    const u = this.storm.floor.uniforms,
      w = this.stormWall;
    if (!z) {
      u.c.value.set(0, 0, 999);
      u.n.value.set(0, 0, 0);
      w.visible = false;
      return;
    }
    u.c.value.set(z[0], z[1], z[2]);
    u.n.value.set(z[3], z[4], z[5]);
    w.visible = z[2] > 0.05;
    w.position.x = z[0];
    w.position.z = z[1];
    w.scale.set(Math.max(0.05, z[2]), 1, Math.max(0.05, z[2]));
  }
  drag(el) {
    let on = null;
    el.addEventListener('pointerdown', (e) => {
      on = { x: e.clientX, y: e.clientY, far: 0 };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!on) return;
      const dx = e.clientX - on.x,
        dy = e.clientY - on.y;
      on.far += Math.abs(dx) + Math.abs(dy);
      on.x = e.clientX;
      on.y = e.clientY;
      if (this.lock || on.far < 5) return;
      this.idle = false;
      this.goal.yaw -= dx * 0.006;
      this.goal.pitch = Math.max(this.scene === this.shop ? 0.02 : 0.15, Math.min(1.5, this.goal.pitch + dy * 0.005));
    });
    el.addEventListener('pointerup', (e) => {
      if (on && on.far < 6) this.onclick?.(e);
      on = null;
    });
    el.addEventListener('pointercancel', () => (on = null));
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (!this.lock || this.orbit) this.goal.dist = Math.max(this.orbit ? 5 : 3, Math.min(this.orbit ? 45 : 140, this.goal.dist * Math.exp(e.deltaY * 0.001)));
      },
      { passive: false },
    );
  }
  // drejer kameraet om det, det ser på
  turn(yaw, pitch) {
    this.goal.yaw += yaw;
    this.goal.pitch = Math.max(0.2, Math.min(1.5, this.goal.pitch + pitch));
  }
  look(o, now) {
    Object.assign(this.goal, o);
    if (now) Object.assign(this.view, this.goal);
  }
  // hvor på banen peger musen?
  ground(e) {
    const p = new THREE.Vector3((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0.5).unproject(this.cam).sub(this.cam.position),
      far = 120 / (Math.hypot(p.x, p.z) || 1e-6),
      k = p.y < 0 ? Math.min(far, -this.cam.position.y / p.y) : far; // peger man over horisonten, gælder retningen
    return { x: this.cam.position.x + p.x * k, z: this.cam.position.z + p.z * k };
  }
  draw(t, dt) {
    const v = this.view,
      g = this.goal;
    if (this.idle && !this.lock) g.yaw += dt * (this.scene === this.shop ? 0.35 : 0.05);
    for (const k of ['x', 'y', 'z', 'dist', 'pitch', 'yaw']) v[k] = ease(v[k], g[k], k === 'yaw' || k === 'pitch' ? 9 : 5, dt);
    const c = Math.cos(v.pitch);
    this.cam.position.set(v.x + Math.sin(v.yaw) * c * v.dist, Math.max(0.3, v.y + Math.sin(v.pitch) * v.dist), v.z + Math.cos(v.yaw) * c * v.dist);
    this.cam.lookAt(v.x, v.y, v.z);
    this.ground3d.userData.cage?.userData.away(v.dist);
    this.storm.floor.uniforms.t.value = this.storm.wall.uniforms.t.value = t;
    // panelerne dækker lidt af siden, så midten flyttes
    this.cam.setViewOffset(innerWidth, innerHeight, this.shift || 0, 0, innerWidth, innerHeight);
    this.r.render(this.scene, this.cam);
  }
}
