<?php
declare(strict_types=1);

function emailConfig(): array
{
    $config = require __DIR__ . '/../config/app.php';

    return $config['notifications']['mail'] ?? [
        'from_email' => 'admisionti@upeu.edu.pe',
        'from_name' => 'Admisión UPeU Juliaca',
        'reply_to' => 'admisionti@upeu.edu.pe',
    ];
}

function limpiarHeaderEmail(string $valor): string
{
    return trim(str_replace(["\r", "\n"], '', $valor));
}

function headerUtf8(string $texto): string
{
    return '=?UTF-8?B?' . base64_encode($texto) . '?=';
}

function enviarCorreoTexto(string $to, string $subject, string $body, ?string $htmlBody = null): void
{
    $to = trim($to);

    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('Correo inválido: ' . $to);
    }

    $mail = emailConfig();

    $driver = strtolower(trim((string)($mail['driver'] ?? 'mail')));

    if ($driver === 'apps_script') {
        $url = trim((string)($mail['apps_script_url'] ?? ''));
        $token = trim((string)($mail['apps_script_token'] ?? ''));

        if ($url === '' || $token === '') {
            throw new RuntimeException('Apps Script no está configurado correctamente.');
        }

        $payload = [
            'token' => $token,
            'to' => $to,
            'subject' => $subject,
            'body' => $body,
            'htmlBody' => $htmlBody ?? '',
            'from_name' => (string)($mail['from_name'] ?? 'Admisión UPeU Juliaca'),
            'reply_to' => (string)($mail['reply_to'] ?? ''),
        ];

        $ch = curl_init($url);

        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json; charset=utf-8',
            ],
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
            CURLOPT_TIMEOUT => 30,
            CURLOPT_FOLLOWLOCATION => true,
        ]);

        $response = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);

        curl_close($ch);

        if ($response === false || $httpCode < 200 || $httpCode >= 300) {
            throw new RuntimeException('Error al conectar con Apps Script. HTTP ' . $httpCode . ' ' . $curlError);
        }

        $json = json_decode((string)$response, true);

        if (!is_array($json)) {
            throw new RuntimeException('Apps Script respondió un formato inválido: ' . substr((string)$response, 0, 300));
        }

        if (($json['ok'] ?? false) !== true) {
            throw new RuntimeException('Apps Script no pudo enviar: ' . ($json['mensaje'] ?? 'Error desconocido'));
        }

        return;
    }

    $fromEmail = limpiarHeaderEmail((string)($mail['from_email'] ?? 'no-reply@consultas-admision.upeu.edu.pe'));
    $fromName = limpiarHeaderEmail((string)($mail['from_name'] ?? 'Admisión UPeU Juliaca'));
    $replyTo = limpiarHeaderEmail((string)($mail['reply_to'] ?? $fromEmail));

    $subject = limpiarHeaderEmail($subject);

    $headers = [];
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = $htmlBody
        ? 'Content-Type: text/html; charset=UTF-8'
        : 'Content-Type: text/plain; charset=UTF-8';
    $headers[] = 'Content-Transfer-Encoding: 8bit';
    $headers[] = 'From: ' . headerUtf8($fromName) . " <{$fromEmail}>";
    $headers[] = "Reply-To: {$replyTo}";
    $headers[] = 'X-Mailer: PHP/' . phpversion();

    $ok = mail(
        $to,
        headerUtf8($subject),
        $htmlBody ?: $body,
        implode("\r\n", $headers),
        '-f' . $fromEmail
    );

    if (!$ok) {
        throw new RuntimeException('El servidor no pudo enviar el correo. Verifique si mail() está habilitado.');
    }
}

function plantillaCorreoDesdePayload(array $r, array $payload): array
{
    $nombre = trim((string)($r['nombre'] ?? 'postulante'));
    $dni = trim((string)($r['dni'] ?? ''));
    $carrera = trim((string)($r['carrera'] ?? ''));
    $sede = trim((string)($r['sede'] ?? ''));

    $link = 'https://consultas-admision.upeu.edu.pe/page/citas_psicologicas/';
    $logoUrl = 'https://consultas-admision.upeu.edu.pe/img/logo-upeu.png';

    $subject = $payload['titulo'] ?? 'Entrevista programada - Admisión UPeU Juliaca';

    $body = "Hola {$nombre},\n\n";
    $body .= "Admisión UPeU Juliaca le informa que su entrevista ya se encuentra programada.\n\n";
    $body .= "Para consultar la fecha, hora y lugar de su entrevista, ingrese con su DNI en el siguiente enlace:\n";
    $body .= "{$link}\n\n";
    $body .= "Datos del postulante:\n";
    $body .= "DNI: {$dni}\n";
    $body .= "Carrera: {$carrera}\n";
    if ($sede !== '') {
        $body .= "Sede: {$sede}\n";
    }
    $body .= "\nAtentamente,\n";
    $body .= "Oficina de Admisión UPeU Juliaca\n";
    $body .= "Universidad Peruana Unión";

    $nombreHtml = htmlspecialchars($nombre, ENT_QUOTES, 'UTF-8');
    $dniHtml = htmlspecialchars($dni, ENT_QUOTES, 'UTF-8');
    $carreraHtml = htmlspecialchars($carrera, ENT_QUOTES, 'UTF-8');
    $sedeHtml = htmlspecialchars($sede, ENT_QUOTES, 'UTF-8');
    $linkHtml = htmlspecialchars($link, ENT_QUOTES, 'UTF-8');
    $logoUrlHtml = htmlspecialchars($logoUrl, ENT_QUOTES, 'UTF-8');
    $subjectHtml = htmlspecialchars($subject, ENT_QUOTES, 'UTF-8');

    $sedeRowHtml = '';
    if ($sede !== '') {
        $sedeRowHtml = <<<HTML
                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:13px;color:#64748b;width:120px;">
                          Sede
                        </td>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:14px;color:#0f172a;font-weight:700;">
                          {$sedeHtml}
                        </td>
                      </tr>
HTML;
    }

    $htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>{$subjectHtml}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>

<body style="margin:0;padding:0;background:#e9f0f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">

  <div style="display:none;font-size:1px;color:#e9f0f7;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
    Su entrevista de admisión ya se encuentra programada. Consulte los detalles ingresando con su DNI.
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e9f0f7;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:34px 12px;">

        <table width="680" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:680px;background:#ffffff;border:1px solid #d8e2ee;border-radius:14px;overflow:hidden;box-shadow:0 10px 28px rgba(15,23,42,0.10);">

          <!-- Línea institucional -->
          <tr>
            <td style="height:6px;background:#f5b400;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Encabezado superior -->
          <tr>
            <td style="background:#ffffff;padding:24px 32px 20px 32px;border-bottom:1px solid #e5edf5;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <img src="{$logoUrlHtml}"
                         alt="Universidad Peruana Unión"
                         width="150"
                         style="display:block;width:150px;max-width:150px;height:auto;border:0;outline:none;text-decoration:none;">
                  </td>

                  <td align="right" style="vertical-align:middle;">
                    <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700;">
                      Sistema de consultas
                    </div>
                    <div style="font-size:13px;color:#003b71;font-weight:700;margin-top:4px;">
                      Admisión Juliaca
                    </div>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Cabecera azul -->
          <tr>
            <td style="background:#003b71;padding:28px 34px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left">
                    <div style="font-size:12px;color:#cfe3f6;text-transform:uppercase;letter-spacing:.10em;font-weight:700;">
                      Universidad Peruana Unión
                    </div>

                    <div style="font-size:28px;line-height:1.25;font-weight:700;color:#ffffff;margin-top:7px;">
                      Entrevista programada
                    </div>

                    <div style="width:78px;height:4px;background:#f5b400;border-radius:999px;margin-top:15px;font-size:0;line-height:0;">
                      &nbsp;
                    </div>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Cuerpo principal -->
          <tr>
            <td style="padding:34px 38px 12px 38px;">

              <p style="margin:0 0 8px 0;font-size:15px;color:#64748b;">
                Estimado(a) postulante:
              </p>

              <h1 style="margin:0 0 16px 0;font-size:26px;line-height:1.3;color:#0f172a;font-weight:700;">
                Hola, {$nombreHtml}
              </h1>

              <p style="margin:0;font-size:15.5px;line-height:1.75;color:#475569;">
                La Oficina de Admisión UPeU Juliaca le informa que su entrevista correspondiente al proceso de admisión ya se encuentra registrada en el sistema de consultas.
              </p>

            </td>
          </tr>

          <!-- Panel de información -->
          <tr>
            <td style="padding:22px 38px 10px 38px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fbff;border:1px solid #d6e5f6;border-radius:12px;">
                <tr>
                  <td style="padding:20px 22px;">

                    <div style="font-size:14px;font-weight:700;color:#003b71;margin-bottom:10px;">
                      Información del postulante
                    </div>

                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:13px;color:#64748b;width:120px;">
                          DNI
                        </td>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:14px;color:#0f172a;font-weight:700;">
                          {$dniHtml}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:13px;color:#64748b;width:120px;">
                          Carrera
                        </td>
                        <td style="padding:10px 0;border-bottom:1px solid #e7edf5;font-size:14px;color:#0f172a;font-weight:700;">
                          {$carreraHtml}
                        </td>
                      </tr>

{$sedeRowHtml}
                    </table>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Llamado a la acción -->
          <tr>
            <td style="padding:22px 38px 8px 38px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:1px solid #e3ebf4;border-radius:12px;">
                <tr>
                  <td align="center" style="padding:24px 22px;">

                    <p style="margin:0 0 20px 0;font-size:15px;line-height:1.7;color:#475569;">
                      Para conocer la fecha, hora y lugar de su entrevista, ingrese con su DNI en el siguiente enlace:
                    </p>

                    <a href="{$linkHtml}" target="_blank"
                       style="display:inline-block;background:#003b71;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:14px 30px;border-radius:8px;">
                      Consultar entrevista
                    </a>

                    <p style="margin:18px 0 0 0;font-size:12.5px;line-height:1.6;color:#64748b;">
                      También puede copiar y pegar el enlace en su navegador:<br>
                      <span style="color:#003b71;">{$linkHtml}</span>
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Nota formal -->
          <tr>
            <td style="padding:20px 38px 30px 38px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fffaf0;border:1px solid #efd891;border-radius:10px;">
                <tr>
                  <td style="padding:15px 18px;">
                    <p style="margin:0;font-size:13px;line-height:1.6;color:#6b4f00;">
                      <b>Importante:</b> Revise su información con anticipación y siga las indicaciones publicadas en el sistema de consultas.
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Firma institucional -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 38px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:top;">
                    <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;">
                      <b style="color:#003b71;">Oficina de Admisión UPeU Juliaca</b><br>
                      Universidad Peruana Unión
                    </p>
                  </td>

                  <td align="right" style="vertical-align:top;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                      Mensaje automático<br>
                      Sistema de consultas
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

        </table>

        <p style="max-width:680px;margin:14px auto 0 auto;font-size:11.5px;line-height:1.6;color:#94a3b8;text-align:center;">
          Este correo es informativo. Si ya realizó la consulta, puede omitir este mensaje.
        </p>

      </td>
    </tr>
  </table>

</body>
</html>
HTML;

    return [
        'subject' => $subject,
        'body' => $body,
        'html_body' => $htmlBody,
    ];
}

function obtenerTiposCorreoEnviadosPorDni(PDO $pdo, string $dni): array
{
    $dni = preg_replace('/\D+/', '', $dni) ?? '';

    if ($dni === '') {
        return [];
    }

    $stmt = $pdo->prepare("
        SELECT DISTINCT REPLACE(nq.tipo, 'EMAIL_', '') AS tipo
        FROM notification_queue nq
        INNER JOIN postulantes p ON p.id = nq.postulante_id
        WHERE p.dni = ?
          AND nq.estado = 'ENVIADO'
          AND nq.tipo LIKE 'EMAIL_%'
    ");

    $stmt->execute([$dni]);

    return array_values(array_filter(array_map(
        fn($r) => (string)$r['tipo'],
        $stmt->fetchAll()
    )));
}

function correoYaEnviadoDniTipo(PDO $pdo, string $dni, string $tipoBase): bool
{
    $dni = preg_replace('/\D+/', '', $dni) ?? '';
    $tipoEmail = 'EMAIL_' . $tipoBase;

    if ($dni === '' || $tipoBase === '') {
        return false;
    }

    $stmt = $pdo->prepare("
        SELECT nq.id
        FROM notification_queue nq
        INNER JOIN postulantes p ON p.id = nq.postulante_id
        WHERE p.dni = ?
          AND nq.tipo = ?
          AND nq.estado = 'ENVIADO'
        LIMIT 1
    ");

    $stmt->execute([$dni, $tipoEmail]);

    return (bool)$stmt->fetch();
}

function registrarCorreoEnHistorial(
    PDO $pdo,
    int $postulanteId,
    string $tipoBase,
    string $destino,
    array $payload
): void {
    $colsStmt = $pdo->query("SHOW COLUMNS FROM notification_queue");
    $cols = array_map(fn($r) => $r['Field'], $colsStmt->fetchAll());

    $now = date('Y-m-d H:i:s');

    $data = [
        'postulante_id' => $postulanteId,
        'tipo' => 'EMAIL_' . $tipoBase,
        'canal' => 'email',
        'destino' => $destino,
        'payload_json' => json_encode($payload, JSON_UNESCAPED_UNICODE),
        'estado' => 'ENVIADO',
        'provider' => 'php_mail',
        'intentos' => 1,
        'sent_at' => $now,
        'created_at' => $now,
        'updated_at' => $now,
    ];

    $insert = [];

    foreach ($data as $k => $v) {
        if (in_array($k, $cols, true)) {
            $insert[$k] = $v;
        }
    }

    if (!$insert) {
        return;
    }

    $columns = array_keys($insert);
    $placeholders = array_map(fn($c) => ':' . $c, $columns);

    $sql = "
        INSERT INTO notification_queue
        (" . implode(',', $columns) . ")
        VALUES
        (" . implode(',', $placeholders) . ")
    ";

    $stmt = $pdo->prepare($sql);

    foreach ($insert as $k => $v) {
        $stmt->bindValue(':' . $k, $v);
    }

    $stmt->execute();
}