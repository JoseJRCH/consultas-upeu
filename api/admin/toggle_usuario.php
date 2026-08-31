<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$id = (int)($input['id'] ?? 0);

if ($id <= 0) {
    json_response(false, 'ID inválido.', null, 400);
}

$pdo = DB::conn();

$stmt = $pdo->prepare("UPDATE admin_users SET activo = IF(activo=1,0,1) WHERE id = ?");
$stmt->execute([$id]);

json_response(true, 'Estado del usuario actualizado.');