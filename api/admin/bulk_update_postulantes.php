<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor']);

$input = json_decode(file_get_contents('php://input'), true) ?? [];

$ids = $input['ids'] ?? [];
$ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($v) => $v > 0)));

$changes = $input['changes'] ?? [];

if (!$ids) {
    json_response(false, 'No se recibieron IDs válidos.', null, 400);
}

if (!is_array($changes) || !$changes) {
    json_response(false, 'No se recibieron cambios.', null, 400);
}

$allowed = [
    'sede',
    'psicologo1',
    'psicologo2',
    'condicion1',
    'condicion2',
    'fecha1',
    'hora1',
    'lugar1',
    'fecha2',
    'hora2',
    'lugar2',
    'observacion_admin'
];

$setParts = [];
$params = [];

foreach ($changes as $field => $value) {
    if (!in_array($field, $allowed, true)) {
        continue;
    }

    $setParts[] = "{$field} = ?";
    $params[] = trim((string)$value);
}

if (!$setParts) {
    json_response(false, 'No hay campos permitidos para actualizar.', null, 400);
}

$placeholders = implode(',', array_fill(0, count($ids), '?'));
$params = array_merge($params, $ids);

$sql = "UPDATE postulantes
        SET " . implode(', ', $setParts) . "
        WHERE estado_registro='ACTIVO'
          AND id IN ($placeholders)";

$pdo = DB::conn();
$stmt = $pdo->prepare($sql);
$stmt->execute($params);

json_response(true, 'Actualización masiva aplicada correctamente.', [
    'afectados' => count($ids),
    'ids' => $ids,
    'campos' => array_keys($changes)
]);