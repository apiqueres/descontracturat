/* Descontractura't · animaciones de la página */
(function () {
  const { C, Stage, Pen, clamp, lerp, smooth, hash, REDUCED } = window.PAPER;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const GS = window.gsap && window.ScrollTrigger;
  if (GS) gsap.registerPlugin(ScrollTrigger);

  $$('[data-logo]').forEach(s => s.innerHTML = window.LOGO);

  /* ---------- bordes rasgados ---------- */
  $$('[data-tear]').forEach((el, k) => {
    let d = 'M0 0H1200V' + (22 + hash(k) * 8), x = 1200, i = 0;
    while (x > 0) { x -= 7 + Math.abs(hash(k * 91 + i)) * 24; i++; d += `L${Math.max(0, x).toFixed(1)} ${(23 + hash(k * 37 + i * 1.7) * 9 + Math.sin(i / 5 + k) * 6).toFixed(1)}`; }
    el.innerHTML = `<svg viewBox="0 0 1200 42" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="${d}Z"/></svg>`;
  });

  /* ---------- vídeos: solo se cargan y reproducen a la vista ---------- */
  const films = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (REDUCED) return;
    if (isIntersecting) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
  }), { rootMargin: '120px' });
  $$('[data-film]').forEach(v => films.observe(v));

  /* ---------- loading con el logo ---------- */
  const loader = $('#loader'), logo = $('.loader-logo');
  let opened = false;
  function heroIn() {
    if (!GS || REDUCED) return;
    gsap.timeline()
      .from('.hero h1 .ln > span', { yPercent: 108, rotate: 5, duration: .75, stagger: .13, ease: 'steps(9)' })
      .fromTo('.scribbled path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, ease: 'steps(11)' }, '-=.15')
      .from('.hero-copy > p, .hero-cta .btn', { opacity: 0, y: 26, rotate: 2, duration: .4, stagger: .1, ease: 'steps(5)' }, '-=.7');
  }
  function open() {
    if (opened) return; opened = true;
    if (!GS || REDUCED) { loader.classList.add('gone'); return; }
    setTimeout(() => loader.classList.add('gone'), 2500); /* pase lo que pase, la página queda libre */
    gsap.timeline({ onComplete: () => loader.classList.add('gone') })
      .to(logo, { scale: .8, opacity: 0, duration: .25, ease: 'steps(3)' })
      .to('.loader-strips i', { yPercent: i => i % 2 ? 104 : -104, duration: .7, stagger: .05, ease: 'steps(9)' })
      .add(heroIn, '-=.62');
  }
  if (!GS || REDUCED) open();
  else {
    logo.innerHTML = window.LOGO;
    const [z1, z2, d1, d2] = ['.z1', '.z2', '.d1', '.d2'].map(s => $(s, logo));
    [z1, z2].forEach(z => { const L = z.getTotalLength(); gsap.set(z, { strokeDasharray: L + 30, strokeDashoffset: L + 30, opacity: 0 }); });
    const o = { transformOrigin: '50% 50%' };
    gsap.set(d1, { ...o, y: -520 }); gsap.set(d2, { ...o, scale: 0 });
    gsap.set($$('.lt', logo), { ...o, scale: 0, rotate: i => hash(i) * 40 });
    const tl = gsap.timeline({ onComplete: () => gsap.delayedCall(.35, open) });
    tl.to(d1, { y: 64, duration: .42, ease: 'power2.in' })
      .to(d1, { scaleY: .62, scaleX: 1.3, duration: .09 })
      .set(z1, { opacity: 1 }, '<').to(z1, { strokeDashoffset: 0, duration: .4, ease: 'steps(6)' }, '<')
      .to(d1, { y: -46, scaleY: 1.12, scaleX: .92, duration: .22, ease: 'power2.out' })
      .to(d1, { y: 0, scale: 1, duration: .2, ease: 'power2.in' })
      .to($$('.lt', logo), { scale: 1, rotate: 0, duration: .3, stagger: .022, ease: 'back.out(2.6)' }, '-=.3')
      .set(z2, { opacity: 1 }, '-=.45').to(z2, { strokeDashoffset: 0, duration: .5, ease: 'steps(8)' }, '<')
      .to(d2, { scale: 1, duration: .3, ease: 'back.out(3)' }, '-=.12')
      .to(d1, { x: 26, rotate: 20, duration: .16, ease: 'steps(2)' }, '+=.1')
      .to(d2, { x: -26, duration: .16, ease: 'steps(2)' }, '<')
      .to([d1, d2], { x: 0, duration: .16, ease: 'steps(2)' });
    addEventListener('keydown', open, { once: true }); loader.addEventListener('click', open);
    setTimeout(open, 6000);
  }

  /* ---------- navegación ---------- */
  const nav = $('#nav'), dock = $('#dock'); let py = 0;
  const booking = $('#reserva');
  addEventListener('scroll', () => {
    const y = scrollY; nav.classList.toggle('hide', y > py && y > 300); if (Math.abs(y - py) > 4) py = y;
    const b = booking.getBoundingClientRect();
    dock.classList.toggle('on', y > innerHeight * .7 && !(b.top < innerHeight * .7 && b.bottom > 120));
  }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('hide'));

  /* ---------- progreso de una sección 0..1 ---------- */
  const watch = [];
  function progress(el, fn) { watch.push([el, fn]); }
  function tick() {
    for (const [el, fn] of watch) {
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      fn(r);
    }
  }
  addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true }); addEventListener('resize', tick);

  /* ---------- el nudo que se deshace y acaba siendo el logo ---------- */
  const knot = { p: REDUCED ? 1 : 0 };
  const N = 170, tangled = [], line = [];
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1), a = s * Math.PI * 2;
    const env = Math.sin(Math.min(1, Math.max(0, (s - .1) / .8)) * Math.PI) ** .35;
    tangled.push([
      600 + (s < .1 ? lerp(-720, -150, s / .1) : s > .9 ? lerp(150, 720, (s - .9) / .1) : lerp(-150, 150, (s - .1) / .8) + env * (215 * Math.sin(a * 5.3 + .4) + 90 * Math.sin(a * 11.1))),
      400 + env * (150 * Math.cos(a * 6.7) + 66 * Math.sin(a * 9.3 + 1)) + 26 * Math.sin(a * 2)
    ]);
    /* destino: la línea naranja del logo */
    const P = [[-120, 380], [610, 380], [780, 550], [950, 380], [1320, 380]], seg = [0, .52, .66, .8, 1];
    let k = 0; while (k < 3 && s > seg[k + 1]) k++;
    const u = (s - seg[k]) / (seg[k + 1] - seg[k]);
    line.push([lerp(P[k][0], P[k + 1][0], u), lerp(P[k][1], P[k + 1][1], u)]);
  }
  new Stage($('.knot-svg'), (p, t) => {
    const q = knot.p, un = clamp((q - .12) / .68);
    p.jit = lerp(3, 1, un);
    const pts = [];
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), k = smooth(clamp(un * 1.7 - s * .7));
      const w = (1 - k) * 9;
      pts.push([lerp(tangled[i][0], line[i][0], k) + Math.sin(t * 3 + i * .3) * w, lerp(tangled[i][1], line[i][1], k) + Math.cos(t * 2.6 + i * .37) * w]);
    }
    p.curve(pts, C.o, lerp(15, 20, un), { jit: lerp(1.6, .5, un) });
    if (un < .45) {
      const tense = 1 - un / .45;
      p.ticks(600, 400, 340 + Math.sin(t * 9) * 12, C.t, 200, 340, 7, 46 * tense, 9);
      p.ticks(600, 400, 340 + Math.sin(t * 9) * 12, C.t, 20, 160, 7, 46 * tense, 9);
    }
    const drop = clamp((q - .78) / .14);
    if (drop > 0) {
      const y = lerp(-120, 442, drop < 1 ? drop * drop : 1), sq = drop < 1 ? 1 : 1 + Math.sin(t * 5) * .02;
      p.blob(777, y, 50 * sq, C.o, 50 / sq);
      if (drop >= 1) { p.atom(330, 270, 34, C.t, Math.floor(t * 3) * 12, 7); p.atom(960, 270, 24, C.o, Math.floor(t * 3) * -14, 6); p.atom(1010, 580, 30, C.t, Math.floor(t * 3) * 10, 7); }
    }
  }, { still: 10 });
  const ka = $('.knot-a'), kb = $('.knot-b');
  if (REDUCED) { ka.style.opacity = 0; kb.style.opacity = 1; }
  else progress($('#nudo'), r => {
    knot.p = clamp(-r.top / (r.height - innerHeight));
    const s = v => Math.round(v * 6) / 6, a = s(clamp((.46 - knot.p) / .1)), b = s(clamp((knot.p - .55) / .1));
    ka.style.opacity = a; ka.style.transform = `translateY(${(1 - a) * -50}px) rotate(${(1 - a) * -3}deg)`;
    kb.style.opacity = b; kb.style.transform = `translateY(${(1 - b) * 50}px) rotate(${(1 - b) * 3}deg)`;
  });

  /* ---------- puertas ---------- */
  const cards = $$('.door-card');
  cards.forEach(c => $('.leaf', c).addEventListener('click', () => c.classList.toggle('open')));
  if (REDUCED) cards.forEach(c => c.classList.add('open'));
  else {
    const doors = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; doors.unobserve(e.target);
      setTimeout(() => e.target.parentElement.classList.add('open'), 350 + (cards.indexOf(e.target.parentElement) % 3) * 260);
    }), { threshold: .55 });
    cards.forEach(c => doors.observe($('.door', c)));
  }

  /* ---------- títulos que entran como recortes ---------- */
  if (GS && !REDUCED) {
    $$('.sec-head h2, .bm-copy h2, .ct-info h2').forEach(h => gsap.from(h, { rotate: -5, y: 70, scale: .86, duration: .6, ease: 'steps(7)', scrollTrigger: { trigger: h, start: 'top 88%' } }));
    $$('.steps li').forEach((li, i) => gsap.from(li, { x: i % 2 ? 90 : -90, rotate: i % 2 ? 3 : -3, opacity: 0, duration: .5, ease: 'steps(6)', scrollTrigger: { trigger: li, start: 'top 80%' } }));
    $$('blockquote').forEach((b, i) => gsap.from(b, { y: 140, rotate: i % 2 ? 9 : -9, opacity: 0, duration: .5, delay: i * .08, ease: 'steps(6)', scrollTrigger: { trigger: '.rv-notes', start: 'top 78%' } }));
    gsap.from('.rv-num', { yPercent: 40, scaleY: .5, transformOrigin: '50% 100%', duration: .6, ease: 'steps(7)', scrollTrigger: { trigger: '.rv-num', start: 'top 85%' } });
    gsap.from('.fin', { scale: .3, rotate: -14, duration: .6, ease: 'steps(7)', scrollTrigger: { trigger: '.fin', start: 'top 90%' } });
  }

  /* ---------- estrellas ---------- */
  for (let i = 0; i < 5; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 100'); $('.rv-stars').append(s);
    new Stage(s, (p, t) => {
      const h = Math.max(0, Math.sin(t * 4 - i * .7)) * 12; p.jit = 2; const pts = [];
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 21 : 48; pts.push([50 + Math.cos(a) * r, 54 - h + Math.sin(a) * r]); }
      p.poly(pts, C.o);
    });
  }

  /* ---------- columna que se alinea al bajar ---------- */
  const spine = { p: REDUCED ? 1 : 0 };
  new Stage($('.spine'), (p, t) => {
    const n = 17;
    for (let i = 0; i < n; i++) {
      const y = 45 + i * 82, k = smooth(clamp(spine.p * 1.25 - i / n + .12));
      const x = 130 + (1 - k) * hash(i * 5.1 + 2) * 74 + Math.sin(t * 1.6 + i * .5) * 5 * k + Math.sin(i / 2.6) * 16;
      const r = (1 - k) * hash(i * 9.7) * 38 + Math.cos(t * 1.6 + i * .5) * 2.5 * k, w = 40 + i * 1.6;
      const main = i % 4 === 1 ? C.o : C.t;
      p.push(`translate(${x.toFixed(1)} ${y}) rotate(${r.toFixed(1)})`);
      p.poly([[-w - 36, -15], [-w + 6, -8], [-w + 6, 12], [-w - 26, 5]], main);
      p.poly([[w + 36, -15], [w - 6, -8], [w - 6, 12], [w + 26, 5]], main);
      p.poly([[-w, -26], [w - 4, -29], [w, 23], [-w + 6, 27]], main);
      p.blob(0, -2, 10, C.w);
      p.pop();
      if (i < n - 1) p.line([[x - 17, y + 41], [x + 17, y + 41]], C.ink, 8);
      if (k > .1 && k < .75) p.ticks(x, y, w + 52, C.o, -24, 24, 3, 20, 7);
    }
  });
  if (!REDUCED) progress($('.spine-wrap'), r => { spine.p = clamp((innerHeight * .72 - r.top) / r.height); });

  /* ---------- ¿dónde te duele? ---------- */
  const ZONES = [
    ['Cervicales', 50, 28.5, 'Cuello de pantalla', 'Muchas horas mirando hacia abajo y el cuello acaba protestando: rigidez, dolor al girar o que sube hacia la cabeza.', 'fisio', 'neck'],
    ['Codo', 33, 45, 'Codo de tenista', 'Los tendones del codo se sobrecargan con gestos repetidos de muñeca y brazo. Y no hace falta haber cogido nunca una raqueta.', 'fisio', 'arm'],
    ['Muñeca', 31, 54.5, 'Nervio mediano', 'Hormigueo en la mano, sobre todo en los primeros dedos. Conviene valorarlo cuanto antes.', 'fisio', 'arm'],
    ['Lumbar y ciática', 50, 48.5, 'Lumbar y ciática', 'Un dolor que baja desde la zona lumbar o el glúteo por la pierna. Primero buscamos de dónde viene y luego decidimos cómo tratarlo.', 'fisio', 'hip'],
    ['Rodilla', 42, 72, 'Rodilla de corredor', 'La cintilla iliotibial roza en la cara externa de la rodilla. También acompañamos la recuperación del ligamento cruzado.', 'rehab', 'knee'],
    ['Gemelo', 57.5, 79, 'Gemelo cargado', 'Un tirón o una pantorrilla dura como una piedra después de correr, saltar o jugar al pádel.', 'deporte', 'hop'],
    ['Talón', 40.5, 90, 'Fascitis plantar', 'Ese pinchazo en el talón con los primeros pasos de la mañana.', 'fisio', 'hop']
  ];
  const person = $('#person'), tabs = $('#zones'), info = $('#zoneInfo');
  const moves = { neck: [[-4, 0], [4, 0], [-3, 0], [0, 0]], arm: [[3, 0], [-5, 0], [4, 0], [0, 0]], hip: [[0, 0, 1.05, .93], [0, 0, .97, 1.04], [0, 0]], knee: [[2, -34], [-2, 0], [2, -20], [0, 0]], hop: [[-3, -58], [2, 0], [3, -40], [0, 0]] };
  function pick(i, shake) {
    const [, , , title, text, svc, mv] = ZONES[i];
    $$('[data-z]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.z === i));
    info.innerHTML = `<h3>${title}</h3><p>${text}</p><a class="btn btn-ink" href="#reserva" data-book="${svc}">Que me lo miren</a>`;
    if (shake && GS && !REDUCED) {
      gsap.killTweensOf(person);
      gsap.to(person, { keyframes: moves[mv].map(([r, y, sx = 1, sy = 1]) => ({ rotate: r, y, scaleX: sx, scaleY: sy, duration: .16, ease: 'steps(2)' })) });
      gsap.from(info.children, { x: 46, rotate: 2, opacity: 0, duration: .3, stagger: .06, ease: 'steps(4)' });
    }
  }
  ZONES.forEach(([name, x, y], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.z = i; tabs.append(b);
    const pin = document.createElement('button'); pin.type = 'button'; pin.className = 'bm-pin'; pin.dataset.z = i; pin.tabIndex = -1; pin.setAttribute('aria-label', name); pin.style.left = x + '%'; pin.style.top = y + '%'; person.append(pin);
    [b, pin].forEach(e => e.addEventListener('click', () => pick(i, true)));
  });
  pick(0, false);

  /* ---------- plano a mano ---------- */
  new Stage($('#map'), (p, t) => {
    p.jit = 1.1;
    p.poly([[10, 20], [628, 6], [636, 466], [18, 474]], C.w);
    const b = [[[40, 46], [232, 40], [196, 176], [44, 190]], [[322, 36], [600, 30], [604, 150], [352, 176]], [[44, 262], [176, 246], [126, 444], [46, 446]], [[290, 300], [420, 272], [430, 440], [236, 444]], [[486, 262], [606, 244], [606, 436], [494, 440]]];
    b.forEach((q, i) => p.poly(q, i === 1 ? C.t : C.m));
    p.push('rotate(-7 420 226)').text(478, 226, "Ronda del Materal", C.ink, 27).pop();
    p.push('rotate(-73 206 352)').text(206, 364, "Carrer d'Utxana", C.ink, 27).pop();
    const h = Math.abs(Math.sin(t * 3)) * 22;
    p.blob(300, 212, 22 - h * .4, C.ink, 6);
    p.poly([[300, 208 - h], [270, 150 - h], [330, 150 - h]], C.o); p.blob(300, 138 - h, 37, C.o); p.blob(300, 138 - h, 14, C.w);
    p.text(476, 104, "¡Aquí!", C.w, 54, -4);
    p.atom(80, 418, 18, C.o, Math.floor(t * 3) * 12, 5);
  });

  tick();
  addEventListener('load', () => { if (GS) ScrollTrigger.refresh(); tick(); });
})();
