/* Reserva de la web. Lee servicios, horarios y huecos de store.js y guarda ahí la cita.
   DEMO SIN SERVIDOR: la cita solo existe en este navegador. */
(function () {
  const { REDUCED } = window.PAPER, $ = s => document.querySelector(s), ST = window.STORE;
  const { MONTHS, pad, iso, parse, today, nice, esc, uid, digits, price } = ST.u;
  const short = t => t.replace(/^0/, '');
  const SAY = ['¡Hola! ¿Qué necesitas?', '¿Qué día te va bien?', '¿Mañana o tarde?', 'Casi está. ¿Cómo te llamas?', '¡Hecho! Ve soltando los hombros.'];

  const now = new Date(); now.setHours(0, 0, 0, 0);
  const S = { step: 0, id: '', service: '', date: '', time: '', name: '', phone: '', email: '', note: '' };
  let view = new Date(now.getFullYear(), now.getMonth(), 1), returnToTicket = false;
  const body = $('#bkBody'), next = $('#bkNext'), back = $('#bkBack'), form = $('#bkForm'), steps = [...document.querySelectorAll('#bkSteps li')];

  const views = [
    () => `<h3>¿Qué te hacemos?</h3><div class="opts" role="radiogroup" aria-label="Servicio">${ST.db.services.filter(x => x.active).map(({ id, name: n, price: p }) => `<label class="opt"><input type="radio" name="svc" value="${esc(id)}"${S.service === id ? ' checked' : ''}><span><b>${esc(n)}</b><i>${price(p)}</i></span></label>`).join('')}</div>`,
    () => {
      const y = view.getFullYear(), m = view.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      let c = '';
      for (let d = 1; d <= n; d++) {
        const dt = new Date(y, m, d), k = iso(dt), off = k < today() || !freeOn(k);
        c += `<button type="button" data-day="${k}"${d === 1 ? ` style="grid-column:${lead + 1}"` : ''}${off ? ' disabled' : ''} aria-pressed="${S.date === k}" aria-label="${nice(k)}">${d}</button>`;
      }
      const first = y === now.getFullYear() && m === now.getMonth(), last = (y - now.getFullYear()) * 12 + m - now.getMonth() >= ST.db.settings.months;
      return `<h3>Elige el día</h3><div class="cal-head"><button type="button" data-m="-1" aria-label="Mes anterior"${first ? ' disabled' : ''}>&lt;</button><strong aria-live="polite">${MONTHS[m][0].toUpperCase() + MONTHS[m].slice(1)} ${y}</strong><button type="button" data-m="1" aria-label="Mes siguiente"${last ? ' disabled' : ''}>&gt;</button></div><div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span aria-hidden="true">${x}</span>`).join('')}${c}</div>`;
    },
    () => {
      const all = ST.slots(S.date, ST.service(S.service).dur, S.id);
      const row = (h, list) => list.length ? `<p class="slot-h">${h}</p><div class="slots">${list.map(({ time, free }) => `<button type="button" data-h="${time}"${free ? '' : ` disabled aria-label="${short(time)}, ocupado"`} aria-pressed="${S.time === time}">${short(time)}</button>`).join('')}</div>` : '';
      return `<h3>${nice(S.date)}</h3>${row('Mañana', all.filter(x => x.time < '15:00'))}${row('Tarde', all.filter(x => x.time >= '15:00'))}`;
    },
    () => `<h3>Tus datos</h3><div class="fields">
      <div class="field"><label for="f-name">Nombre</label><input id="f-name" name="name" autocomplete="name" value="${esc(S.name)}" aria-describedby="e-name"><span class="err" id="e-name"></span></div>
      <div class="field"><label for="f-phone">Teléfono</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(S.phone)}" aria-describedby="e-phone"><span class="err" id="e-phone"></span></div>
      <div class="field wide"><label for="f-email">Correo (opcional)</label><input id="f-email" name="email" type="email" autocomplete="email" value="${esc(S.email)}" aria-describedby="e-email"><span class="err" id="e-email"></span></div>
      <div class="field wide"><label for="f-note">¿Qué te pasa? (opcional)</label><textarea id="f-note" name="note" rows="2">${esc(S.note)}</textarea></div>
      <div class="field wide"><label class="check" style="font-family:var(--body)"><input type="checkbox" id="f-ok" aria-describedby="e-ok"> Acepto que el centro use estos datos para gestionar mi cita.</label><span class="err" id="e-ok"></span></div></div>`,
    () => {
      const s = ST.service(S.service), ok = ST.db.appts.find(a => a.id === S.id)?.status === 'confirmada';
      return `<div class="ticket"><h4>¡Nos vemos, ${esc(S.name.trim().split(' ')[0])}!</h4><dl><dt>Servicio</dt><dd>${esc(s.name)} (${price(s.price)})</dd><dt>Día</dt><dd>${nice(S.date)}</dd><dt>Hora</dt><dd>${short(S.time)}</dd><dt>Estado</dt><dd>${ok ? 'Confirmada' : 'Pendiente de que el centro la confirme'}</dd><dt>Lugar</dt><dd>${S.service === 'domicilio' ? 'En tu casa' : 'Ronda del Materal, 29, Sueca'}</dd><dt>Teléfono</dt><dd>${esc(S.phone)}</dd></dl><br></div>
      <div class="ticket-actions"><button type="button" class="btn btn-o" data-act="change">Cambiar día u hora</button><button type="button" class="btn btn-line" data-act="cancel">Cancelar cita</button></div>`;
    }
  ];
  const freeOn = date => ST.slots(date, ST.service(S.service).dur, S.id).some(x => x.free);
  /* Guarda o mueve la cita. Devuelve false si alguien ha cogido el hueco mientras tanto */
  function store() {
    return ST.commit(d => {
      const dur = ST.service(S.service).dur;
      if (!ST.slots(S.date, dur, S.id).some(x => x.time === S.time && x.free)) return false;
      const status = d.settings.autoConfirm ? 'confirmada' : 'pendiente';
      const old = d.appts.find(a => a.id === S.id);
      if (old) Object.assign(old, { date: S.date, time: S.time, dur, status });
      else d.appts.push({ id: S.id = uid(), date: S.date, time: S.time, dur, serviceId: S.service, clientId: ST.clientFor(d, S).id, status, note: S.note.trim(), source: 'web' });
      return true;
    });
  }
  function taken() { S.time = ''; go(2); say('Ese hueco acaba de volar. Elige otro.'); }
  const ready = () => [S.service, S.date, S.time, true][S.step];
  function render(focus) {
    body.innerHTML = views[S.step]();
    steps.forEach((li, i) => { li.className = i < S.step ? 'done' : i === S.step ? 'now' : ''; i === S.step ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    back.style.visibility = S.step && S.step < 4 ? '' : 'hidden'; next.style.display = S.step === 4 ? 'none' : '';
    next.textContent = S.step === 3 ? 'Confirmar cita' : 'Siguiente'; next.disabled = !ready();
    say(SAY[S.step]);
    if (focus) {
      const h = body.querySelector('h3,h4'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
      const top = form.getBoundingClientRect().top; if (top < 0 || top > innerHeight * .6) form.scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' });
      if (window.gsap && !REDUCED) {
        gsap.from(body.children, { x: 60, rotate: 1.5, opacity: 0, duration: .3, stagger: .05, ease: 'steps(4)' });
        gsap.fromTo('#bkGuy', { y: 0 }, { keyframes: S.step === 4 ? [{ y: -70, rotate: -7 }, { y: 0, rotate: 0 }, { y: -46, rotate: 7 }, { y: 0, rotate: 0 }] : [{ y: -18, rotate: 3 }, { y: 0, rotate: 0 }], duration: S.step === 4 ? .9 : .35, ease: 'steps(3)' });
      }
    }
  }
  function say(t) { $('#bkBubble').textContent = t; }
  function go(n) { S.step = n; render(true); }

  body.addEventListener('change', e => { if (e.target.name === 'svc') { S.service = e.target.value; S.date = S.time = ''; next.disabled = false; } });
  body.addEventListener('input', e => { if (['name', 'phone', 'email', 'note'].includes(e.target.name)) S[e.target.name] = e.target.value; });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const { day, m, h, act } = b.dataset;
    if (m) { view = new Date(view.getFullYear(), view.getMonth() + +m, 1); render(); (body.querySelector(`[data-m="${m}"]:not(:disabled)`) || body.querySelector('[data-m]:not(:disabled)'))?.focus(); }
    if (day) { if (S.date !== day) S.time = ''; S.date = day; go(2); }
    if (h) { S.time = h; body.querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-pressed', x === b)); next.disabled = false; }
    if (act === 'change') { returnToTicket = true; go(1); }
    if (act === 'cancel') {
      if (b.dataset.sure) { ST.commit(d => { const a = d.appts.find(x => x.id === S.id); if (a) a.status = 'cancelada'; }); Object.assign(S, { id: '', service: '', date: '', time: '', note: '' }); returnToTicket = false; go(0); say('Cita cancelada. Cuando quieras, otra.'); }
      else { b.dataset.sure = 1; b.textContent = '¿Seguro? Sí, cancelar'; say('Ay. ¿Seguro?'); }
    }
  });
  function valid() {
    const bad = {};
    if (S.name.trim().length < 2) bad.name = 'Escribe tu nombre.';
    if (digits(S.phone).length < 9) bad.phone = 'Necesitamos un teléfono de 9 cifras.';
    if (S.email && !/^\S+@\S+\.\S+$/.test(S.email)) bad.email = 'Revisa el correo, falta algo.';
    if (!$('#f-ok').checked) bad.ok = 'Marca la casilla para poder reservar.';
    ['name', 'phone', 'email', 'ok'].forEach(k => { $('#e-' + k).textContent = bad[k] || ''; $('#f-' + k).setAttribute('aria-invalid', !!bad[k]); });
    const f = Object.keys(bad)[0]; if (f) { $('#f-' + f).focus(); say('Uy, falta una cosa.'); } return !f;
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); if (!ready() || S.step > 3) return;
    if (S.step === 2 && returnToTicket) { if (!store()) return taken(); returnToTicket = false; return go(4); }
    if (S.step === 3) { if (!valid()) return; if (!store()) return taken(); }
    go(S.step + 1);
  });
  back.addEventListener('click', () => go(S.step - 1));
  /* enlaces "Reservar" de las puertas y del cuerpo: llegan con el servicio elegido */
  document.addEventListener('click', e => { const a = e.target.closest('[data-book]'); if (a) { if (S.step === 4 || returnToTicket) S.id = ''; S.service = ST.service(a.dataset.book).active ? a.dataset.book : ''; S.date = S.time = ''; S.step = 0; returnToTicket = false; render(); } });

  /* precios, servicios visibles y horario de la página: los manda el panel */
  function sync() {
    document.querySelectorAll('.door-card').forEach(c => {
      const s = ST.service(c.querySelector('[data-book]').dataset.book); c.hidden = !s.active;
      c.querySelector('.door-foot strong').textContent = s.price == null ? 'Consúltanos' : price(s.price);
    });
    const txt = d => (ST.db.hours[d] || []).map(([a, b]) => `${short(a)} a ${short(b)}`).join(' y ') || 'Cerrado', rows = [];
    const N = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    /* martes sin confirmar por el centro: mientras siga sin horas, no se afirma que cierre */
    [1, 2, 3, 4, 5, 6, 0].filter(d => d !== 2 || ST.db.hours[2].length).forEach(d => { const l = rows.at(-1); l && l.t === txt(d) && (l.to + 1) % 7 === d ? l.to = d : rows.push({ from: d, to: d, t: txt(d) }); });
    $('#hoursTable').innerHTML = rows.map(x => `<tr><th scope="row">${N[x.from]}${x.to === x.from ? '' : (x.to + 6) % 7 - (x.from + 6) % 7 === 1 ? ' y ' + N[x.to].toLowerCase() : ' a ' + N[x.to].toLowerCase()}</th><td>${x.t}</td></tr>`).join('');
  }
  ST.onChange(() => { sync(); if (S.step !== 3) render(); });
  sync(); render();
})();
