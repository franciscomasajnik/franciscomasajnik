/* Arma la página con el contenido de content.js y conecta los visores 3D. */
{
  const D = window.DEKA, C = D.colores, P = D.pedido;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), D);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const waLink = (text) => `https://wa.me/${encodeURIComponent(D.contacto.whatsapp)}${text ? '?text=' + encodeURIComponent(text) : ''}`;

  // ---------- textos ----------
  document.querySelectorAll('[data-t]').forEach((el) => { const v = get(el.dataset.t); if (v != null) el.textContent = v; });
  $('#credits').textContent = D.creditos;
  $('#author').textContent = '© ' + new Date().getFullYear() + ' DEKA';
  $('#blocks').innerHTML = D.proyecto.bloques.map((b) => `<div class="card"><h3>${esc(b.titulo)}</h3><ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('');
  $('#medidas').innerHTML = D.proyecto.medidas.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('');
  $('#equipo').innerHTML = D.proyecto.equipo.integrantes.map((n) => `<li>${esc(n)}</li>`).join('');

  // contacto
  const ig = `https://instagram.com/${encodeURIComponent(D.contacto.instagram)}`;
  $('#cbtns').innerHTML =
    `<a class="btn" href="${waLink('')}" target="_blank" rel="noopener">WhatsApp <span>${esc(D.contacto.whatsappVisible)}</span></a>` +
    `<a class="btn ghost" href="${ig}" target="_blank" rel="noopener">Instagram <span>@${esc(D.contacto.instagram)}</span></a>` +
    (D.contacto.email ? `<a class="btn ghost" href="mailto:${esc(D.contacto.email)}">Email <span>${esc(D.contacto.email)}</span></a>` : '');
  $('#fab').href = waLink('');

  // ---------- estado compartido: color ----------
  let colorIdx = Math.max(0, C.findIndex((c) => c.id === store.get('deka-color', C[0].id)));
  const viewers = [];
  const listeners = [];
  function setColor(i, instant) {
    colorIdx = (i + C.length) % C.length;
    store.set('deka-color', C[colorIdx].id);
    viewers.forEach((v) => v.setColor(C[colorIdx].hex, instant));
    listeners.forEach((f) => f(colorIdx));
  }
  const ready = (cv, ld) => cv.addEventListener('deka-ready', () => ld.classList.add('done'), { once: true });

  // ---------- 1. portada con scroll ----------
  const hero = Deka3D.create($('#cHero'), { color: C[colorIdx].hex, studio: {} });
  viewers.push(hero); ready($('#cHero'), $('#ldHero'));
  const R = D.recorrido, segs = ['perspectiva', ...R.map((r) => r.vista), 'perspectiva'];
  $('#caps').innerHTML = R.map((r, i) => `<div class="cap"><div class="n">${i + 1} / ${R.length}</div><h3>${esc(r.titulo)}</h3><p>${esc(r.texto)}</p></div>`).join('');
  const caps = [...document.querySelectorAll('.cap')];
  const pin = $('#inicio'), SPIN = 0.26;
  function heroScroll() {
    const r = pin.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    $('#barI').style.width = p * 100 + '%';
    $('#heroT').style.opacity = 1 - clamp(p * 6);
    $('#hint').style.opacity = 1 - clamp(p * 12);
    let on = -1;
    if (p < SPIN) hero.blend('perspectiva', 'perspectiva', 0, (p / SPIN) * Math.PI * 2);
    else {
      const q = ((p - SPIN) / (1 - SPIN)) * (segs.length - 1);
      const i = Math.min(segs.length - 2, Math.floor(q)), t = q - i;
      hero.blend(segs[i], segs[i + 1], ease(clamp((t - 0.3) / 0.7)), 0);
      if (t < 0.75 && i >= 1) on = i - 1; else if (t >= 0.75 && i + 1 <= R.length) on = i;
    }
    caps.forEach((c, j) => c.classList.toggle('on', j === on));
  }

  // ---------- 3. interactivo ----------
  const live = Deka3D.create($('#cLive'), { drag: true, autoRotate: 0.12, shadow: 0, color: C[colorIdx].hex });
  viewers.push(live); ready($('#cLive'), $('#ldLive'));
  const LV = [['perspectiva', 'Perspectiva'], ['frente', 'Frente'], ['lateral', 'Lateral'], ['planta', 'Planta'], ['esquina', 'Detalle'], ['lampara', 'Luminaria']];
  $('#liveViews').innerHTML = LV.map(([k, t], i) => `<button type="button" aria-pressed="${i === 0}" data-k="${k}">${t}</button>`).join('');
  $('#liveViews').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    live.view(b.dataset.k); live.setAutoRotate(b.dataset.k === 'perspectiva' ? 0.12 : 0);
    [...$('#liveViews').children].forEach((x) => x.setAttribute('aria-pressed', x === b));
  });
  const cards = $('#cards');
  cards.innerHTML = C.map((c, i) => `<button type="button" class="ccard" data-i="${i}" aria-pressed="false"><img src="${esc(c.foto)}" alt="" loading="lazy"><div>${esc(c.nombre)}<s style="background:${esc(c.hex)}"></s></div></button>`).join('');
  cards.addEventListener('click', (e) => { const b = e.target.closest('.ccard'); if (b) setColor(+b.dataset.i); });
  $('#cPrev').onclick = () => setColor(colorIdx - 1);
  $('#cNext').onclick = () => setColor(colorIdx + 1);
  listeners.push((i) => {
    $('#liveName').textContent = C[i].nombre;
    [...cards.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    const el = cards.children[i], box = cards.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.left < box.left || r.right > box.right) cards.scrollBy({ left: r.left - box.left - 12, behavior: 'smooth' });
  });

  const playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 4. video comercial ----------
  {
    const box = $('#promo'), dp = $('#pDip'), fr = $('#pFlare'), bar = $('#pBar');
    // grano de película (textura de ruido generada una vez)
    const nc = document.createElement('canvas'); nc.width = nc.height = 160; const ng = nc.getContext('2d'), nd = ng.createImageData(160, 160);
    for (let i = 0; i < nd.data.length; i += 4) { const v = Math.random() * 255; nd.data[i] = nd.data[i + 1] = nd.data[i + 2] = v; nd.data[i + 3] = 255; }
    ng.putImageData(nd, 0, 0); box.style.setProperty('--noise', `url(${nc.toDataURL()})`);
    const set = (el, prop, v) => { const s = typeof v === 'number' ? v.toFixed(3) : v; if (el['_' + prop] !== s) { el['_' + prop] = s; el.style[prop] = s; } };
    const pal = ['rojo', 'amarillo', 'verde', 'negro', 'blanco'].map((id) => (C.find((c) => c.id === id) || C[0]).hex);
    const promo = DekaPromo.create($('#cPromo'), {
      dip: (v) => set(dp, 'opacity', v), flare: (v) => set(fr, 'opacity', v),
      letterbox: (v) => { const s = v.toFixed(3); if (box._lb !== s) { box._lb = s; box.style.setProperty('--lb', s); } },
      progress: (v) => set(bar, 'transform', `scaleX(${v.toFixed(3)})`),
      onReady: () => $('#ldPromo').classList.add('done'),
    }, { color: C[colorIdx].hex, palette: pal });
    viewers.push(promo);
    if (location.search.includes('revisar')) window.__promo = promo; // para revisar tomas: ?revisar
    if (!playing) $('#promoBtn').textContent = promo.toggle() ? 'Pausar' : 'Reproducir';
    $('#promoBtn').onclick = () => { $('#promoBtn').textContent = promo.toggle() ? 'Pausar' : 'Reproducir'; };
  }

  // ---------- 5. planos ----------
  const svgCache = {};
  const loadSvg = (f) => svgCache[f] || (svgCache[f] = fetch(f).then((r) => (r.ok ? r.text() : Promise.reject())));
  async function showPlans(kind) {
    [...document.querySelectorAll('.seg button')].forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === kind));
    const list = [['frente', 'Vista frontal', 'w'], ['lateral', 'Vista lateral', ''], ['planta', 'Planta', '']];
    try {
      const svgs = await Promise.all(list.map(([v]) => loadSvg(`img/planos/${kind}-${v}.svg`)));
      $('#bp').innerHTML = list.map(([, t, w], i) => `<figure class="${w}">${svgs[i]}<figcaption>${t} · cotas en mm</figcaption></figure>`).join('');
    } catch { $('#bp').innerHTML = '<figure class="w"><figcaption>No se pudieron cargar los planos.</figcaption></figure>'; }
    drawScroll();
  }
  document.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showPlans(b.dataset.k); });
  function drawScroll() {
    document.querySelectorAll('.bp figure').forEach((f) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--p', clamp((innerHeight * 0.85 - r.top) / Math.max(r.height, innerHeight * 0.6)).toFixed(3));
    });
  }
  showPlans('desk');

  // ---------- 6. pedido ----------
  const order = Object.assign({ desk: P.escritorios[0].id, rack: P.racks[1].id, side: P.lados[0].id, qty: 1 }, store.get('deka-pedido', {}));
  if (!P.escritorios.some((e) => e.id === order.desk)) order.desk = P.escritorios[0].id;
  if (!P.racks.some((e) => e.id === order.rack)) order.rack = P.racks[0].id;
  const radio = (name, list, sel) => list.map((o) => `<label class="opt"><input type="radio" name="${name}" value="${esc(o.id)}"${o.id === sel ? ' checked' : ''}><span><b>${esc(o.nombre)}</b>${o.detalle ? `<small>${esc(o.detalle)}</small>` : ''}</span></label>`).join('');
  $('#oDesk').innerHTML = radio('desk', P.escritorios, order.desk);
  $('#oRack').innerHTML = radio('rack', P.racks, order.rack);
  $('#oSide').innerHTML = radio('side', P.lados, order.side);
  $('#oColor').innerHTML = C.map((c, i) => `<button type="button" class="sw" data-i="${i}" aria-label="${esc(c.nombre)}" aria-pressed="false" style="background:${esc(c.hex)}"></button>`).join('');
  $('#oColor').addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (b) setColor(+b.dataset.i); });
  const ord = Deka3D.create($('#cOrder'), { drag: true, color: C[colorIdx].hex, set: setOf() });
  viewers.push(ord); ready($('#cOrder'), $('#ldOrder'));
  function setOf() {
    const d = P.escritorios.find((e) => e.id === order.desk), r = P.racks.find((e) => e.id === order.rack);
    return { desk: d.modelo, rack: r.modelo, side: order.side };
  }
  function orderText() {
    const d = P.escritorios.find((e) => e.id === order.desk), r = P.racks.find((e) => e.id === order.rack);
    const lines = [`• ${d.nombre} (${d.detalle})`, `• ${r.nombre}${r.modelo ? ' — ' + P.lados.find((s) => s.id === order.side).nombre.toLowerCase() : ''}`, `• Color: ${C[colorIdx].nombre}`, `• Cantidad: ${order.qty}`];
    const note = $('#oNote').value.trim();
    if (note) lines.push(`• Comentarios: ${note}`);
    return lines.join('\n');
  }
  function updateOrder(reload) {
    $('#fsSide').hidden = !P.racks.find((e) => e.id === order.rack).modelo;
    $('#qVal').textContent = order.qty;
    $('#oColorName').textContent = C[colorIdx].nombre;
    [...$('#oColor').children].forEach((b, j) => b.setAttribute('aria-pressed', j === colorIdx));
    const txt = orderText();
    $('#summary').textContent = txt;
    $('#sendWa').href = waLink(P.mensaje + '\n' + txt);
    store.set('deka-pedido', { desk: order.desk, rack: order.rack, side: order.side, qty: order.qty });
    if (reload) { ord.setSet(setOf()); ord.view('perspectiva'); }
  }
  $('#orderForm').addEventListener('change', (e) => {
    if (e.target.name in order) { order[e.target.name] = e.target.value; updateOrder(true); }
  });
  $('#oNote').addEventListener('input', () => updateOrder(false));
  $('#qMinus').onclick = () => { order.qty = Math.max(1, order.qty - 1); updateOrder(false); };
  $('#qPlus').onclick = () => { order.qty = Math.min(20, order.qty + 1); updateOrder(false); };
  $('#orderForm').addEventListener('submit', (e) => e.preventDefault());
  $('#copyOrder').onclick = async () => {
    try { await navigator.clipboard.writeText(P.mensaje + '\n' + orderText()); $('#copyMsg').textContent = 'Pedido copiado. Pegalo en WhatsApp o donde quieras.'; }
    catch { $('#copyMsg').textContent = 'No se pudo copiar: seleccioná el resumen y copialo a mano.'; }
  };
  listeners.push(() => updateOrder(false));

  // ---------- scroll ----------
  addEventListener('scroll', () => { heroScroll(); drawScroll(); }, { passive: true });
  setColor(colorIdx, true);
  heroScroll();
}
