const notifMsg = document.getElementById('msg');
const notifTbody = document.getElementById('tbody');
const payloadModal = document.getElementById('payloadModal');
const payloadBody = document.getElementById('payloadBody');
const closePayloadModal = document.getElementById('closePayloadModal');

const dniBuscar = document.getElementById('dniBuscar');
const btnBuscarPostulante = document.getElementById('btnBuscarPostulante');
const resultadoPostulante = document.getElementById('resultadoPostulante');

const fechaEnvio = document.getElementById('fechaEnvio');
const btnVistaFecha = document.getElementById('btnVistaFecha');
const btnEnviarFecha = document.getElementById('btnEnviarFecha');
const resultadoFecha = document.getElementById('resultadoFecha');

const buscarNotif = document.getElementById('buscarNotif');
const btnExportarCsv = document.getElementById('btnExportarCsv');

let notificaciones = [];

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function limpiarDni(value) {
  return String(value ?? '').replace(/\D+/g, '').slice(0, 8);
}

async function leerJsonSeguro(resp) {
  const text = await resp.text();

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(text || 'El servidor respondió vacío o con un formato no válido.');
  }
}

btnBuscarPostulante?.addEventListener('click', buscarPostulanteManual);

dniBuscar?.addEventListener('input', () => {
  dniBuscar.value = limpiarDni(dniBuscar.value);
});

dniBuscar?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') buscarPostulanteManual();
});

btnVistaFecha?.addEventListener('click', verPostulantesPorFecha);
btnEnviarFecha?.addEventListener('click', enviarCorreosPorFecha);

buscarNotif?.addEventListener('input', renderNotificaciones);

btnExportarCsv?.addEventListener('click', () => {
  window.open('/api/admin/exportar_notificaciones_csv.php', '_blank');
});

async function buscarPostulanteManual() {
  const dni = limpiarDni(dniBuscar?.value);

  if (!dni || dni.length < 7) {
    resultadoPostulante.innerHTML = `<div class="alert error">Ingrese un DNI válido.</div>`;
    return;
  }

  resultadoPostulante.innerHTML = `<div class="alert info">Buscando postulante...</div>`;

  try {
    const resp = await fetch(`/api/admin/buscar_postulante_notificacion.php?dni=${encodeURIComponent(dni)}`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      resultadoPostulante.innerHTML = `
        <div class="alert error">
          ${esc(data.mensaje || 'No se encontró el postulante.')}
        </div>
      `;
      return;
    }

    mostrarPostulante(data.data);
  } catch (error) {
    resultadoPostulante.innerHTML = `
      <div class="alert error">
        Error al buscar postulante: ${esc(error.message || 'Error desconocido')}
      </div>
    `;
  }
}

function mostrarPostulante(p) {
  resultadoPostulante.innerHTML = `
    <div class="postulante-card">
      <div>
        <h3>${esc(p.nombre || 'Sin nombre')}</h3>
        <p><b>DNI:</b> ${esc(p.dni || '-')}</p>
        <p><b>Carrera:</b> ${esc(p.carrera || '-')}</p>
        <p><b>Celular:</b> ${esc(p.telefono || 'No registrado')}</p>
        <p><b>Correo:</b> ${esc(p.email || 'No registrado')}</p>
      </div>

      <div>
        <p><b>Primera entrevista:</b></p>
        <p>${esc(p.fecha1 || '-')} ${esc(p.hora1 || '')}</p>
        <p>${esc(p.lugar1 || '')}</p>
      </div>

      <div>
        <p><b>Segunda entrevista:</b></p>
        <p>${esc(p.fecha2 || '-')} ${esc(p.hora2 || '')}</p>
        <p>${esc(p.lugar2 || '')}</p>
      </div>

      <div class="postulante-actions" style="gap:8px; flex-wrap:wrap;">
        <button class="btn btn-secondary" type="button" onclick="enviarCorreoManual(${Number(p.id)}, false)">
          Enviar correo
        </button>

        <button class="btn" type="button" onclick="enviarCorreoManual(${Number(p.id)}, true)">
          Reenviar prueba
        </button>

        <a class="btn btn-light" href="/admin/postulantes.php?edit=${Number(p.id)}">
          Editar postulante
        </a>
      </div>
    </div>
  `;
}

async function enviarCorreoManual(id, force = false) {
  if (!id) return;

  const textoConfirmacion = force
    ? '¿Confirmas reenviar este correo como prueba?'
    : '¿Confirmas enviar correo solo a este postulante?';

  if (!confirm(textoConfirmacion)) return;

  try {
    resultadoPostulante.innerHTML += `<div class="alert info">Enviando correo...</div>`;

    const resp = await fetch('/api/admin/enviar_correo_manual.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: Number(id),
        force: Boolean(force)
      })
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      resultadoPostulante.innerHTML += `
        <div class="alert ${resp.status === 409 ? 'warning' : 'error'}">
          ${esc(data.mensaje || 'No se pudo enviar el correo.')}
        </div>
      `;
      return;
    }

    resultadoPostulante.innerHTML += `
      <div class="alert success">
        ${esc(data.mensaje || 'Correo enviado correctamente.')}
      </div>
    `;

    await cargarNotificaciones();
  } catch (error) {
    resultadoPostulante.innerHTML += `
      <div class="alert error">
        Error al enviar correo: ${esc(error.message || 'Error desconocido')}
      </div>
    `;
  }
}

window.enviarCorreoManual = enviarCorreoManual;

async function cargarFechas() {
  if (!fechaEnvio) return;

  try {
    const resp = await fetch('/api/admin/listar_fechas_notificaciones.php?_=' + Date.now(), {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      fechaEnvio.innerHTML = `<option value="">No se pudieron cargar fechas</option>`;
      return;
    }

    const fechas = Array.isArray(data.data) ? data.data : [];

    if (!fechas.length) {
      fechaEnvio.innerHTML = `<option value="">No hay fechas vigentes</option>`;
      return;
    }

    fechaEnvio.innerHTML = `
      <option value="">Seleccione una fecha</option>
      ${fechas.map(f => `
        <option value="${esc(f.fecha)}">
          ${esc(f.fecha)} - ${Number(f.total)} postulante(s)
        </option>
      `).join('')}
    `;
  } catch {
    fechaEnvio.innerHTML = `<option value="">Error al cargar fechas</option>`;
  }
}

async function verPostulantesPorFecha() {
  const fecha = fechaEnvio?.value;

  if (!fecha) {
    resultadoFecha.innerHTML = `<div class="alert error">Seleccione una fecha.</div>`;
    return;
  }

  resultadoFecha.innerHTML = `<div class="alert info">Cargando postulantes...</div>`;

  try {
    const resp = await fetch(`/api/admin/listar_postulantes_por_fecha.php?fecha=${encodeURIComponent(fecha)}`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      resultadoFecha.innerHTML = `
        <div class="alert error">
          ${esc(data.mensaje || 'No se pudo cargar.')}
        </div>
      `;
      return;
    }

    const filas = Array.isArray(data.data) ? data.data : [];

    if (!filas.length) {
      resultadoFecha.innerHTML = `<div class="alert info">No hay postulantes para esta fecha.</div>`;
      return;
    }

    resultadoFecha.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>DNI</th>
              <th>Nombre</th>
              <th>Carrera</th>
              <th>Correo</th>
              <th>Teléfono</th>
              <th>Entrevista</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map(p => `
              <tr>
                <td>${esc(p.dni)}</td>
                <td>${esc(p.nombre)}</td>
                <td>${esc(p.carrera)}</td>
                <td>${esc(p.email || '')}</td>
                <td>${esc(p.telefono || '')}</td>
                <td>${esc(p.tipo_fecha)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (error) {
    resultadoFecha.innerHTML = `
      <div class="alert error">
        Error al cargar postulantes: ${esc(error.message || 'Error desconocido')}
      </div>
    `;
  }
}

async function enviarCorreosPorFecha() {
  const fecha = fechaEnvio?.value;

  if (!fecha) {
    resultadoFecha.innerHTML = `<div class="alert error">Seleccione una fecha.</div>`;
    return;
  }

  const ok = confirm(
    `Se enviarán correos informativos solo a los postulantes con entrevista vigente el ${fecha}.\n\n¿Deseas continuar?`
  );

  if (!ok) return;

  resultadoFecha.innerHTML = `<div class="alert info">Enviando correos. Espere unos segundos...</div>`;

  try {
    const resp = await fetch('/api/admin/enviar_correos_por_fecha.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha })
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      resultadoFecha.innerHTML = `
        <div class="alert error">
          ${esc(data.mensaje || 'No se pudieron enviar los correos.')}
        </div>
      `;
      return;
    }

    resultadoFecha.innerHTML = `
      <div class="alert success">
        Envío finalizado. Enviados: ${Number(data.data?.enviados || 0)} | Omitidos: ${Number(data.data?.omitidos || 0)}
      </div>
    `;

    await cargarNotificaciones();
  } catch (error) {
    resultadoFecha.innerHTML = `
      <div class="alert error">
        Error al enviar correos por fecha: ${esc(error.message || 'Error desconocido')}
      </div>
    `;
  }
}

function openPayloadModal() {
  payloadModal?.classList.add('open');
}

function closePayload() {
  payloadModal?.classList.remove('open');
}

closePayloadModal?.addEventListener('click', closePayload);

payloadModal?.addEventListener('click', (e) => {
  if (e.target === payloadModal) closePayload();
});

async function cargarNotificaciones() {
  if (!notifTbody) return;

  try {
    const resp = await fetch('/api/admin/listar_notificaciones.php?_=' + Date.now(), {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await leerJsonSeguro(resp);

    if (!resp.ok || !data.ok) {
      if (typeof showMsg === 'function') {
        showMsg(notifMsg, data.mensaje || 'No se pudo cargar');
      }
      return;
    }

    notificaciones = Array.isArray(data.data) ? data.data : [];
    renderNotificaciones();
  } catch {
    if (typeof showMsg === 'function') {
      showMsg(notifMsg, 'Error al cargar notificaciones');
    }
  }
}

function renderNotificaciones() {
  if (!notifTbody) return;

  const q = (buscarNotif?.value || '').toLowerCase().trim();

  const filas = notificaciones.filter(r => {
    const texto = [
      r.dni,
      r.nombre,
      r.carrera,
      r.tipo,
      r.destino,
      r.estado
    ].join(' ').toLowerCase();

    return texto.includes(q);
  });

  if (!filas.length) {
    notifTbody.innerHTML = `
      <tr>
        <td colspan="8">No hay notificaciones para mostrar.</td>
      </tr>
    `;
    return;
  }

  notifTbody.innerHTML = filas.map(r => {
    const estadoTexto =
      r.estado === 'PENDIENTE' ? 'Registrado' :
      r.estado === 'ENVIADO' ? 'Enviado' :
      r.estado;

    const payloadSafe = encodeURIComponent(JSON.stringify(r.payload ?? ''));

    return `
      <tr>
        <td>${esc(r.id)}</td>
        <td>${esc(r.tipo)}</td>
        <td>${esc(r.dni)}</td>
        <td>${esc(r.nombre)}</td>
        <td>${esc(r.carrera)}</td>
        <td>${esc(r.destino || '')}</td>
        <td>${typeof badgeForState === 'function' ? badgeForState(estadoTexto) : esc(estadoTexto)}</td>
        <td>
          <button class="btn btn-secondary" type="button" onclick="verPayload('${payloadSafe}')">
            Ver
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function verPayload(payloadEncoded) {
  try {
    const payload = JSON.parse(decodeURIComponent(payloadEncoded));

    payloadBody.textContent = typeof payload === 'string'
      ? payload
      : JSON.stringify(payload, null, 2);
  } catch {
    payloadBody.textContent = 'No se pudo leer el detalle del mensaje.';
  }

  openPayloadModal();
}

window.verPayload = verPayload;

(async () => {
  const user = await adminMe();
  if (!user) return;

  await cargarFechas();
  await cargarNotificaciones();
})();