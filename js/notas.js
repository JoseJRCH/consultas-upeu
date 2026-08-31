document.addEventListener("DOMContentLoaded", () => {
  // Guard: solo corre en la página de Notas
  if (!document.getElementById("notas-root")) return;

  const dniInput = document.getElementById("dniInput");
  const buscarBtn = document.getElementById("buscarNotaBtn");
  const nuevaBusquedaBtn = document.getElementById("nuevaBusquedaBtn");
  const resultadoDiv = document.getElementById("resultadoNota");
  const mensajeError = document.getElementById("mensajeError");

  // ---- Utilidades
  const escapeHTML = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function setLoading(isLoading) {
    if (isLoading) {
      buscarBtn.disabled = true;
      buscarBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Buscando...';
    } else {
      buscarBtn.disabled = false;
      buscarBtn.innerHTML = '<i class="bi bi-search me-2"></i> Buscar';
    }
  }

  // ---- Índice por DNI (O(1))
  const notasIndex = new Map();

  // ---- Cargar CSV ; (semicolon) seguro
  fetch("../data/nota.csv", { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error("No se pudo cargar nota.csv");
      return r.text();
    })
    .then((textRaw) => {
      const text = textRaw.replace(/^\uFEFF/, "").trim(); // quita BOM
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) throw new Error("CSV vacío");

      const headers = lines[0].split(";").map((h) => h.trim().toLowerCase());
      if (
        !headers.includes("dni") ||
        !headers.includes("nombre") ||
        !headers.includes("nota")
      ) {
        console.warn("Cabeceras encontradas:", headers);
        throw new Error("El CSV debe tener: dni;nombre;nota");
      }

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(";").map((c) => c.trim());
        const obj = {};
        headers.forEach((h, k) => (obj[h] = cols[k] ?? ""));

        const dni = String(obj.dni || "").replace(/\D/g, "").padStart(8, "0");
        if (/^\d{8}$/.test(dni)) {
          notasIndex.set(dni, {
            dni,
            nombre: escapeHTML(obj.nombre),
            // admite "17,5"
            nota: Number(String(obj.nota).replace(",", ".")),
          });
        }
      }
    })
    .catch((err) => {
      console.error(err);
      mostrarError(
        "⚠️ No fue posible cargar la base de datos de notas. Intente más tarde."
      );
    });

  // ---- Interacciones
  buscarBtn.addEventListener("click", onBuscar);
  dniInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") onBuscar();
  });
  nuevaBusquedaBtn.addEventListener("click", resetUI);

  async function onBuscar() {
    const dni = (dniInput.value || "").trim();

    limpiarMensajes();
    resultadoDiv.classList.add("d-none");
    resultadoDiv.innerHTML = "";

    if (!/^\d{8}$/.test(dni)) {
      return mostrarError("Ingrese un DNI válido de 8 dígitos.");
    }

    setLoading(true);
    await sleep(250);

    const est = notasIndex.get(dni);
    setLoading(false);

    if (!est) {
      return mostrarError(
        "No se encontró ningún registro asociado al DNI ingresado. Verifique los datos o comuníquese con la Oficina de Admisión."
      );
    }

    renderResultado(est);
    nuevaBusquedaBtn.classList.remove("d-none");
    buscarBtn.disabled = true;
    dniInput.disabled = true;
  }

  function renderResultado(estudiante) {
    const { estado, badgeClass, progresoClass, mensajeMotivador } =
      clasificar(estudiante.nota);

    resultadoDiv.innerHTML = `
      <div class="col-lg-8 mx-auto">
        <div class="card border-0 shadow-sm overflow-hidden result-card">
          <div class="result-header p-4 text-white" style="background:linear-gradient(135deg,#0ea5e9,#6366f1);">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="small opacity-75">Examen Final de Simulacro</div>
                <h5 class="mb-0 fw-semibold">Estudiante: <span id="res-nombre"></span></h5>
              </div>
              <span class="badge ${badgeClass}" id="res-estado">${estado}</span>
            </div>
          </div>
          <div class="card-body p-4">
            <div class="text-center my-2">
              <div class="display-4 fw-bold text-dark" id="res-nota">0</div>
              <div class="text-muted">Escala 0–20</div>
            </div>
            <div class="progress mt-3" style="height: 10px;">
              <div class="progress-bar ${progresoClass}" id="res-progress" role="progressbar" style="width:0%"></div>
            </div>
            <div class="mt-3 text-center">
              <span class="text-secondary" id="res-mensaje">${mensajeMotivador}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    resultadoDiv.querySelector("#res-nombre").textContent =
      estudiante.nombre || "-";

    animarNota(estudiante.nota);

    const pct = Math.max(0, Math.min(100, (estudiante.nota / 20) * 100));
    requestAnimationFrame(() => {
      resultadoDiv.querySelector("#res-progress").style.width = pct + "%";
    });

    if (Number(estudiante.nota) >= 18) lanzarConfeti();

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

  // ---- Rangos nuevos (tu política)
  function clasificar(nota) {
    const n = Number(nota);
    if (isNaN(n)) {
      return {
        estado: "Sin registro",
        badgeClass: "bg-secondary",
        progresoClass: "bg-secondary",
        mensajeMotivador: "Aún no contamos con tu nota.",
      };
    }
    if (n >= 15) {
      return {
        estado: "Excelente",
        badgeClass: "bg-success",
        progresoClass: "bg-success",
        mensajeMotivador: "¡Excelente trabajo! Estás destacando 🚀",
      };
    }
    if (n >= 10.5) {
      return {
        estado: "Aprobado",
        badgeClass: "bg-primary",
        progresoClass: "bg-primary",
        mensajeMotivador: "¡Bien hecho! Has alcanzado la nota aprobatoria 👏",
      };
    }
    if (n >= 10.0) {
      return {
        estado: "En proceso",
        badgeClass: "bg-warning text-dark",
        progresoClass: "bg-warning",
        mensajeMotivador: "¡Muy cerca! Un empujón y lo logras 💪",
      };
    }
    if (n >= 7.5) {
      return {
        estado: "En proceso",
        badgeClass: "bg-warning text-dark",
        progresoClass: "bg-warning",
        mensajeMotivador: "Sigue avanzando, vas por buen camino 📘",
      };
    }
    if (n >= 7.0) {
      return {
        estado: "En proceso",
        badgeClass: "bg-warning text-dark",
        progresoClass: "bg-warning",
        mensajeMotivador: "Inicias refuerzo ligero, ¡tú puedes! ✍️",
      };
    }
    return {
      estado: "Refuerzo",
      badgeClass: "bg-danger",
      progresoClass: "bg-danger",
      mensajeMotivador: "Necesitas reforzar, con práctica vas a mejorar 📚",
    };
  }

  function lanzarConfeti() {
    if (window.confetti) {
      window.confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      return;
    }
    const s = document.createElement("script");
    s.src =
      "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
    s.onload = () =>
      window.confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
    document.head.appendChild(s);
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
