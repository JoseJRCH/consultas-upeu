<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor']);

function leerCsvPreview(string $tmpPath): array {
    $h = fopen($tmpPath, 'r');
    if (!$h) throw new RuntimeException('No se pudo abrir el CSV.');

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

    $heads = array_map(fn($x) => trim(strtolower(limpiarBom((string)$x))), $heads);

    $rows = [];
    while (($fila = fgetcsv($h, 0, $sep, '"', $escape)) !== false) {
        $fila = array_map(fn($v) => limpiarValorCsv((string)$v), $fila);
        if (count(array_filter($fila, fn($v) => $v !== '')) === 0) continue;

        $r = [];
        foreach ($heads as $i => $c) $r[$c] = $fila[$i] ?? '';
        $rows[] = $r;
    }

    fclose($h);
    return $rows;
}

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

$rows = leerCsvPreview($file['tmp_name']);
if (!$rows) {
    json_response(false, 'CSV vacío.', null, 400);
}

$pdo = DB::conn();

$nuevos = 0;
$actualizados = 0;
$sinCambios = 0;
$errores = [];
$preview = [];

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

    $stmt = $pdo->prepare("SELECT * FROM postulantes WHERE dni = ? AND carrera = ? LIMIT 1");
    $stmt->execute([$dni, $carrera]);
    $actual = $stmt->fetch();

    if (!$actual) {
        $nuevos++;
        $preview[] = [
            'tipo' => 'NUEVO',
            'dni' => $dni,
            'nombre' => $nombre,
            'carrera' => $carrera
        ];
        continue;
    }

    $hashNuevo = hash('sha256', json_encode($row, JSON_UNESCAPED_UNICODE));
    if (($actual['hash_importacion'] ?? '') !== $hashNuevo) {
        $actualizados++;
        $preview[] = [
            'tipo' => 'ACTUALIZADO',
            'dni' => $dni,
            'nombre' => $nombre,
            'carrera' => $carrera
        ];
    } else {
        $sinCambios++;
    }
}

json_response(true, 'Vista previa generada.', [
    'filas' => count($rows),
    'nuevos' => $nuevos,
    'actualizados' => $actualizados,
    'sin_cambios' => $sinCambios,
    'errores' => array_slice($errores, 0, 20),
    'preview' => array_slice($preview, 0, 100),
]);