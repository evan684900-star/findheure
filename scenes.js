/* findheure · décors animés des thèmes (le décor Halloween, lui, est dans index.html)
   Chaque décor = un dessin fixe en SVG (1600 × 900, transformé une seule fois en image)
   + quelques calques animés qui ne bougent qu'avec transform / opacity : fluide même sur un vieil ordinateur de classe.
   La scène est cadrée comme une image « cover » ancrée en bas : 1em = 10 unités du dessin. */
(function () {
  'use strict';
  const W = 1600, H = 900;
  const N = (v) => Math.round(v * 10) / 10;
  const P = (pts) => pts.map(([x, y]) => N(x) + ' ' + N(y)).join(' L');
  const em = (v) => N(v / 10) / 1 + 'em';
  function prng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function seedOf(s) { let a = 7; for (let i = 0; i < s.length; i++) a = (Math.imul(a, 31) + s.charCodeAt(i)) | 0; return a; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const rr = (r, a, b) => a + r() * (b - a);

  // ---------- SVG ----------
  const svg = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
  const URIS = new Map();
  const cached = (key, make) => { let u = URIS.get(key); if (!u) { u = `url("data:image/svg+xml,${encodeURIComponent(make())}")`; URIS.set(key, u); } return u; };
  const stp = ([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null && a !== 1 ? ` stop-opacity="${a}"` : ''}/>`;
  const lg = (id, stops, x2, y2, x1, y1) => `<linearGradient id="${id}" x1="${x1 || 0}" y1="${y1 || 0}" x2="${x2 == null ? 0 : x2}" y2="${y2 == null ? 1 : y2}">${stops.map(stp).join('')}</linearGradient>`;
  const rg = (id, stops, cx, cy, r, extra) => `<radialGradient id="${id}" cx="${cx == null ? 0.5 : cx}" cy="${cy == null ? 0.5 : cy}" r="${r == null ? 0.5 : r}"${extra || ''}>${stops.map(stp).join('')}</radialGradient>`;
  const rect = (x, y, w, h, fill, extra) => `<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" fill="${fill}"${extra || ''}/>`;
  const circ = (x, y, r, fill, extra) => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" fill="${fill}"${extra || ''}/>`;
  const ell = (x, y, rx, ry, fill, extra) => `<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(rx)}" ry="${N(ry)}" fill="${fill}"${extra || ''}/>`;
  const path = (d, fill, extra) => `<path d="${d}" fill="${fill}"${extra || ''}/>`;
  const line = (d, stroke, w, extra) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra || ''}/>`;
  const sky = (id, stops) => `<defs>${lg(id, stops)}</defs>${rect(0, 0, W, H, `url(#${id})`)}`;
  const glow = (id, x, y, r, c, a) => `<defs>${rg(id, [[0, c, a == null ? 0.6 : a], [0.4, c, (a == null ? 0.6 : a) * 0.35], [1, c, 0]])}</defs>${circ(x, y, r, `url(#${id})`)}`;

  // relief : somme de sinus + un peu de bruit, puis lissage (collines) ou lignes brisées (montagnes)
  function profile(r, o) {
    const x0 = o.x0 == null ? -40 : o.x0, x1 = o.x1 == null ? W + 40 : o.x1, n = o.n || 24, f = o.f || [1.2, 2.9, 6.7], w = o.w || [0.55, 0.3, 0.15];
    const ph = f.map(() => r() * Math.PI * 2), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; let v = 0; f.forEach((q, k) => { v += w[k] * Math.sin(t * Math.PI * 2 * q + ph[k]); }); pts.push([x0 + (x1 - x0) * t, o.y - o.amp * (0.5 + 0.5 * v) + (r() - 0.5) * (o.jitter || 0)]); }
    return pts;
  }
  function smooth(pts, base) {
    const b = base == null ? H + 10 : base;
    let d = `M${N(pts[0][0])} ${b} L${N(pts[0][0])} ${N(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [a, c] = pts[i + 1]; d += ` Q${N(x)} ${N(y)} ${N((x + a) / 2)} ${N((y + c) / 2)}`; }
    const L = pts[pts.length - 1]; return d + ` L${N(L[0])} ${N(L[1])} L${N(L[0])} ${b}Z`;
  }
  const hill = (r, o, fill, extra) => path(smooth(profile(r, o), o.base), fill, extra);
  // chaîne de montagnes : pics, face à l'ombre, calottes de neige (découpées sur la montagne)
  function mountains(r, id, o) {
    const n = o.n || 8, x0 = o.x0 == null ? -80 : o.x0, x1 = o.x1 == null ? W + 80 : o.x1, base = o.base == null ? H + 10 : o.base, span = (x1 - x0) / n;
    const pk = [];
    // « valley » : pics plus bas au centre de l'image (là où s'affiche l'heure)
    const k = (x) => (o.valley ? 1 - o.valley * Math.max(0, 1 - Math.abs(x - W / 2) / (W * 0.42)) : 1);
    for (let i = 0; i <= n * 2; i++) { const x = x0 + span * i / 2 + (r() - 0.5) * span * 0.3; pk.push([x, i % 2 ? o.y - o.amp * k(x) * (0.12 + r() * 0.28) : o.y - o.amp * k(x) * (0.55 + r() * 0.45)]); }
    const fine = [];
    for (let i = 0; i < pk.length - 1; i++) { const [ax, ay] = pk[i], [bx, by] = pk[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; fine.push([ax + (bx - ax) * t + (k ? (r() - 0.5) * 8 : 0), ay + (by - ay) * t + (k ? (r() - 0.5) * o.amp * 0.07 : 0)]); } }
    fine.push(pk[pk.length - 1]);
    const d = `M${N(x0)} ${base} L${P(fine)} L${N(x1)} ${base}Z`;
    let s = `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>` + path(d, o.fill);
    let shade = '', snow = '';
    for (let i = 0; i < pk.length; i += 2) {
      const [px, py] = pk[i], nx = pk[i + 1] || [px + span / 2, base], pv = pk[i - 1] || [px - span / 2, base];
      if (o.shade) shade += path(`M${N(px)} ${N(py - 2)} L${N(nx[0] + 30)} ${N(nx[1] + 4)} L${N(nx[0] + 30)} ${base} L${N(px + (nx[0] - px) * 0.25)} ${base}Z`, o.shade);
      if (o.snow) { const sy = py + (Math.min(pv[1], nx[1]) - py) * (o.snowLine || 0.38), z = []; const lx = px - span * 0.55, rx = px + span * 0.55; for (let k = 0; k <= 8; k++) z.push([rx - (rx - lx) * k / 8, sy + (k % 2 ? 10 + r() * 16 : -4 - r() * 8)]); snow += path(`M${N(px)} ${N(py - 6)} L${P(z)}Z`, o.snow); }
    }
    // brume en bas de la chaîne : donne de la profondeur avec le plan suivant
    const haze = o.haze ? `<defs>${lg(id + 'h', [[0, o.haze, 0], [1, o.haze, o.hazeA || 0.55]])}</defs>` + rect(x0, o.y - o.amp * 0.35, x1 - x0, base - (o.y - o.amp * 0.35), `url(#${id}h)`) : '';
    if (shade || snow || haze) s += `<g clip-path="url(#${id})">${shade}${snow}${haze}</g>`;
    return s;
  }
  // sapin (étages de branches), éventuellement enneigé
  function pine(x, y, h, c, o) {
    o = o || {};
    const w = h * (o.w || 0.36), tiers = o.tiers || 4;
    let s = rect(x - h * 0.035, y - h * 0.16, h * 0.07, h * 0.17, o.trunk || c);
    for (let i = 0; i < tiers; i++) {
      const top = y - h + i * h * 0.19, bot = y - h * 0.1 - (tiers - 1 - i) * h * 0.17, hw = w * (0.42 + 0.58 * (i + 1) / tiers);
      s += path(`M${N(x)} ${N(top)} L${N(x + hw)} ${N(bot)} Q${N(x)} ${N(bot - h * 0.05)} ${N(x - hw)} ${N(bot)}Z`, c);
      if (o.light) s += path(`M${N(x)} ${N(top)} L${N(x - hw)} ${N(bot)} Q${N(x - hw * 0.4)} ${N(bot - h * 0.03)} ${N(x - hw * 0.05)} ${N(bot - h * 0.04)}Z`, o.light);
      if (o.snow) s += path(`M${N(x)} ${N(top)} L${N(x + hw * 0.62)} ${N(top + (bot - top) * 0.62)} Q${N(x + hw * 0.2)} ${N(top + (bot - top) * 0.46)} ${N(x)} ${N(top + (bot - top) * 0.56)} Q${N(x - hw * 0.3)} ${N(top + (bot - top) * 0.44)} ${N(x - hw * 0.72)} ${N(top + (bot - top) * 0.66)}Z`, o.snow);
    }
    return s;
  }
  // sapin plus naturel : étages aux bords dentelés (branches), côté éclairé / côté ombre, neige posée sur les branches
  function snowFir(r, x, y, h, c, o) {
    o = o || {};
    const tiers = o.tiers || 5, w = h * (o.w || 0.5), shade = o.shade || 'rgba(0,0,0,.22)', lite = o.light || 'rgba(255,255,255,.07)';
    let snow = '';
    let s = rect(x - h * 0.03, y - h * 0.14, h * 0.06, h * 0.15, o.trunk || '#4a3426');
    for (let i = 0; i < tiers; i++) {
      const top = y - h + i * h * (0.8 / tiers), bot = y - h * 0.09 - (tiers - 1 - i) * h * (0.66 / tiers), hw = w * (0.3 + 0.7 * (i + 1) / tiers), th = bot - top;
      const side = (d) => { const pts = []; const n = 4; for (let k = 1; k <= n; k++) { const f = k / n, ex = x + d * hw * f, ey = top + th * f; pts.push([ex + d * hw * 0.06, ey + th * 0.02], [ex - d * hw * rr(r, 0.08, 0.16), ey - th * rr(r, 0.03, 0.08)]); } pts.pop(); return pts; };
      const R = side(1), Lp = side(-1).reverse();
      const scal = []; const ns = 3 + Math.round(hw / 22); for (let k = 0; k <= ns; k++) { const xx = x + hw - (2 * hw) * (k / ns); scal.push([xx, bot + (k % 2 ? rr(r, 3, 7) : 0) * (h / 200)]); }
      const d = `M${N(x)} ${N(top)}` + R.map(([a, b]) => `L${N(a)} ${N(b)}`).join('') + scal.map(([a, b]) => `L${N(a)} ${N(b)}`).join('') + Lp.map(([a, b]) => `L${N(a)} ${N(b)}`).join('') + 'Z';
      s += path(d, c) + path(`M${N(x)} ${N(top)}` + R.map(([a, b]) => `L${N(a)} ${N(b)}`).join('') + scal.slice(0, Math.ceil(scal.length / 2)).map(([a, b]) => `L${N(a)} ${N(b)}`).join('') + `L${N(x)} ${N(bot)}Z`, shade) + path(`M${N(x)} ${N(top)}L${N(x - hw * 0.55)} ${N(top + th * 0.75)}L${N(x - hw * 0.1)} ${N(top + th * 0.7)}Z`, lite);
      if (o.snow) { let s = '';
        // neige : un chapeau sur la pointe de l'étage et des paquets sur les branches
        s += path(`M${N(x)} ${N(top - 1)}Q${N(x + hw * 0.28)} ${N(top + th * 0.3)} ${N(x + hw * 0.42)} ${N(top + th * 0.42)}Q${N(x + hw * 0.18)} ${N(top + th * 0.36)} ${N(x)} ${N(top + th * 0.4)}Q${N(x - hw * 0.2)} ${N(top + th * 0.34)} ${N(x - hw * 0.46)} ${N(top + th * 0.46)}Q${N(x - hw * 0.26)} ${N(top + th * 0.28)} ${N(x)} ${N(top - 1)}Z`, o.snow);
        for (const dd of [-1, 1]) for (let k = 0; k < 3; k++) { const f = rr(r, 0.4, 0.95), ex = x + dd * hw * f * 0.9, ey = top + th * f - th * 0.08; s += ell(ex, ey, hw * rr(r, 0.14, 0.24), th * 0.08 + 1.5, o.snow) + ell(ex - dd * 2, ey + th * 0.05, hw * 0.12, th * 0.03 + 0.8, 'rgba(120,150,190,.35)'); }
        s += path(`M${N(x - hw)} ${N(bot)}Q${N(x - hw * 0.5)} ${N(bot - th * 0.12)} ${N(x)} ${N(bot - th * 0.05)}Q${N(x + hw * 0.5)} ${N(bot - th * 0.12)} ${N(x + hw)} ${N(bot)}Q${N(x + hw * 0.5)} ${N(bot - th * 0.04)} ${N(x)} ${N(bot + th * 0.02)}Q${N(x - hw * 0.5)} ${N(bot - th * 0.04)} ${N(x - hw)} ${N(bot)}Z`, o.snow, ' opacity=".85"');
        snow += s;
      }
    }
    return s + snow;
  }
  // arbre feuillu : tronc, branches, houppier fait de cercles (ombre, couleur, lumière)
  function leafy(r, x, y, h, o) {
    const tr = o.trunk, R = h * 0.3, cx = x, cy = y - h * 0.66;
    let s = path(`M${N(x - h * 0.05)} ${N(y)} Q${N(x - h * 0.02)} ${N(y - h * 0.3)} ${N(x - h * 0.014)} ${N(y - h * 0.6)} L${N(x + h * 0.014)} ${N(y - h * 0.6)} Q${N(x + h * 0.02)} ${N(y - h * 0.3)} ${N(x + h * 0.05)} ${N(y)}Z`, tr);
    s += line(`M${N(x)} ${N(y - h * 0.38)} Q${N(x - h * 0.08)} ${N(y - h * 0.48)} ${N(x - h * 0.17)} ${N(y - h * 0.6)}`, tr, N(h * 0.022)) + line(`M${N(x)} ${N(y - h * 0.45)} Q${N(x + h * 0.08)} ${N(y - h * 0.55)} ${N(x + h * 0.16)} ${N(y - h * 0.64)}`, tr, N(h * 0.02));
    const blobs = []; for (let i = 0; i < (o.n || 16); i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; blobs.push([cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d * 0.82, R * (0.3 + r() * 0.22)]); }
    if (o.shadow) s += blobs.map(([bx, by, br]) => circ(bx + br * 0.18, by + br * 0.22, br, o.shadow)).join('');
    s += blobs.map(([bx, by, br]) => circ(bx, by, br, pick(r, o.cols))).join('');
    if (o.light) s += blobs.filter(([bx, by]) => bx < cx && by < cy + R * 0.2).map(([bx, by, br]) => circ(bx - br * 0.25, by - br * 0.3, br * 0.45, o.light)).join('');
    if (o.dots) for (let i = 0; i < o.dots.n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 1.1; s += circ(cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d * 0.8, o.dots.r * (0.6 + r() * 0.8), pick(r, o.dots.c)); }
    return s;
  }
  // arbre d'automne lointain, net : tronc effilé, couronne ronde bosselée (ou peuplier), ombre portée et reflet
  function autumnTree(r, x, b, h, cols, kind, far) {
    const c = pick(r, cols), trunk = far ? '#4b2a22' : '#3d1f15';
    let s = ell(x + h * 0.06, b + 1, h * 0.2, h * 0.035, 'rgba(40,12,6,.32)');
    const top = kind === 'poplar' ? b - h * 0.4 : b - h * 0.52;
    s += path(`M${N(x - h * 0.04)} ${N(b)}Q${N(x - h * 0.018)} ${N((b + top) / 2)} ${N(x - h * 0.01)} ${N(top)}L${N(x + h * 0.01)} ${N(top)}Q${N(x + h * 0.018)} ${N((b + top) / 2)} ${N(x + h * 0.04)} ${N(b)}Z`, trunk);
    if (kind === 'poplar') {
      const cy = b - h * 0.62, rx = h * 0.13, ry = h * 0.38;
      s += ell(x + h * 0.025, cy + h * 0.03, rx, ry, 'rgba(60,20,10,.35)') + ell(x, cy, rx, ry, c) + ell(x - rx * 0.35, cy - ry * 0.3, rx * 0.4, ry * 0.42, 'rgba(255,225,160,.22)');
      return s;
    }
    const cy = b - h * 0.68, rx = h * 0.27, ry = h * 0.24, bumps = [];
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + k / 7 * Math.PI * 2 + rr(r, -0.2, 0.2); bumps.push([x + Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.72, h * rr(r, 0.12, 0.15)]); }
    const crown = (dx, dy, fill) => ell(x + dx, cy + dy, rx, ry, fill) + bumps.map(([bx, by, br]) => circ(bx + dx, by + dy, br, fill)).join('');
    s += crown(h * 0.03, h * 0.04, 'rgba(60,20,10,.38)') + crown(0, 0, c);
    s += circ(x - rx * 0.38, cy - ry * 0.42, h * 0.11, 'rgba(255,225,160,.22)') + circ(x + rx * 0.3, cy + ry * 0.35, h * 0.12, 'rgba(70,20,10,.16)');
    return s;
  }
  // nuage : boules + base arrondie (option : ombre dessous, reflet clair dessus)
  function cloud(x, y, k, fill, shade, hi) {
    const c = [[0, 0, 46], [-58, 14, 34], [60, 12, 38], [-24, -22, 36], [30, -26, 40], [-98, 24, 22], [100, 24, 24]];
    const g = (f, dx, dy, s) => `<g fill="${f}">${c.map(([a, b, q]) => `<circle cx="${N(x + (a + dx) * k)}" cy="${N(y + (b + dy) * k)}" r="${N(q * k * s)}"/>`).join('')}<rect x="${N(x + (dx - 112) * k)}" y="${N(y + (dy + 8) * k)}" width="${N(224 * k)}" height="${N(38 * k)}" rx="${N(19 * k)}"/></g>`;
    return (shade ? g(shade, 4, 7, 1) : '') + g(fill, 0, 0, 1) + (hi ? g(hi, -6, -8, 0.62) : '');
  }
  function starsSvg(r, n, o) {
    o = o || {}; let s = '';
    for (let i = 0; i < n; i++) { const z = (o.min || 0.6) + Math.pow(r(), 3) * ((o.max || 2.2) - (o.min || 0.6)); s += circ(rr(r, o.x0 || 0, o.x1 == null ? W : o.x1), rr(r, o.y0 || 0, o.y1 == null ? 480 : o.y1), z, o.c || '#ffffff', ` opacity="${N(0.3 + r() * 0.7)}"`); }
    return s;
  }
  function moonSvg(id, x, y, R, c1, c2, glowA) {
    c1 = c1 || '#fffbea'; c2 = c2 || '#f2dc9e';
    return `<defs>${rg(id + 'g', [[0, c1, glowA == null ? 0.45 : glowA], [0.3, c1, (glowA == null ? 0.45 : glowA) * 0.4], [1, c1, 0]])}${rg(id + 'b', [[0, '#ffffff'], [0.55, c1], [1, c2]], 0.38, 0.36, 0.7)}</defs>`
      + circ(x, y, R * 3.4, `url(#${id}g)`) + circ(x, y, R, `url(#${id}b)`)
      + circ(x + R * 0.28, y + R * 0.18, R * 0.17, c2, ' opacity=".55"') + circ(x - R * 0.3, y + R * 0.38, R * 0.11, c2, ' opacity=".5"') + circ(x - R * 0.12, y - R * 0.34, R * 0.13, c2, ' opacity=".45"') + circ(x + R * 0.42, y - R * 0.3, R * 0.07, c2, ' opacity=".5"');
  }
  // rangée d'immeubles avec fenêtres allumées
  function skyline(r, o) {
    let s = '', x = o.x0 == null ? -20 : o.x0;
    const x1 = o.x1 == null ? W + 20 : o.x1;
    while (x < x1) {
      const w = rr(r, o.minW, o.maxW), h = rr(r, o.minH, o.maxH), top = o.y - h;
      s += rect(x, top, w + 1, h + 30, o.fill);
      const roof = r();
      if (o.roofs && roof < 0.18) s += rect(x + w * 0.3, top - h * 0.12, w * 0.4, h * 0.12 + 1, o.fill);
      else if (o.roofs && roof < 0.3) s += line(`M${N(x + w / 2)} ${N(top)} V${N(top - 26 - r() * 30)}`, o.fill, 2.5);
      else if (o.roofs && roof < 0.38) s += path(`M${N(x - 1)} ${N(top + 1)} L${N(x + w / 2)} ${N(top - w * 0.45)} L${N(x + w + 1)} ${N(top + 1)}Z`, o.fill);
      if (o.win) {
        const ww = o.winW || 5, wh = o.winH || 8, gx = o.gapX || 6, gy = o.gapY || 7;
        for (let wy = top + 10; wy < o.y - 12; wy += wh + gy) for (let wx = x + 6; wx < x + w - ww - 4; wx += ww + gx) if (r() < (o.winP || 0.35)) s += rect(wx, wy, ww, wh, pick(r, o.win));
      }
      x += w + rr(r, 0, o.gap || 5);
    }
    return s;
  }
  // herbe : brins fins
  function grass(r, n, o) { let s = ''; for (let i = 0; i < n; i++) { const x = rr(r, o.x0, o.x1), y = rr(r, o.y0, o.y1), h = rr(r, o.h[0], o.h[1]), b = (r() - 0.5) * h * 0.6; s += line(`M${N(x)} ${N(y)} Q${N(x + b * 0.3)} ${N(y - h * 0.6)} ${N(x + b)} ${N(y - h)}`, pick(r, o.c), o.w || 1.6); } return s; }
  // fleur simple (pétales autour d'un cœur)
  function flower(x, y, k, petal, heart, n) { let s = ''; const m = n || 5; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; s += ell(x + Math.cos(a) * 5 * k, y + Math.sin(a) * 5 * k, 4.2 * k, 2.6 * k, petal, ` transform="rotate(${N(a * 180 / Math.PI)} ${N(x + Math.cos(a) * 5 * k)} ${N(y + Math.sin(a) * 5 * k)})"`); } return s + circ(x, y, 2.6 * k, heart); }
  function tulip(x, y, h, c, leaf) { return line(`M${N(x)} ${N(y)} Q${N(x + 3)} ${N(y - h * 0.5)} ${N(x)} ${N(y - h)}`, leaf, 2.4) + path(`M${N(x - 2)} ${N(y - h * 0.25)} Q${N(x - 14)} ${N(y - h * 0.5)} ${N(x - 9)} ${N(y - h * 0.8)} Q${N(x - 4)} ${N(y - h * 0.5)} ${N(x - 2)} ${N(y - h * 0.25)}Z`, leaf) + path(`M${N(x - 8)} ${N(y - h)} Q${N(x - 9)} ${N(y - h - 16)} ${N(x - 4)} ${N(y - h - 18)} L${N(x)} ${N(y - h - 12)} L${N(x + 4)} ${N(y - h - 18)} Q${N(x + 9)} ${N(y - h - 16)} ${N(x + 8)} ${N(y - h)} Q${N(x)} ${N(y - h + 6)} ${N(x - 8)} ${N(y - h)}Z`, c); }

  // ---------- petites images (sprites) ----------
  const SP = {
    dot: (c) => svg('0 0 20 20', `<defs>${rg('d', [[0, c, 1], [0.45, c, 0.9], [1, c, 0]])}</defs>${circ(10, 10, 10, 'url(#d)')}`),
    flake: (c) => svg('0 0 20 20', `<g stroke="${c}" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M10 1.5V18.5M2.6 5.75L17.4 14.25M2.6 14.25L17.4 5.75"/><path d="M10 5L7.8 2.9M10 5L12.2 2.9M10 15L7.8 17.1M10 15L12.2 17.1M5.7 7.5L2.9 7.9M5.7 7.5L4.8 4.8M14.3 12.5L17.1 12.1M14.3 12.5L15.2 15.2M14.3 7.5L15.2 4.8M14.3 7.5L17.1 7.9M5.7 12.5L4.8 15.2M5.7 12.5L2.9 12.1" stroke-width="1.1"/></g>`),
    maple: (c, v) => svg('0 0 40 40', path('M20 2L23 11L29 7L28 15L37 14L31 21L35 24L25 26L26 33L21 29L20.6 38H19.4L19 29L14 33L15 26L5 24L9 21L3 14L12 15L11 7L17 11Z', c) + line('M20 37V12M20 25L12 17M20 25L28 17', v || 'rgba(0,0,0,.18)', 0.9)),
    oak: (c, v) => svg('0 0 40 40', path('M20 3C25 5 23 9 27 10C32 11 28 15 31 17C35 19 30 22 31 25C32 29 26 28 24 31C22 33 21 36 20 38C19 36 18 33 16 31C14 28 8 29 9 25C10 22 5 19 9 17C12 15 8 11 13 10C17 9 15 5 20 3Z', c) + line('M20 38V8M20 18L14 13M20 18L26 13M20 26L13 21M20 26L27 21', v || 'rgba(0,0,0,.18)', 0.9)),
    leaf: (c, v) => svg('0 0 40 40', path('M20 3C31 10 33 26 20 37C7 26 9 10 20 3Z', c) + line('M20 37V7M20 18L14 13M20 18L26 13M20 27L13 21M20 27L27 21', v || 'rgba(0,0,0,.18)', 0.9)),
    petal: (c, d) => svg('0 0 20 20', path('M10 18.5C2.5 13.5 1.5 6 6.5 2.2L10 5.2L13.5 2.2C18.5 6 17.5 13.5 10 18.5Z', c) + line('M10 16V8', d || 'rgba(190,60,110,.35)', 0.8)),
    heart: (c, hl) => svg('0 0 20 20', path('M10 18C2 12 0.5 7 3 4C5.8 0.8 9 2 10 5C11 2 14.2 0.8 17 4C19.5 7 18 12 10 18Z', c) + (hl ? path('M5.2 5.2C6.2 4.2 7.6 4.3 8.2 5', 'none', ` stroke="${hl}" stroke-width="1.4" stroke-linecap="round"`) : '')),
    hballoon: (c, d) => svg('0 0 40 90', line('M20 34Q16 50 22 62Q27 74 19 89', 'rgba(255,255,255,.75)', 1) + path('M20 35C6 25 1 15 5 8C9 1 17 2 20 9C23 2 31 1 35 8C39 15 34 25 20 35Z', c) + path('M18 35L22 35L21 38L19 38Z', d) + path('M10 9C12 6.5 15 6.5 16.5 8.5', 'none', ' stroke="rgba(255,255,255,.7)" stroke-width="2.4" stroke-linecap="round"')),
    balloon: (c, d) => svg('0 0 40 90', line('M20 50Q16 62 22 72Q27 80 19 89', 'rgba(255,255,255,.7)', 1) + ell(20, 24, 17, 22, c) + path('M17 45L23 45L21.5 50L18.5 50Z', d) + ell(13, 15, 4, 7, 'rgba(255,255,255,.5)', ' transform="rotate(25 13 15)"')),
    // ailes séparées (épaule à droite du dessin) et corps : l'aile pivote à l'épaule pour battre
    wingBird: (c) => svg('0 0 24 20', path('M24 9Q15 1 1 5Q8 6.5 12 9Q17 11.6 24 14Z', c)),
    bodyBird: (c) => svg('0 0 16 10', ell(8, 5.4, 6.6, 3.2, c)),
    wingGull: () => svg('0 0 26 22', path('M26 10Q15 1 1 8Q9 8.6 14 11Q19 12.6 26 15Z', '#ffffff', ' stroke="#9aa9b4" stroke-width="1"') + path('M1 8Q4 5.6 8 5.2L6.4 8.6Z', '#3b4651')),
    bodyGull: () => svg('0 0 16 12', ell(8, 6, 6.4, 3.2, '#ffffff', ' stroke="#9aa9b4" stroke-width=".8"') + path('M13.6 5.6L16 6.4L13.6 7.1Z', '#f4a62a')),
    wingBat: (c) => svg('0 0 26 20', path('M26 8Q17 1 1 4Q3.5 8.5 2.5 13Q6.5 10.5 9.5 13.5Q12.5 10.5 16 14Q19 11.5 26 13Z', c)),
    bodyBat: (c) => svg('0 0 12 14', ell(6, 8.2, 3.8, 5, c) + path('M3 4.6L3.8 0.6L5.6 3.8Z M9 4.6L8.2 0.6L6.4 3.8Z', c)),
    bird: (c) => svg('0 0 40 20', path('M1 9Q9 0.5 20 10Q31 0.5 39 9Q31 5 20 14Q9 5 1 9Z', c)),
    gull: () => svg('0 0 50 22', path('M1 11Q12 1 25 12Q38 1 49 11Q38 7 25 16Q12 7 1 11Z', '#ffffff', ' stroke="#9aa9b4" stroke-width="1"') + path('M1 11Q4 8 7 7L5 11Z', '#3b4651') + path('M49 11Q46 8 43 7L45 11Z', '#3b4651') + ell(25, 13.5, 3.2, 2.2, '#ffffff') + path('M27.5 13.5L31 14.2L27.5 15Z', '#f3a531')),
    butterfly: (a, b, k) => svg('0 0 40 32', path('M20 15C14 3 3 0 2 7C1 13 9 16 19 16Z', a) + path('M20 15C26 3 37 0 38 7C39 13 31 16 21 16Z', a) + path('M19 17C10 17 5 23 8 28C11 31 17 25 19.5 18Z', b) + path('M21 17C30 17 35 23 32 28C29 31 23 25 20.5 18Z', b) + circ(9, 8, 2.2, 'rgba(255,255,255,.55)') + circ(31, 8, 2.2, 'rgba(255,255,255,.55)') + ell(20, 17, 1.4, 8, k || '#2b2118') + line('M20 9Q17 4 15 3M20 9Q23 4 25 3', k || '#2b2118', 0.9)),
    bee: () => svg('0 0 34 26', ell(13, 6, 8, 5, 'rgba(255,255,255,.75)', ' transform="rotate(-20 13 6)"') + ell(21, 6, 7, 4.5, 'rgba(255,255,255,.65)', ' transform="rotate(20 21 6)"') + ell(17, 16, 11, 8, '#ffcc33') + path('M12 9.2Q13.5 16 12 22.8L15.5 23.8Q17 16 15.5 8.2Z', '#2d2016') + path('M19.5 8.2Q21 16 19.5 23.8L23 22.6Q24.5 16 23 9.4Z', '#2d2016') + circ(27, 14, 1.4, '#2d2016') + path('M5.5 16L2 17.2L5.6 18.4Z', '#2d2016')),
    fish: (a, b, eye) => svg('0 0 64 36', path('M46 18L63 5Q58 18 63 31Z', b) + path('M4 18C10 4 30 1 46 18C30 35 10 32 4 18Z', a) + path('M22 6Q28 0 36 4L34 8Z', b) + path('M24 30Q30 35 36 31L32 28Z', b) + path('M28 5Q24 18 28 31', 'none', ` stroke="${b}" stroke-width="2.6" opacity=".7"`) + path('M38 9Q35 18 38 27', 'none', ` stroke="${b}" stroke-width="2.2" opacity=".6"`) + circ(13, 15, 3.4, '#ffffff') + circ(12.4, 15, 1.9, eye || '#14213d') + path('M5.5 21Q8 22.5 10.5 21.5', 'none', ' stroke="rgba(0,0,0,.35)" stroke-width="1" stroke-linecap="round"')),
    pfish: (a, b) => svg('0 0 92 54', path('M66 27L90 9L84 27L90 45Z', b) + path('M3 27C12 8 42 3 66 27C42 51 12 46 3 27Z', a, ' stroke="rgba(0,0,0,.25)" stroke-width="1.2"') + line('M22 10L30 27L22 44M40 7L48 27L40 47M56 17L62 27L56 37', 'rgba(0,0,0,.16)', 1.2) + circ(15, 23, 4, '#ffffff', ' stroke="#222" stroke-width="1"') + circ(14.4, 23, 2, '#222') + path('M6 31Q11 35 16 32', 'none', ' stroke="#222" stroke-width="1.4" stroke-linecap="round"') + rect(30, 0, 14, 22, 'rgba(255,255,230,.62)', ' transform="rotate(18 37 11)" stroke="rgba(200,190,150,.5)" stroke-width=".6"')),
    bubble: () => svg('0 0 20 20', circ(10, 10, 8.6, 'rgba(255,255,255,.08)', ' stroke="rgba(255,255,255,.7)" stroke-width="1.2"') + path('M5.2 8.2Q6 5.4 8.8 4.8', 'none', ' stroke="rgba(255,255,255,.9)" stroke-width="1.5" stroke-linecap="round"')),
    note1: (c) => svg('0 0 26 40', ell(8.5, 32, 7.5, 5.5, c, ' transform="rotate(-22 8.5 32)"') + rect(14, 4, 2.6, 28, c) + path('M14.5 4Q22 8 24 15Q25 21 21 25Q23 18 15.5 13Z', c)),
    note2: (c) => svg('0 0 40 40', ell(8, 32, 7, 5.2, c, ' transform="rotate(-22 8 32)"') + ell(30, 28, 7, 5.2, c, ' transform="rotate(-22 30 28)"') + rect(13, 6, 2.6, 26, c) + rect(35, 2, 2.6, 26, c) + path('M13 6L37.6 2V8.5L13 12.5Z', c)),
    sparkle: (c) => svg('0 0 20 20', path('M10 0C10.8 6.6 13.4 9.2 20 10C13.4 10.8 10.8 13.4 10 20C9.2 13.4 6.6 10.8 0 10C6.6 9.2 9.2 6.6 10 0Z', c)),
    sleigh: (c, g) => svg('0 0 330 90', line('M104 56L300 44', c, 1.4) + '<g transform="translate(126 0)">' + [0, 62, 124].map((x) => path(`M${x + 10} 50C${x + 12} 42 ${x + 22} 40 ${x + 34} 41C${x + 40} 41 ${x + 44} 36 ${x + 46} 31L${x + 50} 26L${x + 56} 28L${x + 54} 33C${x + 54} 38 ${x + 50} 44 ${x + 44} 48C${x + 42} 54 ${x + 36} 56 ${x + 28} 56L${x + 34} 68L${x + 30} 69L${x + 22} 57L${x + 16} 57L${x + 6} 66L${x + 3} 64L${x + 10} 55C${x + 6} 55 ${x + 2} 53 ${x} 52Z`, c) + line(`M${x + 50} 27L${x + 47} 16M${x + 48} 21L${x + 43} 17M${x + 49} 19L${x + 53} 13M${x + 54} 27L${x + 58} 18M${x + 57} 21L${x + 62} 18`, c, 1.6)).join('') + '</g><g transform="translate(-194 0)">' + path('M206 64Q200 44 214 40L266 40Q282 40 286 26L298 24Q300 60 268 64Z', c) + line('M196 74L282 74Q300 74 304 62', c, 2.4) + line('M220 64V74M262 64V74', c, 2) + circ(236, 32, 11, c) + path('M228 24Q234 6 248 14L242 24Z', c) + circ(266, 30, 12, c) + (g ? circ(250, 15, 2, g) : '') + '</g>'),
    present: (a, b) => svg('0 0 40 40', rect(4, 12, 32, 26, a) + rect(2, 8, 36, 8, a) + rect(17, 8, 6, 30, b) + rect(2, 10, 36, 3, 'rgba(0,0,0,.12)') + path('M20 8C14 0 8 2 10 6C11 8 16 8 20 8C24 8 29 8 30 6C32 2 26 0 20 8Z', b)),
    plane: (c, d) => svg('0 0 60 30', path('M2 16L58 2L22 22Z', c) + path('M22 22L58 2L28 28Z', d) + path('M22 22L26 16L58 2Z', 'rgba(0,0,0,.08)')),
  };
  const spr = (name, ...a) => cached('sp|' + name + '|' + a.join('|'), () => SP[name](...a));

  // ---------- animations (keyframes communs) ----------
  const CSS = [
    '@keyframes fhs-move{from{transform:translate3d(var(--x0,0em),var(--y0,0em),0) rotate(var(--r0,0deg))}to{transform:translate3d(var(--x1,0em),var(--y1,0em),0) rotate(var(--r1,0deg))}}',
    '@keyframes fhs-movef{0%{transform:translate3d(var(--x0,0em),var(--y0,0em),0) rotate(var(--r0,0deg));opacity:0}10%{opacity:var(--op,1)}85%{opacity:var(--op,1)}100%{transform:translate3d(var(--x1,0em),var(--y1,0em),0) rotate(var(--r1,0deg));opacity:0}}',
    '@keyframes fhs-sway{0%,100%{transform:translate3d(calc(var(--sw,1em) * -1),0,0) rotate(calc(var(--sr,0deg) * -1))}50%{transform:translate3d(var(--sw,1em),0,0) rotate(var(--sr,0deg))}}',
    '@keyframes fhs-rock{0%,100%{transform:rotate(calc(var(--a,4deg) * -1))}50%{transform:rotate(var(--a,4deg))}}',
    '@keyframes fhs-bob{0%,100%{transform:translate3d(0,0,0) rotate(0deg)}50%{transform:translate3d(var(--bx,0em),var(--by,-1em),0) rotate(var(--br,0deg))}}',
    '@keyframes fhs-tw{0%,100%{opacity:var(--o1,1)}50%{opacity:var(--o0,.15)}}',
    '@keyframes fhs-spin{to{transform:rotate(360deg)}}',
    '@keyframes fhs-spinr{to{transform:rotate(-360deg)}}',
    '@keyframes fhs-wing{0%{transform:rotate(var(--wu,36deg)) scaleY(.8);animation-timing-function:cubic-bezier(.5,0,.35,1)}42%{transform:rotate(var(--wd,-26deg)) scaleY(1);animation-timing-function:cubic-bezier(.4,0,.6,1)}100%{transform:rotate(var(--wu,36deg)) scaleY(.8)}}',
    '@keyframes fhs-wbob{0%,100%{transform:translateY(var(--wb,7%))}42%{transform:translateY(calc(var(--wb,7%) * -1))}}',
    '@keyframes fhs-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(var(--f,.3))}}',
    '@keyframes fhs-flapx{0%,100%{transform:scaleX(1)}50%{transform:scaleX(var(--f,.25))}}',
    '@keyframes fhs-burst{0%{transform:scale(.04);opacity:0}4%{opacity:1}42%{opacity:1}66%{transform:scale(1) translate3d(0,.8em,0);opacity:0}100%{transform:scale(1) translate3d(0,.8em,0);opacity:0}}',
    '@keyframes fhs-rocket{0%{transform:translate3d(0,0,0);opacity:0}3%{opacity:1}25%{opacity:1}29%{transform:translate3d(0,var(--ry,-30em),0);opacity:0}100%{transform:translate3d(0,var(--ry,-30em),0);opacity:0}}',
    '@keyframes fhs-scroll{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--sx,-50%),var(--sy,0),0)}}',
    '@keyframes fhs-flick{0%,100%{opacity:1}6%{opacity:.35}8%{opacity:1}50%{opacity:1}51%{opacity:.2}53%{opacity:.9}55%{opacity:.35}57%{opacity:1}}',
    '@keyframes fhs-flow{0%{transform:translate3d(0,0,0) scale(var(--k0,1)) rotate(var(--r0,0deg));opacity:0}12%{opacity:var(--op,1)}80%{opacity:var(--op,1)}100%{transform:translate3d(var(--x1,0em),var(--y1,0em),0) scale(var(--k1,1)) rotate(var(--r1,0deg));opacity:0}}',
    '@keyframes fhs-flame{0%,100%{transform:scale(1,1) skewX(0deg)}20%{transform:scale(.9,1.12) skewX(-4deg)}45%{transform:scale(1.06,.88) skewX(3deg)}70%{transform:scale(.95,1.08) skewX(-2deg)}}',
    '@keyframes fhs-glowf{0%,100%{opacity:.85}12%{opacity:.68}30%{opacity:.95}48%{opacity:.74}66%{opacity:1}82%{opacity:.78}}',
    '@keyframes fhs-pulse{0%,100%{transform:scale(1);opacity:var(--o1,1)}50%{transform:scale(var(--s,1.15));opacity:var(--o0,.6)}}',
    '@keyframes fhs-shoot{0%{transform:translate3d(0,0,0) rotate(var(--ang,20deg));opacity:0}1.5%{opacity:1}6%{transform:translate3d(var(--x1,40em),var(--y1,15em),0) rotate(var(--ang,20deg));opacity:0}100%{transform:translate3d(var(--x1,40em),var(--y1,15em),0) rotate(var(--ang,20deg));opacity:0}}',
    '@keyframes fhs-hop{0%,40%,100%{transform:translate3d(0,0,0) scale(1,1)}10%{transform:translate3d(0,0,0) scale(1.08,.9)}22%{transform:translate3d(0,var(--hy,-2em),0) scale(.96,1.05)}34%{transform:translate3d(0,0,0) scale(1.06,.92)}}',
    '@keyframes fhs-blink{0%,49%{opacity:1}50%,100%{opacity:0}}',
    '@keyframes fhs-storm{0%,86%,100%{opacity:0}87%{opacity:.34}89%{opacity:.08}90.5%{opacity:.24}94%{opacity:0}}',
    '@keyframes fhs-fw{0%,29%{transform:scale(.03);opacity:0}30%{transform:scale(.06);opacity:1}46%{transform:scale(.92);opacity:1}62%{opacity:.85}80%{transform:scale(1) translate3d(0,1em,0);opacity:0}100%{transform:scale(1) translate3d(0,1em,0);opacity:0}}',
    '@keyframes fhs-rk{0%{transform:translate3d(0,0,0);opacity:0}2%{opacity:1}27%{opacity:1}29.5%{transform:translate3d(0,var(--ry,-30em),0);opacity:0}100%{transform:translate3d(0,var(--ry,-30em),0);opacity:0}}',
    '@keyframes fhs-flash{0%,29%{opacity:0}32%{opacity:var(--o1,.7)}55%,100%{opacity:0}}',
  ].join('');
  function injectCss() { if (typeof document === 'undefined' || document.getElementById('fhs-css')) return; const st = document.createElement('style'); st.id = 'fhs-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ---------- objets qui réagissent quand on clique dessus ----------
  // décor -> clé de l'élément (sans son numéro) -> action, éventuellement suivie d'un effet (« hop:hearts »)
  //   stop   : s'arrête quelques secondes puis repart (véhicules)     zoom : file à toute vitesse un instant (oiseaux, bateaux…)
  //   spin   : tourne beaucoup plus vite un instant (roues, moulins)   hop  : fait un bond       wiggle : se secoue
  // le clic est géré par la page (index.html) : elle cherche l'objet sous le doigt, même quand il bouge
  const TAPMAP = {
    london: { bus: 'stop', cab: 'stop', eye: 'spin', flag: 'wiggle', gl: 'zoom' },
    iso: { car: 'stop', mill: 'spin', bal: 'hop' },
    neon: { car: 'zoom' },
    summer: { boat: 'zoom', crab: 'hop', gl: 'zoom' },
    xmas: { sleigh: 'zoom:gold', star: 'spin:gold' },
    autumn: { birds: 'zoom' },
    spring: { bee: 'zoom' },
    easter: { ch: 'hop:hearts' },
    glacier: { pg: 'hop', ib: 'wiggle' },
    april: { jelly: 'hop', ray: 'zoom', fi: 'zoom' },
    arcade: { ufo: 'zoom:pixels', ship: 'hop', army: 'wiggle' },
    cosmos: { sat: 'zoom', astro: 'spin' },
    gotham: { bt: 'zoom', sig: 'wiggle' },
    music: { eq: 'zoom', mus: 'hop', dr: 'wiggle', disco: 'spin:gold' },
    brutal: { ast: 'spin' },
    candy: { lo: 'spin:sprinkles' },
    terminal: { mon: 'wiggle' },
    bastille: { flag: 'wiggle' },
    gothic: { cg: 'wiggle' },
    paper: { pl: 'zoom' },
    rainwood: { frog: 'hop', snail: 'wiggle', umb: 'wiggle' },
    vineyard: { tractor: 'stop', bal: 'hop', bd: 'zoom', crate: 'hop' },
    orchard: { sc: 'wiggle:leaves', sq: 'hop', cr: 'zoom' },
    alpine: { cab: 'stop', sm: 'wiggle:snow', ski: 'hop' },
    polar: { bear: 'hop', ow: 'zoom' },
    skating: { sk: 'hop', stall: 'wiggle:snow' },
    zen: { koi: 'zoom', lan: 'wiggle' },
    farm: { cow: 'hop:hearts', sheep: 'hop', hen: 'zoom', tractor: 'stop' },
    kites: { kite: 'spin', mill: 'spin', bd: 'zoom', kid: 'hop' },
    camping: { fire: 'hop:confetti', owl: 'wiggle', tent: 'wiggle', ff: 'zoom' },
    tropical: { fish: 'zoom', turtle: 'zoom', sail: 'zoom' },
    fair: { wheel: 'spin', horse: 'hop', cotton: 'wiggle:hearts', gl: 'zoom' },
  };
  const tapOf = (id, k) => { const m = TAPMAP[id]; return m ? m[String(k).replace(/\d+$/, '')] : undefined; };

  // ---------- registre des décors ----------
  const SC = {};
  const ids = [];
  const def = (id, sc) => { SC[id] = sc; ids.push(id); };

  // outils passés à chaque décor : en mode « rendu » ils créent des éléments React, en mode « aperçu » ils collectent le SVG
  function tools(E, id, o, mode) {
    const bodies = [], colorKey = [o.bg1, o.bg2, o.bg3].join(',');
    const keyed = (k) => id + '-' + k;
    const t = {
      E: mode === 'preview' ? () => null : E, id, o, preview: mode === 'preview', bodies,
      r: (k) => prng(seedOf(id + '|' + k)),
      // dessin fixe plein cadre
      art: (k, fn) => {
        if (mode === 'preview') { bodies.push(fn(keyed(k))); return null; }
        return E('div', { key: 'art-' + k, style: { position: 'absolute', inset: 0, backgroundImage: cached('art|' + id + '|' + k + '|' + colorKey, () => svg(`0 0 ${W} ${H}`, fn(keyed(k)))), backgroundSize: '100% 100%' } });
      },
      // élément libre (positions et tailles en unités du dessin)
      el: (k, st, kids) => (mode === 'preview' ? null : E('div', { key: k, style: st, 'data-fhtap': tapOf(id, k) }, kids)),
      still: (svgBody) => { if (mode === 'preview') bodies.push(svgBody); return null; },
      img: (url, st) => ({ position: 'absolute', backgroundImage: url, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat', ...st }),
      // liste d'éléments tirés au hasard une fois pour toutes
      n: (k, count, mk) => { const r = prng(seedOf(id + '#' + k)); return Array.from({ length: count }, (_, i) => mk(r, i)); },
    };
    return t;
  }
  // oiseau (ou mouette, chauve-souris) qui bat vraiment des ailes : deux ailes qui pivotent à l'épaule, un corps qui monte et descend
  const WINGS = { bird: { wu: 38, wd: -28, body: [34, 46] }, gull: { wu: 28, wd: -20, body: [32, 48] }, bat: { wu: 46, wd: -36, body: [24, 64] } };
  function flyer(E, kind, color, dur, delay, style) {
    const k = WINGS[kind] || WINGS.bird, wing = kind === 'gull' ? spr('wingGull') : kind === 'bat' ? spr('wingBat', color) : spr('wingBird', color);
    const body = kind === 'gull' ? spr('bodyGull') : kind === 'bat' ? spr('bodyBat', color) : spr('bodyBird', color);
    const anim = `fhs-wing ${N(dur)}s ${N(delay)}s infinite`, half = (key, flip) => E('div', { key, style: { position: 'absolute', top: 0, left: flip ? '50%' : 0, width: '50%', height: '100%', transform: flip ? 'scaleX(-1)' : undefined } },
      E('div', { style: { position: 'absolute', inset: 0, backgroundImage: wing, backgroundSize: '100% 100%', transformOrigin: '100% 58%', '--wu': k.wu + 'deg', '--wd': k.wd + 'deg', animation: anim } }));
    return E('div', { style: { position: 'absolute', ...style } },
      E('div', { style: { position: 'absolute', inset: 0, animation: `fhs-wbob ${N(dur)}s ease-in-out ${N(delay)}s infinite` } },
        half('l', false), half('r', true),
        E('div', { style: { position: 'absolute', left: (50 - k.body[0] / 2) + '%', top: (58 - k.body[1] / 2) + '%', width: k.body[0] + '%', height: k.body[1] + '%', backgroundImage: body, backgroundSize: '100% 100%' } })));
  }
  // particules qui tombent / montent / traversent : un porteur qui se déplace, un enfant qui oscille et porte l'image
  function drift(t, key, list) {
    if (t.preview) return [];
    const E = t.E;
    const tap = tapOf(t.id, key);
    return list.map((p, i) => E('div', { key: key + i, 'data-fhtap': tap, style: { position: 'absolute', left: em(p.x), top: em(p.y), width: em(p.w), height: em(p.h == null ? p.w : p.h), '--x0': em(p.x0 || 0), '--y0': em(p.y0 || 0), '--x1': em(p.x1 || 0), '--y1': em(p.y1 || 0), '--r0': (p.r0 || 0) + 'deg', '--r1': (p.r1 || 0) + 'deg', '--op': p.op == null ? 1 : p.op, opacity: p.fade ? 0 : p.op, animation: `${p.fade ? 'fhs-movef' : 'fhs-move'} ${N(p.dur)}s ${p.ease || 'linear'} ${N(p.dl || 0)}s infinite`, zIndex: p.z } },
      E('div', { style: { width: '100%', height: '100%', '--sw': em(p.sw || 0), '--sr': (p.sr || 0) + 'deg', animation: p.sw || p.sr ? `fhs-sway ${N(p.swd || 3)}s ease-in-out ${N(-(p.dl || 0) * 0.7)}s infinite` : undefined } },
        p.wing ? flyer(E, p.wing, p.wc, p.flap || 0.6, -(i * 0.37 % 1), { inset: 0, transform: p.flip ? 'scaleX(-1)' : undefined }) : E('div', { style: { width: '100%', height: '100%', ...(p.img ? { backgroundImage: p.img, backgroundSize: '100% 100%' } : { background: p.bg }), borderRadius: p.round, '--f': p.f, animation: p.flap ? `${p.flapx ? 'fhs-flapx' : 'fhs-flap'} ${N(p.flap)}s ease-in-out infinite` : undefined, transform: p.flip ? 'scaleX(-1)' : undefined } }))));
  }

  // ======================================================================
  //                             LES DÉCORS
  // ======================================================================

  // neige à plusieurs profondeurs (loin : petits points lents ; près : gros flocons flous)
  function snowfall(t, key, o) {
    o = o || {};
    const dot = spr('dot', o.c || '#ffffff'), flake = spr('flake', o.c || '#ffffff');
    const far = t.n(key + 'f', o.far == null ? 34 : o.far, (r) => ({ x: r() * 1640 - 20, y: -30, w: rr(r, 4, 7), y1: 960, x1: rr(r, -60, 60), dur: rr(r, 16, 26), dl: -r() * 26, sw: rr(r, 1, 2.5), swd: rr(r, 3, 6), op: rr(r, 0.45, 0.8), img: dot }));
    const near = t.n(key + 'n', o.near == null ? 14 : o.near, (r) => ({ x: r() * 1640 - 20, y: -40, w: rr(r, 10, 17), y1: 980, x1: rr(r, -120, 120), dur: rr(r, 8, 13), dl: -r() * 13, sw: rr(r, 2, 4), swd: rr(r, 2.5, 4.5), op: rr(r, 0.7, 0.95), img: dot }));
    const cry = t.n(key + 'c', o.crystals == null ? 6 : o.crystals, (r) => ({ x: r() * 1600, y: -40, w: rr(r, 16, 26), y1: 980, x1: rr(r, -80, 80), r1: rr(r, -300, 300), dur: rr(r, 11, 17), dl: -r() * 17, sw: 2.5, swd: 4, op: 0.85, img: flake }));
    return [...drift(t, key + 'f', far), ...drift(t, key + 'c', cry), ...drift(t, key + 'n', near)];
  }
  // étoiles qui scintillent (petites étincelles)
  function twinkles(t, key, n, area, c) {
    if (t.preview) return [];
    const img = spr('sparkle', c || '#ffffff');
    return t.n(key, n, (r) => ({ x: rr(r, area[0], area[2]), y: rr(r, area[1], area[3]), z: rr(r, 6, 13), d: rr(r, 2, 5), dl: -r() * 5 })).map((p, i) => t.E('div', { key: key + i, style: t.img(img, { left: em(p.x), top: em(p.y), width: em(p.z), height: em(p.z), '--o0': 0.1, animation: `fhs-tw ${N(p.d)}s ease-in-out ${N(p.dl)}s infinite` }) }));
  }
  // étoile filante de temps en temps
  function shooting(t, key, x, y, dx, dy, period, delay) {
    if (t.preview) return null;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;
    return t.E('div', { key, style: { position: 'absolute', left: em(x), top: em(y), width: em(160), height: em(2.4), marginLeft: em(-160), borderRadius: 99, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.95))', transformOrigin: '100% 50%', '--ang': N(ang) + 'deg', '--x1': em(dx), '--y1': em(dy), opacity: 0, animation: `fhs-shoot ${period}s ease-out ${delay || 0}s infinite` } });
  }
  // fumée de cheminée : bouffées qui montent, grossissent un peu et s'effacent
  function smoke(t, key, x, y, n, c) {
    const img = spr('dot', c || '#e9eef5');
    return drift(t, key, t.n(key, n || 6, (r, i) => ({ x: x - 9, y: y - 9, w: 18 + i * 3, x1: rr(r, 30, 70), y1: -rr(r, 120, 170), dur: 6, dl: -i * (6 / (n || 6)), op: 0.55, fade: true, img })));
  }

  // aurore boréale : un ruban ondulant fait de fins rideaux verticaux (lumineux en bas, qui s'effacent vers le haut)
  function auroraSvg(seed, o) {
    const r = prng(seed), ph = [r() * 6.3, r() * 6.3, r() * 6.3];
    let s = `<defs>${lg('c', [[0, o.top, 0], [0.55, o.mid, 0.55], [0.92, o.low, 1], [1, o.low, 0]])}${lg('e', [[0, '#fff', 0], [0.12, '#fff', 1], [0.88, '#fff', 1], [1, '#fff', 0]], 1, 0)}<mask id="m"><rect width="1600" height="420" fill="url(#e)"/></mask></defs><g mask="url(#m)">`;
    for (let x = -10; x < 1610; x += 7) {
      const yb = o.y + 70 * Math.sin(x / 300 + ph[0]) + 28 * Math.sin(x / 113 + ph[1]) + o.tilt * (x / 1600 - 0.5), h = 110 + 80 * (0.5 + 0.5 * Math.sin(x / 170 + ph[2])) + r() * 40;
      s += rect(x, yb - h, 8, h, 'url(#c)', ` opacity="${N(0.25 + 0.6 * Math.pow(r(), 0.7))}"`);
    }
    return svg('0 0 1600 420', s + '</g>');
  }

  // ---------------- HIVER : montagnes, aurore boréale, chalet, neige ----------------
  def('winter', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E;
      const aur1 = cached('aur1', () => auroraSvg(11, { y: 250, tilt: -90, low: '#59ffb4', mid: '#2fd6c4', top: '#8a6bff' })), aur2 = cached('aur2', () => auroraSvg(23, { y: 215, tilt: 60, low: '#7dffcf', mid: '#6f8bff', top: '#c06bff' }));
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.78, o.bg3]]) + starsSvg(t.r('st'), 150, { y1: 430 }) + moonSvg(p + 'm', 1290, 140, 34, '#fbfdff', '#c9dbef', 0.35)),
        twinkles(t, 'tw', 12, [40, 20, 1560, 380]),
        shooting(t, 'sh', 420, 110, 380, 150, 17, 4),
        t.el('aur1', t.img(aur1, { left: em(-100), top: em(-10), width: em(1800), height: em(470), '--o0': 0.45, '--bx': em(60), '--by': em(10), animation: 'fhs-tw 9s ease-in-out infinite, fhs-bob 22s ease-in-out infinite' })),
        t.el('aur2', t.img(aur2, { left: em(-200), top: em(20), width: em(1900), height: em(440), opacity: 0.6, '--o1': 0.6, '--o0': 0.2, '--bx': em(-90), '--by': em(14), animation: 'fhs-tw 13s ease-in-out -4s infinite, fhs-bob 30s ease-in-out -8s infinite' })),
        t.still(`<image href="${aur1.slice(5, -2)}" x="-90" y="-10" width="1780" height="470" preserveAspectRatio="none"/>`),
        t.art('land', (p) => {
          const r = t.r('land');
          let s = mountains(r, p + 'm1', { y: 650, amp: 330, n: 7, valley: 0.6, fill: '#7ea4cc', shade: 'rgba(40,70,120,.28)', snow: '#eef5ff', snowLine: 0.42, haze: '#9cc0e4', hazeA: 0.7 });
          s += mountains(r, p + 'm2', { y: 700, amp: 200, n: 9, valley: 0.55, fill: '#4f7aa8', shade: 'rgba(20,40,80,.3)', snow: '#dce9f8', snowLine: 0.32, haze: '#b9d3ec', hazeA: 0.6 });
          s += hill(r, { y: 735, amp: 50, n: 16 }, '#d7e5f4');
          for (let i = 0; i < 46; i++) { const x = rr(r, -20, 1620), h = rr(r, 34, 78); if (x > 1150 && x < 1360) continue; s += snowFir(r, x, 712 + rr(r, 0, 28), h, pick(r, ['#2b4c69', '#2f5470', '#26445f']), { snow: '#e3eefa', tiers: 4 }); }
          // chalet en rondins : toit à deux pans couvert de neige, stalactites, cheminée en pierre, fenêtres à volets, porche, bois empilé
          { const cx = 1250, b = 764, w = 200, hw = 100, wh = 74, rh = 64;
            s += glow(p + 'cg', cx, b - 30, 200, '#ffcf6e', 0.32) + ell(cx, b + 4, 130, 10, 'rgba(60,80,120,.25)');
            // cheminée en pierre
            s += rect(cx + 44, b - wh - rh - 22, 26, 70, '#7d7a78') + [0, 1, 2, 3].map((k) => rect(cx + 44 + (k % 2) * 6, b - wh - rh - 20 + k * 16, 14, 7, '#9a9693', ' rx="2"')).join('') + rect(cx + 40, b - wh - rh - 30, 34, 10, '#f4f8fd', ' rx="5"');
            // murs en rondins
            s += rect(cx - hw + 10, b - wh, w - 20, wh, '#7a4a2a');
            for (let k = 0; k < 6; k++) { const y = b - wh + k * (wh / 6); s += rect(cx - hw + 6, y, w - 12, wh / 6 - 1.5, k % 2 ? '#6f4224' : '#80502e', ' rx="5"') + circ(cx - hw + 8, y + wh / 12, wh / 12 - 1, '#a8754a') + circ(cx + hw - 8, y + wh / 12, wh / 12 - 1, '#a8754a'); }
            // pignon
            s += path(`M${cx - hw + 12} ${b - wh}L${cx} ${b - wh - rh + 6}L${cx + hw - 12} ${b - wh}Z`, '#6a3e22') + rect(cx - 9, b - wh - 34, 18, 18, '#ffd27a', ' rx="9"') + line(`M${cx} ${b - wh - 34}V${b - wh - 16}M${cx - 9} ${b - wh - 25}H${cx + 9}`, '#4a2a16', 2);
            // toit + neige épaisse qui déborde
            s += path(`M${cx - hw - 22} ${b - wh + 8}L${cx} ${b - wh - rh}L${cx + hw + 22} ${b - wh + 8}L${cx + hw + 10} ${b - wh + 14}L${cx} ${b - wh - rh + 16}L${cx - hw - 10} ${b - wh + 14}Z`, '#4a2a1a');
            s += path(`M${cx - hw - 28} ${b - wh + 6}L${cx} ${b - wh - rh - 8}L${cx + hw + 28} ${b - wh + 6}Q${cx + hw + 26} ${b - wh + 16} ${cx + hw + 14} ${b - wh + 14}Q${cx + hw - 10} ${b - wh + 4} ${cx + 40} ${b - wh - 26}Q${cx} ${b - wh - rh + 10} ${cx - 50} ${b - wh - 20}Q${cx - hw} ${b - wh + 8} ${cx - hw - 16} ${b - wh + 14}Q${cx - hw - 30} ${b - wh + 16} ${cx - hw - 28} ${b - wh + 6}Z`, '#f4f8fd') + path(`M${cx} ${b - wh - rh - 8}L${cx + hw + 28} ${b - wh + 6}Q${cx + hw + 26} ${b - wh + 16} ${cx + hw + 14} ${b - wh + 14}Q${cx + hw - 10} ${b - wh + 4} ${cx + 40} ${b - wh - 26}Z`, '#c9dbef', ' opacity=".6"');
            for (let k = 0; k < 11; k++) { const ix = cx - hw - 14 + k * 21, il = 6 + (k * 7) % 11; s += path(`M${ix - 3} ${b - wh + 13}L${ix} ${b - wh + 13 + il}L${ix + 3} ${b - wh + 13}Z`, '#e3f0ff'); }
            // fenêtres à volets
            for (const fx of [cx - 62, cx + 34]) s += rect(fx - 8, b - 54, 8, 28, '#2f5a3a') + rect(fx + 28, b - 54, 8, 28, '#2f5a3a') + rect(fx, b - 54, 28, 28, '#ffd27a') + line(`M${fx + 14} ${b - 54}V${b - 26}M${fx} ${b - 40}H${fx + 28}`, '#5a3418', 2.4) + rect(fx - 4, b - 26, 36, 5, '#f4f8fd', ' rx="2"');
            // porte et porche
            s += rect(cx - 15, b - 46, 30, 46, '#3b2213', ' rx="3"') + circ(cx + 9, b - 22, 2, '#ffcf6e') + circ(cx, b - 34, 7, 'none', ' stroke="#2f7a4a" stroke-width="3"') + rect(cx - 26, b - 50, 52, 6, '#5a3418') + rect(cx - 26, b - 50, 4, 50, '#5a3418') + rect(cx + 22, b - 50, 4, 50, '#5a3418') + path(`M${cx - 30} ${b - 50}L${cx} ${b - 62}L${cx + 30} ${b - 50}Z`, '#f4f8fd');
            // bois empilé et lanterne
            for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) s += circ(cx + hw + 14 + j * 11 + k * 5.5, b - 6 - k * 10, 5.5, '#8a5a34') + circ(cx + hw + 14 + j * 11 + k * 5.5, b - 6 - k * 10, 2.5, '#c8915c');
            s += rect(cx + hw + 10, b - 38, 48, 6, '#f4f8fd', ' rx="3"');
          }
          // sol enneigé, ombres bleutées, traces de pas
          s += hill(r, { y: 772, amp: 34, n: 12, f: [0.8, 2.1, 4.3] }, '#f3f8fe');
          s += ell(1250, 776, 110, 12, '#ffe2a6', ' opacity=".22"');
          s += hill(r, { y: 840, amp: 30, n: 10 }, '#c9dcee', ' opacity=".7"') + hill(r, { y: 862, amp: 26, n: 10 }, '#f7fbff');
          for (let i = 0; i < 14; i++) { const k = i / 14, x = 1210 - k * 520 + Math.sin(k * 8) * 30, y = 790 + k * 80; s += ell(x + (i % 2 ? 8 : -8), y, 5 + k * 3, 2.4 + k * 1.2, '#c4d6ea'); }
          // grands sapins de premier plan
          [[70, 900, 330], [190, 905, 250], [290, 910, 180], [1440, 905, 300], [1550, 900, 360]].forEach(([x, y, h]) => { s += snowFir(r, x, y, h, '#1a4038', { snow: '#f2f7fd', tiers: 6, trunk: '#3a2a20' }); });
          return s;
        }),
        ...smoke(t, 'smk', 1307, 594, 6),
        t.el('win', { position: 'absolute', left: em(1150), top: em(680), width: em(200), height: em(100), background: 'radial-gradient(closest-side, rgba(255,200,110,.45), rgba(255,200,110,0))', '--o0': 0.7, animation: 'fhs-tw 3.3s ease-in-out infinite' }),
        ...snowfall(t, 'sn'),
      ];
    },
  });

  // feux d'artifice : fusée qui monte, éclair, gerbe de points (une seule boîte + ombres portées)
  function burstShadow(R, n, c, c2, dot) {
    const out = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; out.push(`${em(Math.cos(a) * R)} ${em(Math.sin(a) * R)} 0 ${em(dot)} ${c}`); if (c2) out.push(`${em(Math.cos(a + 0.18) * R * 0.62)} ${em(Math.sin(a + 0.18) * R * 0.62)} 0 ${em(dot * 0.7)} ${c2}`); if (k % 2 === 0) out.push(`${em(Math.cos(a + 0.1) * R * 0.84)} ${em(Math.sin(a + 0.1) * R * 0.84)} 0 ${em(dot * 0.55)} ${c}`); }
    return out.join(',');
  }
  function burstSvg(x, y, R, c, c2) { let s = glow('bg' + Math.round(x) + 'x' + Math.round(y), x, y, R * 1.3, c, 0.25); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; s += line(`M${N(x + Math.cos(a) * R * 0.35)} ${N(y + Math.sin(a) * R * 0.35)}L${N(x + Math.cos(a) * R)} ${N(y + Math.sin(a) * R)}`, k % 2 ? c2 : c, 3, ' opacity=".85"') + circ(x + Math.cos(a) * R, y + Math.sin(a) * R, 3.4, k % 2 ? c2 : c); } return s; }
  function fireworks(t, key, n, o) {
    const list = t.n(key, n, (r, i) => ({ x: rr(r, o.area[0], o.area[2]), y: rr(r, o.area[1], o.area[3]), R: rr(r, o.R ? o.R[0] : 70, o.R ? o.R[1] : 125), dur: rr(r, 4.2, 6.2), dl: -(i * (o.gap || 1.4) + r() * 1.2), c: pick(r, o.colors), c2: pick(r, o.colors), k: 18 + Math.floor(r() * 8) }));
    if (t.preview) { list.slice(0, 3).forEach(b => t.still(burstSvg(b.x, b.y, b.R, b.c, b.c2))); return []; }
    const E = t.E, ground = o.ground || 820;
    return list.flatMap((b, i) => [
      E('div', { key: key + 'r' + i, style: { position: 'absolute', left: em(b.x - 1.5), top: em(ground), width: em(3), height: em(26), borderRadius: 9, background: `linear-gradient(180deg, ${b.c}, rgba(255,255,255,0))`, '--ry': em(b.y - ground), opacity: 0, animation: `fhs-rk ${N(b.dur)}s cubic-bezier(.3,.6,.4,1) ${N(b.dl)}s infinite` } }),
      E('div', { key: key + 'f' + i, style: { position: 'absolute', left: em(b.x - b.R * 1.4), top: em(b.y - b.R * 1.4), width: em(b.R * 2.8), height: em(b.R * 2.8), borderRadius: '50%', background: `radial-gradient(closest-side, ${b.c}, rgba(0,0,0,0))`, '--o1': 0.35, opacity: 0, animation: `fhs-flash ${N(b.dur)}s linear ${N(b.dl)}s infinite` } }),
      E('div', { key: key + 'b' + i, style: { position: 'absolute', left: em(b.x - 2), top: em(b.y - 2), width: em(4), height: em(4), borderRadius: '50%', background: '#fff', boxShadow: burstShadow(b.R, b.k, b.c, b.c2, 2.6), opacity: 0, animation: `fhs-fw ${N(b.dur)}s cubic-bezier(.15,.7,.3,1) ${N(b.dl)}s infinite` } }),
    ]);
  }
  // confettis qui tombent en tournant
  function confetti(t, key, n, colors) {
    return drift(t, key, t.n(key, n, (r) => ({ x: r() * 1600, y: -40, w: rr(r, 7, 12), h: rr(r, 12, 20), y1: 980, x1: rr(r, -120, 120), r1: rr(r, -900, 900), dur: rr(r, 7, 13), dl: -r() * 13, sw: rr(r, 1.5, 3), swd: rr(r, 2, 4), bg: pick(r, colors), round: 2, flap: rr(r, 0.4, 0.9), f: 0.15 })));
  }
  // maison de village (murs, toit enneigé, fenêtres allumées, cheminée)
  function house(r, x, base, w, h, o) {
    const roofH = w * 0.48;
    let s = rect(x + w * 0.66, base - h - roofH * 0.9, w * 0.12, roofH * 0.7, o.chim || '#5b3d36') + rect(x + w * 0.64, base - h - roofH * 0.95, w * 0.16, 5, o.snow);
    s += rect(x, base - h, w, h, o.wall) + rect(x + w * 0.6, base - h, w * 0.4, h, 'rgba(0,0,0,.14)');
    s += path(`M${N(x - 8)} ${N(base - h + 2)} L${N(x + w / 2)} ${N(base - h - roofH)} L${N(x + w + 8)} ${N(base - h + 2)}Z`, o.roof);
    s += path(`M${N(x - 10)} ${N(base - h + 4)} L${N(x + w / 2)} ${N(base - h - roofH - 3)} L${N(x + w + 10)} ${N(base - h + 4)} L${N(x + w + 4)} ${N(base - h + 9)} Q${N(x + w * 0.75)} ${N(base - h - 2)} ${N(x + w / 2)} ${N(base - h + 6)} Q${N(x + w * 0.25)} ${N(base - h - 2)} ${N(x - 4)} ${N(base - h + 9)}Z`, o.snow);
    const cols = Math.max(1, Math.round(w / 34));
    for (let i = 0; i < cols; i++) { const wx = x + (w / cols) * (i + 0.5) - 7; if (r() < 0.85) s += rect(wx, base - h * 0.72, 14, 16, r() < 0.8 ? o.win : '#3a3550') + line(`M${N(wx + 7)} ${N(base - h * 0.72)}V${N(base - h * 0.72 + 16)}M${N(wx)} ${N(base - h * 0.72 + 8)}H${N(wx + 14)}`, o.frame || 'rgba(60,30,20,.55)', 1.4); }
    if (h > 50) s += rect(x + w * 0.4, base - 26, 13, 26, o.door || '#3b2418');
    return s;
  }

  // ---------------- NOËL : village sous la neige, grand sapin, traîneau devant la lune ----------------
  const XHOUSES = [[180, 720, 110, 70], [300, 712, 90, 86], [410, 724, 120, 62], [660, 728, 100, 66], [770, 716, 84, 80], [870, 726, 110, 64], [990, 720, 96, 76]], XT = [1320, 880, 400];
  def('xmas', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, bulbs = ['#ff4d4d', '#ffd166', '#5ee38a', '#5aa9ff', '#ff8ad8'];
      const [tx, tb, th] = XT;
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.55, o.bg1], [0.82, o.bg3]]) + starsSvg(t.r('st'), 140, { y1: 420 }) + moonSvg(p + 'm', 300, 165, 72, '#fffaf0', '#f0d9a8', 0.5)),
        twinkles(t, 'tw', 12, [40, 20, 1560, 360]),
        // traîneau du Père Noël qui passe devant la lune, avec une traînée dorée
        t.el('sleigh', { position: 'absolute', left: em(-360), top: em(150), width: em(330), height: em(90), animation: 'fhs-move 28s linear -6s infinite', '--x1': em(2300), '--y1': em(-40) },
          [E('div', { key: 'tr', style: { position: 'absolute', right: '92%', top: '38%', width: em(220), height: em(5), background: 'linear-gradient(90deg, rgba(255,215,120,0), rgba(255,226,150,.75))', borderRadius: 99 } }),
           E('div', { key: 'sp', style: t.img(spr('sleigh', '#0e1a33', '#ffd27a'), { inset: 0, '--a': '3deg', animation: 'fhs-rock 2.4s ease-in-out infinite' }) })]),
        t.art('village', (p) => {
          const r = t.r('vil');
          let s = mountains(t.r('xmt'), p + 'mt', { y: 600, amp: 210, n: 8, valley: 0.6, fill: '#3d5280', shade: 'rgba(10,20,50,.35)', snow: '#c8d6ee', snowLine: 0.42, haze: '#2a3d68', hazeA: 0.55 });
          s += hill(r, { y: 640, amp: 70, n: 14 }, '#9fb6d6') + hill(r, { y: 690, amp: 60, n: 14 }, '#c4d4ea');
          for (let i = 0; i < 26; i++) { const x = rr(r, -20, 1620); if (x > 1150 && x < 1520) continue; s += pine(x, 682 + rr(r, 0, 20), rr(r, 40, 72), '#1d3b4e', { snow: '#dfeaf7', tiers: 3 }); }
          // mairie du village : tour carrée avec horloge et drapeau (aucun signe religieux)
          s += rect(546, 604, 98, 106, '#8a7f99') + path('M538 608L595 574L652 608Z', '#4d4a63') + path('M540 607L595 576L650 607L640 610L595 586L550 610Z', '#eef4fb')
            + rect(576, 494, 38, 116, '#9a8fa8') + rect(570, 486, 50, 11, '#4d4a63') + rect(569, 481, 52, 7, '#eef4fb', ' rx="3"')
            + line('M595 482V440', '#5b5568', 2.5) + path('M596 442L624 449L596 457Z', '#d6334a')
            + circ(595, 528, 12.5, '#fff6dc', ' stroke="#4d4a63" stroke-width="2"') + line('M595 528V519M595 528H602', '#4d4a63', 2)
            + rect(556, 628, 14, 18, '#ffd98a', ' rx="2"') + rect(620, 628, 14, 18, '#ffd98a', ' rx="2"') + rect(588, 566, 14, 16, '#ffd98a', ' rx="2"')
            + rect(586, 640, 18, 30, '#ffd98a', ' rx="9"');
          const hc = ['#b5534a', '#5d7fb3', '#d6a64d', '#7d9b6a', '#c47a9a'];
          XHOUSES.forEach(([x, b, w, h], i) => { s += glow(p + 'hg' + i, x + w / 2, b - h * 0.55, w * 0.95, '#ffc56e', 0.16); });
          XHOUSES.forEach(([x, b, w, h], i) => { s += house(r, x, b, w, h, { wall: hc[i % hc.length], roof: '#3d3346', snow: '#f1f6fc', win: '#ffd27a' }); });
          const bulbC = ['#ff5a5a', '#ffd166', '#5ee38a', '#5aa9ff', '#ff8ad8'];
          XHOUSES.forEach(([x, b, w, h], i) => {
            const rh = w * 0.48, ey = b - h + 10, ax = x + w / 2, ay = b - h - rh + 8, n = 6;
            s += line(`M${N(x - 4)} ${N(ey)}L${N(ax)} ${N(ay)}L${N(x + w + 4)} ${N(ey)}`, '#2b2433', 1.4, ' opacity=".7"');
            for (let k = 0; k <= 2 * n; k++) { const f = k / n, bx = k <= n ? x - 4 + (ax - x + 4) * f : ax + (x + w + 4 - ax) * (f - 1), by = k <= n ? ey + (ay - ey) * f : ay + (ey - ay) * (f - 1), c = bulbC[(k + i) % bulbC.length]; s += circ(bx, by + 3, 6, c, ' opacity=".25"') + circ(bx, by + 3, 2.6, c); }
            if (h > 50) { const wx = x + w * 0.4 + 6.5, wy = b - 36; s += circ(wx, wy, 6.5, 'none', ' stroke="#2f8f55" stroke-width="3.5"') + circ(wx - 3, wy - 4, 1.4, '#e63946') + circ(wx + 4, wy + 2, 1.4, '#e63946') + path(`M${N(wx - 4)} ${N(wy + 6)}L${N(wx)} ${N(wy + 4)}L${N(wx + 4)} ${N(wy + 6)}L${N(wx + 3)} ${N(wy + 10)}L${N(wx)} ${N(wy + 6)}L${N(wx - 3)} ${N(wy + 10)}Z`, '#d6334a'); }
          });
          // couronne et guirlande sur la mairie
          s += circ(595, 600, 9, 'none', ' stroke="#2f8f55" stroke-width="4.5"') + path('M590 608L595 605L600 608L598 614L595 609L592 614Z', '#d6334a')
            + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => circ(548 + k * 12, 612 + Math.sin(k * 0.8) * 2, 2.6, bulbC[k % bulbC.length])).join('');
          s += hill(r, { y: 760, amp: 40, n: 12, f: [0.9, 2.2, 5] }, '#eaf2fb');
          // bonhomme de neige
          const sx = 300, sb = 846;
          s += ell(sx + 8, sb + 4, 70, 12, 'rgba(90,120,170,.25)') + circ(sx, sb - 46, 50, '#f7fbff', ' stroke="#b9cbe3" stroke-width="2"') + circ(sx + 14, sb - 38, 36, 'rgba(150,180,220,.22)') + circ(sx, sb - 120, 37, '#f2f7fd', ' stroke="#b9cbe3" stroke-width="2"') + circ(sx, sb - 176, 27, '#f7fbff', ' stroke="#b9cbe3" stroke-width="2"');
          s += path(`M${sx - 22} ${sb - 160}Q${sx} ${sb - 150} ${sx + 24} ${sb - 160}L${sx + 26} ${sb - 150}Q${sx} ${sb - 140} ${sx - 24} ${sb - 150}Z`, '#d6334a') + path(`M${sx + 10} ${sb - 152}L${sx + 18} ${sb - 112}L${sx + 30} ${sb - 116}L${sx + 20} ${sb - 152}Z`, '#d6334a');
          s += rect(sx - 26, sb - 207, 52, 8, '#1f1b24') + rect(sx - 17, sb - 240, 34, 35, '#1f1b24') + rect(sx - 17, sb - 214, 34, 6, '#d6334a');
          s += circ(sx - 9, sb - 182, 3.2, '#1f1b24') + circ(sx + 9, sb - 182, 3.2, '#1f1b24') + path(`M${sx} ${sb - 175}L${sx + 26} ${sb - 170}L${sx} ${sb - 168}Z`, '#f08a24') + [-10, -5, 0, 5, 10].map((d) => circ(sx + d, sb - 162 - Math.abs(d) * 0.25, 1.8, '#1f1b24')).join('');
          s += [0, 1, 2].map((k) => circ(sx, sb - 132 + k * 18, 4, '#1f1b24')).join('') + line(`M${sx - 34} ${sb - 126}L${sx - 86} ${sb - 160}M${sx - 70} ${sb - 150}L${sx - 80} ${sb - 172}`, '#5b3a22', 4) + line(`M${sx + 34} ${sb - 126}L${sx + 84} ${sb - 150}M${sx + 70} ${sb - 143}L${sx + 88} ${sb - 132}`, '#5b3a22', 4);
          // traces de pas du bonhomme de neige jusqu'au village
          for (let k = 0; k < 14; k++) { const fx = 372 + k * 24, fy = 836 - k * 4.5 + (k % 2 ? 5 : -3); s += ell(fx, fy, 5, 3, 'rgba(110,140,190,.35)') + ell(fx + 7, fy - 1, 3, 2, 'rgba(110,140,190,.3)'); }
          // lampadaires
          [[140, 772], [700, 776], [1060, 772]].forEach(([lx, lb], k) => {
            s += glow(p + 'lp' + k, lx, lb - 104, 90, '#ffd58a', 0.35) + ell(lx, lb + 2, 26, 6, 'rgba(255,214,140,.35)')
              + rect(lx - 3, lb - 100, 6, 100, '#2b2b3a') + rect(lx - 9, lb - 6, 18, 8, '#2b2b3a', ' rx="2"')
              + path(`M${lx - 11} ${lb - 100}L${lx + 11} ${lb - 100}L${lx + 8} ${lb - 124}L${lx - 8} ${lb - 124}Z`, '#ffe3a3') + path(`M${lx - 13} ${lb - 124}L${lx + 13} ${lb - 124}L${lx} ${lb - 136}Z`, '#2b2b3a') + rect(lx - 12, lb - 102, 24, 4, '#2b2b3a')
              + path(`M${lx - 13} ${lb - 124}L${lx + 13} ${lb - 124}L${lx + 8} ${lb - 131}L${lx - 8} ${lb - 131}Z`, '#f1f6fc') + circ(lx - 6, lb - 70, 6, 'none', ' stroke="#2f8f55" stroke-width="3"') + circ(lx - 6, lb - 64, 2, '#e63946');
          });
          // petits sapins illuminés au premier plan
          [[30, 900, 150], [96, 906, 104], [1112, 896, 100]].forEach(([px2, pb, ph], k) => {
            s += pine(px2, pb, ph, '#1f4a3a', { snow: '#e6f0fa', tiers: 4 });
            const rr2 = t.r('xpt' + k); for (let j = 0; j < 9; j++) { const f = 0.2 + 0.75 * rr2(), y = pb - ph * (1 - f) - 6, hw = ph * 0.32 * f; s += circ(px2 + (rr2() * 2 - 1) * hw, y, 2.8, bulbC[j % bulbC.length]); }
          });
          // luge chargée de cadeaux
          { const lx = 372, lb = 868;
            s += ell(lx + 60, lb + 6, 80, 8, 'rgba(90,120,170,.25)') + line(`M${lx - 6} ${lb - 18}Q${lx - 22} ${lb} ${lx + 4} ${lb + 2}H${lx + 130}`, '#7a4a28', 4.5) + rect(lx + 8, lb - 26, 112, 14, '#b5462f', ' rx="4"') + line(`M${lx + 20} ${lb - 12}V${lb + 1}M${lx + 108} ${lb - 12}V${lb + 1}`, '#7a4a28', 4)
              + rect(lx + 16, lb - 58, 40, 32, '#4ea8ff') + rect(lx + 33, lb - 58, 6, 32, '#f4f1ea') + rect(lx + 58, lb - 48, 30, 22, '#5ee38a') + rect(lx + 70, lb - 48, 6, 22, '#e63946') + rect(lx + 90, lb - 66, 26, 40, '#c77dff') + rect(lx + 90, lb - 49, 26, 6, '#ffd166')
              + path(`M${lx + 36} ${lb - 58}q-10 -10 -12 -2q4 6 12 2q8 4 12 -2q-2 -8 -12 2Z`, '#f4f1ea') + line(`M${lx + 116} ${lb - 22}Q${lx + 150} ${lb - 34} ${lx + 160} ${lb - 4}`, '#c7a26a', 2.5); }
          // grand sapin décoré
          s += glow(p + 'tg', tx, tb - th * 0.45, 320, '#ffcf6e', 0.2);
          s += rect(tx - 16, tb - 50, 32, 50, '#5b3a22');
          for (let i = 0; i < 6; i++) { const top = tb - th + i * th * 0.14, bot = tb - 40 - (5 - i) * th * 0.12, hw = th * 0.38 * (0.3 + 0.7 * (i + 1) / 6); s += path(`M${tx} ${N(top)}L${N(tx + hw)} ${N(bot)}Q${tx} ${N(bot - 14)} ${N(tx - hw)} ${N(bot)}Z`, '#17583d') + path(`M${tx} ${N(top)}L${N(tx - hw)} ${N(bot)}Q${N(tx - hw * 0.45)} ${N(bot - 8)} ${N(tx - hw * 0.1)} ${N(bot - 10)}Z`, '#1f6e4b'); }
          for (let i = 0; i < 4; i++) { const y0 = tb - th * (0.78 - i * 0.18), w0 = th * 0.38 * (0.38 + i * 0.16); s += line(`M${N(tx - w0 * 0.75)} ${N(y0)}Q${tx} ${N(y0 + 46)} ${N(tx + w0 * 0.85)} ${N(y0 + 20)}`, '#f6c453', 4, ' opacity=".9"'); }
          const orn = ['#e63946', '#ffd166', '#4ea8ff', '#f4f1ea', '#c77dff'];
          for (let i = 0; i < 28; i++) { const f = rr(r, 0.12, 0.95), y = tb - 40 - (th - 60) * (1 - f), hw = th * 0.38 * f * 0.82; const ox = tx + rr(r, -hw, hw), oc = pick(r, orn), or = rr(r, 6, 10); s += circ(ox, y, or, oc) + circ(ox - or * 0.35, y - or * 0.35, or * 0.3, 'rgba(255,255,255,.55)'); }
          s += [[-150, '#5ee38a', '#e63946'], [-95, '#e63946', '#ffd166'], [-30, '#4ea8ff', '#f4f1ea'], [40, '#ffd166', '#e63946'], [100, '#c77dff', '#ffd166']].map(([dx, a, b2], i) => { const w = 50 + (i % 3) * 14, bx = tx + dx, by = tb + 4; return rect(bx, by - w * 0.8, w, w * 0.8, a) + rect(bx + w * 0.62, by - w * 0.8, w * 0.38, w * 0.8, 'rgba(0,0,0,.14)') + rect(bx + w / 2 - 4, by - w * 0.8, 8, w * 0.8, b2) + rect(bx, by - w * 0.5, w, 7, b2); }).join('');
          s += hill(r, { y: 884, amp: 22, n: 10 }, '#f6faff');
          return s;
        }),
        // flocon doré en haut du sapin, lumières qui scintillent, guirlande en haut de l'écran
        t.el('star', t.img(spr('flake', '#ffe39a'), { left: em(tx - 34), top: em(tb - th - 40), width: em(68), height: em(68), '--s': 1.2, '--o0': 0.75, animation: 'fhs-pulse 2.2s ease-in-out infinite' })),
        t.el('starg', { position: 'absolute', left: em(tx - 60), top: em(tb - th - 66), width: em(120), height: em(120), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,220,130,.75), rgba(255,220,130,0))', '--s': 1.25, '--o0': 0.5, animation: 'fhs-pulse 2.2s ease-in-out infinite' }),
        ...t.n('lights', 22, (r, i) => { const f = rr(r, 0.15, 0.95), y = tb - 40 - (th - 40) * (1 - f), hw = th * 0.38 * f * 0.8, c = pick(r, bulbs); return t.el('li' + i, { position: 'absolute', left: em(tx + rr(r, -hw, hw) - 5), top: em(y - 5), width: em(10), height: em(10), borderRadius: '50%', background: c, boxShadow: `0 0 .9em .25em ${c}`, '--o0': 0.25, animation: `fhs-tw ${N(rr(r, 1.2, 2.6))}s ease-in-out ${N(-r() * 3)}s infinite` }); }),
        t.art('wire', () => line('M-10 6Q130 80 270 10Q410 80 550 10Q690 80 830 10Q970 80 1110 10Q1250 80 1390 10Q1530 80 1670 10', '#20321f', 3.2)),
        ...t.n('garl', 34, (r, i) => { const x2 = -10 + (i + 0.5) * (1620 / 34), ph = ((x2 + 10) % 280) / 280, y = 8 + 2 * ph * (1 - ph) * 72, c = bulbs[i % bulbs.length]; return t.el('g' + i, { position: 'absolute', left: em(x2 - 6), top: em(y), width: em(12), height: em(17), borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: c, boxShadow: `0 0 1.1em .2em ${c}`, '--o0': 0.3, animation: `fhs-tw 1.8s ease-in-out ${(i % 2) * -0.9}s infinite` }); }),
        ...twinkles(t, 'tw2', 9, [160, 560, 1100, 690], '#ffe39a'),
        ...[[140, 772], [700, 776], [1060, 772]].map(([lx, lb], k) => t.el('lamp' + k, { position: 'absolute', left: em(lx - 44), top: em(lb - 156), width: em(88), height: em(88), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,214,140,.55), rgba(255,214,140,0))', '--s': 1.12, '--o0': 0.65, animation: `fhs-pulse ${3 + k * 0.7}s ease-in-out ${-k}s infinite` })),
        ...[1, 4].flatMap((i) => { const [x, b, w, h] = XHOUSES[i]; return smoke(t, 'sm' + i, x + w * 0.72, b - h - w * 0.48 * 0.95 - 4, 5); }),
        ...snowfall(t, 'sn', { far: 30, near: 12, crystals: 6 }),
      ];
    },
  });

  // ---------------- AUTOMNE : forêt à l'heure dorée, feuilles qui tombent, oiseaux ----------------
  def('autumn', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const leafC = ['#d9481c', '#f08a24', '#f6b73c', '#b8321c', '#e2672a', '#c9a227'];
      const kinds = ['maple', 'oak', 'leaf'];
      // chemin qui serpente du premier plan jusqu'au pied des arbres, de plus en plus étroit avec la distance
      const Bz = (u, a, b2, c, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b2 + 3 * (1 - u) * u * u * c + u ** 3 * d;
      const cx0 = [786, 800, 660, 802], cy0 = [985, 840, 770, 648], PL = [], PR = [], PM = [];
      for (let k = 0; k <= 48; k++) {
        const u = k / 48, x = Bz(u, ...cx0), y = Bz(u, ...cy0), dx = Bz(Math.min(1, u + 0.01), ...cx0) - Bz(Math.max(0, u - 0.01), ...cx0), dy = Bz(Math.min(1, u + 0.01), ...cy0) - Bz(Math.max(0, u - 0.01), ...cy0);
        const l = Math.hypot(dx, dy) || 1, w = 230 * Math.pow(1 - u, 1.55) + 6;
        PL.push([x - dy / l * w / 2, y + dx / l * w / 2]); PR.push([x + dy / l * w / 2, y - dx / l * w / 2]); if (k <= 42) PM.push([x - dy / l * w * 0.08, y + dx / l * w * 0.08]);
      }
      const pp = (pts) => pts.map(([x, y], i) => (i ? 'L' : 'M') + N(x) + ' ' + N(y)).join(''), shape = pp(PL) + pp(PR.slice().reverse()).replace('M', 'L') + 'Z';
      // below : ne garder que ce qui est sous cette ligne (pour repasser par-dessus ce qui est devant)
      const trail = (id, below) => {
        const body = path(shape, '#cf9459') + path(shape, 'none', ' stroke="#a8693a" stroke-width="3" opacity=".55"') + path(pp(PM), 'none', ' stroke="#e2ae72" stroke-width="10" stroke-linecap="round" opacity=".5"');
        return below == null ? body : `<defs><clipPath id="${id}">${rect(-20, below, 1640, 920 - below)}</clipPath></defs><g clip-path="url(#${id})">${body}</g>`;
      };
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.45, o.bg1], [0.72, o.bg3]])),
        ...movingSun(t, 'sun', 1010, 600, 420, (x, y, p) => glow(p + 'g', x, y, 420, '#ffd27a', 0.55) + circ(x, y, 70, '#ffe7a8', ' opacity=".95"')),
        t.art('streaks', (p) => {
          const r = t.r('sk');
          let s = '';
          for (let i = 0; i < 6; i++) { const y = rr(r, 120, 360), x = rr(r, -100, 1500); s += ell(x, y, rr(r, 160, 300), rr(r, 10, 20), '#ffc7a0', ` opacity="${N(rr(r, 0.12, 0.3))}"`); }
          return s;
        }),
        t.el('mist1', { position: 'absolute', left: em(-200), top: em(470), width: em(2000), height: em(220), background: 'radial-gradient(45% 50% at 30% 50%, rgba(255,214,170,.28), transparent 70%), radial-gradient(40% 45% at 75% 55%, rgba(255,214,170,.22), transparent 70%)', '--x1': em(140), animation: 'fhs-move 40s ease-in-out infinite alternate' }),
        t.art('forest', (p) => {
          const r = t.r('fo');
          let s = hill(r, { y: 610, amp: 80, n: 16 }, '#9a5a62', ' opacity=".85"');
          for (let i = 0; i < 70; i++) { const x = rr(r, -20, 1620), y = rr(r, 600, 640); s += circ(x, y, rr(r, 14, 26), pick(r, ['#8a3f3a', '#a24c34', '#7d4a3d', '#b2603a'])); }
          // la crête (forme connue, pour poser les arbres pile dessus)
          const ridge = (x) => 654 + 15 * Math.sin(x / 190 + 0.6) + 7 * Math.sin(x / 77 + 2.1);
          let rp = 'M-20 900'; for (let x = -20; x <= 1620; x += 20) rp += `L${x} ${N(ridge(x))}`;
          s += path(rp + 'L1620 900Z', '#7c3b2a');
          s += trail(p + 'c0');
          // arbres du fond, en deux rangées : un tronc, une couronne ronde ou un peuplier, une ombre au pied
          const trees = [];
          for (let i = 0; i < 26; i++) trees.push({ x: rr(r, -20, 1620), h: rr(r, 58, 80), far: 1 });
          for (let i = 0; i < 22; i++) { const x = rr(r, -20, 1620); if (x > 690 && x < 910) continue; trees.push({ x, h: rr(r, 82, 118), far: 0 }); }
          trees.sort((a, b) => b.far - a.far || a.x - b.x).forEach(tr => {
            const b = ridge(tr.x) + (tr.far ? -2 : 10) + rr(r, 0, 6);
            s += autumnTree(r, tr.x, b, tr.h, tr.far ? ['#a8463a', '#b8603a', '#c9853e', '#9a3f36'] : ['#c8461d', '#e2752a', '#eab140', '#a8341c', '#d65a24'], r() < 0.22 ? 'poplar' : 'round', tr.far);
          });
          s += hill(r, { y: 760, amp: 40, n: 12 }, '#5b2c17');
          s += trail(p + 'c1', 700);
          return s;
        }),
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = '';
          // tapis de feuilles au sol
          s += path('M-20 900L-20 800C200 780 400 830 640 812L700 900Z', '#4a2412') + path('M870 900L900 812C1100 800 1300 780 1620 806L1620 900Z', '#4a2412');
          for (let i = 0; i < 260; i++) { const x = rr(r, -10, 1610); if (x > 660 && x < 880) continue; const y = rr(r, 812, 900); s += ell(x, y, rr(r, 4, 9), rr(r, 2, 4), pick(r, leafC), ` transform="rotate(${N(rr(r, -60, 60))} ${N(x)} ${N(y)})" opacity="${N(rr(r, 0.7, 1))}"`); }
          s += trail(p + 'c2', 790);
          // champignons
          [[520, 846, 1], [548, 852, 0.7], [1080, 842, 0.9]].forEach(([x, y, k]) => { s += rect(x - 5 * k, y - 22 * k, 10 * k, 22 * k, '#f1e3cc', ` rx="${N(4 * k)}"`) + path(`M${N(x - 20 * k)} ${N(y - 20 * k)}Q${x} ${N(y - 46 * k)} ${N(x + 20 * k)} ${N(y - 20 * k)}Z`, '#c8321f') + circ(x - 7 * k, y - 25.5 * k, 2.5 * k, '#fff3e6') + circ(x + 6.5 * k, y - 25 * k, 2.1 * k, '#fff3e6') + circ(x - 0.5 * k, y - 29.5 * k, 1.6 * k, '#fff3e6'); });
          // clôture
          for (let x = 1120; x < 1420; x += 46) s += rect(x, 760 + (x - 1120) * 0.02, 10, 70, '#6b4128') + path(`M${x - 1} ${760 + (x - 1120) * 0.02}L${x + 5} ${750 + (x - 1120) * 0.02}L${x + 11} ${760 + (x - 1120) * 0.02}Z`, '#6b4128');
          s += line('M1110 782L1430 790M1110 808L1430 816', '#6b4128', 7);
          // grands arbres qui encadrent l'image
          s += leafy(r, 70, 905, 560, { trunk: '#3a1d12', cols: ['#c8461d', '#b8321c', '#d65a24', '#9e2d18'], shadow: 'rgba(50,15,5,.45)', light: 'rgba(255,200,110,.18)', n: 26 });
          s += leafy(r, 1545, 905, 540, { trunk: '#3a1d12', cols: ['#b8321c', '#d9481c', '#c8461d', '#a8341c'], shadow: 'rgba(50,15,5,.45)', light: 'rgba(255,200,110,.16)', n: 24 });
          s += ell(312, 884, 96, 13, 'rgba(30,8,4,.45)');
          s += leafy(r, 300, 884, 260, { trunk: '#7a4527', cols: ['#f6b73c', '#eab140', '#f08a24'], shadow: 'rgba(50,15,5,.35)', light: 'rgba(255,240,170,.2)', n: 14 });
          s += path('M291 884Q296 822 298 760L304 760Q306 822 311 884Z', 'rgba(255,220,170,.18)');
          for (let i = 0; i < 26; i++) { const x = rr(r, 210, 410), y = rr(r, 872, 898); s += ell(x, y, rr(r, 4, 8), rr(r, 2, 3.5), pick(r, ['#f6b73c', '#eab140', '#f08a24']), ` transform="rotate(${N(rr(r, -50, 50))} ${N(x)} ${N(y)})"`); }
          return s;
        }),
        // vol d'oiseaux en V
        t.el('birds', { position: 'absolute', left: em(-300), top: em(190), width: em(240), height: em(120), '--x1': em(2200), '--y1': em(-60), animation: 'fhs-move 46s linear -12s infinite' },
          [[0, 50], [34, 38], [34, 62], [68, 26], [68, 74], [102, 14], [102, 86]].map(([x, y], i) => t.E('div', { key: i, style: { position: 'absolute', left: em(200 - x), top: em(y), width: em(32), height: em(18) } }, flyer(t.E, 'bird', '#3b1d1d', 0.62 + (i % 3) * 0.07, -i * 0.17, { inset: 0 })))),
        ...drift(t, 'lv', t.n('lv', 22, (r) => ({ x: rr(r, -40, 1600), y: -60, w: rr(r, 22, 38), y1: 1000, x1: rr(r, -240, 160), r0: rr(r, -40, 40), r1: rr(r, -540, 540), dur: rr(r, 10, 17), dl: -r() * 17, sw: rr(r, 3, 6), sr: rr(r, 10, 30), swd: rr(r, 2.4, 4.2), img: spr(pick(r, kinds), pick(r, leafC)) }))),
      ];
    },
  });

  // ---------------- NOUVEL AN : ville la nuit au bord du fleuve, feux d'artifice, confettis ----------------
  def('newyear', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const fw = ['#ffd166', '#f72585', '#4cc9f0', '#7cff6b', '#ffffff', '#ff8c42', '#c77dff'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.86, '#55307a']]) + starsSvg(t.r('st'), 120, { y1: 520 })),
        twinkles(t, 'tw', 10, [40, 20, 1560, 420]),
        ...fireworks(t, 'fw', 8, { area: [180, 90, 1420, 380], colors: fw, ground: 700, gap: 1.25 }),
        t.art('city', (p) => {
          const r = t.r('ci');
          let s = skyline(r, { y: 720, minW: 40, maxW: 90, minH: 90, maxH: 210, fill: '#2b2357', win: ['#f7d774', '#ffe9a8'], winP: 0.18, winW: 4, winH: 6, gapX: 7, gapY: 9, roofs: true });
          s += skyline(r, { y: 740, minW: 50, maxW: 110, minH: 60, maxH: 170, fill: '#1a1440', win: ['#ffd166', '#ffe3a1', '#9ad8ff'], winP: 0.3, winW: 6, winH: 8, roofs: true });
          // tour de l'horloge (sans chiffres : ils changent chaque année)
          s += rect(760, 520, 80, 240, '#141033') + path('M752 524L800 450L848 524Z', '#141033') + line('M800 450V420', '#141033', 4) + circ(800, 572, 26, '#ffe8a8') + circ(800, 572, 26, 'none', ' stroke="#141033" stroke-width="4"') + line('M800 572V556M800 572L812 578', '#141033', 3);
          s += skyline(r, { y: 770, x0: -20, x1: 700, minW: 60, maxW: 130, minH: 40, maxH: 120, fill: '#0e0b26', win: ['#ffd166', '#ffb86b'], winP: 0.35, winW: 7, winH: 9, roofs: true });
          s += skyline(r, { y: 770, x0: 900, x1: 1620, minW: 60, maxW: 130, minH: 40, maxH: 120, fill: '#0e0b26', win: ['#ffd166', '#ffb86b'], winP: 0.35, winW: 7, winH: 9, roofs: true });
          // quai et fleuve avec reflets
          s += rect(-10, 768, 1620, 14, '#191431') + `<defs>${lg(p + 'w', [[0, '#120e30'], [1, '#05040f']])}</defs>` + rect(-10, 782, 1620, 130, `url(#${p}w)`);
          for (let i = 0; i < 90; i++) { const x = rr(r, 0, 1600), c = pick(r, ['#ffd166', '#ffb86b', '#9ad8ff', '#f72585']); s += rect(x, rr(r, 790, 860), rr(r, 3, 6), rr(r, 10, 36), c, ` opacity="${N(rr(r, 0.12, 0.35))}"`); }
          return s;
        }),
        // reflets qui scintillent sur l'eau
        ...t.n('ref', 14, (r, i) => t.el('rf' + i, { position: 'absolute', left: em(rr(r, 0, 1580)), top: em(rr(r, 795, 880)), width: em(rr(r, 30, 70)), height: em(3), borderRadius: 9, background: pick(r, ['#ffd166', '#ffe9a8', '#9ad8ff']), '--o0': 0.05, '--o1': 0.55, animation: `fhs-tw ${N(rr(r, 1.6, 3.4))}s ease-in-out ${N(-r() * 3)}s infinite` })),
        ...confetti(t, 'cf', 26, ['#ffd166', '#f72585', '#4cc9f0', '#7cff6b', '#ffffff', '#c77dff']),
      ];
    },
  });

  // ---------------- 14 JUILLET : Paris la nuit, tour Eiffel qui scintille, feux bleu blanc rouge ----------------
  // tour Eiffel : quatre pieds et le grand arc, 1er étage à arcades, deux piliers qui se rejoignent au 2e, flèche, 3e étage et antenne
  function eiffel(cx, base, h, fill, lattice, id) {
    id = id || 'eif';
    const X = (dx) => N(cx + dx * h / 630), Y = (f) => N(base - f * h), k = h / 630;
    const L1 = 0.19, L2 = 0.39, L3 = 0.875;
    const parts = [];
    // 1) pieds et grand arc
    parts.push(`M${X(-128)} ${Y(0)}Q${X(-110)} ${Y(0.1)} ${X(-86)} ${Y(L1)}L${X(86)} ${Y(L1)}Q${X(110)} ${Y(0.1)} ${X(128)} ${Y(0)}L${X(80)} ${Y(0)}Q${X(66)} ${Y(0.105)} ${X(0)} ${Y(0.13)}Q${X(-66)} ${Y(0.105)} ${X(-80)} ${Y(0)}Z`);
    // 2) deux piliers entre le 1er et le 2e étage (vide au milieu)
    for (const d of [-1, 1]) parts.push(`M${X(d * 80)} ${Y(L1)}Q${X(d * 62)} ${Y(0.29)} ${X(d * 44)} ${Y(L2)}L${X(d * 6)} ${Y(L2)}Q${X(d * 14)} ${Y(0.3)} ${X(d * 34)} ${Y(L1)}Z`);
    // 3) flèche jusqu'au 3e étage
    parts.push(`M${X(-40)} ${Y(L2)}Q${X(-20)} ${Y(0.6)} ${X(-11)} ${Y(L3)}L${X(11)} ${Y(L3)}Q${X(20)} ${Y(0.6)} ${X(40)} ${Y(L2)}Z`);
    let s = '', clip = '';
    parts.forEach((d, n) => { s += path(d, fill); clip += `<clipPath id="${id}${n}"><path d="${d}"/></clipPath>`; });
    s += `<defs>${clip}</defs>`;
    // treillis : croisillons et traverses, découpés dans chaque partie
    parts.forEach((d, n) => {
      let g = '';
      const f0 = n === 0 ? 0 : n === 3 ? L2 : L1, f1 = n === 0 ? L1 : n === 3 ? L3 : L2, step = n === 3 ? 0.035 : 0.03;
      for (let f = f0; f < f1; f += step) { const w = 140; g += `M${X(-w)} ${Y(f)}L${X(w)} ${Y(f + step)}M${X(w)} ${Y(f)}L${X(-w)} ${Y(f + step)}M${X(-w)} ${Y(f)}H${X(w)}`; }
      for (let dx = -120; dx <= 120; dx += 16) g += `M${X(dx)} ${Y(f0)}L${X(dx * (n === 3 ? 0.3 : 0.55))} ${Y(f1)}`;
      s += `<g clip-path="url(#${id}${n})"><path d="${g}" fill="none" stroke="${lattice}" stroke-width="${N(1.6 * k)}" opacity=".7"/><rect x="${X(0)}" y="${Y(1.05)}" width="${N(200 * k)}" height="${N(h * 1.1)}" fill="#000" opacity=".16"/></g>`;
    });
    // arêtes : éclairées à gauche, sombres à droite
    parts.forEach((d) => { s += path(d, 'none', ` stroke="${lattice}" stroke-width="${N(2.4 * k)}" opacity=".85" stroke-linejoin="round"`); });
    s += line(`M${X(-128)} ${Y(0)}Q${X(-110)} ${Y(0.1)} ${X(-86)} ${Y(L1)}M${X(-80)} ${Y(L1)}Q${X(-62)} ${Y(0.29)} ${X(-44)} ${Y(L2)}M${X(-40)} ${Y(L2)}Q${X(-20)} ${Y(0.6)} ${X(-11)} ${Y(L3)}`, '#fff3c4', N(2.4 * k), ' opacity=".55"');
    // 1er étage : plate-forme et frise d'arcades
    s += rect(+X(-96), +Y(L1) - 2 * k, 192 * k, 15 * k, fill) + rect(+X(-96), +Y(L1) - 2 * k, 192 * k, 15 * k, 'none', ` stroke="${lattice}" stroke-width="${N(1.6 * k)}"`);
    for (let a = -90; a < 90; a += 12) s += path(`M${X(a)} ${N(+Y(L1) + 13 * k)}Q${X(a + 6)} ${N(+Y(L1) + 4 * k)} ${X(a + 12)} ${N(+Y(L1) + 13 * k)}`, 'none', ` stroke="${lattice}" stroke-width="${N(1.3 * k)}"`);
    s += rect(+X(-100), +Y(L1) - 7 * k, 200 * k, 5 * k, lattice, ' opacity=".8"');
    // 2e étage
    s += rect(+X(-52), +Y(L2) - 2 * k, 104 * k, 11 * k, fill) + rect(+X(-52), +Y(L2) - 2 * k, 104 * k, 11 * k, 'none', ` stroke="${lattice}" stroke-width="${N(1.4 * k)}"`) + rect(+X(-55), +Y(L2) - 6 * k, 110 * k, 4 * k, lattice, ' opacity=".8"');
    // 3e étage, sommet et antenne
    s += rect(+X(-16), +Y(L3) - 4 * k, 32 * k, 12 * k, fill) + rect(+X(-16), +Y(L3) - 4 * k, 32 * k, 12 * k, 'none', ` stroke="${lattice}" stroke-width="${N(1.2 * k)}"`);
    s += path(`M${X(-9)} ${N(+Y(L3) - 4 * k)}Q${X(-8)} ${Y(0.93)} ${X(-4)} ${Y(0.95)}L${X(4)} ${Y(0.95)}Q${X(8)} ${Y(0.93)} ${X(9)} ${N(+Y(L3) - 4 * k)}Z`, fill) + rect(+X(-5), +Y(0.962), 10 * k, 8 * k, fill) + line(`M${X(0)} ${Y(0.962)}V${Y(1.04)}`, fill, N(3 * k)) + line(`M${X(0)} ${Y(0.99)}V${Y(1.04)}`, lattice, N(1.2 * k));
    return s;
  }
  function haussmann(r, x0, x1, base, o) {
    let s = '', x = x0;
    while (x < x1) {
      const w = rr(r, 90, 170), h = rr(r, o.h[0], o.h[1]), top = base - h;
      s += rect(x, top, w, h + 2, o.wall) + path(`M${N(x - 3)} ${N(top + 1)}L${N(x + 10)} ${N(top - 34)}L${N(x + w - 10)} ${N(top - 34)}L${N(x + w + 3)} ${N(top + 1)}Z`, o.roof);
      for (let cx = x + 16; cx < x + w - 10; cx += rr(r, 34, 56)) s += rect(cx, top - 50, 10, 18, o.roof);
      for (let wy = top + 14; wy < base - 20; wy += 26) { s += rect(x, wy + 17, w, 2, o.line); for (let wx = x + 9; wx < x + w - 14; wx += 20) if (r() < 0.75) s += rect(wx, wy, 9, 15, r() < o.lit ? pick(r, o.win) : o.dark); }
      for (let wx = x + 14; wx < x + w - 14; wx += 28) if (r() < 0.6) s += rect(wx, top - 26, 10, 12, r() < o.lit ? o.win[0] : o.dark);
      x += w + 2;
    }
    return s;
  }
  def('bastille', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, tri = ['#3a6bff', '#ffffff', '#ff3b4e'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.84, '#3b356f']]) + starsSvg(t.r('st'), 100, { y1: 480 }) + glow(p + 'h', 800, 760, 700, '#e63946', 0.16)),
        ...fireworks(t, 'fw', 8, { area: [160, 80, 1080, 360], colors: tri, ground: 720, gap: 1.2 }),
        // phare de la tour qui balaie le ciel
        ...[0, 1].map((i) => t.el('beam' + i, { position: 'absolute', left: em(1250 - 1150), top: em(236 - 23), width: em(1150), height: em(46), transformOrigin: '100% 50%', transform: `rotate(${i ? 22 : 8}deg)` },
          E('div', { style: { width: '100%', height: '100%', transformOrigin: '100% 50%', background: 'linear-gradient(270deg, rgba(255,240,200,.42), rgba(255,240,200,0))', clipPath: 'polygon(0 0, 100% 45%, 100% 55%, 0 100%)', '--a': '16deg', animation: `fhs-rock ${i ? 11 : 8}s ease-in-out ${-i * 3}s infinite` } }))),
        t.art('city', (p) => {
          const r = t.r('ci');
          let s = '';
          // Sacré-Cœur au loin
          s += path('M210 640Q210 580 250 570Q290 580 290 640Z', '#2a2d5c') + path('M232 572Q250 520 268 572Z', '#2a2d5c') + rect(246, 500, 8, 26, '#2a2d5c') + path('M150 650Q150 610 175 604Q200 610 200 650Z', '#2a2d5c') + path('M300 650Q300 610 325 604Q350 610 350 650Z', '#2a2d5c') + rect(130, 640, 240, 60, '#2a2d5c');
          s += skyline(r, { y: 700, minW: 60, maxW: 120, minH: 40, maxH: 90, fill: '#232554', win: ['#ffd98a'], winP: 0.12, winW: 4, winH: 6 });
          // tour Eiffel illuminée
          s += `<defs>${lg(p + 'e', [[0, '#ffe39a'], [0.5, '#f4b34a'], [1, '#b8650f']])}</defs>` + glow(p + 'eg', 1250, 520, 420, '#ffb84d', 0.22) + eiffel(1250, 800, 600, `url(#${p}e)`, '#7a3d05', p + 'ef');
          s += circ(1250, 236, 8, '#fff6d6');
          // immeubles haussmanniens et la Seine
          s += haussmann(r, -20, 1050, 790, { h: [110, 170], wall: '#3a3b6e', roof: '#262757', line: '#2c2d5c', win: ['#ffd98a', '#ffe7b0', '#ffc46b'], dark: '#1c1d45', lit: 0.45 });
          s += haussmann(r, 1420, 1640, 790, { h: [110, 160], wall: '#3a3b6e', roof: '#262757', line: '#2c2d5c', win: ['#ffd98a', '#ffe7b0'], dark: '#1c1d45', lit: 0.45 });
          s += rect(-10, 788, 1620, 16, '#2b2a55') + `<defs>${lg(p + 'w', [[0, '#141a46'], [1, '#05081c']])}</defs>` + rect(-10, 804, 1620, 110, `url(#${p}w)`);
          // pont à arches
          s += rect(-10, 812, 1620, 18, '#3a3b6e') + [0, 1, 2, 3, 4, 5].map((i) => path(`M${-10 + i * 290} 830L${270 + i * 290} 830Q${130 + i * 290} 760 ${-10 + i * 290} 830Z`, '#05081c')).join('');
          for (let i = 0; i < 12; i++) { const x = 30 + i * 140; s += rect(x, 790, 4, 22, '#2b2a55') + circ(x + 2, 788, 5, '#ffe7b0') + glow(p + 'l' + i, x + 2, 788, 26, '#ffd98a', 0.5); }
          for (let i = 0; i < 80; i++) { const x = rr(r, 0, 1600), c = pick(r, ['#ffd98a', '#ffb84d', '#3a6bff', '#ff3b4e']); s += rect(x, rr(r, 836, 890), rr(r, 3, 6), rr(r, 8, 24), c, ` opacity="${N(rr(r, 0.12, 0.3))}"`); }
          return s;
        }),
        // la tour scintille (comme chaque heure à Paris)
        ...t.n('sp', 26, (r, i) => { const f = Math.pow(r(), 1.3) * 0.95, hw = (122 - f * 118) * (600 / 630) * 0.85, y = 800 - f * 600; return t.el('sp' + i, t.img(spr('sparkle', '#ffffff'), { left: em(1250 + rr(r, -hw, hw) - 6), top: em(y - 6), width: em(12), height: em(12), '--o0': 0, animation: `fhs-tw ${N(rr(r, 0.5, 1.1))}s ease-in-out ${N(-r() * 2)}s infinite` })); }),
        ...t.n('ref', 12, (r, i) => t.el('rf' + i, { position: 'absolute', left: em(rr(r, 0, 1580)), top: em(rr(r, 840, 885)), width: em(rr(r, 30, 70)), height: em(3), borderRadius: 9, background: pick(r, ['#ffd98a', '#ffe7b0', '#7d9bff']), '--o0': 0.05, '--o1': 0.5, animation: `fhs-tw ${N(rr(r, 1.6, 3.4))}s ease-in-out ${N(-r() * 3)}s infinite` })),
        // petit drapeau qui flotte
        t.el('flag', { position: 'absolute', left: em(436), top: em(596), width: em(90), height: em(60), transformOrigin: '0 50%', '--a': '4deg', animation: 'fhs-rock 3s ease-in-out infinite' },
          E('div', { style: { width: '100%', height: '100%', background: 'linear-gradient(90deg, #2350d8 0 33.3%, #ffffff 33.3% 66.6%, #e63946 66.6%)', borderRadius: '2px 8px 8px 2px', boxShadow: '0 .3em .8em rgba(0,0,0,.3)' } })),
        t.still(rect(436, 596, 90, 60, '#ffffff') + rect(436, 596, 30, 60, '#2350d8') + rect(496, 596, 30, 60, '#e63946')),
        t.el('pole', { position: 'absolute', left: em(430), top: em(588), width: em(6), height: em(205), background: '#2b2a55', borderRadius: 4 }),
      ];
    },
  });

  // nuages qui dérivent lentement d'un bord à l'autre
  function clouds(t, key, list) {
    return drift(t, key, list.map((c) => ({ x: c.x, y: c.y, w: 240 * c.k, h: 110 * c.k, x1: c.dx, dur: c.dur, dl: c.dl || 0, img: cached('cl|' + c.c + c.s, () => svg('-125 -75 250 125', cloud(0, 0, 1, c.c, c.s, c.h))), op: c.op })));
  }
  // papillons qui volettent (trajet aller-retour + battement d'ailes)
  function butterflies(t, key, n, area, cols) {
    if (t.preview) return [];
    return t.n(key, n, (r, i) => ({ x: rr(r, area[0], area[2]), y: rr(r, area[1], area[3]), dx: rr(r, -260, 260), dy: rr(r, -90, 60), dur: rr(r, 9, 16), c: pick(r, cols) })).map((b, i) => t.E('div', { key: key + i, style: { position: 'absolute', left: em(b.x), top: em(b.y), width: em(36), height: em(29), '--x1': em(b.dx), '--y1': em(b.dy), '--r1': (b.dx > 0 ? 12 : -12) + 'deg', animation: `fhs-move ${N(b.dur)}s ease-in-out ${N(-i * 2.3)}s infinite alternate` } },
      t.E('div', { style: { width: '100%', height: '100%', '--by': em(-14), animation: `fhs-bob ${N(1.6 + (i % 3) * 0.3)}s ease-in-out infinite` } },
        t.E('div', { style: t.img(spr('butterfly', b.c[0], b.c[1]), { position: 'static', width: '100%', height: '100%', '--f': 0.2, animation: `fhs-flapx ${N(0.22 + (i % 2) * 0.05)}s ease-in-out infinite` }) }))));
  }
  // œuf décoré (rayures, zigzag ou pois), découpé dans sa forme
  function egg(id, x, y, s, base, deco, c2, rot) {
    const d = `M${N(x)} ${N(y - 1.3 * s)}C${N(x + 0.98 * s)} ${N(y - 1.3 * s)} ${N(x + 1.05 * s)} ${N(y + 0.92 * s)} ${N(x)} ${N(y + 0.95 * s)}C${N(x - 1.05 * s)} ${N(y + 0.92 * s)} ${N(x - 0.98 * s)} ${N(y - 1.3 * s)} ${N(x)} ${N(y - 1.3 * s)}Z`;
    let pat = '';
    if (deco === 0) pat = rect(x - s * 1.2, y - s * 0.35, s * 2.4, s * 0.32, c2) + rect(x - s * 1.2, y + s * 0.25, s * 2.4, s * 0.18, c2, ' opacity=".75"');
    else if (deco === 1) { let z = `M${N(x - s * 1.2)} ${N(y)}`; for (let k = 0; k < 8; k++) z += `L${N(x - s * 1.2 + (k + 0.5) * s * 0.3)} ${N(y + (k % 2 ? 0.22 : -0.22) * s)}`; pat = line(z, c2, N(s * 0.16)) + line(z.replace(/ (-?[\d.]+)(?=L|$)/g, (m, v) => ' ' + N(+v - s * 0.55)), '#ffffff', N(s * 0.1), ' opacity=".8"'); }
    else pat = [[-0.4, -0.5], [0.35, -0.3], [-0.1, 0.1], [0.45, 0.4], [-0.5, 0.45], [0.05, -0.9]].map(([a, b]) => circ(x + a * s, y + b * s, s * 0.16, c2)).join('');
    return `<g transform="rotate(${rot || 0} ${N(x)} ${N(y)})"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>${path(d, base)}<g clip-path="url(#${id})">${pat}${ell(x + s * 0.55, y + s * 0.2, s * 0.6, s * 1.3, 'rgba(0,0,0,.08)')}${ell(x - s * 0.4, y - s * 0.6, s * 0.18, s * 0.34, 'rgba(255,255,255,.5)')}</g></g>`;
  }
  Object.assign(SP, {
    chick: () => svg('0 0 50 50', ell(25, 47, 14, 2.5, 'rgba(0,0,0,.12)') + line('M20 40L18 46M30 40L32 46', '#f08a24', 2) + circ(25, 30, 15, '#ffd84d') + circ(25, 16, 11, '#ffe066') + path('M33 15L41 17.5L33 20Z', '#f08a24') + circ(28.5, 13.5, 1.8, '#2b2118') + path('M15 30Q9 26 11 34Q14 36 18 34Z', '#f5c431') + path('M22 5Q24 1 27 5', 'none', ' stroke="#f5c431" stroke-width="2"') + circ(31, 19, 2.2, '#ff9f9f', ' opacity=".6"')),
    boat: () => svg('0 0 120 130', path('M58 8L58 96L14 96Z', '#ffffff') + path('M64 18L64 96L104 96Z', '#ffd8a8') + rect(59, 4, 4, 98, '#6b4a3a') + path('M8 100L112 100L98 120L22 120Z', '#d6334a') + rect(8, 100, 104, 5, '#ffffff') + path('M58 8L70 13L58 18Z', '#3a6bff')),
    crab: () => svg('0 0 60 40', ell(30, 26, 18, 11, '#e2533b') + ell(30, 23, 14, 6, '#f2765c') + line('M14 28L4 34M15 32L7 39M46 28L56 34M45 32L53 39', '#c8402c', 2.6) + line('M18 20L10 10M42 20L50 10', '#c8402c', 3) + circ(8, 8, 6, '#e2533b') + circ(52, 8, 6, '#e2533b') + path('M3 6L9 9L4 12Z', '#a8341c') + path('M57 6L51 9L56 12Z', '#a8341c') + line('M25 18V12M35 18V12', '#c8402c', 1.6) + circ(25, 11, 3, '#ffffff') + circ(35, 11, 3, '#ffffff') + circ(25.5, 11, 1.6, '#2b2118') + circ(35.5, 11, 1.6, '#2b2118')),
    foam: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 60" preserveAspectRatio="none">${path(`M0 30${Array.from({ length: 20 }, (_, i) => `Q${i * 40 + 20} ${i % 2 ? 44 : 14} ${i * 40 + 40} 30`).join('')}L800 60L0 60Z`, c)}</svg>`,
    rays: (c, n) => svg('-100 -100 200 200', `<defs>${rg('g', [[0, c, 0.5], [0.35, c, 0.28], [1, c, 0]], 0.5, 0.5, 0.5)}</defs><g fill="url(#g)">${Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, b = a + Math.PI / n * 0.7; return `<path d="M0 0L${N(Math.cos(a) * 100)} ${N(Math.sin(a) * 100)}L${N(Math.cos(b) * 100)} ${N(Math.sin(b) * 100)}Z"/>`; }).join('')}</g>`),
    rose: (c) => svg('0 0 20 20', path('M10 18.5C3 14 2 7 6 3.5C8 2 9.5 3 10 5C10.5 3 12 2 14 3.5C18 7 17 14 10 18.5Z', c) + path('M10 16C7 13 6.5 9 8.5 6.5', 'none', ' stroke="rgba(0,0,0,.18)" stroke-width="1"')),
  });

  // ---------------- PRINTEMPS : prairie fleurie, cerisier en fleurs, papillons ----------------
  def('spring', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const pinkC = ['#ffb7d5', '#ff9cc5', '#ffd1e3', '#ffc2dc'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.55, o.bg1], [0.78, o.bg3]])),
        ...movingSun(t, 'sun', 1300, 140, 300, (x, y, p) => glow(p + 'g', x, y, 300, '#fff4b8', 0.75) + circ(x, y, 54, '#fff8d6')),
        ...clouds(t, 'cl', [{ x: -260, y: 90, k: 1.1, dx: 2000, dur: 120, dl: -20, c: '#ffffff', s: '#dcefff' }, { x: -260, y: 200, k: 0.75, dx: 2000, dur: 90, dl: -60, c: '#ffffff', s: '#dcefff' }, { x: -260, y: 40, k: 0.6, dx: 2000, dur: 140, dl: -100, c: '#ffffff', s: '#dcefff' }]),
        t.still(cloud(380, 120, 1.1, '#ffffff', '#dcefff') + cloud(980, 220, 0.75, '#ffffff', '#dcefff')),
        t.art('land', (p) => {
          const r = t.r('la');
          let s = hill(r, { y: 640, amp: 70, n: 14 }, '#bfe6a8');
          for (let i = 0; i < 40; i++) { const x = rr(r, -20, 1620), y = rr(r, 600, 640); s += circ(x, y, rr(r, 8, 15), pick(r, ['#8fcf7a', '#7cc46a', '#a6d98e'])); }
          s += rect(1060, 600, 46, 30, '#fffaf0') + path('M1054 602L1083 580L1112 602Z', '#e2533b') + rect(1076, 612, 9, 18, '#a6754a');
          s += hill(r, { y: 690, amp: 60, n: 14 }, '#97d880') + hill(r, { y: 745, amp: 45, n: 12 }, '#79c564');
          for (let i = 0; i < 140; i++) { const x = rr(r, -10, 1610), y = rr(r, 700, 790); s += circ(x, y, rr(r, 1.6, 3), pick(r, ['#ffffff', '#ffe066', '#ff9cc5', '#c9a7ff'])); }
          return s;
        }),
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = hill(r, { y: 812, amp: 36, n: 12 }, '#5fb04c') + rect(-10, 840, 1620, 70, '#58a646');
          s += grass(r, 260, { x0: -10, x1: 1610, y0: 820, y1: 905, h: [14, 34], c: ['#3f8f35', '#4e9e3e', '#6cbf57'], w: 2 });
          // cerisier
          s += leafy(r, 210, 860, 560, { trunk: '#5a3a2e', cols: pinkC, shadow: 'rgba(200,90,140,.35)', light: 'rgba(255,255,255,.35)', n: 30, dots: { n: 40, r: 4, c: ['#ffffff', '#ff7fb2'] } });
          s += leafy(r, 1440, 850, 380, { trunk: '#5a3a2e', cols: pinkC, shadow: 'rgba(200,90,140,.3)', light: 'rgba(255,255,255,.35)', n: 20, dots: { n: 24, r: 3.5, c: ['#ffffff', '#ff7fb2'] } });
          // pétales tombés au pied des arbres
          for (let i = 0; i < 60; i++) { const x = rr(r, 60, 420), y = rr(r, 840, 890); s += ell(x, y, 4, 2.4, pick(r, pinkC)); }
          // tulipes, marguerites, pissenlits
          const tc = ['#e63946', '#ffd166', '#ff6fb5', '#9d6bff', '#ff8c42'];
          for (let i = 0; i < 34; i++) { const x = rr(r, 380, 1300); if (x > 640 && x < 960 && r() < 0.7) continue; s += tulip(x, rr(r, 860, 900), rr(r, 40, 70), pick(r, tc), '#3f8f35'); }
          for (let i = 0; i < 40; i++) { const x = rr(r, -10, 1610), y = rr(r, 830, 900); s += line(`M${N(x)} ${N(y)}V${N(y - 22)}`, '#3f8f35', 1.6) + flower(x, y - 24, rr(r, 0.9, 1.3), pick(r, ['#ffffff', '#fff6d6']), '#ffcc33', 8); }
          return s;
        }),
        ...drift(t, 'pt', t.n('pt', 18, (r) => ({ x: rr(r, 0, 1600), y: -40, w: rr(r, 14, 22), y1: 980, x1: rr(r, -200, 200), r1: rr(r, -400, 400), dur: rr(r, 11, 18), dl: -r() * 18, sw: rr(r, 3, 5), sr: 20, swd: rr(r, 2.5, 4), img: spr('petal', pick(r, pinkC)) }))),
        butterflies(t, 'bf', 4, [300, 260, 1300, 620], [['#ff9f43', '#ffd166'], ['#7ec8ff', '#c9a7ff'], ['#ff6fb5', '#ffd1e3'], ['#ffd166', '#ffe9a8']]),
        ...t.n('bee', 2, (r, i) => t.el('bee' + i, t.img(spr('bee'), { left: em(i ? 1180 : 520), top: em(i ? 700 : 740), width: em(34), height: em(26), '--bx': em(i ? -60 : 70), '--by': em(-30), '--br': '8deg', animation: `fhs-bob ${i ? 3.4 : 2.8}s ease-in-out infinite` }))),
      ];
    },
  });

  // ---------------- PÂQUES : jardin, panier d'œufs décorés, lapin, poussins ----------------
  def('easter', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const ec = ['#ff8fab', '#ffd166', '#8ecae6', '#b8f2a6', '#c9a7ff', '#ffb38a'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.55, o.bg1], [0.8, o.bg3]])),
        ...movingSun(t, 'sun', 260, 130, 280, (x, y, p) => glow(p + 'g', x, y, 280, '#fff4b8', 0.7) + circ(x, y, 48, '#fff8d6')),
        ...clouds(t, 'cl', [{ x: -260, y: 70, k: 0.9, dx: 2000, dur: 110, dl: -30, c: '#ffffff', s: '#e2f1ff' }, { x: -260, y: 190, k: 0.65, dx: 2000, dur: 85, dl: -70, c: '#ffffff', s: '#e2f1ff' }]),
        t.still(cloud(700, 110, 0.9, '#ffffff', '#e2f1ff') + cloud(1150, 200, 0.65, '#ffffff', '#e2f1ff')),
        // au loin : vergers en fleurs, moulin, ferme
        t.art('far', (p) => {
          const r = t.r('ef');
          let s = hill(r, { y: 620, amp: 50, n: 12 }, '#d8f0c4');
          for (let i = 0; i < 16; i++) { const x = rr(r, 0, 1600), y = 640 + rr(r, -10, 20), R = rr(r, 18, 30); s += rect(x - 2.5, y - 4, 5, 18, '#8a6a4a') + circ(x, y - 12, R, pick(r, ['#ffd6e8', '#ffffff', '#ffc2dc'])) + circ(x - R * 0.4, y - 18, R * 0.6, '#ffe8f2'); }
          // moulin à vent
          s += path('M1210 640L1222 540L1248 540L1260 640Z', '#f4e6d0') + path('M1214 546L1235 516L1256 546Z', '#c45a5a') + rect(1228 , 600, 14, 40, '#8a5a3a');
          // ferme
          s += rect(330, 600, 110, 50, '#f4dcc0') + path('M322 604L385 566L448 604Z', '#c96a5a') + rect(370, 620, 18, 30, '#8a5a3a') + rect(345, 612, 16, 14, '#a8d8f0') + rect(405, 612, 16, 14, '#a8d8f0');
          return s;
        }),
        t.el('mill', t.img(spr('blades', '#fff8ee'), { left: em(1235 - 46), top: em(540 - 46), width: em(92), height: em(92), animation: 'fhs-spin 9s linear infinite' })),
        t.still(`<image href="${spr('blades', '#fff8ee').slice(5, -2)}" x="1189" y="494" width="92" height="92"/>`),
        t.art('land', (p) => {
          const r = t.r('la');
          let s = hill(r, { y: 650, amp: 60, n: 14 }, '#c6ecb0') + hill(r, { y: 710, amp: 55, n: 14 }, '#a3dd8a') + hill(r, { y: 790, amp: 40, n: 12 }, '#86cf6c') + rect(-10, 830, 1620, 80, '#79c45e');
          s += grass(r, 220, { x0: -10, x1: 1610, y0: 800, y1: 905, h: [12, 30], c: ['#5aa846', '#68b852', '#4f9a3e'], w: 2 });
          for (let i = 0; i < 26; i++) { const x = rr(r, -10, 1610); if (x > 560 && x < 1040) continue; s += tulip(x, rr(r, 860, 900), rr(r, 36, 60), pick(r, ['#ff6fb5', '#ffd166', '#c9a7ff', '#ff8c42']), '#4f9a3e'); }
          // œufs cachés dans l'herbe
          [[460, 842, 20, 0, -12], [560, 862, 17, 1, 10], [1040, 856, 19, 2, -8], [1120, 840, 15, 0, 14], [1250, 870, 22, 1, -6], [380, 872, 15, 2, 6], [700, 880, 14, 0, -16], [930, 884, 16, 2, 12]].forEach(([x, y, k, d, rot], i) => { s += ell(x + 4, y + k * 0.95, k * 0.9, k * 0.22, 'rgba(0,60,0,.18)') + egg(p + 'e' + i, x, y, k, ec[i % ec.length], d, ec[(i + 2) % ec.length], rot); });
          // panier plein d'œufs
          const bx = 240, by = 840;
          s += ell(bx, by + 6, 150, 18, 'rgba(0,60,0,.2)') + path(`M${bx - 130} ${by - 70}Q${bx} ${by - 300} ${bx + 130} ${by - 70}`, 'none', ' stroke="#a8743f" stroke-width="12"');
          [[-80, -88, 30, 0, -14], [-30, -100, 32, 1, 6], [25, -96, 30, 2, -4], [75, -86, 28, 0, 12], [-55, -70, 26, 2, 4], [50, -68, 26, 1, -10]].forEach(([dx, dy, k, d, rot], i) => { s += egg(p + 'b' + i, bx + dx, by + dy, k, ec[(i + 1) % ec.length], d, ec[(i + 3) % ec.length], rot); });
          s += path(`M${bx - 140} ${by - 76}L${bx + 140} ${by - 76}L${bx + 110} ${by}L${bx - 110} ${by}Z`, '#c68a4a');
          for (let k = 0; k < 6; k++) s += line(`M${bx - 136 + k * 3} ${by - 66 + k * 13}H${bx + 136 - k * 3}`, '#a8743f', 4);
          for (let k = 0; k < 11; k++) s += line(`M${bx - 120 + k * 24} ${by - 76}L${bx - 100 + k * 20} ${by}`, '#b67a3c', 3);
          s += path(`M${bx - 30} ${by - 76}Q${bx - 70} ${by - 110} ${bx - 60} ${by - 60}Z M${bx + 30} ${by - 76}Q${bx + 70} ${by - 110} ${bx + 60} ${by - 60}Z`, '#ff6fb5') + circ(bx, by - 74, 11, '#ff4f9a');
          // lapin assis
          const lx = 1330, ly = 860;
          s += ell(lx, ly + 4, 90, 14, 'rgba(0,60,0,.2)') + ell(lx, ly - 60, 72, 66, '#f4f1ee') + ell(lx + 30, ly - 44, 40, 46, '#e5dfdb') + circ(lx - 66, ly - 42, 18, '#ffffff');
          s += ell(lx + 12, ly - 4, 34, 13, '#ece6e2') + ell(lx - 30, ly - 4, 26, 11, '#ece6e2');
          s += path(`M${lx + 4} ${ly - 150}C${lx - 16} ${ly - 250} ${lx + 18} ${ly - 270} ${lx + 26} ${ly - 160}Z`, '#f4f1ee') + path(`M${lx + 8} ${ly - 156}C${lx - 4} ${ly - 236} ${lx + 16} ${ly - 246} ${lx + 20} ${ly - 162}Z`, '#ffc2d1');
          s += path(`M${lx + 40} ${ly - 150}C${lx + 50} ${ly - 250} ${lx + 86} ${ly - 240} ${lx + 62} ${ly - 150}Z`, '#ece6e2') + path(`M${lx + 45} ${ly - 156}C${lx + 54} ${ly - 230} ${lx + 76} ${ly - 226} ${lx + 58} ${ly - 158}Z`, '#ffb3c7');
          s += circ(lx + 30, ly - 128, 46, '#f4f1ee') + circ(lx + 46, ly - 136, 5, '#2b2118') + circ(lx + 47.5, ly - 137.5, 1.6, '#ffffff') + circ(lx + 14, ly - 136, 5, '#2b2118') + ell(lx + 31, ly - 114, 6, 4.5, '#ff8fab') + circ(lx + 56, ly - 116, 7, '#ffc2d1', ' opacity=".7"') + circ(lx + 4, ly - 116, 7, '#ffc2d1', ' opacity=".7"');
          s += line(`M${lx + 38} ${ly - 112}L${lx + 70} ${ly - 118}M${lx + 38} ${ly - 108}L${lx + 70} ${ly - 104}M${lx + 24} ${ly - 112}L${lx - 6} ${ly - 118}M${lx + 24} ${ly - 108}L${lx - 6} ${ly - 104}`, '#b9aea8', 1.2);
          return s;
        }),
        t.art('deco', () => {
          let s = path('M-10 520Q400 600 800 560T1610 540', 'none', ' stroke="#ffffff" stroke-width="2" opacity=".8"');
          for (let k = 0; k < 22; k++) { const u = (k + 0.5) / 22, x = -10 + u * 1620, y = (u < 0.5 ? 520 + Math.sin(u * 2 * Math.PI) * 48 : 560 - (u - 0.5) * 40 + Math.sin((u - 0.5) * 2 * Math.PI) * 30); s += path(`M${N(x - 16)} ${N(y)}L${N(x + 16)} ${N(y)}L${N(x)} ${N(y + 32)}Z`, ['#ff8fab', '#ffd166', '#8ecae6', '#b8f2a6', '#c9a7ff'][k % 5]); }
          // pancarte « chasse aux œufs »
          s += rect(1066, 760, 10, 110, '#8a5a3a') + path('M1000 770H1150L1170 792L1150 814H1000Z', '#c68a4a') + `<text x="1075" y="798" text-anchor="middle" font-family="cursive" font-weight="700" font-size="20" fill="#ffffff">Chasse aux œufs</text>`;
          // barrière en bois
          for (let k = 0; k < 9; k++) s += rect(560 + k * 30, 790, 10, 60, '#d9b98a', ' rx="3"');
          s += rect(552, 802, 270, 8, '#c9a87a') + rect(552, 826, 270, 8, '#c9a87a');
          // œuf géant décoré
          s += ell(1460, 815, 42, 56, '#c9a7ff') + path('M1418 800Q1440 786 1460 800T1502 800', 'none', ' stroke="#ffffff" stroke-width="7"') + path('M1420 830Q1440 846 1460 830T1500 830', 'none', ' stroke="#ffd166" stroke-width="7"') + [1432, 1460, 1488].map((x) => circ(x, 815, 5, '#ff8fab')).join('');
          return s;
        }),
        // lapin qui sautille au loin
        t.el('hop', { position: 'absolute', left: em(-60), top: em(650), width: em(50), height: em(50), '--x1': em(1800), animation: 'fhs-move 40s linear -12s infinite' }, t.E('div', { style: { width: '100%', height: '100%', '--hy': em(-26), animation: 'fhs-hop 1.1s ease-in-out infinite', fontSize: em(40), lineHeight: 1 } }, '🐇')),
        ...[[420, 800, 50], [520, 826, 44], [1180, 820, 46]].map(([x, y, z], i) => t.el('ch' + i, { position: 'absolute', left: em(x), top: em(y), width: em(z), height: em(z), transform: i === 2 ? 'scaleX(-1)' : undefined }, t.E('div', { style: t.img(spr('chick'), { inset: 0, transformOrigin: '50% 100%', '--hy': em(-18), animation: `fhs-hop ${N(2.2 + i * 0.5)}s ease-in-out ${N(-i * 0.7)}s infinite` }) }))),
        t.still([[420, 800, 50], [520, 826, 44], [1180, 820, 46]].map(([x, y, z]) => `<image href="${spr('chick').slice(5, -2)}" x="${x}" y="${y}" width="${z}" height="${z}"/>`).join('')),
        butterflies(t, 'bf', 3, [300, 300, 1300, 640], [['#ff8fab', '#ffd1e3'], ['#8ecae6', '#c9a7ff'], ['#ffd166', '#ffe9a8']]),
        ...drift(t, 'pt', t.n('pt', 10, (r) => ({ x: rr(r, 0, 1600), y: -40, w: rr(r, 13, 19), y1: 980, x1: rr(r, -200, 200), r1: rr(r, -400, 400), dur: rr(r, 12, 19), dl: -r() * 19, sw: 4, sr: 20, swd: 3.4, img: spr('petal', pick(r, ['#ffd1e3', '#fff6d6', '#ffe0ef'])) }))),
      ];
    },
  });

  // ---------------- ÉTÉ : plage, palmiers, voilier, mouettes, vagues ----------------
  function palm(r, x, base, h, lean, o) {
    const topX = x + lean, topY = base - h;
    let s = '';
    for (let k = 0; k < 14; k++) { const t0 = k / 14, t1 = (k + 1) / 14, xa = x + lean * t0 * t0, ya = base - h * t0, xb = x + lean * t1 * t1, yb = base - h * t1, w = 16 - t0 * 7; s += path(`M${N(xa - w)} ${N(ya)}L${N(xb - w + 1)} ${N(yb)}L${N(xb + w - 1)} ${N(yb)}L${N(xa + w)} ${N(ya)}Z`, k % 2 ? o.trunk : o.trunk2); }
    const fr = [[-150, 30], [-120, -40], [-60, -80], [20, -95], [90, -60], [140, 10], [150, 60], [-160, 80]];
    fr.forEach(([dx, dy], i) => { const ex = topX + dx, ey = topY + dy + 40, mx = topX + dx * 0.5, my = topY + dy * 0.6 - 30; s += path(`M${N(topX)} ${N(topY)}Q${N(mx)} ${N(my - 20)} ${N(ex)} ${N(ey)}Q${N(mx + 10)} ${N(my + 14)} ${N(topX)} ${N(topY + 8)}Z`, i % 2 ? o.leaf : o.leaf2); for (let q = 1; q < 6; q++) { const f = q / 6, px = topX + (ex - topX) * f, py = topY + (ey - topY) * f - Math.sin(f * Math.PI) * 30; s += line(`M${N(px)} ${N(py)}l${N((dy > 0 ? 8 : -6))} ${N(18)}`, o.leaf2, 4, ' opacity=".7"'); } });
    s += circ(topX - 8, topY + 10, 9, '#6b4a2a') + circ(topX + 8, topY + 12, 9, '#7a5533') + circ(topX, topY + 20, 9, '#6b4a2a');
    return s;
  }
  def('summer', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E;
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.655, '#bfe9ff'], [0.66, '#1fb5c9'], [0.82, '#0b88b8']])),
        t.el('raysw', { position: 'absolute', inset: 0, clipPath: 'inset(0 0 34.4% 0)' }, E('div', { style: { position: 'absolute', inset: 0, transform: 'translate(calc((var(--fhsx, 1290) - 1290) * .1em), calc((var(--fhsy, 150) - 150) * .1em))', opacity: 'var(--fhso, 1)', transition: 'transform 60s linear, opacity 4s ease' } }, E('div', { style: t.img(spr('rays', '#fff6c8', 22), { left: em(1290 - 360), top: em(150 - 360), width: em(720), height: em(720), animation: 'fhs-spin 90s linear infinite' }) }))),
        ...movingSun(t, 'sun', 1290, 150, 260, (x, y, p) => glow(p + 'g', x, y, 260, '#fff2a8', 0.85) + circ(x, y, 62, '#fffbe0') + circ(x, y, 62, 'none', ' stroke="#ffe27a" stroke-width="6" opacity=".6"'), 590),
        t.art('sun', (p) => cloud(300, 150, 0.8, '#ffffff', '#d7efff') + cloud(560, 250, 0.55, '#ffffff', '#d7efff') + cloud(1000, 110, 0.45, '#ffffff', '#d7efff')),
        t.art('sea', (p) => {
          const r = t.r('se');
          let s = path('M-20 596Q80 540 180 560Q260 520 330 596Z', '#3f9a6a') + palm(r, 210, 590, 70, 14, { trunk: '#7a5533', trunk2: '#6b4a2a', leaf: '#2f8a4a', leaf2: '#3fa05a' }).replace(/stroke-width="4"/g, 'stroke-width="1.5"');
          for (let i = 0; i < 60; i++) { const y = rr(r, 610, 740); s += rect(rr(r, -10, 1600), y, rr(r, 20, 90), 2, '#ffffff', ` opacity="${N(rr(r, 0.12, 0.35))}"`); }
          s += `<defs>${lg(p + 'sa', [[0, '#f6dfae'], [1, '#e8c487']])}</defs>` + path('M-20 900L-20 772C200 756 420 780 640 768C900 754 1140 778 1400 762C1500 756 1580 764 1620 760L1620 900Z', `url(#${p}sa)`);
          s += path('M-20 780C200 764 420 788 640 776C900 762 1140 786 1400 770C1500 764 1580 772 1620 768L1620 790C1400 792 1100 806 800 796C500 786 200 806 -20 796Z', '#d9b47a', ' opacity=".55"');
          for (let i = 0; i < 120; i++) s += circ(rr(r, -10, 1610), rr(r, 800, 900), rr(r, 1, 2.2), pick(r, ['#d4ad72', '#fff1d0', '#c99a5e']));
          // parasol, serviette, seau, étoile de mer, coquillages
          s += path('M1040 870L1210 846L1226 880L1056 904Z', '#ff6b6b') + path('M1078 864L1094 862L1110 896L1094 898Z M1146 855L1162 853L1178 887L1162 889Z', '#ffffff');
          s += line('M1130 900L1112 640', '#8a6a4a', 6) + path('M1000 680Q1110 560 1230 640Q1170 640 1115 650Q1060 660 1000 680Z', '#ff5a5f') + path('M1040 664Q1080 600 1112 600Q1100 640 1083 655Z M1150 640Q1150 600 1112 600Q1140 610 1190 642Z', '#ffffff');
          s += path('M300 880L310 840L340 840L350 880Z', '#4ea8ff') + path('M302 846Q325 812 348 846', 'none', ' stroke="#2f6fd6" stroke-width="3"') + line('M352 870L392 820M386 818L398 826', '#ffb703', 4);
          s += path('M880 870l7 -17l7 17l18 1l-14 11l5 18l-16 -10l-16 10l5 -18l-14 -11Z', '#ff8c5a') + path('M560 880q10 -16 20 0q-10 6 -20 0Z', '#ffe0d0') + path('M1340 868q8 -14 16 0q-8 5 -16 0Z', '#ffd0e0');
          // palmiers de premier plan
          s += palm(r, 120, 905, 520, 120, { trunk: '#8a6340', trunk2: '#7a5533', leaf: '#2f8a4a', leaf2: '#45a862' });
          s += palm(r, 1500, 905, 470, -110, { trunk: '#8a6340', trunk2: '#7a5533', leaf: '#2f8a4a', leaf2: '#45a862' });
          return s;
        }),
        // mer qui scintille, voilier, mouettes, écume des vagues, crabe
        twinkles(t, 'tw', 12, [380, 610, 1500, 740], '#ffffff'),
        t.el('boat', { position: 'absolute', left: em(560), top: em(500), width: em(72), height: em(78), '--x1': em(320), animation: 'fhs-move 60s ease-in-out infinite alternate' }, E('div', { style: t.img(spr('boat'), { inset: 0, transformOrigin: '50% 90%', '--a': '3deg', animation: 'fhs-rock 3.6s ease-in-out infinite' }) })),
        t.still(`<image href="${spr('boat').slice(5, -2)}" x="560" y="500" width="72" height="78"/>`),
        ...drift(t, 'gl', t.n('gl', 3, (r, i) => ({ x: -100, y: rr(r, 240, 420), w: rr(r, 50, 70), h: rr(r, 22, 30), x1: 1900, y1: rr(r, -80, 80), dur: rr(r, 26, 38), dl: -i * 11, flap: rr(r, 0.8, 1.1), wing: 'gull' }))),
        ...[0, 1].map((i) => t.el('wv' + i, { position: 'absolute', left: 0, top: em(i ? 742 : 752), width: em(3200), height: em(i ? 40 : 34), backgroundImage: spr('foam', i ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.85)'), backgroundSize: '50% 100%', backgroundRepeat: 'repeat-x', '--sx': em(-800), animation: `fhs-scroll ${i ? 14 : 9}s linear infinite` })),
        t.el('crab', { position: 'absolute', left: em(640), top: em(838), width: em(60), height: em(40), '--x1': em(220), animation: 'fhs-move 9s ease-in-out infinite alternate' }, E('div', { style: t.img(spr('crab'), { inset: 0, '--by': em(-3), animation: 'fhs-bob .35s ease-in-out infinite' }) })),
      ];
    },
  });

  // ---------------- SAINT-VALENTIN : crépuscule rose, arbre-cœur, ballons, pétales ----------------
  def('valentine', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E;
      const heartPath = (x, y, s) => `M${N(x)} ${N(y + s * 0.9)}C${N(x - s * 1.2)} ${N(y + s * 0.2)} ${N(x - s * 1.1)} ${N(y - s * 0.75)} ${N(x - s * 0.5)} ${N(y - s * 0.8)}C${N(x - s * 0.15)} ${N(y - s * 0.82)} ${N(x)} ${N(y - s * 0.55)} ${N(x)} ${N(y - s * 0.4)}C${N(x)} ${N(y - s * 0.55)} ${N(x + s * 0.15)} ${N(y - s * 0.82)} ${N(x + s * 0.5)} ${N(y - s * 0.8)}C${N(x + s * 1.1)} ${N(y - s * 0.75)} ${N(x + s * 1.2)} ${N(y + s * 0.2)} ${N(x)} ${N(y + s * 0.9)}Z`;
      return [
        t.art('sky', (p) => {
          const r = t.r('sk');
          let s = sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.75, o.bg3]]) + glow(p + 'sun', 800, 690, 520, '#ffd1a8', 0.6) + circ(800, 690, 90, '#ffe3c6', ' opacity=".9"');
          for (let i = 0; i < 7; i++) s += ell(rr(r, -100, 1600), rr(r, 140, 480), rr(r, 150, 320), rr(r, 10, 22), '#ffc2d6', ` opacity="${N(rr(r, 0.15, 0.35))}"`);
          return s + starsSvg(r, 50, { y1: 260, c: '#ffe3f0' });
        }),
        ...t.n('bk', 14, (r, i) => { const z = rr(r, 30, 80), c = pick(r, ['255,180,210', '255,220,170', '255,140,190']); return t.el('bk' + i, { position: 'absolute', left: em(rr(r, 0, 1600)), top: em(rr(r, 60, 560)), width: em(z), height: em(z), borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${c},.55), rgba(${c},.2) 70%, rgba(${c},0))`, '--o0': 0.15, '--o1': 0.8, animation: `fhs-tw ${N(rr(r, 3, 7))}s ease-in-out ${N(-r() * 6)}s infinite` }); }),
        t.art('land', (p) => {
          const r = t.r('la');
          let s = hill(r, { y: 700, amp: 80, n: 14 }, '#8e2a55') + hill(r, { y: 760, amp: 60, n: 12 }, '#6a1a40');
          // arbre au feuillage en cœur, sur la colline
          s += path('M190 830Q186 730 182 660Q174 626 148 610M184 690Q208 656 236 646', 'none', ' stroke="#3a0d22" stroke-width="14" stroke-linecap="round"') + path(heartPath(190, 540, 135), '#e83f78') + path(heartPath(176, 526, 95), '#ff5d8f', ' opacity=".7"');
          for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 95; s += path(heartPath(190 + Math.cos(a) * d * 1.05, 540 + Math.sin(a) * d * 0.8, rr(r, 7, 12)), pick(r, ['#ff8fb3', '#c2185b', '#ffb3cc'])); }
          // réverbère et banc
          s += glow(p + 'lamp', 1330, 560, 170, '#ffd9a0', 0.55) + rect(1325, 570, 10, 230, '#2a0a1a') + path('M1312 572L1348 572L1342 548L1318 548Z', '#2a0a1a') + rect(1318, 552, 24, 18, '#ffe3b0') + rect(1300, 796, 60, 10, '#2a0a1a');
          // banc public : lattes de bois, pieds et accoudoirs en fonte, et un couple assis
          { const bx = 1140, by = 768, bw = 170, ink = '#2a0a1a';
            s += ell(bx + bw / 2, 802, 100, 6, 'rgba(30,4,16,.45)');
            for (const fx of [bx + 8, bx + bw - 8]) s += line(`M${fx} 712V${by}L${fx - 6} 800M${fx} ${by}L${fx + 8} 800M${fx - 10} 748Q${fx} 740 ${fx + (fx < bx + 50 ? 14 : -14)} 744`, ink, 5);
            for (let k = 0; k < 3; k++) s += rect(bx, 714 + k * 12, bw, 7, '#4a1a30', ' rx="3"');
            for (let k = 0; k < 2; k++) s += rect(bx - 4, by - 4 + k * 8, bw + 8, 6, '#4a1a30', ' rx="3"');
            // le couple, tête contre tête
            s += path(`M${bx + 50} ${by - 4}Q${bx + 46} ${by - 50} ${bx + 66} ${by - 56}Q${bx + 84} ${by - 54} ${bx + 82} ${by - 4}Z`, ink) + circ(bx + 70, by - 70, 13, ink) + path(`M${bx + 60} ${by - 80}Q${bx + 70} ${by - 92} ${bx + 84} ${by - 78}Q${bx + 80} ${by - 66} ${bx + 76} ${by - 60}`, ink);
            s += path(`M${bx + 86} ${by - 4}Q${bx + 84} ${by - 54} ${bx + 104} ${by - 60}Q${bx + 122} ${by - 54} ${bx + 120} ${by - 4}Z`, ink) + circ(bx + 100, by - 74, 14, ink);
            s += line(`M${bx + 60} ${by - 2}L${bx + 58} 798M${bx + 74} ${by - 2}L${bx + 76} 798M${bx + 96} ${by - 2}L${bx + 94} 798M${bx + 110} ${by - 2}L${bx + 112} 798`, ink, 6);
            s += line(`M${bx + 116} ${by - 40}Q${bx + 130} ${by - 90} ${bx + 126} ${by - 150}`, '#f6d6e2', 1.4, ' opacity=".8"') + path(heartPath(bx + 126, by - 168, 20), '#ff3d7f') + path(heartPath(bx + 120, by - 174, 7), '#ffffff', ' opacity=".45"');
          }
          s += hill(r, { y: 830, amp: 40, n: 12 }, '#3d0c26') + rect(-10, 860, 1620, 50, '#3d0c26');
          // étang au soleil couchant
          s += `<defs>${lg(p + 'pond', [[0, '#ffb3c8'], [0.5, '#e05a8a'], [1, '#7a1a44']])}</defs>` + ell(800, 852, 250, 34, `url(#${p}pond)`) + ell(800, 846, 120, 6, '#ffe3c6', ' opacity=".55"');
          for (let k = 0; k < 6; k++) s += path(`M${700 + k * 34} ${858 + (k % 2) * 8}q12 -4 24 0`, 'none', ' stroke="#ffd1e0" stroke-width="2" opacity=".5"');
          // buissons de roses
          for (let i = 0; i < 9; i++) { const x = [80, 160, 470, 560, 1000, 1080, 1420, 1500, 1570][i], y = rr(r, 850, 870); s += ell(x, y, 60, 34, '#2c0a1d'); for (let k = 0; k < 7; k++) s += circ(x + rr(r, -45, 45), y + rr(r, -22, 10), rr(r, 5, 8), pick(r, ['#e0245e', '#ff4d7d', '#ff7aa2'])); }
          return s;
        }),
        ...drift(t, 'hb', t.n('hb', 8, (r, i) => ({ x: rr(r, 40, 1500), y: 900, w: rr(r, 36, 52), h: rr(r, 80, 115), y1: -1080, x1: rr(r, -100, 100), dur: rr(r, 18, 28), dl: -i * 3.2 - r() * 2, sw: 2, sr: 6, swd: 4, img: spr('hballoon', pick(r, ['#ff3d7f', '#ff7aa2', '#e0245e', '#ffffff']), '#b8184c') }))),
        ...drift(t, 'pt', t.n('pt', 12, (r) => ({ x: rr(r, 0, 1600), y: -40, w: rr(r, 14, 20), y1: 980, x1: rr(r, -200, 200), r1: rr(r, -500, 500), dur: rr(r, 11, 18), dl: -r() * 18, sw: 4, sr: 25, swd: 3.2, img: spr('rose', pick(r, ['#e0245e', '#ff4d7d', '#c2185b'])) }))),
        ...drift(t, 'hu', t.n('hu', 6, (r) => ({ x: rr(r, 100, 1500), y: 860, w: rr(r, 16, 26), y1: -700, x1: rr(r, -60, 60), dur: rr(r, 10, 16), dl: -r() * 16, sw: 2, swd: 3, fade: true, op: 0.85, img: spr('heart', '#ffd1e0', '#ffffff') }))),
        t.still(path(heartPath(1450, 300, 30), '#ff3d7f') + path(heartPath(1380, 360, 22), '#ff7aa2')),
        // deux cygnes dont les cous dessinent un cœur
        ...[0, 1].map((i) => { const swan = cached('swan', () => svg('0 0 120 90', path('M8 70Q16 48 52 50Q78 52 90 66Q72 84 30 82Q10 80 8 70Z', '#fff7fb') + path('M24 64Q44 56 66 62Q50 70 28 70Z', '#f2d6e2') + path('M82 64Q100 44 92 26Q86 10 100 6Q114 4 114 16', 'none', ' stroke="#fff7fb" stroke-width="8" stroke-linecap="round"') + path('M112 14L120 20L111 20Z', '#f08a24') + circ(106, 12, 1.6, '#2a0a1a'))); const img = i ? cached('swanR', () => svg('0 0 120 90', `<g transform="translate(120 0) scale(-1 1)"><image href="${swan.slice(5, -2)}" width="120" height="90"/></g>`)) : swan; return t.el('sw' + i, t.img(img, { left: em(i ? 792 : 696), top: em(780), width: em(112), height: em(84), '--by': em(-3), animation: `fhs-bob ${4 + i * 0.4}s ease-in-out ${-i}s infinite` })); }),
        t.still(`<image href="${cached('swan', () => '').slice(5, -2)}" x="696" y="780" width="112" height="84"/><image href="${cached('swanR', () => '').slice(5, -2)}" x="792" y="780" width="112" height="84"/>`),
        // guirlande de petits cœurs lumineux entre l'arbre et le réverbère
        t.art('garl', () => path('M250 600Q790 700 1322 566', 'none', ' stroke="#2a0a1a" stroke-width="2" opacity=".8"')),
        ...t.n('gh', 16, (r, i) => { const u = (i + 0.5) / 16, x = (1 - u) * (1 - u) * 250 + 2 * (1 - u) * u * 790 + u * u * 1322, y = (1 - u) * (1 - u) * 600 + 2 * (1 - u) * u * 700 + u * u * 566, c = ['#ff3d7f', '#ffd1e0', '#ff7aa2', '#ffe3a8'][i % 4]; return t.el('gh' + i, t.img(spr('heart', c, '#ffffff'), { left: em(x - 9), top: em(y + 2), width: em(18), height: em(16), filter: `drop-shadow(0 0 ${em(6)} ${c})`, '--o0': 0.35, animation: `fhs-tw ${N(rr(r, 1.4, 2.8))}s ease-in-out ${N(-r() * 3)}s infinite` })); }),
      ];
    },
  });

  // texte écrit à la craie / à la main (police chargée par la page), placé en unités du dessin
  function scribble(t, key, list, font) {
    if (t.preview) return [];
    // (la position est donnée au conteneur : un « em » dépend de la taille de police de l'élément lui-même)
    return list.map(([txt, x, y, size, rot, c, op], i) => t.E('div', { key: key + i, style: { position: 'absolute', left: em(x), top: em(y), transform: `rotate(${rot || 0}deg)`, transformOrigin: '0 50%' } },
      t.E('div', { style: { fontFamily: font || "'Caveat', cursive", fontWeight: 600, fontSize: (size / 10) + 'em', lineHeight: 1, whiteSpace: 'nowrap', color: c, opacity: op == null ? 0.6 : op } }, txt)));
  }
  Object.assign(SP, {
    jelly: (c) => svg('0 0 60 110', path('M6 40C6 14 54 14 54 40C54 46 50 44 47 48C44 44 40 47 37 50C34 46 30 48 27 50C24 46 20 47 17 50C14 46 10 48 6 44Z', c, ' opacity=".75"') + ell(22, 28, 7, 5, 'rgba(255,255,255,.45)') + line('M14 50Q10 70 16 90Q20 100 14 108M24 52Q22 74 28 92M34 52Q38 72 32 94M44 50Q50 70 44 90Q40 100 46 108', c, 2.2, ' opacity=".6"')),
    weed: (c, d) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 300" preserveAspectRatio="none">${path('M30 300C10 240 46 200 26 150C10 110 40 70 30 0C44 60 24 104 40 150C58 204 22 240 38 300Z', c)}${path('M30 300C20 250 40 210 30 160', 'none', ` stroke="${d}" stroke-width="3" opacity=".6"`)}${[60, 110, 170, 220].map((y, i) => path(`M${i % 2 ? 36 : 26} ${y}Q${i % 2 ? 58 : 2} ${y - 22} ${i % 2 ? 50 : 8} ${y - 46}Q${i % 2 ? 44 : 18} ${y - 20} ${i % 2 ? 36 : 26} ${y}Z`, c)).join('')}</svg>`,
    beam: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 400" preserveAspectRatio="none"><defs>${lg('b', [[0, c, 0], [0.4, c, 0.18], [1, c, 0.7]])}</defs>${path('M0 0L100 0L56 400L44 400Z', 'url(#b)')}</svg>`,
    arm: (c) => svg('0 0 30 90', path('M10 90L12 40Q12 26 8 14L6 6Q8 0 13 3L16 12L17 2Q21 -1 22 4L21 14L25 6Q29 5 28 10L24 22Q22 34 20 44L22 90Z', c)),
  });

  // ---------------- RENTRÉE : tableau noir encadré de bois, dessins et formules à la craie ----------------
  def('rentree', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const chalk = 'rgba(255,255,250,.62)', yel = 'rgba(255,236,140,.7)', pink = 'rgba(255,170,200,.65)', blue = 'rgba(160,215,255,.62)';
      const ch = (d, c, w) => line(d, c || chalk, w || 3.4, ' opacity=".95"');
      return [
        t.art('board', (p) => {
          const r = t.r('bo');
          let s = `<defs>${rg(p + 'b', [[0, o.bg3], [0.6, o.bg1], [1, o.bg2]], 0.5, 0.45, 0.75)}</defs>` + rect(0, 0, W, H, `url(#${p}b)`);
          // traces d'effaçage
          for (let i = 0; i < 26; i++) s += ell(rr(r, 60, 1540), rr(r, 60, 820), rr(r, 80, 260), rr(r, 30, 90), '#ffffff', ` opacity="${N(rr(r, 0.015, 0.045))}" transform="rotate(${N(rr(r, -20, 20))})"`);
          for (let i = 0; i < 8; i++) { const y = rr(r, 100, 780), x = rr(r, 80, 1300); s += path(`M${N(x)} ${N(y)}C${N(x + 120)} ${N(y - 40)} ${N(x + 240)} ${N(y + 40)} ${N(x + 360)} ${N(y)}`, 'none', ` stroke="#ffffff" stroke-width="${N(rr(r, 30, 60))}" opacity="${N(rr(r, 0.02, 0.04))}" stroke-linecap="round"`); }
          // dessins à la craie
          s += '<g transform="translate(150 0)">' + (circ(210, 170, 42, 'none', ` stroke="${yel}" stroke-width="3.6"`) + Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return ch(`M${N(210 + Math.cos(a) * 54)} ${N(170 + Math.sin(a) * 54)}L${N(210 + Math.cos(a) * 76)} ${N(170 + Math.sin(a) * 76)}`, yel, 3.4); }).join('') + circ(196, 160, 3.5, yel) + circ(224, 160, 3.5, yel) + ch('M194 182Q210 196 226 182', yel)) + '</g>';
          s += '<g transform="translate(150 0)">' + (ch('M120 560L120 470L190 420L260 470L260 560Z') + ch('M120 470L260 470') + ch('M170 560V510H210V560') + ch('M140 490H165V512H140Z') + ch('M300 560V500') + circ(300, 480, 30, 'none', ` stroke="${chalk}" stroke-width="3.4"`) + ch('M80 562H340')) + '</g>';
          s += '<g transform="translate(-130 0)">' + (ch('M1310 190L1440 190L1310 100Z', blue) + ch('M1310 172H1328V190', blue, 2.6) + ch('M1408 190Q1400 176 1412 168', blue, 2.6)) + '</g>';
          s += '<g transform="translate(-130 0)">' + (ch('M1250 560V380M1240 548H1460', chalk, 3) + ch('M1260 400Q1330 600 1440 400', pink, 3.6) + ch('M1250 380L1244 392M1250 380L1256 392M1460 548L1448 542M1460 548L1448 554', chalk, 3)) + '</g>';
          s += '<g transform="translate(150 0)">' + (ch('M140 760Q150 700 150 680M150 680C130 660 132 636 150 632C168 636 170 660 150 680M150 680C126 690 112 676 120 662M150 680C174 690 188 676 180 662', pink) + ch('M150 760Q160 730 176 726', chalk)) + '</g>';
          s += [[460, 120], [1100, 110], [1370, 300], [560, 300]].map(([x, y]) => ch(`M${x} ${y - 16}L${x + 5} ${y - 4}L${x + 18} ${y - 4}L${x + 8} ${y + 4}L${x + 12} ${y + 17}L${x} ${y + 9}L${x - 12} ${y + 17}L${x - 8} ${y + 4}L${x - 18} ${y - 4}L${x - 5} ${y - 4}Z`, yel, 2.6)).join('');
          s += '<g transform="translate(-130 0)">' + (ell(1480, 690, 46, 18, 'none', ` stroke="${blue}" stroke-width="3"`) + ell(1480, 690, 46, 18, 'none', ` stroke="${blue}" stroke-width="3" transform="rotate(60 1480 690)"`) + ell(1480, 690, 46, 18, 'none', ` stroke="${blue}" stroke-width="3" transform="rotate(120 1480 690)"`) + circ(1480, 690, 6, blue)) + '</g>';
          s += ch('M1150 700l60 -24l-8 14l30 2l-30 10l8 14z', yel, 2.6);
          // cadre en bois et rebord avec craies et brosse
          s += `<defs>${lg(p + 'w', [[0, '#a8743f'], [0.5, '#8a5a30'], [1, '#6e4524']])}${lg(p + 'w2', [[0, '#9a6a3a'], [1, '#5e3a1d']], 1, 0)}</defs>`;
          s += path(`M0 0H${W}V${H}H0Z M28 28V842H${W - 28}V28Z`, `url(#${p}w)`, ' fill-rule="evenodd"') + path(`M28 28H${W - 28}V842H28Z`, 'none', ' stroke="rgba(0,0,0,.35)" stroke-width="6"');
          for (let i = 0; i < 10; i++) { const y = rr(r, 4, 24); s += line(`M${N(rr(r, 0, 300))} ${N(y)}H${N(rr(r, 600, 1600))}`, 'rgba(60,30,10,.25)', 1.2); }
          s += rect(0, 836, W, 64, `url(#${p}w2)`) + rect(0, 836, W, 8, '#b98552') + rect(0, 890, W, 10, '#4a2d16');
          s += rect(380, 848, 110, 30, '#3a3a46', ' rx="5"') + rect(380, 840, 110, 14, '#b98552', ' rx="4"') + [0, 1, 2, 3, 4].map((k) => rect(386 + k * 21, 856, 16, 20, '#4a4a58', ' rx="3"')).join('');
          [[620, '#fbfbf5', 0], [700, '#ffe680', -6], [770, '#ffb3cc', 4], [1180, '#a8d8ff', -3], [1250, '#fbfbf5', 8]].forEach(([x, c, rot]) => { s += rect(x, 856, 64, 14, c, ` rx="7" transform="rotate(${rot} ${x + 32} 863)"`); });
          for (let i = 0; i < 60; i++) s += circ(rr(r, 360, 1300), rr(r, 850, 880), rr(r, 0.8, 2), '#ffffff', ` opacity="${N(rr(r, 0.2, 0.5))}"`);
          return s;
        }),
        ...scribble(t, 'tx', [['A b c', 380, 640, 64, -4, '#fffff6', 0.6], ['2 + 3 = 5', 990, 620, 54, 3, '#fffff6', 0.58], ['π ≈ 3,14', 1200, 230, 46, -3, '#ffec8c', 0.62], ['H₂O', 440, 170, 48, 4, '#a0d7ff', 0.6], ['a² + b² = c²', 640, 740, 46, -2, '#fffff6', 0.55], ['Leçon n°1', 960, 730, 54, -3, '#ffb3cc', 0.62]]),
        t.still('<g font-family="cursive" font-weight="600" fill="#fffff6" opacity=".55"><text x="380" y="690" font-size="64">A b c</text><text x="990" y="670" font-size="54">2 + 3 = 5</text><text x="960" y="780" font-size="54" fill="#ffb3cc">Leçon n°1</text></g>'),
        twinkles(t, 'tw', 6, [420, 90, 1520, 320], 'rgba(255,236,140,.9)'),
        t.el('light', { position: 'absolute', left: em(-600), top: 0, width: em(500), height: '100%', background: 'linear-gradient(100deg, rgba(255,255,240,0), rgba(255,255,240,.07) 40%, rgba(255,255,240,.09) 50%, rgba(255,255,240,0))', '--x1': em(2400), animation: 'fhs-move 24s ease-in-out infinite' }),
        ...drift(t, 'du', t.n('du', 16, (r) => ({ x: rr(r, 100, 1500), y: rr(r, 600, 860), w: rr(r, 4, 8), x1: rr(r, -120, 120), y1: -rr(r, 200, 500), dur: rr(r, 12, 22), dl: -r() * 22, fade: true, op: rr(r, 0.3, 0.6), img: spr('dot', '#ffffff') }))),
      ];
    },
  });

  // ---------------- POISSON D'AVRIL : fond marin, coraux, algues, bancs de poissons et poisson en papier ----------------
  def('april', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E, fc = [['#ffb703', '#fb8500'], ['#4cc9f0', '#3a86ff'], ['#ff6fb5', '#c9184a'], ['#90e0ef', '#00b4d8'], ['#ffd166', '#ef476f'], ['#b8f2a6', '#2a9d8f']];
      return [
        t.art('water', (p) => {
          const r = t.r('wa');
          let s = sky(p + 's', [[0, o.bg2], [0.45, o.bg1], [1, o.bg3]]);
          for (let i = 0; i < 18; i++) { const y = rr(r, 6, 120), x = rr(r, -100, 1600); s += path(`M${N(x)} ${N(y)}q30 -12 60 0t60 0t60 0`, 'none', ` stroke="#ffffff" stroke-width="${N(rr(r, 2, 5))}" opacity="${N(rr(r, 0.08, 0.2))}" stroke-linecap="round"`); }
          return s;
        }),
        ...[[250, 0.16, 9], [700, 0.12, 12], [1150, 0.15, 10], [1450, 0.1, 14]].map(([x, op, d], i) => t.el('ray' + i, { position: 'absolute', left: em(x - 120), top: em(-40), width: em(240), height: em(760), background: 'linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0))', clipPath: 'polygon(35% 0, 65% 0, 100% 100%, 0 100%)', transformOrigin: '50% 0', transform: `rotate(${(i % 2 ? -1 : 1) * 12}deg)`, opacity: op, '--o0': op * 0.3, '--o1': op, animation: `fhs-tw ${d}s ease-in-out ${-i * 3}s infinite` })),
        t.still([250, 700, 1150].map((x) => path(`M${x - 40} 0L${x + 40} 0L${x + 120} 760L${x - 120} 760Z`, '#ffffff', ' opacity=".07"')).join('')),
        t.el('jelly', { position: 'absolute', left: em(1180), top: em(160), width: em(60), height: em(110), '--by': em(-50), '--bx': em(-30), animation: 'fhs-bob 9s ease-in-out infinite' }, E('div', { style: t.img(spr('jelly', '#ff9fd2'), { inset: 0, transformOrigin: '50% 30%', '--f': 0.85, animation: 'fhs-flap 2.4s ease-in-out infinite' }) })),
        ...drift(t, 'sch', t.n('sch', 3, (r, i) => ({ x: i === 1 ? 1700 : -260, y: [220, 360, 520][i], w: 240, h: 110, x1: i === 1 ? -2000 : 2000, y1: rr(r, -40, 40), dur: rr(r, 30, 42), dl: -i * 12, flip: i !== 1, img: cached('school' + i, () => { const c = fc[i * 2 % fc.length]; return svg('0 0 240 110', [[20, 20], [70, 6], [60, 50], [120, 30], [110, 76], [170, 14], [170, 60], [200, 92]].map(([x, y]) => `<image href="${spr('fish', c[0], c[1]).slice(5, -2)}" x="${x}" y="${y}" width="38" height="22"/>`).join('')); }) }))),
        ...drift(t, 'fi', t.n('fi', 4, (r, i) => { const c = fc[(i + 1) % fc.length], rev = i % 2 === 0; return { x: rev ? 1700 : -140, y: rr(r, 240, 640), w: rr(r, 64, 90), h: rr(r, 36, 50), x1: rev ? -2000 : 2000, y1: rr(r, -60, 60), dur: rr(r, 20, 30), dl: -i * 7 - r() * 5, flip: !rev, sw: 0, img: spr('fish', c[0], c[1]) }; })),
        // le poisson d'avril en papier, qui se dandine
        t.el('pf', { position: 'absolute', left: em(-200), top: em(300), width: em(150), height: em(88), '--x1': em(2000), '--y1': em(80), animation: 'fhs-move 34s linear -10s infinite' }, E('div', { style: t.img(spr('pfish', '#ffe066', '#ff8fab'), { inset: 0, transform: 'scaleX(-1)', '--a': '6deg', animation: 'fhs-rock 1.8s ease-in-out infinite' }) })),
        t.still(`<image href="${spr('pfish', '#ffe066', '#ff8fab').slice(5, -2)}" x="1150" y="420" width="150" height="88"/>`),
        t.art('reef', (p) => {
          const r = t.r('re');
          let s = hill(r, { y: 760, amp: 70, n: 14 }, '#0b3d63', ' opacity=".9"');
          for (let i = 0; i < 16; i++) s += ell(rr(r, -20, 1620), rr(r, 740, 790), rr(r, 40, 90), rr(r, 24, 50), pick(r, ['#0e4a73', '#10507c', '#0a3a5e']));
          s += `<defs>${lg(p + 'sa', [[0, '#e9d3a2'], [1, '#c9a76a']])}</defs>` + hill(r, { y: 832, amp: 34, n: 12 }, `url(#${p}sa)`);
          // coraux branchus, cerveaux, éventails
          const branch = (x, y, h, c) => { let q = ''; const rec = (x0, y0, a, l, d) => { if (d > 4 || l < 8) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; q += line(`M${N(x0)} ${N(y0)}L${N(x1)} ${N(y1)}`, c, N(10 - d * 1.8)); rec(x1, y1, a - 0.45 - r() * 0.2, l * 0.74, d + 1); rec(x1, y1, a + 0.45 + r() * 0.2, l * 0.74, d + 1); }; rec(x, y, -Math.PI / 2, h * 0.36, 0); return q; };
          [[200, 840, 220, '#ff7b54'], [330, 850, 160, '#ff9fd2'], [1260, 842, 200, '#ffb347'], [1420, 850, 240, '#ff6f91']].forEach(([x, y, h, c]) => { s += branch(x, y, h, c); });
          [[470, 850, 46, '#a06cd5'], [1110, 846, 40, '#7bdff2'], [90, 856, 36, '#f4a261']].forEach(([x, y, R, c]) => { s += ell(x, y, R, R * 0.7, c) + Array.from({ length: 5 }, (_, k) => path(`M${N(x - R * 0.8)} ${N(y - R * 0.4 + k * R * 0.22)}q${N(R * 0.4)} -8 ${N(R * 0.8)} 0t${N(R * 0.8)} 0`, 'none', ' stroke="rgba(0,0,0,.18)" stroke-width="2.4"')).join(''); });
          s += path('M560 850C540 760 600 720 640 700C660 760 620 800 600 850Z', '#e63946', ' opacity=".9"') + Array.from({ length: 6 }, (_, k) => line(`M600 850L${560 + k * 16} ${720 + Math.abs(k - 2.5) * 10}`, '#b5172f', 2)).join('');
          // anémone et poisson-clown
          s += Array.from({ length: 14 }, (_, k) => path(`M${980 + k * 6} 850Q${970 + k * 7} 800 ${985 + k * 6} ${780 + (k % 3) * 6}`, 'none', ' stroke="#c77dff" stroke-width="6" stroke-linecap="round"')).join('') + `<image href="${spr('fish', '#ff8c42', '#ffffff').slice(5, -2)}" x="1000" y="770" width="54" height="30"/>`;
          for (let i = 0; i < 40; i++) s += circ(rr(r, -10, 1610), rr(r, 850, 900), rr(r, 1.2, 3), pick(r, ['#fff1d0', '#d4b27a', '#f6d7c3']));
          s += path('M760 880l7 -17l7 17l18 1l-14 11l5 18l-16 -10l-16 10l5 -18l-14 -11Z', '#ff7b54') + path('M860 884q10 -16 20 0q-10 6 -20 0Z', '#ffe0d0');
          return s;
        }),
        // épave au fond, ancre, coffre au trésor entrouvert, hippocampes, pieuvre
        t.art('wreck', (p) => {
          let s = `<g opacity=".55">${path('M1240 790L1300 700L1500 690L1560 760L1540 800Z', '#0a3554')}${rect(1360, 560, 10, 140, '#0a3554')}${path('M1370 570L1440 610L1370 640Z', '#0a3554')}${rect(1300, 720, 16, 14, '#06263f')}${rect(1340, 718, 16, 14, '#06263f')}${rect(1380, 716, 16, 14, '#06263f')}</g>`;
          s += `<g transform="rotate(-20 680 800)">${line('M680 720V820', '#4a5a6a', 8)}${path('M640 800Q680 850 720 800', 'none', ' stroke="#4a5a6a" stroke-width="8"')}${circ(680, 714, 10, 'none', ' stroke="#4a5a6a" stroke-width="5"')}${line('M664 740H696', '#4a5a6a', 7)}</g>`;
          // coffre au trésor
          s += rect(1080, 820, 110, 54, '#8a4a22', ' rx="6"') + rect(1080, 836, 110, 8, '#c9a227') + rect(1128, 836, 14, 22, '#c9a227') + path('M1076 822L1090 780L1186 786L1194 822Z', '#a8582c') + path('M1090 820Q1135 790 1186 820', '#ffd84a') + [1100, 1120, 1145, 1168].map((x, k) => circ(x, 816 - (k % 2) * 6, 7, '#ffe066')).join('') + circ(1135, 806, 6, '#ff6fb5');
          return s;
        }),
        t.el('glim', { position: 'absolute', left: em(1060), top: em(740), width: em(150), height: em(100), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,230,120,.55), rgba(255,230,120,0))', '--o0': 0.4, animation: 'fhs-tw 2.4s ease-in-out infinite' }),
        ...drift(t, 'tb', t.n('tb', 6, (r, i) => ({ x: 1100 + rr(r, 0, 80), y: 800, w: rr(r, 6, 12), y1: -rr(r, 300, 500), x1: rr(r, -30, 30), dur: rr(r, 4, 7), dl: -r() * 7, fade: true, op: 0.8, img: spr('bubble') }))),
        ...[[420, 560], [1540, 520]].map(([x, y], i) => t.el('sh' + i, t.img(cached('seahorse', () => svg('0 0 40 80', path('M24 6Q36 8 32 20Q28 26 30 34Q36 48 26 58Q18 66 22 74Q14 76 14 66Q16 56 22 48Q24 40 18 32Q12 24 16 14Q12 12 8 14Q10 6 24 6Z', '#ffb347') + circ(26, 14, 2, '#3a1a08') + path('M14 30Q6 34 10 40', 'none', ' stroke="#ff8a2a" stroke-width="3"'))), { left: em(x), top: em(y), width: em(40), height: em(80), transform: i ? 'scaleX(-1)' : undefined, '--by': em(-24), animation: `fhs-bob ${5 + i}s ease-in-out ${-i * 2}s infinite` }))),
        t.el('oct', { position: 'absolute', left: em(130), top: em(560), width: em(110), height: em(110), '--by': em(-40), '--bx': em(20), animation: 'fhs-bob 8s ease-in-out infinite' }, t.E('div', { style: t.img(cached('octo', () => svg('0 0 110 110', ell(55, 40, 32, 34, '#ff6f91') + [12, 30, 48, 62, 80, 98].map((x, k) => path(`M${50 + (k - 2.5) * 6} 62Q${x} ${86 + (k % 2) * 8} ${x + (k < 3 ? -8 : 8)} 104`, 'none', ' stroke="#ff6f91" stroke-width="7" stroke-linecap="round"')).join('') + circ(44, 38, 6, '#ffffff') + circ(66, 38, 6, '#ffffff') + circ(45, 39, 3, '#2a0a1a') + circ(65, 39, 3, '#2a0a1a') + path('M48 52Q55 58 62 52', 'none', ' stroke="#2a0a1a" stroke-width="2"'))), { inset: 0 }) })),
        t.el('turtle', { position: 'absolute', left: em(-160), top: em(140), width: em(130), height: em(90), '--x1': em(1900), '--y1': em(60), animation: 'fhs-move 48s linear -20s infinite' }, t.E('div', { style: t.img(cached('turtle', () => svg('0 0 130 90', path('M24 30Q10 14 18 6Q28 14 34 28Z', '#6fbf73') + path('M24 60Q10 76 18 84Q28 76 34 62Z', '#6fbf73') + path('M90 30Q104 12 96 6Q86 16 82 28Z', '#6fbf73') + path('M90 60Q106 74 98 84Q88 74 82 62Z', '#6fbf73') + ell(110, 45, 16, 12, '#6fbf73') + circ(116, 42, 2, '#1a2a1a') + ell(60, 45, 44, 32, '#3f8f5a') + ell(60, 45, 36, 25, '#5aa86e') + [[46, 36], [66, 32], [56, 52], [74, 50], [40, 52]].map(([x, y]) => path(`M${x - 8} ${y}l8 -7l8 7l-8 7Z`, '#3f8f5a')).join(''))), { inset: 0 }) })),
        ...[[60, 300], [140, 360], [720, 220], [880, 260], [1340, 330], [1520, 380]].map(([x, h], i) => t.el('wd' + i, t.img(spr('weed', i % 2 ? '#2a9d8f' : '#3fb37f', '#1d6b5a'), { left: em(x - 25), top: em(870 - h), width: em(50), height: em(h), transformOrigin: '50% 100%', '--a': `${4 + (i % 3)}deg`, animation: `fhs-rock ${N(4 + (i % 3) * 0.9)}s ease-in-out ${-i * 0.7}s infinite` }))),
        t.still([[60, 300], [720, 220], [1340, 330]].map(([x, h], i) => `<image href="${spr('weed', i % 2 ? '#2a9d8f' : '#3fb37f', '#1d6b5a').slice(5, -2)}" x="${x - 25}" y="${870 - h}" width="50" height="${h}" preserveAspectRatio="none"/>`).join('')),
        ...drift(t, 'bu', t.n('bu', 16, (r) => ({ x: rr(r, 40, 1560), y: 880, w: rr(r, 8, 20), y1: -960, x1: rr(r, -50, 50), dur: rr(r, 8, 15), dl: -r() * 15, sw: 1.5, swd: 2.5, img: spr('bubble') }))),
      ];
    },
  });

  // ---------------- FÊTE DE LA MUSIQUE : scène de concert, faisceaux lumineux, foule, notes ----------------
  // ---------------- FÊTE DE LA MUSIQUE : un concert en plein air, en ville, un soir de juin ----------------
  // portique et banderole, boule à facettes, écran LED, un groupe qui joue, lasers, fumée, la foule qui saute, téléphones et confettis
  // musicien en silhouette (100 × 200), liseré coloré par la lumière de la scène
  const MUS = {
    singer: (c) => svg('0 0 100 200', line('M50 64L50 200', '#2a2340', 3) + rect(36, 196, 28, 4, '#2a2340') + circ(50, 62, 5, '#3a3350') + path('M40 38C40 24 60 24 60 38C60 50 54 56 50 56C46 56 40 50 40 38Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + path('M34 60C40 56 60 56 66 60L70 120L62 122L60 196L52 196L50 130L48 196L40 196L38 122L30 120Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + line('M36 70Q30 86 44 70', '#120c22', 9) + line('M64 70Q74 50 52 62', '#120c22', 9)),
    guitar: (c, g) => svg('0 0 120 200', path('M50 38C50 24 70 24 70 38C70 50 64 56 60 56C56 56 50 50 50 38Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + path('M44 60C50 56 70 56 76 60L80 120L72 122L72 196L62 196L60 132L58 196L48 196L48 122L40 120Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + line('M14 96L98 72', '#2a2340', 5) + path('M30 92C18 84 6 96 12 108C16 118 30 120 38 112C46 116 56 110 54 100C54 90 42 86 30 92Z', g, ' stroke="#120c22" stroke-width="3"') + circ(32, 102, 5, '#120c22') + line('M46 70Q34 88 40 100', '#120c22', 9) + line('M74 70Q90 76 94 78', '#120c22', 9)),
    drums: (c) => svg('0 0 240 170', path('M100 30C100 16 120 16 120 30C120 42 114 48 110 48C106 48 100 42 100 30Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + path('M92 52C98 48 122 48 128 52L132 100L88 100Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + line('M94 60L64 40M126 60L160 34', '#120c22', 8) + line('M64 40L50 30M160 34L176 22', '#d9c7a1', 3) + ell(110, 130, 44, 40, '#1b1430', ` stroke="${c}" stroke-width="3"`) + ell(110, 130, 26, 24, 'none', ` stroke="${c}" stroke-opacity=".5" stroke-width="2"`) + ell(50, 104, 26, 9, '#d9a227') + line('M50 104L50 166', '#2a2340', 3) + ell(190, 92, 30, 9, '#d9a227') + line('M190 92L190 166', '#2a2340', 3) + rect(60, 112, 30, 26, '#1b1430', ` rx="4" stroke="${c}" stroke-width="2"`) + rect(132, 112, 30, 26, '#1b1430', ` rx="4" stroke="${c}" stroke-width="2"`)),
    keys: (c) => svg('0 0 140 200', path('M60 40C60 26 80 26 80 40C80 52 74 58 70 58C66 58 60 52 60 40Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + path('M54 62C60 58 80 58 86 62L90 120L50 120Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + line('M56 72Q44 96 40 112M84 72Q96 96 100 112', '#120c22', 9) + rect(10, 110, 120, 18, '#1b1430', ` stroke="${c}" stroke-width="2"`) + rect(16, 114, 108, 8, '#f4f1e6') + Array.from({ length: 11 }, (_, i) => rect(22 + i * 9.6, 114, 4.5, 5, '#120c22')).join('') + line('M24 128L14 196M116 128L126 196M24 128L126 196M116 128L14 196', '#2a2340', 3)),
    bass: (c, g) => svg('0 0 120 200', path('M54 38C54 24 74 24 74 38C74 50 68 56 64 56C60 56 54 50 54 38Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + path('M48 60C54 56 74 56 80 60L84 120L76 122L76 196L66 196L64 132L62 196L52 196L52 122L44 120Z', '#120c22', ` stroke="${c}" stroke-width="2"`) + line('M104 60L30 104', '#2a2340', 5) + path('M44 96C30 90 18 102 24 114C30 126 46 124 52 116C60 116 66 108 62 100C58 92 50 92 44 96Z', g, ' stroke="#120c22" stroke-width="3"') + line('M52 70Q42 90 44 104', '#120c22', 9) + line('M76 70Q92 68 98 64', '#120c22', 9)),
    phone: (c) => svg('0 0 30 100', path('M12 100L13 46Q13 34 10 24L12 16L18 18L19 44L21 100Z', '#0b0814') + rect(6, 0, 18, 26, '#1b1430', ' rx="3"') + rect(8, 2, 14, 20, c, ' rx="2"')),
    stick: (c) => svg('0 0 30 110', path('M12 110L13 50Q13 38 10 28L14 20L19 24L20 50L22 110Z', '#0b0814') + line('M14 24L24 0', c, 6) + line('M14 24L24 0', '#ffffff', 2)),
    disco: () => svg('0 0 100 100', `<defs>${rg('db', [[0, '#ffffff'], [0.45, '#c9c9e8'], [1, '#55557a']], 0.38, 0.32, 0.7)}</defs>` + circ(50, 50, 46, 'url(#db)') + Array.from({ length: 7 }, (_, i) => line(`M${10 + i * 13} 12Q${50 + (i - 3) * 4} 50 ${10 + i * 13} 88`, 'rgba(40,40,70,.35)', 1.4)).join('') + Array.from({ length: 6 }, (_, i) => line(`M6 ${18 + i * 13}Q50 ${16 + i * 13 + (i - 2.5) * 3} 94 ${18 + i * 13}`, 'rgba(40,40,70,.35)', 1.4)).join('') + circ(36, 32, 7, '#ffffff', ' opacity=".9"')),
    rays: (c) => svg('0 0 200 200', Array.from({ length: 34 }, (_, i) => { const a = i * 2.39996, d = 22 + ((i * 37) % 76); return circ(100 + Math.cos(a) * d, 100 + Math.sin(a) * d, 0.9 + (i % 4) * 0.45, i % 5 ? '#ffffff' : c, ` opacity="${(0.45 + (i % 3) * 0.2).toFixed(2)}"`); }).join('')),
  };
  def('music', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, lc = ['#f72585', '#4cc9f0', '#ffd166', '#7cff6b', '#b5179e'];
      const msp = (k, ...a) => cached('mus|' + k + '|' + a.join('|'), () => MUS[k](...a));
      const still = (u, x, y, w, h) => `<image href="${u.slice(5, -2)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
      // les musiciens : [clé, x, y du bas, largeur, hauteur, liseré, couleur de l'instrument, mouvement]
      const band = [['singer', 700, 742, 70, 140, '#ffd166'], ['guitar', 520, 742, 96, 160, '#f72585', '#e63946'], ['bass', 1000, 742, 96, 160, '#4cc9f0', '#3a86ff'], ['drums', 800, 742, 200, 142, '#7cff6b'], ['keys', 1150, 742, 110, 157, '#b5179e']];
      return [
        // ciel du soir, étoiles, halos de la scène
        t.art('sky', (p) => sky(p + 's', [[0, '#120a2e'], [0.45, o.bg1], [0.72, '#7a1f7a'], [0.85, '#c2367a']]) + starsSvg(t.r('st'), 90, { y1: 360 }) + glow(p + 'h1', 380, 620, 520, '#f72585', 0.32) + glow(p + 'h2', 1220, 620, 520, '#4cc9f0', 0.28) + glow(p + 'h3', 800, 700, 420, '#ffd166', 0.18)),
        // les toits de la ville derrière la scène, fenêtres allumées
        t.art('city', (p) => skyline(t.r('cy'), { y: 760, minW: 60, maxW: 130, minH: 170, maxH: 330, fill: '#1e1240', roofs: true, win: ['#ffcf7a', '#ffe3a3', '#ff9ed2'], winW: 7, winH: 10, gapX: 9, gapY: 12, x0: -20, x1: 1620 }) + skyline(t.r('cy2'), { y: 760, minW: 80, maxW: 160, minH: 90, maxH: 200, fill: '#170d33', roofs: true, win: ['#ff9ed2', '#ffcf7a'], winW: 6, winH: 9, gapX: 10, gapY: 13, x0: -40, x1: 1640 })),
        // faisceaux des projecteurs qui balaient le ciel
        ...[[250, 245, '#4cc9f0', 48, 6], [250, 245, '#f72585', 24, 8], [1350, 245, '#ffd166', -48, 7], [1350, 245, '#7cff6b', -24, 9]].map(([x, y, c, a, d], i) => t.el('bm' + i, { position: 'absolute', left: em(x - 110), top: em(y - 760), width: em(220), height: em(760), transformOrigin: '50% 100%', transform: `rotate(${a}deg)`, mixBlendMode: 'screen' },
          E('div', { style: t.img(spr('beam', c), { inset: 0, transformOrigin: '50% 100%', '--a': '15deg', animation: `fhs-rock ${d}s ease-in-out ${-i * 1.7}s infinite` }) }))),
        t.still([[250, 48, '#4cc9f0'], [1350, -48, '#ffd166']].map(([x, a, c]) => `<g transform="rotate(${a} ${x} 245)"><image href="${spr('beam', c).slice(5, -2)}" x="${x - 110}" y="-515" width="220" height="760" preserveAspectRatio="none"/></g>`).join('')),
        // guirlandes de fanions et d'ampoules, des bords de l'écran jusqu'au portique
        t.art('bunting', (p) => {
          let s = '';
          [[-20, 90, 228, 96, 60], [1372, 96, 1620, 90, 60], [-20, 300, 250, 250, 60], [1350, 250, 1620, 300, 60]].forEach(([a, ya, b, yb, sag], g) => {
            const q = (u) => [(1 - u) * (1 - u) * a + 2 * (1 - u) * u * ((a + b) / 2) + u * u * b, (1 - u) * (1 - u) * ya + 2 * (1 - u) * u * ((ya + yb) / 2 + sag) + u * u * yb];
            s += line(`M${a} ${ya}Q${(a + b) / 2} ${(ya + yb) / 2 + sag} ${b} ${yb}`, '#2a2340', 2);
            for (let i = 1; i < 12; i++) { const [x, y] = q(i / 12); s += g < 2 ? path(`M${N(x - 11)} ${N(y)}L${N(x + 11)} ${N(y)}L${N(x)} ${N(y + 24)}Z`, lc[(i + g) % lc.length]) : circ(x, y + 6, 6, '#fff3c4') + glow(p + 'b' + g + i, x, y + 6, 22, '#ffd166', 0.5); }
          });
          return s;
        }),
        // le portique : pylônes en treillis, poutre du haut, projecteurs
        t.art('stage', (p) => {
          let s = '';
          const truss = (x) => { let q = rect(x - 22, 96, 44, 654, 'none', ' stroke="#2a2340" stroke-width="5"'); for (let y = 96; y < 740; y += 30) q += line(`M${x - 22} ${y}L${x + 22} ${y + 30}M${x + 22} ${y}L${x - 22} ${y + 30}`, '#2a2340', 3); return q + rect(x - 60, 220, 120, 22, '#2a2340') + [-40, 0, 40].map((d) => rect(x + d - 13, 242, 26, 22, '#1b1630', ' rx="4"')).join(''); };
          s += truss(250) + truss(1350);
          let top = rect(228, 80, 1144, 32, 'none', ' stroke="#2a2340" stroke-width="5"'); for (let x = 228; x < 1372; x += 32) top += line(`M${x} 80L${x + 32} 112M${x + 32} 80L${x} 112`, '#2a2340', 3);
          s += top;
          // banderole
          s += `<defs>${lg(p + 'bn', [[0, '#f72585'], [0.5, '#b5179e'], [1, '#4cc9f0']], 1, 0)}</defs>` + line('M360 112L360 124M680 112L680 124M920 112L920 124M1240 112L1240 124', '#2a2340', 3) + rect(330, 122, 380, 38, `url(#${p}bn)`, ' rx="6"') + rect(890, 122, 380, 38, `url(#${p}bn)`, ' rx="6"') +
            `<text x="520" y="149" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#ffffff">FÊTE DE LA MUSIQUE</text><text x="1080" y="149" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#ffffff">★ 21 JUIN ★</text>` +
            line('M800 112L800 124', '#c9c9e8', 2);
          // enceintes empilées
          const spk = (x, y, w, h) => rect(x, y, w, h, '#15111f', ' rx="6"') + circ(x + w / 2, y + h * 0.32, w * 0.22, '#2b2440') + circ(x + w / 2, y + h * 0.32, w * 0.09, '#0b0912') + circ(x + w / 2, y + h * 0.74, w * 0.3, '#2b2440') + circ(x + w / 2, y + h * 0.74, w * 0.12, '#0b0912');
          s += spk(60, 560, 120, 190) + spk(80, 430, 100, 130) + spk(1420, 560, 120, 190) + spk(1420, 430, 100, 130);
          // écran LED derrière le groupe (cadre)
          s += rect(320, 520, 960, 222, '#0d0a18', ' rx="6"') + rect(320, 520, 960, 222, 'none', ' rx="6" stroke="#2a2340" stroke-width="6"');
          // plateau, retours de scène, câbles
          s += `<defs>${lg(p + 'gd', [[0, '#2a1846'], [1, '#0b0814']])}</defs>` + rect(-10, 762, 1620, 160, `url(#${p}gd)`);
          s += rect(150, 740, 1300, 40, '#1d1730') + rect(150, 736, 1300, 6, '#3a2f5c') + rect(330, 744, 940, 30, '#0d0a18', ' rx="4"');
          s += [420, 640, 960, 1180].map((x) => path(`M${x - 34} 736L${x - 26} 712L${x + 26} 712L${x + 34} 736Z`, '#120c22', ' stroke="#3a2f5c" stroke-width="2"')).join('');
          for (let i = 0; i < 4; i++) { const x = [200, 260, 1340, 1400][i], c = lc[i]; s += circ(x, 760, 9, c) + glow(p + 'rl' + i, x, 760, 34, c, 0.6); }
          return s;
        }),
        // l'image de l'écran LED : des bandes de couleur qui défilent
        t.el('led', { position: 'absolute', left: em(326), top: em(526), width: em(948), height: em(210), overflow: 'hidden', borderRadius: em(4), opacity: 0.85 },
          t.preview ? null : E('div', { style: { position: 'absolute', left: 0, top: 0, width: '200%', height: '100%', background: `repeating-linear-gradient(90deg, #f72585 0 6%, #7209b7 6% 12%, #4cc9f0 12% 18%, #3a0ca3 18% 24%, #ffd166 24% 30%, #b5179e 30% 36%)`, '--sx': '-50%', animation: 'fhs-scroll 6s linear infinite' } }),
          t.preview ? null : E('div', { style: { position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 2px, transparent 2px 6px), radial-gradient(60% 80% at 50% 60%, rgba(255,255,255,.18), transparent 70%)' } })),
        t.still(rect(326, 526, 948, 210, '#7209b7', ' opacity=".55"') + rect(326, 526, 158, 210, '#f72585', ' opacity=".6"') + rect(642, 526, 158, 210, '#4cc9f0', ' opacity=".55"') + rect(958, 526, 158, 210, '#ffd166', ' opacity=".5"')),
        // les lasers qui balaient depuis la scène
        ...[[330, 740, '#7cff6b', 32, 2.6], [330, 740, '#f72585', -20, 3.4], [1270, 740, '#4cc9f0', -32, 2.9], [1270, 740, '#ffd166', 20, 3.8]].map(([x, y, c, a, d], i) => t.el('lz' + i, { position: 'absolute', left: em(x - 2), top: em(y - 900), width: em(4), height: em(900), transformOrigin: '50% 100%', transform: `rotate(${a}deg)`, opacity: 0.55, mixBlendMode: 'screen' },
          E('div', { style: { position: 'absolute', inset: 0, background: `linear-gradient(0deg, ${c}, rgba(255,255,255,0))`, transformOrigin: '50% 100%', '--a': '26deg', animation: `fhs-rock ${d}s ease-in-out ${-i * 0.9}s infinite` } }))),
        // le groupe : chacun bouge à sa façon
        ...band.map(([k, x, yb, w, h, c, g], i) => t.el(k === 'drums' ? 'dr' : 'mus' + i, t.img(msp(k, c, g || ''), { left: em(x - w / 2), top: em(yb - h), width: em(w), height: em(h), transformOrigin: '50% 100%', ...(k === 'drums' ? { '--s': 1.03, '--o0': 1, animation: 'fhs-pulse .5s ease-in-out infinite' } : { '--by': em(k === 'singer' ? -6 : -3), '--br': (i % 2 ? 2 : -2) + 'deg', animation: `fhs-bob ${k === 'singer' ? 0.5 : 1}s ease-in-out ${-i * 0.13}s infinite` }) }))),
        t.still(band.map(([k, x, yb, w, h, c, g]) => still(msp(k, c, g || ''), x - w / 2, yb - h, w, h)).join('')),
        // la boule à facettes et ses éclats qui tournent
        t.el('disco', { position: 'absolute', left: em(772), top: em(124), width: em(56), height: em(56) }, E('div', { style: t.img(msp('disco'), { inset: 0, animation: 'fhs-spin 9s linear infinite' }) })),
        t.el('rays', t.img(msp('rays', '#f72585'), { left: em(500), top: em(-148), width: em(600), height: em(600), opacity: 0.85, animation: 'fhs-spin 14s linear infinite' })),
        t.still(still(msp('disco'), 772, 124, 56, 56)),
        // égaliseur lumineux devant la scène
        t.el('eq', { position: 'absolute', left: em(340), top: em(746), width: em(920), height: em(26), display: 'flex', alignItems: 'flex-end', gap: em(4), opacity: 0.9 },
          t.preview ? null : t.n('eqb', 40, (r) => ({ d: rr(r, 0.45, 1.2), dl: -r() })).map((b, i) => E('div', { key: i, style: { flex: 1, height: '100%', transformOrigin: '50% 100%', borderRadius: '3px 3px 0 0', background: `linear-gradient(180deg, ${lc[i % lc.length]}, #7209b7)`, '--f': 0.2, animation: `fhs-flap ${N(b.d)}s ease-in-out ${N(b.dl)}s infinite` } }))),
        ...t.n('bl', 6, (r, i) => t.el('bl' + i, { position: 'absolute', left: em([210, 250, 290, 1310, 1350, 1390][i] - 22), top: em(244), width: em(44), height: em(44), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,250,210,.95), rgba(255,250,210,0))', '--o0': 0.25, animation: `fhs-tw ${N(rr(r, 0.5, 1.2))}s ease-in-out ${N(-r())}s infinite` })),
        // fumée sur la scène
        t.el('fog', { position: 'absolute', left: em(100), top: em(660), width: em(1400), height: em(130), background: 'radial-gradient(40% 60% at 30% 60%, rgba(230,220,255,.28), transparent 70%), radial-gradient(40% 60% at 70% 55%, rgba(230,220,255,.24), transparent 70%)', '--sw': em(60), animation: 'fhs-sway 9s ease-in-out infinite' }),
        // la foule : deux rangs qui sautent en rythme (le rang du fond un peu plus clair)
        t.el('crowdB', { position: 'absolute', inset: 0, '--by': em(-5), animation: 'fhs-bob .5s ease-in-out infinite' }, t.art('crowd2', () => {
          const r = t.r('cr2'); let s = '';
          for (let i = 0; i < 40; i++) { const x = rr(r, -20, 1620), y = rr(r, 790, 815), k = rr(r, 0.7, 0.95); s += ell(x, y + 56 * k, 40 * k, 56 * k, '#22163d') + circ(x, y, 20 * k, '#22163d'); }
          return s;
        })),
        ...t.n('arm', 16, (r, i) => { const x = rr(r, 40, 1560), kind = i % 4 === 0 ? 'phone' : i % 4 === 2 ? 'stick' : 'arm', c = pick(r, lc); const u = kind === 'arm' ? spr('arm', '#0b0814') : msp(kind, kind === 'phone' ? '#e9f6ff' : c); return t.el('ar' + i, t.img(u, { left: em(x), top: em(rr(r, 690, 745)), width: em(30), height: em(kind === 'arm' ? 110 : 120), transformOrigin: '50% 100%', '--a': `${N(rr(r, 8, 18))}deg`, animation: `fhs-rock ${N(rr(r, 0.5, 1.1))}s ease-in-out ${N(-r() * 2)}s infinite` })); }),
        ...t.n('ph', 12, (r, i) => t.el('ph' + i, { position: 'absolute', left: em(rr(r, 40, 1560)), top: em(rr(r, 770, 830)), width: em(8), height: em(8), borderRadius: '50%', background: '#ffffff', boxShadow: '0 0 1em #ffffff', '--o0': 0.1, animation: `fhs-tw ${N(rr(r, 0.8, 2.2))}s ease-in-out ${N(-r() * 2)}s infinite` })),
        t.el('crowdF', { position: 'absolute', inset: 0, '--by': em(-7), animation: 'fhs-bob .5s ease-in-out -.25s infinite' }, t.art('crowd', () => {
          const r = t.r('cr'); let s = '';
          for (let i = 0; i < 46; i++) { const x = rr(r, -20, 1620), y = rr(r, 820, 870), k = rr(r, 0.9, 1.3); s += ell(x, y + 60 * k, 44 * k, 60 * k, '#0b0814') + circ(x, y, 22 * k, '#0b0814'); }
          s += rect(-10, 880, 1620, 40, '#0b0814');
          return s;
        })),
        // notes de musique qui s'envolent, confettis qui tombent
        ...drift(t, 'nt', t.n('nt', 12, (r) => { const c = pick(r, lc); return { x: rr(r, 80, 1520), y: 760, w: rr(r, 26, 40), h: rr(r, 36, 52), y1: -720, x1: rr(r, -80, 80), r1: rr(r, -40, 40), dur: rr(r, 9, 15), dl: -r() * 15, sw: 2.5, sr: 10, swd: 2.6, fade: true, op: 0.9, img: spr(r() < 0.5 ? 'note1' : 'note2', c) }; })),
        ...drift(t, 'cf', t.n('cf', 26, (r) => ({ x: rr(r, 0, 1600), y: -30, w: rr(r, 8, 13), h: rr(r, 5, 8), y1: 960, x1: rr(r, -120, 120), r1: rr(r, 300, 900), dur: rr(r, 7, 13), dl: -r() * 13, sw: 3, sr: 30, swd: 1.6, bg: pick(r, [...lc, '#ffffff']), round: '2px', op: 0.95 }))),
      ];
    },
  });

  // position en % de la scène (pour les éléments qui changent de taille de police : leurs « em » ne sont plus ceux de la scène)
  const pct = (x, y, w, h) => ({ left: N(x / 16) + '%', top: N(y / 9) + '%', ...(w != null ? { width: N(w / 16) + '%' } : null), ...(h != null ? { height: N(h / 9) + '%' } : null) });
  // ---------------- PAPIER : feuille à grands carreaux (Seyès), gribouillis au stylo, avions en papier ----------------
  def('paper', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const ink = '#2b4fa8', pen = (d, w) => line(d, ink, w || 2.6, ' opacity=".8"');
      return [
        t.art('sheet', (p) => {
          const r = t.r('pa');
          let s = rect(0, 0, W, H, o.bg1);
          for (let y = 24; y < H; y += 8) s += rect(0, y, W, (y - 24) % 32 === 0 ? 1.6 : 0.9, (y - 24) % 32 === 0 ? '#8fb0dc' : '#bccfe9', ` opacity="${(y - 24) % 32 === 0 ? 0.8 : 0.55}"`);
          for (let x = 262; x < W; x += 32) s += rect(x, 0, 0.9, H, '#c9b6e2', ' opacity=".5"');
          s += rect(230, 0, 2.4, H, '#e8737a', ' opacity=".85"');
          [150, 450, 750].forEach((y) => { s += circ(110, y, 20, '#e9e3d6') + circ(110, y + 2, 20, 'rgba(0,0,0,.08)') + circ(110, y, 18, '#d8d1c2'); });
          // tache de café et gribouillis
          s += circ(1380, 720, 92, 'none', ' stroke="#c9a06a" stroke-width="9" opacity=".3"') + circ(1386, 716, 84, 'none', ' stroke="#c9a06a" stroke-width="3" opacity=".22"');
          let sp = 'M1110 230'; for (let k = 0; k < 60; k++) { const a = k * 0.42, rr2 = 3 + k * 0.9; sp += `L${N(1110 + Math.cos(a) * rr2)} ${N(230 + Math.sin(a) * rr2)}`; } s += pen(sp, 2.2);
          s += [[560, 150], [1180, 120], [1500, 420], [330, 640]].map(([x, y]) => pen(`M${x} ${y - 14}L${x + 4} ${y - 4}L${x + 15} ${y - 4}L${x + 6} ${y + 3}L${x + 10} ${y + 14}L${x} ${y + 7}L${x - 10} ${y + 14}L${x - 6} ${y + 3}L${x - 15} ${y - 4}L${x - 4} ${y - 4}Z`, 2)).join('');
          s += circ(1470, 590, 30, 'none', ` stroke="${ink}" stroke-width="2.6" opacity=".8"`) + circ(1460, 583, 3.2, ink) + circ(1480, 583, 3.2, ink) + pen('M1457 600Q1470 610 1483 600');
          s += pen('M300 820L330 740L360 820Z M330 740Q318 690 330 660Q342 690 330 740 M312 800L292 830L318 812 M348 800L368 830L342 812') + circ(330, 700, 7, 'none', ` stroke="${ink}" stroke-width="2"`);
          s += pen('M1250 560h70v70h-70z M1250 560l26 -22h70l-26 22 M1346 538v70l-26 22');
          s += pen('M1150 820C1180 790 1220 830 1250 800') + pen('M1240 790l12 10l-14 6');
          s += pen('M480 790q20 -30 40 0t40 0', 2.2) + pen('M1080 250l40 -10M1080 262l52 -12', 2);
          // crayon posé en biais et trombone
          s += `<g transform="rotate(-24 1130 830)">${rect(940, 815, 300, 30, '#f6c84c')}${rect(940, 815, 300, 9, '#ffe08a')}${rect(940, 836, 300, 9, '#d9a92c')}${rect(910, 815, 32, 30, '#c9c9cf')}${rect(880, 815, 32, 30, '#ff9fb2', ' rx="6"')}${path('M1240 815L1300 830L1240 845Z', '#f2d8b0')}${path('M1282 825.5L1300 830L1282 834.5Z', '#3b3b44')}</g>`;
          s += path('M760 0V60Q760 80 780 80Q800 80 800 60V10Q800 -4 788 -4Q776 -4 776 10V56', 'none', ' stroke="#9aa3ad" stroke-width="5" stroke-linecap="round"');
          // renforts des trous de reliure
          [150, 450, 750].forEach((y) => { s += circ(110, y, 28, 'none', ' stroke="#f1ece2" stroke-width="8"'); });
          // post-it jaune scotché en haut à droite, avec une liste
          s += `<g transform="rotate(4 1440 230)">${rect(1350, 150, 190, 180, 'rgba(0,0,0,.08)')}${rect(1344, 142, 190, 180, '#ffe97a')}${path('M1534 302L1534 322L1514 322Z', '#f2d14a')}${rect(1410, 128, 60, 24, 'rgba(255,255,255,.55)')}</g>`;
          s += `<g transform="rotate(4 1440 230)" font-family="cursive" font-size="22" fill="#5a4a1a">${['☐ Maths p. 42', '☑ Lecture', '☐ Sortie mardi'].map((t2, k) => `<text x="1362" y="${190 + k * 36}">${t2}</text>`).join('')}</g>`;
          // règle en plastique en bas à gauche
          s += `<g transform="rotate(-6 560 830)">${rect(320, 806, 440, 46, '#a9d8f0', ' opacity=".75" rx="4"')}${Array.from({ length: 44 }, (_, k) => rect(326 + k * 10, 806, 1.4, k % 5 ? 10 : 18, '#2b5a7a')).join('')}${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<text x="${323 + k * 50}" y="844" font-family="sans-serif" font-size="11" fill="#2b5a7a">${k}</text>`).join('')}</g>`;
          // gomme
          s += `<g transform="rotate(14 1010 120)">${rect(950, 98, 120, 46, '#ff9fb2', ' rx="8"')}${rect(950, 98, 52, 46, '#5a8fd8', ' rx="8"')}${rect(990, 98, 14, 46, '#5a8fd8')}${line('M960 112H990', '#ffffff', 2, ' opacity=".6"')}</g>`;
          // page cornée en bas à droite
          s += path('M1600 790L1600 900L1490 900Z', '#e9e2d2') + path('M1600 790L1490 900L1520 830Z', '#ffffff') + path('M1600 790L1520 830L1490 900', 'none', ' stroke="#d2c8b2" stroke-width="2"');
          // fleur et maison gribouillées dans la marge du bas
          s += pen('M820 880q-10 -30 0 -50 M820 830c-14 -14 -14 -30 0 -32c14 2 14 18 0 32c-18 -6 -30 2 -24 12c8 8 18 0 24 -12c6 12 16 20 24 12c6 -10 -6 -18 -24 -12', 2);

          return s;
        }),
        ...scribble(t, 'tx', [['Brouillon', 560, 770, 44, -6, ink, 0.7], ['Ne pas oublier :', 270, 60, 32, -2, ink, 0.6], ['→ les devoirs !', 290, 104, 32, -2, '#d6334a', 0.6], ['12 + 8 = 20 ✓', 1060, 40, 30, 2, ink, 0.55]]),
        t.still(`<text x="560" y="800" font-family="cursive" font-size="44" fill="${ink}" opacity=".7" transform="rotate(-6 560 780)">Brouillon</text>`),
        ...drift(t, 'pl', t.n('pl', 2, (r, i) => ({ x: -160, y: i ? 260 : 520, w: 110, h: 55, x1: 1900, y1: i ? 160 : -200, r0: i ? 6 : -4, r1: i ? -4 : -12, dur: i ? 19 : 25, dl: i ? -4 : -15, sw: 0, img: spr('plane', '#ffffff', '#dfe6f2') }))),
        t.still(`<image href="${spr('plane', '#ffffff', '#dfe6f2').slice(5, -2)}" x="1020" y="230" width="110" height="55"/>`),
      ];
    },
  });

  // ---------------- NÉON : rue la nuit sous la pluie, enseignes lumineuses ----------------
  const neonText = (x, y, txt, c, size, extra) => `<g filter="url(#nglow)"><text x="${x}" y="${y}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="none" stroke="${c}" stroke-width="${N(size * 0.06)}" ${extra || ''}>${txt}</text></g><text x="${x}" y="${y}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="none" stroke="#ffffff" stroke-width="${N(size * 0.02)}" opacity=".85" ${extra || ''}>${txt}</text>`;
  def('neon', {
    fit: 'bottom', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bgColor || '#0a0610',
    layers: (t, o) => {
      const E = t.E, defs = '<defs><filter id="nglow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
      return [
        t.art('city', (p) => {
          const r = t.r('ne');
          let s = defs + sky(p + 's', [[0, '#07030f'], [0.55, '#1c0a33'], [0.8, '#3a0f4a']]);
          s += skyline(r, { y: 640, minW: 50, maxW: 120, minH: 160, maxH: 460, fill: '#160a29', win: ['#ff5ad8', '#5af2ff', '#ffe066'], winP: 0.12, winW: 3, winH: 5, gapX: 8, gapY: 10, roofs: true });
          s += skyline(r, { y: 680, minW: 60, maxW: 140, minH: 80, maxH: 260, fill: '#0f0620', win: ['#ff5ad8', '#5af2ff'], winP: 0.16, winW: 4, winH: 6, roofs: true });
          // immeubles de la rue, à gauche et à droite
          // rue qui file vers le fond, trottoirs
          s += rect(-10, 690, 1620, 120, '#0a0514') + path('M560 700L1040 700L1500 810L100 810Z', '#120a22') + line('M800 712V730M800 746V770M800 786V808', '#3a2a55', 4);
          s += rect(-10, 120, 380, 700, '#0b0516') + rect(1230, 160, 380, 660, '#0b0516') + rect(360, 120, 14, 700, '#140a26') + rect(1226, 160, 14, 660, '#140a26');
          for (let y = 150; y < 760; y += 38) for (let x = 18; x < 350; x += 30) if (r() < 0.3) s += rect(x, y, 14, 18, pick(r, ['#ffd27a', '#ff9ad8', '#2b1847', '#2b1847']), ' opacity=".7"');
          for (let y = 190; y < 760; y += 38) for (let x = 1256; x < 1590; x += 30) if (r() < 0.3) s += rect(x, y, 14, 18, pick(r, ['#9af2ff', '#ffd27a', '#2b1847', '#2b1847']), ' opacity=".7"');
          [470, 1130].forEach((x) => { s += rect(x - 3, 560, 6, 150, '#1d1230') + path(`M${x} 562Q${x} 548 ${x + (x < 800 ? 34 : -34)} 548`, 'none', ' stroke="#1d1230" stroke-width="5"') + circ(x + (x < 800 ? 34 : -34), 552, 8, '#fff1c4') + glow('nl' + x, x + (x < 800 ? 34 : -34), 560, 90, '#ffd9a0', 0.3); });
          // enseignes
          s += rect(150, 660, 170, 84, '#120822', ' rx="8"') + neonText(172, 724, 'BAR', '#5af2ff', 58);
          s += neonText(40, 600, 'OPEN', '#ff4fd8', 70) + neonText(1290, 760, '24/7', '#ffe066', 64);
          s += `<g filter="url(#nglow)">${path('M1420 470C1380 440 1360 410 1380 390C1396 374 1414 380 1420 396C1426 380 1444 374 1460 390C1480 410 1460 440 1420 470Z', 'none', ' stroke="#ff3b6b" stroke-width="5"')}</g>`;
          s += `<g filter="url(#nglow)">${path('M1300 560H1440L1420 540M1440 560L1420 580', 'none', ' stroke="#7cff6b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"')}</g>` + neonText(1290, 640, 'CAFÉ', '#ff9b3d', 52);
          // sol mouillé et reflets
          s += `<defs>${lg(p + 'g', [[0, '#120822'], [1, '#05020a']])}</defs>` + rect(-10, 800, 1620, 110, `url(#${p}g)`) + rect(-10, 798, 1620, 3, '#2b1847');
          [[75, '#ff4fd8'], [295, '#5af2ff'], [1340, '#ffe066'], [1420, '#ff3b6b'], [1350, '#ff9b3d']].forEach(([x, c]) => { s += rect(x - 30, 806, 60, 90, c, ' opacity=".14"') + rect(x - 8, 806, 16, 94, c, ' opacity=".22"'); });
          for (let i = 0; i < 30; i++) s += ell(rr(r, 0, 1600), rr(r, 820, 890), rr(r, 30, 90), rr(r, 2, 5), pick(r, ['#ff4fd8', '#5af2ff', '#ffe066']), ` opacity="${N(rr(r, 0.1, 0.3))}"`);
          return s;
        }),
        // enseignes qui grésillent
        t.el('fl1', t.img(cached('neonOpen', () => svg('0 510 300 120', defs + neonText(40, 600, 'OPEN', '#ff4fd8', 70))), { left: 0, top: em(510), width: em(300), height: em(120), animation: 'fhs-flick 4.2s linear infinite' })),
        t.el('fl2', t.img(cached('neon247b', () => svg('1250 670 260 120', defs + neonText(1290, 760, '24/7', '#ffe066', 64))), { left: em(1250), top: em(670), width: em(260), height: em(120), animation: 'fhs-flick 6.4s linear -2s infinite' })),
        // voiture volante avec traînée
        t.el('car', { position: 'absolute', left: em(-220), top: em(150), width: em(200), height: em(16), borderRadius: 99, background: 'linear-gradient(90deg, rgba(90,242,255,0), rgba(90,242,255,.75))', '--x1': em(2100), '--y1': em(40), animation: 'fhs-move 9s linear -3s infinite' }),
        ...drift(t, 'rn', t.n('rn', 30, (r) => ({ x: rr(r, -100, 1650), y: -120, w: 2, h: rr(r, 50, 90), x1: -110, y1: 1050, r0: 6, r1: 6, dur: rr(r, 0.7, 1.1), dl: -r() * 1.2, op: rr(r, 0.25, 0.5), bg: 'linear-gradient(180deg, rgba(180,220,255,0), rgba(180,220,255,.9))' }))),
      ];
    },
  });

  // ---------------- TERMINAL : vieil écran cathodique, journaux qui défilent, curseur qui clignote ----------------
  def('terminal', {
    fit: 'center', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bgColor || '#030703',
    layers: (t, o) => {
      const E = t.E, g = '#41ff8a', mono = "'VT323', ui-monospace, monospace";
      const logs = ['[ OK ] Démarrage de la classe', '[ OK ] Élèves connectés : 28/28', '[ .. ] Chargement de la leçon', '> ping recreation.local', '64 octets : temps=15 min', '[ OK ] Cahiers ouverts', '[WARN] Bavardages détectés', '> calc 6 * 7', '= 42', '[ OK ] Tableau nettoyé', '> ls devoirs/', 'maths.txt  francais.txt', '[ OK ] Silence rétabli', '> date', '[ .. ] Synchronisation horloge', '[ OK ] Cantine : 12:00', '> echo "Bonne journée"', 'Bonne journée'];
      return [
        t.art('crt', (p) => {
          const r = t.r('te');
          let s = `<defs>${rg(p + 'g', [[0, '#0b2a14'], [0.7, '#041207'], [1, '#010401']], 0.5, 0.5, 0.75)}</defs>` + rect(0, 0, W, H, `url(#${p}g)`);
          for (let i = 0; i < 40; i++) s += rect(rr(r, 60, 1540), rr(r, 60, 840), rr(r, 30, 120), 3, g, ` opacity="${N(rr(r, 0.03, 0.08))}"`);
          // panneau de surveillance à droite
          s += rect(1210, 110, 300, 250, 'none', ` stroke="${g}" stroke-width="2" opacity=".45"`) + rect(1210, 110, 300, 34, g, ' opacity=".18"');
          s += rect(90, 650, 340, 150, 'none', ` stroke="${g}" stroke-width="2" opacity=".35"`);
          let wave = 'M100 760'; for (let x = 100; x <= 420; x += 8) wave += `L${x} ${N(740 + Math.sin(x / 18) * 18 + (r() - 0.5) * 14)}`; s += line(wave, g, 2, ' opacity=".55"');
          // cadre de l'écran (coins arrondis du tube)
          s += path(`M0 0H${W}V${H}H0Z M70 40Q20 40 20 90V810Q20 860 70 860H1530Q1580 860 1580 810V90Q1580 40 1530 40Z`, '#0e0f0c', ' fill-rule="evenodd"') + path('M70 40Q20 40 20 90V810Q20 860 70 860H1530Q1580 860 1580 810V90Q1580 40 1530 40Z', 'none', ' stroke="#1d2019" stroke-width="10"');
          s += circ(1540, 882, 5, '#2b2b26');
          return s;
        }),
        t.el('logs', { position: 'absolute', ...pct(70, 70, 560, 520), overflow: 'hidden', fontFamily: mono, fontSize: em(26), lineHeight: 1.25, color: g, opacity: 0.5, whiteSpace: 'pre', maskImage: 'linear-gradient(180deg, transparent, #000 15%, #000 85%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 15%, #000 85%, transparent)' },
          E('div', { style: { '--sy': '-50%', '--sx': '0', animation: 'fhs-scroll 40s linear infinite' } }, [...logs, ...logs].map((l, i) => E('div', { key: i }, l)))),
        t.el('mon', { position: 'absolute', ...pct(1225, 116, 270), fontFamily: mono, fontSize: em(24), color: g, opacity: 0.75, lineHeight: 1.3 },
          [E('div', { key: 'h' }, 'SYSTÈME'), ...['CPU', 'MÉM', 'RÉSEAU', 'CAFÉ'].map((k, i) => E('div', { key: k, style: { display: 'flex', alignItems: 'center', gap: '.5em', marginTop: '.35em' } }, E('span', { style: { width: '4.2em' } }, k), E('span', { style: { flex: 1, height: '.55em', background: 'rgba(65,255,138,.18)', position: 'relative', overflow: 'hidden' } }, E('span', { style: { position: 'absolute', inset: 0, background: g, transformOrigin: '0 50%', '--f': 0.3, animation: `fhs-flapx ${N(2.2 + i * 0.9)}s ease-in-out ${-i}s infinite` } }))))]),
        t.el('prompt', { position: 'absolute', ...pct(70, 800), fontFamily: mono, fontSize: em(30), color: g, opacity: 0.85, whiteSpace: 'nowrap' }, ['eleve@classe:~$ ', E('span', { key: 'c', style: { display: 'inline-block', width: '.55em', height: '.9em', verticalAlign: '-.12em', background: g, animation: 'fhs-blink 1.06s steps(1) infinite' } })]),
        t.still(`<g font-family="monospace" font-size="24" fill="${g}" opacity=".5">${logs.slice(0, 12).map((l, i) => `<text x="80" y="${100 + i * 34}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`).join('')}</g>`),
        t.el('roll', { position: 'absolute', left: 0, top: em(-120), width: '100%', height: em(120), background: 'linear-gradient(180deg, rgba(65,255,138,0), rgba(65,255,138,.06), rgba(65,255,138,0))', '--y1': em(1140), animation: 'fhs-move 7s linear infinite' }),
        t.el('led', { position: 'absolute', left: em(1535), top: em(877), width: em(10), height: em(10), borderRadius: '50%', background: g, boxShadow: `0 0 .8em ${g}`, '--o0': 0.4, animation: 'fhs-tw 2.4s ease-in-out infinite' }),
      ];
    },
  });

  // ---------------- COUCHER DE SOLEIL : soleil rayé, montagnes néon, sol quadrillé qui avance, palmiers ----------------
  def('sunset', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E;
      return [
        t.art('sky', (p) => {
          const r = t.r('su');
          let s = sky(p + 's', [[0, o.bg2], [0.35, '#4a1466'], [0.55, o.bg1], [0.67, o.bg3]]) + starsSvg(r, 90, { y1: 300 });
          // soleil rayé
          s += `<defs>${lg(p + 'sun', [[0, '#ffe36e'], [0.5, '#ff8a4c'], [1, '#ff2f7d']])}<clipPath id="${p}c">${[0, 1, 2, 3, 4, 5, 6].map((k) => rect(560, 390 + k * 30 + (k > 2 ? (k - 2) * 4 : 0), 480, 30 - (k > 2 ? (k - 2) * 4 : 0) - (k > 2 ? 2 : 0))).join('')}${rect(560, 380, 480, 100)}</clipPath></defs>`;
          s += glow(p + 'sg', 800, 520, 420, '#ff6a8a', 0.45) + `<g clip-path="url(#${p}c)">${circ(800, 600, 210, `url(#${p}sun)`)}</g>`;
          return s;
        }),
        shooting(t, 'sh', 300, 90, 360, 140, 13, 2),
        t.art('mounts', (p) => {
          const r = t.r('mo');
          const ridge = (x0, x1, h, n) => { const pts = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push([x, 600 - (i % 2 ? h * rr(r, 0.5, 1) : h * rr(r, 0.05, 0.3))]); } pts[0][1] = 600; pts[n][1] = 600; return pts; };
          const L = ridge(-20, 560, 190, 8), R = ridge(1040, 1620, 210, 8);
          let s = '';
          [L, R].forEach((pts) => { s += path(`M${P(pts)}Z`, '#1d0b33') + line(`M${P(pts)}`, '#ff4fd8', 3, ' opacity=".9"'); for (let i = 1; i < pts.length - 1; i++) s += line(`M${N(pts[i][0])} ${N(pts[i][1])}L${N(pts[i][0] + (r() - 0.5) * 60)} 600`, '#ff4fd8', 1.4, ' opacity=".45"'); });
          s += rect(-10, 598, 1620, 4, '#ff8ad8');
          return s;
        }),
        // sol quadrillé en perspective qui défile vers nous
        t.el('floor', { position: 'absolute', left: 0, top: em(600), width: '100%', height: em(300), overflow: 'hidden', background: 'linear-gradient(180deg, #2a0b45, #12051f)', perspective: em(120), perspectiveOrigin: '50% 0' },
          E('div', { style: { position: 'absolute', left: '-150%', width: '400%', top: 0, height: em(1600), transformOrigin: '50% 0', transform: 'rotateX(80deg)' } },
            E('div', { style: { position: 'absolute', left: 0, right: 0, top: em(-80), bottom: 0, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,79,216,.85) 0 .25em, transparent .25em 8em), repeating-linear-gradient(90deg, rgba(255,79,216,.85) 0 .25em, transparent .25em 8em)', '--sy': em(80), '--sx': '0', animation: 'fhs-scroll 1.6s linear infinite' } }))),
        t.still(`<defs>${lg('flo', [[0, '#2a0b45'], [1, '#12051f']])}</defs>${rect(0, 600, 1600, 300, 'url(#flo)')}${Array.from({ length: 21 }, (_, i) => line(`M800 600L${-1200 + i * 200} 900`, '#ff4fd8', 2)).join('')}${[610, 625, 648, 685, 740, 820].map((y) => line(`M0 ${y}H1600`, '#ff4fd8', 2)).join('')}`),
        t.art('palms', (p) => {
          const r = t.r('pa');
          const pl = (x, base, h, lean) => `<g transform="translate(3 -2)" opacity=".8">${palm(prng(x), x, base, h, lean, { trunk: '#ff4fd8', trunk2: '#ff4fd8', leaf: '#ff4fd8', leaf2: '#ff4fd8' })}</g>` + palm(prng(x), x, base, h, lean, { trunk: '#14061f', trunk2: '#1a0828', leaf: '#14061f', leaf2: '#1a0828' });
          return pl(120, 905, 560, 110) + pl(1490, 905, 520, -100) + pl(260, 905, 360, 50);
        }),
      ];
    },
  });

  // ---------------- BONBON : pays des friandises, sucettes qui tournent, nuages de barbe à papa ----------------
  def('candy', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E, sw = ['#ff4f9a', '#7c4dff', '#4fd1ff', '#ffd43b', '#5be08a'];
      const swirl = (c1, c2) => cached('sw' + c1 + c2, () => svg('-50 -50 100 100', circ(0, 0, 49, c1) + Array.from({ length: 6 }, (_, i) => `<path d="M0 0 C 18 -10, 30 10, 44 ${N(-6 + i)}" transform="rotate(${i * 60})" fill="none" stroke="${c2}" stroke-width="9" stroke-linecap="round"/>`).join('') + circ(0, 0, 49, 'none', ' stroke="rgba(255,255,255,.6)" stroke-width="3"') + ell(-18, -22, 10, 6, 'rgba(255,255,255,.55)', ' transform="rotate(-30 -18 -22)"')));
      const lolly = (k, x, y, R, stick, c1, c2) => [
        t.el('st' + k, { position: 'absolute', left: em(x - 7), top: em(y), width: em(14), height: em(stick), borderRadius: 7, background: 'linear-gradient(90deg, #fff, #e8e2f2)', boxShadow: 'inset -.2em 0 0 rgba(0,0,0,.08)' }),
        t.el('lo' + k, t.img(swirl(c1, c2), { left: em(x - R), top: em(y - R), width: em(R * 2), height: em(R * 2), animation: `fhs-spin ${20 + R / 10}s linear infinite` })),
        t.still(rect(x - 7, y, 14, stick, '#ffffff') + `<image href="${swirl(c1, c2).slice(5, -2)}" x="${x - R}" y="${y - R}" width="${R * 2}" height="${R * 2}"/>`),
      ];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [1, '#fff0f7']]) + glow(p + 'g', 800, 300, 600, '#ffffff', 0.35)),
        ...clouds(t, 'cl', [{ x: -260, y: 80, k: 1, dx: 2000, dur: 100, dl: -10, c: '#ffd1ea', s: '#ffb3dc', h: '#ffe6f4' }, { x: -260, y: 220, k: 0.7, dx: 2000, dur: 80, dl: -50, c: '#d6e8ff', s: '#b9d4ff', h: '#eef5ff' }, { x: -260, y: 30, k: 0.6, dx: 2000, dur: 120, dl: -85, c: '#ffd1ea', s: '#ffb3dc', h: '#ffe6f4' }]),
        t.still(cloud(380, 120, 1, '#ffd1ea', '#ffb3dc', '#ffe6f4') + cloud(1150, 230, 0.7, '#d6e8ff', '#b9d4ff', '#eef5ff')),
        t.art('land', (p) => {
          const r = t.r('ca');
          let s = '';
          // collines en boules de gomme avec grains de sucre
          [[-60, 720, 300, '#9be8c6'], [300, 760, 260, '#ffc2dd'], [700, 740, 320, '#ffe58f'], [1100, 760, 280, '#c9b6ff'], [1480, 720, 300, '#9be8c6']].forEach(([x, y, R, c]) => { s += ell(x + 140, y + 60, R, R * 0.62, c) + ell(x + 100, y + 20, R * 0.5, R * 0.22, 'rgba(255,255,255,.35)'); for (let k = 0; k < 18; k++) s += circ(x + 140 + rr(r, -R * 0.8, R * 0.8), y + 60 + rr(r, -R * 0.4, R * 0.1), 3, '#ffffff', ' opacity=".7"'); });
          // sucres d'orge
          const cane = (x, y, h, rot) => `<g transform="rotate(${rot} ${x} ${y})"><defs><pattern id="${p}st${x}" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${rect(0, 0, 24, 24, '#ffffff')}${rect(0, 0, 10, 24, '#ff3b5c')}</pattern></defs>${path(`M${x} ${y}V${y - h}A40 40 0 0 1 ${x + 80} ${y - h}`, 'none', ` stroke="url(#${p}st${x})" stroke-width="22" stroke-linecap="round"`)}</g>`;
          s += cane(430, 860, 220, -8) + cane(1130, 870, 180, 6);
          // petits gâteaux et beignets
          const cupcake = (x, y, k, c) => path(`M${x - 40 * k} ${y - 50 * k}L${x + 40 * k} ${y - 50 * k}L${x + 30 * k} ${y}L${x - 30 * k} ${y}Z`, '#ff8fb8') + Array.from({ length: 5 }, (_, i) => line(`M${N(x - 30 * k + i * 15 * k)} ${N(y - 48 * k)}L${N(x - 24 * k + i * 12 * k)} ${N(y - 2)}`, 'rgba(255,255,255,.4)', 3)).join('') + circ(x - 24 * k, y - 62 * k, 24 * k, c) + circ(x + 24 * k, y - 62 * k, 24 * k, c) + circ(x, y - 80 * k, 30 * k, c) + circ(x, y - 116 * k, 10 * k, '#e63946') + Array.from({ length: 8 }, (_, i) => rect(x - 30 * k + rr(r, 0, 60 * k), y - 100 * k + rr(r, 0, 50 * k), 8 * k, 3 * k, pick(r, sw), ` rx="1.5" transform="rotate(${N(rr(r, 0, 180))} ${N(x)} ${N(y - 70 * k)})"`)).join('');
          s += cupcake(640, 880, 1, '#fff3c4') + cupcake(980, 885, 0.8, '#c9b6ff');
          s += circ(1300, 830, 54, '#e2a46b') + circ(1300, 822, 50, '#ff7fb4') + circ(1300, 830, 16, '#fff0f7') + Array.from({ length: 14 }, () => rect(1300 + rr(r, -40, 40), 822 + rr(r, -40, 30), 9, 3, pick(r, sw), ` transform="rotate(${N(rr(r, 0, 180))} 1300 822)"`)).join('');
          // château en pain d'épices au fond, sur la colline jaune
          { const cx = 860, b = 700;
            s += rect(cx - 110, b - 130, 220, 130, '#c9844a') + rect(cx - 150, b - 190, 60, 190, '#b8733c') + rect(cx + 90, b - 190, 60, 190, '#b8733c') + rect(cx - 30, b - 230, 60, 100, '#c9844a');
            for (const [x, w, y] of [[cx - 150, 60, b - 190], [cx + 90, 60, b - 190], [cx - 30, 60, b - 230]]) { s += path(`M${x - 8} ${y + 4}L${x + w / 2} ${y - 60}L${x + w + 8} ${y + 4}Z`, '#ff7fb4') + path(`M${x - 8} ${y + 4}Q${x + w / 4} ${y + 18} ${x + w / 2} ${y + 6}Q${x + w * 0.75} ${y + 18} ${x + w + 8} ${y + 4}`, 'none', ' stroke="#ffffff" stroke-width="7" stroke-linecap="round"') + circ(x + w / 2, y - 64, 8, '#ffd43b'); }
            s += path(`M${cx - 110} ${b - 130}q14 14 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0`, 'none', ' stroke="#ffffff" stroke-width="8" stroke-linecap="round"');
            s += path(`M${cx - 26} ${b}V${b - 54}Q${cx} ${b - 80} ${cx + 26} ${b - 54}V${b}Z`, '#7a3d1e') + [[-120, -150], [100, -150], [-60, -90], [40, -90], [-12, -200]].map(([dx, dy]) => rect(cx + dx, b + dy, 22, 22, '#ffe58f', ' rx="11"') + line(`M${cx + dx + 11} ${b + dy}V${b + dy + 22}M${cx + dx} ${b + dy + 11}H${cx + dx + 22}`, '#c9844a', 2)).join('');
            for (let k = 0; k < 14; k++) s += circ(cx - 140 + k * 21, b - 196 + (k % 3) * 3, 4, pick(r, sw));
          }
          // chemin de dragées et rivière de chocolat
          s += path('M-20 820Q300 800 560 830T1100 820T1620 800V860H-20Z', '#7a3d1e') + path('M-20 822Q300 802 560 832T1100 822T1620 802', 'none', ' stroke="#a8582c" stroke-width="5" opacity=".7"');
          for (let k = 0; k < 18; k++) { const x = 60 + k * 86; s += ell(x, 850 - Math.sin(k) * 6, 16, 10, pick(r, ['#ffc2dd', '#c9b6ff', '#9be8c6', '#ffe58f'])); }
          // guimauves
          [[160, 848], [210, 852], [1480, 846], [1530, 852]].forEach(([x, y]) => { s += rect(x - 18, y - 30, 36, 30, '#fff6fb', ' rx="10"') + ell(x, y - 30, 18, 6, '#ffe3f0'); });
          s += path('M-20 900L-20 860Q400 830 800 856Q1200 880 1620 850L1620 900Z', '#ffd1ea');
          return s;
        }),
        ...lolly('a', 190, 520, 120, 380, '#ff7fb4', '#ffffff'), ...lolly('b', 1430, 480, 130, 420, '#7c9bff', '#fff3c4'), ...lolly('c', 330, 700, 60, 200, '#ffe066', '#ff4f9a'), ...lolly('d', 1270, 700, 54, 190, '#5be08a', '#ffffff'),
        ...drift(t, 'wb', t.n('wb', 8, (r) => ({ x: rr(r, 0, 1600), y: -60, w: 54, h: 26, y1: 1000, x1: rr(r, -120, 120), r1: rr(r, -400, 400), dur: rr(r, 12, 20), dl: -r() * 20, sw: 2, swd: 3, img: cached('wrap' + (r() * 4 | 0), () => { const c = ['#ff4f9a', '#7c4dff', '#4fd1ff', '#ffd43b'][Math.floor(Math.random() * 4)]; return svg('0 0 54 26', path('M0 2L14 9V17L0 24Z', c, ' opacity=".8"') + path('M54 2L40 9V17L54 24Z', c, ' opacity=".8"') + ell(27, 13, 15, 11, c) + path('M18 8Q27 4 36 8', 'none', ' stroke="#ffffff" stroke-width="2.4" opacity=".7"')); }) }))),
                ...drift(t, 'sp', t.n('sp', 26, (r) => ({ x: rr(r, 0, 1600), y: -30, w: 6, h: 18, y1: 980, x1: rr(r, -80, 80), r1: rr(r, -700, 700), dur: rr(r, 8, 14), dl: -r() * 14, bg: pick(r, sw), round: 4 }))),
      ];
    },
  });

  // dessin en pixels à partir de lignes de texte (« X » = pixel allumé)
  const pix = (rows, c, k) => rows.map((row, y) => Array.from(row).map((ch, x) => (ch === '.' ? '' : rect(x * k, y * k, k + 0.3, k + 0.3, typeof c === 'string' ? c : c[ch] || '#fff'))).join('')).join('');
  const pixSvg = (rows, c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${pix(rows, c, 1)}</svg>`;
  const INV = {
    a1: ['..X.....X..', '...X...X...', '..XXXXXXX..', '.XX.XXX.XX.', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X.X.....X.X', '...XX.XX...'],
    a2: ['..X.....X..', 'X..X...X..X', 'X.XXXXXXX.X', 'XXX.XXX.XXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..X.....X..', '.X.......X.'],
    b1: ['...XX...', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '..X..X..', '.X.XX.X.', 'X.X..X.X'],
    b2: ['...XX...', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '.X.XX.X.', 'X......X', '.X....X.'],
    ship: ['......X......', '.....XXX.....', '.....XXX.....', '.XXXXXXXXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX'],
    heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    ufo: ['.....XXXXXX.....', '...XXXXXXXXXX...', '..XXXXXXXXXXXX..', '.XX.XX.XX.XX.XX.', 'XXXXXXXXXXXXXXXX', '..XXX..XX..XXX..', '...X........X...'],
  };
  Object.assign(SP, {
    astro: () => svg('0 0 80 100', rect(18, 34, 44, 40, '#d9dde6', ' rx="10"') + rect(10, 38, 12, 32, '#c4c9d4', ' rx="6"') + rect(58, 38, 12, 32, '#c4c9d4', ' rx="6"') + rect(24, 70, 14, 26, '#e8ebf1', ' rx="6"') + rect(42, 70, 14, 26, '#e8ebf1', ' rx="6"') + circ(40, 24, 22, '#eef1f6') + ell(40, 25, 15, 12, '#1d2b4f') + ell(35, 21, 5, 3.4, 'rgba(255,255,255,.6)') + rect(30, 46, 20, 12, '#7c8aa5', ' rx="3"') + circ(35, 52, 2.2, '#ff5a5f') + circ(43, 52, 2.2, '#5af2ff')),
    sat: () => svg('0 0 120 60', rect(0, 18, 40, 24, '#3a6bd6') + rect(80, 18, 40, 24, '#3a6bd6') + line('M10 18V42M20 18V42M30 18V42M90 18V42M100 18V42M110 18V42', '#9cc0ff', 1) + rect(44, 14, 32, 32, '#d8dce6', ' rx="4"') + line('M40 30H44M76 30H80', '#aab', 3) + line('M60 14V4', '#aab', 2) + circ(60, 3, 3, '#ffd166')),
  });

  // ---------------- BRUTAL : formes géométriques noires sur jaune, bandeau qui défile ----------------
  def('brutal', {
    fit: 'center', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E, k = '#111111', red = '#ff3b30';
      const ticker = 'L’HEURE ✱ THE TIME ✱ LA HORA ✱ DIE ZEIT ✱ L’ORA ✱ O TEMPO ✱ ';
      return [
        t.art('shapes', (p) => {
          const r = t.r('br');
          let s = rect(0, 0, W, H, o.bg1);
          // trame de points (demi-teinte)
          s += `<defs><pattern id="${p}h" width="18" height="18" patternUnits="userSpaceOnUse">${circ(9, 9, 3.4, k)}</pattern><pattern id="${p}z" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${rect(0, 0, 20, 40, k)}</pattern></defs>`;
          s += rect(40, 230, 260, 250, `url(#${p}h)`, ' opacity=".9"') + rect(1290, 520, 300, 220, `url(#${p}h)`, ' opacity=".9"');
          // blocs avec ombres franches
          s += rect(70, 90, 300, 110, k) + rect(1240, 70, 220, 220, 'none', ` stroke="${k}" stroke-width="16"`) + rect(1262, 92, 220, 220, k, ' opacity=".0"');
          s += path('M0 900V720H120V780H240V840H360V900Z', k) + circ(1520, 940, 230, k) + circ(1520, 940, 150, o.bg1) + circ(1520, 940, 80, red);
          s += rect(1380, 330, 160, 18, k) + rect(1380, 366, 110, 18, k) + rect(1380, 402, 140, 18, k);
          s += rect(380, 820, 900, 44, `url(#${p}z)`) + rect(380, 820, 900, 44, 'none', ` stroke="${k}" stroke-width="6"`);
          s += line('M420 120H700M700 120L660 90M700 120L660 150', k, 14);
          s += rect(1080, 640, 70, 70, red) + rect(1094, 654, 70, 70, 'none', ` stroke="${k}" stroke-width="8"`);
          for (let i = 0; i < 5; i++) s += rect(60 + i * 46, 560, 30, 30 + i * 22, k);
          return s;
        }),
        ...scribble(t, 'tx', [['N°1', 92, 100, 92, 0, '#ffe14d', 1], ['TEMPS', 412, 160, 48, 0, k, 1]], "'Archivo Black', Impact, sans-serif"),
        t.still(`<text x="92" y="180" font-family="Impact, sans-serif" font-size="92" fill="#ffe14d">N°1</text>`),
        t.el('ast', t.img(cached('aster', () => svg('-50 -50 100 100', Array.from({ length: 6 }, (_, i) => `<rect x="-7" y="-48" width="14" height="96" fill="${k}" transform="rotate(${i * 30})"/>`).join(''))), { left: em(1290), top: em(120), width: em(130), height: em(130), animation: 'fhs-spin 14s linear infinite' })),
        t.still(`<g transform="translate(1355 185)">${Array.from({ length: 6 }, (_, i) => `<rect x="-6" y="-62" width="12" height="124" fill="${k}" transform="rotate(${i * 30})"/>`).join('')}</g>`),
        t.el('band', { position: 'absolute', left: 0, ...pct(0, 760, 1600, 56), background: k, overflow: 'hidden' },
          E('div', { style: { display: 'flex', width: 'max-content', height: '100%', alignItems: 'center', '--sx': '-50%', animation: 'fhs-scroll 22s linear infinite' } }, [0, 1].map((i) => E('div', { key: i, style: { fontFamily: "'Archivo Black', Impact, sans-serif", fontSize: em(36), color: o.bg1, whiteSpace: 'pre', paddingRight: '.5em' } }, ticker.repeat(3))))),
        t.still(rect(0, 760, 1600, 56, k) + `<text x="20" y="800" font-family="Impact, sans-serif" font-size="36" fill="${o.bg1}">${ticker.repeat(2).replace(/’/g, "'")}</text>`),
      ];
    },
  });

  // ---------------- COSMOS : nébuleuse, planète à anneaux, galaxie, étoiles filantes, astronaute ----------------
  def('cosmos', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E;
      return [
        t.art('space', (p) => {
          const r = t.r('co');
          let s = rect(0, 0, W, H, o.bg2) + `<defs><filter id="${p}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter></defs>`;
          s += `<g filter="url(#${p}b)" opacity=".85">${ell(380, 260, 380, 160, o.bg1, ' opacity=".55" transform="rotate(-18 380 260)"')}${ell(1180, 520, 420, 170, o.bg3, ' opacity=".5" transform="rotate(14 1180 520)"')}${ell(760, 640, 300, 120, '#b0307a', ' opacity=".35"')}${ell(1300, 180, 220, 100, '#7c5cff', ' opacity=".45"')}</g>`;
          s += starsSvg(r, 320, { y1: 900, max: 2.4 });
          for (let i = 0; i < 26; i++) s += circ(rr(r, 0, 1600), rr(r, 0, 900), rr(r, 1.6, 3), pick(r, ['#bfe3ff', '#ffe7c4', '#ffd0f0']));
          // galaxie spirale
          let gx = ''; for (let k2 = 0; k2 < 2; k2++) for (let i = 0; i < 70; i++) { const a = i * 0.16 + k2 * Math.PI, d = i * 1.6; gx += circ(1330 + Math.cos(a) * d * 1.6, 160 + Math.sin(a) * d * 0.7, rr(r, 0.8, 2.2), '#e9e2ff', ` opacity="${N(1 - i / 80)}"`); }
          s += glow(p + 'gc', 1330, 160, 60, '#fff0d8', 0.8) + gx;
          // planète à anneaux
          s += `<defs>${rg(p + 'pl', [[0, '#ffd8a8'], [0.55, '#e0864a'], [1, '#5a2a3a']], 0.35, 0.3, 0.75)}${lg(p + 'ri', [[0, '#ffe9c7', 0.1], [0.5, '#ffe9c7', 0.85], [1, '#ffe9c7', 0.1]], 1, 0)}</defs>`;
          s += ell(240, 720, 260, 56, 'none', ` stroke="url(#${p}ri)" stroke-width="16" transform="rotate(-14 240 720)"`) + circ(240, 720, 150, `url(#${p}pl)`) + `<path d="M${240 - 255} ${720 + 60}A260 56 0 0 0 ${240 + 255} ${720 - 60}" transform="rotate(-14 240 720)" fill="none" stroke="url(#${p}ri)" stroke-width="16"/>`;
          s += [0.3, 0.5, 0.7].map((f) => ell(240, 720 - 150 + f * 300, 140 * Math.sin(Math.acos(f * 2 - 1)) || 10, 10, '#000', ' opacity=".07"')).join('');
          s += `<defs>${rg(p + 'mo', [[0, '#e9edf5'], [1, '#7d8396']], 0.35, 0.3, 0.75)}</defs>` + circ(470, 560, 34, `url(#${p}mo)`) + circ(462, 552, 6, '#9aa0b0', ' opacity=".6"') + circ(480, 572, 4, '#9aa0b0', ' opacity=".6"');
          s += `<defs>${rg(p + 'bl', [[0, '#9fe7ff'], [0.6, '#3a7bd5'], [1, '#132a5c']], 0.35, 0.3, 0.75)}</defs>` + circ(1420, 760, 90, `url(#${p}bl)`) + path('M1350 730Q1400 700 1460 720Q1420 750 1380 760Z', '#5fd38a', ' opacity=".7"');
          return s;
        }),
        // nébuleuse colorée et ceinture d'astéroïdes, comète, station spatiale
        t.art('extra', (p) => {
          const r = t.r('cx');
          let s = `<defs><filter id="${p}nb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter></defs><g filter="url(#${p}nb)" opacity=".55">` + [['#ff5fa2', 820, 240, 220, 90], ['#7b5cff', 900, 300, 260, 110], ['#38d6ff', 760, 320, 180, 70]].map(([c, x, y, rx, ry]) => ell(x, y, rx, ry, c, ` transform="rotate(-12 ${x} ${y})"`)).join('') + '</g>';
          for (let i = 0; i < 60; i++) { const a = rr(r, 0, Math.PI * 2), d = rr(r, 0, 1); s += circ(840 + Math.cos(a) * d * 240, 280 + Math.sin(a) * d * 90, rr(r, 0.6, 1.8), '#ffffff', ` opacity="${N(rr(r, 0.4, 1))}"`); }
          // ceinture d'astéroïdes
          for (let i = 0; i < 46; i++) { const u = i / 46, x = -40 + u * 1700; if (Math.hypot(x - 1420, 860 - u * 120 - 760) < 130) continue; const x2 = x, y = 860 - u * 120 + Math.sin(u * 9) * 30 + rr(r, -20, 20), R = rr(r, 4, 16); s += path(`M${N(x2 - R)} ${N(y)}L${N(x - R * 0.4)} ${N(y - R * 0.9)}L${N(x + R * 0.7)} ${N(y - R * 0.7)}L${N(x + R)} ${N(y + R * 0.2)}L${N(x + R * 0.2)} ${N(y + R * 0.9)}L${N(x - R * 0.8)} ${N(y + R * 0.6)}Z`, pick(r, ['#5a5468', '#6e6680', '#4a4558'])) + circ(x - R * 0.2, y - R * 0.2, R * 0.2, '#2e2a38', ' opacity=".6"'); }
          // station spatiale
          s += `<g transform="translate(400 -420) rotate(-14 700 640) scale(.8)">${rect(620, 630, 160, 20, '#c9ced9', ' rx="4"')}${rect(560, 600, 56, 80, '#3a6bd6')}${rect(784, 600, 56, 80, '#3a6bd6')}${line('M574 600V680M588 600V680M602 600V680M798 600V680M812 600V680M826 600V680', '#9cc0ff', 1)}${circ(700, 640, 24, '#e2e6ee')}${circ(700, 640, 10, '#7a8aa8')}${rect(690, 596, 20, 34, '#d9dde6', ' rx="4"')}</g>`;
          return s;
        }),
        t.el('comet', { position: 'absolute', left: em(-300), top: em(60), width: em(260), height: em(8), borderRadius: 99, background: 'linear-gradient(90deg, rgba(160,220,255,0), rgba(200,235,255,.9))', boxShadow: `${em(4)} 0 ${em(14)} rgba(200,235,255,.9)`, '--x1': em(2200), '--y1': em(420), transform: 'rotate(11deg)', animation: 'fhs-move 22s linear -6s infinite' }),
        ...t.n('ufo', 1, () => t.el('ufo', { position: 'absolute', left: em(1500), top: em(420), width: em(90), height: em(46), '--bx': em(-60), '--by': em(-30), animation: 'fhs-bob 9s ease-in-out infinite' }, t.E('div', { style: t.img(cached('cufo', () => svg('0 0 90 46', ell(45, 30, 44, 12, '#8a93a8') + ell(45, 26, 44, 10, '#b9c1d3') + path('M25 24Q27 4 45 4Q63 4 65 24Z', '#9fe7ff', ' opacity=".85"') + [15, 30, 45, 60, 75].map((x) => circ(x, 32, 3, '#ffd43b')).join(''))), { inset: 0 }) }))),
                twinkles(t, 'tw', 16, [20, 20, 1580, 880]),
        shooting(t, 'sh1', 300, 120, 420, 180, 11, 1), shooting(t, 'sh2', 1100, 380, 380, 160, 15, 7),
        t.el('sat', t.img(spr('sat'), { left: em(-140), top: em(110), width: em(110), height: em(55), '--x1': em(1900), '--y1': em(80), '--r0': '-10deg', '--r1': '20deg', animation: 'fhs-move 70s linear -20s infinite' })),
        t.el('astro', { position: 'absolute', left: em(1120), top: em(250), width: em(80), height: em(100), '--bx': em(-40), '--by': em(-50), '--br': '18deg', animation: 'fhs-bob 12s ease-in-out infinite' }, E('div', { style: t.img(spr('astro'), { inset: 0, transform: 'rotate(-20deg)' }) })),
        t.still(`<image href="${spr('astro').slice(5, -2)}" x="1120" y="250" width="80" height="100" transform="rotate(-20 1160 300)"/>`),
      ];
    },
  });

  // ---------------- ARCADE : envahisseurs en pixels, vaisseau, ville pixelisée, « INSERT COIN » ----------------
  def('arcade', {
    fit: 'bottom', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bgColor || '#1a0f3d',
    layers: (t, o) => {
      const E = t.E, font = "'Press Start 2P', ui-monospace, monospace", cols = ['#5af2ff', '#ff7ad9', '#7cff6b'];
      const frame = (rows, c) => cached('px|' + rows.join('') + c, () => pixSvg(rows, c));
      const alien = (key, x, y, kind, c, i) => t.el(key, { position: 'absolute', left: em(x), top: em(y), width: em(kind === 'a' ? 66 : 48), height: em(48) },
        [E('div', { key: 1, style: t.img(frame(INV[kind + '1'], c), { inset: 0, animation: `fhs-blink 1s steps(1) ${i % 2 ? -0.5 : 0}s infinite` }) }), E('div', { key: 2, style: t.img(frame(INV[kind + '2'], c), { inset: 0, animation: `fhs-blink 1s steps(1) ${i % 2 ? 0 : -0.5}s infinite` }) })]);
      const grid = [];
      for (let row = 0; row < 3; row++) for (let c = 0; c < 7; c++) grid.push([row, c]);
      return [
        t.art('bg', (p) => {
          const r = t.r('ar');
          let s = rect(0, 0, W, H, o.bgColor || '#1a0f3d');
          for (let i = 0; i < 140; i++) { const z = pick(r, [3, 3, 4, 6]); s += rect(Math.round(rr(r, 0, 1600) / 3) * 3, Math.round(rr(r, 0, 640) / 3) * 3, z, z, pick(r, ['#ffffff', '#ffe066', '#9ad8ff']), ` opacity="${N(rr(r, 0.4, 1))}"`); }
          s += `<g shape-rendering="crispEdges">`;
          // lune pixelisée
          s += `<g transform="translate(1360 120)">${pix(['..XXXX..', '.XXXXXX.', 'XXXOXXXX', 'XXXXXXOX', 'XOXXXXXX', 'XXXXXXXX', '.XXXXOX.', '..XXXX..'], { X: '#fff3c4', O: '#e6d08a' }, 12)}</g>`;
          // ville en blocs
          let x = -10; while (x < 1610) { const w = Math.round(rr(r, 6, 14)) * 9, h = Math.round(rr(r, 8, 26)) * 9, top = 780 - h; s += rect(x, top, w, h + 10, pick(r, ['#2b1a66', '#33207a', '#26175a'])); for (let wy = top + 9; wy < 770; wy += 18) for (let wx = x + 9; wx < x + w - 9; wx += 18) if (r() < 0.35) s += rect(wx, wy, 9, 9, pick(r, ['#ffe066', '#ff7ad9', '#5af2ff'])); x += w + 9; }
          s += rect(-10, 780, 1620, 120, '#120a2e') + rect(-10, 780, 1620, 9, '#5af2ff');
          for (let i = 0; i < 20; i++) s += rect(i * 90 + 20, 838, 45, 9, '#ffe066');
          s += '</g>';
          return s;
        }),
        // armée d'envahisseurs qui va et vient
        t.el('army', { position: 'absolute', left: em(330), top: em(96), width: em(800), height: em(260), '--x1': em(140), animation: 'fhs-move 6s steps(12) infinite alternate' }, grid.map(([row, c], i) => alien('al' + i, c * 110 + (row === 1 ? 0 : 8), row * 72, row === 1 ? 'a' : 'b', cols[row], i)).map((el) => el)),
        t.still(grid.map(([row, c]) => `<image href="${frame(INV[(row === 1 ? 'a' : 'b') + '1'], cols[row]).slice(5, -2)}" x="${330 + c * 110}" y="${96 + row * 72}" width="${row === 1 ? 66 : 48}" height="48"/>`).join('')),
        t.el('ufo', t.img(frame(INV.ufo, '#ff3b5c'), { left: em(-120), top: em(36), width: em(96), height: em(42), '--x1': em(1900), animation: 'fhs-move 14s linear -5s infinite' })),
        t.el('ship', { position: 'absolute', left: em(380), top: em(712), width: em(78), height: em(48), '--x1': em(760), animation: 'fhs-move 7s ease-in-out infinite alternate' }, [E('div', { key: 's', style: t.img(frame(INV.ship, '#7cff6b'), { inset: 0 }) }), E('div', { key: 'b', style: { position: 'absolute', left: '47%', top: em(-30), width: em(5), height: em(22), background: '#ffffff', '--y1': em(-560), animation: 'fhs-movef 1.4s linear infinite' } })]),
        ...[0, 1, 2].map((i) => t.el('hp' + i, t.img(frame(INV.heart, '#ff3b5c'), { left: em(60 + i * 52), top: em(860), width: em(42), height: em(36) }))),
        t.el('coin', { position: 'absolute', ...pct(800, 870), transform: 'translateX(-50%)', fontFamily: font, fontSize: em(24), color: '#ffe066', whiteSpace: 'nowrap', animation: 'fhs-blink 1.2s steps(1) infinite' }, 'INSERT COIN'),
        t.el('score', { position: 'absolute', ...pct(1180, 872), fontFamily: font, fontSize: em(17), color: '#5af2ff', whiteSpace: 'nowrap' }, 'HI 0099990'),
        t.still(`<text x="800" y="890" text-anchor="middle" font-family="monospace" font-weight="700" font-size="26" fill="#ffe066">INSERT COIN</text>`),
      ];
    },
  });

  // ---------------- LUXE : ornements Art déco dorés, éventail, étincelles, reflet qui passe ----------------
  def('luxe', {
    fit: 'center', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bg2,
    layers: (t, o) => {
      const gold = (p) => `url(#${p}gd)`;
      return [
        t.art('deco', (p) => {
          const G = gold(p);
          let s = `<defs>${rg(p + 'bg', [[0, o.bg1], [1, o.bg2]], 0.5, 0.45, 0.8)}${lg(p + 'gd', [[0, '#fbe9bd'], [0.45, '#e8c77c'], [0.7, '#b98b3e'], [1, '#f5dd9e']], 1, 1)}</defs>` + rect(0, 0, W, H, `url(#${p}bg)`);
          // cadre double et coins en éventail
          s += rect(40, 40, 1520, 820, 'none', ` stroke="${G}" stroke-width="3"`) + rect(56, 56, 1488, 788, 'none', ` stroke="${G}" stroke-width="1.4"`);
          [[56, 56, 0], [1544, 56, 90], [1544, 844, 180], [56, 844, 270]].forEach(([x, y, rot]) => { let f = ''; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; f += line(`M0 0L${N(Math.cos(a) * 110)} ${N(Math.sin(a) * 110)}`, G, 1.6); } [40, 75, 110].forEach((R) => { f += path(`M${R} 0A${R} ${R} 0 0 1 0 ${R}`, 'none', ` stroke="${G}" stroke-width="2"`); }); s += `<g transform="translate(${x} ${y}) rotate(${rot})">${f}</g>`; });
          // éventail central en bas
          let fan = ''; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; fan += line(`M800 900L${N(800 + Math.cos(a) * 240)} ${N(900 + Math.sin(a) * 240)}`, G, i % 2 ? 1.2 : 2.6); }
          [90, 150, 205, 240].forEach((R, i) => { fan += path(`M${800 - R} 900A${R} ${R} 0 0 1 ${800 + R} 900`, 'none', ` stroke="${G}" stroke-width="${i === 3 ? 4 : 2}"`); });
          s += fan + circ(800, 900, 46, G);
          // colonnes à chevrons et arches en gradins sur les côtés
          [[150, 1], [1450, -1]].forEach(([x]) => { s += line(`M${x - 40} 120V780M${x + 40} 120V780`, G, 2); for (let y = 150; y < 760; y += 44) s += path(`M${x - 40} ${y}L${x} ${y + 26}L${x + 40} ${y}`, 'none', ` stroke="${G}" stroke-width="2.2"`); s += path(`M${x - 64} 120V100H${x - 44}V80H${x - 22}V60H${x + 22}V80H${x + 44}V100H${x + 64}V120Z`, 'none', ` stroke="${G}" stroke-width="2"`); });
          [[275, 1], [1325, -1]].forEach(([x]) => { for (let i = 0; i < 4; i++) s += path(`M${x - 70 + i * 13} 780V${560 + i * 30}Q${x} ${490 + i * 30} ${x + 70 - i * 13} ${560 + i * 30}V780`, 'none', ` stroke="${G}" stroke-width="${i ? 1.2 : 2.4}" opacity="${1 - i * 0.18}"`); s += path(`M${x} 660L${x + 18} 692L${x} 724L${x - 18} 692Z`, G); });
          // papier peint art déco discret : écailles en éventail
          for (let y = 90; y < 820; y += 60) for (let x = 230 + ((y / 60) % 2) * 40; x < 1370; x += 80) s += path(`M${x - 40} ${y + 30}A40 40 0 0 1 ${x + 40} ${y + 30}`, 'none', ` stroke="${G}" stroke-width="1" opacity=".13"`);
          // lustre en haut au centre
          s += line('M800 40V96', G, 2) + path('M700 96H900L860 120H740Z', G) + [-80, -40, 0, 40, 80].map((d) => line(`M${800 + d} 120V${150 + Math.abs(d) * -0.3 + 30}`, G, 1.2) + path(`M${800 + d} ${180 - Math.abs(d) * 0.3}l-7 10l7 16l7 -16Z`, '#fff4d6', ' opacity=".9"')).join('') + path('M720 120Q800 170 880 120', 'none', ` stroke="${G}" stroke-width="1.6"`);
          // coupes de champagne en pyramide, à gauche et à droite, au pied des arches
          const coupe = (x, y) => path(`M${x - 16} ${y}Q${x} ${y + 14} ${x + 16} ${y}Z`, '#fff1c6', ' opacity=".55"') + path(`M${x - 16} ${y}Q${x} ${y + 14} ${x + 16} ${y}`, 'none', ` stroke="${G}" stroke-width="1.6"`) + line(`M${x} ${y + 7}V${y + 26}M${x - 9} ${y + 27}H${x + 9}`, G, 1.6);
          for (const cx0 of [430, 1170]) { for (let k = 0; k < 3; k++) s += coupe(cx0 - 20 + k * 20, 776); for (let k = 0; k < 2; k++) s += coupe(cx0 - 10 + k * 20, 748); s += coupe(cx0, 720); }
          s += line('M200 820H1400', G, 1.4) + [400, 560, 1040, 1200].map((x) => path(`M${x} 808L${x + 12} 820L${x} 832L${x - 12} 820Z`, G)).join('');
          return s;
        }),
        ...drift(t, 'bub', t.n('bub', 12, (r) => ({ x: pick(r, [410, 430, 450, 1150, 1170, 1190]), y: 760, w: rr(r, 3, 6), y1: -rr(r, 40, 80), x1: rr(r, -6, 6), dur: rr(r, 2, 4), dl: -r() * 4, fade: true, op: 0.8, bg: '#fff4d6', round: '50%' }))),
        ...t.n('sp', 14, (r, i) => t.el('sp' + i, t.img(spr('sparkle', pick(r, ['#fff4d6', '#e8c77c', '#ffffff'])), { left: em(rr(r, 80, 1520)), top: em(rr(r, 80, 820)), width: em(rr(r, 10, 24)), height: em(rr(r, 10, 24)), '--o0': 0, animation: `fhs-tw ${N(rr(r, 2.2, 4.5))}s ease-in-out ${N(-r() * 4)}s infinite` }))),
        t.el('shine', { position: 'absolute', left: em(-700), top: em(-200), width: em(400), height: em(1300), transform: 'rotate(25deg)', background: 'linear-gradient(90deg, rgba(255,236,190,0), rgba(255,236,190,.09), rgba(255,236,190,0))', '--x1': em(2600), animation: 'fhs-move 12s ease-in-out infinite' }),
      ];
    },
  });

  // ---------------- MATRICE : tableau à LED, bandeaux qui défilent, horaires comme en gare ----------------
  def('matrix', {
    fit: 'center', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bgColor || '#111111',
    layers: (t, o) => {
      const E = t.E, led = '#ff5a36', font = "'Doto', ui-monospace, monospace";
      const top = 'BIENVENUE ◆ BONNE JOURNÉE À TOUS ◆ PENSEZ À VOS AFFAIRES ◆ ';
      const bot = 'PROCHAINE SONNERIE ◆ RESTEZ CALMES DANS LES COULOIRS ◆ MERCI ◆ ';
      const tick = (k, y, txt, d) => [t.el(k, { position: 'absolute', ...pct(0, y, 1600, 70), overflow: 'hidden', background: '#0a0a0a', borderTop: '.25em solid #222', borderBottom: '.25em solid #222' },
        E('div', { style: { display: 'flex', width: 'max-content', height: '100%', alignItems: 'center', '--sx': '-50%', animation: `fhs-scroll ${d}s linear infinite` } }, [0, 1].map((i) => E('div', { key: i, style: { fontFamily: font, fontWeight: 800, fontSize: em(46), color: led, textShadow: `0 0 .3em ${led}`, whiteSpace: 'pre' } }, txt.repeat(2))))),
        t.still(rect(0, y, 1600, 70, '#0a0a0a') + `<text x="20" y="${y + 50}" font-family="monospace" font-weight="700" font-size="40" fill="${led}">${txt}</text>`)];
      const board = (k, x, rows) => [t.el(k, { position: 'absolute', ...pct(x, 580, 300), fontFamily: font, fontWeight: 700, fontSize: em(22), lineHeight: 1.55, color: '#ffb03a', opacity: 0.75, whiteSpace: 'pre' }, rows.map((r2, i) => E('div', { key: i, style: { color: i ? '#ffb03a' : led } }, r2))),
        t.still(`<g font-family="monospace" font-size="22" fill="#ffb03a" opacity=".75">${rows.map((r2, i) => `<text x="${x}" y="${606 + i * 34}">${r2}</text>`).join('')}</g>`)];
      return [
        t.art('leds', (p) => `<defs><pattern id="${p}d" width="14" height="14" patternUnits="userSpaceOnUse">${circ(7, 7, 3.2, '#1f1f1f')}</pattern>${rg(p + 'v', [[0, '#191919'], [1, '#0b0b0b']], 0.5, 0.5, 0.75)}</defs>` + rect(0, 0, W, H, `url(#${p}v)`) + rect(0, 0, W, H, `url(#${p}d)`)),
        ...tick('t1', 110, top, 26), ...tick('t2', 760, bot, 30),
        ...board('b1', 70, ['DÉPART   QUAI', '08:30 MATHS   A', '09:30 HISTOIRE B', '10:30 ANGLAIS C']),
        ...board('b2', 1250, ['ARRIVÉE  SALLE', '13:30 SVT    12', '14:30 MUSIQUE 3', '16:30 SORTIE  ◆']),
        ...t.n('px', 18, (r, i) => t.el('px' + i, { position: 'absolute', left: em(Math.round(rr(r, 0, 1600) / 14) * 14 + 3.8), top: em(Math.round(rr(r, 200, 740) / 14) * 14 + 3.8), width: em(6.4), height: em(6.4), borderRadius: '50%', background: led, boxShadow: `0 0 .5em ${led}`, '--o0': 0, animation: `fhs-tw ${N(rr(r, 1.5, 4))}s ease-in-out ${N(-r() * 4)}s infinite` })),
      ];
    },
  });

  Object.assign(SP, {
    penguin: () => svg('0 0 40 60', ell(20, 34, 14, 22, '#1d2433') + ell(20, 38, 9, 16, '#f5f7fb') + circ(20, 13, 10, '#1d2433') + circ(16.5, 11.5, 2.4, '#ffffff') + circ(16.8, 11.8, 1.2, '#111') + path('M12 15L5 17L12 18Z', '#f2a33a') + path('M7 30Q2 42 8 48L11 36Z', '#1d2433') + path('M33 30Q38 42 32 48L29 36Z', '#1d2433') + ell(15, 57, 5, 2.4, '#f2a33a') + ell(25, 57, 5, 2.4, '#f2a33a')),
    blades: (c) => svg('-60 -60 120 120', [0, 90, 180, 270].map((a) => `<g transform="rotate(${a})">${path('M-3 0L-6 -56L6 -56L3 0Z', c)}${rect(-5, -54, 10, 30, 'rgba(255,255,255,.35)')}</g>`).join('') + circ(0, 0, 6, '#5a4a3a')),
    car: (top, side) => svg('0 0 60 40', path('M6 22L30 10L54 22L30 34Z', top) + path('M6 22L30 34V40L6 28Z', side) + path('M54 22L30 34V40L54 28Z', 'rgba(0,0,0,.35)') + path('M20 19L30 14L40 19L30 24Z', '#cfe8ff', ' opacity=".9"')),
    hballoon2: () => svg('0 0 80 120', ell(40, 40, 34, 38, '#ff6b6b') + path('M18 14Q40 -6 62 14Q52 40 40 78Q28 40 18 14Z', '#ffd166') + path('M40 2Q46 40 40 78Q34 40 40 2Z', '#4ecdc4') + line('M14 58L30 96M66 58L50 96', '#5a4a3a', 1.4) + rect(28, 94, 24, 18, '#a8743f', ' rx="3"')),
    ring: (c, kind) => {
      let s = '';
      if (kind === 0) { s += circ(0, 0, 96, 'none', ` stroke="${c}" stroke-width="1.2" stroke-dasharray="2 4"`) + circ(0, 0, 88, 'none', ` stroke="${c}" stroke-width="3" stroke-dasharray="60 20 10 20" opacity=".8"`); for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r1 = i % 6 ? 92 : 84; s += line(`M${N(Math.cos(a) * r1)} ${N(Math.sin(a) * r1)}L${N(Math.cos(a) * 99)} ${N(Math.sin(a) * 99)}`, c, i % 6 ? 0.6 : 1.4); } }
      else if (kind === 1) { s += circ(0, 0, 90, 'none', ` stroke="${c}" stroke-width="1"`) + path('M-90 0A90 90 0 0 1 0 -90', 'none', ` stroke="${c}" stroke-width="6" opacity=".7"`) + path('M90 0A90 90 0 0 1 0 90', 'none', ` stroke="${c}" stroke-width="6" opacity=".7"`) + circ(0, 0, 80, 'none', ` stroke="${c}" stroke-width="1" stroke-dasharray="8 6" opacity=".7"`); }
      else { s += circ(0, 0, 94, 'none', ` stroke="${c}" stroke-width="2" stroke-dasharray="1 9" opacity=".9"`) + [0, 120, 240].map((a) => `<path d="M0 -97A97 97 0 0 1 60 -76" transform="rotate(${a})" fill="none" stroke="${c}" stroke-width="3"/>`).join(''); }
      return svg('-100 -100 200 200', s);
    },
    sweep: (c) => svg('-100 -100 200 200', `<defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="0">${stp([0, c, 0])}${stp([1, c, 0.55])}</linearGradient></defs>${path('M0 0L100 0A100 100 0 0 0 70.7 -70.7Z', 'url(#w)')}${line('M0 0L100 0', c, 1.5)}`),
    flower70: (a, b) => svg('-50 -50 100 100', Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="-27" rx="13" ry="22" fill="${i % 2 ? a : b}" transform="rotate(${i * 45})"/>`).join('') + circ(0, 0, 17, '#ffe14d') + circ(-6, -4, 2.6, '#2b1a3a') + circ(6, -4, 2.6, '#2b1a3a') + path('M-7 5Q0 12 7 5', 'none', ' stroke="#2b1a3a" stroke-width="2.4" stroke-linecap="round"')),
  });

  // ---------------- GLACIER : banquise, icebergs (partie cachée sous l'eau), manchots ----------------
  function iceberg(x, y, w, h, deep) {
    const top = `M${x - w / 2} ${y}L${x - w * 0.36} ${y - h * 0.55}L${x - w * 0.12} ${y - h}L${x + w * 0.05} ${y - h * 0.7}L${x + w * 0.22} ${y - h * 0.85}L${x + w * 0.5} ${y}Z`;
    const under = `M${x - w / 2} ${y}L${x - w * 0.62} ${y + deep * 0.5}L${x - w * 0.3} ${y + deep}L${x + w * 0.35} ${y + deep * 0.85}L${x + w * 0.62} ${y + deep * 0.35}L${x + w * 0.5} ${y}Z`;
    return path(under, '#9fd3ee', ' opacity=".35"') + path(top, '#f4fbff') + path(`M${x - w * 0.12} ${y - h}L${x + w * 0.05} ${y - h * 0.7}L${x + w * 0.22} ${y - h * 0.85}L${x + w * 0.5} ${y}L${x - w * 0.02} ${y}Z`, '#cfe8f7') + path(`M${x - w * 0.36} ${y - h * 0.55}L${x - w * 0.12} ${y - h}L${x - w * 0.2} ${y}L${x - w / 2} ${y}Z`, '#ffffff');
  }
  def('glacier', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E;
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.7, '#ffffff']])),
        ...movingSun(t, 'sun', 1250, 170, 260, (x, y, p) => glow(p + 'g', x, y, 260, '#ffffff', 0.9)),
        t.art('mt', (p) => {
          const r = t.r('gl');
          let s = '';
          s += mountains(r, p + 'm', { y: 650, amp: 220, n: 8, valley: 0.6, fill: '#d6ecf9', shade: 'rgba(90,150,200,.25)', snow: '#ffffff', snowLine: 0.5, haze: '#eef8ff', hazeA: 0.8 });
          // mer
          s += `<defs>${lg(p + 'w', [[0, '#3c86b5'], [0.4, '#1d5f8a'], [1, '#0b3352']])}</defs>` + rect(0, 650, W, 260, `url(#${p}w)`);
          for (let i = 0; i < 40; i++) s += rect(rr(r, 0, 1600), rr(r, 660, 880), rr(r, 30, 120), 2, '#ffffff', ` opacity="${N(rr(r, 0.08, 0.25))}"`);
          return s;
        }),
        ...[[230, 650, 300, 170, 150, 7], [1270, 652, 240, 130, 120, 9]].map(([x, y, w, h, d, du], i) => t.el('ib' + i, t.img(cached('ib' + i, () => svg(`${x - w * 0.7} ${y - h - 10} ${w * 1.4} ${h + d + 20}`, iceberg(x, y, w, h, d))), { left: em(x - w * 0.7), top: em(y - h - 10), width: em(w * 1.4), height: em(h + d + 20), '--by': em(-6), animation: `fhs-bob ${du}s ease-in-out infinite` }))),
        t.still(iceberg(230, 650, 300, 170, 150) + iceberg(1270, 652, 240, 130, 120)),
        t.art('floes', (p) => {
          let s = '';
          [[560, 760, 180, 18], [960, 800, 130, 14], [1420, 790, 220, 22], [120, 840, 200, 20]].forEach(([x, y, w, h]) => { s += ell(x, y + h * 0.9, w * 0.55, h * 0.8, '#9fd3ee', ' opacity=".35"') + path(`M${x - w / 2} ${y}L${x - w * 0.4} ${y - h}L${x + w * 0.45} ${y - h * 0.8}L${x + w / 2} ${y}Z`, '#f4fbff') + path(`M${x - w / 2} ${y}L${x + w / 2} ${y}L${x + w * 0.48} ${y + h * 0.5}L${x - w * 0.48} ${y + h * 0.5}Z`, '#cfe8f7'); });
          return s;
        }),
        ...[[1360, 776], [1395, 780], [1430, 774], [1470, 782]].map(([x, y], i) => t.el('pg' + i, { position: 'absolute', left: em(x), top: em(y - 52), width: em(30), height: em(45) }, E('div', { style: t.img(spr('penguin'), { inset: 0, transformOrigin: '50% 100%', transform: i % 2 ? 'scaleX(-1)' : undefined, '--a': '5deg', animation: `fhs-rock ${N(1.4 + i * 0.3)}s ease-in-out ${-i * 0.4}s infinite` }) }))),
        t.still([1360, 1395, 1430, 1470].map((x, i) => `<image href="${spr('penguin').slice(5, -2)}" x="${x}" y="${[724, 728, 722, 730][i]}" width="30" height="45"/>`).join('')),
        // aurore pâle, falaise de glace au premier plan, phoque sur un bloc, baleine qui souffle, mouettes
        t.art('more', (p) => {
          const r = t.r('gx');
          let s = '';
          // reflets des icebergs dans l'eau
          s += `<defs>${lg(p + 'rf', [[0, '#ffffff', 0.35], [1, '#ffffff', 0]])}</defs>` + path('M80 652L380 652L320 760Q230 720 140 760Z', `url(#${p}rf)`) + path('M1150 654L1390 654L1340 740Q1270 712 1190 740Z', `url(#${p}rf)`);
          // falaise de glace à gauche, au premier plan
          s += `<defs>${lg(p + 'cl', [[0, '#ffffff'], [0.5, '#cfe9f8'], [1, '#7fb8dc']])}</defs>` + path('M-20 560L60 540L120 600L170 590L230 680L260 900H-20Z', `url(#${p}cl)`) + path('M60 540L120 600L100 900H40Z', '#a9d5ef', ' opacity=".6"') + path('M170 590L230 680L200 900H150Z', '#8cc3e6', ' opacity=".5"');
          for (let k = 0; k < 7; k++) s += path(`M${20 + k * 30} ${590 + (k % 3) * 18}l6 ${40 + (k % 4) * 14}l6 ${-40 - (k % 4) * 14}Z`, '#e8f6ff', ' opacity=".8"');
          // phoque sur un bloc de glace
          s += ell(560, 772, 60, 8, '#9fd3ee', ' opacity=".4"') + path('M510 762Q520 740 560 742Q590 740 600 760L612 752Q622 756 614 766L600 768Q560 776 520 770Z', '#6c7a8a') + circ(606, 752, 2, '#1a2230') + path('M530 768L520 778L540 772Z', '#5a6878');
          // mouettes
          for (let k = 0; k < 4; k++) { const x = 300 + k * 140 + rr(r, -20, 20), y = 200 + rr(r, -40, 40); s += path(`M${x - 14} ${y}Q${x - 7} ${y - 8} ${x} ${y}Q${x + 7} ${y - 8} ${x + 14} ${y}`, 'none', ' stroke="#55607a" stroke-width="2.4" stroke-linecap="round"'); }
          return s;
        }),
        // baleine qui souffle de temps en temps au loin
        t.el('wh', { position: 'absolute', left: em(820), top: em(690), width: em(120), height: em(30), '--o0': 0, '--o1': 1, animation: 'fhs-tw 9s ease-in-out infinite' }, t.E('div', { style: t.img(cached('whale', () => svg('0 0 120 30', path('M4 26Q30 6 70 10Q100 12 112 22L118 16L116 28Q60 34 4 26Z', '#3c5670'))), { inset: 0 }) })),
        ...drift(t, 'spout', t.n('spout', 4, (r, i) => ({ x: 860, y: 680, w: 16, h: 16, x1: rr(r, -20, 20), y1: -rr(r, 60, 90), dur: 9, dl: -i * 0.15, fade: true, op: 0.8, bg: 'radial-gradient(circle, #ffffff, rgba(255,255,255,0))', round: '50%' }))),
        twinkles(t, 'tw', 12, [100, 470, 1500, 800], '#ffffff'),
        ...snowfall(t, 'sn', { far: 16, near: 6, crystals: 4 }),
      ];
    },
  });

  // ---------------- ISO 3D : petite ville en perspective isométrique, voitures, moulin, montgolfière ----------------
  def('iso', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      // Z : l'île entière tient dans l'écran (avant, sa pointe avant sortait par le bas)
      const E = t.E, OX = 800, OY = 520, K = 0.866, Z = 0.74;
      const pt = (u, v, z) => [OX + (u - v) * K * Z, OY + ((u + v) * 0.5 - (z || 0)) * Z];
      const poly = (pts, c, extra) => path(`M${P(pts)}Z`, c, extra);
      const box = (u, v, w, d, h, c) => {
        const a = pt(u, v, h), b = pt(u + w, v, h), cc = pt(u + w, v + d, h), dd = pt(u, v + d, h);
        let s = poly([pt(u, v + d, 0), pt(u + w, v + d, 0), cc, dd], c[1]) + poly([pt(u + w, v, 0), pt(u + w, v + d, 0), cc, b], c[2]) + poly([a, b, cc, dd], c[0]);
        if (c[3]) for (let z = 14; z < h - 10; z += 20) for (let q = 8; q < w - 6; q += 16) { const p1 = pt(u + q, v + d, z), p2 = pt(u + q + 8, v + d, z), p3 = pt(u + q + 8, v + d, z + 10), p4 = pt(u + q, v + d, z + 10); s += poly([p1, p2, p3, p4], c[3]); }
        if (c[3]) for (let z = 14; z < h - 10; z += 20) for (let q = 8; q < d - 6; q += 16) { const p1 = pt(u + w, v + q, z), p2 = pt(u + w, v + q + 8, z), p3 = pt(u + w, v + q + 8, z + 10), p4 = pt(u + w, v + q, z + 10); s += poly([p1, p2, p3, p4], c[3], ' opacity=".75"'); }
        return s;
      };
      const tree = (u, v, k0) => { const [x, y] = pt(u, v, 0), k = k0 * Z; return rect(x - 3 * k, y - 18 * k, 6 * k, 18 * k, '#6b4a2a') + circ(x, y - 30 * k, 16 * k, '#3fae5a') + circ(x - 5 * k, y - 35 * k, 8 * k, '#6fd17f'); };
      const B = [['#b8a6ff', '#7d6bd6', '#5a49ad', '#ffe7a3'], ['#ffb3a8', '#e07a6e', '#b85a50', '#fff3c4'], ['#a8e6ff', '#6bb8db', '#4a8db3', '#fff3c4'], ['#ffe49a', '#e0b85a', '#b8913a', '#fff9e0']];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.7, o.bg1], [1, '#3a2466']]) + starsSvg(t.r('st'), 120, { y1: 600 }) + glow(p + 'g', 800, 760, 600, '#ff7ad9', 0.18)),
        t.el('bal', t.img(spr('hballoon2'), { left: em(1250), top: em(120), width: em(80), height: em(120), '--by': em(-40), '--bx': em(-30), animation: 'fhs-bob 10s ease-in-out infinite' })),
        t.still(`<image href="${spr('hballoon2').slice(5, -2)}" x="1250" y="120" width="80" height="120"/>`),
        t.art('island', (p) => {
          let s = '';
          // socle de l'île : terre sur les côtés, herbe dessus
          const S = 470;
          s += poly([pt(0, S, 0), pt(S, S, 0), pt(S, S, -60), pt(0, S, -60)], '#7a4a2e') + poly([pt(S, 0, 0), pt(S, S, 0), pt(S, S, -60), pt(S, 0, -60)], '#5a3420');
          s += poly([pt(0, 0, 0), pt(S, 0, 0), pt(S, S, 0), pt(0, S, 0)], '#6cc56f');
          // routes en croix
          s += poly([pt(0, 210, 0), pt(S, 210, 0), pt(S, 250, 0), pt(0, 250, 0)], '#4a4f63') + poly([pt(210, 0, 0), pt(250, 0, 0), pt(250, S, 0), pt(210, S, 0)], '#4a4f63');
          for (let q = 10; q < S; q += 40) { if (q > 195 && q < 265) continue; s += poly([pt(q, 229, 0), pt(q + 20, 229, 0), pt(q + 20, 231, 0), pt(q, 231, 0)], '#e8e2c8') + poly([pt(229, q, 0), pt(231, q, 0), pt(231, q + 20, 0), pt(229, q + 20, 0)], '#e8e2c8'); }
          // eau, arbres, immeubles (du fond vers l'avant)
          s += poly([pt(30, 30, 0), pt(150, 30, 0), pt(150, 110, 0), pt(30, 110, 0)], '#5ab4e6');
          [[60, 140], [100, 160], [170, 40], [175, 120], [30, 180], [290, 30], [330, 60], [400, 40]].forEach(([u, v]) => { s += tree(u, v, 1); });
          s += box(280, 90, 60, 60, 120, B[0]) + box(360, 100, 70, 50, 70, B[1]);
          s += box(40, 280, 60, 60, 150, B[2]) + box(120, 300, 60, 50, 90, B[3]);
          s += box(290, 290, 70, 70, 190, B[1]) + box(380, 300, 60, 60, 110, B[0]);
          s += box(60, 380, 50, 50, 60, B[0]) + box(300, 390, 50, 50, 70, B[3]) + box(390, 390, 50, 50, 140, B[2]);
          [[160, 410], [200, 440], [440, 280], [450, 200]].forEach(([u, v]) => { s += tree(u, v, 1.1); });
          // moulin
          s += box(440, 150, 26, 26, 110, ['#f3efe6', '#d9d2c2', '#bfb6a3']);
          return s;
        }),
        (() => { const [x, y] = pt(453, 163, 118); return t.el('mill', t.img(spr('blades', '#fdfaf2'), { left: em(x - 58 * Z), top: em(y - 58 * Z), width: em(116 * Z), height: em(116 * Z), animation: 'fhs-spin 6s linear infinite' })); })(),
        t.still((() => { const [x, y] = pt(453, 163, 118); return `<image href="${spr('blades', '#fdfaf2').slice(5, -2)}" x="${N(x - 58 * Z)}" y="${N(y - 58 * Z)}" width="${N(116 * Z)}" height="${N(116 * Z)}"/>`; })()),
        // voitures sur les routes
        ...[[0, 0, '#ff6b6b', '#c84b4b', 9, 0], [1, 1, '#ffd166', '#c9a23a', 11, -5], [0, 1, '#4ecdc4', '#2f9d95', 13, -8]].map(([dir, back, a, b, dur, dl], i) => {
          const s0 = dir ? pt(back ? 238 : 222, -10, 0) : pt(-10, back ? 238 : 222, 0), s1 = dir ? pt(back ? 238 : 222, 480, 0) : pt(480, back ? 238 : 222, 0);
          return t.el('car' + i, t.img(spr('car', a, b), { left: em(s0[0] - 18 * Z), top: em(s0[1] - 18 * Z), width: em(36 * Z), height: em(24 * Z), transform: dir ? 'scaleX(-1)' : undefined, '--x1': em(s1[0] - s0[0]), '--y1': em(s1[1] - s0[1]), animation: `fhs-move ${dur}s linear ${dl}s infinite` }));
        }),
        // petites îles flottantes autour (arbres, phare, maison), cascade qui tombe de la grande île, nuages dessous
        t.art('islets', (p) => {
          const r = t.r('isl');
          let s = '';
          const islet = (x, y, w, top, deco) => { let q = path(`M${x - w} ${y}L${x} ${y - w * 0.5}L${x + w} ${y}L${x} ${y + w * 0.5}Z`, top) + path(`M${x - w} ${y}L${x} ${y + w * 0.5}L${x} ${y + w * 0.5 + 26}L${x - w * 0.6} ${y + 40}Z`, '#7a4a2e') + path(`M${x + w} ${y}L${x} ${y + w * 0.5}L${x} ${y + w * 0.5 + 26}L${x + w * 0.6} ${y + 40}Z`, '#5a3420') + path(`M${x - w * 0.6} ${y + 40}L${x} ${y + w * 0.5 + 26}L${x + w * 0.6} ${y + 40}L${x} ${y + w * 0.5 + 90}Z`, '#4a2a18'); return q + deco; };
          s += islet(250, 470, 90, '#6cc56f', [[-30, -6], [20, 10], [0, -24]].map(([dx, dy]) => rect(250 + dx - 3, 470 + dy - 18, 6, 18, '#6b4a2a') + circ(250 + dx, 470 + dy - 28, 14, '#3fae5a') + circ(250 + dx - 4, 470 + dy - 32, 7, '#6fd17f')).join(''));
          // phare sur l'îlot de droite
          s += islet(1360, 560, 80, '#e8d6a0', rect(1348, 480, 24, 70, '#ffffff') + rect(1348, 498, 24, 10, '#ff6a8a') + rect(1348, 522, 24, 10, '#ff6a8a') + rect(1344, 470, 32, 12, '#3a2466') + path('M1346 470L1360 452L1374 470Z', '#ff6a8a') + circ(1360, 476, 5, '#ffe59a'));
          // îlot avec une petite maison
          s += islet(1180, 300, 60, '#8ad17a', rect(1166, 270, 28, 24, '#ffd9a0') + path('M1162 272L1180 256L1198 272Z', '#ff8a6a') + rect(1176, 282, 8, 12, '#7a4a2e'));
          // nuages sous la grande île
          s += cloud(620, 860, 0.9, '#d9ccff', '#b8a8f0', '#efe8ff') + cloud(1010, 880, 1, '#d9ccff', '#b8a8f0', '#efe8ff') + cloud(820, 900, 0.7, '#e6dcff');
          return s;
        }),
        // faisceau du phare qui tourne
        t.el('lh', { position: 'absolute', left: em(1360 - 180), top: em(476 - 10), width: em(360), height: em(20), transformOrigin: '50% 50%', background: 'linear-gradient(90deg, rgba(255,229,154,0), rgba(255,229,154,.55) 45%, rgba(255,229,154,.55) 55%, rgba(255,229,154,0))', animation: 'fhs-spin 6s linear infinite', opacity: 0.8 }),
        // cascade qui tombe du bord de l'île
        ...(() => { const [x, y] = pt(40, 470, 0); return [t.el('wf', { position: 'absolute', left: em(x - 10), top: em(y), width: em(20), height: em(200), overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, #000 60%, transparent)', maskImage: 'linear-gradient(180deg, #000 60%, transparent)' }, t.E('div', { style: { position: 'absolute', left: 0, top: '-100%', width: '100%', height: '200%', background: 'repeating-linear-gradient(180deg, #9fe0ff 0 14px, #e8f8ff 14px 22px, #5ab4e6 22px 40px)', '--sy': '50%', animation: 'fhs-scroll 1.6s linear infinite' } }))]; })(),
        // avion avec banderole
        t.el('pl', { position: 'absolute', left: em(-300), top: em(110), width: em(260), height: em(40), '--x1': em(2200), animation: 'fhs-move 30s linear -8s infinite' }, t.E('div', { style: t.img(cached('isoPlane', () => svg('0 0 260 40', line('M0 20H150', '#ffffff', 1.4) + rect(0, 8, 140, 24, '#ffe59a', ' rx="3"') + `<text x="70" y="26" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="14" fill="#3a2466">BONNE JOURNÉE !</text>` + path('M180 20L250 14Q258 20 250 26Z', '#ff6a8a') + path('M206 18L196 4H206L218 18Z', '#ff8aa2') + path('M206 22L196 36H206L218 22Z', '#ff8aa2') + path('M180 16L172 8H178L186 16Z', '#ff8aa2'))), { inset: 0 }) })),
                ...clouds(t, 'cl', [{ x: -260, y: 260, k: 0.5, dx: 2000, dur: 80, dl: -10, c: '#e9e2ff', s: '#c4b8ff', op: 0.85 }, { x: -260, y: 380, k: 0.4, dx: 2000, dur: 65, dl: -40, c: '#e9e2ff', s: '#c4b8ff', op: 0.8 }]),
      ];
    },
  });

  // ---------------- GOTHIQUE : rosace, vitraux, rayons de lumière, bougies qui vacillent ----------------
  def('gothic', {
    base: (o) => o.bgColor || '#120d0b',
    layers: (t, o) => {
      const E = t.E, glass = ['#c0352b', '#2b5fc0', '#e0a83a', '#2f8f5a', '#7a3fb5'];
      return [
        t.art('nave', (p) => {
          const r = t.r('go');
          let s = `<defs>${rg(p + 'bg', [[0, '#2a1e18'], [0.7, '#140e0b'], [1, '#0a0706']], 0.5, 0.35, 0.8)}</defs>` + rect(0, 0, W, H, `url(#${p}bg)`);
          // rosace
          const cx = 800, cy = 170;
          s += glow(p + 'rg', cx, cy, 260, '#ffb070', 0.3) + circ(cx, cy, 128, '#1a120e');
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += `<g transform="rotate(${N(a * 180 / Math.PI)} ${cx} ${cy})">${path(`M${cx} ${cy - 30}Q${cx - 26} ${cy - 80} ${cx} ${cy - 118}Q${cx + 26} ${cy - 80} ${cx} ${cy - 30}Z`, glass[i % glass.length], ' opacity=".9"')}${circ(cx, cy - 104, 9, glass[(i + 2) % glass.length])}</g>`; }
          s += circ(cx, cy, 28, '#e0a83a') + circ(cx, cy, 128, 'none', ' stroke="#3a2a22" stroke-width="10"') + circ(cx, cy, 30, 'none', ' stroke="#3a2a22" stroke-width="6"');
          // fenêtres en ogive (lancettes) avec vitraux
          const lancet = (x, y, w, h) => { const d = `M${x - w / 2} ${y + h}V${y + w * 0.6}Q${x - w / 2} ${y} ${x} ${y - w * 0.3}Q${x + w / 2} ${y} ${x + w / 2} ${y + w * 0.6}V${y + h}Z`; let q = glow(p + 'lg' + x, x, y + h / 2, h * 0.7, '#ffb070', 0.18) + path(d, '#1a120e'); q += `<defs><clipPath id="${p}c${x}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${p}c${x})">`; for (let yy = y - w; yy < y + h; yy += 26) for (let xx = x - w / 2; xx < x + w / 2; xx += 22) q += rect(xx + 1.5, yy + 1.5, 19, 23, pick(r, glass), ' opacity=".85"'); return q + `</g>` + path(d, 'none', ' stroke="#3a2a22" stroke-width="8"') + line(`M${x} ${y - w * 0.2}V${y + h}`, '#3a2a22', 5); };
          s += lancet(330, 220, 90, 380) + lancet(1270, 220, 90, 380);
          // piliers et arcs brisés
          [[150, 1], [1450, -1]].forEach(([x]) => { s += rect(x - 44, 0, 88, 900, '#241a15') + rect(x - 44, 0, 14, 900, '#2e221b') + rect(x + 30, 0, 14, 900, '#1a120e'); for (let y = 80; y < 860; y += 120) s += rect(x - 50, y, 100, 10, '#2e221b'); });
          s += path('M150 0Q170 300 800 -40Q1430 300 1450 0', 'none', ' stroke="#241a15" stroke-width="40"');
          // dallage en perspective
          s += `<defs>${lg(p + 'fl', [[0, '#1d1511'], [1, '#2b211b']])}</defs>` + rect(0, 760, W, 140, `url(#${p}fl)`);
          for (let i = -12; i <= 12; i++) s += line(`M800 700L${800 + i * 140} 900`, '#120c09', 2, ' opacity=".7"');
          [770, 790, 818, 856].forEach((y) => { s += line(`M0 ${y}H1600`, '#120c09', 2, ' opacity=".7"'); });
          // chandeliers
          [[420, 860], [1180, 860]].forEach(([x, y]) => { s += rect(x - 6, y - 130, 12, 130, '#6b5233') + ell(x, y, 40, 9, '#4a3820') + line(`M${x - 60} ${y - 130}Q${x} ${y - 100} ${x + 60} ${y - 130}`, '#6b5233', 6); [-60, 0, 60].forEach((d) => { s += rect(x + d - 7, y - 170 - (d ? 0 : 14), 14, 40 + (d ? 0 : 14), '#f3e7cf'); }); });
          return s;
        }),
        // rayons de lumière qui entrent par les vitraux
        ...[[330, 26, 9], [1270, -26, 11]].map(([x, a, d], i) => t.el('beam' + i, { position: 'absolute', left: em(x - 120), top: em(260), width: em(240), height: em(760), transformOrigin: '50% 0', transform: `rotate(${a}deg)`, background: 'linear-gradient(180deg, rgba(255,200,140,.28), rgba(255,200,140,0))', clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)', '--o0': 0.5, animation: `fhs-tw ${d}s ease-in-out ${-i * 3}s infinite` })),
        t.still([[330, 26], [1270, -26]].map(([x, a]) => `<g transform="rotate(${a} ${x} 260)">${path(`M${x - 50} 260L${x + 50} 260L${x + 120} 1020L${x - 120} 1020Z`, '#ffc88c', ' opacity=".12"')}</g>`).join('')),
        // flammes des bougies
        ...[[360, 690], [420, 676], [480, 690], [1120, 690], [1180, 676], [1240, 690]].map(([x, y], i) => t.el('fl' + i, { position: 'absolute', left: em(x - 9), top: em(y - 26), width: em(18), height: em(30), borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'radial-gradient(closest-side at 50% 65%, #fffbe6, #ffcf5a 55%, rgba(255,140,40,0))', transformOrigin: '50% 100%', '--s': 0.82, '--o0': 0.75, animation: `fhs-pulse ${N(0.5 + (i % 3) * 0.17)}s ease-in-out ${-i * 0.2}s infinite` })),
        ...[[420, 700], [1180, 700]].map(([x, y], i) => t.el('cg' + i, { position: 'absolute', left: em(x - 150), top: em(y - 150), width: em(300), height: em(300), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,190,100,.32), rgba(255,190,100,0))', '--o0': 0.75, animation: `fhs-flick ${3 + i}s linear infinite` })),
        t.still([360, 420, 480, 1120, 1180, 1240].map((x, i) => ell(x, [664, 650, 664, 664, 650, 664][i], 7, 12, '#ffcf5a')).join('')),
        ...drift(t, 'du', t.n('du', 14, (r) => ({ x: rr(r, 250, 1350), y: rr(r, 400, 800), w: rr(r, 3, 6), x1: rr(r, -80, 80), y1: -rr(r, 150, 350), dur: rr(r, 12, 20), dl: -r() * 20, fade: true, op: 0.6, img: spr('dot', '#ffe2b0') }))),
      ];
    },
  });

  // ---------------- HOLOGRAMME : anneaux d'interface qui tournent, radar, panneaux de données ----------------
  def('holo', {
    fit: 'center', // tableau de bord : tout doit rester visible, même sur un écran 4:3
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, c = '#22d3ee';
      const ring = (k, D, kind, dur, rev) => [t.el(k, t.img(spr('ring', c, kind), { left: em(800 - D / 2), top: em(450 - D / 2), width: em(D), height: em(D), opacity: 0.55, animation: `${rev ? 'fhs-spinr' : 'fhs-spin'} ${dur}s linear infinite` })), t.still(`<image href="${spr('ring', c, kind).slice(5, -2)}" x="${800 - D / 2}" y="${450 - D / 2}" width="${D}" height="${D}" opacity=".55"/>`)];
      return [
        t.art('hud', (p) => {
          const r = t.r('ho');
          let s = `<defs>${rg(p + 'bg', [[0, o.bg1], [1, o.bg2]], 0.5, 0.5, 0.75)}<pattern id="${p}hx" width="52" height="30" patternUnits="userSpaceOnUse">${path('M13 0L39 0L52 15L39 30L13 30L0 15Z', 'none', ` stroke="${c}" stroke-width=".8" opacity=".14"`)}</pattern></defs>` + rect(0, 0, W, H, `url(#${p}bg)`) + rect(0, 0, W, H, `url(#${p}hx)`);
          // coins
          [[40, 40, 1, 1], [1560, 40, -1, 1], [40, 860, 1, -1], [1560, 860, -1, -1]].forEach(([x, y, a, b]) => { s += line(`M${x} ${y + b * 90}V${y}H${x + a * 90}`, c, 3, ' opacity=".8"'); });
          // panneaux latéraux
          s += rect(70, 140, 250, 170, 'none', ` stroke="${c}" stroke-width="1.5" opacity=".5"`) + rect(70, 140, 250, 26, c, ' opacity=".15"');
          let wv = 'M80 260'; for (let x = 80; x <= 310; x += 6) wv += `L${x} ${N(250 + Math.sin(x / 14) * 20 * Math.sin(x / 70))}`; s += line(wv, c, 2, ' opacity=".8"');
          s += rect(1280, 140, 250, 170, 'none', ` stroke="${c}" stroke-width="1.5" opacity=".5"`) + rect(1280, 140, 250, 26, c, ' opacity=".15"');
          for (let i = 0; i < 4; i++) s += rect(1295, 186 + i * 28, 220, 12, c, ' opacity=".12"');
          // radar
          s += circ(1400, 700, 120, 'none', ` stroke="${c}" stroke-width="1.5" opacity=".6"`) + circ(1400, 700, 80, 'none', ` stroke="${c}" stroke-width="1" opacity=".4"`) + circ(1400, 700, 40, 'none', ` stroke="${c}" stroke-width="1" opacity=".4"`) + line('M1280 700H1520M1400 580V820', c, 1, ' opacity=".35"');
          s += line('M60 450H360M1240 450H1540', c, 1, ' opacity=".35" stroke-dasharray="4 8"');
          for (let i = 0; i < 18; i++) s += rect(rr(r, 80, 400), rr(r, 560, 820), rr(r, 20, 90), 3, c, ` opacity="${N(rr(r, 0.15, 0.4))}"`);
          return s;
        }),
        ...ring('r1', 780, 0, 60, false), ...ring('r3', 560, 2, 30, true),
        t.el('sweep', t.img(spr('sweep', c), { left: em(1280), top: em(580), width: em(240), height: em(240), animation: 'fhs-spin 4s linear infinite' })),
        ...t.n('blip', 4, (r, i) => t.el('bl' + i, { position: 'absolute', left: em(1400 + rr(r, -90, 90)), top: em(700 + rr(r, -90, 90)), width: em(10), height: em(10), borderRadius: '50%', background: c, boxShadow: `0 0 .6em ${c}`, '--o0': 0, animation: `fhs-tw 4s ease-in-out ${-i}s infinite` })),
        ...[0, 1, 2, 3].map((i) => t.el('bar' + i, { position: 'absolute', left: em(1295), top: em(186 + i * 28), width: em(220), height: em(12), background: c, opacity: 0.7, transformOrigin: '0 50%', '--f': 0.25, animation: `fhs-flapx ${N(2.4 + i * 0.7)}s ease-in-out ${-i}s infinite` })),
        t.el('scan', { position: 'absolute', left: 0, top: em(-10), width: '100%', height: em(4), background: `linear-gradient(90deg, rgba(34,211,238,0), rgba(34,211,238,.55), rgba(34,211,238,0))`, '--y1': em(910), animation: 'fhs-move 6s linear infinite' }),
      ];
    },
  });

  // ---------------- PSYCHÉ : spirale arc-en-ciel, anneaux qui pulsent, fleurs seventies ----------------
  def('trippy', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const cols = ['#ff4fd8', '#ffe14d', '#00c2a8', '#7b2ff7', '#ff8c42', '#4cc9f0'];
      return [
        t.art('swirl', (p) => {
          let s = rect(0, 0, W, H, o.bg2);
          for (let k = 0; k < 14; k++) { let d = ''; for (let i = 0; i <= 120; i++) { const a = i * 0.11 + k * (Math.PI * 2 / 14), rr2 = 20 + i * 9; d += `${i ? 'L' : 'M'}${N(800 + Math.cos(a) * rr2)} ${N(450 + Math.sin(a) * rr2 * 0.8)}`; } s += line(d, cols[k % cols.length], 34, ' opacity=".55"'); }
          s += `<defs>${rg(p + 'v', [[0, o.bg2, 0.6], [0.5, o.bg2, 0.2], [1, o.bg2, 0.75]], 0.5, 0.5, 0.75)}</defs>` + rect(0, 0, W, H, `url(#${p}v)`);
          return s;
        }),
        ...[0, 1].map((i) => t.el('ring' + i, { position: 'absolute', left: em(800 - 260 - i * 110), top: em(450 - 260 - i * 110), width: em(520 + i * 220), height: em(520 + i * 220), borderRadius: '50%', border: `${em(12)} solid ${cols[i * 2]}`, opacity: 0.35, '--s': 1.1, '--o0': 0.15, '--o1': 0.4, animation: `fhs-pulse ${4 + i}s ease-in-out ${-i * 1.3}s infinite` })),
        ...t.n('fl', 7, (r, i) => { const x = [140, 300, 1300, 1460, 220, 1380, 800][i], y = [180, 700, 160, 640, 450, 400, 820][i], z = rr(r, 90, 160); return t.el('fl' + i, t.img(spr('flower70', pick(r, cols), pick(r, cols)), { left: em(x - z / 2), top: em(y - z / 2), width: em(z), height: em(z), animation: `${i % 2 ? 'fhs-spinr' : 'fhs-spin'} ${N(rr(r, 12, 24))}s linear infinite` })); }),
        t.still([[140, 180], [1300, 160], [300, 700], [1460, 640]].map(([x, y], i) => `<image href="${spr('flower70', cols[i], cols[i + 1]).slice(5, -2)}" x="${x - 60}" y="${y - 60}" width="120" height="120"/>`).join('')),
        ...drift(t, 'bub', t.n('bub', 10, (r) => ({ x: rr(r, 0, 1600), y: 920, w: rr(r, 30, 70), y1: -1000, x1: rr(r, -100, 100), dur: rr(r, 12, 20), dl: -r() * 20, sw: 3, swd: 4, round: '50%', bg: `radial-gradient(circle at 35% 35%, rgba(255,255,255,.7), ${pick(r, cols)}88 60%, transparent 72%)` }))),
      ];
    },
  });

  // ---------------- TORRENT : rivière de montagne vue d'un pont — rapides blancs, eau sombre qui file, falaise, grands arbres ----------------
  def('torrent', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E = t.E;
      // berges (y → x) : la rivière arrive au fond, au centre, et s'élargit vers nous
      const LB = [[452, 852], [500, 806], [560, 706], [620, 566], [680, 430], [740, 306], [800, 200], [860, 110], [910, 40]];
      const RB = [[452, 918], [500, 962], [560, 1042], [620, 1132], [680, 1212], [740, 1290], [800, 1372], [860, 1452], [910, 1540]];
      const at = (B, y) => { for (let i = 1; i < B.length; i++) if (y <= B[i][0]) { const [y0, x0] = B[i - 1], [y1, x1] = B[i], k = (y - y0) / (y1 - y0); return x0 + (x1 - x0) * k; } return B[B.length - 1][1]; };
      const across = (y, f) => at(LB, y) + (at(RB, y) - at(LB, y)) * f;
      const riverD = 'M' + LB.map(([y, x]) => N(x) + ' ' + N(y)).join(' L') + ' L' + RB.slice().reverse().map(([y, x]) => N(x) + ' ' + N(y)).join(' L') + 'Z';
      const band = (y0, y1) => { const pts = []; for (let y = y0; y <= y1; y += 20) pts.push([at(LB, y), y]); for (let y = y1; y >= y0; y -= 20) pts.push([at(RB, y), y]); return 'polygon(' + pts.map(([x, y]) => N(x / 16) + '% ' + N(y / 9) + '%').join(', ') + ')'; };
      // rocher irrégulier : face claire, flanc sombre, ombre
      const rock = (r, x, y, w, h, c, dk, lt) => {
        const pts = []; for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI, j = rr(r, 0.82, 1.08); pts.push([x + Math.cos(a) * w / 2 * j, y + Math.sin(a) * h * j]); }
        const top = 'M' + P(pts) + 'Z';
        return ell(x + w * 0.06, y + 3, w * 0.55, h * 0.18, 'rgba(20,24,22,.35)') + path(top, c) + path(`M${N(x)} ${N(y - h * 0.15)}L${N(x + w * 0.5)} ${N(y)}L${N(x + w * 0.3)} ${N(y - h * 0.7)}Z`, dk, ' opacity=".55"') + (lt ? path(`M${N(x - w * 0.38)} ${N(y - h * 0.35)}Q${N(x - w * 0.1)} ${N(y - h * 0.95)} ${N(x + w * 0.2)} ${N(y - h * 0.8)}`, 'none', ` stroke="${lt}" stroke-width="${N(Math.max(2, h * 0.12))}" stroke-linecap="round" opacity=".7"`) : '');
      };
      const greens = ['#5f7f34', '#78983f', '#8fac4c', '#a6bd5c', '#4e6d2c', '#6c8c3a'];
      const bush = (r, x, y, R, c) => { let s = ''; const n = 5 + Math.round(R / 18);
        for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.75; s += circ(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 0.7 + R * 0.08, R * rr(r, 0.32, 0.5), c[0]); }
        for (let i = 0; i < n; i++) { const a = rr(r, Math.PI * 0.9, Math.PI * 2.1), d = Math.sqrt(r()) * R * 0.6; s += circ(x + Math.cos(a) * d * 1.15 - R * 0.06, y + Math.sin(a) * d * 0.62 - R * 0.1, R * rr(r, 0.26, 0.4), c[1]); }
        for (let i = 0; i < Math.ceil(n / 2); i++) { const a = rr(r, Math.PI * 1.05, Math.PI * 1.75), d = Math.sqrt(r()) * R * 0.55; s += circ(x + Math.cos(a) * d - R * 0.12, y + Math.sin(a) * d * 0.6 - R * 0.22, R * rr(r, 0.14, 0.24), c[2]); }
        return s; };
      const G1 = ['#3f5a26', '#5f7d33', '#86a447'], G2 = ['#4a6a2c', '#7c9a3d', '#aac25e'], G3 = ['#36502a', '#56723a', '#7a944e'], G4 = ['#56742e', '#8aa845', '#bfd06e'];
      const crown = (r, x, y, R, n, cols, lt) => { let s = ''; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; s += circ(x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.8, R * rr(r, 0.22, 0.42), pick(r, cols)); } if (lt) for (let i = 0; i < n / 3; i++) { const a = rr(r, Math.PI, Math.PI * 1.9), d = Math.sqrt(r()) * R; s += circ(x + Math.cos(a) * d * 1.1, y + Math.sin(a) * d * 0.7, R * rr(r, 0.1, 0.2), lt, ' opacity=".55"'); } return s; };
      // motif de l'eau qui défile (tuile répétée, sans couture)
      const tex = (k, tw, th, body) => cached('tor|' + k, () => svg(`0 0 ${tw} ${th}`, body));
      const flowLayer = (k, clip, tw, th, img, dur, extra) => t.el(k, { position: 'absolute', inset: 0, clipPath: clip, WebkitClipPath: clip, overflow: 'hidden', ...extra },
        E('div', { style: { position: 'absolute', left: 0, top: '-100%', width: '100%', height: '200%', backgroundImage: img, backgroundSize: `${em(tw)} ${em(th)}`, '--sy': '50%', animation: `fhs-scroll ${dur}s linear infinite` } }));
      const foamTile = (seed, tw, th, a) => { const r = prng(seed); let s = ''; for (let i = 0; i < 22; i++) { const x = rr(r, 0, tw), y = rr(r, 0, th), w = rr(r, 14, 40); for (const dy of [-th, 0, th]) for (const dx of [-tw, 0, tw]) s += path(`M${N(x - w + dx)} ${N(y + dy)}Q${N(x + dx)} ${N(y + dy + rr(r, -3, 3))} ${N(x + w + dx)} ${N(y + dy)}`, 'none', ` stroke="${i % 4 ? '#ffffff' : '#7f8c89'}" stroke-width="${N(rr(r, 1.6, 3.4))}" stroke-linecap="round" opacity="${N(rr(r, a * 0.4, a))}"`); } for (let i = 0; i < 10; i++) { const x = rr(r, 0, tw), y = rr(r, 0, th); for (const dy of [-th, 0, th]) s += path(`M${N(x - 22)} ${N(y + dy)}Q${N(x)} ${N(y + dy - 7)} ${N(x + 22)} ${N(y + dy)}`, 'none', ` stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="${N(a * 0.8)}"`); } return s; };
      const rippleTile = (seed, tw, th) => { const r = prng(seed); let s = ''; for (let i = 0; i < 16; i++) { const x = rr(r, 0, tw), y = rr(r, 0, th), w = rr(r, 26, 70); for (const dy of [-th, 0, th]) s += path(`M${N(x - w)} ${N(y + dy)}Q${N(x - w / 2)} ${N(y + dy - 6)} ${N(x)} ${N(y + dy)}T${N(x + w)} ${N(y + dy)}`, 'none', ` stroke="${i % 3 ? '#e8eeec' : '#1d2624'}" stroke-width="${i % 3 ? 1.6 : 2.2}" stroke-linecap="round" opacity="${N(i % 3 ? rr(r, 0.18, 0.34) : 0.22)}"`); } return s; };
      return [
        // ---- fond : ciel couvert, prairie au loin, forêt dans la brume, falaise, mur de la route
        t.art('back', (p) => {
          const r = t.r('back');
          let s = sky(p + 's', [[0, o.bg3], [0.35, o.bg1], [1, '#dfe6e1']]);
          s += cloud(1180, 60, 1.3, '#f2f4f1', null, '#ffffff') + cloud(780, 40, 1.1, '#e9edea');
          // prairie verte en haut à droite
          s += path('M900 210Q1100 120 1300 70T1640 10V560H900Z', '#9fbf6e') + path('M900 210Q1100 120 1300 70T1640 10', 'none', ' stroke="#c4da92" stroke-width="5" opacity=".7"');
          for (let i = 0; i < 7; i++) { const x = rr(r, 1020, 1580), y = 150 - (x - 1000) * 0.18 + rr(r, 10, 60); s += bush(r, x, y, rr(r, 20, 34), ['#3f5a2a', '#55733a', '#6f8c4a']); }
          // forêt lointaine dans la brume, au fond de la vallée
          s += path('M560 120Q700 90 820 150T1040 190L1100 470H600Z', '#5c7552');
          for (let i = 0; i < 24; i++) s += bush(r, rr(r, 600, 1080), rr(r, 150, 450), rr(r, 26, 44), ['#4a6440', '#5a7650', '#6f8a62']);
          s += `<defs>${lg(p + 'mist', [[0, '#e6ece8', 0], [0.7, '#e6ece8', 0.14], [1, '#e6ece8', 0.28]])}</defs>` + path('M640 100H1060L1100 480H700Z', `url(#${p}mist)`);
          // falaise de gauche : roche grise et brune, touffes vertes, strates
          s += `<defs>${lg(p + 'cl', [[0, '#8b8274'], [0.6, '#6f685c'], [1, '#5a544a']], 1, 1)}</defs>`;
          const cliffD = 'M-20 -20H640Q690 80 720 180Q760 300 800 400L780 440Q600 410 420 400L-20 420Z';
          s += path(cliffD, `url(#${p}cl)`) + `<defs><clipPath id="${p}cc"><path d="${cliffD}"/></clipPath></defs><g clip-path="url(#${p}cc)">`;
          for (let i = 0; i < 34; i++) { const x = rr(r, 0, 720), y = rr(r, 0, 380); if (y > 300 + x * 0.1) continue; const w = rr(r, 40, 120), h = rr(r, 20, 60); s += path(`M${N(x)} ${N(y)}l${N(w)} ${N(rr(r, -10, 20))}l${N(-rr(r, 10, 40))} ${N(h)}l${N(-w * 0.8)} ${N(-rr(r, 0, 10))}Z`, pick(r, ['#9a9182', '#7c7466', '#625b50', '#8f877a']), ' opacity=".45"'); }
          for (let i = 0; i < 9; i++) { const y = rr(r, 30, 330); s += path(`M${N(rr(r, -20, 200))} ${N(y)}Q${N(rr(r, 250, 400))} ${N(y + rr(r, -30, 30))} ${N(rr(r, 500, 720))} ${N(y + rr(r, 10, 50))}`, 'none', ' stroke="#4f493f" stroke-width="2" opacity=".45"'); }
          s += '</g>';
          for (let i = 0; i < 16; i++) { const x = rr(r, 0, 700), y = rr(r, 30, 300); s += bush(r, x, y, rr(r, 14, 30), pick(r, [G3, G1])); }
          for (let i = 0; i < 10; i++) { const x = rr(r, 520, 780), y = rr(r, 60, 420); if (y < (x - 560) * 1.6) continue; s += bush(r, x, y, rr(r, 20, 40), G1); }
          // filets et poteaux anti-chutes de pierres
          const posts = [[40, 40, 150], [150, 20, 160], [270, 30, 150], [380, 60, 140], [480, 100, 130], [570, 150, 120]];
          posts.forEach(([x, y, h]) => { s += line(`M${x} ${y}L${x + 6} ${y + h}`, '#e9e6de', 3.2); });
          for (let k = 0; k < 3; k++) s += line('M' + P(posts.map(([x, y, h]) => [x + 2 + k * 1.5, y + 8 + k * h * 0.42])), '#d9d5cb', 1.4, ' opacity=".85"');
          for (let i = 0; i < posts.length - 1; i++) { const [x0, y0, h0] = posts[i], [x1, y1, h1] = posts[i + 1]; s += line(`M${x0} ${y0 + 8}L${x1 + 6} ${y1 + h1}M${x0 + 6} ${y0 + h0}L${x1} ${y1 + 8}`, '#d9d5cb', 1, ' opacity=".55"'); }
          // mur de soutènement et route
          s += path('M-20 318L470 340L470 402L-20 420Z', '#b8b1a2') + path('M-20 318L470 340L470 348L-20 328Z', '#d6d0c3');
          for (let y = 352; y < 410; y += 14) s += line(`M-20 ${y + (y - 352) * 0.05}L470 ${y + 2}`, '#9b9485', 1.2, ' opacity=".6"');
          for (let i = 0; i < 14; i++) { const x = i * 36 + rr(r, 0, 12); s += line(`M${N(x)} ${N(330 + x * 0.04)}V${N(400 - x * 0.01)}`, '#9b9485', 1, ' opacity=".4"'); }
          s += line('M-20 306L470 330', '#6d6a62', 3) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => line(`M${k * 56} ${308 + k * 2.6}V${320 + k * 2.6}`, '#6d6a62', 3)).join('');
          // sol des deux rives jusqu'en bas
          s += path('M-20 420L860 440L960 470L1640 430V920H-20Z', '#6b6a55') + path('M-20 690Q200 700 420 740L300 920H-20Z', '#8a8676');
          // rive droite : talus et sous-bois au pied des arbres
          s += path('M930 462Q1040 430 1180 420Q1400 400 1640 380V780Q1450 740 1330 712Q1150 600 930 462Z', '#5d7a37');
          for (let i = 0; i < 18; i++) { const x = rr(r, 1000, 1640), y = rr(r, 470, 720); if (y < 430 + (x - 930) * 0.02 || x < at(RB, Math.min(y, 900)) + 20) continue; s += bush(r, x, y, rr(r, 26, 46), pick(r, [G3, G1])); }
          // talus boisé sous le mur, jusqu'à la rivière
          s += path('M-20 400Q300 395 470 400Q620 410 800 430L860 460L700 560Q500 640 300 680L-20 720Z', '#4d6a33');
          for (let i = 0; i < 34; i++) { const x = rr(r, -20, 840), y = rr(r, 410, 640); if (y > 700 - x * 0.35) continue; s += bush(r, x, y, rr(r, 28, 58), pick(r, [G1, G2, G4])); }
          return s;
        }),
        // ---- l'eau : fond, rapides et zone calme dessinés
        t.art('water', (p) => {
          const r = t.r('water');
          let s = `<defs>${lg(p + 'w', [[0, '#c9d2cf'], [0.28, '#9aa7a4'], [0.5, '#5f6b69'], [1, '#3b4644']])}</defs>` + path(riverD, `url(#${p}w)`);
          // reflets du ciel sur l'eau calme
          for (let i = 0; i < 26; i++) { const y = rr(r, 700, 900), x = across(y, rr(r, 0.05, 0.85)), w = rr(r, 40, 140); s += path(`M${N(x)} ${N(y)}Q${N(x + w / 2)} ${N(y - 8)} ${N(x + w)} ${N(y)}`, 'none', ` stroke="#dfe6e3" stroke-width="${N(rr(r, 2, 5))}" stroke-linecap="round" opacity="${N(rr(r, 0.15, 0.35))}"`); }
          // rapides : nappe d'eau blanche continue, creux gris et crêtes brillantes (plus grands devant)
          const rp = []; for (let y = 452; y <= 716; y += 8) rp.push([at(LB, y) + 4, y]); for (let y = 716; y >= 452; y -= 8) rp.push([at(RB, y) - 4, y]);
          s += `<defs>${lg(p + 'rw', [[0, '#f4f7f6'], [0.75, '#e4ebe9'], [0.92, '#c8d2cf', 0.85], [1, '#9aa7a4', 0]])}</defs>` + path('M' + P(rp.map(([x, y]) => [x, y])) + 'Z', `url(#${p}rw)`);
          for (let i = 0; i < 90; i++) { const y = rr(r, 462, 712), x = across(y, rr(r, 0.02, 0.9)), k = 0.4 + (y - 450) / 260, w = rr(r, 18, 54) * k; s += path(`M${N(x)} ${N(y)}Q${N(x + w / 2)} ${N(y + rr(r, 2, 6) * k)} ${N(x + w)} ${N(y)}`, 'none', ` stroke="${pick(r, ['#8f9c99', '#a6b2af', '#7a8784'])}" stroke-width="${N(rr(r, 1.5, 4) * k)}" stroke-linecap="round" opacity="${N(rr(r, 0.35, 0.7))}"`); }
          for (let i = 0; i < 50; i++) { const y = rr(r, 462, 712), x = across(y, rr(r, 0.04, 0.9)), k = 0.4 + (y - 450) / 260, w = rr(r, 14, 40) * k; s += path(`M${N(x)} ${N(y)}Q${N(x + w / 2)} ${N(y - rr(r, 3, 7) * k)} ${N(x + w)} ${N(y)}`, 'none', ` stroke="#ffffff" stroke-width="${N(rr(r, 2, 5) * k)}" stroke-linecap="round" opacity=".9"`); }
          // pierres dans le courant, entourées d'écume
          for (let i = 0; i < 22; i++) { const y = rr(r, 480, 700), x = across(y, rr(r, 0.06, 0.94)), k = (y - 440) / 280, w = rr(r, 10, 26) * (0.6 + k); s += ell(x, y + 2, w * 1.3, w * 0.4, '#ffffff', ' opacity=".8"') + rock(r, x, y, w, w * 0.45, '#3b3a36', '#22211f', '#6e6b63'); }
          return s;
        }),
        // ---- l'eau qui file : textures qui défilent (au fond plus petit et plus lent, devant plus grand)
        // vitesses réalistes : l'écume descend lentement (≈ 60 unités/s devant, moins au fond) ; deux couches décalées qui se fondent l'une dans l'autre
        flowLayer('fl1', band(452, 600), 200, 45, tex('f1', 200, 45, foamTile(11, 200, 45, 0.7)), 20, { opacity: 0.85 }),
        flowLayer('fl1b', band(452, 600), 240, 54, tex('f1b', 240, 54, foamTile(13, 240, 54, 0.6)), 27, { '--o0': 0.25, animation: 'fhs-tw 3.6s ease-in-out infinite' }),
        flowLayer('fl2b', band(580, 712), 380, 90, tex('f2b', 380, 90, foamTile(29, 380, 90, 0.6)), 19, { '--o0': 0.2, animation: 'fhs-tw 4.2s ease-in-out -1.5s infinite', WebkitMaskImage: 'linear-gradient(180deg, #000 72%, transparent 79.5%)', maskImage: 'linear-gradient(180deg, #000 72%, transparent 79.5%)' }),
        flowLayer('fl2', band(580, 712), 320, 75, tex('f2', 320, 75, foamTile(23, 320, 75, 0.75)), 14, { WebkitMaskImage: 'linear-gradient(180deg, #000 72%, transparent 79.5%)', maskImage: 'linear-gradient(180deg, #000 72%, transparent 79.5%)' }),
        flowLayer('fl3', band(700, 900), 400, 90, tex('f3', 400, 90, rippleTile(37, 400, 90)), 48, { opacity: 0.8 }),
        flowLayer('fl3b', band(700, 900), 520, 120, tex('f3b', 520, 120, rippleTile(53, 520, 120)), 70, { '--o0': 0.15, '--o1': 0.7, animation: 'fhs-tw 6s ease-in-out infinite' }),
        flowLayer('fl4', band(690, 780), 400, 90, tex('f4', 400, 90, foamTile(41, 400, 90, 0.35)), 26, { opacity: 0.7, WebkitMaskImage: 'linear-gradient(180deg, #000 20%, transparent 100%)', maskImage: 'linear-gradient(180deg, #000 20%, transparent 100%)' }),
        // vagues qui se dressent sur les pierres
        ...t.n('wv', 14, (r, i) => { const y = rr(r, 480, 690), x = across(y, rr(r, 0.1, 0.9)), k = (y - 440) / 260, w = rr(r, 30, 60) * (0.6 + k); return t.el('wv' + i, { position: 'absolute', left: em(x - w / 2), top: em(y - w * 0.22), width: em(w), height: em(w * 0.3), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0))', '--s': 1.15, '--o0': 0.5, animation: `fhs-pulse ${N(rr(r, 1.8, 3.4))}s ease-in-out ${N(-r() * 3)}s infinite` }); }),
        // flocons d'écume emportés par le courant (grossissent en approchant)
        ...t.n('fo', 26, (r, i) => { const f = rr(r, 0.08, 0.92), y0 = rr(r, 456, 520), y1 = rr(r, 690, 760), x0 = across(y0, f), x1 = across(y1, f + rr(r, -0.06, 0.06)), w = rr(r, 10, 22); return t.el('fo' + i, { position: 'absolute', left: em(x0 - w / 2), top: em(y0), width: em(w), height: em(w * 0.4), borderRadius: '50%', background: 'rgba(255,255,255,.9)', opacity: 0, '--x1': em(x1 - x0), '--y1': em(y1 - y0), '--k0': 0.6, '--k1': 2.2, '--op': N(rr(r, 0.5, 0.9)), animation: `fhs-flow ${N(rr(r, 4.5, 7.5))}s linear ${N(-r() * 8)}s infinite` }); }),
        // rides sur l'eau calme, qui descendent lentement vers nous en s'élargissant
        ...t.n('rp', 12, (r, i) => { const f = rr(r, 0.1, 0.8), y0 = rr(r, 705, 760), y1 = y0 + rr(r, 90, 150), x0 = across(y0, f), x1 = across(y1, f), w = rr(r, 70, 150); return t.el('rp' + i, { position: 'absolute', left: em(x0 - w / 2), top: em(y0), width: em(w), height: em(5), borderRadius: 99, background: 'linear-gradient(90deg, rgba(232,240,238,0), rgba(232,240,238,.45), rgba(232,240,238,0))', opacity: 0, '--x1': em(x1 - x0), '--y1': em(y1 - y0), '--k0': 0.8, '--k1': 1.4, '--op': N(rr(r, 0.5, 0.9)), animation: `fhs-flow ${N(rr(r, 12, 18))}s ease-in-out ${N(-r() * 18)}s infinite` }); }),
        // feuilles emportées par le courant
        ...['#d9a43a', '#b8662a', '#e3c25a', '#8f9c3a'].map((c, i) => { const f = [0.25, 0.55, 0.4, 0.7][i], y0 = 600, y1 = 930, x0 = across(y0, f), x1 = across(y1, f + 0.05); return t.el('lf' + i, { position: 'absolute', left: em(x0), top: em(y0), width: em(16), height: em(9), borderRadius: '60% 0 60% 0', background: c, opacity: 0, '--x1': em(x1 - x0), '--y1': em(y1 - y0), '--k0': 0.6, '--k1': 1.8, '--r1': (i % 2 ? 300 : -260) + 'deg', '--op': 1, animation: `fhs-flow ${24 + i * 4}s linear ${-i * 9}s infinite` }); }),
        // brume fine qui monte des rapides
        ...drift(t, 'mi', t.n('mi', 12, (r) => { const y = rr(r, 520, 680), x = across(y, rr(r, 0.1, 0.9)); return { x: x - 40, y: y - 30, w: rr(r, 60, 120), h: rr(r, 30, 50), y1: -rr(r, 60, 110), x1: rr(r, -30, 30), dur: rr(r, 9, 14), dl: -r() * 14, fade: true, op: rr(r, 0.2, 0.35), bg: 'radial-gradient(closest-side, rgba(255,255,255,.8), rgba(255,255,255,0))', round: '50%' }; })),
        // ---- rochers des berges (par-dessus l'eau)
        t.art('banks', (p) => {
          const r = t.r('banks');
          let s = '';
          // galets et blocs le long de la berge gauche
          for (let i = 0; i < 46; i++) { const y = rr(r, 470, 760), x = at(LB, y) + rr(r, -60, 14), k = (y - 440) / 300, w = rr(r, 16, 46) * (0.5 + k); s += rock(r, x, y, w, w * 0.5, pick(r, ['#8d877c', '#6f6a60', '#a49e92', '#5c574f']), '#3d3a34', '#c2bdb2'); }
          // grande dalle claire à gauche
          s += path('M40 640L150 612L262 640L300 690L250 730L80 736L20 700Z', '#d9d5cc') + path('M150 612L262 640L300 690L230 676Z', '#b4afa4') + path('M20 700L80 736L250 730L300 690L240 712L70 716Z', '#9a958b') + path('M70 650Q140 630 220 650', 'none', ' stroke="#ece9e2" stroke-width="5" stroke-linecap="round"') + circ(110, 668, 9, '#a9b07a', ' opacity=".5"') + circ(190, 690, 6, '#a9b07a', ' opacity=".5"');
          // berge droite : dalle sombre et pierres
          s += path('M1170 700L1270 676L1350 690L1380 716L1300 734L1180 728Z', '#4a4743') + path('M1170 700L1270 676L1350 690L1300 700Z', '#625e58') + ell(1220, 734, 70, 6, '#ffffff', ' opacity=".55"');
          for (let i = 0; i < 26; i++) { const y = rr(r, 470, 780), x = at(RB, y) + rr(r, -10, 50), k = (y - 440) / 300, w = rr(r, 16, 40) * (0.5 + k); s += rock(r, x, y, w, w * 0.5, pick(r, ['#5a5650', '#6f6a62', '#47443f']), '#2a2825', '#8c877e'); }
          return s;
        }),
        // ---- grands arbres de droite, penchés sur l'eau (ils bougent un peu dans le vent)
        E('div', { key: 'trees', style: { position: 'absolute', inset: 0, transformOrigin: '94% 87%', '--a': '0.45deg', animation: 'fhs-rock 9s ease-in-out infinite' } }, t.art('trees', (p) => {
          const r = t.r('trees'), bark = '#4d3b2a', barkL = '#6b553d';
          // branche effilée : une courbe épaisse à la base, fine au bout
          const limb = (pts, w0, w1) => { let s2 = ''; for (let i = 0; i < pts.length - 1; i++) { const w = w0 + (w1 - w0) * (i / (pts.length - 1)); s2 += line(`M${N(pts[i][0])} ${N(pts[i][1])}L${N(pts[i + 1][0])} ${N(pts[i + 1][1])}`, bark, N(w)); } return s2; };
          let s = '';
          // arbre du fond (tout à droite) : tronc droit, couronne ronde
          s += limb([[1600, 800], [1592, 600], [1584, 420], [1580, 250]], 30, 14) + limb([[1586, 360], [1520, 300], [1470, 250]], 12, 5);
          const back = []; for (let i = 0; i < 9; i++) { const a = rr(r, Math.PI * 0.9, Math.PI * 2.1), d = rr(r, 20, 150); back.push([1560 + Math.cos(a) * d * 1.1, 210 + Math.sin(a) * d * 0.8, rr(r, 60, 90)]); }
          back.sort((a, b) => a[1] - b[1]).forEach(([x, y, R]) => { s += bush(r, x, y, R, G3); });
          // grand arbre penché vers la rivière : tronc depuis la berge, deux maîtresses branches
          const T = [[1500, 790], [1470, 650], [1430, 520], [1380, 400], [1320, 300]];
          s += limb(T, 34, 16) + line(`M${T[0][0] - 8} ${T[0][1]}Q${T[1][0] - 12} ${T[1][1]} ${T[2][0] - 10} ${T[2][1]}`, barkL, 5, ' opacity=".6"');
          const B1 = [[1440, 540], [1340, 500], [1240, 470], [1140, 450], [1040, 452]], B2 = [[1390, 410], [1300, 360], [1210, 330]], B3 = [[1350, 330], [1420, 240], [1470, 180]];
          s += limb(B1, 16, 4) + limb(B2, 12, 4) + limb(B3, 10, 4) + limb([[1240, 470], [1200, 520], [1170, 560]], 6, 2) + limb([[1140, 450], [1100, 500]], 5, 2);
          // touffes accrochées aux branches (du fond vers l'avant, plus claires devant)
          const tufts = [];
          const along = (pts, n, R0, R1, dy) => { for (let i = 1; i <= n; i++) { const f = i / n, k = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1))), u = f * (pts.length - 1) - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u; tufts.push([x + rr(r, -20, 20), y + rr(r, -dy, dy * 0.4), rr(r, R0, R1)]); } };
          along(T.slice(2), 4, 70, 100, 40); along(B1, 7, 46, 72, 30); along(B2, 4, 56, 80, 40); along(B3, 4, 60, 86, 40);
          [[1170, 560], [1100, 500]].forEach(([x, y]) => tufts.push([x, y + 10, rr(r, 34, 48)]));
          tufts.sort((a, b) => a[1] - b[1]).forEach(([x, y, R], i) => { s += bush(r, x, y, R, y > 470 ? pick(r, [G2, G4]) : pick(r, [G1, G2])); });
          return s;
        })),
        // ---- premier plan : herbes, fleurs jaunes, rochers du pont
        t.art('front', (p) => {
          const r = t.r('front');
          let s = path('M-20 860Q200 840 420 868L470 920H-20Z', '#8b877d') + path('M40 858Q160 842 300 856L320 872L60 878Z', '#b0aca2');
          s += path('M820 920Q980 820 1200 790Q1420 760 1640 740V920Z', '#7b8a4a');
          for (let i = 0; i < 110; i++) { const x = rr(r, 840, 1640), b = 920, top = 790 - (x - 840) * 0.06 + rr(r, -10, 40), h = rr(r, 20, 70); s += line(`M${N(x)} ${b}Q${N(x + rr(r, -8, 8))} ${N(top + 20)} ${N(x + rr(r, -14, 14))} ${N(top - h * 0.2)}`, pick(r, ['#9aa85a', '#b5b86c', '#7d8c42', '#c9c27a']), rr(r, 1.4, 2.6)); }
          for (let i = 0; i < 12; i++) { const x = rr(r, 880, 1560), y = rr(r, 800, 890); s += circ(x, y, 4.2, '#f2cf2a') + circ(x, y, 1.6, '#d08a12'); }
          for (let i = 0; i < 5; i++) { const x = rr(r, 160, 300), y = rr(r, 846, 880); s += circ(x, y, 4, '#f2cf2a'); }
          // jeune arbuste en bas à droite
          s += line('M1420 900Q1415 820 1430 760', '#5a4a34', 4) + bush(r, 1428, 770, 46, G4);
          return s;
        }),
        // oiseau qui remonte la vallée
        ...drift(t, 'bd', [{ x: -80, y: 230, w: 44, h: 24, x1: 1800, y1: -120, dur: 26, dl: 6, wing: 'bird', wc: '#3a3a3a', flap: 0.42 }]),
      ];
    },
  });

  // ---------------- AU COIN DU FEU : salon de Noël, cheminée qui crépite, sapin illuminé, neige à la fenêtre, chat endormi ----------------
  def('fireplace', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E;
      const bulbs = ['#ff5a5a', '#ffd166', '#5ee38a', '#5aa9ff', '#ff8ad8', '#ffb347'];
      // flamme : goutte en dégradé (claire en bas, transparente en haut)
      const flame = (c1, c2, c3) => cached('fp|fl|' + c1 + c2 + c3, () => svg('0 0 100 200', `<defs>${lg('f', [[0, c3, 0], [0.32, c3, 0.85], [0.68, c2], [1, c1]])}</defs>` + path('M50 0C58 42 96 78 93 128C91 174 72 200 50 200C28 200 9 174 7 128C4 78 42 42 50 0Z', 'url(#f)')));
      const FX = 800, FB = 792; // pied du feu
      const flames = [
        [0, 250, 230, '#ff3d1f', '#ff6a1f', '#a8160a', 1.9, 0], [-70, 150, 170, '#ff5a1f', '#ff8a2a', '#c0300c', 1.5, -0.4], [72, 160, 180, '#ff5a1f', '#ff8a2a', '#c0300c', 1.7, -0.9],
        [-20, 170, 200, '#ffb02e', '#ff8a2a', '#e0451a', 1.3, -0.2], [30, 140, 170, '#ffc43a', '#ff9a2a', '#e0451a', 1.2, -0.7], [-110, 90, 110, '#ffb02e', '#ff7a2a', '#d03a14', 1.1, -0.5],
        [110, 90, 120, '#ffb02e', '#ff7a2a', '#d03a14', 1.25, -0.1], [-8, 96, 120, '#fff2b0', '#ffd25a', '#ff9a2a', 0.9, -0.3], [40, 70, 90, '#fff6c8', '#ffe07a', '#ffb03a', 0.8, -0.6], [-50, 64, 84, '#fff6c8', '#ffe07a', '#ffb03a', 0.85, -0.15],
      ];
      return [
        // ---- la pièce : papier peint, lambris, parquet, tapis
        t.art('room', (p) => {
          const r = t.r('room');
          let s = `<defs>${lg(p + 'w', [[0, '#3a1216'], [0.55, o.bg1], [1, '#4a1a1e']])}</defs>` + rect(0, 0, W, H, `url(#${p}w)`);
          for (let x = 0; x < W; x += 80) s += rect(x + 38, 0, 4, 640, '#000000', ' opacity=".08"');
          for (let x = 0; x < W; x += 80) for (let y = 40; y < 620; y += 90) s += path(`M${x} ${y + (x / 80 % 2) * 45}l10 -14l10 14l-10 14z`, '#e8b86a', ' opacity=".09"');
          // lambris en bois
          s += rect(0, 630, W, 180, '#4a2a1a') + rect(0, 630, W, 10, '#6b4026') + rect(0, 640, W, 3, '#2a160c');
          for (let x = 20; x < W; x += 150) s += rect(x, 660, 120, 120, 'none', ' stroke="#2e1a0e" stroke-width="4" rx="4"') + rect(x + 4, 664, 112, 4, '#6b4026', ' opacity=".5"');
          // parquet
          s += `<defs>${lg(p + 'f', [[0, '#6a4128'], [1, '#3e2414']])}</defs>` + rect(0, 800, W, 100, `url(#${p}f)`) + rect(0, 800, W, 6, '#24140a');
          for (let y = 822; y < 900; y += 24) { s += line(`M0 ${y}H${W}`, '#2e1a0e', 1.4, ' opacity=".6"'); for (let x = (y / 24 % 2) * 110; x < W; x += 220) s += line(`M${x} ${y - 24}V${y}`, '#2e1a0e', 1.2, ' opacity=".5"'); }
          // tapis
          s += ell(800, 872, 430, 34, '#7a1e22') + ell(800, 872, 400, 28, 'none', ' stroke="#d9a441" stroke-width="3" stroke-dasharray="10 8"') + ell(800, 872, 360, 22, '#8f2a2c');
          return s;
        }),
        // ---- fenêtre de gauche : nuit, neige qui tombe dehors
        t.art('winbg', (p) => {
          let s = `<defs>${lg(p + 'n', [[0, '#0d1c3a'], [1, '#2b4a7a']])}</defs>` + rect(110, 150, 300, 360, `url(#${p}n)`);
          s += starsSvg(t.r('wst'), 30, { x0: 115, x1: 405, y0: 155, y1: 360 }) + circ(340, 210, 22, '#fff6d8', ' opacity=".9"');
          s += path('M110 440Q180 400 260 420T410 400V510H110Z', '#dfe9f7') + pine(170, 470, 90, '#1f3f4e', { snow: '#eef4fb', tiers: 3 }) + pine(350, 480, 70, '#244a5a', { snow: '#eef4fb', tiers: 3 });
          return s;
        }),
        E('div', { key: 'winsnow', style: { position: 'absolute', left: em(110), top: em(150), width: em(300), height: em(360), overflow: 'hidden' } },
          t.n('ws', 26, (r, i) => { const z = rr(r, 3, 8); return E('div', { key: i, style: { position: 'absolute', left: em(rr(r, -10, 300)), top: em(-12), width: em(z), height: em(z), borderRadius: '50%', background: '#ffffff', opacity: rr(r, 0.6, 1), '--x1': em(rr(r, -40, 40)), '--y1': em(380), animation: `fhs-move ${N(rr(r, 6, 12))}s linear ${N(-r() * 12)}s infinite` } }); })),
        t.art('window', (p) => {
          const r = t.r('win');
          let s = rect(96, 136, 328, 388, 'none', ' stroke="#efe6d6" stroke-width="18"') + line('M260 150V510M110 330H410', '#efe6d6', 10) + rect(80, 516, 360, 22, '#e2d6c0') + rect(80, 536, 360, 6, '#b8a88e');
          s += rect(98, 140, 324, 6, '#000000', ' opacity=".15"');
          // rideaux écossais
          const tartan = (x0, w, flip) => { let q = path(flip ? `M${x0} 100H${x0 + w}Q${x0 + w - 20} 330 ${x0 + w + 10} 600H${x0 + 10}Q${x0 - 10} 330 ${x0} 100Z` : `M${x0} 100H${x0 + w}Q${x0 + w + 10} 330 ${x0 + w - 10} 600H${x0 - 10}Q${x0 + 20} 330 ${x0} 100Z`, '#9c1f26'); for (let k = 0; k < 6; k++) q += line(`M${x0 + 6 + k * w / 6} 104V596`, '#1f4a32', 4, ' opacity=".55"'); for (let y = 130; y < 600; y += 46) q += line(`M${x0 - 4} ${y}H${x0 + w + 4}`, '#1f4a32', 5, ' opacity=".45"') + line(`M${x0 - 4} ${y + 14}H${x0 + w + 4}`, '#e8c25a', 1.5, ' opacity=".5"'); return q; };
          s += tartan(40, 80, false) + tartan(400, 80, true) + rect(20, 90, 480, 16, '#3a2414', ' rx="8"') + circ(24, 98, 12, '#d9a441') + circ(496, 98, 12, '#d9a441');
          s += path('M60 330Q90 350 120 330', 'none', ' stroke="#d9a441" stroke-width="5"') + path('M400 330Q430 350 460 330', 'none', ' stroke="#d9a441" stroke-width="5"');
          // fauteuil à oreilles en velours vert : dossier capitonné, accoudoirs roulés, coussin d'assise, pieds tournés
          const V = '#2f6b47', Vd = '#24553a', Vl = '#3f8058', Vx = '#1c4530';
          s += ell(250, 804, 175, 13, 'rgba(0,0,0,.38)');
          s += [118, 162, 338, 382].map((x) => path(`M${x - 7} 784H${x + 7}L${x + 4} 800Q${x} 806 ${x - 4} 800Z`, '#4a2a18')).join('');
          // dossier (oreilles arrondies en haut)
          s += path('M138 700V598Q138 560 172 556Q200 552 206 572Q250 548 294 572Q300 552 328 556Q362 560 362 598V700Z', V);
          s += path('M154 696V604Q154 576 178 572Q200 570 206 590Q250 566 294 590Q300 570 322 572Q346 576 346 604V696Z', Vl, ' opacity=".55"');
          for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - (k % 2); j++) { const x = 190 + j * 40 + (k % 2) * 20, y = 610 + k * 30; s += circ(x, y, 3.2, Vx) + line(`M${x} ${y}l-14 -12M${x} ${y}l14 -12`, Vd, 1.5, ' opacity=".7"'); }
          // coussin d'assise
          s += rect(150, 690, 200, 44, Vd, ' rx="14"') + rect(152, 686, 196, 30, Vl, ' rx="14"') + line('M166 700Q250 692 334 700', '#5a9a70', 2, ' opacity=".6"');
          // accoudoirs roulés
          for (const [x, d] of [[96, 1], [334, -1]]) { s += rect(x, 660, 70, 122, V, ' rx="10"') + ell(x + 35, 664, 38, 20, Vl) + ell(x + 35, 664, 24, 12, V) + ell(x + 35, 664, 10, 5, Vx, ' opacity=".6"') + rect(x + (d > 0 ? 58 : 0), 676, 12, 104, Vd, ' opacity=".7"'); }
          // devant (jupe) et passepoil doré
          s += rect(150, 730, 200, 54, Vd, ' rx="6"') + line('M150 736H350', '#d9a441', 2.5, ' opacity=".8"') + line('M96 780H404', '#d9a441', 2, ' opacity=".6"');
          // coussin écossais posé de biais contre le dossier
          s += `<g transform="rotate(-10 205 650)">` + rect(165, 615, 80, 72, '#b8312b', ' rx="16"');
          for (let k = 1; k < 4; k++) s += line(`M${165 + k * 20} 619V683`, '#1f4a32', 4, ' opacity=".55"') + line(`M169 ${615 + k * 18}H241`, '#1f4a32', 4, ' opacity=".5"');
          for (let k = 1; k < 4; k++) s += line(`M${175 + k * 20} 619V683`, '#f2d27a', 1.2, ' opacity=".6"');
          s += circ(205, 651, 4, '#7a1c18') + '</g>';
          // plaid crème et rouge drapé sur l'accoudoir droit, avec des plis et des franges
          s += path('M318 648Q352 636 392 650Q404 700 396 770L372 772Q366 716 352 690Q334 700 318 712Z', '#efe3cf');
          s += path('M352 690Q366 716 372 772L396 770Q404 700 392 650Q380 660 372 680Q362 684 352 690Z', '#d8c9b0');
          s += line('M330 654Q356 646 388 656', '#c0392b', 5) + line('M326 676Q348 666 392 676', '#c0392b', 5) + line('M378 700V768M392 700V766', '#c0392b', 4, ' opacity=".9"') + line('M340 690Q356 694 364 740', '#c9b89a', 2, ' opacity=".8"');
          for (let k = 0; k < 8; k++) s += line(`M${373 + k * 3} 771v10`, '#e8dcc6', 1.6);
          // table et tasse
          s += rect(430, 700, 80, 10, '#5a3420', ' rx="3"') + rect(464, 708, 12, 92, '#4a2a18') + rect(444, 796, 52, 8, '#4a2a18', ' rx="3"');
          s += rect(452, 666, 34, 34, '#f2ece2', ' rx="5"') + path('M486 674Q500 676 498 688Q496 698 486 696', 'none', ' stroke="#f2ece2" stroke-width="5"') + ell(469, 667, 16, 4, '#6b3a1e') + rect(452, 680, 34, 6, '#c0392b');
          // guirlande lumineuse autour de la fenêtre
          s += path('M96 136Q180 160 260 136T424 136', 'none', ' stroke="#1f3a24" stroke-width="3"');
          return s;
        }),
        ...smoke(t, 'mug', 469, 650, 5, '#ffffff'),
        ...t.n('wl', 9, (r, i) => { const x = 104 + i * 39, y = 136 + Math.sin((i / 8) * Math.PI * 2) * 6 + 10; return t.el('wl' + i, { position: 'absolute', left: em(x - 6), top: em(y - 4), width: em(12), height: em(14), borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: bulbs[i % bulbs.length], boxShadow: `0 0 ${em(14)} ${bulbs[i % bulbs.length]}`, '--o0': 0.35, animation: `fhs-tw ${N(rr(r, 1.4, 2.8))}s ease-in-out ${N(-r() * 3)}s infinite` }); }),
        // ---- la cheminée
        t.art('chimney', (p) => {
          const r = t.r('ch');
          let s = ell(800, 846, 300, 16, 'rgba(0,0,0,.35)');
          // manteau et montants en pierre
          s += `<defs>${lg(p + 'st', [[0, '#c9b69a'], [1, '#9c8a72']])}</defs>` + rect(540, 470, 520, 360, `url(#${p}st)`);
          for (let y = 470; y < 830; y += 40) { const off = (y / 40) % 2 ? 0 : 45; for (let x = 540 - off; x < 1060; x += 90) s += rect(Math.max(540, x + 2), y + 2, Math.min(86, 1060 - Math.max(540, x + 2)), 36, pick(r, ['#c4b096', '#b8a488', '#cdbba0', '#b0997c']), ' rx="5"'); }
          // ouverture et foyer
          const arch = 'M640 830V640Q640 560 800 560Q960 560 960 640V830Z';
          s += path(arch, '#1a0c08') + `<defs>${rg(p + 'in', [[0, '#ff8a2a', 0.55], [0.45, '#a8320c', 0.35], [1, '#1a0c08', 0]], 0.5, 0.95, 0.7)}<clipPath id="${p}ac"><path d="${arch}"/></clipPath></defs><g clip-path="url(#${p}ac)">`;
          for (let y = 570; y < 830; y += 26) for (let x = 630 + ((y / 26) % 2) * 22; x < 970; x += 44) s += rect(x, y, 40, 22, '#3a160c', ' rx="3" opacity=".7"');
          s += rect(640, 560, 320, 270, `url(#${p}in)`) + '</g>';
          s += path('M640 830V640Q640 560 800 560Q960 560 960 640V830', 'none', ' stroke="#7a6a56" stroke-width="10"');
          // âtre et pare-feu
          s += rect(560, 826, 480, 26, '#8a7a68', ' rx="4"') + rect(560, 826, 480, 6, '#a8977f');
          // tablette du manteau
          s += rect(500, 448, 600, 30, '#5a3420', ' rx="6"') + rect(500, 448, 600, 8, '#7a4a2c', ' rx="4"') + rect(520, 476, 560, 10, '#3e2414');
          // bûches et braises (sous les flammes)
          s += ell(800, 800, 150, 20, '#2a1208') + `<defs>${rg(p + 'em', [[0, '#ffcf5a'], [0.5, '#ff6a1f'], [1, '#8a1a08', 0]])}</defs>` + ell(800, 792, 150, 22, `url(#${p}em)`);
          s += path('M690 800L900 768L912 790L702 822Z', '#5a3018') + ell(906, 779, 9, 12, '#c98a5a') + ell(906, 779, 4, 6, '#8a5030');
          s += path('M700 772L900 806L890 826L690 792Z', '#6b3a1e') + ell(694, 782, 9, 12, '#d39a64') + ell(694, 782, 4, 6, '#8a5030');
          return s;
        }),
        // braises qui rougeoient
        t.el('embers', { position: 'absolute', left: em(FX - 150), top: em(FB - 26), width: em(300), height: em(46), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,200,90,.95), rgba(255,90,30,.6) 60%, rgba(160,30,8,0))', '--s': 1.08, '--o0': 0.65, animation: 'fhs-pulse 1.7s ease-in-out infinite' }),
        // les flammes, en couches (rouge au fond, jaune pâle devant), chacune à son rythme
        ...flames.map(([dx, w, h, c1, c2, c3, d, dl], i) => t.el('fl' + i, t.img(flame(c1, c2, c3), { left: em(FX + dx - w / 2), top: em(FB - h), width: em(w), height: em(h), transformOrigin: '50% 100%', mixBlendMode: 'screen', animation: `fhs-flame ${d}s ease-in-out ${dl}s infinite` }))),
        t.still(flames.map(([dx, w, h, c1, c2, c3]) => `<image href="${flame(c1, c2, c3).slice(5, -2)}" x="${FX + dx - w / 2}" y="${FB - h}" width="${w}" height="${h}"/>`).join('')),
        // étincelles qui montent
        ...drift(t, 'sp', t.n('sp', 14, (r) => ({ x: FX + rr(r, -90, 90), y: FB - 60, w: rr(r, 3, 6), y1: -rr(r, 170, 240), x1: rr(r, -50, 50), dur: rr(r, 1.6, 3), dl: -r() * 3, fade: true, op: 1, sw: rr(r, 1, 3), swd: rr(r, 0.6, 1.2), bg: 'radial-gradient(circle, #fff3b0, #ff8a2a 60%, rgba(255,90,30,0))', round: '50%' }))),
        // ---- décorations du manteau : guirlande, chaussettes, boule à neige, biscuits
        t.art('mantel', (p) => {
          const r = t.r('mt');
          let s = '';
          // objets posés sur la tablette
          s += ell(580, 448, 26, 5, 'rgba(0,0,0,.3)') + rect(560, 432, 40, 16, '#7a4a2c', ' rx="3"') + circ(580, 410, 28, '#cfe6f5', ' opacity=".85"') + path('M556 420Q580 404 604 420V432H556Z', '#ffffff') + pine(580, 426, 26, '#2f6b3a', { snow: '#ffffff', tiers: 2 }) + circ(570, 396, 8, '#ffffff', ' opacity=".7"');
          s += ell(1000, 448, 40, 6, '#e9e2d4') + ell(1000, 446, 36, 5, '#f6f1e6') + [-18, 0, 18].map((d) => circ(1000 + d, 440, 9, '#c58a4a') + circ(1000 + d - 2, 438, 2, '#6b3a1e') + circ(1000 + d + 3, 442, 1.6, '#6b3a1e')).join('') + rect(1036, 410, 22, 38, '#f4f4f0', ' rx="4" opacity=".9"') + rect(1038, 420, 18, 26, '#ffffff');
          s += [[690, '#c0392b'], [740, '#2f7a4a'], [860, '#d9a441'], [910, '#c0392b']].map(([x, c]) => path(`M${x - 12} 448Q${x} 410 ${x + 12} 448Z`, '#6b4a2a') + circ(x, 430, 7, c)).join('');
          // guirlande de sapin en festons sous la tablette
          for (let k = 0; k < 6; k++) { const x0 = 500 + k * 100; for (let j = 0; j <= 12; j++) { const u = j / 12, x = x0 + u * 100, y = 482 + Math.sin(u * Math.PI) * 30; s += circ(x, y, rr(r, 9, 13), pick(r, ['#1f5a32', '#2a6e3e', '#18492a', '#357a48'])); } }
          for (let k = 0; k < 6; k++) { const x = 550 + k * 100; s += circ(x, 518, 9, pick(r, ['#c0392b', '#d9a441', '#c0392b'])) + circ(x - 3, 515, 3, '#ffffff', ' opacity=".6"'); }
          for (let k = 0; k <= 6; k++) { const x = 500 + k * 100; s += path(`M${x} 478l-14 -10l0 20zM${x} 478l14 -10l0 20z`, '#c0392b') + circ(x, 478, 5, '#e05a4a'); }
          return s;
        }),
        ...t.n('ml', 24, (r, i) => { const k = Math.floor(i / 4), u = (i % 4 + 0.5) / 4, x = 500 + k * 100 + u * 100, y = 482 + Math.sin(u * Math.PI) * 30, c = bulbs[i % bulbs.length]; return t.el('ml' + i, { position: 'absolute', left: em(x - 5), top: em(y - 2), width: em(10), height: em(12), borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: c, boxShadow: `0 0 ${em(12)} ${c}`, '--o0': 0.3, animation: `fhs-tw ${N(rr(r, 1.2, 2.6))}s ease-in-out ${N(-r() * 3)}s infinite` }); }),
        // chaussettes qui se balancent
        ...[[575, '#c0392b', '#ffffff', '#2f7a4a'], [700, '#2f7a4a', '#ffffff', '#c0392b'], [900, '#d9a441', '#ffffff', '#c0392b'], [1025, '#c0392b', '#f4e2c4', '#ffffff']].map(([x, c, cuff, dot], i) => t.el('so' + i, t.img(cached('fp|sock|' + c + cuff, () => svg('0 0 80 140', path('M14 20H56V88Q56 104 70 112Q80 120 74 132Q66 142 48 138L22 128Q8 122 10 104Z', c) + path('M10 104Q8 122 22 128L48 138Q66 142 74 132', 'none', ` stroke="${dot}" stroke-width="5" opacity=".7"`) + [[26, 50], [42, 70], [28, 88], [44, 40]].map(([a, b]) => circ(a, b, 4, dot, ' opacity=".8"')).join('') + rect(6, 4, 58, 26, cuff, ' rx="8"') + line('M35 4V-6', '#8a6a4a', 3))), { left: em(x - 30), top: em(484), width: em(60), height: em(105), transformOrigin: '50% 0', '--a': (1.5 + i * 0.4) + 'deg', animation: `fhs-rock ${N(3.4 + i * 0.5)}s ease-in-out ${-i}s infinite` }))),
        t.still([[575, '#c0392b'], [700, '#2f7a4a'], [900, '#d9a441'], [1025, '#c0392b']].map(([x, c]) => `<rect x="${x - 22}" y="490" width="32" height="70" fill="${c}"/><rect x="${x - 26}" y="486" width="44" height="18" rx="6" fill="#ffffff"/>`).join('')),
        // ---- le sapin et les cadeaux
        t.art('tree', (p) => {
          const r = t.r('tree'), tx = 1340, tb = 820, th = 560;
          let s = glow(p + 'tg', tx, tb - th * 0.45, 330, '#ffcf6e', 0.18) + ell(tx, tb + 14, 210, 18, 'rgba(0,0,0,.35)') + rect(tx - 18, tb - 46, 36, 50, '#5b3a22');
          s += path(`M${tx - 70} ${tb + 10}L${tx + 70} ${tb + 10}L${tx + 56} ${tb - 30}L${tx - 56} ${tb - 30}Z`, '#b0392b') + rect(tx - 72, tb - 34, 144, 10, '#d9a441');
          for (let i = 0; i < 7; i++) { const top = tb - th + i * th * 0.12, bot = tb - 50 - (6 - i) * th * 0.1, hw = th * 0.36 * (0.28 + 0.72 * (i + 1) / 7); s += path(`M${tx} ${N(top)}L${N(tx + hw)} ${N(bot)}Q${N(tx + hw * 0.5)} ${N(bot - 16)} ${tx} ${N(bot - 6)}Q${N(tx - hw * 0.5)} ${N(bot - 16)} ${N(tx - hw)} ${N(bot)}Z`, i % 2 ? '#1f5a36' : '#246a3e') + path(`M${tx} ${N(top)}L${N(tx + hw)} ${N(bot)}Q${N(tx + hw * 0.5)} ${N(bot - 16)} ${tx} ${N(bot - 6)}Z`, '#000000', ' opacity=".12"'); }
          for (let i = 0; i < 5; i++) { const y0 = tb - th * (0.8 - i * 0.15), w0 = th * 0.36 * (0.32 + i * 0.15); s += line(`M${N(tx - w0 * 0.8)} ${N(y0)}Q${tx} ${N(y0 + 44)} ${N(tx + w0 * 0.85)} ${N(y0 + 16)}`, '#f2c453', 4, ' opacity=".9"'); }
          const orn = ['#e63946', '#ffd166', '#4ea8ff', '#f4f1ea', '#c77dff', '#e8761c'];
          for (let i = 0; i < 34; i++) { const f = rr(r, 0.1, 0.95), y = tb - 50 - (th - 70) * (1 - f), hw = th * 0.36 * f * 0.8, x = tx + rr(r, -hw, hw), c = pick(r, orn), R = rr(r, 7, 12); s += line(`M${N(x)} ${N(y - R - 6)}V${N(y - R)}`, '#d9a441', 1.4) + circ(x, y, R, c) + circ(x - R * 0.35, y - R * 0.35, R * 0.3, '#ffffff', ' opacity=".55"'); }
          // cadeaux
          [[1180, 60, 60, '#c0392b', '#f2c453'], [1236, 70, 44, '#2f7a4a', '#f4f1ea'], [1420, 64, 70, '#4ea8ff', '#ffffff'], [1484, 54, 46, '#c77dff', '#ffd166'], [1530, 40, 34, '#e63946', '#ffffff']].forEach(([x, w, h, c, rb]) => { const y = 856 - h; s += rect(x, y, w, h, c, ' rx="3"') + rect(x + w / 2 - 5, y, 10, h, rb) + rect(x, y + h * 0.3, w, 8, rb) + path(`M${x + w / 2} ${y}q-18 -16 -20 -2q6 8 20 2q14 6 20 -2q-2 -14 -20 2Z`, rb); });
          return s;
        }),
        ...t.n('tl', 26, (r, i) => { const tx = 1340, tb = 820, th = 560, f = rr(r, 0.12, 0.95), y = tb - 50 - (th - 70) * (1 - f), hw = th * 0.36 * f * 0.78, c = pick(r, bulbs); return t.el('tl' + i, { position: 'absolute', left: em(tx + rr(r, -hw, hw) - 5), top: em(y - 5), width: em(10), height: em(10), borderRadius: '50%', background: c, boxShadow: `0 0 ${em(14)} ${c}`, '--o0': 0.25, animation: `fhs-tw ${N(rr(r, 1, 2.6))}s ease-in-out ${N(-r() * 3)}s infinite` }); }),
        t.el('top', t.img(spr('flake', '#ffe39a'), { left: em(1340 - 34), top: em(820 - 560 - 40), width: em(68), height: em(68), '--s': 1.15, '--o0': 0.8, animation: 'fhs-pulse 2.6s ease-in-out infinite' })),
        t.el('topg', { position: 'absolute', left: em(1340 - 60), top: em(820 - 560 - 66), width: em(120), height: em(120), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,220,130,.7), rgba(255,220,130,0))', '--s': 1.25, '--o0': 0.5, animation: 'fhs-pulse 2.6s ease-in-out infinite' }),
        t.still(`<image href="${spr('flake', '#ffe39a').slice(5, -2)}" x="${1340 - 34}" y="${820 - 600}" width="68" height="68"/>`),
        // ---- chat endormi sur le tapis, qui respire
        t.el('cat', t.img(cached('fp|cat', () => svg('0 0 200 110', ell(100, 100, 92, 9, 'rgba(0,0,0,.3)') + path('M30 96Q20 50 70 40Q120 30 160 52Q190 70 176 96Z', '#d98a3a') + path('M60 52Q66 70 58 90M86 44Q94 66 86 92M114 44Q120 66 114 92M140 52Q144 70 140 92', 'none', ' stroke="#b8692a" stroke-width="6" stroke-linecap="round"') + path('M176 96Q196 88 192 72Q188 60 174 66', 'none', ' stroke="#d98a3a" stroke-width="12" stroke-linecap="round"') + path('M176 96Q196 88 192 72', 'none', ' stroke="#b8692a" stroke-width="4" stroke-linecap="round" opacity=".7"') + circ(42, 74, 26, '#e19a4a') + path('M22 58L24 34L40 50Z', '#e19a4a') + path('M46 48L60 30L64 54Z', '#e19a4a') + path('M26 54L27 40L36 50Z', '#f2b8a0') + path('M50 48L58 38L60 52Z', '#f2b8a0') + path('M28 76Q33 80 38 76M48 74Q53 78 58 74', 'none', ' stroke="#4a2a18" stroke-width="2.2" stroke-linecap="round"') + circ(43, 84, 2.6, '#c06a6a') + path('M20 84L6 82M20 88L6 90M66 82L80 80M66 86L80 88', 'none', ' stroke="#ffffff" stroke-width="1.2" opacity=".8"'))), { left: em(860), top: em(790), width: em(150), height: em(82), transformOrigin: '50% 100%', '--s': 1.035, '--o0': 1, animation: 'fhs-pulse 3.4s ease-in-out infinite' })),
        t.still(`<image href="${cached('fp|cat', () => '').slice(5, -2)}" x="860" y="790" width="150" height="82"/>`),
        ...drift(t, 'zz', [0, 1].map((i) => ({ x: 900, y: 770, w: 22, h: 22, x1: 26, y1: -60, dur: 4, dl: -i * 2, fade: true, op: 0.8, img: cached('fp|z', () => svg('0 0 20 20', `<text x="10" y="16" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="16" fill="#ffe9c7">z</text>`)) }))),
        // ---- lumière du feu qui vacille sur toute la pièce, et ombre chaude dans les coins
        t.el('glow', { position: 'absolute', left: em(FX - 700), top: em(FB - 640), width: em(1400), height: em(900), borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,150,60,.32), rgba(255,120,40,.12) 55%, rgba(255,100,30,0))', mixBlendMode: 'screen', animation: 'fhs-glowf 2.3s ease-in-out infinite' }),
        t.el('vig', { position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 75%, rgba(0,0,0,0) 55%, rgba(20,6,4,.55))' }),
      ];
    },
  });

  // ---------- fin des décors ----------

  // rendu React d'un décor, cadré « cover » et ancré en bas (mis en cache : même arbre tant que rien ne change)
  const RENDERED = new Map();
  // ---------------- LONDRES : Big Ben doré au crépuscule, grande roue qui tourne, pont de Westminster, bus rouge, crachin ----------------
  Object.assign(SP, {
    // drapeau britannique (construction officielle : diagonales rouges décalées)
    ukflag: () => svg('0 0 60 30', '<defs><clipPath id="u"><rect width="60" height="30"/></clipPath><clipPath id="t"><path d="M30 15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath></defs><g clip-path="url(#u)">'
      + rect(0, 0, 60, 30, '#012169') + path('M0 0L60 30M60 0L0 30', 'none', ' stroke="#ffffff" stroke-width="6"') + path('M0 0L60 30M60 0L0 30', 'none', ' stroke="#c8102e" stroke-width="4" clip-path="url(#t)"')
      + path('M30 0V30M0 15H60', 'none', ' stroke="#ffffff" stroke-width="10"') + path('M30 0V30M0 15H60', 'none', ' stroke="#c8102e" stroke-width="6"') + '</g>'),
    // bus rouge à impériale (l'avant est à droite)
    bus: () => svg('0 0 120 64', `<defs>${lg('b', [[0, '#e8443a'], [0.55, '#cf2a26'], [1, '#a81d1d']])}</defs>`
      + path('M4 12Q4 4 12 4L108 4Q118 4 118 13L118 54L4 54Z', 'url(#b)') + rect(8, 5, 98, 1.6, '#ff8a7a', ' opacity=".7"')
      + [0, 1, 2, 3, 4, 5].map((i) => rect(10 + i * 16, 10, 13, 13, '#ffe3a3', ' rx="1.5"')).join('') + rect(105, 9, 11, 7, '#1a1a1a') + rect(106.5, 11, 8, 2.5, '#ffd34d')
      + rect(4, 27, 114, 3.2, '#f1e1bf')
      + [0, 1, 2, 3, 4].map((i) => rect(22 + i * 16, 33, 13, 11, '#ffe3a3', ' rx="1.5"')).join('') + rect(102, 32, 9, 20, '#3a1a1a') + rect(103, 33, 7, 11, '#ffdca0', ' opacity=".55"') + rect(112, 33, 5, 11, '#ffeec8', ' opacity=".8"')
      + rect(4, 47, 114, 7, '#8f1717') + circ(115.5, 50, 2.4, '#fff6d6') + circ(6, 50, 2, '#ff3b3b')
      + [28, 94].map((x) => circ(x, 56, 7.5, '#141414') + circ(x, 56, 2.6, '#7a7a7a')).join('')),
    // taxi noir (l'avant est à gauche)
    cab: () => svg('0 0 80 42', `<defs>${rg('g', [[0, '#ffcc33', 0.9], [1, '#ffcc33', 0]])}</defs>` + ell(41, 4, 10, 5, 'url(#g)')
      + path('M5 31Q4 19 14 17L22 9Q26 5 34 5L54 5Q62 5 66 11L72 17Q78 19 77 31L77 35L5 35Z', '#18181f') + line('M15 17L23 9Q27 6 34 6L54 6Q61 6 65 11L71 17', '#3c3c4a', 1.2)
      + path('M24 16L33 8.5L43 8.5L43 16Z', '#ffd98a', ' opacity=".42"') + path('M47 8.5L55 8.5Q60 9.5 63 16L47 16Z', '#ffd98a', ' opacity=".42"')
      + rect(36, 1.5, 10, 4, '#ffcc33', ' rx="1"') + circ(6, 27, 2.4, '#fff6d0') + circ(76, 27, 2, '#ff4040')
      + [20, 62].map((x) => circ(x, 36, 6, '#0b0b0f') + circ(x, 36, 2.1, '#8a8a8a')).join('')),
    // grande roue : jante double en treillis, câbles, capsules éclairées (tourne d'un bloc)
    eye: () => {
      let s = `<defs>${rg('c', [[0, '#ffffff'], [0.55, '#cfe6ff'], [1, '#8fb6ea']], 0.4, 0.35, 0.7)}</defs>`;
      s += circ(0, 0, 220, 'none', ' stroke="#b9cdff" stroke-width="12" opacity=".12"');
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; s += line(`M${N(Math.cos(a) * 16)} ${N(Math.sin(a) * 16)}L${N(Math.cos(a) * 205)} ${N(Math.sin(a) * 205)}`, '#d3defa', 0.7, ' opacity=".55"'); }
      let z = ''; for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2, rr2 = k % 2 ? 219 : 206; z += (k ? 'L' : 'M') + N(Math.cos(a) * rr2) + ' ' + N(Math.sin(a) * rr2); }
      s += line(z, '#e6eeff', 1.1, ' opacity=".85"') + circ(0, 0, 206, 'none', ' stroke="#eef3ff" stroke-width="2"') + circ(0, 0, 220, 'none', ' stroke="#f4f7ff" stroke-width="3.2"');
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2 + 0.05, x = Math.cos(a) * 232, y = Math.sin(a) * 232; s += line(`M${N(Math.cos(a) * 220)} ${N(Math.sin(a) * 220)}L${N(x)} ${N(y)}`, '#e6eeff', 1.4) + ell(x, y, 8.5, 6, 'url(#c)', ` transform="rotate(${N(a * 180 / Math.PI)} ${N(x)} ${N(y)})"`); }
      s += circ(0, 0, 16, 'none', ' stroke="#f4f7ff" stroke-width="3"') + circ(0, 0, 7, '#f4f7ff');
      return svg('-250 -250 500 500', s);
    },
  });
  // Elizabeth Tower (Big Ben), éclairée comme le soir : pierre dorée, flèche sombre aux nervures dorées
  function bigBen(p, cx) {
    const L = cx - 30, R = cx + 30;
    const gold = (id, x0, x1) => `<defs>${lg(id, [[0, '#f8d88a'], [0.5, '#e2ae58'], [1, '#9c6728']], 1, 0)}</defs>`;
    let s = gold(p + 'g', 0, 1) + `<defs>${lg(p + 'r', [[0, '#4a4568'], [1, '#221f36']], 1, 0)}${rg(p + 'f', [[0, '#fffcef'], [0.7, '#ffefc4'], [1, '#f0cd85']])}</defs>`;
    // fût
    s += rect(L, 300, 60, 440, `url(#${p}g)`);
    for (let x = L + 4; x < R - 2; x += 7) s += rect(x, 305, 1.5, 430, 'rgba(110,65,20,.32)');
    [360, 440, 520, 600, 680].forEach((y) => { s += rect(L - 2, y, 64, 3.5, '#fbe3a4') + rect(L - 2, y + 3.5, 64, 2, 'rgba(110,65,20,.4)'); });
    [384, 464, 544, 624].forEach((y) => [-14, 0, 14].forEach((dx) => { s += rect(cx + dx - 3, y, 6, 18, '#5b3a14') + circ(cx + dx, y, 3, '#5b3a14'); }));
    s += rect(L, 300, 3, 440, '#fff2c8', ' opacity=".5"') + rect(R - 6, 300, 6, 440, 'rgba(80,45,10,.35)');
    // étage de l'horloge
    s += rect(cx - 38, 200, 76, 6, '#fbe3a4') + rect(cx - 38, 205, 76, 95, `url(#${p}g)`) + rect(cx - 38, 205, 3, 95, '#fff2c8', ' opacity=".5"');
    s += rect(cx - 33, 221, 66, 66, '#b9803a') + rect(cx - 31, 223, 62, 62, '#f2cf86') + [[-29, -29], [29, -29], [-29, 29], [29, 29]].map(([a, b]) => circ(cx + a, 254 + b, 3.2, '#8a5a20')).join('');
    s += glow(p + 'fg', cx, 254, 80, '#ffe08a', 0.55) + circ(cx, 254, 27, `url(#${p}f)`) + circ(cx, 254, 27, 'none', ' stroke="#3b2410" stroke-width="2.4"') + circ(cx, 254, 22.5, 'none', ' stroke="#7a5524" stroke-width=".8"');
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; s += line(`M${N(cx + Math.cos(a) * 23.5)} ${N(254 + Math.sin(a) * 23.5)}L${N(cx + Math.cos(a) * 26.3)} ${N(254 + Math.sin(a) * 26.3)}`, '#3b2410', k % 3 ? 1.1 : 2); }
    s += rect(cx - 30, 291, 60, 5, '#c48a3a');
    s += [cx - 40, cx + 40].map((x) => path(`M${x - 4} 206L${x} 184L${x + 4} 206Z`, '#f2cf86')).join('');
    // beffroi : trois arcades, les cloches à peine éclairées
    s += rect(cx - 34, 146, 68, 6, '#fbe3a4') + rect(L, 151, 60, 50, `url(#${p}g)`);
    [-15, 0, 15].forEach((dx) => { s += path(`M${cx + dx - 5.5} 197V166Q${cx + dx} 156 ${cx + dx + 5.5} 166V197Z`, '#3a2614') + path(`M${cx + dx - 5.5} 197V176Q${cx + dx} 170 ${cx + dx + 5.5} 176V197Z`, '#ffcf7a', ' opacity=".28"'); });
    s += [L - 1, R + 1].map((x) => path(`M${x - 3.5} 148L${x} 126L${x + 3.5} 148Z`, '#f2cf86')).join('');
    // flèche : toit d'ardoise, nervures dorées, lanterne, croix
    s += path(`M${L - 2} 146L${R + 2} 146L${cx + 20} 98L${cx - 20} 98Z`, `url(#${p}r)`);
    for (let i = 0; i <= 4; i++) s += line(`M${N(L - 2 + i * 16)} 146L${N(cx - 20 + i * 10)} 98`, '#e8b860', 1.2, ' opacity=".9"');
    [cx - 12, cx + 4].forEach((x) => { s += rect(x, 118, 8, 10, '#e8b860') + rect(x + 2, 120, 4, 7, '#3a2614'); });
    s += rect(cx - 18, 84, 36, 14, '#d9a34f') + [cx - 12, cx - 3, cx + 6].map((x) => rect(x, 87, 5, 9, '#3a2614')).join('');
    s += path(`M${cx - 18} 84L${cx + 18} 84L${cx + 3} 50L${cx - 3} 50Z`, `url(#${p}r)`) + line(`M${cx - 10} 84L${cx - 1.5} 52M${cx + 10} 84L${cx + 1.5} 52`, '#e8b860', 1);
    s += line(`M${cx} 51V27M${cx - 5} 35H${cx + 5}`, '#f2c766', 2.2) + circ(cx, 42, 3, '#f2c766');
    return s;
  }
  // palais de Westminster (façade dorée à pinacles) et Victoria Tower au bout, avec son mât
  function westminster(r, p) {
    let s = `<defs>${lg(p + 'v', [[0, '#d9a85a'], [0.6, '#b8863f'], [1, '#7f5726']], 1, 0)}${lg(p + 'm', [[0, '#e6b766'], [1, '#a8762f']], 0, 1)}</defs>`;
    // Victoria Tower
    s += rect(-4, 360, 122, 380, `url(#${p}v)`) + rect(-8, 352, 130, 9, '#e9c27a');
    for (let x = 2; x < 116; x += 11) s += rect(x, 372, 1.6, 360, 'rgba(90,55,20,.32)');
    [[420, 470], [520, 570], [620, 660]].forEach(([y0, y1]) => [12, 42, 72, 102].forEach((x) => { s += path(`M${x} ${y1}V${y0 + 8}Q${x + 5} ${y0} ${x + 10} ${y0 + 8}V${y1}Z`, '#5b3a14'); }));
    [-4, 112].forEach((x) => { s += rect(x - 2, 316, 12, 40, '#d4a356') + path(`M${x - 3} 318L${x + 4} 290L${x + 11} 318Z`, '#e9c27a'); });
    [38, 70].forEach((x) => { s += path(`M${x - 3} 354L${x + 2} 332L${x + 7} 354Z`, '#e9c27a'); });
    s += line('M56 352V262', '#2a2238', 2.4) + circ(56, 261, 2.6, '#e8b860');
    // tour centrale (plus loin)
    s += rect(176, 520, 26, 80, '#a77a3c') + path('M174 522L189 466L204 522Z', '#6e5434') + line('M189 466V452', '#c49a52', 1.6);
    // façade
    s += rect(88, 600, 214, 140, `url(#${p}m)`) + rect(88, 588, 214, 13, '#3d3654');
    for (let x = 92; x < 300; x += 18) {
      s += rect(x, 600, 3, 140, '#f5d08a', ' opacity=".55"') + path(`M${x - 2} 590L${x + 1.5} 566L${x + 5} 590Z`, '#e9c27a');
      [[612, 636], [652, 676]].forEach(([y0, y1]) => { const lit = r() < 0.55; s += path(`M${x + 6} ${y1}V${y0 + 5}Q${x + 10} ${y0} ${x + 14} ${y0 + 5}V${y1}Z`, lit ? '#ffe2a0' : '#5b3a14', lit ? ' opacity=".9"' : ''); });
    }
    s += rect(88, 644, 214, 3, '#f8dc9c') + rect(88, 688, 214, 3, '#f8dc9c');
    return s;
  }
  // silhouettes au loin dans la brume : Saint-Paul, le « Gherkin », The Shard et des immeubles bas
  function farCity(r, p, c) {
    let s = skyline(r, { x0: 380, x1: 1180, y: 706, minW: 30, maxW: 70, minH: 18, maxH: 70, fill: c, win: ['#ffd98a', '#ffe9b8'], winP: 0.1, winW: 3, winH: 4, gapX: 7, gapY: 8 });
    // cathédrale Saint-Paul
    s += rect(560, 664, 90, 44, c) + rect(578, 640, 54, 26, c) + path('M574 644Q574 604 605 600Q636 604 636 644Z', c) + rect(601, 584, 8, 18, c) + circ(605, 581, 3.5, c) + line('M605 578V568M601 572H609', c, 1.6);
    s += rect(548, 652, 12, 56, c) + path('M546 654L554 636L562 654Z', c) + rect(650, 652, 12, 56, c) + path('M648 654L656 636L664 654Z', c);
    // le « Gherkin »
    s += path('M905 708L905 650Q905 596 928 572Q951 596 951 650L951 708Z', c);
    for (let i = 0; i < 6; i++) s += line(`M${908 + i * 7} 704Q${910 + i * 5} 620 928 576`, '#ffffff', 0.6, ' opacity=".12"');
    // The Shard, sa pointe éclairée
    s += path('M1012 708L1043 470L1050 462L1056 480L1086 708Z', c) + path('M1043 470L1050 462L1056 480L1049 500Z', '#ffe7b8', ' opacity=".55"');
    for (let i = 0; i < 18; i++) s += rect(rr(r, 1030, 1066), rr(r, 520, 700), 2, 3, '#ffe2a0', ` opacity="${N(rr(r, 0.3, 0.8))}"`);
    return s;
  }

  def('london', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, eye = spr('eye'), HX = 1340, HY = 470;
      // aiguilles de Big Ben : démarrées à l'heure qu'il est quand elles apparaissent à l'écran
      const atNow = (period) => (n) => { if (!n) return; const d = new Date(), sec = (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; n.style.animationDelay = N(-(sec % period)) + 's'; };
      const hand = (k, len, wid, period) => (t.preview ? null : E('div', { key: k, ref: atNow(period), style: { position: 'absolute', left: em(330 - 27), top: em(254 - 27), width: em(54), height: em(54), animation: `fhs-spin ${period}s linear infinite` } },
        E('div', { style: { position: 'absolute', left: '50%', bottom: '50%', width: em(wid), height: em(len), marginLeft: em(-wid / 2), marginBottom: em(-2), background: '#2b1a0a', borderRadius: em(wid) } })));
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.45, o.bg1], [0.77, o.bg3]]) + starsSvg(t.r('st'), 60, { y1: 300, max: 1.6 })
          + glow(p + 'h', 980, 720, 640, o.bg3, 0.3) + moonSvg(p + 'm', 470, 168, 27, '#fff8e6', '#e9d6b0', 0.35)),
        ...clouds(t, 'cl', [
          { x: -260, y: 70, k: 1.15, dx: 2000, dur: 150, dl: -40, c: '#6c6191', s: '#e8a487', h: '#8a7fb0', op: 0.6 },
          { x: -260, y: 210, k: 0.8, dx: 2000, dur: 115, dl: -85, c: '#6c6191', s: '#e8a487', h: '#8a7fb0', op: 0.5 },
          { x: -260, y: 20, k: 0.7, dx: 2000, dur: 170, dl: -130, c: '#5d5385', s: '#c98d8f', h: '#7c71a4', op: 0.5 }]),
        t.art('city', (p) => {
          const r = t.r('lo');
          let s = farCity(r, p, '#4f4778');
          s += `<defs>${lg(p + 'fh', [[0, o.bg3, 0], [1, o.bg3, 0.35]])}</defs>` + rect(360, 600, 840, 110, `url(#${p}fh)`);
          // pieds de la grande roue (fixes) et haubans
          s += glow(p + 'eg', HX, HY, 300, '#a9c4ff', 0.18);
          s += line(`M${HX} ${HY}L1475 712M${HX} ${HY}L1505 712M${HX} ${HY}L1535 712`, '#c9d6f2', 0.9, ' opacity=".6"');
          s += path(`M${HX - 5} ${HY}L1206 712L1222 712L${HX + 5} ${HY + 4}Z`, '#d6e0f6') + path(`M${HX - 3} ${HY + 2}L1240 712L1252 712L${HX + 4} ${HY + 6}Z`, '#b3c2e2');
          // Westminster et Big Ben, éclairés par en dessous
          s += glow(p + 'fl', 220, 720, 420, '#ffc46b', 0.28) + westminster(r, p) + bigBen(p + 'b', 330);
          return s;
        }),
        t.el('eye', t.img(eye, { left: em(HX - 250), top: em(HY - 250), width: em(500), height: em(500), animation: 'fhs-spin 160s linear infinite' })),
        t.still(`<image href="${eye.slice(5, -2)}" x="${HX - 250}" y="${HY - 250}" width="500" height="500"/>`),
        t.el('hub', { position: 'absolute', left: em(HX - 9), top: em(HY - 9), width: em(18), height: em(18), borderRadius: '50%', background: '#f4f7ff', boxShadow: `0 0 ${em(14)} rgba(190,215,255,.8)` }),
        hand('hh', 15, 3.2, 43200), hand('mh', 22, 2, 3600),
        t.still(line('M330 254L341 246M330 254L330 233', '#2b1a0a', 2.4)),
        // drapeau sur la Victoria Tower
        t.el('flag', { position: 'absolute', left: em(57), top: em(262), width: em(64), height: em(34), transformOrigin: '0 50%', '--a': '5deg', animation: 'fhs-rock 3.2s ease-in-out infinite' },
          E('div', { style: t.img(spr('ukflag'), { position: 'static', width: '100%', height: '100%', borderRadius: '1px 6px 6px 1px', boxShadow: '0 .3em .8em rgba(0,0,0,.3)' }) })),
        t.still(`<image href="${spr('ukflag').slice(5, -2)}" x="57" y="262" width="64" height="34"/>`),
        ...drift(t, 'gl', t.n('gl', 2, (r, i) => ({ x: -100, y: rr(r, 330, 430), w: rr(r, 44, 56), h: rr(r, 20, 25), x1: 1900, y1: rr(r, -60, 60), dur: rr(r, 30, 40), dl: -i * 17, flap: rr(r, 0.8, 1.1), wing: 'gull' }))),
        // bus rouge et taxi noir sur le pont (le parapet passe devant)
        t.el('bus', t.img(spr('bus'), { left: em(-160), top: em(658), width: em(110), height: em(58.7), '--x1': em(1920), animation: 'fhs-move 27s linear -9s infinite' })),
        t.el('cab', t.img(spr('cab'), { left: em(1640), top: em(680), width: em(70), height: em(36.75), '--x1': em(-1820), animation: 'fhs-move 19s linear -3s infinite' })),
        t.still(`<image href="${spr('bus').slice(5, -2)}" x="700" y="658" width="110" height="58.7"/>`),
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = `<defs>${lg(p + 'w', [[0, '#1a2246'], [1, '#070a18']])}</defs>` + rect(-20, 766, 1640, 140, `url(#${p}w)`);
          // reflets : Big Ben et le palais en or, la roue en bleu pâle
          for (let y = 772; y < 868; y += 6) {
            const k = 1 - (y - 772) / 110;
            s += rect(300 + rr(r, -6, 6), y, 60 * (0.6 + 0.4 * k), 2.6, '#f4c86c', ` opacity="${N(0.45 * k)}"`) + rect(90 + rr(r, -8, 8), y + 3, 200 * (0.7 + 0.3 * k), 2, '#e3ad5a', ` opacity="${N(0.2 * k)}"`);
            s += rect(1150 + rr(r, -20, 20), y + 2, rr(r, 80, 300), 1.6, '#c4d6ff', ` opacity="${N(0.16 * k)}"`);
          }
          // pont de Westminster : parapet, tablier vert, sept arches, réverbères à trois globes
          s += rect(-20, 696, 1640, 3, '#6f9f8b') + rect(-20, 699, 1640, 15, '#2c5446');
          for (let x = -16; x < 1620; x += 9) s += rect(x, 702, 4, 9, '#1b382e');
          s += rect(-20, 714, 1640, 8, '#22443a') + rect(-20, 722, 1640, 48, '#2f5e4f') + rect(-20, 722, 1640, 2, '#4f8a73');
          for (let i = 0; i < 7; i++) {
            const x0 = -20 + i * 234 + 18, x1 = x0 + 198, m = (x0 + x1) / 2;
            s += path(`M${x0} 772L${x0} 758C${x0} 738 ${x1} 738 ${x1} 758L${x1} 772Z`, '#11183a') + line(`M${x0} 758C${x0} 738 ${x1} 738 ${x1} 758`, '#5f9c84', 1.4);
            s += rect(x0 - 36, 722, 36, 50, '#655a6e') + path(`M${x0 - 36} 772L${x0 - 18} 784L${x0} 772Z`, '#4a4154') + rect(m - 50, 774, 100, 2, '#ffd98a', ' opacity=".18"');
          }
          for (let i = 0; i < 14; i++) {
            const x = 50 + i * 117;
            s += rect(x - 1.5, 668, 3, 30, '#1c2826') + line(`M${x - 7} 672H${x + 7}`, '#1c2826', 1.6);
            s += glow(p + 'bl' + i, x, 666, 34, '#ffd98a', 0.55) + circ(x - 7, 668, 3.2, '#fff1c9') + circ(x + 7, 668, 3.2, '#fff1c9') + circ(x, 661, 3.4, '#fff1c9');
            s += rect(x - 1, 780 + rr(r, 0, 10), 2, rr(r, 18, 40), '#ffd98a', ' opacity=".22"');
          }
          // quai du premier plan
          s += rect(-20, 868, 1640, 5, '#3a3355') + rect(-20, 873, 1640, 40, '#120e20');
          // réverbère victorien
          const lx = 150, ink = '#231d31';
          s += glow(p + 'lg', lx, 686, 160, '#ffd28a', 0.5);
          s += path(`M${lx - 15} 870L${lx - 11} 842L${lx + 11} 842L${lx + 15} 870Z`, '#1d1828') + rect(lx - 7, 820, 14, 24, ink) + rect(lx - 9, 817, 18, 4, '#2d2640');
          s += path(`M${lx - 5} 820L${lx - 3.5} 714L${lx + 3.5} 714L${lx + 5} 820Z`, ink) + line(`M${lx - 1.6} 814L${lx - 1.1} 718`, '#40385a', 1.2);
          s += rect(lx - 8, 707, 16, 8, '#2d2640') + line(`M${lx - 17} 722H${lx + 17}`, ink, 2.4) + circ(lx - 17, 722, 2.4, ink) + circ(lx + 17, 722, 2.4, ink);
          s += path(`M${lx - 11} 705L${lx - 15} 668L${lx + 15} 668L${lx + 11} 705Z`, '#ffe3a6') + circ(lx, 688, 8, '#fff8e2');
          s += line(`M${lx - 11} 705L${lx - 15} 668M${lx + 11} 705L${lx + 15} 668M${lx} 705V668`, '#2d2640', 1.6) + rect(lx - 13, 702, 26, 4, '#2d2640');
          s += path(`M${lx - 19} 670L${lx} 653L${lx + 19} 670Z`, '#2d2640') + circ(lx, 651, 3, '#2d2640') + line(`M${lx} 649V640`, '#2d2640', 1.6);
          // cabine téléphonique rouge, allumée
          const bx = 1440, top = 712, bot = 868;
          s += glow(p + 'pb', bx + 30, 800, 130, '#ffcf8a', 0.3);
          s += rect(bx, top + 14, 60, bot - top - 14, '#c8102e') + rect(bx + 52, top + 14, 8, bot - top - 14, '#8e0b21');
          s += path(`M${bx - 3} ${top + 16}Q${bx + 30} ${top - 8} ${bx + 63} ${top + 16}Z`, '#c8102e') + rect(bx - 3, top + 12, 66, 5, '#a50d26') + circ(bx + 30, top + 1, 2.6, '#e9c46a');
          s += rect(bx + 6, top + 20, 48, 9, '#f6f1e3') + `<text x="${bx + 30}" y="${top + 27}" font-family="Arial, sans-serif" font-size="6.4" font-weight="700" text-anchor="middle" fill="#1d1d1d" letter-spacing=".4">TELEPHONE</text>`;
          for (let c = 0; c < 3; c++) for (let w = 0; w < 8; w++) s += rect(bx + 8 + c * 15, top + 36 + w * 14.5, 13, 12, '#ffe6b0', ' opacity=".9"');
          s += rect(bx - 4, bot - 6, 68, 8, '#8e0b21');
          return s;
        }),
        // la Tamise scintille
        ...t.n('rf', 16, (r, i) => t.el('rf' + i, { position: 'absolute', left: em(rr(r, 0, 1560)), top: em(rr(r, 790, 860)), width: em(rr(r, 26, 70)), height: em(2.6), borderRadius: 9, background: pick(r, ['#ffd98a', '#f4c86c', '#c4d6ff']), '--o0': 0.04, '--o1': 0.5, animation: `fhs-tw ${N(rr(r, 1.8, 3.6))}s ease-in-out ${N(-r() * 4)}s infinite` })),
        // brume qui glisse sur le fleuve
        ...drift(t, 'mi', t.n('mi', 2, (r, i) => ({ x: -900, y: 712, w: 1000, h: 110, x1: 2600, dur: 80, dl: -i * 40, op: 0.13, fade: true, img: spr('dot', '#e9e4ff') }))),
        // crachin
        ...drift(t, 'rn', t.n('rn', 26, (r) => ({ x: rr(r, -100, 1650), y: -120, w: 1.6, h: rr(r, 40, 70), x1: -90, y1: 1050, r0: 5, r1: 5, dur: rr(r, 0.8, 1.2), dl: -r() * 1.2, op: rr(r, 0.14, 0.28), bg: 'linear-gradient(180deg, rgba(205,215,255,0), rgba(205,215,255,.9))' }))),
      ];
    },
  });

  // ---------------- GOTHAM CITY : ville gothique sous l'orage, le Bat-Signal projeté sur les nuages ----------------
  const BAT = 'M54 20 L56 11 L59 17 L61 17 L64 11 L66 20 C74 14 90 8 116 16 C106 20 102 26 104 34 C96 28 88 30 84 38 C78 32 72 34 68 40 L60 47 L52 40 C48 34 42 32 36 38 C32 30 24 28 16 34 C18 26 14 20 4 16 C30 8 46 14 54 20 Z';
  SP.bat = (c) => svg('0 0 120 50', path(BAT, c));
  // le faisceau du projecteur et le disque de lumière sur les nuages, avec la chauve-souris au milieu
  function batSignal(p, LX, LY, SX, SY) {
    const dx = SX - LX, dy = SY - LY, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, w0 = 13, w1 = 108;
    const pts = [[LX + nx * w0, LY + ny * w0], [SX + nx * w1, SY + ny * w1], [SX - nx * w1, SY - ny * w1], [LX - nx * w0, LY - ny * w0]];
    const core = [[LX + nx * 5, LY + ny * 5], [SX + nx * 52, SY + ny * 52], [SX - nx * 52, SY - ny * 52], [LX - nx * 5, LY - ny * 5]];
    const k = 1.55, rot = -10;
    let s = `<defs><linearGradient id="${p}bm" gradientUnits="userSpaceOnUse" x1="${LX}" y1="${LY}" x2="${SX}" y2="${SY}">${stp([0, '#fff3c4', 0.8])}${stp([0.5, '#ffe9a0', 0.3])}${stp([1, '#ffe08a', 0.16])}</linearGradient>`;
    s += `<radialGradient id="${p}dk" cx="0.5" cy="0.5" r="0.5">${stp([0, '#fffbe6', 0.97])}${stp([0.62, '#ffe896', 0.88])}${stp([0.86, '#ffd65c', 0.55])}${stp([1, '#ffd25a', 0])}</radialGradient></defs>`;
    s += path('M' + P(pts) + 'Z', `url(#${p}bm)`) + path('M' + P(core) + 'Z', `url(#${p}bm)`, ' opacity=".7"');
    s += glow(p + 'hl', SX, SY, 250, '#ffe9a8', 0.32);
    s += `<g transform="rotate(${rot} ${SX} ${SY})">${ell(SX, SY, 150, 98, `url(#${p}dk)`)}<g transform="translate(${N(SX - 60 * k)} ${N(SY - 27.5 * k)}) scale(${k})">${path(BAT, '#10121a', ' opacity=".93"')}</g></g>`;
    s += glow(p + 'lp', LX, LY, 60, '#fff3c4', 0.8);
    return s;
  }
  // grande tour Art déco à gradins (coiffée d'une flèche), éclairée par en dessous
  function decoTower(p, x, w, top, c, win) {
    let s = '';
    const steps = [[w, top + 150], [w * 0.8, top + 105], [w * 0.6, top + 65], [w * 0.4, top + 32], [w * 0.22, top]];
    steps.forEach(([sw, y], i) => { s += rect(x - sw / 2, y, sw, 900 - y, c); if (i) s += rect(x - sw / 2, y, sw, 3, '#3a3f52', ' opacity=".7"'); });
    s += path(`M${x - 6} ${top}L${x} ${top - 92}L${x + 6} ${top}Z`, c) + circ(x, top - 96, 2.6, '#ff5d4a') + glow(p + 'av', x, top - 96, 14, '#ff5d4a', 0.7);
    s += glow(p + 'fl', x, top + 120, 190, '#ffd27a', 0.22);
    for (let y = top + 160; y < 880; y += 15) for (let k = -3; k <= 3; k++) if ((y * 7 + k * 13) % 5 < 2) s += rect(x + k * w / 8 - 3, y, 6, 8, win, ` opacity="${N(0.45 + ((y + k * 31) % 7) / 14)}"`);
    return s;
  }
  // cathédrale gothique : flèches pointues, grande rosace
  function cathedral(p, x, c) {
    let s = rect(x, 520, 260, 400, c);
    [[x + 10, 470, 46], [x + 204, 470, 46]].forEach(([tx, ty, tw]) => { s += rect(tx, ty, tw, 450, c) + path(`M${tx - 4} ${ty}L${tx + tw / 2} ${ty - 150}L${tx + tw + 4} ${ty}Z`, c); });
    s += path(`M${x + 60} 520L${x + 130} 400L${x + 200} 520Z`, c) + path(`M${x + 126} 404L${x + 130} 330L${x + 134} 404Z`, c);
    s += glow(p + 'ro', x + 130, 575, 60, '#ff8a4a', 0.35) + circ(x + 130, 575, 30, '#3a1f22') + circ(x + 130, 575, 26, '#c2563a', ' opacity=".55"');
    for (let i = 0; i < 8; i++) s += line(`M${x + 130} 575L${N(x + 130 + Math.cos(i * Math.PI / 4) * 26)} ${N(575 + Math.sin(i * Math.PI / 4) * 26)}`, '#1d1216', 2.2);
    for (let i = 0; i < 4; i++) s += path(`M${x + 34 + i * 58} 760L${x + 34 + i * 58} 690Q${x + 46 + i * 58} 664 ${x + 58 + i * 58} 690L${x + 58 + i * 58} 760Z`, '#2a1c20') + rect(x + 37 + i * 58, 700, 18, 56, '#d79b52', ' opacity=".35"');
    return s;
  }
  def('gotham', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const LX = 1385, LY = 650, SX = 1215, SY = 165;
      // calque du signal limité à sa zone (faisceau + disque + halo) : bien plus léger qu'un plein écran qui tourne
      const X0 = SX - 260, Y0 = SY - 260, BW = LX + 70 - X0, BH = LY + 70 - Y0;
      const sig = cached('gsig', () => svg(`${X0} ${Y0} ${BW} ${BH}`, batSignal('gs', LX, LY, SX, SY)));
      return [
        // ciel d'orage : nuit bleu-noir, smog orange au ras des toits
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.84, o.bg3]]) + glow(p + 'cg', 800, 930, 950, '#e08a3c', 0.24) + glow(p + 'mo', 190, 120, 110, '#c9d3f0', 0.16) + circ(190, 120, 22, '#cfd6ea', ' opacity=".4"')),
        // nuages bas, très sombres, éclairés par la ville par en dessous
        ...clouds(t, 'cl', [
          { x: -320, y: 40, k: 2.2, dx: 2100, dur: 260, dl: -60, c: '#1f2431', s: '#10131b', h: '#3a3a44', op: 0.8 },
          { x: -320, y: 150, k: 1.7, dx: 2100, dur: 210, dl: -150, c: '#232836', s: '#12151e', h: '#463f40', op: 0.75 },
          { x: -320, y: 0, k: 1.9, dx: 2100, dur: 300, dl: -230, c: '#1c202c', s: '#0e1118', h: '#36363f', op: 0.75 },
          { x: -320, y: 240, k: 1.3, dx: 2100, dur: 180, dl: -20, c: '#252a37', s: '#13161f', h: '#4a4242', op: 0.65 }]),
        // éclairs lointains, de temps en temps
        t.el('storm', { position: 'absolute', inset: 0, background: 'radial-gradient(70% 60% at 35% 10%, rgba(200,215,255,.9), rgba(160,180,240,.25) 45%, rgba(0,0,0,0) 75%)', opacity: 0, animation: 'fhs-storm 15s linear -6s infinite' }),
        // la ville : loin, des tours dans le smog ; plus près, la grande tour à gradins et la cathédrale
        t.art('city', (p) => {
          const r = t.r('gc');
          let s = skyline(r, { y: 700, minW: 40, maxW: 90, minH: 120, maxH: 330, fill: '#1c2231', roofs: true, win: ['#e8b45a', '#f0cf8a'], winP: 0.07, winW: 4, winH: 6, gapX: 7, gapY: 9 });
          s += `<defs>${lg(p + 'sm', [[0, o.bg3, 0], [1, o.bg3, 0.5]])}</defs>` + rect(0, 560, W, 180, `url(#${p}sm)`);
          s += cathedral(p, 560, '#11151f') + decoTower(p + 't', 300, 150, 175, '#0f131c', '#ffcf6b');
          s += skyline(r, { y: 760, minW: 60, maxW: 130, minH: 80, maxH: 220, fill: '#0b0e16', roofs: true, win: ['#ffcf6b', '#ffe3a1', '#f7b955'], winP: 0.2, winW: 5, winH: 8, gapX: 6, gapY: 8 });
          s += rect(0, 784, W, 120, '#090c13');
          return s;
        }),
        // le Bat-Signal : il oscille un peu, comme un projecteur qu'on tient braqué
        t.el('sig', t.img(sig, { left: em(X0), top: em(Y0), width: em(BW), height: em(BH), transformOrigin: `${em(LX - X0)} ${em(LY - Y0)}`, '--a': '1.3deg', animation: 'fhs-rock 11s ease-in-out infinite' })),
        t.still(batSignal('gst', LX, LY, SX, SY)),
        // fenêtres qui clignotent
        ...t.n('wf', 12, (r, i) => t.el('wf' + i, { position: 'absolute', left: em(rr(r, 40, 1560)), top: em(rr(r, 600, 760)), width: em(5), height: em(8), background: '#ffd27a', boxShadow: `0 0 ${em(6)} #ffb84a`, animation: `fhs-flick ${N(rr(r, 4, 9))}s linear ${N(-rr(r, 0, 9))}s infinite` })),
        // premier plan : toit du commissariat avec le projecteur, château d'eau, gargouille
        t.art('front', (p) => {
          let s = rect(1260, 700, 360, 210, '#07090f') + rect(1250, 692, 380, 10, '#151925') + rect(1250, 690, 380, 2, '#2c3244');
          // le projecteur : socle, tambour braqué vers le ciel, lueur
          s += path(`M${LX - 28} 700L${LX - 14} 668L${LX + 14} 668L${LX + 28} 700Z`, '#1a1f2c') + rect(LX - 4, 652, 8, 20, '#1a1f2c');
          s += `<g transform="rotate(-28 ${LX} ${LY})">${rect(LX - 26, LY - 22, 52, 40, '#232a3a')}${ell(LX, LY - 22, 26, 7, '#fff3c4')}${rect(LX - 26, LY - 2, 52, 4, '#0f121a')}</g>`;
          // château d'eau sur un toit voisin
          s += rect(1080, 735, 280, 175, '#090b12') + line('M1150 735L1162 640M1230 735L1218 640M1150 690L1230 690', '#141824', 3);
          s += rect(1146, 600, 88, 44, '#141824') + path('M1140 602L1190 568L1240 602Z', '#141824') + line('M1146 612H1234M1146 624H1234', '#1f2433', 1.4);
          // à gauche : corniche et gargouille accroupie qui regarde la ville
          s += rect(-20, 690, 300, 220, '#06080d') + rect(-20, 682, 310, 10, '#141824');
          const rim = ' stroke="#56607a" stroke-width="2" stroke-linejoin="round"';
          s += path('M118 612 Q92 590 60 598 Q86 606 100 622 Z', '#0c0f17', rim) + path('M70 682 L74 650 Q76 628 96 620 L118 612 Q126 596 140 600 L150 590 L152 604 Q164 608 162 622 L176 630 Q186 632 184 642 L168 644 Q158 652 146 650 L140 666 Q154 664 166 676 L170 682 Z', '#0c0f17', rim) + circ(146, 612, 2.2, '#ff6b4a', ' opacity=".8"');
          return s;
        }),
        // chauves-souris qui passent devant le signal
        ...drift(t, 'bt', t.n('bt', 3, (r, i) => ({ x: 1700, y: rr(r, 120, 320), w: rr(r, 30, 46), h: rr(r, 13, 19), x1: -1900, y1: rr(r, -80, 80), dur: rr(r, 16, 24), dl: -i * 8, flap: rr(r, 0.24, 0.32), wing: 'bat', wc: '#07080d' }))),
        // brume au ras des rues
        ...drift(t, 'mi', t.n('mi', 2, (r, i) => ({ x: -900, y: 690, w: 1100, h: 120, x1: 2700, dur: 90, dl: -i * 45, op: 0.12, fade: true, img: spr('dot', '#d6d9e6') }))),
        // pluie fine et oblique
        ...drift(t, 'rn', t.n('rn', 34, (r) => ({ x: rr(r, -100, 1700), y: -120, w: 1.5, h: rr(r, 44, 76), x1: -150, y1: 1050, r0: 9, r1: 9, dur: rr(r, 0.7, 1.05), dl: -r() * 1.1, op: rr(r, 0.12, 0.26), bg: 'linear-gradient(180deg, rgba(190,205,240,0), rgba(190,205,240,.9))' }))),
      ];
    },
  });

  // soleil à part du décor : il glisse à la position donnée par la page (variables --fhsx / --fhsy, en unités du dessin)
  // et s'efface sous l'horizon (--fhso) ; sans ces variables, il reste à sa place d'origine
  function movingSun(t, k, X, Y, G, body, horizon) {
    const url = cached('msun|' + t.id + '|' + k, () => svg(`${-G} ${-G} ${2 * G} ${2 * G}`, body(0, 0, 'ms' + k)));
    const sun = t.el(k, t.img(url, { left: em(X - G), top: em(Y - G), width: em(2 * G), height: em(2 * G), transform: `translate(calc((var(--fhsx, ${X}) - ${X}) * .1em), calc((var(--fhsy, ${Y}) - ${Y}) * .1em))`, opacity: 'var(--fhso, 1)', transition: 'transform 60s linear, opacity 4s ease', willChange: 'transform' }));
    // horizon (la mer peinte avec le ciel) : le soleil est coupé sous cette ligne, il s'enfonce dans l'eau
    return [horizon ? t.el(k + 'h', { position: 'absolute', inset: 0, clipPath: `inset(0 0 ${N((1 - horizon / H) * 100)}% 0)` }, sun) : sun, t.still(body(X, Y, t.id + '-' + k))];
  }
  // ======================================================================
  //             SAISONS, SÉRIE 2 : trois décors de plus par saison
  // ======================================================================
  // petits personnages et objets dessinés une fois (SVG en image)
  // ---------- outils de dessin plus fins (décors saisonniers 2) ----------
  let UID = 0;
  // contour bosselé fermé (couronne d'arbre, buisson, nuage de fleurs) : des arcs qui bombent vers l'extérieur
  function blob(r, cx, cy, rx, ry, n, jit) {
    const pts = [], a0 = r() * 6.283;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, k = 1 + (r() - 0.5) * (jit == null ? 0.25 : jit); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    let d = `M${N(pts[0][0])} ${N(pts[0][1])}`;
    for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n], rad = Math.hypot(bx - ax, by - ay) * rr(r, 0.52, 0.66); d += ` A${N(rad)} ${N(rad)} 0 0 1 ${N(bx)} ${N(by)}`; }
    return d + 'Z';
  }
  // sapin naturel : beaucoup d'étages de branches qui se chevauchent, bords dentelés qui retombent, côté ombre, neige
  function fir(r, x, y, h, o) {
    o = o || {};
    const c = o.c || '#1f3b2c', rows = o.rows || Math.max(6, Math.min(11, Math.round(h / 26))), W0 = h * (o.w || 0.22), lean = o.lean || 0;
    let s = o.shadow ? ell(x + h * 0.06, y, W0 * 1.15, h * 0.03, o.shadow) : '';
    s += path(`M${N(x - h * 0.03)} ${N(y)}L${N(x - h * 0.012)} ${N(y - h * 0.5)}L${N(x + h * 0.012)} ${N(y - h * 0.5)}L${N(x + h * 0.03)} ${N(y)}Z`, o.trunk || '#3b2a20');
    for (let i = 0; i < rows; i++) {
      const u = (i + 1) / rows, top = y - h + (i ? h * 0.8 * (i / rows) - h * 0.02 : 0), bot = y - h * 0.13 - h * 0.75 * (1 - u) + h * 0.02, hw = W0 * (0.16 + 0.84 * Math.pow(u, 0.9)) * rr(r, 0.88, 1.12), cx = x + lean * (1 - u), mid = top + (bot - top) * 0.55;
      const teeth = Math.max(3, Math.round(hw / Math.max(5, h * 0.028))), pts = [];
      for (let k = 0; k <= teeth * 2; k++) { const f = k / (teeth * 2), px = cx + hw - 2 * hw * f + (r() - 0.5) * h * 0.01, sag = Math.sin(f * Math.PI) * h * 0.012; pts.push([px, (k % 2 ? bot - h * rr(r, 0.018, 0.04) : bot + h * rr(r, 0, 0.012)) - sag]); }
      const edge = pts.map(([a, b]) => `L${N(a)} ${N(b)}`).join('');
      s += path(`M${N(cx)} ${N(top)}Q${N(cx + hw * 0.35)} ${N(mid - (bot - top) * 0.05)} ${N(cx + hw * 1.04)} ${N(bot + h * 0.02)}${edge}Q${N(cx - hw * 0.35)} ${N(mid - (bot - top) * 0.05)} ${N(cx)} ${N(top)}Z`, c);
      s += path(`M${N(cx)} ${N(top)}Q${N(cx + hw * 0.35)} ${N(mid - (bot - top) * 0.05)} ${N(cx + hw * 1.04)} ${N(bot + h * 0.02)}L${N(cx + hw * 0.6)} ${N(bot - h * 0.01)}Q${N(cx + hw * 0.2)} ${N(mid + (bot - top) * 0.1)} ${N(cx + hw * 0.08)} ${N(bot - h * 0.02)}Z`, o.dark || 'rgba(0,0,0,.25)');
      if (o.light) s += path(`M${N(cx)} ${N(top)}Q${N(cx - hw * 0.35)} ${N(mid - (bot - top) * 0.05)} ${N(cx - hw * 1.02)} ${N(bot + h * 0.015)}L${N(cx - hw * 0.7)} ${N(bot - h * 0.015)}Q${N(cx - hw * 0.3)} ${N(mid)} ${N(cx - hw * 0.05)} ${N(top + (bot - top) * 0.3)}Z`, o.light);
      if (o.snow) { const sy = top + (bot - top) * 0.36; s += path(`M${N(cx)} ${N(top - 1)}Q${N(cx + hw * 0.3)} ${N(top + (bot - top) * 0.3)} ${N(cx + hw * 0.62)} ${N(top + (bot - top) * 0.62)}Q${N(cx + hw * 0.45)} ${N(sy - 2)} ${N(cx + hw * 0.2)} ${N(sy + 3)}Q${N(cx)} ${N(sy - 4)} ${N(cx - hw * 0.25)} ${N(sy + 4)}Q${N(cx - hw * 0.55)} ${N(sy)} ${N(cx - hw * 0.66)} ${N(top + (bot - top) * 0.6)}Q${N(cx - hw * 0.3)} ${N(top + (bot - top) * 0.3)} ${N(cx)} ${N(top - 1)}Z`, o.snow); }
    }
    return s;
  }
  // feuillu : tronc effilé avec deux branches, couronne d'un seul tenant, ombre en bas à droite, lumière en haut à gauche, touffes
  function tree(r, x, y, h, o) {
    o = o || {};
    const R = h * (o.R || 0.3), cy = y - h + R * 0.92, tr = o.trunk || '#4a3224', tw = h * (o.tw || 0.032), id = 'cl' + (UID++);
    const [c0, c1, c2] = o.cols;
    let s = o.ground ? ell(x + R * 0.2, y + 2, R * 0.95, R * 0.13, o.ground) : '';
    s += path(`M${N(x - tw * 1.5)} ${N(y)}Q${N(x - tw * 0.55)} ${N(y - h * 0.25)} ${N(x - tw * 0.45)} ${N(cy)}L${N(x + tw * 0.45)} ${N(cy)}Q${N(x + tw * 0.55)} ${N(y - h * 0.25)} ${N(x + tw * 1.5)} ${N(y)}Z`, tr);
    s += line(`M${N(x)} ${N(cy + R * 0.75)}Q${N(x - R * 0.2)} ${N(cy + R * 0.5)} ${N(x - R * 0.42)} ${N(cy + R * 0.35)}`, tr, N(tw * 0.75)) + line(`M${N(x)} ${N(cy + R * 0.62)}Q${N(x + R * 0.25)} ${N(cy + R * 0.4)} ${N(x + R * 0.45)} ${N(cy + R * 0.2)}`, tr, N(tw * 0.65));
    const lobes = o.lobes || [[0, 0, 1]];
    const shapes = lobes.map(([dx, dy, k]) => blob(r, x + dx * R, cy + dy * R, R * (o.wide || 1.05) * k, R * 0.88 * k, o.n || 11, 0.28));
    const all = shapes.map(d => `<path d="${d}"/>`).join('');
    const sc = (k, dx, dy) => `transform="translate(${N(x + dx * R)} ${N(cy + dy * R)}) scale(${k}) translate(${N(-x)} ${N(-cy)})"`;
    s += `<defs><clipPath id="${id}">${all}</clipPath></defs>` + shapes.map(d => path(d, c1)).join('');
    s += `<g clip-path="url(#${id})"><g ${sc(0.97, -0.1, -0.12)}>${shapes.map(d => path(d, c0)).join('')}</g><g ${sc(0.6, -0.3, -0.38)} opacity=".75">${shapes.map(d => path(d, c2)).join('')}</g>`;
    for (let i = 0; i < (o.tufts == null ? 9 : o.tufts); i++) { const a = r() * 6.283, dd = Math.sqrt(r()) * R * 0.75, tx = x + Math.cos(a) * dd, ty = cy + Math.sin(a) * dd * 0.8, up = ty < cy - R * 0.05 && tx < x + R * 0.25; s += path(blob(r, tx, ty, R * 0.2, R * 0.13, 6, 0.3), up ? c2 : c1, ` opacity="${up ? 0.7 : 0.45}"`); }
    if (o.dots) for (let i = 0; i < o.dots.n; i++) { const a = r() * 6.283, dd = Math.sqrt(r()) * R * 0.95; s += circ(x + Math.cos(a) * dd * 1.05, cy + Math.sin(a) * dd * 0.85, o.dots.r * rr(r, 0.7, 1.2), pick(r, o.dots.c)); }
    s += '</g>';
    if (o.dots && o.dots.out) for (let i = 0; i < o.dots.out; i++) { const a = r() * 6.283, dd = R * rr(r, 0.85, 1.02); s += circ(x + Math.cos(a) * dd * 1.05, cy + Math.sin(a) * dd * 0.85, o.dots.r * rr(r, 0.7, 1.2), pick(r, o.dots.c)); }
    return s;
  }
  // buisson / haie : une couronne basse
  function bush(r, x, y, w, h, cols) { const id = 'cl' + (UID++), d = blob(r, x, y - h * 0.5, w / 2, h / 2, Math.max(7, Math.round(w / 22)), 0.3); return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>` + path(d, cols[0]) + `<g clip-path="url(#${id})">` + path(blob(r, x + w * 0.2, y, w * 0.55, h * 0.45, 8, 0.3), cols[1]) + path(blob(r, x - w * 0.2, y - h * 0.75, w * 0.3, h * 0.25, 7, 0.3), cols[2]) + '</g>'; }

  const SPR2 = {
    snail: () => svg('0 0 80 50', path('M4 44Q2 36 14 34L58 32Q74 32 76 40Q76 46 68 46L10 46Q4 46 4 44Z', '#c7b99a') + line('M60 32L66 14M66 32L74 16', '#b3a586', 2.5) + circ(66, 13, 3, '#5a4a36') + circ(74, 15, 3, '#5a4a36')
      + circ(36, 26, 18, '#b0622d') + circ(36, 26, 12, '#c97a3a') + circ(36, 26, 6, '#e0a15e') + circ(30, 19, 4, '#ffffff', ' opacity=".35"')),
    frog: () => svg('0 0 80 60', ell(40, 42, 30, 16, '#4c9a3f') + ell(40, 46, 20, 10, '#9fd37a') + circ(26, 24, 10, '#4c9a3f') + circ(54, 24, 10, '#4c9a3f') + circ(26, 23, 6, '#ffffff') + circ(54, 23, 6, '#ffffff') + circ(27, 24, 3, '#1b1b1b') + circ(53, 24, 3, '#1b1b1b')
      + line('M32 40Q40 46 48 40', '#2d5e25', 2) + ell(14, 54, 12, 5, '#3f8a34') + ell(66, 54, 12, 5, '#3f8a34')),
    umbrella: (c) => svg('0 0 120 130', path('M8 54Q60 -6 112 54Q98 46 86 54Q73 46 60 54Q47 46 34 54Q21 46 8 54Z', c) + path('M60 8Q86 20 98 50', 'none', ' stroke="rgba(255,255,255,.35)" stroke-width="3"') + line('M60 52V116Q60 126 50 124', '#3b2a22', 4) + circ(60, 7, 4, '#3b2a22')),
    tractor: () => svg('0 0 180 110', rect(60, 30, 50, 44, '#c8321e', ' rx="6"') + rect(66, 36, 38, 26, '#bfe2f0', ' rx="3"') + rect(104, 52, 62, 26, '#d63b24', ' rx="6"') + rect(150, 40, 8, 16, '#3b3b3b')
      + rect(2, 58, 58, 22, '#7a5230', ' rx="3"') + [10, 22, 34, 46, 18, 30, 42].map((x, i) => circ(x + 4, i < 4 ? 54 : 46, 7, i % 2 ? '#6d2a6e' : '#8a3a8c')).join('')
      + circ(80, 82, 24, '#222222') + circ(80, 82, 11, '#d9b23c') + circ(150, 90, 14, '#222222') + circ(150, 90, 6, '#d9b23c') + circ(22, 88, 12, '#222222') + circ(22, 88, 5, '#9a9a9a')),
    scarecrow: () => svg('0 0 120 200', rect(56, 30, 8, 170, '#7a5230') + rect(10, 70, 100, 7, '#7a5230') + path('M34 66L86 66L94 132L26 132Z', '#4f7fb5') + path('M34 66L86 66L82 80L38 80Z', '#3c6597')
      + rect(46, 96, 10, 10, '#e2b04a') + rect(64, 108, 10, 10, '#c8461d') + path('M10 72L34 66L34 82L12 82Z', '#4f7fb5') + path('M110 72L86 66L86 82L108 82Z', '#4f7fb5')
      + line('M10 82L4 92M12 82L10 94M108 82L114 92M106 82L110 94', '#e8c35a', 3) + circ(60, 46, 20, '#f1d9a2') + circ(53, 43, 3, '#3b2a22') + circ(67, 43, 3, '#3b2a22') + line('M52 54Q60 59 68 54', '#3b2a22', 2)
      + path('M32 30L88 30L80 22L74 2L46 2L40 22Z', '#6b4a2f') + rect(28, 26, 64, 8, '#5a3d26', ' rx="3"') + line('M44 128L40 144M60 128L60 146M76 128L80 144', '#e8c35a', 3)),
    squirrel: () => svg('0 0 80 70', path('M56 52Q78 46 72 22Q66 4 52 14Q62 20 60 34Q58 44 50 48Z', '#b86a2c') + ell(36, 48, 18, 14, '#c97a3a') + circ(22, 34, 11, '#c97a3a') + path('M18 24L20 14L26 24Z', '#b86a2c')
      + circ(18, 33, 2.4, '#1b1b1b') + ell(38, 52, 8, 7, '#f1d3a8') + circ(12, 37, 2, '#3b2a22') + ell(28, 62, 6, 3, '#a85e26') + ell(44, 62, 6, 3, '#a85e26')),
    crate: () => svg('0 0 120 80', rect(4, 30, 112, 46, '#b07a43') + line('M4 44H116M4 60H116', '#8a5a2e', 3) + rect(4, 30, 112, 46, 'none', ' stroke="#7a4e26" stroke-width="3"')
      + Array.from({ length: 18 }, (_, i) => circ(14 + (i % 9) * 11.5, 26 - Math.floor(i / 9) * 9 + (i % 2) * 2, 7, i % 3 ? '#6d2a6e' : '#8a3a8c')).join('')),
  };
  const spr2 = (name, ...a) => cached('sp2|' + name + '|' + a.join('|'), () => SPR2[name](...a));
  // flaque avec ronds qui s'élargissent (pluie)
  function ripples(t, key, list) {
    if (t.preview) return [];
    return list.flatMap(([x, y, w], i) => [0, 1].map(k => t.E('div', { key: key + i + '-' + k, style: { position: 'absolute', left: em(x - w / 2), top: em(y - w * 0.14), width: em(w), height: em(w * 0.28), borderRadius: '50%', border: '0.18em solid rgba(220,235,240,.55)', boxSizing: 'border-box', '--s': 1.7, '--o1': 0.9, '--o0': 0, animation: `fhs-pulse ${N(1.6 + (i % 3) * 0.4)}s ease-out ${N(-(i * 0.53 + k * 0.8))}s infinite` } })));
  }
  function rain(t, key, n, o) {
    o = o || {};
    return drift(t, key, t.n(key, n, (r) => ({ x: rr(r, -100, 1650), y: -120, w: 1.8, h: rr(r, 34, 60), x1: o.dx == null ? -70 : o.dx, y1: 1050, r0: 4, r1: 4, dur: rr(r, 0.75, 1.15), dl: -r() * 1.2, op: rr(r, 0.22, 0.42), bg: `linear-gradient(180deg, rgba(${o.c || '210,225,235'},0), rgba(${o.c || '210,225,235'},.95))` })));
  }
  // rangées de vigne : des pieds feuillus avec des grappes, alignés sur une courbe
  function vineRow(r, y0, amp, ph, k, x0, x1) {
    let s = '';
    const step = 16 * k;
    for (let x = x0; x <= x1; x += step) {
      const y = y0 + amp * Math.sin(x / 260 + ph);
      s += line(`M${N(x)} ${N(y + 8 * k)}V${N(y - 6 * k)}`, '#5a3a22', 2 * k);
      s += circ(x, y - 10 * k, 9 * k, pick(r, ['#5f8f2e', '#6f9e34', '#7da93c', '#8a9a2e'])) + circ(x + 6 * k, y - 14 * k, 6 * k, pick(r, ['#7da93c', '#9aab3a', '#c49a2e']));
      if (r() < 0.6) s += circ(x - 3 * k, y - 2 * k, 3.2 * k, '#5b2a6e') + circ(x + 1 * k, y - 1 * k, 3.2 * k, '#6d2f80') + circ(x - 1 * k, y + 3 * k, 3 * k, '#4f2361');
    }
    return s;
  }

  // ---------------- AUTOMNE 2 : forêt sous la pluie (flaques, grenouille, escargot, parapluie) ----------------
  def('rainwood', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const trees = ['#8f4a2c', '#a35a30', '#7c4a2a', '#b06a34', '#8a5a2a'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.8, o.bg3]]) + glow(p + 'g', 1150, 260, 520, '#dfe9e6', 0.18)),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = hill(r, { y: 560, amp: 90, n: 16 }, '#56706b', ' opacity=".7"');
          for (let i = 0; i < 46; i++) { const x = rr(r, -20, 1620); s += autumnTree(r, x, rr(r, 590, 615), rr(r, 50, 72), ['#6f6a55', '#7a6b52', '#6a5f50'], r() < 0.3 ? 'poplar' : 'round', 1); }
          s += `<defs>${lg(p + 'm', [[0, o.bg3, 0], [1, o.bg3, 0.75]])}</defs>` + rect(-10, 520, 1620, 160, `url(#${p}m)`);
          return s;
        }),
        t.el('mist', { position: 'absolute', left: em(-300), top: em(560), width: em(2200), height: em(160), background: 'radial-gradient(40% 50% at 30% 50%, rgba(230,240,238,.35), transparent 70%), radial-gradient(35% 45% at 75% 50%, rgba(230,240,238,.28), transparent 70%)', '--x1': em(260), animation: 'fhs-move 40s ease-in-out infinite alternate' }),
        t.art('mid', (p) => {
          const r = t.r('mi');
          let s = hill(r, { y: 690, amp: 60, n: 14 }, '#3d4c3c');
          for (let i = 0; i < 24; i++) { const x = rr(r, -20, 1620); if (x > 620 && x < 980) continue; const c = pick(r, [['#a35a30', '#7c3a22', '#c9803e'], ['#b06a34', '#8a4a24', '#d8954a'], ['#8f4a2c', '#6a3220', '#b8683a'], ['#9a7a2a', '#7a5a1a', '#c4a040']]); s += tree(r, x, rr(r, 700, 716), rr(r, 100, 150), { cols: c, trunk: '#2f2218', R: 0.36, tufts: 4, ground: 'rgba(20,20,10,.25)' }); }
          s += hill(r, { y: 770, amp: 30, n: 12 }, '#2f3a2c');
          return s;
        }),
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = path('M-20 905L-20 800Q300 770 620 800T1620 790L1620 905Z', '#2b2a20') + path('M640 905Q700 840 780 800Q830 784 860 790Q820 810 800 840Q770 880 820 905Z', '#4a3e30') + path('M690 905Q740 848 800 812', 'none', ' stroke="#5a4c3a" stroke-width="6" opacity=".6"');
          // flaques qui reflètent le ciel
          [[420, 846, 170], [1010, 872, 220], [1330, 820, 120]].forEach(([x, y, w], i) => { s += `<defs>${lg(p + 'pd' + i, [[0, o.bg3, 0.9], [1, o.bg1, 0.9]])}</defs>` + ell(x, y, w / 2, w * 0.13, `url(#${p}pd${i})`) + ell(x - w * 0.12, y - w * 0.03, w * 0.18, w * 0.025, '#ffffff', ' opacity=".35"'); });
          // feuilles mouillées et champignons
          for (let i = 0; i < 200; i++) { const x = rr(r, -10, 1610), y = rr(r, 800, 900); s += ell(x, y, rr(r, 4, 8), rr(r, 2, 3.5), pick(r, ['#9c3a1c', '#b8561e', '#c9852e', '#7a3018', '#a87a2a']), ` transform="rotate(${N(rr(r, -60, 60))} ${N(x)} ${N(y)})" opacity=".85"`); }
          [[560, 828, 1], [586, 834, 0.7], [1180, 842, 0.9], [240, 860, 0.8]].forEach(([x, y, k]) => { s += rect(x - 5 * k, y - 22 * k, 10 * k, 22 * k, '#efe2c8', ` rx="${N(4 * k)}"`) + path(`M${N(x - 20 * k)} ${N(y - 20 * k)}Q${x} ${N(y - 46 * k)} ${N(x + 20 * k)} ${N(y - 20 * k)}Z`, '#b8321c') + circ(x - 7 * k, y - 30 * k, 3 * k, '#fff3e0') + circ(x + 6 * k, y - 27 * k, 2.4 * k, '#fff3e0'); });
          // fougères
          for (let i = 0; i < 9; i++) { const x = pick(r, [80, 160, 260, 1250, 1380, 1480, 1540, 700, 880]), y = rr(r, 820, 880); for (let k = -3; k <= 3; k++) s += path(`M${x} ${y}Q${N(x + k * 18)} ${N(y - 60)} ${N(x + k * 30)} ${N(y - 70 + Math.abs(k) * 12)}`, 'none', ` stroke="${pick(r, ['#4f7a3a', '#5e8a42', '#3f6a30'])}" stroke-width="5" stroke-linecap="round"`); }
          // grands arbres sombres qui encadrent
          s += tree(r, 60, 905, 620, { trunk: '#2a1d16', cols: ['#8f4a2c', '#5e2a18', '#b8683a'], R: 0.33, lobes: [[-0.35, 0.12, 0.8], [0.4, 0.05, 0.8], [0, -0.25, 0.9]] });
          s += tree(r, 1555, 905, 580, { trunk: '#2a1d16', cols: ['#9a6a2a', '#6a4418', '#c4903e'], R: 0.33, lobes: [[-0.4, 0.1, 0.8], [0.3, 0.05, 0.8], [0, -0.25, 0.9]] });
          return s;
        }),
        ...ripples(t, 'rp', [[400, 846, 50], [450, 850, 36], [980, 872, 60], [1060, 876, 44], [1320, 820, 36]]),
        // parapluie oublié, grenouille, escargot qui avance tout doucement
        t.el('umb', t.img(spr2('umbrella', '#e2b43a'), { left: em(1180), top: em(735), width: em(110), height: em(120), transformOrigin: '50% 90%', '--a': '3deg', animation: 'fhs-rock 4s ease-in-out infinite' })),
        t.still(`<image href="${spr2('umbrella', '#e2b43a').slice(5, -2)}" x="1180" y="735" width="110" height="120"/>`),
        t.el('frog', t.img(spr2('frog'), { left: em(480), top: em(805), width: em(64), height: em(48), '--hy': em(-34), animation: 'fhs-hop 6s ease-in-out -2s infinite' })),
        t.still(`<image href="${spr2('frog').slice(5, -2)}" x="480" y="805" width="64" height="48"/>`),
        t.el('snail', t.img(spr2('snail'), { left: em(700), top: em(858), width: em(70), height: em(44), '--x1': em(260), animation: 'fhs-move 90s linear -30s infinite alternate' })),
        t.still(`<image href="${spr2('snail').slice(5, -2)}" x="760" y="858" width="70" height="44"/>`),
        ...drift(t, 'lv', t.n('lv', 10, (r) => ({ x: rr(r, -40, 1600), y: -60, w: rr(r, 20, 32), y1: 1000, x1: rr(r, -200, 100), r1: rr(r, -400, 400), dur: rr(r, 9, 14), dl: -r() * 14, sw: rr(r, 2, 4), sr: 20, swd: 3, img: spr(pick(r, ['maple', 'oak', 'leaf']), pick(r, ['#b8561e', '#9c3a1c', '#c9852e']), 0) }))),
        ...rain(t, 'rn', 70),
        t.el('storm', { position: 'absolute', inset: 0, background: 'radial-gradient(70% 60% at 60% 5%, rgba(235,245,255,.85), rgba(200,220,240,.2) 45%, rgba(0,0,0,0) 75%)', opacity: 0, animation: 'fhs-storm 21s linear -9s infinite' }),
      ];
    },
  });

  // ---------------- AUTOMNE 3 : vendanges (collines de vignes, tracteur, montgolfière) ----------------
  def('vineyard', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      // feuille de vigne à cinq lobes
      const vleaf = (x, y, k, rot, c) => path('M0 0C-6 -4 -16 -2 -20 -10C-14 -12 -16 -20 -10 -24C-6 -18 -2 -26 0 -32C2 -26 6 -18 10 -24C16 -20 14 -12 20 -10C16 -2 6 -4 0 0Z', c, ` transform="translate(${N(x)} ${N(y)}) rotate(${N(rot)}) scale(${N(k)})"`) + line('M0 0L0 -24M0 -8L-12 -16M0 -8L12 -16', 'rgba(0,0,0,.18)', 1.2, ` transform="translate(${N(x)} ${N(y)}) rotate(${N(rot)}) scale(${N(k)})"`);
      // grappe de raisin : grains en triangle, ombrés
      const bunch = (x, y, k, c1, c2) => { let s = line(`M${N(x)} ${N(y - 6 * k)}q${N(4 * k)} ${N(-8 * k)} ${N(10 * k)} ${N(-10 * k)}`, '#5a3a22', 2.4 * k); [[-3, 0], [-2, 1], [-1, 2], [0, 3], [-1, 4]].forEach(([c0, row], j) => { const n = [4, 4, 3, 2, 1][j]; for (let i = 0; i < n; i++) { const gx = x + (i - (n - 1) / 2) * 7 * k, gy = y + row * 6.4 * k; s += circ(gx, gy, 4.2 * k, j % 2 ? c1 : c2) + circ(gx - 1.4 * k, gy - 1.4 * k, 1.3 * k, '#ffffff', ' opacity=".4"'); } }); return s; };
      const leafC = ['#6f9e34', '#86a83a', '#a8a832', '#d0a030', '#d9822a', '#b8561e', '#7da93c'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.78, o.bg3]])),
        ...movingSun(t, 'sun', 1250, 330, 340, (x, y, p) => glow(p + 'g', x, y, 340, '#ffe2a0', 0.6) + circ(x, y, 58, '#fff1c8')),
        ...clouds(t, 'cl', [{ x: -260, y: 110, k: 1, dx: 2000, dur: 130, dl: -30, c: '#ffe9d0', s: '#f2b88a' }, { x: -260, y: 220, k: 0.7, dx: 2000, dur: 100, dl: -70, c: '#ffe9d0', s: '#f2b88a' }]),
        t.still(cloud(420, 130, 1, '#ffe9d0', '#f2b88a') + cloud(1000, 230, 0.7, '#ffe9d0', '#f2b88a')),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = hill(r, { y: 545, amp: 90, n: 12 }, '#b98a9c', ' opacity=".6"');
          // village perché au loin : clocher et église derrière, maisons sur deux rangs, toits en tuiles
          const VC = ['#d9b0a0', '#e0bca8', '#cfa294', '#e6c6b0'], RC = ['#b06a5a', '#a05a4e', '#bc7660'];
          s += path('M150 520Q300 470 450 520Z', '#c49a8c', ' opacity=".8"');
          // église : nef + clocher carré avec abat-son et flèche
          s += rect(268, 452, 70, 46, '#d6ad9c') + path('M262 454L303 432L344 454Z', '#a05a4e');
          s += rect(300, 392, 30, 108, '#dcb6a4') + rect(318, 392, 12, 108, 'rgba(90,40,30,.15)') + path('M300 410L304 402L308 410ZM318 410L322 402L326 410Z', '#7a4a40') + rect(304, 402, 6, 10, '#7a4a40') + rect(320, 402, 6, 10, '#7a4a40') + path('M296 394L315 352L334 394Z', '#9a5248') + path('M315 352L334 394L315 394Z', 'rgba(60,20,20,.2)') + line('M315 352V340M310 345H320', '#7a4a40', 2);
          const houseF = (x, b, w, h) => { const wall = pick(r, VC), roof = pick(r, RC); return rect(x, b - h, w, h + 8, wall) + rect(x + w * 0.6, b - h, w * 0.4, h + 8, 'rgba(90,40,30,.12)') + path(`M${N(x - 3)} ${N(b - h + 1)}L${N(x + w * 0.5)} ${N(b - h - w * 0.3)}L${N(x + w + 3)} ${N(b - h + 1)}Z`, roof) + rect(x + w * 0.22, b - h * 0.6, w * 0.16, h * 0.22, '#9a6a5a') + (w > 26 ? rect(x + w * 0.6, b - h * 0.6, w * 0.16, h * 0.22, '#9a6a5a') : ''); };
          [[190, 486, 30, 22], [226, 482, 26, 26], [350, 482, 34, 22], [390, 488, 28, 20]].forEach(([x, b, w, h]) => { s += houseF(x, b, w, h); });
          [[170, 512, 34, 26], [210, 516, 28, 22], [244, 510, 40, 28], [290, 514, 30, 24], [326, 510, 38, 30], [370, 516, 30, 22], [404, 512, 34, 26]].forEach(([x, b, w, h]) => { s += houseF(x, b, w, h); });
          for (let i = 0; i < 5; i++) { const x = 160 + i * 66; s += path(`M${x} 524Q${x - 7} 500 ${x} 476Q${x + 7} 500 ${x} 524Z`, '#7a7a5a', ' opacity=".8"'); }
          s += hill(r, { y: 590, amp: 70, n: 12 }, '#c2a06a', ' opacity=".85"');
          return s;
        }),
        t.art('hills', (p) => {
          const r = t.r('hi');
          // colline du domaine
          let s = path('M-20 905L-20 640Q300 590 640 620Q900 640 1100 600Q1300 560 1620 590L1620 905Z', '#a39a4a');
          // château : corps de logis, tour, fenêtres en arc, cyprès, oliviers
          const X = 1150, B = 600;
          s += ell(X + 90, B + 6, 170, 12, 'rgba(60,40,20,.25)');
          s += rect(X, B - 70, 170, 70, '#f1dcb4') + rect(X + 110, B - 70, 60, 70, 'rgba(120,60,20,.15)') + path(`M${X - 10} ${B - 68}L${X + 30} ${B - 104}L${X + 140} ${B - 104}L${X + 180} ${B - 68}Z`, '#c4603a') + path(`M${X + 140} ${B - 104}L${X + 180} ${B - 68}L${X + 120} ${B - 68}Z`, '#a84a2a');
          for (let i = 0; i < 4; i++) s += path(`M${X + 18 + i * 38} ${B - 22}L${X + 18 + i * 38} ${B - 44}Q${X + 27 + i * 38} ${B - 56} ${X + 36 + i * 38} ${B - 44}L${X + 36 + i * 38} ${B - 22}Z`, '#6a3e2a');
          s += rect(X + 180, B - 130, 48, 130, '#ead2a6') + rect(X + 208, B - 130, 20, 130, 'rgba(120,60,20,.15)') + path(`M${X + 174} ${B - 128}L${X + 204} ${B - 160}L${X + 234} ${B - 128}Z`, '#b04e2e') + path(`M${X + 196} ${B - 96}L${X + 196} ${B - 112}Q${X + 204} ${B - 122} ${X + 212} ${B - 112}L${X + 212} ${B - 96}Z`, '#6a3e2a');
          [X - 40, X - 20, X + 250, X + 272, X + 294].forEach((x) => { s += path(`M${x} ${B + 4}Q${x - 13} ${B - 40} ${x} ${B - 96}Q${x + 13} ${B - 40} ${x} ${B + 4}Z`, '#3f5a2a') + path(`M${x} ${B - 96}Q${x + 13} ${B - 40} ${x} ${B + 4}Q${x + 4} ${B - 40} ${x} ${B - 96}Z`, '#2f4620'); });
          [[960, 618, 70], [1020, 612, 60], [1500, 600, 80]].forEach(([x, y, h]) => { s += tree(r, x, y, h, { cols: ['#8a9a62', '#6a7a4a', '#b0bc86'], trunk: '#5a4a3a', R: 0.36, tufts: 4 }); });
          // rangées de vigne qui suivent la colline : bandes de feuillage de plus en plus épaisses vers l'avant
          const rows = 15;
          for (let i = 0; i < rows; i++) {
            const u = i / (rows - 1), y0 = 650 + Math.pow(u, 1.5) * 150, w = 3 + u * 13, amp = 10 + u * 8, ph = u * 2.2, gid = p + 'vr' + i;
            const stops = Array.from({ length: 6 }, (_, k) => [k / 5, pick(r, leafC)]);
            s += `<defs>${lg(gid, stops, 1, 0)}</defs>`;
            let d = '';
            for (let x = -20; x <= 1620; x += 40) { const y = y0 + amp * Math.sin(x / 300 + ph) - (x > 900 ? (x - 900) * 0.03 * (1 - u) : 0); d += (x === -20 ? 'M' : 'L') + N(x) + ' ' + N(y); }
            s += path(d, 'none', ` stroke="#6a5a2a" stroke-width="${N(w + 3)}" stroke-linejoin="round" opacity=".35" transform="translate(0 ${N(w * 0.4)})"`) + path(d, 'none', ` stroke="url(#${gid})" stroke-width="${N(w)}" stroke-linecap="round" stroke-linejoin="round"`);
            if (u > 0.5) for (let x = -10; x < 1620; x += 60 - u * 20) { const y = y0 + amp * Math.sin(x / 300 + ph) - (x > 900 ? (x - 900) * 0.03 * (1 - u) : 0); s += rect(x, y - w * 0.5, 1.6 + u * 2, w * 1.2, '#5a3a22'); if (r() < 0.5) s += circ(x + w * 0.4, y + w * 0.45, 1.6 + u * 2.4, '#5b2a6e'); }
          }
          return s;
        }),
        // la route et le tracteur chargé de raisin
        t.art('road', (p) => path('M-20 812Q400 800 800 815T1620 806L1620 846Q1200 838 800 852T-20 848Z', '#c9a46a') + path('M-20 846Q400 840 800 852T1620 846L1620 852Q1200 846 800 858T-20 854Z', '#a8844a') + line('M-20 830Q400 818 800 833T1620 824', '#e8cc94', 3, ' stroke-dasharray="26 22"')),
        t.el('tractor', t.img(spr2('tractor'), { left: em(-240), top: em(740), width: em(180), height: em(110), '--x1': em(2100), animation: 'fhs-move 46s linear -14s infinite' })),
        t.still(`<image href="${spr2('tractor').slice(5, -2)}" x="300" y="740" width="180" height="110"/>`),
        // premier plan : pieds de vigne sur piquets, feuilles d'automne, grappes, tonneau
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = path('M-20 905L-20 852Q400 846 800 858T1620 850L1620 905Z', '#7a6a32') + grass(r, 120, { x0: -10, x1: 1610, y0: 856, y1: 905, h: [8, 20], c: ['#8a8a3a', '#a89a42', '#6a7a2a'], w: 2 });
          const trellis = (x0, x1, y) => {
            let q = '';
            for (let x = x0; x <= x1; x += 150) q += rect(x - 5, y - 150, 10, 160, '#7a5530') + rect(x - 5, y - 150, 4, 160, '#9a6e40');
            q += line(`M${x0} ${y - 120}L${x1} ${y - 116}`, '#8a8a8a', 1.4) + line(`M${x0} ${y - 70}L${x1} ${y - 66}`, '#8a8a8a', 1.4);
            for (let x = x0 + 20; x < x1; x += 46) { q += line(`M${x} ${y}Q${x - 8} ${y - 50} ${x + 6} ${y - 70}`, '#5a3a22', 6); }
            for (let i = 0; i < (x1 - x0) / 7; i++) { const x = rr(r, x0 - 10, x1 + 10), yy = y - rr(r, 60, 150); q += vleaf(x, yy, rr(r, 1.1, 1.7), rr(r, -40, 40), pick(r, leafC)); }
            for (let x = x0 + 30; x < x1; x += rr(r, 50, 80)) q += bunch(x, y - rr(r, 70, 95), rr(r, 1.1, 1.5), '#5b2a6e', '#6d2f80');
            return q;
          };
          s += trellis(-30, 300, 900) + trellis(1300, 1640, 905);
          // tonneau et caisse
          s += ell(1210, 896, 60, 8, 'rgba(0,0,0,.25)') + path('M1166 900Q1158 850 1166 800L1254 800Q1262 850 1254 900Z', '#8a5a34') + line('M1162 818H1258M1162 882H1258', '#4a4a4a', 5) + ell(1210, 800, 44, 10, '#a8743c') + ell(1210, 800, 36, 7, '#5a2a3a');
          return s;
        }),
        t.el('crate', t.img(spr2('crate'), { left: em(320), top: em(808), width: em(140), height: em(94) })),
        t.still(`<image href="${spr2('crate').slice(5, -2)}" x="320" y="808" width="140" height="94"/>`),
        t.el('bal', t.img(spr('hballoon2'), { left: em(260), top: em(150), width: em(90), height: em(130), '--by': em(-40), '--bx': em(30), animation: 'fhs-bob 12s ease-in-out infinite' })),
        t.still(`<image href="${spr('hballoon2').slice(5, -2)}" x="260" y="150" width="90" height="130"/>`),
        ...drift(t, 'bd', t.n('bd', 5, (r, i) => ({ x: -120, y: rr(r, 200, 320), w: 34, h: 18, x1: 1900, y1: rr(r, -50, 50), dur: rr(r, 26, 34), dl: -i * 6, wing: 'bird', wc: '#4a2a2a', flap: 0.6 }))),
        ...drift(t, 'lf', t.n('lf', 6, (r) => ({ x: rr(r, -40, 1600), y: -60, w: rr(r, 18, 26), y1: 1000, x1: rr(r, -200, 100), r1: rr(r, -400, 400), dur: rr(r, 10, 15), dl: -r() * 15, sw: rr(r, 2, 4), sr: 20, swd: 3, img: spr('maple', pick(r, ['#d0a030', '#d9822a', '#b8561e']), 0) }))),
      ];
    },
  });

  // ---------------- AUTOMNE 4 : verger (pommiers, épouvantail, corbeaux, écureuil) ----------------
  def('orchard', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const E0 = t.E;
      const appleTree = (r, x, b, h, big) => tree(r, x, b, h, { cols: ['#6aa83f', '#4a8a2e', '#98c860'], trunk: '#5a3a24', R: 0.38, ground: 'rgba(40,60,20,.25)', tufts: big ? 10 : 4, lobes: big ? [[-0.35, 0.1, 0.8], [0.35, 0.08, 0.85], [0, -0.22, 0.9]] : undefined, dots: { n: Math.round(h / (big ? 9 : 7)), r: Math.max(3, h / 55), c: ['#d62d20', '#e8452c', '#c21f1a', '#f2c230'], out: Math.round(h / 40) } });
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.85, o.bg3]])),
        ...movingSun(t, 'sun', 300, 150, 300, (x, y, p) => glow(p + 'g', x, y, 300, '#fff4c8', 0.7) + circ(x, y, 52, '#fff8dc')),
        ...clouds(t, 'cl', [{ x: -260, y: 90, k: 1.1, dx: 2000, dur: 120, dl: -40, c: '#ffffff', s: '#e3eef5' }, { x: -260, y: 210, k: 0.8, dx: 2000, dur: 95, dl: -80, c: '#ffffff', s: '#e3eef5' }]),
        t.still(cloud(1100, 110, 1.1, '#ffffff', '#e3eef5') + cloud(600, 220, 0.8, '#ffffff', '#e3eef5')),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = hill(r, { y: 590, amp: 80, n: 12 }, '#b9c47a', ' opacity=".8"');
          // grange rouge et silo
          s += ell(1340, 600, 110, 8, 'rgba(40,60,20,.25)') + rect(1260, 522, 120, 78, '#c8321e') + rect(1335, 522, 45, 78, 'rgba(0,0,0,.13)'); for (let k = 1; k < 8; k++) s += line(`M${1260 + k * 15} 522V600`, 'rgba(0,0,0,.12)', 1.2);
          s += path('M1252 524L1272 492L1320 470L1368 492L1388 524Z', '#5a2a24') + path('M1320 470L1368 492L1388 524L1320 524Z', 'rgba(0,0,0,.15)') + line('M1252 524L1272 492L1320 470L1368 492L1388 524', '#ffffff', 3) + rect(1310, 494, 20, 16, '#f3e3c3');
          s += rect(1296, 556, 48, 44, '#f3e3c3') + rect(1300, 560, 40, 40, '#c8321e') + line('M1300 560L1340 600M1340 560L1300 600', '#f3e3c3', 4);
          s += rect(1395, 490, 38, 110, '#d9d2c2') + rect(1418, 490, 15, 110, 'rgba(0,0,0,.1)') + path('M1395 492Q1414 464 1433 492Z', '#9a958a'); for (let k = 1; k < 5; k++) s += line(`M1395 ${490 + k * 22}H1433`, 'rgba(0,0,0,.1)', 1.5);
          s += hill(r, { y: 640, amp: 50, n: 14 }, '#9fb35a');
          for (let i = 0; i < 18; i++) { const x = 30 + i * 92 + rr(r, -10, 10); if (x > 640 && x < 960) continue; s += appleTree(r, x, 640 + (i % 2) * 4, 70); }
          for (let i = 0; i < 12; i++) { const x = 60 + i * 140 + rr(r, -10, 10); if (x > 600 && x < 1000) continue; s += appleTree(r, x, 676, 110); }
          s += hill(r, { y: 720, amp: 30, n: 12 }, '#8aa448');
          return s;
        }),
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = path('M-20 905L-20 790Q400 760 800 790T1620 780L1620 905Z', '#7a9a3c');
          s += grass(r, 220, { x0: -10, x1: 1610, y0: 790, y1: 900, h: [10, 26], c: ['#5f8a2e', '#6f9e34', '#8aaa44'], w: 2 });
          // grand pommier à gauche, échelle et panier
          s += appleTree(r, 200, 900, 620, 1);
          s += line('M450 900L512 610M486 900L548 610', '#8a5a2e', 7) + Array.from({ length: 9 }, (_, i) => line(`M${N(456 + i * 6.5)} ${N(870 - i * 31)}H${N(492 + i * 6.5)}`, '#8a5a2e', 5)).join('');
          s += path('M560 860L650 860L638 900L572 900Z', '#b07a43') + line('M566 872H644M570 886H640', '#8a5a2e', 3) + [580, 600, 620, 635, 590, 612, 628].map((x, i) => circ(x, i < 4 ? 852 : 842, 11, i % 2 ? '#d62d20' : '#e8452c')).join('');
          // citrouilles et brouette
          [[1080, 880, 30], [1130, 888, 22], [1040, 892, 18]].forEach(([x, y, z]) => { s += ell(x, y, z * 1.25, z, '#e8761c') + ell(x, y, z * 0.55, z, '#f08a24') + rect(x - 3, y - z - 10, 6, 12, '#4a6a2a'); });
          s += path('M1340 840L1470 840L1450 880L1360 880Z', '#7a8a9a') + line('M1470 845L1530 820', '#5a3a24', 7) + circ(1360, 888, 16, '#333333') + circ(1360, 888, 6, '#999999') + [1370, 1392, 1414, 1436, 1384, 1406, 1428].map((x, i) => circ(x, i < 4 ? 834 : 824, 11, i % 3 ? '#d62d20' : '#f2c230')).join('');
          // pommes tombées
          for (let i = 0; i < 26; i++) { const x = i % 2 ? rr(r, 50, 190) : rr(r, 420, 690), y = rr(r, 880, 900); s += circ(x, y, rr(r, 6, 9), pick(r, ['#d62d20', '#c21f1a', '#e8452c'])); }
          return s;
        }),
        t.el('sc', t.img(spr2('scarecrow'), { left: em(860), top: em(640), width: em(120), height: em(200), transformOrigin: '50% 100%', '--a': '2.5deg', animation: 'fhs-rock 5s ease-in-out infinite' })),
        t.still(`<image href="${spr2('scarecrow').slice(5, -2)}" x="860" y="640" width="120" height="200"/>`),
        t.el('sq', t.img(spr2('squirrel'), { left: em(1220), top: em(812), width: em(64), height: em(56), '--hy': em(-28), animation: 'fhs-hop 5s ease-in-out -1s infinite' })),
        t.still(`<image href="${spr2('squirrel').slice(5, -2)}" x="1220" y="812" width="64" height="56"/>`),
        // Isaac Newton, adossé au grand pommier, plongé dans son livre (toucher l'arbre au-dessus de lui : la pomme lui tombe dessus)
        t.el('nw', { position: 'absolute', left: em(212), top: em(688), width: em(220), height: em(220), transformOrigin: '10% 100%', '--a': '.8deg', animation: 'fhs-rock 7s ease-in-out infinite' },
          [E0('div', { key: 'b', 'data-fhnewton': '', style: t.img(spr2('newton'), { inset: 0 }) }), E0('div', { key: 'o', 'data-fhnewton-ouch': '', style: t.img(spr2('newtonOuch'), { inset: 0, opacity: 0 }) })]),
        t.still(`<image href="${spr2('newton').slice(5, -2)}" x="212" y="688" width="220" height="220"/>`),
        ...drift(t, 'cr', t.n('cr', 3, (r, i) => ({ x: -120, y: rr(r, 150, 300), w: 46, h: 24, x1: 1900, y1: rr(r, -60, 60), dur: rr(r, 22, 30), dl: -i * 9, wing: 'bird', wc: '#1d1b22', flap: 0.7 }))),
        ...drift(t, 'ap', t.n('ap', 4, (r, i) => ({ x: rr(r, 70, 175), y: rr(r, 420, 520), w: 16, y1: 900 - 470, dur: rr(r, 7, 11), dl: -i * 2.6, fade: true, ease: 'cubic-bezier(.5,0,1,.6)', img: spr('dot', '#d62d20') }))),
      ];
    },
  });

  // Isaac Newton assis contre le pommier, de profil vers la droite : perruque grise bouclée, jabot, habit brun à boutons d'or,
  // genoux relevés, bas blancs, souliers à boucle, un livre ouvert appuyé sur les genoux
  const NW = { wig: '#eeeae1', wigS: '#d3cbbd', wigD: '#b9af9c', skin: '#f2cda8', skinS: '#dcaa82', coat: '#5b2c28', coatS: '#43201c', coatL: '#7a443c', vest: '#9a6a34', gold: '#e8c158', ink: '#3a2a24', brows: '#a39a8e', sock: '#f7f3ea', sockS: '#dcd5c6', brch: '#3e2420', shoe: '#231c1f' };
  // une boucle de perruque : une boule et un petit croissant d'ombre qui dessine l'enroulement
  const nwCurl = (x, y, r) => circ(x, y, r, NW.wig) + path(`M${N(x - r * 0.75)} ${N(y)}Q${N(x - r * 0.1)} ${N(y + r * 0.95)} ${N(x + r * 0.75)} ${N(y + r * 0.1)}`, 'none', ` stroke="${NW.wigS}" stroke-width="${N(r * 0.32)}" stroke-linecap="round"`);
  function nwHead(ouch) {
    const C = NW;
    let s = '';
    // masse de la perruque derrière la tête : elle tombe sur le dos et contre l'arbre
    s += path('M52 40Q62 24 80 26Q94 28 96 42L92 52L70 56Q60 80 64 106Q58 124 44 122Q30 116 30 98Q28 70 38 54Q44 44 52 40Z', C.wigS);
    [[36, 66, 9], [33, 82, 9.5], [34, 98, 9.5], [40, 112, 9], [52, 118, 8.5]].forEach(([x, y, r]) => { s += nwCurl(x, y, r); });
    // cou, sous la mâchoire
    s += path('M70 76Q76 86 86 86L86 98L68 98Z', C.skinS);
    // visage de profil : front, nez long, lèvres fines, menton un peu pointu
    s += path('M66 50Q68 38 80 38Q90 39 90 48Q91 52 92 56Q95 62 98 67Q97 70 92 70Q92 73 91 74Q92 76 90 78Q91 82 88 85Q84 88 78 87Q70 84 66 74Z', C.skin);
    s += path('M90 78Q91 82 88 85Q84 88 78 87Q84 84 86 79Z', C.skinS, ' opacity=".6"');
    s += line('M92 70Q94 71 97 68', C.skinS, 1.2) + ell(85, 70, 4, 2.6, '#ee9c86', ' opacity=".4"');
    if (!ouch) {
      // il lit : paupière baissée vers le livre, sourcil gris, petit sourire pensif
      s += line('M82.5 59Q86 61.5 89 59.5', C.ink, 1.8) + line('M83.5 60.5L82.8 62.3M86 61.2L85.8 63', C.ink, 0.9);
      s += line('M81 53.5Q85.5 51.5 90 53.5', C.brows, 2.2);
      s += line('M88 77.5Q90 78 91 77', '#a5604c', 1.5);
    } else {
      // aïe : œil plissé, sourcil froncé, bouche grande ouverte
      s += line('M83 56.5L89 59.5L83 62.5', C.ink, 2.2);
      s += line('M81 51.5Q86 55 90.5 54', C.brows, 2.4);
      s += path('M86 75Q91 73 93 76Q93 82 89 82.5Q85.5 82 86 75Z', '#6e2222') + path('M87 80Q89.5 78.5 92 80.5Q90.5 82.5 89 82.5Q87.5 82 87 80Z', '#d65a5a');
      s += line('M97 54L102 51M98 59L104 58.5', '#ffffff', 1.6);
    }
    // dessus de la perruque : raie au milieu, bandeaux bouclés au-dessus du front, et longue mèche devant l'oreille qui tombe sur l'épaule
    s += path('M58 56Q56 36 72 30Q86 25 94 36Q97 42 94 47Q88 40 80 40Q72 41 70 50Q68 58 66 66Q60 64 58 56Z', C.wig);
    s += line('M80 27Q77 32 77 38', C.wigS, 1.6) + line('M70 34Q64 40 63 50M87 31Q92 34 94 41', C.wigS, 1.3);
    s += path('M62 54Q72 54 76 66Q80 82 78 100Q76 116 70 122Q58 122 56 108Q54 84 58 66Z', C.wig);
    [[70, 64, 7.5], [72, 78, 8], [73, 92, 8], [72, 106, 8.5], [66, 118, 8], [59, 106, 7.5], [58, 90, 7.5]].forEach(([x, y, r]) => { s += nwCurl(x, y, r); });
    if (ouch) s += path('M66 30Q68 18 77 18Q86 18 87 28Z', '#f19a8e') + path('M66 30Q68 18 77 18Q86 18 87 28', 'none', ' stroke="#c9645a" stroke-width="1.4"') + ell(73, 22.5, 3, 1.8, '#ffffff', ' opacity=".7"');
    return s;
  }
  Object.assign(SPR2, {
    newton: () => {
      const C = NW;
      let s = ell(110, 211, 100, 6, 'rgba(40,60,20,.3)');
      // jambe du fond (genou relevé) : culotte, bas blanc, soulier
      s += path('M74 168L128 104Q136 96 144 102Q150 108 146 116L98 196Z', C.brch);
      s += path('M134 112Q146 104 150 112Q160 140 166 196L154 198Q144 152 134 124Z', C.sockS);
      s += path('M150 194Q166 188 186 199Q190 207 184 209L152 209Q148 202 150 194Z', C.shoe) + rect(150, 202, 6, 7, '#7a1f1f') + rect(162, 194, 9, 6.5, 'none', ' stroke="#dfe3e8" stroke-width="1.8" rx="1"');
      // l'habit long, posé contre l'arbre, et ses pans dans l'herbe
      s += path('M24 112Q28 96 50 92L84 92Q98 98 100 118L104 172Q104 192 92 204L86 210L20 210Q14 170 24 112Z', C.coat);
      s += path('M24 112Q28 96 46 93Q34 112 34 144Q34 182 42 210L20 210Q14 170 24 112Z', C.coatS);
      s += path('M72 96L88 96L94 168L80 172Z', C.vest) + line('M72 96L80 172', 'rgba(0,0,0,.25)', 2);
      for (let i = 0; i < 5; i++) s += circ(82 + i * 1.6, 108 + i * 14, 2.2, C.gold);
      s += path('M30 166L56 163L56 172L30 175Z', C.coatS) + [35, 43, 51].map(x => circ(x, 169, 1.8, C.gold)).join('');
      // jambe de devant : la cuisse sort de sous l'habit et monte jusqu'au genou, le bas redescend jusqu'au soulier
      s += path('M58 172Q88 136 114 112Q124 103 134 107Q143 113 139 124Q118 156 96 198L70 204Z', '#4f2c27');
      s += path('M66 164Q90 136 114 112Q124 103 134 107Q124 109 117 118Q96 140 74 166Z', '#5e3730') + line('M96 150Q104 146 112 148', '#3e2420', 1.6, ' opacity=".7"');
      s += path('M126 118Q136 110 140 118Q148 146 152 198L138 200Q134 160 124 130Z', C.sock) + path('M140 120Q148 146 152 198L146 199Q142 152 136 128Z', C.sockS) + line('M123 116Q130 108 139 113', C.gold, 3.2);
      s += path('M136 197Q154 190 174 201Q178 209 172 211L138 211Q134 204 136 197Z', C.shoe) + rect(136, 204, 6, 7, '#7a1f1f') + rect(150, 196, 9, 6.5, 'none', ' stroke="#dfe3e8" stroke-width="1.8" rx="1"');
      // pan de devant de l'habit, qui retombe sur le haut de la cuisse
      s += path('M86 150Q98 164 104 176Q104 194 92 204L86 210L48 210Q52 184 66 166Q76 156 86 150Z', C.coat) + path('M86 150Q98 164 104 176Q104 194 92 204L86 210', 'none', ' stroke="#3a1a17" stroke-width="2"') + line('M62 186Q74 176 88 172', C.coatS, 2, ' opacity=".7"');
      // jabot de dentelle
      s += path('M70 90L88 90L90 106Q84 120 78 114Q70 120 67 106Z', '#ffffff') + line('M74 98Q78 106 76 114M83 98Q84 106 81 113', '#d8d3ca', 1.2);
      // le livre ouvert, appuyé contre les genoux ; la main du fond le tient par le haut
      s += `<g transform="translate(112 124) rotate(-38)">` + rect(-26, -15, 52, 29, '#6b1f1f', ' rx="2"') + path('M-24 -13Q-12 -16 0 -12L0 12Q-12 9 -24 12Z', '#fbf5e4') + path('M0 -12Q12 -16 24 -13L24 12Q12 9 0 12Z', '#efe5cc') + line('M0 -12V12', '#c9bb98', 1.2)
        + [-7, -2, 3, 8].map(y => line(`M-20 ${y}H-5M5 ${y}H20`, '#bdb196', 1)).join('') + '</g>';
      s += ell(127, 104, 5.5, 4.5, C.skinS) + line('M124 102Q127 100 130 102', '#c9946c', 1);
      // bras de devant : manche, grand revers, dentelle, main qui tient le bas du livre
      s += line('M86 106Q90 128 98 138', C.coat, 16) + line('M98 138L108 136', C.coat, 14);
      s += line('M90 112Q93 126 98 133', C.coatL, 3, ' opacity=".5"');
      s += line('M103 137L111 135', C.coatL, 13) + path('M111 129Q118 130 118 136Q115 141 111 140Z', '#ffffff');
      s += ell(118, 135, 6, 5.2, C.skin) + line('M114.5 132.5Q118 130.5 121.5 132.5', C.skinS, 1.1);
      return svg('0 0 220 220', s + nwHead(false));
    },
    newtonOuch: () => svg('0 0 220 220', nwHead(true)),
  });

  Object.assign(SPR2, {
    cabin: (c) => svg('0 0 70 90', line('M35 0V22', '#3b3b44', 4) + rect(20, 18, 30, 8, '#3b3b44', ' rx="2"') + rect(6, 26, 58, 58, c, ' rx="10"') + rect(12, 34, 46, 26, '#cfe8ff', ' rx="5"') + rect(12, 34, 46, 26, 'none', ' stroke="#ffffff" stroke-opacity=".5" stroke-width="2" rx="5"') + rect(6, 70, 58, 6, 'rgba(0,0,0,.15)')),
    skier: (c) => svg('-10 -10 120 130', `<g transform="rotate(37 50 80)">${line('M-6 82L104 82', '#3b3b44', 4)}${line('M100 82Q106 82 108 76', '#3b3b44', 4)}</g>` + line('M52 78L62 62L50 50', '#2b3a55', 8) + line('M42 74L52 62', '#2b3a55', 8) + line('M50 50L60 28', c, 13) + line('M58 34L72 46L68 58', c, 6) + line('M68 58L46 92', '#5a5a64', 2.2) + line('M56 36L44 54L34 72', c, 6) + line('M34 72L20 70', '#5a5a64', 2.2) + circ(66, 16, 9, '#f1c9a0') + path('M57 13Q66 1 75 13Z', '#e63946') + rect(62, 12, 12, 4, '#3b3b44', ' rx="2"')),
    snowman: () => svg('0 0 90 130', circ(45, 98, 30, '#c9d8ec') + circ(42, 95, 28, '#f7fbff') + circ(45, 56, 22, '#c9d8ec') + circ(43, 54, 20.5, '#f7fbff') + circ(45, 24, 16, '#c9d8ec') + circ(43.5, 22.5, 15, '#f7fbff') + circ(39, 21, 2.2, '#1b1b1b') + circ(51, 21, 2.2, '#1b1b1b') + path('M45 25L60 28L45 29Z', '#f08a24')
      + rect(30, 2, 30, 10, '#1b1b1b') + rect(25, 10, 40, 4, '#1b1b1b') + path('M26 40Q45 48 64 40L64 47Q45 54 26 47Z', '#e63946') + rect(56, 44, 8, 22, '#e63946') + circ(45, 54, 2.4, '#1b1b1b') + circ(45, 64, 2.4, '#1b1b1b') + line('M24 56L4 42M66 56L86 44', '#6b4128', 3)),
    bear: () => svg('0 0 160 90', ell(78, 48, 56, 30, '#f4f6f2') + ell(132, 36, 20, 16, '#f4f6f2') + ell(148, 40, 9, 7, '#f4f6f2') + circ(152, 38, 2.6, '#1b1b1b') + circ(136, 30, 2.4, '#1b1b1b') + circ(124, 22, 5, '#e8ebe5')
      + rect(30, 62, 18, 26, '#eceee8', ' rx="7"') + rect(56, 64, 18, 24, '#e2e5de', ' rx="7"') + rect(92, 62, 18, 26, '#eceee8', ' rx="7"') + rect(112, 60, 18, 28, '#e2e5de', ' rx="7"') + ell(70, 56, 40, 10, 'rgba(160,180,200,.18)')),
    skater: (c, s) => svg('0 0 60 100', circ(32, 14, 9, '#f1c9a0') + path('M24 10Q32 0 40 10Z', s) + path('M22 26L42 26L46 58L18 58Z', c) + line('M24 32L8 46M40 32L56 40', c, 6) + rect(18, 56, 28, 8, s)
      + line('M26 64L20 88M38 64L46 86', '#2b2f45', 7) + line('M12 92L28 92M40 90L56 90', '#c9d3e0', 3)),
    stall: (a, b) => svg('0 0 200 170', rect(14, 60, 172, 104, '#8a5a34') + [0, 1, 2, 3, 4, 5, 6].map(i => rect(14, 70 + i * 14, 172, 2, '#6f4628')).join('') + rect(30, 82, 140, 50, '#ffcf7a') + rect(30, 120, 140, 14, '#6b4128')
      + path('M2 64L100 6L198 64Z', '#7a4a2a') + path('M0 66Q100 52 200 66L200 74Q100 60 0 74Z', '#ffffff') + Array.from({ length: 8 }, (_, i) => path(`M${18 + i * 21} 60L${28 + i * 21} 60L${28 + i * 21} 80Q${23 + i * 21} 86 ${18 + i * 21} 80Z`, i % 2 ? a : b)).join('')
      + [50, 80, 110, 140].map((x, i) => circ(x, 112, 7, ['#e63946', '#ffd166', '#5ee38a', '#f08a24'][i])).join('')),
  });

  // ---------------- HIVER 2 : village de montagne (téléphérique, skieur, chalets, bonhomme de neige) ----------------
  def('alpine', {
    base: (o) => o.bg1,
    layers: (t, o) => [
      t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.55, o.bg1], [0.8, o.bg3]])),
      ...movingSun(t, 'sun', 1300, 140, 260, (x, y, p) => glow(p + 'g', x, y, 260, '#ffffff', 0.7) + circ(x, y, 46, '#fffbea')),
      ...clouds(t, 'cl', [{ x: -260, y: 80, k: 1, dx: 2000, dur: 140, dl: -50, c: '#ffffff', s: '#dbe8f6' }]),
      t.still(cloud(700, 110, 1, '#ffffff', '#dbe8f6')),
      t.art('mount', (p) => {
        const r = t.r('mo');
        let s = mountains(r, p + 'm1', { y: 600, amp: 380, n: 6, valley: 0.5, fill: '#8fb3d8', shade: 'rgba(40,70,120,.25)', snow: '#f4f9ff', snowLine: 0.55, haze: '#cfe2f4', hazeA: 0.6 });
        s += mountains(r, p + 'm2', { y: 690, amp: 220, n: 8, valley: 0.6, fill: '#6f97c2', shade: 'rgba(20,40,80,.25)', snow: '#e8f1fb', snowLine: 0.45, haze: '#dbe9f6', hazeA: 0.5 });
        for (let i = 0; i < 46; i++) { const x = rr(r, 640, 1620), y = rr(r, 650, 700); if (x < 1000 && r() < 0.6) continue; s += fir(r, x, y, rr(r, 36, 66), { c: '#2b4f5c', snow: '#eef5fd', rows: 6 }); }
        // pylônes en treillis et câble du téléphérique vers le sommet de droite
        s += line('M1640 360L860 640', '#3b3b44', 2.6) + line('M1640 380L880 652', '#3b3b44', 1.6, ' opacity=".6"');
        [[1460, 425, 200], [1150, 537, 150]].forEach(([x, y, h]) => { s += line(`M${x - 4} ${y}L${x - 14} ${y + h}M${x + 4} ${y}L${x + 14} ${y + h}`, '#4a4a55', 4); for (let k = 0; k < 6; k++) { const a = y + h * k / 6, b = y + h * (k + 1) / 6, wa = 4 + 10 * k / 6, wb = 4 + 10 * (k + 1) / 6; s += line(`M${N(x - wa)} ${N(a)}L${N(x + wb)} ${N(b)}M${N(x + wa)} ${N(a)}L${N(x - wb)} ${N(b)}`, '#4a4a55', 1.5); } s += line(`M${x - 22} ${y}H${x + 22}`, '#4a4a55', 5) + circ(x - 16, y - 3, 3, '#4a4a55') + circ(x + 16, y - 3, 3, '#4a4a55'); });
        s += rect(840, 630, 80, 50, '#8a5a34') + rect(890, 630, 30, 50, 'rgba(0,0,0,.15)') + path('M830 634L880 602L930 634Z', '#f4f9ff') + rect(852, 644, 18, 14, '#ffd27a');
        return s;
      }),
      t.el('cab', t.img(spr2('cabin', '#e63946'), { left: em(1560), top: em(368), width: em(60), height: em(78), '--x1': em(-700), '--y1': em(252), animation: 'fhs-move 32s ease-in-out infinite alternate' })),
      t.el('cab2', t.img(spr2('cabin', '#f2b84a'), { left: em(1180), top: em(505), width: em(60), height: em(78), '--x1': em(380), '--y1': em(-137), animation: 'fhs-move 32s ease-in-out infinite alternate' })),
      t.still(`<image href="${spr2('cabin', '#e63946').slice(5, -2)}" x="1300" y="460" width="60" height="78"/>`),
      // flanc de montagne à gauche avec sa piste de ski
      t.art('slope', (p) => {
        const r = t.r('sl');
        const F = 'M-20 905L-20 330Q60 300 150 352Q330 470 520 620Q640 712 760 905Z';
        let s = `<defs>${lg(p + 'f', [[0, '#f6faff'], [1, '#d8e6f6']], 1, 1)}<clipPath id="${p}c"><path d="${F}"/></clipPath></defs>` + path(F, `url(#${p}f)`);
        s += `<g clip-path="url(#${p}c)">`;
        // rochers et ombres bleues
        s += path('M60 380L130 420L90 450L40 430Z', '#7a8aa0') + path('M60 380L130 420L100 420Z', '#9aaabf') + path('M-20 520Q120 560 260 650Q160 640 -20 600Z', '#c9d9ee', ' opacity=".8"');
        // piste damée et traces
        s += path('M60 380Q300 520 600 790L740 790Q420 520 140 360Z', '#ffffff') + [0, 1, 2].map(k => path(`M${90 + k * 16} 385Q${330 + k * 18} 530 ${640 + k * 22} 800`, 'none', ' stroke="#d4e2f2" stroke-width="2" stroke-dasharray="14 8"')).join('');
        // sapins enneigés le long de la piste
        for (let i = 0; i < 26; i++) { const u = rr(r, 0.05, 0.95), x = 40 + u * 560 - rr(r, 70, 200), y = 360 + u * 420 + rr(r, 20, 60); s += fir(r, x, y, rr(r, 60, 110), { c: '#24504a', snow: '#f4f9ff', light: 'rgba(255,255,255,.1)' }); }
        for (let i = 0; i < 8; i++) { const u = rr(r, 0.4, 0.9), x = 40 + u * 560 + rr(r, 120, 200), y = 360 + u * 420 + rr(r, 30, 70); s += fir(r, x, y, rr(r, 50, 80), { c: '#24504a', snow: '#f4f9ff' }); }
        return s + '</g>';
      }),
      // skieur qui descend la piste
      t.el('ski', t.img(spr2('skier', '#3a7bd5'), { left: em(70), top: em(318), width: em(100), height: em(108), '--x1': em(520), '--y1': em(400), animation: 'fhs-move 8s cubic-bezier(.4,0,.8,.6) -2s infinite' })),
      t.art('village', (p) => {
        const r = t.r('vi');
        let s = path('M600 905L640 770Q900 730 1200 750Q1420 740 1620 760L1620 905Z', '#eef5fd');
        // église : clocher derrière la nef, flèche, horloge
        const CX = 1010, CB = 778;
        s += rect(CX + 30, CB - 160, 34, 160, '#f2ece2') + rect(CX + 52, CB - 160, 12, 160, 'rgba(60,60,90,.12)') + rect(CX + 39, CB - 140, 16, 20, '#4a4a5a') + circ(CX + 47, CB - 100, 9, '#ffffff') + circ(CX + 47, CB - 100, 9, 'none', ' stroke="#4a4a5a" stroke-width="2"') + path(`M${CX + 26} ${CB - 158}L${CX + 47} ${CB - 222}L${CX + 68} ${CB - 158}Z`, '#5a4a5a') + path(`M${CX + 47} ${CB - 222}L${CX + 68} ${CB - 158}L${CX + 47} ${CB - 158}Z`, 'rgba(0,0,0,.2)') + path(`M${CX + 26} ${CB - 158}L${CX + 47} ${CB - 190}L${CX + 40} ${CB - 158}Z`, '#f4f9ff') + line(`M${CX + 47} ${CB - 222}V${CB - 236}M${CX + 42} ${CB - 230}H${CX + 52}`, '#5a4a5a', 2);
        s += rect(CX - 60, CB - 70, 100, 70, '#f6f0e6') + path(`M${CX - 68} ${CB - 66}L${CX - 10} ${CB - 110}L${CX + 48} ${CB - 66}Z`, '#6b3a22') + path(`M${CX - 70} ${CB - 64}L${CX - 10} ${CB - 112}L${CX + 50} ${CB - 64}L${CX + 40} ${CB - 62}L${CX - 10} ${CB - 98}L${CX - 60} ${CB - 62}Z`, '#ffffff') + path(`M${CX - 22} ${CB}L${CX - 22} ${CB - 26}Q${CX - 10} ${CB - 38} ${CX + 2} ${CB - 26}L${CX + 2} ${CB}Z`, '#6b3a22') + [CX - 46, CX + 16].map(x => path(`M${x} ${CB - 30}L${x} ${CB - 46}Q${x + 7} ${CB - 54} ${x + 14} ${CB - 46}L${x + 14} ${CB - 30}Z`, '#ffd27a')).join('');
        [[1110, 792, 110, 70, '#9a5a34'], [1236, 780, 90, 80, '#b0703e'], [1340, 794, 120, 64, '#8a4a2a'], [1480, 786, 100, 74, '#a8683a'], [760, 800, 100, 62, '#9a5a34'], [880, 790, 86, 70, '#b0703e']].forEach(([x, b, w, h, wall]) => { s += ell(x + w / 2 + 10, b + 3, w * 0.62, 8, 'rgba(70,100,150,.18)') + house(r, x, b, w, h, { wall, roof: '#6b3a22', snow: '#ffffff', win: '#ffd27a' }); });
        // clôtures de bois à moitié enfouies
        for (let x = 640; x < 1600; x += 34) s += rect(x, 818 + Math.sin(x / 90) * 4, 6, 26, '#7a5530') + rect(x - 1, 816 + Math.sin(x / 90) * 4, 8, 4, '#ffffff');
        s += line('M640 828Q1100 836 1600 826', '#7a5530', 4);
        s += hill(r, { y: 845, amp: 22, n: 12 }, '#f7fbff') + hill(r, { y: 878, amp: 16, n: 10 }, '#ffffff');
        [[1560, 905, 300], [1450, 910, 200]].forEach(([x, y, h]) => { s += fir(r, x, y, h, { c: '#1f4a44', snow: '#f4f9ff', light: 'rgba(255,255,255,.1)' }); });
        return s;
      }),
      ...smoke(t, 'fume1', 1290, 690, 5), ...smoke(t, 'fume2', 1405, 700, 5),
      t.art('smsh', () => ell(748, 893, 46, 7, 'rgba(90,120,170,.25)')),
      t.el('sm', t.img(spr2('snowman'), { left: em(700), top: em(780), width: em(80), height: em(115), transformOrigin: '50% 100%', '--a': '2deg', animation: 'fhs-rock 6s ease-in-out infinite' })),
      t.still(`<image href="${spr2('snowman').slice(5, -2)}" x="700" y="780" width="80" height="115"/>`),
      ...snowfall(t, 'sn', { far: 20, near: 6, crystals: 3 }),
    ],
  });

  // ---------------- HIVER 3 : nuit polaire (aurores, banquise, igloo, ours polaire, harfang) ----------------
  def('polar', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const aur = cached('aur-polar', () => auroraSvg(41, { y: 240, tilt: 80, low: '#6dffb0', mid: '#38d8ff', top: '#ff6bd5' }));
      // iceberg à facettes : face éclairée, face à l'ombre, partie immergée
      const berg = (x, y, w, h, flip) => {
        const k = flip ? -1 : 1, P0 = [x - w / 2, y], P1 = [x - w * 0.32 * k, y - h * 0.55], P2 = [x - w * 0.08 * k, y - h], P3 = [x + w * 0.12 * k, y - h * 0.82], P4 = [x + w * 0.34 * k, y - h * 0.4], P5 = [x + w / 2, y];
        const pt = (a) => N(a[0]) + ' ' + N(a[1]);
        return path(`M${pt([x - w * 0.55, y])}L${pt([x - w * 0.3, y + h * 0.5])}L${pt([x + w * 0.25, y + h * 0.55])}L${pt([x + w * 0.6, y])}Z`, '#2a6a8a', ' opacity=".55"')
          + path(`M${pt(P0)}L${pt(P1)}L${pt(P2)}L${pt(P3)}L${pt(P4)}L${pt(P5)}Z`, '#dfeefc')
          + path(`M${pt(P2)}L${pt(P3)}L${pt(P4)}L${pt(P5)}L${pt([x + w * 0.05 * k, y])}L${pt([x - w * 0.02 * k, y - h * 0.5])}Z`, '#9cc2e4')
          + path(`M${pt(P1)}L${pt(P2)}L${pt([x - w * 0.02 * k, y - h * 0.5])}L${pt([x - w * 0.2 * k, y])}L${pt(P0)}Z`, '#f4faff')
          + path(`M${pt([x - w / 2 - 6, y])}Q${pt([x, y - 6])} ${pt([x + w / 2 + 6, y])}Q${pt([x, y + 5])} ${pt([x - w / 2 - 6, y])}Z`, '#ffffff', ' opacity=".7"');
      };
      // plaque de banquise flottante : dessus enneigé, tranche bleue, reflet sombre
      const floe = (r, x, y, w, h) => {
        const n = 11, a0 = r() * 6.28, pts = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2, k = rr(r, 0.78, 1.08); return [x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k]; });
        const d = (dy) => 'M' + pts.map(([u, v]) => N(u) + ' ' + N(v + dy)).join('L') + 'Z';
        return path(d(h * 1.0), '#0e2238', ' opacity=".45"') + path(d(h * 0.38), '#4f86b4') + path(d(h * 0.2), '#7fb0dc') + path(d(0), '#e8f2fc') + path(`M${N(x - w * 0.3)} ${N(y - h * 0.1)}L${N(x + w * 0.1)} ${N(y - h * 0.3)}L${N(x + w * 0.25)} ${N(y)}L${N(x - w * 0.1)} ${N(y + h * 0.15)}Z`, '#ffffff', ' opacity=".6"');
      };
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.85, o.bg3]]) + starsSvg(t.r('st'), 200, { y1: 480 })),
        twinkles(t, 'tw', 16, [40, 20, 1560, 420]),
        shooting(t, 'sh', 1300, 90, -420, 160, 13, 2),
        t.el('aur', t.img(aur, { left: em(-120), top: em(-20), width: em(1840), height: em(500), '--o0': 0.5, '--bx': em(70), '--by': em(14), animation: 'fhs-tw 8s ease-in-out infinite, fhs-bob 24s ease-in-out infinite' })),
        t.still(`<image href="${aur.slice(5, -2)}" x="-120" y="-20" width="1840" height="500" preserveAspectRatio="none"/>`),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = mountains(r, p + 'm', { y: 600, amp: 190, n: 9, valley: 0.6, fill: '#6f8cbc', shade: 'rgba(20,30,80,.3)', snow: '#e6f0fb', snowLine: 0.7, haze: '#2b4a7a', hazeA: 0.5 });
          // glacier qui descend dans la mer
          s += path('M-20 600L-20 560Q120 540 260 566Q330 580 380 600Z', '#dce9f8') + path('M1240 600Q1300 572 1420 560Q1540 552 1620 566L1620 600Z', '#dce9f8') + rect(-20, 598, 400, 10, '#8fb4dc') + rect(1240, 598, 380, 10, '#8fb4dc');
          return s;
        }),
        t.art('sea', (p) => {
          const r = t.r('se');
          let s = `<defs>${lg(p + 'sea', [[0, '#1e4268'], [0.5, '#132c4a'], [1, '#0a1628']])}</defs>` + rect(-10, 606, 1620, 300, `url(#${p}sea)`);
          // reflet de l'aurore : rideaux verticaux très doux
          s += `<defs>${lg(p + 'ar', [[0, '#6dffb0', 0.3], [1, '#38d8ff', 0]])}</defs>`;
          for (let i = 0; i < 40; i++) { const x = rr(r, -10, 1600); s += rect(x, 608, rr(r, 4, 14), rr(r, 60, 150), `url(#${p}ar)`, ` opacity="${N(rr(r, 0.3, 0.8))}"`); }
          for (let i = 0; i < 40; i++) s += ell(rr(r, 0, 1600), rr(r, 620, 780), rr(r, 30, 110), 1.2, pick(r, ['#a8c8ff', '#6dffb0']), ` opacity="${N(rr(r, 0.12, 0.3))}"`);
          s += berg(300, 652, 220, 110) + berg(1180, 640, 170, 86) + berg(1430, 660, 120, 50);
          s += floe(r, 640, 700, 180, 26) + floe(r, 980, 720, 240, 30) + floe(r, 470, 752, 120, 18) + floe(r, 1250, 760, 150, 20);
          // phoque sur la plaque du milieu
          s += path('M930 712Q940 690 970 692Q1010 694 1030 710Q1000 718 960 716Q940 716 930 712Z', '#6a7488') + circ(940, 696, 11, '#6a7488') + circ(936, 694, 1.8, '#1b1b1b') + path('M1024 708L1042 700L1040 714Z', '#5a6478') + ell(975, 712, 30, 4, '#4a5468', ' opacity=".4"');
          return s;
        }),
        t.art('shelf', (p) => {
          const r = t.r('sh');
          // grande banquise du premier plan : dessus, falaise bleue, congères, ombres
          const L = 'M-20 905L-20 776Q160 764 340 772Q520 780 650 800Q700 830 720 905Z', R = 'M860 905Q880 840 930 806Q1100 778 1300 776Q1480 772 1620 780L1620 905Z';
          let s = `<defs>${lg(p + 'cl', [[0, '#7fb0dc'], [1, '#3a6a9a']])}</defs>`;
          s += path('M-20 905L-20 790Q160 778 340 786Q520 794 650 814Q700 844 720 905Z', `url(#${p}cl)`) + path('M860 905Q880 854 930 820Q1100 792 1300 790Q1480 786 1620 794L1620 905Z', `url(#${p}cl)`);
          s += `<defs>${lg(p + 'top', [[0, '#f4f9ff'], [1, '#d6e4f4']])}</defs>` + path(L.replace('Q700 830 720 905', 'Q700 830 708 905'), `url(#${p}top)`, ' transform="translate(0 -12)"') + path(R, `url(#${p}top)`, ' transform="translate(0 -12)"');
          // congères (ombres bleues allongées)
          for (let i = 0; i < 14; i++) { const x = pick(r, [rr(r, 0, 620), rr(r, 940, 1600)]), y = rr(r, 790, 890), w = rr(r, 60, 180); s += path(`M${N(x)} ${N(y)}Q${N(x + w * 0.4)} ${N(y - 10)} ${N(x + w)} ${N(y)}Q${N(x + w * 0.5)} ${N(y + 5)} ${N(x)} ${N(y)}Z`, '#b9cfe8', ' opacity=".7"'); }
          for (let i = 0; i < 70; i++) s += circ(rr(r, -10, 1610), rr(r, 790, 900), rr(r, 0.8, 2), '#ffffff', ' opacity=".8"');
          // igloo en blocs de neige, entrée en tunnel éclairée, ombre au sol
          const ix = 1300, iy = 812, R0 = 110;
          s += ell(ix + 30, iy + 4, R0 * 1.25, 16, '#9db8d8', ' opacity=".6"');
          s += `<defs>${rg(p + 'ig', [[0, '#ffffff'], [0.7, '#e6f0fb'], [1, '#bcd2ea']], 0.35, 0.3, 0.8)}<clipPath id="${p}ic"><path d="M${ix - R0} ${iy}A${R0} ${R0 * 0.9} 0 0 1 ${ix + R0} ${iy}Z"/></clipPath></defs>`;
          s += path(`M${ix - R0} ${iy}A${R0} ${R0 * 0.9} 0 0 1 ${ix + R0} ${iy}Z`, `url(#${p}ig)`) + `<g clip-path="url(#${p}ic)">`;
          for (let k = 1; k < 6; k++) { const y = iy - k * R0 * 0.9 / 5.6, hw = R0 * Math.sqrt(1 - Math.pow((iy - y) / (R0 * 0.9), 2)); s += line(`M${N(ix - hw)} ${N(y)}Q${N(ix)} ${N(y - 6)} ${N(ix + hw)} ${N(y)}`, '#a9c1dc', 2); const n = Math.max(2, Math.round(hw / 24)); for (let j = 0; j <= n; j++) { const xx = ix - hw + (2 * hw) * (j + (k % 2) * 0.5) / n, y0 = iy - (k - 1) * R0 * 0.9 / 5.6; if (xx < ix + hw) s += line(`M${N(xx)} ${N(y0)}V${N(y)}`, '#a9c1dc', 1.6); } }
          s += rect(ix + 20, iy - R0, R0, R0, 'rgba(70,110,170,.12)') + '</g>';
          s += path(`M${ix - 54} ${iy + 6}L${ix - 54} ${iy - 34}Q${ix - 54} ${iy - 66} ${ix - 14} ${iy - 66}L${ix + 4} ${iy - 66}Q${ix + 20} ${iy - 50} ${ix + 20} ${iy - 30}L${ix + 20} ${iy + 6}Z`, '#f2f8ff') + line(`M${ix - 54} ${iy - 34}H${ix + 20}`, '#a9c1dc', 1.6);
          s += path(`M${ix - 40} ${iy + 6}L${ix - 40} ${iy - 24}Q${ix - 40} ${iy - 46} ${ix - 18} ${iy - 46}Q${ix + 4} ${iy - 46} ${ix + 4} ${iy - 24}L${ix + 4} ${iy + 6}Z`, '#ffc86e');
          s += glow(p + 'gl', ix - 18, iy - 10, 120, '#ffc86e', 0.45);
          // traîneau à côté de l'igloo
          s += line('M1080 846Q1084 856 1100 856H1200Q1214 856 1218 846', '#5a3a24', 4) + rect(1100, 826, 100, 14, '#8a5a34', ' rx="3"') + line('M1110 840V856M1190 840V856', '#5a3a24', 4) + rect(1110, 808, 70, 20, '#c8461d', ' rx="4"') + line('M1110 818H1180', '#a8341a', 2);
          return s;
        }),
        t.el('bear', t.img(spr2('bear'), { left: em(80), top: em(708), width: em(150), height: em(84), '--x1': em(360), animation: 'fhs-move 60s ease-in-out infinite alternate' })),
        t.still(`<image href="${spr2('bear').slice(5, -2)}" x="200" y="708" width="150" height="84"/>`),
        t.el('glow', { position: 'absolute', left: em(1180), top: em(720), width: em(200), height: em(110), background: 'radial-gradient(closest-side, rgba(255,200,110,.4), rgba(255,200,110,0))', '--o0': 0.6, animation: 'fhs-tw 3.6s ease-in-out infinite' }),
        ...smoke(t, 'sm', 1316, 690, 5, '#e9f1fb'),
        ...drift(t, 'ow', t.n('ow', 1, () => ({ x: -120, y: 300, w: 60, h: 30, x1: 1900, y1: -80, dur: 34, dl: -10, wing: 'bird', wc: '#f4f6f2', flap: 0.8 }))),
        ...snowfall(t, 'sn', { far: 18, near: 5, crystals: 2 }),
      ];
    },
  });

  // ---------------- HIVER 4 : patinoire en ville (patineurs, chalets du marché, guirlandes) ----------------
  def('skating', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const bulbs = ['#ffd166', '#ff6b6b', '#5ee38a', '#5aa9ff', '#ffffff'];
      // chalet du marché de Noël : planches, toit enneigé, auvent festonné, comptoir éclairé, guirlande
      const chalet = (a, b, goods) => cached('chalet2|' + a + b + goods, () => svg('0 0 220 200',
        `<defs>${lg('in', [[0, '#ffe2a0'], [1, '#ffb85c']])}</defs>`
        + path('M18 70L202 70L202 196L18 196Z', '#7a4a2c') + Array.from({ length: 9 }, (_, i) => rect(18, 78 + i * 13, 184, 2, '#5f3820')).join('') + rect(150, 70, 52, 126, 'rgba(0,0,0,.18)')
        + rect(34, 96, 152, 62, 'url(#in)') + rect(34, 96, 152, 62, 'none', ' stroke="#4a2a18" stroke-width="5"')
        + (goods === 'mug' ? [52, 78, 104, 130, 156].map((x, i) => rect(x, 124, 16, 18, ['#e63946', '#ffffff', '#2f9e44', '#ffffff', '#e63946'][i], ' rx="3"') + line(`M${x + 16} 128q7 0 7 6q0 6 -7 6`, '#7a4a2c', 2.5)).join('')
          : goods === 'ginger' ? [56, 92, 128, 164].map((x) => circ(x, 122, 8, '#b5652a') + path(`M${x - 10} 128L${x + 10} 128L${x + 7} 146L${x - 7} 146Z`, '#b5652a') + line(`M${x - 4} 134H${x + 4}`, '#ffffff', 2)).join('')
          : [54, 82, 110, 138, 166].map((x, i) => circ(x, 132, 10, ['#e63946', '#ffd166', '#5ee38a', '#5aa9ff', '#ff8ad8'][i]) + rect(x - 2, 120, 4, 4, '#c9c9c9')).join(''))
        + rect(26, 154, 168, 12, '#5a3420') + rect(26, 154, 168, 4, '#8a5a34')
        + path('M4 74L110 14L216 74Z', '#5a3420') + path('M0 76L110 10L220 76L214 82L110 22L6 82Z', '#4a2a18')
        // neige sur le toit
        + path('M2 74L110 8L218 74Q206 70 196 78Q184 70 170 76Q156 64 140 72Q124 60 110 66Q94 58 80 70Q64 62 50 74Q36 66 24 78Q12 70 2 74Z', '#f4f8ff') + path('M110 8L218 74Q206 70 196 78Q184 70 170 76Q156 64 140 72L110 22Z', '#dde6f4')
        + Array.from({ length: 10 }, (_, i) => path(`M${20 + i * 18} 82L${38 + i * 18} 82L${38 + i * 18} 96Q${29 + i * 18} 104 ${20 + i * 18} 96Z`, i % 2 ? a : b)).join('')
        + path('M20 86Q65 100 110 86T200 86', 'none', ' stroke="#2a2a30" stroke-width="1.5"') + [30, 52, 74, 96, 118, 140, 162, 184].map((x, i) => circ(x, 92 + Math.sin(i * 1.1) * 3, 4, bulbs[i % 5])).join('')));
      const STALLS = [[10, 540, '#e63946', '#ffffff', 'mug'], [215, 556, '#2f9e44', '#ffffff', 'ginger'], [1195, 556, '#e63946', '#ffd166', 'ball'], [1400, 540, '#2f9e44', '#ffffff', 'mug']], SW = 190, SH = 173;
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.72, o.bg3]]) + starsSvg(t.r('st'), 90, { y1: 300 }) + moonSvg(p + 'mo', 1320, 120, 38, '#fffbea', '#e8dcb8', 0.35)),
        t.art('town', (p) => {
          const r = t.r('to');
          let s = '';
          // rangée de maisons de ville anciennes (pignons, toits enneigés, fenêtres chaudes), deux plans
          const row = (base, sc, tint, skip, ext) => {
            let q = '';
            for (let x = -30; x < 1640;) {
              const w = rr(r, 90, 140) * sc, h = rr(r, 150, 250) * sc * (x > 560 && x < 1040 ? 0.72 : 1), top = base - h, wall = pick(r, ['#7a5566', '#5d5578', '#80604c', '#4f6180', '#7a4e52', '#5f6e5e', '#8a6a52']);
              if (skip && x > skip[0] && x < skip[1]) { x += w; continue; }
              const kind = r(), gh = kind < 0.45 ? w * 0.55 : kind < 0.75 ? w * 0.32 : w * 0.7;
              q += rect(x, top, w, h + (ext || 40), wall) + rect(x + w * 0.62, top, w * 0.38, h + (ext || 40), 'rgba(10,0,40,.18)');
              if (kind < 0.45) q += path(`M${N(x - 4)} ${N(top + 2)}L${N(x + w / 2)} ${N(top - gh)}L${N(x + w + 4)} ${N(top + 2)}Z`, '#3a2f4a') + path(`M${N(x - 5)} ${N(top + 3)}L${N(x + w / 2)} ${N(top - gh - 2)}L${N(x + w + 5)} ${N(top + 3)}L${N(x + w - 6)} ${N(top + 6)}L${N(x + w / 2)} ${N(top - gh + 12)}L${N(x + 6)} ${N(top + 6)}Z`, '#eef3fb');
              else if (kind < 0.75) { const st = 4, sw = w / (st * 2 - 1); for (let k = 0; k < st; k++) q += rect(x + k * sw, top - gh * (k + 1) / st, w - 2 * k * sw, gh / st + 1, wall) + rect(x + k * sw - 2, top - gh * (k + 1) / st - 4, w - 2 * k * sw + 4, 5, '#eef3fb'); }
              else q += path(`M${N(x - 3)} ${N(top + 2)}Q${N(x + w * 0.1)} ${N(top - gh * 0.9)} ${N(x + w / 2)} ${N(top - gh)}Q${N(x + w * 0.9)} ${N(top - gh * 0.9)} ${N(x + w + 3)} ${N(top + 2)}Z`, '#3a3f5a') + path(`M${N(x + w * 0.15)} ${N(top - gh * 0.55)}Q${N(x + w / 2)} ${N(top - gh * 1.08)} ${N(x + w * 0.85)} ${N(top - gh * 0.55)}Q${N(x + w / 2)} ${N(top - gh * 0.8)} ${N(x + w * 0.15)} ${N(top - gh * 0.55)}Z`, '#eef3fb');
              if (r() < 0.5) q += rect(x + w * 0.7, top - gh * 0.6, w * 0.1, gh * 0.5, '#3a2f4a') + rect(x + w * 0.68, top - gh * 0.62, w * 0.14, 5, '#eef3fb');
              const cols = Math.max(2, Math.round(w / (34 * sc))), cw = w / cols;
              for (let yy = top + 18 * sc; yy < base - 26 * sc; yy += 40 * sc) for (let k = 0; k < cols; k++) { const lit = r() < 0.6, wx = x + k * cw + cw * 0.28, ww = cw * 0.44, wh = 22 * sc; q += rect(wx, yy, ww, wh, lit ? pick(r, ['#ffd27a', '#ffc35c', '#ffe3a3']) : '#2a2440') + (lit ? line(`M${N(wx + ww / 2)} ${N(yy)}V${N(yy + wh)}M${N(wx)} ${N(yy + wh * 0.45)}H${N(wx + ww)}`, 'rgba(70,40,30,.5)', 1.4) : '') + rect(wx - 2, yy + wh, ww + 4, 3, '#eef3fb'); }
              q += rect(x, top, w, h + (ext || 40), tint);
              x += w;
            }
            return q;
          };
          s += row(560, 0.8, 'rgba(40,30,90,.35)', null, 120);
          // beffroi au fond, au centre (horloge et drapeau, aucun signe religieux)
          s += rect(760, 380, 80, 200, '#4d4468') + path('M752 384L800 250L848 384Z', '#3a2f4a') + path('M800 250L848 384L800 384Z', 'rgba(0,0,0,.2)') + line('M800 252V218', '#5b5568', 2.5) + path('M801 220L826 227L801 235Z', '#e63946') + circ(800, 420, 18, '#ffe3a3') + line('M800 420V408M800 420L809 424', '#5a4a3a', 2.5) + rect(788, 470, 24, 40, '#ffd27a', ' rx="12"') + rect(752, 380, 96, 200, 'rgba(40,30,90,.25)');
          s += row(640, 1, 'rgba(30,20,70,.12)', [420, 1180]);
          // la place enneigée
          s += `<defs>${lg(p + 'pl', [[0, '#c9d5ec'], [1, '#e9f0fa']])}</defs>` + path('M-20 905L-20 640Q800 616 1620 640L1620 905Z', `url(#${p}pl)`);
          // pas dans la neige, congères le long des façades
          for (let i = 0; i < 30; i++) s += ell(rr(r, 0, 1600), rr(r, 650, 740), rr(r, 3, 6), 1.6, '#aebcda', ' opacity=".7"');
          s += path('M-20 650Q200 630 420 652Q300 664 -20 668Z', '#f4f8ff') + path('M1180 652Q1400 628 1620 650L1620 668Q1400 662 1180 652Z', '#f4f8ff');
          return s;
        }),
        // grand sapin décoré au fond de la place
        t.art('tree', (p) => {
          const r = t.r('tr');
          let s = glow(p + 'g', 800, 520, 260, '#ffd27a', 0.25) + ell(800, 660, 120, 14, 'rgba(60,70,120,.25)');
          s += fir(r, 800, 660, 330, { c: '#1f4a3a', w: 0.26, rows: 10, light: 'rgba(160,230,190,.12)', snow: '#eef5fd' });
          for (let i = 0; i < 46; i++) { const u = rr(r, 0.12, 0.95), y = 660 - 330 + u * 280, hw = 330 * 0.26 * u * 0.92, x = 800 + rr(r, -hw, hw); s += circ(x, y, rr(r, 4, 6.5), pick(r, ['#e63946', '#ffd166', '#5aa9ff', '#ff8ad8', '#ffffff'])); }
          { const cx = 800, cy = 334, R = 19; let d = ''; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ex = cx + Math.sin(a) * R, ey = cy - Math.cos(a) * R, bx = cx + Math.sin(a) * R * 0.55, by = cy - Math.cos(a) * R * 0.55; d += `M${N(cx)} ${N(cy)}L${N(ex)} ${N(ey)}M${N(bx)} ${N(by)}L${N(bx + Math.sin(a + 0.7) * 7)} ${N(by - Math.cos(a + 0.7) * 7)}M${N(bx)} ${N(by)}L${N(bx + Math.sin(a - 0.7) * 7)} ${N(by - Math.cos(a - 0.7) * 7)}`; } s += glow(p + 'fg', cx, cy, 40, '#ffe39a', 0.5) + line(d, '#ffd166', 3.2); }
          return s;
        }),
        ...(t.preview ? [] : Array.from({ length: 18 }, (_, i) => { const r = t.r('tb' + i), u = rr(r, 0.15, 0.92), y = 330 + u * 280, hw = 330 * 0.26 * u * 0.85, x = 800 + rr(r, -hw, hw), c = bulbs[i % 5]; return t.E('div', { key: 'tb' + i, style: { position: 'absolute', left: em(x - 4), top: em(y - 4), width: em(8), height: em(8), borderRadius: '50%', background: c, boxShadow: `0 0 ${em(10)} ${em(2)} ${c}`, '--o0': 0.25, animation: `fhs-tw ${N(1.1 + (i % 4) * 0.4)}s ease-in-out ${N(-i * 0.37)}s infinite` } }); })),
        // lampadaires
        t.art('lamps', (p) => [480, 1120].map((x, i) => glow(p + 'lg' + i, x, 560, 130, '#ffd27a', 0.5) + ell(x, 730, 70, 12, '#ffe6a8', ' opacity=".35"') + rect(x - 4, 568, 8, 164, '#2a2440') + rect(x - 9, 724, 18, 8, '#2a2440') + path(`M${x - 16} 560L${x + 16} 560L${x + 11} 580L${x - 11} 580Z`, '#ffe3a3') + path(`M${x - 20} 560L${x}  544L${x + 20} 560Z`, '#2a2440') + path(`M${x - 20} 558L${x} 541L${x + 20} 558L${x + 12} 556L${x} 547L${x - 12} 556Z`, '#eef5fd')).join('')),
        // guirlandes lumineuses tendues entre façades et lampadaires
        ...(() => {
          const wires = [[-20, 470, 480, 560, 60], [1120, 560, 1620, 470, 60], [480, 560, 1120, 560, 90]];
          return [t.art('wires', () => wires.map(([a, ya, b, yb, sag]) => path(`M${a} ${ya}Q${(a + b) / 2} ${Math.max(ya, yb) + sag * 2} ${b} ${yb}`, 'none', ' stroke="#2a2440" stroke-width="2.5"')).join('')),
            ...wires.flatMap(([a, ya, b, yb, sag], k) => (t.preview ? [] : Array.from({ length: 13 }, (_, i) => { const u = (i + 0.5) / 13, x = (1 - u) ** 2 * a + 2 * (1 - u) * u * (a + b) / 2 + u * u * b, y = (1 - u) ** 2 * ya + 2 * (1 - u) * u * (Math.max(ya, yb) + sag * 2) + u * u * yb, c = bulbs[(i + k) % bulbs.length]; return t.E('div', { key: 'lb' + k + '-' + i, style: { position: 'absolute', left: em(x - 6), top: em(y), width: em(12), height: em(16), borderRadius: '50%', background: c, boxShadow: `0 0 ${em(14)} ${c}`, '--o0': 0.35, animation: `fhs-tw ${N(1.4 + (i % 3) * 0.5)}s ease-in-out ${N(-i * 0.3)}s infinite` } }); })))];
        })(),
        // chalets posés sur la place, avec leur ombre
        t.art('shadows', () => STALLS.map(([x, y]) => ell(x + 102, y + 170, 104, 12, 'rgba(50,60,110,.3)')).join('')),
        ...STALLS.flatMap(([x, y, a, b, g], i) => [t.el('stall' + i, t.img(chalet(a, b, g), { left: em(x), top: em(y), width: em(SW), height: em(SH) })), t.still(`<image href="${chalet(a, b, g).slice(5, -2)}" x="${x}" y="${y}" width="${SW}" height="${SH}"/>`)]),
        ...smoke(t, 'stm', 1290, 640, 5, '#ffffff'),
        // la patinoire : bordure du fond, glace qui reflète les lumières
        t.art('rink', (p) => {
          const r = t.r('ri');
          let s = ell(800, 838, 610, 96, '#7c8fb8') + ell(800, 830, 610, 96, '#ffffff') + ell(800, 836, 596, 86, '#9fb4d6');
          s += `<defs>${lg(p + 'ice', [[0, '#d7e6f8'], [0.6, '#eef6ff'], [1, '#c8dcf2']])}<clipPath id="${p}c">${ell(800, 840, 596, 84, '#000')}</clipPath></defs>` + ell(800, 840, 596, 84, `url(#${p}ice)`);
          s += `<g clip-path="url(#${p}c)">`;
          for (let i = 0; i < 16; i++) { const x = rr(r, 220, 1380); s += ell(x, 800, rr(r, 4, 9), rr(r, 30, 55), pick(r, bulbs), ` opacity="${N(rr(r, 0.1, 0.2))}"`); }
          for (let i = 0; i < 26; i++) { const x = rr(r, 240, 1360), y = rr(r, 780, 900), w = rr(r, 40, 140); s += path(`M${N(x)} ${N(y)}Q${N(x + w / 2)} ${N(y - rr(r, 4, 12))} ${N(x + w)} ${N(y)}`, 'none', ' stroke="#ffffff" stroke-width="1.4" opacity=".8"'); }
          s += ell(640, 800, 260, 16, '#ffffff', ' opacity=".55"') + '</g>';
          // poteaux de la bordure du fond
          for (let k = 0; k <= 24; k++) { const a = Math.PI + k / 24 * Math.PI, x = 800 + Math.cos(a) * 603, y = 833 + Math.sin(a) * 92; s += rect(x - 2, y - 22, 4, 22, '#c9d6ea'); }
          s += path(`M${800 - 606} 833A606 92 0 0 1 ${800 + 606} 833`, 'none', ' stroke="#e63946" stroke-width="5"') + path(`M${800 - 606} 813A606 92 0 0 1 ${800 + 606} 813`, 'none', ' stroke="#ffffff" stroke-width="6"');
          return s;
        }),
        // patineurs qui font des allers-retours (ombre sous les patins)
        ...[[420, 750, 520, 14, '#e63946', '#ffffff', 0], [900, 790, -440, 11, '#3a7bd5', '#ffd166', -4], [620, 806, 380, 16, '#9d6bff', '#5ee38a', -9], [1100, 762, -360, 13, '#f08a24', '#3a7bd5', -2]].map(([x, y, dx, d, c, sc, dl], i) =>
          t.el('sk' + i, { position: 'absolute', left: em(x), top: em(y), width: em(48), height: em(86), '--x1': em(dx), animation: `fhs-move ${d}s ease-in-out ${dl}s infinite alternate` }, [t.E('div', { key: 's', style: { position: 'absolute', left: '5%', bottom: 0, width: '90%', height: em(8), borderRadius: '50%', background: 'rgba(70,90,140,.28)' } }), t.E('div', { key: 'b', style: { position: 'absolute', left: 0, top: 0, width: '100%', height: em(80), backgroundImage: spr2('skater', c, sc), backgroundSize: '100% 100%', transform: dx < 0 ? 'scaleX(-1)' : undefined } })])),
        t.still(`<image href="${spr2('skater', '#e63946', '#ffffff').slice(5, -2)}" x="520" y="750" width="48" height="80"/><image href="${spr2('skater', '#3a7bd5', '#ffd166').slice(5, -2)}" x="980" y="790" width="48" height="80"/>`),
        // bordure de devant, congères et sapins du premier plan
        t.art('front', (p) => {
          const r = t.r('fr');
          let s = path(`M${800 - 606} 840A606 92 0 0 0 ${800 + 606} 840`, 'none', ' stroke="#ffffff" stroke-width="16"') + path(`M${800 - 606} 852A606 92 0 0 0 ${800 + 606} 852`, 'none', ' stroke="#e63946" stroke-width="6"');
          s += path('M-20 905L-20 800Q120 770 260 830Q330 860 360 905Z', '#f4f8ff') + path('M-20 905L-20 830Q140 820 300 880L320 905Z', '#dfe8f5');
          s += path('M1620 905L1620 790Q1480 768 1340 830Q1270 862 1240 905Z', '#f4f8ff') + path('M1620 905L1620 826Q1460 818 1300 880L1280 905Z', '#dfe8f5');
          s += fir(r, 70, 890, 300, { c: '#163a30', snow: '#eef5fd', light: 'rgba(200,230,255,.1)' }) + fir(r, 1540, 895, 330, { c: '#163a30', snow: '#eef5fd', light: 'rgba(200,230,255,.1)' }) + fir(r, 1440, 900, 190, { c: '#1d4438', snow: '#eef5fd' });
          return s;
        }),
        ...snowfall(t, 'sn', { far: 24, near: 8, crystals: 3 }),
      ];
    },
  });

  Object.assign(SPR2, {
    koi: (c) => svg('0 0 90 40', path('M6 20Q30 2 62 14Q74 18 86 8Q82 20 86 32Q74 22 62 26Q30 38 6 20Z', c) + circ(18, 18, 2.4, '#1b1b1b') + path('M30 12Q40 16 48 12', 'none', ' stroke="#ffffff" stroke-width="3" opacity=".5"') + ell(44, 20, 6, 4, '#ffffff', ' opacity=".55"')),
    lantern: () => svg('0 0 50 110', rect(22, 0, 6, 10, '#6b6b70') + path('M6 12L44 12L36 26L14 26Z', '#8a8a90') + rect(14, 26, 22, 26, '#ffe3a0') + rect(14, 26, 22, 26, 'none', ' stroke="#8a8a90" stroke-width="3"') + path('M4 54L46 54L38 64L12 64Z', '#8a8a90') + rect(19, 64, 12, 34, '#8a8a90') + rect(10, 98, 30, 10, '#77777c')),
    cow: () => svg('0 0 140 100', ell(66, 50, 46, 26, '#ffffff') + ell(52, 44, 14, 10, '#2b2b2b') + ell(84, 58, 12, 9, '#2b2b2b') + ell(118, 40, 18, 15, '#ffffff') + ell(128, 48, 10, 8, '#f2b0b8') + circ(114, 34, 2.6, '#1b1b1b')
      + path('M106 26L100 16L110 22Z', '#e8d9b0') + path('M126 24L132 14L134 26Z', '#e8d9b0') + rect(32, 70, 10, 26, '#ffffff') + rect(48, 72, 10, 24, '#eeeeee') + rect(78, 72, 10, 24, '#ffffff') + rect(94, 70, 10, 26, '#eeeeee') + line('M20 46Q8 56 12 70', '#ffffff', 4) + ell(70, 76, 10, 5, '#f2b0b8')),
    sheep: () => svg('0 0 100 76', [[30, 30], [46, 24], [62, 28], [72, 40], [60, 50], [40, 52], [24, 44], [48, 38]].map(([x, y]) => circ(x, y, 15, '#f7f4ec')).join('') + ell(86, 36, 12, 10, '#3b3b40') + circ(90, 33, 2, '#ffffff') + rect(34, 56, 7, 18, '#3b3b40') + rect(58, 56, 7, 18, '#3b3b40')),
    hen: () => svg('0 0 60 56', ell(30, 32, 20, 16, '#f2e4c8') + circ(46, 18, 9, '#f2e4c8') + path('M42 8Q46 2 50 8Q54 2 56 10Z', '#e63946') + path('M54 18L62 20L54 23Z', '#f2b84a') + circ(48, 16, 1.8, '#1b1b1b') + path('M10 26Q2 18 8 12Q14 20 16 26Z', '#e8d4b0') + line('M26 46L24 54M34 46L36 54', '#f2b84a', 3)),
    kite: (a, b) => svg('0 0 120 300', path('M60 0L104 60L60 140L16 60Z', a) + path('M60 0L104 60L60 60Z', b) + path('M60 60L16 60L60 140Z', b) + line('M60 0V140M16 60H104', '#ffffff', 2, ' opacity=".7"')
      + path('M60 140Q40 170 62 196Q84 222 60 250Q40 270 58 296', 'none', ' stroke="#ffffff" stroke-width="2" opacity=".8"') + [180, 214, 248, 280].map((y, i) => path(`M${i % 2 ? 66 : 50} ${y}l8 -6l0 12z`, i % 2 ? a : b)).join('')),
  });

  // ---------------- PRINTEMPS 2 : jardin japonais (cerisiers, pont rouge, carpes, lanterne) ----------------
  def('zen', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const pinkC = ['#ffb7d5', '#ff9cc5', '#ffd1e3', '#ffc2dc'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.85, o.bg3]])),
        ...movingSun(t, 'sun', 1280, 160, 240, (x, y, p) => glow(p + 'g', x, y, 240, '#ffd7c2', 0.65) + circ(x, y, 50, '#ffe9de')),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = mountains(r, p + 'm', { y: 560, amp: 300, n: 5, valley: 0.6, fill: '#b8c4dc', shade: 'rgba(80,90,140,.2)', snow: '#ffffff', snowLine: 0.3, haze: '#f4e6ee', hazeA: 0.7 });
          // pagode au loin
          const px = 1180, pb = 612;
          // pagode : socle, quatre étages (murs, balcon, colonnes), toits épais aux bords relevés, flèche à anneaux
          s += rect(px - 58, pb - 10, 116, 12, '#9a9088') + rect(px - 50, pb - 16, 100, 8, '#b0a69c');
          let yb = pb - 16;
          for (let k = 0; k < 4; k++) {
            const w = 70 - k * 12, h = 30 - k * 2, top = yb - h, rw = w * 0.5 + 22 - k * 2;
            s += rect(px - w / 2, top, w, h, '#a8322a') + rect(px + w * 0.15, top, w * 0.35, h, 'rgba(0,0,0,.18)') + rect(px - w / 2, top + h * 0.55, w, 3, '#e8d8b8');
            for (let j = 0; j <= 3; j++) s += rect(px - w / 2 + j * (w - 4) / 3, top, 4, h, '#6a1a18');
            s += rect(px - w * 0.18, top + 5, w * 0.36, h * 0.4, '#f2d38a', ' opacity=".8"');
            const ry = top + 2;
            s += path(`M${N(px - rw - 8)} ${N(ry - 14)}Q${N(px - rw)} ${N(ry - 2)} ${N(px - rw + 14)} ${N(ry - 4)}L${N(px + rw - 14)} ${N(ry - 4)}Q${N(px + rw)} ${N(ry - 2)} ${N(px + rw + 8)} ${N(ry - 14)}Q${N(px + rw * 0.55)} ${N(ry - 16)} ${N(px + w * 0.32)} ${N(ry - 24)}L${N(px - w * 0.32)} ${N(ry - 24)}Q${N(px - rw * 0.55)} ${N(ry - 16)} ${N(px - rw - 8)} ${N(ry - 14)}Z`, '#3a3a42');
            s += path(`M${N(px - rw + 14)} ${N(ry - 4)}L${N(px + rw - 14)} ${N(ry - 4)}Q${N(px + rw)} ${N(ry - 2)} ${N(px + rw + 8)} ${N(ry - 14)}L${N(px + rw)} ${N(ry - 9)}L${N(px - rw)} ${N(ry - 9)}L${N(px - rw - 8)} ${N(ry - 14)}Q${N(px - rw)} ${N(ry - 2)} ${N(px - rw + 14)} ${N(ry - 4)}Z`, '#2a2a30') + path(`M${N(px)} ${N(ry - 24)}L${N(px + w * 0.32)} ${N(ry - 24)}Q${N(px + rw * 0.55)} ${N(ry - 16)} ${N(px + rw + 8)} ${N(ry - 14)}L${N(px)} ${N(ry - 12)}Z`, 'rgba(255,255,255,.08)');
            yb = ry - 24;
          }
          s += line(`M${px} ${N(yb)}V${N(yb - 46)}`, '#8a6a3a', 4) + [0, 1, 2, 3, 4].map(k => ell(px, yb - 10 - k * 7, 6 - k * 0.6, 2, '#b08a4a')).join('') + circ(px, yb - 48, 4, '#d8b860');
          s += hill(r, { y: 640, amp: 50, n: 14 }, '#9bc48a');
          return s;
        }),
        t.art('garden', (p) => {
          const r = t.r('ga');
          // étang
          let s = `<defs>${lg(p + 'w', [[0, '#9fd6e8', 1], [1, '#5aa6c4', 1]])}</defs>` + path('M120 760Q400 700 800 712Q1200 700 1480 760Q1300 840 800 840Q300 840 120 760Z', `url(#${p}w)`);
          for (let i = 0; i < 14; i++) s += ell(rr(r, 260, 1340), rr(r, 730, 820), rr(r, 30, 80), 2, '#ffffff', ' opacity=".35"');
          // nénuphars
          [[420, 790], [1180, 780], [980, 812], [560, 760]].forEach(([x, y]) => { s += ell(x, y, 26, 9, '#4f9a4a') + circ(x + 6, y - 4, 6, '#ffb7d5'); });
          // pont rouge en arc
          s += path('M560 760Q800 600 1040 760L1020 766Q800 626 580 766Z', '#d8402c') + path('M580 766Q800 640 1020 766', 'none', ' stroke="#a52a1c" stroke-width="5"');
          for (let k = 0; k <= 10; k++) { const u = k / 10, x = 580 + 440 * u, y = 766 - 280 * u * (1 - u); s += line(`M${N(x)} ${N(y)}V${N(y - 28)}`, '#d8402c', 5); }
          s += path('M570 738Q800 604 1030 738', 'none', ' stroke="#d8402c" stroke-width="6"');
          // reflet du pont dans l'eau
          s += path('M580 770Q800 900 1020 770', 'none', ' stroke="#d8402c" stroke-width="8" opacity=".25"');
          // rochers, sable ratissé
          s += path('M-20 905L-20 790Q200 770 320 800L360 905Z', '#e9dcc0') + path('M1260 905L1300 800Q1440 776 1620 790L1620 905Z', '#e9dcc0');
          for (let k = 0; k < 6; k++) s += path(`M-20 ${812 + k * 15}Q150 ${798 + k * 15} 330 ${822 + k * 15}`, 'none', ' stroke="#d4c4a2" stroke-width="2"') + path(`M1290 ${822 + k * 15}Q1440 ${800 + k * 15} 1620 ${808 + k * 15}`, 'none', ' stroke="#d4c4a2" stroke-width="2"');
          s += ell(220, 830, 60, 34, '#8a8a90') + ell(200, 818, 30, 14, '#a8a8ae') + ell(1430, 840, 70, 36, '#7a7a80');
          // cerisiers en fleurs qui encadrent
          // pas japonais dans le sable, bambous, érable rouge sur l'autre rive
          [[140, 880, 34], [230, 862, 28], [310, 884, 30], [1360, 878, 32], [1450, 862, 26]].forEach(([x, y, w]) => { s += ell(x + 3, y + 4, w, w * 0.32, 'rgba(120,100,70,.3)') + ell(x, y, w, w * 0.32, '#b8b2a6') + ell(x - w * 0.2, y - w * 0.08, w * 0.5, w * 0.14, '#d2ccc0'); });
          for (let i = 0; i < 9; i++) { const x = 380 + i * 14 + rr(r, -4, 4), h = rr(r, 150, 230); s += line(`M${N(x)} 790L${N(x + rr(r, -8, 8))} ${N(790 - h)}`, pick(r, ['#6aa84a', '#7ab85a', '#5a983a']), 7); for (let k = 1; k < 6; k++) s += line(`M${N(x - 3)} ${N(790 - h * k / 6)}H${N(x + 3)}`, '#4a7a30', 2) + (k > 2 ? path(`M${N(x)} ${N(790 - h * k / 6)}q${i % 2 ? 26 : -26} -4 ${i % 2 ? 40 : -40} 6q${i % 2 ? -20 : 20} -2 ${i % 2 ? -40 : 40} -6Z`, '#7ab85a') : ''); }
          s += tree(r, 1080, 700, 120, { cols: ['#d8402c', '#a82a1c', '#f07a50'], trunk: '#4a2e2a', R: 0.4, tufts: 4 });
          s += tree(r, 90, 905, 600, { cols: ['#ffc2dc', '#f39ac0', '#ffe6f0'], trunk: '#4a2e2a', R: 0.32, lobes: [[-0.35, 0.15, 0.75], [0.4, 0.05, 0.8], [0, -0.25, 0.9]], dots: { n: 46, r: 4, c: ['#ffffff', '#ff7fb2'], out: 16 } });
          s += tree(r, 1530, 905, 520, { cols: ['#ffc2dc', '#f39ac0', '#ffe6f0'], trunk: '#4a2e2a', R: 0.33, lobes: [[-0.4, 0.1, 0.75], [0.3, 0.05, 0.8], [0, -0.25, 0.9]], dots: { n: 36, r: 4, c: ['#ffffff', '#ff7fb2'], out: 12 } });
          return s;
        }),
        t.el('lan', t.img(spr2('lantern'), { left: em(330), top: em(700), width: em(60), height: em(132) })),
        t.still(`<image href="${spr2('lantern').slice(5, -2)}" x="330" y="700" width="60" height="132"/>`),
        t.el('lglow', { position: 'absolute', left: em(300), top: em(700), width: em(120), height: em(90), background: 'radial-gradient(closest-side, rgba(255,220,140,.5), rgba(255,220,140,0))', '--o0': 0.5, animation: 'fhs-tw 4s ease-in-out infinite' }),
        ...[[300, 790, 380, 18, '#f08a24', 0], [1100, 770, -360, 22, '#ffffff', -6], [700, 816, 300, 16, '#e63946', -10]].map(([x, y, dx, d, c, dl], i) => t.el('koi' + i, { position: 'absolute', left: em(x), top: em(y), width: em(70), height: em(30), '--x1': em(dx), animation: `fhs-move ${d}s ease-in-out ${dl}s infinite alternate` }, t.E('div', { style: { width: '100%', height: '100%', backgroundImage: spr2('koi', c), backgroundSize: '100% 100%', transform: dx < 0 ? 'scaleX(-1)' : undefined } }))),
        ...drift(t, 'pt', t.n('pt', 16, (r) => ({ x: rr(r, 0, 1600), y: -40, w: rr(r, 14, 20), y1: 980, x1: rr(r, -200, 200), r1: rr(r, -400, 400), dur: rr(r, 12, 18), dl: -r() * 18, sw: rr(r, 3, 5), sr: 20, swd: 3, img: spr('petal', pick(r, pinkC)) }))),
      ];
    },
  });

  // ---------------- PRINTEMPS 3 : la ferme (vache, moutons, poules, grange, tracteur) ----------------
  def('farm', {
    base: (o) => o.bg1,
    layers: (t, o) => [
      t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.85, o.bg3]])),
      ...movingSun(t, 'sun', 260, 140, 260, (x, y, p) => glow(p + 'g', x, y, 260, '#fff4b8', 0.75) + circ(x, y, 50, '#fff8d6')),
      ...clouds(t, 'cl', [{ x: -260, y: 90, k: 1.1, dx: 2000, dur: 120, dl: -30, c: '#ffffff', s: '#dcefff' }, { x: -260, y: 200, k: 0.7, dx: 2000, dur: 90, dl: -70, c: '#ffffff', s: '#dcefff' }]),
      t.still(cloud(700, 100, 1.1, '#ffffff', '#dcefff') + cloud(1200, 200, 0.7, '#ffffff', '#dcefff')),
      t.art('far', (p) => {
        const r = t.r('fa');
        let s = hill(r, { y: 560, amp: 70, n: 12 }, '#b9dcb0', ' opacity=".8"');
        for (let i = 0; i < 22; i++) { const x = rr(r, -20, 1620); s += tree(r, x, rr(r, 570, 590), rr(r, 36, 56), { cols: ['#6aa85a', '#4a8a44', '#90c878'], trunk: '#5a4a3a', R: 0.42, tufts: 2 }); }
        // champs en bandes qui suivent la colline
        s += path('M-20 905L-20 610Q400 570 800 600Q1200 630 1620 590L1620 905Z', '#a8d98e');
        const F = [['#e6d27a', '#d8c062'], ['#c9e08a', '#b0cc70'], ['#9fd17a', '#86bf62']];
        for (let k = 0; k < 6; k++) { const x = -60 + k * 280, [a, b] = pick(r, F); s += path(`M${x} 612Q${x + 140} 598 ${x + 280} 606L${x + 300} 650Q${x + 150} 660 ${x + 10} 664Z`, a); for (let j = 1; j < 6; j++) s += line(`M${N(x + j * 48)} ${N(606 - j)}L${N(x + 4 + j * 52)} ${N(662 - j)}`, b, 2.5); }
        // chemin de terre où passe le tracteur
        s += path('M-20 668Q400 648 800 664T1620 652L1620 680Q1200 672 800 690T-20 696Z', '#d9c08a') + line('M-20 682Q400 662 800 677T1620 666', '#c9a86a', 2, ' stroke-dasharray="10 14"');
        return s;
      }),
      t.el('tractor', t.img(spr2('tractor'), { left: em(-240), top: em(606), width: em(120), height: em(74), '--x1': em(2000), animation: 'fhs-move 55s linear -20s infinite' })),
      t.art('farm', (p) => {
        const r = t.r('la');
        let s = path('M-20 905L-20 700Q400 680 800 700T1620 690L1620 905Z', '#86c96a');
        // maison de ferme
        s += ell(990, 712, 120, 10, 'rgba(40,70,30,.25)') + rect(900, 620, 160, 90, '#f3ead8') + rect(1010, 620, 50, 90, 'rgba(90,60,30,.12)') + path('M888 624L980 572L1072 624Z', '#7a4a3a') + path('M980 572L1072 624L1040 624Z', 'rgba(0,0,0,.15)') + rect(1020, 556, 16, 40, '#8a5a4a');
        [[916, 640], [1012, 640]].forEach(([x, y]) => { s += rect(x, y, 30, 26, '#a8d0e8') + line(`M${x + 15} ${y}V${y + 26}M${x} ${y + 13}H${x + 30}`, '#ffffff', 2.5) + rect(x - 4, y - 4, 38, 4, '#ffffff') + rect(x - 6, y, 6, 26, '#3f7a4a') + rect(x + 30, y, 6, 26, '#3f7a4a'); });
        s += rect(964, 664, 30, 46, '#3f7a4a') + rect(950, 708, 58, 4, '#c9b89a') + tree(r, 870, 712, 150, { cols: ['#6aa85a', '#4a8a44', '#98cc80'], trunk: '#5a3a24', ground: 'rgba(40,70,30,.25)' });
        // grange : toit à la Mansart, porte coulissante en croix, lucarne à foin, silo
        const X = 1180, B = 720, W2 = 240;
        s += ell(X + W2 / 2 + 30, B + 4, W2 * 0.7, 14, 'rgba(40,70,30,.28)');
        s += rect(X, B - 150, W2, 150, '#c8321e') + rect(X + W2 * 0.62, B - 150, W2 * 0.38, 150, 'rgba(0,0,0,.12)');
        for (let k = 1; k < 12; k++) s += line(`M${X + k * 20} ${B - 150}V${B}`, 'rgba(0,0,0,.12)', 1.5);
        s += path(`M${X - 14} ${B - 146}L${X + 30} ${B - 210}L${X + W2 / 2} ${B - 246}L${X + W2 - 30} ${B - 210}L${X + W2 + 14} ${B - 146}Z`, '#5a2a24') + path(`M${X + W2 / 2} ${B - 246}L${X + W2 - 30} ${B - 210}L${X + W2 + 14} ${B - 146}L${X + W2 / 2} ${B - 146}Z`, 'rgba(0,0,0,.15)') + line(`M${X - 14} ${B - 146}L${X + 30} ${B - 210}L${X + W2 / 2} ${B - 246}L${X + W2 - 30} ${B - 210}L${X + W2 + 14} ${B - 146}`, '#ffffff', 5);
        s += rect(X + W2 / 2 - 22, B - 200, 44, 36, '#f3e3c3') + rect(X + W2 / 2 - 16, B - 194, 32, 30, '#e8c860') + line(`M${X + W2 / 2 - 14} ${B - 170}l8 -14l10 12l8 -10`, '#c9a040', 3);
        s += rect(X + 70, B - 104, 100, 104, '#f3e3c3') + rect(X + 76, B - 98, 88, 98, '#c8321e') + line(`M${X + 76} ${B - 98}L${X + 164} ${B}M${X + 164} ${B - 98}L${X + 76} ${B}M${X + 120} ${B - 98}V${B}`, '#f3e3c3', 6) + rect(X + 60, B - 112, 120, 6, '#4a4a4a');
        s += rect(X + W2 + 20, B - 230, 64, 230, '#d9d2c2') + rect(X + W2 + 60, B - 230, 24, 230, 'rgba(0,0,0,.1)') + path(`M${X + W2 + 20} ${B - 228}Q${X + W2 + 52} ${B - 272} ${X + W2 + 84} ${B - 228}Z`, '#9a958a'); for (let k = 1; k < 8; k++) s += line(`M${X + W2 + 20} ${B - k * 28}H${X + W2 + 84}`, 'rgba(0,0,0,.1)', 2);
        // bottes de foin rondes
        [[180, 712, 26], [240, 718, 30], [1500, 730, 28]].forEach(([x, y, z]) => { s += ell(x + 6, y + z, z * 1.4, 6, 'rgba(40,70,30,.25)') + rect(x - z, y - z * 0.4, z * 2, z * 1.4, '#e3c25e') + ell(x + z, y + z * 0.3, z * 0.55, z * 0.7, '#f0d27a') + ell(x + z, y + z * 0.3, z * 0.3, z * 0.4, '#d4b048'); });
        // barrière en perspective
        for (let i = 0; i < 26; i++) { const x = -20 + i * 64, y = 730 + i * 2.2, h = 52 - i * 0.6; s += rect(x, y - h, 9, h + 4, '#f3efe6') + rect(x + 6, y - h, 3, h + 4, 'rgba(0,0,0,.12)'); }
        s += line('M-20 694L1640 750', '#f3efe6', 7) + line('M-20 714L1640 764', '#f3efe6', 7);
        s += path('M-20 905L-20 770Q400 754 800 772T1620 762L1620 905Z', '#79c564');
        s += grass(r, 260, { x0: -10, x1: 1610, y0: 772, y1: 900, h: [10, 26], c: ['#4f9e3e', '#5fb04c', '#3f8f35'], w: 2 });
        for (let i = 0; i < 60; i++) { const x = rr(r, -10, 1610), y = rr(r, 790, 900); s += flower(x, y, rr(r, 0.7, 1), pick(r, ['#ffffff', '#fff6d6', '#ffd1e3']), '#ffcc33', 6); }
        // mare et canards
        s += ell(640, 790, 150, 30, '#5aa6c4') + ell(640, 786, 150, 26, '#7ec3dc') + ell(600, 780, 60, 5, '#ffffff', ' opacity=".5"') + [[610, 784], [680, 792]].map(([x, y]) => ell(x, y, 14, 7, '#ffffff') + circ(x + 10, y - 7, 6, '#ffffff') + path(`M${x + 15} ${y - 8}l8 2l-8 2Z`, '#f2b84a')).join('');
        for (let i = 0; i < 16; i++) s += line(`M${N(490 + i * 19)} ${N(790 + Math.sin(i) * 20)}q2 -20 6 -30`, '#4f8a3a', 3);
        s += tree(r, 40, 905, 420, { cols: ['#6aa85a', '#4a8a44', '#98cc80'], trunk: '#5a3a24', R: 0.36, lobes: [[-0.3, 0.1, 0.8], [0.3, 0.05, 0.85], [0, -0.2, 0.9]] });
        return s;
      }),
      t.el('cow', t.img(spr2('cow'), { left: em(260), top: em(752), width: em(150), height: em(108), transformOrigin: '50% 100%', '--a': '1.5deg', animation: 'fhs-rock 7s ease-in-out infinite' })),
      t.still(`<image href="${spr2('cow').slice(5, -2)}" x="260" y="752" width="150" height="108"/>`),
      ...[[1040, 790, 0], [1150, 808, -1.4], [960, 820, -2.7]].map(([x, y, dl], i) => t.el('sheep' + i, t.img(spr2('sheep'), { left: em(x), top: em(y), width: em(90), height: em(68), '--hy': em(-14), animation: `fhs-hop 7s ease-in-out ${dl}s infinite` }))),
      t.still(`<image href="${spr2('sheep').slice(5, -2)}" x="1040" y="790" width="90" height="68"/>`),
      ...[[460, 840, 160, 7, 0], [560, 860, -140, 9, -3], [1420, 830, -150, 8, -5]].map(([x, y, dx, d, dl], i) => t.el('hen' + i, { position: 'absolute', left: em(x), top: em(y), width: em(46), height: em(43), '--x1': em(dx), animation: `fhs-move ${d}s ease-in-out ${dl}s infinite alternate` }, t.E('div', { style: { width: '100%', height: '100%', backgroundImage: spr2('hen'), backgroundSize: '100% 100%', transform: dx < 0 ? 'scaleX(-1)' : undefined } }))),
      butterflies(t, 'bf', 3, [300, 300, 1300, 650], [['#ff9f43', '#ffd166'], ['#7ec8ff', '#c9a7ff'], ['#ff6fb5', '#ffd1e3']]),
    ],
  });

  // ---------------- PRINTEMPS 4 : prairie aux cerfs-volants (collines, coquelicots, moulin) ----------------
  def('kites', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      // enfant qui tient le fil, bras levé
      const kid = (c, hair, skin) => cached('kid|' + c + hair, () => svg('0 0 60 110', ell(30, 106, 18, 4, 'rgba(0,0,0,.18)') + line('M24 70L20 104M36 70L40 104', '#3a4a6a', 7) + path('M18 40L42 40L44 74L16 74Z', c) + line('M40 44L54 14', skin, 6) + line('M20 46L12 66', skin, 6) + circ(30, 28, 11, skin) + path('M19 26Q20 12 30 13Q41 12 42 26Q36 18 30 19Q24 18 19 26Z', hair) + line('M14 104H24M36 104H46', '#5a3a2a', 4)));
      const KITES = [[180, 120, '#e63946', '#ffd166', 4.2, '8deg', 312, 776], [560, 70, '#3a7bd5', '#7ec8ff', 5, '-6deg', 574, 716], [1050, 130, '#9d6bff', '#ff8ad8', 4.6, '7deg', 1254, 768], [1500, 230, '#2f9e44', '#ffd166', 3.8, '-9deg', 1436, 796]];
      const KIDS = [[290, 770, '#ff6b6b', '#5a3a24', 1], [558, 712, '#ffd166', '#2a1a14', 0.7], [1232, 762, '#5aa9ff', '#c9893a', 1], [1414, 790, '#2ec4a0', '#3a2418', 1]];
      const pink = ['#ffd1e3', '#ffb7d5', '#ffe9f1'];
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.88, o.bg3]])),
        ...movingSun(t, 'sun', 1320, 150, 260, (x, y, p) => glow(p + 'g', x, y, 260, '#fff4b8', 0.7) + circ(x, y, 48, '#fff8d6')),
        ...clouds(t, 'cl', [{ x: -260, y: 120, k: 1, dx: 2000, dur: 100, dl: -20, c: '#ffffff', s: '#dcefff' }, { x: -260, y: 260, k: 0.6, dx: 2000, dur: 80, dl: -50, c: '#ffffff', s: '#dcefff' }, { x: -260, y: 40, k: 0.8, dx: 2000, dur: 130, dl: -90, c: '#ffffff', s: '#dcefff' }]),
        t.still(cloud(300, 140, 1, '#ffffff', '#dcefff') + cloud(1000, 260, 0.6, '#ffffff', '#dcefff')),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = hill(r, { y: 600, amp: 80, n: 12 }, '#b9dcc8', ' opacity=".8"');
          // village et clocher au loin
          s += rect(976, 532, 60, 46, '#e2d8ca') + path('M970 534L1006 512L1042 534Z', '#b8604a');
          s += rect(996, 470, 26, 110, '#ece4d8') + rect(1012, 470, 10, 110, 'rgba(60,50,40,.12)') + rect(1001, 484, 6, 10, '#8a7a6a') + rect(1012, 484, 6, 10, '#8a7a6a') + path('M992 472L1009 436L1026 472Z', '#7a8090') + line('M1009 436V426M1005 430H1013', '#6a6a7a', 1.6);
          [[930, 590, 28, 22], [962, 594, 30, 18], [1040, 592, 30, 22], [1074, 588, 26, 24], [900, 596, 26, 18], [1104, 596, 28, 18]].forEach(([x, b, w, h]) => { s += rect(x, b - h, w, h + 6, pick(r, ['#efe7da', '#f4ece0', '#e6dccc'])) + rect(x + w * 0.6, b - h, w * 0.4, h + 6, 'rgba(60,50,40,.1)') + path(`M${N(x - 3)} ${N(b - h + 1)}L${N(x + w / 2)} ${N(b - h - w * 0.32)}L${N(x + w + 3)} ${N(b - h + 1)}Z`, pick(r, ['#c8705a', '#b8604a', '#d07a62'])) + rect(x + w * 0.25, b - h * 0.6, 5, 6, '#8a7a6a'); });
          // champs en patchwork
          s += hill(r, { y: 650, amp: 60, n: 12 }, '#a8d98e');
          for (let k = 0; k < 7; k++) { const x = 60 + k * 230; s += path(`M${x} 640L${x + 200} 628L${x + 230} 660L${x + 20} 672Z`, pick(r, ['#c9e08a', '#e6d27a', '#9fd17a', '#d8e6a0']), ' opacity=".75"'); }
          // haies d'arbres
          for (let i = 0; i < 26; i++) { const x = rr(r, -20, 1620); if (x > 1300 && x < 1480) continue; s += tree(r, x, rr(r, 660, 680), rr(r, 40, 60), { cols: ['#5f9a4a', '#3f7a3a', '#8cc46a'], trunk: '#5a4a3a', R: 0.42, tufts: 2 }); }
          return s;
        }),
        t.art('hills', (p) => {
          const r = t.r('hi');
          let s = path('M-20 905L-20 700Q300 660 700 690Q1100 720 1300 650Q1450 610 1620 640L1620 905Z', '#8fd27a');
          // moulin sur sa butte : tour en pierre, porte, fenêtres, chapeau
          s += path('M1378 646L1392 520L1428 520L1442 646Z', '#f1ebe0') + path('M1410 520L1428 520L1442 646L1414 646Z', 'rgba(0,0,0,.08)') + path('M1386 524L1410 490L1434 524Z', '#c8603a') + path('M1402 646L1402 616Q1410 606 1418 616L1418 646Z', '#6a4a30') + rect(1404, 556, 12, 14, '#6a8aa8');
          s += path('M-20 905L-20 760Q400 730 800 760Q1200 790 1620 740L1620 905Z', '#79c564');
          // chemin qui serpente
          s += path('M1620 742Q1300 780 1100 800Q900 820 980 905L1080 905Q1000 840 1160 812Q1360 784 1620 752Z', '#e8d9a8');
          // nappe de pique-nique et panier
          s += path('M640 860L800 836L860 880L690 906Z', '#ffffff') + [0, 1, 2, 3].map(k => line(`M${N(640 + k * 40)} ${N(860 - k * 6)}L${N(690 + k * 42)} ${N(906 - k * 6.5)}`, '#e63946', 9, ' opacity=".8"')).join('') + [0, 1, 2].map(k => line(`M${N(650 + k * 15)} ${N(870 + k * 12)}L${N(805 + k * 15)} ${N(846 + k * 12)}`, '#e63946', 8, ' opacity=".6"')).join('');
          s += path('M760 830L820 830L812 864L768 864Z', '#c48a4a') + path('M764 830Q790 800 816 830', 'none', ' stroke="#8a5a2a" stroke-width="4"') + line('M766 842H814M768 854H812', '#a86e34', 2) + circ(780, 826, 7, '#e63946') + circ(796, 824, 6, '#ffd166');
          // arbres en fleurs qui encadrent
          s += tree(r, 60, 905, 520, { cols: ['#ffc2dc', '#f39ac0', '#ffe6f0'], trunk: '#5a3a30', R: 0.34, lobes: [[-0.3, 0.1, 0.8], [0.35, 0.05, 0.85], [0, -0.25, 0.9]], dots: { n: 40, r: 4, c: ['#ffffff', '#ff7fb2'], out: 14 } });
          s += tree(r, 1660, 905, 430, { cols: ['#7cc45a', '#4f9a3a', '#a8dc78'], trunk: '#5a3a24', R: 0.34, lobes: [[-0.3, 0.1, 0.8], [0.3, 0.05, 0.85], [0, -0.2, 0.9]] });
          // fleurs des champs : coquelicots sur tige, pâquerettes, herbes
          s += grass(r, 220, { x0: -10, x1: 1610, y0: 790, y1: 905, h: [14, 32], c: ['#3f8f35', '#4e9e3e', '#6cbf57'], w: 2 });
          for (let i = 0; i < 90; i++) { const x = rr(r, -10, 1610), y = rr(r, 790, 905), h = rr(r, 18, 34); if (x > 630 && x < 870 && y > 820) continue; s += line(`M${N(x)} ${N(y)}Q${N(x + 3)} ${N(y - h * 0.5)} ${N(x)} ${N(y - h)}`, '#3f7a30', 1.6) + [0, 1, 2, 3].map(k => ell(x + Math.cos(k * 1.57 + 0.4) * 4.5, y - h + Math.sin(k * 1.57 + 0.4) * 3.5, 5, 4, k % 2 ? '#e63946' : '#d62d20')).join('') + circ(x, y - h, 2, '#1b1b1b'); }
          for (let i = 0; i < 50; i++) { const x = rr(r, -10, 1610), y = rr(r, 800, 905); s += flower(x, y, rr(r, 0.6, 0.9), '#ffffff', '#ffcc33', 8); }
          return s;
        }),
        t.el('mill', t.img(cached('kmill2', () => svg('-70 -70 140 140', [0, 90, 180, 270].map(a => `<g transform="rotate(${a})">${rect(-2, -66, 4, 60, '#6a4a30')}${rect(2, -64, 16, 54, '#f3efe6')}${[0, 1, 2, 3, 4].map(k => line(`M2 ${-60 + k * 12}H18`, '#b0a898', 1.4)).join('')}${line('M10 -64V-10', '#b0a898', 1.2)}</g>`).join('') + circ(0, 0, 7, '#6a4a30'))), { left: em(1340), top: em(436), width: em(140), height: em(140), animation: 'fhs-spin 9s linear infinite' })),
        // fils tendus des enfants aux cerfs-volants (dessinés), enfants, puis cerfs-volants qui tanguent autour de leur point d'attache
        t.art('strings', () => KITES.map(([x, y], i) => { const [kx, ky, , , k] = KIDS[i], hx = kx + 24 * k, hy = ky - 110 * k + 10 + 14 * k; return path(`M${x} ${y + 93}Q${N((x + hx) / 2 + 30)} ${N((y + 93 + hy) / 2 + 60)} ${N(hx)} ${N(hy)}`, 'none', ' stroke="#ffffff" stroke-width="1.6" opacity=".9"'); }).join('')),
        ...KIDS.map(([x, y, c, hair, k], i) => [t.el('kid' + i, t.img(kid(c, hair, '#f1c9a0'), { left: em(x - 30 * k), top: em(y - 110 * k + 10), width: em(60 * k), height: em(110 * k), transformOrigin: '50% 100%', '--a': '3deg', animation: `fhs-rock ${N(2.4 + i * 0.3)}s ease-in-out ${-i}s infinite` })), t.still(`<image href="${kid(c, hair, '#f1c9a0').slice(5, -2)}" x="${N(x - 30 * k)}" y="${N(y - 110 * k + 10)}" width="${N(60 * k)}" height="${N(110 * k)}"/>`)]).flat(),
        ...KITES.map(([x, y, a, b, d, ang], i) =>
          t.el('kite' + i, t.img(spr2('kite', a, b), { left: em(x - 40), top: em(y), width: em(80), height: em(200), transformOrigin: '50% 46.7%', '--a': ang, animation: `fhs-rock ${d}s ease-in-out ${-i}s infinite` }))),
        t.still(KITES.map(([x, y, a, b]) => `<image href="${spr2('kite', a, b).slice(5, -2)}" x="${x - 40}" y="${y}" width="80" height="200"/>`).join('')),
        butterflies(t, 'bf', 4, [200, 400, 1400, 750], [['#ff9f43', '#ffd166'], ['#7ec8ff', '#c9a7ff'], ['#ff6fb5', '#ffd1e3'], ['#ffd166', '#ffe9a8']]),
        ...drift(t, 'pt', t.n('pt', 8, (r) => ({ x: rr(r, 0, 500), y: 300, w: rr(r, 12, 18), y1: 640, x1: rr(r, 300, 900), r1: rr(r, -400, 400), dur: rr(r, 10, 16), dl: -r() * 16, sw: 3, sr: 20, swd: 3, img: spr('petal', pick(r, pink)) }))),
        ...drift(t, 'bd', t.n('bd', 3, (r, i) => ({ x: -120, y: rr(r, 280, 380), w: 30, h: 16, x1: 1900, y1: rr(r, -40, 40), dur: rr(r, 22, 28), dl: -i * 8, wing: 'bird', wc: '#3b3b44', flap: 0.55 }))),
      ];
    },
  });

  Object.assign(SPR2, {
    tent: (a, b) => svg('0 0 220 140', path('M10 136L110 10L210 136Z', a) + path('M110 10L210 136L150 136Z', b) + path('M110 40L80 136L140 136Z', '#2b1d18') + path('M110 40L92 136L110 136Z', '#ffcf6e', ' opacity=".55"') + line('M110 10L110 0', '#5a3a24', 4)),
    fire: () => svg('0 0 120 130', path('M20 120L100 104M24 104L98 122', 'none', ' stroke="#6b4128" stroke-width="12" stroke-linecap="round"') + path('M60 10Q90 50 80 84Q74 104 60 106Q46 104 40 84Q32 54 60 10Z', '#ff7a1c') + path('M60 40Q76 66 70 88Q66 100 60 100Q54 100 50 88Q44 68 60 40Z', '#ffc23d') + path('M60 66Q66 80 64 92Q62 96 60 96Q58 96 56 92Q54 80 60 66Z', '#fff2b0')),
    owl: () => svg('0 0 60 70', ell(30, 40, 20, 26, '#8a6a4a') + ell(30, 46, 13, 17, '#c9a87a') + circ(21, 28, 9, '#f2e2c0') + circ(39, 28, 9, '#f2e2c0') + circ(21, 28, 4, '#1b1b1b') + circ(39, 28, 4, '#1b1b1b') + path('M27 34L30 40L33 34Z', '#f2b84a') + path('M12 16L18 26L22 18Z', '#8a6a4a') + path('M48 16L42 26L38 18Z', '#8a6a4a')),
    turtle: () => svg('0 0 100 70', ell(50, 36, 32, 22, '#3f8f6a') + ell(50, 36, 24, 16, '#5fb08a') + [[40, 30], [58, 30], [50, 42]].map(([x, y]) => circ(x, y, 6, '#3f8f6a')).join('') + ell(88, 34, 10, 8, '#7cc4a0') + circ(92, 32, 1.8, '#1b1b1b') + ell(22, 18, 12, 6, '#7cc4a0', ' transform="rotate(-30 22 18)"') + ell(22, 54, 12, 6, '#7cc4a0', ' transform="rotate(30 22 54)"') + ell(72, 14, 10, 5, '#7cc4a0', ' transform="rotate(30 72 14)"') + ell(72, 58, 10, 5, '#7cc4a0', ' transform="rotate(-30 72 58)"')),
    horse: (c) => svg('0 0 80 120', line('M40 0V120', '#d9b23c', 4) + path('M14 60Q16 44 34 44L56 44Q66 34 70 44Q74 54 64 58L60 76L54 76L52 64L26 64L22 80L16 80Z', c) + path('M58 40Q64 30 70 40L66 44Z', '#5a3a24') + circ(66, 46, 1.6, '#1b1b1b') + rect(30, 46, 18, 8, '#e63946', ' rx="3"')),
    cotton: () => svg('0 0 50 110', line('M25 40V108', '#f3e3c3', 4) + [[25, 22], [14, 30], [36, 30], [20, 12], [32, 14], [25, 36]].map(([x, y]) => circ(x, y, 12, '#ffb3d9')).join('')),
  });

  // ---------------- ÉTÉ 2 : camping la nuit (tente, feu de camp, lucioles, hibou) ----------------
  def('camping', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      // tente canadienne : double toit, porte ouverte avec lumière, cordes et sardines
      const tent = cached('tent3', () => svg('0 0 300 190', `<defs>${lg('in', [[0, '#ffe7a8'], [1, '#ff9a3c']])}</defs>`
        + path('M8 178L292 178L282 186L18 186Z', 'rgba(0,0,0,.35)')
        + line('M150 22L4 120M150 22L296 118', '#d9c9a8', 1.6) + line('M4 120L4 126M296 118L296 124', '#8a7a5a', 3)
        + path('M150 20L40 176L260 176Z', '#e8763c') + path('M150 20L260 176L200 176Z', '#c8561e') + path('M150 20L40 176L74 176L150 34Z', '#f39556')
        + path('M150 54L104 176L196 176Z', 'url(#in)') + path('M150 54L104 176L126 176L150 76Z', '#ffcf6e', ' opacity=".6"')
        + path('M150 54Q132 110 104 176L96 176Q124 112 150 54Z', '#b0481a') + path('M150 54Q170 112 196 176L208 176Q178 112 150 54Z', '#9a3c14')
        + line('M150 20L150 8', '#5a3a24', 4) + circ(150, 7, 3, '#5a3a24') + line('M40 176L22 182M260 176L280 182', '#d9c9a8', 1.6)
        + ell(150, 168, 22, 6, '#6a4a3a', ' opacity=".5"')));
      return [
        t.art('sky', (p) => {
          const r = t.r('st');
          let s = sky(p + 's', [[0, o.bg2], [0.6, o.bg1], [0.85, o.bg3]]);
          // voie lactée : bande diffuse en diagonale semée de petites étoiles
          s += `<defs>${lg(p + 'mw', [[0, '#c9d4ff', 0], [0.5, '#c9d4ff', 0.14], [1, '#c9d4ff', 0]])}</defs><g transform="rotate(-45 240 260)">` + rect(-500, 120, 1500, 280, `url(#${p}mw)`) + '</g>';
          for (let i = 0; i < 260; i++) { const u = r(), v = (r() + r() + r()) / 3; s += circ(-160 + u * 700 + v * 220, 640 - u * 700 + v * 220, rr(r, 0.5, 1.3), '#ffffff', ` opacity="${N(rr(r, 0.2, 0.7))}"`); }
          return s + starsSvg(r, 200, { y1: 520 }) + moonSvg(p + 'm', 1330, 140, 42, '#fffbe8', '#e9dfb8', 0.4);
        }),
        twinkles(t, 'tw', 14, [40, 20, 1560, 420]),
        shooting(t, 'sh', 300, 120, 360, 140, 11, 3),
        t.art('far', (p) => {
          const r = t.r('fa');
          let s = mountains(r, p + 'm1', { y: 600, amp: 260, n: 7, valley: 0.55, fill: '#2b3a6a', shade: 'rgba(0,0,30,.25)', haze: '#3a4a80', hazeA: 0.5 });
          s += mountains(r, p + 'm2', { y: 650, amp: 170, n: 9, valley: 0.5, fill: '#1f2b52', shade: 'rgba(0,0,20,.3)', haze: '#2b3a6a', hazeA: 0.4 });
          // lisière de forêt au bord du lac
          for (let i = 0; i < 80; i++) { const x = rr(r, -20, 1620), h = rr(r, 50, 110) * (x > 560 && x < 1040 ? 0.6 : 1); s += fir(r, x, rr(r, 690, 700), h, { c: '#15203d', dark: 'rgba(0,0,0,.2)', light: 'rgba(170,190,255,.08)', rows: 6 }); }
          return s;
        }),
        t.art('lake', (p) => {
          const r = t.r('lk');
          let s = `<defs>${lg(p + 'w', [[0, '#26386a'], [1, '#121c3a']])}</defs>` + path('M-20 696L1620 696L1620 770Q1200 784 800 776Q400 768 -20 780Z', `url(#${p}w)`);
          // reflet de la forêt, reflet de la lune
          s += rect(-20, 696, 1640, 14, '#0f1730', ' opacity=".7"');
          for (let i = 0; i < 18; i++) { const y = rr(r, 704, 760), w = rr(r, 20, 90) * (1 - (y - 700) / 120); s += ell(1330 + rr(r, -30, 30), y, w, 1.6, '#fffbe8', ` opacity="${N(rr(r, 0.3, 0.7))}"`); }
          for (let i = 0; i < 30; i++) s += ell(rr(r, 0, 1600), rr(r, 710, 770), rr(r, 20, 60), 1, '#8fa6e8', ' opacity=".25"');
          return s;
        }),
        ...(t.preview ? [] : Array.from({ length: 4 }, (_, i) => t.E('div', { key: 'ms' + i, style: { position: 'absolute', left: em(1290 + i * 14 - 20), top: em(712 + i * 12), width: em(80 - i * 12), height: em(3), borderRadius: 9, background: '#fffbe8', '--o0': 0.15, animation: `fhs-tw ${N(1.6 + i * 0.5)}s ease-in-out ${N(-i * 0.6)}s infinite` } }))),
        t.art('land', (p) => {
          const r = t.r('la');
          let s = `<defs>${lg(p + 'g', [[0, '#1d3028'], [1, '#101c16']])}</defs>` + path('M-20 905L-20 772Q400 760 800 768T1620 760L1620 905Z', `url(#${p}g)`);
          // lueur du feu sur la clairière
          s += glow(p + 'fg', 800, 840, 360, '#ff9a3c', 0.5);
          // canoë tiré sur la rive
          s += path('M1040 772Q1120 790 1250 776Q1200 796 1120 796Q1060 794 1040 772Z', '#b0481a') + path('M1046 774Q1130 786 1246 777', 'none', ' stroke="#e8763c" stroke-width="3"') + line('M1100 772L1180 760', '#8a5a34', 4);
          // vieil arbre mort où se pose le hibou
          s += path('M1318 905L1324 640L1336 640L1346 905Z', '#2a2420') + line('M1330 700L1290 668M1332 760L1380 724', '#2a2420', 7) + line('M1290 668L1276 672', '#2a2420', 4);
          s += grass(r, 220, { x0: -10, x1: 1610, y0: 790, y1: 905, h: [10, 28], c: ['#22382c', '#2b4434', '#1a2e22'], w: 2 });
          // pierres autour du feu, banc en rondin, souche, sac à dos
          s += ell(800, 858, 96, 22, '#0d1410', ' opacity=".6"');
          for (let k = 0; k < 11; k++) { const a = Math.PI * (0.05 + 0.9 * k / 10), x = 800 + Math.cos(a) * 84, y = 852 + Math.sin(a) * 18 - 4; s += ell(x, y, 15, 10, k % 2 ? '#6a6058' : '#7a7068') + ell(x - 4, y - 4, 7, 4, '#c98a5a', ' opacity=".6"'); }
          s += rect(940, 830, 170, 30, '#5a3a24', ' rx="15"') + ell(1110, 845, 14, 15, '#b07a43') + ell(1110, 845, 8, 9, '#8a5a34', ' opacity=".7"') + rect(940, 830, 170, 8, '#d08a4a', ' rx="4" opacity=".5"');
          s += rect(560, 832, 56, 40, '#6a4a30', ' rx="4"') + ell(588, 832, 28, 9, '#c9935a') + ell(588, 832, 18, 6, '#a8743c', ' opacity=".8"');
          s += path('M660 860Q656 818 676 812L708 812Q726 818 722 860Z', '#2f5a8a') + rect(668, 830, 46, 16, '#26496f', ' rx="5"') + line('M680 812Q690 798 700 812', '#26496f', 4);
          // grands sapins qui encadrent
          s += fir(r, 70, 915, 560, { c: '#0f1a2e', dark: 'rgba(0,0,0,.25)', light: 'rgba(255,170,90,.06)' }) + fir(r, 230, 910, 330, { c: '#122036', light: 'rgba(255,170,90,.08)' });
          s += fir(r, 1530, 915, 600, { c: '#0f1a2e', dark: 'rgba(0,0,0,.25)', light: 'rgba(140,160,255,.06)' }) + fir(r, 1430, 912, 300, { c: '#122036' });
          return s;
        }),
        t.el('tent', t.img(tent, { left: em(330), top: em(680), width: em(300), height: em(190) })),
        t.still(`<image href="${tent.slice(5, -2)}" x="330" y="680" width="300" height="190"/>`),
        t.el('tglow', { position: 'absolute', left: em(420), top: em(740), width: em(120), height: em(120), background: 'radial-gradient(closest-side, rgba(255,200,110,.35), rgba(255,200,110,0))', '--o0': 0.5, animation: 'fhs-tw 2.3s ease-in-out infinite' }),
        t.el('fire', t.img(spr2('fire'), { left: em(745), top: em(735), width: em(110), height: em(120), transformOrigin: '50% 100%', '--s': 1.08, '--o0': 0.9, animation: 'fhs-pulse 0.9s ease-in-out infinite' })),
        t.still(`<image href="${spr2('fire').slice(5, -2)}" x="745" y="735" width="110" height="120"/>`),
        t.el('fglow', { position: 'absolute', left: em(600), top: em(640), width: em(400), height: em(260), background: 'radial-gradient(closest-side, rgba(255,160,70,.35), rgba(255,160,70,0))', '--o0': 0.6, animation: 'fhs-tw 1.7s ease-in-out infinite' }),
        ...drift(t, 'ember', t.n('ember', 10, (r, i) => ({ x: rr(r, 780, 820), y: 760, w: rr(r, 4, 7), x1: rr(r, -60, 60), y1: -rr(r, 160, 260), dur: rr(r, 2.5, 4), dl: -i * 0.4, fade: true, img: spr('dot', '#ffb347') }))),
        // lucioles qui flottent
        ...(t.preview ? [] : t.n('ff', 26, (r) => ({ x: rr(r, 40, 1560), y: rr(r, 560, 880), d: rr(r, 3, 6), dx: rr(r, -60, 60), dy: rr(r, -40, 40) })).map((p, i) => t.el('ff' + i, { position: 'absolute', left: em(p.x), top: em(p.y), width: em(9), height: em(9), borderRadius: '50%', background: '#e8ff8a', boxShadow: `0 0 ${em(16)} ${em(4)} rgba(220,255,120,.6)`, '--bx': em(p.dx), '--by': em(p.dy), animation: `fhs-bob ${N(p.d * 2)}s ease-in-out ${N(-i * 0.7)}s infinite, fhs-tw ${N(p.d)}s ease-in-out ${N(-i * 0.4)}s infinite` }))),
        t.el('owl', t.img(spr2('owl'), { left: em(1250), top: em(610), width: em(52), height: em(62), transformOrigin: '50% 100%', '--a': '4deg', animation: 'fhs-rock 5s ease-in-out infinite' })),
        t.still(`<image href="${spr2('owl').slice(5, -2)}" x="1250" y="610" width="52" height="62"/>`),
      ];
    },
  });

  // ---------------- ÉTÉ 3 : île tropicale, au-dessus et sous l'eau (poissons, tortue, voilier) ----------------
  def('tropical', {
    base: (o) => o.bg1,
    layers: (t, o) => {
      const PALM = { trunk: '#b07e48', trunk2: '#9a6a3a', leaf: '#2f9e44', leaf2: '#23803a' };
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.42, o.bg1], [0.5, o.bg3]])),
        ...movingSun(t, 'sun', 1300, 120, 240, (x, y, p) => glow(p + 'g', x, y, 240, '#fff6c8', 0.75) + circ(x, y, 46, '#fffbe0'), 430),
        ...clouds(t, 'cl', [{ x: -260, y: 70, k: 0.9, dx: 2000, dur: 120, dl: -30, c: '#ffffff', s: '#dcefff' }]),
        t.still(cloud(600, 90, 0.9, '#ffffff', '#dcefff')),
        t.art('sea', (p) => {
          const r = t.r('se');
          // eau : turquoise en surface, bleu profond en bas
          let s = `<defs>${lg(p + 'w', [[0, '#3fd0dc'], [0.3, '#1aa0c4'], [1, '#0a3a6a']])}</defs>` + rect(-10, 430, 1620, 480, `url(#${p}w)`);
          // île lointaine
          s += path('M760 432Q840 404 940 412Q1010 418 1050 432Z', '#3a8a6a', ' opacity=".7"');
          // rayons de lumière et reflets ondulés
          s += `<defs>${lg(p + 'ray', [[0, '#ffffff', 0.22], [1, '#ffffff', 0]])}</defs>`;
          for (let i = 0; i < 8; i++) { const x = rr(r, 100, 1500), w = rr(r, 40, 90); s += path(`M${N(x)} 436L${N(x + w)} 436L${N(x + w * 2.4)} 900L${N(x + w * 0.8)} 900Z`, `url(#${p}ray)`); }
          for (let i = 0; i < 50; i++) { const x = rr(r, 0, 1600), y = rr(r, 450, 640); s += path(`M${N(x)} ${N(y)}q10 -5 20 0t20 0`, 'none', ` stroke="#bff4ff" stroke-width="1.6" opacity="${N(rr(r, 0.2, 0.5))}"`); }
          // grande île à gauche : sable, rochers, partie immergée, trois palmiers
          s += path('M20 436Q60 470 160 480Q300 490 470 470Q520 460 540 436Z', '#2f8a9a', ' opacity=".5"') + path('M40 438Q120 380 280 372Q420 372 520 438Z', '#f2d38a') + path('M40 438Q160 420 280 424Q420 424 520 438Z', '#e3be6e');
          s += path('M420 438Q440 404 476 408Q500 416 506 438Z', '#8a8a90') + path('M440 438Q450 414 476 412L470 438Z', '#a8a8ae');
          s += palm(r, 170, 400, 210, -50, PALM) + palm(r, 290, 384, 250, 30, { ...PALM, leaf: '#3aa84c' }) + palm(r, 380, 400, 170, 60, PALM);
          // petit îlot à droite
          s += path('M1250 436Q1300 460 1400 458Q1460 450 1480 436Z', '#2f8a9a', ' opacity=".5"') + path('M1250 438Q1330 398 1400 400Q1460 404 1480 438Z', '#f2d38a') + palm(r, 1370, 410, 160, 40, PALM);
          // écume le long de la surface
          s += rect(-10, 428, 1620, 5, '#ffffff', ' opacity=".55"') + [0, 1, 2, 3, 4, 5].map(k => path(`M${k * 290 - 40} 440q30 -8 60 0t60 0`, 'none', ' stroke="#ffffff" stroke-width="2.5" opacity=".5"')).join('');
          // fond de sable, rochers, coraux variés, étoiles de mer, coquillages, algues
          s += path('M-20 905L-20 820Q300 790 700 820T1620 810L1620 905Z', '#e8cf94') + path('M-20 905L-20 850Q400 830 800 856T1620 846L1620 905Z', '#dcc080');
          [[60, 840, 90, 50], [1520, 830, 110, 60], [700, 850, 60, 30]].forEach(([x, y, w, h]) => { s += path(blob(r, x, y, w / 2, h / 2, 8, 0.3), '#5a7a8a') + path(blob(r, x - w * 0.1, y - h * 0.15, w * 0.35, h * 0.3, 7, 0.3), '#7a9aa8'); });
          const branch = (x, y, c, h) => { let q = ''; for (let k = -2; k <= 2; k++) q += path(`M${x} ${y}Q${N(x + k * 14)} ${N(y - h * 0.6)} ${N(x + k * 22)} ${N(y - h + Math.abs(k) * 12)}`, 'none', ` stroke="${c}" stroke-width="9" stroke-linecap="round"`) + circ(x + k * 22, y - h + Math.abs(k) * 12, 6, c); return q; };
          const fan = (x, y, c, h) => { let q = path(`M${x} ${y}Q${x - h * 0.8} ${y - h * 0.6} ${x - h * 0.4} ${y - h}Q${x} ${y - h * 1.15} ${x + h * 0.4} ${y - h}Q${x + h * 0.8} ${y - h * 0.6} ${x} ${y}Z`, c, ' opacity=".85"'); for (let k = -3; k <= 3; k++) q += line(`M${x} ${y}L${N(x + k * h * 0.13)} ${N(y - h * 0.95 + Math.abs(k) * 6)}`, 'rgba(0,0,0,.2)', 1.6); return q; };
          const brain = (x, y, c, w) => ell(x, y, w, w * 0.6, c) + [0, 1, 2].map(k => path(`M${N(x - w * 0.7)} ${N(y - w * 0.3 + k * w * 0.25)}q${N(w * 0.2)} ${N(-w * 0.1)} ${N(w * 0.4)} 0t${N(w * 0.4)} 0t${N(w * 0.4)} 0`, 'none', ' stroke="rgba(0,0,0,.18)" stroke-width="2"')).join('');
          s += fan(140, 846, '#c06bff', 90) + branch(260, 850, '#ff6b8a', 80) + brain(380, 852, '#ffb347', 34) + branch(560, 856, '#ffb347', 54) + fan(1060, 848, '#ff8ad8', 70) + branch(1180, 850, '#ff6b8a', 70) + brain(1320, 846, '#f2b0b8', 40) + fan(1430, 840, '#ff6b8a', 100);
          for (let i = 0; i < 14; i++) { const x = rr(r, 0, 1600); s += path(`M${N(x)} 862Q${N(x - 14)} 800 ${N(x + 4)} 740Q${N(x + 18)} 700 ${N(x + 6)} 670`, 'none', ` stroke="${pick(r, ['#3f9a5a', '#2f8a4a', '#5fb07a'])}" stroke-width="6" stroke-linecap="round"`); }
          [[470, 878, '#ff7a3c'], [940, 884, '#ffd166'], [1260, 880, '#ff6b8a']].forEach(([x, y, c]) => { s += path(`M${x} ${y - 14}L${x + 4} ${y - 4}L${x + 14} ${y - 4}L${x + 6} ${y + 3}L${x + 9} ${y + 13}L${x} ${y + 7}L${x - 9} ${y + 13}L${x - 6} ${y + 3}L${x - 14} ${y - 4}L${x - 4} ${y - 4}Z`, c); });
          for (let i = 0; i < 20; i++) s += ell(rr(r, 0, 1600), rr(r, 850, 900), rr(r, 5, 10), rr(r, 3, 5), pick(r, ['#ffffff', '#f2b0b8', '#ffe0a0']));
          return s;
        }),
        t.el('sail', t.img(cached('sail2', () => svg('0 0 100 100', path('M10 70L90 70L80 84L20 84Z', '#8a5a34') + line('M50 70V6', '#5a3a24', 3) + path('M52 8L52 66L88 66Z', '#ffffff') + path('M48 14L48 66L18 66Z', '#ff6b6b'))), { left: em(640), top: em(352), width: em(90), height: em(90), '--x1': em(420), animation: 'fhs-move 40s ease-in-out infinite alternate' })),
        ...[[200, 560, 400, 14, ['#ffb347', '#ff7a1c'], 0], [1200, 640, -380, 18, ['#5ac8fa', '#ffd166'], -6], [700, 720, 360, 16, ['#ff6b8a', '#ffd1e3'], -3], [1000, 580, -300, 12, ['#9d6bff', '#ffd166'], -8], [400, 760, 300, 20, ['#ffd166', '#3a7bd5'], -11]].map(([x, y, dx, d, [a, b], dl], i) =>
          t.el('fish' + i, { position: 'absolute', left: em(x), top: em(y), width: em(70), height: em(44), '--x1': em(dx), animation: `fhs-move ${d}s ease-in-out ${dl}s infinite alternate` }, t.E('div', { style: { width: '100%', height: '100%', backgroundImage: spr('fish', a, b), backgroundSize: '100% 100%', transform: dx < 0 ? 'scaleX(-1)' : undefined } }))),
        t.el('turtle', t.img(spr2('turtle'), { left: em(-120), top: em(620), width: em(100), height: em(70), '--x1': em(1840), '--y1': em(-60), animation: 'fhs-move 50s linear -15s infinite' })),
        ...drift(t, 'bub', t.n('bub', 14, (r) => ({ x: rr(r, 100, 1500), y: 880, w: rr(r, 8, 18), y1: -440, x1: rr(r, -30, 30), dur: rr(r, 6, 11), dl: -r() * 11, sw: 1.5, swd: 2, op: 0.7, img: spr('bubble') }))),
        ...drift(t, 'gl', t.n('gl', 2, (r, i) => ({ x: -100, y: rr(r, 180, 300), w: 46, h: 20, x1: 1900, y1: rr(r, -40, 40), dur: rr(r, 26, 34), dl: -i * 14, wing: 'gull', flap: 0.8 }))),
      ];
    },
  });

  // ---------------- ÉTÉ 4 : fête foraine au bord de la mer (grande roue, manège, barbe à papa) ----------------
  def('fair', {
    base: (o) => o.bg2,
    layers: (t, o) => {
      const E = t.E, WX = 1250, WY = 440, WR = 230, bulbs = ['#ffd166', '#ff6b6b', '#5ee38a', '#5aa9ff', '#ff8ad8'];
      const GC = ['#e63946', '#ffd166', '#3a7bd5', '#5ee38a', '#ff8ad8', '#f08a24', '#9d6bff', '#2ec4d6'];
      // roue : double jante, rayons croisés, ampoules, moyeu
      const wheel = cached('fairwheel2', () => svg('-250 -250 500 500', circ(0, 0, WR, 'none', ' stroke="#f4f0ff" stroke-width="9"') + circ(0, 0, WR - 26, 'none', ' stroke="#ff8ad8" stroke-width="4"') + circ(0, 0, 70, 'none', ' stroke="#f4f0ff" stroke-width="4"')
        + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, b = a + Math.PI / 8; return line(`M${N(Math.cos(a) * 70)} ${N(Math.sin(a) * 70)}L${N(Math.cos(b) * WR)} ${N(Math.sin(b) * WR)}M${N(Math.cos(b) * 70)} ${N(Math.sin(b) * 70)}L${N(Math.cos(a) * WR)} ${N(Math.sin(a) * WR)}`, '#e6e0f5', 2.5) + line(`M0 0L${N(Math.cos(a) * WR)} ${N(Math.sin(a) * WR)}`, '#ffffff', 3.5); }).join('')
        + Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16; return circ(Math.cos(a) * WR, Math.sin(a) * WR, 6, bulbs[i % 5]) + circ(Math.cos(a) * (WR - 26), Math.sin(a) * (WR - 26), 3.5, bulbs[(i + 2) % 5]); }).join('') + circ(0, 0, 26, '#ffd166') + circ(0, 0, 12, '#c9a030')));
      // nacelle suspendue : toit, cabine, passagers en ombre chinoise
      const gond = (c) => cached('gond|' + c, () => svg('0 0 60 70', line('M30 0V16', '#d9d4e8', 3) + path('M8 22Q30 4 52 22Z', c) + rect(10, 22, 40, 6, 'rgba(0,0,0,.2)') + path('M10 28L50 28L46 60Q30 66 14 60Z', c) + rect(14, 30, 32, 14, '#2a2050', ' opacity=".5"') + circ(24, 38, 5, '#2a2050') + circ(37, 37, 5, '#2a2050') + rect(10, 44, 40, 4, '#ffffff', ' opacity=".5"')));
      // chariot de barbe à papa
      const cart = cached('ccart', () => svg('0 0 160 190', line('M80 10V70', '#c9c9d6', 4) + path('M14 40Q80 -10 146 40Z', '#ff8ad8') + Array.from({ length: 6 }, (_, i) => path(`M${14 + i * 22} 40L${36 + i * 22} 40L${36 + i * 22} 50Q${25 + i * 22} 56 ${14 + i * 22} 50Z`, i % 2 ? '#ffffff' : '#ff8ad8')).join('')
        + rect(20, 96, 120, 64, '#ffffff', ' rx="8"') + rect(20, 96, 120, 18, '#ff8ad8', ' rx="8"') + rect(30, 122, 100, 26, '#ffd1e8', ' rx="4"') + circ(52, 172, 14, '#3a3a50') + circ(52, 172, 5, '#c9c9d6') + circ(116, 172, 14, '#3a3a50') + circ(116, 172, 5, '#c9c9d6')
        + [[44, 84], [64, 76], [84, 82], [104, 78]].map(([x, y], i) => line(`M${x} ${y + 14}V${y + 30}`, '#f3e3c3', 2.5) + circ(x, y, 12, ['#ffb3d9', '#bfe2ff', '#ffb3d9', '#e6c8ff'][i]) + circ(x - 4, y - 4, 4, '#ffffff', ' opacity=".6"')).join('')));
      // tente rayée de stand
      const booth = (x, b, w, a, c) => { let s = ell(x + w / 2, b + 4, w * 0.6, 10, 'rgba(0,0,0,.3)') + rect(x, b - 110, w, 110, '#3a2a4a') + rect(x + 10, b - 96, w - 20, 50, '#ffd27a') + rect(x + 6, b - 46, w - 12, 46, '#5a3a5a') + rect(x + 6, b - 46, w - 12, 8, '#7a4a7a');
        for (let k = 0; k < 5; k++) s += circ(x + 26 + k * (w - 52) / 4, b - 62, 9, bulbs[k]) + rect(x + 22 + k * (w - 52) / 4, b - 80, 8, 10, '#ffffff', ' opacity=".5"');
        const n = 7; s += path(`M${x - 10} ${b - 110}L${x + w / 2} ${b - 170}L${x + w + 10} ${b - 110}Z`, a); for (let k = 0; k < n; k += 2) s += path(`M${x + w / 2} ${b - 170}L${N(x - 10 + (w + 20) * k / n)} ${b - 110}L${N(x - 10 + (w + 20) * (k + 1) / n)} ${b - 110}Z`, c);
        for (let k = 0; k < n; k++) s += path(`M${N(x - 10 + (w + 20) * k / n)} ${b - 110}L${N(x - 10 + (w + 20) * (k + 1) / n)} ${b - 110}L${N(x - 10 + (w + 20) * (k + 1) / n)} ${b - 98}Q${N(x - 10 + (w + 20) * (k + 0.5) / n)} ${b - 88} ${N(x - 10 + (w + 20) * k / n)} ${b - 98}Z`, k % 2 ? a : c);
        return s + line(`M${x + w / 2} ${b - 170}V${b - 190}`, '#ffd166', 3) + path(`M${x + w / 2} ${b - 190}l18 6l-18 6Z`, a); };
      const CX = 420, CB = 770;
      return [
        t.art('sky', (p) => sky(p + 's', [[0, o.bg2], [0.5, o.bg1], [0.78, o.bg3]]) + starsSvg(t.r('st'), 50, { y1: 260 })),
        t.art('sea', (p) => {
          const r = t.r('se');
          let s = `<defs>${lg(p + 'w', [[0, '#4a4a8a'], [1, '#1b2350']])}</defs>` + rect(-10, 590, 1620, 140, `url(#${p}w)`);
          // ville sur la côte au loin, avec ses lumières
          s += skyline(r, { y: 592, minW: 20, maxW: 50, minH: 16, maxH: 60, fill: '#2a2a5a', win: ['#ffd27a', '#ffb0d0'], winW: 3, winH: 4, gapX: 5, gapY: 5, winP: 0.4 });
          for (let i = 0; i < 26; i++) s += rect(rr(r, 0, 1600), rr(r, 600, 720), rr(r, 30, 110), 2, pick(r, ['#ffd166', '#ff8ad8', '#5aa9ff']), ` opacity="${N(rr(r, 0.15, 0.35))}"`);
          // reflet de la grande roue dans l'eau
          s += ell(WX, 690, 200, 20, '#ff8ad8', ' opacity=".12"');
          return s;
        }),
        // le ponton en bois, en perspective
        t.art('deck', (p) => {
          const r = t.r('de');
          let s = `<defs>${lg(p + 'd', [[0, '#5a3d48'], [1, '#7a5440']])}</defs>` + rect(-10, 730, 1620, 180, `url(#${p}d)`) + rect(-10, 726, 1620, 8, '#c9a0b0', ' opacity=".5"');
          for (let i = -14; i <= 14; i++) s += line(`M${800 + i * 60} 730L${800 + i * 150} 905`, '#4a3038', 2.5, ' opacity=".7"');
          for (let k = 0; k < 6; k++) { const y = 730 + Math.pow(k / 6, 1.6) * 175; s += line(`M-10 ${N(y)}H1610`, '#4a3038', 1.5, ' opacity=".5"'); }
          // reflets colorés des lumières sur les planches
          for (let i = 0; i < 18; i++) s += ell(rr(r, 0, 1600), rr(r, 760, 890), rr(r, 30, 70), rr(r, 4, 9), pick(r, bulbs), ' opacity=".14"');
          // rambarde côté mer
          for (let x = -10; x < 1620; x += 50) s += rect(x, 700, 5, 32, '#e6d8e8');
          s += line('M-10 704H1610', '#f4ecf6', 5) + line('M-10 718H1610', '#e6d8e8', 2.5);
          s += booth(30, 780, 170, '#e63946', '#ffffff') + booth(1440, 790, 150, '#3a7bd5', '#ffffff');
          return s;
        }),
        // grande roue : structure en A, puis roue qui tourne avec des nacelles qui restent droites
        t.art('legs', (p) => {
          let s = '';
          [[-1, '#d9d4e8'], [1, '#c9c2dc']].forEach(([k, c]) => { s += path(`M${WX} ${WY}L${WX + k * 170} 770L${WX + k * 150} 770L${WX} ${WY + 26}Z`, c); for (let j = 1; j < 5; j++) { const y = WY + (770 - WY) * j / 5, x = WX + k * 160 * j / 5; s += line(`M${WX + k * 12} ${N(y - 10)}L${N(x)} ${N(y)}`, c, 3); } });
          s += line(`M${WX - 100} 640H${WX + 100}`, '#c9c2dc', 5) + rect(WX - 60, 712, 120, 58, '#5a3a6a') + rect(WX - 48, 722, 96, 22, '#ffd27a') + path(`M${WX - 70} 714L${WX} 690L${WX + 70} 714Z`, '#e63946');
          return s;
        }),
        t.el('wheel', { position: 'absolute', left: em(WX - 250), top: em(WY - 250), width: em(500), height: em(500), animation: 'fhs-spin 60s linear infinite' }, [
          E('div', { key: 'w', style: { position: 'absolute', inset: 0, backgroundImage: wheel, backgroundSize: '100% 100%' } }),
          ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, x = 250 + Math.cos(a) * WR, y = 250 + Math.sin(a) * WR; return E('div', { key: 'g' + i, style: { position: 'absolute', left: em(x - 25), top: em(y), width: em(50), height: em(58), backgroundImage: gond(GC[i]), backgroundSize: '100% 100%', transformOrigin: '50% 0', animation: 'fhs-spinr 60s linear infinite' } }); }),
        ]),
        t.still(`<image href="${wheel.slice(5, -2)}" x="${WX - 250}" y="${WY - 250}" width="500" height="500"/>` + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<image href="${gond(GC[i]).slice(5, -2)}" x="${N(WX + Math.cos(a) * WR - 25)}" y="${N(WY + Math.sin(a) * WR)}" width="50" height="58"/>`; }).join('')),
        // manège : plancher lumineux, colonne, toit rayé à festons, chevaux de bois
        t.art('carousel', (p) => {
          let s = ell(CX, CB + 10, 210, 24, 'rgba(0,0,0,.35)') + ell(CX, CB, 200, 22, '#7a2a3a') + ell(CX, CB - 8, 200, 22, '#c8321e') + rect(CX - 200, CB - 8, 400, 8, '#c8321e');
          for (let k = 0; k < 14; k++) { const a = Math.PI * k / 13; s += circ(CX - Math.cos(a) * 196, CB - 2 + Math.sin(a) * 20, 3.5, bulbs[k % 5]); }
          s += rect(CX - 22, CB - 230, 44, 222, '#ffd166') + rect(CX - 22, CB - 230, 14, 222, '#ffe7a0') + rect(CX - 26, CB - 140, 52, 10, '#e63946');
          for (let k = 0; k < 6; k++) { const x = CX - 165 + k * 66; s += line(`M${x} ${CB - 226}V${CB - 16}`, '#f4d070', 4); }
          const n = 10, y0 = CB - 226;
          s += path(`M${CX - 220} ${y0}L${CX} ${y0 - 90}L${CX + 220} ${y0}Z`, '#e63946'); for (let k = 0; k < n; k += 2) s += path(`M${CX} ${y0 - 90}L${N(CX - 220 + 440 * k / n)} ${y0}L${N(CX - 220 + 440 * (k + 1) / n)} ${y0}Z`, '#ffffff');
          s += rect(CX - 222, y0 - 2, 444, 16, '#ffd166');
          for (let k = 0; k < 14; k++) { const x = CX - 222 + k * 444 / 14; s += path(`M${N(x)} ${y0 + 14}L${N(x + 444 / 14)} ${y0 + 14}Q${N(x + 222 / 14)} ${y0 + 34} ${N(x)} ${y0 + 14}Z`, k % 2 ? '#e63946' : '#ffffff') + circ(x + 222 / 14, y0 + 6, 3.5, bulbs[k % 5]); }
          s += line(`M${CX} ${y0 - 90}V${y0 - 116}`, '#ffd166', 3) + path(`M${CX} ${y0 - 116}l22 7l-22 7Z`, '#3a7bd5');
          return s;
        }),
        ...[[CX - 165, '#ffffff', 0], [CX - 99, '#ffd1e3', -0.7], [CX + 33, '#bfe2ff', -1.4], [CX + 99, '#ffe9a8', -2.1], [CX + 165, '#d9c8ff', -0.35]].map(([x, c, dl], i) => t.el('horse' + i, t.img(spr2('horse', c), { left: em(x - 30), top: em(CB - 150), width: em(60), height: em(110), '--bx': '0em', '--by': em(-24), animation: `fhs-bob 2.8s ease-in-out ${dl}s infinite` }))),
        t.still(`<image href="${spr2('horse', '#ffffff').slice(5, -2)}" x="${CX - 195}" y="${CB - 150}" width="60" height="110"/><image href="${spr2('horse', '#bfe2ff').slice(5, -2)}" x="${CX + 3}" y="${CB - 150}" width="60" height="110"/>`),
        // guirlandes au-dessus du ponton
        t.art('wires', () => [[-20, 560, 640, 560], [1500, 560, 1620, 540]].map(([a, ya, b, yb]) => path(`M${a} ${ya}Q${(a + b) / 2} ${ya + 80} ${b} ${yb}`, 'none', ' stroke="#2a2040" stroke-width="2"')).join('')),
        ...(t.preview ? [] : Array.from({ length: 16 }, (_, i) => { const u = (i + 0.5) / 16, x = -20 + 660 * u, y = 560 + 2 * (1 - u) * u * 80; return t.E('div', { key: 'gb' + i, style: { position: 'absolute', left: em(x - 6), top: em(y), width: em(11), height: em(14), borderRadius: '50%', background: bulbs[i % 5], boxShadow: `0 0 ${em(12)} ${bulbs[i % 5]}`, '--o0': 0.35, animation: `fhs-tw ${N(1.2 + (i % 3) * 0.4)}s ease-in-out ${N(-i * 0.25)}s infinite` } }); })),
        // lampadaires
        t.art('lamps', (p) => [700, 980].map((x, i) => glow(p + 'l' + i, x, 600, 110, '#ffd27a', 0.45) + rect(x - 4, 606, 8, 170, '#2a2040') + circ(x, 600, 12, '#ffe3a3') + rect(x - 12, 772, 24, 8, '#2a2040')).join('')),
        t.el('cotton', t.img(cart, { left: em(760), top: em(700), width: em(160), height: em(190), transformOrigin: '50% 100%', '--a': '2deg', animation: 'fhs-rock 3s ease-in-out infinite' })),
        t.still(`<image href="${cart.slice(5, -2)}" x="760" y="700" width="160" height="190"/>`),
        ...fireworks(t, 'fw', 3, { area: [200, 80, 1000, 260], colors: ['#ffd166', '#ff6b6b', '#5aa9ff', '#ff8ad8', '#5ee38a'], ground: 560, gap: 2.4 }),
        ...drift(t, 'gl', t.n('gl', 2, (r, i) => ({ x: -100, y: rr(r, 300, 420), w: 50, h: 22, x1: 1900, y1: rr(r, -40, 40), dur: rr(r, 28, 36), dl: -i * 15, wing: 'gull', flap: 0.8 }))),
      ];
    },
  });

  function render(id, E, o, env) {
    injectCss();
    const sc = SC[id] || SC.winter;
    if (sc.render) return sc.render(E, o, env);
    // « cover » : on remplit l'écran quitte à rogner les côtés ; « fit » : toute la largeur reste visible (le fond uni complète en haut/bas)
    const vw = Math.max(1, env.vw), vh = Math.max(1, env.vh), fit = sc.fit && vw < vh * 16 / 9, sw = Math.round(fit ? vw : Math.max(vw, vh * 16 / 9)), sh = Math.round(sw * 9 / 16);
    const key = [id, o.bg1, o.bg2, o.bg3, sw, fit ? vh : 0].join('|');
    let el = RENDERED.get(key);
    if (!el) {
      const t = tools(E, id, o, 'render');
      // décor « fit » plus bas que l'écran : ses bords haut/bas se fondent dans la couleur du fond (pas de coupure nette)
      const fade = sc.fit === 'center' ? 'linear-gradient(180deg, transparent, #000 7%, #000 93%, transparent)' : 'linear-gradient(180deg, transparent, #000 9%)';
      el = E('div', { key: 'stage-' + id, style: { position: 'absolute', left: '50%', bottom: fit && sc.fit === 'center' ? Math.round((vh - sh) / 2) : 0, width: sw, height: sh, marginLeft: -sw / 2, fontSize: sw / 160 + 'px', overflow: 'hidden', pointerEvents: 'none', ...(fit && sh < vh - 4 ? { WebkitMaskImage: fade, maskImage: fade } : null) } }, sc.layers(t, o).filter(Boolean));
      if (RENDERED.size > 12) RENDERED.clear();
      RENDERED.set(key, el);
    }
    return el;
  }
  // aperçu pour les cartes de thèmes : tous les dessins fixes (+ quelques éléments figés) dans une seule image
  function preview(id, o) {
    const sc = SC[id] || SC.winter;
    if (sc.preview) return sc.preview(o);
    return cached('pv|' + id + '|' + [o.bg1, o.bg2, o.bg3].join(','), () => { const t = tools(null, id, o, 'preview'); sc.layers(t, o); return svg(`0 0 ${W} ${H}`, t.bodies.join('')); });
  }
  const base = (id, o) => (SC[id] && SC[id].base ? SC[id].base(o) : o.bg2 || '#0b0a09');

  window.FHScenes = { ids, has: (id) => !!SC[id], render, preview, base, _: { W, H, N, P, em, prng, seedOf, pick, rr, svg, cached, lg, rg, rect, circ, ell, path, line, sky, glow, profile, smooth, hill, mountains, pine, leafy, cloud, starsSvg, moonSvg, skyline, grass, flower, tulip, spr, drift, def, SC, fir, tree, bush, blob, palm, house } };
})();
