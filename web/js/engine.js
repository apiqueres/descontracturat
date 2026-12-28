/* Motor de "recortes de papel" animados.
   Cada escena se redibuja a 12 fps (como la animación 2D clásica, "a doses")
   y cada vértice tiembla un poco cada pocos fotogramas: el trazo parece vivo. */
(function () {
  const C = {
    t: '#37AB9C', o: '#F68712', w: '#FFFFFF', ink: '#0C3F39',
    td: '#22796D', od: '#CF6A05', m: '#D9F0EC', op: '#FFE3C4', wd: '#CFE6E2'
  };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rad = d => d * Math.PI / 180;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = k => k * k * (3 - 2 * k);
  const mix = (a, b, k) => {
    if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, k);
    if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mix(v, b[i], k));
    return k < .5 ? a : b;
  };
  /* Fotogramas clave: K(u, [[0,{x:1}],[.5,{x:4}],[1,{x:1}]]) */
  function K(u, frames) {
    let cur = Object.assign({}, frames[0][1]);
    for (let i = 1; i < frames.length; i++) {
      const [t1, f1] = frames[i], t0 = frames[i - 1][0];
      const next = Object.assign({}, cur, f1);
      if (u <= t1) {
        const k = smooth(clamp((u - t0) / (t1 - t0 || 1)));
        const r = {};
        for (const key in next) r[key] = key in cur ? mix(cur[key], next[key], k) : next[key];
        return r;
      }
      cur = next;
    }
    return cur;
  }
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const n1 = v => Math.round(v * 10) / 10;

  class Pen {
    constructor() { this.out = []; this.seed = 0; this.id = 0; this.jit = 1.3; }
    begin(frame) { this.out.length = 0; this.id = 0; this.seed = Math.floor(frame / 3) % 4; }
    j(amt) { this.id++; return hash(this.id * 1.37 + this.seed * 57.3) * amt; }
    /* irregularidad de tijera: fija, no tiembla */
    fix(k, amt) { return hash(k * 7.7 + 3.1) * amt; }
    push(t) { this.out.push(`<g transform="${t}">`); return this; }
    pop() { this.out.push('</g>'); return this; }
    raw(s) { this.out.push(s); return this; }
    poly(pts, fill, o = {}) {
      const a = o.jit ?? this.jit;
      const d = pts.map(p => n1(p[0] + this.j(a)) + ' ' + n1(p[1] + this.j(a))).join('L');
      this.out.push(`<path d="M${d}Z" fill="${fill}" stroke="${o.stroke || fill}" stroke-width="${o.stroke ? (o.sw || 4) : (o.rnd ?? 3)}" stroke-linejoin="round"/>`);
      return this;
    }
    rect(x, y, w, h, fill, o) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, o); }
    line(pts, color, w = 5, o = {}) {
      const a = o.jit ?? this.jit;
      const d = pts.map(p => n1(p[0] + this.j(a)) + ' ' + n1(p[1] + this.j(a))).join('L');
      this.out.push(`<path d="M${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="${o.cap || 'round'}" stroke-linejoin="round"/>`);
      return this;
    }
    static spline(p, closed) {
      const N = p.length, at = i => closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)];
      let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
      for (let i = 0; i < (closed ? N : N - 1); i++) {
        const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
        d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
      }
      return d + (closed ? 'Z' : '');
    }
    curve(pts, color, w = 5, o = {}) {
      const a = o.jit ?? this.jit;
      const p = pts.map(q => [q[0] + this.j(a), q[1] + this.j(a)]);
      this.out.push(`<path d="${Pen.spline(p, o.closed)}" fill="${o.fill || 'none'}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
      return this;
    }
    blob(cx, cy, rx, fill, ry = rx, o = {}) {
      const N = 14, p = [], a = Math.min(this.jit, rx * .05);
      for (let i = 0; i < N; i++) {
        const an = i / N * Math.PI * 2, k = 1 + this.fix(i, .018);
        p.push([cx + Math.cos(an) * rx * k + this.j(a), cy + Math.sin(an) * ry * k + this.j(a)]);
      }
      this.out.push(`<path d="${Pen.spline(p, true)}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 4}"` : ''}/>`);
      return this;
    }
    burst(cx, cy, r, fill, n = 9, rot = 0) {
      const p = [];
      for (let i = 0; i < n * 2; i++) {
        const an = rad(rot) + i / n * Math.PI, q = i % 2 ? r * .42 : r * (1 + this.fix(i, .22));
        p.push([cx + Math.cos(an) * q, cy + Math.sin(an) * q]);
      }
      return this.poly(p, fill, { jit: Math.min(2.5, r * .06) });
    }
    /* estrella "atómica" de los 50 */
    atom(cx, cy, r, color, rot = 0, w = 4) {
      for (let i = 0; i < 4; i++) {
        const an = rad(rot + i * 45), q = i % 2 ? r * .6 : r;
        this.line([[cx - Math.cos(an) * q, cy - Math.sin(an) * q], [cx + Math.cos(an) * q, cy + Math.sin(an) * q]], color, w);
      }
      return this;
    }
    text(x, y, s, color, size, rot = 0, anchor = 'middle') {
      this.out.push(`<text x="${n1(x)}" y="${n1(y)}" fill="${color}" font-family="Subscriber" font-size="${size}" text-anchor="${anchor}" transform="rotate(${n1(rot + this.j(.6))} ${n1(x)} ${n1(y)})">${s}</text>`);
      return this;
    }
    ticks(cx, cy, r, color, from, to, n, len = 16, w = 5) {
      for (let i = 0; i < n; i++) {
        const an = rad(lerp(from, to, n > 1 ? i / (n - 1) : .5));
        this.line([[cx + Math.cos(an) * r, cy + Math.sin(an) * r], [cx + Math.cos(an) * (r + len), cy + Math.sin(an) * (r + len)]], color, w);
      }
      return this;
    }

    limb(A, B, D, w, fill) {
      const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
      const a = nrm(A, B), b = nrm(B, D);
      let m = [a[0] + b[0], a[1] + b[1]]; const l = Math.hypot(m[0], m[1]) || 1;
      m = [m[0] / l, m[1] / l]; const k = 1 / Math.max(.72, m[0] * a[0] + m[1] * a[1]);
      const o = (p, n, q) => [p[0] + n[0] * q, p[1] + n[1] * q];
      return this.poly([o(A, a, w[0]), o(B, m, w[1] * k), o(D, b, w[2]), o(D, b, -w[2]), o(B, m, -w[1] * k), o(A, a, -w[0])], fill);
    }

    /* Figura recortada. Manos y pies van a un destino (cinemática inversa).
       x,y cadera · tor ángulo del torso · ha/hb manos · fa/fb pies · dir mira a 1/-1 */
    fig(q, c = 'o', o = {}) {
      const near = { o: C.o, t: C.t, w: C.w, ink: C.ink }[c] || c;
      const far = { o: C.od, t: C.td, w: C.wd, ink: '#072A26' }[c] || c;
      const eye = c === 'w' ? C.ink : C.w, pup = c === 'w' ? C.w : C.ink;
      const s = q.s || 1, dir = q.dir || 1, tor = rad(q.tor ?? -90);
      const T = [Math.cos(tor), Math.sin(tor)], N = [-T[1], T[0]];
      const hip = [q.x, q.y], L = 92 * s;
      const sh = [hip[0] + T[0] * L, hip[1] + T[1] * L];
      const sho = [sh[0] - T[0] * 9 * s, sh[1] - T[1] * 9 * s];
      const ik = (A, P, l1, l2, bend) => {
        let dx = P[0] - A[0], dy = P[1] - A[1], d = Math.hypot(dx, dy) || 1;
        const max = (l1 + l2) * .995;
        if (d > max) {
          const over = Math.min(d / max, 1.22); l1 *= over; l2 *= over;
          const mm = (l1 + l2) * .995; if (d > mm) { dx *= mm / d; dy *= mm / d; d = mm; }
        }
        const a1 = Math.atan2(dy, dx) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
        return [[A[0] + Math.cos(a1) * l1, A[1] + Math.sin(a1) * l1], [A[0] + dx, A[1] + dy]];
      };
      const arm = (P, bend, col, off) => {
        const A = [sho[0] + N[0] * off * s, sho[1] + N[1] * off * s];
        const [B, D] = ik(A, P, 48 * s, 47 * s, bend);
        this.limb(A, B, D, [10 * s, 8 * s, 5.5 * s], col);
        this.blob(D[0], D[1], 8.5 * s, col);
      };
      const leg = (P, bend, col, off, ft) => {
        const A = [hip[0] + N[0] * off * s, hip[1] + N[1] * off * s];
        const [B, D] = ik(A, P, 62 * s, 62 * s, bend);
        this.limb(A, B, D, [14 * s, 10 * s, 5.5 * s], col);
        const f = rad(ft ?? (dir > 0 ? 0 : 180)), sx = Math.atan2(D[1] - B[1], D[0] - B[0]);
        const u = [Math.cos(f), Math.sin(f)], v = [Math.cos(sx), Math.sin(sx)];
        const at = (a, b) => [D[0] + u[0] * a * s + v[0] * b * s, D[1] + u[1] * a * s + v[1] * b * s];
        this.poly([at(-7, -3), at(5, -7), at(26, 6), at(-7, 6)], col);
      };
      if (q.hb) arm(q.hb, q.bb ?? dir, far, 6 * dir);
      if (q.fb) leg(q.fb, q.kb ?? -dir, far, 4 * dir, q.ftb ?? q.ft);
      const P = (b, a, r) => [b[0] + N[0] * a * s + T[0] * r * s, b[1] + N[1] * a * s + T[1] * r * s];
      this.poly([P(hip, -15, -6), P(hip, 14, -9), P(sh, 21, -2), P(sh, 5, 3), P(sh, -23, 1)], near);
      if (o.uniform) this.line([P(sh, -9, 0), P(sh, 1, -20), P(sh, 10, 0)], c === 'w' ? C.t : C.w, 3.5 * s);
      if (q.fa) leg(q.fa, q.ka ?? -dir, near, -2 * dir, q.ft);
      /* la cabeza es un punto separado del cuerpo, como en el logo */
      const hr = rad(q.hr || 0), H = [Math.cos(tor + hr), Math.sin(tor + hr)], R = 25 * s;
      const hd = [sh[0] + H[0] * (R + 9 * s) + (q.hx || 0), sh[1] + H[1] * (R + 9 * s) + (q.hy || 0)];
      const up = q.up !== undefined ? q.up : (q.tor ?? -90) + 90 + (q.hr || 0);
      this.push(`translate(${n1(hd[0])} ${n1(hd[1])}) rotate(${n1(up)}) scale(${(dir * s).toFixed(2)} ${s.toFixed(2)})`);
      if (o.bun) this.blob(-20, -20, 11, near);
      this.poly([[18, -8], [35, 5], [18, 11]], near);
      this.blob(0, 0, 25, near);
      if (o.hair) this.poly([[-25, 1], [-24, -16], [-9, -29], [12, -31], [24, -20], [13, -15], [-10, -13], [-17, 3]], c === 'ink' ? C.t : C.ink);
      if (o.band) this.poly([[-25, -9], [24, -11], [24, -4], [-25, -1]], C.w);
      const md = q.mood || 'ok';
      if (md === 'calm') { this.curve([[3, -2], [9, 3], [16, -2]], eye, 3.4); this.curve([[4, 12], [11, 16], [18, 11]], eye, 3.2); }
      else if (md === 'pain') { this.line([[4, -8], [13, -2], [4, 4]], eye, 3.6); this.line([[3, 14], [7, 11], [11, 15], [15, 11], [19, 14]], eye, 3); }
      else if (md === 'wow') { this.blob(10, -4, 8.5, eye); this.blob(12, -4, 3, pup); this.blob(13, 13, 4.5, eye); }
      else if (md === 'dizzy') { this.line([[4, -8], [14, 2]], eye, 3.4); this.line([[14, -8], [4, 2]], eye, 3.4); this.curve([[4, 13], [10, 10], [17, 14]], eye, 3); }
      else {
        if ((this.frame || 0) % 44 < 2) this.line([[5, -3], [15, -3]], eye, 3.2);
        else { this.blob(10, -3, 7, eye); this.blob(12.5, -3, 3, pup); }
        this.curve([[5, 12], [12, 15], [18, 10]], eye, 3.2);
      }
      this.pop();
      if (q.ha) arm(q.ha, q.ba ?? dir, near, -4 * dir);
      return { sh, hd, hip };
    }
  }

  const live = new Set();
  class Stage {
    constructor(svg, draw, o = {}) {
      this.svg = svg; this.draw = draw; this.pen = new Pen(); this.frame = 0; this.o = o; this.state = o.state || {};
      new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { this.render(); live.add(this); } else live.delete(this);
      }), { rootMargin: '80px' }).observe(svg);
      this.render();
    }
    render() {
      const f = REDUCED ? (this.o.still ?? 20) : this.frame;
      this.pen.begin(f); this.pen.frame = f;
      this.draw(this.pen, f / 12, this.state);
      this.svg.innerHTML = this.pen.out.join('');
    }
  }
  let acc = 0, prev = 0;
  function loop(ts) {
    acc += Math.min(200, ts - prev); prev = ts;
    if (acc >= 1000 / 12) {
      acc %= 1000 / 12;
      live.forEach(s => { s.frame++; s.render(); });
    }
    requestAnimationFrame(loop);
  }
  if (!REDUCED) requestAnimationFrame(loop);

  window.PAPER = { C, K, Pen, Stage, lerp, clamp, smooth, mix, hash, rad, REDUCED };
})();
