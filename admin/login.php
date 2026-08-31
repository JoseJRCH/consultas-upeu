<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login Admin</title>
  <link rel="stylesheet" href="/admin/assets/admin.css?v=10">
</head>
<body>
  <div class="login-shell">
    <div class="login-card">
      <div style="font-size:40px;font-weight:800;margin-bottom:6px;">CRM Entrevistas</div>
      <div class="muted" style="margin-bottom:22px;">Ingreso al panel administrativo</div>

      <form id="loginForm">
        <label>Usuario</label>
        <input type="text" id="usuario" required>

        <label>Contraseña</label>
        <input type="password" id="clave" required>

        <button type="submit" class="btn">Ingresar</button>
      </form>

      <div id="msg" class="msg"></div>

      <div style="margin-top:18px" class="muted">
        Usa tu cuenta administrativa para gestionar postulantes, importaciones y notificaciones.
      </div>
    </div>
  </div>

  <script src="/admin/assets/login.js?v=10"></script>
</body>
</html>