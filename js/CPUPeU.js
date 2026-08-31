// CPUPeU.js — CEPRE UPeU | Consulta de Notas (tabla + resumen, solo colores, sin caché)
document.addEventListener("DOMContentLoaded", () => {
  const dniInput         = document.getElementById("dniInput");
  const buscarBtn        = document.getElementById("buscarNotaBtn");
  const nuevaBusquedaBtn = document.getElementById("nuevaBusquedaBtn");
  const resultadoDiv     = document.getElementById("resultadoNota");
  const mensajeError     = document.getElementById("mensajeError");

  // Si no es la página de notas, no hacemos nada
  if (!dniInput || !buscarBtn || !resultadoDiv) return;

  // ---------- Utils ----------
  const escapeHTML = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (n) =>
    isNaN(n)
      ? "—"
      : (Math.round(Number(n) * 10) / 10).toString().replace(".", ",");

  function setLoading(isLoading) {
    buscarBtn.disabled = !!isLoading;
    buscarBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2"></span>Buscando...'
      : "Buscar Nota";
  }

  function limpiarMensajes() {
    mensajeError.textContent = "";
    mensajeError.classList.add("d-none");
  }

  function mostrarError(msg) {
    mensajeError.textContent = msg;
    mensajeError.classList.remove("d-none");
  }

  // ---------- Índice por DNI ----------
  const notasIndex = new Map();
  let csvCargado = false;

  const headerAlias = {
    e1: ["e1", "examen1", "ex1", "exam1", "ev1", "prueba1"],
    e2: ["e2", "examen2", "ex2", "exam2", "ev2", "prueba2"],
    e3: ["e3", "examen3", "ex3", "exam3", "ev3", "prueba3"],
    final: [
      "final",
      "examenfinal",
      "exfinal",
      "evfinal",
      "promfinal",
      "pf",
      "final_cepre",
    ],
  };

  const normalizeHeader = (h) => String(h || "").trim().toLowerCase();

  function pickHeader(headers, aliases) {
    const set = new Set(headers.map(normalizeHeader));
    for (const name of aliases) {
      if (set.has(normalizeHeader(name))) return normalizeHeader(name);
    }
    return null;
  }

  // ---------- Cargar CSV (anti-caché) ----------
  (async function loadCSV() {
    try {
      const res = await fetch(`../data/cpupeu.csv?_=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("No se pudo cargar cpupeu.csv");

      const textRaw = await res.text();
      const text = textRaw.replace(/^\uFEFF/, "").trim(); // quita BOM
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) throw new Error("CSV vacío");

      const headers = lines[0].split(";").map((h) => h.trim());
      const hLower = headers.map(normalizeHeader);

      if (!hLower.includes("dni") || !hLower.includes("nombre")) {
        console.warn("Cabeceras encontradas:", headers);
        throw new Error('El CSV debe incluir al menos: "dni;nombre"');
      }

      const hNota = hLower.includes("nota") ? "nota" : null;
      const hE1 = pickHeader(hLower, headerAlias.e1);
      const hE2 = pickHeader(hLower, headerAlias.e2);
      const hE3 = pickHeader(hLower, headerAlias.e3);
      const hFinal = pickHeader(hLower, headerAlias.final);

      const toNum = (v) => {
        const n = Number(String(v ?? "").replace(",", "."));
        return isNaN(n) ? NaN : n;
      };

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(";").map((c) => c.trim());
        const row = {};
        headers.forEach(
          (h, k) => (row[normalizeHeader(h)] = cols[k] ?? "")
        );

        const dni = String(row["dni"] || "")
          .replace(/\D/g, "")
          .padStart(8, "0");
        if (!/^\d{8}$/.test(dni)) continue;

        const obj = {
          dni,
          nombre: escapeHTML(row["nombre"]),
          nota: hNota ? toNum(row[hNota]) : NaN,
          historial: {},
        };

        if (hE1 && row[hE1] !== "")
          obj.historial["Examen 1"] = toNum(row[hE1]);
        if (hE2 && row[hE2] !== "")
          obj.historial["Examen 2"] = toNum(row[hE2]);
        if (hE3 && row[hE3] !== "")
          obj.historial["Examen 3"] = toNum(row[hE3]);
        if (hFinal && row[hFinal] !== "")
          obj.historial["Examen Final"] = toNum(row[hFinal]);

        notasIndex.set(dni, obj);
      }

      csvCargado = true;
    } catch (err) {
      console.error(err);
      mostrarError(
        "⚠️ No fue posible cargar la base de datos de notas. Intenta más tarde."
      );
    }
  })();

  // ---------- Eventos UI ----------
  buscarBtn.addEventListener("click", onBuscar);
  dniInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") onBuscar();
  });
  nuevaBusquedaBtn?.addEventListener("click", resetUI);

  async function onBuscar() {
    const dni = (dniInput.value || "").trim();
    limpiarMensajes();
    resultadoDiv.classList.add("d-none");
    resultadoDiv.innerHTML = "";

    if (!/^\d{8}$/.test(dni)) {
      return mostrarError("Ingrese un DNI válido de 8 dígitos.");
    }

    if (!csvCargado && notasIndex.size === 0) {
      // CSV aún cargando
      return mostrarError(
        "Estamos cargando la base de datos, espera unos segundos y vuelve a intentar."
      );
    }

    setLoading(true);
    await sleep(150);

    const est = notasIndex.get(dni);
    setLoading(false);

    if (!est) {
      return mostrarError(
        "No se encontró ningún registro con el DNI ingresado."
      );
    }

    renderResultado(est);
    nuevaBusquedaBtn?.classList.remove("d-none");
    buscarBtn.disabled = true;
    dniInput.disabled = true;
  }

  function latestExamOf(historial = {}, fallbackNota) {
    const order = ["Examen Final", "Examen 3", "Examen 2", "Examen 1"];
    for (const k of order) {
      if (
        Object.prototype.hasOwnProperty.call(historial, k) &&
        !isNaN(historial[k])
      ) {
        return { etiqueta: k, valor: Number(historial[k]) };
      }
    }
    if (!isNaN(fallbackNota)) {
      return { etiqueta: "Última nota", valor: Number(fallbackNota) };
    }
    return { etiqueta: "Sin registro", valor: NaN };
  }

  function renderResultado(est) {
    const ultimo = latestExamOf(est.historial, est.nota);
    const base = ultimo.valor;

    const {
      badgeClass,
      progresoClass,
      mensajeMotivador,
      dotClass,
    } = clasificar(base);

    // ---- Tabla historial ----
    const filas = [];
    const ordenTabla = [
      "Examen 1",
      "Examen 2",
      "Examen 3",
      "Examen Final",
    ];

    ordenTabla.forEach((etq) => {
      if (
        Object.prototype.hasOwnProperty.call(est.historial || {}, etq)
      ) {
        const v = Number(est.historial[etq]);
        const esUltima = etq === ultimo.etiqueta;
        const info = clasificar(v);
        filas.push(`
          <tr class="${esUltima ? "table-info" : ""}">
            <td class="text-start">
              ${etq}
              ${
                esUltima
                  ? '<span class="badge bg-info text-dark ms-1">Ultima nota.</span>'
                  : ""
              }
            </td>
            <td class="text-end"><strong>${fmt(v)}</strong></td>
            <td class="text-end">
              <span class="situacion-dot ${info.dotClass}"></span>
            </td>
          </tr>
        `);
      }
    });

    const tieneHistorial = filas.length > 0;

    // ---- Layout resultado ----
    resultadoDiv.innerHTML = `
      <div class="col-lg-9 mx-auto">
        <div class="card border-0 shadow-sm overflow-hidden">
          <!-- Header -->
          <div class="p-4 text-white" style="background:linear-gradient(135deg,#0ea5e9,#6366f1);">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <h5 class="mb-1 fw-semibold">
                  Estudiante: <span id="res-nombre"></span>
                </h5>
                <div class="small">
                <b>${ultimo.etiqueta}</b> Notas. 
                </div>
              </div>
              <span class="situacion-dot ${dotClass}" id="res-estado"></span>
            </div>
          </div>

          <!-- Body -->
          <div class="card-body p-4">
            <!-- Nota grande -->
            <div class="text-center my-2">
              <div class="display-4 fw-bold text-dark" id="res-nota">0</div>
              <div class="text-muted">Escala 0–20</div>
            </div>

            <!-- Barra -->
            <div class="progress mt-3" style="height:10px;">
              <div class="progress-bar ${progresoClass}" id="res-progress"
                   role="progressbar" style="width:0%"></div>
            </div>

            <div class="mt-3 text-center">
              <span class="text-secondary" id="res-mensaje">
                ${mensajeMotivador}
              </span>
            </div>

            <!-- Cuadro de notas -->
            <hr class="my-4">
            <h6 class="mb-3">Cuadro de notas</h6>
            <div class="table-responsive">
              <table class="table table-sm align-middle">
                <thead>
                  <tr>
                    <th>Evaluación</th>
                    <th class="text-end">Nota</th>
                    <th class="text-end">Situación</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    tieneHistorial
                      ? filas.join("")
                      : `
                      <tr>
                        <td colspan="3" class="text-center text-muted">
                          Aún no hay historial de exámenes.
                        </td>
                      </tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Nombre
    resultadoDiv.querySelector("#res-nombre").textContent =
      est.nombre || "-";

    // Animar nota
    animarNota(base);

    // Barra
    const pct = isNaN(base)
      ? 0
      : Math.max(0, Math.min(100, (base / 20) * 100));
    requestAnimationFrame(() => {
      resultadoDiv.querySelector("#res-progress").style.width =
        pct + "%";
    });

    // Confeti
    if (!isNaN(base) && base >= 18) lanzarConfeti();

    resultadoDiv.classList.remove("d-none");
  }

  function animarNota(valorFinal) {
    const el = resultadoDiv.querySelector("#res-nota");
    const dur = 800;
    const start = performance.now();
    const to = Math.max(0, Math.min(20, Number(valorFinal) || 0));

    function step(t) {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = (to * eased).toFixed(1).replace(".0", "");
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = String(to);
    }
    requestAnimationFrame(step);
  }

  // ---------- Clasificación solo por color ----------
  function clasificar(nota) {
    const n = Number(nota);

    if (isNaN(n)) {
      return {
        estado: "",
        badgeClass: "bg-secondary",
        progresoClass: "bg-secondary",
        dotClass: "sit-bajo",
        mensajeMotivador: "Aún no contamos con tu nota.",
      };
    }

    if (n >= 15) {
      return {
        estado: "",
        badgeClass: "bg-success",
        progresoClass: "bg-success",
        dotClass: "sit-alto",
        mensajeMotivador: "Excelente desempeño, sigue así.",
      };
    }

    if (n >= 13) {
      return {
        estado: "",
        badgeClass: "bg-info",
        progresoClass: "bg-info",
        dotClass: "sit-bueno",
        mensajeMotivador: "Buen progreso, mantén el ritmo.",
      };
    }

    if (n >= 10) {
      return {
        estado: "",
        badgeClass: "bg-warning text-dark",
        progresoClass: "bg-warning",
        dotClass: "sit-medio",
        mensajeMotivador: "Vas por buen camino, refuerza un poco más.",
      };
    }

    return {
      estado: "",
      badgeClass: "bg-danger",
      progresoClass: "bg-danger",
      dotClass: "sit-bajo",
      mensajeMotivador: "Necesitas reforzar tus conocimientos.",
    };
  }

  // ---------- Confeti ----------
  function lanzarConfeti() {
    if (window.confetti) {
      window.confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
      });
      return;
    }
    const s = document.createElement("script");
    s.src =
      "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
    s.onload = () =>
      window.confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
      });
    document.head.appendChild(s);
  }

  // ---------- Reset ----------
  function resetUI() {
    dniInput.value = "";
    dniInput.disabled = false;
    buscarBtn.disabled = false;
    setLoading(false);
    resultadoDiv.classList.add("d-none");
    resultadoDiv.innerHTML = "";
    nuevaBusquedaBtn?.classList.add("d-none");
    limpiarMensajes();
    dniInput.focus();
  }
});
