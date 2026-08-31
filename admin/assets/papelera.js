const trashMsg = document.getElementById('msg');

async function cargarPapelera() {
  const resp = await fetch('/api/admin/listar_eliminados.php?_=' + Date.now(), { cache: 'no-store' });
  const data = await resp.json();
  const tbody = document.getElementById('tbodyPapelera');

  if (!resp.ok || !data.ok) {
    tbody.innerHTML = `<tr><td colspan="7">No se pudo cargar.</td></tr>`;
    return;
  }

  const rows = data.data || [];

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7">No hay registros eliminados.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.dni}</td>
      <td>${r.nombre}</td>
      <td>${r.carrera}</td>
      <td>${r.telefono || ''}</td>
      <td>${r.updated_at}</td>
      <td>
        <div class="actions-row">
          <button onclick="restaurar(${r.id})" class="btn btn-success">Restaurar</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function restaurar(id) {
  const resp = await fetch('/api/admin/bulk_restore_postulantes.php', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ ids: [id] })
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(trashMsg, data.mensaje || 'No se pudo restaurar');
    return;
  }

  showMsg(trashMsg, 'Registro restaurado correctamente.', 'ok');
  cargarPapelera();
}

window.restaurar = restaurar;

document.getElementById('btnReloadTrash').addEventListener('click', cargarPapelera);

(async () => {
  const user = await adminMe();
  if (!user) return;
  await cargarPapelera();
})();