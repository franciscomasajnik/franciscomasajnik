/* Visor 3D de DEKA: carga los modelos .glb (carpeta models/), pinta la estructura
   del color elegido, maneja cámaras, arrastre para girar y el "video" de tomas. */
(function () {
  const T = THREE;
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/deka3d\.js.*$/, '');

  // Material de Rhino -> rol en la web
  function roleOf(name) {
    if (/^(azul metal|Metal rojo|Metal naranja|plastico azul)$/.test(name)) return 'frame';
    if (name === 'madera') return 'wood';
    if (name === 'Plastic negro' || name === 'Custom' || name === 'Metal black') return 'mat';
    if (name === 'Metal clarito') return 'steel';
    if (name === 'Plastic') return 'shade';
    if (name === 'Emission') return 'light';
    return 'dark';
  }

  const cache = {};
  function load(file) {
    if (!cache[file]) {
      cache[file] = new Promise((res, rej) => {
        new T.GLTFLoader().load(BASE + 'models/' + file, (g) => {
          g.scene.traverse((o) => { if (o.isMesh) { o.userData.role = roleOf(o.material.name); boxUV(o.geometry); } });
          res(g.scene);
        }, undefined, rej);
      });
    }
    return cache[file];
  }

  // UV por proyección de caja (los modelos vienen sin UV): permite aplicar texturas
  function boxUV(geo) {
    if (geo.attributes.uv) return;
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= az) { uv[2 * i] = x; uv[2 * i + 1] = z; }
      else if (ax >= az) { uv[2 * i] = z; uv[2 * i + 1] = y; }
      else { uv[2 * i] = x; uv[2 * i + 1] = y; }
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  }

  // Texturas procedurales (sin archivos extra): veta de multilaminado, pintura en polvo y plancha de corte
  let TEX = null;
  function textures() {
    if (TEX) return TEX;
    const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // multilaminado claro (maple/abedul) con veta muy suave, como en los renders
    const wood = cv(1024, 512, (g, w, h) => {
      g.fillStyle = '#e6cf9f'; g.fillRect(0, 0, w, h);
      // manchas largas y suaves (variación de tono de la chapa)
      for (let i = 0; i < 14; i++) {
        const y = rnd() * h, hh = 20 + rnd() * 70;
        const gr = g.createLinearGradient(0, y - hh, 0, y + hh);
        const c = rnd() < 0.5 ? '205,170,115' : '245,225,185';
        gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.5, `rgba(${c},${0.12 + rnd() * 0.12})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(0, y - hh, w, hh * 2);
      }
      // veta fina
      for (let i = 0; i < 140; i++) {
        const y0 = rnd() * h, a = 1 + rnd() * 4, f = 0.002 + rnd() * 0.004, ph = rnd() * 6;
        g.strokeStyle = `rgba(170,128,78,${0.025 + rnd() * 0.05})`;
        g.lineWidth = 0.5 + rnd() * 1.2; g.beginPath();
        for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * a; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    });
    // plancha de corte: gris carbón con textura fina tipo goma (sin grilla)
    const rubber = cv(256, 256, (g, w, h) => {
      const d = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const v = 44 + (rnd() - 0.5) * 22 + (rnd() < 0.04 ? 14 : 0); d.data[4 * i] = v; d.data[4 * i + 1] = v; d.data[4 * i + 2] = v + 1; d.data[4 * i + 3] = 255; }
      g.putImageData(d, 0, 0);
    });
    const rough = cv(256, 256, (g, w, h) => {
      const d = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const v = 225 + (rnd() - 0.5) * 50; d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255; }
      g.putImageData(d, 0, 0);
    });
    const mk = (c, rx, ry, color) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (color) t.encoding = T.sRGBEncoding; return t; };
    TEX = {
      wood: mk(wood, 0.7, 1.4, true),
      mat: mk(rubber, 14, 14, true),
      matRough: mk(rough, 14, 14),
    };
    return TEX;
  }

  let envTex = null;
  function environment(renderer) {
    if (envTex) return envTex;
    const pm = new T.PMREMGenerator(renderer);
    envTex = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return envTex;
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mix = (a, b, t) => ({
    yaw: a.yaw + (b.yaw - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t,
    dist: a.dist + (b.dist - a.dist) * t, fov: a.fov + (b.fov - a.fov) * t,
    target: a.target.map((v, i) => v + (b.target[i] - v) * t),
  });

  // Vistas en función del conjunto armado (L = medidas del conjunto)
  function views(L) {
    const P = (yaw, pitch, dist, target, fov = 30) => ({ yaw, pitch, dist, target, fov });
    const mid = [L.cx, L.h * 0.45, 0];
    const v = {
      perspectiva: P(0.55, 0.3, L.R * 3.1, mid),
      frente: P(0, 0.06, L.R * 3.1, mid),
      lateral: P(Math.PI / 2, 0.06, L.R * 2.4, mid),
      planta: P(0, 1.45, L.R * 3.2, [L.cx, L.dh, 0]),
      atras: P(Math.PI + 0.55, 0.3, L.R * 3, mid),
      bajo: P(-0.6, 0.03, L.R * 2.2, [L.cx, L.h * 0.5, 0], 34),
      superficie: P(0.15, 0.95, 0.9 + L.dw * 0.35, [0.12, L.dh, 0.05]),
      bandeja: P(-0.45, 0.5, 1.25, [0, L.dh + 0.02, -0.22]),
      lampara: P(0.3, 0.42, 1.05, [0.08, L.dh + 0.12, -0.3]),
      pata: P(1.0, 0.08, 0.95, [L.dw / 2 - 0.03, 0.28, 0.3]),
      esquina: P(0.8, 0.35, 0.75, [L.dw / 2 - 0.05, L.dh, 0.3]),
      // primeros planos para el video
      tapa: P(1.3, 0.1, 0.95, [L.dw / 2 - 0.3, L.dh, 0.25], 26),
      pataCerca: P(0.55, 0.06, 0.78, [L.dw / 2 - 0.06, 0.14, 0.28], 28),
      lamparaCerca: P(-0.25, 0.3, 0.98, [0.08, L.dh + 0.16, -0.3], 26),
      bajoTapa: P(-0.25, -0.06, 1.0, [L.cx * 0.2, 0.5, 0.05], 34),
    };
    v.rack = L.rx == null ? v.perspectiva : P(L.side === 'der' ? 0.7 : -0.7, 0.25, 1.1 + L.rh * 0.7, [L.rx, L.rh * 0.55, 0]);
    v.rackCerca = L.rx == null ? v.esquina : P(L.side === 'der' ? 0.5 : -0.5, 0.14, 1.2, [L.rx, L.rh * 0.45, 0.1], 28);
    return v;
  }

  // Tomas del "video": [vista, cambio al inicio, cambio al final, segundos]
  const SHOTS = [
    ['perspectiva', { dist: 1.4, yaw: -0.35 }, { dist: 0.1, yaw: 0.05 }, 3.2],
    ['tapa', { yaw: -0.18, target: [-0.35, 0, 0] }, { yaw: 0.08, target: [0.05, 0, 0] }, 2.6],
    ['superficie', { dist: 0.35, yaw: -0.25 }, { dist: -0.05, yaw: 0.2 }, 2.6],
    ['lamparaCerca', { yaw: -0.4, pitch: -0.05 }, { yaw: 0.35, pitch: 0.08 }, 2.6],
    ['pataCerca', { yaw: 0.45, target: [0, 0.12, 0] }, { yaw: -0.15, target: [0, 0, 0] }, 2.4],
    ['bandeja', { yaw: 0.35, dist: 0.1 }, { yaw: -0.3, dist: -0.05 }, 2.6],
    ['bajoTapa', { yaw: -0.55 }, { yaw: 0.45 }, 3],
    ['rackCerca', { pitch: 0.25, yaw: -0.2 }, { pitch: 0.02, yaw: 0.25 }, 2.6],
    ['esquina', { yaw: -0.35, dist: 0.15 }, { yaw: 0.3, dist: -0.1 }, 2.4],
    ['atras', { yaw: 0.45 }, { yaw: -0.4 }, 3],
    ['planta', { yaw: -0.35, dist: 0.5 }, { yaw: 0.3 }, 3],
    ['perspectiva', { yaw: -0.7, dist: 0.4 }, { yaw: 0.45, dist: -0.2 }, 3.6],
  ];
  function shotView(V, s, end) {
    const b = V[s[0]], d = s[end ? 2 : 1];
    return {
      yaw: b.yaw + (d.yaw || 0), pitch: b.pitch + (d.pitch || 0), dist: b.dist + (d.dist || 0), fov: b.fov,
      target: b.target.map((v, i) => v + ((d.target && d.target[i]) || 0)),
    };
  }

  function create(canvas, opts = {}) {
    const o = Object.assign({ drag: false, autoRotate: 0, shadow: 0.22, view: 'perspectiva', color: '#2c63b9', set: { desk: 'desk-1470.glb', rack: 'rack-800.glb', side: 'izq' } }, opts);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = o.studio ? 0.78 : 0.82;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.environment = environment(renderer);
    const camera = new T.PerspectiveCamera(30, 1, 0.03, 80);
    let key, rim = null;
    if (o.studio) {
      // Estudio fotográfico: fondo infinito curvo, luz principal con haz suave y contraluz
      const bg = new T.Color(o.studio.bg || '#d9dde2');
      scene.background = bg; scene.fog = new T.Fog(bg, 14, 34);
      const pts = [new T.Vector2(0, 0), new T.Vector2(9, 0)];
      for (let i = 1; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; pts.push(new T.Vector2(9 + 5 * Math.sin(a), 5 - 5 * Math.cos(a))); }
      pts.push(new T.Vector2(14, 20));
      const cove = new T.Mesh(new T.LatheGeometry(pts, 96), new T.MeshStandardMaterial({ color: o.studio.floor || '#e3e6e9', roughness: 0.97, envMapIntensity: 0.05, side: T.DoubleSide }));
      cove.receiveShadow = true; scene.add(cove);
      key = new T.SpotLight(0xfff1e2, 0.78, 0, 0.55, 1);
      key.castShadow = true; key.shadow.mapSize.set(1536, 1536);
      Object.assign(key.shadow.camera, { near: 2, far: 16 });
      key.shadow.bias = -0.00025; key.shadow.radius = 5;
      rim = new T.SpotLight(0xd8e6ff, 0.55, 0, 0.55, 1);
      scene.add(key, key.target, rim, rim.target, new T.HemisphereLight(0xf4f6fa, 0x6f747a, 0.17));
    } else {
      key = new T.DirectionalLight(0xffffff, 0.9);
      key.position.set(2.5, 4.5, 3); key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 14 });
      key.shadow.bias = -0.0003; key.shadow.radius = 6;
      scene.add(key, new T.HemisphereLight(0xffffff, 0x9a9a9a, 0.25));
      const ground = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: o.shadow }));
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    }
    // En el estudio las luces acompañan a la cámara (y se mueven un poco en el video)
    function lights(camYaw, now) {
      if (!rim) return;
      const wob = o.dynamic ? Math.sin(now / 1000 * 0.45) * 0.35 : 0;
      const ky = camYaw + 1.15 + wob, ry = camYaw + Math.PI - 0.6 - wob * 0.6;
      const c = [L.cx, L.h * 0.35, 0];
      key.position.set(c[0] + 3.8 * Math.sin(ky), 7, 3.8 * Math.cos(ky)); key.target.position.set(...c);
      rim.position.set(c[0] + 5 * Math.sin(ry), 3.6, 5 * Math.cos(ry)); rim.target.position.set(c[0], L.h * 0.6, 0);
      rim.intensity = o.dynamic ? 0.55 + Math.sin(now / 1000 * 0.8) * 0.18 : 0.55;
    }

    const tx = textures();
    const mats = {
      frame: new T.MeshStandardMaterial({ color: o.color, metalness: 0.1, roughness: 0.48, envMapIntensity: 0.3 }),  // pintura en polvo satinada
      wood: new T.MeshStandardMaterial({ color: '#ffffff', map: tx.wood, roughness: 0.62, envMapIntensity: 0.35 }),
      mat: new T.MeshStandardMaterial({ color: '#ffffff', map: tx.mat, roughnessMap: tx.matRough, roughness: 1, envMapIntensity: 0.4 }),
      steel: new T.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.9, roughness: 0.28 }),
      shade: new T.MeshStandardMaterial({ color: '#efe9de', emissive: '#ffefcf', emissiveIntensity: 0.22, roughness: 0.5, envMapIntensity: 0.4 }),
      light: new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff3dc', emissiveIntensity: 0.8 }),
      dark: new T.MeshStandardMaterial({ color: '#1b1c1e', metalness: 0.4, roughness: 0.5 }),
    };
    mats.frame.side = mats.wood.side = mats.dark.side = T.DoubleSide;
    const goalColor = new T.Color(o.color);

    let group = null, L = { cx: 0, h: 1, R: 1, dw: 1.47, dh: 0.8, rx: null, rh: 0.8, side: 'izq' }, V = views(L);
    let setToken = 0;
    async function setSet(cfg) {
      const tok = ++setToken;
      const [desk, rack] = await Promise.all([load(cfg.desk), cfg.rack ? load(cfg.rack) : null]);
      if (tok !== setToken) return;
      const g = new T.Group();
      const add = (src, x) => {
        const c = src.clone(true);
        c.traverse((m) => { if (m.isMesh) { m.material = mats[m.userData.role]; m.castShadow = true; m.receiveShadow = true; } });
        c.position.x = x; g.add(c); return new T.Box3().setFromObject(c);
      };
      const db = add(desk, 0);
      const dw = db.max.x - db.min.x;
      let rx = null, rh = 0;
      if (rack) {
        const rb0 = new T.Box3().setFromObject(rack); const rw = rb0.max.x - rb0.min.x;
        rx = (cfg.side === 'der' ? 1 : -1) * (dw / 2 + 0.07 + rw / 2);
        const rb = add(rack, rx); rh = rb.max.y;
      }
      const box = new T.Box3().setFromObject(g);
      const dh = /alto/.test(cfg.desk) ? 1.1 : 0.8;
      L = { cx: (box.min.x + box.max.x) / 2, h: box.max.y, R: box.getBoundingSphere(new T.Sphere()).radius, dw, dh, rx, rh, side: cfg.side };
      V = views(L);
      if (group) scene.remove(group);
      group = g; scene.add(g); dirty = true;
      view(curName, !hasShown); hasShown = true;
      canvas.dispatchEvent(new Event('deka-ready'));
    }

    // cámara
    let curName = o.view, hasShown = false;
    const cur = { ...V.perspectiva }, goal = { ...V.perspectiva };
    const user = { yaw: 0, pitch: 0 };
    let spin = 0, extraYaw = 0, override = null;
    function view(v, instant) {
      if (typeof v === 'string') { curName = v; v = V[v] || V.perspectiva; }
      Object.assign(goal, v, { target: [...v.target] });
      if (instant) Object.assign(cur, goal, { target: [...goal.target] });
    }
    function place(v) {
      const p = Math.max(-0.08, Math.min(1.5, v.pitch + user.pitch));
      const y = v.yaw + user.yaw + spin + extraYaw;
      const d = v.dist * Math.pow(Math.max(1, 1.3 / camera.aspect), 0.85);
      const [tx, ty, tz] = v.target;
      camera.position.set(tx + d * Math.cos(p) * Math.sin(y), ty + d * Math.sin(p), tz + d * Math.cos(p) * Math.cos(y));
      camera.lookAt(tx, ty, tz);
      lights(y, performance.now());
      if (Math.abs(camera.fov - v.fov) > 0.01) { camera.fov = v.fov; camera.updateProjectionMatrix(); }
    }

    if (o.drag) {
      let down = null;
      canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: user.yaw, pitch: user.pitch }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
      canvas.addEventListener('pointermove', (e) => {
        if (!down) return;
        user.yaw = down.yaw - (e.clientX - down.x) * 0.008;
        user.pitch = Math.max(-0.3, Math.min(1.1, down.pitch + (e.clientY - down.y) * 0.005));
      });
      const up = () => { down = null; canvas.style.cursor = 'grab'; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    }

    let film = null;
    function play(onCut) { film = { i: 0, t0: performance.now(), onCut }; onCut && onCut(0, SHOTS.length); }
    function stop() { film = null; }

    let visible = true;
    function resize() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 200;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);
    resize();

    let last = performance.now(), lastSig = '', dirty = true;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      mats.frame.color.lerp(goalColor, 1 - Math.pow(0.002, dt));
      if (film) {
        let s = SHOTS[film.i], t = (now - film.t0) / 1000 / s[3];
        if (t >= 1) { film.i = (film.i + 1) % SHOTS.length; film.t0 = now; t = 0; s = SHOTS[film.i]; film.onCut && film.onCut(film.i, SHOTS.length); }
        // movimiento casi constante (más fluido que frenar en cada toma)
        place(mix(shotView(V, s, 0), shotView(V, s, 1), 0.65 * t + 0.35 * ease(t)));
      } else {
        spin += o.autoRotate * dt;
        const k = 1 - Math.pow(0.003, dt);
        Object.assign(cur, mix(cur, override || goal, k));
        place(cur);
      }
      if (!group) return;
      const e = camera.matrixWorld.elements, c = mats.frame.color;
      const sig = e[12].toFixed(4) + e[13].toFixed(4) + e[14].toFixed(4) + e[0].toFixed(4) + e[2].toFixed(4) + e[9].toFixed(4) + c.r.toFixed(3) + c.g.toFixed(3) + c.b.toFixed(3) + renderer.domElement.width + renderer.domElement.height;
      if (!film && !o.dynamic && sig === lastSig && !dirty) return;
      lastSig = sig; dirty = false;
      renderer.render(scene, camera);
    }
    (function loop(now) { if (visible) frame(now); requestAnimationFrame(loop); })(performance.now());

    setSet(o.set);

    return {
      setSet, view, play, stop,
      setColor(hex, instant) { goalColor.set(hex); if (instant) mats.frame.color.copy(goalColor); },
      // mezcla entre dos vistas (para el scroll)
      blend(a, b, t, yaw = 0) { override = mix(V[a] || V.perspectiva, V[b] || V.perspectiva, t); extraYaw = yaw; },
      release() { override = null; extraYaw = 0; },
      setAutoRotate(v) { o.autoRotate = v; },
      get layout() { return L; },
    };
  }

  window.Deka3D = { create, SHOTS, util: { roleOf, textures, environment, boxUV, base: BASE } };
})();
