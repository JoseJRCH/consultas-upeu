<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','visor']);

$pdo = DB::conn();
$rows = $pdo->query("
    SELECT *
    FROM importaciones
    ORDER BY numero_importacion DESC, id DESC
    LIMIT 500
")->fetchAll();

json_response(true, 'Importaciones listadas.', $rows);