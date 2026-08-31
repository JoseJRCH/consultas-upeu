const tbody = document.getElementById('tbody');
const msg = document.getElementById('msg');
const editMsg = document.getElementById('editMsg');
const editForm = document.getElementById('editForm');
const bulkEditMsg = document.getElementById('bulkEditMsg');

const messageModal = document.getElementById('messageModal');
const closeMessageModal = document.getElementById('closeMessageModal');
const messageMeta = document.getElementById('messageMeta');
const messageBody = document.getElementById('messageBody');
const copyModalMessage = document.getElementById('copyModalMessage');

const bulkEditModal = document.getElementById('bulkEditModal');
const closeBulkEditModal = document.getElementById('closeBulkEditModal');

const bulkCounter = document.getElementById('bulkCounter');
const bulkSelectedPreview = document.getElementById('bulkSelectedPreview');
const bulkSelectedList = document.getElementById('bulkSelectedList');
const bulkSummaryNote = document.getElementById('bulkSummaryNote');

let modalMessageText = '';
let currentPage = 1;
let totalPages = 1;
let currentItems = [];
let selectedMap = new Map();

function openModal(el) { el.classList.add('open'); }
function closeModal(el) { el.classList.remove('open'); }

function initPickers() {
  if (typeof flatpickr === 'undefined') return;

  document.querySelectorAll('.js-date').forEach(el => {
    if (el._flatpickr) return;
    flatpickr(el, {
      locale: 'es',
      dateFormat: 'd/m/Y',
      allowInput: true
    });
  });

  document.querySelectorAll('.js-time').forEach(el => {
    if (el._flatpickr) return;
    flatpickr(el, {
      locale: 'es',
      enableTime: true,
      noCalendar: true,
      dateFormat: 'h:i K',
      time_24hr: false,
      allowInput: true
    });
  });
}

function formatFechaHora(fecha, hora) {
  const f = (fecha || '').trim();
  const h = (hora || '').trim();

  if (!f && !h) return `<span class="muted">Sin programar</span>`;

  return `
    <div class="date-cell">
      <div class="date-main">${f || '—'}</div>
      <div class="date-sub">${h || 'Sin hora'}</div>
    </div>
  `;
}

function selectedIds() {
  return Array.from(selectedMap.keys()).map(Number);
}

function refreshSelectionUI() {
  const ids = selectedIds();
  bulkCounter.textContent = `${ids.length} seleccionado(s)`;

  if (!ids.length) {
    bulkSelectedPreview.textContent = 'No hay seleccionados';
    bulkSelectedList.innerHTML = 'No hay seleccionados.';
    bulkSummaryNote.textContent = 'Se aplicarán cambios solo a los registros seleccionados.';
    document.getElementById('btnBulkEditOpenTop').disabled = true;
    return;
  }

  const names = Array.from(selectedMap.values()).slice(0, 5).map(x => `${x.dni} - ${x.nombre}`);
  bulkSelectedPreview.textContent = names.join(' · ') + (ids.length > 5 ? ' ...' : '');
  bulkSelectedList.innerHTML = Array.from(selectedMap.values()).map(x => `
    <span class="selected-chip">${x.dni} · ${x.nombre}</span>
  `).join('');
  bulkSummaryNote.textContent = `Se aplicarán cambios a ${ids.length} registro(s) seleccionados.`;
  document.getElementById('btnBulkEditOpenTop').disabled = false;
}

function clearSelection({ preservePage = false } = {}) {
  selectedMap.clear();
  document.getElementById('checkAll').checked = false;
  if (!preservePage) {
    document.querySelectorAll('.row-check').forEach(ch => ch.checked = false);
    document.querySelectorAll('#tbody tr').forEach(tr => tr.classList.remove('row-selected'));
  }
  refreshSelectionUI();
}

function syncRowSelectionUI() {
  document.querySelectorAll('#tbody tr').forEach(tr => {
    const checkbox = tr.querySelector('.row-check');
    tr.classList.toggle('row-selected', !!checkbox?.checked);
  });

  const visibleChecks = Array.from(document.querySelectorAll('.row-check'));
  document.getElementById('checkAll').checked =
    visibleChecks.length > 0 && visibleChecks.every(ch => ch.checked);
}

function hydrateVisibleSelections() {
  currentItems.forEach(item => {
    const checkbox = document.querySelector(`.row-check[value="${item.id}"]`);
    if (!checkbox) return;
    const exists = selectedMap.has(Number(item.id));
    checkbox.checked = exists;
  });
  syncRowSelectionUI();
  refreshSelectionUI();
}

function upsertSelectedItem(item) {
  selectedMap.set(Number(item.id), {
    id: Number(item.id),
    dni: item.dni,
    nombre: item.nombre,
    carrera: item.carrera
  });
}

function removeSelectedItem(id) {
  selectedMap.delete(Number(id));
}

closeMessageModal?.addEventListener('click', () => closeModal(messageModal));
messageModal?.addEventListener('click', (e) => { if (e.target === messageModal) closeModal(messageModal); });

closeBulkEditModal?.addEventListener('click', () => closeModal(bulkEditModal));
bulkEditModal?.addEventListener('click', (e) => { if (e.target === bulkEditModal) closeModal(bulkEditModal); });

async function cargarFiltros() {
  const resp = await fetch('/api/admin/filtros_postulantes.php?_=' + Date.now(), { cache: 'no-store' });
  const data = await resp.json();
  if (!resp.ok || !data.ok) return;

  const carrera = document.getElementById('carrera');
  const sede = document.getElementById('sede');
  const psicologo = document.getElementById('psicologo');

  carrera.innerHTML = `<option value="">Todas las carreras</option>` +
    data.data.carreras.map(x => `<option value="${x}">${x}</option>`).join('');

  sede.innerHTML = `<option value="">Todas las sedes</option>` +
    data.data.sedes.map(x => `<option value="${x}">${x}</option>`).join('');

  psicologo.innerHTML = `<option value="">Todos los psicólogos</option>` +
    data.data.psicologos.map(x => `<option value="${x}">${x}</option>`).join('');
}

async function cargar() {
  const q = document.getElementById('q').value.trim();
  const dni = document.getElementById('dni').value.trim();
  const carrera = document.getElementById('carrera').value.trim();
  const sede = document.getElementById('sede').value.trim();
  const psicologo = document.getElementById('psicologo').value.trim();
  const estado = document.getElementById('estado').value.trim();
  const perPage = document.getElementById('perPage').value;

  const url = `/api/admin/listar_postulantes.php?q=${encodeURIComponent(q)}&dni=${encodeURIComponent(dni)}&carrera=${encodeURIComponent(carrera)}&sede=${encodeURIComponent(sede)}&psicologo=${encodeURIComponent(psicologo)}&estado=${encodeURIComponent(estado)}&page=${currentPage}&per_page=${perPage}&_=${Date.now()}`;
  const resp = await fetch(url, { cache: 'no-store' });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo cargar');
    tbody.innerHTML = '';
    return;
  }

  currentItems = data.data.items || [];
  totalPages = data.data.pagination?.total_pages || 1;

  document.getElementById('paginationInfo').textContent =
    `Página ${data.data.pagination.page} de ${data.data.pagination.total_pages} · Total ${data.data.pagination.total}`;

  tbody.innerHTML = currentItems.map(r => `
    <tr data-id="${r.id}">
      <td><input type="checkbox" class="row-check" value="${r.id}"></td>
      <td>${r.id}</td>
      <td>${r.dni}</td>
      <td>
        <div class="person-cell">
          <div class="person-name">${r.nombre}</div>
          <div class="person-sub">${r.carrera}</div>
        </div>
      </td>
      <td>${r.carrera}</td>
      <td>${r.telefono || '<span class="muted">Sin teléfono</span>'}</td>
      <td>${r.sede || ''}</td>
      <td>${r.psicologo1 || '<span class="muted">No asignado</span>'}</td>
      <td>${r.psicologo2 || '<span class="muted">No asignado</span>'}</td>
      <td>${badgeForState(r.estado_programacion_label)}</td>
      <td>${formatFechaHora(r.fecha1, r.hora1)}</td>
      <td>${formatFechaHora(r.fecha2, r.hora2)}</td>
      <td>${r.updated_at || '—'}</td>
      <td>
        <div class="actions-stack">
          <button onclick="editar(${r.id})" class="btn btn-secondary btn-sm" type="button">Editar</button>
          <button onclick="verMensaje(${r.id})" class="btn btn-sm" type="button">Mensaje</button>
          <button onclick="eliminarReg(${r.id})" class="btn btn-danger btn-sm" type="button">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.row-check').forEach(ch => {
    ch.addEventListener('change', (e) => {
      const id = Number(e.target.value);
      const item = currentItems.find(x => Number(x.id) === id);

      if (e.target.checked && item) {
        upsertSelectedItem(item);
      } else {
        removeSelectedItem(id);
      }

      syncRowSelectionUI();
      refreshSelectionUI();
    });
  });

  hydrateVisibleSelections();
  initPickers();
}

async function verMensaje(id) {
  const resp = await fetch(`/api/admin/generar_mensaje.php?id=${id}&_=${Date.now()}`, { cache: 'no-store' });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo generar el mensaje');
    return;
  }

  modalMessageText = data.data.mensaje || '';
  messageMeta.textContent = `${data.data.nombre} · DNI ${data.data.dni} · Estado: ${data.data.estado}`;
  messageBody.textContent = modalMessageText;
  openModal(messageModal);
}

copyModalMessage?.addEventListener('click', async () => {
  if (!modalMessageText) return;
  await navigator.clipboard.writeText(modalMessageText);
  showMsg(msg, 'Mensaje copiado correctamente.', 'ok');
  closeModal(messageModal);
});

async function editar(id) {
  const resp = await fetch(`/api/admin/obtener_postulante.php?id=${id}&_=${Date.now()}`, { cache: 'no-store' });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(editMsg, data.mensaje || 'No se pudo obtener el registro');
    return;
  }

  const r = data.data;
  document.getElementById('edit_id').value = r.id || '';
  document.getElementById('edit_dni').value = r.dni || '';
  document.getElementById('edit_nombre').value = r.nombre || '';
  document.getElementById('edit_carrera').value = r.carrera || '';
  document.getElementById('edit_telefono').value = r.telefono || '';
  document.getElementById('edit_email').value = r.email || '';
  document.getElementById('edit_sede').value = r.sede || '';
  document.getElementById('edit_fecha1').value = r.fecha1 || '';
  document.getElementById('edit_hora1').value = r.hora1 || '';
  document.getElementById('edit_lugar1').value = r.lugar1 || '';
  document.getElementById('edit_psicologo1').value = r.psicologo1 || '';
  document.getElementById('edit_condicion1').value = r.condicion1 || '';
  document.getElementById('edit_fecha2').value = r.fecha2 || '';
  document.getElementById('edit_hora2').value = r.hora2 || '';
  document.getElementById('edit_lugar2').value = r.lugar2 || '';
  document.getElementById('edit_psicologo2').value = r.psicologo2 || '';
  document.getElementById('edit_condicion2').value = r.condicion2 || '';
  document.getElementById('edit_observacion_admin').value = r.observacion_admin || '';

  initPickers();
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

async function eliminarReg(id) {
  if (!confirm('¿Seguro que deseas eliminar este registro?')) return;

  const resp = await fetch('/api/admin/eliminar_postulante.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo eliminar');
    return;
  }

  removeSelectedItem(id);
  showMsg(msg, data.mensaje || 'Eliminado', 'ok');
  await cargar();
  refreshSelectionUI();
}

window.editar = editar;
window.eliminarReg = eliminarReg;
window.verMensaje = verMensaje;

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    id: Number(document.getElementById('edit_id').value),
    dni: document.getElementById('edit_dni').value.trim(),
    nombre: document.getElementById('edit_nombre').value.trim(),
    carrera: document.getElementById('edit_carrera').value.trim(),
    telefono: document.getElementById('edit_telefono').value.trim(),
    email: document.getElementById('edit_email').value.trim(),
    sede: document.getElementById('edit_sede').value.trim(),
    fecha1: document.getElementById('edit_fecha1').value.trim(),
    hora1: document.getElementById('edit_hora1').value.trim(),
    lugar1: document.getElementById('edit_lugar1').value.trim(),
    psicologo1: document.getElementById('edit_psicologo1').value.trim(),
    condicion1: document.getElementById('edit_condicion1').value.trim(),
    fecha2: document.getElementById('edit_fecha2').value.trim(),
    hora2: document.getElementById('edit_hora2').value.trim(),
    lugar2: document.getElementById('edit_lugar2').value.trim(),
    psicologo2: document.getElementById('edit_psicologo2').value.trim(),
    condicion2: document.getElementById('edit_condicion2').value.trim(),
    observacion_admin: document.getElementById('edit_observacion_admin').value.trim(),
  };

  const resp = await fetch('/api/admin/guardar_postulante.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(editMsg, data.mensaje || 'No se pudo guardar');
    return;
  }

  showMsg(editMsg, data.mensaje || 'Guardado correctamente', 'ok');
  await cargar();
});

document.getElementById('btnBuscar').addEventListener('click', () => {
  currentPage = 1;
  clearSelection();
  cargar();
});

document.getElementById('btnLimpiar').addEventListener('click', () => {
  document.getElementById('q').value = '';
  document.getElementById('dni').value = '';
  document.getElementById('carrera').value = '';
  document.getElementById('sede').value = '';
  document.getElementById('psicologo').value = '';
  document.getElementById('estado').value = '';
  currentPage = 1;
  clearSelection();
  cargar();
});

document.getElementById('btnCancelarEdicion').addEventListener('click', () => {
  editForm.reset();
  document.getElementById('edit_id').value = '';
});

document.getElementById('btnPrevPage').addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage--;
    clearSelection();
    cargar();
  }
});

document.getElementById('btnNextPage').addEventListener('click', () => {
  if (currentPage < totalPages) {
    currentPage++;
    clearSelection();
    cargar();
  }
});

document.getElementById('checkAll').addEventListener('change', (e) => {
  const checked = e.target.checked;
  document.querySelectorAll('.row-check').forEach(ch => {
    ch.checked = checked;
    const id = Number(ch.value);
    const item = currentItems.find(x => Number(x.id) === id);
    if (checked && item) upsertSelectedItem(item);
    if (!checked) removeSelectedItem(id);
  });
  syncRowSelectionUI();
  refreshSelectionUI();
});

document.getElementById('btnSelectVisible').addEventListener('click', () => {
  document.querySelectorAll('.row-check').forEach(ch => {
    ch.checked = true;
    const id = Number(ch.value);
    const item = currentItems.find(x => Number(x.id) === id);
    if (item) upsertSelectedItem(item);
  });
  syncRowSelectionUI();
  refreshSelectionUI();
});

document.getElementById('btnClearSelection').addEventListener('click', () => {
  clearSelection();
});

document.getElementById('btnExportAll').addEventListener('click', () => {
  const q = document.getElementById('q').value.trim();
  const dni = document.getElementById('dni').value.trim();
  const carrera = document.getElementById('carrera').value.trim();
  const sede = document.getElementById('sede').value.trim();
  const psicologo = document.getElementById('psicologo').value.trim();
  const estado = document.getElementById('estado').value.trim();

  const url = `/api/admin/exportar_postulantes_csv.php?q=${encodeURIComponent(q)}&dni=${encodeURIComponent(dni)}&carrera=${encodeURIComponent(carrera)}&sede=${encodeURIComponent(sede)}&psicologo=${encodeURIComponent(psicologo)}&estado=${encodeURIComponent(estado)}`;
  window.open(url, '_blank');
});

function openBulkEditModal() {
  const ids = selectedIds();
  if (!ids.length) {
    showMsg(msg, 'Selecciona al menos un postulante para edición masiva.');
    return;
  }

  bulkSelectedList.innerHTML = Array.from(selectedMap.values()).map(x => `
    <span class="selected-chip">${x.dni} · ${x.nombre}</span>
  `).join('');

  bulkSummaryNote.textContent = `Vas a modificar ${ids.length} registro(s) seleccionados.`;
  openModal(bulkEditModal);
  initPickers();
}

document.getElementById('btnBulkEditOpenTop').addEventListener('click', openBulkEditModal);

document.getElementById('btnApplyBulkEdit').addEventListener('click', async () => {
  const ids = selectedIds();
  if (!ids.length) {
    showMsg(bulkEditMsg, 'No hay postulantes seleccionados.');
    return;
  }

  const changes = {};
  const fields = [
    'sede', 'psicologo1', 'psicologo2',
    'condicion1', 'condicion2',
    'fecha1', 'hora1', 'lugar1',
    'fecha2', 'hora2', 'lugar2',
    'observacion_admin'
  ];

  fields.forEach(field => {
    const el = document.getElementById(`bulk_${field}`);
    if (!el) return;
    const value = el.value.trim();
    if (value !== '') {
      changes[field] = value;
    }
  });

  if (!Object.keys(changes).length) {
    showMsg(bulkEditMsg, 'Ingresa al menos un cambio para aplicar.');
    return;
  }

  if (!confirm(`¿Aplicar cambios a ${ids.length} registro(s) seleccionados?`)) return;

  const resp = await fetch('/api/admin/bulk_update_postulantes.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, changes })
  });

  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(bulkEditMsg, data.mensaje || 'No se pudo actualizar masivamente.');
    return;
  }

  showMsg(bulkEditMsg, `${data.mensaje}\nAfectados: ${data.data.afectados}`, 'ok');
  document.querySelectorAll('#bulkEditModal input, #bulkEditModal textarea, #bulkEditModal select').forEach(el => {
    if (el.id !== 'closeBulkEditModal') el.value = '';
  });
  clearSelection();
  closeModal(bulkEditModal);
  await cargar();
});

document.getElementById('btnBulkDelete').addEventListener('click', async () => {
  const ids = selectedIds();

  if (!ids.length) {
    showMsg(msg, 'Selecciona al menos un postulante para borrado masivo.');
    return;
  }

  if (!confirm(`¿Aplicar borrado lógico a ${ids.length} registro(s) seleccionados?`)) return;

  const resp = await fetch('/api/admin/bulk_delete_postulantes.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids })
  });

  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(msg, data.mensaje || 'No se pudo hacer borrado masivo');
    return;
  }

  showMsg(msg, `${data.mensaje}\nAfectados: ${data.data.afectados}`, 'ok');
  clearSelection();
  await cargar();
});

(async () => {
  const user = await adminMe();
  if (!user) return;
  await cargarFiltros();
  await cargar();
  refreshSelectionUI();
  initPickers();
})();