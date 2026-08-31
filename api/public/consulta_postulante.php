<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';

$dni = normalizarDni((string)($_GET['dni'] ?? ''));

if (!preg_match('/^\d{8}$/', $dni)) {
    json_response(false, 'DNI inválido.', null, 400);
}

$pdo = DB::conn();

$stmt = $pdo->prepare("
    SELECT
        id,
        dni,
        nombre,
        carrera,
        sede,
        telefono,
        email,
        fecha1,
        hora1,
        lugar1,
        psicologo1,
        condicion1,
        fecha2,
        hora2,
        lugar2,
        psicologo2,
        condicion2,
        observacion_admin,
        updated_at
    FROM postulantes
    WHERE dni = ? AND estado_registro = 'ACTIVO'
    ORDER BY carrera ASC, id ASC
");
$stmt->execute([$dni]);

$rows = $stmt->fetchAll();

if (!$rows) {
    json_response(false, 'No se encontraron entrevistas para ese DNI.', []);
}

$data = array_map(function (array $r) {
    $row = [
        'id' => (int)($r['id'] ?? 0),
        'dni' => trim((string)($r['dni'] ?? '')),
        'nombre' => trim((string)($r['nombre'] ?? '')),
        'carrera' => trim((string)($r['carrera'] ?? '')),
        'sede' => trim((string)($r['sede'] ?? 'JULIACA')),
        'telefono' => trim((string)($r['telefono'] ?? '')),
        'email' => trim((string)($r['email'] ?? '')),

        'fecha1' => trim((string)($r['fecha1'] ?? '')),
        'hora1' => trim((string)($r['hora1'] ?? '')),
        'lugar1' => trim((string)($r['lugar1'] ?? '')),
        'psicologo1' => trim((string)($r['psicologo1'] ?? '')),
        'condicion1' => trim((string)($r['condicion1'] ?? '')),

        'fecha2' => trim((string)($r['fecha2'] ?? '')),
        'hora2' => trim((string)($r['hora2'] ?? '')),
        'lugar2' => trim((string)($r['lugar2'] ?? '')),
        'psicologo2' => trim((string)($r['psicologo2'] ?? '')),
        'condicion2' => trim((string)($r['condicion2'] ?? '')),

        'observacion_admin' => trim((string)($r['observacion_admin'] ?? '')),
        'updated_at' => (string)($r['updated_at'] ?? ''),
    ];

    $row['estado_programacion'] = estadoProgramacion($row);
    $row['estado_programacion_label'] = estadoLabel($row['estado_programacion']);

    return $row;
}, $rows);

json_response(true, 'Consulta encontrada.', $data);