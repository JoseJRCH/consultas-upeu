<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

$user = require_role(['admin', 'editor', 'psicologo']);

try {
    $input = json_decode(file_get_contents('php://input'), true);

    if (!is_array($input)) {
        json_response(false, 'Solicitud inválida.', null, 400);
    }

    $id = (int)($input['id'] ?? 0);

    if ($id <= 0) {
        json_response(false, 'ID inválido.', null, 400);
    }

    $pdo = DB::conn();

    $stmt = $pdo->prepare("
        SELECT *
        FROM postulantes
        WHERE id = ?
        LIMIT 1
    ");
    $stmt->execute([$id]);
    $actual = $stmt->fetch();

    if (!$actual) {
        json_response(false, 'No se encontró el registro.', null, 404);
    }

    /**
     * Si el usuario es psicólogo, solo puede actualizar condiciones y observación.
     * No debe tocar nombre, carrera, teléfono, email, sede ni programación.
     */
    if (($user['rol'] ?? '') === 'psicologo') {
        $condicion1 = trim((string)($input['condicion1'] ?? ($actual['condicion1'] ?? '')));
        $condicion2 = trim((string)($input['condicion2'] ?? ($actual['condicion2'] ?? '')));
        $observacionAdmin = trim((string)($input['observacion_admin'] ?? ($actual['observacion_admin'] ?? '')));

        $stmt = $pdo->prepare("
            UPDATE postulantes
            SET
                condicion1 = ?,
                condicion2 = ?,
                observacion_admin = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $condicion1,
            $condicion2,
            $observacionAdmin,
            $id
        ]);

        json_response(true, 'Registro actualizado por psicólogo.');
    }

    /**
     * Admin / Editor.
     */
    $nombre = trim((string)($input['nombre'] ?? ($actual['nombre'] ?? '')));
    $carrera = trim((string)($input['carrera'] ?? ($actual['carrera'] ?? '')));

    $telefono = preg_replace(
        '/\D+/',
        '',
        (string)($input['telefono'] ?? ($actual['telefono'] ?? ''))
    ) ?? '';

    $email = trim((string)($input['email'] ?? ($actual['email'] ?? '')));

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(false, 'El correo ingresado no es válido.', null, 400);
    }

    $sede = trim((string)($input['sede'] ?? ($actual['sede'] ?? '')));

    $fecha1 = trim((string)($input['fecha1'] ?? ($actual['fecha1'] ?? '')));
    $hora1 = trim((string)($input['hora1'] ?? ($actual['hora1'] ?? '')));
    $lugar1 = trim((string)($input['lugar1'] ?? ($actual['lugar1'] ?? '')));
    $psicologo1 = trim((string)($input['psicologo1'] ?? ($actual['psicologo1'] ?? '')));
    $condicion1 = trim((string)($input['condicion1'] ?? ($actual['condicion1'] ?? '')));

    $fecha2 = trim((string)($input['fecha2'] ?? ($actual['fecha2'] ?? '')));
    $hora2 = trim((string)($input['hora2'] ?? ($actual['hora2'] ?? '')));
    $lugar2 = trim((string)($input['lugar2'] ?? ($actual['lugar2'] ?? '')));
    $psicologo2 = trim((string)($input['psicologo2'] ?? ($actual['psicologo2'] ?? '')));
    $condicion2 = trim((string)($input['condicion2'] ?? ($actual['condicion2'] ?? '')));

    $observacionAdmin = trim((string)($input['observacion_admin'] ?? ($actual['observacion_admin'] ?? '')));

    $stmt = $pdo->prepare("
        UPDATE postulantes
        SET
            nombre = ?,
            carrera = ?,
            telefono = ?,
            email = ?,
            sede = ?,
            fecha1 = ?,
            hora1 = ?,
            lugar1 = ?,
            psicologo1 = ?,
            condicion1 = ?,
            fecha2 = ?,
            hora2 = ?,
            lugar2 = ?,
            psicologo2 = ?,
            condicion2 = ?,
            observacion_admin = ?
        WHERE id = ?
    ");

    $stmt->execute([
        $nombre,
        $carrera,
        $telefono,
        $email,
        $sede,
        $fecha1,
        $hora1,
        $lugar1,
        $psicologo1,
        $condicion1,
        $fecha2,
        $hora2,
        $lugar2,
        $psicologo2,
        $condicion2,
        $observacionAdmin,
        $id
    ]);

    json_response(true, 'Registro actualizado correctamente.');
} catch (Throwable $e) {
    json_response(false, 'Error al guardar postulante: ' . $e->getMessage(), null, 500);
}