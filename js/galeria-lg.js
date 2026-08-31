document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("gallery-container");
  const totalCount = document.getElementById("totalCount");
  const rangeLabel = document.getElementById("rangeLabel");
  const pageLabel = document.getElementById("pageLabel");
  const btnPrev = document.getElementById("btnPrev");
  const btnNext = document.getElementById("btnNext");

  if (!container) return;

  // ✅ Cambia esto a 8, 12, etc.
  const PAGE_SIZE = 6;

  let allItems = [];
  let page = 1;
  let lgInstance = null;

  try {
    const res = await fetch("../../data/galeria.json", { cache: "no-store" });
    const data = await res.json();

    // Soporta: [ ... ] o { items: [...] }
    allItems = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);

    // Orden cronológico (por fecha ASC). Los vacíos se van al final.
    allItems.sort((a, b) => parseDateSafe(a.date) - parseDateSafe(b.date));

    totalCount.textContent = String(allItems.length);

    btnPrev.addEventListener("click", () => {
      if (page > 1) { page--; render(); }
    });

    btnNext.addEventListener("click", () => {
      const totalPages = Math.max(1, Math.ceil(allItems.length / PAGE_SIZE));
      if (page < totalPages) { page++; render(); }
    });

    render();

  } catch (e) {
    console.error(e);
    container.innerHTML = `
      <div class="alert alert-danger mb-0">
        Error cargando la galería. Revisa <b>/data/galeria.json</b> y que sea un arreglo <b>[...]</b>.
      </div>`;
  }

  function render() {
    const total = allItems.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > totalPages) page = totalPages;

    const startIdx = (page - 1) * PAGE_SIZE;
    const endIdx = Math.min(total, startIdx + PAGE_SIZE);
    const slice = allItems.slice(startIdx, endIdx);

    pageLabel.textContent = `Página ${page} de ${totalPages}`;
    rangeLabel.textContent = total ? `${startIdx + 1}–${endIdx}` : "0";

    btnPrev.disabled = page <= 1;
    btnNext.disabled = page >= totalPages;

    // Destroy instancia anterior (si existe)
    if (lgInstance) {
      try { lgInstance.destroy(true); } catch {}
      lgInstance = null;
    }

    container.innerHTML = slice.map(buildItemHTML).join("");

    // Init lightGallery
    lgInstance = lightGallery(container, {
      speed: 450,
      selector: ".gallery-item",
      plugins: [lgThumbnail, lgZoom, lgVideo],
      thumbnail: true,
      zoom: true,
      videojs: false,
      download: false
    });

    // GA4 opcional
    try {
      if (typeof gtag === "function") {
        gtag("event", "galeria_page_view", { page, page_size: PAGE_SIZE, total });
      }
    } catch {}
  }

  function buildItemHTML(it) {
    const title = it.title || "Recuerdo CEPRE";
    const desc = it.desc || "";
    const meta = [it.date, it.cycle, it.campus].filter(Boolean).join(" · ");

    const subHtml = `
      <h4>${escapeHtml(title)}</h4>
      <p>${escapeHtml(desc)}</p>
      <small>${escapeHtml(meta)}</small>
    `;

    const type = String(it.type || "image").toLowerCase();
    const thumb = it.thumb || it.poster || it.src || "";

    const icon = type === "video" ? "🎥" : "📷";
    const typeLabel = type === "video" ? "Video" : "Foto";

    if (type === "video") {
      // YouTube/Vimeo
      if (isYoutube(it.src) || isVimeo(it.src)) {
        return `
          <a class="gallery-item" data-src="${escapeAttr(it.src)}" data-sub-html="${escapeAttr(subHtml)}">
            <div class="item-wrap">
              <span class="type-badge">${icon} ${typeLabel}</span>
              <img class="img-fluid" src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy">
            </div>
          </a>
        `;
      }

      // Video local (mp4/webm)
      const videoType = it.videoType || guessMimeFromExt(it.src) || "video/mp4";
      const videoData = {
        source: [{ src: it.src, type: videoType }],
        attributes: { preload: false, controls: true, playsinline: true }
      };

      return `
        <a class="gallery-item"
           data-video='${escapeAttr(JSON.stringify(videoData))}'
           data-poster="${escapeAttr(thumb)}"
           data-sub-html="${escapeAttr(subHtml)}">
          <div class="item-wrap">
            <span class="type-badge">${icon} ${typeLabel}</span>
            <img class="img-fluid" src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy">
          </div>
        </a>
      `;
    }

    // Imagen
    return `
    <a class="gallery-item story-card"
      data-src="${escapeAttr(it.src)}"
      data-sub-html="${escapeAttr(subHtml)}">

      <div class="story-media">
        <span class="story-badge">${icon} ${typeLabel}</span>
        <img src="${escapeAttr(thumb)}"
            alt="${escapeAttr(title)}"
            loading="lazy">
      </div>

      <div class="story-body">
        <h6 class="story-title">${escapeHtml(title)}</h6>

        <div class="story-meta">
          <span>📅 ${escapeHtml(fmtDate(it.date))}</span>
          <span>🏫 ${escapeHtml(it.campus || "—")}</span>
          <span>🗓️ ${escapeHtml(it.cycle || "—")}</span>
        </div>

        <p class="story-desc">
          ${escapeHtml(it.desc || "Momento registrado en la CEPRE UPeU.")}
        </p>
      </div>

    </a>
    `;

    
  }

  function parseDateSafe(iso) {
    if (!iso) return Number.POSITIVE_INFINITY;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
  }

  function guessMimeFromExt(path) {
    const p = String(path || "").toLowerCase();
    if (p.endsWith(".mp4")) return "video/mp4";
    if (p.endsWith(".webm")) return "video/webm";
    if (p.endsWith(".ogg") || p.endsWith(".ogv")) return "video/ogg";
    return "";
  }

  function isYoutube(url) {
    const u = String(url || "");
    return u.includes("youtube.com/watch") || u.includes("youtu.be/");
  }

  function isVimeo(url) {
    const u = String(url || "");
    return u.includes("vimeo.com/");
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replaceAll("\n", " ").trim();
  }

  function fmtDate(iso){
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

});
