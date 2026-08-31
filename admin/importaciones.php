<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Importaciones';
$pageSubtitle = 'Analiza el CSV antes de guardarlo y luego confirma la importación.';
$activeMenu = 'importaciones';
$pageScript = '/admin/assets/importaciones.js';
require __DIR__ . '/_layout_top.php';
?>

<div class="grid-2">
  <div class="card">
    <h3>Subir CSV</h3>
    <form id="importForm">
      <input type="file" id="archivoCsv" accept=".csv" required>
      <div class="actions-row">
        <button type="button" id="btnPreviewImport" class="btn btn-secondary">Vista previa</button>
        <button type="submit" class="btn">Confirmar importación</button>
        <button type="button" id="btnClearPreview" class="btn btn-secondary">Limpiar</button>
      </div>
    </form>
    <div id="msg" class="msg"></div>
  </div>

  <div class="card">
    <h3>Modelo recomendado</h3>
    <pre class="json-box">dni;nombre;carrera;telefono;email;sede;fecha1;hora1;lugar1;psicologo1;condicion1;fecha2;hora2;lugar2;psicologo2;condicion2;observacion_admin</pre>
  </div>
</div>

<div class="grid-2">
  <div class="card">
    <h3>Vista previa del archivo</h3>
    <pre id="previewCsv" class="json-box"></pre>
  </div>

  <div class="card">
    <h3>Resultado de análisis</h3>
    <pre id="resultadoPreview" class="json-box"></pre>
  </div>
</div>

<div class="card">
  <h3>Último resultado de importación</h3>
  <pre id="resultado" class="json-box"></pre>
</div>


<?php require __DIR__ . '/_layout_bottom.php'; ?>