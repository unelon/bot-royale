// Det lukkede fight cage: ottekantet måtte, hegn hele vejen rundt og et låg, der smækker i, når alle er landet.
import * as THREE from 'three';
export const HIGH = 6.5;
const TURN = Math.PI / 8,
  FLAT = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };

// trådhegn, tegnet med en formel. På afstand flyder trådene sammen til en let tone i stedet for at flimre
const mesh = (color, size, strength) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: size }, k: { value: strength } },
    vertexShader: 'attribute vec2 m;varying vec2 p;varying float far;void main(){p=m;vec4 v=modelViewMatrix*vec4(position,1.);far=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `varying vec2 p;varying float far;uniform vec3 c;uniform float s,k;
      float wire(float v){float w=fwidth(v),d=abs(fract(v)-.5);float t=.06;return mix(1.-smoothstep(t,t+w,d),t*2.,smoothstep(.35,.9,w));}
      void main(){vec2 q=vec2(p.x+p.y,p.x-p.y)/s;gl_FragColor=vec4(c,max(wire(q.x),wire(q.y))*k*smoothstep(4.,16.,far));
      #include <colorspace_fragment>
      }`,
  });
// en flade med mål i meter, så maskerne er lige store overalt
const sheet = (points, faces, meters) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  g.setAttribute('m', new THREE.Float32BufferAttribute(meters.flat(), 2));
  g.setIndex(faces);
  return g;
};

export function buildCage(map, surface) {
  const g = new THREE.Group(),
    { R, far } = map,
    half = R * Math.tan(TURN),
    add = (geo, m, y = 0, to = g) => {
      const q = new THREE.Mesh(geo, m);
      q.position.y = y;
      q.receiveShadow = true;
      to.add(q);
      return q;
    },
    ring = (a, b, m, y = 0.012) => add(new THREE.RingGeometry(a, b, 8, 1).rotateZ(TURN).rotateX(-Math.PI / 2), m, y);
  // måtten og kanten
  add(new THREE.CylinderGeometry(far + 0.5, far - 1.5, 3, 8).rotateY(TURN), surface('#e9e4d6', '#292e41', { roughness: 0.9 }), -1.5);
  add(new THREE.CylinderGeometry(far + 1, far + 1, 0.8, 8, 1, true).rotateY(TURN), surface('#d92f36', '#912e44', { side: THREE.DoubleSide }), -0.45);
  const red = surface('#d92f36', '#eb5560', FLAT),
    line = surface('#cfc7b2', '#4b536b', FLAT);
  ring(far - 1.9, far - 0.5, red);
  for (const r of [20, 32]) ring(r - 0.14, r + 0.14, line);
  add(new THREE.RingGeometry(7.2, 8, 64).rotateX(-Math.PI / 2), red, 0.012);
  add(new THREE.CircleGeometry(2.2, 8).rotateZ(TURN).rotateX(-Math.PI / 2), surface('#0a3442', '#698aa2', FLAT), 0.012);

  const steel = surface('#5d7883', '#51677e', { roughness: 0.35, metalness: 0.7 }),
    pads = [surface('#d92f36', '#db4958', { roughness: 0.45 }), surface('#0a3442', '#244463', { roughness: 0.45 })],
    fence = mesh('#c9dde2', 0.9, 0.75),
    roof = mesh('#c9dde2', 2.4, 0.5),
    beam = surface('#5d7883', '#51677e', { roughness: 0.35, metalness: 0.7, transparent: true }),
    lids = [];
  for (let i = 0; i < 8; i++) {
    const side = new THREE.Group();
    side.rotation.y = (i * Math.PI) / 4;
    g.add(side);
    const L = half + 0.2,
      at = R + 0.2;
    add(sheet([[at, 0, -L], [at, 0, L], [at, HIGH, L], [at, HIGH, -L]], [0, 1, 2, 0, 2, 3], [[0, 0], [2 * L, 0], [2 * L, HIGH], [0, HIGH]]), fence, 0, side).renderOrder = 3;
    // polstret kant i top og bund, og en polstret stolpe i hvert hjørne
    for (const [y, r, m] of [[HIGH, 0.24, pads[0]], [0.25, 0.2, pads[1]]]) {
      const bar = add(new THREE.CapsuleGeometry(r, 2 * L, 4, 12).rotateX(Math.PI / 2), m, y, side);
      bar.position.x = at;
      bar.castShadow = true;
    }
    for (const z of [-L / 3, L / 3]) {
      const pole = add(new THREE.CylinderGeometry(0.09, 0.09, HIGH, 8), steel, HIGH / 2, side);
      pole.position.set(at + 0.12, HIGH / 2, z);
      pole.castShadow = true;
    }
    const post = add(new THREE.CapsuleGeometry(0.5, HIGH - 0.6, 6, 16), pads[i % 2], HIGH / 2, side);
    post.position.set(at, HIGH / 2, L);
    post.castShadow = true;
    // låget er otte trekanter, der er hængslet på kanten
    const lid = new THREE.Group();
    lid.position.set(at, HIGH, 0);
    side.add(lid);
    add(sheet([[0, 0, -L], [0, 0, L], [-at, 0, 0]], [0, 1, 2], [[0, -L], [0, L], [at, 0]]), roof, 0, lid).renderOrder = 4;
    const rib = add(new THREE.CylinderGeometry(0.07, 0.07, at, 6).rotateZ(Math.PI / 2), beam, 0, lid);
    rib.position.x = -at / 2;
    lids.push(lid);
  }
  // k: 0 er åbent, 1 er lukket
  g.userData.lid = (k) => {
    const e = k * k * (3 - 2 * k);
    for (const l of lids) l.rotation.z = -(1 - e) * 1.9;
  };
  g.userData.lid(1);
  // følger kameraet en bot tæt på, bliver låget næsten gennemsigtigt, så man kan se kampen
  g.userData.away = (dist) => {
    const k = Math.max(0, Math.min(1, (dist - 25) / 40));
    roof.uniforms.k.value = 0.1 + 0.4 * k;
    beam.opacity = k;
    beam.visible = k > 0.02;
  };
  return g;
}
