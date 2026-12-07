/* Planos y bocetos provisorios en SVG (cotas en mm).
   Se reemplazan por los planos/sketches reales escaneados o exportados.
   Cada trazo lleva pathLength=1 y clase "ln": con CSS
   .ln{stroke-dasharray:1;stroke-dashoffset:calc(1 - var(--p,1))} se "dibujan" con el scroll. */
(function () {
  let uid = 0;

  function make(kind, opt = {}) {
    const o = Object.assign({ ink: '#1a1a1a', accent: '#d9481c', sketchy: false, dims: true, weight: 1 }, opt);
    const id = 'sk' + (++uid);
    const out = [];
    const sw = (w) => (w * o.weight).toFixed(2);
    const P = (d, w = 3, extra = '') => out.push(extra.includes('hid')
      ? `<path d="${d}" stroke-width="${sw(w)}" ${extra}/>`
      : `<path class="ln" pathLength="1" d="${d}" stroke-width="${sw(w)}" ${extra}/>`);
    const L = (x1, y1, x2, y2, w = 3, extra = '') => P(`M${x1} ${y1}L${x2} ${y2}`, w, extra);
    const R = (x1, y1, x2, y2, r = 0, w = 3, extra = '') => {
      const [a, b] = [Math.min(x1, x2), Math.max(x1, x2)], [c, d] = [Math.min(y1, y2), Math.max(y1, y2)];
      r = Math.min(r, (b - a) / 2, (d - c) / 2);
      P(`M${a + r} ${c}H${b - r}Q${b} ${c} ${b} ${c + r}V${d - r}Q${b} ${d} ${b - r} ${d}H${a + r}Q${a} ${d} ${a} ${d - r}V${c + r}Q${a} ${c} ${a + r} ${c}Z`, w, extra);
    };
    const DASH = 'stroke-dasharray="14 10" class="hid"';
    const txt = (x, y, s, rot) =>
      out.push(`<text x="${x}" y="${y}" fill="${o.accent}" stroke="none" font-size="34" text-anchor="middle"${rot ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${s}</text>`);
    const dimH = (x1, x2, y, from, label) => {
      if (!o.dims) return;
      const ex = `stroke="${o.accent}"`;
      L(x1, from, x1, y + 14, 1.5, ex); L(x2, from, x2, y + 14, 1.5, ex); L(x1, y, x2, y, 1.5, ex);
      L(x1 - 9, y + 9, x1 + 9, y - 9, 2.5, ex); L(x2 - 9, y + 9, x2 + 9, y - 9, 2.5, ex);
      txt((x1 + x2) / 2, y - 14, label);
    };
    const dimV = (y1, y2, x, from, label) => {
      if (!o.dims) return;
      const ex = `stroke="${o.accent}"`;
      L(from, y1, x - 14, y1, 1.5, ex); L(from, y2, x - 14, y2, 1.5, ex); L(x, y1, x, y2, 1.5, ex);
      L(x - 9, y1 + 9, x + 9, y1 - 9, 2.5, ex); L(x - 9, y2 + 9, x + 9, y2 - 9, 2.5, ex);
      txt(x - 16, (y1 + y2) / 2, label, true);
    };
    let vb;

    if (kind === 'front') {          // alzado frontal: x → derecha, y ↑ (svg y = -y)
      vb = [-900, -1000, 1700, 1160];
      R(-700, -748, 700, -720, 6, 4);
      R(-580, -866, 580, -848, 4, 3); R(-515, -848, -485, -748, 2, 2.5); R(485, -848, 515, -748, 2, 2.5);
      R(-614, -720, -586, 0, 6, 3); R(586, -720, 614, -720 + 720, 6, 3);
      R(-586, -412, 586, -388, 10, 2.5);
      R(80, -720, 520, -635, 8, 3); L(220, -690, 380, -690, 4);
      L(-850, 0, 850, 0, 2, 'stroke-opacity=".4"');
      dimH(-700, 700, 90, -720, '1400');
      dimV(0, -748, -800, -700, '748');
      dimV(-748, -866, -640, -580, '118');
    } else if (kind === 'side') {    // lateral: z → derecha
      vb = [-620, -1000, 1180, 1160];
      R(-350, -748, 350, -720, 6, 4);
      P('M-347 0 L347 0 L284 -720 L-284 -720 Z', 3);
      P('M-319 -28 L319 -28 L256 -692 L-256 -692 Z', 2);
      R(-220, -720, 260, -635, 8, 3, DASH);
      R(-350, -866, -130, -848, 4, 3); R(-340, -848, -140, -748, 2, 2.5);
      P('M-302 -400 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0', 2.5);
      L(-560, 0, 560, 0, 2, 'stroke-opacity=".4"');
      dimH(-350, 350, -930, -870, '700');
      dimH(-347, 347, 90, -4, '694');
      dimV(0, -720, 480, 300, '720');
    } else if (kind === 'top') {     // planta: x → derecha, z ↓ (frente abajo)
      vb = [-860, -520, 1720, 1060];
      R(-700, -350, 700, 350, 40, 4);
      R(-580, -350, 580, -130, 20, 3);
      for (const x of [-600, 600]) { L(x - 14, -330, x - 14, 330, 2, DASH); L(x + 14, -330, x + 14, 330, 2, DASH); }
      R(80, -220, 520, 260, 12, 2, DASH);
      L(-600, -290, 600, -290, 2, DASH);
      dimH(-700, 700, 440, 350, '1400');
      dimV(350, -350, -790, -700, '700');
      dimV(-350, -130, 790, 700, '220');
    } else {                         // perspectiva a mano alzada
      vb = [-1000, -1060, 2000, 1260];
      const a = 0.62, ca = Math.cos(a), sa = Math.sin(a);
      const pr = (x, y, z) => [x * ca - z * sa * 0.95, -y + (x * sa + z * ca) * 0.32];
      const seg = (p, q, w = 3, extra = '') => {
        let [x1, y1] = pr(...p), [x2, y2] = pr(...q);
        if (o.sketchy) {
          const dx = x2 - x1, dy = y2 - y1, k = 0.04;
          const j = () => (Math.random() - 0.5) * 6;
          L((x1 - dx * k + j()).toFixed(1), (y1 - dy * k + j()).toFixed(1), (x2 + dx * k + j()).toFixed(1), (y2 + dy * k + j()).toFixed(1), w, extra);
          L((x1 + j()).toFixed(1), (y1 + j()).toFixed(1), (x2 + j()).toFixed(1), (y2 + j()).toFixed(1), w * 0.6, extra + ' stroke-opacity=".55"');
        } else L(x1.toFixed(1), y1.toFixed(1), x2.toFixed(1), y2.toFixed(1), w, extra);
      };
      const box = (x0, x1, y0, y1, z0, z1, w) => {
        const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => seg(c[i], c[j], w));
      };
      // líneas de construcción
      seg([-1100, 0, 0], [1100, 0, 0], 1.2, 'stroke-opacity=".25"');
      seg([0, 0, -700], [0, 0, 700], 1.2, 'stroke-opacity=".25"');
      box(-700, 700, 720, 748, -350, 350, 3.4);
      box(-580, 580, 848, 866, -350, -130, 2.6);
      box(-515, -485, 748, 848, -340, -140, 2); box(485, 515, 748, 848, -340, -140, 2);
      box(80, 520, 635, 720, -220, 260, 2.4);
      for (const x of [-600, 600]) {
        const q = [[x, 0, -330], [x, 0, 330], [x, 706, 270], [x, 706, -270]];
        for (let i = 0; i < 4; i++) seg(q[i], q[(i + 1) % 4], 3.2);
      }
      seg([-600, 400, -290], [600, 400, -290], 2.4);
      if (o.dims) {
        const [tx, ty] = pr(700, 760, 350);
        out.push(`<text x="${tx + 30}" y="${ty + 10}" fill="${o.accent}" font-size="36">tapa 28 mm</text>`);
        const [lx, ly] = pr(-600, 300, 330);
        out.push(`<text x="${lx - 260}" y="${ly + 60}" fill="${o.accent}" font-size="36">caño Ø28</text>`);
      }
    }

    const filt = o.sketchy
      ? `<defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${uid}"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>`
      : '';
    return `<svg viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${o.ink}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${{ front: 'Vista frontal', side: 'Vista lateral', top: 'Planta', iso: 'Boceto en perspectiva' }[kind] || kind}">${filt}<g${o.sketchy ? ` filter="url(#${id})"` : ''}>${out.join('')}</g></svg>`;
  }

  window.Sketch = { make };
})();
