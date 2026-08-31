<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Papelera';
$pageSubtitle = 'Revisa y restaura registros eliminados lógicamente.';
$activeMenu = 'papelera';
$pageScript = '/admin/assets/papelera.js';
require __DIR__ . '/_layout_top.php';
?>

<div class="card">
  <div class="actions-row">
    <button id="btnReloadTrash" class="btn btn-secondary">Actualizar</button>
  </div>
  <div id="msg" class="msg"></div>
</div>

<div class="card">
  <h3>Registros eliminados</h3>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>DNI</th>
          <th>Nombre</th>
          <th>Carrera</th>
          <th>Teléfono</th>
          <th>Última actualización</th>
          <th>Acción</th>
        </tr>
      </thead>
      <tbody id="tbodyPapelera"></tbody>
    </table>
  </div>
</div>


<?php require __DIR__ . '/_layout_bottom.php'; ?>