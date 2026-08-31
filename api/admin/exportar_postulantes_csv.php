<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','visor','psicologo']);

$pdo = DB::conn();

$q = trim((string)($_GET['q'] ?? ''));
$dni = trim((string)($_GET['dni'] ?? ''));
$carrera = trim((string)($_GET['carrera'] ?? ''));
$sede = trim((string)($_GET['sede'] ?? ''));
$psicologo = trim((string)($_GET['psicologo'] ?? ''));
$estado = trim((string)($_GET['estado'] ?? ''));

$where = ["estado_registro = 'ACTIVO'"];
$params = [];

if ($q !== '') {
    $where[] = "(dni LIKE ? OR nombre LIKE ? OR carrera LIKE ? OR telefono LIKE ?)";
    $like = '%' . $q . '%';
    array_push($params, $like, $like, $like, $like);
}

if ($dni !== '') {
    $where[] = "dni = ?";
    $params[] = $dni;
}

if ($carrera !== '') {
    $where[] = "carrera = ?";
    $params[] = $carrera;
}

if ($sede !== '') {
    $where[] = "sede = ?";
    $params[] = $sede;
}

if ($psicologo !== '') {
    $where[] = "(psicologo1 = ? OR psicologo2 = ?)";
    $params[] = $psicologo;
    $params[] = $psicologo;
}

if ($estado !== '') {
    $estadoCase = "
        CASE
            WHEN (COALESCE(fecha1,'')='' AND COALESCE(fecha2,'')='') THEN 'SIN_PROGRAMACION'
            WHEN (COALESCE(condicion1,'') <> '' AND COALESCE(fecha2,'')='') THEN 'PRIMERA_COMPLETADA'
            WHEN (COALESCE(fecha1,'')<>'' AND COALESCE(fecha2,'')='') THEN 'PRIMERA_PROGRAMADA'
            WHEN (COALESCE(condicion2,'') <> '') THEN 'SEGUNDA_COMPLETADA'
            WHEN (COALESCE(fecha1,'')<>'' AND COALESCE(fecha2,'')<>'') THEN 'AMBAS_PROGRAMADAS'
            WHEN (COALESCE(fecha2,'')<>'' ) THEN 'SEGUNDA_PROGRAMADA'
            ELSE 'PROCESO_EN_CURSO'
        END
    ";
    $where[] = "$estadoCase = ?";
    $params[] = $estado;
}

$sql = "
    SELECT
        id, dni, nombre, carrera, telefono, email, sede,
        fecha1, hora1, lugar1, psicologo1, condicion1,
        fecha2, hora2, lugar2, psicologo2, condicion2,
        observacion_admin, created_at, updated_at
    FROM postulantes
    WHERE " . implode(' AND ', $where) . "
    ORDER BY updated_at DESC, id DESC
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$filename = 'postulantes_entrevistas_' . date('Ymd_His') . '.csv';

header('Content-Type: text/csv; charset=UTF-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Pragma: no-cache');
header('Expires: 0');

$out = fopen('php://output', 'w');

fwrite($out, "\xEF\xBB\xBF");

fputcsv($out, [
    'id',
    'dni',
    'nombre',
    'carrera',
    'telefono',
    'email',
    'sede',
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
    'observacion_admin',
    'created_at',
    'updated_at'
], ';');

foreach ($rows as $r) {
    fputcsv($out, [
        $r['id'],
        $r['dni'],
        $r['nombre'],
        $r['carrera'],
        $r['telefono'],
        $r['email'],
        $r['sede'],
        $r['fecha1'],
        $r['hora1'],
        $r['lugar1'],
        $r['psicologo1'],
        $r['condicion1'],
        $r['fecha2'],
        $r['hora2'],
        $r['lugar2'],
        $r['psicologo2'],
        $r['condicion2'],
        $r['observacion_admin'],
        $r['created_at'],
        $r['updated_at']
    ], ';');
}

fclose($out);
exit;