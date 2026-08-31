const importMsg = document.getElementById('msg');
const importForm = document.getElementById('importForm');
const resultado = document.getElementById('resultado');
const resultadoPreview = document.getElementById('resultadoPreview');
const previewCsv = document.getElementById('previewCsv');
const archivoCsv = document.getElementById('archivoCsv');

archivoCsv.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) {
    previewCsv.textContent = '';
    return;
  }

  const text = await file.text();
  previewCsv.textContent = text.split(/\r?\n/).slice(0, 12).join('\n');
});

document.getElementById('btnClearPreview').addEventListener('click', () => {
  archivoCsv.value = '';
  previewCsv.textContent = '';
  resultadoPreview.textContent = '';
  resultado.textContent = '';
});

document.getElementById('btnPreviewImport').addEventListener('click', async () => {
  const file = archivoCsv.files[0];
  if (!file) {
    showMsg(importMsg, 'Selecciona un archivo CSV');
    return;
  }

  const fd = new FormData();
  fd.append('archivoCsv', file);

  const resp = await fetch('/api/admin/preview_csv_mysql.php', {
    method: 'POST',
    body: fd
  });
  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(importMsg, data.mensaje || 'No se pudo generar la vista previa');
    resultadoPreview.textContent = JSON.stringify(data, null, 2);
    return;
  }

  showMsg(importMsg, 'Vista previa generada.', 'ok');
  resultadoPreview.textContent = JSON.stringify(data.data || {}, null, 2);
});

importForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const file = archivoCsv.files[0];
  if (!file) {
    showMsg(importMsg, 'Selecciona un archivo CSV');
    return;
  }

  const fd = new FormData();
  fd.append('archivoCsv', file);

  const resp = await fetch('/api/admin/importar_csv_mysql.php', {
    method: 'POST',
    body: fd
  });

  const data = await resp.json();

  if (!resp.ok || !data.ok) {
    showMsg(importMsg, data.mensaje || 'No se pudo importar');
    resultado.textContent = JSON.stringify(data, null, 2);
    return;
  }

  showMsg(importMsg, data.mensaje || 'Importado correctamente', 'ok');
  resultado.textContent = JSON.stringify(data.data || {}, null, 2);
});

(async () => {
  const user = await adminMe();
  if (!user) return;
})();