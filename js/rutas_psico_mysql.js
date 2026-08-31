// rutas_psico_mysql.js — versión CRM UPeU Juliaca
// Consulta postulante por DNI desde MySQL + rutas/lugares seguros.
// Formato recomendado en BD:
// "PABELLON B - Salón 203"
// "SIMULACION - Cámara Gesell"
// "CENTRAL_2PISO - Oficina de Currículo"

(function () {
  // =========================
  // Configuración
  // =========================
  const API_URL = "/api/public/consulta_postulante.php";
  const FOTO_DIR = "/img/lugares";
  const SEDE = "JULIACA";

  const CACHE_BUSTER = Date.now();

  const WA_NUMERO_DEFAULT = "51951301916";
  const WA_NUMERO_EDU = "51991124403";
  const WA_NUMERO_INSCRIPCION = "51991126082";

  window.__PSICO_DUP_CTX = null;

  const LOCAL_LUGARES = {
    ADMISION: {
      label: "Oficina de Admisión",
      direccion: "Pab. Admisión - Entrada principal",
      foto: "ADMISION.png",
      aliases: [
        "ADMISION",
        "ADMISIÓN",
        "OFICINA DE ADMISION",
        "OFICINA DE ADMISIÓN",
        "PAB ADMISION",
        "PABELLON ADMISION",
        "ENTRADA PRINCIPAL"
      ]
    },

    CENTRAL_2PISO: {
      label: "Edificio Central",
      direccion: "Edificio Central - Oficina de Currículo",
      foto: "CENTRAL_2PISO.png",
      aliases: [
        "CENTRAL",
        "EDIFICIO CENTRAL",
        "EDIF CENTRAL",
        "CENTRAL_2PISO",
        "CENTRAL 2PISO",
        "CENTRAL 2 PISO",
        "CENTRAL 3ER PISO",
        "OFICINA DE CURRICULO",
        "OFICINA DE CURRÍCULO",
        "CURRICULO",
        "CURRÍCULO",
        "ESCUELAS DE EDUCACION",
        "ESCUELAS DE EDUCACIÓN"
      ]
    },

    FCE_PAB_E: {
      label: "Pabellón E",
      direccion: "Facultad de Ciencias Empresariales - Pabellón E",
      foto: "FCE_PAB_E.png",
      aliases: [
        "FCE PAB E",
        "FCE_PAB_E",
        "PABELLON E",
        "PABELLÓN E",
        "PAB E",
        "PABE",
        "FACULTAD DE CIENCIAS EMPRESARIALES",
        "CIENCIAS EMPRESARIALES"
      ]
    },

    GAB_TOPO: {
      label: "Gabinete de Topografía",
      direccion: "Escuela de Ingeniería Civil - Costado del Centro Médico",
      foto: "GAB_TOPO.png",
      aliases: [
        "GAB TOPO",
        "GAB_TOPO",
        "GABINETE DE TOPOGRAFIA",
        "GABINETE DE TOPOGRAFÍA",
        "TOPOGRAFIA",
        "TOPOGRAFÍA"
      ]
    },

    LAB_AMBIENTAL: {
      label: "Laboratorio de Monitoreo Ambiental",
      direccion: "Campus Juliaca - Laboratorio Ambiental",
      foto: "LAB_AMBIENTAL.jpeg",
      aliases: [
        "LAB AMBIENTAL",
        "LAB_AMBIENTAL",
        "LABORATORIO AMBIENTAL",
        "LABORATORIO DE MONITOREO AMBIENTAL",
        "MONITOREO AMBIENTAL",
        "AMBIENTAL"
      ]
    },

    LOZAS_DEPORTIVAS: {
      label: "Lozas Deportivas",
      direccion: "Campus Juliaca - Frente a Admisión",
      foto: "LOZAS_DEPORTIVAS.png",
      aliases: [
        "LOZAS DEPORTIVAS",
        "LOSAS DEPORTIVAS",
        "LOZA DEPORTIVA",
        "LOSA DEPORTIVA",
        "FRENTE A ADMISION",
        "FRENTE A ADMISIÓN"
      ]
    },

    PABELLON_B: {
      label: "Pabellón B",
      direccion: "Pabellón B - 2°/3° piso",
      foto: "PABELLON_B.png",
      aliases: [
        "PABELLON B",
        "PABELLÓN B",
        "PAB B",
        "PAB. B",
        "PABELLON_B",
        "PABELLON B 2DO PISO",
        "PABELLON B 3ER PISO"
      ]
    },

    PABELLON_F_103_104: {
      label: "Pabellón F - Salón 103/104",
      direccion: "Pabellón F - Salones 103 y 104",
      foto: "PABELLON_F_103_104.jpeg",
      aliases: [
        "PABELLON_F_103_104",
        "PABELLON F 103",
        "PABELLÓN F 103",
        "PABELLON F 104",
        "PABELLÓN F 104",
        "PABELLON F 103 104",
        "PABELLÓN F 103 104",
        "SALON 103",
        "SALÓN 103",
        "AULA 103",
        "SALON 104",
        "SALÓN 104",
        "AULA 104"
      ]
    },

    PABELLON_F_108: {
      label: "Pabellón F - Salón 108",
      direccion: "Pabellón F - Salón 108",
      foto: "PABELLON_F_108.jpeg",
      aliases: [
        "PABELLON_F_108",
        "PABELLON F 108",
        "PABELLÓN F 108",
        "SALON 108",
        "SALÓN 108",
        "AULA 108"
      ]
    },

    SIMULACION: {
      label: "Centro de Simulación",
      direccion: "Centro de Simulación",
      foto: "SIMULACION.png",
      aliases: [
        "SIMULACION",
        "SIMULACIÓN",
        "CENTRO DE SIMULACION",
        "CENTRO DE SIMULACIÓN",
        "CAPSI",
        "GESELL",
        "CAMARA GESELL",
        "CÁMARA GESELL"
      ]
    }
  };

  // =========================
  // Helpers generales
  // =========================
  const stripAccents = (s) =>
    String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const norm = (s) => stripAccents(String(s || "")).trim().toUpperCase();

  function sanitizeText(s) {
    return String(s ?? "").replace(/\s+/g, " ").trim();
  }

  function splitLugarDetalle(raw) {
    const txt = sanitizeText(raw);

    if (!txt) {
      return {
        lugarBase: "",
        detalle: ""
      };
    }

    // Formatos aceptados:
    // PABELLON B - Salón 203
    // PABELLON B – Salón 203
    // PABELLON B — Salón 203
    const parts = txt.split(/\s*[-–—]\s*/).filter(Boolean);

    if (parts.length >= 2) {
      return {
        lugarBase: parts[0].trim(),
        detalle: parts.slice(1).join(" - ").trim()
      };
    }

    return {
      lugarBase: txt,
      detalle: ""
    };
  }

  function firstTextValue(row, keys) {
    for (const key of keys) {
      const value = sanitizeText(row?.[key] || "");
      if (value) return value;
    }
    return "";
  }

  function extractSalonFromText(raw) {
    const txt = sanitizeText(raw);
    if (!txt) return "";

    const patterns = [
      /\b(SAL[ÓO]N|SALON|AULA|AMBIENTE|LABORATORIO|LAB\.?|OFICINA)\s*[:\-]?\s*([A-Z0-9ÁÉÍÓÚÑ\s\/\-]+)/i,
      /\b(1ER|1RO|2DO|3ER|4TO|PRIMER|SEGUNDO|TERCER|CUARTO)\s+PISO\b/i,
      /\b\d{3,4}\b/
    ];

    for (const re of patterns) {
      const m = txt.match(re);

      if (m) {
        if (m[1] && m[2]) return `${m[1]} ${m[2]}`.trim();
        return m[0].trim();
      }
    }

    return "";
  }

  function normalizeSalonText(raw) {
    let txt = sanitizeText(raw);

    if (!txt) return "";

    txt = txt
      .replace(/\s+/g, " ")
      .replace(/^[-–—]+/, "")
      .trim();

    return txt;
  }

  function resolveSalonText(row, paso, rawLugar) {
    const keysPaso1 = [
      "salon1",
      "salón1",
      "aula1",
      "ambiente1",
      "laboratorio1",
      "lab1",
      "oficina1",
      "detalle_lugar1",
      "lugar1_detalle",
      "lugar1_salon",
      "lugar1_aula"
    ];

    const keysPaso2 = [
      "salon2",
      "salón2",
      "aula2",
      "ambiente2",
      "laboratorio2",
      "lab2",
      "oficina2",
      "detalle_lugar2",
      "lugar2_detalle",
      "lugar2_salon",
      "lugar2_aula"
    ];

    const directValue = firstTextValue(row, paso === 1 ? keysPaso1 : keysPaso2);

    if (directValue) return normalizeSalonText(directValue);

    const split = splitLugarDetalle(rawLugar);

    if (split.detalle) return normalizeSalonText(split.detalle);

    return normalizeSalonText(extractSalonFromText(rawLugar));
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function normalizeCareerForRouting(raw) {
    let c = norm(raw);
    c = c.replace(/[.,;:()]/g, " ");
    c = c.replace(/\s+/g, " ").trim();

    const STOP_WORDS = [
      "PRESENCIAL",
      "VIRTUAL",
      "SEMIPRESENCIAL",
      "FILIAL",
      "SEDE",
      "CAMPUS",
      "JULIACA",
      "TARAPOTO",
      "LIMA",
      "AREQUIPA",
      "PUNO",
      "PERU",
      "UPEU"
    ];

    for (const w of STOP_WORDS) {
      c = c.replace(new RegExp(`\\b${w}\\b`, "g"), " ");
    }

    return c.replace(/\s+/g, " ").trim();
  }

  function classifyRouteByCareerText(input) {
    const t = String(input || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!t) return { route: "GENERAL", reason: "empty" };
    if (/\bDERECHO\b/.test(t)) return { route: "EDU", reason: "derecho" };

    const EDU_TOKENS = [
      "EDUCACION",
      "INICIAL",
      "PUERICULTURA",
      "PRIMARIA",
      "PEDAGOGIA",
      "TERAPEUTICA",
      "INGLES",
      "LINGUISTICA",
      "FISICA",
      "RECREACION",
      "DEPORTES",
      "CIENCIAS NATURALES",
      "TECNOLOGIA",
      "MATEMATICA",
      "ANALISIS",
      "DATOS",
      "COMPUTACION"
    ];

    for (const token of EDU_TOKENS) {
      if (token.includes(" ")) {
        if (t.includes(token)) return { route: "EDU", reason: `token:${token}` };
      } else {
        if (new RegExp(`\\b${token}\\b`).test(t)) {
          return { route: "EDU", reason: `token:${token}` };
        }
      }
    }

    return { route: "GENERAL", reason: "no-match" };
  }

  function cleanDNI(raw) {
    return String(raw || "").replace(/[^\d]/g, "").trim();
  }

  function isValidDNI(dni) {
    return /^\d{8}$/.test(String(dni || ""));
  }

  function normalizeCondicion(raw) {
    return norm(raw || "")
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isPaso1Finalizado(condRaw) {
    const c = normalizeCondicion(condRaw);

    if (!c) return false;
    if (/\bAPTO\b/.test(c)) return true;
    if (/\bCONDICIONAL\b/.test(c)) return true;

    return false;
  }

  function isVirtualFromCond1(condRaw) {
    const c = normalizeCondicion(condRaw);
    return /\bVIRTUAL\b/.test(c);
  }

  function isPaso2Completado(cond2Raw) {
    const c = normalizeCondicion(cond2Raw);

    if (!c) return false;
    if (/\bCOMPLET(O|A|ADO|ADA)?\b/.test(c)) return true;
    if (/\bAPTO\b/.test(c)) return true;

    return false;
  }

  function isEduFisicaJuliacaPresencial(carreraRaw, sedeRaw) {
    const c = norm(carreraRaw || "");
    const s = norm(sedeRaw || SEDE);

    const okEdu = c.includes("EDUCACION");
    const okFis = c.includes("EDUCACION FISICA") || c.includes("FISICA");
    const okRec = c.includes("RECREACION");
    const okDep = c.includes("DEPORTES");
    const okPres = c.includes("PRESENCIAL");
    const okJul = c.includes("JULIACA") || s.includes("JULIACA");

    return okEdu && okFis && okRec && okDep && okPres && okJul;
  }

  // =========================
  // CSS
  // =========================
  function injectOnceCSS() {
    if (document.getElementById("rutas-psico-inline-css")) return;

    const css = `
      .upeu-panel{
        border-radius:22px;
        border:1px solid rgba(15,23,42,.16);
        overflow:hidden;
        background:#ffffff;
        box-shadow:0 18px 40px rgba(15,23,42,.10);
      }

      .upeu-head{
        padding:20px;
        background:linear-gradient(135deg,#dff4ff 0%, #eef6ff 100%);
        border-bottom:1px solid rgba(15,23,42,.14);
      }

      .upeu-head,
      .upeu-head div,
      .upeu-head span,
      .upeu-head small,
      .upeu-head b,
      .upeu-head strong,
      .upeu-head p{
        color:#0f172a !important;
      }

      .upeu-head .saludo{
        font-weight:900;
        font-size:1.28rem;
        color:#0f172a !important;
        line-height:1.3;
      }

      .upeu-head .meta{
        margin-top:6px;
        color:#334155 !important;
        font-weight:600;
        font-size:.98rem;
      }

      .upeu-head .accion{
        margin-top:12px;
        color:#334155 !important;
        font-weight:500;
        line-height:1.5;
      }

      .upeu-badge{
        display:inline-block;
        background:#0ea5e9;
        color:#fff !important;
        border-radius:999px;
        padding:.32rem .7rem;
        font-weight:800;
        font-size:.82rem;
        box-shadow:0 6px 14px rgba(14,165,233,.22);
      }

      .upeu-body{
        padding:18px;
        background:#ffffff;
        color:#0f172a;
      }

      .upeu-callout{
        margin-top:16px;
        border-radius:14px;
        background:#f1f5f9;
        padding:12px 14px;
        color:#334155 !important;
        border:1px solid rgba(15,23,42,.12);
      }

      .upeu-foot{
        padding:12px 18px 18px;
        color:#475569 !important;
        font-size:.94rem;
        background:#ffffff;
      }

      .psico-comunicado{
        border-radius:16px;
        border:1px solid rgba(15,23,42,.14);
        background:#ffffff;
        overflow:hidden;
        box-shadow:0 10px 24px rgba(15,23,42,.05);
      }

      .psico-comunicado .head{
        padding:12px 14px;
        background:#f3f6fa;
        border-bottom:1px solid rgba(15,23,42,.12);
      }

      .psico-comunicado .title{
        font-weight:900;
        color:#0f172a !important;
      }

      .psico-comunicado .sub{
        font-size:.92rem;
        color:#475569 !important;
        margin-top:3px;
      }

      .psico-comunicado ul{
        padding:12px 24px 14px 36px;
        margin:0;
        color:#0f172a !important;
        line-height:1.5;
        font-size:.95rem;
        background:#ffffff;
      }

      .psico-comunicado li{
        color:#0f172a !important;
        margin-bottom:6px;
      }

      .psico-badge{
        display:inline-block;
        padding:.22rem .6rem;
        border-radius:999px;
        font-weight:900;
        font-size:.78rem;
        background:#e0ecff;
        color:#1e3a8a !important;
        border:1px solid rgba(30,58,138,.16);
      }

      .done-card,
      .dup-card{
        border-radius:16px;
        border:1px solid rgba(15,23,42,.14);
        background:#ffffff;
        overflow:hidden;
        box-shadow:0 10px 24px rgba(15,23,42,.06);
      }

      .done-card .head,
      .dup-card .head{
        padding:12px 14px;
        background:#f3f6fa;
        border-bottom:1px solid rgba(15,23,42,.12);
      }

      .done-card .head{
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:10px;
      }

      .done-card .title,
      .dup-card .title{
        font-weight:900;
        color:#0f172a !important;
      }

      .done-card .body,
      .dup-card .body{
        padding:12px 14px;
        background:#ffffff;
        color:#0f172a !important;
      }

      .dup-list{
        display:grid;
        gap:12px;
      }

      .dup-item{
        border-radius:14px;
        border:1px solid rgba(15,23,42,.12);
        background:#ffffff;
        padding:12px;
      }

      .dup-item .top{
        display:flex;
        justify-content:space-between;
        gap:12px;
        align-items:flex-start;
      }

      .dup-item .name{
        font-weight:900;
        color:#0f172a !important;
      }

      .dup-item .meta{
        font-size:.9rem;
        color:#334155 !important;
        margin-top:2px;
      }

      .dup-item .actions{
        margin-top:10px;
        display:flex;
        gap:10px;
        flex-wrap:wrap;
      }

      .badge-soft{
        display:inline-flex;
        align-items:center;
        border-radius:999px;
        padding:.32rem .72rem;
        font-size:.8rem;
        font-weight:900;
        border:1px solid transparent;
      }

      .badge-ok{
        background:#dcfce7;
        color:#166534 !important;
        border-color:#86efac;
      }

      .badge-warn{
        background:#fef3c7;
        color:#92400e !important;
        border-color:#fcd34d;
      }

      .step-list{
        display:grid;
        gap:16px;
      }

      .step-card{
        background:#ffffff;
        border-radius:18px;
        border:1px solid rgba(15,23,42,.14);
        box-shadow:0 10px 24px rgba(15,23,42,.06);
        padding:16px;
        color:#0f172a !important;
      }

      .step-card *{
        color:inherit;
      }

      .step-card.active{
        outline:2px solid rgba(14,165,233,.22);
        box-shadow:0 14px 34px rgba(15,23,42,.14);
      }

      .step-header{
        display:flex;
        justify-content:space-between;
        align-items:flex-start;
        gap:12px;
        margin-bottom:12px;
      }

      .step-title{
        font-weight:900;
        font-size:1.08rem;
        color:#0f172a !important;
      }

      .step-meta{
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:12px;
      }

      .step-meta .item{
        color:#334155 !important;
      }

      .chip{
        display:inline-flex;
        align-items:center;
        border-radius:12px;
        background:#f1f5f9;
        border:1px solid rgba(15,23,42,.12);
        padding:.55rem .8rem;
        color:#0f172a !important;
      }

      .mini-note{
        color:#475569 !important;
        margin-top:8px;
      }

      .salon-note{
        color:#1e3a8a !important;
        margin-top:8px;
        background:#eff6ff;
        border:1px solid #bfdbfe;
        padding:9px 12px;
        border-radius:12px;
        font-weight:700;
      }

      .place-warning{
        margin-top:10px;
        border-radius:12px;
        padding:10px 12px;
        background:#fff7ed;
        border:1px solid #fed7aa;
        color:#9a3412 !important;
        font-size:.9rem;
        font-weight:700;
      }

      .step-actions{
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        margin-top:14px;
      }

      .btn-soft,
      .btn-wa{
        border:none;
        border-radius:12px;
        padding:.78rem 1rem;
        font-weight:900;
        cursor:pointer;
      }

      .btn-soft{
        background:#0ea5e9;
        color:#fff !important;
        box-shadow:0 8px 18px rgba(14,165,233,.22);
      }

      .btn-wa{
        background:#16a34a;
        color:#fff !important;
        box-shadow:0 8px 18px rgba(22,163,74,.18);
      }

      .btn-soft[disabled],
      .btn-wa[disabled]{
        opacity:.5;
        cursor:not-allowed;
        box-shadow:none;
      }

      .collapse-wrap{
        max-height:0;
        opacity:0;
        transform:translateY(-6px);
        transition:max-height .35s ease, opacity .25s ease, transform .25s ease;
        will-change:max-height,opacity,transform;
      }

      .collapse-wrap.open{
        opacity:1;
        transform:none;
      }

      .inline-detail{
        margin-top:12px;
        border-radius:16px;
        border:1px solid rgba(15,23,42,.14);
        background:#ffffff;
        overflow:hidden;
      }

      .inline-detail-head{
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:10px;
        padding:10px 12px;
        background:#f3f6fa;
        border-bottom:1px solid rgba(15,23,42,.12);
      }

      .inline-detail-title{
        font-weight:900;
        color:#0f172a !important;
      }

      .inline-close{
        border-radius:12px;
        font-weight:900;
        border:1px solid rgba(15,23,42,.14);
        background:#fff;
        color:#0f172a !important;
      }

      .inline-detail-body{
        padding:12px;
        color:#0f172a !important;
        background:#ffffff;
      }

      .media-frame{
        aspect-ratio:16/9;
        width:100%;
        border-radius:14px;
        overflow:hidden;
        border:1px solid rgba(15,23,42,.14);
        background:#0b0f19;
        display:grid;
        place-items:center;
        padding:8px;
      }

      .media-frame img{
        max-width:100%;
        max-height:100%;
        object-fit:contain;
        display:block;
        border-radius:10px;
      }

      .media-hint{
        font-size:.86rem;
        color:#64748b !important;
      }

      .media-skeleton{
        position:relative;
        background:#111827;
      }

      .media-skeleton::before{
        content:"";
        position:absolute;
        inset:0;
        background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.06),rgba(255,255,255,0));
        animation:shimmer 1.6s infinite;
      }

      @keyframes shimmer{
        0%{transform:translateX(-100%)}
        100%{transform:translateX(100%)}
      }

      .detail-actions{
        display:flex;
        flex-wrap:wrap;
        gap:10px;
        justify-content:flex-end;
        align-items:center;
      }

      .gmaps-cta{
        border-radius:12px;
        padding:.78rem 1rem;
        border:1px solid #16a34a;
        background:#16a34a;
        color:#fff !important;
        font-weight:900;
        text-decoration:none;
        display:inline-flex;
        gap:8px;
        align-items:center;
        box-shadow:0 8px 18px rgba(22,163,74,.18);
      }

      .pill-tip{
        border-radius:12px;
        padding:.78rem 1rem;
        border:1px solid rgba(15,23,42,.12);
        background:#f1f5f9;
        color:#0f172a !important;
        font-weight:900;
      }

      .nf-card{
        border-radius:18px;
        border:1px solid rgba(15,23,42,.14);
        background:linear-gradient(135deg,#fffaf0,#ffffff);
        box-shadow:0 12px 28px rgba(15,23,42,.06);
        padding:16px;
        color:#0f172a !important;
      }

      .nf-grid{
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:12px;
      }

      .nf-actions{
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:12px;
        margin-top:14px;
      }

      .nf-contact-grid{
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:12px;
        margin-top:14px;
      }

      .nf-contact{
        border:1px solid rgba(15,23,42,.12);
        border-radius:14px;
        background:#fff;
        padding:14px;
        color:#0f172a !important;
        box-shadow:0 6px 16px rgba(15,23,42,.04);
      }

      .nf-contact h6{
        margin:0 0 6px;
        font-weight:900;
        color:#0f172a !important;
      }

      .nf-contact .small{
        color:#64748b !important;
      }

      @media(max-width:768px){
        .step-meta,
        .nf-grid,
        .nf-actions,
        .nf-contact-grid{
          grid-template-columns:1fr;
        }

        .step-header{
          flex-direction:column;
          align-items:flex-start;
        }
      }
    `;

    const style = document.createElement("style");
    style.id = "rutas-psico-inline-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // =========================
  // API pública anti-cache
  // =========================
  async function loadAllByDNI(dni) {
    const d = String(dni).trim();

    const resp = await fetch(`${API_URL}?dni=${encodeURIComponent(d)}&_=${Date.now()}`, {
      method: "GET",
      cache: "no-store"
    });

    const raw = await resp.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch (e) {
      throw new Error("La API no devolvió JSON válido. Respuesta: " + raw.slice(0, 300));
    }

    if (!resp.ok || !data.ok) return [];

    return Array.isArray(data.data) ? data.data : [];
  }

  // =========================
  // Fechas y horas
  // =========================
  function normalizeDate(s) {
    if (!s) return null;

    const t = String(s).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;

    const m = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);

    return m
      ? `${m[3]}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`
      : null;
  }

  function formatDateDDMMYYYY(yyyy_mm_dd) {
    if (!yyyy_mm_dd) return "—";

    const [y, m, d] = String(yyyy_mm_dd).split("-");

    return `${d}-${m}-${y}`;
  }

  function dateFromYMDLocal(yyyy_mm_dd) {
    if (!yyyy_mm_dd) return null;

    const [y, m, d] = String(yyyy_mm_dd).split("-").map(Number);

    if (!y || !m || !d) return null;

    return new Date(y, m - 1, d, 12, 0, 0);
  }

  function diaSemanaES(yyyy_mm_dd) {
    const dt = dateFromYMDLocal(yyyy_mm_dd);

    if (!dt) return "";

    const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

    return dias[dt.getDay()] || "";
  }

  function formatDateConDia(yyyy_mm_dd) {
    const dia = diaSemanaES(yyyy_mm_dd);
    const base = formatDateDDMMYYYY(yyyy_mm_dd);

    return dia ? `${dia} ${base}` : base;
  }

  function parseHoraFlexible(horaRaw) {
    if (!horaRaw) return { h: null, m: null };

    let t = String(horaRaw)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/\./g, "");

    const re = /^(\d{1,2})(?::(\d{1,2}))?(am|pm)?$/i;
    const mm = t.match(re);

    if (!mm) return { h: null, m: null };

    let h = parseInt(mm[1] || "0", 10);
    const m = parseInt(mm[2] || "0", 10);
    const suf = (mm[3] || "").toLowerCase();

    if (suf === "pm" && h < 12) h += 12;
    if (suf === "am" && h === 12) h = 0;

    return { h, m };
  }

  function hhmm(horaRaw) {
    const { h, m } = parseHoraFlexible(horaRaw);

    return h === null ? null : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function formatHoraAMPM(hhmmStr) {
    if (!hhmmStr) return null;

    const m = String(hhmmStr).trim().match(/^(\d{1,2}):(\d{2})$/);

    if (!m) return hhmmStr;

    let h = parseInt(m[1], 10);
    const mm = m[2];
    const suf = h >= 12 ? "p. m." : "a. m.";

    h = h % 12;
    if (h === 0) h = 12;

    return `${h}:${mm} ${suf}`;
  }

  // =========================
  // Catálogo y mapeo sólido
  // =========================
  function normLugarText(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/[“”"]/g, "")
      .replace(/[–—]/g, "-")
      .replace(/[._/\\-]+/g, " ")
      .replace(/[.,;:()[\]{}]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function compactLugarText(s) {
    return normLugarText(s).replace(/\s+/g, "");
  }

  function hasMeaningfulLugar(raw) {
    const t = normLugarText(raw);

    if (!t) return false;

    return ![
      "-",
      "—",
      "NULL",
      "NO",
      "SIN LUGAR",
      "POR CONFIRMAR",
      "PENDIENTE"
    ].includes(t);
  }

  function getCatalogoLugares() {
    const external = window.SEDES_PSICO?.[SEDE]?.lugares || {};
    const merged = {};

    const codes = new Set([
      ...Object.keys(LOCAL_LUGARES),
      ...Object.keys(external)
    ]);

    for (const code of codes) {
      merged[code] = {
        ...(LOCAL_LUGARES[code] || {}),
        ...(external[code] || {}),
        aliases: [
          ...((LOCAL_LUGARES[code]?.aliases || [])),
          ...((external[code]?.aliases || []))
        ]
      };
    }

    return merged;
  }

  function getLugarInfo(code) {
    if (!code) return null;

    const fromUtils = window.PSICO_UTILS?.getLugar?.(SEDE, code);
    const fromCatalog = getCatalogoLugares()[code];

    if (!fromUtils && !fromCatalog) return null;

    return {
      ...(fromCatalog || {}),
      ...(fromUtils || {})
    };
  }

  function matchLugarByCatalogo(raw) {
    const t = normLugarText(raw);
    const compact = compactLugarText(raw);

    if (!t) return null;

    const lugares = getCatalogoLugares();

    for (const [code, info] of Object.entries(lugares)) {
      const options = [
        code,
        info.label,
        info.direccion,
        info.foto,
        ...(Array.isArray(info.aliases) ? info.aliases : [])
      ];

      for (const opt of options) {
        const nOpt = normLugarText(opt);
        const cOpt = compactLugarText(opt);

        if (!nOpt) continue;

        if (t === nOpt || compact === cOpt) return code;
      }
    }

    return null;
  }

  function matchLugarByReglas(raw) {
    const t = normLugarText(raw);

    if (!t) return null;

    if (
      (
        /\bPABELLON\s*F\b/.test(t) ||
        /\bPAB\s*F\b/.test(t)
      ) &&
      /\b(103|104)\b/.test(t)
    ) {
      return "PABELLON_F_103_104";
    }

    if (/\b(SALON|AULA)\s*(103|104)\b/.test(t)) {
      return "PABELLON_F_103_104";
    }

    if (
      (
        /\bPABELLON\s*F\b/.test(t) ||
        /\bPAB\s*F\b/.test(t)
      ) &&
      /\b108\b/.test(t)
    ) {
      return "PABELLON_F_108";
    }

    if (/\b(SALON|AULA)\s*108\b/.test(t)) {
      return "PABELLON_F_108";
    }

    if (
      /\bPABELLON\s*B\b/.test(t) ||
      /\bPAB\s*B\b/.test(t) ||
      /\bPABELLONB\b/.test(t)
    ) {
      return "PABELLON_B";
    }

    if (
      /\bPABELLON\s*E\b/.test(t) ||
      /\bPAB\s*E\b/.test(t) ||
      /\bFCE\b/.test(t) ||
      /\bCIENCIAS\s*EMPRESARIALES\b/.test(t)
    ) {
      return "FCE_PAB_E";
    }

    if (
      /\bADMISION\b/.test(t) ||
      /\bOFICINA\s*DE\s*ADMISION\b/.test(t) ||
      /\bENTRADA\s*PRINCIPAL\b/.test(t)
    ) {
      return "ADMISION";
    }

    if (
      /\bSIMULACION\b/.test(t) ||
      /\bCENTRO\s*DE\s*SIMULACION\b/.test(t) ||
      /\bCAPSI\b/.test(t) ||
      /\bGESELL\b/.test(t)
    ) {
      return "SIMULACION";
    }

    if (
      /\bEDIFICIO\s*CENTRAL\b/.test(t) ||
      /\bEDIF\s*CENTRAL\b/.test(t) ||
      /\bCENTRAL\b/.test(t) ||
      /\bCURRICULO\b/.test(t) ||
      /\bOFICINA\s*DE\s*CURRICULO\b/.test(t) ||
      /\bESCUELAS?\s*DE\s*EDUCACION\b/.test(t)
    ) {
      return "CENTRAL_2PISO";
    }

    if (
      /\bTOPOGRAFIA\b/.test(t) ||
      /\bGABINETE\s*DE\s*TOPOGRAFIA\b/.test(t) ||
      /\bGAB\s*TOPO\b/.test(t)
    ) {
      return "GAB_TOPO";
    }

    if (
      /\bLABORATORIO\s*AMBIENTAL\b/.test(t) ||
      /\bMONITOREO\s*AMBIENTAL\b/.test(t) ||
      /\bLAB\s*AMBIENTAL\b/.test(t) ||
      /\bAMBIENTAL\b/.test(t)
    ) {
      return "LAB_AMBIENTAL";
    }

    if (
      /\bLOZAS?\s*DEPORTIVAS?\b/.test(t) ||
      /\bLOSAS?\s*DEPORTIVAS?\b/.test(t) ||
      /\bLOZA\s*DEPORTIVA\b/.test(t) ||
      /\bLOSA\s*DEPORTIVA\b/.test(t) ||
      /\bFRENTE\s*A\s*ADMISION\b/.test(t)
    ) {
      return "LOZAS_DEPORTIVAS";
    }

    return null;
  }

  function mapLugarTextoToCode(labelRaw) {
    const raw = sanitizeText(labelRaw);

    if (!hasMeaningfulLugar(raw)) {
      return {
        code: null,
        customLabel: null,
        found: false,
        source: "empty"
      };
    }

    const byCatalogo = matchLugarByCatalogo(raw);

    if (byCatalogo) {
      return {
        code: byCatalogo,
        customLabel: raw,
        found: true,
        source: "catalogo"
      };
    }

    const byReglas = matchLugarByReglas(raw);

    if (byReglas) {
      return {
        code: byReglas,
        customLabel: raw,
        found: true,
        source: "reglas"
      };
    }

    return {
      code: null,
      customLabel: raw,
      found: false,
      source: "no-match"
    };
  }

  function lugarLabel(code, custom) {
    if (code) return getLugarInfo(code)?.label || custom || code;
    return custom || "Lugar por confirmar";
  }

  function lugarDireccion(code, custom) {
    if (code) return getLugarInfo(code)?.direccion || custom || "";
    return custom || "";
  }

  function safeImgCode(code) {
    return String(code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "_")
      .replace(/-+/g, "_")
      .replace(/[^\w]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function getLugarFotoFile(code) {
    if (!code) return null;

    const info = getLugarInfo(code);

    if (info?.foto) return info.foto;

    return `${safeImgCode(code)}.png`;
  }

  function gmapsDirectionsSafe(originCode, destCode, mode = "walking") {
    if (window.PSICO_UTILS?.gmapsDirectionsUrl) {
      const url = window.PSICO_UTILS.gmapsDirectionsUrl(SEDE, originCode, destCode, mode);
      if (url) return url;
    }

    const o = getLugarInfo(originCode);
    const d = getLugarInfo(destCode);

    if (!o?.lat || !o?.lng || !d?.lat || !d?.lng) return null;

    const origin = encodeURIComponent(`${o.lat},${o.lng}`);
    const dest = encodeURIComponent(`${d.lat},${d.lng}`);

    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=${mode}`;
  }

  function gmapsPlaceSafe(lugarCode) {
    if (window.PSICO_UTILS?.gmapsPlaceUrl) {
      const url = window.PSICO_UTILS.gmapsPlaceUrl(SEDE, lugarCode);
      if (url) return url;
    }

    const l = getLugarInfo(lugarCode);

    if (!l?.lat || !l?.lng) return null;

    return `https://maps.google.com/?q=${encodeURIComponent(l.lat + "," + l.lng)}`;
  }

  // =========================
  // Steps
  // =========================
  function fallbackLugarPorCarrera(row, paso) {
    const car = norm(row.carrera || "");

    if (paso === 1) {
      if (car.includes("ENFERMER")) return "ADMISION";
      if (car.includes("DERECHO")) return "SIMULACION";
      if (car.includes("PSICOLOG")) return "SIMULACION";
      return "ADMISION";
    }

    if (paso === 2) {
      if (car.includes("ENFERMER")) return "SIMULACION";
      if (car.includes("DERECHO")) return "CENTRAL_2PISO";
      if (car.includes("PSICOLOG")) return "SIMULACION";
      return "CENTRAL_2PISO";
    }

    return null;
  }

  function resolveDestinoLugar(rawLugar, fallbackCode = null) {
    const raw = sanitizeText(rawLugar);
    const split = splitLugarDetalle(raw);
    const lugarBase = split.lugarBase || raw;

    const tieneTexto = hasMeaningfulLugar(lugarBase);
    const mapped = mapLugarTextoToCode(lugarBase);

    if (mapped.code) {
      return {
        code: mapped.code,
        rawLabel: mapped.customLabel,
        detalle: split.detalle || "",
        found: true
      };
    }

    const mappedFull = mapLugarTextoToCode(raw);

    if (mappedFull.code) {
      return {
        code: mappedFull.code,
        rawLabel: mappedFull.customLabel,
        detalle: split.detalle || "",
        found: true
      };
    }

    if (tieneTexto) {
      return {
        code: null,
        rawLabel: raw,
        detalle: split.detalle || "",
        found: false
      };
    }

    if (fallbackCode) {
      return {
        code: fallbackCode,
        rawLabel: null,
        detalle: split.detalle || "",
        found: true
      };
    }

    return {
      code: null,
      rawLabel: null,
      detalle: split.detalle || "",
      found: false
    };
  }

  function computeSteps(row) {
    const f1 = normalizeDate(row.fecha1);
    const f2 = normalizeDate(row.fecha2);
    const t1 = hhmm(row.hora1);
    const t2 = hhmm(row.hora2);

    const rawLugar1 = row.lugar1_codigo || row.lugar1 || "";
    const rawLugar2 = row.lugar2_codigo || row.lugar2 || "";

    const destino1 = resolveDestinoLugar(
      rawLugar1,
      fallbackLugarPorCarrera(row, 1)
    );

    const destino2 = resolveDestinoLugar(
      rawLugar2,
      fallbackLugarPorCarrera(row, 2)
    );

    const salon1 = resolveSalonText(row, 1, rawLugar1) || destino1.detalle || "";
    const salon2 = resolveSalonText(row, 2, rawLugar2) || destino2.detalle || "";

    const paso1Finalizado = isPaso1Finalizado(row.condicion1 || "");
    const paso1Virtual = isVirtualFromCond1(row.condicion1 || "");
    const paso2Completado = isPaso2Completado(row.condicion2 || "");

    const steps = [];

    if (!paso1Finalizado) {
      steps.push({
        key: "paso1",
        label: "Paso 1",
        title: "Primera entrevista (Paso 1)",
        dest: paso1Virtual ? null : destino1.code,
        destLabel: paso1Virtual
          ? "Entrevista virtual"
          : lugarLabel(destino1.code, destino1.rawLabel),
        rawLugar: destino1.rawLabel,
        salon: salon1,
        date: f1,
        time: t1,
        psicologo: row.psicologo1 || row.psicologo || "",
        virtual: paso1Virtual,
        completado: false,
        lugarReconocido: paso1Virtual ? true : !!destino1.code
      });
    }

    if (paso1Finalizado && !paso2Completado) {
      steps.push({
        key: "paso2",
        label: "Paso 2",
        title: "Segunda entrevista (Paso 2)",
        dest: f2 ? destino2.code : null,
        destLabel: f2
          ? lugarLabel(destino2.code, destino2.rawLabel)
          : "Lugar por confirmar",
        rawLugar: destino2.rawLabel,
        salon: salon2,
        date: f2 || null,
        time: t2 || null,
        psicologo: row.psicologo2 || "",
        virtual: false,
        completado: false,
        lugarReconocido: !!destino2.code
      });
    } else if (!paso1Finalizado && !paso2Completado) {
      steps.push({
        key: "paso2",
        label: "Paso 2",
        title: "Segunda entrevista (Paso 2)",
        dest: destino2.code,
        destLabel: lugarLabel(destino2.code, destino2.rawLabel),
        rawLugar: destino2.rawLabel,
        salon: salon2,
        date: f2,
        time: t2,
        psicologo: row.psicologo2 || "",
        virtual: false,
        completado: false,
        lugarReconocido: !!destino2.code
      });
    }

    for (const s of steps) {
      s.programado = !!s.date;
      s.pendiente = !s.programado;

      if (s.pendiente) {
        s.dest = null;
        s.destLabel = s.virtual
          ? "Entrevista virtual (por confirmar)"
          : "Lugar por confirmar";
        s.time = null;
        s.lugarReconocido = false;
      }

      if (s.virtual) {
        s.dest = null;
        s.destLabel = "Entrevista virtual";
        s.lugarReconocido = true;
      }
    }

    steps._paso1Finalizado = paso1Finalizado;
    steps._paso1Virtual = paso1Virtual;
    steps._paso2Completado = paso2Completado;

    return steps;
  }

  // =========================
  // Comunicados
  // =========================
  function buildPaso2IndicacionesEduFisicaHtml() {
    return `
      <div class="psico-comunicado mb-3">
        <div class="head">
          <div class="title">🏃‍♂️ Indicaciones para tu PASO 2 (Educación Física)</div>
          <div class="sub">Por favor, revisa esto antes de asistir a tu segunda entrevista.</div>
        </div>
        <ul>
          <li>Asiste con <b>ropa deportiva</b> cómoda.</li>
          <li>Trae <b>zapatillas deportivas adecuadas</b>.</li>
          <li>Trae <b>ropa deportiva para natación</b> si corresponde.</li>
          <li>Evita accesorios para mayor comodidad.</li>
          <li>Recuerda: <b>DNI físico obligatorio</b>.</li>
        </ul>
      </div>
    `;
  }

  function buildComunicadoHtml(carreraRaw) {
    const c = normalizeCareerForRouting(carreraRaw || "");
    const requiereTerno = /\bDERECHO\b/.test(c) || /\bEDUCACION\b/.test(c);

    const badge = requiereTerno
      ? `<span class="psico-badge ms-2">Derecho / Educación</span>`
      : "";

    return `
      <div class="psico-comunicado mb-3">
        <div class="head">
          <div class="title">📌 Indicaciones necesarias ${badge}</div>
          <div class="sub">Revisa antes de asistir a tu entrevista (Sede ${escapeHtml(SEDE)}).</div>
        </div>
        <ul>
          <li>Traer <b>DNI físico</b> obligatorio.</li>
          <li>Traer <b>lápiz</b> y <b>borrador</b>.</li>
          <li>Llegar con <b>15 minutos de anticipación</b>.</li>
          <li>Asistir <b>sin acompañantes</b>.</li>
          <li>Mantener el <b>celular en silencio</b>.</li>
          <li>Seguir las indicaciones del personal.</li>
          <li>Asistir con <b>ropa formal</b>.</li>
          ${requiereTerno ? `<li><b>Presentación formal: venir con terno / vestimenta formal.</b></li>` : ""}
        </ul>
      </div>
    `;
  }

  function buildPaso1FinalizadoBanner(steps) {
    if (!steps?._paso1Finalizado) return "";

    return `
      <div class="done-card mb-3">
        <div class="head">
          <div class="title">✅ Tu primera entrevista ya fue completada.</div>
          <span class="badge-soft badge-ok">COMPLETADA</span>
        </div>
        <div class="body">
          Ahora verifica la información de tu entrevista programada en el PASO 2.
        </div>
      </div>
    `;
  }

  function buildPaso2CompletadoBanner(steps) {
    if (!steps?._paso2Completado) return "";

    return `
      <div class="done-card mb-3">
        <div class="head">
          <div class="title">✅ Tu segunda entrevista ya fue completada.</div>
          <span class="badge-soft badge-ok">COMPLETADA</span>
        </div>
        <div class="body">
          Este proceso figura como completado. Si observas información pendiente, comunícate con Admisión.
        </div>
      </div>
    `;
  }

  // =========================
  // UI Builders
  // =========================
  function careerPretty(raw) {
    let s = sanitizeText(raw);

    if (!s) return "—";

    s = s.replace(/\bSEDE\s+[A-ZÁÉÍÓÚÑ]+/gi, "").trim();
    s = s.replace(/\b(FILIAL|CAMPUS)\s+JULIACA\b/gi, "").trim();
    s = s.replace(/\s{2,}/g, " ");

    return s || sanitizeText(raw);
  }

  function buildHeader(row, steps) {
    const nombreTxt = (row.nombre || "Postulante").trim();
    const carreraFull = sanitizeText(row.carrera || "");
    const carreraShow = careerPretty(carreraFull);
    const sedeTxt = (row.sede || SEDE).trim();

    return `
      <div class="upeu-panel">
        <div class="upeu-head">
          <div class="saludo">👋 Hola, ${escapeHtml(nombreTxt)}</div>
          <div class="meta">${escapeHtml(carreraShow)} · Sede ${escapeHtml(sedeTxt)}</div>
          <div class="accion">
            👉 Elige tu paso y presiona <span class="upeu-badge">🖼️ Conocer lugar</span>
            para ver la foto referencial y abrir Google Maps.
          </div>
        </div>

        <div class="upeu-body">
          ${buildComunicadoHtml(carreraFull)}
          ${buildPaso1FinalizadoBanner(steps)}
          ${buildPaso2CompletadoBanner(steps)}
          <div class="step-list" id="stepList"></div>
          <div class="upeu-callout">⏱️ Llega con anticipación. No hay reprogramaciones.</div>
        </div>

        <div class="upeu-foot">
          Si tienes dudas, revisa los datos de contacto según tu caso.
        </div>
      </div>
    `;
  }

  let currentRow = null;
  let currentSteps = [];

  function buildPaso2SpecialBlockIfApplies(step) {
    if (!currentRow) return "";
    if (step?.key !== "paso2") return "";

    const ok = isEduFisicaJuliacaPresencial(
      currentRow.carrera || "",
      currentRow.sede || SEDE
    );

    if (!ok) return "";

    return buildPaso2IndicacionesEduFisicaHtml();
  }

  function buildStepCard(step, idx) {
    const fechaTxt = step.programado ? formatDateConDia(step.date) : "Por programar";
    const horaTxt = step.programado ? (formatHoraAMPM(step.time) || "—") : "Por programar";

    const lugarTxt = step.programado
      ? (
        step.virtual
          ? "Entrevista virtual"
          : (
            step.dest
              ? lugarLabel(step.dest, step.destLabel)
              : (step.destLabel || "Lugar registrado sin imagen asignada")
          )
      )
      : (
        step.virtual
          ? "Entrevista virtual (por confirmar)"
          : "Lugar por confirmar"
      );

    const psicTxt = step.psicologo
      ? `👤 Encargado(a): ${escapeHtml(step.psicologo)}`
      : "";

    const salonTxt = step.salon
      ? `🚪 Salón / ambiente asignado: <b>${escapeHtml(step.salon)}</b>`
      : "";

    const badge = step.programado
      ? `<span class="badge-soft badge-ok">✅ Programado</span>`
      : `<span class="badge-soft badge-warn">🕒 Pendiente</span>`;

    const badgeVirtual = step.virtual
      ? ` <span class="badge-soft badge-warn">💻 Virtual</span>`
      : "";

    const canOpenDetail = step.programado && !!step.dest && !step.virtual && step.lugarReconocido !== false;

    const warningLugar = step.programado && !step.virtual && !step.dest && step.rawLugar
      ? `
        <div class="place-warning">
          ⚠️ El lugar registrado es: <b>${escapeHtml(step.rawLugar)}</b>.
          Aún no tiene imagen/ruta asignada en el sistema. Agrega este nombre como alias en el catálogo de lugares.
        </div>
      `
      : "";

    const wrapId = `detailWrap-${idx}`;
    const boxId = `detailBox-${idx}`;

    return `
      <div class="step-card" data-step-idx="${idx}">
        ${buildPaso2SpecialBlockIfApplies(step)}

        <div class="step-header">
          <div class="step-title">🧭 ${escapeHtml(step.title)}${badgeVirtual}</div>
          ${badge}
        </div>

        <div class="step-meta">
          <div class="item">📍 <b>${escapeHtml(lugarTxt)}</b></div>
          <div class="item"><span class="chip">📅 <strong>${escapeHtml(fechaTxt)}</strong></span></div>
          <div class="item"><span class="chip">⏰ <strong>${escapeHtml(horaTxt)}</strong></span></div>
        </div>

        <div class="mini-note mt-1">${psicTxt}</div>
        ${salonTxt ? `<div class="salon-note">${salonTxt}</div>` : ""}

        ${warningLugar}

        <div class="step-actions">
          <button class="btn-soft" type="button"
            data-action="detail" data-step-idx="${idx}"
            aria-expanded="false"
            aria-controls="${wrapId}"
            ${canOpenDetail ? "" : "disabled"}
            title="${
              step.virtual
                ? "Este paso es virtual. No requiere ubicación."
                : (
                  canOpenDetail
                    ? "Ver foto y Google Maps"
                    : "Se habilitará cuando el lugar esté reconocido y programado"
                )
            }">
            🖼️ Conocer lugar
          </button>
        </div>

        <div class="collapse-wrap" id="${wrapId}">
          <div class="inline-detail" id="${boxId}"></div>
        </div>
      </div>
    `;
  }

  // =========================
  // Detalle imagen/mapa
  // =========================
  function closeAllDetails(exceptIdx = null) {
    currentSteps.forEach((_, i) => {
      if (i === exceptIdx) return;

      const wrap = document.getElementById(`detailWrap-${i}`);
      const box = document.getElementById(`detailBox-${i}`);
      const card = document.querySelector(`.step-card[data-step-idx="${i}"]`);
      const btn = document.querySelector(`button[data-action="detail"][data-step-idx="${i}"]`);

      if (wrap) {
        wrap.classList.remove("open");
        wrap.style.maxHeight = "0px";
      }

      if (box) box.innerHTML = "";

      card?.classList.remove("active");
      btn?.setAttribute("aria-expanded", "false");
    });
  }

  function openWrapWithAutoHeight(wrap) {
    wrap.classList.add("open");
    wrap.style.maxHeight = wrap.scrollHeight + "px";

    setTimeout(() => {
      wrap.style.maxHeight = wrap.scrollHeight + "px";
    }, 250);
  }

  function buildImgWithFallback(code) {
    const file = getLugarFotoFile(code);

    if (!file) {
      return `
        <div class="media-hint">
          No se encontró una imagen asignada para este lugar.
        </div>
      `;
    }

    const primary = `${FOTO_DIR}/${file}?_=${CACHE_BUSTER}`;
    const c = safeImgCode(code);

    const fallbackPng = `${FOTO_DIR}/${c}.png?_=${CACHE_BUSTER}`;
    const fallbackJpeg = `${FOTO_DIR}/${c}.jpeg?_=${CACHE_BUSTER}`;
    const fallbackJpg = `${FOTO_DIR}/${c}.jpg?_=${CACHE_BUSTER}`;

    return `
      <img hidden
        alt="Foto referencial del lugar"
        data-try="primary"
        src="${primary}"
        onload="this.hidden=false; this.parentElement.classList.remove('media-skeleton');"
        onerror="
          const t=this.dataset.try;

          if(t==='primary'){
            this.dataset.try='png';
            this.src='${fallbackPng}';
            return;
          }

          if(t==='png'){
            this.dataset.try='jpeg';
            this.src='${fallbackJpeg}';
            return;
          }

          if(t==='jpeg'){
            this.dataset.try='jpg';
            this.src='${fallbackJpg}';
            return;
          }

          this.closest('.media-frame').innerHTML='<div class=&quot;media-hint&quot;>No se encontró foto del lugar.</div>';
        "
      >
    `;
  }

  function renderDetail(idx) {
    const step = currentSteps[idx];

    if (!step) return;
    if (!(step.programado && step.dest)) return;

    closeAllDetails(idx);

    const wrap = document.getElementById(`detailWrap-${idx}`);
    const box = document.getElementById(`detailBox-${idx}`);
    const card = document.querySelector(`.step-card[data-step-idx="${idx}"]`);
    const btn = document.querySelector(`button[data-action="detail"][data-step-idx="${idx}"]`);

    if (!wrap || !box || !card) return;

    card.classList.add("active");
    btn?.setAttribute("aria-expanded", "true");

    const carreraTxt = currentRow?.carrera || "";
    const needsOrigin = !/PSICOLOG/i.test(carreraTxt || "");

    const gmapsUrl = needsOrigin
      ? gmapsDirectionsSafe("ADMISION", step.dest, "walking")
      : gmapsPlaceSafe(step.dest);

    const title = `${step.title || step.label}: ${lugarLabel(step.dest, step.destLabel)}`;
    const direccion = lugarDireccion(step.dest, step.destLabel);

    box.innerHTML = `
      <div class="inline-detail-head">
        <div class="inline-detail-title">📍 ${escapeHtml(title)}</div>
        <button type="button" class="btn btn-sm inline-close" data-action="close-detail" data-step-idx="${idx}">
          ✖ Cerrar
        </button>
      </div>

      <div class="inline-detail-body">
        <div class="media-frame media-skeleton">
          ${buildImgWithFallback(step.dest)}
        </div>

        <div class="media-hint mt-2">
          Foto referencial del lugar.
          ${direccion ? `<br><b>Referencia:</b> ${escapeHtml(direccion)}` : ""}
        </div>

        ${step.salon ? `
          <div class="alert alert-primary mt-3 mb-0">
            🚪 <b>Salón / ambiente asignado:</b> ${escapeHtml(step.salon)}
          </div>
        ` : ""}

        <div class="detail-actions mt-3">
          <span class="pill-tip">⏱️ Llega 15 min antes</span>
          ${
            gmapsUrl
              ? `
                <a class="gmaps-cta" target="_blank" rel="noopener" href="${gmapsUrl}">
                  🗺️ Abrir en Google Maps
                </a>
              `
              : `
                <span class="pill-tip">Mapa no disponible</span>
              `
          }
        </div>

        <div class="alert alert-info mt-3 mb-0">
          ℹ️ Verifica el punto exacto en Google Maps y sigue las indicaciones del personal.
        </div>
      </div>
    `;

    box
      .querySelector(`[data-action="close-detail"]`)
      ?.addEventListener("click", () => closeAllDetails(null));

    openWrapWithAutoHeight(wrap);

    const y = card.getBoundingClientRect().top + window.scrollY - 90;

    window.scrollTo({ top: y, behavior: "smooth" });

    const img = box.querySelector("img");

    img?.addEventListener("load", () => {
      wrap.style.maxHeight = wrap.scrollHeight + "px";
    });
  }

  // =========================
  // Duplicados
  // =========================
  function renderDuplicatePicker(dni, rows) {
    const $banner = document.getElementById("bannerRuta");

    if (!$banner) return;

    const items = rows.map((r, i) => {
      const nombre = sanitizeText(r.nombre || "Postulante");
      const carrera = careerPretty(r.carrera || "—");
      const sede = sanitizeText(r.sede || SEDE);

      const fecha1 = normalizeDate(r.fecha1);
      const fTxt = fecha1 ? ` · Paso 1: ${escapeHtml(formatDateConDia(fecha1))}` : "";

      return `
        <div class="dup-item">
          <div class="top">
            <div>
              <div class="name">${escapeHtml(nombre)}</div>
              <div class="meta">${escapeHtml(carrera)} · Sede ${escapeHtml(sede)}${fTxt}</div>
            </div>
            <span class="badge-soft badge-warn">Registro ${i + 1}</span>
          </div>

          <div class="actions">
            <button class="btn btn-primary btn-sm" type="button" data-dup-select="${i}">
              Ver esta postulación
            </button>
          </div>
        </div>
      `;
    }).join("");

    $banner.classList.remove("d-none");

    $banner.innerHTML = `
      <div class="dup-card mt-3">
        <div class="head">
          <div class="title">⚠️ Detectamos doble postulación para el DNI ${escapeHtml(dni)}</div>
          <div class="small text-muted">Selecciona la carrera/registro que deseas consultar.</div>
        </div>
        <div class="body">
          <div class="dup-list">${items}</div>
        </div>
      </div>
    `;

    $banner.querySelectorAll("[data-dup-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-dup-select") || "0", 10);
        const chosen = rows[idx];

        if (!chosen) return;

        window.__PSICO_DUP_CTX = { dni, rows, selectedIndex: idx };

        currentRow = chosen;
        currentSteps = computeSteps(chosen);

        renderStepsList(chosen, currentSteps);
        closeAllDetails(null);
        injectBackToDuplicatesButton();
      });
    });
  }

  function injectBackToDuplicatesButton() {
    const ctx = window.__PSICO_DUP_CTX;

    if (!ctx || !ctx.rows || ctx.rows.length < 2) return;

    const $banner = document.getElementById("bannerRuta");

    if (!$banner) return;
    if ($banner.querySelector("#btnVolverDuplicados")) return;

    const btnHtml = `
      <div class="mb-2">
        <button type="button" class="btn btn-outline-secondary btn-sm" id="btnVolverDuplicados">
          ⬅ Volver a mis otras postulaciones
        </button>
      </div>
    `;

    $banner.insertAdjacentHTML("afterbegin", btnHtml);

    $banner.querySelector("#btnVolverDuplicados")?.addEventListener("click", () => {
      renderDuplicatePicker(ctx.dni, ctx.rows);
    });
  }

  // =========================
  // Render principal
  // =========================
  function renderStepsList(row, steps) {
    const $banner = document.getElementById("bannerRuta");

    if (!$banner) return;

    $banner.classList.remove("d-none");
    $banner.innerHTML = buildHeader(row, steps);

    const list = $banner.querySelector("#stepList");

    if (!list) return;

    list.innerHTML = steps.map((s, i) => buildStepCard(s, i)).join("");

    list.onclick = (e) => {
      const btn = e.target.closest("button");

      if (!btn) return;

      const action = btn.getAttribute("data-action");
      const idx = parseInt(btn.getAttribute("data-step-idx") || "-1", 10);

      if (Number.isNaN(idx) || idx < 0) return;

      if (action === "detail") renderDetail(idx);
    };
  }

  // =========================
  // No encontrado
  // =========================
  function renderNoEncontrado(dni) {
    const $banner = document.getElementById("bannerRuta");

    if (!$banner) return;

    $banner.classList.remove("d-none");

    $banner.innerHTML = `
      <div class="nf-card mt-3">
        <div class="alert alert-warning mb-3">
          <b>No encontramos programación de cita para este DNI.</b><br>
          <span class="small">Para ayudarte más rápido, indícanos tus datos. Nombre completo y carrera son obligatorios.</span>
        </div>

        <div class="nf-grid">
          <div>
            <label class="form-label small mb-1">Nombre completo <span class="text-danger">*</span></label>
            <input class="form-control" id="nfNameText" placeholder="Ej.: Juan Carlos Pérez Quispe">
          </div>

          <div>
            <label class="form-label small mb-1">Carrera a la que postulas <span class="text-danger">*</span></label>
            <input class="form-control" id="nfCareerText" placeholder="Ej.: Educación / Derecho / Psicología / Ing. Civil / Sistemas">
          </div>
        </div>

        <div class="nf-actions">
          <button class="btn btn-outline-primary" id="nfInsNo" disabled>🧾 No estoy seguro / No finalicé</button>
          <button class="btn btn-success" id="nfInsYes" disabled>✅ Sí finalicé mi inscripción</button>
        </div>

        <div class="small text-muted mt-3">
          Si tu inscripción no está finalizada, primero se debe completar el registro para generar tu cita.
        </div>

        <div class="nf-contact-grid">
          <div class="nf-contact">
            <h6>Inscripción</h6>
            <div class="small">Consultas sobre estado de inscripción</div>
            <div class="mt-2"><b>991 126 082</b></div>
          </div>
          <div class="nf-contact">
            <h6>Educación / Derecho</h6>
            <div class="small">Carreras de Educación, Derecho y afines</div>
            <div class="mt-2"><b>991 124 403</b></div>
          </div>
          <div class="nf-contact">
            <h6>Atención general</h6>
            <div class="small">Consultas generales sobre citas</div>
            <div class="mt-2"><b>951 301 916</b></div>
          </div>
        </div>
      </div>
    `;

    const $name = document.getElementById("nfNameText");
    const $career = document.getElementById("nfCareerText");
    const $btnNo = document.getElementById("nfInsNo");
    const $btnYes = document.getElementById("nfInsYes");

    function updateButtonsState() {
      const nameVal = sanitizeText($name?.value || "");
      const careerVal = sanitizeText($career?.value || "");

      const okName = nameVal.length >= 5;
      const okCareer = careerVal.length >= 3;
      const ok = okName && okCareer;

      if ($btnNo) $btnNo.disabled = !ok;
      if ($btnYes) $btnYes.disabled = !ok;

      $name?.classList.toggle("is-invalid", !okName && nameVal.length > 0);
      $career?.classList.toggle("is-invalid", !okCareer && careerVal.length > 0);
    }

    function getDataOrFail() {
      const nameText = sanitizeText($name?.value || "");
      const careerText = sanitizeText($career?.value || "");

      if (nameText.length < 5) {
        $name?.classList.add("is-invalid");
        $name?.focus();
        return null;
      }

      if (careerText.length < 3) {
        $career?.classList.add("is-invalid");
        $career?.focus();
        return null;
      }

      $name?.classList.remove("is-invalid");
      $career?.classList.remove("is-invalid");

      return { nameText, careerText };
    }

    updateButtonsState();

    $name?.addEventListener("input", updateButtonsState);
    $career?.addEventListener("input", updateButtonsState);

    $career?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        updateButtonsState();
        if (!$btnYes.disabled) $btnYes.click();
      }
    });

    $btnNo?.addEventListener("click", () => {
      const data = getDataOrFail();

      if (!data) return;

      const msg = `Hola, soy ${data.nameText}.
Consulté mi DNI ${dni} y tengo dudas sobre mi INSCRIPCIÓN (no estoy seguro(a) si está FINALIZADA).
Carrera: ${data.careerText}.
¿Podría ayudarme a verificar mi estado de inscripción, por favor?`;

      window.open(
        `https://wa.me/${WA_NUMERO_INSCRIPCION}?text=${encodeURIComponent(msg)}`,
        "_blank"
      );
    });

    $btnYes?.addEventListener("click", () => {
      const data = getDataOrFail();

      if (!data) return;

      const { route } = classifyRouteByCareerText(data.careerText);
      const waNumber = route === "EDU" ? WA_NUMERO_EDU : WA_NUMERO_DEFAULT;

      const msg = `Hola, soy ${data.nameText}.
Consulté mi DNI ${dni}. Mi INSCRIPCIÓN ya está FINALIZADA, pero aún no me aparece la programación de cita psicológica.
Carrera: ${data.careerText}.
¿Podrían verificar mi registro y confirmarme cuándo se asignará la cita?`;

      window.open(
        `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`,
        "_blank"
      );
    });
  }

  // =========================
  // Buscar DNI
  // =========================
  async function buscar() {
    const $dni = document.getElementById("dniInput");
    const $banner = document.getElementById("bannerRuta");
    const $media = document.getElementById("mediaRuta");

    window.__PSICO_DUP_CTX = null;

    let dni = cleanDNI($dni?.value || "");

    if (dni.length > 0 && dni.length < 8) {
      dni = dni.padStart(8, "0");
      if ($dni) $dni.value = dni;
    }

    if (dni.length > 8) {
      dni = dni.slice(0, 8);
      if ($dni) $dni.value = dni;
    }

    if (!dni) return alert("Ingresa un DNI.");
    if (!isValidDNI(dni)) return alert("El DNI debe tener 8 dígitos (ej.: 07232123).");

    try {
      if ($banner) {
        $banner.classList.remove("d-none");
        $banner.innerHTML = `<div class="alert alert-info mt-3">Buscando DNI <b>${escapeHtml(dni)}</b>…</div>`;
      }

      if ($media) $media.innerHTML = "";

      const rows = await loadAllByDNI(dni);

      if (!rows || rows.length === 0) {
        renderNoEncontrado(dni);
        return;
      }

      if (rows.length >= 2) {
        renderDuplicatePicker(dni, rows);
        return;
      }

      currentRow = rows[0];
      currentSteps = computeSteps(currentRow);

      renderStepsList(currentRow, currentSteps);
      closeAllDetails(null);
    } catch (err) {
      console.error(err);

      if ($banner) {
        $banner.classList.remove("d-none");
        $banner.innerHTML = `
          <div class="alert alert-danger mt-3">
            Ocurrió un error al cargar las citas.<br>
            Intenta actualizar la página.
          </div>
        `;
      }
    }
  }

  // =========================
  // Init
  // =========================
  injectOnceCSS();

  document.addEventListener("DOMContentLoaded", () => {
    const $btnBuscar = document.getElementById("btnBuscarDNI");
    const $dni = document.getElementById("dniInput");

    $btnBuscar?.addEventListener("click", buscar);

    $dni?.addEventListener("input", () => {
      const v = cleanDNI($dni.value).slice(0, 8);

      if ($dni.value !== v) $dni.value = v;
    });

    $dni?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") buscar();
    });
  });
})();