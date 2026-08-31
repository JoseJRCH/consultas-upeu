const msg = document.getElementById('msg');
const form = document.getElementById('userForm');

function roleBadge(rol) {
  const map = {
    admin: 'red',
    editor: 'blue',
    psicologo: 'purple',
    visor: 'gray'
  };
  return `<span class="badge ${map[rol] || 'gray'}">${rol}</span>`;
}

async function cargarUsuarios() {
  const resp = await fetch('/api/admin/listar_usuarios.php?_=' + Date.now(), { cache: 'no-store' });
  const data = await resp.json();
  const tbody = document.getElementById('tbodyUsuarios');
  const usersSummary = document.getElementById('usersSummary');

  if (!resp.ok || !data.ok) {
    tbody.innerHTML = `<tr><td colspan="7">No se pudo cargar.</td></tr>`;
    return;
  }

  const rows = data.data || [];

  tbody.innerHTML = rows.map(u => `
    <tr>
      <td>${u.id}</td>
      <td>${u.nombre}</td>
      <td>${u.usuario}</td>
      <td>${roleBadge(u.rol)}</td>
      <td>${u.activo == 1 ? '<span class="badge green">Activo</span>' : '<span class="badge red">Inactivo</span>'}</td>
      <td>${u.created_at}</td>
      <td>
        <div class="actions-row">
          <button onclick="toggleUsuario(${u.id})" class="btn btn-secondary">
            ${u.activo == 1 ? 'Desactivar' : 'Activar'}
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  const total = rows.length;
  const activos = rows.filter(x => Number(x.activo) === 1).length;
  const admins = rows.filter(x => x.rol === 'admin').length;
  const editores = rows.filter(x => x.rol === 'editor').length;
  const psicologos = rows.filter(x => x.rol === 'psicologo').length;

  usersSummary.innerHTML = `
    <div class="kpi-item"><strong>Total usuarios</strong><div class="muted">${total}</div></div>
    <div class="kpi-item"><strong>Activos</strong><div class="muted">${activos}</div></div>
    <div class="kpi-item"><strong>Admins</strong><div class="muted">${admins}</div></div>
    <div class="kpi-item"><strong>Editores</strong><div class="muted">${editores}</div></div>
    <div class="kpi-item"><strong>Psicólogos</strong><div class="muted">${psicologos}</div></div>
  `;
}

async function toggleUsuario(id) {
  const resp = await fetch('/api/admin/toggle_usuario.php', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ id })
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo actualizar');
    return;
  }

  showMsg(msg, data.mensaje || 'Actualizado', 'ok');
  cargarUsuarios();
}

window.toggleUsuario = toggleUsuario;

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    nombre: document.getElementById('nombre').value.trim(),
    usuario: document.getElementById('usuario').value.trim(),
    clave: document.getElementById('clave').value.trim(),
    rol: document.getElementById('rol').value
  };

  const resp = await fetch('/api/admin/crear_usuario.php', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo crear');
    return;
  }

  showMsg(msg, data.mensaje || 'Creado correctamente', 'ok');
  form.reset();
  cargarUsuarios();
});

(async () => {
  const user = await adminMe();
  if (!user) return;
  await cargarUsuarios();
})();