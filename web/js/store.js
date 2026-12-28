/* Datos compartidos entre la web y el panel.
   DEMO SIN SERVIDOR: todo vive en localStorage, o sea, solo en este navegador.
   Para ponerlo en marcha de verdad, este es el único archivo que hay que conectar a un servidor
   (con acceso protegido: contiene datos de pacientes). */
(function () {
  const KEY = 'descontracturat-demo-1';
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const nice = s => { const d = parse(s); return `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const digits = s => String(s || '').replace(/\D/g, '').replace(/^(00)?34(?=\d{9}$)/, '');
  const price = p => p == null || p === '' ? 'Consultar' : `${String(p).replace('.', ',')} €`;

  function initial() {
    const db = {
      services: [
        ['fisio', 'Fisioterapia', 33], ['drenaje', 'Drenaje linfático', 28], ['combo', 'Drenaje y presoterapia', 33], ['preso', 'Presoterapia', 10],
        ['rehab', 'Rehabilitación', null], ['deporte', 'Fisioterapia deportiva', null], ['domicilio', 'A domicilio', null]
      ].map(([id, name, p]) => ({ id, name, price: p, dur: 60, active: true })),
      /* Neverlate. El martes no aparece allí: queda cerrado hasta que el centro lo confirme */
      hours: { 1: [['10:00', '14:00'], ['16:00', '21:00']], 2: [], 3: [['09:00', '14:00'], ['16:00', '21:00']], 4: [['09:00', '14:00'], ['16:00', '21:00']], 5: [['09:00', '14:00'], ['16:00', '21:00']], 6: [], 0: [] },
      blocks: [], /* {id, from, to, start, end, reason}: sin start/end cierra días completos */
      settings: { step: 60, capacity: 1, notice: 12, months: 3, autoConfirm: false },
      clients: [], appts: [], sample: true
    };
    const people = ['Amparo Ejemplo', 'Vicent Ejemplo', 'Carmen Muestra', 'Josep Muestra', 'Lucía Prueba', 'Rafa Prueba', 'Empar Ficticia', 'Toni Ficticio', 'Nuria Modelo', 'Paco Modelo'];
    const notes = { 0: 'Prefiere primera hora.', 3: 'Avisar por la tarde, por la mañana trabaja.', 5: 'Corre medias maratones.' };
    db.clients = people.map((name, i) => ({ id: 'demo' + i, name, phone: '000 000 0' + pad(i + 1), email: '', notes: notes[i] || '', demo: true }));
    const why = ['Cervicales cargadas', '', 'Piernas hinchadas', '', 'Molestia en el talón', '', 'Rodilla después de correr', ''];
    const t = today(); let n = 0;
    for (let k = -14; k <= 14; k++) {
      const date = addDays(t, k), ranges = db.hours[parse(date).getDay()];
      ranges.forEach(([a, b]) => {
        for (let m = mins(a); m < mins(b); m += 60) {
          const h = (parse(date).getDate() * 11 + m / 60 * 7 + k * k) % 9;
          if (h > (k > 7 ? 2 : 4)) continue;
          const i = n++, future = k >= 0;
          db.appts.push({ id: 'da' + i, date, time: hhmm(m), dur: 60, serviceId: ['fisio', 'drenaje', 'deporte', 'fisio', 'preso', 'rehab', 'combo'][i % 7], clientId: 'demo' + (i * 3 % 10), status: future ? (k > 0 && i % 6 === 0 ? 'pendiente' : 'confirmada') : i % 13 === 5 ? 'no_vino' : i % 11 === 4 ? 'cancelada' : 'hecha', note: why[i % 8], source: i % 3 ? 'centro' : 'web', demo: true });
        }
      });
    }
    return db;
  }

  let db, persistent = true; const subs = new Set();
  function load() {
    try { const s = localStorage.getItem(KEY); if (s) { db = JSON.parse(s); return; } } catch (e) { persistent = false; if (db) return; }
    if (!db || persistent) { db = initial(); write(); }
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(db)); persistent = true; } catch (e) { persistent = false; } }
  /* Único punto de escritura: relee, cambia, guarda y avisa */
  function commit(fn) { if (persistent) load(); const r = fn(db); write(); subs.forEach(f => f()); return r; }
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { load(); subs.forEach(f => f()); } });
  load();

  const live = a => a.status !== 'cancelada' && a.status !== 'no_vino';
  const service = id => db.services.find(s => s.id === id) || { id, name: 'Servicio eliminado', price: null, dur: 60 };
  const client = id => db.clients.find(c => c.id === id) || { id, name: 'Cliente eliminado', phone: '', email: '', notes: '' };
  const blocksOn = date => db.blocks.filter(b => b.from <= date && date <= b.to);
  const closedBy = date => blocksOn(date).find(b => !b.start);
  const ranges = date => closedBy(date) ? [] : db.hours[parse(date).getDay()] || [];

  /* '' si cabe; si no, el motivo */
  function conflict(date, time, dur, ignore) {
    const a = mins(time), b = a + dur, hit = (s, e) => a < e && s < b;
    const day = db.appts.filter(x => x.date === date && x.id !== ignore && live(x) && hit(mins(x.time), mins(x.time) + x.dur));
    /* máximo de citas a la vez dentro del tramo */
    const peak = Math.max(0, ...[a, ...day.map(x => Math.max(a, mins(x.time)))].map(m => day.filter(x => mins(x.time) <= m && m < mins(x.time) + x.dur).length));
    if (peak >= db.settings.capacity) return `Coincide con ${client(day[0].clientId).name} (${day[0].time})`;
    const bl = blocksOn(date).find(x => !x.start || hit(mins(x.start), mins(x.end)));
    if (bl) return `Bloqueado: ${bl.reason || 'sin motivo'}`;
    if (!ranges(date).some(([s, e]) => a >= mins(s) && b <= mins(e))) return 'Fuera del horario de apertura';
    return '';
  }
  /* Huecos que ve el paciente en la web */
  function slots(date, dur, ignore) {
    const out = [], lim = Date.now() + db.settings.notice * 36e5;
    ranges(date).forEach(([s, e]) => {
      for (let m = mins(s); m + dur <= mins(e); m += db.settings.step) {
        const time = hhmm(m), at = parse(date); at.setHours(0, m);
        out.push({ time, free: at.getTime() >= lim && !conflict(date, time, dur, ignore) });
      }
    });
    return out;
  }
  /* Encuentra al cliente por teléfono o lo crea. Llamar dentro de commit() */
  function clientFor(d, { name, phone, email }) {
    let c = d.clients.find(x => digits(x.phone) && digits(x.phone) === digits(phone));
    if (!c) d.clients.push(c = { id: uid(), name: name.trim(), phone: phone.trim(), email: (email || '').trim(), notes: '' });
    else if (!c.email && email) c.email = email.trim();
    return c;
  }

  window.STORE = {
    get db() { return db; }, get persistent() { return persistent; }, commit, onChange: f => subs.add(f),
    reset() { db = initial(); write(); subs.forEach(f => f()); },
    clearSample() { commit(d => { d.appts = d.appts.filter(a => !a.demo); const used = new Set(d.appts.map(a => a.clientId)); d.clients = d.clients.filter(c => !c.demo || used.has(c.id)); d.sample = false; }); },
    service, client, clientFor, conflict, slots, ranges, blocksOn, closedBy, live,
    u: { MONTHS, DAYS, pad, iso, parse, addDays, today, mins, hhmm, nice, esc, uid, digits, price }
  };
})();
