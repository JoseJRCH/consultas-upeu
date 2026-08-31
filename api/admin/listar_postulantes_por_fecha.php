<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/message_templates.php';

require_role(['admin','editor']);

try {
    $fecha = trim((string)($_GET['fecha'] ?? ''));

    if ($fecha === '') {
        json_response(false, 'Fecha requerida.', null, 400);
    }

    $fechaNormalizada = fechaNormalizada($fecha);

    if ($fechaNormalizada === null) {
        json_response(false, 'Formato de fecha inválido.', null, 400);
    }

    $pdo = DB::conn();

    $stmt = $pdo->query("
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
            condicion2
        FROM postulantes
        WHERE estado_registro = 'ACTIVO'
        ORDER BY nombre ASC
    ");

    $rows = $stmt->fetchAll();
    $data = [];

    foreach ($rows as $r) {
        $coincideFecha1 = fechaIgual($r['fecha1'] ?? '', $fechaNormalizada);
        $coincideFecha2 = fechaIgual($r['fecha2'] ?? '', $fechaNormalizada);

        if (!$coincideFecha1 && !$coincideFecha2) {
            continue;
        }

        $tipoFecha = '';

        if ($coincideFecha1 && $coincideFecha2) {
            $tipoFecha = 'Primera y segunda entrevista';
        } elseif ($coincideFecha1) {
            $tipoFecha = 'Primera entrevista';
        } elseif ($coincideFecha2) {
            $tipoFecha = 'Segunda entrevista';
        }

        $data[] = [
            'id' => (int)$r['id'],
            'dni' => $r['dni'],
            'nombre' => $r['nombre'],
            'carrera' => $r['carrera'],
            'sede' => $r['sede'],
            'telefono' => $r['telefono'],
            'email' => $r['email'],
            'fecha1' => $r['fecha1'],
            'hora1' => $r['hora1'],
            'lugar1' => $r['lugar1'],
            'psicologo1' => $r['psicologo1'],
            'fecha2' => $r['fecha2'],
            'hora2' => $r['hora2'],
            'lugar2' => $r['lugar2'],
            'psicologo2' => $r['psicologo2'],
            'tipo_fecha' => $tipoFecha,
        ];
    }

    json_response(true, 'Postulantes cargados.', $data);
} catch (Throwable $e) {
    json_response(false, 'Error al listar postulantes por fecha: ' . $e->getMessage(), null, 500);
}