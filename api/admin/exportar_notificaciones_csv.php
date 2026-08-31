<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','visor']);

$pdo = DB::conn();
$rows = $pdo->query("
    SELECT nq.id, nq.tipo, nq.destino, nq.estado, nq.payload_json, p.dni, p.nombre, p.carrera
    FROM notification_queue nq
    JOIN postulantes p ON p.id = nq.postulante_id
    ORDER BY nq.id DESC
")->fetchAll();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename=notificaciones_export.csv');

$out = fopen('php://output', 'w');
fputcsv($out, ['id','tipo','dni','nombre','carrera','destino','estado','titulo','mensaje'], ';');

foreach ($rows as $r) {
    $payload = json_decode($r['payload_json'], true) ?: [];
    fputcsv($out, [
        $r['id'],
        $r['tipo'],
        $r['dni'],
        $r['nombre'],
        $r['carrera'],
        $r['destino'],
        $r['estado'],
        $payload['titulo'] ?? '',
        $payload['mensaje'] ?? '',
    ], ';');
}

fclose($out);
exit;