<?php
require_once __DIR__ . '/../app/bootstrap.php';
$pageTitle = 'Postulantes';
$pageSubtitle = 'Gestiona postulantes, aplica filtros avanzados y realiza acciones masivas.';
$activeMenu = 'postulantes';
$pageScript = '/admin/assets/postulantes.js?v=20';
require __DIR__ . '/_layout_top.php';
?>

<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css">

<div class="card">
  <h3>Filtros avanzados</h3>

  <div class="filters-grid">
    <input type="text" id="q" placeholder="Buscar por DNI, nombre, carrera o teléfono">
    <input type="text" id="dni" placeholder="DNI exacto">
    <select id="carrera">
      <option value="">Todas las carreras</option>
    </select>
    <select id="sede">
      <option value="">Todas las sedes</option>
    </select>
  </div>

  <div class="filters-grid" style="margin-top:12px;">
    <select id="psicologo">
      <option value="">Todos los psicólogos</option>
    </select>
    <select id="estado">
      <option value="">Todos los estados</option>
      <option value="SIN_PROGRAMACION">Sin programación</option>
      <option value="PRIMERA_PROGRAMADA">Primera programada</option>
      <option value="PRIMERA_COMPLETADA">Primera completada</option>
      <option value="SEGUNDA_PROGRAMADA">Segunda programada</option>
      <option value="SEGUNDA_COMPLETADA">Segunda completada</option>
      <option value="AMBAS_PROGRAMADAS">Ambas programadas</option>
      <option value="PROCESO_COMPLETADO">Proceso completado</option>
      <option value="PROCESO_EN_CURSO">Proceso en curso</option>
    </select>
    <select id="perPage">
      <option value="25">25 por página</option>
      <option value="50" selected>50 por página</option>
      <option value="100">100 por página</option>
      <option value="200">200 por página</option>
    </select>
    <div></div>
  </div>

<div class="actions-row">
  <button id="btnBuscar" class="btn">Buscar</button>
  <button id="btnLimpiar" class="btn btn-secondary">Limpiar</button>
  <button id="btnExportAll" class="btn btn-success">Descargar postulantes entrevistas</button>
  <button id="btnBulkDelete" class="btn btn-danger">Borrado masivo</button>
</div>

<div id="msg" class="msg"></div>
</div>

<div class="card bulk-toolbar" id="bulkToolbar">
  <div class="bulk-toolbar-left">
    <div class="bulk-counter" id="bulkCounter">0 seleccionado(s)</div>
    <div class="bulk-selected-preview" id="bulkSelectedPreview">No hay seleccionados</div>
  </div>
  <div class="actions-row bulk-toolbar-actions">
    <button id="btnSelectVisible" class="btn btn-secondary" type="button">Seleccionar visibles</button>
    <button id="btnClearSelection" class="btn btn-secondary" type="button">Limpiar selección</button>
    <button id="btnBulkEditOpenTop" class="btn btn-warning" type="button">Editar seleccionados</button>
  </div>
</div>

<div class="card">
  <div class="actions-row" style="justify-content:space-between;align-items:center;">
    <h3 style="margin:0;">Listado de postulantes</h3>
    <div class="muted" id="paginationInfo">—</div>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th><input type="checkbox" id="checkAll"></th>
          <th>ID</th>
          <th>DNI</th>
          <th>Nombre</th>
          <th>Carrera</th>
          <th>Teléfono</th>
          <th>Sede</th>
          <th>Psicólogo 1</th>
          <th>Psicólogo 2</th>
          <th>Estado</th>
          <th>Fecha 1</th>
          <th>Fecha 2</th>
          <th>Actualizado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
  </div>

  <div class="actions-row" style="margin-top:16px;">
    <button id="btnPrevPage" class="btn btn-secondary">Anterior</button>
    <button id="btnNextPage" class="btn btn-secondary">Siguiente</button>
  </div>
</div>

<div class="card">
  <h3>Editar postulante</h3>
  <form id="editForm" class="edit-grid">
    <input type="hidden" id="edit_id">

    <div><label>DNI</label><input type="text" id="edit_dni"></div>
    <div><label>Nombre</label><input type="text" id="edit_nombre"></div>
    <div><label>Carrera</label><input type="text" id="edit_carrera"></div>
    <div><label>Teléfono</label><input type="text" id="edit_telefono"></div>
    <div><label>Correo</label><input type="email" id="edit_email" placeholder="correo@dominio.com"></div>
    <div><label>Sede</label><input type="text" id="edit_sede"></div>

    <div><label>Fecha 1</label><input type="text" id="edit_fecha1" class="js-date"></div>
    <div><label>Hora 1</label><input type="text" id="edit_hora1" class="js-time"></div>
    <div><label>Lugar 1</label><input type="text" id="edit_lugar1" list="lugaresList"></div>
    <div><label>Psicólogo 1</label><input type="text" id="edit_psicologo1"></div>
    <div><label>Condición 1</label>
      <select id="edit_condicion1">
        <option value="">-- Seleccionar --</option>
        <option value="PENDIENTE">PENDIENTE</option>
        <option value="APTO">APTO</option>
        <option value="NO APTO">NO APTO</option>
        <option value="CONDICIONAL">CONDICIONAL</option>
        <option value="APTO CONDICIONAL">APTO CONDICIONAL</option>
        <option value="VIRTUAL">VIRTUAL</option>
        <option value="COMPLETO">COMPLETO</option>
      </select>
    </div>

    <div><label>Fecha 2</label><input type="text" id="edit_fecha2" class="js-date"></div>
    <div><label>Hora 2</label><input type="text" id="edit_hora2" class="js-time"></div>
    <div><label>Lugar 2</label><input type="text" id="edit_lugar2" list="lugaresList"></div>
    <div><label>Psicólogo 2</label><input type="text" id="edit_psicologo2"></div>
    <div><label>Condición 2</label>
      <select id="edit_condicion2">
        <option value="">-- Seleccionar --</option>
        <option value="PENDIENTE">PENDIENTE</option>
        <option value="APTO">APTO</option>
        <option value="NO APTO">NO APTO</option>
        <option value="CONDICIONAL">CONDICIONAL</option>
        <option value="APTO CONDICIONAL">APTO CONDICIONAL</option>
        <option value="COMPLETO">COMPLETO</option>
      </select>
    </div>

    <div class="full"><label>Observación admin</label><textarea id="edit_observacion_admin" rows="4"></textarea></div>

    <div class="full actions-row">
      <button type="submit" class="btn btn-success">Guardar cambios</button>
      <button type="button" id="btnCancelarEdicion" class="btn btn-secondary">Cancelar</button>
    </div>
  </form>

  <div id="editMsg" class="msg"></div>
</div>

<div class="modal" id="messageModal">
  <div class="modal-card">
    <div class="modal-head">
      <h3>Mensaje para el postulante</h3>
      <button class="btn btn-secondary modal-close" id="closeMessageModal">Cerrar</button>
    </div>
    <div class="muted" id="messageMeta"></div>
    <pre class="message-preview" id="messageBody"></pre>
    <div class="actions-row">
      <button id="copyModalMessage" class="btn">Copiar mensaje</button>
    </div>
  </div>
</div>

<div class="modal" id="bulkEditModal">
  <div class="modal-card modal-card-wide">
    <div class="modal-head">
      <h3>Edición masiva</h3>
      <button class="btn btn-secondary modal-close" id="closeBulkEditModal">Cerrar</button>
    </div>

    <div class="bulk-selected-box">
      <div class="bulk-selected-title">Registros seleccionados</div>
      <div class="bulk-selected-list" id="bulkSelectedList">No hay seleccionados.</div>
    </div>

    <div class="edit-grid">
      <div>
        <label>Nueva sede</label>
        <input type="text" id="bulk_sede">
      </div>
      <div>
        <label>Nuevo Psicólogo 1</label>
        <input type="text" id="bulk_psicologo1">
      </div>

      <div>
        <label>Nuevo Psicólogo 2</label>
        <input type="text" id="bulk_psicologo2">
      </div>
      <div>
        <label>Nueva Condición 1</label>
        <select id="bulk_condicion1">
          <option value="">-- Sin cambio --</option>
          <option value="PENDIENTE">PENDIENTE</option>
          <option value="APTO">APTO</option>
          <option value="NO APTO">NO APTO</option>
          <option value="CONDICIONAL">CONDICIONAL</option>
          <option value="APTO CONDICIONAL">APTO CONDICIONAL</option>
          <option value="VIRTUAL">VIRTUAL</option>
          <option value="COMPLETO">COMPLETO</option>
        </select>
      </div>

      <div>
        <label>Nueva Condición 2</label>
        <select id="bulk_condicion2">
          <option value="">-- Sin cambio --</option>
          <option value="PENDIENTE">PENDIENTE</option>
          <option value="APTO">APTO</option>
          <option value="NO APTO">NO APTO</option>
          <option value="CONDICIONAL">CONDICIONAL</option>
          <option value="APTO CONDICIONAL">APTO CONDICIONAL</option>
          <option value="COMPLETO">COMPLETO</option>
        </select>
      </div>

      <div>
        <label>Nueva Fecha 1</label>
        <input type="text" id="bulk_fecha1" class="js-date">
      </div>
      <div>
        <label>Nueva Hora 1</label>
        <input type="text" id="bulk_hora1" class="js-time">
      </div>

      <div>
        <label>Nuevo Lugar 1</label>
        <input type="text" id="bulk_lugar1" list="lugaresList">
      </div>
      <div>
        <label>Nueva Fecha 2</label>
        <input type="text" id="bulk_fecha2" class="js-date">
      </div>

      <div>
        <label>Nueva Hora 2</label>
        <input type="text" id="bulk_hora2" class="js-time">
      </div>
      <div>
        <label>Nuevo Lugar 2</label>
        <input type="text" id="bulk_lugar2" list="lugaresList">
      </div>

      <div class="full">
        <label>Nueva Observación</label>
        <textarea id="bulk_observacion_admin" rows="3"></textarea>
      </div>
    </div>

    <div class="bulk-summary-note" id="bulkSummaryNote">
      Se aplicarán cambios solo a los registros seleccionados.
    </div>

    <div class="actions-row">
      <button id="btnApplyBulkEdit" class="btn btn-success">Aplicar cambios a seleccionados</button>
    </div>

    <div id="bulkEditMsg" class="msg"></div>
  </div>
</div>

<datalist id="lugaresList">
  <option value="Oficina de Admisión">
  <option value="Centro de Simulación">
  <option value="Edificio Central 2do piso">
  <option value="Pabellón B">
  <option value="Pabellón E">
  <option value="Gabinete de Topografía">
  <option value="Laboratorio Ambiental">
  <option value="Lozas Deportivas">
</datalist>

<script src="https://cdn.jsdelivr.net/npm/flatpickr"></script>
<script src="https://cdn.jsdelivr.net/npm/flatpickr/dist/l10n/es.js"></script>

<?php require __DIR__ . '/_layout_bottom.php'; ?>