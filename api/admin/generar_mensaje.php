<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';

require_role(['admin','editor','psicologo','visor']);

$id = (int)($_GET['id'] ?? 0);

if ($id <= 0) {
    json_response(false, 'ID inválido.', null, 400);
}

$pdo = DB::conn();
$stmt = $pdo->prepare("SELECT * FROM postulantes WHERE id = ? AND estado_registro='ACTIVO' LIMIT 1");
$stmt->execute([$id]);
$row = $stmt->fetch();

if (!$row) {
    json_response(false, 'No se encontró el postulante.', null, 404);
}

$payload = plantillaSegunEstado($row);

json_response(true, 'Mensaje generado.', [
    'id' => $row['id'],
    'dni' => $row['dni'],
    'nombre' => $row['nombre'],
    'telefono' => $row['telefono'],
    'email' => $row['email'],
    'estado' => estadoLabel(estadoProgramacion($row)),
    'titulo' => $payload['titulo'],
    'mensaje' => $payload['mensaje']
]);