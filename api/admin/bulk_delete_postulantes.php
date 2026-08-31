<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$ids = $input['ids'] ?? [];

$ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($v) => $v > 0)));

if (!$ids) {
    json_response(false, 'No se recibieron IDs válidos para borrado masivo.', null, 400);
}

$pdo = DB::conn();
$placeholders = implode(',', array_fill(0, count($ids), '?'));

$stmt = $pdo->prepare("
    UPDATE postulantes
    SET estado_registro='ELIMINADO'
    WHERE estado_registro='ACTIVO'
      AND id IN ($placeholders)
");
$stmt->execute($ids);

json_response(true, 'Borrado masivo aplicado correctamente.', [
    'afectados' => count($ids),
    'ids' => $ids
]);