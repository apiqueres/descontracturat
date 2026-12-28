# Descontractura't

Web y panel de gestión. Sitio estático en `web/`, sin compilación ni dependencias que instalar.

- `web/index.html`: la web con la reserva.
- `web/admin/`: el panel (agenda, citas, clientes, servicios, horarios, ajustes).
- `web/js/store.js`: los datos que comparten ambos.

**Es una demo sin servidor.** Los datos se guardan en el `localStorage` de cada navegador: una reserva hecha en un móvil no llega a otro dispositivo, y el panel no pide contraseña. Antes de usarlo con pacientes hay que conectar `store.js` a un servidor con acceso protegido.

Cada `push` a `main` publica `web/` en GitHub Pages.
