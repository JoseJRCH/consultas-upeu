// SIMULACRO — Consulta por DNI (CSV UTF-8)
// Ahora soporta 1, 2 o más notas por el mismo DNI
// Estado depende SOLO de "condicion": "Cumple" => "CUMPLE" ; "No Cumple" => "NO CUMPLE"

document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("simulacro-root")) return;

  const dniInput         = document.getElementById("dniInput");
  const buscarBtn        = document.getElementById("buscarNotaBtn");
  const nuevaBusquedaBtn = document.getElementById("nuevaBusquedaBtn");
  const resultadoDiv     = document.getElementById("resultadoNota");
  const mensajeError     = document.getElementById("mensajeError");

  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const setLoading = (b) => {
    if (b) {
      buscarBtn.disabled = true;
      buscarBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Buscando...';
    } else {
      buscarBtn.disabled = false;
      buscarBtn.innerHTML = '<i class="bi bi-search me-2"></i> Buscar';
    }
  };

  const normUpper = (s) => String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

  // Índice por DNI: ahora cada DNI guarda varios registros
  const idx = new Map();

const CSV_PATH = `../data/simulacro.csv?v=${Date.now()}`;

  fetch(CSV_PATH, { cache: "no-store" })
    .then(r => {
      if (!r.ok) throw new Error("No se pudo cargar simulacro.csv");
      return r.text();
    })
    .then(text => {
      const rows = parseCSV(text, { header: true, delimiter: ";" });
      buildIndex(rows);
    })
    .catch(err => {
      console.error(err);
      mostrarError("⚠️ No fue posible cargar la base de datos del simulacro. Intente más tarde.");
    });

  function parseCSV(raw, { header = true, delimiter = ";" } = {}) {
    const text = String(raw || "")
      .replace(/^\uFEFF/, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n");

    const rows = [];
    let i = 0, field = "", row = [], inQuotes = false;

    function pushField() {
      row.push(field);
      field = "";
    }

    function pushRow() {
      rows.push(row);
      row = [];
    }

    while (i < text.length) {
      const ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          const peek = text[i + 1];
          if (peek === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          continue;
        }

        field += ch;
        i++;
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
        i++;
        continue;
      }

      if (ch === delimiter) {
        pushField();
        i++;
        continue;
      }

      if (ch === "\n") {
        pushField();
        pushRow();
        i++;
        continue;
      }

      field += ch;
      i++;
    }

    if (field.length > 0 || row.length > 0) {
      pushField();
      pushRow();
    }

    while (rows.length && rows[rows.length - 1].every(x => x === "")) {
      rows.pop();
    }

    if (!header) return rows;

    const headers = (rows.shift() || []).map(h => h.trim());

    return rows.map(cols => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = (cols[idx] ?? "").trim();
      });
      return obj;
    });
  }

function buildIndex(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    mostrarError("⚠️ No hay registros en el archivo.");
    return;
  }

  const k = (optList) => {
    const probe = Object.keys(rows[0] || {});
    const found = probe.find(h => optList.map(normUpper).includes(normUpper(h)));
    return found || optList[0];
  };

  const K_DNI       = k(["dni", "DNI"]);
  const K_NOMBRE    = k(["nombre", "estudiante", "apellidos y nombres"]);
  const K_NOTA      = k(["nota", "puntaje"]);
  const K_CARRERA   = k(["carrera", "programa"]);
  const K_FILIAL    = k(["filial", "sede"]);
  const K_MODALIDAD = k(["modalidad", "examen", "categoria"]);
  const K_COND      = k(["condicion", "condición", "resultado"]);

  idx.clear();

  rows.forEach((r, i) => {
    const dni = String(r[K_DNI] || "")
      .replace(/\D/g, "")
      .padStart(8, "0");

    if (!/^\d{8}$/.test(dni)) return;

    const notaNum = Number(String(r[K_NOTA] ?? "").replace(",", "."));

    const registro = {
      dni,
      nombre      : String(r[K_NOMBRE] ?? "").trim(),
      carrera     : String(r[K_CARRERA] ?? "").trim(),
      filial      : String(r[K_FILIAL] ?? "").trim(),
      modalidad   : String(r[K_MODALIDAD] ?? "").trim(),
      condicionRaw: String(r[K_COND] ?? "").trim(),
      nota        : isNaN(notaNum) ? null : notaNum
    };

    if (!idx.has(dni)) {
      idx.set(dni, []);
    }

    idx.get(dni).push(registro);
  });

  console.log("CSV cargado:", rows.length, "filas");
  console.log("Registros por DNI:", idx);
  console.log("DNI 61635172:", idx.get("61635172"));
}

  buscarBtn.addEventListener("click", onBuscar);
  nuevaBusquedaBtn.addEventListener("click", resetUI);
  dniInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") onBuscar();
  });

  async function onBuscar() {
   const dni = String(dniInput.value || "")
  .replace(/\D/g, "")
  .padStart(8, "0");

    limpiarMensajes();
    resultadoDiv.classList.add("d-none");
    resultadoDiv.innerHTML = "";

    if (!/^\d{8}$/.test(dni)) {
      return mostrarError("Ingrese un DNI válido de 8 dígitos.");
    }

    setLoading(true);
    await sleep(200);

    const registros = idx.get(dni);

    setLoading(false);

    if (!registros || !registros.length) {
      return mostrarError("No se encontró registro para el DNI ingresado. Verifique o contacte a Admisión.");
    }

    render(registros);

    nuevaBusquedaBtn.classList.remove("d-none");
    buscarBtn.disabled = true;
    dniInput.disabled = true;
  }

function evaluarCondicion(est) {
  const cond = normUpper(est.condicionRaw);

  if (
    cond === "CUMPLE" ||
    cond === "APROBATORIO" ||
    cond === "APROBADO" ||
    cond.includes("APROB")
  ) {
    return {
      label: "CUMPLE",
      badge: "bg-success",
      msg: "Condición: Cumple"
    };
  }

  if (
    cond === "NO CUMPLE" ||
    cond === "DESAPROBATORIO" ||
    cond === "DESAPROBADO" ||
    cond.includes("DESAPROB") ||
    cond.includes("NO APROB")
  ) {
    return {
      label: "NO CUMPLE",
      badge: "bg-danger",
      msg: "Condición: No cumple"
    };
  }

  return {
    label: "EN PROCESO",
    badge: "bg-primary",
    msg: "Condición: En proceso"
  };
}

  function render(registros) {
    const estudiante = registros[0];
    const total = registros.length;

    const cardsNotas = registros.map((est, index) => {
      const ev = evaluarCondicion(est);
      const notaTexto = est.nota === null ? "—" : String(est.nota);
      const pct = est.nota === null
        ? 0
        : Math.max(0, Math.min(100, (Number(est.nota) / 20) * 100));

      return `
        <div class="col-12 ${total > 1 ? "col-md-6" : ""}">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body p-4">
              <div class="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <div class="small text-muted">Resultado ${index + 1}</div>
                  <h6 class="fw-bold mb-0">${esc(est.modalidad) || "Simulacro"}</h6>
                </div>
                <span class="badge ${ev.badge}">${ev.label}</span>
              </div>

              <ul class="list-group list-group-flush mb-3">
                <li class="list-group-item px-0">
                  <strong>Carrera:</strong>
                  <span>${esc(est.carrera) || "-"}</span>
                </li>
                <li class="list-group-item px-0">
                  <strong>Filial:</strong>
                  <span>${esc(est.filial) || "-"}</span>
                </li>
                <li class="list-group-item px-0">
                  <strong>Modalidad:</strong>
                  <span>${esc(est.modalidad) || "-"}</span>
                </li>
                <li class="list-group-item px-0">
                  <strong>Condición:</strong>
                  <span>${esc(est.condicionRaw) || "-"}</span>
                </li>
              </ul>

              <div class="text-center my-3">
                <div class="display-5 fw-bold text-dark nota-animada" data-nota="${esc(notaTexto)}">
                  —
                </div>
                <div class="text-muted">Nota (0–20)</div>
              </div>

              <div class="progress mt-2" style="height:10px;">
                <div class="progress-bar ${ev.badge} barra-nota" role="progressbar" style="width:0%" data-pct="${pct}"></div>
              </div>

              <div class="mt-3 text-center">
                <span class="text-secondary">${esc(ev.msg)}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join("");

    resultadoDiv.innerHTML = `
      <div class="col-lg-10 mx-auto">
        <div class="card border-0 shadow-sm overflow-hidden result-card mb-4">
          <div class="p-4 text-white" style="background:linear-gradient(135deg,#0ea5e9,#6366f1);">
            <div class="d-flex justify-content-between align-items-start gap-3">
              <div>
                <div class="small opacity-75">Consulta de notas del simulacro</div>
                <h5 class="mb-0 fw-semibold">Estudiante: ${esc(estudiante.nombre) || "-"}</h5>
                <div class="small opacity-75 mt-1">DNI: ${esc(estudiante.dni)}</div>
              </div>
              <span class="badge bg-light text-dark">
                ${total} ${total === 1 ? "nota encontrada" : "notas encontradas"}
              </span>
            </div>
          </div>
        </div>

        <div class="row g-3">
          ${cardsNotas}
        </div>
      </div>
    `;

    resultadoDiv.classList.remove("d-none");

    resultadoDiv.querySelectorAll(".nota-animada").forEach(el => {
      const val = el.dataset.nota;

      if (val === "—") {
        el.textContent = "—";
        return;
      }

      animarNota(el, Number(val));
    });

    resultadoDiv.querySelectorAll(".barra-nota").forEach(el => {
      const pct = Number(el.dataset.pct || 0);
      requestAnimationFrame(() => {
        el.style.width = pct + "%";
      });
    });
  }

  function animarNota(el, valFinal) {
    const to = Math.max(0, Math.min(20, Number(valFinal) || 0));
    const dur = 800;
    const start = performance.now();

    function step(t) {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * eased).toFixed(1).replace(".0", "");

      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(to);
      }
    }

    requestAnimationFrame(step);
  }

  function resetUI() {
    dniInput.value = "";
    dniInput.disabled = false;
    buscarBtn.disabled = false;

    resultadoDiv.classList.add("d-none");
    resultadoDiv.innerHTML = "";

    nuevaBusquedaBtn.classList.add("d-none");
    limpiarMensajes();
    dniInput.focus();
  }

  function limpiarMensajes() {
    mensajeError.textContent = "";
    mensajeError.classList.add("d-none");
  }

  function mostrarError(msg) {
    mensajeError.textContent = msg;
    mensajeError.classList.remove("d-none");
  }
});