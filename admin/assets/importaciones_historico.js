const historicoMsg = document.getElementById('msg');
const tbodyHistorico = document.getElementById('tbodyHistorico');
const historicoSummary = document.getElementById('historicoSummary');
const ultimaImportacionBox = document.getElementById('ultimaImportacionBox');

const erroresModal = document.getElementById('erroresModal');
const erroresBody = document.getElementById('erroresBody');
const closeErroresModal = document.getElementById('closeErroresModal');

function openErroresModal() {
  erroresModal.classList.add('open');
}

function closeErrores() {
  erroresModal.classList.remove('open');
}

closeErroresModal?.addEventListener('click', closeErrores);
erroresModal?.addEventListener('click', (e) => {
  if (e.target === erroresModal) closeErrores();
});

function parseErrores(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [String(v)];
  }
}

function verErrores(texto) {
  erroresBody.textContent = texto || 'Sin errores registrados.';
  openErroresModal();
}

window.verErrores = verErrores;

async function cargarHistorico() {
  const resp = await fetch('/api/admin/listar_importaciones.php?_=' + Date.now(), { cache: 'no-store' });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(historicoMsg, data.mensaje || 'No se pudo cargar el historial');
    tbodyHistorico.innerHTML = `<tr><td colspan="11">No se pudo cargar.</td></tr>`;
    return;
  }

  const rows = data.data || [];

  if (!rows.length) {
    tbodyHistorico.innerHTML = `<tr><td colspan="11">No hay importaciones registradas.</td></tr>`;
    historicoSummary.innerHTML = `
      <div class="kpi-item"><strong>Total importaciones</strong><div class="muted">0</div></div>
    `;
    ultimaImportacionBox.textContent = '{}';
    return;
  }

  const total = rows.length;
  const totalNuevos = rows.reduce((a, r) => a + Number(r.nuevos || 0), 0);
  const totalActualizados = rows.reduce((a, r) => a + Number(r.actualizados || 0), 0);
  const totalSinCambios = rows.reduce((a, r) => a + Number(r.sin_cambios || 0), 0);

  historicoSummary.innerHTML = `
    <div class="kpi-item"><strong>Total importaciones</strong><div class="muted">${total}</div></div>
    <div class="kpi-item"><strong>Total nuevos</strong><div class="muted">${totalNuevos}</div></div>
    <div class="kpi-item"><strong>Total actualizados</strong><div class="muted">${totalActualizados}</div></div>
    <div class="kpi-item"><strong>Total sin cambios</strong><div class="muted">${totalSinCambios}</div></div>
  `;

  ultimaImportacionBox.textContent = JSON.stringify(rows[0], null, 2);

  tbodyHistorico.innerHTML = rows.map(r => {
    const errores = parseErrores(r.errores_json);
    const erroresText = errores.length ? errores.join('\n') : 'Sin errores registrados.';
    const erroresSafe = JSON.stringify(erroresText);

    return `
      <tr>
        <td>${r.numero_importacion}</td>
        <td>${r.archivo_nombre}</td>
        <td>${r.filas_validas}</td>
        <td>${r.nuevos}</td>
        <td>${r.actualizados}</td>
        <td>${r.sin_cambios}</td>
        <td>${r.duplicados_internos}</td>
        <td>${r.multiples_carreras}</td>
        <td>
          <button class="btn btn-secondary" onclick='verErrores(${erroresSafe})'>
            Ver (${errores.length})
          </button>
        </td>
        <td>${r.creado_por}</td>
        <td>${r.created_at}</td>
      </tr>
    `;
  }).join('');
}

document.getElementById('btnReloadHistorico').addEventListener('click', cargarHistorico);

(async () => {
  const user = await adminMe();
  if (!user) return;
  await cargarHistorico();
})();