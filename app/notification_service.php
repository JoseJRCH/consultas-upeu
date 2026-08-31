<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/phone.php';

class NotificationService
{
    public static function queue(int $postulanteId, string $tipo, string $destino, array $payload, string $canal = 'manual'): void
    {
        $config = require __DIR__ . '/../config/app.php';
        $provider = $config['notifications']['provider'] ?? 'manual';

        $pdo = DB::conn();
        $stmt = $pdo->prepare("
            INSERT INTO notification_queue
            (postulante_id, tipo, canal, destino, payload_json, estado, provider)
            VALUES (?, ?, ?, ?, ?, 'PENDIENTE', ?)
        ");

        $stmt->execute([
            $postulanteId,
            $tipo,
            $canal,
            $destino,
            json_encode($payload, JSON_UNESCAPED_UNICODE),
            $provider
        ]);
    }

    public static function dispatchPending(): array
    {
        $pdo = DB::conn();
        $config = require __DIR__ . '/../config/app.php';
        $provider = $config['notifications']['provider'] ?? 'manual';

        $rows = $pdo->query("
            SELECT *
            FROM notification_queue
            WHERE estado = 'PENDIENTE'
            ORDER BY id ASC
            LIMIT 100
        ")->fetchAll();

        $processed = 0;
        $failed = 0;

        foreach ($rows as $row) {
            try {
                if ($provider === 'email') {
                    self::sendEmail($row);

                } elseif ($provider === 'builderbot') {
                    self::sendBuilderBot($row);

                } elseif ($provider === 'sms') {
                    self::markReady((int)$row['id'], 'LISTO_PARA_SMS');

                } elseif ($provider === 'n8n') {
                    self::markReady((int)$row['id'], 'LISTO_PARA_N8N');

                } else {
                    self::markReady((int)$row['id'], 'LISTO_PARA_COPIAR');
                }

                $processed++;

            } catch (Throwable $e) {
                $failed++;

                $stmt = $pdo->prepare("
                    UPDATE notification_queue
                    SET estado = 'ERROR',
                        intento_count = intento_count + 1,
                        last_error = ?
                    WHERE id = ?
                ");

                $stmt->execute([
                    $e->getMessage(),
                    $row['id']
                ]);
            }
        }

        return [
            'processed' => $processed,
            'failed' => $failed
        ];
    }

    public static function stats(): array
    {
        $pdo = DB::conn();

        $rows = $pdo->query("
            SELECT estado, COUNT(*) AS total
            FROM notification_queue
            GROUP BY estado
        ")->fetchAll();

        $stats = [
            'PENDIENTE' => 0,
            'ENVIADO' => 0,
            'LISTO_PARA_COPIAR' => 0,
            'LISTO_PARA_SMS' => 0,
            'LISTO_PARA_N8N' => 0,
            'ERROR' => 0,
        ];

        foreach ($rows as $r) {
            $estado = (string)$r['estado'];
            $stats[$estado] = (int)$r['total'];
        }

        return $stats;
    }

    private static function markReady(int $id, string $estado): void
    {
        $pdo = DB::conn();

        $stmt = $pdo->prepare("
            UPDATE notification_queue
            SET estado = ?,
                sent_at = NOW()
            WHERE id = ?
        ");

        $stmt->execute([$estado, $id]);
    }

    private static function sendBuilderBot(array $row): void
    {
        $config = require __DIR__ . '/../config/app.php';
        $bot = $config['notifications']['builderbot'] ?? [];

        $url = trim((string)($bot['url'] ?? ''));
        $apiKey = trim((string)($bot['api_key'] ?? ''));

        if ($url === '') {
            throw new RuntimeException('URL de BuilderBot no configurada.');
        }

        if ($apiKey === '') {
            throw new RuntimeException('API Key de BuilderBot no configurada.');
        }

        $payload = json_decode($row['payload_json'], true) ?: [];

        $telefonoOriginal = (string)($row['destino'] ?? '');
        $telefono = normalizarTelefonoPeru($telefonoOriginal);

        $mensaje = (string)(
            $payload['mensaje']
            ?? $payload['body']
            ?? $payload['content']
            ?? ''
        );

        if ($telefono === '' || strlen($telefono) < 11) {
            throw new RuntimeException('Teléfono inválido para WhatsApp: ' . $telefonoOriginal);
        }

        if ($mensaje === '') {
            throw new RuntimeException('Mensaje vacío para BuilderBot.');
        }

        $body = [
            'messages' => [
                'content' => $mensaje
            ],
            'number' => $telefono
        ];

        $ch = curl_init($url);

        if ($ch === false) {
            throw new RuntimeException('No se pudo iniciar CURL.');
        }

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

        if ($response === false) {
            throw new RuntimeException('Error CURL BuilderBot: ' . $error);
        }

        if ($httpCode < 200 || $httpCode >= 300) {
            throw new RuntimeException('Error BuilderBot HTTP ' . $httpCode . ': ' . $response);
        }

        self::markReady((int)$row['id'], 'ENVIADO');
    }

    private static function sendEmail(array $row): void
    {
        $autoload = __DIR__ . '/../vendor/autoload.php';

        if (!file_exists($autoload)) {
            self::markReady((int)$row['id'], 'LISTO_PARA_COPIAR');
            return;
        }

        require_once $autoload;

        if (!class_exists(\PHPMailer\PHPMailer\PHPMailer::class)) {
            self::markReady((int)$row['id'], 'LISTO_PARA_COPIAR');
            return;
        }

        $config = require __DIR__ . '/../config/app.php';
        $mailConfig = $config['notifications']['mail'] ?? [];

        $payload = json_decode($row['payload_json'], true) ?: [];
        $to = trim((string)($row['destino'] ?? ''));

        if ($to === '') {
            throw new RuntimeException('Destino email vacío.');
        }

        $subject = (string)($payload['subject'] ?? 'Notificación');
        $body = (string)($payload['body'] ?? $payload['mensaje'] ?? '');

        $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $mailConfig['host'] ?? '';
        $mail->SMTPAuth = true;
        $mail->Username = $mailConfig['username'] ?? '';
        $mail->Password = $mailConfig['password'] ?? '';
        $mail->SMTPSecure = $mailConfig['encryption'] ?? 'tls';
        $mail->Port = (int)($mailConfig['port'] ?? 587);

        $mail->CharSet = 'UTF-8';

        $mail->setFrom(
            $mailConfig['from_email'] ?? 'no-reply@localhost',
            $mailConfig['from_name'] ?? 'Sistema'
        );

        $mail->addAddress($to);

        $mail->Subject = $subject;
        $mail->Body = $body;
        $mail->isHTML(false);
        $mail->send();

        self::markReady((int)$row['id'], 'ENVIADO');
    }
}