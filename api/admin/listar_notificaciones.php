<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','visor']);

$pdo = DB::conn();
$rows = $pdo->query("
    SELECT nq.*, p.dni, p.nombre, p.carrera
    FROM notification_queue nq
    JOIN postulantes p ON p.id = nq.postulante_id
    ORDER BY nq.id DESC
    LIMIT 200
")->fetchAll();

$rows = array_map(function($r) {
    $r['payload'] = json_decode($r['payload_json'], true);
    unset($r['payload_json']);
    return $r;
}, $rows);

json_response(true, 'Notificaciones listadas.', $rows);