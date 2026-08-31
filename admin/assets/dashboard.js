let estadoChartInstance = null;
let carreraChartInstance = null;
let progresoChartInstance = null;
let topCarrerasChartInstance = null;

function destroyIfExists(instance) {
  if (instance) {
    instance.destroy();
  }
}

(async () => {
  const user = await adminMe();
  if (!user) return;

  const resp = await fetch('/api/admin/reporte_dashboard.php?_=' + Date.now(), {
    cache: 'no-store'
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) return;

  const d = data.data || {};
  const s = d.summary || {};

  const statsGrid = document.getElementById('statsGrid');
  statsGrid.innerHTML = `
    <div class="stat-card"><small>Total</small><strong>${d.total ?? 0}</strong></div>
    <div class="stat-card"><small>Sin programación</small><strong>${s.SIN_PROGRAMACION ?? 0}</strong></div>
    <div class="stat-card"><small>Primera programada</small><strong>${s.PRIMERA_PROGRAMADA ?? 0}</strong></div>
    <div class="stat-card"><small>Segunda programada</small><strong>${s.SEGUNDA_PROGRAMADA ?? 0}</strong></div>
    <div class="stat-card"><small>Ambas programadas</small><strong>${s.AMBAS_PROGRAMADAS ?? 0}</strong></div>
    <div class="stat-card"><small>Primera completada</small><strong>${s.PRIMERA_COMPLETADA ?? 0}</strong></div>
    <div class="stat-card"><small>Segunda completada</small><strong>${s.SEGUNDA_COMPLETADA ?? 0}</strong></div>
    <div class="stat-card"><small>Completados</small><strong>${s.PROCESO_COMPLETADO ?? 0}</strong></div>
  `;

  document.getElementById('ultimaImportacion').textContent = JSON.stringify(d.ultima_importacion || {}, null, 2);

  const kpiList = document.getElementById('kpiList');
  kpiList.innerHTML = `
    <div class="kpi-item"><strong>Múltiples carreras</strong><div class="muted">${d.multiples_carreras ?? 0} DNI(s) con más de una carrera</div></div>
    <div class="kpi-item"><strong>Último archivo</strong><div class="muted">${d.ultima_importacion?.archivo_nombre || '—'}</div></div>
    <div class="kpi-item"><strong>N° importación</strong><div class="muted">${d.ultima_importacion?.numero_importacion || '—'}</div></div>
    <div class="kpi-item"><strong>Creado por</strong><div class="muted">${d.ultima_importacion?.creado_por || '—'}</div></div>
  `;

  const extraKpis = document.getElementById('extraKpis');
  const programados =
    (s.PRIMERA_PROGRAMADA ?? 0) +
    (s.SEGUNDA_PROGRAMADA ?? 0) +
    (s.AMBAS_PROGRAMADAS ?? 0);

  const completados =
    (s.PRIMERA_COMPLETADA ?? 0) +
    (s.SEGUNDA_COMPLETADA ?? 0) +
    (s.PROCESO_COMPLETADO ?? 0);

  extraKpis.innerHTML = `
    <div class="kpi-item"><strong>Total programados</strong><div class="muted">${programados}</div></div>
    <div class="kpi-item"><strong>Total completados</strong><div class="muted">${completados}</div></div>
    <div class="kpi-item"><strong>En curso</strong><div class="muted">${s.PROCESO_EN_CURSO ?? 0}</div></div>
    <div class="kpi-item"><strong>Sin programación</strong><div class="muted">${s.SIN_PROGRAMACION ?? 0}</div></div>
  `;

  destroyIfExists(estadoChartInstance);
  destroyIfExists(carreraChartInstance);
  destroyIfExists(progresoChartInstance);
  destroyIfExists(topCarrerasChartInstance);

  estadoChartInstance = new Chart(document.getElementById('estadoChart'), {
    type: 'bar',
    data: {
      labels: [
        'Sin prog.',
        '1ra prog.',
        '1ra comp.',
        '2da prog.',
        '2da comp.',
        'Ambas prog.',
        'Completado'
      ],
      datasets: [{
        label: 'Cantidad',
        data: [
          s.SIN_PROGRAMACION ?? 0,
          s.PRIMERA_PROGRAMADA ?? 0,
          s.PRIMERA_COMPLETADA ?? 0,
          s.SEGUNDA_PROGRAMADA ?? 0,
          s.SEGUNDA_COMPLETADA ?? 0,
          s.AMBAS_PROGRAMADAS ?? 0,
          s.PROCESO_COMPLETADO ?? 0
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  const carreraResumen = d.carreras_top || [];

  carreraChartInstance = new Chart(document.getElementById('carreraChart'), {
    type: 'doughnut',
    data: {
      labels: carreraResumen.map(x => x.carrera),
      datasets: [{
        data: carreraResumen.map(x => x.total)
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  progresoChartInstance = new Chart(document.getElementById('progresoChart'), {
    type: 'pie',
    data: {
      labels: ['Programados', 'Completados', 'Sin programación'],
      datasets: [{
        data: [
          programados,
          completados,
          s.SIN_PROGRAMACION ?? 0
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  topCarrerasChartInstance = new Chart(document.getElementById('topCarrerasChart'), {
    type: 'bar',
    data: {
      labels: carreraResumen.map(x => x.carrera),
      datasets: [{
        label: 'Postulantes',
        data: carreraResumen.map(x => x.total)
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y'
    }
  });
})();