<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';

$input = json_decode(file_get_contents('php://input'), true) ?? [];

$usuario = trim((string)($input['usuario'] ?? ''));
$clave = trim((string)($input['clave'] ?? ''));

if ($usuario === '' || $clave === '') {
    json_response(false, 'Usuario y contraseña son obligatorios.', null, 400);
}

$pdo = DB::conn();
$stmt = $pdo->prepare("SELECT id, nombre, usuario, password_hash, rol, activo FROM admin_users WHERE usuario = ? LIMIT 1");
$stmt->execute([$usuario]);
$user = $stmt->fetch();

if (!$user || (int)$user['activo'] !== 1 || !password_verify($clave, $user['password_hash'])) {
    json_response(false, 'Credenciales inválidas.', null, 401);
}

$_SESSION['admin_user'] = [
    'id' => (int)$user['id'],
    'nombre' => $user['nombre'],
    'usuario' => $user['usuario'],
    'rol' => $user['rol'],
];

json_response(true, 'Sesión iniciada.', $_SESSION['admin_user']);