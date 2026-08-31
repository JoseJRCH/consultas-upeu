const form = document.getElementById('loginForm');
const msg = document.getElementById('msg');

function showMsg(text, type = 'error') {
  msg.className = `msg show ${type}`;
  msg.textContent = text;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const usuario = document.getElementById('usuario').value.trim();
  const clave = document.getElementById('clave').value.trim();

  try {
    const resp = await fetch('/api/auth/login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, clave })
    });

    const data = await resp.json();

    if (!resp.ok || !data.ok) {
      showMsg(data.mensaje || 'No se pudo iniciar sesión');
      return;
    }

    location.href = '/admin/dashboard.php';
  } catch (e) {
    showMsg(e.message || 'Error inesperado');
  }
});