<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','psicologo','visor']);

$q = trim((string)($_GET['q'] ?? ''));
$dni = normalizarDni((string)($_GET['dni'] ?? ''));
$carrera = trim((string)($_GET['carrera'] ?? ''));
$sede = trim((string)($_GET['sede'] ?? ''));
$psicologo = trim((string)($_GET['psicologo'] ?? ''));
$estado = trim((string)($_GET['estado'] ?? ''));
$page = max(1, (int)($_GET['page'] ?? 1));
$perPage = max(10, min(200, (int)($_GET['per_page'] ?? 50)));
$offset = ($page - 1) * $perPage;

$pdo = DB::conn();

$sqlBase = "FROM postulantes WHERE estado_registro = 'ACTIVO'";
$params = [];

if ($dni !== '') {
    $sqlBase .= " AND dni = ?";
    $params[] = $dni;
}
if ($carrera !== '') {
    $sqlBase .= " AND carrera = ?";
    $params[] = $carrera;
}
if ($sede !== '') {
    $sqlBase .= " AND sede = ?";
    $params[] = $sede;
}
if ($psicologo !== '') {
    $sqlBase .= " AND (psicologo1 = ? OR psicologo2 = ?)";
    $params[] = $psicologo;
    $params[] = $psicologo;
}
if ($q !== '') {
    $sqlBase .= " AND (dni LIKE ? OR nombre LIKE ? OR carrera LIKE ? OR telefono LIKE ?)";
    $like = '%' . $q . '%';
    $params[] = $like;
    $params[] = $like;
    $params[] = $like;
    $params[] = $like;
}

$stmtCount = $pdo->prepare("SELECT COUNT(*) " . $sqlBase);
$stmtCount->execute($params);
$total = (int)$stmtCount->fetchColumn();

$sql = "SELECT * " . $sqlBase . " ORDER BY id DESC LIMIT {$perPage} OFFSET {$offset}";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$rows = array_map(function($r) {
    $r['estado_programacion'] = estadoProgramacion($r);
    $r['estado_programacion_label'] = estadoLabel($r['estado_programacion']);
    return $r;
}, $rows);

if ($estado !== '') {
    $rows = array_values(array_filter($rows, fn($r) => $r['estado_programacion'] === $estado));
}

json_response(true, 'Listado correcto.', [
    'items' => $rows,
    'pagination' => [
        'page' => $page,
        'per_page' => $perPage,
        'total' => $total,
        'total_pages' => (int)ceil($total / $perPage)
    ]
]);