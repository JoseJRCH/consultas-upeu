<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$pdo = DB::conn();
$rows = $pdo->query("
    SELECT id, nombre, usuario, rol, activo, created_at
    FROM admin_users
    ORDER BY id ASC
")->fetchAll();

json_response(true, 'Usuarios listados.', $rows);