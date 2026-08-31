<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','psicologo','visor']);

$pdo = DB::conn();

$rows = $pdo->query("
    SELECT *
    FROM postulantes
    WHERE estado_registro = 'ACTIVO'
")->fetchAll();

$hoy = date('j/n/Y');
$manana = date('j/n/Y', strtotime('+1 day'));

function normFecha(?string $f): string {
    $f = trim((string)$f);
    if ($f === '') return '';
    if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/', $f, $m)) {
        return ((int)$m[1]) . '/' . ((int)$m[2]) . '/' . $m[3];
    }
    return $f;
}

$stats = [
    'programados_hoy' => 0,
    'programados_manana' => 0,
    'sin_telefono' => 0,
    'sin_psicologo1' => 0,
    'sin_psicologo2' => 0,
    'ambas_programadas' => 0,
    'sin_primera_cita' => 0,
    'sin_segunda_cita' => 0,
];

$detalleHoy = [];
$detalleManana = [];

foreach ($rows as $r) {
    $f1 = normFecha($r['fecha1'] ?? '');
    $f2 = normFecha($r['fecha2'] ?? '');

    if (trim((string)($r['telefono'] ?? '')) === '') $stats['sin_telefono']++;
    if (trim((string)($r['psicologo1'] ?? '')) === '') $stats['sin_psicologo1']++;
    if (trim((string)($r['psicologo2'] ?? '')) === '') $stats['sin_psicologo2']++;

    if (!paso1Programado($r)) $stats['sin_primera_cita']++;
    if (!paso2Programado($r)) $stats['sin_segunda_cita']++;
    if (estadoProgramacion($r) === 'AMBAS_PROGRAMADAS') $stats['ambas_programadas']++;

    if ($f1 === $hoy || $f2 === $hoy) {
        $stats['programados_hoy']++;
        $detalleHoy[] = [
            'id' => $r['id'],
            'dni' => $r['dni'],
            'nombre' => $r['nombre'],
            'carrera' => $r['carrera'],
            'fecha1' => $r['fecha1'],
            'hora1' => $r['hora1'],
            'fecha2' => $r['fecha2'],
            'hora2' => $r['hora2'],
        ];
    }

    if ($f1 === $manana || $f2 === $manana) {
        $stats['programados_manana']++;
        $detalleManana[] = [
            'id' => $r['id'],
            'dni' => $r['dni'],
            'nombre' => $r['nombre'],
            'carrera' => $r['carrera'],
            'fecha1' => $r['fecha1'],
            'hora1' => $r['hora1'],
            'fecha2' => $r['fecha2'],
            'hora2' => $r['hora2'],
        ];
    }
}

json_response(true, 'Reporte avanzado generado.', [
    'stats' => $stats,
    'detalle_hoy' => $detalleHoy,
    'detalle_manana' => $detalleManana,
]);