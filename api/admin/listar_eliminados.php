<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$pdo = DB::conn();
$rows = $pdo->query("
    SELECT *
    FROM postulantes
    WHERE estado_registro = 'ELIMINADO'
    ORDER BY updated_at DESC
    LIMIT 300
")->fetchAll();

json_response(true, 'Eliminados listados.', $rows);