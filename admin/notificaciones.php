<?php
require_once __DIR__ . '/../app/bootstrap.php';

$pageTitle = 'Notificaciones';
$pageSubtitle = 'Gestión de avisos informativos por WhatsApp para entrevistas programadas.';
$activeMenu = 'notificaciones';
$pageScript = '/admin/assets/notificaciones.js';

require __DIR__ . '/_layout_top.php';
?>

<style>
  .notif-page {
    display: grid;
    gap: 18px;
  }

  .notif-hero {
    background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #2563eb 100%);
    color: #fff;
    border-radius: 22px;
    padding: 24px;
    box-shadow: 0 16px 36px rgba(15, 23, 42, .18);
    position: relative;
    overflow: hidden;
  }

  .notif-hero::after {
    content: "";
    position: absolute;
    width: 260px;
    height: 260px;
    border-radius: 999px;
    background: rgba(255,255,255,.10);
    right: -80px;
    top: -110px;
  }

  .notif-hero-content {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 8px;
  }

  .notif-hero h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -.02em;
  }

  .notif-hero p {
    margin: 0;
    max-width: 760px;
    color: rgba(255,255,255,.86);
    line-height: 1.5;
  }

  .notif-kpis {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-top: 18px;
    position: relative;
    z-index: 1;
  }

  .notif-kpi {
    background: rgba(255,255,255,.12);
    border: 1px solid rgba(255,255,255,.18);
    border-radius: 16px;
    padding: 14px;
    backdrop-filter: blur(10px);
  }

  .notif-kpi span {
    display: block;
    font-size: 12px;
    color: rgba(255,255,255,.76);
    margin-bottom: 4px;
  }

  .notif-kpi strong {
    display: block;
    font-size: 15px;
    color: #fff;
  }

  .notif-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }

  .notif-card {
    background: #fff;
    border: 1px solid #e5eaf3;
    border-radius: 20px;
    padding: 20px;
    box-shadow: 0 14px 30px rgba(15, 23, 42, .07);
  }

  .notif-card-header {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 16px;
  }

  .notif-icon {
    width: 42px;
    height: 42px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    font-size: 20px;
    flex: 0 0 auto;
    background: #eff6ff;
    color: #2563eb;
  }

  .notif-icon.green {
    background: #ecfdf5;
    color: #059669;
  }

  .notif-icon.gray {
    background: #f1f5f9;
    color: #475569;
  }

  .notif-card-title {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    color: #0f172a;
  }

  .notif-card-desc {
    margin: 5px 0 0;
    color: #64748b;
    line-height: 1.45;
    font-size: 13px;
  }

  .notif-actions {
    display: grid;
    gap: 10px;
  }

  .notif-actions.inline {
    grid-template-columns: 1fr auto auto;
    align-items: center;
  }

  .notif-actions.manual {
    grid-template-columns: 1fr auto;
    align-items: center;
  }

  .notif-page .input,
  .notif-page select.input {
    min-height: 44px;
    border-radius: 13px;
    border: 1px solid #d8e0ec;
    background: #fff;
    padding: 0 14px;
    color: #0f172a;
    outline: none;
    transition: border-color .2s ease, box-shadow .2s ease;
  }

  .notif-page .input:focus,
  .notif-page select.input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 4px rgba(37, 99, 235, .12);
  }

  .notif-page .btn {
    min-height: 42px;
    border-radius: 13px;
    padding: 0 16px;
    font-weight: 700;
    border: 0;
    cursor: pointer;
    transition: transform .15s ease, box-shadow .15s ease, opacity .15s ease;
  }

  .notif-page .btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 18px rgba(15, 23, 42, .12);
  }

  .notif-page .btn:active {
    transform: translateY(0);
  }

  .notif-page .btn-danger {
    background: #ef4444;
    color: #fff;
  }

  .notif-page .btn-secondary {
    background: #e5e7eb;
    color: #111827;
  }

  .notif-help {
    margin-top: 14px;
    background: #f8fafc;
    border: 1px dashed #cbd5e1;
    color: #475569;
    border-radius: 14px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.45;
  }

  #resultadoPostulante,
  #resultadoFecha {
    margin-top: 16px;
  }

  .postulante-card {
    display: grid;
    grid-template-columns: 1.3fr 1fr 1fr auto;
    gap: 16px;
    align-items: center;
    padding: 16px;
    background: #f8fafc;
    border: 1px solid #dbe4f0;
    border-radius: 16px;
  }

  .postulante-card h3 {
    margin: 0 0 8px;
    font-size: 17px;
    color: #0f172a;
  }

  .postulante-card p {
    margin: 4px 0;
    color: #334155;
    font-size: 13px;
  }

  .postulante-actions {
    display: flex;
    justify-content: flex-end;
  }

  .alert {
    padding: 12px 14px;
    border-radius: 13px;
    margin-top: 10px;
    font-weight: 700;
    font-size: 13px;
  }

  .alert.info {
    background: #eff6ff;
    color: #1d4ed8;
  }

  .alert.success {
    background: #ecfdf5;
    color: #047857;
  }

  .alert.error {
    background: #fef2f2;
    color: #b91c1c;
  }

  .notif-history-card {
    background: #fff;
    border: 1px solid #e5eaf3;
    border-radius: 20px;
    padding: 20px;
    box-shadow: 0 14px 30px rgba(15, 23, 42, .07);
  }

  .notif-history-toolbar {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    align-items: center;
    margin-bottom: 14px;
  }

  .notif-page .table-wrap {
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    overflow: auto;
    background: #fff;
  }

  .notif-page table {
    width: 100%;
    border-collapse: collapse;
    min-width: 920px;
  }

  .notif-page th {
    background: #f8fafc;
    color: #0f172a;
    font-size: 12px;
    font-weight: 800;
    text-align: left;
    padding: 12px 14px;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
  }

  .notif-page td {
    padding: 12px 14px;
    border-bottom: 1px solid #eef2f7;
    color: #0f172a;
    font-size: 12px;
    vertical-align: middle;
  }

  .notif-page tbody tr:hover {
    background: #f8fafc;
  }

  .message-preview {
    white-space: pre-wrap;
    background: #0f172a;
    color: #e5e7eb;
    padding: 16px;
    border-radius: 14px;
    line-height: 1.5;
    max-height: 60vh;
    overflow: auto;
  }

  @media (max-width: 1100px) {
    .notif-grid {
      grid-template-columns: 1fr;
    }

    .notif-kpis {
      grid-template-columns: 1fr;
    }

    .notif-actions.inline,
    .notif-actions.manual,
    .notif-history-toolbar {
      grid-template-columns: 1fr;
    }

    .postulante-card {
      grid-template-columns: 1fr;
    }

    .postulante-actions {
      justify-content: stretch;
    }

    .postulante-actions .btn {
      width: 100%;
    }
  }
</style>

<div class="notif-page">

  <section class="notif-hero">
    <div class="notif-hero-content">
      <h2>Centro de notificaciones WhatsApp</h2>
      <p>
        Envía mensajes cortos e informativos a los postulantes con entrevistas programadas.
        Puedes realizar pruebas manuales por DNI o enviar avisos por fecha programada.
      </p>
    </div>

    <div class="notif-kpis">
      <div class="notif-kpi">
        <span>Modo recomendado</span>
        <strong>Envío controlado</strong>
      </div>
      <div class="notif-kpi">
        <span>Canal</span>
        <strong>BuilderBot / WhatsApp</strong>
      </div>
      <div class="notif-kpi">
        <span>Mensaje</span>
        <strong>Corto + enlace de consulta</strong>
      </div>
    </div>
  </section>

  <div class="notif-grid">

    <section class="notif-card">
      <div class="notif-card-header">
        <div class="notif-icon">🔎</div>
        <div>
          <h3 class="notif-card-title">Envío manual por DNI</h3>
          <p class="notif-card-desc">
            Busca un postulante, valida sus datos y envía el mensaje solo a ese número.
            Es ideal para pruebas finales.
          </p>
        </div>
      </div>

      <div class="notif-actions manual">
        <input id="dniBuscar" class="input" placeholder="Ingrese DNI del postulante" inputmode="numeric" maxlength="8">
        <button class="btn" id="btnBuscarPostulante">Buscar postulante</button>
      </div>

      <div class="notif-help">
        Recomendación: primero prueba con tu propio número antes de enviar por fecha.
      </div>

      <div id="resultadoPostulante"></div>
      <div id="msg" class="msg"></div>
    </section>

    <section class="notif-card">
      <div class="notif-card-header">
        <div class="notif-icon green">📅</div>
        <div>
          <h3 class="notif-card-title">Envío por fecha programada</h3>
          <p class="notif-card-desc">
            Selecciona una fecha vigente y revisa la lista antes de enviar.
            El sistema omite registros sin teléfono, duplicados o fechas vencidas.
          </p>
        </div>
      </div>

      <div class="notif-actions">
        <select id="fechaEnvio" class="input">
          <option value="">Cargando fechas...</option>
        </select>

        <div class="notif-actions inline">
          <span></span>
          <button class="btn" id="btnVistaFecha">Ver postulantes</button>
          <button class="btn btn-danger" id="btnEnviarFecha">Enviar por fecha</button>
        </div>
      </div>

      <div class="notif-help">
        Para evitar bloqueos o spam, se recomienda enviar solo a fechas necesarias y no repetir envíos ya registrados.
      </div>

      <div id="resultadoFecha"></div>
    </section>

  </div>

  <section class="notif-history-card">
    <div class="notif-card-header">
      <div class="notif-icon gray">📨</div>
      <div>
        <h3 class="notif-card-title">Historial de mensajes</h3>
        <p class="notif-card-desc">
          Consulta los mensajes registrados, filtra por postulante y revisa el contenido enviado.
        </p>
      </div>
    </div>

    <div class="notif-history-toolbar">
      <input id="buscarNotif" class="input" placeholder="Filtrar por DNI, nombre, carrera, destino o estado...">
      <button id="btnExportarCsv" class="btn btn-secondary">Exportar CSV</button>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Tipo</th>
            <th>DNI</th>
            <th>Nombre</th>
            <th>Carrera</th>
            <th>Destino</th>
            <th>Estado</th>
            <th>Payload</th>
          </tr>
        </thead>
        <tbody id="tbody">
          <tr>
            <td colspan="8">Cargando historial...</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

</div>

<div class="modal" id="payloadModal">
  <div class="modal-card">
    <div class="modal-head">
      <h3>Detalle del mensaje</h3>
      <button class="btn btn-secondary modal-close" id="closePayloadModal">Cerrar</button>
    </div>
    <pre class="message-preview" id="payloadBody"></pre>
  </div>
</div>

<?php require __DIR__ . '/_layout_bottom.php'; ?>