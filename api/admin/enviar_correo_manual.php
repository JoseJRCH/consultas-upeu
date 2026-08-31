<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';
require_once __DIR__ . '/../../app/email_service.php';

require_role(['admin', 'editor']);

try {
    $input = json_decode(file_get_contents('php://input'), true);

    if (!is_array($input)) {
        json_response(false, 'Solicitud inválida.', null, 400);
    }

    $id = (int)($input['id'] ?? 0);
    $force = !empty($input['force']);

    if ($id <= 0) {
        json_response(false, 'ID inválido.', null, 400);
    }

    $pdo = DB::conn();

    $stmt = $pdo->prepare("
        SELECT *
        FROM postulantes
        WHERE id = ?
          AND estado_registro = 'ACTIVO'
        LIMIT 1
    ");
    $stmt->execute([$id]);
    $r = $stmt->fetch();

    if (!$r) {
        json_response(false, 'Postulante no encontrado o inactivo.', null, 404);
    }

    $email = trim((string)($r['email'] ?? ''));

    if ($email === '') {
        json_response(false, 'El postulante no tiene correo registrado.', null, 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(false, 'El correo registrado no es válido: ' . $email, null, 400);
    }

    $tiposEnviados = $force
        ? []
        : obtenerTiposCorreoEnviadosPorDni($pdo, (string)$r['dni']);

    $payload = plantillaSegunEstadoProfesional($r, $tiposEnviados);

    if (($payload['enviar'] ?? false) !== true) {
        json_response(false, $payload['motivo'] ?? 'No corresponde enviar correo.', $payload, 400);
    }

    if (!$force && correoYaEnviadoDniTipo($pdo, (string)$r['dni'], (string)$payload['tipo'])) {
        json_response(false, 'Este DNI ya tiene correo enviado para este tipo de entrevista. Use “Reenviar prueba” si necesita volver a enviarlo.', [
            'duplicado' => true,
            'dni' => $r['dni'],
            'email' => $email,
            'tipo' => $payload['tipo'],
        ], 409);
    }

    $correo = plantillaCorreoDesdePayload($r, $payload);
    
    enviarCorreoTexto(
        $email,
        (string)$correo['subject'],
        (string)$correo['body'],
        (string)($correo['html_body'] ?? '')
    );

    registrarCorreoEnHistorial(
        $pdo,
        (int)$r['id'],
        (string)$payload['tipo'],
        $email,
        [
            'titulo' => $correo['subject'],
            'mensaje' => $correo['body'],
            'tipo_base' => $payload['tipo'],
            'canal' => $force ? 'email_prueba' : 'email',
            'force' => $force,
        ]
    );

    json_response(true, $force ? 'Correo reenviado como prueba correctamente.' : 'Correo enviado correctamente.', [
        'postulante_id' => (int)$r['id'],
        'dni' => $r['dni'],
        'nombre' => $r['nombre'],
        'email' => $email,
        'tipo' => $payload['tipo'],
        'force' => $force,
    ]);
} catch (Throwable $e) {
    json_response(false, 'Error al enviar correo: ' . $e->getMessage(), null, 500);
}