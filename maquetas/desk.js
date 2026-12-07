/* Escritorio 3D provisorio, armado por código.
   Cuando esté el modelo real (.glb exportado de Rhino/SolidWorks/Fusion) se reemplaza
   buildDesk() por un GLTFLoader y el resto (colores, cámaras, film, renders) sigue igual. */
(function () {
  const T = THREE;

  const COLORS = [
    { id: 'roble',     name: 'Roble natural', top: '#b07d4f', frame: '#1c1c1e', grain: true  },
    { id: 'tiza',      name: 'Blanco tiza',   top: '#ebe7df', frame: '#cfcac1', grain: false },
    { id: 'salvia',    name: 'Verde salvia',  top: '#8f9e88', frame: '#2a3128', grain: false },
    { id: 'terracota', name: 'Terracota',     top: '#c0654a', frame: '#33231d', grain: false },
    { id: 'petroleo',  name: 'Azul petróleo', top: '#2e5664', frame: '#14232a', grain: false },
    { id: 'nogal',     name: 'Nogal oscuro',  top: '#5e3f2b', frame: '#0f0f10', grain: true  },
  ];

  const VIEWS = {
    hero:   { yaw: 0.62,  pitch: 0.30, dist: 3.5, target: [0, 0.42, 0], fov: 30 },
    front:  { yaw: 0,     pitch: 0.06, dist: 3.7, target: [0, 0.43, 0], fov: 30 },
    side:   { yaw: 1.5708,pitch: 0.06, dist: 3.0, target: [0, 0.43, 0], fov: 30 },
    top:    { yaw: 0,     pitch: 1.50, dist: 3.9, target: [0, 0.45, 0], fov: 30 },
    back:   { yaw: 3.65,  pitch: 0.28, dist: 3.2, target: [0, 0.45, 0], fov: 30 },
    low:    { yaw: -0.55, pitch: 0.02, dist: 2.7, target: [0, 0.52, 0], fov: 34 },
    corner: { yaw: 0.85,  pitch: 0.38, dist: 0.95,target: [0.62, 0.72, 0.30], fov: 30 },
    drawer: { yaw: 0.22,  pitch: 0.10, dist: 1.15,target: [0.30, 0.66, 0.20], fov: 30 },
    leg:    { yaw: 1.25,  pitch: 0.04, dist: 1.45,target: [-0.60, 0.34, 0.0], fov: 30 },
    shelf:  { yaw: -0.45, pitch: 0.26, dist: 1.05,target: [-0.30, 0.82, -0.24], fov: 30 },
  };

  // Tomas del "video" promocional: [desde, hasta, segundos]
  const SHOTS = [
    [{ ...VIEWS.low, yaw: -1.1 }, { ...VIEWS.low, yaw: -0.2 }, 5],
    [{ ...VIEWS.corner, yaw: 0.5 }, { ...VIEWS.corner, yaw: 1.2, dist: 0.8 }, 4],
    [{ ...VIEWS.top, yaw: -0.3, dist: 4.4 }, { ...VIEWS.top, yaw: 0.3, dist: 3.6 }, 4.5],
    [{ ...VIEWS.leg, yaw: 1.6 }, { ...VIEWS.leg, yaw: 0.9, target: [-0.6, 0.5, 0] }, 4],
    [{ ...VIEWS.drawer, dist: 1.5 }, { ...VIEWS.drawer, dist: 0.9, yaw: 0.4 }, 4],
    [{ ...VIEWS.back }, { ...VIEWS.back, yaw: 2.6 }, 5],
    [{ ...VIEWS.shelf, yaw: -0.8 }, { ...VIEWS.shelf, yaw: -0.2 }, 4],
    [{ ...VIEWS.hero, dist: 5, pitch: 0.2 }, { ...VIEWS.hero, dist: 3.4 }, 5],
  ];

  let grainTex = null;
  function woodTexture() {
    if (grainTex) return grainTex;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * 256;
      g.strokeStyle = `rgba(60,40,20,${Math.random() * 0.07 + 0.02})`;
      g.lineWidth = Math.random() * 2.2 + 0.4;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 24) g.lineTo(x, y + Math.sin(x * 0.0045 + i) * 7 + Math.sin(x * 0.021 + i * 3) * 1.6);
      g.stroke();
    }
    grainTex = new T.CanvasTexture(c);
    grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping;
    grainTex.repeat.set(0.6, 0.6); grainTex.offset.set(0.5, 0.5);
    grainTex.encoding = T.sRGBEncoding;
    return grainTex;
  }

  function roundedPoly(pts, r) {
    const s = new T.Shape(), n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      const a = p1.clone().add(p0.clone().sub(p1).setLength(r));
      const b = p1.clone().add(p2.clone().sub(p1).setLength(r));
      if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
      s.quadraticCurveTo(p1.x, p1.y, b.x, b.y);
    }
    s.closePath();
    return s;
  }
  const V2 = (x, y) => new T.Vector2(x, y);
  const rect = (w, d) => [V2(-w / 2, -d / 2), V2(w / 2, -d / 2), V2(w / 2, d / 2), V2(-w / 2, d / 2)];

  function slab(w, d, t, r, mat) {
    const bev = Math.min(0.004, t / 4);
    const g = new T.ExtrudeGeometry(roundedPoly(rect(w - 2 * bev, d - 2 * bev), r), {
      depth: t - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10,
    });
    g.rotateX(-Math.PI / 2); g.translate(0, bev, 0);
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
    return m;
  }

  function buildDesk() {
    const mats = {
      top:    new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0 }),
      frame:  new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.55 }),
      drawer: new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0 }),
    };
    const g = new T.Group();
    const lines = new T.Group();
    const lineMat = new T.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0 });
    const addEdges = (mesh) => {
      const e = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 20), lineMat);
      e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); lines.add(e);
    };

    // Tapa 1400 x 700 x 28 mm
    const top = slab(1.4, 0.7, 0.028, 0.04, mats.top); top.position.y = 0.72; g.add(top); addEdges(top);

    // Patas: aro trapezoidal de caño Ø28
    const leg = roundedPoly([V2(-0.33, 0.014), V2(0.33, 0.014), V2(0.27, 0.706), V2(-0.27, 0.706)], 0.055);
    const pts = leg.getSpacedPoints(180).map((v) => new T.Vector3(0, v.y, v.x));
    const curve = new T.CatmullRomCurve3(pts, true, 'centripetal');
    for (const sx of [-0.6, 0.6]) {
      const m = new T.Mesh(new T.TubeGeometry(curve, 240, 0.014, 14, true), mats.frame);
      m.position.x = sx; m.castShadow = true; g.add(m);
      const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), lineMat); l.position.x = sx; lines.add(l);
    }
    // Travesaño trasero
    const bar = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.2, 16), mats.frame);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.40, -0.29); bar.castShadow = true; g.add(bar);
    lines.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-0.6, 0.4, -0.29), new T.Vector3(0.6, 0.4, -0.29)]), lineMat));

    // Cajón colgante
    const dr = slab(0.44, 0.48, 0.085, 0.012, mats.drawer); dr.position.set(0.30, 0.635, 0.02); g.add(dr); addEdges(dr);
    const handle = new T.Mesh(new T.BoxGeometry(0.16, 0.008, 0.006), mats.frame);
    handle.position.set(0.30, 0.69, 0.262); g.add(handle);

    // Estante elevado trasero
    for (const sx of [-0.5, 0.5]) {
      const b = slab(0.03, 0.2, 0.1, 0.006, mats.frame); b.position.set(sx, 0.748, -0.24); g.add(b); addEdges(b);
    }
    const sh = slab(1.16, 0.22, 0.018, 0.02, mats.top); sh.position.set(0, 0.848, -0.24); g.add(sh); addEdges(sh);

    return { group: g, lines, lineMat, mats };
  }

  function lerpView(a, b, t) {
    const L = (x, y) => x + (y - x) * t;
    return {
      yaw: L(a.yaw, b.yaw), pitch: L(a.pitch, b.pitch), dist: L(a.dist, b.dist), fov: L(a.fov || 30, b.fov || 30),
      target: [0, 1, 2].map((i) => L(a.target[i], b.target[i])),
    };
  }
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function create(canvas, opts = {}) {
    const o = Object.assign({ drag: false, autoRotate: 0, shadow: 0.2, view: 'hero', color: 0, still: false, lineColor: 0x1a1a1a }, opts);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: o.still });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, 0.05, 50);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8580, 0.42));
    const key = new T.DirectionalLight(0xffffff, 1.15);
    key.position.set(2.2, 4.2, 2.6); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 12 });
    key.shadow.bias = -0.0004; key.shadow.radius = 5;
    scene.add(key);
    const fill = new T.DirectionalLight(0xfff4ea, 0.45); fill.position.set(-3, 2, 1); scene.add(fill);
    const rim = new T.DirectionalLight(0xffffff, 0.6); rim.position.set(-0.5, 2.5, -3.5); scene.add(rim);

    const ground = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: o.shadow }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    const desk = buildDesk();
    desk.lineMat.color.set(o.lineColor);
    scene.add(desk.group, desk.lines);

    // Color
    const target = { top: new T.Color(), frame: new T.Color(), drawer: new T.Color() };
    let colorIdx = -1;
    function setColor(i, instant) {
      colorIdx = ((i % COLORS.length) + COLORS.length) % COLORS.length;
      const c = COLORS[colorIdx];
      target.top.set(c.top); target.frame.set(c.frame);
      target.drawer.set(c.top).lerp(new T.Color(c.frame), 0.12);
      const map = c.grain ? woodTexture() : null;
      for (const k of ['top', 'drawer']) {
        if (desk.mats[k].map !== map) { desk.mats[k].map = map; desk.mats[k].needsUpdate = true; }
      }
      if (instant) for (const k in target) desk.mats[k].color.copy(target[k]);
    }
    setColor(o.color, true);

    // Modo plano (líneas) 0 = sólido, 1 = solo líneas
    let blue = 0;
    function setBlueprint(t) {
      blue = Math.max(0, Math.min(1, t));
      desk.lineMat.opacity = blue;
      for (const k in desk.mats) {
        const m = desk.mats[k];
        m.transparent = blue > 0.001; m.opacity = 1 - blue; m.depthWrite = blue < 0.5;
      }
      ground.material.opacity = o.shadow * (1 - blue);
    }

    // Cámara
    const base = typeof o.view === 'string' ? VIEWS[o.view] : o.view;
    const goal = { ...base, target: [...base.target] };
    const cur = { ...goal, target: [...goal.target] };
    const user = { yaw: 0, pitch: 0 };
    let spin = 0;
    function placeCamera(v) {
      const p = Math.max(-0.1, Math.min(1.52, v.pitch + user.pitch));
      const y = v.yaw + user.yaw + spin;
      const [tx, ty, tz] = v.target;
      // En pantallas verticales (celular) la cámara se aleja para que entre el escritorio completo
      const d = v.dist * Math.pow(Math.max(1, 1.35 / camera.aspect), 0.8);
      camera.position.set(tx + d * Math.cos(p) * Math.sin(y), ty + d * Math.sin(p), tz + d * Math.cos(p) * Math.cos(y));
      camera.lookAt(tx, ty, tz);
      if (camera.fov !== v.fov) { camera.fov = v.fov || 30; camera.updateProjectionMatrix(); }
    }
    function view(v, instant) {
      const nv = typeof v === 'string' ? VIEWS[v] : { ...cur, ...v };
      Object.assign(goal, nv, { target: [...(nv.target || cur.target)] });
      if (instant) Object.assign(cur, goal, { target: [...goal.target] });
    }

    // Arrastre para girar
    if (o.drag) {
      let down = null;
      canvas.style.touchAction = 'pan-y';
      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: user.yaw, pitch: user.pitch }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
      canvas.addEventListener('pointermove', (e) => {
        if (!down) return;
        user.yaw = down.yaw - (e.clientX - down.x) * 0.008;
        user.pitch = Math.max(-0.35, Math.min(1.2, down.pitch + (e.clientY - down.y) * 0.005));
      });
      const up = () => { down = null; canvas.style.cursor = 'grab'; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    }

    // Film
    let film = null;
    function play(onCut, shots = SHOTS) { film = { shots, i: 0, t0: performance.now(), onCut }; onCut && onCut(0); }
    function stop() { film = null; }

    // Tamaño y visibilidad
    let visible = true;
    function resize() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 200;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    if (!o.still) {
      new ResizeObserver(resize).observe(canvas);
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);
    }
    resize();

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const k = 1 - Math.pow(0.0015, dt);
      for (const key in target) desk.mats[key].color.lerp(target[key], k);
      if (film) {
        let s = film.shots[film.i], t = (now - film.t0) / 1000 / s[2];
        if (t >= 1) {
          film.i = (film.i + 1) % film.shots.length; film.t0 = now; t = 0; s = film.shots[film.i];
          film.onCut && film.onCut(film.i);
        }
        placeCamera(lerpView(s[0], s[1], ease(t)));
      } else {
        spin += o.autoRotate * dt;
        const kc = 1 - Math.pow(0.004, dt);
        const n = lerpView(cur, goal, kc); Object.assign(cur, n);
        placeCamera(cur);
      }
      renderer.render(scene, camera);
    }
    function loop(now) { if (visible) frame(now); requestAnimationFrame(loop); }
    if (!o.still) requestAnimationFrame(loop);
    placeCamera(cur);

    return {
      COLORS, VIEWS, renderer, scene, camera,
      setColor, view, setBlueprint, play, stop,
      setYaw(y) { goal.yaw = y; }, setPitch(p) { goal.pitch = p; }, setDist(d) { goal.dist = d; },
      setAutoRotate(v) { o.autoRotate = v; },
      get color() { return colorIdx; },
      _still(v, c, w, h, bg) {
        setColor(c, true); view(v, true); renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        renderer.setClearColor(bg || 0x000000, bg ? 1 : 0);
        placeCamera(cur); renderer.render(scene, camera);
        return canvas.toDataURL(bg ? 'image/jpeg' : 'image/png', 0.9);
      },
    };
  }

  // Renders estáticos (para galería / "fotos" provisorias)
  let studio = null;
  function still(view, color = 0, w = 900, h = 640, bg = null) {
    if (!studio) studio = create(document.createElement('canvas'), { still: true, shadow: 0.28 });
    return studio._still(view, color, w, h, bg);
  }

  window.Desk = { create, still, COLORS, VIEWS, SHOTS };
})();
