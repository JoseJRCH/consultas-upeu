document.addEventListener("DOMContentLoaded", () => {
  const CONFIG = Object.freeze({
    endpoint: "resultados_examen_general_julio_2026_2.php",
    proceso: "Examen General Julio 2026-2",
    institucion: "Universidad Peruana Unión",
    campus: "Campus Juliaca",
  });

  const form = document.getElementById("formResultado");
  const dniInput = document.getElementById("dniInput");
  const btnConsultar = document.getElementById("btnConsultar");
  const mensajeError = document.getElementById("mensajeError");
  const resultadoDiv = document.getElementById("resultadoDiv");
  const currentYear = document.getElementById("currentYear");

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  if (!form || !dniInput || !mensajeError || !resultadoDiv) {
    console.error("No se encontraron los elementos requeridos del formulario.");
    return;
  }

  const confettiContainer = document.createElement("div");
  confettiContainer.id = "confetti-container";
  document.body.appendChild(confettiContainer);

  const esc = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const normalizarTexto = (value) =>
    String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const normalizarDni = (value) =>
    String(value ?? "").replace(/\D+/g, "").slice(0, 8);

  const esIngreso = (estado) => {
    const value = normalizarTexto(estado);

    if (!value) return false;

    const estadosNegativos = [
      "no ingreso",
      "no ingresante",
      "no admitido",
      "no admitida",
      "no aprobado",
      "no aprobada",
      "desaprobado",
      "desaprobada",
      "no alcanzo vacante",
      "sin vacante",
    ];

    if (estadosNegativos.some((item) => value.includes(item))) {
      return false;
    }

    return [
      "ingreso",
      "ingresante",
      "ingresa",
      "admitido",
      "admitida",
      "aprobado",
      "aprobada",
      "apto",
      "apta",
      "alcanzo vacante",
    ].some((item) => value.includes(item));
  };

  const formatoEstado = (estado) =>
    esIngreso(estado) ? "Ingresó" : "No ingresó";

  const limpiarCampo = (value) => {
    const text = String(value ?? "").trim();
    return text || "-";
  };

  const limpiarPuesto = (value) => {
    const text = String(value ?? "").trim();
    return text;
  };

  const claveFila = (item) =>
    [
      normalizarTexto(item.carrera),
      normalizarTexto(item.campus),
      normalizarTexto(item.modalidad),
      String(item.puntaje ?? "").trim(),
      String(item.puesto ?? item.vacante ?? "").trim(),
      normalizarTexto(item.estado),
    ].join("|");

  const quitarDuplicados = (rows = []) => {
    const vistos = new Set();

    return rows.filter((row) => {
      const key = claveFila(row);

      if (vistos.has(key)) {
        return false;
      }

      vistos.add(key);
      return true;
    });
  };

  const setCargando = (cargando) => {
    if (!btnConsultar) return;

    btnConsultar.disabled = cargando;

    btnConsultar.innerHTML = cargando
      ? `
        <span
          class="spinner-border spinner-border-sm me-2"
          role="status"
          aria-hidden="true"
        ></span>
        Consultando...
      `
      : '<span class="btn-text">Consultar resultado</span>';
  };

  const mostrarError = (mensaje) => {
    mensajeError.textContent =
      mensaje || "Ocurrió un error al consultar. Inténtelo nuevamente.";
  };

  const limpiarVista = () => {
    mensajeError.textContent = "";
    resultadoDiv.innerHTML = "";
  };

  const renderCargando = () => {
    resultadoDiv.innerHTML = `
      <div class="res-card res-loading">
        <div class="res-loading-wrap">
          <div class="res-spinner"></div>
          <div class="res-loading-text">
            Consultando resultados oficiales...
          </div>
        </div>
      </div>
    `;
  };

  const renderNoEncontrado = (mensaje) => {
    resultadoDiv.innerHTML = `
      <div class="res-card res-neutral">
        <div class="res-head">
          <div class="res-emoji">🔎</div>
          <div>
            <div class="res-title">
              No se encontró un resultado
            </div>
            <div class="res-subtitle">
              ${esc(CONFIG.proceso)} – ${esc(CONFIG.institucion)}
            </div>
          </div>
        </div>

        <div class="res-lines">
          <div class="res-line">
            ${esc(
              mensaje ||
              "No se encontró un registro para el DNI ingresado."
            )}
          </div>

          <div class="res-line">
            Verifique que el DNI sea correcto o comuníquese con
            la Oficina de Admisión.
          </div>
        </div>

        <div class="res-note">
          La consulta utiliza la información oficial cargada
          para este proceso de admisión.
        </div>
      </div>
    `;
  };

  const construirTabla = (rows, titulo) => {
    if (!Array.isArray(rows) || rows.length === 0) {
      return "";
    }

    const filas = rows
      .map((item) => {
        const carrera = esc(limpiarCampo(item.carrera));
        const campus = esc(limpiarCampo(item.campus));
        const modalidad = esc(limpiarCampo(item.modalidad));
        const puntaje = esc(limpiarCampo(item.puntaje));
        const puesto = esc(
          limpiarCampo(item.puesto ?? item.vacante)
        );
        const estado = esc(formatoEstado(item.estado));

        return `
          <tr>
            <td>${carrera}</td>
            <td>${campus}</td>
            <td>${modalidad}</td>
            <td class="text-nowrap">${puntaje}</td>
            <td class="text-nowrap">${puesto}</td>
            <td class="text-nowrap">${estado}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="res-table-wrap">
        <div class="res-table-title">${esc(titulo)}</div>

        <div class="table-responsive">
          <table class="table table-sm table-bordered mb-0 res-table">
            <thead class="table-light">
              <tr>
                <th>Carrera</th>
                <th>Campus</th>
                <th>Modalidad</th>
                <th>Puntaje</th>
                <th>Puesto</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  const renderResultado = (data) => {
    const nombre = limpiarCampo(data.nombre);
    const carrera = limpiarCampo(data.carrera);
    const campus = limpiarCampo(data.campus);
    const modalidad = limpiarCampo(data.modalidad);
    const puntaje = limpiarCampo(data.puntaje);
    const puesto = limpiarPuesto(data.puesto ?? data.vacante);
    const ingreso = esIngreso(data.estado);

    const historial = quitarDuplicados(
      Array.isArray(data.historial) ? data.historial : []
    );

    const otrasPostulaciones = ingreso
      ? historial.filter((item) => !esIngreso(item.estado))
      : historial;

    const mostrarHistorial =
      otrasPostulaciones.length > 1 ||
      (ingreso && otrasPostulaciones.length > 0);

    const tablaHistorial = mostrarHistorial
      ? construirTabla(
          otrasPostulaciones,
          ingreso
            ? "Otras postulaciones registradas:"
            : "Postulaciones registradas:"
        )
      : "";

    if (ingreso) {
      resultadoDiv.innerHTML = `
        <div class="res-card res-ok">
          <div class="res-top-banner">
            <span class="res-top-badge">
              🎓 Bienvenido(a) a la UPeU
            </span>
          </div>

          <div class="res-head">
            <div class="res-emoji res-emoji-ok">🎉</div>
            <div>
              <div class="res-title">
                ¡Felicidades! Alcanzó una vacante
              </div>
              <div class="res-subtitle">
                ${esc(CONFIG.proceso)} – ${esc(CONFIG.institucion)}
              </div>
            </div>
          </div>

          <div class="res-status-box res-status-box-ok">
            CONDICIÓN FINAL: INGRESÓ
          </div>

          <div class="res-lines">
            <div class="res-line">
              <span>Nombre:</span>
              <b>${esc(nombre)}</b>
            </div>

            <div class="res-line">
              <span>Carrera:</span>
              ${esc(carrera)}
            </div>

            <div class="res-line">
              <span>Campus:</span>
              ${esc(campus)}
            </div>

            <div class="res-line">
              <span>Modalidad:</span>
              ${esc(modalidad)}
            </div>

            <div class="res-metrics">
              <div class="res-metric">
                <div class="res-metric-icon">🏆</div>
                <div class="res-metric-label">Puntaje</div>
                <div class="res-metric-value">
                  ${esc(puntaje)}
                </div>
              </div>

              ${
                puesto
                  ? `
                    <div class="res-metric">
                      <div class="res-metric-icon">📌</div>
                      <div class="res-metric-label">Puesto</div>
                      <div class="res-metric-value">
                        ${esc(puesto)}
                      </div>
                    </div>
                  `
                  : ""
              }

              <div class="res-metric">
                <div class="res-metric-icon">✅</div>
                <div class="res-metric-label">Estado</div>
                <div class="res-metric-value">Ingresó</div>
              </div>
            </div>
          </div>

          ${tablaHistorial}
        </div>
      `;

      lanzarConfetti();
      return;
    }

    resultadoDiv.innerHTML = `
      <div class="res-card res-bad">
        <div class="res-head">
          <div class="res-emoji res-emoji-bad">📄</div>
          <div>
            <div class="res-title">
              Resultado oficial del proceso
            </div>
            <div class="res-subtitle">
              ${esc(CONFIG.proceso)} – ${esc(CONFIG.institucion)}
            </div>
          </div>
        </div>

        <div class="res-status-box res-status-box-bad">
          CONDICIÓN FINAL: NO INGRESÓ
        </div>

        <div class="res-lines">
          <div class="res-line">
            <span>Nombre:</span>
            <b>${esc(nombre)}</b>
          </div>

          <div class="res-line">
            <span>Carrera:</span>
            ${esc(carrera)}
          </div>

          <div class="res-line">
            <span>Campus:</span>
            ${esc(campus)}
          </div>

          <div class="res-line">
            <span>Modalidad:</span>
            ${esc(modalidad)}
          </div>

          <div class="res-metrics">
            <div class="res-metric">
              <div class="res-metric-icon">🏆</div>
              <div class="res-metric-label">Puntaje</div>
              <div class="res-metric-value">
                ${esc(puntaje)}
              </div>
            </div>

            ${
              puesto
                ? `
                  <div class="res-metric">
                    <div class="res-metric-icon">📌</div>
                    <div class="res-metric-label">Puesto</div>
                    <div class="res-metric-value">
                      ${esc(puesto)}
                    </div>
                  </div>
                `
                : ""
            }

            <div class="res-metric">
              <div class="res-metric-icon">ℹ️</div>
              <div class="res-metric-label">Estado</div>
              <div class="res-metric-value">
                <span class="res-status-pill">No ingresó</span>
              </div>
            </div>
          </div>
        </div>

        ${tablaHistorial}
      </div>
    `;
  };

  dniInput.addEventListener("input", () => {
    dniInput.value = normalizarDni(dniInput.value);
    mensajeError.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    limpiarVista();

    const dni = normalizarDni(dniInput.value);
    dniInput.value = dni;

    if (!/^\d{8}$/.test(dni)) {
      mostrarError("Ingrese un DNI válido de 8 dígitos.");
      dniInput.focus();
      return;
    }

    renderCargando();
    setCargando(true);

    try {
      const response = await fetch(CONFIG.endpoint, {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded; charset=UTF-8",
        },
        body: new URLSearchParams({ dni }),
        cache: "no-store",
      });

      const raw = await response.text();

      let payload;

      try {
        payload = JSON.parse(raw);
      } catch (error) {
        console.error("Respuesta no válida del servidor:", raw);
        resultadoDiv.innerHTML = "";
        mostrarError(
          "El servidor devolvió una respuesta no válida. Revise la ruta del archivo PHP."
        );
        return;
      }

      if (!response.ok || !payload.ok) {
        if (response.status === 404) {
          renderNoEncontrado(payload.error);
          return;
        }

        resultadoDiv.innerHTML = "";
        mostrarError(
          payload.error ||
          "Ocurrió un error al consultar los resultados."
        );
        return;
      }

      renderResultado(payload.data || {});
    } catch (error) {
      console.error("Error de conexión:", error);
      resultadoDiv.innerHTML = "";
      mostrarError(
        "No se pudo conectar con el servidor. Inténtelo nuevamente."
      );
    } finally {
      setCargando(false);
    }
  });

  function lanzarConfetti() {
    const colores = [
      "#0077C8",
      "#1E8F4F",
      "#0ea5e9",
      "#FFB020",
      "#ec4899",
    ];

    const cantidad = 70;
    confettiContainer.innerHTML = "";

    for (let i = 0; i < cantidad; i += 1) {
      const pieza = document.createElement("span");

      pieza.classList.add("confetti-piece");
      pieza.style.left = `${Math.random() * 100}%`;
      pieza.style.backgroundColor =
        colores[Math.floor(Math.random() * colores.length)];
      pieza.style.animationDelay = `${Math.random() * 0.7}s`;
      pieza.style.transform =
        `rotate(${Math.random() * 360}deg)`;

      confettiContainer.appendChild(pieza);
    }

    window.setTimeout(() => {
      confettiContainer.innerHTML = "";
    }, 2500);
  }
});
