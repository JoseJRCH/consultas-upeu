<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';
require_once __DIR__ . '/../../app/phone.php';

require_role(['admin','editor']);

function enviarBuilderBotManual(string $telefono, string $mensaje): void
{
    $config = require __DIR__ . '/../../config/app.php';
    $bot = $config['notifications']['builderbot'] ?? [];

    $url = trim((string)($bot['url'] ?? ''));
    $apiKey = trim((string)($bot['api_key'] ?? ''));

    if (($bot['enabled'] ?? false) !== true) {
    throw new RuntimeException('El envío por WhatsApp está desactivado temporalmente por seguridad.');
}

    if ($url === '' || $apiKey === '') {
        throw new RuntimeException('BuilderBot no está configurado en config/app.php.');
    }

    $body = [
        'messages' => [
            'content' => $mensaje,
        ],
        'number' => $telefono,
    ];

    $ch = curl_init($url);

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-api-builderbot: ' . $apiKey,
        ],
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
        CURLOPT_TIMEOUT => 25,
    ]);

    $response = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);

    curl_close($ch);

    if ($response === false || $httpCode < 200 || $httpCode >= 300) {
        throw new RuntimeException('BuilderBot respondió error HTTP ' . $httpCode . ': ' . ($error ?: $response));
    }
}

try {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $id = (int)($input['id'] ?? 0);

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

    if (trim((string)($r['telefono'] ?? '')) === '') {
        json_response(false, 'El postulante no tiene teléfono registrado.', null, 400);
    }

    $payload = plantillaSegunEstadoProfesional($r);

    if (($payload['enviar'] ?? false) !== true) {
        json_response(false, $payload['motivo'] ?? 'No corresponde enviar notificación.', $payload, 400);
    }

    $telefono = normalizarTelefonoPeru((string)$r['telefono']);

    if (strlen($telefono) < 11) {
        json_response(false, 'Teléfono inválido para WhatsApp.', [
            'telefono_original' => $r['telefono'],
            'telefono_normalizado' => $telefono,
        ], 400);
    }

    $stmtDup = $pdo->prepare("
        SELECT id
        FROM notification_queue
        WHERE postulante_id = ?
          AND tipo = ?
          AND estado = 'ENVIADO'
        LIMIT 1
    ");
    $stmtDup->execute([(int)$r['id'], $payload['tipo']]);

    if ($stmtDup->fetch()) {
        json_response(false, 'Este postulante ya tiene una notificación enviada para este tipo de entrevista.', null, 409);
    }

    enviarBuilderBotManual($telefono, (string)$payload['mensaje']);

    $stmtLog = $pdo->prepare("
        INSERT INTO notification_queue
        (postulante_id, tipo, canal, destino, payload_json, estado, provider, sent_at)
        VALUES (?, ?, ?, ?, ?, 'ENVIADO', ?, NOW())
    ");

    $stmtLog->execute([
        (int)$r['id'],
        (string)$payload['tipo'],
        'manual',
        $telefono,
        json_encode([
            'titulo' => $payload['titulo'],
            'mensaje' => $payload['mensaje'],
        ], JSON_UNESCAPED_UNICODE),
        'builderbot',
    ]);

    json_response(true, 'Notificación enviada correctamente.', [
        'postulante_id' => (int)$r['id'],
        'dni' => $r['dni'],
        'nombre' => $r['nombre'],
        'telefono' => $telefono,
        'tipo' => $payload['tipo'],
    ]);
} catch (Throwable $e) {
    json_response(false, 'Error al enviar notificación: ' . $e->getMessage(), null, 500);
}