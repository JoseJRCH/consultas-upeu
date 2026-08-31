<?php
declare(strict_types=1);

function require_login(): array {
    if (!isset($_SESSION['admin_user'])) {
        json_response(false, 'No autorizado.', null, 401);
    }
    return $_SESSION['admin_user'];
}

function require_role(array $roles): array {
    $user = require_login();
    if (!in_array($user['rol'], $roles, true)) {
        json_response(false, 'No tienes permisos para esta acción.', null, 403);
    }
    return $user;
}