<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Historial de importaciones';
$pageSubtitle = 'Revisa todas las cargas realizadas, sus resultados y su trazabilidad.';
$activeMenu = 'historico';
$pageScript = '/admin/assets/importaciones_historico.js';
require __DIR__ . '/_layout_top.php';
?>

<div class="card">
  <div class="actions-row">
    <button id="btnReloadHistorico" class="btn btn-secondary">Actualizar</button>
  </div>
  <div id="msg" class="msg"></div>
</div>

<div class="grid-2">
  <div class="card">
    <h3>Resumen</h3>
    <div class="kpi-list" id="historicoSummary">
      <div class="kpi-item">
        <strong>Historial de cargas</strong>
        <div class="muted">Aquí verás número de importación, archivo, resultados y quién realizó la carga.</div>
      </div>
    </div>
  </div>

  <div class="card">
    <h3>Última importación</h3>
    <pre id="ultimaImportacionBox" class="json-box"></pre>
  </div>
</div>

<div class="card">
  <h3>Importaciones registradas</h3>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>N°</th>
          <th>Archivo</th>
          <th>Filas válidas</th>
          <th>Nuevos</th>
          <th>Actualizados</th>
          <th>Sin cambios</th>
          <th>Duplicados internos</th>
          <th>Múltiples carreras</th>
          <th>Errores</th>
          <th>Creado por</th>
          <th>Fecha</th>
        </tr>
      </thead>
      <tbody id="tbodyHistorico"></tbody>
    </table>
  </div>
</div>

<div class="modal" id="erroresModal">
  <div class="modal-card">
    <div class="modal-head">
      <h3>Errores de importación</h3>
      <button class="btn btn-secondary modal-close" id="closeErroresModal">Cerrar</button>
    </div>
    <pre id="erroresBody" class="message-preview"></pre>
  </div>
</div>


<?php require __DIR__ . '/_layout_bottom.php'; ?>