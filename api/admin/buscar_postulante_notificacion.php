<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor']);

$dni = preg_replace('/\D+/', '', $_GET['dni'] ?? '');

if ($dni === '') {
    json_response(false, 'Ingrese un DNI válido.', null, 400);
}

$pdo = DB::conn();

$stmt = $pdo->prepare("
    SELECT *
    FROM postulantes
    WHERE dni = ?
    LIMIT 1
");
$stmt->execute([$dni]);

$postulante = $stmt->fetch();

if (!$postulante) {
    json_response(false, 'No se encontró postulante con ese DNI.', null, 404);
}

json_response(true, 'Postulante encontrado.', $postulante);