<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Usuarios';
$pageSubtitle = 'Crea, activa y desactiva accesos del panel administrativo.';
$activeMenu = 'usuarios';
$pageScript = '/admin/assets/usuarios.js';
require __DIR__ . '/_layout_top.php';
?>

<div class="grid-2">
  <div class="card">
    <h3>Crear usuario</h3>
    <form id="userForm" class="edit-grid">
      <div>
        <label>Nombre completo</label>
        <input id="nombre" required>
      </div>
      <div>
        <label>Usuario</label>
        <input id="usuario" required>
      </div>
      <div>
        <label>Contraseña</label>
        <input id="clave" type="password" required>
      </div>
      <div>
        <label>Rol</label>
        <select id="rol">
          <option value="admin">admin</option>
          <option value="editor">editor</option>
          <option value="psicologo">psicologo</option>
          <option value="visor">visor</option>
        </select>
      </div>

      <div class="full actions-row">
        <button type="submit" class="btn btn-success">Crear usuario</button>
      </div>
    </form>

    <div id="msg" class="msg"></div>
  </div>

  <div class="card">
    <h3>Resumen</h3>
    <div class="kpi-list" id="usersSummary">
      <div class="kpi-item">
        <strong>Administración de accesos</strong>
        <div class="muted">Desde aquí puedes crear usuarios para editor, psicólogo o visor sin tocar la base manualmente.</div>
      </div>
    </div>
  </div>
</div>

<div class="card">
  <h3>Listado de usuarios</h3>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Nombre</th>
          <th>Usuario</th>
          <th>Rol</th>
          <th>Activo</th>
          <th>Creado</th>
          <th>Acción</th>
        </tr>
      </thead>
      <tbody id="tbodyUsuarios"></tbody>
    </table>
  </div>
</div>


<?php require __DIR__ . '/_layout_bottom.php'; ?>