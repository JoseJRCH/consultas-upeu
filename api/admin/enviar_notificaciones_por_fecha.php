<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';
require_once __DIR__ . '/../../app/phone.php';

require_role(['admin','editor']);

function enviarBuilderBotFecha(string $telefono, string $mensaje): void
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
    $fecha = trim((string)($input['fecha'] ?? ''));

    if ($fecha === '') {
        json_response(false, 'Fecha requerida.', null, 400);
    }

    $fechaNormalizada = fechaNormalizada($fecha);

    if ($fechaNormalizada === null) {
        json_response(false, 'Formato de fecha inválido.', null, 400);
    }

    if (!fechaValidaFutura($fechaNormalizada)) {
        json_response(false, 'La fecha seleccionada ya pasó o no es vigente.', null, 400);
    }

    $pdo = DB::conn();

    $stmt = $pdo->query("
        SELECT *
        FROM postulantes
        WHERE estado_registro = 'ACTIVO'
        ORDER BY nombre ASC
    ");

    $rows = $stmt->fetchAll();

    $enviados = 0;
    $omitidos = 0;
    $errores = [];

    foreach ($rows as $r) {
        $coincideFecha1 = fechaIgual($r['fecha1'] ?? '', $fechaNormalizada);
        $coincideFecha2 = fechaIgual($r['fecha2'] ?? '', $fechaNormalizada);

        if (!$coincideFecha1 && !$coincideFecha2) {
            continue;
        }

        if (trim((string)($r['telefono'] ?? '')) === '') {
            $omitidos++;
            $errores[] = [
                'dni' => $r['dni'] ?? '',
                'motivo' => 'Sin teléfono',
            ];
            continue;
        }

        $payload = plantillaSegunEstadoProfesional($r);

        if (($payload['enviar'] ?? false) !== true) {
            $omitidos++;
            $errores[] = [
                'dni' => $r['dni'] ?? '',
                'motivo' => $payload['motivo'] ?? 'No corresponde enviar',
            ];
            continue;
        }

        $telefono = normalizarTelefonoPeru((string)$r['telefono']);

        if (strlen($telefono) < 11) {
            $omitidos++;
            $errores[] = [
                'dni' => $r['dni'] ?? '',
                'motivo' => 'Teléfono inválido',
            ];
            continue;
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
            $omitidos++;
            $errores[] = [
                'dni' => $r['dni'] ?? '',
                'motivo' => 'Ya tenía notificación enviada',
            ];
            continue;
        }

        try {
            enviarBuilderBotFecha($telefono, (string)$payload['mensaje']);

            $stmtLog = $pdo->prepare("
                INSERT INTO notification_queue
                (postulante_id, tipo, canal, destino, payload_json, estado, provider, sent_at)
                VALUES (?, ?, ?, ?, ?, 'ENVIADO', ?, NOW())
            ");

            $stmtLog->execute([
                (int)$r['id'],
                (string)$payload['tipo'],
                'fecha',
                $telefono,
                json_encode([
                    'titulo' => $payload['titulo'],
                    'mensaje' => $payload['mensaje'],
                    'fecha_envio' => $fechaNormalizada,
                ], JSON_UNESCAPED_UNICODE),
                'builderbot',
            ]);

            $enviados++;

            usleep(900000);
        } catch (Throwable $e) {
            $omitidos++;
            $errores[] = [
                'dni' => $r['dni'] ?? '',
                'motivo' => $e->getMessage(),
            ];
        }
    }

    json_response(true, 'Proceso finalizado.', [
        'fecha' => $fechaNormalizada,
        'enviados' => $enviados,
        'omitidos' => $omitidos,
        'errores' => $errores,
    ]);
} catch (Throwable $e) {
    json_response(false, 'Error al enviar por fecha: ' . $e->getMessage(), null, 500);
}