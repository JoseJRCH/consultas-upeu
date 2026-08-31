<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';

require_role(['admin','editor']);

try {
    $pdo = DB::conn();

    $stmt = $pdo->query("
        SELECT fecha1 AS fecha
        FROM postulantes
        WHERE estado_registro = 'ACTIVO'
          AND COALESCE(fecha1, '') <> ''

        UNION ALL

        SELECT fecha2 AS fecha
        FROM postulantes
        WHERE estado_registro = 'ACTIVO'
          AND COALESCE(fecha2, '') <> ''
    ");

    $rows = $stmt->fetchAll();
    $conteo = [];

    foreach ($rows as $row) {
        $fechaOriginal = $row['fecha'] ?? '';
        $dt = parseFechaEntrevista($fechaOriginal);

        if (!$dt) {
            continue;
        }

        if (!fechaValidaFutura($fechaOriginal)) {
            continue;
        }

        $fecha = $dt->format('Y-m-d');
        $conteo[$fecha] = ($conteo[$fecha] ?? 0) + 1;
    }

    ksort($conteo);

    $data = [];

    foreach ($conteo as $fecha => $total) {
        $data[] = [
            'fecha' => $fecha,
            'total' => $total,
        ];
    }

    json_response(true, 'Fechas cargadas.', $data);
} catch (Throwable $e) {
    json_response(false, 'Error al listar fechas: ' . $e->getMessage(), null, 500);
}