<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/notification_service.php';
require_once __DIR__ . '/../../app/message_templates.php';

$user = require_role(['admin', 'editor']);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(false, 'Método no permitido.', null, 405);
}

if (!isset($_FILES['archivoCsv'])) {
    json_response(false, 'No se recibió archivo.', null, 400);
}

$file = $_FILES['archivoCsv'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    json_response(false, 'Error al subir archivo.', ['code' => $file['error']], 400);
}

function leerCsvTmp(string $tmpPath): array
{
    $h = fopen($tmpPath, 'r');
    if (!$h) {
        throw new RuntimeException('No se pudo abrir el CSV.');
    }

    $first = fgets($h);
    rewind($h);

    if ($first === false) {
        fclose($h);
        return [];
    }

    $sep = (substr_count($first, ';') > substr_count($first, ',')) ? ';' : ',';
    $escape = '\\';

    $heads = fgetcsv($h, 0, $sep, '"', $escape);
    if (!$heads) {
        fclose($h);
        return [];
    }

    $heads = array_map(
        fn($h) => trim(strtolower(limpiarBom((string)$h))),
        $heads
    );

    $rows = [];
    while (($fila = fgetcsv($h, 0, $sep, '"', $escape)) !== false) {
        $fila = array_map(fn($v) => limpiarValorCsv((string)$v), $fila);

        if (count(array_filter($fila, fn($v) => $v !== '')) === 0) {
            continue;
        }

        $r = [];
        foreach ($heads as $i => $col) {
            $r[$col] = $fila[$i] ?? '';
        }
        $rows[] = $r;
    }

    fclose($h);
    return $rows;
}

$rows = leerCsvTmp($file['tmp_name']);
if (!$rows) {
    json_response(false, 'CSV vacío.', null, 400);
}

$pdo = DB::conn();
$pdo->beginTransaction();

try {
    $nuevos = 0;
    $actualizados = 0;
    $sinCambios = 0;
    $errores = [];
    $seen = [];
    $duplicadosInternos = 0;
    $dnisPorCarrera = [];

    foreach ($rows as $i => $row) {
        $filaNum = $i + 2;

        $dni = normalizarDni((string)($row['dni'] ?? ''));
        $nombre = trim((string)($row['nombre'] ?? $row['nombres'] ?? ''));
        $carrera = trim((string)($row['carrera'] ?? ''));

        if (!preg_match('/^\d{8}$/', $dni)) {
            $errores[] = "Fila {$filaNum}: DNI inválido";
            continue;
        }

        if ($nombre === '') {
            $errores[] = "Fila {$filaNum}: nombre vacío";
            continue;
        }

        if ($carrera === '') {
            $errores[] = "Fila {$filaNum}: carrera vacía";
            continue;
        }

        $key = $dni . '||' . normalizarTexto($carrera);
        if (isset($seen[$key])) {
            $duplicadosInternos++;
        }
        $seen[$key] = true;

        if (!isset($dnisPorCarrera[$dni])) {
            $dnisPorCarrera[$dni] = [];
        }
        $dnisPorCarrera[$dni][$carrera] = true;

        $nuevo = [
            'dni' => $dni,
            'nombre' => $nombre,
            'carrera' => $carrera,
            'sede' => trim((string)($row['sede'] ?? 'JULIACA')),
            'telefono' => pickPhone($row),
            'email' => trim((string)($row['email'] ?? '')),
            'fecha1' => trim((string)($row['fecha1'] ?? '')),
            'hora1' => trim((string)($row['hora1'] ?? '')),
            'lugar1' => trim((string)($row['lugar1'] ?? '')),
            'psicologo1' => trim((string)($row['psicologo1'] ?? '')),
            'condicion1' => trim((string)($row['condicion1'] ?? '')),
            'fecha2' => trim((string)($row['fecha2'] ?? '')),
            'hora2' => trim((string)($row['hora2'] ?? '')),
            'lugar2' => trim((string)($row['lugar2'] ?? '')),
            'psicologo2' => trim((string)($row['psicologo2'] ?? '')),
            'condicion2' => trim((string)($row['condicion2'] ?? '')),
            'observacion_admin' => trim((string)($row['observacion_admin'] ?? '')),
            'hash_importacion' => hash('sha256', json_encode($row, JSON_UNESCAPED_UNICODE)),
        ];

        $stmt = $pdo->prepare("SELECT * FROM postulantes WHERE dni = ? AND carrera = ? LIMIT 1");
        $stmt->execute([$dni, $carrera]);
        $actual = $stmt->fetch();

        if (!$actual) {
            $stmt = $pdo->prepare("
                INSERT INTO postulantes
                (dni,nombre,carrera,sede,telefono,email,fecha1,hora1,lugar1,psicologo1,condicion1,fecha2,hora2,lugar2,psicologo2,condicion2,observacion_admin,hash_importacion)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ");

            $stmt->execute([
                $nuevo['dni'],
                $nuevo['nombre'],
                $nuevo['carrera'],
                $nuevo['sede'],
                $nuevo['telefono'],
                $nuevo['email'],
                $nuevo['fecha1'],
                $nuevo['hora1'],
                $nuevo['lugar1'],
                $nuevo['psicologo1'],
                $nuevo['condicion1'],
                $nuevo['fecha2'],
                $nuevo['hora2'],
                $nuevo['lugar2'],
                $nuevo['psicologo2'],
                $nuevo['condicion2'],
                $nuevo['observacion_admin'],
                $nuevo['hash_importacion']
            ]);

            $postulanteId = (int)$pdo->lastInsertId();
            $nuevos++;

            // Notificación segura: si falla, no rompe importación
            try {
                if ($nuevo['email'] !== '' && (paso1Programado($nuevo) || paso2Programado($nuevo))) {
                    $emailPayload = emailSegunEstado($nuevo);
                    NotificationService::queue(
                        $postulanteId,
                        'ENTREVISTA_PROGRAMADA',
                        $nuevo['email'],
                        $emailPayload,
                        'email'
                    );
                } elseif ($nuevo['telefono'] !== '' && (paso1Programado($nuevo) || paso2Programado($nuevo))) {
                    $textoPayload = plantillaSegunEstado($nuevo);
                    NotificationService::queue(
                        $postulanteId,
                        'ENTREVISTA_PROGRAMADA',
                        $nuevo['telefono'],
                        $textoPayload,
                        'manual'
                    );
                }
            } catch (Throwable $notifyError) {
                $errores[] = "Fila {$filaNum}: notificación omitida - " . $notifyError->getMessage();
            }

            continue;
        }

        $cambio = false;
        foreach ([
            'nombre',
            'sede',
            'telefono',
            'email',
            'fecha1',
            'hora1',
            'lugar1',
            'psicologo1',
            'condicion1',
            'fecha2',
            'hora2',
            'lugar2',
            'psicologo2',
            'condicion2',
            'observacion_admin'
        ] as $campo) {
            if ((string)($actual[$campo] ?? '') !== (string)$nuevo[$campo]) {
                $cambio = true;
                break;
            }
        }

        if (!$cambio) {
            $sinCambios++;
            continue;
        }

        $antesP1 = paso1Programado($actual);
        $antesP2 = paso2Programado($actual);

        $stmt = $pdo->prepare("
            UPDATE postulantes
            SET nombre=?, sede=?, telefono=?, email=?, fecha1=?, hora1=?, lugar1=?, psicologo1=?, condicion1=?, fecha2=?, hora2=?, lugar2=?, psicologo2=?, condicion2=?, observacion_admin=?, hash_importacion=?
            WHERE id=?
        ");

        $stmt->execute([
            $nuevo['nombre'],
            $nuevo['sede'],
            $nuevo['telefono'],
            $nuevo['email'],
            $nuevo['fecha1'],
            $nuevo['hora1'],
            $nuevo['lugar1'],
            $nuevo['psicologo1'],
            $nuevo['condicion1'],
            $nuevo['fecha2'],
            $nuevo['hora2'],
            $nuevo['lugar2'],
            $nuevo['psicologo2'],
            $nuevo['condicion2'],
            $nuevo['observacion_admin'],
            $nuevo['hash_importacion'],
            $actual['id']
        ]);

        $actualizados++;

        $ahoraP1 = paso1Programado($nuevo);
        $ahoraP2 = paso2Programado($nuevo);

        $huboProgramacionNueva = (!$antesP1 && $ahoraP1) || (!$antesP2 && $ahoraP2);

        $huboReprogramacion =
            ($antesP1 && $ahoraP1 && (
                (string)($actual['fecha1'] ?? '') !== $nuevo['fecha1'] ||
                (string)($actual['hora1'] ?? '') !== $nuevo['hora1'] ||
                (string)($actual['lugar1'] ?? '') !== $nuevo['lugar1']
            )) ||
            ($antesP2 && $ahoraP2 && (
                (string)($actual['fecha2'] ?? '') !== $nuevo['fecha2'] ||
                (string)($actual['hora2'] ?? '') !== $nuevo['hora2'] ||
                (string)($actual['lugar2'] ?? '') !== $nuevo['lugar2']
            ));

        try {
            if (($huboProgramacionNueva || $huboReprogramacion) && $nuevo['email'] !== '') {
                $emailPayload = emailSegunEstado($nuevo);
                NotificationService::queue(
                    (int)$actual['id'],
                    'ENTREVISTA_PROGRAMADA',
                    $nuevo['email'],
                    $emailPayload,
                    'email'
                );
            } elseif (($huboProgramacionNueva || $huboReprogramacion) && $nuevo['telefono'] !== '') {
                $textoPayload = plantillaSegunEstado($nuevo);
                NotificationService::queue(
                    (int)$actual['id'],
                    'ENTREVISTA_PROGRAMADA',
                    $nuevo['telefono'],
                    $textoPayload,
                    'manual'
                );
            }
        } catch (Throwable $notifyError) {
            $errores[] = "Fila {$filaNum}: notificación omitida - " . $notifyError->getMessage();
        }
    }

    $numero = (int)$pdo->query("
        SELECT COALESCE(MAX(numero_importacion),0)+1 AS n
        FROM importaciones
    ")->fetch()['n'];

    $multiplesStmt = $pdo->query("
        SELECT dni, COUNT(DISTINCT carrera) AS total
        FROM postulantes
        WHERE estado_registro = 'ACTIVO'
        GROUP BY dni
        HAVING COUNT(DISTINCT carrera) > 1
    ");
    $multiples = count($multiplesStmt->fetchAll());

    $dnisMultiplesCarrerasCsv = 0;
    foreach ($dnisPorCarrera as $dniTmp => $carrerasTmp) {
        if (count($carrerasTmp) > 1) {
            $dnisMultiplesCarrerasCsv++;
        }
    }

    $stmt = $pdo->prepare("
        INSERT INTO importaciones
        (numero_importacion, archivo_nombre, filas_validas, nuevos, actualizados, sin_cambios, duplicados_internos, multiples_carreras, errores_json, creado_por)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $numero,
        $file['name'],
        count($rows),
        $nuevos,
        $actualizados,
        $sinCambios,
        $duplicadosInternos,
        $multiples,
        json_encode(array_slice($errores, 0, 100), JSON_UNESCAPED_UNICODE),
        $user['usuario']
    ]);

    $pdo->commit();

    json_response(true, 'Importación completada.', [
        'archivo' => $file['name'],
        'filas_leidas' => count($rows),
        'numero_importacion' => $numero,
        'nuevos' => $nuevos,
        'actualizados' => $actualizados,
        'sin_cambios' => $sinCambios,
        'duplicados_internos' => $duplicadosInternos,
        'multiples_carreras' => $multiples,
        'dnis_multiples_carreras_en_csv' => $dnisMultiplesCarrerasCsv,
        'errores_total' => count($errores),
        'errores' => array_slice($errores, 0, 50),
        'resumen' => [
            'procesadas' => $nuevos + $actualizados + $sinCambios,
            'esperado_aprox' => count($rows),
        ]
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    json_response(false, 'Error al importar.', [
        'debug' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine(),
    ], 500);
}