(async () => {
  const user = await adminMe();
  if (!user) return;

  const resp = await fetch('/api/admin/reporte_avanzado.php?_=' + Date.now(), { cache: 'no-store' });
  const data = await resp.json();
  if (!resp.ok || !data.ok) return;

  const s = data.data.stats || {};
  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card"><small>Programados hoy</small><strong>${s.programados_hoy || 0}</strong></div>
    <div class="stat-card"><small>Programados mañana</small><strong>${s.programados_manana || 0}</strong></div>
    <div class="stat-card"><small>Sin teléfono</small><strong>${s.sin_telefono || 0}</strong></div>
    <div class="stat-card"><small>Sin Psicólogo 1</small><strong>${s.sin_psicologo1 || 0}</strong></div>
    <div class="stat-card"><small>Sin Psicólogo 2</small><strong>${s.sin_psicologo2 || 0}</strong></div>
    <div class="stat-card"><small>Ambas programadas</small><strong>${s.ambas_programadas || 0}</strong></div>
    <div class="stat-card"><small>Sin primera cita</small><strong>${s.sin_primera_cita || 0}</strong></div>
    <div class="stat-card"><small>Sin segunda cita</small><strong>${s.sin_segunda_cita || 0}</strong></div>
  `;

  const hoy = data.data.detalle_hoy || [];
  const manana = data.data.detalle_manana || [];

  document.getElementById('tbodyHoy').innerHTML = hoy.length
    ? hoy.map(r => `
      <tr>
        <td>${r.dni}</td>
        <td>${r.nombre}</td>
        <td>${r.carrera}</td>
        <td>${r.fecha1 || ''}</td>
        <td>${r.hora1 || ''}</td>
        <td>${r.fecha2 || ''}</td>
        <td>${r.hora2 || ''}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="7">No hay programados para hoy.</td></tr>`;

  document.getElementById('tbodyManana').innerHTML = manana.length
    ? manana.map(r => `
      <tr>
        <td>${r.dni}</td>
        <td>${r.nombre}</td>
        <td>${r.carrera}</td>
        <td>${r.fecha1 || ''}</td>
        <td>${r.hora1 || ''}</td>
        <td>${r.fecha2 || ''}</td>
        <td>${r.hora2 || ''}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="7">No hay programados para mañana.</td></tr>`;
})();