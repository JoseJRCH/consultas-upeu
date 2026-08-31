(() => {
  "use strict";

  const CONFIG = Object.freeze({
    apiUrl: "/page/lugarexamen/consultar_examen.php",
    whatsappDisplay: "991 126 082",
    whatsappNumber: "51991126082",
    requestTimeoutMs: 12000,
    minSearchIntervalMs: 700,
    assetVersion: "20260718-01",

    locations: {
      PABELLON_A: {
        src: "/img/mapas/pabellon-a.webp",
        title: "Pabellón A",
        displayPlace: "Pabellón A",
        alt: "Imagen referencial para ubicar el Pabellón A"
      },
      PABELLON_E: {
        src: "/img/mapas/pabellon-e.webp",
        title: "Pabellón E",
        displayPlace: "Pabellón E",
        alt: "Imagen referencial para ubicar el Pabellón E"
      },
      CENTRO_SIMULACION: {
        src: "/img/mapas/centro-simulacion.webp",
        title: "Centro de Simulación",
        displayPlace: "Centro de Simulación",
        alt: "Imagen referencial para ubicar el Centro de Simulación"
      },
      ISTAT: {
        src: "/img/mapas/laboratorio-istat.webp",
        title: "Laboratorio ISTAT – Pabellón F",
        displayPlace: "Pabellón F",
        alt: "Imagen referencial para ubicar el Laboratorio ISTAT en el Pabellón F"
      }
    }
  });

  const state = {
    lastSearchAt: 0,
    activeController: null
  };

  const dom = {};

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    dom.form = document.getElementById("consultaForm");
    dom.dniInput = document.getElementById("dniInput");
    dom.websiteInput = document.getElementById("website");
    dom.buscarBtn = document.getElementById("buscarBtn");
    dom.nuevaBusquedaBtn = document.getElementById("nuevaBusquedaBtn");
    dom.resultado = document.getElementById("resultado");
    dom.mapaModalElement = document.getElementById("mapaModal");
    dom.mapaModalTitle = document.getElementById("mapaModalTitle");
    dom.mapaModalImg = document.getElementById("mapaModalImg");

    if (
      !dom.form ||
      !dom.dniInput ||
      !dom.buscarBtn ||
      !dom.nuevaBusquedaBtn ||
      !dom.resultado
    ) {
      console.error("Faltan elementos obligatorios en el HTML.");
      return;
    }

    dom.form.addEventListener("submit", (event) => {
      event.preventDefault();
      buscar();
    });

    dom.nuevaBusquedaBtn.addEventListener("click", reset);

    dom.dniInput.addEventListener("input", () => {
      dom.dniInput.value = dom.dniInput.value
        .replace(/\D/g, "")
        .slice(0, 8);

      dom.dniInput.setCustomValidity("");
    });
  }

  function norm(value) {
    return String(value ?? "")
      .replace(/\u00A0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function upper(value) {
    return norm(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
  }

  function normalizarDni(value) {
    let dni = String(value ?? "").replace(/\D/g, "");

    if (dni.length === 7) {
      dni = `0${dni}`;
    }

    return dni;
  }

  function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== "") {
      element.textContent = text;
    }

    return element;
  }

  function clearElement(element) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  function setLoading(isLoading) {
    dom.buscarBtn.disabled = isLoading;
    clearElement(dom.buscarBtn);

    if (isLoading) {
      const spinner = createElement(
        "span",
        "spinner-border spinner-border-sm me-2"
      );
      spinner.setAttribute("aria-hidden", "true");

      dom.buscarBtn.append(
        spinner,
        document.createTextNode("Consultando...")
      );

      return;
    }

    const icon = createElement("i", "bi bi-search me-2");
    icon.setAttribute("aria-hidden", "true");

    dom.buscarBtn.append(
      icon,
      document.createTextNode("Buscar")
    );
  }

  function mostrarMensaje(title, message, type = "warning") {
    clearElement(dom.resultado);

    const alert = createElement(
      "div",
      `alert alert-${type} text-center shadow-sm`
    );
    alert.setAttribute("role", "alert");

    alert.append(
      createElement("h5", "mb-2", title),
      createElement("div", "small", message)
    );

    dom.resultado.append(alert);
    dom.resultado.classList.remove("d-none");
    dom.nuevaBusquedaBtn.classList.remove("d-none");
  }

  function mostrarDniNoEncontrado() {
    clearElement(dom.resultado);

    const alert = createElement(
      "div",
      "alert alert-warning text-center shadow-sm"
    );
    alert.setAttribute("role", "alert");

    alert.append(
      createElement("h5", "mb-2", "📌 DNI no encontrado"),
      createElement(
        "p",
        "small mb-2",
        "Esta consulta es válida únicamente para postulantes programados en el examen."
      ),
      createElement(
        "p",
        "small mb-0",
        "Si considera que debería aparecer, comuníquese con Admisión enviando su número de DNI."
      )
    );

    const link = createElement(
      "a",
      "btn btn-success btn-sm mt-3",
      `WhatsApp ${CONFIG.whatsappDisplay}`
    );

    link.href =
      `https://wa.me/${CONFIG.whatsappNumber}` +
      `?text=${encodeURIComponent(
        "Hola, no encuentro mi programación de examen. Mi DNI es: "
      )}`;

    link.target = "_blank";
    link.rel = "noopener noreferrer";

    alert.append(link);
    dom.resultado.append(alert);
    dom.resultado.classList.remove("d-none");
    dom.nuevaBusquedaBtn.classList.remove("d-none");
  }

  function turnoScore(turno) {
    const value = upper(turno);

    if (/^(PRIMER|PRIMERO|TURNO 1|1)$/.test(value)) return 1;
    if (/^(SEGUNDO|TURNO 2|2)$/.test(value)) return 2;
    if (/^(TERCER|TERCERO|TURNO 3|3)$/.test(value)) return 3;

    return 99;
  }

  function ordenarRegistros(rows) {
    return [...rows].sort((a, b) => {
      const turnoDiff = turnoScore(a.turno) - turnoScore(b.turno);

      if (turnoDiff !== 0) {
        return turnoDiff;
      }

      const carreraDiff = upper(a.carrera).localeCompare(
        upper(b.carrera),
        "es"
      );

      if (carreraDiff !== 0) {
        return carreraDiff;
      }

      return upper(a.nombre).localeCompare(
        upper(b.nombre),
        "es"
      );
    });
  }

  function appendAssetVersion(path) {
    const separator = path.includes("?") ? "&" : "?";

    return `${path}${separator}v=${encodeURIComponent(
      CONFIG.assetVersion
    )}`;
  }

  function isSafeLocalImagePath(path) {
    const value = norm(path);

    if (!value) {
      return false;
    }

    return /^\/img\/[a-z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(
      value
    );
  }

  function normalizeLocationValue(value) {
    return upper(value)
      .replace(/[._°º-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchesPavilion(value, letter) {
    const normalized = normalizeLocationValue(value);

    return new RegExp(
      `^(?:PABELLON\\s+${letter}|PAB\\s*${letter})$`
    ).test(normalized);
  }

  function containsPavilion(value, letter) {
    const normalized = normalizeLocationValue(value);

    return new RegExp(
      `\\b(?:PABELLON\\s+${letter}|PAB\\s*${letter})\\b`
    ).test(normalized);
  }

  function isNumericLabFromPavilionA(value) {
    const normalized = normalizeLocationValue(value);

    return /\bLAB(?:ORATORIO)?\s*(?:N\s*)?(?:0?[1-9]|1[01])\b/.test(
      normalized
    );
  }

  function resolveExamLocation(row) {
    const customImage = norm(row.imagen_referencia);

    const pavilionField = normalizeLocationValue(
      row.pabellon
    );
    const placeField = normalizeLocationValue(
      row.lugar
    );
    const roomField = normalizeLocationValue(
      row.aula
    );

    const combined = [
      roomField,
      pavilionField,
      placeField
    ].join(" ");

    let locationKey = null;

    /*
     * 1. Los ambientes específicos tienen prioridad.
     */
    if (
      /\bISTAT\b/.test(roomField) ||
      /\bISTAT\b/.test(combined)
    ) {
      locationKey = "ISTAT";
    } else if (
      /\bCENTRO\s+DE\s+SIMULACION\b/.test(combined) ||
      /\bCENTRO\s+SIMULACION\b/.test(combined) ||
      /\bCAPSI\b/.test(combined)
    ) {
      locationKey = "CENTRO_SIMULACION";
    }

    /*
     * 2. La columna pabellon es la fuente principal.
     */
    if (!locationKey) {
      if (matchesPavilion(pavilionField, "A")) {
        locationKey = "PABELLON_A";
      } else if (matchesPavilion(pavilionField, "E")) {
        locationKey = "PABELLON_E";
      } else if (matchesPavilion(pavilionField, "F")) {
        locationKey = "ISTAT";
      }
    }

    /*
     * 3. Si pabellon está vacío, se revisa lugar.
     */
    if (!locationKey) {
      if (containsPavilion(placeField, "A")) {
        locationKey = "PABELLON_A";
      } else if (containsPavilion(placeField, "E")) {
        locationKey = "PABELLON_E";
      } else if (containsPavilion(placeField, "F")) {
        locationKey = "ISTAT";
      }
    }

    /*
     * 4. Último respaldo según el nombre del laboratorio.
     */
    if (!locationKey) {
      if (
        /\bIOT\b/.test(roomField) ||
        /\bFCE\b/.test(roomField)
      ) {
        locationKey = "PABELLON_E";
      } else if (isNumericLabFromPavilionA(roomField)) {
        locationKey = "PABELLON_A";
      }
    }

    const location = locationKey
      ? CONFIG.locations[locationKey]
      : null;

    const displayPlace =
      location?.displayPlace ||
      norm(row.pabellon) ||
      norm(row.lugar) ||
      "Por confirmar";

    if (isSafeLocalImagePath(customImage)) {
      return {
        displayPlace,
        image: {
          src: appendAssetVersion(customImage),
          title:
            location?.title ||
            norm(row.pabellon) ||
            "Ubicación referencial",
          alt:
            location?.alt ||
            "Imagen referencial para ubicar el lugar del examen"
        }
      };
    }

    if (!location) {
      return {
        displayPlace,
        image: null
      };
    }

    return {
      displayPlace,
      image: {
        src: appendAssetVersion(location.src),
        title: location.title,
        alt: location.alt
      }
    };
  }

  function createDetailItem(iconClass, label, value) {
    const item = createElement("div", "exam-detail-item");

    const labelNode = createElement(
      "div",
      "exam-detail-label"
    );

    const icon = createElement(
      "i",
      iconClass
    );
    icon.setAttribute("aria-hidden", "true");

    labelNode.append(
      icon,
      document.createTextNode(label)
    );

    const valueNode = createElement(
      "div",
      "exam-detail-value",
      norm(value) || "Por confirmar"
    );

    item.append(labelNode, valueNode);

    return item;
  }

  function createGuidanceCard(iconClass, title, items) {
    const card = createElement(
      "div",
      "exam-guidance-card"
    );

    const head = createElement(
      "div",
      "exam-guidance-head"
    );

    const iconBox = createElement(
      "span",
      "exam-guidance-icon"
    );

    const icon = createElement(
      "i",
      iconClass
    );
    icon.setAttribute("aria-hidden", "true");

    iconBox.append(icon);

    head.append(
      iconBox,
      createElement(
        "h5",
        "exam-guidance-title",
        title
      )
    );

    const list = createElement(
      "ul",
      "exam-guidance-list"
    );

    items.forEach((text) => {
      list.append(createElement("li", "", text));
    });

    card.append(head, list);

    return card;
  }

  function renderCard(row) {
    const nombre = norm(row.nombre) || "Postulante";
    const carrera =
      norm(row.carrera) || "Carrera no registrada";
    const turno =
      norm(row.turno) || "No especificado";

    const examLocation = resolveExamLocation(row);
    const pavilionImage = examLocation.image;

    const card = createElement(
      "article",
      "exam-result-card mb-3"
    );

    /*
     * Encabezado principal
     */
    const header = createElement(
      "header",
      "exam-result-header"
    );

    const statusRow = createElement(
      "div",
      "exam-status-row"
    );

    const status = createElement(
      "span",
      "exam-status"
    );

    status.append(
      createElement(
        "span",
        "exam-status-dot"
      ),
      document.createTextNode("Programación confirmada")
    );

    statusRow.append(
      status,
      createElement(
        "span",
        "exam-type-badge",
        "EXAMEN GENERAL"
      )
    );

    const kicker = createElement(
      "p",
      "exam-header-kicker",
      "Datos del postulante"
    );

    const name = createElement(
      "h3",
      "exam-student-name",
      nombre
    );

    const career = createElement(
      "p",
      "exam-career",
      carrera
    );

    const meta = createElement(
      "div",
      "exam-header-meta"
    );

    const turnChip = createElement(
      "span",
      "exam-meta-chip"
    );

    const turnIcon = createElement(
      "i",
      "bi bi-clock"
    );
    turnIcon.setAttribute("aria-hidden", "true");

    turnChip.append(
      turnIcon,
      document.createTextNode(`Turno ${turno}`)
    );

    const placeChip = createElement(
      "span",
      "exam-meta-chip"
    );

    const placeIcon = createElement(
      "i",
      "bi bi-geo-alt"
    );
    placeIcon.setAttribute("aria-hidden", "true");

    placeChip.append(
      placeIcon,
      document.createTextNode(examLocation.displayPlace)
    );

    meta.append(turnChip, placeChip);

    header.append(
      statusRow,
      kicker,
      name,
      career,
      meta
    );

    /*
     * Cuerpo correlativo
     */
    const body = createElement(
      "div",
      "exam-result-body"
    );

    const flow = createElement(
      "div",
      "exam-flow"
    );

    /*
     * Paso 1: datos de evaluación
     */
    const detailsStep = createElement(
      "section",
      "exam-step"
    );

    const detailsMarker = createElement(
      "div",
      "exam-step-marker",
      "1"
    );

    const detailsContent = createElement(
      "div",
      "exam-step-content"
    );

    const detailsHead = createElement(
      "div",
      "exam-section-head"
    );

    const detailsHeading = createElement("div");

    detailsHeading.append(
      createElement(
        "p",
        "exam-section-kicker",
        "Paso 1"
      ),
      createElement(
        "h4",
        "exam-section-title",
        "Revisa los datos de tu evaluación"
      ),
      createElement(
        "p",
        "exam-section-text",
        "Verifica el ambiente, la fecha y el horario asignados."
      )
    );

    detailsHead.append(detailsHeading);

    const detailsGrid = createElement(
      "div",
      "exam-details-grid"
    );

    detailsGrid.append(
      createDetailItem(
        "bi bi-building",
        "Lugar",
        examLocation.displayPlace
      ),
      createDetailItem(
        "bi bi-door-open",
        "Aula o laboratorio",
        row.aula
      ),
      createDetailItem(
        "bi bi-calendar-event",
        "Fecha",
        row.fecha
      ),
      createDetailItem(
        "bi bi-clock-history",
        "Hora",
        row.hora
      )
    );

    detailsContent.append(
      detailsHead,
      detailsGrid
    );

    detailsStep.append(
      detailsMarker,
      detailsContent
    );

    flow.append(detailsStep);

    /*
     * Paso 2: ubicación
     */
    if (pavilionImage) {
      const locationStep = createElement(
        "section",
        "exam-step"
      );

      const locationMarker = createElement(
        "div",
        "exam-step-marker",
        "2"
      );

      const locationContent = createElement(
        "div",
        "exam-step-content"
      );

      const locationHead = createElement(
        "div",
        "exam-section-head"
      );

      const locationHeading = createElement("div");

      locationHeading.append(
        createElement(
          "p",
          "exam-section-kicker",
          "Paso 2"
        ),
        createElement(
          "h4",
          "exam-section-title",
          "Ubica tu pabellón"
        ),
        createElement(
          "p",
          "exam-section-text",
          "Usa esta imagen como referencia para llegar al ambiente asignado."
        )
      );

      locationHead.append(locationHeading);

      const locationSummary = createElement(
        "div",
        "exam-location-summary"
      );

      const locationIcon = createElement(
        "span",
        "exam-location-icon"
      );

      const pinIcon = createElement(
        "i",
        "bi bi-geo-alt-fill"
      );
      pinIcon.setAttribute("aria-hidden", "true");

      locationIcon.append(pinIcon);

      const locationText = createElement("div");

      locationText.append(
        createElement(
          "p",
          "exam-location-name",
          pavilionImage.title
        ),
        createElement(
          "p",
          "exam-location-help",
          "Imagen referencial de ingreso y ubicación."
        )
      );

      locationSummary.append(
        locationIcon,
        locationText
      );

      const image = document.createElement("img");

      image.src = pavilionImage.src;
      image.alt = pavilionImage.alt;
      image.className = "mapa-referencia-img";
      image.loading = "lazy";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";

      image.addEventListener("error", () => {
        locationStep.remove();
      });

      const action = createElement(
        "div",
        "map-action"
      );

      const button = createElement(
        "button",
        "btn btn-outline-primary btn-sm"
      );

      button.type = "button";

      const zoomIcon = createElement(
        "i",
        "bi bi-arrows-fullscreen"
      );
      zoomIcon.setAttribute("aria-hidden", "true");

      button.append(
        zoomIcon,
        document.createTextNode("Ampliar imagen")
      );

      button.addEventListener("click", () => {
        openMapModal(pavilionImage);
      });

      action.append(button);

      locationContent.append(
        locationHead,
        locationSummary,
        image,
        action
      );

      locationStep.append(
        locationMarker,
        locationContent
      );

      flow.append(locationStep);
    }

    /*
     * Paso 3: indicaciones
     */
    const instructionsStep = createElement(
      "section",
      "exam-step"
    );

    const instructionsMarker = createElement(
      "div",
      "exam-step-marker",
      pavilionImage ? "3" : "2"
    );

    const instructionsContent = createElement(
      "div",
      "exam-step-content"
    );

    const instructionsHead = createElement(
      "div",
      "exam-section-head"
    );

    const instructionsHeading = createElement("div");

    instructionsHeading.append(
      createElement(
        "p",
        "exam-section-kicker",
        pavilionImage ? "Paso 3" : "Paso 2"
      ),
      createElement(
        "h4",
        "exam-section-title",
        "Indicaciones para el día del examen"
      ),
      createElement(
        "p",
        "exam-section-text",
        "Revisa este checklist antes de dirigirte al campus."
      )
    );

    instructionsHead.append(instructionsHeading);

    const guidanceGrid = createElement(
      "div",
      "exam-guidance-grid"
    );

    guidanceGrid.append(
      createGuidanceCard(
        "bi bi-person-badge",
        "Documentos y materiales",
        [
          "Presenta tu DNI físico y vigente.",
          "Lleva lápiz, borrador y tajador.",
          "Verifica previamente tu lugar y laboratorio."
        ]
      ),
      createGuidanceCard(
        "bi bi-alarm",
        "Ingreso y puntualidad",
        [
          "Llega 30 minutos antes del horario programado.",
          "Dirígete directamente al pabellón asignado.",
          "Sigue las indicaciones del personal de Admisión."
        ]
      ),
      createGuidanceCard(
        "bi bi-journal-check",
        "Durante la evaluación",
        [
          "Mantén el orden y el silencio en todo momento.",
          "Lee cuidadosamente cada pregunta antes de responder.",
          "Administra tu tiempo y sigue las indicaciones del aplicador."
        ]
      )
    );

    const prohibited = createElement(
      "div",
      "exam-prohibited"
    );

    const prohibitedHead = createElement(
      "div",
      "exam-prohibited-head"
    );

    const prohibitedIcon = createElement(
      "i",
      "bi bi-slash-circle"
    );
    prohibitedIcon.setAttribute("aria-hidden", "true");

    prohibitedHead.append(
      prohibitedIcon,
      document.createTextNode("Objetos no permitidos")
    );

    prohibited.append(
      prohibitedHead,
      createElement(
        "p",
        "exam-prohibited-text",
        "No se permitirá el ingreso con celulares, relojes inteligentes, audífonos, mochilas, carteras grandes, gorros, capuchas, alimentos ni bebidas."
      )
    );

    const confirmation = createElement(
      "div",
      "exam-confirmation-strip"
    );

    const checkIcon = createElement(
      "i",
      "bi bi-check-circle-fill"
    );
    checkIcon.setAttribute("aria-hidden", "true");

    confirmation.append(
      checkIcon,
      createElement(
        "span",
        "",
        "Antes de cerrar la consulta, confirma que tu turno, pabellón, laboratorio, fecha y hora sean correctos."
      )
    );

    instructionsContent.append(
      instructionsHead,
      guidanceGrid,
      prohibited,
      confirmation
    );

    instructionsStep.append(
      instructionsMarker,
      instructionsContent
    );

    flow.append(instructionsStep);

    body.append(flow);
    card.append(header, body);

    return card;
  }

  function openMapModal(image) {
    if (
      dom.mapaModalElement &&
      dom.mapaModalTitle &&
      dom.mapaModalImg &&
      window.bootstrap &&
      window.bootstrap.Modal
    ) {
      dom.mapaModalTitle.textContent = image.title;
      dom.mapaModalImg.src = image.src;
      dom.mapaModalImg.alt = image.alt;

      const ModalClass = window.bootstrap.Modal;
      let modalInstance = null;

      /*
       * Compatibilidad con diferentes versiones de Bootstrap 5.
       *
       * Bootstrap 5.0 no incluye getOrCreateInstance().
       * Bootstrap más reciente sí puede incluirlo.
       */
      if (typeof ModalClass.getOrCreateInstance === "function") {
        modalInstance = ModalClass.getOrCreateInstance(
          dom.mapaModalElement
        );
      } else if (typeof ModalClass.getInstance === "function") {
        modalInstance =
          ModalClass.getInstance(dom.mapaModalElement) ||
          new ModalClass(dom.mapaModalElement);
      } else {
        modalInstance = new ModalClass(
          dom.mapaModalElement
        );
      }

      modalInstance.show();
      return;
    }

    /*
     * Respaldo: si Bootstrap no se cargó, abre la imagen
     * en una pestaña nueva.
     */
    window.open(
      image.src,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function buscar() {
    const now = Date.now();

    if (
      now - state.lastSearchAt
      < CONFIG.minSearchIntervalMs
    ) {
      return;
    }

    state.lastSearchAt = now;

    const dni = normalizarDni(dom.dniInput.value);

    if (!/^\d{8}$/.test(dni)) {
      dom.dniInput.setCustomValidity(
        "Ingrese un DNI válido de 8 dígitos."
      );

      dom.dniInput.reportValidity();

      mostrarMensaje(
        "DNI inválido",
        "Ingrese un DNI válido de 8 dígitos.",
        "danger"
      );

      return;
    }

    dom.dniInput.setCustomValidity("");

    if (state.activeController) {
      state.activeController.abort();
    }

    const controller = new AbortController();
    state.activeController = controller;

    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CONFIG.requestTimeoutMs
    );

    setLoading(true);

    try {
      const response = await fetch(CONFIG.apiUrl, {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        redirect: "error",
        signal: controller.signal,

        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest"
        },

        body: JSON.stringify({
          dni,
          website: dom.websiteInput?.value || ""
        })
      });

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          "El servidor devolvió una respuesta inválida."
        );
      }

      const data = await response.json();

      if (!response.ok || data.ok !== true) {
        if (response.status === 429) {
          mostrarMensaje(
            "Demasiadas consultas",
            data.message ||
              "Espere unos minutos y vuelva a intentarlo.",
            "warning"
          );

          return;
        }

        throw new Error(
          data.message ||
            "No fue posible realizar la consulta."
        );
      }

      if (!data.found || !Array.isArray(data.records)) {
        mostrarDniNoEncontrado();
        return;
      }

      const rows = ordenarRegistros(data.records);

      clearElement(dom.resultado);

      const wrapper = createElement(
        "div",
        "resultados-wrap"
      );

      if (rows.length > 1) {
        const notice = createElement(
          "div",
          "alert-ordenado text-center mb-3"
        );

        notice.append(
          createElement(
            "strong",
            "d-block",
            `Se encontraron ${rows.length} registros para este DNI.`
          ),
          createElement(
            "div",
            "small",
            "Los resultados están ordenados por turno y carrera."
          )
        );

        wrapper.append(notice);
      }

      rows.forEach((row) => {
        wrapper.append(renderCard(row));
      });

      dom.resultado.append(wrapper);
      dom.resultado.classList.remove("d-none");
      dom.nuevaBusquedaBtn.classList.remove("d-none");

      dom.resultado.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    } catch (error) {
      if (error.name === "AbortError") {
        mostrarMensaje(
          "La consulta tardó demasiado",
          "Verifique su conexión e intente nuevamente.",
          "warning"
        );
      } else {
        console.error(
          "Error consultando examen:",
          error
        );

        mostrarMensaje(
          "No se pudo realizar la consulta",
          error.message ||
            "Actualice la página e intente nuevamente.",
          "danger"
        );
      }
    } finally {
      window.clearTimeout(timeoutId);

      if (state.activeController === controller) {
        state.activeController = null;
      }

      setLoading(false);
    }
  }

  function reset() {
    if (state.activeController) {
      state.activeController.abort();
      state.activeController = null;
    }

    dom.dniInput.value = "";
    dom.dniInput.setCustomValidity("");

    clearElement(dom.resultado);
    dom.resultado.classList.add("d-none");
    dom.nuevaBusquedaBtn.classList.add("d-none");

    dom.dniInput.focus();
  }
})();
