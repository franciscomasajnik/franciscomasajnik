/* Video 2: comercial de DEKA.
   Estudio oscuro con piso espejado, luces animadas, despiece del escritorio en sus piezas,
   cortes con ritmo de publicidad, cambio de colores y cierre. Todo en tiempo real (three.js). */
(function () {
  const T = THREE, U = Deka3D.util;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const E = {
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    ioExpo: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
    // rampa de velocidad: arranca rápido, se frena en el medio, sale rápido
    ramp: (t) => 0.55 * t + 0.45 * (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    lin: (t) => t,
  };
  // tramo de tiempo -> 0..1
  const seg = (t, a, b) => clamp((t - a) / (b - a));

  function create(canvas, ui, opts = {}) {
    const mobile = Math.min(innerWidth, innerHeight) < 700;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.35));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // la luz principal no se mueve: las sombras se recalculan solo si se mueven las piezas

    const BG = new T.Color('#06080b');
    const scene = new T.Scene();
    scene.background = BG.clone();
    scene.fog = new T.Fog(BG.clone(), 5.5, 15);
    scene.environment = U.environment(renderer);
    const camera = new T.PerspectiveCamera(30, 16 / 9, 0.02, 60);

    // ---------- materiales (propios del comercial) ----------
    const tx = U.textures();
    const M = {
      frame: new T.MeshStandardMaterial({ color: opts.color || '#2c63b9', metalness: 0.06, roughness: 0.56, envMapIntensity: 0.28 }),
      wood: new T.MeshStandardMaterial({ map: tx.wood, roughness: 0.6, envMapIntensity: 0.45 }),
      mat: new T.MeshStandardMaterial({ map: tx.mat, roughnessMap: tx.matRough, roughness: 1, envMapIntensity: 0.35 }),
      steel: new T.MeshStandardMaterial({ color: '#cfd3d8', metalness: 0.95, roughness: 0.22, envMapIntensity: 1 }),
      shade: new T.MeshStandardMaterial({ color: '#e9e4da', emissive: '#ffe7c4', emissiveIntensity: 0, roughness: 0.45 }),
      light: new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1d6', emissiveIntensity: 0.1 }),
      dark: new T.MeshStandardMaterial({ color: '#16171a', metalness: 0.5, roughness: 0.4 }),
    };
    M.frame.side = M.wood.side = M.dark.side = T.DoubleSide;

    // ---------- estudio ----------
    const floor = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: '#0b0e13', roughness: 0.32, metalness: 0, transparent: true, opacity: 0.84, envMapIntensity: 0.25 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    const key = new T.SpotLight(0xfff0dc, 0, 0, 0.42, 0.85);
    key.castShadow = true; key.shadow.mapSize.set(mobile ? 1024 : 1536, mobile ? 1024 : 1536);
    Object.assign(key.shadow.camera, { near: 1.5, far: 12 }); key.shadow.bias = -0.0002;
    const rimA = new T.SpotLight(0x6fa8ff, 0, 0, 0.5, 1);   // contraluz frío
    const rimB = new T.SpotLight(0xffc690, 0, 0, 0.5, 1);   // contraluz cálido
    const lamp = new T.SpotLight(0xffe2b8, 0, 1.6, 1.0, 1, 1.4); // la luminaria del escritorio
    const hemi = new T.HemisphereLight(0xdfe8ff, 0x101215, 0);
    scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target, lamp, lamp.target, hemi);

    // haz de luz "volumétrico" (falso): cono aditivo muy sutil
    const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return new T.CanvasTexture(c); })();
    const beam = new T.Mesh(new T.CylinderGeometry(0.05, 1.5, 5, 48, 1, true), new T.MeshBasicMaterial({ color: 0xfff1dc, alphaMap: beamTex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    scene.add(beam);

    // brillo de la luminaria
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,215,1)'); gr.addColorStop(0.25, 'rgba(255,220,170,.45)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
    glow.scale.set(0.9, 0.22, 1); scene.add(glow);

    // ---------- modelo en piezas ----------
    let root = null, mirror = null, pieces = [], L = null, ready = false, whole = null, wholeMirror = null, exploded = null;
    new T.GLTFLoader().load(U.base + 'models/deka-piezas.glb', (g) => {
      const byId = new Map();
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        U.boxUV(o.geometry);
        const role = U.roleOf(o.material.name);
        o.material = M[role]; o.castShadow = true; o.receiveShadow = true; o.userData.role = role;
        const id = +(/^P(\d+)/.exec(o.name) || [0, 0])[1];
        if (!byId.has(id)) byId.set(id, []);
        byId.get(id).push(o);
      });
      root = new T.Group();
      const all = new T.Box3();
      for (const ms of byId.values()) {
        const box = new T.Box3(); ms.forEach((m) => box.expandByObject(m));
        const c = box.getCenter(new T.Vector3());
        const p = new T.Group(); p.position.copy(c);
        ms.forEach((m) => { m.applyMatrix4(m.parent.matrixWorld); m.position.sub(c); p.add(m); });
        let roleW = ms.map((m) => m.userData.role);
        p.userData = { base: c.clone(), size: box.getSize(new T.Vector3()), roles: roleW };
        root.add(p); pieces.push(p); all.union(box);
      }
      const ctr = all.getCenter(new T.Vector3()), size = all.getSize(new T.Vector3());
      L = { cx: ctr.x, h: size.y, w: size.x, R: all.getBoundingSphere(new T.Sphere()).radius, dw: 1.47, dh: 0.8, rx: all.min.x + 0.27 };
      // vector de despiece por pieza
            // despiece ordenado por ejes (vista explotada): la tapa sube, la plancha más arriba, la luminaria arriba de todo,
      // la estructura se abre hacia los costados y el rack separa sus estantes
      const rackMaxX = all.min.x + 0.56;
      for (const p of pieces) {
        const b = p.userData.base, sz = p.userData.size, r = p.userData.roles;
        const off = new T.Vector3();
        const inRack = b.x < rackMaxX;
        if (inRack) {
          const rc = all.min.x + 0.27;
          off.set(Math.sign(b.x - rc) * (Math.abs(b.x - rc) > 0.12 ? 0.18 : 0), b.y * 0.55, sz.x > 0.3 && sz.z > 0.3 ? 0 : Math.sign(b.z) * 0.08);
        } else if (b.y > L.dh + 0.06) {
          off.set(0, 0.5, -0.08);                         // luminaria
        } else if (r.includes('mat')) {
          off.set(0, 0.5, 0.06);                           // plancha de corte
        } else if (r.includes('wood')) {
          off.set(0, 0.3, 0);                              // tapa
        } else if (b.y > L.dh - 0.06 && b.z < -0.12) {
          off.set(0, 0.4, -0.14);                          // bandejas
        } else {
          const sx = Math.abs(b.x) > 0.5 ? Math.sign(b.x) : 0;
          off.set(sx * (0.22 + Math.abs(b.x) * 0.12), b.y > 0.6 ? 0.12 : 0.03, sx ? 0 : Math.sign(b.z) * 0.16);
        }
        p.userData.off = off;
        p.userData.rot = new T.Euler(0, 0, 0);
        p.userData.delay = clamp(1 - b.y / L.h) * 0.28 + (inRack ? 0.06 : 0);
        p.userData.bob = (b.x * 7 + b.y * 13) % 6.28;
      }
      scene.add(root);
      root.updateMatrixWorld(true);
      whole = mergeByRole(root); scene.add(whole);
      if (!mobile) {
        mirror = new T.Group(); mirror.scale.y = -1;
        for (const p of pieces) { const c = p.clone(true); c.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); mirror.add(c); }
        scene.add(mirror);
        wholeMirror = whole.clone(true); wholeMirror.scale.y = -1;
        wholeMirror.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
        scene.add(wholeMirror);
      }
      setExploded(false);
      // luces apuntando al conjunto
      key.position.set(L.cx + 2.0, 4.6, 2.6); key.target.position.set(L.cx, 0.45, 0);
      lamp.position.set(0, 1.0, -0.1); lamp.target.position.set(0, 0.79, 0.12);
      glow.position.set(0, 0.995, -0.06);
      aimBeam();
      ready = true; ui.onReady && ui.onReady();
    });

    // une todas las piezas en una malla por material: el escritorio armado se dibuja en ~8 llamadas en vez de ~250
    function mergeByRole(src) {
      const by = {};
      src.traverse((m) => { if (m.isMesh) (by[m.userData.role] = by[m.userData.role] || []).push(m); });
      const out = new T.Group(), v = new T.Vector3(), nm = new T.Matrix3();
      for (const role in by) {
        const ms = by[role]; let nV = 0, nI = 0;
        ms.forEach((m) => { const G = m.geometry; nV += G.attributes.position.count; nI += G.index ? G.index.count : G.attributes.position.count; });
        const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = new Uint32Array(nI);
        let vo = 0, io = 0;
        for (const m of ms) {
          const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, UV = G.attributes.uv, MW = m.matrixWorld;
          nm.getNormalMatrix(MW);
          for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(MW); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
            v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
            uv[(vo + i) * 2] = UV.getX(i); uv[(vo + i) * 2 + 1] = UV.getY(i);
          }
          if (G.index) for (let i = 0; i < G.index.count; i++) idx[io + i] = G.index.getX(i) + vo;
          else for (let i = 0; i < P.count; i++) idx[io + i] = vo + i;
          vo += P.count; io += G.index ? G.index.count : P.count;
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
        geo.setIndex(new T.BufferAttribute(idx, 1));
        const mesh = new T.Mesh(geo, M[role]); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh);
      }
      return out;
    }
    function setExploded(on) {
      if (exploded === on) return;
      exploded = on;
      root.visible = on; whole.visible = !on;
      if (mirror) { mirror.visible = on; wholeMirror.visible = !on; }
      renderer.shadowMap.needsUpdate = true;
    }

    function aimBeam() {
      const a = key.position, b = key.target.position, d = new T.Vector3().subVectors(b, a);
      beam.position.copy(a).addScaledVector(d, 0.5);
      beam.scale.set(1, d.length() / 5, 1);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize());
    }

    // ---------- cámara ----------
    function cam(s) {
      const portrait = Math.pow(Math.max(1, 1.25 / camera.aspect), 1.05);
      const d = s.dist * portrait;
      const [tx, ty, tz] = s.target;
      camera.position.set(tx + d * Math.cos(s.pitch) * Math.sin(s.yaw), ty + d * Math.sin(s.pitch), tz + d * Math.cos(s.pitch) * Math.cos(s.yaw));
      camera.lookAt(tx, ty, tz);
      if (s.roll) camera.rotateZ(s.roll);
      if (Math.abs(camera.fov - s.fov) > 0.01) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
    }
    const S = (yaw, pitch, dist, target, fov = 30, roll = 0) => ({ yaw, pitch, dist, target, fov, roll });
    const mixS = (a, b, k) => ({ yaw: lerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), dist: lerp(a.dist, b.dist, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), target: a.target.map((v, i) => lerp(v, b.target[i], k)) });

    // ---------- guion (segundos) ----------
    const palette = (opts.palette || ['#b2242b', '#ddb02a', '#51662a', '#1d1e20', '#dad8d1']).slice(0, 5);
    function shots() {
      const dh = L.dh, dw = L.dw, cx = L.cx, R = L.R, rx = L.rx;
      return [
        // 1. Revelado: macro sobre el canto de la tapa, la luz barre la pieza
        { t: 0, d: 3.2, a: S(0.2, 0.06, 0.62, [dw / 2 - 0.32, dh - 0.03, 0.3], 24, -0.04), b: S(0.62, 0.1, 0.46, [dw / 2 - 0.12, dh - 0.03, 0.3], 24, 0), e: E.lin },
        // 2. Cenital girando sobre la plancha de corte
        { t: 3.2, d: 2.2, a: S(0.75, 1.32, 1.35, [0, dh, 0.1], 30), b: S(-0.15, 1.38, 0.95, [0, dh, 0.1], 30), e: E.ramp },
        // 3. Pata, contrapicado, push-in
        { t: 5.4, d: 1.8, a: S(0.95, 0.02, 1.15, [dw / 2 - 0.04, 0.36, 0.3], 26, 0.04), b: S(0.72, 0.07, 0.72, [dw / 2 - 0.04, 0.3, 0.3], 26, 0), e: E.ramp },
        // 4. Luminaria: se enciende
        { t: 7.2, d: 2.0, a: S(-0.55, 0.12, 0.95, [0, dh + 0.17, -0.12], 28), b: S(-0.15, 0.3, 0.78, [0, dh + 0.12, -0.05], 28), e: E.io },
        // 5. Zoom out rápido a plano general
        { t: 9.2, cont: true, d: 1.0, a: S(-0.15, 0.32, 0.8, [0, dh + 0.1, -0.05], 28), b: S(0.5, 0.26, R * 3.6, [cx, L.h * 0.75, 0], 30), e: E.ioExpo },
        // 6. Despiece: órbita lenta mientras se abre y se vuelve a armar
        { t: 10.2, cont: true, d: 5.4, a: S(0.5, 0.26, R * 3.6, [cx, L.h * 0.75, 0], 30), b: S(1.0, 0.2, R * 3.3, [cx, L.h * 0.62, 0], 30), e: E.lin },
        // 7. Colores: cortes rápidos con ángulos distintos
        { t: 15.6, d: 0.7, a: S(-0.7, 0.18, R * 2.2, [cx + 0.2, L.h * 0.45, 0], 30), b: S(-0.6, 0.2, R * 2.05, [cx + 0.2, L.h * 0.45, 0], 30), e: E.lin, color: 0 },
        { t: 16.3, d: 0.7, a: S(0.9, 0.5, 1.0, [dw / 2 - 0.2, dh, 0.1], 28), b: S(1.0, 0.48, 0.9, [dw / 2 - 0.2, dh, 0.1], 28), e: E.lin, color: 1 },
        { t: 17.0, d: 0.7, a: S(0.35, 0.04, 1.4, [0.1, 0.45, 0.2], 30), b: S(0.25, 0.05, 1.3, [0.1, 0.45, 0.2], 30), e: E.lin, color: 2 },
        { t: 17.7, d: 0.7, a: S(-1.0, 0.3, 1.3, [rx, 0.55, 0.05], 28), b: S(-0.9, 0.3, 1.2, [rx, 0.55, 0.05], 28), e: E.lin, color: 3 },
        { t: 18.4, d: 0.7, a: S(2.6, 0.25, R * 2.4, [cx, L.h * 0.45, 0], 30), b: S(2.5, 0.25, R * 2.25, [cx, L.h * 0.45, 0], 30), e: E.lin, color: 4 },
        // 8. Rack
        { t: 19.1, d: 1.8, a: S(-0.95, 0.18, 1.45, [rx, 0.45, 0.05], 28), b: S(-0.5, 0.12, 1.15, [rx, 0.4, 0.05], 28), e: E.ramp },
        // 9. Plano héroe y salida
        { t: 20.9, d: 3.6, a: S(0.35, 0.08, R * 2.5, [cx, L.h * 0.42, 0], 28), b: S(0.62, 0.16, R * 3.4, [cx, L.h * 0.45, 0], 30), e: E.io },
      ];
    }
    const TOTAL = 24.5;
    let SH = null;

    // ---------- estado por tiempo ----------
    const baseColor = new T.Color(opts.color || '#2c63b9'), tmpC = new T.Color();
    function apply(t) {
      if (!SH) SH = shots();
      let s = SH[0];
      for (const x of SH) if (t >= x.t) s = x;
      const k = s.e(seg(t, s.t, s.t + s.d));
      let st = mixS(s.a, s.b, k);
      const dh = L.dh;

      // luces por tramo
      const fadeIn = E.out(seg(t, 0, 1.4)), fadeOut = 1 - E.in(seg(t, 23.4, 24.5));
      renderer.toneMappingExposure = 0.9 * fadeIn * fadeOut + 0.001;
      const reveal = E.io(seg(t, 1.0, 3.0));
      key.intensity = lerp(0.0, 1.25, t < 3.2 ? reveal : 1);
      beam.material.opacity = t < 3.2 ? reveal * (1 - seg(t, 2.6, 3.2)) * 0.05 : 0;
      // contraluces: barrido en el revelado y pulso en los cortes
      const sweep = t < 3.2 ? lerp(-1.4, 1.2, E.io(seg(t, 0, 3.2))) : 0;
      rimA.position.set(L.cx - 2.6 + sweep * 2, 2.4, -3.2); rimA.target.position.set(L.cx, 0.7, 0);
      rimB.position.set(L.cx + 2.8, 1.8, -2.8); rimB.target.position.set(L.cx, 0.6, 0);
      rimA.intensity = (t < 3.2 ? 1.0 : 0.65) * fadeOut;
      rimB.intensity = (t < 3.2 ? reveal * 0.45 : 0.45) * fadeOut;
      hemi.intensity = 0.18 * (t < 3.2 ? reveal : 1);

      // luminaria: se prende en el tramo 4 y queda encendida
      const on = E.io(seg(t, 7.5, 8.4));
      M.shade.emissiveIntensity = on * 0.45; M.light.emissiveIntensity = 0.1 + on * 1.4;
      lamp.intensity = on * 1.5; glow.material.opacity = on * 0.5;

      // despiece
      let ex = 0;
      if (t >= 10.5 && t < 15.5) ex = t < 12.2 ? E.io(seg(t, 10.5, 12.2)) : t < 13.9 ? 1 : 1 - E.io(seg(t, 13.9, 15.45));
      const drift = (t >= 10.5 && t < 15.5) ? 1 : 0;
      setExploded(ex > 0.0005);
      if (exploded) renderer.shadowMap.needsUpdate = true;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i], u = p.userData;
        const pk = E.io(clamp((ex * 1.36 - u.delay)));
        const bob = drift * pk * 0.012 * Math.sin(t * 1.3 + u.bob);
        p.position.set(u.base.x + u.off.x * pk, u.base.y + u.off.y * pk + bob, u.base.z + u.off.z * pk);
        p.rotation.set(0, pk * 0.02 * Math.sin(t * 0.7 + u.bob), 0);
        if (mirror) { const m = mirror.children[i]; m.position.copy(p.position); m.quaternion.copy(p.quaternion); }
      }
      // transiciones: fundido corto a negro alrededor de cada corte (más suave que un corte seco)
      let dip = 0;
      for (const x of SH) {
        if (x.t === 0 || x.cont) continue;
        const w = x.color != null ? 0.14 : 0.26;
        dip = Math.max(dip, 1 - Math.abs(t - x.t) / w);
      }
      ui.dip(E.io(clamp(dip)) * 0.92);

      // colores
      if (s.color != null) M.frame.color.set(palette[s.color % palette.length]);
      else M.frame.color.copy(baseColor);
      tmpC.copy(BG).lerp(tmpC.copy(M.frame.color).multiplyScalar(0.25), s.color != null ? 0.5 : 0.12);
      scene.background.copy(tmpC); scene.fog.color.copy(tmpC);

      // destellos en los cortes / zoom rápido
      ui.flare(t >= 9.2 && t < 10.2 ? Math.sin(seg(t, 9.2, 10.2) * Math.PI) * 0.55 : 0);
      ui.letterbox(t < 1.0 ? 1 - E.out(seg(t, 0, 1.0)) : t > 23.6 ? E.in(seg(t, 23.6, 24.5)) : 0);
      ui.progress(t / TOTAL);
      cam(st);
    }

    // ---------- loop ----------
    let playing = true, visible = false, t0 = null, tPause = 0;
    function resize() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 200;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvas); resize();
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && t0 === null) t0 = performance.now();
    }, { threshold: 0.25 }).observe(canvas);
    function loop(now) {
      requestAnimationFrame(loop);
      if (!ready || !visible || t0 === null) return;
      const t = playing ? ((now - t0) / 1000) % TOTAL : tPause;
      if (!playing && t === apply.lastT) return;
      apply.lastT = t;
      apply(t);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);

    return {
      toggle() {
        const now = performance.now();
        if (playing) { tPause = ((now - t0) / 1000) % TOTAL; playing = false; }
        else { t0 = now - tPause * 1000; playing = true; }
        return playing;
      },
      restart() { t0 = performance.now(); playing = true; },
      seek(t) { t0 = performance.now() - t * 1000; tPause = t; },   // útil para revisar tomas
      setColor(hex) { baseColor.set(hex); },
      get duration() { return TOTAL; },
    };
  }

  window.DekaPromo = { create };
})();
