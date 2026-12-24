import * as THREE from 'three';

/* Hero scene: three stacked "layers of protection", each a living dot-matrix plate.
   Calm, matte, no bloom. If WebGL is unavailable the SVG emblem stays. */

const hero = document.querySelector('.hero');
const holder = document.querySelector('.emblem');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

if (hero && holder && !reduce && hasWebGL()) {
  start().catch((err) => { console.warn('WebGL hero disabled:', err); document.querySelector('.gl-canvas')?.remove(); hero.classList.remove('gl'); });
}

async function start() {
  try { await Promise.all([document.fonts.load('700 64px "Chakra Petch"'), document.fonts.load('600 30px "Inter"')]); } catch (e) {}

  const LINKS = [
    { href: 'https://myciso.avanzosolutions.in/', blank: true },
    { href: 'consultation.html' },
    { href: 'dpo.html' },
  ];

  /* ---------- renderer / scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.className = 'gl-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Three stacked layers of protection: MyCISO, Incident and Pryvie. Click a layer to open it.');
  hero.prepend(canvas);

  const BG = 0x060e1f;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 12);

  /* ---------- faint dust ---------- */
  const COUNT = matchMedia('(max-width: 860px)').matches ? 220 : 480;
  const dp = new Float32Array(COUNT * 3), ds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    dp[i * 3] = (Math.random() - 0.5) * 30; dp[i * 3 + 1] = (Math.random() - 0.5) * 16; dp[i * 3 + 2] = (Math.random() - 0.5) * 12 - 3; ds[i] = Math.random();
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dGeo.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
  const dMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime, uPx; varying float vA;
      void main(){
        vec3 p = position; p.y += sin(uTime * 0.1 + aSeed * 30.0) * 0.4; p.x += cos(uTime * 0.08 + aSeed * 20.0) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 + aSeed * 1.6) * uPx * (10.0 / -mv.z);
        vA = 0.12 + 0.2 * aSeed;
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.62, 0.74, 0.92, vA); }`,
  });
  scene.add(new THREE.Points(dGeo, dMat));

  /* ---------- layered plates ---------- */
  const stack = new THREE.Group(); scene.add(stack);
  stack.rotation.set(0.36, -0.42, 0);
  const content = new THREE.Group(); content.position.x = 0; stack.add(content);

  let labelHover = -1;
  const SIZE = 3.6, N = 30, GAP = 1.9;
  const defs = [
    { accent: 0x5fc4a4, css: '#5fc4a4', name: 'MyCISO', role: 'ENDPOINT PROTECTION', tag: '01' },
    { accent: 0x7fa6ef, css: '#7fa6ef', name: 'Incident', role: 'RESPONSE', tag: '02' },
    { accent: 0xa79bd8, css: '#a79bd8', name: 'Pryvie', role: 'DATA PROTECTION', tag: '03' },
  ];

  const gridPos = new Float32Array(N * N * 3);
  for (let i = 0, k = 0; i < N; i++) for (let j = 0; j < N; j++, k += 3) {
    gridPos[k] = (i / (N - 1) - 0.5) * SIZE; gridPos[k + 1] = 0; gridPos[k + 2] = (j / (N - 1) - 0.5) * SIZE;
  }
  const dotVert = /* glsl */`
    uniform float uTime, uPx, uHover; uniform vec2 uHit; varying float vA;
    void main(){
      vec3 p = position;
      float r = length(p.xz);
      p.y += sin(r * 1.7 - uTime * 0.8) * 0.05;
      float h = length(p.xz - uHit);
      p.y += exp(-h * h * 0.9) * sin(h * 5.0 - uTime * 3.5) * 0.16 * uHover;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = (2.0 + uHover * 0.8 + exp(-h * h * 0.9) * uHover * 1.6) * uPx * (11.0 / -mv.z);
      vA = (0.55 + uHover * 0.3) * (1.0 - smoothstep(1.2, 2.0, max(abs(p.x), abs(p.z))) * 0.5);
    }`;
  const dotFrag = /* glsl */`
    uniform vec3 uCol; uniform float uOpacity; varying float vA;
    void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uCol, vA * uOpacity); }`;

  const pieces = defs.map((d, i) => {
    const grp = new THREE.Group();
    const col = new THREE.Color(d.accent);

    const base = new THREE.Mesh(new THREE.PlaneGeometry(SIZE + 0.3, SIZE + 0.3).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: d.accent, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    base.userData.index = i;

    const border = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(SIZE + 0.3, SIZE + 0.3).rotateX(-Math.PI / 2)),
      new THREE.LineBasicMaterial({ color: d.accent, transparent: true, opacity: 0.55 }));

    const dMatP = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: dotVert, fragmentShader: dotFrag,
      uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uHover: { value: 0 }, uHit: { value: new THREE.Vector2(9, 9) }, uCol: { value: col.clone().lerp(new THREE.Color(0xffffff), 0.15) }, uOpacity: { value: 1 } },
    });
    const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(gridPos, 3)), dMatP);

        const link = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(SIZE / 2 + 0.2, 0, 0), new THREE.Vector3(SIZE / 2 + 0.75, 0, 0)]),
      new THREE.LineBasicMaterial({ color: d.accent, transparent: true, opacity: 0.6 }));

    grp.add(base, border, dots, link);
    const el = document.createElement('a');
    el.className = 'gl-label'; el.style.setProperty('--c', d.css); el.href = LINKS[i].href;
    if (LINKS[i].blank) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    el.innerHTML = '<i>' + d.tag + '</i><b>' + d.name + '</b><span>' + d.role + '</span>';
    el.addEventListener('pointerenter', () => { labelHover = i; }); el.addEventListener('pointerleave', () => { labelHover = -1; });
    hero.appendChild(el);
    content.add(grp);
    return { grp, base, border, mat: dMatP, el, link, anchor: new THREE.Vector3(SIZE / 2 + 0.45, 0, 0), hover: 0, hit: new THREE.Vector2(9, 9), y: (1 - i) * GAP, delay: 0.15 + i * 0.22 };
  });

  /* spine: a hairline through all layers with a slow "packet" travelling it */
  const top = GAP + 0.1;
  const spine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -top, 0), new THREE.Vector3(0, top, 0)]),
    new THREE.LineBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.28 }));
  content.add(spine);
  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdfe9ff }));
  content.add(packet);

  /* ---------- layout: place the object where the SVG placeholder sits ---------- */
  let W = 1, H = 1, baseScale = 1; const basePos = new THREE.Vector3();
  function layout() {
    const hr = hero.getBoundingClientRect();
    W = Math.max(1, hr.width); H = Math.max(1, hr.height);
    renderer.setSize(W, H, false);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const r = holder.getBoundingClientRect();
    const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    const cx = ((r.left + r.width / 2 - hr.left) / W) * 2 - 1, cy = -(((r.top + r.height / 2 - hr.top) / H) * 2 - 1);
    basePos.set(cx * vw / 2, cy * vh / 2, 0);
    baseScale = Math.min((r.height / H) * vh / 6.2, (r.width / W) * vw / 5.0) * 1.0;
  }
  new ResizeObserver(layout).observe(hero);
  new ResizeObserver(layout).observe(holder);
  layout();
  hero.classList.add('gl');
  document.fonts.ready.then(layout);

  /* ---------- input ---------- */
  const ndc = new THREE.Vector2(9, 9), mouse = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new THREE.Raycaster(), tmp = new THREE.Vector3();
  let hovered = -1;
  function setPointer(e) {
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1));
    mouse.x = ndc.x; mouse.y = ndc.y;
  }
  function pick() {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pieces.map((p) => p.base), false)[0];
    if (!hit) return -1;
    const i = hit.object.userData.index;
    tmp.copy(hit.point); pieces[i].grp.worldToLocal(tmp); pieces[i].hit.set(tmp.x, tmp.z);
    return i;
  }
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerleave', () => { ndc.set(9, 9); mouse.x = mouse.y = 0; });
  canvas.addEventListener('click', (e) => {
    setPointer(e);
    const i = pick(); if (i < 0) return;
    const l = LINKS[i];
    if (l.blank) window.open(l.href, '_blank', 'noopener,noreferrer'); else location.href = l.href;
  });

  /* ---------- loop ---------- */
  let visible = true, running = true, scrollP = 0, last = performance.now(); const t0 = last; let t = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });
  addEventListener('scroll', () => { scrollP = Math.min(1, Math.max(0, scrollY / Math.max(1, H))); }, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hero.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => hero.classList.add('gl'));

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const damp = (a, b, k, dt) => THREE.MathUtils.lerp(a, b, 1 - Math.exp(-k * dt));

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const sec = (now - t0) / 1000;

    mouse.sx = damp(mouse.sx, mouse.x, 3, dt); mouse.sy = damp(mouse.sy, mouse.y, 3, dt);
    const h = labelHover >= 0 ? labelHover : pick();
    if (h !== hovered) { hovered = h; canvas.style.cursor = h >= 0 ? 'pointer' : 'default'; }

    stack.position.copy(basePos); stack.position.y += Math.sin(t * 0.7) * 0.05 * baseScale;
    stack.scale.setScalar(baseScale);
    stack.rotation.x = damp(stack.rotation.x, 0.36 - mouse.sy * 0.1 + scrollP * 0.3, 4, dt);
    stack.rotation.y = damp(stack.rotation.y, -0.42 + mouse.sx * 0.2 + Math.sin(t * 0.25) * 0.07 + scrollP * 1.2, 4, dt);

    pieces.forEach((p, i) => {
      const k = easeOut(Math.min(1, Math.max(0, (sec - p.delay) / 1.3)));
      p.hover = damp(p.hover, hovered === i ? 1 : 0, 8, dt);
      p.grp.position.y = p.y * (0.4 + 0.6 * k) + p.hover * 0.22 + (1 - k) * -0.8;
      p.mat.uniforms.uTime.value = t; p.mat.uniforms.uHover.value = p.hover; p.mat.uniforms.uOpacity.value = k;
      p.mat.uniforms.uHit.value.lerp(p.hit, 0.35);
      p.base.material.opacity = (0.045 + p.hover * 0.09) * k;
      p.border.material.opacity = (0.5 + p.hover * 0.4) * k;
      p.link.material.opacity = 0.55 * k;
    });
    stack.updateMatrixWorld(true);
    pieces.forEach((p, i) => {
      tmp.copy(p.anchor); p.grp.localToWorld(tmp); tmp.project(camera);
      const w = p.el.offsetWidth || 190;
      const x = Math.min((tmp.x * 0.5 + 0.5) * W + 6, W - w - 12), y = (-tmp.y * 0.5 + 0.5) * H;
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 28).toFixed(1)}px)`;
      p.el.style.opacity = Math.min(1, Math.max(0, (sec - pieces[i].delay - 0.5) / 0.8));
      p.el.classList.toggle('on', hovered === i);
    });
    spine.material.opacity = 0.28 * easeOut(Math.min(1, sec / 1.5));
    packet.position.y = Math.sin(t * 0.8) * top;

    dMat.uniforms.uTime.value = t;
    camera.position.x = damp(camera.position.x, mouse.sx * 0.35, 2, dt);
    camera.position.y = damp(camera.position.y, mouse.sy * 0.2, 2, dt);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame((n) => { last = n; frame(n); });
}
