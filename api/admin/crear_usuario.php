<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin']);

$input = json_decode(file_get_contents('php://input'), true) ?? [];

$nombre = trim((string)($input['nombre'] ?? ''));
$usuario = trim((string)($input['usuario'] ?? ''));
$clave = trim((string)($input['clave'] ?? ''));
$rol = trim((string)($input['rol'] ?? 'visor'));

if ($nombre === '' || $usuario === '' || $clave === '') {
    json_response(false, 'Todos los campos son obligatorios.', null, 400);
}

if (!in_array($rol, ['admin','editor','psicologo','visor'], true)) {
    json_response(false, 'Rol inválido.', null, 400);
}

$pdo = DB::conn();

$stmt = $pdo->prepare("SELECT id FROM admin_users WHERE usuario = ? LIMIT 1");
$stmt->execute([$usuario]);
if ($stmt->fetch()) {
    json_response(false, 'El usuario ya existe.', null, 409);
}

$stmt = $pdo->prepare("
    INSERT INTO admin_users (nombre, usuario, password_hash, rol, activo)
    VALUES (?, ?, ?, ?, 1)
");
$stmt->execute([
    $nombre,
    $usuario,
    password_hash($clave, PASSWORD_DEFAULT),
    $rol
]);

json_response(true, 'Usuario creado correctamente.');