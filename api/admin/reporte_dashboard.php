<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','psicologo','visor']);

$pdo = DB::conn();

/*
 |------------------------------------------------------------
 | Considerar como activos:
 | - ACTIVO
 | - activo / Activo
 | - con espacios
 | - nulos o vacíos (para registros antiguos migrados)
 |------------------------------------------------------------
*/
$whereActivos = "(
    estado_registro IS NULL
    OR TRIM(estado_registro) = ''
    OR UPPER(TRIM(estado_registro)) = 'ACTIVO'
)";

$total = (int)$pdo->query("
    SELECT COUNT(*)
    FROM postulantes
    WHERE $whereActivos
")->fetchColumn();

$importacion = $pdo->query("
    SELECT *
    FROM importaciones
    ORDER BY numero_importacion DESC
    LIMIT 1
")->fetch() ?: [];

$stmt = $pdo->query("
    SELECT *
    FROM postulantes
    WHERE $whereActivos
");
$rows = $stmt->fetchAll();

$summary = [
    'SIN_PROGRAMACION'    => 0,
    'PRIMERA_PROGRAMADA'  => 0,
    'PRIMERA_COMPLETADA'  => 0,
    'SEGUNDA_PROGRAMADA'  => 0,
    'SEGUNDA_COMPLETADA'  => 0,
    'AMBAS_PROGRAMADAS'   => 0,
    'PROCESO_COMPLETADO'  => 0,
    'PROCESO_EN_CURSO'    => 0,
];

$carreras = [];

foreach ($rows as $r) {
    $state = estadoProgramacion($r);
    $summary[$state] = ($summary[$state] ?? 0) + 1;

    $car = trim((string)($r['carrera'] ?? 'Sin carrera'));
    if ($car === '') {
        $car = 'Sin carrera';
    }

    if (!isset($carreras[$car])) {
        $carreras[$car] = 0;
    }
    $carreras[$car]++;
}

arsort($carreras);

$carrerasTop = [];
foreach (array_slice($carreras, 0, 8, true) as $k => $v) {
    $carrerasTop[] = [
        'carrera' => $k,
        'total'   => $v,
    ];
}

$multi = (int)$pdo->query("
    SELECT COUNT(*) FROM (
        SELECT dni
        FROM postulantes
        WHERE $whereActivos
        GROUP BY dni
        HAVING COUNT(DISTINCT carrera) > 1
    ) t
")->fetchColumn();

json_response(true, 'Reporte correcto.', [
    'total'              => $total,
    'summary'            => $summary,
    'multiples_carreras' => $multi,
    'ultima_importacion' => $importacion,
    'carreras_top'       => $carrerasTop,
]);