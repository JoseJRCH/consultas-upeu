<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Dashboard';
$pageSubtitle = 'Vista general del sistema, actividad e importaciones.';
$activeMenu = 'dashboard';
$pageScript = '/admin/assets/dashboard.js';
require __DIR__ . '/_layout_top.php';
?>

<div class="stats-grid" id="statsGrid"></div>

<div class="grid-2">
  <div class="card chart-card">
    <h3>Estados de postulantes</h3>
    <div class="chart-box">
      <canvas id="estadoChart"></canvas>
    </div>
  </div>

  <div class="card chart-card">
    <h3>Distribución por carrera</h3>
    <div class="chart-box">
      <canvas id="carreraChart"></canvas>
    </div>
  </div>
</div>

<div class="grid-2">
  <div class="card">
    <h3>Última importación</h3>
    <pre id="ultimaImportacion" class="json-box"></pre>
  </div>

  <div class="card">
    <h3>Resumen rápido</h3>
    <div class="kpi-list" id="kpiList"></div>
  </div>
</div>

<div class="grid-3">
  <div class="card chart-card">
    <h3>Programación vs completado</h3>
    <div class="chart-box">
      <canvas id="progresoChart"></canvas>
    </div>
  </div>

  <div class="card chart-card">
    <h3>Top carreras</h3>
    <div class="chart-box">
      <canvas id="topCarrerasChart"></canvas>
    </div>
  </div>

  <div class="card">
    <h3>Indicadores rápidos</h3>
    <div class="kpi-list" id="extraKpis"></div>
  </div>
</div>

<?php require __DIR__ . '/_layout_bottom.php'; ?>