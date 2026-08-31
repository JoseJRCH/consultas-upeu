<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Reportes';
$pageSubtitle = 'Indicadores operativos y seguimiento de entrevistas.';
$activeMenu = 'reportes';
$pageScript = '/admin/assets/reportes.js';

require __DIR__ . '/_layout_top.php';
?>

<div class="stats-grid" id="statsGrid"></div>

<div class="grid-2">
  <div class="card">
    <h3>Programados hoy</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>DNI</th>
            <th>Nombre</th>
            <th>Carrera</th>
            <th>Fecha 1</th>
            <th>Hora 1</th>
            <th>Fecha 2</th>
            <th>Hora 2</th>
          </tr>
        </thead>
        <tbody id="tbodyHoy"></tbody>
      </table>
    </div>
  </div>

  <div class="card">
    <h3>Programados mañana</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>DNI</th>
            <th>Nombre</th>
            <th>Carrera</th>
            <th>Fecha 1</th>
            <th>Hora 1</th>
            <th>Fecha 2</th>
            <th>Hora 2</th>
          </tr>
        </thead>
        <tbody id="tbodyManana"></tbody>
      </table>
    </div>
  </div>
</div>


<?php require __DIR__ . '/_layout_bottom.php'; ?>