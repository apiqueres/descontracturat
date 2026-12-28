/* Panel de Descontractura't. DEMO SIN SERVIDOR NI ACCESO PROTEGIDO: ver js/store.js */
(function () {
  const ST = window.STORE, { MONTHS, DAYS, parse, addDays, today, mins, hhmm, nice, esc, uid, digits } = ST.u;
  const $ = (s, r = document) => r.querySelector(s), main = $('#main'), sheet = $('#sheet'), toastEl = $('#toast');
  const STATUS = { pendiente: 'Pendiente', confirmada: 'Confirmada', hecha: 'Hecha', no_vino: 'No vino', cancelada: 'Cancelada' };
  const small = matchMedia('(max-width: 820px)');
  const V = { date: today(), mode: small.matches ? 'dia' : 'semana', q: '', st: '', when: 'proximas', cq: '' };
  const cap = s => s[0].toUpperCase() + s.slice(1), short = t => t.replace(/^0/, '');
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const byDate = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const dm = s => { const d = parse(s); return `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`; };
  const tag = s => `<span class="tag st-${s}">${STATUS[s]}</span>`;
  const opt = (list, v) => list.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');

  /* ---------- avisos con deshacer ---------- */
  let timer;
  function toast(msg, undo) {
    const t = toastEl; clearTimeout(timer); t.textContent = '';
    /* con la ficha abierta, el aviso tiene que ir dentro de ella para verse */
    (sheet.open ? sheet : document.body).append(t);
    const s = document.createElement('span'); s.textContent = msg; t.append(s);
    if (undo) { const b = document.createElement('button'); b.className = 'link'; b.textContent = 'Deshacer'; b.onclick = () => { t.textContent = ''; undo(); }; t.append(b); }
    timer = setTimeout(() => t.textContent = '', undo ? 8000 : 4500);
  }
  function act(msg, fn) {
    const before = JSON.stringify(ST.db); ST.commit(fn); const after = JSON.stringify(ST.db);
    if (msg) toast(msg, () => {
      /* si mientras tanto ha entrado algo nuevo, deshacer lo borraría */
      if (JSON.stringify(ST.db) !== after) return toast('Ha habido otros cambios después: corrígelo a mano.');
      ST.commit(d => { Object.assign(d, JSON.parse(before)); }); toast('Deshecho');
    });
  }
  const DONE = { confirmada: 'Cita confirmada', hecha: 'Cita marcada como hecha', no_vino: 'Marcada como «no vino»', cancelada: 'Cita cancelada', pendiente: 'Cita pendiente' };
  const setStatus = (id, st) => act(DONE[st], d => { const a = d.appts.find(x => x.id === id); if (a) a.status = st; });

  /* ================= AGENDA ================= */
  const monday = s => addDays(s, -((parse(s).getDay() + 6) % 7));
  function agenda() {
    const days = V.mode === 'dia' ? [V.date] : Array.from({ length: 7 }, (_, i) => addDays(monday(V.date), i));
    const list = ST.db.appts.filter(a => a.status !== 'cancelada'), shown = list.filter(a => days.includes(a.date));
    let lo = 1440, hi = 0;
    days.forEach(d => (ST.db.hours[parse(d).getDay()] || []).forEach(([a, b]) => { lo = Math.min(lo, mins(a)); hi = Math.max(hi, mins(b)); }));
    shown.forEach(a => { lo = Math.min(lo, mins(a.time)); hi = Math.max(hi, mins(a.time) + a.dur); });
    if (lo > hi) { lo = 540; hi = 1260; }
    lo = Math.floor(lo / 60) * 60; hi = Math.min(1440, Math.ceil(hi / 60) * 60);
    const H = 58, y = m => (m - lo) / 60 * H, tall = y(hi), box = (a, b) => `top:${y(a)}px;height:${y(b) - y(a)}px`;
    const cols = days.map(d => days.length > 1 && !ST.ranges(d).length && !shown.some(a => a.date === d) ? '.5fr' : 'minmax(0,1fr)').join(' ');
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const ev = (d, { a, l, n }) => {
      const c = ST.client(a.clientId).name, s = ST.service(a.serviceId).name;
      return `<button class="ev st-${a.status}" draggable="true" data-appt="${a.id}" data-f="ev${a.id}" style="top:${y(mins(a.time)) + 1}px;height:${Math.max(24, a.dur / 60 * H - 2)}px;left:calc(${l / n * 100}% + 3px);width:calc(${100 / n}% - 6px)" aria-label="${esc(`${nice(d)}, ${short(a.time)}, ${c}, ${s}, ${STATUS[a.status]}`)}"><b>${short(a.time)} ${esc(c)}</b><span>${esc(s)}</span></button>`;
    };
    const blk = b => { const s = b.start ? Math.max(lo, mins(b.start)) : lo, e = b.start ? Math.min(hi, mins(b.end)) : hi; return e > s ? `<i class="blk" style="${box(s, e)}">${esc(b.reason || 'Bloqueado')}</i>` : ''; };
    const col = d => `<div class="col" data-date="${d}" style="height:${tall}px">${ST.ranges(d).map(([a, b]) => `<i class="open" style="${box(mins(a), mins(b))}"></i>`).join('')}${ST.blocksOn(d).map(blk).join('')}${d === today() && nowM > lo && nowM < hi ? `<i class="line" style="top:${y(nowM)}px"></i>` : ''}${lanes(shown.filter(a => a.date === d)).map(x => ev(d, x)).join('')}</div>`;
    const a = parse(days[0]), b = parse(days.at(-1));
    const title = V.mode === 'dia' ? cap(nice(V.date)) : a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} de ${MONTHS[a.getMonth()]}` : `${a.getDate()} de ${MONTHS[a.getMonth()]} a ${b.getDate()} de ${MONTHS[b.getMonth()]}`;
    const pend = list.filter(x => x.status === 'pendiente' && x.date >= today()).sort(byDate);
    const td = list.filter(x => x.date === today() && ST.live(x)).length;
    let free = ''; for (let i = 0; i < 30 && !free; i++) { const d = addDays(today(), i), s = scan(d); if (s) free = `${i ? dm(d) : 'hoy'} a las ${short(s)}`; }
    main.innerHTML = `<div class="head"><div class="grow"><h1>${title}</h1><p class="mut">Hoy: ${plural(td, 'cita', 'citas')}.${free ? ` Primer hueco libre: ${free}.` : ''}</p></div>
      <div class="seg" role="group" aria-label="Vista"><button data-mode="dia" data-f="mD" aria-pressed="${V.mode === 'dia'}">Día</button><button data-mode="semana" data-f="mS" aria-pressed="${V.mode === 'semana'}">Semana</button></div>
      <div style="display:flex;gap:6px"><button class="btn ico" data-go="-1" data-f="gp" aria-label="Anterior">&lt;</button><button class="btn" data-go="0" data-f="g0">Hoy</button><button class="btn ico" data-go="1" data-f="gn" aria-label="Siguiente">&gt;</button></div>
      <button class="btn main" data-new>Nueva cita</button></div>
      <div class="ag${pend.length ? '' : ' solo'}"><div class="cal" style="--cols:${cols};--h:${H}px"><div class="cal-row cal-days"><span></span>${days.map(d => `<button data-day="${d}" data-f="d${d}" class="${d === today() ? 'now' : ''}${ST.ranges(d).length ? '' : ' off'}" aria-label="${nice(d)}, ver día">${cap(DAYS[parse(d).getDay()].slice(0, 3))}<b>${parse(d).getDate()}</b></button>`).join('')}</div>
      <div class="cal-row"><div class="gut num">${Array.from({ length: (hi - lo) / 60 }, (_, i) => `<span style="top:${i * H}px">${lo / 60 + i}:00</span>`).join('')}</div>${days.map(col).join('')}</div></div>
      ${pend.length ? `<aside class="inbox"><h2>Por confirmar (${pend.length})</h2><ul>${pend.map(x => `<li><button class="link" data-appt="${x.id}">${esc(ST.client(x.clientId).name)}</button><p>${dm(x.date)}, ${short(x.time)}<br>${esc(ST.service(x.serviceId).name)}</p>${x.note ? `<p class="mut">${esc(x.note)}</p>` : ''}<div class="acts"><button class="btn sm main" data-st="confirmada" data-id="${x.id}">Confirmar</button><button class="btn sm" data-st="cancelada" data-id="${x.id}">Rechazar</button></div></li>`).join('')}</ul></aside>` : ''}</div>`;
    main.dataset.lo = lo; main.dataset.h = H;
  }
  /* primer hueco de una hora, sin la antelación mínima que se exige en la web */
  function scan(d) {
    const n = new Date(), from = d === today() ? n.getHours() * 60 + n.getMinutes() : 0, st = ST.db.settings.step;
    for (const [a, b] of ST.ranges(d)) for (let m = mins(a); m + 60 <= mins(b); m += st) if (m >= from && !ST.conflict(d, hhmm(m), 60)) return hhmm(m);
    return '';
  }
  /* citas que se pisan: se reparten en carriles */
  function lanes(list) {
    const out = []; let group = [], end = -1;
    const flush = () => { const n = Math.max(0, ...group.map(g => g.l)) + 1; group.forEach(g => g.n = n); out.push(...group); group = []; };
    [...list].sort(byDate).forEach(a => {
      const s = mins(a.time); if (s >= end) { flush(); end = -1; }
      const busy = new Set(group.filter(g => mins(g.a.time) + g.a.dur > s).map(g => g.l)); let l = 0; while (busy.has(l)) l++;
      group.push({ a, l }); end = Math.max(end, s + a.dur);
    });
    flush(); return out;
  }
  const at = (c, py, snap) => hhmm(Math.min(1425, Math.max(0, Math.floor((py - c.getBoundingClientRect().top) / main.dataset.h * 60 / snap) * snap + +main.dataset.lo)));
  let drag;
  const undrop = c => main.querySelectorAll('.drop').forEach(x => x !== c && x.classList.remove('drop'));
  main.addEventListener('dragstart', e => { const v = e.target.closest?.('.ev'); if (v) { drag = { id: v.dataset.appt, dy: e.clientY - v.getBoundingClientRect().top }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); } });
  main.addEventListener('dragover', e => { const c = e.target.closest('.col'); undrop(c); if (c && drag) { e.preventDefault(); c.classList.add('drop'); } });
  main.addEventListener('dragend', () => { drag = null; undrop(); });
  main.addEventListener('drop', e => {
    const c = e.target.closest('.col'); if (!c || !drag) return; e.preventDefault();
    const a = ST.db.appts.find(x => x.id === drag.id), date = c.dataset.date, time = at(c, e.clientY - drag.dy + 7, 15); drag = null;
    if (!a || (a.date === date && a.time === time)) return render();
    const why = ST.conflict(date, time, a.dur, a.id); if (why) { render(); return toast(`No se ha movido. ${why}.`); }
    act(`Movida a ${dm(date)}, ${short(time)}. Avisa a ${ST.client(a.clientId).name}.`, d => { Object.assign(d.appts.find(x => x.id === a.id), { date, time }); });
  });

  /* ================= CITAS ================= */
  function filtered() {
    const q = norm(V.q), t = today();
    const inTime = a => V.when === 'todas' || (V.when === 'hoy' ? a.date === t : V.when === 'proximas' ? a.date >= t : a.date < t);
    const text = a => { const c = ST.client(a.clientId); return norm(`${c.name} ${c.phone} ${ST.service(a.serviceId).name}`); };
    const l = ST.db.appts.filter(a => (!V.st || a.status === V.st) && inTime(a) && (!q || text(a).includes(q))).sort(byDate);
    return V.when === 'pasadas' ? l.reverse() : l;
  }
  function citas() {
    const l = filtered(), t = today();
    const acts = a => a.status === 'pendiente' ? `<button class="btn sm main" data-st="confirmada" data-id="${a.id}">Confirmar</button>` : a.status === 'confirmada' && a.date <= t ? `<button class="btn sm" data-st="hecha" data-id="${a.id}">Hecha</button><button class="btn sm" data-st="no_vino" data-id="${a.id}">No vino</button>` : '';
    main.innerHTML = `<div class="head"><div class="grow"><h1>Citas</h1><p class="mut">${plural(l.length, 'cita', 'citas')} en esta lista</p></div><button class="btn" data-csv${l.length ? '' : ' disabled'}>Descargar para Excel</button><button class="btn main" data-new>Nueva cita</button></div>
      <div class="filters"><div class="seg" role="group" aria-label="Fechas">${[['hoy', 'Hoy'], ['proximas', 'Próximas'], ['pasadas', 'Pasadas'], ['todas', 'Todas']].map(([k, n]) => `<button data-when="${k}" data-f="w${k}" aria-pressed="${V.when === k}">${n}</button>`).join('')}</div>
      <input type="search" data-f="q" data-q="q" value="${esc(V.q)}" placeholder="Cliente, teléfono o servicio" aria-label="Buscar citas"><select data-f="st" data-stf aria-label="Estado">${opt([['', 'Todos los estados'], ...Object.entries(STATUS)], V.st)}</select></div>
      ${l.length ? `<table><thead><tr><th>Día</th><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Estado</th><th></th></tr></thead><tbody>${l.slice(0, 200).map(a => `<tr><td data-l="Día">${dm(a.date)}</td><td data-l="Hora" class="num">${short(a.time)}</td><td data-l="Cliente"><button class="link" data-appt="${a.id}">${esc(ST.client(a.clientId).name)}</button></td><td data-l="Servicio">${esc(ST.service(a.serviceId).name)}</td><td data-l="Estado">${tag(a.status)}</td><td class="row"><div class="row-acts">${acts(a)}</div></td></tr>`).join('')}</tbody></table>${l.length > 200 ? '<p class="mut">Se muestran las 200 primeras. Usa el buscador para afinar.</p>' : ''}` : '<div class="empty"><p>No hay citas con estos filtros.</p><button class="btn" data-clear>Quitar filtros</button></div>'}`;
  }
  function csv() {
    /* el apóstrofo evita que Excel ejecute como fórmula lo que escriba un paciente */
    const c = s => '"' + String(s ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"';
    const rows = [['Fecha', 'Hora', 'Minutos', 'Cliente', 'Teléfono', 'Correo', 'Servicio', 'Precio', 'Estado', 'Nota'], ...filtered().map(a => { const k = ST.client(a.clientId), s = ST.service(a.serviceId); return [a.date, a.time, a.dur, k.name, k.phone, k.email, s.name, s.price ?? '', STATUS[a.status], a.note]; })];
    const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c).join(';')).join('\r\n')], { type: 'text/csv' }));
    const l = document.createElement('a'); l.href = u; l.download = `citas-${today()}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  }

  /* ================= CLIENTES ================= */
  function clientes() {
    const q = norm(V.cq), t = today(), hist = {};
    ST.db.appts.forEach(a => (hist[a.clientId] ||= []).push(a));
    const l = ST.db.clients.filter(c => !q || norm(`${c.name} ${c.phone} ${c.email}`).includes(q) || (digits(q) && digits(c.phone).includes(digits(q)))).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const row = c => {
      const h = (hist[c.id] || []).sort(byDate), done = h.filter(a => a.status === 'hecha'), nx = h.find(a => ST.live(a) && a.status !== 'hecha' && a.date >= t);
      return `<tr><td data-l="Nombre"><button class="link" data-client="${c.id}">${esc(c.name)}</button></td><td data-l="Teléfono" class="num">${esc(c.phone)}</td><td data-l="Última visita">${done.length ? dm(done.at(-1).date) : 'Ninguna'}</td><td data-l="Próxima cita">${nx ? `${dm(nx.date)}, ${short(nx.time)}` : 'Sin cita'}</td><td data-l="Visitas" class="num">${done.length}</td></tr>`;
    };
    main.innerHTML = `<div class="head"><div class="grow"><h1>Clientes</h1><p class="mut">${plural(ST.db.clients.length, 'cliente', 'clientes')}</p></div><button class="btn main" data-client="">Nuevo cliente</button></div>
      <div class="filters"><input type="search" data-f="cq" data-q="cq" value="${esc(V.cq)}" placeholder="Nombre, teléfono o correo" aria-label="Buscar clientes"></div>
      ${l.length ? `<table><thead><tr><th>Nombre</th><th>Teléfono</th><th>Última visita</th><th>Próxima cita</th><th>Visitas</th></tr></thead><tbody>${l.map(row).join('')}</tbody></table>` : `<div class="empty"><p>${q ? 'Nadie coincide con la búsqueda.' : 'Todavía no hay clientes. Se crean solos con cada reserva.'}</p></div>`}`;
  }

  /* ================= SERVICIOS ================= */
  const DUR = [15, 20, 30, 40, 45, 50, 60, 75, 90, 120];
  const durs = v => opt([...new Set([...DUR, +v])].sort((a, b) => a - b).map(m => [m, `${m} min`]), v);
  function servicios() {
    const row = s => `<tr data-svc="${s.id}"><td data-l="Nombre"><input data-k="name" data-f="n${s.id}" value="${esc(s.name)}" aria-label="Nombre"></td><td data-l="Precio"><span class="euro"><input data-k="price" data-f="p${s.id}" inputmode="decimal" value="${s.price == null ? '' : String(s.price).replace('.', ',')}" placeholder="Consultar" aria-label="Precio de ${esc(s.name)}"></span></td><td data-l="Duración"><select data-k="dur" data-f="d${s.id}" aria-label="Duración de ${esc(s.name)}">${durs(s.dur)}</select></td><td data-l="En la web"><label class="check"><input type="checkbox" data-k="active" data-f="a${s.id}" aria-label="${esc(s.name)} se reserva en la web"${s.active ? ' checked' : ''}> ${s.active ? 'Sí' : 'No'}</label></td><td class="row"><div class="row-acts"><button class="btn sm" data-delsvc="${s.id}" aria-label="Eliminar ${esc(s.name)}">Eliminar</button></div></td></tr>`;
    main.innerHTML = `<div class="head"><div class="grow"><h1>Servicios</h1><p class="mut">Los cambios se guardan solos y se ven al momento en la web.</p></div><button class="btn main" data-addsvc>Añadir servicio</button></div>
      <table class="svc"><thead><tr><th>Nombre</th><th>Precio</th><th>Duración</th><th>Se reserva en la web</th><th></th></tr></thead><tbody>${ST.db.services.map(row).join('')}</tbody></table>
      <p class="mut" style="margin-top:14px;max-width:70ch">Sin precio, la web muestra «Consultar». Los servicios nuevos aparecen en el formulario de reserva; las puertas animadas de la portada son solo para los seis originales.</p>`;
  }

  /* ================= HORARIOS ================= */
  const hitBy = b => ST.db.appts.filter(a => ST.live(a) && a.status !== 'hecha' && a.date >= today() && b.from <= a.date && a.date <= b.to && (!b.start || (mins(a.time) < mins(b.end) && mins(a.time) + a.dur > mins(b.start))));
  function horarios() {
    const bl = ST.db.blocks.filter(b => b.to >= today()).sort((a, b) => a.from.localeCompare(b.from));
    const rang = (d, r) => ([a, b], i) => `<span class="rang"><input type="time" step="900" data-r="${i}" data-e="0" data-f="r${d}${i}0" value="${a}" aria-label="${DAYS[d]}, abre"> a <input type="time" step="900" data-r="${i}" data-e="1" data-f="r${d}${i}1" value="${b}" aria-label="${DAYS[d]}, cierra">${r.length > 1 ? `<button class="link" data-delr="${i}" aria-label="Quitar tramo de ${a} a ${b}">Quitar</button>` : ''}</span>`;
    const day = d => { const r = ST.db.hours[d] || []; return `<div class="day" data-wd="${d}"><label class="check"><input type="checkbox" data-open data-f="o${d}"${r.length ? ' checked' : ''}> <b>${cap(DAYS[d])}</b></label><div class="rangs">${r.length ? r.map(rang(d, r)).join('') : '<span class="mut">Cerrado</span>'}</div><div class="row-acts">${r.length === 1 ? '<button class="btn sm" data-addr>Añadir tramo</button>' : ''}${r.length ? `<button class="btn sm" data-copy aria-label="Copiar el horario del ${DAYS[d]} a los demás días abiertos">Copiar al resto</button>` : ''}</div></div>`; };
    const block = b => { const n = hitBy(b).length; return `<li><span><b>${dm(b.from)}${b.to !== b.from ? ` a ${dm(b.to)}` : ''}</b>${b.start ? `, ${short(b.start)} a ${short(b.end)}` : ''}${b.reason ? `. ${esc(b.reason)}` : ''}${n ? `<br><span class="mut">Quedan ${plural(n, 'cita', 'citas')} por mover en esas fechas.</span>` : ''}</span><button class="btn sm" data-delblk="${b.id}">Quitar</button></li>`; };
    main.innerHTML = `<div class="head"><div class="grow"><h1>Horarios</h1><p class="mut">De aquí salen los huecos que se pueden reservar.</p></div></div>
      <section class="panel"><h2>Semana normal</h2>${[1, 2, 3, 4, 5, 6, 0].map(day).join('')}</section>
      <section class="panel"><h2>Vacaciones, festivos y bloqueos</h2><p class="mut">Sin horas se cierra el día entero. Con horas solo se bloquea ese rato.</p>
        <form class="form" id="blk" novalidate><label class="f">Desde<input type="date" name="from" min="${today()}" required></label><label class="f">Hasta<input type="date" name="to" min="${today()}"></label><label class="f">De (opcional)<input type="time" step="900" name="start"></label><label class="f">A (opcional)<input type="time" step="900" name="end"></label><label class="f">Motivo<input name="reason" maxlength="60" placeholder="Festivo local"></label><button class="btn main">Bloquear</button><p class="err wide" role="alert"></p></form>
        ${bl.length ? `<ul class="plain" style="margin-top:18px">${bl.map(block).join('')}</ul>` : ''}</section>`;
  }

  /* ================= AJUSTES ================= */
  function ajustes() {
    const s = ST.db.settings;
    main.innerHTML = `<div class="head"><h1>Ajustes</h1></div>
      <section class="panel"><h2>Reservas desde la web</h2><div class="form" style="margin-top:14px">
        <label class="f">Empezar citas cada<select data-set="step" data-f="s1">${opt([[15, '15 min'], [30, '30 min'], [60, '1 hora']], s.step)}</select></label>
        <label class="f">Citas a la vez<select data-set="capacity" data-f="s2">${opt([1, 2, 3, 4, 5].map(n => [n, n]), s.capacity)}</select></label>
        <label class="f">Antelación mínima<select data-set="notice" data-f="s3">${opt([[0, 'Sin mínimo'], [2, '2 horas'], [12, '12 horas'], [24, '1 día'], [48, '2 días']], s.notice)}</select></label>
        <label class="f">Reservar hasta<select data-set="months" data-f="s4">${opt([[1, '1 mes antes'], [2, '2 meses antes'], [3, '3 meses antes'], [6, '6 meses antes']], s.months)}</select></label>
        <label class="check wide"><input type="checkbox" data-set="autoConfirm" data-f="s5"${s.autoConfirm ? ' checked' : ''}> Confirmar solas las citas que llegan de la web</label></div></section>
      <section class="panel"><h2>Datos de prueba</h2><p>Todo lo que ves se guarda solo en este navegador. Puedes vaciar los clientes de ejemplo o volver al estado inicial.</p><div style="display:flex;gap:10px;flex-wrap:wrap">${ST.db.sample ? '<button class="btn" data-nosample>Quitar los ejemplos</button>' : ''}<button class="btn" data-reset>Volver al estado inicial</button></div></section>`;
  }

  /* ================= FICHA DE CITA ================= */
  let onSave = null;
  function openSheet(html) { document.body.append(toastEl); sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
  const contact = c => !digits(c.phone) ? '' : c.demo ? '<span class="mut">Teléfono de ejemplo</span>' : `<a class="btn sm" href="tel:${digits(c.phone)}">Llamar</a>`;
  const head = t => `<header><h2 id="sheetTitle">${t}</h2><button type="button" class="btn sm" data-close>Cerrar</button></header>`;
  function apptSheet(id, pre = {}) {
    const old = ST.db.appts.find(a => a.id === id), first = ST.db.services[0];
    const a = old ? { ...old } : { date: today(), time: '', serviceId: first?.id, dur: first?.dur || 60, status: 'confirmada', note: '', clientId: '', ...pre };
    const c = a.clientId ? ST.client(a.clientId) : null, label = k => `${k.name} (${k.phone})`;
    const svcs = ST.db.services.map(s => [s.id, s.name]); if (!ST.db.services.some(s => s.id === a.serviceId)) svcs.unshift([a.serviceId, 'Servicio eliminado']);
    openSheet(`<form class="sheet" novalidate>${head(old ? 'Cita' : 'Nueva cita')}
      <label class="f">Cliente<input name="client" list="cl" autocomplete="off" value="${c ? esc(label(c)) : ''}" placeholder="Busca o escribe un nombre nuevo"></label><datalist id="cl">${ST.db.clients.map(k => `<option value="${esc(label(k))}">`).join('')}</datalist>
      <div class="two" data-newc hidden><label class="f">Teléfono<input name="phone" type="tel"></label><label class="f">Correo (opcional)<input name="email" type="email"></label></div>
      ${old ? `<div class="contact">${contact(c)}${c.demo || digits(c.phone).length !== 9 ? '' : '<a class="btn sm" data-wa target="_blank" rel="noopener">Avisar por WhatsApp</a>'}<button type="button" class="link" data-client="${esc(c.id)}">Ver ficha del cliente</button></div>` : ''}
      <div class="two"><label class="f">Servicio<select name="service">${opt(svcs, a.serviceId)}</select></label><label class="f">Duración<select name="dur">${durs(a.dur)}</select></label></div>
      <div class="two"><label class="f">Día<input type="date" name="date" value="${a.date}"></label><label class="f">Hora<input type="time" step="300" name="time" value="${a.time}"></label></div>
      <div data-free></div>
      <label class="f">Estado<select name="status">${opt(Object.entries(STATUS), a.status)}</select></label>
      <label class="f">Nota<textarea name="note" rows="3">${esc(a.note)}</textarea></label>
      ${old ? `<p class="mut">${old.source === 'web' ? 'Reservada desde la web' : 'Apuntada por el centro'}</p>` : ''}
      <p class="err" role="alert"></p>
      <div class="foot">${old && old.status !== 'cancelada' ? '<button type="button" class="btn" data-cancel>Cancelar cita</button>' : '<span></span>'}<button class="btn main">${old ? 'Guardar cambios' : 'Crear cita'}</button></div></form>`);
    const f = $('form', sheet), E = f.elements, err = $('.err', f), btn = $('.btn.main', f), base = btn.textContent; let warned = '';
    const match = () => ST.db.clients.find(k => label(k) === E.client.value);
    const why = () => E.date.value && E.time.value && !['cancelada', 'no_vino'].includes(E.status.value) ? ST.conflict(E.date.value, E.time.value, +E.dur.value, id) : '';
    function freeTimes(day, dur) {
      const list = [], n = new Date(), from = day === today() ? n.getHours() * 60 : 0;
      ST.ranges(day).forEach(([s, e]) => { for (let m = mins(s); m + dur <= mins(e); m += ST.db.settings.step) if (m >= from && !ST.conflict(day, hhmm(m), dur, id)) list.push(hhmm(m)); });
      return list;
    }
    function refresh() {
      $('[data-newc]', f).hidden = !!match() || !E.client.value.trim();
      const day = E.date.value, list = day ? freeTimes(day, +E.dur.value) : [];
      $('[data-free]', f).innerHTML = !day ? '' : list.length ? `<p class="mut" style="margin-bottom:6px">Libre el ${nice(day)}</p><div class="chips">${list.map(t => `<button type="button" data-time="${t}" aria-pressed="${E.time.value === t}">${short(t)}</button>`).join('')}</div>` : `<p class="mut">Sin huecos libres el ${nice(day)}.</p>`;
      warned = why(); err.textContent = warned ? `${warned}.` : ''; btn.textContent = warned ? 'Guardar igualmente' : base;
      const wa = $('[data-wa]', f); if (wa && day && E.time.value) wa.href = `https://wa.me/34${digits(c.phone)}?text=${encodeURIComponent(`Hola, ${c.name.split(' ')[0]}. Te escribimos de Descontractura't por tu cita del ${nice(day)} a las ${short(E.time.value)}.`)}`;
    }
    f.addEventListener('input', refresh);
    E.service.addEventListener('change', () => { const d = ST.service(E.service.value).dur; E.dur.innerHTML = durs(d); refresh(); });
    f.addEventListener('click', e => {
      const t = e.target.closest('[data-time]');
      if (t) { E.time.value = t.dataset.time; refresh(); $(`[data-time="${t.dataset.time}"]`, f)?.focus(); }
      if (e.target.closest('[data-cancel]')) { sheet.close(); setStatus(id, 'cancelada'); }
    });
    onSave = () => {
      const bad = (n, m) => { f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); E[n].setAttribute('aria-invalid', true); E[n].focus(); err.textContent = m; };
      const m = match();
      if (E.client.value.trim().length < 2) return bad('client', 'Falta el cliente.');
      if (!m && digits(E.phone.value).length < 9) return bad('phone', 'Es un cliente nuevo: añade su teléfono.');
      if (!E.date.value) return bad('date', 'Falta el día.');
      if (!E.time.value) return bad('time', 'Elige una hora.');
      if (why() !== warned) return refresh();
      const data = { serviceId: E.service.value, dur: +E.dur.value, date: E.date.value, time: E.time.value, status: E.status.value, note: E.note.value.trim() };
      const who = { name: E.client.value, phone: E.phone.value, email: E.email.value };
      sheet.close(); V.date = data.date;
      act(old ? 'Cita guardada' : 'Cita creada', d => {
        data.clientId = m ? m.id : ST.clientFor(d, who).id;
        const x = d.appts.find(y => y.id === id); x ? Object.assign(x, data) : d.appts.push({ id: uid(), source: 'centro', ...data });
      });
    };
    refresh(); if (!old) E[c ? 'time' : 'client'].focus();
  }

  /* ================= FICHA DE CLIENTE ================= */
  function clientSheet(id) {
    const c = ST.db.clients.find(x => x.id === id) || { name: '', phone: '', email: '', notes: '' }, h = ST.db.appts.filter(a => id && a.clientId === id).sort(byDate).reverse();
    openSheet(`<form class="sheet" novalidate>${head(id ? esc(c.name) : 'Nuevo cliente')}
      ${id ? `<div class="contact">${contact(c)}<button type="button" class="btn sm" data-newfor="${esc(id)}">Nueva cita</button></div>` : ''}
      <label class="f">Nombre<input name="name" value="${esc(c.name)}"></label><div class="two"><label class="f">Teléfono<input name="phone" type="tel" value="${esc(c.phone)}"></label><label class="f">Correo<input name="email" type="email" value="${esc(c.email)}"></label></div>
      <label class="f">Notas del centro<textarea name="notes" rows="4">${esc(c.notes)}</textarea></label>
      ${id ? `<div><b>Historial</b>${h.length ? `<ul class="plain">${h.map(a => `<li><button type="button" class="link" data-appt="${a.id}">${dm(a.date)}, ${short(a.time)}</button><span>${esc(ST.service(a.serviceId).name)}</span>${tag(a.status)}</li>`).join('')}</ul>` : '<p class="mut">Sin citas todavía.</p>'}</div>` : ''}
      <p class="err" role="alert"></p><div class="foot">${id ? '<button type="button" class="btn" data-delc>Eliminar</button>' : '<span></span>'}<button class="btn main">Guardar</button></div></form>`);
    const f = $('form', sheet), E = f.elements, err = $('.err', f);
    $('[data-delc]', f)?.addEventListener('click', e => {
      const b = e.currentTarget;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sí, eliminar'; err.textContent = `Se borrarán sus datos${h.length ? ` y ${plural(h.length, 'cita', 'citas')}` : ''}.`; return; }
      sheet.close(); act('Cliente eliminado', d => { d.clients = d.clients.filter(x => x.id !== id); d.appts = d.appts.filter(x => x.clientId !== id); });
    });
    onSave = () => {
      if (E.name.value.trim().length < 2) { err.textContent = 'Falta el nombre.'; return E.name.focus(); }
      if (digits(E.phone.value).length < 9) { err.textContent = 'El teléfono necesita 9 cifras.'; return E.phone.focus(); }
      const dup = ST.db.clients.find(x => x.id !== id && digits(x.phone) === digits(E.phone.value)); if (dup) { err.textContent = `Ese teléfono ya es de ${dup.name}.`; return E.phone.focus(); }
      const data = Object.fromEntries(['name', 'phone', 'email', 'notes'].map(k => [k, E[k].value.trim()]));
      sheet.close(); act('Cliente guardado', d => { const x = d.clients.find(y => y.id === id); x ? Object.assign(x, data) : d.clients.push({ id: uid(), ...data }); });
    };
    if (!id) E.name.focus();
  }
  sheet.addEventListener('submit', e => { e.preventDefault(); onSave?.(); });
  /* cerrar al pulsar fuera, solo si la pulsación empieza fuera */
  sheet.addEventListener('mousedown', e => { if (e.target === sheet && e.clientX < sheet.getBoundingClientRect().left) sheet.close(); });
  sheet.addEventListener('close', () => document.body.append(toastEl));

  /* ================= EVENTOS ================= */
  document.addEventListener('click', e => {
    const b = e.target.closest('button, .col'); if (!b) return; const d = b.dataset;
    if ('close' in d) return sheet.close();
    if (d.appt) return apptSheet(d.appt);
    if ('newfor' in d) return apptSheet(null, { clientId: d.newfor });
    if ('client' in d) return clientSheet(d.client);
    if (b.classList.contains('col')) return apptSheet(null, { date: d.date, time: at(b, e.clientY, 30) });
    if ('new' in d) return apptSheet(null, route() === 'citas' ? {} : { date: V.date < today() ? today() : V.date });
    if (d.st) return setStatus(d.id, d.st);
    if (d.mode) { V.mode = d.mode; return render(); }
    if (d.go) { V.date = d.go === '0' ? today() : addDays(V.date, +d.go * (V.mode === 'dia' ? 1 : 7)); return render(); }
    if (d.day) { V.date = d.day; V.mode = 'dia'; return render(); }
    if (d.when) { V.when = d.when; return render(); }
    if ('clear' in d) { Object.assign(V, { q: '', st: '', when: 'todas' }); return render(); }
    if ('csv' in d) return csv();
    if ('addsvc' in d) {
      const id = uid(); act('Servicio añadido. No se verá en la web hasta que lo actives.', x => { x.services.push({ id, name: 'Servicio nuevo', price: null, dur: 60, active: false }); });
      const i = $(`[data-f="n${id}"]`); i.focus(); return i.select();
    }
    if (d.delsvc) {
      const n = ST.db.appts.filter(a => a.serviceId === d.delsvc).length;
      if (n) return toast(`Tiene ${plural(n, 'cita', 'citas')}. Desactívalo en la web en lugar de eliminarlo.`);
      return act('Servicio eliminado', x => { x.services = x.services.filter(s => s.id !== d.delsvc); });
    }
    const wd = b.closest('[data-wd]')?.dataset.wd;
    if ('addr' in d) {
      const s = mins(ST.db.hours[wd][0][1]) + 60; if (s > 1380) return toast('No queda sitio para otro tramo ese día.');
      return act('Tramo añadido', x => { x.hours[wd].push([hhmm(s), hhmm(Math.min(s + 180, 1425))]); });
    }
    if (d.delr) return act('Tramo quitado', x => { x.hours[wd].splice(+d.delr, 1); });
    if ('copy' in d) return act(`Horario del ${DAYS[wd]} copiado a los demás días abiertos`, x => { for (const k in x.hours) if (x.hours[k].length) x.hours[k] = x.hours[wd].map(r => [...r]); });
    if (d.delblk) return act('Bloqueo quitado', x => { x.blocks = x.blocks.filter(y => y.id !== d.delblk); });
    if ('nosample' in d || 'reset' in d) {
      if (!d.sure) { d.sure = 1; b.textContent = 'nosample' in d ? 'Sí, quitar los ejemplos' : 'Sí, borrar todos mis cambios'; return; }
      'reset' in d ? ST.reset() : ST.clearSample(); toast('Listo');
    }
  });
  main.addEventListener('input', e => { const k = e.target.dataset.q; if (k) { V[k] = e.target.value; render(); } });
  main.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if ('stf' in d) { V.st = t.value; return render(); }
    if (d.k) {
      const id = t.closest('[data-svc]').dataset.svc; let v = t.value.trim();
      if (d.k === 'name' && !v) { render(); return toast('El servicio necesita un nombre.'); }
      if (d.k === 'price') {
        v = v.replace('€', '').trim().replace(',', '.');
        if (v !== '' && !(+v >= 0)) { render(); return toast('Escribe el precio solo con números.'); }
        v = v === '' ? null : Math.round(+v * 100) / 100;
      }
      if (d.k === 'dur') v = +v;
      if (d.k === 'active') v = t.checked;
      return act('Guardado', x => { x.services.find(s => s.id === id)[d.k] = v; });
    }
    const wd = t.closest('[data-wd]')?.dataset.wd;
    if ('open' in d) return act(`${cap(DAYS[wd])} ${t.checked ? 'abierto' : 'cerrado'}`, x => { x.hours[wd] = t.checked ? [['09:00', '14:00'], ['16:00', '21:00']] : []; });
    if (d.r) {
      const day = [...t.closest('.rangs').querySelectorAll('.rang')].map(r => [...r.querySelectorAll('input')].map(i => i.value));
      const ok = day.every(([a, b]) => a && b && a < b) && day.every((x, i) => !i || day[i - 1][1] <= x[0]);
      if (!ok) { t.setAttribute('aria-invalid', true); return toast('Sin guardar: las horas se cruzan o están al revés.'); }
      return act('Horario guardado', x => { x.hours[wd] = day; });
    }
    if (d.set) return act('Guardado', x => { x.settings[d.set] = t.type === 'checkbox' ? t.checked : +t.value; });
  });
  main.addEventListener('submit', e => {
    if (e.target.id !== 'blk') return; e.preventDefault(); const E = e.target.elements, err = $('.err', e.target);
    const b = { id: uid(), from: E.from.value, to: E.to.value || E.from.value, start: E.start.value, end: E.end.value, reason: E.reason.value.trim() };
    if (!b.from) { err.textContent = 'Elige al menos el primer día.'; return E.from.focus(); }
    if (b.to < b.from) { err.textContent = 'La fecha final es anterior a la inicial.'; return E.to.focus(); }
    if (!b.start !== !b.end || (b.start && b.start >= b.end)) { err.textContent = 'Pon las dos horas, y la primera antes que la segunda.'; return E.start.focus(); }
    const n = hitBy(b).length; act(n ? `Bloqueado. Ojo: hay ${plural(n, 'cita', 'citas')} en esas fechas.` : 'Bloqueado', x => { x.blocks.push(b); });
  });

  /* ================= RUTAS ================= */
  const VIEWS = { agenda, citas, clientes, servicios, horarios, ajustes };
  const route = () => VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'agenda';
  function render() {
    const r = route(), a = document.activeElement, key = main.contains(a) && a.dataset.f, sel = key && a.type === 'search' ? a.selectionStart : null;
    VIEWS[r]();
    if (key) { const n = main.querySelector(`[data-f="${CSS.escape(key)}"]`); if (n) { n.focus({ preventScroll: true }); if (sel != null) n.setSelectionRange(sel, sel); } }
    const p = ST.db.appts.filter(x => x.status === 'pendiente' && x.date >= today()).length;
    document.querySelectorAll('#nav a').forEach(l => { const k = l.hash.slice(1); k === r ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'); if (k === 'agenda') l.innerHTML = `Agenda${p ? ` <span class="count" aria-label="${p} por confirmar">${p}</span>` : ''}`; });
    $('#demo').textContent = !ST.persistent ? 'Este navegador no deja guardar datos: los cambios se perderán al cerrar.' : `Versión de prueba${ST.db.sample ? ' con clientes inventados' : ''}. Se guarda solo en este navegador, así que no metas datos reales todavía.`;
    if (small.matches) { const n = $('#nav'), l = $('#nav [aria-current]'); n.scrollLeft = l.offsetLeft - 40; }
    document.title = `${cap(r)} · Panel Descontractura't`;
  }
  addEventListener('hashchange', () => { if (location.hash === '#main') return main.focus(); if (sheet.open) sheet.close(); render(); scrollTo(0, 0); main.focus({ preventScroll: true }); });
  ST.onChange(render);
  small.addEventListener('change', e => { if (e.matches) V.mode = 'dia'; render(); });
  setInterval(() => { if (route() === 'agenda' && !drag && !sheet.open && !main.contains(document.activeElement)) render(); }, 60000);
  render();
})();
