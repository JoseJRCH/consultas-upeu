document.addEventListener("DOMContentLoaded", async () => {
  const root = document.getElementById("galeriaPreview");
  if (!root) return;

  try {
    const res = await fetch("data/galeria.json", { cache: "no-store" });
    const data = await res.json();
    const items = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);

    // Orden cronológico por date (vacíos al final)
    items.sort((a,b) => parseDateSafe(a.date) - parseDateSafe(b.date));

    // Mostrar últimos 6
    const last = items.slice(-3).reverse(); // reverse para ver lo más reciente arriba

    root.innerHTML = last.map(it => {
      const title = esc(it.title || "Recuerdo CEPRE");
      const type = String(it.type || "image").toLowerCase();
      const icon = type === "video" ? "🎥 Video" : "📷 Foto";

      // thumb: si es video usa poster/thumb, si es imagen usa thumb/src
      const img = it.thumb || it.poster || it.src || "";

      // Al hacer click manda a la galería completa
      // (si luego quieres abrir directo en ese item, también se puede)
      return `
        <a class="gprev" href="page/galery/index.html">
          <div class="wrap">
            <span class="badge-type">${icon}</span>
            <img src="${escAttr(img)}" alt="${title}" loading="lazy">
          </div>
          <div class="body">
            <p class="title">${title}</p>
            <div class="meta">
              <span>📅 ${esc(fmtDate(it.date))}</span>
              <span>🏫 ${esc(it.campus || "—")}</span>
              <span>🗓️ ${esc(it.cycle || "—")}</span>
            </div>
          </div>
        </a>
      `;
    }).join("");

  } catch (e) {
    console.error(e);
    root.innerHTML = `<div class="text-muted">No se pudo cargar la galería.</div>`;
  }

  function parseDateSafe(iso){
    if (!iso) return Number.POSITIVE_INFINITY;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
  }

  function fmtDate(iso){
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    const dd = String(d.getDate()).padStart(2,"0");
    const mm = String(d.getMonth()+1).padStart(2,"0");
    const yy = d.getFullYear();
    return `${dd}/${mm}/${yy}`;
  }

  function esc(s){
    return String(s ?? "")
      .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
      .replaceAll('"',"&quot;").replaceAll("'","&#039;");
  }
  function escAttr(s){
    return esc(s).replaceAll("\n"," ").trim();
  }
});
