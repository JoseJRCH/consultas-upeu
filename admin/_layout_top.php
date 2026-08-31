<?php
if (!isset($pageTitle)) $pageTitle = 'Panel';
if (!isset($pageSubtitle)) $pageSubtitle = 'Módulo del sistema';
if (!isset($activeMenu)) $activeMenu = 'dashboard';
if (!isset($pageScript)) $pageScript = '';
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= htmlspecialchars($pageTitle) ?></title>
  <link rel="stylesheet" href="/admin/assets/admin.css?v=11">
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body>
<div class="layout">
  <aside class="sidebar">
    <div class="brand">CRM Entrevistas</div>
    <div class="brand-sub">Gestión administrativa</div>

    <div class="user-box">
      <div class="name" id="userName">Cargando...</div>
      <div class="role" id="userRole">...</div>
    </div>

    <nav class="nav">
      <a href="/admin/dashboard.php" class="<?= $activeMenu === 'dashboard' ? 'active' : '' ?>">📊 Dashboard</a>
      <a href="/admin/postulantes.php" class="<?= $activeMenu === 'postulantes' ? 'active' : '' ?>">👥 Postulantes</a>
      <a href="/admin/importaciones.php" class="<?= $activeMenu === 'importaciones' ? 'active' : '' ?>">📥 Importaciones</a>
      <a href="/admin/importaciones_historico.php" class="<?= $activeMenu === 'historico' ? 'active' : '' ?>">🕘 Historial</a>
      <a href="/admin/notificaciones.php" class="<?= $activeMenu === 'notificaciones' ? 'active' : '' ?>">✉️ Notificaciones</a>
      <a href="/admin/papelera.php" class="<?= $activeMenu === 'papelera' ? 'active' : '' ?>">🗑️ Papelera</a>
      <a href="/admin/usuarios.php" class="<?= $activeMenu === 'usuarios' ? 'active' : '' ?>">🔐 Usuarios</a>
       <a href="/admin/reportes.php" class="<?= $activeMenu === 'reporte' ? 'active' : '' ?>">📅 Reporte</a>
    </nav>

    <div class="sidebar-footer">
      <button id="logoutBtn" class="logout-btn" type="button">Cerrar sesión</button>
    </div>
  </aside>

  <main class="main">
    <div class="page-header">
      <div>
        <h1 class="page-title"><?= htmlspecialchars($pageTitle) ?></h1>
        <div class="page-subtitle"><?= htmlspecialchars($pageSubtitle) ?></div>
      </div>
      <div class="toolbar" id="pageToolbar"></div>
    </div>