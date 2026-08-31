(async function () {
  async function adminMe() {
    try {
      const resp = await fetch('/api/auth/me.php?_=' + Date.now(), { cache: 'no-store' });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        location.href = '/admin/login.php';
        return null;
      }

      const user = data.data;
      const userName = document.getElementById('userName');
      const userRole = document.getElementById('userRole');

      if (userName) userName.textContent = user.nombre || 'Usuario';
      if (userRole) userRole.textContent = `${user.usuario || ''} · ${user.rol || ''}`;

      return user;
    } catch (err) {
      console.error('Error en adminMe:', err);
      location.href = '/admin/login.php';
      return null;
    }
  }

  function showMsg(el, text, type = 'error') {
    if (!el) return;
    el.className = `msg show ${type}`;
    el.textContent = text;
  }

  function badgeForState(label) {
    const map = {
      'Sin programación': 'gray',
      'Primera programada': 'blue',
      'Primera completada': 'green',
      'Segunda programada': 'yellow',
      'Segunda completada': 'green',
      'Ambas programadas': 'purple',
      'Proceso completado': 'green',
      'Proceso en curso': 'gray'
    };
    const cls = map[label] || 'gray';
    return `<span class="badge ${cls}">${label}</span>`;
  }

  async function doLogout() {
    try {
      const resp = await fetch('/api/auth/logout.php', {
        method: 'POST',
        cache: 'no-store'
      });

      let data = null;
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        data = await resp.json();
      }

      if (!resp.ok || (data && !data.ok)) {
        console.error('No se pudo cerrar sesión', data);
      }

      location.href = '/admin/login.php';
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
      location.href = '/admin/login.php';
    }
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', doLogout);
  }

  window.adminMe = adminMe;
  window.showMsg = showMsg;
  window.badgeForState = badgeForState;
})();