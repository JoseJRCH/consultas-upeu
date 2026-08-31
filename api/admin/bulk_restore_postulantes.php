<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$ids = $input['ids'] ?? [];

$ids = array_values(array_filter(array_map('intval', $ids), fn($v) => $v > 0));

if (!$ids) {
    json_response(false, 'No se recibieron IDs válidos.', null, 400);
}

$pdo = DB::conn();
$placeholders = implode(',', array_fill(0, count($ids), '?'));

$stmt = $pdo->prepare("UPDATE postulantes SET estado_registro='ACTIVO' WHERE id IN ($placeholders)");
$stmt->execute($ids);

json_response(true, 'Registros restaurados correctamente.', [
    'afectados' => count($ids)
]);